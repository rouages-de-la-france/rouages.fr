/**
 * Le collège de secteur de chaque commune, et les lycées sur place : leur
 * indice de position sociale et leurs résultats au baccalauréat.
 *
 * **Le collège de secteur** vient de la carte scolaire des collèges publics,
 * que le conseil départemental arrête (article L213-1 du code de l'éducation)
 * et que le ministère rassemble à partir des fichiers d'Affelnet 6e. Une
 * commune y tient en une ligne quand elle relève en entier du ou des mêmes
 * collèges ; sinon le fichier descend à la rue et au numéro, et chaque commune
 * partagée a son fichier `college-rues/<commune>.json`, que la page charge
 * quand on y cherche une adresse. Des départements n'y sont pas : leur absence
 * ne dit rien.
 *
 * **Les lycées** : l'IPS de l'établissement, comparé aux références que le
 * ministère publie pour le même type de lycée et le même secteur, et les
 * indicateurs de valeur ajoutée des lycées (IVAL) de la DEPP, voie générale et
 * technologique d'une part, professionnelle d'autre part, dernière session.
 * Une commune sans lycée public a les plus proches, à vol d'oiseau depuis son centre.
 *
 * Lancé seul — `tsx scripts/secondaire-emettre.ts` —, il réécrit les fichiers
 * `public/territoires/dep/XX-secondaire.json` et `public/territoires/college-rues/`.
 */
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { codeCommune, communeDe, departementDe, ecrireParDepartement, reportsDuDecoupage, telechargerSiAbsent } from './par-departement.ts';
import { nomEtablissement } from '../src/vues/nom-ecole.ts';
import { indisponible } from './echecs.ts';
import { km } from './proximite-emettre.ts';

const API = 'https://data.education.gouv.fr/api/explore/v2.1/catalog/datasets';
export const JEU_CARTE = 'fr-en-carte-scolaire-colleges-publics';
export const JEU_IPS_LYCEES = 'fr-en-ips-lycees-ap2023';
export const JEUX_IVAL = { gt: 'fr-en-indicateurs-de-resultat-des-lycees-gt_v2', pro: 'fr-en-indicateurs-de-resultat-des-lycees-pro_v2' } as const;

/** Un collège : nom, code et nom de sa commune, téléphone, et son autre nom quand l'annuaire et les indices ne s'accordent pas. */
export type College = [nom: string, commune: string, communeNom: string, telephone: string, autre?: string];
/** Le secteur d'une commune : 1 si elle en relève en entier, et les UAI de ses collèges. */
export type Secteur = [entier: 0 | 1, uai: string[]];
/** Le bac dans une voie : candidats, réussite (%), sa valeur ajoutée, accès de la seconde au bac (%), sa valeur ajoutée, mentions (%), leur valeur ajoutée. */
export type Bac = (number | null)[];
export type TypeLycee = 'LEGT' | 'LPO' | 'LP';
/** Un lycée : UAI, nom, secteur, type, IPS (établissement, département, France), bac général et technologique, bac professionnel, et son autre nom. */
export type Lycee = [uai: string, nom: string, secteur: 'public' | 'privé', type: TypeLycee | '', ips: [number | null, number | null, number | null], gt: Bac | null, pro: Bac | null, autre?: string];
/** Un lycée des environs : UAI et distance au centre de la commune, en kilomètres. */
export type Proche = [uai: string, km: number];
export type SecondaireCommune = { s?: Secteur; l?: Lycee[]; p?: Proche[] };
/** Un lycée tel que ses voisins le citent : nom, commune, son nom, secteur, voies (1 générale et technologique, 2 professionnelle, 3 les deux), autre nom. */
export type Voisin = [nom: string, commune: string, communeNom: string, secteur: 'public' | 'privé', voies: 1 | 2 | 3, autre?: string];
/** Les numéros d'une rue qui relèvent d'un collège : son rang, du numéro, au numéro (0 : sans borne), et la parité quand elle compte. */
export type Troncon = [college: number, de: number, a: number, parite?: 'P' | 'I'];
/** Les rues d'une commune partagée : un rang de collège quand la rue entière en relève, sinon ses tronçons. */
export interface RuesCommune {
  u: College[];
  r: Record<string, number | Troncon[]>;
}

export interface Secondaire {
  maj: string;
  /** Le jour où la carte scolaire a été publiée. */
  carte: string;
  rentree: string;
  session: string;
  communes: Map<string, SecondaireCommune>;
  colleges: Map<string, College>;
  voisins: Map<string, Voisin>;
  /** `null` : la carte des rues n'est pas venue, les fichiers précédents restent. */
  rues: Map<string, RuesCommune> | null;
}

type Ligne = Record<string, unknown>;
const texte = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const nombre = (v: unknown): number | null => {
  const n = typeof v === 'string' && v.trim() ? Number(v.replace(',', '.')) : v;
  return typeof n === 'number' && Number.isFinite(n) ? n : null;
};

/** Les secteurs, commune par commune. Une commune notée tantôt entière, tantôt non, est tenue pour partagée. */
export function lireSecteurs(lignes: Ligne[], actuelle: (code: string) => string | null): Map<string, Secteur> {
  const vus = new Map<string, { entier: boolean; sources: Set<string>; n: Map<string, number> }>();
  for (const l of lignes) {
    const brut = codeCommune(texte(l.code_insee));
    const code = actuelle(brut);
    const uai = texte(l.code_rne);
    if (!code || !/^\d{7}[A-Z]$/.test(uai)) continue;
    const v = vus.get(code) ?? vus.set(code, { entier: true, sources: new Set(), n: new Map() }).get(code)!;
    if (texte(l.secteur_unique) !== 'O') v.entier = false;
    v.sources.add(`${brut} ${uai}`);
    v.n.set(uai, (v.n.get(uai) ?? 0) + (nombre(l.n) ?? 1));
  }
  const sortie = new Map<string, Secteur>();
  for (const [code, v] of vus) {
    // Une commune nouvelle dont les anciennes communes n'ont pas le même collège est partagée, elle aussi.
    const anciennes = new Map<string, string[]>();
    for (const s of [...v.sources].sort()) {
      const [c, u] = s.split(' ');
      anciennes.set(c, [...(anciennes.get(c) ?? []), u]);
    }
    const memes = new Set([...anciennes.values()].map((x) => x.join())).size === 1;
    sortie.set(code, [v.entier && memes ? 1 : 0, [...v.n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([u]) => u)]);
  }
  return sortie;
}

/** Les rues des communes partagées, d'après les lignes « secteur non unique » de la carte. */
export function lireRues(lignes: Ligne[], actuelle: (code: string) => string | null, colleges: Map<string, College>): Map<string, RuesCommune> {
  const parCommune = new Map<string, Map<string, Map<string, [string, number, number, string]>>>();
  const perdues = new Set<string>();
  for (const l of lignes) {
    const code = actuelle(codeCommune(texte(l.code_insee)));
    const uai = texte(l.code_rne);
    const rue = [texte(l.type_et_libelle), texte(l.lieu_dit)].filter(Boolean).join(', ').replace(/\s+/g, ' ');
    if (!code || !rue) continue;
    // Une rue dont on tairait un des collèges enverrait au mauvais : toute la commune est écartée.
    if (!colleges.has(uai)) perdues.add(code);
    const p = texte(l.parite);
    const de = nombre(l.n_de_voie_debut) ?? 0;
    const a = nombre(l.n_de_voie_fin) ?? 0;
    const t: [string, number, number, string] = [uai, de <= (p === 'P' ? 2 : 1) ? 0 : de, a >= 999 ? 0 : a, p === 'P' || p === 'I' ? p : ''];
    const rues = parCommune.get(code) ?? parCommune.set(code, new Map()).get(code)!;
    (rues.get(rue) ?? rues.set(rue, new Map()).get(rue)!).set(t.join(), t);
  }
  const sortie = new Map<string, RuesCommune>();
  for (const [code, rues] of parCommune) {
    if (perdues.has(code)) continue;
    const uais = [...new Set([...rues.values()].flatMap((m) => [...m.values()].map((t) => t[0])))].sort();
    const r: RuesCommune['r'] = {};
    for (const rue of [...rues.keys()].sort()) {
      const t = [...rues.get(rue)!.values()];
      if (new Set(t.map((x) => x[0])).size === 1 && t.some(([, de, a, p]) => !de && !a && !p)) r[rue] = uais.indexOf(t[0][0]);
      else {
        r[rue] = t
          .sort((x, y) => x[1] - y[1] || x[2] - y[2] || x[3].localeCompare(y[3]) || x[0].localeCompare(y[0]))
          .map(([uai, de, a, p]) => (p ? [uais.indexOf(uai), de, a, p as 'P' | 'I'] : [uais.indexOf(uai), de, a]));
      }
    }
    sortie.set(code, { u: uais.map((u) => colleges.get(u)!), r });
  }
  return sortie;
}

/** Les lycées à citer dans une commune qui n'en a pas de public : deux généraux ou technologiques et un professionnel, publics, et un privé. */
export function lyceesProches(centre: [number, number], lycees: { uai: string; x: number; y: number; prive: boolean; voies: number }[]): Proche[] {
  const tries = lycees.map((l) => ({ ...l, d: km(centre[0], centre[1], l.x, l.y) })).sort((a, b) => a.d - b.d || a.uai.localeCompare(b.uai));
  const pris = new Set<string>();
  const garder = (n: number, test: (l: (typeof tries)[number]) => boolean) => {
    for (const l of tries.filter(test).slice(0, n)) pris.add(l.uai);
  };
  garder(2, (l) => !l.prive && (l.voies & 1) > 0);
  garder(1, (l) => !l.prive && (l.voies & 2) > 0);
  garder(1, (l) => l.prive);
  return tries.filter((l) => pris.has(l.uai)).map((l) => [l.uai, Math.round(l.d)]);
}

export function lireBac(l: Ligne): Bac {
  return ['presents_total', 'taux_reu_total', 'va_reu_total', 'taux_acces_2nde', 'va_acces_2nde', 'taux_men_total', 'va_men_total'].map((c) => nombre(l[c]));
}

export function lireLycees(ips: Ligne[], gt: Ligne[], pro: Ligne[], actuelle: (code: string) => string | null): Map<string, Lycee[]> {
  const parUai = new Map<string, { code: string; l: Lycee }>();
  const secteur = (v: unknown) => (/priv/i.test(texte(v)) ? ('privé' as const) : ('public' as const));
  for (const x of ips) {
    const code = actuelle(codeCommune(texte(x.code_insee_de_la_commune)));
    const type = texte(x.type_de_lycee) as TypeLycee;
    if (!code || !['LEGT', 'LPO', 'LP'].includes(type)) continue;
    const s = secteur(x.secteur);
    const ref = (ou: string) => nombre(x[`ips_${ou}_${type.toLowerCase()}_${s === 'privé' ? 'prive' : 'public'}`]);
    parUai.set(texte(x.uai), { code, l: [texte(x.uai), texte(x.nom_de_l_etablissement), s, type, [nombre(x.ips_etab), ref('departemental'), ref('national')], null, null] });
  }
  for (const [rang, lignes] of [[5, gt], [6, pro]] as const) {
    for (const x of lignes) {
      const uai = texte(x.uai);
      const code = actuelle(codeCommune(texte(x.code_commune)));
      const bac = lireBac(x);
      if (!code || bac.every((v) => v === null)) continue;
      const e = parUai.get(uai) ?? parUai.set(uai, { code, l: [uai, texte(x.libelle_uai), secteur(x.secteur), '', [null, null, null], null, null] }).get(uai)!;
      e.l[rang] = bac;
    }
  }
  const sortie = new Map<string, Lycee[]>();
  for (const { code, l } of parUai.values()) {
    if (l[4][0] === null && !l[5] && !l[6]) continue;
    sortie.set(code, [...(sortie.get(code) ?? []), l]);
  }
  return sortie;
}

/** Le centre de chaque commune, en millièmes de degré, écrit par `proximite-emettre.ts`. */
function centres(): Map<string, [number, number]> {
  const territoires = fileURLToPath(new URL('../public/territoires', import.meta.url));
  const index = JSON.parse(readFileSync(join(territoires, 'index.json'), 'utf8')) as { c: [string, ...unknown[]][] };
  const { c } = JSON.parse(readFileSync(join(territoires, 'proximite', 'centres.json'), 'utf8')) as { c: (number | null)[] };
  // Au changement de découpage, les centres datent encore de l'ancienne liste : ils la suivraient de travers.
  if (c.length !== 2 * index.c.length) throw new Error('les centres des communes ne suivent plus leur liste ; `proximite-emettre.ts` les refait');
  const m = new Map<string, [number, number]>();
  index.c.forEach(([code], i) => {
    const [x, y] = [c[2 * i], c[2 * i + 1]];
    if (x != null && y != null) m.set(code, [x, y]);
  });
  return m;
}

export async function collecterSecondaire(lireJson: (url: string) => Promise<unknown>, dire: (m: string) => void): Promise<Secondaire | null> {
  const exporter = async (jeu: string, params: Record<string, string>) => {
    const r = (await lireJson(`${API}/${jeu}/exports/json?${new URLSearchParams(params)}`)) as Ligne[];
    if (!Array.isArray(r)) throw new Error(`${jeu} : la réponse n’est pas une liste`);
    return r;
  };
  const derniere = async (jeu: string, champ: string) => {
    const r = (await lireJson(`${API}/${jeu}/records?${new URLSearchParams({ select: champ, group_by: champ, order_by: `${champ} desc`, limit: '1' })}`)) as { results?: Ligne[] };
    const x = texte(r.results?.[0]?.[champ]);
    if (!x) throw new Error(`${jeu} : aucune valeur de « ${champ} »`);
    return x;
  };
  try {
    const { actuelles, reports } = reportsDuDecoupage();
    const actuelle = (brut: string) => {
      const c = communeDe(brut);
      return actuelles.has(c) ? c : (reports.get(c) ?? null);
    };
    const rentree = await derniere(JEU_IPS_LYCEES, 'rentree_scolaire');
    const [sGt, sPro] = await Promise.all(Object.values(JEUX_IVAL).map((j) => derniere(j, 'annee')));
    // Les deux voies se lisent ensemble : une session publiée pour une seule attend l'autre.
    const session = [sGt.slice(0, 4), sPro.slice(0, 4)].sort()[0];
    const fiche = (await lireJson(`${API}/${JEU_CARTE}`)) as { metas?: { default?: { modified?: string } } };
    const carte = texte(fiche.metas?.default?.modified).slice(0, 10);
    const secteurs = lireSecteurs(await exporter(JEU_CARTE, { select: 'code_insee,code_rne,secteur_unique,count(*) as n', group_by: 'code_insee,code_rne,secteur_unique' }), actuelle);
    const bac = 'uai,libelle_uai,secteur,code_commune,presents_total,taux_reu_total,va_reu_total,taux_acces_2nde,va_acces_2nde,taux_men_total,va_men_total';
    const lycees = lireLycees(
      await exporter(JEU_IPS_LYCEES, { where: `rentree_scolaire="${rentree}"` }),
      await exporter(JEUX_IVAL.gt, { select: bac, where: `annee=date'${session}'` }),
      await exporter(JEUX_IVAL.pro, { select: bac, where: `annee=date'${session}'` }),
      actuelle,
    );
    // L'annuaire donne la commune, le numéro et un nom bien écrit ; les indices ont parfois un nom plus récent (Le Mayet-de-Montagne, 2026).
    const noms = new Map<string, string>();
    const rentreeColleges = await derniere('fr-en-ips-colleges-ap2023', 'rentree_scolaire');
    for (const l of await exporter('fr-en-ips-colleges-ap2023', { select: 'uai,nom_de_l_etablissement', where: `rentree_scolaire="${rentreeColleges}"` })) noms.set(texte(l.uai), texte(l.nom_de_l_etablissement));
    const colleges = new Map<string, College>();
    const annuaire = new Map<string, string>();
    const positions = new Map<string, [x: number, y: number]>();
    const communesNoms = new Map<string, string>();
    for (const l of await exporter('fr-en-annuaire-education', { select: 'identifiant_de_l_etablissement,nom_etablissement,code_commune,nom_commune,telephone,latitude,longitude', where: 'type_etablissement in ("Collège","Lycée")' })) {
      const uai = texte(l.identifiant_de_l_etablissement);
      const commune = actuelle(codeCommune(texte(l.code_commune)));
      annuaire.set(uai, texte(l.nom_etablissement));
      const [lat, lon] = [nombre(l.latitude), nombre(l.longitude)];
      if (lat !== null && lon !== null) positions.set(uai, [lon * 1000, lat * 1000]);
      if (!commune) continue;
      communesNoms.set(uai, texte(l.nom_commune));
      const { nom, autre } = nomEtablissement(uai, noms.get(uai) ?? '', texte(l.nom_etablissement));
      const college: College = [nom, commune, texte(l.nom_commune), texte(l.telephone)];
      if (autre) college.push(autre);
      colleges.set(uai, college);
    }
    for (const liste of lycees.values()) {
      for (const l of liste) {
        const { nom, autre } = nomEtablissement(l[0], l[1], annuaire.get(l[0]) ?? '');
        l[1] = nom;
        if (autre) l[7] = autre;
      }
      liste.sort((a, b) => a[1].localeCompare(b[1], 'fr') || a[0].localeCompare(b[0]));
    }
    const communes = new Map<string, SecondaireCommune>();
    let sansNom = 0;
    for (const [code, [entier, uais]] of secteurs) {
      const connus = uais.filter((u) => colleges.has(u));
      // Un collège que l'annuaire ne connaît plus : on ne peut pas dire lequel, donc pas non plus que la liste est entière.
      if (connus.length < uais.length) sansNom++;
      else communes.set(code, { s: [entier, connus] });
    }
    for (const [code, l] of lycees) communes.set(code, { ...communes.get(code), l });
    const voisins = new Map<string, Voisin>();
    const situes: Parameters<typeof lyceesProches>[1] = [];
    for (const [code, liste] of lycees) {
      for (const [uai, nom, secteur, type, , gt, pro, autre] of liste) {
        const ou = positions.get(uai);
        const voies = ((type === 'LEGT' || type === 'LPO' || gt ? 1 : 0) | (type === 'LP' || type === 'LPO' || pro ? 2 : 0)) as 0 | 1 | 2 | 3;
        if (!ou || !voies) continue;
        situes.push({ uai, x: ou[0], y: ou[1], prive: secteur === 'privé', voies });
        voisins.set(uai, autre ? [nom, code, communesNoms.get(uai) ?? '', secteur, voies, autre] : [nom, code, communesNoms.get(uai) ?? '', secteur, voies]);
      }
    }
    for (const [code, centre] of centres()) {
      const sur = lycees.get(code) ?? [];
      if (sur.some((l) => l[2] === 'public')) continue;
      const place = new Set(sur.map((l) => l[0]));
      communes.set(code, { ...communes.get(code), p: lyceesProches(centre, place.size ? situes.filter((l) => !place.has(l.uai)) : situes) });
    }
    let rues: Secondaire['rues'] = null;
    try {
      const lignes = await exporter(JEU_CARTE, { select: 'code_insee,code_rne,type_et_libelle,lieu_dit,n_de_voie_debut,n_de_voie_fin,parite', where: 'secteur_unique="N"', limit: '-1' });
      rues = lireRues(lignes, actuelle, colleges);
      if (rues.size < 900) throw new Error(`${rues.size} communes seulement`);
    } catch (e) {
      rues = null;
      dire(`Rues de la carte scolaire non lues (${(e as Error).message}) : les fichiers précédents restent en place.`);
    }
    const nLycees = [...lycees.values()].reduce((s, l) => s + l.length, 0);
    if (secteurs.size < 28_000 || nLycees < 3_000) throw new Error(`${secteurs.size} communes et ${nLycees} lycées seulement`);
    dire(`Collège de secteur (carte publiée le ${carte}) : ${secteurs.size.toLocaleString('fr-FR')} communes, dont ${sansNom} écartées faute de nom ; ${nLycees.toLocaleString('fr-FR')} lycées, rentrée ${rentree}, bac ${session} ; ${rues ? `les rues de ${rues.size} communes partagées` : 'sans les rues'}.`);
    return { maj: new Date().toISOString().slice(0, 10), carte, rentree, session, communes, colleges, voisins, rues };
  } catch (e) {
    return indisponible(dire, `Collège de secteur et lycées indisponibles (${(e as Error).message}) : les fichiers de l’ingestion précédente restent en place.`);
  }
}

export function ecrireSecondaire(sortie: string, d: Secondaire): number {
  const parDep = new Map<string, { u: Record<string, College>; y: Record<string, Voisin> }>();
  for (const [code, { s, p }] of d.communes) {
    const dep = departementDe(code);
    const x = parDep.get(dep) ?? parDep.set(dep, { u: {}, y: {} }).get(dep)!;
    for (const uai of s?.[1] ?? []) x.u[uai] = d.colleges.get(uai)!;
    for (const [uai] of p ?? []) x.y[uai] = d.voisins.get(uai)!;
  }
  const trie = <T>(u: Record<string, T>) => Object.fromEntries(Object.entries(u).sort(([a], [b]) => a.localeCompare(b)));
  if (d.rues) {
    const dossier = join(sortie, 'college-rues');
    mkdirSync(dossier, { recursive: true });
    for (const f of readdirSync(dossier)) if (!d.rues.has(f.replace('.json', ''))) rmSync(join(dossier, f));
    for (const [code, r] of d.rues) writeFileSync(join(dossier, `${code}.json`), JSON.stringify(r));
  }
  return ecrireParDepartement(sortie, 'secondaire', d.communes, (dep) => ({ maj: d.maj, carte: d.carte, rentree: d.rentree, session: d.session, u: trie(parDep.get(dep)?.u ?? {}), y: trie(parDep.get(dep)?.y ?? {}) }));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { lireJson, sortie } = telechargerSiAbsent(join(fileURLToPath(new URL('.', import.meta.url)), '..'));
  const d = await collecterSecondaire(lireJson, console.log);
  if (d) console.log(`${ecrireSecondaire(sortie, d)} départements écrits.`);
}
