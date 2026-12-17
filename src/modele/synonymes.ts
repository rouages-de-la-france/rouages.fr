/**
 * Les mots du visiteur, et ceux de l'administration : la recherche.
 *
 * La table est du contenu, `contenu/synonymes.yaml` ; `synonymes-du-site.ts`
 * la lit au build et la contrôle, `Synonymes.astro` la pose dans la page, et
 * les recherches de la page de commune et de la carte des institutions la
 * relisent ici. Ce module reste sans `node:fs` : le navigateur l'importe.
 */
export type TableSynonymes = Record<string, string[]>;

/** Sans accents ni majuscules, espaces réduites : la forme des clés. */
export function plierMot(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

let table: TableSynonymes | null = null;

/** La table posée dans la page par `Synonymes.astro` ; vide si elle manque. */
export function synonymesDeLaPage(): TableSynonymes {
  if (table) return table;
  try {
    table = JSON.parse(document.getElementById('synonymes')?.textContent ?? '{}') as TableSynonymes;
  } catch {
    table = {};
  }
  return table;
}

/**
 * Les équivalents d'une recherche, déjà pliés, sans la recherche elle-même.
 * Le pluriel le plus simple suffit : « poubelles » trouve « poubelle ».
 */
export function equivalents(recherche: string, t: TableSynonymes = synonymesDeLaPage()): string[] {
  const q = plierMot(recherche);
  const cles = [q, q.replace(/s$/, ''), `${q}s`];
  const vus = new Set<string>();
  for (const c of cles) for (const v of t[c] ?? []) vus.add(plierMot(v));
  vus.delete(q);
  return [...vus];
}
