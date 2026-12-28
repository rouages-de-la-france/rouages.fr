/**
 * Qui organise les transports de chaque commune : l'autorité organisatrice de
 * la mobilité (AOM), d'après la liste que le Cerema tient et publie sur
 * data.gouv.fr, commune par commune.
 *
 * BANATIC dit qui a déclaré la compétence, pas qui l'exerce sur ce territoire :
 * il nommait la Métropole du Grand Paris là où Île-de-France Mobilités organise
 * les transports, et la Métropole de Lyon là où c'est SYTRAL Mobilités.
 *
 * La liste est mise à jour chaque année, dans un tableur : on lit la ressource
 * la plus récente du jeu qui porte « composition des AOM » dans son titre, et
 * sa feuille « composition communale » par le nom des colonnes.
 *
 * Écrit `dep/XX-mobilite.json` : les autorités du département, puis pour chaque
 * commune le rang de la sienne.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as XLSX from 'xlsx';
import { indisponible } from './echecs.ts';
import { communeDe, departementDe, ecrireParDepartement, reportsDuDecoupage, telechargerSiAbsent } from './par-departement.ts';
import type { MobiliteDep } from '../src/modele/verdict.ts';

const JEU = '5b90e9338b4c413448c4b22a';

type Autorite = [siren: string, nom: string, forme: string];
export interface Mobilite {
  maj: string;
  annee: number;
  communes: Map<string, Autorite>;
}

/** Le Cerema abrège les intercommunalités ; le lecteur lit la forme entière. */
const FORMES: Record<string, string> = {
  CC: 'communauté de communes',
  CA: 'communauté d’agglomération',
  CU: 'communauté urbaine',
  PETR: 'pôle d’équilibre territorial et rural',
  POLEM: 'pôle métropolitain',
  Métropole: 'métropole',
  'Syndicat SRU': 'syndicat mixte de transport',
  Syndicat: 'syndicat',
  'Etablissement Public': 'établissement public',
  Commune: 'commune',
};

/** Les lignes de la feuille communale : code INSEE, puis l'autorité. */
export function lireComposition(lignes: unknown[][]): [string, Autorite][] {
  const plier = (v: unknown) => String(v ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const entete = (lignes[0] ?? []).map(plier);
  const colonne = (motif: RegExp) => entete.findIndex((t) => motif.test(t));
  const [insee, nom, siren, forme] = [colonne(/insee/), colonne(/^nom de l aom/), colonne(/^(n )?siren (de l )?aom/), colonne(/^forme juridique/)];
  if ([insee, nom, siren, forme].some((i) => i < 0)) throw new Error(`colonnes introuvables parmi : ${entete.join(', ')}`);
  return lignes.slice(1).flatMap((l) => {
    const code = String(l[insee] ?? '').trim().padStart(5, '0');
    const s = String(l[siren] ?? '').replace(/\D/g, '');
    if (!/^\d[\dAB]\d{3}$/.test(code) || s.length !== 9) return [];
    const f = String(l[forme] ?? '').trim();
    return [[code, [s, String(l[nom] ?? '').trim(), FORMES[f] ?? f]] as [string, Autorite]];
  });
}

export async function collecterMobilite(
  telecharger: (url: string, vers: string) => Promise<void>,
  lireJson: (url: string) => Promise<unknown>,
  cache: string,
  dire: (m: string) => void,
): Promise<Mobilite | null> {
  const { data = [] } = (await lireJson(`https://www.data.gouv.fr/api/2/datasets/${JEU}/resources/?page_size=50`)) as {
    data?: { title?: string; url?: string; last_modified?: string }[];
  };
  // « Liste et composition des AOM au 1/1/26 (tableur) ».
  const [choix] = data
    .flatMap((r) => {
      const an = /composition des aom au \d+\/\d+\/(\d{2,4})/i.exec(r.title ?? '');
      return an && r.url && /\.(ods|xlsx?)$/i.test(r.url) ? [{ url: r.url, annee: Number(an[1].slice(-2)) + 2000, maj: r.last_modified ?? '' }] : [];
    })
    .sort((a, b) => b.annee - a.annee || b.maj.localeCompare(a.maj));
  if (!choix) return indisponible(dire, 'Mobilité : aucune liste des AOM dans le jeu du Cerema, on garde l’ingestion précédente.');
  const vers = join(cache, `aom-${choix.annee}-${/\/(\d{8})-/.exec(choix.url)?.[1] ?? '0'}${/\.\w+$/.exec(choix.url)![0]}`);
  await telecharger(choix.url, vers);
  const classeur = XLSX.read(readFileSync(vers));
  const feuille = classeur.SheetNames.find((n) => /composition.?communale/i.test(n));
  if (!feuille) return indisponible(dire, 'Mobilité : pas de feuille « composition communale », on garde l’ingestion précédente.');
  const { actuelles, reports } = reportsDuDecoupage();
  const communes = new Map<string, Autorite>();
  for (const [brut, a] of lireComposition(XLSX.utils.sheet_to_json<unknown[]>(classeur.Sheets[feuille], { header: 1 }))) {
    const code = communeDe(actuelles.has(brut) ? brut : (reports.get(brut) ?? ''));
    if (code && !communes.has(code)) communes.set(code, a);
  }
  if (communes.size < 34_000) return indisponible(dire, `Mobilité : ${communes.size} communes seulement, on garde l’ingestion précédente.`);
  const region = [...communes.values()].filter((a) => a[2] === 'Région').length;
  dire(
    `Mobilité, Cerema ${choix.annee} : ${communes.size.toLocaleString('fr-FR')} communes, ` +
      `${new Set([...communes.values()].map((a) => a[0])).size} autorités ; la région organise dans ${region.toLocaleString('fr-FR')} communes.`,
  );
  return { maj: new Date().toISOString().slice(0, 10), annee: choix.annee, communes };
}

export function ecrireMobilite(sortie: string, m: Mobilite): number {
  // Les autorités de chaque département, triées par SIREN pour que le fichier ne bouge pas d'une lecture à l'autre.
  const parDep = new Map<string, Map<string, Autorite>>();
  for (const [code, a] of m.communes) {
    const dep = departementDe(code);
    if (!parDep.has(dep)) parDep.set(dep, new Map());
    parDep.get(dep)!.set(a[0], a);
  }
  const listes = new Map([...parDep].map(([dep, a]) => [dep, [...a.values()].sort((x, y) => x[0].localeCompare(y[0]))]));
  const rangs = new Map([...m.communes].map(([code, a]) => [code, listes.get(departementDe(code))!.findIndex((x) => x[0] === a[0])]));
  return ecrireParDepartement(sortie, 'mobilite', rangs, (dep): Omit<MobiliteDep, 'c'> => ({ maj: m.maj, annee: m.annee, a: listes.get(dep)! }));
}

// Lancé seul.
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { cache, telecharger, lireJson, sortie } = telechargerSiAbsent(join(fileURLToPath(new URL('.', import.meta.url)), '..'));
  const m = await collecterMobilite(telecharger, lireJson, cache, console.log);
  if (m) console.log(`${ecrireMobilite(sortie, m)} départements écrits.`);
}
