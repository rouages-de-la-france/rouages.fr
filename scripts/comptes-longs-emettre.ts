/**
 * Les comptes des communes sur vingt-six ans, de 2000 à aujourd'hui, d'après
 * les « comptes individuels des communes » de la DGFiP (data.economie.gouv.fr,
 * Licence Ouverte 2.0).
 *
 * Une série à part, qui ne se recolle pas aux repères de l'OFGL : la DGFiP
 * donne le **budget principal seul**, l'OFGL le budget consolidé, budgets
 * annexes compris, et leurs postes ne se recouvrent pas tous. On prend donc
 * la DGFiP de bout en bout, sur cinq postes dont le nom et le libellé n'ont
 * pas changé de 2000 à 2025 (maquette `Maquette_commune.ods` de chaque jeu,
 * relue le 9 décembre 2026) :
 *
 * - `prod`   total des produits de fonctionnement ;
 * - `charge` total des charges de fonctionnement ;
 * - `dgf`    dotation globale de fonctionnement ;
 * - `equip`  dépenses d'équipement ;
 * - `dette`  encours de la dette au 31 décembre.
 *
 * Les montants sans préfixe sont en milliers d'euros. Les euros par habitant
 * se recalculent ici, sur la population légale que la DGFiP retient
 * (`pop1`) : celle du recensement de 1999 jusqu'en 2008, celle du recensement
 * rénové depuis 2009 — une rupture que la page signale.
 *
 * Les communes qui ont fusionné depuis sont additionnées sous leur code
 * actuel, d'après le découpage administratif (`reportsDuDecoupage`) : la
 * série d'une commune nouvelle commence avec celles qu'elle réunit, et
 * l'année de la fusion est gardée pour la page.
 *
 * Le code INSEE se recompose : `dep` sur trois caractères (« 003 », « 02A »)
 * et `icom` ; outre-mer, `dep` vaut 101 à 106 et le code est « 97 » + `icom`.
 *
 * Lancé seul — `npx tsx scripts/comptes-longs-emettre.ts` —, il réécrit les
 * fichiers `dep/XX-comptes-longs.json`.
 */
import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { reportsDuDecoupage } from './par-departement.ts';

const BASE = 'https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets';
/** Les jeux, du plus ancien au plus récent ; chacun couvre une ou plusieurs années. */
const PREFIXE = 'comptes-individuels-des-communes-fichier-global-';
export const POSTES = [
  { champ: 'prod', nom: 'Produits de fonctionnement' },
  { champ: 'charge', nom: 'Charges de fonctionnement' },
  { champ: 'dgf', nom: 'Dotation globale de fonctionnement' },
  { champ: 'equip', nom: 'Dépenses d’équipement' },
  { champ: 'dette', nom: 'Encours de la dette' },
] as const;
export const DEBUT = 2000;

/** Les jeux publiés, cherchés au catalogue : un nouveau millésime s'ajoute de lui-même. */
async function jeux(json: <T>(url: string) => Promise<T>): Promise<string[]> {
  const url = `${BASE}?where=${encodeURIComponent(`dataset_id like "${PREFIXE}*"`)}&limit=100&select=dataset_id`;
  const r = await json<{ results: { dataset_id: string }[] }>(url);
  const ids = r.results.map((x) => x.dataset_id).filter((id) => id.startsWith(PREFIXE));
  if (ids.length < 10) throw new Error(`seulement ${ids.length} jeux de comptes individuels des communes au catalogue`);
  return ids.sort();
}

/** Le code INSEE d'une ligne, ou null. */
export function codeInsee(dep: string, icom: string): string | null {
  const d = String(dep ?? '').trim();
  const i = String(icom ?? '').trim().padStart(3, '0');
  if (!d || !/^\d{3}$/.test(i)) return null;
  if (/^10[1-6]$/.test(d)) return `97${i}`;
  if (/^0(2A|2B)$/.test(d)) return `${d.slice(1)}${i}`;
  if (/^0\d\d$/.test(d)) return `${d.slice(1)}${i}`;
  return null;
}

/**
 * Les communes fusionnées que le découpage administratif ne garde pas : une
 * fusion simple, sans commune déléguée, ou un changement de département
 * (Gernicourt, de l'Aisne à la Marne en 2016). On les prend aux mouvements
 * du Code officiel géographique de l'INSEE (`v_mvt_commune`), dont l'adresse
 * change à chaque millésime : on la cherche sur la page du COG.
 */
const PAGE_COG = 'https://www.insee.fr/fr/information/2560452';
export async function mouvementsCog(texte: (url: string) => Promise<string>, actuelles: Set<string>): Promise<Map<string, string>> {
  const index = await texte(PAGE_COG);
  const millesimes = [...index.matchAll(/Mill[ée]sime (\d{4})(?:&nbsp;|\s)*:\s*<a[^>]+href="\/fr\/information\/(\d+)"[^>]*>T[ée]l[ée]chargement/g)]
    .map((m) => ({ an: Number(m[1]), page: m[2] }))
    .sort((a, b) => b.an - a.an);
  if (!millesimes.length) throw new Error('page du COG : aucun millésime trouvé');
  const page = await texte(`https://www.insee.fr/fr/information/${millesimes[0].page}`);
  const lien = /href="(\/fr\/statistiques\/fichier\/\d+\/v_mvt_commune_\d{4}\.csv)"/.exec(page)?.[1];
  if (!lien) throw new Error(`COG ${millesimes[0].an} : fichier des mouvements introuvable`);
  const lignes = (await texte(`https://www.insee.fr${lien}`)).split(/\r?\n/).slice(1).filter(Boolean);
  const vers = new Map<string, { code: string; date: string }>();
  for (const l of lignes) {
    const v = l.split(',').map((x) => x.replace(/^"|"$/g, ''));
    const [mod, date, typeAv, av, , , , , typeAp, ap] = v;
    if (!['31', '32', '33', '34', '35', '41'].includes(mod) || typeAv !== 'COM' || typeAp !== 'COM' || av === ap) continue;
    const prec = vers.get(av);
    if (!prec || prec.date < date) vers.set(av, { code: ap, date });
  }
  // Une commune a pu fusionner plusieurs fois : on suit la chaîne jusqu'à une commune actuelle.
  const out = new Map<string, string>();
  for (const av of vers.keys()) {
    let c = av;
    for (let k = 0; k < 10 && !actuelles.has(c) && vers.has(c); k++) c = vers.get(c)!.code;
    if (actuelles.has(c)) out.set(av, c);
  }
  return out;
}

export const departementDe = (code: string) => (code.startsWith('97') ? code.slice(0, 3) : code.slice(0, 2));

interface Cumul {
  /** Par année : la population et les montants en milliers d'euros, additionnés. */
  annees: Map<number, { pop: number; m: number[]; n: number }>;
}

export interface ComptesLongs {
  annees: number[];
  /** Code INSEE actuel -> [ par poste, les euros par habitant de chaque année ], et l'année de la dernière fusion. */
  communes: Map<string, { s: (number | null)[][]; fusion: number | null }>;
}

export async function collecterComptesLongs(
  texte: (url: string) => Promise<string>,
  json: <T>(url: string) => Promise<T>,
  dire: (m: string) => void,
): Promise<ComptesLongs> {
  const { actuelles, reports } = reportsDuDecoupage();
  const mouvements = await mouvementsCog(texte, actuelles);
  dire(`  Mouvements du COG : ${mouvements.size.toLocaleString('fr-FR')} anciennes communes rattachées.`);
  const cumuls = new Map<string, Cumul>();
  const sources = new Map<string, Map<number, Set<string>>>();
  let derniere = DEBUT;
  for (const jeu of await jeux(json)) {
    const champs = ['an', 'dep', 'icom', 'pop1', ...POSTES.map((p) => p.champ)];
    const csv = await texte(`${BASE}/${jeu}/exports/csv?select=${champs.join(',')}&delimiter=%3B`);
    const lignes = csv.split(/\r?\n/).filter(Boolean);
    const tete = lignes[0].split(';').map((x) => x.trim().toLowerCase());
    const col = (n: string) => tete.indexOf(n);
    for (const n of champs) if (col(n) < 0) throw new Error(`${jeu} : colonne ${n} absente`);
    let lues = 0;
    for (const l of lignes.slice(1)) {
      const v = l.split(';');
      const an = Number(v[col('an')]);
      const ancien = codeInsee(v[col('dep')], v[col('icom')]);
      if (!an || an < DEBUT || !ancien) continue;
      const code = actuelles.has(ancien) ? ancien : (reports.get(ancien) ?? mouvements.get(ancien));
      if (!code) continue;
      const pop = Number(v[col('pop1')]);
      const m = POSTES.map((p) => Number(String(v[col(p.champ)] ?? '').replace(',', '.')));
      if (!pop || m.some((x) => !Number.isFinite(x))) continue;
      const c = cumuls.get(code) ?? cumuls.set(code, { annees: new Map() }).get(code)!;
      const a = c.annees.get(an) ?? c.annees.set(an, { pop: 0, m: POSTES.map(() => 0), n: 0 }).get(an)!;
      a.pop += pop;
      m.forEach((x, k) => (a.m[k] += x));
      a.n++;
      const s = sources.get(code) ?? sources.set(code, new Map()).get(code)!;
      (s.get(an) ?? s.set(an, new Set()).get(an)!).add(ancien);
      derniere = Math.max(derniere, an);
      lues++;
    }
    dire(`  ${jeu} : ${lues.toLocaleString('fr-FR')} lignes.`);
  }
  const annees = Array.from({ length: derniere - DEBUT + 1 }, (_, i) => DEBUT + i);
  const communes: ComptesLongs['communes'] = new Map();
  for (const [code, c] of cumuls) {
    const s = POSTES.map((_, k) =>
      annees.map((an) => {
        const a = c.annees.get(an);
        return a ? Math.round((a.m[k] * 1000) / a.pop) : null;
      }),
    );
    // L'année de la dernière fusion : la première où une seule commune reste après plusieurs.
    let fusion: number | null = null;
    const parAn = sources.get(code)!;
    for (const an of annees) {
      const avant = parAn.get(an - 1)?.size ?? 0;
      const maintenant = parAn.get(an)?.size ?? 0;
      if (avant > 1 && maintenant > 0 && maintenant < avant) fusion = an;
    }
    communes.set(code, { s, fusion });
  }
  dire(`Comptes des communes depuis ${DEBUT} : ${communes.size.toLocaleString('fr-FR')} communes, ${annees[0]} à ${annees.at(-1)}.`);
  return { annees, communes };
}

export function ecrireComptesLongs(sortie: string, c: ComptesLongs): number {
  const parDep = new Map<string, Record<string, unknown>>();
  for (const code of [...c.communes.keys()].sort()) {
    const dep = departementDe(code);
    const x = c.communes.get(code)!;
    (parDep.get(dep) ?? parDep.set(dep, {}).get(dep)!)[code] = x.fusion ? [x.s, x.fusion] : [x.s];
  }
  let n = 0;
  for (const [dep, communes] of parDep) {
    if (!existsSync(join(sortie, 'dep', `${dep}.json`))) continue;
    writeFileSync(
      join(sortie, 'dep', `${dep}-comptes-longs.json`),
      JSON.stringify({ maj: new Date().toISOString().slice(0, 10), annees: c.annees, postes: POSTES.map((p) => p.nom), c: communes }),
    );
    n++;
  }
  return n;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const racine = join(fileURLToPath(new URL('.', import.meta.url)), '..');
  const sortie = join(racine, 'public', 'territoires');
  const obstine = async (url: string) => {
    for (let essai = 0; ; essai++) {
      try {
        const r = await fetch(url, { signal: AbortSignal.timeout(300_000) });
        if (r.ok) return r;
        throw new Error(`${url} : ${r.status}`);
      } catch (e) {
        if (essai >= 3) throw e;
        await new Promise((ok) => setTimeout(ok, 5000 * (essai + 1)));
      }
    }
  };
  const c = await collecterComptesLongs(
    async (u) => (await obstine(u)).text(),
    async <T,>(u: string) => (await obstine(u)).json() as Promise<T>,
    console.log,
  );
  console.log(`${ecrireComptesLongs(sortie, c)} départements écrits.`);
}
