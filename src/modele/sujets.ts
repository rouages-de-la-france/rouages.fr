/**
 * Les sujets que la recherche propose à côté des communes, assemblés au build :
 * ceux de `contenu/recherche.yaml`, puis les fiches du réseau, les sigles et les mots du glossaire.
 * `src/pages/recherche.json.ts` les publie, `src/client/recherche.ts` les lit.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import type { Sujet } from '../client/recherche-sujets.ts';
import { chargerGraphe } from './graphe.ts';
import { ancreDuMot } from './glossaire.ts';
import { etapesActivite, etapesDeces, etapesHandicap, etapesEmmenager, etapesVieillir, problemes } from './problemes.ts';
import { construireReseau } from './reseau.ts';
import { plierMot } from './synonymes.ts';

interface SujetEcrit {
  nom: string;
  mots?: string[];
  bloc?: string;
  lien?: string;
  genre?: 'simulateur';
}
interface Fichier {
  noeuds: Record<string, string[]>;
  sujets: SujetEcrit[];
}

const lireFichier = (racine: string) => parse(readFileSync(join(racine, 'contenu', 'recherche.yaml'), 'utf8')) as Fichier;

const GENRE_NOEUD = { competence: 'fiche', processus: 'demarche', acteur: 'institution' } as const;

export function sujetsDuSite(racine = process.cwd()): Sujet[] {
  const f = lireFichier(racine);
  const liste: Sujet[] = f.sujets.map((s) => [
    s.nom,
    s.genre ?? (s.lien?.startsWith('https:') ? 'officiel' : s.bloc ? 'commune' : 'page'),
    s.lien ?? '',
    s.bloc ?? '',
    (s.mots ?? []).join('|'),
  ]);
  for (const n of construireReseau().noeuds) {
    if (n.type === 'document') continue;
    const mots = [...(n.court !== n.nom ? [n.court] : []), ...(f.noeuds[n.id] ?? [])];
    liste.push([n.nom, GENRE_NOEUD[n.type], `/n/${n.id}`, n.banatic?.length ? `exerce-${n.id}` : '', mots.join('|')]);
  }
  for (const p of problemes(racine)) liste.push([p.nom, 'probleme', `/qui-appeler#${p.id}`, '', p.mots.join('|')]);
  for (const [page, etapes] of [['/j-emmenage', etapesEmmenager], ['/un-proche-vieillit', etapesVieillir], ['/un-handicap-dans-la-famille', etapesHandicap], ['/un-proche-est-decede', etapesDeces], ['/je-monte-mon-activite', etapesActivite]] as const) {
    for (const p of etapes(racine)) liste.push([p.nom, 'page', `${page}#${p.id}`, '', p.mots.join('|')]);
  }
  for (const s of chargerGraphe().sigles.values()) {
    liste.push([`${s.sigle} — ${s.developpe}`, 'sigle', `/glossaire#${s.sigle.toLowerCase()}`, '', s.sigle]);
  }
  for (const m of chargerGraphe().mots.values()) {
    liste.push([m.mot, 'mot', `/glossaire#${ancreDuMot(m)}`, '', m.formes.join('|')]);
  }
  return liste;
}

/** Ce que `npm run valider` refuse : un sujet sans réponse, un bloc ou une page qui n'existe pas. */
export function controlerSujets(racine = process.cwd()): string[] {
  const erreurs: string[] = [];
  const err = (nom: string, m: string) => erreurs.push(`recherche, « ${nom} » : ${m}`);
  let f: Fichier;
  try {
    f = lireFichier(racine);
  } catch (e) {
    return [`recherche : contenu/recherche.yaml illisible (${(e as Error).message})`];
  }
  const pageCommune = readFileSync(join(racine, 'src', 'pages', 'commune', '[code].astro'), 'utf8');
  const blocs = new Set([...pageCommune.matchAll(/^ {2}\['([a-z-]+)', '/gm)].map((m) => m[1]));
  // Deux endroits de l'onglet « En bref », qui ne sont pas des rubriques.
  for (const id of ['elus', 'mairie']) blocs.add(id);
  const g = chargerGraphe();
  const connus = new Set(construireReseau(g).noeuds.map((n) => n.id));
  const motsJustes = (nom: string, mots: string[]) => {
    const vus = new Set<string>();
    for (const m of mots) {
      if (typeof m !== 'string') err(nom, `« ${String(m)} » n'est pas un texte : le mettre entre guillemets`);
      else if (plierMot(m) !== m || /[^a-z0-9 ]/.test(m)) err(nom, `« ${m} » s'écrit sans accents, majuscules, apostrophes ni traits d'union`);
      if (vus.has(m)) err(nom, `« ${m} » en double`);
      vus.add(m);
    }
  };
  for (const [id, mots] of Object.entries(f.noeuds)) {
    if (!connus.has(id)) err(id, 'aucune fiche de ce nom dans le réseau');
    motsJustes(id, mots);
  }
  const noms = new Set<string>();
  for (const s of f.sujets) {
    if (noms.has(s.nom)) err(s.nom, 'nom en double');
    noms.add(s.nom);
    motsJustes(s.nom, s.mots ?? []);
    if (!s.bloc && !s.lien) err(s.nom, 'ni bloc ni lien : rien à montrer');
    if (s.bloc && !blocs.has(s.bloc)) err(s.nom, `la page d'une commune n'a pas de bloc « ${s.bloc} »`);
    if (!s.lien) continue;
    if (s.lien.startsWith('/')) {
      const page = join(racine, 'src', 'pages', s.lien.slice(1));
      if (![`${page}.astro`, join(page, 'index.astro')].some((p) => existsSync(p))) err(s.nom, `la page ${s.lien} n'existe pas`);
    } else if (!/^https:\/\/www\.service-public\.gouv\.fr\/particuliers\/vosdroits\/[FNR]\d+$/.test(s.lien)) {
      err(s.nom, `${s.lien} n'est ni une page du site, ni une fiche de service-public.gouv.fr`);
    }
  }
  return erreurs;
}
