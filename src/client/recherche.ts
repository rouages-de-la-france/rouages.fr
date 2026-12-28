/**
 * La recherche du site, dans un seul champ : une commune, une
 * intercommunalité, un département, une région — ou un sujet. « Cantine »
 * mène à la rubrique de la page de la commune, « passeport » à la fiche
 * officielle, « permis de construire » à la démarche.
 *
 * Quand la commune est connue — on est sur sa page, ou le visiteur l'a
 * choisie, et son navigateur la garde —, un sujet mène droit à la réponse
 * locale. Sinon, au choix de la commune, puis à la réponse.
 *
 * Rien de ce qui est tapé ne quitte le navigateur : l'index des communes, les
 * territoires et les sujets sont trois fichiers, chargés entiers.
 */
import { aLieu } from '../modele/article-lieu.ts';
import type { TableSynonymes } from '../modele/synonymes.ts';
import type { TerritoireAutre } from '../pages/territoires-autres.json.ts';
import { memorisee } from './memoire.ts';
import { chargerIndex, classerAvecRang, normaliser, type CommuneBreve } from './recherche-commune.ts';
import { sujetsPour, type GenreSujet, type Sujet, type SujetTrouve } from './recherche-sujets.ts';

export interface Proposition {
  lien: string;
  nom: string;
  detail: string;
  genre: string;
  /** Un sujet, et non un territoire : la mesure compte qu'on en a suivi un, sans dire lequel. */
  sujet?: boolean;
  /** La commune, quand c'en est une. */
  commune?: CommuneBreve;
}

export interface CommuneConnue {
  code: string;
  nom: string;
}

/** La commune de la page où l'on est, sinon celle que le visiteur a choisie. */
export function communeConnue(): CommuneConnue | null {
  const ici = /^\/commune\/([0-9AB]{5})(?:\/|\.html|$)/.exec(location.pathname)?.[1];
  const nom = document.querySelector<HTMLElement>('[data-commune-page]')?.dataset.communePage;
  if (ici && nom) return { code: ici, nom };
  const m = memorisee();
  return m ? { code: m.code, nom: m.nom } : null;
}

const lus = new Map<string, Promise<unknown>>();
/** Un fichier, une fois ; un échec n'est pas retenu, la frappe suivante réessaie. */
function lire<T>(url: string): Promise<T> {
  if (!lus.has(url)) {
    const p = fetch(url).then((r) => {
      if (!r.ok) throw new Error(`${url} : ${r.status}`);
      return r.json() as Promise<T>;
    });
    p.catch(() => lus.delete(url));
    lus.set(url, p);
  }
  return lus.get(url) as Promise<T>;
}
type FichierSujets = { synonymes: TableSynonymes; sujets: Sujet[] };
const chargerAutres = () => lire<TerritoireAutre[]>('/territoires-autres.json');
const chargerSujets = () => lire<FichierSujets>('/recherche.json');

/** Charge d'avance ce qu'une frappe demandera. */
export function preparerRecherche(): void {
  void Promise.allSettled([chargerIndex(), chargerAutres(), chargerSujets()]);
}

const GENRE_TERRITOIRE = { region: 'Région', departement: 'Département', interco: 'Intercommunalité' } as const;
const GENRE_SUJET: Record<GenreSujet, string> = {
  commune: 'Dans la commune',
  fiche: 'Compétence',
  demarche: 'Démarche',
  simulateur: 'Simulateur',
  page: 'Page',
  probleme: 'Qui appeler',
  officiel: 'Service-Public',
  institution: 'Institution',
  sigle: 'Sigle',
  mot: 'Définition',
};

function versSujet({ sujet: [nom, genre, lien, bloc] }: SujetTrouve, c: CommuneConnue | null): Proposition[] {
  const p = (l: string, detail: string, g = GENRE_SUJET[genre]): Proposition => ({ lien: l, nom, detail, genre: g, sujet: true });
  const local = bloc && c ? p(`/commune/${c.code}#${bloc}`, `la réponse ${aLieu(c.nom)}`, 'Dans la commune') : null;
  const general =
    genre === 'officiel' ? p(lien, 'la fiche officielle, sur service-public.gouv.fr')
    : genre === 'sigle' || genre === 'mot' ? p(lien, 'dans le glossaire')
    : lien ? p(lien, genre === 'fiche' ? 'qui décide, partout en France' : genre === 'demarche' ? 'étape par étape' : '')
    : null;
  if (local) return general && genre === 'fiche' ? [local, general] : [local];
  if (general) return [general];
  return [p(`/chez-moi?sujet=${bloc}`, 'choisissez d’abord votre commune')];
}

export const versCommune = (c: CommuneBreve, ancre = ''): Proposition => ({
  lien: `/commune/${c.code}${ancre}`,
  nom: c.nom,
  // Le département en toutes lettres : c'est lui qui départage les homonymes, une commune sur dix en ayant un.
  detail: `${c.depNom} · ${c.cp} · ${c.population.toLocaleString('fr-FR')} hab.`,
  genre: 'Commune',
  commune: c,
});

const MAX = 8;

/** Les communes et les territoires au-dessus, sans les sujets. */
function classerTerritoires(index: CommuneBreve[], autres: TerritoireAutre[], requete: string) {
  const q = normaliser(requete);
  const communes = classerAvecRang(index, requete);
  const exacts: Proposition[] = [];
  const partiels: { p: Proposition; rang: number; pop: number }[] = [];
  for (const [echelon, nom, lien, detail, pop] of autres) {
    const n = normaliser(nom);
    // « 03 » désigne l'Allier : un code de département se tape aussi.
    const code = echelon === 'departement' && detail.endsWith(` · ${requete.trim().toUpperCase()}`);
    const p = { lien, nom, detail: echelon === 'interco' && pop ? `${detail} · ${pop.toLocaleString('fr-FR')} hab.` : detail, genre: GENRE_TERRITOIRE[echelon] };
    if (n === q || code) exacts.push(p);
    else if (n.startsWith(q)) partiels.push({ p, rang: 0, pop });
    else if (n.split(' ').some((mot) => mot.startsWith(q))) partiels.push({ p, rang: 1, pop });
  }
  partiels.sort((a, b) => a.rang - b.rang || b.pop - a.pop || a.p.nom.localeCompare(b.p.nom, 'fr'));
  return {
    exacts,
    partiels: partiels.map((x) => x.p),
    nommees: communes.filter((x) => x.rang === 0).map((x) => x.c),
    commencent: communes.filter((x) => x.rang === 1 || x.rang === 2).map((x) => x.c),
    // Le mot en tête d'un mot du nom (« Lembron »), pas au milieu (« Versailles » pour « rsa »).
    contiennent: communes.filter((x) => x.rang === 3 && normaliser(x.c.nom).split(' ').some((m, i, t) => t.slice(i).join(' ').startsWith(q))).map((x) => x.c),
    dedans: communes.filter((x) => x.rang === 3).map((x) => x.c),
  };
}

/**
 * L'ordre des propositions, isolé du chargement pour être vérifiable
 * (`scripts/verifier-recherche.ts`) : le sujet nommé en entier, le territoire
 * nommé en entier, les communes qui commencent ainsi, les sujets approchants.
 */
export function composer(
  requete: string,
  donnees: { index: CommuneBreve[]; autres: TerritoireAutre[]; sujets: Sujet[]; synonymes: TableSynonymes },
  commune: CommuneConnue | null,
): Proposition[] {
  if (normaliser(requete).length < 2) return [];
  const t = classerTerritoires(donnees.index, donnees.autres, requete);
  const chiffres = /^\s*\d+\s*$/.test(requete);
  const s = chiffres ? [] : sujetsPour(donnees.sujets, requete, donnees.synonymes);
  const de = (force: string) => s.filter((x) => x.force === force);
  const vus = new Set<string>();
  const uniques = (l: Proposition[]) => l.filter((p) => !vus.has(p.lien) && vus.add(p.lien));
  const exacts = uniques(de('exact').slice(0, 4).flatMap((x) => versSujet(x, commune))).slice(0, 5);
  const nommes = uniques([...t.exacts, ...t.nommees.map((c) => versCommune(c))]);
  const partiels = uniques(de('partiel').slice(0, 5).flatMap((x) => versSujet(x, commune).slice(0, 1)));
  const debut = [...exacts, ...nommes.slice(0, exacts.length ? 3 : 6)];
  const reserve = Math.min(partiels.length, 3);
  const commencent = uniques(t.commencent.map((c) => versCommune(c))).slice(0, Math.max(MAX - debut.length - reserve, 1));
  const suite = uniques([...t.partiels.slice(0, 5), ...t.contiennent.map((c) => versCommune(c))]);
  // Un nom de lieu avant un sujet deviné, sauf si aucun lieu ne commence ainsi.
  const liste = [...debut, ...commencent, ...partiels, ...suite];
  if (liste.length === 0) liste.push(...uniques(de('approchant').slice(0, 5).flatMap((x) => versSujet(x, commune).slice(0, 1))));
  if (liste.length === 0) liste.push(...uniques(t.dedans.map((c) => versCommune(c))));
  return liste.slice(0, MAX);
}

export async function proposer(requete: string): Promise<Proposition[]> {
  if (normaliser(requete).length < 2) return [];
  // L'index des communes est le seul indispensable : les deux autres enrichissent la liste.
  const [index, autres, f] = await Promise.all([
    chargerIndex(),
    chargerAutres().catch(() => []),
    chargerSujets().catch((): FichierSujets => ({ synonymes: {}, sujets: [] })),
  ]);
  return composer(requete, { index, autres, sujets: f.sujets, synonymes: f.synonymes }, communeConnue());
}

/** Le nom du sujet qui a ce bloc, pour « Choisissez votre commune : les cantines ». */
export async function nomDuBloc(bloc: string): Promise<string | null> {
  const f = await chargerSujets().catch(() => null);
  return f?.sujets.find((s) => s[3] === bloc)?.[0] ?? null;
}
