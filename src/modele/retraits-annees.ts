/**
 * Les élus municipaux qui ont demandé le retrait de leur seule année de
 * naissance (`retraits.yaml`, section `elus`, entrées `annee`).
 *
 * Décision du 2 janvier 2027 (`docs/07-risques.md`) : le nom et la fonction
 * restent, l'année disparaît, sans mention. Le nom étant toujours affiché,
 * l'empreinte n'a rien à cacher que la page ne montre : c'est un SHA-256 de la
 * commune et du nom, sans la clé privée que demande le retrait d'un nom. Elle
 * se calcule donc partout, et s'applique à l'ingestion comme au build — une
 * réingestion qui réécrirait l'année ne la remettrait pas en ligne.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { RACINE } from './racine.ts';

/** L'empreinte d'un élu dans sa commune, quels que soient l'ordre du nom, la casse et les accents. */
export function empreinteAnnee(commune: string, nom: string): string {
  const mots = nom
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .split(/[^A-Z]+/)
    .filter(Boolean);
  return createHash('sha256').update(['annee', commune.trim(), mots.sort().join(' ')].join('|')).digest('hex');
}

/** Les empreintes inscrites dans un `retraits.yaml`. */
export function empreintesAnneesDe(texte: string): Set<string> {
  const brut = ((texte ? parse(texte) : null) ?? {}) as { elus?: { annee?: string }[] };
  return new Set((brut.elus ?? []).filter((e) => e?.annee).map((e) => String(e.annee).trim()));
}

let lues: Set<string> | null = null;

function empreintes(): Set<string> {
  if (lues) return lues;
  const chemin = join(RACINE, 'retraits.yaml');
  lues = empreintesAnneesDe(existsSync(chemin) ? readFileSync(chemin, 'utf8') : '');
  return lues;
}

/** L'année de naissance à montrer : vide si l'élu a demandé son retrait. */
export function anneeMontree(
  commune: string,
  prenom: string,
  nom: string,
  annee: string | null | undefined,
  retirees: Set<string> = empreintes(),
): string {
  if (!annee || retirees.size === 0) return annee || '';
  return retirees.has(empreinteAnnee(commune, `${prenom} ${nom}`)) ? '' : annee;
}
