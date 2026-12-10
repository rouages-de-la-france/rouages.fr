/**
 * La dépense publique par fonction, d'après les comptes nationaux de l'INSEE :
 * ce que l'ensemble des administrations publiques — l'État, ses opérateurs,
 * les collectivités et la Sécurité sociale — dépense pour la santé,
 * l'enseignement, la défense…, selon la classification internationale des
 * fonctions des administrations publiques (CFAP, « COFOG » en anglais).
 *
 * Deux tableaux de l'INSEE, en milliards d'euros courants :
 *
 * - **T_3301**, les dépenses des administrations publiques par fonction, de
 *   1995 à la dernière année des comptes : dix fonctions et leurs groupes. On
 *   n'en garde que le total des dépenses (opération « OTE »), pas sa
 *   ventilation par nature ;
 * - **T_3307**, la même dépense répartie entre sous-secteurs — administration
 *   centrale (État et organismes divers), administrations locales,
 *   administrations de sécurité sociale —, depuis 2009 seulement. Les flux
 *   entre administrations n'y sont comptés qu'une fois : les sous-secteurs
 *   s'additionnent au total.
 *
 * Le produit intérieur brut en valeur vient de la banque de données
 * macro-économiques de l'INSEE (série 011779992, base 2020), pour la part de
 * chaque fonction dans la richesse produite.
 *
 * Contrôles, qui font échouer la collecte : les dix fonctions s'additionnent
 * au total de chaque année, les sous-secteurs à leur ensemble, et
 * l'ensemble de T_3307 est celui de T_3301 la dernière année.
 *
 * **Les deux tableaux ne concordent pas de 2009 à 2018** dans l'édition de
 * décembre 2026 : l'ensemble de T_3307 dépasse le total de T_3301 de 14 à
 * 20 Md€ (1,1 à 1,8 %), la protection sociale surtout ; ils sont identiques
 * depuis 2019. L'INSEE ne dit pas pourquoi. Le fichier garde les deux, et
 * l'écart (`secteurs.ecarts`) ; la page ne montre la répartition entre
 * sous-secteurs qu'en part de l'ensemble de T_3307, et pour la dernière année
 * ne la croise avec rien d'autre.
 *
 * **L'adresse des tableaux change à chaque édition des comptes** (une page par
 * édition, publiée chaque année au printemps et révisée en fin d'année) :
 * `EDITION` porte celle de décembre 2026. Une édition plus récente ne remplace
 * pas l'ancienne sur insee.fr ; la collecte ne la trouve pas seule, c'est à
 * changer ici.
 *
 * Lancé seul — `npx tsx scripts/depense-fonction-emettre.ts` —, il réécrit
 * `public/territoires/depense-fonction.json`.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import XLSX from 'xlsx';
import type { DepenseFonction, LigneFonction } from '../src/modele/depense-fonction.ts';

/** La page de l'édition des comptes nationaux annuels dont on lit les tableaux. */
export const EDITION = { page: '8988847', libelle: 'Comptes nationaux annuels, base 2020, édition 2025 (publiée en décembre 2026)' };
const tableau = (n: string) => `https://www.insee.fr/fr/statistiques/fichier/${EDITION.page}/T_${n}_fr.xlsx`;
export const PIB_BDM = 'https://bdm.insee.fr/series/sdmx/data/SERIES_BDM/011779992';
const PAGE_EDITION = `https://www.insee.fr/fr/statistiques/${EDITION.page}`;

const SECTEURS: Record<string, string> = {
  S1311: 'Administration centrale',
  S13111: 'État',
  S13112: 'Organismes divers d’administration centrale',
  S1313: 'Administrations locales',
  S1314: 'Administrations de sécurité sociale',
};

type Rang = (string | number | null)[];

function rangs(octets: ArrayBuffer, nom: string): Rang[] {
  const classeur = XLSX.read(Buffer.from(octets));
  const feuille = classeur.Sheets[nom];
  if (!feuille) throw new Error(`${nom} : onglet absent (${classeur.SheetNames.join(', ')}).`);
  return XLSX.utils.sheet_to_json<Rang>(feuille, { header: 1, blankrows: false, defval: null });
}

/** La ligne des années (« Annuel », 1995, 1996…) : la colonne de chaque année. */
function colonnesAnnees(r: Rang[]): { annees: number[]; debut: number } {
  const i = r.findIndex((l) => l[3] === 'Annuel');
  if (i < 0) throw new Error('ligne des années introuvable');
  const annees = r[i].slice(4).map((x) => Number(x)).filter((x) => Number.isInteger(x) && x > 1900);
  if (!annees.length || annees.some((a, k) => k && a !== annees[k - 1] + 1)) throw new Error('années non contiguës');
  return { annees, debut: 4 };
}
const valeur = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) ? Math.round(x * 1000) / 1000 : null);
const libelle = (s: unknown) => String(s ?? '').replace(/^\s*[\d.]+\s*-\s*/, '').replace(/\s+/g, ' ').trim();
const egal = (a: number, b: number) => Math.abs(a - b) <= 0.02;

export function lireT3301(octets: ArrayBuffer): Pick<DepenseFonction, 'annees' | 'total' | 'fonctions'> {
  const r = rangs(octets, 'T_3301');
  const { annees, debut } = colonnesAnnees(r);
  const serie = (l: Rang) => annees.map((_, k) => valeur(l[debut + k]));
  const ote = r.filter((l) => l[0] === 'OTE');
  const total = ote.find((l) => l[2] === '_Z');
  if (!total) throw new Error('T_3301 : total des dépenses absent');
  const fonctions: LigneFonction[] = [];
  for (const l of ote) {
    const code = String(l[2] ?? '');
    if (/^GF\d{2}$/.test(code)) fonctions.push({ code, nom: libelle(l[3]), v: serie(l), groupes: [] });
    else if (/^GF\d{4}$/.test(code)) {
      const f = fonctions.find((x) => code.startsWith(x.code));
      if (!f) throw new Error(`T_3301 : groupe ${code} sans sa fonction`);
      f.groupes!.push({ code, nom: libelle(l[3]), v: serie(l) });
    }
  }
  if (fonctions.length !== 10) throw new Error(`T_3301 : ${fonctions.length} fonctions au lieu de dix`);
  const t = serie(total);
  annees.forEach((a, k) => {
    const s = fonctions.reduce((x, f) => x + (f.v[k] ?? 0), 0);
    if (t[k] === null || !egal(s, t[k]!)) throw new Error(`T_3301 : ${a}, les fonctions font ${s.toFixed(3)} pour un total de ${t[k]}`);
  });
  return { annees, total: t, fonctions };
}

export function lireT3307(octets: ArrayBuffer, annees: number[], total: (number | null)[]): DepenseFonction['secteurs'] {
  const r = rangs(octets, 'T_3307');
  const c = colonnesAnnees(r);
  const serie = (l: Rang | undefined) => annees.map((a) => (l && c.annees.includes(a) ? valeur(l[c.debut + c.annees.indexOf(a)]) : null));
  const ligne = (secteur: string, fonction: string) => r.find((l) => l[0] === secteur && l[2] === fonction);
  const ensemble = serie(ligne('S13', '_Z'));
  // Les deux tableaux ne concordent pas toujours sur les années anciennes (voir l'en-tête) : on garde l'écart, on exige la dernière année.
  const ecarts: { annee: number; t3301: number; t3307: number }[] = [];
  annees.forEach((a, k) => {
    if (ensemble[k] !== null && !egal(ensemble[k]!, total[k] ?? NaN)) ecarts.push({ annee: a, t3301: total[k]!, t3307: ensemble[k]! });
  });
  if (ecarts.some((e) => e.annee === annees.at(-1))) throw new Error(`T_3307 : la dernière année ne concorde pas avec T_3301`);
  const secteurs = Object.entries(SECTEURS).map(([code, nom]) => {
    const fonctions: Record<string, (number | null)[]> = {};
    for (let n = 1; n <= 10; n++) {
      const f = `GF${String(n).padStart(2, '0')}`;
      fonctions[f] = serie(ligne(code, f));
    }
    return { code, nom, total: serie(ligne(code, '_Z')), fonctions };
  });
  // Les trois sous-secteurs font l'ensemble, et l'État et ses organismes l'administration centrale.
  const de = (code: string) => secteurs.find((s) => s.code === code)!;
  for (const [tout, parts] of [['S13', ['S1311', 'S1313', 'S1314']], ['S1311', ['S13111', 'S13112']]] as const) {
    const ref = tout === 'S13' ? ensemble : de(tout).total;
    annees.forEach((a, k) => {
      if (ref[k] === null) return;
      const s = parts.reduce((x, p) => x + (de(p).total[k] ?? NaN), 0);
      if (!egal(s, ref[k]!)) throw new Error(`T_3307 : ${a}, ${parts.join(' + ')} font ${s.toFixed(3)} pour ${ref[k]} (${tout})`);
    });
  }
  return { debut: c.annees[0], liste: secteurs, ensemble, ecarts };
}

/** Le PIB en valeur, en milliards d'euros, aux années demandées. */
export function lirePib(xml: string, annees: number[]): (number | null)[] {
  if (!/IDBANK="011779992"/.test(xml) || !/Produit intérieur brut/.test(xml) || !/UNIT_MULT="6"/.test(xml)) throw new Error('série du PIB inattendue');
  const obs = new Map([...xml.matchAll(/TIME_PERIOD="(\d{4})" OBS_VALUE="([\d.]+)"/g)].map((m) => [Number(m[1]), Number(m[2]) / 1000]));
  return annees.map((a) => (obs.has(a) ? Math.round(obs.get(a)! * 10) / 10 : null));
}

export async function collecterDepenseFonction(
  lireOctets: (url: string) => Promise<ArrayBuffer>,
  lireTexte: (url: string) => Promise<string>,
  dire: (m: string) => void,
): Promise<DepenseFonction> {
  const t1 = lireT3301(await lireOctets(tableau('3301')));
  const secteurs = lireT3307(await lireOctets(tableau('3307')), t1.annees, t1.total);
  const pib = lirePib(await lireTexte(PIB_BDM), t1.annees);
  const fin = t1.annees.at(-1)!;
  dire(`Dépense publique par fonction : ${t1.annees[0]}-${fin}, ${t1.total.at(-1)} Md€ en ${fin} (${pib.at(-1) ? Math.round((t1.total.at(-1)! / pib.at(-1)!) * 1000) / 10 : '?'} % du PIB).`);
  return {
    maj: new Date().toISOString().slice(0, 10),
    edition: EDITION.libelle,
    source: PAGE_EDITION,
    ...t1,
    pib,
    secteurs,
  };
}

export function ecrireDepenseFonction(sortie: string, d: DepenseFonction): void {
  writeFileSync(join(sortie, 'depense-fonction.json'), JSON.stringify(d));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const sortie = join(fileURLToPath(new URL('..', import.meta.url)), 'public', 'territoires');
  const lire = async (u: string) => {
    const r = await fetch(u);
    if (!r.ok) throw new Error(`${u} : ${r.status}`);
    return r;
  };
  const d = await collecterDepenseFonction(
    async (u) => (await lire(u)).arrayBuffer(),
    async (u) => (await lire(u)).text(),
    console.log,
  );
  ecrireDepenseFonction(sortie, d);
}
