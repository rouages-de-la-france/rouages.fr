/**
 * Le collège de secteur d'une adresse, dans une commune que plusieurs collèges
 * se partagent : retrouver une rue dans la carte scolaire, écrite en capitales
 * et sans accents (« RUE D AMIENS »), puis lire à quel collège va un numéro.
 */
import type { RuesCommune } from '../../scripts/secondaire-emettre.ts';
import { plierMot } from './synonymes.ts';

const VIDES = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'l', 'd', 'et', 'a', 'au', 'aux', 'en', 'sur']);
const ABREGES: Record<string, string> = { av: 'avenue', ave: 'avenue', bd: 'boulevard', bld: 'boulevard', boul: 'boulevard', pl: 'place', rte: 'route', imp: 'impasse', all: 'allee', che: 'chemin', chem: 'chemin', sq: 'square', fg: 'faubourg', st: 'saint', ste: 'sainte', gal: 'general', dr: 'docteur' };

const mots = (t: string) =>
  plierMot(t)
    .split(/[^a-z0-9]+/)
    .filter((m) => m && !VIDES.has(m))
    .map((m) => ABREGES[m] ?? m);

/** « 12 bis rue de Paris » : le numéro d'un côté, la rue de l'autre. */
export function decouper(saisie: string): { numero: number | null; rue: string } {
  const m = saisie.trim().match(/^(\d{1,4})\s*(?:bis|ter|quater|[a-d](?=[\s,]))?[\s,]+(.+)$/i);
  // « 8 mai 1945 », « 11 novembre » : un nombre qui fait partie du nom de la rue.
  if (!m || /^(?:janvier|f[ée]vrier|mars|avril|mai|juin|juillet|ao[ûu]t|septembre|octobre|novembre|d[ée]cembre)\b/i.test(m[2])) return { numero: null, rue: saisie.trim() };
  return { numero: Number(m[1]), rue: m[2] };
}

/** Les rues où chaque mot saisi commence un mot du nom ; les plus courtes d'abord. */
export function chercherRues(d: RuesCommune, saisie: string, max = 8): string[] {
  const q = mots(decouper(saisie).rue);
  if (q.length === 0) return [];
  return Object.keys(d.r)
    .map((nom) => ({ nom, m: mots(nom) }))
    .filter(({ m }) => q.every((x) => m.some((y) => y.startsWith(x))))
    .sort((a, b) => a.m.length - b.m.length || a.nom.localeCompare(b.nom))
    .slice(0, max)
    .map(({ nom }) => nom);
}

/** Un collège, par son rang dans `u`, et les numéros qui en relèvent quand la rue est partagée. */
export interface Reponse {
  college: number;
  numeros: string;
}

const ditTroncon = (de: number, a: number, parite?: 'P' | 'I') => {
  const cote = parite === 'P' ? 'côté pair' : parite === 'I' ? 'côté impair' : '';
  const bornes = de && a ? (de === a ? `au ${de}` : `du ${de} au ${a}`) : de ? `à partir du ${de}` : a ? `jusqu’au ${a}` : '';
  return [bornes, cote].filter(Boolean).join(', ') || 'toute la rue';
};

/** `exact` : le numéro donné est dans la carte, ou la rue entière va au même collège. */
export function collegesDe(d: RuesCommune, rue: string, numero: number | null): { exact: boolean; reponses: Reponse[] } {
  const v = d.r[rue];
  if (typeof v === 'number') return { exact: true, reponses: [{ college: v, numeros: '' }] };
  const dedans = numero === null ? [] : v.filter(([, de, a, p]) => numero >= de && (!a || numero <= a) && (!p || (numero % 2 === 0) === (p === 'P')));
  const parCollege = new Map<number, string[]>();
  for (const [c, de, a, p] of dedans.length ? dedans : v) parCollege.set(c, [...(parCollege.get(c) ?? []), ditTroncon(de, a, p)]);
  return { exact: dedans.length > 0, reponses: [...parCollege].map(([college, n]) => ({ college, numeros: dedans.length ? '' : n.join(' ; ') })) };
}

/** « RUE D AMIENS » → « Rue d’Amiens ». La carte n'a pas les accents : on ne les invente pas. */
export function ditRue(nom: string): string {
  const t = nom
    .toLowerCase()
    .split(' ')
    .map((m, i) => (i > 0 && VIDES.has(m) ? m : m.charAt(0).toUpperCase() + m.slice(1)))
    .join(' ');
  return t.replace(/\b([dl]) (?=[aeiouyh])/gi, '$1’').replace(/’([a-z])/g, (_, l: string) => `’${l.toUpperCase()}`);
}
