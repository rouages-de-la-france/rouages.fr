/**
 * Ce qu'une mairie a fait corriger : `contenu/corrections-communes.yaml`.
 *
 * Une correction garde ce que la source disait (`avant`) et ne vaut que tant
 * qu'elle le dit encore : le jour où la mairie met à jour sa fiche dans
 * l'annuaire de l'administration, c'est l'annuaire qui est juste.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { z } from 'zod';
import { nommeUnePersonne } from './civilites.ts';

export const CHAMPS_MAIRIE = ['telephone', 'courriel', 'site', 'adresse', 'horaires'] as const;
export type ChampMairie = (typeof CHAMPS_MAIRIE)[number];
/** Ce que l'annuaire dit d'une mairie, champ par champ ; vide quand il ne dit rien. */
export type DitDeLaMairie = Record<ChampMairie, string>;

const Champ = z.strictObject({ avant: z.string(), apres: z.string().min(1) });
const Correction = z.strictObject({
  commune: z.string().regex(/^\d[\dAB]\d{3}$/, 'un code INSEE a cinq caractères'),
  le: z.union([z.string(), z.date()]).transform((d) => (typeof d === 'string' ? d : d.toISOString().slice(0, 10))).pipe(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)),
  mairie: z.partialRecord(z.enum(CHAMPS_MAIRIE), Champ).optional(),
  services: z.record(z.string(), z.strictObject({ qui: z.string().regex(/^(commune|\d{9})$/, '« commune » ou un SIREN') })).optional(),
});
export type Correction = z.infer<typeof Correction>;

export function lireCorrections(texte: string): Correction[] {
  return z.strictObject({ corrections: z.array(Correction) }).parse(parse(texte)).corrections;
}

let cache: Map<string, Correction> | undefined;
export function correctionsCommunes(racine = process.cwd()): Map<string, Correction> {
  const f = join(racine, 'contenu', 'corrections-communes.yaml');
  return (cache ??= new Map((existsSync(f) ? lireCorrections(readFileSync(f, 'utf8')) : []).map((c) => [c.commune, c])));
}

/** Les champs que la correction change, tant que la source dit encore ce qu'elle corrige. */
export function champsCorriges(c: Correction | undefined, dit: DitDeLaMairie): Partial<DitDeLaMairie> {
  return Object.fromEntries(Object.entries(c?.mairie ?? {}).filter(([k, v]) => dit[k as ChampMairie] === v.avant).map(([k, v]) => [k, v.apres]));
}

/** Ce que `npm run valider` refuse, et ce qu'il signale. */
export function controlerCorrections(
  corrections: Correction[],
  dit: (code: string) => DitDeLaMairie | null | undefined,
  competences: Set<string>,
  structures: (code: string) => Set<string>,
): { erreurs: string[]; avertissements: string[] } {
  const erreurs: string[] = [];
  const avertissements: string[] = [];
  const vues = new Set<string>();
  for (const c of corrections) {
    const err = (m: string) => erreurs.push(`contenu/corrections-communes.yaml → ${c.commune} : ${m}`);
    if (vues.has(c.commune)) err('deux entrées pour la même commune');
    vues.add(c.commune);
    const d = dit(c.commune);
    if (d === undefined) {
      err('aucune commune actuelle n’a ce code');
      continue;
    }
    if (!c.mairie && !c.services) err('rien à corriger');
    if (c.mairie && !d) err('l’annuaire ne donne pas de mairie');
    for (const [k, v] of Object.entries(c.mairie ?? {})) {
      if (nommeUnePersonne(v.apres)) err(`« ${k} » nomme une personne`);
      if (k === 'telephone' && !/^0\d( \d\d){4}$/.test(v.apres)) err('un téléphone s’écrit « 04 70 00 00 00 »');
      if (k === 'courriel' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.apres)) err('courriel illisible');
      if (k === 'site' && !/^https?:\/\/\S+$/.test(v.apres)) err('un site commence par https://');
      if (d && d[k as ChampMairie] !== v.avant) avertissements.push(`contenu/corrections-communes.yaml → ${c.commune}, ${k} : l’annuaire a changé, la correction ne s’applique plus — à retirer`);
    }
    for (const [id, s] of Object.entries(c.services ?? {})) {
      if (!competences.has(id)) err(`« ${id} » n’est pas une compétence dont la page dit qui l’exerce`);
      if (s.qui !== 'commune' && !structures(c.commune).has(s.qui)) err(`la commune n’adhère pas à la structure ${s.qui}`);
    }
  }
  return { erreurs, avertissements };
}
