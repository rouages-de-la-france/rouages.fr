/**
 * Reconnaître un sujet dans ce que le visiteur tape : « poubelles », « qui
 * ramasse mes poubelles », « carte grise ».
 *
 * Sans réseau ni page, pour que `scripts/verifier-recherche.ts` l'exerce.
 */
import { aplatir } from './recherche-commune.ts';
import { equivalents, type TableSynonymes } from '../modele/synonymes.ts';

export type GenreSujet = 'commune' | 'fiche' | 'demarche' | 'simulateur' | 'page' | 'probleme' | 'officiel' | 'institution' | 'sigle' | 'mot';

/** Nom, genre, lien (ou vide), bloc de la page d'une commune (ou vide), mots séparés par « | ». */
export type Sujet = [nom: string, genre: GenreSujet, lien: string, bloc: string, mots: string];

/**
 * `exact` : la recherche est un mot du sujet, tout entier ; `partiel` : tous
 * ses mots s'y trouvent, ou en commencent un ; `approchant` : une partie
 * seulement — à ne proposer que faute de mieux.
 */
export type Force = 'exact' | 'partiel' | 'approchant';
export interface SujetTrouve {
  sujet: Sujet;
  force: Force;
}

/** Les mots d'une question qui ne disent pas de quoi elle parle. */
const VIDES = new Set(
  ('a ai au aux avec avoir c ce ces cet cette chez combien comment d dans de des du elle en es est et etre faire faut il ils j je l la le les leur ' +
    'ma mes moi mon n ne nos notre nous on ou par pas peut peux pour pourquoi qu quand que quel quelle quelles quels qui quoi refaire renouveler ' +
    's sa se ses si son sont sur t te toi ton trouver un une va vais votre vos vous y demander obtenir connaitre savoir s occupe occuper ' +
    'commune ville village').split(' '),
);

const sansPluriel = (m: string) => (m.length > 3 && m !== 'plus' ? m.replace(/[sx]$/, '') : m);
const mots = (s: string) => aplatir(s).split(' ').filter(Boolean).map(sansPluriel);

interface Forme {
  sujet: Sujet;
  /** Le nom, puis chaque mot-clé, en mots au singulier. */
  phrases: string[][];
  tous: Set<string>;
}
const formes = new WeakMap<Sujet[], Forme[]>();
function formesDe(liste: Sujet[]): Forme[] {
  let f = formes.get(liste);
  if (!f) {
    f = liste.map((sujet) => {
      const phrases = [sujet[0], ...sujet[4].split('|')].map(mots).filter((p) => p.length > 0);
      return { sujet, phrases, tous: new Set(phrases.flat()) };
    });
    formes.set(liste, f);
  }
  return f;
}

/** À force égale, ce qui répond à un habitant passe avant ce qui décrit une institution. */
const ORDRE: Record<GenreSujet, number> = { commune: 0, officiel: 0, demarche: 1, simulateur: 2, fiche: 2, probleme: 2.5, page: 3, mot: 4, institution: 5, sigle: 6 };

export function sujetsPour(liste: Sujet[], requete: string, synonymes: TableSynonymes = {}): SujetTrouve[] {
  const entiers = mots(requete);
  const utiles = entiers.filter((m) => !VIDES.has(m));
  if (utiles.length === 0 || utiles.join('').length < 2) return [];
  const enPhrase = utiles.join(' ');
  const complet = entiers.join(' ');
  // « docteur » pour « médecin » : la table des pages de commune vaut ici aussi.
  const autres = new Map(utiles.map((m) => [m, equivalents(m, synonymes).flatMap(mots)]));
  const trouves: (SujetTrouve & { points: number; rang: number })[] = [];
  formesDe(liste).forEach((f, rang) => {
    let points = 0;
    let n = 0;
    for (const m of utiles) {
      if (f.tous.has(m)) points += 3;
      else if (m.length >= 3 && [...f.tous].some((x) => x.startsWith(m) && x !== 'plus')) points += 2;
      else if (autres.get(m)!.some((x) => f.tous.has(x))) points += 1;
      else continue;
      n++;
    }
    if (n === 0) return;
    const phrases = f.phrases.map((p) => p.join(' '));
    const utilesDe = f.phrases.map((p) => p.filter((m) => !VIDES.has(m)).join(' '));
    const exact = phrases.includes(complet) || utilesDe.includes(enPhrase);
    // Une question entière qui contient un mot-clé entier (« … mon passeport »).
    const contient = f.phrases.some((p) => p.length > 0 && ` ${complet} `.includes(` ${p.join(' ')} `) && p.some((m) => !VIDES.has(m)));
    const force: Force = exact ? 'exact' : n === utiles.length ? 'partiel' : 'approchant';
    // Un mot commun sur trois ne fait pas une réponse.
    if (force === 'approchant' && !contient && n * 2 < utiles.length) return;
    points += (exact ? 10 : 0) + (contient ? 4 : 0) + (phrases[0].startsWith(enPhrase) ? 1 : 0);
    trouves.push({ sujet: f.sujet, force, points: points / utiles.length - ORDRE[f.sujet[1]] * 0.4, rang });
  });
  const FORCES: Force[] = ['exact', 'partiel', 'approchant'];
  return trouves
    .sort((a, b) => FORCES.indexOf(a.force) - FORCES.indexOf(b.force) || b.points - a.points || a.rang - b.rang)
    .map(({ sujet, force }) => ({ sujet, force }));
}
