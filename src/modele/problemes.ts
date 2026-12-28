/**
 * « J'ai un problème, qui appeler ? » : les situations de `contenu/problemes.yaml`.
 * La page `/qui-appeler` les range ; `src/client/qui-appeler.ts` y met le
 * service et le numéro de la commune choisie, lus sur sa page.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { nommeUnePersonne } from './civilites.ts';
import { chargerGraphe } from './graphe.ts';
import { construireReseau } from './reseau.ts';
import { plierMot } from './synonymes.ts';

export const GROUPES = {
  rue: 'Dans la rue',
  eau: 'L’eau',
  reseaux: 'L’électricité, le gaz, les câbles',
  voisins: 'Les voisins',
  logement: 'Le logement, les fins de mois',
  ecole: 'L’école',
} as const;

export interface Probleme {
  id: string;
  nom: string;
  groupe: keyof typeof GROUPES;
  /** `mairie`, `numero`, ou l'identifiant d'une compétence. */
  qui: string;
  defaut: string;
  numero?: { tel: string; dit: string; sauf?: string[] };
  aussi?: string;
  departement?: boolean;
  liens?: { texte: string; lien: string }[];
  mots: string[];
  sources?: string[];
}

let cache: Probleme[] | undefined;
export function problemes(racine = process.cwd()): Probleme[] {
  return (cache ??= (parse(readFileSync(join(racine, 'contenu', 'problemes.yaml'), 'utf8')) as { problemes: Probleme[] }).problemes);
}

/** Ce que `npm run valider` refuse. */
export function controlerProblemes(racine = process.cwd()): string[] {
  const erreurs: string[] = [];
  const g = chargerGraphe();
  const fiches = new Set(construireReseau(g).noeuds.map((n) => n.id));
  const vus = new Set<string>();
  for (const p of problemes(racine)) {
    const err = (m: string) => erreurs.push(`contenu/problemes.yaml → ${p.id} : ${m}`);
    if (!/^[a-z][a-z-]*$/.test(p.id ?? '')) err('identifiant invalide');
    if (vus.has(p.id)) err('identifiant en double');
    vus.add(p.id);
    if (!p.nom || !p.defaut) err('« nom » et « defaut » sont requis');
    if (!(p.groupe in GROUPES)) err(`groupe « ${p.groupe} » inconnu`);
    const competence = g.competences.has(p.qui);
    if (!competence && p.qui !== 'mairie' && p.qui !== 'numero') err(`« ${p.qui} » n'est ni « mairie », ni « numero », ni une compétence du réseau`);
    // Seules les compétences suivies par BANATIC ont leur ligne sur la page d'une commune.
    if (competence && !construireReseau(g).noeuds.find((n) => n.id === p.qui)?.banatic?.length) err(`la page d'une commune ne dit pas qui exerce « ${p.qui} »`);
    if ((p.qui === 'numero') !== !!p.numero) err('« numero » va avec `qui: numero`, et seulement avec lui');
    if (p.numero && !/^0[\d ]+( \{dep\})?$/.test(p.numero.tel)) err(`numéro « ${p.numero.tel} » illisible`);
    if (!competence && !p.sources?.length) err('au moins une source');
    for (const s of p.sources ?? []) if (!g.sources.has(s)) err(`source « ${s} » inconnue`);
    for (const l of p.liens ?? []) {
      if (l.lien.startsWith('/n/') ? !fiches.has(l.lien.slice(3)) : l.lien.startsWith('/') ? !existsSync(join(racine, 'src', 'pages', `${l.lien.slice(1)}.astro`)) : !l.lien.startsWith('https://')) err(`lien ${l.lien} sans page`);
    }
    if (!p.mots?.length) err('au moins un mot de recherche');
    for (const m of p.mots ?? []) if (plierMot(m) !== m || /[^a-z0-9 ]/.test(m)) err(`« ${m} » s'écrit sans accents, majuscules, apostrophes ni traits d'union`);
    if (nommeUnePersonne([p.nom, p.defaut, p.aussi ?? ''].join(' '))) err('nomme une personne');
  }
  return erreurs;
}
