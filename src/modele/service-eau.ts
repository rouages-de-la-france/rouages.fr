/**
 * Le service qui distribue l'eau dans une commune, et son prix, tels que
 * `scripts/eau-emettre.ts` les écrit. Sans lecture de fichier : la page
 * statique et le panneau du navigateur s'en servent tous les deux.
 */
export interface ServiceEau {
  prix: number | null;
  nom: string;
  gestion: string;
  operateur: string;
  /** Tel que SISPEA le publie, parfois celui d'avant une fusion. */
  siren: string;
  /** L'année du prix ; `exercice` est celle de la desserte de la commune. */
  annee: number;
  exercice: number;
  median: number | null;
  competence: string;
  /** Les autres services qui distribuent l'eau dans une partie de la commune. */
  autres: { nom: string; siren: string; prix: number | null; annee: number }[];
}

export type EauDep = {
  annee: number;
  medianes: Record<string, number>;
  c: Record<string, [prix: number | null, nom: string, gestion: string, operateur: string, siren: string, annee: number, autres?: [string, string, number | null, number][]]>;
};
/** Le service d'eau d'une commune, depuis le fichier de son département : la page et le panneau lisent le même. */
export function serviceEau(dep: EauDep | null | undefined, code: string): ServiceEau | null {
  const v = dep?.c[code];
  if (!dep || !v) return null;
  const [prix, nom, gestion, operateur, siren, annee, autres = []] = v;
  return {
    prix, nom, gestion, operateur, siren, annee, exercice: dep.annee, median: dep.medianes[annee] ?? null, competence: 'eau-potable',
    autres: autres.map(([n, s, p, a]) => ({ nom: n, siren: s, prix: p, annee: a })),
  };
}
