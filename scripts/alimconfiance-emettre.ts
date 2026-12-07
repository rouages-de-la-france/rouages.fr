/**
 * Les résultats des contrôles sanitaires des établissements alimentaires,
 * d'après Alim'confiance, le dispositif du ministère de l'Agriculture
 * (data.gouv.fr, jeu 5593aab9c751df35d8a453ba ; données sur
 * dgal.opendatasoft.com, Licence Ouverte).
 *
 * La publication est prévue par les articles D. 231-3-8 à D. 231-3-12 du code
 * rural et de la pêche maritime (décret n° 2016-1750 du 15 décembre 2016) :
 * le nom de l'établissement, son adresse, la date du dernier contrôle et l'un
 * des quatre niveaux d'hygiène, pendant un an à compter du contrôle.
 *
 * Décision du 7 décembre 2026, justifiée dans `docs/07-risques.md` et reprise
 * dans `CLAUDE.md` : la règle des opérateurs bio et des entreprises RGE. Un
 * établissement est nommé par le libellé qu'Alim'confiance publie quand son
 * exploitant est une personne morale, ou un entrepreneur individuel
 * diffusible au répertoire SIRENE ; sinon — diffusion partielle, SIREN
 * inconnu du répertoire, opposition de `retraits.yaml` — par son seul SIREN.
 * Ni adresse, ni suites administratives : l'activité, la date et le niveau.
 * Un contrôle de plus d'un an n'est pas repris.
 *
 * Le fichier se lit par le lien que data.gouv.fr donne comme ressource
 * principale du jeu, une fois par ingestion. Le robots.txt du portail refuse
 * ce chemin aux robots d'exploration ; la collecte ne parcourt aucune page, et
 * ce téléchargement ciblé d'un fichier publié pour être réutilisé est une
 * décision du mainteneur (7 décembre 2026, `docs/07-risques.md`).
 *
 * Lancé seul — `tsx scripts/alimconfiance-emettre.ts` —, il réécrit les
 * fichiers `public/territoires/dep/XX-alimconfiance.json`.
 */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { diffusionSirene } from './sirene-noms.ts';
import { retraits } from './retraits.ts';
import { codeCommune, communeDe, ecrireParDepartement, telechargerSiAbsent } from './par-departement.ts';
import { indisponible } from './echecs.ts';

export const JEU = '5593aab9c751df35d8a453ba';
export const EXPORT =
  'https://dgal.opendatasoft.com/explore/dataset/export_alimconfiance/download/?format=csv&timezone=Europe/Berlin&use_labels_for_header=true';
const MINIMUM = 30_000;

/** Les quatre niveaux de l'article D. 231-3-11, dans l'ordre du fichier (code 1 à 4). */
export const NIVEAUX = ['Très satisfaisant', 'Satisfaisant', 'À améliorer', 'À corriger de manière urgente'];

/**
 * Un contrôle : le nom (null quand l'établissement n'est montré que par son
 * SIREN), le SIREN, l’indice de l’activité, la date (ISO) et l'indice du niveau.
 */
export type Controle = [string | null, string, number, string, number];

export interface Alimconfiance {
  maj: string;
  activites: string[];
  communes: Map<string, Controle[]>;
}

/** Un CSV à point-virgule et guillemets, en lignes de champs. */
function lignes(texte: string): string[][] {
  const out: string[][] = [];
  let champ = '';
  let ligne: string[] = [];
  let dans = false;
  for (let i = 0; i < texte.length; i++) {
    const c = texte[i];
    if (dans) {
      if (c === '"' && texte[i + 1] === '"') {
        champ += '"';
        i++;
      } else if (c === '"') dans = false;
      else champ += c;
    } else if (c === '"') dans = true;
    else if (c === ';') {
      ligne.push(champ);
      champ = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && texte[i + 1] === '\n') i++;
      ligne.push(champ);
      out.push(ligne);
      ligne = [];
      champ = '';
    } else champ += c;
  }
  if (champ || ligne.length) {
    ligne.push(champ);
    out.push(ligne);
  }
  return out;
}

const propre = (s: string) => s.replace(/\s+/g, ' ').trim();

/** La date d'il y a un an, au jour près : un contrôle plus ancien n'est plus publié. */
export function limiteUnAn(aujourdhui: string): string {
  const d = new Date(`${aujourdhui}T12:00:00Z`);
  d.setUTCFullYear(d.getUTCFullYear() - 1);
  return d.toISOString().slice(0, 10);
}

export async function collecterAlimconfiance(
  texte: (url: string) => Promise<string>,
  dire: (m: string) => void,
  aujourdhui = new Date().toISOString().slice(0, 10),
): Promise<Alimconfiance | null> {
  const l = lignes((await texte(EXPORT)).replace(/^﻿/, ''));
  const tete = l[0] ?? [];
  const col = (n: string) => tete.indexOf(n);
  const [iLib, iSiret, iAct, iDate, iCode, iCom] = ['APP_Libelle_etablissement', 'SIRET', 'APP_Libelle_activite_etablissement', 'Date_inspection', 'APP_Code_synthese_eval_sanit', 'Code_commune'].map(col);
  if ([iLib, iSiret, iAct, iDate, iCode, iCom].some((i) => i < 0)) throw new Error('Alim’confiance : l’export a changé de forme');
  const corps = l.slice(1).filter((r) => r.length > 1);
  if (corps.length < MINIMUM) return indisponible(dire, `Alim’confiance : ${corps.length} contrôles lus, on garde l’ingestion précédente.`);

  const limite = limiteUnAn(aujourdhui);
  type Brut = { lib: string; siren: string; act: string; date: string; niveau: number; code: string };
  const bruts: Brut[] = [];
  let anciens = 0;
  let rejetes = 0;
  for (const r of corps) {
    const siret = (r[iSiret] ?? '').trim();
    const niveau = Number(r[iCode]) - 1;
    const date = (r[iDate] ?? '').slice(0, 10);
    const code = codeCommune(r[iCom] ?? '');
    if (!/^\d{14}$/.test(siret) || !(niveau >= 0 && niveau < 4) || !/^\d{4}-\d\d-\d\d$/.test(date) || !/^(\d[\dAB]\d{3})$/.test(code)) {
      rejetes++;
      continue;
    }
    if (date < limite) {
      anciens++;
      continue;
    }
    bruts.push({ lib: propre(r[iLib] ?? ''), siren: siret.slice(0, 9), act: propre((r[iAct] ?? '').split('|').join(', ')), date, niveau, code: communeDe(code) });
  }

  dire(`Alim’confiance : ${bruts.length.toLocaleString('fr-FR')} contrôles de moins d’un an ; exploitants relus à SIRENE…`);
  const { noms } = await diffusionSirene(texte, bruts.map((b) => b.siren), dire);
  const opposes = retraits().entreprises;

  const activites: string[] = [];
  const indiceActivite = new Map<string, number>();
  const communes = new Map<string, Controle[]>();
  let parSiren = 0;
  for (const b of bruts) {
    // Le refus est le cas par défaut : inconnu de SIRENE, non diffusible, ou opposé.
    const connu = noms.get(b.siren);
    const nom = connu && !opposes.has(b.siren) ? b.lib || connu.nom : null;
    if (!nom) parSiren++;
    let a = indiceActivite.get(b.act);
    if (a === undefined) {
      a = activites.length;
      activites.push(b.act);
      indiceActivite.set(b.act, a);
    }
    communes.set(b.code, [...(communes.get(b.code) ?? []), [nom, b.siren, a, b.date, b.niveau]]);
  }
  // Le plus récent d'abord, puis par nom.
  for (const c of communes.values()) c.sort((x, y) => y[3].localeCompare(x[3]) || (x[0] ?? x[1]).localeCompare(y[0] ?? y[1], 'fr'));
  dire(
    `Alim’confiance : ${bruts.length.toLocaleString('fr-FR')} contrôles dans ${communes.size.toLocaleString('fr-FR')} communes, ` +
      `${parSiren.toLocaleString('fr-FR')} sous le SIREN seul ; ${anciens} de plus d’un an et ${rejetes} incomplets écartés.`,
  );
  return { maj: aujourdhui, activites, communes };
}

export function ecrireAlimconfiance(sortie: string, x: Alimconfiance): number {
  return ecrireParDepartement(sortie, 'alimconfiance', x.communes, () => ({ maj: x.maj, activites: x.activites, niveaux: NIVEAUX }));
}

// Lancé seul.
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { sortie, obstine } = telechargerSiAbsent(join(fileURLToPath(new URL('.', import.meta.url)), '..'));
  const x = await collecterAlimconfiance(async (url) => (await obstine(url)).text(), console.log);
  if (x) console.log(`${ecrireAlimconfiance(sortie, x)} départements écrits.`);
}
