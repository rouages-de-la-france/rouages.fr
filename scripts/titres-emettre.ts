/**
 * Les mairies qui reçoivent les demandes de carte d'identité et de passeport,
 * et, pour chaque commune, les plus proches.
 *
 * Aucune liste nationale n'est publiée en données ouvertes, et les conditions
 * d'utilisation de France Titres (rendezvouspasseport.ants.gouv.fr)
 * interdisent d'extraire la sienne : elle n'est pas lue. Mais l'État verse à
 * chaque commune équipée une « dotation pour les titres sécurisés » (articles
 * L. 2335-16 et D. 2335-23 du code général des collectivités territoriales),
 * 9 000 € au moins par station, et le plan de comptes M57 lui réserve un
 * compte, le 7485. Les balances comptables des communes, publiées par la
 * DGFiP, disent donc lesquelles l'ont reçue, avec un an de retard au plus.
 *
 * Confronté le 29 décembre 2026 aux listes de deux préfectures : 39 communes
 * dans l'Oise et 56 dans les Bouches-du-Rhône, dans les comptes 2025 comme
 * dans les listes.
 *
 * Un montant sous la part forfaitaire est un rappel ou une erreur
 * d'imputation (douze communes en 2025) : la commune n'est pas retenue.
 *
 * Lancé seul — `npx tsx scripts/titres-emettre.ts` —, il réécrit
 * `public/territoires/dep/XX-titres.json`.
 */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { indisponible } from './echecs.ts';
import { ecrireParDepartement, reportsDuDecoupage, telechargerSiAbsent } from './par-departement.ts';
import { centresDesCommunes, km } from './proximite-emettre.ts';

const API = 'https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets';
const JEU = 'balances-comptables-des-communes-en-';
/** La part forfaitaire d'une station, en euros (article D. 2335-23). */
const FORFAIT = 9000;
/** Combien de mairies sont données pour une commune, la sienne comprise. */
const PROCHES = 4;

export type LigneBalance = { ndept: string; insee: string; sd: number | null; sc: number | null };

/** Les départements d'outre-mer ont leur propre numéro à la DGFiP. */
const OUTRE_MER: Record<string, string> = { '101': '971', '102': '973', '103': '972', '104': '974', '106': '976' };

/** Le code INSEE d'une ligne de balance : `003` et `165` font 03165, `101` et `129` font 97129. */
export function codeDeLaBalance(ndept: string, insee: string): string {
  const mer = OUTRE_MER[ndept];
  return mer ? `97${insee}` : `${ndept.replace(/^0/, '')}${insee}`;
}

/** Les communes qui ont reçu au moins une part forfaitaire dans l'année. */
export function communesEquipees(lignes: LigneBalance[], actuelle: (code: string) => string | null): Set<string> {
  const recu = new Map<string, number>();
  for (const l of lignes) {
    const code = actuelle(codeDeLaBalance(l.ndept, l.insee));
    if (code) recu.set(code, (recu.get(code) ?? 0) + (l.sc ?? 0) - (l.sd ?? 0));
  }
  return new Set([...recu].filter(([, m]) => m >= FORFAIT).map(([c]) => c));
}

/** Un rectangle d'au moins soixante kilomètres de demi-côté en métropole : assez, le plus souvent, pour ne pas mesurer les trois mille autres. */
const PRES = [900, 600] as const;

/** Les plus proches, à vol d'oiseau du centre de la commune ; la sienne d'abord, à zéro kilomètre. */
export function mairiesProches(code: string, [x, y]: [number, number], equipees: [string, [number, number]][]): [string, number][] {
  const mesurer = (l: typeof equipees) =>
    l
      .map(([c, [x2, y2]]) => [c, c === code ? 0 : km(x, y, x2, y2)] as [string, number])
      .sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0]))
      .slice(0, PROCHES);
  const pres = mesurer(equipees.filter(([, [x2, y2]]) => Math.abs(x2 - x) <= PRES[0] && Math.abs(y2 - y) <= PRES[1]));
  const lues = pres.length === PROCHES && pres.at(-1)![1] <= 60 ? pres : mesurer(equipees);
  return lues.map(([c, d]) => [c, c === code ? 0 : Math.max(1, Math.round(d))]);
}

export interface Titres {
  maj: string;
  annee: string;
  communes: Map<string, [string, number][]>;
}

export async function collecterTitres(lireJson: (url: string) => Promise<unknown>, dire: (m: string) => void): Promise<Titres | null> {
  try {
    const jeux = (await lireJson(`${API}?${new URLSearchParams({ where: `startswith(dataset_id,"${JEU}")`, select: 'dataset_id', limit: '100' })}`)) as { results: { dataset_id: string }[] };
    const annee = jeux.results.map((j) => j.dataset_id.slice(JEU.length)).filter((a) => /^\d{4}$/.test(a)).sort().at(-1);
    if (!annee) throw new Error('aucune balance comptable au catalogue');
    const lignes = (await lireJson(`${API}/${JEU}${annee}/exports/json?${new URLSearchParams({ where: 'compte="7485"', select: 'ndept,insee,sd,sc' })}`)) as LigneBalance[];
    const { actuelles, reports } = reportsDuDecoupage();
    const equipees = communesEquipees(lignes, (c) => (actuelles.has(c) ? c : (reports.get(c) ?? null)));
    if (equipees.size < 2_500) throw new Error(`${equipees.size} communes seulement en ${annee}`);
    const centres = centresDesCommunes();
    const situees = [...equipees].flatMap((c) => (centres.has(c) ? [[c, centres.get(c)!] as [string, [number, number]]] : []));
    const communes = new Map([...centres].map(([code, centre]) => [code, mairiesProches(code, centre, situees)]));
    dire(`Cartes d’identité et passeports : ${equipees.size.toLocaleString('fr-FR')} communes équipées d’après les comptes de ${annee}, dont ${equipees.size - situees.length} sans position.`);
    return { maj: new Date().toISOString().slice(0, 10), annee, communes };
  } catch (e) {
    return indisponible(dire, `Mairies équipées pour les titres d’identité indisponibles (${(e as Error).message}) : les fichiers de l’ingestion précédente restent en place.`);
  }
}

export const ecrireTitres = (sortie: string, d: Titres): number => ecrireParDepartement(sortie, 'titres', d.communes, () => ({ maj: d.maj, annee: d.annee }));

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { lireJson, sortie } = telechargerSiAbsent(join(fileURLToPath(new URL('.', import.meta.url)), '..'));
  const d = await collecterTitres(lireJson, console.log);
  if (d) console.log(`${ecrireTitres(sortie, d)} départements écrits.`);
}
