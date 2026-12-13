/**
 * La part de la commune que son document d'urbanisme en vigueur destine à
 * chaque usage, d'après `scripts/zonage-emettre.ts` (`dep/XX-zonage.json`).
 */
import { parDepartement } from './fiche-commune.ts';

type ZoneBrute = [string, string | null, number, number, string | null];
interface ZonageDep {
  maj: string;
  classes: string[];
  documents: Record<string, [string, string | null]>;
  c: Record<string, [number[], string[], ZoneBrute[]]>;
}

const zonageDep = parDepartement<ZonageDep>('zonage');

/** Les classes, dans l'ordre du fichier, avec leur nom et la classe de couleur de la carte du zonage. */
/** Le mot qui, dans un libellé long, nomme déjà l'usage de la zone. */
const MOTS: Record<string, string> = { u: 'urbaine', au: 'urbaniser', a: 'agricole', n: 'naturelle' };

export const CLASSES_ZONAGE: { id: string; nom: string; cle: string }[] = [
  { id: 'u', nom: 'Zone urbaine', cle: 'u' },
  { id: 'au', nom: 'Zone à urbaniser', cle: 'au' },
  { id: 'a', nom: 'Zone agricole', cle: 'a' },
  { id: 'n', nom: 'Zone naturelle et forestière', cle: 'n' },
  { id: 'cc-constructible', nom: 'Secteur ouvert à la construction', cle: 'u' },
  { id: 'cc-activites', nom: 'Secteur réservé aux activités', cle: 'au' },
  { id: 'cc-non-constructible', nom: 'Secteur où la construction n’est pas autorisée, sauf exceptions', cle: 'n' },
  { id: 'autre', nom: 'Autre zone', cle: 'autre' },
];

export interface ZonageCommune {
  maj: string;
  /** Les parts en pour cent, dans l'ordre de `CLASSES_ZONAGE`, les nulles écartées. */
  parts: { id: string; nom: string; cle: string; part: number }[];
  /** La part sans zone : montrée seulement à partir de 3 %, en deçà c'est le tracé du contour. */
  horsZone: number;
  documents: { titre: string; procedure: string | null }[];
  /** `redit` : le libellé long nomme déjà l'usage (« Zone agricole ») ; inutile de le répéter. */
  zones: { libelle: string; long: string | null; nom: string; redit: boolean; part: number; lien: string | null }[];
  /** Carte communale plutôt que PLU : les secteurs remplacent les zones. */
  carteCommunale: boolean;
  /** La part médiane en zone urbaine (ou secteur constructible) des communes du département qui ont le même genre de document. */
  repere: { mediane: number; communes: number } | null;
}

function mediane(v: number[]): number {
  const s = [...v].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
}

export function zonageCommune(code: string): ZonageCommune | null {
  const dep = code.startsWith('97') ? code.slice(0, 3) : code.slice(0, 2);
  const d = zonageDep.get(dep);
  const c = d?.c[code];
  if (!d || !c) return null;
  const [p, docs, zones] = c;
  const carteCommunale = p[4] + p[5] + p[6] > p[0] + p[1] + p[2] + p[3];
  const urbaine = (q: number[]) => (carteCommunale ? q[4] : q[0]);
  const memes = Object.values(d.c).filter(([q]) => (q[4] + q[5] + q[6] > q[0] + q[1] + q[2] + q[3]) === carteCommunale);
  return {
    maj: d.maj,
    parts: CLASSES_ZONAGE.map((k, i) => ({ ...k, part: p[i] ?? 0 })).filter((x) => x.part > 0),
    horsZone: p[CLASSES_ZONAGE.length] ?? 0,
    documents: docs.map((id) => ({ titre: d.documents[id]?.[0] ?? id, procedure: d.documents[id]?.[1] ?? null })),
    zones: zones.map(([libelle, long, classe, part, lien]) => {
      const mot = MOTS[CLASSES_ZONAGE[classe]?.id ?? ''];
      return { libelle, long, nom: CLASSES_ZONAGE[classe]?.nom ?? 'Autre zone', redit: !!(mot && long?.toLowerCase().includes(mot)), part, lien };
    }),
    carteCommunale,
    repere: memes.length >= 10 ? { mediane: mediane(memes.map(([q]) => urbaine(q))), communes: memes.length } : null,
  };
}
