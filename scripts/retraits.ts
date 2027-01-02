/**
 * Les oppositions à la publication d'un nom, lues dans `retraits.yaml` et
 * appliquées par chaque collecte qui nomme quelqu'un : le BODACC, les adjoints,
 * le maire. Voir l'en-tête du fichier.
 */
import { createHmac } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { deliberationRetiree, empreinteDeliberation } from '../src/modele/retraits-deliberations.ts';
import { empreinteCollaborateur } from '../src/modele/retraits-declarations.ts';
import { empreinteAnnee } from '../src/modele/retraits-annees.ts';

export { deliberationRetiree, empreinteDeliberation };

import { retraitsEntreprisesDe, type Affichage } from '../src/modele/retraits-entreprises.ts';
export type { Affichage };

export interface Retraits {
  /** Des SIREN, sans espaces : toutes les oppositions, quel que soit l'affichage. */
  entreprises: Set<string>;
  /** Les SIREN dont l'annonce reste montrée, et comment (voir `src/modele/retraits-entreprises.ts`). */
  affichages: Map<string, Affichage>;
  /** « code INSEE|fonction ». */
  elus: Set<string>;
  /** Les empreintes des conseillers sans fonction, voir `empreinteElu`. */
  empreintes: Set<string>;
  /** « page nominative HATVP|rubrique » : une rubrique de déclaration retirée. */
  declarations: Set<string>;
  /** Le code d'un site pollué (SSP…) ou d'une installation classée (AIOT) dont l'exploitant n'est plus nommé. */
  sites: Set<string>;
  /** Les blasons retirés : un code INSEE, « dep-03 » ou « reg-84 ». */
  blasons: Set<string>;
}

/**
 * Un conseiller municipal sans fonction ne se désigne pas par elle, et le
 * nommer dans un fichier public le nommerait encore : on inscrit l'empreinte
 * de sa commune, de son nom, de son prénom et de sa date de naissance, telle
 * que `npx tsx scripts/retraits.ts 03165 NOM Prénom 1960-01-31` la calcule,
 * avec `ROUAGES_RETRAITS_SECRET` défini dans l'environnement.
 */
export function empreinteElu(commune: string, nom: string, prenom: string, naissance: string): string {
  const secret = process.env.ROUAGES_RETRAITS_SECRET;
  if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
    throw new Error('ROUAGES_RETRAITS_SECRET doit contenir au moins 32 octets aléatoires.');
  }
  return createHmac('sha256', secret)
    .update([commune, nom.trim().toUpperCase(), prenom.trim().toUpperCase(), naissance.trim()].join('|'))
    .digest('hex')
}

let lus: Retraits | null = null;

export function retraits(): Retraits {
  if (lus) return lus;
  const chemin = join(fileURLToPath(new URL('.', import.meta.url)), '..', 'retraits.yaml');
  lus = retraitsDe(existsSync(chemin) ? readFileSync(chemin, 'utf8') : '');
  return lus;
}

/** Les oppositions d'un texte au format de `retraits.yaml` (exporté pour la vérification). */
export function retraitsDe(texte: string): Retraits {
  const brut = ((texte ? parse(texte) : null) ?? {}) as {
    entreprises?: unknown[];
    elus?: { commune?: string; fonction?: string; empreinte?: string }[];
    declarations?: { page?: string; rubrique?: string }[];
    sites?: unknown[];
    blasons?: unknown[];
  };
  // Une entrée est un SIREN seul (retrait complet), ou { siren, affichage } : la même lecture qu'au build.
  const { entreprises, affichages } = retraitsEntreprisesDe(texte);
  return {
    entreprises,
    affichages,
    elus: new Set((brut.elus ?? []).filter((e) => e?.commune && e?.fonction).map((e) => `${e.commune}|${e.fonction}`)),
    empreintes: new Set((brut.elus ?? []).filter((e) => e?.empreinte).map((e) => String(e.empreinte))),
    declarations: new Set((brut.declarations ?? []).filter((d) => d?.page && d?.rubrique).map((d) => `${d.page}|${d.rubrique}`)),
    sites: new Set((brut.sites ?? []).map((x) => String(x).trim()).filter(Boolean)),
    blasons: new Set((brut.blasons ?? []).map((x) => String(x).trim()).filter(Boolean)),
  };
}

export const eluRetire = (commune: string, fonction: string) => retraits().elus.has(`${commune}|${fonction}`);

export const conseillerRetire = (commune: string, nom: string, prenom: string, naissance: string) => {
  const empreintes = retraits().empreintes;
  return empreintes.size > 0 && empreintes.has(empreinteElu(commune, nom, prenom, naissance));
};

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1] && process.argv[2] === '--deliberation') {
  const [siren, date, ...objet] = process.argv.slice(3);
  if (!siren || !date || !objet.length) console.log('npx tsx scripts/retraits.ts --deliberation <SIREN> <AAAA-MM-JJ> "<objet tel que publié>"');
  else console.log(`  - empreinte: "${empreinteDeliberation(siren, date, objet.join(' '))}"`);
} else if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1] && process.argv[2] === '--collaborateur') {
  const [page, ...nom] = process.argv.slice(3);
  if (!page || !nom.length) console.log('npx tsx scripts/retraits.ts --collaborateur <page nominative de l’élu à la HATVP> "<nom tel que publié>"');
  else console.log(`  - empreinte: "${empreinteCollaborateur(page, nom.join(' '))}"`);
} else if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1] && process.argv[2] === '--annee') {
  const [commune, ...nom] = process.argv.slice(3);
  if (!commune || !nom.length) console.log('npx tsx scripts/retraits.ts --annee <code INSEE> "<prénom et nom de l’élu>"');
  else console.log(`  - commune: "${commune}"\n    annee: "${empreinteAnnee(commune, nom.join(' '))}"`);
} else if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const [commune, nom, prenom, naissance] = process.argv.slice(2);
  if (!commune || !nom || !prenom || !naissance) console.log('npx tsx scripts/retraits.ts <code INSEE> <NOM> <Prénom> <AAAA-MM-JJ>');
  else console.log(`  - commune: "${commune}"\n    empreinte: "${empreinteElu(commune, nom, prenom, naissance)}"`);
}
