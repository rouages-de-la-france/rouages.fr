/**
 * Les pages qui partent d'une situation : « J'ai un problème, qui appeler ? »
 * (`contenu/problemes.yaml`, `/qui-appeler`), « J'emménage »
 * (`contenu/emmenager.yaml`, `/j-emmenage`), « Un proche vieillit »
 * (`contenu/vieillir.yaml`, `/un-proche-vieillit`), « Un handicap dans la famille »
 * (`contenu/handicap.yaml`, `/un-handicap-dans-la-famille`), « Un proche est décédé »
 * (`contenu/deces.yaml`, `/un-proche-est-decede`) et « Je monte mon activité »
 * (`contenu/activite.yaml`, `/je-monte-mon-activite`). `src/client/qui-appeler.ts` y met
 * le service et le numéro de la commune choisie, lus sur sa page.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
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

export const GROUPES_EMMENAGER = {
  avant: 'Avant d’arriver',
  arrivee: 'En arrivant',
  enfants: 'Les enfants',
  maison: 'La maison',
  sante: 'Le quotidien',
} as const;

export const GROUPES_VIEILLIR = {
  commencer: 'Pour commencer',
  maison: 'Rester chez soi',
  etablissement: 'Vivre en établissement',
  proche: 'Vous, qui l’aidez',
} as const;

export const GROUPES_HANDICAP = {
  commencer: 'Pour commencer',
  enfant: 'Un enfant',
  adulte: 'Un adulte',
  quotidien: 'Le logement, les trajets',
  proche: 'Vous, qui l’aidez',
} as const;

export const GROUPES_DECES = {
  jours: 'Les premiers jours',
  obseques: 'Les obsèques',
  demarches: 'Les organismes à prévenir',
  aides: 'Les aides, la succession',
} as const;

export const GROUPES_ACTIVITE = {
  preparer: 'Avant de se lancer',
  local: 'Le local, la rue',
  demarrer: 'Démarrer',
} as const;

export interface Probleme {
  id: string;
  nom: string;
  groupe: string;
  /** `mairie`, `numero`, `college-de-secteur`, `aucun` (la réponse est la même partout), ou l'identifiant d'une compétence. */
  qui: string;
  defaut: string;
  numero?: { tel: string; dit: string; sauf?: string[] };
  aussi?: string;
  departement?: boolean;
  liens?: { texte: string; lien: string }[];
  /** Un bloc de la page de la commune, proposé une fois la commune choisie. */
  bloc?: { id: string; texte: string };
  /** Une phrase qui ne vaut que jusqu'à une date : elle disparaît ensuite. */
  jusqu_au?: { date: string; dit: string };
  mots: string[];
  sources?: string[];
}

const cache = new Map<string, Probleme[]>();
function lire(racine: string, fichier: string, cle: string): Probleme[] {
  const f = join(racine, 'contenu', fichier);
  if (!cache.has(f)) cache.set(f, (parse(readFileSync(f, 'utf8')) as Record<string, Probleme[]>)[cle]);
  return cache.get(f)!;
}
export const problemes = (racine = process.cwd()) => lire(racine, 'problemes.yaml', 'problemes');
export const etapesEmmenager = (racine = process.cwd()) => lire(racine, 'emmenager.yaml', 'etapes');
export const etapesVieillir = (racine = process.cwd()) => lire(racine, 'vieillir.yaml', 'etapes');
export const etapesHandicap = (racine = process.cwd()) => lire(racine, 'handicap.yaml', 'etapes');
export const etapesDeces = (racine = process.cwd()) => lire(racine, 'deces.yaml', 'etapes');
export const etapesActivite = (racine = process.cwd()) => lire(racine, 'activite.yaml', 'etapes');

/** Ce que `npm run valider` refuse. */
export function controlerProblemes(racine = process.cwd()): string[] {
  return [
    ...controler(racine, 'problemes.yaml', problemes(racine), GROUPES),
    ...controler(racine, 'emmenager.yaml', etapesEmmenager(racine), GROUPES_EMMENAGER),
    ...controler(racine, 'vieillir.yaml', etapesVieillir(racine), GROUPES_VIEILLIR),
    ...controler(racine, 'handicap.yaml', etapesHandicap(racine), GROUPES_HANDICAP),
    ...controler(racine, 'deces.yaml', etapesDeces(racine), GROUPES_DECES),
    ...controler(racine, 'activite.yaml', etapesActivite(racine), GROUPES_ACTIVITE),
  ];
}

function controler(racine: string, fichier: string, liste: Probleme[], groupes: Record<string, string>): string[] {
  const erreurs: string[] = [];
  const g = chargerGraphe();
  const fiches = new Set(construireReseau(g).noeuds.map((n) => n.id));
  const vus = new Set<string>();
  const dossier = join(racine, 'src', 'composants', 'commune');
  const blocs = [join(racine, 'src', 'pages', 'commune', '[code].astro'), ...readdirSync(dossier).map((f) => join(dossier, f))].map((f) => readFileSync(f, 'utf8')).join('\n');
  for (const p of liste) {
    const err = (m: string) => erreurs.push(`contenu/${fichier} → ${p.id} : ${m}`);
    if (!/^[a-z][a-z-]*$/.test(p.id ?? '')) err('identifiant invalide');
    if (vus.has(p.id)) err('identifiant en double');
    vus.add(p.id);
    if (!p.nom || !p.defaut) err('« nom » et « defaut » sont requis');
    if (!(p.groupe in groupes)) err(`groupe « ${p.groupe} » inconnu`);
    const competence = g.competences.has(p.qui);
    if (!competence && !['mairie', 'numero', 'aucun', 'college-de-secteur'].includes(p.qui)) err(`« ${p.qui} » n'est ni « mairie », ni « numero », ni « aucun », ni une compétence du réseau`);
    // Seules les compétences suivies par BANATIC ont leur ligne sur la page d'une commune.
    if (competence && !construireReseau(g).noeuds.find((n) => n.id === p.qui)?.banatic?.length) err(`la page d'une commune ne dit pas qui exerce « ${p.qui} »`);
    if ((p.qui === 'numero') !== !!p.numero) err('« numero » va avec `qui: numero`, et seulement avec lui');
    if (p.numero && !/^(?:0[\d ]+|3\d{3})( \{dep\})?$/.test(p.numero.tel)) err(`numéro « ${p.numero.tel} » illisible`);
    if (!competence && !p.sources?.length) err('au moins une source');
    for (const s of p.sources ?? []) if (!g.sources.has(s)) err(`source « ${s} » inconnue`);
    for (const l of p.liens ?? []) {
      if (l.lien.startsWith('/n/') ? !fiches.has(l.lien.slice(3)) : l.lien.startsWith('/') ? !existsSync(join(racine, 'src', 'pages', `${l.lien.slice(1)}.astro`)) : !l.lien.startsWith('https://')) err(`lien ${l.lien} sans page`);
    }
    if (p.jusqu_au && !/^\d{4}-\d{2}-\d{2}$/.test(String(p.jusqu_au.date))) err('« jusqu_au.date » s’écrit entre guillemets, AAAA-MM-JJ');
    if (p.bloc && !blocs.includes(`id="${p.bloc.id}"`) && !blocs.includes(`bloc="${p.bloc.id}"`)) err(`la page d'une commune n'a pas de bloc « ${p.bloc.id} »`);
    if (!p.mots?.length) err('au moins un mot de recherche');
    for (const m of p.mots ?? []) if (plierMot(m) !== m || /[^a-z0-9 ]/.test(m)) err(`« ${m} » s'écrit sans accents, majuscules, apostrophes ni traits d'union`);
    if (nommeUnePersonne([p.nom, p.defaut, p.aussi ?? '', p.jusqu_au?.dit ?? ''].join(' '))) err('nomme une personne');
  }
  return erreurs;
}
