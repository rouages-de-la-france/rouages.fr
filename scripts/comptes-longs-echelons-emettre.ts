/**
 * Les comptes des intercommunalités, des départements et des régions dans la
 * durée, d'après les « comptes individuels » de la DGFiP (data.economie.gouv.fr,
 * Licence Ouverte 2.0) : depuis 2007 pour les groupements à fiscalité propre,
 * depuis 2008 pour les départements et les régions.
 *
 * Comme pour les communes (`comptes-longs-emettre.ts`), une série à part, qui
 * ne se recolle pas aux repères de l'OFGL : la DGFiP donne le budget
 * principal, avec ses propres définitions. Cinq postes, d'après les maquettes
 * jointes à chaque jeu (relues le 10 décembre 2026) :
 *
 * | poste       | groupements | départements et régions |
 * |-------------|-------------|-------------------------|
 * | produits    | `pftot`     | `tpf`                   |
 * | charges     | `cftot`     | `tcf`                   |
 * | dotation    | `dgftot`    | `dgf`                   |
 * | équipement  | `detot`     | `ded`                   |
 * | dette       | `entot`     | `dba`                   |
 *
 * Les montants sans préfixe sont en milliers d'euros ; les euros par habitant
 * sont ceux que la DGFiP publie (`…hab` pour les groupements, préfixe `f`
 * pour les départements et les régions). Deux libellés changent en chemin,
 * et la page le dit :
 *
 * - `ded` est « dépenses d'investissement directes » jusqu'en 2012, puis
 *   « dépenses d'équipement » ;
 * - pour les régions, `dba` est l'encours des dettes bancaires jusqu'en 2012,
 *   puis l'encours total de la dette.
 *
 * Les régions de 2008 à 2015 portent leur ancien code (« 021 » pour la
 * Champagne-Ardenne) : elles sont additionnées sous le code de la région
 * d'aujourd'hui, montants et population — celle-ci retrouvée par le rapport
 * des produits à leurs euros par habitant —, et les euros par habitant
 * recalculés. Les départements se lisent sur leur code (« 003 » → « 03 »,
 * « 101 » → « 971 »). Les groupements se lisent sur leur SIREN : ceux nés
 * d'une fusion commencent l'année de leur création, sans les comptes de
 * ceux qu'ils ont réunis — la page le dit.
 *
 * Lancé seul — `NODE_USE_ENV_PROXY=1 npx tsx scripts/comptes-longs-echelons-emettre.ts` —,
 * il réécrit `public/territoires/comptes-longs-echelons.json`.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ComptesLongsEchelon, ComptesLongsEchelons } from '../src/modele/comptes-longs-echelons.ts';

const BASE = 'https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets';
export const POSTES_ECHELONS = ['Produits de fonctionnement', 'Charges de fonctionnement', 'Dotation globale de fonctionnement', 'Dépenses d’équipement', 'Encours de la dette'] as const;

const CHAMPS = {
  gfp: { montants: ['pftot', 'cftot', 'dgftot', 'detot', 'entot'], parHab: ['pftothab', 'cftothab', 'dgftothab', 'detothab', 'entothab'], cle: 'siren' },
  departement: { montants: ['tpf', 'tcf', 'dgf', 'ded', 'dba'], parHab: ['ftpf', 'ftcf', 'fdgf', 'fded', 'fdba'], cle: 'dep' },
  region: { montants: ['tpf', 'tcf', 'dgf', 'ded', 'dba'], parHab: ['ftpf', 'ftcf', 'fdgf', 'fded', 'fdba'], cle: 'reg' },
} as const;
type Echelon = keyof typeof CHAMPS;
const PREFIXES: Record<Echelon, string[]> = {
  gfp: ['comptes-individuels-des-groupements-a-fiscalite-propre-fichier-global-'],
  departement: ['comptes-individuels-des-departements-fichier-global-', 'comptes-individuels-des-departements-et-des-collectivites-territoriales-uniques-fichier-global-'],
  region: ['comptes-individuels-des-regions-fichier-global-'],
};

/** Les anciennes régions, par leur code DGFiP, vers le code INSEE de la région d'aujourd'hui. */
export const REGIONS: Record<string, string> = {
  '011': '11', '021': '44', '022': '32', '023': '28', '024': '24', '025': '28', '026': '27', '027': '27', '028': '28',
  '031': '32', '032': '32', '041': '44', '042': '44', '043': '27', '044': '44', '052': '52', '053': '53', '054': '75',
  '072': '75', '073': '76', '074': '75', '075': '75', '076': '76', '082': '84', '083': '84', '084': '84',
  '091': '76', '093': '93', '094': '94', '101': '01', '102': '03', '103': '02', '104': '04', '106': '06',
};
/** Le code DGFiP d'une région d'aujourd'hui, pour y ranger une collectivité unique lue parmi les départements. */
const REGIONS_CODE_DGFIP: Record<string, string> = { '94': '094', '03': '102', '02': '103' };
const OUTRE_MER: Record<string, string> = { '101': '971', '102': '973', '103': '972', '104': '974', '106': '976' };

/** Le code du département sur la page : « 003 » → « 03 », « 02A » → « 2A », « 101 » → « 971 ». */
export function codeDepartement(dep: string, libelle = ''): string {
  const d = dep.trim().toUpperCase();
  const nom = libelle.toUpperCase();
  // Les collectivités qui ont pris la suite d'un département, reconnues à leur nom.
  if (nom.includes('ALSACE')) return '67A';
  if (d === '02A' && nom.includes('COLLECTIVITE DE CORSE')) return 'R94';
  if ((d === '102' || d === '103') && /CTU|CTG|COLL(ECTIVITE)? TERRITORIALE/.test(nom)) return d === '102' ? 'R03' : 'R02';
  if (OUTRE_MER[d]) return OUTRE_MER[d];
  return d.length === 3 && d.startsWith('0') ? d.slice(1) : d;
}

const nombre = (s: string | undefined) => {
  const t = (s ?? '').trim().replace(',', '.');
  return t === '' || !Number.isFinite(Number(t)) ? null : Number(t);
};

/** Un CSV d'Opendatasoft, point-virgule, sans guillemets dans les champs lus. */
function lignes(csv: string): Record<string, string>[] {
  const [tete, ...reste] = csv.replace(/^﻿/, '').split(/\r?\n/).filter((l) => l.trim());
  const cols = tete.split(';');
  return reste.map((l) => {
    const v = l.split(';');
    return Object.fromEntries(cols.map((c, i) => [c, v[i] ?? '']));
  });
}

export async function collecterEchelon(
  echelon: Echelon,
  texte: (url: string) => Promise<string>,
  json: <T>(url: string) => Promise<T>,
  dire: (m: string) => void,
): Promise<ComptesLongsEchelon> {
  const f = CHAMPS[echelon];
  // Les régions lisent aussi les jeux des départements, pour les collectivités uniques qui y sont rangées.
  const prefixes = echelon === 'region' ? [...PREFIXES.region, ...PREFIXES.departement] : PREFIXES[echelon];
  const where = prefixes.map((p) => `dataset_id like "${p}*"`).join(' or ');
  const cat = await json<{ results: { dataset_id: string }[] }>(`${BASE}?where=${encodeURIComponent(where)}&limit=100&select=dataset_id`);
  const ids = cat.results.map((r) => r.dataset_id).filter((id) => prefixes.some((p) => id.startsWith(p))).sort();
  if (ids.length < 8) throw new Error(`${echelon} : seulement ${ids.length} jeux au catalogue`);
  // Par code d'aujourd'hui et par année : les montants (k€) et la population, additionnés.
  type Cumul = { m: (number | null)[]; pop: number; parHab: (number | null)[]; n: number };
  const cumul = new Map<string, Map<number, Cumul>>();
  const nomDe = new Map<string, { annee: number; nom: string }>();
  for (const id of ids) {
    const duDepartement = echelon === 'region' && PREFIXES.departement.some((p) => id.startsWith(p));
    const cle = duDepartement ? 'dep' : f.cle;
    const select = ['exer', 'lbudg', cle, ...f.montants, ...f.parHab].join(',');
    const ls = lignes(await texte(`${BASE}/${id}/exports/csv?select=${select}&delimiter=%3B`));
    for (const l of ls) {
      const annee = Number(l.exer);
      let brut = (l[cle] ?? '').trim();
      if (!annee || !brut) continue;
      if (duDepartement) {
        const d = codeDepartement(brut, l.lbudg);
        if (!d.startsWith('R')) continue;
        brut = REGIONS_CODE_DGFIP[d.slice(1)];
      }
      const code = echelon === 'gfp' ? brut.padStart(9, '0') : echelon === 'departement' ? codeDepartement(brut, l.lbudg) : REGIONS[brut.padStart(3, '0')];
      // Une collectivité unique rangée parmi les départements va avec les régions, comme à l'OFGL.
      if (echelon === 'departement' && code.startsWith('R')) continue;
      if (!code) throw new Error(`${echelon} ${annee} : code ${brut} (${l.lbudg}) sans correspondance`);
      const m = f.montants.map((c) => nombre(l[c]));
      const parHab = f.parHab.map((c) => nombre(l[c]));
      // La population, par le rapport des produits à leurs euros par habitant.
      const pop = m[0] && parHab[0] ? (m[0] * 1000) / parHab[0] : 0;
      const parAnnee = cumul.get(code) ?? new Map<number, Cumul>();
      const x = parAnnee.get(annee);
      if (!x) parAnnee.set(annee, { m, pop, parHab, n: 1 });
      else {
        x.m = x.m.map((v, i) => (v == null || m[i] == null ? null : v + m[i]!));
        x.pop += pop;
        x.n += 1;
      }
      cumul.set(code, parAnnee);
      const avant = nomDe.get(code);
      if (!avant || avant.annee <= annee) nomDe.set(code, { annee, nom: l.lbudg });
    }
    if (!duDepartement) dire(`${echelon} : ${id.replace(/^comptes-individuels-des-/, '')}, ${ls.length} lignes.`);
  }
  const toutes = [...new Set([...cumul.values()].flatMap((p) => [...p.keys()]))].sort((a, b) => a - b);
  const annees = Array.from({ length: toutes.at(-1)! - toutes[0] + 1 }, (_, k) => toutes[0] + k);
  const c: ComptesLongsEchelon['c'] = {};
  const fusions: Record<string, number> = {};
  for (const [code, parAnnee] of cumul) {
    c[code] = POSTES_ECHELONS.map((_, i) =>
      annees.map((a) => {
        const x = parAnnee.get(a);
        if (!x) return null;
        // Une seule collectivité : ses euros par habitant tels que publiés ; plusieurs : recalculés.
        if (x.n === 1) return x.parHab[i] == null ? null : Math.round(x.parHab[i]!);
        return x.m[i] == null || !x.pop ? null : Math.round((x.m[i]! * 1000) / x.pop);
      }),
    );
    const plusieurs = [...parAnnee].filter(([, x]) => x.n > 1).map(([a]) => a);
    if (plusieurs.length) fusions[code] = Math.max(...plusieurs) + 1;
  }
  dire(`${echelon} : ${Object.keys(c).length} collectivités, ${annees[0]}-${annees.at(-1)}.`);
  return { annees, c, fusions };
}

export async function collecterComptesLongsEchelons(
  texte: (url: string) => Promise<string>,
  json: <T>(url: string) => Promise<T>,
  dire: (m: string) => void,
): Promise<ComptesLongsEchelons> {
  return {
    maj: new Date().toISOString().slice(0, 10),
    postes: [...POSTES_ECHELONS],
    intercommunalites: await collecterEchelon('gfp', texte, json, dire),
    departements: await collecterEchelon('departement', texte, json, dire),
    regions: await collecterEchelon('region', texte, json, dire),
  };
}

export function ecrireComptesLongsEchelons(sortie: string, d: ComptesLongsEchelons): void {
  writeFileSync(join(sortie, 'comptes-longs-echelons.json'), JSON.stringify(d));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const sortie = join(fileURLToPath(new URL('..', import.meta.url)), 'public', 'territoires');
  const lire = async (u: string) => {
    for (let k = 0; ; k++) {
      try {
        const r = await fetch(u);
        if (!r.ok) throw new Error(`${u} : ${r.status}`);
        return r;
      } catch (e) {
        if (k >= 4) throw e;
        await new Promise((ok) => setTimeout(ok, 3000 * (k + 1)));
      }
    }
  };
  const d = await collecterComptesLongsEchelons(
    async (u) => (await lire(u)).text(),
    async <T,>(u: string) => (await lire(u)).json() as Promise<T>,
    console.log,
  );
  ecrireComptesLongsEchelons(sortie, d);
}
