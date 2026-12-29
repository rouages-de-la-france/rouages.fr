/**
 * Qui agit vraiment dans une commune, quand le registre des transferts de
 * compétences nomme plusieurs structures.
 *
 * BANATIC dit qui a déclaré la compétence : l'intercommunalité, et chaque
 * syndicat auquel elle adhère, même pour une partie seulement de son
 * territoire. Trois sources disent commune par commune qui rend le service :
 * SISPEA pour l'eau potable et l'assainissement collectif, SINOE pour la
 * collecte des ordures ménagères. Au Mayet-de-Montagne, l'eau est à Vichy
 * Communauté et les déchets au SICTOM Sud-Allier, là où le registre nomme
 * cinq structures pour l'un et deux pour l'autre.
 */
import { parDepartement, type CentresSociaux } from './fiche-commune.ts';
import { correctionsCommunes } from './corrections-communes.ts';
import type { ServiceEau } from './service-eau.ts';

interface StructureConnue {
  siren: string;
  nom: string;
  nature: string;
  /** Les compétences qu'elle déclare, en codes BANATIC. */
  codes: string[];
}

export interface Acteur {
  nom: string;
  /** Le SIREN de la structure que la page connaît, vide si on ne l'a pas reconnue. */
  siren: string;
  /** La commune rend le service elle-même, ou c'est la mairie qui y conduit. */
  commune: boolean;
  /** Le nom à écrire quand « la commune » ne suffit pas : son centre d'action sociale. */
  libelle?: string;
}

/** Le nom à écrire pour un acteur. */
export const libelleActeur = (a: Acteur) => a.libelle ?? (a.commune ? 'la commune' : a.nom);

export interface QuiAgit {
  acteurs: Acteur[];
  /** « distribue l'eau », « ramasse les ordures ménagères ». */
  fait: string;
  /** « en régie », « par délégation à SUEZ », ou vide. */
  mode: string;
  source: string;
}

const COURANTS = new Set(
  ('de du des la le les l d et en a au aux cc ca cu cdc communaute communes commune agglomeration agglo urbaine metropole syndicat syndicats ' +
    'intercommunal intercommunale mixte vocation unique multiple si sm smf smo sivu sivom sie siea siep siaep saep smaep smep siae eau eaux potable ' +
    'adduction alimentation distribution production assainissement traitement collecte ordures menageres om dechets sictom smictom sirtom smirtom sitom ' +
    'region secteur pays ville mairie').split(' '),
);
const mots = (nom: string) =>
  new Set(
    nom.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter((m) => m && !COURANTS.has(m)),
  );
const FISCALITE_PROPRE = new Set(['CC', 'CA', 'CU', 'METRO', 'MET69', 'EPT', 'SAN']);

/**
 * La structure de la commune que désigne un service : par son SIREN, ou à
 * défaut par son nom, parmi celles qui déclarent la compétence. SISPEA garde
 * parfois le SIREN d'avant une fusion : Vichy Communauté y porte celui de
 * 2016. Les mots courants écartés, l'un des deux noms doit contenir l'autre,
 * et une seule structure répondre ; sinon le nom reste tel que publié.
 */
export function reconnaitre(siren: string, nom: string, structures: StructureConnue[], commune: string, codes: readonly string[]): Acteur {
  const s = structures.find((x) => x.siren === siren);
  if (s) return { nom: s.nom, siren: s.siren, commune: false };
  // Le SIREN d'une commune commence par 21.
  if (siren.startsWith('21')) return { nom: nom || commune, siren: '', commune: true };
  const m = mots(nom);
  const syndicat = /syndicat|\b(si|sm)[a-z]*\b|sivo?[mu]|s\.i\./i.test(nom);
  const memes = structures.filter((x) => {
    if (!x.codes.some((c) => codes.includes(c)) || (syndicat && FISCALITE_PROPRE.has(x.nature))) return false;
    const n = mots(x.nom);
    const [petit, grand] = m.size <= n.size ? [m, n] : [n, m];
    return petit.size > 0 && [...petit].every((y) => grand.has(y));
  });
  return memes.length === 1 ? { nom: memes[0].nom, siren: memes[0].siren, commune: false } : { nom, siren: '', commune: false };
}

const uniques = (l: Acteur[]) => l.filter((a, i) => l.findIndex((b) => (a.siren ? b.siren === a.siren : b.nom === a.nom)) === i);
const enMode = (gestion: string, operateur: string) =>
  /d[ée]l[ée]gation/i.test(gestion) ? (operateur ? `par délégation à ${operateur}` : 'par délégation à une entreprise') : /r[ée]gie/i.test(gestion) ? 'en régie' : '';

type DechetsDep = { annee: number; c: Record<string, [annee: number, acteurs: [siren: string, nom: string][]]> };
const dechetsDep = parDepartement<DechetsDep>('dechets-collecte');

/** Les services rendus ici, par compétence du site ; une compétence absente n'a pas de réponse. */
export function quiAgit(
  c: { code: string; nom: string; dep: string },
  structures: StructureConnue[],
  eau: ServiceEau | null,
  assainissement: { collectif: { collectivite: string; siren: string; mode: string; operateur: string }[]; exercices: Record<string, number> } | null,
  centres: CentresSociaux | null = null,
): Map<string, QuiAgit> {
  const r = new Map<string, QuiAgit>();
  const acteur = (siren: string, nom: string, codes: readonly string[]) => reconnaitre(siren, nom, structures, c.nom, codes);
  if (eau?.nom) {
    const acteurs = uniques([acteur(eau.siren, eau.nom, ['1505']), ...eau.autres.map((a) => acteur(a.siren, a.nom, ['1505']))]);
    r.set('eau-potable', {
      acteurs,
      fait: 'distribue l’eau',
      mode: acteurs.length === 1 ? enMode(eau.gestion, eau.operateur) : '',
      source: `SISPEA, exercice ${eau.exercice}`,
    });
  }
  if (assainissement && assainissement.collectif.length > 0) {
    const acteurs = uniques(assainissement.collectif.map((s) => acteur(s.siren, s.collectivite, ['1510'])));
    const [s] = assainissement.collectif;
    r.set('assainissement', {
      acteurs,
      fait: 'gère les égouts et l’épuration',
      mode: assainissement.collectif.length === 1 ? enMode(s.mode, s.operateur) : '',
      source: `SISPEA, exercice ${assainissement.exercices.AC}`,
    });
  }
  // Le centre communal d'action sociale d'abord, puis celui de l'intercommunalité :
  // les comptes publiés disent qu'ils existent, le registre seulement qu'elle a déclaré la compétence.
  if (centres) {
    const ccas = centres.centres.some((x) => x.type === 'CCAS');
    const cias = centres.centres.filter((x) => x.type === 'CIAS').map((x) => x.nom);
    r.set('aide-sociale-communale', {
      acteurs: [
        { nom: c.nom, siren: '', commune: true, libelle: ccas ? 'le centre communal d’action sociale (CCAS)' : 'la commune' },
        ...cias.map((nom) => ({ nom: `le centre intercommunal d’action sociale (${nom})`, siren: '', commune: false })),
      ],
      fait: 'accueille et aide les habitants en difficulté',
      mode: '',
      source: `les comptes publiés par ces centres, exercice ${Math.max(...centres.centres.map((x) => x.dernier))}`,
    });
  }
  const d = dechetsDep.get(c.dep)?.c[c.code];
  if (d) {
    r.set('dechets-menagers', {
      acteurs: uniques(d[1].map(([siren, nom]) => acteur(siren, nom, ['2080', '2085']))),
      fait: 'ramasse les ordures ménagères',
      mode: '',
      source: `SINOE, ADEME, enquête ${d[0]}`,
    });
  }
  // Ce que la mairie a fait corriger l'emporte : elle sait qui rend le service chez elle.
  const correction = correctionsCommunes().get(c.code);
  for (const [id, { qui }] of Object.entries(correction?.services ?? {})) {
    const s = structures.find((x) => x.siren === qui);
    if (qui !== 'commune' && !s) continue;
    r.set(id, {
      acteurs: [s ? { nom: s.nom, siren: s.siren, commune: false } : { nom: c.nom, siren: '', commune: true }],
      fait: r.get(id)?.fait ?? 'exerce cette compétence',
      mode: '',
      source: `la mairie, vérifié le ${correction!.le.split('-').reverse().join('/')}`,
    });
  }
  return r;
}
