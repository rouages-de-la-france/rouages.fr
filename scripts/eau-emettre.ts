/**
 * L'eau potable : quel service la distribue dans chaque commune, en régie ou
 * en délégation, et à quel prix.
 *
 * Deux jeux de l'Observatoire des services d'eau et d'assainissement (SISPEA,
 * Office français de la biodiversité, Licence Ouverte), régénérés chaque nuit :
 * - la **composition communale des services**, une ligne par commune et par
 *   service, qui dit lequel dessert la commune ;
 * - les **données annuelles des services**, avec le prix TTC au mètre cube
 *   pour 120 m³ (indicateur D102.0).
 *
 * Jusqu'au 28 décembre 2026, la commune était rattachée au service par le
 * registre des transferts de compétences : parmi les structures qui déclarent
 * l'eau potable, la première dont SISPEA connaissait le SIREN. Comme un
 * syndicat dessert souvent une partie seulement de l'intercommunalité qui y
 * adhère, plus de 5 600 communes recevaient le prix d'un autre service que le leur. La
 * composition communale tranche. Au Mayet-de-Montagne : Vichy Communauté, en
 * régie, et non le syndicat du Val d'Allier.
 *
 * Le prix d'un service qui n'a pas encore publié le dernier exercice est celui
 * de l'exercice précédent, avec son année.
 *
 * L'API Hub'Eau expose ces indicateurs en JSON mais s'arrête à 2018, et le
 * catalogue de l'OFB refuse les lectures automatiques depuis novembre 2026.
 *
 * Lancé seul — `npx tsx scripts/eau-emettre.ts` —, il réécrit
 * `public/territoires/dep/XX-eau.json`.
 */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { classeur, composition, texte } from './assainissement-emettre.ts';
import { indisponible } from './echecs.ts';
import { ecrireParDepartement, telechargerSiAbsent } from './par-departement.ts';

const PRIX = (annee: number) => `https://www.services.eaufrance.fr/documents/openData/SISPEA_FR_${annee}_AEP.zip`;

/** Prix TTC du service au m³ pour une consommation de référence de 120 m³. */
const INDICATEUR_PRIX = 'D102.0';

/** Un autre service qui distribue l'eau dans une partie de la commune : nom, SIREN, prix, année du prix. */
export type AutreService = [nom: string, siren: string, prix: number | null, annee: number];

/**
 * Le service qui dessert la commune : prix, nom, mode de gestion, délégataire,
 * SIREN tel que SISPEA le publie (parfois l'ancien), année du prix — puis les
 * autres, quand plusieurs s'y partagent la distribution.
 */
export type EauCommune = [
  prix: number | null, nom: string, gestion: string, operateur: string, siren: string, annee: number, autres?: AutreService[],
];

export interface Eau {
  /** L'exercice de la composition communale. */
  annee: number;
  maj: string;
  /** Prix médian des services, par exercice, pour situer le sien. */
  medianes: Record<number, number>;
  communes: Map<string, EauCommune>;
}

/** Le prix de chaque entité de gestion, par son identifiant SISPEA. */
async function prixDe(
  annee: number,
  telecharger: (url: string, vers: string) => Promise<void>,
  cache: string,
): Promise<Map<string, number>> {
  const XLSX = await import('xlsx');
  const archive = join(cache, `sispea-services-aep-${annee}.zip`);
  await telecharger(PRIX(annee), archive);
  const feuille = 'Entités de gestion';
  const wb = XLSX.read(await classeur(archive, '*.xls'), { type: 'buffer', sheets: [feuille] });
  const lignes = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[feuille], { header: 1, raw: true });
  const entete = (lignes[0] ?? []).map((h) => String(h ?? '').trim());
  const id = entete.indexOf("Id SISPEA de l'entité de gestion");
  const prix = entete.indexOf(INDICATEUR_PRIX);
  if (id < 0 || prix < 0) throw new Error(`colonnes absentes des données ${annee} — le fichier a changé de forme`);
  const r = new Map<string, number>();
  for (const l of lignes.slice(1)) {
    const p = l[prix];
    if (typeof p === 'number' && p > 0) r.set(String(l[id] ?? '').trim(), Math.round(p * 100) / 100);
  }
  return r;
}

export async function collecterEau(
  telecharger: (url: string, vers: string) => Promise<void>,
  cache: string,
  dire: (m: string) => void,
): Promise<Eau | null> {
  const lu = await composition('AEP', telecharger, cache, dire);
  if (!lu) return indisponible(dire, 'Eau potable : la composition communale de SISPEA est introuvable.');

  const prix = new Map<number, Map<string, number>>();
  const medianes: Record<number, number> = {};
  for (const annee of [lu.annee, lu.annee - 1]) {
    try {
      const p = await prixDe(annee, telecharger, cache);
      const v = [...p.values()].sort((a, b) => a - b);
      if (v.length < 1000) continue;
      prix.set(annee, p);
      medianes[annee] = v[Math.floor(v.length / 2)];
    } catch (e) {
      dire(`  prix de l’eau ${annee} : ${(e as Error).message}`);
    }
  }
  if (prix.size === 0) return indisponible(dire, 'Eau potable : aucun prix lisible chez SISPEA.');

  const communes = new Map<string, EauCommune>();
  const vues = new Map<string, Set<string>>();
  let dates = 0;
  // Un service dont la commune est membre passe avant celui qui ne fait que la desservir.
  const ordre = (l: { adhesion: string }) => (/desservie seulement/i.test(l.adhesion) ? 1 : 0);
  for (const { code, distribution, entite, idEntite, collectivite, siren, mode, operateur } of [...lu.lignes].sort((a, b) => ordre(a) - ordre(b))) {
    if (!distribution) continue;
    const dejaVues = vues.get(code) ?? new Set();
    if (dejaVues.has(idEntite)) continue;
    vues.set(code, dejaVues.add(idEntite));
    const annee = [...prix.keys()].find((a) => prix.get(a)!.has(idEntite)) ?? lu.annee;
    const p = prix.get(annee)?.get(idEntite) ?? null;
    if (p !== null && annee !== lu.annee) dates++;
    const deja = communes.get(code);
    if (!deja) {
      communes.set(code, [p, collectivite, mode, operateur, siren, annee]);
      continue;
    }
    // Deux secteurs d'une même collectivité se distinguent par le nom de l'entité.
    const nom = collectivite === deja[1] && entite ? `${collectivite}, ${entite}` : collectivite;
    (deja[6] ??= []).push([texte(nom), siren, p, annee]);
  }
  if (communes.size < 30_000) return indisponible(dire, `Eau potable : ${communes.size} communes seulement, on garde l’ingestion précédente.`);
  const avecPrix = [...communes.values()].filter((c) => c[0] !== null).length;
  dire(
    `Eau potable ${lu.annee} : ${communes.size.toLocaleString('fr-FR')} communes, ${avecPrix.toLocaleString('fr-FR')} avec un prix ` +
      `(${dates.toLocaleString('fr-FR')} de l’exercice précédent), ${[...communes.values()].filter((c) => c[6]).length.toLocaleString('fr-FR')} servies par plusieurs services ; ` +
      `médianes ${JSON.stringify(medianes)}.`,
  );
  return { annee: lu.annee, maj: new Date().toISOString().slice(0, 10), medianes, communes };
}

export function ecrireEau(sortie: string, eau: Eau): number {
  return ecrireParDepartement(sortie, 'eau', eau.communes, () => ({ maj: eau.maj, annee: eau.annee, medianes: eau.medianes }));
}

// Lancé seul.
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { telecharger, cache, sortie } = telechargerSiAbsent(join(fileURLToPath(new URL('.', import.meta.url)), '..'));
  const eau = await collecterEau(telecharger, cache, console.log);
  if (eau) console.log(`${ecrireEau(sortie, eau)} départements écrits.`);
}
