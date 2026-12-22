/**
 * Les missions du budget de l'État dans la durée, à partir du dépensé par
 * action (`scripts/budget-actions-emettre.ts`).
 *
 * Une mission n'est pas une série stable : elle change de nom, gagne et perd
 * des programmes, et un programme change de mission. La série d'une mission
 * est donc construite à périmètre dit, jamais à périmètre supposé :
 *
 * - chaque programme est compté sous sa **dernière** mission, toutes les
 *   années (le périmètre d'aujourd'hui, appliqué au passé) ;
 * - l'année où un programme entre, sort, change de nom ou relevait alors
 *   d'une autre mission est une **rupture**, tracée et dite ;
 * - un programme qui a relevé de la mission mais l'a quittée est nommé, avec
 *   les années, et n'est pas compté ici.
 *
 * Le total d'une année est la somme des programmes de la mission cette
 * année-là : il est exact pour ce périmètre. Ce qui ne l'est pas, c'est la
 * comparaison par-dessus une rupture, et la page le dit.
 */
import type { BudgetActions, ProgrammeActions } from './budget-etat.ts';

/** Accents, apostrophes, casse et espaces ne comptent pas dans un nom. */
export const plier = (t: string) =>
  t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’'`]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase();

/** L'adresse d'une mission : son nom plié, en mots séparés par des tirets. */
export const slugMission = (nom: string) =>
  plier(nom).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const SANS_MISSION = 'Programmes supprimés avant d’être rattachés';

export interface MissionDansLaDuree {
  slug: string;
  nom: string;
  /** Les numéros des programmes dont c'est la dernière mission. */
  programmes: number[];
  /** Les années de la série (celles de la collecte). */
  annees: number[];
  /** Le total de l'année, en euros ; null si aucun programme n'a de chiffre. */
  total: (number | null)[];
  ruptures: { annee: number; texte: string }[];
  /** Les noms qu'elle a portés, pliés. */
  noms: string[];
  /** Les programmes qui en ont relevé, et l'ont quittée : non comptés ici. */
  partis: { numero: number; nom: string; annees: number[]; aujourdhui: string }[];
}

const dernier = <T,>(r: Record<number, T>): T | undefined => {
  const k = Object.keys(r).map(Number);
  return k.length ? r[Math.max(...k)] : undefined;
};

const aDesChiffres = (p: ProgrammeActions, a: number) => Object.values(p.actions).some((x) => x.cp[a] !== undefined);
const totalDe = (p: ProgrammeActions, a: number) => Object.values(p.actions).reduce((s, x) => s + (x.cp[a] ?? 0), 0);

const lister = (n: number[]) =>
  n.length === 1 ? `le programme ${n[0]}` : `les programmes ${n.slice(0, -1).join(', ')} et ${n.at(-1)}`;

export function missionsDansLaDuree(d: BudgetActions): MissionDansLaDuree[] {
  const annees = d.annees;
  const groupes = new Map<string, number[]>();
  for (const [n, p] of Object.entries(d.programmes)) {
    const nom = p.mission || SANS_MISSION;
    groupes.set(nom, [...(groupes.get(nom) ?? []), Number(n)]);
  }

  return [...groupes].map(([nom, nums]) => {
    nums.sort((x, y) => x - y);
    const membres = nums.map((n) => [n, d.programmes[n]] as const);
    const total = annees.map((a) => (membres.some(([, p]) => aDesChiffres(p, a)) ? membres.reduce((s, [, p]) => s + totalDe(p, a), 0) : null));

    // Les noms qu'a portés la mission, année par année : celui que ses programmes donnent le plus souvent.
    const nomDeLAnnee = new Map<number, string>();
    for (const a of annees) {
      const compte = new Map<string, number>();
      for (const [, p] of membres) {
        const m = p.missions?.[a];
        if (m) compte.set(m, (compte.get(m) ?? 0) + 1);
      }
      const plusFrequent = [...compte].sort((x, y) => y[1] - x[1])[0];
      if (plusFrequent) nomDeLAnnee.set(a, plusFrequent[0]);
    }
    const nomsPlies = new Set([nom, ...nomDeLAnnee.values()].map(plier));

    const ruptures: { annee: number; texte: string }[] = [];
    for (let k = 1; k < annees.length; k++) {
      const a = annees[k];
      const avant = annees[k - 1];
      const phrases: string[] = [];
      const nA = nomDeLAnnee.get(a);
      const nAvant = nomDeLAnnee.get(avant);
      if (nA && nAvant && plier(nA) !== plier(nAvant)) phrases.push(`La mission « ${nAvant} » devient « ${nA} ».`);
      const entres = membres.filter(([, p]) => aDesChiffres(p, a) && !aDesChiffres(p, avant)).map(([n]) => n);
      const sortis = membres.filter(([, p]) => !aDesChiffres(p, a) && aDesChiffres(p, avant)).map(([n]) => n);
      if (entres.length) phrases.push(`${lister(entres).replace(/^l/, 'L')} ${entres.length > 1 ? 'apparaissent' : 'apparaît'}.`);
      if (sortis.length) phrases.push(`${lister(sortis).replace(/^l/, 'L')} ${sortis.length > 1 ? 'disparaissent' : 'disparaît'}.`);
      for (const [n, p] of membres) {
        const l = p.libelles[a];
        const lAvant = p.libelles[avant];
        if (l && lAvant && plier(l) !== plier(lAvant)) phrases.push(`Le programme ${n} change de nom : « ${lAvant} » devient « ${l} ».`);
        const m = p.missions?.[a];
        const mAvant = p.missions?.[avant];
        if (m && mAvant && plier(m) !== plier(mAvant) && (!nomsPlies.has(plier(m)) || !nomsPlies.has(plier(mAvant))))
          phrases.push(`Le programme ${n} passe de la mission « ${mAvant} » à « ${m} ».`);
      }
      if (phrases.length) ruptures.push({ annee: a, texte: phrases.join(' ') });
    }

    // Les programmes rangés ailleurs aujourd'hui, mais qui ont relevé de cette mission (sous l'un de ses noms).
    const partis: MissionDansLaDuree['partis'] = [];
    for (const [n, p] of Object.entries(d.programmes)) {
      if ((p.mission || SANS_MISSION) === nom) continue;
      const ans = Object.entries(p.missions ?? {})
        .filter(([, m]) => nomsPlies.has(plier(m)))
        .map(([a]) => Number(a))
        .sort((x, y) => x - y);
      if (ans.length) partis.push({ numero: Number(n), nom: dernier(p.libelles) ?? '', annees: ans, aujourdhui: p.mission || SANS_MISSION });
    }

    return { slug: slugMission(nom), nom, noms: [...nomsPlies], programmes: nums, annees, total, ruptures, partis: partis.sort((x, y) => x.numero - y.numero) };
  });
}

/** Des années qui se suivent, écrites « 2010-2012, 2015 ». */
export function plages(annees: number[]): string {
  const out: string[] = [];
  let debut = annees[0];
  for (let i = 1; i <= annees.length; i++) {
    if (annees[i] !== annees[i - 1] + 1) {
      out.push(debut === annees[i - 1] ? String(debut) : `${debut}-${annees[i - 1]}`);
      debut = annees[i];
    }
  }
  return out.join(', ');
}
