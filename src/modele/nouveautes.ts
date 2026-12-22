/**
 * Les nouveautés du site : ce qui change pour le lecteur.
 *
 * Écrites à la main dans `contenu/nouveautes.yaml`, elles font la page
 * `/nouveautes` et son flux Atom `/nouveautes.xml`. Le flux sert à s'abonner :
 * dans un lecteur de flux, ou par courriel au moyen d'un service qui relaie
 * un flux. Le site, lui, ne recueille aucune adresse.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { nommeUnePersonne } from './civilites.ts';

export const GENRES = {
  donnees: 'Nouvelles données',
  page: 'Pages et outils',
  correction: 'Correction',
} as const;
export type Genre = keyof typeof GENRES;

export interface Nouveaute {
  id: string;
  /** Le jour où le changement est en ligne, en AAAA-MM-JJ. */
  date: string;
  genre: Genre;
  titre: string;
  texte: string;
  /** Une page du site, en chemin absolu (« /argent-public »). */
  lien: string | null;
}

/** YAML lit `2026-12-14` comme une date : on la remet en texte. */
const enJour = (d: unknown): string => (d instanceof Date ? d.toISOString().slice(0, 10) : String(d ?? ''));

let cache: Nouveaute[] | null = null;

/** Les nouveautés, de la plus récente à la plus ancienne. */
export function nouveautes(racine = process.cwd()): Nouveaute[] {
  if (cache) return cache;
  const brut = parse(readFileSync(join(racine, 'contenu', 'nouveautes.yaml'), 'utf8')) as { nouveautes?: Record<string, unknown>[] } | null;
  cache = (brut?.nouveautes ?? [])
    .map((n) => ({
      id: String(n.id ?? ''),
      date: enJour(n.date),
      genre: n.genre as Genre,
      titre: String(n.titre ?? '').trim(),
      texte: String(n.texte ?? '').trim(),
      lien: n.lien ? String(n.lien) : null,
    }))
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  return cache;
}

/**
 * Les id d'une version antérieure du fichier qui n'y sont plus. Un id publié ne disparaît pas : c'est lui qui
 * dit à un lecteur de flux ce qu'il a déjà vu. Le 17 décembre 2026, un commit d'une autre branche, en
 * résolvant un conflit, a retiré quatre nouveautés déjà en ligne sans que rien ne le signale.
 */
export function idsRetires(ancienYaml: string, liste = nouveautes()): string[] {
  const ancien = parse(ancienYaml) as { nouveautes?: { id?: unknown }[] } | null;
  const presents = new Set(liste.map((n) => n.id));
  return (ancien?.nouveautes ?? []).map((n) => String(n.id ?? '')).filter((id) => id && !presents.has(id));
}

export function controlerNouveautes(liste = nouveautes(), jour = new Date().toISOString().slice(0, 10)): { erreurs: string[] } {
  const erreurs: string[] = [];
  const vus = new Set<string>();
  for (const n of liste) {
    const err = (m: string) => erreurs.push(`nouveautés, « ${n.id || n.titre} » : ${m}`);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(n.id)) err('id absent ou hors de la forme « mots-en-minuscules »');
    if (vus.has(n.id)) err('id en double');
    vus.add(n.id);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(n.date) || Number.isNaN(Date.parse(n.date))) err(`date illisible (${n.date})`);
    else if (n.date > jour) err(`date à venir (${n.date}) : une nouveauté s'écrit quand elle est en ligne`);
    if (!(n.genre in GENRES)) err(`genre inconnu (${n.genre}) : ${Object.keys(GENRES).join(', ')}`);
    if (!n.titre) err('titre absent');
    if (!n.texte) err('texte absent');
    if (n.lien !== null && !/^\/(?!\/)[^\s]*$/.test(n.lien)) err(`lien hors du site (${n.lien}) : un chemin qui commence par « / »`);
    for (const t of [n.titre, n.texte]) if (t && nommeUnePersonne(t)) err(`semble nommer une personne : « ${t.slice(0, 80)} »`);
  }
  return { erreurs };
}
