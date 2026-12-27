/**
 * Ce que le document d'urbanisme destine à chaque partie de la commune : la
 * part de son territoire en zone urbaine, à urbaniser, agricole, naturelle —
 * ou, sous une carte communale, en secteur constructible ou non —, et ses
 * principales zones avec la page du règlement qui les décrit.
 *
 * Les zones sont celles du Géoportail de l'urbanisme, servies en WFS par la
 * Géoplateforme de l'IGN (`wfs_du:zone_urba`, `wfs_du:secteur_cc`). Une zone
 * se rapporte au document, pas à la commune — un PLUi en porte pour trente
 * communes, sans code INSEE : on les croise avec les contours des communes
 * comme `espaces-emettre.ts`, par une grille de points posée sur la commune.
 * La part est donc approchée, à un ou deux pour cent près, et la page
 * l'arrondit et le dit.
 *
 * **Seul un document en vigueur compte.** L'état de chaque document est relu
 * à l'API du Géoportail (`effectiveStatus`) : un plan approuvé mais pas
 * encore applicable, ou dont l'état n'est pas donné, est écarté — attribuer à
 * une commune un zonage qui ne s'applique pas serait pire que se taire. Un
 * document qui ne couvre qu'un liseré de la commune (moins de 5 % de ses
 * points) est celui d'une voisine, tracé à quelques mètres près : il n'est pas
 * retenu.
 *
 * Lancé seul — `tsx scripts/zonage-emettre.ts [département…]` —, il réécrit
 * les fichiers `public/territoires/dep/XX-zonage.json`.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { departementDe, ecrireParDepartement } from './par-departement.ts';
import { indisponible } from './echecs.ts';
import { direErreur, lireJsonDe, raisonDuRefus } from './refus.ts';
import { anneauxDe, cadreDe, contoursDesCommunes, decouper, dedans, ECHELLE, type Anneau } from './espaces-emettre.ts';

const WFS = 'https://data.geopf.fr/wfs/ows?service=WFS&version=2.0.0&request=GetFeature&outputFormat=application/json&srsName=EPSG:4326';
const API_GPU = 'https://www.geoportail-urbanisme.gouv.fr/api/document';
const ANNEXES = 'https://data.geopf.fr/annexes/gpu/documents';
const PAGE = 5000;

/** Les classes, dans l'ordre des parts écrites : PLU, puis carte communale, puis le reste. */
export const CLASSES = ['u', 'au', 'a', 'n', 'cc-constructible', 'cc-activites', 'cc-non-constructible', 'autre'] as const;
export type Classe = (typeof CLASSES)[number];

type Proprietes = Record<string, string | null | undefined>;
type Entite = { properties: Proprietes; geometry: { type: string; coordinates: unknown } | null };

interface Zone {
  doc: string;
  classe: number;
  libelle: string;
  long: string | null;
  lien: string | null;
  anneaux: Anneau[];
  cadre: [number, number, number, number];
}

/** Un document en vigueur : son titre et la date de sa dernière procédure. */
export type DocumentZonage = [titre: string, procedure: string | null];

/**
 * Une commune : la part de chaque classe (pour cent, dans l'ordre de
 * `CLASSES`, puis la part sans zone), les documents retenus, et les zones
 * d'au moins 1 % — libellé, libellé long, classe, part, lien vers la pièce.
 */
export type ZonageCommune = [parts: number[], docs: string[], zones: [string, string | null, number, number, string | null][]];

export interface Zonage {
  maj: string;
  communes: Map<string, ZonageCommune>;
  documents: Map<string, DocumentZonage>;
}

const texte = (v: unknown) => (v == null || v === 'None' ? '' : String(v).replace(/\s+/g, ' ').trim());

export function classeDe(couche: string, p: Proprietes): number {
  if (couche.endsWith('secteur_cc')) {
    const t = texte(p.typesect).padStart(2, '0');
    return t === '01' ? 4 : t === '02' ? 5 : t === '03' ? 6 : 7;
  }
  const t = texte(p.typezone).toUpperCase();
  if (t.startsWith('AU')) return 1;
  if (t === 'U') return 0;
  if (t === 'A') return 2;
  if (t === 'N') return 3;
  return 7;
}

/** La pièce qui décrit la zone : le fichier déposé, à la page dite, sinon une adresse publiée. */
export function lienDe(p: Proprietes): string | null {
  const nom = texte(p.nomfic);
  if (nom) return `${ANNEXES}/${texte(p.partition)}/${texte(p.gpu_doc_id)}/${nom}`;
  const url = texte(p.urlfic);
  return /^https?:\/\//.test(url) ? url : null;
}

/** Le libellé long sans le libellé court qu'il répète souvent (« UA : Zone urbaine dense »). */
export function libelleLong(libelle: string, long: string): string | null {
  const l = long.replace(new RegExp(`^${libelle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*:\\s*`, 'i'), '');
  return l && l !== libelle ? l : null;
}

async function lireJson<T>(url: string, essais = 6): Promise<T> {
  for (let k = 1; ; k++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(300_000) });
      const refus = await raisonDuRefus(r);
      if (refus) throw new Error(refus);
      return await lireJsonDe<T>(r);
    } catch (e) {
      if (k >= essais) throw e;
      await new Promise((ok) => setTimeout(ok, 2000 * k));
    }
  }
}

const CHAMPS = 'gpu_doc_id,partition,libelle,libelong,typezone,typesect,nomfic,urlfic,the_geom';

/** Les zones d'une couche dans un cadre (longitudes, latitudes en degrés), par pages. */
async function entites(couche: string, [x0, y0, x1, y1]: number[]): Promise<Entite[]> {
  const toutes: Entite[] = [];
  const cadre = `${y0},${x0},${y1},${x1},urn:ogc:def:crs:EPSG::4326`;
  for (let debut = 0; ; debut += PAGE) {
    const url = `${WFS}&typeNames=${couche}&sortBy=gid&count=${PAGE}&startIndex=${debut}&bbox=${cadre}`;
    const page = await lireJson<{ features: Entite[] }>(url);
    toutes.push(...page.features);
    if (page.features.length < PAGE) return toutes;
  }
}

/** Les entités d'un département, gardées dans `.cache/` pour la journée. */
async function entitesDuDepartement(cache: string, dep: string, cadre: number[], dire: (m: string) => void) {
  const vers = join(cache, `gpu-zonage-${dep}-${new Date().toISOString().slice(0, 10)}.json`);
  if (existsSync(vers)) return JSON.parse(readFileSync(vers, 'utf8')) as { couche: string; e: Entite[] }[];
  const lu: { couche: string; e: Entite[] }[] = [];
  for (const couche of ['wfs_du:zone_urba', 'wfs_du:secteur_cc']) {
    const e = await entites(couche, cadre);
    // Seuls les champs utiles : la géométrie pèse le reste.
    lu.push({ couche, e: e.map((x) => ({ properties: Object.fromEntries(CHAMPS.split(',').map((k) => [k, x.properties[k]])), geometry: x.geometry })) });
  }
  writeFileSync(vers, JSON.stringify(lu));
  dire(`  ${dep} : ${lu[0].e.length} zones, ${lu[1].e.length} secteurs`);
  return lu;
}

/** L'état d'un document à l'API du Géoportail : en vigueur ou non, titre, date de procédure. */
async function documentGpu(id: string): Promise<{ vigueur: boolean; titre: string; procedure: string | null }> {
  const d = await lireJson<Record<string, unknown>>(`${API_GPU}/${id}/details`, 3);
  const nom = texte(d.originalName);
  const m = /_(\d{4})(\d{2})(\d{2})(?:_|$)/.exec(nom);
  return {
    vigueur: d.effectiveStatus === 'EN_VIGUEUR',
    titre: texte(d.title) || nom,
    procedure: m ? `${m[1]}-${m[2]}-${m[3]}` : null,
  };
}

/** Passé ce nombre d'échecs d'affilée, ce n'est plus un document qui manque mais le Géoportail. */
const ECHECS_DE_SUITE = 30;

/**
 * Le Géoportail dit-il l'état d'un document ? Demandé avant de lire la France :
 * en maintenance le 26 décembre 2026, il a fait tourner la collecte près de
 * cinq heures pour rien. Rend la raison du refus, ou `null` s'il répond — ou si
 * c'est ce seul document qu'il ne connaît pas.
 */
async function refusDuGeoportail(): Promise<string | null> {
  const { features } = await lireJson<{ features: Entite[] }>(`${WFS}&typeNames=wfs_du:zone_urba&count=1&propertyName=gpu_doc_id`);
  const id = texte(features[0]?.properties.gpu_doc_id);
  if (!id) return null;
  try {
    await documentGpu(id);
    return null;
  } catch (e) {
    const raison = direErreur(e);
    return raison.startsWith('HTTP 404') ? null : raison;
  }
}

export async function collecterZonage(
  sortie: string,
  cache: string,
  dire: (m: string) => void,
  seulement: string[] = [],
): Promise<Zonage | null> {
  if (!readdirSync(join(sortie, 'dep')).some((n) => n.endsWith('-contours.json'))) {
    throw new Error('Zonage : les contours des communes manquent — lancer contours-emettre.ts d’abord');
  }
  const communes = contoursDesCommunes(sortie);
  const parDep = new Map<string, [string, Anneau[]][]>();
  for (const [code, anneaux] of communes) {
    const dep = departementDe(code);
    if (seulement.length && !seulement.includes(dep)) continue;
    if (!parDep.has(dep)) parDep.set(dep, []);
    parDep.get(dep)!.push([code, anneaux]);
  }

  const refus = await refusDuGeoportail();
  if (refus) return indisponible(dire, `Zonage : le Géoportail de l’urbanisme ne répond pas (${refus}), on garde l’ingestion précédente.`);

  const etats = new Map<string, Awaited<ReturnType<typeof documentGpu>> | null>();
  const resultat = new Map<string, ZonageCommune>();
  const documents = new Map<string, DocumentZonage>();
  let ecartes = 0;
  let illisibles = 0;
  let deSuite = 0;
  let derniereErreur: unknown;

  for (const [dep, liste] of [...parDep].sort()) {
    let cadreDep = cadreDe(liste.flatMap(([, a]) => a));
    cadreDep = [cadreDep[0] - 50, cadreDep[1] - 50, cadreDep[2] + 50, cadreDep[3] + 50];
    let lu: { couche: string; e: Entite[] }[];
    try {
      lu = await entitesDuDepartement(cache, dep, cadreDep.map((v) => v / ECHELLE), dire);
    } catch (e) {
      dire(`  ${dep} : la Géoplateforme n’a pas rendu le zonage (${String(e)}) — département passé.`);
      continue;
    }

    // L'état des documents rencontrés, six à la fois.
    const nouveaux = [...new Set(lu.flatMap(({ e }) => e.map((x) => texte(x.properties.gpu_doc_id))))].filter((id) => id && !etats.has(id));
    for (let i = 0; i < nouveaux.length; i += 6) {
      await Promise.all(
        nouveaux.slice(i, i + 6).map(async (id) => {
          try {
            etats.set(id, await documentGpu(id));
            deSuite = 0;
          } catch (e) {
            etats.set(id, null);
            illisibles++;
            deSuite++;
            derniereErreur = e;
          }
        }),
      );
      if (deSuite >= ECHECS_DE_SUITE) {
        return indisponible(dire, `Zonage : le Géoportail de l’urbanisme ne répond plus (${direErreur(derniereErreur)}), on garde l’ingestion précédente.`);
      }
    }

    const zones: Zone[] = [];
    for (const { couche, e } of lu) {
      for (const x of e) {
        const p = x.properties;
        const doc = texte(p.gpu_doc_id);
        const etat = etats.get(doc);
        if (!etat?.vigueur) {
          ecartes++;
          continue;
        }
        const anneaux = anneauxDe(x.geometry as Parameters<typeof anneauxDe>[0], 1);
        if (anneaux.length === 0) continue;
        const libelle = texte(p.libelle) || '?';
        zones.push({
          doc,
          classe: classeDe(couche, p),
          libelle,
          long: couche.endsWith('zone_urba') ? libelleLong(libelle, texte(p.libelong)) : null,
          lien: lienDe(p),
          anneaux,
          cadre: cadreDe(anneaux),
        });
      }
    }

    // Un index en grille de 0,05° : les zones dont le cadre touche chaque case.
    const CASE = 500;
    const grille = new Map<string, number[]>();
    zones.forEach((z, i) => {
      for (let cx = Math.floor(z.cadre[0] / CASE); cx <= Math.floor(z.cadre[2] / CASE); cx++) {
        for (let cy = Math.floor(z.cadre[1] / CASE); cy <= Math.floor(z.cadre[3] / CASE); cy++) {
          const k = `${cx},${cy}`;
          const l = grille.get(k);
          if (l) l.push(i);
          else grille.set(k, [i]);
        }
      }
    });

    for (const [code, anneaux] of liste) {
      const cadre = cadreDe(anneaux);
      // Une grille de points sur la commune, plus serrée si elle est étroite : un millier de points environ.
      let pas = Math.max(1, Math.max(cadre[2] - cadre[0], cadre[3] - cadre[1]) / 45);
      let points: [number, number][] = [];
      for (let essai = 0; essai < 3 && points.length < 600; essai++, pas /= 2) {
        points = [];
        for (let x = cadre[0] + pas / 2; x < cadre[2]; x += pas) {
          for (let y = cadre[1] + pas / 2; y < cadre[3]; y += pas) if (dedans(x, y, anneaux)) points.push([x, y]);
        }
      }
      if (points.length === 0) continue;

      const candidates = new Set<number>();
      for (let cx = Math.floor(cadre[0] / CASE); cx <= Math.floor(cadre[2] / CASE); cx++) {
        for (let cy = Math.floor(cadre[1] / CASE); cy <= Math.floor(cadre[3] / CASE); cy++) {
          for (const i of grille.get(`${cx},${cy}`) ?? []) candidates.add(i);
        }
      }
      const locales = [...candidates]
        .filter((i) => {
          const z = zones[i].cadre;
          return z[0] <= cadre[2] && z[2] >= cadre[0] && z[1] <= cadre[3] && z[3] >= cadre[1];
        })
        .map((i) => ({ i, cadre: zones[i].cadre, anneaux: zones[i].anneaux.map((r) => decouper(r, cadre)).filter((r) => r.length >= 6) }))
        .filter((z) => z.anneaux.length > 0);
      if (locales.length === 0) continue;

      // Chaque point prend la première zone qui le contient.
      const touche: number[] = points.map(([x, y]) => {
        for (const z of locales) {
          if (x < z.cadre[0] || x > z.cadre[2] || y < z.cadre[1] || y > z.cadre[3]) continue;
          if (dedans(x, y, z.anneaux)) return z.i;
        }
        return -1;
      });

      // Les documents retenus : plus de 5 % des points ; les autres sont un liseré d'une voisine.
      const parDoc = new Map<string, number>();
      for (const i of touche) if (i >= 0) parDoc.set(zones[i].doc, (parDoc.get(zones[i].doc) ?? 0) + 1);
      const docs = [...parDoc].filter(([, n]) => n >= points.length * 0.05).sort((a, b) => b[1] - a[1]).map(([d]) => d);
      if (docs.length === 0) continue;
      const retenus = new Set(docs);

      const parClasse = new Array(CLASSES.length + 1).fill(0);
      const parZone = new Map<string, { z: Zone; n: number }>();
      for (const i of touche) {
        if (i < 0 || !retenus.has(zones[i].doc)) {
          parClasse[CLASSES.length]++;
          continue;
        }
        const z = zones[i];
        parClasse[z.classe]++;
        const cle = `${z.doc}|${z.libelle}`;
        const v = parZone.get(cle);
        if (v) v.n++;
        else parZone.set(cle, { z, n: 1 });
      }
      const pct = (n: number) => Math.round((100 * n) / points.length);
      const listeZones = [...parZone.values()]
        .filter(({ n }) => pct(n) >= 1)
        .sort((a, b) => b.n - a.n)
        .slice(0, 15)
        .map(({ z, n }) => [z.libelle, z.long, z.classe, pct(n), z.lien] as [string, string | null, number, number, string | null]);
      resultat.set(code, [parClasse.map(pct), docs, listeZones]);
      for (const d of docs) {
        const e = etats.get(d)!;
        documents.set(d, [e.titre, e.procedure]);
      }
    }
  }

  if (illisibles > Math.max(20, etats.size / 10)) {
    return indisponible(dire, `Zonage : l’API du Géoportail n’a pas dit l’état de ${illisibles} documents sur ${etats.size}, on garde l’ingestion précédente.`);
  }
  if (resultat.size === 0) return indisponible(dire, 'Zonage : aucune commune lue, on garde l’ingestion précédente.');
  dire(
    `Zonage : ${resultat.size.toLocaleString('fr-FR')} communes, ${documents.size.toLocaleString('fr-FR')} documents en vigueur ; ` +
      `${ecartes.toLocaleString('fr-FR')} zones de documents qui ne le sont pas écartées, ${illisibles} documents à l’état illisible.`,
  );
  return { maj: new Date().toISOString().slice(0, 10), communes: resultat, documents };
}

export function ecrireZonage(sortie: string, z: Zonage): number {
  return ecrireParDepartement(sortie, 'zonage', z.communes, (dep) => {
    const ici = new Set([...z.communes].filter(([code]) => departementDe(code) === dep).flatMap(([, [, docs]]) => docs));
    return {
      maj: z.maj,
      classes: CLASSES,
      documents: Object.fromEntries([...ici].map((d) => [d, z.documents.get(d)!])),
    };
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const SORTIE = join(process.cwd(), 'public', 'territoires');
  const CACHE = join(process.cwd(), '.cache');
  const z = await collecterZonage(SORTIE, CACHE, (m) => console.log(m), process.argv.slice(2));
  if (z) console.log(`${ecrireZonage(SORTIE, z)} départements de zonage écrits.`);
}
