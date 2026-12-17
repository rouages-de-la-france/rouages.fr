/**
 * La table des synonymes de recherche, lue dans `contenu/synonymes.yaml` et
 * contrôlée par `npm run valider`. Voir `synonymes.ts`.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { plierMot, type TableSynonymes } from './synonymes.ts';

let cache: TableSynonymes | null = null;

export function synonymesDuSite(racine = process.cwd()): TableSynonymes {
  if (cache) return cache;
  const brut = parse(readFileSync(join(racine, 'contenu', 'synonymes.yaml'), 'utf8')) as { synonymes?: Record<string, unknown> } | null;
  const t: TableSynonymes = {};
  for (const [cle, valeurs] of Object.entries(brut?.synonymes ?? {})) {
    t[cle] = Array.isArray(valeurs) ? valeurs.map(String) : [];
  }
  cache = t;
  return t;
}

export function controlerSynonymes(t: TableSynonymes = synonymesDuSite()): string[] {
  const erreurs: string[] = [];
  const err = (cle: string, m: string) => erreurs.push(`synonymes, « ${cle} » : ${m}`);
  if (Object.keys(t).length === 0) erreurs.push('synonymes : table vide ou illisible (contenu/synonymes.yaml)');
  for (const [cle, valeurs] of Object.entries(t)) {
    if (plierMot(cle) !== cle) err(cle, `la clé s'écrit « ${plierMot(cle)} » : sans accents ni majuscules`);
    if (valeurs.length === 0) err(cle, 'aucun équivalent');
    const vues = new Set<string>();
    for (const v of valeurs) {
      const p = plierMot(v);
      if (!p) err(cle, 'équivalent vide');
      if (p === cle) err(cle, 'un équivalent égal à la clé');
      if (vues.has(p)) err(cle, `équivalent « ${v} » en double`);
      vues.add(p);
    }
  }
  return erreurs;
}
