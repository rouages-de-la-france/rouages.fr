/**
 * Les eaux usées : qui les collecte et les traite, commune par commune, et
 * comment le service est géré.
 *
 * Deux services, que la loi distingue :
 * - **l'assainissement collectif** — le réseau d'égouts et la station
 *   d'épuration ;
 * - **l'assainissement non collectif** — le SPANC, qui contrôle les
 *   installations individuelles des maisons que le réseau ne dessert pas.
 *
 * La source est la « composition communale des services » du système
 * d'information SISPEA (Office français de la biodiversité), publiée sous
 * Licence Ouverte sur l'Observatoire des services d'eau et d'assainissement :
 * une ligne par commune et par service, avec la collectivité qui en a la
 * charge, le mode de gestion (régie, délégation), l'opérateur et, pour une
 * délégation, les dates du contrat. Le catalogue de l'OFB référence les
 * exercices jusqu'en 2021 ; les fichiers suivants sont à la même adresse,
 * régénérés chaque nuit (constaté le 19 novembre 2026, exercice 2025).
 *
 * Au Mayet-de-Montagne : les deux services sont à Vichy Communauté, en régie.
 *
 * Lancé seul — `tsx scripts/assainissement-emettre.ts` —, il réécrit
 * `public/territoires/dep/XX-assainissement.json`.
 */
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { indisponible } from './echecs.ts';
import { communeDe, ecrireParDepartement, reportsDuDecoupage, telechargerSiAbsent } from './par-departement.ts';

const ADRESSE = (service: Service | 'AEP', annee: number) =>
  `https://www.services.eaufrance.fr/documents/serviceMembers/CompositionCommunaleServices_${service}_${annee}.zip`;

export const SERVICES = ['AC', 'ANC'] as const;
export type Service = (typeof SERVICES)[number];

/**
 * Un service qui dessert la commune, en positions : nom de l'entité de
 * gestion, collectivité qui en a la charge, son SIREN, mode de gestion
 * (« Régie », « Délégation »…), statut de l'opérateur (« Régie à autonomie
 * financière », « Délégation de service public »…), nom de l'opérateur, début
 * et fin du mode de gestion (AAAA-MM-JJ, ou vide).
 */
export type ServiceCommune = [string, string, string, string, string, string, string, string];

export interface Assainissement {
  /** L'exercice lu, par service. */
  exercices: Record<Service, number>;
  maj: string;
  /** Par code INSEE : les services d'assainissement collectif, puis non collectif. */
  communes: Map<string, [ServiceCommune[], ServiceCommune[]]>;
}

/** Une date au format du tableur — un nombre de jours depuis 1899-12-30 — ou un texte. */
export function dateTableur(v: unknown): string {
  if (typeof v === 'number' && v > 0) return new Date(Math.round((v - 25569) * 86_400_000)).toISOString().slice(0, 10);
  const s = String(v ?? '').trim();
  const fr = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s);
  if (fr) return `${fr[3]}-${fr[2]}-${fr[1]}`;
  return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : '';
}

export const texte = (v: unknown) => {
  const s = String(v ?? '').trim();
  return s === '-' ? '' : s;
};

/** Le classeur contenu dans une archive de SISPEA. */
export async function classeur(archive: string, nom = '*.xlsx'): Promise<Buffer> {
  return new Promise<Buffer>((ok, ko) => {
    const p = spawn('unzip', ['-p', archive, nom]);
    const morceaux: Buffer[] = [];
    p.stdout.on('data', (b: Buffer) => morceaux.push(b));
    p.on('error', () => ko(new Error('« unzip » est requis pour lire l’archive de SISPEA')));
    p.on('close', (c) => (c === 0 ? ok(Buffer.concat(morceaux)) : ko(new Error(`unzip a rendu ${c}`))));
  });
}

/** Une ligne de la composition communale : une commune, un service qui la dessert. */
export interface LigneComposition {
  code: string;
  adhesion: string;
  entite: string;
  idEntite: string;
  collectivite: string;
  siren: string;
  /** Pour l'eau potable : le service distribue, et ne fait pas que produire ou transporter. */
  distribution: boolean;
  mode: string;
  statut: string;
  operateur: string;
  debut: string;
  fin: string;
}

/** L'exercice le plus récent publié : l'année en cours n'y est pas toujours. */
export async function composition(
  service: Service | 'AEP',
  telecharger: (url: string, vers: string) => Promise<void>,
  cache: string,
  dire: (m: string) => void,
): Promise<{ annee: number; lignes: LigneComposition[] } | null> {
  const XLSX = await import('xlsx');
  const { actuelles, reports } = reportsDuDecoupage();
  const cetteAnnee = new Date().getUTCFullYear();
  for (let annee = cetteAnnee; annee >= cetteAnnee - 3; annee--) {
    const archive = join(cache, `sispea-composition-${service.toLowerCase()}-${annee}.zip`);
    try {
      // Un exercice pas encore publié répond 500 : une seule requête pour le savoir, sans
      // les huit essais du téléchargeur, qui chargeraient le serveur pour rien.
      const tete = await fetch(ADRESSE(service, annee), { method: 'HEAD', signal: AbortSignal.timeout(30_000) }).catch(() => null);
      if (!tete?.ok) continue;
      await telecharger(ADRESSE(service, annee), archive);
      const wb = XLSX.read(await classeur(archive), { type: 'buffer' });
      const brutes = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true });
      if (brutes.length <= 1000) continue;
      const entete = (brutes[0] as unknown[]).map((h) => String(h ?? '').trim());
      const c = {
        insee: 'Code INSEE de la commune adhérente',
        adhesion: "Type d'adhésion",
        entite: "Nom de l'entité de gestion à laquelle la commune adhère",
        idEntite: "Identifiant SISPEA de l'entité de gestion à laquelle la commune adhère",
        collectivite: "Nom de la collectivité de l'entité de gestion à laquelle la commune adhère",
        siren: 'N° SIREN',
        mode: 'Type du mode de gestion',
        statut: "Statut de l'opérateur",
        operateur: "Nom de l'opérateur",
        debut: 'Date de début du mode de gestion',
        fin: 'Date de fin du mode de gestion',
        ...(service === 'AEP' ? { distribution: 'Distribution' } : {}),
      };
      const col = Object.fromEntries(Object.entries(c).map(([n, titre]) => [n, entete.indexOf(titre)])) as Record<keyof typeof c | 'distribution', number>;
      const manquantes = Object.entries(col).filter(([, i]) => i < 0).map(([n]) => n);
      if (manquantes.length) {
        dire(`  SISPEA ${service} ${annee} : colonnes absentes (${manquantes.join(', ')}) — le fichier a changé de forme.`);
        continue;
      }
      const lignes: LigneComposition[] = [];
      for (const l of brutes.slice(1)) {
        const brut = String(l[col.insee] ?? '').trim().padStart(5, '0');
        if (!/^[0-9AB]{5}$/.test(brut)) continue;
        const code = communeDe(actuelles.has(brut) ? brut : (reports.get(brut) ?? ''));
        if (!code) continue;
        lignes.push({
          code,
          adhesion: texte(l[col.adhesion]),
          entite: texte(l[col.entite]),
          idEntite: texte(l[col.idEntite]),
          collectivite: texte(l[col.collectivite]),
          siren: String(l[col.siren] ?? '').replace(/\D/g, ''),
          distribution: service !== 'AEP' || texte(l[col.distribution]) === 'Oui',
          mode: texte(l[col.mode]),
          statut: texte(l[col.statut]),
          operateur: texte(l[col.operateur]),
          debut: dateTableur(l[col.debut]),
          fin: dateTableur(l[col.fin]),
        });
      }
      return { annee, lignes };
    } catch (e) {
      // L'exercice suivant, plus ancien.
      dire(`  SISPEA ${service} ${annee} : ${(e as Error).message}`);
    }
  }
  return null;
}

export async function collecterAssainissement(
  telecharger: (url: string, vers: string) => Promise<void>,
  cache: string,
  dire: (m: string) => void,
): Promise<Assainissement | null> {
  const communes = new Map<string, [ServiceCommune[], ServiceCommune[]]>();
  const exercices = {} as Record<Service, number>;

  for (const [rang, service] of SERVICES.entries()) {
    const lu = await composition(service, telecharger, cache, dire);
    if (!lu) return indisponible(dire, `Assainissement : la composition communale « ${service} » de SISPEA est introuvable.`);
    exercices[service] = lu.annee;
    for (const l of lu.lignes) {
      const s: ServiceCommune = [l.entite, l.collectivite, l.siren, l.mode, l.statut, l.operateur, l.debut, l.fin];
      if (!communes.has(l.code)) communes.set(l.code, [[], []]);
      const liste = communes.get(l.code)![rang];
      // Une commune desservie par plusieurs secteurs d'un même service n'en voit qu'un par entité.
      if (!liste.some((x) => x[0] === s[0] && x[2] === s[2])) liste.push(s);
    }
    const dsp = [...communes.values()].filter((x) => x[rang].some((s) => /d[ée]l[ée]gation/i.test(s[3]))).length;
    dire(
      `Assainissement ${service === 'AC' ? 'collectif' : 'non collectif'} ${lu.annee} : ${lu.lignes.length.toLocaleString('fr-FR')} lignes, ` +
        `${[...communes.values()].filter((x) => x[rang].length > 0).length.toLocaleString('fr-FR')} communes, ` +
        `dont ${dsp.toLocaleString('fr-FR')} en délégation.`,
    );
  }
  return { exercices, maj: new Date().toISOString().slice(0, 10), communes };
}

export function ecrireAssainissement(sortie: string, a: Assainissement): number {
  return ecrireParDepartement(sortie, 'assainissement', a.communes, () => ({ maj: a.maj, exercices: a.exercices }));
}

// Lancé seul.
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { telecharger, cache, sortie } = telechargerSiAbsent(join(fileURLToPath(new URL('.', import.meta.url)), '..'));
  const a = await collecterAssainissement(telecharger, cache, console.log);
  if (a) console.log(`${ecrireAssainissement(sortie, a)} départements écrits.`);
}
