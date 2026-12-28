/**
 * Qui ramasse les ordures ménagères dans chaque commune, d'après l'enquête
 * Collecte de l'ADEME (base SINOE, Licence Ouverte).
 *
 * Le registre des transferts de compétences nomme toutes les structures qui
 * déclarent les déchets : l'intercommunalité et le syndicat auquel elle a
 * confié tout ou partie de son territoire. Dans 15 568 communes, il y en avait
 * plusieurs, et la page ne disait pas laquelle appeler. SINOE recense les
 * services de collecte des ordures ménagères résiduelles et la part de chaque
 * commune que chacun dessert : un seul acteur dans presque toutes. Au
 * Mayet-de-Montagne : le SICTOM Sud-Allier, et non Vichy Communauté.
 *
 * L'enquête est annuelle et toutes les collectivités n'ont pas répondu à la
 * dernière : à défaut, on prend l'année d'avant, qui est dite sur la page.
 *
 * Lancé seul — `npx tsx scripts/dechets-collecte-emettre.ts` —, il réécrit
 * `public/territoires/dep/XX-dechets-collecte.json`.
 */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { indisponible } from './echecs.ts';
import { communeDe, ecrireParDepartement, reportsDuDecoupage, telechargerSiAbsent } from './par-departement.ts';

const BASE = 'https://data.ademe.fr/data-fair/api/v1/datasets';
/** « Ordures ménagères résiduelles », dans la nomenclature des déchets de SINOE. */
const RESIDUELLES = '11.11';

/** L'année d'enquête, puis les acteurs : SIREN (vide s'il manque) et nom tel que SINOE les publie. */
export type CollecteCommune = [annee: number, acteurs: [siren: string, nom: string][]];

export interface CollecteDechets {
  annee: number;
  maj: string;
  communes: Map<string, CollecteCommune>;
}

export interface ActeurSinoe {
  code_acteur: number;
  libelle_acteur?: string;
  siret?: string;
  site_internet_acteur?: string;
}

/** Toutes les lignes d'un jeu de l'ADEME, page après page. */
async function lignes<T>(lireJson: (url: string) => Promise<unknown>, jeu: string, requete: Record<string, string>): Promise<T[]> {
  const r: T[] = [];
  let url: string | undefined = `${BASE}/${jeu}/lines?${new URLSearchParams({ size: '10000', ...requete })}`;
  while (url) {
    const page = (await lireJson(url)) as { results: T[]; next?: string };
    r.push(...page.results);
    url = page.results.length > 0 ? page.next : undefined;
  }
  return r;
}

/** L'annuaire des acteurs des déchets : leur SIRET et leur site. */
export const acteursSinoe = (lireJson: (url: string) => Promise<unknown>) =>
  lignes<ActeurSinoe>(lireJson, 'act-001-sinoev3-acteurs-ouverts', { select: 'code_acteur,libelle_acteur,siret,site_internet_acteur' });

export async function collecterCollecteDechets(
  lireJson: (url: string) => Promise<unknown>,
  dire: (m: string) => void,
): Promise<CollecteDechets | null> {
  const acteurs = new Map((await acteursSinoe(lireJson)).map((a) => [a.code_acteur, a]));
  const { actuelles, reports } = reportsDuDecoupage();
  const communes = new Map<string, CollecteCommune>();
  const cetteAnnee = new Date().getUTCFullYear();
  let derniere = 0;
  // Trois enquêtes au plus : au-delà, la réponse aurait pu changer.
  for (let annee = cetteAnnee; annee >= cetteAnnee - 3; annee--) {
    const services = (
      await lignes<{ code_service: number; code_dechet?: string }>(lireJson, 'liste-des-services-de-collecte-par-annee-donnees-publiques', {
        qs: `annee:${annee} AND code_dechet:"${RESIDUELLES}"`,
        select: 'code_service,code_dechet',
      })
    ).filter((s) => s.code_dechet === RESIDUELLES);
    const codes = [...new Set(services.map((s) => s.code_service))].sort((a, b) => a - b);
    // Une enquête en cours de saisie n'est pas encore une réponse.
    if (codes.length < 1000) continue;
    derniere ||= annee;
    const trouves = new Map<string, Map<number, string>>();
    for (let i = 0; i < codes.length; i += 150) {
      const lot = await lignes<{ code_commune: string; code_acteur: number; libelle_acteur: string; taux_desserte?: number }>(
        lireJson,
        'communes-desservies-par-annee-donnees-publiques',
        {
          qs: `annee:${annee} AND code_service:(${codes.slice(i, i + 150).join(' OR ')})`,
          select: 'code_commune,code_acteur,libelle_acteur,taux_desserte',
        },
      );
      for (const l of lot) {
        if (!l.taux_desserte) continue;
        const code = communeDe(actuelles.has(l.code_commune) ? l.code_commune : (reports.get(l.code_commune) ?? ''));
        if (!code || communes.has(code)) continue;
        if (!trouves.has(code)) trouves.set(code, new Map());
        trouves.get(code)!.set(l.code_acteur, l.libelle_acteur);
      }
    }
    for (const [code, t] of trouves) {
      communes.set(code, [
        annee,
        [...t]
          .sort(([a], [b]) => a - b)
          .map(([acteur, nom]) => [(acteurs.get(acteur)?.siret ?? '').replace(/\D/g, '').slice(0, 9), nom.trim()] as [string, string]),
      ]);
    }
  }
  if (communes.size < 25_000) return indisponible(dire, `Collecte des déchets : ${communes.size} communes seulement, on garde l’ingestion précédente.`);
  const liste = [...communes.values()];
  dire(
    `Collecte des déchets ${derniere} : ${communes.size.toLocaleString('fr-FR')} communes, ` +
      `${liste.filter((c) => c[1].length > 1).length} desservies par plusieurs acteurs, ` +
      `${liste.filter((c) => c[0] !== derniere).length} d’après une enquête plus ancienne.`,
  );
  return { annee: derniere, maj: new Date().toISOString().slice(0, 10), communes };
}

export function ecrireCollecteDechets(sortie: string, c: CollecteDechets): number {
  return ecrireParDepartement(sortie, 'dechets-collecte', c.communes, () => ({ maj: c.maj, annee: c.annee }));
}

// Lancé seul.
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { lireJson, sortie } = telechargerSiAbsent(join(fileURLToPath(new URL('.', import.meta.url)), '..'));
  const c = await collecterCollecteDechets(lireJson, console.log);
  if (c) console.log(`${ecrireCollecteDechets(sortie, c)} départements écrits.`);
}
