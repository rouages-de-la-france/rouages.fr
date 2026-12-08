/**
 * Les surfaces agricoles déclarées dans chaque commune, par groupe de
 * cultures, d'après le registre parcellaire graphique (RPG) que l'IGN publie
 * chaque année à partir des déclarations de la PAC (Licence ouverte 2.0 ;
 * `data.geopf.fr/telechargement/resource/RPG`).
 *
 * **Les fichiers** : un GeoPackage par région, archivé en 7z (de 0,1 à 1,7 Go),
 * en Lambert 93 pour la métropole et en UTM outre-mer. Chaque parcelle porte
 * sa surface (`surf_parc`, en hectares), son groupe de cultures (`code_group`,
 * 1 à 28) et deux indicateurs, prairie permanente (`pp`) et agriculture
 * biologique (`bio`). Aucune n'est nommée : les parcelles sont anonymes.
 *
 * **La commune** d'une parcelle est celle dont le contour (Admin Express,
 * `dep/XX-contours.json`) contient le barycentre de son contour extérieur :
 * une parcelle à cheval sur deux communes compte entière dans l'une d'elles.
 * C'est là qu'est la terre, pas forcément le siège de l'exploitation.
 *
 * **Un millésime, un calcul** : le RPG ne change qu'une fois par an. Quand
 * les fichiers publiés portent déjà le dernier millésime et la méthode en
 * cours, la collecte s'arrête là ; `ROUAGES_RPG_FORCER=1` refait le calcul.
 * Chaque archive est effacée dès qu'elle est lue.
 *
 * Il faut `node:sqlite` (Node 22) pour lire le GeoPackage. Écrit
 * `dep/XX-rpg.json`. Lancé seul — `tsx scripts/rpg-emettre.ts` —, avec
 * `ROUAGES_DEPS=03` pour un essai sur la région de ces départements.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { contoursDesCommunes, ECHELLE } from './espaces-emettre.ts';
import { depuisLambert93, depuisUtm } from './geo-formats.ts';
import { localisateur } from './localiser.ts';
import { departementDe, ecrireParDepartement, telechargerSiAbsent } from './par-departement.ts';

const FLUX = 'https://data.geopf.fr/telechargement/resource/RPG';
const TELECHARGEMENT = 'https://data.geopf.fr/telechargement/download/RPG';

/** La version de la méthode : un fichier publié par une autre version est refait. */
const METHODE = 1;

/**
 * Les groupes de cultures du RPG, d'après la table de référence de l'IGN
 * (`REF_CULTURES_GROUPES_CULTURES_2025.csv`, livrée avec le millésime 2025) ;
 * l'indice est le code du groupe.
 */
export const GROUPES: Record<number, string> = {
  1: 'Blé tendre',
  2: 'Maïs grain et ensilage',
  3: 'Orge',
  4: 'Autres céréales',
  5: 'Colza',
  6: 'Tournesol',
  7: 'Autres oléagineux',
  8: 'Protéagineux',
  9: 'Plantes à fibres',
  11: 'Gel (surfaces gelées sans production)',
  14: 'Riz',
  15: 'Légumineuses à grains',
  16: 'Fourrage',
  17: 'Estives et landes',
  18: 'Prairies permanentes',
  19: 'Prairies temporaires',
  20: 'Vergers',
  21: 'Vignes',
  22: 'Fruits à coque',
  23: 'Oliviers',
  24: 'Autres cultures industrielles',
  25: 'Légumes ou fleurs',
  26: 'Canne à sucre',
  28: 'Divers',
};

type Region = { code: string; srs: string; projeter: (x: number, y: number) => [number, number]; deps: (d: string) => boolean };

const metropole = (deps: string[]): Pick<Region, 'srs' | 'projeter' | 'deps'> => ({ srs: 'LAMB93', projeter: depuisLambert93, deps: (d) => deps.includes(d) });

/** Les régions du RPG et leurs départements. */
export const REGIONS: Region[] = [
  { code: 'R11', ...metropole(['75', '77', '78', '91', '92', '93', '94', '95']) },
  { code: 'R24', ...metropole(['18', '28', '36', '37', '41', '45']) },
  { code: 'R27', ...metropole(['21', '25', '39', '58', '70', '71', '89', '90']) },
  { code: 'R28', ...metropole(['14', '27', '50', '61', '76']) },
  { code: 'R32', ...metropole(['02', '59', '60', '62', '80']) },
  { code: 'R44', ...metropole(['08', '10', '51', '52', '54', '55', '57', '67', '68', '88']) },
  { code: 'R52', ...metropole(['44', '49', '53', '72', '85']) },
  { code: 'R53', ...metropole(['22', '29', '35', '56']) },
  { code: 'R75', ...metropole(['16', '17', '19', '23', '24', '33', '40', '47', '64', '79', '86', '87']) },
  { code: 'R76', ...metropole(['09', '11', '12', '30', '31', '32', '34', '46', '48', '65', '66', '81', '82']) },
  { code: 'R84', ...metropole(['01', '03', '07', '15', '26', '38', '42', '43', '63', '69', '73', '74']) },
  { code: 'R93', ...metropole(['04', '05', '06', '13', '83', '84']) },
  { code: 'R94', ...metropole(['2A', '2B']) },
  { code: 'R01', srs: 'RGAF09UTM20', projeter: (x, y) => depuisUtm(x, y, 20, false), deps: (d) => d === '971' },
  { code: 'R02', srs: 'RGAF09UTM20', projeter: (x, y) => depuisUtm(x, y, 20, false), deps: (d) => d === '972' },
  { code: 'R03', srs: 'UTM22RGFG95', projeter: (x, y) => depuisUtm(x, y, 22, false), deps: (d) => d === '973' },
  { code: 'R04', srs: 'RGR92UTM40S', projeter: (x, y) => depuisUtm(x, y, 40, true), deps: (d) => d === '974' },
  { code: 'R06', srs: 'RGM04UTM38S', projeter: (x, y) => depuisUtm(x, y, 38, true), deps: (d) => d === '976' },
];

/** Les surfaces d'une commune, en hectares : total, par groupe (code → ha), dont prairies permanentes, dont bio, et le nombre de parcelles. */
export interface RpgCommune {
  ha: number;
  groupes: Map<number, number>;
  bio: number;
  parcelles: number;
}

export interface Rpg {
  millesime: string;
  communes: Map<string, RpgCommune>;
}

/** Une ressource du flux de l'IGN : `RPG_4-0__GPKG_LAMB93_R84_2025-01-01`. */
const RESSOURCE = /^RPG_(\d+)-(\d+)__GPKG_([A-Z0-9]+)_(R\d\d)_(\d{4})-(\d\d-\d\d)$/;

/** Les noms de toutes les ressources que le flux Atom du RPG annonce, page après page. */
export async function ressourcesPubliees(lire: (url: string) => Promise<string>): Promise<string[]> {
  const noms: string[] = [];
  let pages = 1;
  for (let page = 1; page <= pages && page <= 50; page++) {
    const xml = await lire(`${FLUX}?page=${page}&limit=50`);
    pages = Number(/gpf_dl:pagecount="(\d+)"/.exec(xml)?.[1] ?? 1);
    for (const m of xml.matchAll(/<entry>[\s\S]*?<title>([^<]+)<\/title>/g)) noms.push(m[1]!.trim());
  }
  return noms;
}

/**
 * Le dernier millésime et la ressource de chaque région, d'après les noms
 * publiés. Le millésime est la dernière année que toutes les régions ont en
 * GeoPackage ; pour chaque région, on prend la ressource de cette
 * année à la version de produit et à la date d'édition les plus récentes.
 * Le nom n'est plus deviné : une version 5 du produit, ou une réédition en
 * cours d'année, se lit telle que l'IGN la publie, au lieu de laisser le site
 * sur l'ancien millésime sans rien dire.
 */
export function choisirRessources(noms: string[]): { millesime: string; parRegion: Map<string, string> } {
  const lues = noms
    .map((n) => RESSOURCE.exec(n))
    .filter((m): m is RegExpExecArray => !!m)
    .map((m) => ({ nom: m[0], version: Number(m[1]) * 1000 + Number(m[2]), srs: m[3]!, region: m[4]!, annee: m[5]!, edition: m[6]! }));
  // Une année que toutes les régions n'ont pas encore attend : l'IGN publie région par région.
  const millesime = [...new Set(lues.map((l) => l.annee))]
    .filter((a) => REGIONS.every((r) => lues.some((l) => l.region === r.code && l.annee === a)))
    .sort()
    .at(-1);
  if (!millesime) throw new Error('aucun millésime du RPG publié pour toutes les régions dans le flux de l’IGN');
  const parRegion = new Map<string, string>();
  for (const r of REGIONS) {
    const choix = lues
      .filter((l) => l.region === r.code && l.annee === millesime)
      .sort((x, y) => x.version - y.version || x.edition.localeCompare(y.edition))
      .at(-1);
    if (!choix) throw new Error(`RPG ${millesime} : la région ${r.code} manque`);
    // La projection vient du nom ; une autre que celle qu'on sait lire fausserait les communes.
    if (choix.srs !== r.srs) throw new Error(`RPG ${millesime} : ${choix.nom} n’est plus en ${r.srs}`);
    parRegion.set(r.code, choix.nom);
  }
  return { millesime, parRegion };
}

/** Les fichiers publiés portent-ils tous ce millésime et cette méthode ? */
function dejaCalcule(sortie: string, millesime: string): boolean {
  const dossier = join(sortie, 'dep');
  const deps = readdirSync(dossier)
    .map((n) => /^(\d[\dAB]|97[12346])\.json$/.exec(n)?.[1])
    .filter((d): d is string => !!d);
  return (
    deps.length > 0 &&
    deps.every((d) => {
      const f = join(dossier, `${d}-rpg.json`);
      if (!existsSync(f)) return false;
      const x = JSON.parse(readFileSync(f, 'utf8')) as { m?: string; v?: number };
      return x.m === millesime && x.v === METHODE;
    })
  );
}

/** Le barycentre du contour extérieur d'une géométrie GeoPackage (en-tête puis WKB), dans ses coordonnées. */
export function barycentreGpkg(g: Uint8Array): [number, number] | null {
  const v = new DataView(g.buffer, g.byteOffset, g.byteLength);
  if (g[0] !== 0x47 || g[1] !== 0x50) return null;
  let o = 8 + [0, 32, 48, 48, 64][(g[3] >> 1) & 7];
  // Le plus grand contour extérieur, pour un multipolygone.
  let meilleur: [number, number] | null = null;
  let aireMax = -1;
  const polygone = () => {
    const le = g[o] === 1;
    o += 5;
    const nr = v.getUint32(o, le);
    o += 4;
    for (let r = 0; r < nr; r++) {
      const np = v.getUint32(o, le);
      o += 4;
      if (r === 0 && np >= 3) {
        let a = 0;
        let cx = 0;
        let cy = 0;
        const x0 = v.getFloat64(o, le);
        const y0 = v.getFloat64(o + 8, le);
        let px = 0;
        let py = 0;
        for (let p = 1; p < np; p++) {
          const x = v.getFloat64(o + 16 * p, le) - x0;
          const y = v.getFloat64(o + 16 * p + 8, le) - y0;
          const c = px * y - x * py;
          a += c;
          cx += (px + x) * c;
          cy += (py + y) * c;
          px = x;
          py = y;
        }
        const aire = Math.abs(a / 2);
        if (aire > aireMax) {
          aireMax = aire;
          meilleur = a ? [x0 + cx / (3 * a), y0 + cy / (3 * a)] : [x0, y0];
        }
      }
      o += 16 * np;
    }
  };
  const le = g[o] === 1;
  const type = v.getUint32(o + 1, le) % 1000;
  if (type === 3) polygone();
  else if (type === 6) {
    const n = v.getUint32(o + 5, le);
    o += 9;
    for (let i = 0; i < n; i++) polygone();
  } else return null;
  return meilleur;
}

export async function collecterRpg(
  sortie: string,
  lire: (url: string) => Promise<string>,
  telecharger: (url: string, vers: string) => Promise<void>,
  cache: string,
  dire: (m: string) => void,
  /** Pour un essai : les régions de ces départements seulement. */
  deps?: string[],
): Promise<Rpg | null> {
  const { millesime, parRegion } = choisirRessources(await ressourcesPubliees(lire));
  if (!process.env.ROUAGES_RPG_FORCER && !deps && dejaCalcule(sortie, millesime)) {
    dire(`  RPG : déjà calculé pour ${millesime}, dernier millésime de l’IGN ; rien à refaire.`);
    return null;
  }
  const contours = contoursDesCommunes(sortie);
  if (!contours.size) throw new Error('RPG : contours des communes absents, la collecte des espaces naturels doit passer avant');
  const communeDu = localisateur(contours);
  const dossier = join(cache, 'rpg');
  mkdirSync(dossier, { recursive: true });
  const { default: sept } = await import('7zip-min');
  const { DatabaseSync } = await import('node:sqlite');

  const communes = new Map<string, RpgCommune>();
  let horsCommune = 0;
  let total = 0;
  for (const r of REGIONS) {
    if (deps && !deps.some(r.deps)) continue;
    const nom = parRegion.get(r.code)!;
    const archive = join(dossier, `${nom}.7z`);
    if (!existsSync(archive)) {
      // Par un fichier temporaire : un transfert coupé ne doit pas passer pour une archive en cache.
      await telecharger(`${TELECHARGEMENT}/${nom}/${nom}.7z`, `${archive}.partiel`);
      renameSync(`${archive}.partiel`, archive);
    }
    const extrait = join(dossier, nom);
    rmSync(extrait, { recursive: true, force: true });
    try {
      // Les parcelles seules : l'archive porte aussi les îlots et les surfaces non agricoles (2,7 Go en
      // Auvergne-Rhône-Alpes), qu'il serait vain d'extraire.
      const membre = (await sept.list(archive)).map((f) => f.name).find((f) => /(^|[\\/])RPG_Parcelles\.gpkg$/i.test(f));
      if (!membre) throw new Error('aucun RPG_Parcelles.gpkg dans l’archive');
      await sept.unpackSome(archive, [membre], extrait);
    } catch (e) {
      rmSync(archive, { force: true });
      throw new Error(`${nom}.7z illisible (${(e as Error).message.split('\n')[0]}) : l’archive est retirée du cache`);
    }
    try {
      const gpkg = trouver(extrait, (f) => /^RPG_Parcelles\.gpkg$/i.test(f));
      if (!gpkg) throw new Error(`${nom} : aucun GeoPackage des parcelles dans l’archive`);
      const db = new DatabaseSync(gpkg, { readOnly: true });
      let n = 0;
      try {
        const table = (db.prepare("select table_name as t from gpkg_contents where data_type = 'features'").get() as { t: string }).t;
        const geom = (db.prepare('select column_name as c from gpkg_geometry_columns where table_name = ?').get(table) as { c: string }).c;
        for (const l of db.prepare(`select surf_parc as s, code_group as g, bio as b, "${geom}" as geom from "${table}"`).iterate() as Iterable<{
          s: number | null;
          g: string | number | null;
          b: number | string | null;
          geom: Uint8Array | null;
        }>) {
          const s = Number(l.s);
          const groupe = Number(l.g);
          if (!l.geom || !(s > 0) || !GROUPES[groupe]) continue;
          const p = barycentreGpkg(l.geom);
          if (!p) continue;
          const [lon, lat] = r.projeter(p[0], p[1]);
          const code = communeDu(Math.round(lon * ECHELLE), Math.round(lat * ECHELLE));
          n++;
          if (!code || !r.deps(departementDe(code))) {
            horsCommune += s;
            continue;
          }
          const c = communes.get(code) ?? communes.set(code, { ha: 0, groupes: new Map(), bio: 0, parcelles: 0 }).get(code)!;
          c.ha += s;
          c.parcelles++;
          c.groupes.set(groupe, (c.groupes.get(groupe) ?? 0) + s);
          if (l.b === 1 || l.b === '1' || l.b === 'true') c.bio += s;
        }
      } finally {
        db.close();
      }
      total += n;
      dire(`  RPG ${millesime} ${r.code} : ${n.toLocaleString('fr-FR')} parcelles lues.`);
    } finally {
      // L'archive et son contenu ne servent qu'une fois par millésime.
      rmSync(extrait, { recursive: true, force: true });
      rmSync(archive, { force: true });
    }
  }
  const ha = [...communes.values()].reduce((t, c) => t + c.ha, 0);
  dire(
    `RPG ${millesime} : ${total.toLocaleString('fr-FR')} parcelles, ${Math.round(ha).toLocaleString('fr-FR')} ha dans ${communes.size.toLocaleString('fr-FR')} communes` +
      (horsCommune ? ` ; ${Math.round(horsCommune).toLocaleString('fr-FR')} ha hors des contours.` : '.'),
  );
  return { millesime, communes };
}

function trouver(dossier: string, ok: (f: string) => boolean): string | null {
  for (const e of readdirSync(dossier, { withFileTypes: true })) {
    const p = join(dossier, e.name);
    if (e.isDirectory()) {
      const t = trouver(p, ok);
      if (t) return t;
    } else if (ok(e.name)) return p;
  }
  return null;
}

const arrondi = (x: number) => Math.round(x * 10) / 10;

/** Par commune : [total, bio, parcelles, [[groupe, ha], …] du plus grand au plus petit], en hectares à 0,1 près. */
export function ecrireRpg(sortie: string, x: Rpg): number {
  const parCommune = new Map<string, [number, number, number, [number, number][]]>();
  for (const [code, c] of x.communes)
    parCommune.set(code, [
      arrondi(c.ha),
      arrondi(c.bio),
      c.parcelles,
      [...c.groupes].map(([g, h]): [number, number] => [g, arrondi(h)]).sort((a, b) => b[1] - a[1]),
    ]);
  return ecrireParDepartement(sortie, 'rpg', parCommune, () => ({ m: x.millesime, v: METHODE, groupes: GROUPES }));
}

// Lancé seul.
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { sortie, telecharger, cache } = telechargerSiAbsent(join(fileURLToPath(new URL('.', import.meta.url)), '..'));
  const deps = process.env.ROUAGES_DEPS?.split(',').map((d) => d.trim()).filter(Boolean);
  const lire = async (url: string) => (await fetch(url, { signal: AbortSignal.timeout(60_000) })).text();
  const x = await collecterRpg(sortie, lire, telecharger, cache, console.log, deps);
  if (x) console.log(`${ecrireRpg(sortie, x)} départements écrits.`);
}
