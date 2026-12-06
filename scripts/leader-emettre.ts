/**
 * Les groupes d'action locale (GAL) LEADER 2023-2027 de chaque commune.
 *
 * LEADER est une intervention du FEADER que gèrent les conseils régionaux.
 * Aucune liste nationale des communes des GAL n'est publiée (décision du
 * 13 novembre 2026 : collecter région par région, et demander un fichier
 * national). La collecte lit donc ce que chaque Région publie, sous la forme
 * qu'elle a choisie, et le fichier écrit dit quelles régions sont couvertes :
 * une commune d'une région absente n'est pas « hors LEADER », elle est
 * inconnue.
 *
 *   — Hauts-de-France : la liste des communes de chaque GAL, par code INSEE,
 *     y compris celles du Val-d'Oise que compte le GAL du PNR Oise-Pays de
 *     France ;
 *   — Pays de la Loire : les contours des GAL (ODbL). Un GAL réunit des
 *     communes entières : une commune en est quand un point intérieur de son
 *     contour tombe dans celui du GAL. Le fichier régional porte aussi le nom
 *     d'un contact : il n'est pas lu ;
 *   — Normandie : les contours des GAL (Licence ouverte 2.0), lus sur le
 *     service WFS de la Région, que son jeu sur data.gouv.fr désigne. La
 *     couche porte aussi le « Territoire urbain inéligible », qui n'est pas
 *     un GAL : il est écarté. La page de son SIG refuse les lectures
 *     automatiques ; le service WFS, lui, est fait pour elles ;
 *   — Auvergne-Rhône-Alpes : les contours des 13 GAL de 2023-2027
 *     (Licence ouverte 2.0), sur le service WFS du CRAIG pour la Région. Les
 *     métropoles en sont exclues. Les noms sont en capitales, tels que la
 *     couche les écrit ;
 *   — Grand Est : les contours des 35 GAL (Licence ouverte), sur le service
 *     WFS de DataGrandEst pour la Région, fusion des communes de GéoFLA 2016.
 *     La fiche ne dit pas la programmation : 31 noms sont ceux que LEADER
 *     France publie pour 2023-2027, et Localtis compte 35 GAL dans la région
 *     pour 2023-2027 (13 octobre 2023).
 *
 * Chaque région est facultative : celle qui échoue n'emporte pas les autres.
 *
 * Lancé seul — `tsx scripts/leader-emettre.ts` —, il réécrit les fichiers
 * `public/territoires/dep/XX-leader.json`, et a besoin des contours des
 * communes (`scripts/contours-emettre.ts`).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import XLSX from 'xlsx';
import { contoursDesCommunes, dedans, ECHELLE, type Anneau } from './espaces-emettre.ts';
import { communeDe, departementDe, ecrireParDepartement, reportsDuDecoupage, telechargerSiAbsent } from './par-departement.ts';
import { indisponible } from './echecs.ts';

export const REGIONS = {
  '32': {
    nom: 'Hauts-de-France',
    jeu: '6712f7222432948efa2feb19',
    url: 'https://sig.hautsdefrance.fr/ext/opendata/Amenagement/gal/gal_com_2023.xlsx',
    licence: 'non précisée',
    deps: ['02', '59', '60', '62', '80'],
  },
  '52': {
    nom: 'Pays de la Loire',
    jeu: '5e322382dee7e71547f5c8fc',
    url: 'https://data.paysdelaloire.fr/api/explore/v2.1/catalog/datasets/groupements-dactions-locales-en-pays-de-la-loire/exports/geojson',
    licence: 'ODbL',
    deps: ['44', '49', '53', '72', '85'],
  },
  '28': {
    nom: 'Normandie',
    jeu: '6ab70e7d55b2020a2104fa96',
    url:
      'https://carto.normandie.fr/server/services/geoservices/MapServer/WFSServer?' +
      new URLSearchParams({
        request: 'GetFeature',
        service: 'WFS',
        version: '2.0.0',
        typeName: 'geoservices:Europe_et_international_-_Groupes_d_action_locale_LEADER_2023-2027_-_Normandie',
        srsname: 'urn:ogc:def:crs:EPSG::4326',
        outputFormat: 'GEOJSON',
      }),
    licence: 'Licence ouverte 2.0',
    deps: ['14', '27', '50', '61', '76'],
  },
  '84': {
    nom: 'Auvergne-Rhône-Alpes',
    jeu: '7be81825-3576-4f58-9c8d-894361e6668e',
    url:
      'https://ids.craig.fr/wxs/public/wfs?' +
      new URLSearchParams({
        service: 'WFS',
        version: '2.0.0',
        request: 'GetFeature',
        typeNames: 'CR_AURA_GAL_LEADER_2023_2027',
        outputFormat: 'application/json',
        srsName: 'EPSG:4326',
      }),
    licence: 'Licence ouverte 2.0',
    deps: ['01', '03', '07', '15', '26', '38', '42', '43', '63', '69', '73', '74'],
  },
  '44': {
    nom: 'Grand Est',
    jeu: 'FR-200052264-GAL_Grand_Est',
    url:
      'https://www.datagrandest.fr/geoserver/region-grand-est/ows?' +
      new URLSearchParams({
        service: 'WFS',
        version: '2.0.0',
        request: 'GetFeature',
        typeNames: 'region-grand-est:gal',
        outputFormat: 'application/json',
        srsName: 'EPSG:4326',
      }),
    licence: 'Licence ouverte (Etalab, 2011)',
    deps: ['08', '10', '51', '52', '54', '55', '57', '67', '68', '88'],
  },
} as const;

export interface Leader {
  maj: string;
  /** Les régions lues, avec la date de lecture : la couverture que la page affiche. */
  regions: Record<string, string>;
  /** Par commune : le nom de son GAL. */
  communes: Map<string, string>;
}

/** Un point à l'intérieur des anneaux : le milieu du plus large segment intérieur, à mi-hauteur du plus grand anneau. */
export function pointInterieur(anneaux: Anneau[]): [number, number] | null {
  let grand: Anneau | null = null;
  let etendue = -1;
  for (const r of anneaux) {
    let y0 = Infinity;
    let y1 = -Infinity;
    for (let i = 1; i < r.length; i += 2) {
      y0 = Math.min(y0, r[i]);
      y1 = Math.max(y1, r[i]);
    }
    if (y1 - y0 > etendue) {
      etendue = y1 - y0;
      grand = r;
    }
  }
  if (!grand) return null;
  let y0 = Infinity;
  let y1 = -Infinity;
  for (let i = 1; i < grand.length; i += 2) {
    y0 = Math.min(y0, grand[i]);
    y1 = Math.max(y1, grand[i]);
  }
  // Un peu à côté du milieu, pour ne pas tomber pile sur un sommet.
  const y = (y0 + y1) / 2 + 0.37;
  const xs: number[] = [];
  for (const r of anneaux) {
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
      const yi = r[i + 1];
      const yj = r[j + 1];
      if (yi > y !== yj > y) xs.push(r[i] + ((r[j] - r[i]) * (y - yi)) / (yj - yi));
    }
  }
  xs.sort((a, b) => a - b);
  let meilleur: [number, number] | null = null;
  let largeur = -1;
  for (let k = 0; k + 1 < xs.length; k += 2) {
    if (xs[k + 1] - xs[k] > largeur) {
      largeur = xs[k + 1] - xs[k];
      meilleur = [(xs[k] + xs[k + 1]) / 2, y];
    }
  }
  return meilleur;
}

type Geometrie = { type: 'Polygon' | 'MultiPolygon'; coordinates: number[][][] | number[][][][] };

/** Les anneaux d'une géométrie GeoJSON en degrés, à l'échelle des contours. */
export function anneauxDe(g: Geometrie): Anneau[] {
  const polygones = (g.type === 'Polygon' ? [g.coordinates] : g.coordinates) as number[][][][];
  return polygones.flatMap((p) => p.map((r) => r.flatMap(([x, y]) => [Math.round(x * ECHELLE), Math.round(y * ECHELLE)])));
}

export async function collecterLeader(
  telecharger: (url: string, vers: string) => Promise<void>,
  cache: string,
  sortie: string,
  dire: (m: string) => void,
): Promise<Leader | null> {
  const { actuelles, reports } = reportsDuDecoupage();
  const actuelle = (brut: string) => {
    const c = communeDe(brut);
    return actuelles.has(c) ? c : (reports.get(c) ?? null);
  };
  const jour = new Date().toISOString().slice(0, 10);
  const communes = new Map<string, string>();
  const regions: Record<string, string> = {};

  // Hauts-de-France : une ligne par commune, le code INSEE lu comme un nombre par le tableur.
  try {
    const r = REGIONS['32'];
    const vers = join(cache, `leader-hauts-de-france-${jour}.xlsx`);
    await telecharger(r.url, vers);
    const wb = XLSX.read(readFileSync(vers));
    const lignes = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[wb.SheetNames[0]], { header: 1 });
    const entete = (lignes[0] as string[]).map((x) => String(x ?? '').trim().toLowerCase());
    const iCode = entete.indexOf('insee_com');
    const iGal = entete.indexOf('gal');
    if (iCode < 0 || iGal < 0) throw new Error('colonnes « insee_com » et « gal » introuvables');
    let n = 0;
    for (const l of lignes.slice(1)) {
      const brut = String(l[iCode] ?? '').trim();
      const gal = String(l[iGal] ?? '').trim().replace(/\s+/g, ' ');
      if (!brut || !gal) continue;
      const code = actuelle(brut.padStart(5, '0'));
      // Un GAL peut déborder de la région : celui du PNR Oise-Pays de France compte des communes du Val-d'Oise.
      if (!code) continue;
      communes.set(code, gal);
      n++;
    }
    if (n < 1000) throw new Error(`${n} communes seulement`);
    regions['32'] = jour;
    dire(`LEADER : Hauts-de-France, ${n.toLocaleString('fr-FR')} communes.`);
  } catch (e) {
    dire(`LEADER : Hauts-de-France non lus (${(e as Error).message}).`);
  }

  // Les autres régions : les contours des GAL, croisés avec ceux des communes.
  let contours: ReturnType<typeof contoursDesCommunes> | null = null;
  const parContours = async (reg: '52' | '28' | '84' | '44', fichier: string, nomDe: (p: Record<string, unknown>) => string, prefixe: string, minimum = 15) => {
    const r = REGIONS[reg];
    try {
      const vers = join(cache, `leader-${fichier}-${jour}.geojson`);
      await telecharger(r.url, vers);
      const fc = JSON.parse(readFileSync(vers, 'utf8')) as {
        features: { properties: Record<string, unknown>; geometry: Geometrie | null }[];
      };
      const gals = fc.features
        .filter((f) => f.geometry)
        .map((f) => {
          const anneaux = anneauxDe(f.geometry!);
          let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
          for (const a of anneaux)
            for (let i = 0; i < a.length; i += 2) {
              x0 = Math.min(x0, a[i]);
              x1 = Math.max(x1, a[i]);
              y0 = Math.min(y0, a[i + 1]);
              y1 = Math.max(y1, a[i + 1]);
            }
          return { nom: nomDe(f.properties).trim().replace(/\s+/g, ' '), anneaux, cadre: [x0, y0, x1, y1] as const };
        })
        .filter((g) => g.nom);
      if (gals.length < minimum) throw new Error(`${gals.length} GAL seulement`);
      contours ??= contoursDesCommunes(sortie);
      let n = 0;
      for (const [code, anneaux] of contours) {
        if (!(r.deps as readonly string[]).includes(departementDe(code))) continue;
        const p = pointInterieur(anneaux);
        if (!p) continue;
        const g = gals.find((x) => p[0] >= x.cadre[0] && p[0] <= x.cadre[2] && p[1] >= x.cadre[1] && p[1] <= x.cadre[3] && dedans(p[0], p[1], x.anneaux));
        if (!g) continue;
        communes.set(code, `${prefixe}${g.nom}`);
        n++;
      }
      if (n < 500) throw new Error(`${n} communes seulement`);
      regions[reg] = jour;
      dire(`LEADER : ${r.nom}, ${gals.length} GAL, ${n.toLocaleString('fr-FR')} communes.`);
    } catch (e) {
      dire(`LEADER : ${r.nom} non lus (${(e as Error).message}).`);
    }
  };
  // Le nom seul : le contact nominatif du fichier n'est pas lu.
  await parContours('52', 'pays-de-la-loire', (p) => String(p.gal ?? p['Libellé GAL'] ?? ''), 'GAL ');
  // Les noms portent déjà « GAL » ; le territoire urbain inéligible n'en est pas un.
  await parContours('28', 'normandie', (p) => {
    const nom = String(p.gal ?? '');
    return /^GAL\b/i.test(nom.trim()) ? nom : '';
  }, '');
  // Treize grands GAL depuis 2023, un ou deux par département.
  await parContours('84', 'auvergne-rhone-alpes', (p) => String(p.GAL_2327 ?? ''), '', 12);
  // Trente-cinq GAL, sous leur libellé en capitales ; la couche ne dit pas sa
  // programmation, mais 31 de ses noms sont ceux que LEADER France donne pour
  // 2023-2027, et 35 est le nombre de GAL de la région pour 2023-2027.
  await parContours('44', 'grand-est', (p) => String(p.lib_gal ?? ''), '', 30);

  if (Object.keys(regions).length === 0) {
    return indisponible(dire, 'LEADER : aucune région lue, on garde l’ingestion précédente.');
  }
  return { maj: jour, regions, communes };
}

/**
 * Un fichier par département qui a au moins une commune dans un GAL ; chacun
 * porte la liste des régions lues, que la page donne comme couverture.
 */
export function ecrireLeader(sortie: string, l: Leader): number {
  const parCommune = new Map<string, [string]>();
  for (const [code, gal] of l.communes) parCommune.set(code, [gal]);
  return ecrireParDepartement(sortie, 'leader', parCommune, () => ({ maj: l.maj, regions: l.regions }));
}

// Lancé seul : télécharge dans `.cache/` s'il n'y est pas, et réécrit les fichiers.
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { cache, telecharger, sortie } = telechargerSiAbsent(join(fileURLToPath(new URL('.', import.meta.url)), '..'));
  const l = await collecterLeader(telecharger, cache, sortie, console.log);
  if (l) console.log(`${ecrireLeader(sortie, l)} départements écrits.`);
}
