/**
 * Les zones d'activité de chaque commune : leur périmètre d'après la BD TOPO
 * de l'IGN, et ce qu'on y trouve — les établissements actifs que SIRENE situe
 * dedans, dont les employeurs, et les friches que Cartofriches y recense.
 *
 * **Pourquoi pas l'inventaire légal.** La loi Climat et résilience fait
 * inventorier les zones d'activité par l'intercommunalité (code de
 * l'urbanisme, art. L. 318-8-2), avec un taux de vacance calculé sur la
 * cotisation foncière des entreprises. Elle n'en impose pas la publication,
 * aucun jeu national ne les réunit, et le taux repose sur une donnée fiscale
 * que seule l'intercommunalité obtient. Les deux comptes qui suivent ne sont
 * pas ce taux, et la page le dit : ce sont des faits qu'on peut sourcer.
 *
 * **Ce qui est lu, département par département.**
 * - Les zones : `BDTOPO_V3:zone_d_activite_ou_d_interet` sur la Géoplateforme,
 *   nature « Zone industrielle » — que la BD TOPO détaille en zone d'activités,
 *   zone artisanale, parc d'activités tertiaires… —, rattachées à la commune
 *   que l'IGN leur donne. Le nom est le toponyme de l'IGN : un nom de lieu.
 * - Les établissements actifs du département et leur caractère employeur,
 *   d'après la copie de SIRENE d'Opendatasoft, par leurs coordonnées. Rien
 *   n'est nommé : ce sont des comptes. Un établissement situé de l'autre côté
 *   d'une limite départementale n'est pas compté dans la zone voisine.
 * - Les contours des friches de Cartofriches (`geofriches`), rattachées à la
 *   zone qui contient leur point intérieur.
 *
 * Lancé seul — `npx tsx scripts/zones-activite-emettre.ts` —, il réécrit
 * `public/territoires/dep/XX-zones-activite.json`.
 */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { codeCommune, communeDe, ecrireParDepartement, reportsDuDecoupage, telechargerSiAbsent } from './par-departement.ts';
import { departementsFrance } from './francetravail-emettre.ts';
import { dedans, type Anneau } from './espaces-emettre.ts';
import { pointInterieur } from './leader-emettre.ts';
import { indisponible } from './echecs.ts';
import { lireObstinement } from './refus.ts';

const WFS = 'https://data.geopf.fr/wfs/ows';
const COUCHE = 'BDTOPO_V3:zone_d_activite_ou_d_interet';
const SIRENE = 'https://public.opendatasoft.com/api/explore/v2.1/catalog/datasets/economicref-france-sirene-v3/exports/csv';
const FRICHES = 'https://apidf-preprod.cerema.fr/cartofriches/geofriches/';
const PAGE = 1000;
/** En deçà, la lecture a manqué des départements : il y en avait 14 537 le 7 décembre 2026. */
const MINIMUM = 12_000;
const STATUTS_FRICHES = ['friche reconvertie', 'friche avec projet', 'friche sans projet', 'friche potentielle'];

type Geometrie = { type: string; coordinates: unknown } | null;
interface Entite<P> {
  id?: string;
  properties?: P;
  geometry?: Geometrie;
}

/**
 * Les mètres d'une projection équirectangulaire locale : assez juste pour
 * tester l'appartenance d'un point et mesurer une zone de quelques hectares.
 */
const RAYON = 6_371_008.8;
const RAD = Math.PI / 180;
export const projeter = (lon: number, lat: number, latRef: number): [number, number] => [
  lon * RAD * RAYON * Math.cos(latRef * RAD),
  lat * RAD * RAYON,
];

/** Les anneaux d'un polygone ou multipolygone GeoJSON, projetés à plat. */
export function anneaux(g: Geometrie, latRef: number): Anneau[] {
  if (!g) return [];
  const polys = g.type === 'Polygon' ? [g.coordinates as number[][][]] : g.type === 'MultiPolygon' ? (g.coordinates as number[][][][]) : [];
  const out: Anneau[] = [];
  for (const p of polys) {
    for (const r of p) {
      const a: number[] = [];
      for (const [lon, lat] of r) a.push(...projeter(lon, lat, latRef));
      if (a.length >= 8) out.push(a);
    }
  }
  return out;
}

/** L'aire d'un anneau plat, en m². */
function aire(r: Anneau): number {
  let s = 0;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) s += r[j] * r[i + 1] - r[i] * r[j + 1];
  return Math.abs(s) / 2;
}

/** La surface en hectares : pour chaque polygone, l'anneau extérieur moins ses trous. */
export function hectares(g: Geometrie, latRef: number): number {
  if (!g) return 0;
  const polys = g.type === 'Polygon' ? [g.coordinates as number[][][]] : g.type === 'MultiPolygon' ? (g.coordinates as number[][][][]) : [];
  let m2 = 0;
  for (const p of polys) {
    p.forEach((r, k) => {
      const a: number[] = [];
      for (const [lon, lat] of r) a.push(...projeter(lon, lat, latRef));
      m2 += (k === 0 ? 1 : -1) * aire(a);
    });
  }
  return Math.max(0, m2) / 10_000;
}

/** La latitude moyenne des sommets : la référence de la projection locale. */
function latitudeDe(g: Geometrie): number | null {
  if (!g) return null;
  const pts = JSON.stringify(g.coordinates).match(/-?\d+(\.\d+)?,-?\d+(\.\d+)?/g) ?? [];
  if (pts.length === 0) return null;
  let s = 0;
  for (const p of pts) s += Number(p.split(',')[1]);
  return s / pts.length;
}

interface Zone {
  commune: string;
  nom: string | null;
  nature: string;
  anneaux: Anneau[];
  boite: [number, number, number, number];
  hectares: number;
  actifs: number;
  employeurs: number;
  friches: number[];
}

/** [nom ou null, nature détaillée (rang, ou -1), surface en ha, établissements actifs, dont employeurs, friches par statut] */
export type LigneZone = [string | null, number, number, number, number, number[]];

export interface ZonesActivite {
  maj: string;
  natures: string[];
  statutsFriches: string[];
  communes: Map<string, LigneZone[]>;
}

function boiteDe(anns: Anneau[]): [number, number, number, number] {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const r of anns) {
    for (let i = 0; i < r.length; i += 2) {
      x0 = Math.min(x0, r[i]);
      x1 = Math.max(x1, r[i]);
      y0 = Math.min(y0, r[i + 1]);
      y1 = Math.max(y1, r[i + 1]);
    }
  }
  return [x0, y0, x1, y1];
}

/** La zone qui contient le point, s'il y en a une ; la plus petite quand deux se chevauchent. */
export function zoneDe(zones: Zone[], x: number, y: number): Zone | undefined {
  let trouvee: Zone | undefined;
  for (const z of zones) {
    const [x0, y0, x1, y1] = z.boite;
    if (x < x0 || x > x1 || y < y0 || y > y1) continue;
    if (!dedans(x, y, z.anneaux)) continue;
    if (!trouvee || z.hectares < trouvee.hectares) trouvee = z;
  }
  return trouvee;
}

/** Les coordonnées « lat, lon » de la copie de SIRENE, ou rien. */
export function lireSirene(csv: string): { lat: number; lon: number; employeur: boolean }[] {
  const out: { lat: number; lon: number; employeur: boolean }[] = [];
  for (const ligne of csv.replace(/^﻿/, '').split('\n').slice(1)) {
    const [geo, emp] = ligne.split(';');
    const m = /^\s*"?(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)"?\s*$/.exec(geo ?? '');
    if (!m) continue;
    out.push({ lat: Number(m[1]), lon: Number(m[2]), employeur: (emp ?? '').trim() === 'Oui' });
  }
  return out;
}

export async function collecterZonesActivite(
  json: <T>(url: string) => Promise<T>,
  texte: (url: string) => Promise<string>,
  dire: (m: string) => void,
): Promise<ZonesActivite | null> {
  const { actuelles, reports } = reportsDuDecoupage();
  const commune = (brut: string) => {
    const c = communeDe(codeCommune(brut));
    return actuelles.has(c) ? c : reports.get(c);
  };
  const natures = new Set<string>();
  const toutes: Zone[] = [];
  let nEtab = 0;
  let nFriches = 0;
  let sansCommune = 0;
  // Les 101 départements : Cartofriches refuse les collectivités d'outre-mer, et la BD TOPO ne les couvre pas toutes.
  const essai = (process.env.ROUAGES_DEPS ?? '').split(',').filter(Boolean);
  for (const dep of departementsFrance().filter((d) => (d.length === 2 || /^97[1-46]$/.test(d)) && (essai.length === 0 || essai.includes(d)))) {
    const zones: Zone[] = [];
    for (let debut = 0; ; debut += PAGE) {
      const url =
        `${WFS}?` +
        new URLSearchParams({
          service: 'WFS',
          version: '2.0.0',
          request: 'GetFeature',
          typeNames: COUCHE,
          outputFormat: 'application/json',
          srsName: 'EPSG:4326',
          cql_filter: `nature='Zone industrielle' AND insee_commune LIKE '${dep}%'`,
          count: String(PAGE),
          startIndex: String(debut),
          sortBy: 'cleabs',
        });
      const r = await json<{ features?: Entite<{ insee_commune?: string; toponyme?: string | null; nature_detaillee?: string | null; etat_de_l_objet?: string }>[] }>(url);
      if (!Array.isArray(r.features)) throw new Error(`BD TOPO ${dep} : réponse sans « features »`);
      for (const f of r.features) {
        const p = f.properties ?? {};
        if (p.etat_de_l_objet && p.etat_de_l_objet !== 'En service') continue;
        const c = commune(p.insee_commune ?? '');
        if (!c) {
          sansCommune++;
          continue;
        }
        // Les coordonnées GeoJSON sont en [lon, lat] : la projection locale se règle sur 46,5° partout, la mesure sur la zone.
        const lat = latitudeDe(f.geometry ?? null);
        if (lat === null) continue;
        const anns = anneaux(f.geometry ?? null, 46.5);
        if (anns.length === 0) continue;
        const nature = (p.nature_detaillee ?? '').trim();
        if (nature) natures.add(nature);
        zones.push({
          commune: c,
          nom: (p.toponyme ?? '').trim() || null,
          nature,
          anneaux: anns,
          boite: boiteDe(anns),
          hectares: Math.round(hectares(f.geometry ?? null, lat) * 10) / 10,
          actifs: 0,
          employeurs: 0,
          friches: STATUTS_FRICHES.map(() => 0),
        });
      }
      if (r.features.length < PAGE) break;
    }
    if (zones.length > 0) {
      const csv = await texte(
        `${SIRENE}?` +
          new URLSearchParams({
            select: 'geolocetablissement,caractereemployeuretablissement',
            where: `etatadministratifetablissement='Actif' and codedepartementetablissement='${dep}'`,
          }),
      );
      for (const e of lireSirene(csv)) {
        const [x, y] = projeter(e.lon, e.lat, 46.5);
        const z = zoneDe(zones, x, y);
        if (!z) continue;
        z.actifs++;
        if (e.employeur) z.employeurs++;
        nEtab++;
      }
      let url: string | null = `${FRICHES}?${new URLSearchParams({ coddep: dep, page_size: '500' })}`;
      while (url) {
        const r: { next?: string | null; features?: Entite<{ site_statut?: string }>[] } = await json(url);
        for (const f of r.features ?? []) {
          const k = STATUTS_FRICHES.indexOf((f.properties?.site_statut ?? '').trim());
          if (k < 0) continue;
          const pt = pointInterieur(anneaux(f.geometry ?? null, 46.5));
          if (!pt) continue;
          const z = zoneDe(zones, pt[0], pt[1]);
          if (!z) continue;
          z.friches[k]++;
          nFriches++;
        }
        url = r.next ? r.next.replace(/^http:/, 'https:') : null;
      }
    }
    toutes.push(...zones);
  }
  if (essai.length === 0 && toutes.length < MINIMUM) {
    return indisponible(dire, `Zones d’activité : ${toutes.length} seulement, on garde l’ingestion précédente.`);
  }
  const listeNatures = [...natures].sort((a, b) => a.localeCompare(b, 'fr'));
  const communes = new Map<string, LigneZone[]>();
  for (const z of toutes) {
    if (!communes.has(z.commune)) communes.set(z.commune, []);
    communes.get(z.commune)!.push([z.nom, z.nature ? listeNatures.indexOf(z.nature) : -1, z.hectares, z.actifs, z.employeurs, z.friches]);
  }
  for (const l of communes.values()) l.sort((a, b) => b[2] - a[2] || (a[0] ?? '').localeCompare(b[0] ?? '', 'fr'));
  dire(
    `Zones d’activité : ${toutes.length.toLocaleString('fr-FR')} dans ${communes.size.toLocaleString('fr-FR')} communes, ` +
      `${nEtab.toLocaleString('fr-FR')} établissements actifs et ${nFriches.toLocaleString('fr-FR')} friches dans leurs périmètres` +
      (sansCommune ? ` ; ${sansCommune} zones sans commune connue écartées.` : '.'),
  );
  return { maj: new Date().toISOString().slice(0, 10), natures: listeNatures, statutsFriches: STATUTS_FRICHES, communes };
}

export function ecrireZonesActivite(sortie: string, x: ZonesActivite): number {
  return ecrireParDepartement(sortie, 'zones-activite', x.communes, () => ({ maj: x.maj, natures: x.natures, statutsFriches: x.statutsFriches }));
}

// Lancé seul : réécrit les fichiers. `ROUAGES_DEPS=03` pour un essai sur un département.
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { lireJson, obstine, sortie } = telechargerSiAbsent(join(fileURLToPath(new URL('.', import.meta.url)), '..'));
  const x = await collecterZonesActivite(lireJson as <T>(url: string) => Promise<T>, (url) => lireObstinement(url, () => obstine(url), (r) => r.text()), console.log);
  if (x) console.log(`${ecrireZonesActivite(sortie, x)} départements écrits.`);
}
