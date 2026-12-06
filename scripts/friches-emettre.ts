/**
 * Les friches de chaque commune, d'après Cartofriches, l'inventaire national
 * du Cerema (Licence ouverte 2.0, « Cerema, Cartofriches »).
 *
 * **Ce qui est lu.** L'API Données foncières du Cerema, en accès libre, par
 * département : `apidf-preprod.cerema.fr/cartofriches/friches/?coddep=XX`,
 * par pages de cinq cents qu'on suit par `next`. C'est l'hôte que la page de
 * Cartofriches désigne ; le site cartofriches.cerema.fr lui-même refuse les
 * robots (`Disallow: /`), et la collecte ne le parcourt pas — la page n'y
 * renvoie que par un lien, pour le visiteur.
 *
 * **Ce qui est repris.** L'identifiant du site, son statut tel que le Cerema
 * l'écrit (« friche avec projet », « friche sans projet », « friche
 * potentielle », « friche reconvertie »), son type, la source qui l'a
 * signalé, et la surface de l'unité foncière en hectares. **Pas le nom du
 * site** : il reprend souvent une ancienne raison sociale ou un titre de
 * dossier (« Ent. … », « Maison … »), parfois le nom d'une personne, et la
 * liste ne donne aucun SIRET pour vérifier sa diffusion. Ni le propriétaire,
 * ni les parcelles cadastrales, ni le producteur de la fiche.
 *
 * **Un même terrain, signalé deux fois.** Deux sources peuvent décrire la même
 * unité foncière (une étude de l'ADEME et l'ancien inventaire BASIAS, au
 * Mayet-de-Montagne). Les sites d'une commune qui portent exactement les
 * mêmes parcelles sont comptés une fois : on garde celui dont le statut est
 * le plus avancé, puis celui que le Cerema a vérifié.
 *
 * Lancé seul — `npx tsx scripts/friches-emettre.ts` —, il réécrit
 * `public/territoires/dep/XX-friches.json`.
 */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { codeCommune, communeDe, ecrireParDepartement, reportsDuDecoupage, telechargerSiAbsent } from './par-departement.ts';
import { departementsFrance } from './francetravail-emettre.ts';
import { indisponible } from './echecs.ts';

export const API = 'https://apidf-preprod.cerema.fr/cartofriches/friches/';
export const FICHE = 'https://cartofriches.cerema.fr/?site=';
const PAGE = 500;
/** En deçà, la lecture a manqué des départements : il y en avait 32 729 le 6 décembre 2026. */
const MINIMUM = 25_000;
/** Du plus avancé au moins avancé : c'est l'ordre de la page, et celui du dédoublonnage. */
const ORDRE_STATUTS = ['friche reconvertie', 'friche avec projet', 'friche sans projet', 'friche potentielle'];

export interface SiteBrut {
  site_id?: string;
  site_type?: string | null;
  site_statut?: string | null;
  comm_insee?: string | null;
  unite_fonciere_surface?: number | null;
  unite_fonciere_refcad?: string | null;
  source_nom?: string | null;
}

/** [identifiant, statut (rang), type (rang, ou -1 inconnu), source (rang, ou -1), surface de l'unité foncière en ha, ou null] */
export type LigneFriche = [string, number, number, number, number | null];

export interface Friches {
  maj: string;
  statuts: string[];
  types: string[];
  sources: string[];
  communes: Map<string, LigneFriche[]>;
}

const nonVerifie = (source: string) => /non v[ée]rifi[ée]/i.test(source);

/**
 * Les sites rangés par commune, une unité foncière comptée une fois.
 * `commune` ramène un code au découpage en vigueur, ou rien.
 */
export function ranger(sites: SiteBrut[], commune: (brut: string) => string | undefined): Omit<Friches, 'maj'> & { sansCommune: number; doublons: number } {
  // « A supprimer » : un site que le Cerema a marqué pour être retiré (un seul le 6 décembre 2026).
  const statuts = [...new Set(sites.map((s) => (s.site_statut ?? '').trim()).filter((s) => s && !/supprimer/i.test(s)))].sort(
    (a, b) => (ORDRE_STATUTS.indexOf(a) + 1 || 99) - (ORDRE_STATUTS.indexOf(b) + 1 || 99) || a.localeCompare(b, 'fr'),
  );
  const types = [...new Set(sites.map((s) => (s.site_type ?? '').trim()).filter((t) => t && t !== 'inconnu'))].sort((a, b) => a.localeCompare(b, 'fr'));
  const sources = [...new Set(sites.map((s) => (s.source_nom ?? '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'fr'));
  const rangStatut = new Map(statuts.map((s, i) => [s, i]));
  const parCommune = new Map<string, Map<string, { ligne: LigneFriche; verifie: boolean }>>();
  let sansCommune = 0;
  let doublons = 0;
  for (const s of sites) {
    const id = (s.site_id ?? '').trim();
    const statut = (s.site_statut ?? '').trim();
    if (!id || !rangStatut.has(statut)) continue;
    const c = commune(s.comm_insee ?? '');
    if (!c) {
      sansCommune++;
      continue;
    }
    const type = (s.site_type ?? '').trim();
    const source = (s.source_nom ?? '').trim();
    const surface = typeof s.unite_fonciere_surface === 'number' && s.unite_fonciere_surface > 0 ? Math.round(s.unite_fonciere_surface / 1000) / 10 : null;
    const ligne: LigneFriche = [id, rangStatut.get(statut)!, types.indexOf(type), sources.indexOf(source), surface];
    // Les parcelles, triées, font la clé ; sans parcelles, le site est seul de son espèce.
    const parcelles = [...(s.unite_fonciere_refcad ?? '').matchAll(/[0-9A-Z]{14}/g)].map((m) => m[0]).sort().join(',');
    const cle = parcelles || `#${id}`;
    const m = parCommune.get(c) ?? new Map<string, { ligne: LigneFriche; verifie: boolean }>();
    parCommune.set(c, m);
    const deja = m.get(cle);
    const candidat = { ligne, verifie: Boolean(source) && !nonVerifie(source) };
    if (deja) {
      doublons++;
      const mieux =
        candidat.ligne[1] < deja.ligne[1] ||
        (candidat.ligne[1] === deja.ligne[1] && candidat.verifie && !deja.verifie) ||
        (candidat.ligne[1] === deja.ligne[1] && candidat.verifie === deja.verifie && candidat.ligne[0] < deja.ligne[0]);
      if (mieux) m.set(cle, candidat);
    } else m.set(cle, candidat);
  }
  const communes = new Map<string, LigneFriche[]>();
  for (const [c, m] of parCommune) {
    communes.set(
      c,
      [...m.values()].map((x) => x.ligne).sort((a, b) => a[1] - b[1] || (b[4] ?? 0) - (a[4] ?? 0) || a[0].localeCompare(b[0])),
    );
  }
  return { statuts, types, sources, communes, sansCommune, doublons };
}

export async function collecterFriches(json: <T>(url: string) => Promise<T>, dire: (m: string) => void): Promise<Friches | null> {
  const { actuelles, reports } = reportsDuDecoupage();
  const commune = (brut: string) => {
    const c = communeDe(codeCommune(brut));
    return actuelles.has(c) ? c : reports.get(c);
  };
  const sites: SiteBrut[] = [];
  const vus = new Set<string>();
  // Les 101 départements : l'API refuse les collectivités d'outre-mer (975 répond 403).
  for (const dep of departementsFrance().filter((d) => d.length === 2 || /^97[1-46]$/.test(d))) {
    let url: string | null = `${API}?${new URLSearchParams({ coddep: dep, page_size: String(PAGE) })}`;
    let annonce = 0;
    let lus = 0;
    while (url) {
      const r: { count?: number; next?: string | null; results?: SiteBrut[] } = await json(url);
      if (!Array.isArray(r.results)) throw new Error(`Cartofriches ${dep} : réponse sans « results » — l’API a changé de forme`);
      annonce = r.count ?? annonce;
      for (const s of r.results) {
        const id = s.site_id ?? '';
        lus++;
        if (vus.has(id)) continue;
        vus.add(id);
        sites.push(s);
      }
      // L'API annonce sa page suivante en http : on la suit en https.
      url = r.next ? r.next.replace(/^http:/, 'https:') : null;
    }
    if (lus !== annonce) throw new Error(`Cartofriches ${dep} : ${lus} sites lus pour ${annonce} annoncés`);
  }
  if (sites.length < MINIMUM) {
    return indisponible(dire, `Cartofriches : ${sites.length} sites seulement, on garde l’ingestion précédente.`);
  }
  const { statuts, types, sources, communes, sansCommune, doublons } = ranger(sites, commune);
  const n = [...communes.values()].reduce((t, l) => t + l.length, 0);
  dire(
    `Cartofriches : ${sites.length.toLocaleString('fr-FR')} sites, ${n.toLocaleString('fr-FR')} unités foncières dans ` +
      `${communes.size.toLocaleString('fr-FR')} communes ; ${doublons.toLocaleString('fr-FR')} signalements en double d’une même unité` +
      (sansCommune ? `, ${sansCommune} sites sans commune connue écartés.` : '.'),
  );
  return { maj: new Date().toISOString().slice(0, 10), statuts, types, sources, communes };
}

export function ecrireFriches(sortie: string, x: Friches): number {
  return ecrireParDepartement(sortie, 'friches', x.communes, () => ({ maj: x.maj, statuts: x.statuts, types: x.types, sources: x.sources }));
}

// Lancé seul : réécrit les fichiers.
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { lireJson, sortie } = telechargerSiAbsent(join(fileURLToPath(new URL('.', import.meta.url)), '..'));
  const x = await collecterFriches(lireJson as <T>(url: string) => Promise<T>, console.log);
  if (x) console.log(`${ecrireFriches(sortie, x)} départements écrits.`);
}
