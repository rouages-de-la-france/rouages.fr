/**
 * Les pollutions des sols que l'administration instruit (ex-BASOL), commune par
 * commune, avec l'état de chaque instruction — « En cours » ou « Clôturée » —
 * et la date de sa dernière mise à jour, d'après le service cartographique de
 * Géorisques.
 *
 * **Pourquoi une collecte à part.** La carte des anciens sites (CASIAS, lue par
 * `georisques-emettre.ts`) ne porte l'étiquette BASOL que sur 261 sites, quand
 * l'administration publie 11 897 instructions (3 décembre 2026). Celles-ci
 * vivent dans InfoSols, sous des codes à eux (`SSP000552001`), dans deux
 * couches du service de Géorisques : les instructions localisées par un point,
 * et celles qui le sont par un contour. Une instruction peut figurer dans les
 * deux, et sur plusieurs communes : elle est listée sous chacune.
 *
 * **Ce qui est repris.** Le code, le nom du site tel que l'administration le
 * publie, l'état de l'instruction tel quel, sa date de mise à jour, et le lien
 * vers sa fiche au BRGM. Pas la description : un texte libre, que rien ne
 * garantit sans nom de personne. Le nom du site s'efface devant une opposition
 * inscrite dans `retraits.yaml` sous son code (`sites`) — la couche ne donne
 * pas de SIRET, et la fiche reste consultable.
 *
 * **Le service se lit par pages de cinq cents**, triées sur l'identifiant de
 * la ligne. Une ligne lue deux fois veut dire que l'ordre a bougé pendant la
 * lecture : la collecte s'arrête plutôt que d'écrire des communes sans leurs
 * instructions.
 *
 * Le service de Géorisques a refusé les machines de GitHub et l'environnement
 * de développement en octobre 2026 ; il répond à l'environnement de
 * développement depuis le 3 décembre 2026. La collecte est facultative : là
 * où elle échoue, les fichiers précédents restent en place.
 *
 * Lancé seul — `npx tsx scripts/ssp-instructions-emettre.ts` —, il réécrit
 * `public/territoires/dep/XX-instructions-ssp.json`.
 */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { codeCommune, communeDe, ecrireParDepartement, reportsDuDecoupage, telechargerSiAbsent } from './par-departement.ts';
import { retraits } from './retraits.ts';
import { indisponible } from './echecs.ts';

export const SERVICE = 'https://www.georisques.gouv.fr/services?service=WFS&version=2.0.0';
export const COUCHES = ['ms:SSP_INSTR_GE_POINT', 'ms:SSP_INSTR_GE_POLYGONE'];
const PAGE = 500;
export const page = (couche: string, debut: number) =>
  `${SERVICE}&request=GetFeature&typename=${couche}&count=${PAGE}&startIndex=${debut}&sortBy=id` +
  '&outputformat=application/json;%20subtype=geojson;%20charset=utf-8';
export const FICHE = 'https://fiches-risques.brgm.fr/georisques/infosols/instruction/';
/** En deçà, la lecture a manqué quelque chose : il y en avait 11 897 le 3 décembre 2026. */
const MINIMUM = 10_000;

interface Proprietes {
  id?: string;
  code_metier?: string;
  nom_etablissement?: string;
  code_insee?: string;
  statut_instruction?: string;
  date_maj?: string;
}

/** [code, nom ou null, état (rang dans `statuts`), date de mise à jour] */
export type LigneInstruction = [string, string | null, number, string];

export interface Instructions {
  maj: string;
  statuts: string[];
  communes: Map<string, LigneInstruction[]>;
}

interface Instruction {
  code: string;
  nom: string;
  statut: string;
  date: string;
  communes: Set<string>;
}

/** Les instructions d'une suite de pages, réunies par code ; les communes s'additionnent. */
export function reunir(pages: Proprietes[][], commune: (brut: string) => string | undefined): { instructions: Map<string, Instruction>; sansCommune: number } {
  const instructions = new Map<string, Instruction>();
  let sansCommune = 0;
  for (const lignes of pages) {
    for (const p of lignes) {
      const code = (p.code_metier ?? '').trim();
      if (!/^SSP\d+$/.test(code)) continue;
      const c = commune(p.code_insee ?? '');
      if (!c) {
        sansCommune++;
        continue;
      }
      const deja = instructions.get(code);
      if (deja) {
        deja.communes.add(c);
        continue;
      }
      instructions.set(code, {
        code,
        nom: (p.nom_etablissement ?? '').trim(),
        statut: (p.statut_instruction ?? '').trim() || 'Non renseigné',
        date: /^\d{4}-\d{2}-\d{2}$/.test(p.date_maj ?? '') ? p.date_maj! : '',
        communes: new Set([c]),
      });
    }
  }
  return { instructions, sansCommune };
}

/**
 * Les états dans l'ordre où la page les montre (« En cours » d'abord), et, par
 * commune, les instructions en cours puis les plus récemment mises à jour.
 */
export function ranger(instructions: Map<string, Instruction>, retires: Set<string>): { statuts: string[]; communes: Map<string, LigneInstruction[]> } {
  const statuts = [...new Set([...instructions.values()].map((i) => i.statut))].sort((a, b) =>
    a === 'En cours' ? -1 : b === 'En cours' ? 1 : a.localeCompare(b, 'fr'),
  );
  const rang = new Map(statuts.map((s, k) => [s, k]));
  const communes = new Map<string, LigneInstruction[]>();
  for (const i of instructions.values()) {
    for (const c of i.communes) {
      if (!communes.has(c)) communes.set(c, []);
      communes.get(c)!.push([i.code, retires.has(i.code) || !i.nom ? null : i.nom, rang.get(i.statut)!, i.date]);
    }
  }
  for (const l of communes.values()) l.sort((a, b) => a[2] - b[2] || b[3].localeCompare(a[3]) || a[0].localeCompare(b[0]));
  return { statuts, communes };
}

export async function collecterInstructions(json: <T>(url: string) => Promise<T>, dire: (m: string) => void): Promise<Instructions | null> {
  const { actuelles, reports } = reportsDuDecoupage();
  const commune = (brut: string) => {
    const c = communeDe(codeCommune(brut));
    return actuelles.has(c) ? c : reports.get(c);
  };
  const pages: Proprietes[][] = [];
  for (const couche of COUCHES) {
    const vus = new Set<string>();
    for (let debut = 0; ; debut += PAGE) {
      const r = await json<{ features?: { properties?: Proprietes }[] }>(page(couche, debut));
      if (!Array.isArray(r.features)) throw new Error(`${couche} : réponse sans « features » — le service a changé de forme`);
      const lignes = r.features.map((f) => f.properties ?? {});
      for (const p of lignes) {
        const id = String(p.id ?? '');
        if (vus.has(id)) throw new Error(`${couche} : la ligne ${id} revient à la page ${debut} — l’ordre a bougé pendant la lecture`);
        vus.add(id);
      }
      pages.push(lignes);
      if (lignes.length < PAGE) break;
    }
    dire(`  ${couche} : ${vus.size.toLocaleString('fr-FR')} lignes`);
  }
  const { instructions, sansCommune } = reunir(pages, commune);
  if (instructions.size < MINIMUM) {
    return indisponible(dire, `Instructions des sols pollués : ${instructions.size} seulement, on garde l’ingestion précédente.`);
  }
  const { statuts, communes } = ranger(instructions, retraits().sites);
  const parStatut = statuts.map((s) => `${[...instructions.values()].filter((i) => i.statut === s).length.toLocaleString('fr-FR')} « ${s} »`);
  dire(
    `Instructions des sols pollués (ex-BASOL) : ${instructions.size.toLocaleString('fr-FR')} dans ${communes.size.toLocaleString('fr-FR')} communes — ` +
      parStatut.join(', ') +
      (sansCommune ? ` ; ${sansCommune} lignes sans commune connue écartées.` : '.'),
  );
  return { maj: new Date().toISOString().slice(0, 10), statuts, communes };
}

export function ecrireInstructions(sortie: string, x: Instructions): number {
  return ecrireParDepartement(sortie, 'instructions-ssp', x.communes, () => ({ maj: x.maj, statuts: x.statuts }));
}

// Lancé seul : réécrit les fichiers.
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { lireJson, sortie } = telechargerSiAbsent(join(fileURLToPath(new URL('.', import.meta.url)), '..'));
  const x = await collecterInstructions(lireJson as <T>(url: string) => Promise<T>, console.log);
  if (x) console.log(`${ecrireInstructions(sortie, x)} départements écrits.`);
}
