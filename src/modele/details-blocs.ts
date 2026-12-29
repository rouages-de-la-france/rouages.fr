/**
 * Ce que cache chaque bloc replié de la page d'une commune, dit en quelques
 * mots sur son bouton : « Voir les 3 cantines » plutôt que « Voir le détail ».
 *
 * `quoi` doit rester vrai dans toutes les communes : il nomme ce que le bloc
 * contient toujours, pas ce qu'on y trouve au Mayet-de-Montagne.
 *
 * `compte` donne le nom au pluriel des éléments de la liste. Le nombre n'est
 * écrit que si la phrase restée visible le donne aussi comme total, et qu'il
 * est celui des lignes de la liste : une liste coupée aux quinze premières, sur quarante,
 * n'annonce donc aucun nombre.
 *
 * `autres` compte les lignes cachées d'une liste dont les premières se voient.
 *
 * Un bloc absent d'ici dit « Voir le détail ».
 */
export type DetailDeBloc = { quoi: string; compte?: string; autres?: string };

export const DETAILS_BLOCS: Record<string, DetailDeBloc> = {
  election: { quoi: 'le détail du scrutin' },
  votes: { quoi: 'les voix, scrutin par scrutin' },
  'qui-exerce': { quoi: 'toutes les structures', autres: 'structures' },
  competences: { quoi: 'toutes les compétences', autres: 'compétences' },
  financeurs: { quoi: 'qui verse quoi' },
  comptes: { quoi: 'les recettes et les dépenses' },
  dotations: { quoi: 'le détail des dotations' },
  investissement: { quoi: 'la liste des projets' },
  caf: { quoi: 'les allocations, une par une' },
  prefecture: { quoi: 'la liste des actes' },
  marches: { quoi: 'qui achète pour la commune' },
  subventions: { quoi: 'la liste des subventions' },
  europe: { quoi: 'la liste des projets' },
  habitants: { quoi: 'les âges' },
  niveaux: { quoi: 'l’emploi et les diplômes' },
  travail: { quoi: 'l’emploi par secteur' },
  'france-travail': { quoi: 'les embauches et les offres' },
  entreprises: { quoi: 'les secteurs et les annonces' },
  'zones-activite': { quoi: 'la liste des zones', compte: 'zones' },
  representants: { quoi: 'toute la liste' },
  associations: { quoi: 'les associations par domaine' },
  terres: { quoi: 'les cultures' },
  bio: { quoi: 'les opérateurs certifiés' },
  zonages: { quoi: 'tous les programmes et zonages' },
  logements: { quoi: 'les logements et leurs prix' },
  batiments: { quoi: 'l’âge du bâti et les logements' },
  vacance: { quoi: 'la vacance, année par année' },
  'aides-locales': { quoi: 'la liste des aides' },
  rge: { quoi: 'la liste des entreprises', compte: 'entreprises' },
  urbanisme: { quoi: 'le document d’urbanisme' },
  risques: { quoi: 'les risques recensés' },
  installations: { quoi: 'la liste des installations', compte: 'installations' },
  'sols-pollues': { quoi: 'la liste des sites' },
  friches: { quoi: 'la liste des friches', compte: 'friches' },
  secheresse: { quoi: 'les restrictions, année par année' },
  baignade: { quoi: 'toute la liste' },
  nature: { quoi: 'la liste des espaces naturels' },
  forets: { quoi: 'la liste des forêts', compte: 'forêts' },
  production: { quoi: 'la production par filière' },
  culture: { quoi: 'la liste des lieux' },
  monuments: { quoi: 'la liste des monuments et des objets' },
  'a-voir': { quoi: 'toute la liste' },
  hebergements: { quoi: 'la liste des hébergements', compte: 'hébergements' },
  equipements: { quoi: 'les équipements par domaine' },
  services: { quoi: 'tous les services' },
  sante: { quoi: 'l’évolution et les distances' },
  'petite-enfance': { quoi: 'les modes d’accueil' },
  ecoles: { quoi: 'les résultats au brevet' },
  'college-lycee': { quoi: 'les résultats au bac' },
  cantines: { quoi: 'la liste des cantines', compte: 'cantines' },
  alimentation: { quoi: 'la liste des contrôles', compte: 'contrôles' },
  reseaux: { quoi: 'les autres réseaux' },
  mobile: { quoi: 'les opérateurs et la couverture' },
  sport: { quoi: 'la liste des installations', compte: 'installations' },
  toilettes: { quoi: 'la carte et la liste' },
  securite: { quoi: 'les faits enregistrés' },
  gares: { quoi: 'la liste des gares', compte: 'gares' },
  transports: { quoi: 'les réseaux et les arrêts' },
  carburants: { quoi: 'les prix, station par station' },
  ailleurs: { quoi: 'la liste des sites' },
  journal: { quoi: 'les derniers faits' },
};

/**
 * Les mêmes, sur la page d'une intercommunalité, d'un département, d'une
 * région ou d'un syndicat : quelques rubriques y portent le même identifiant
 * qu'à la commune sans contenir la même chose.
 */
const DETAILS_ECHELONS: Record<string, DetailDeBloc> = {
  ...DETAILS_BLOCS,
  comptes: { quoi: 'les recettes et les dépenses' },
  percu: { quoi: 'le détail, année par année' },
  marches: { quoi: 'la liste des marchés' },
  protections: { quoi: 'la comparaison et les noms' },
  portee: { quoi: 'la comparaison' },
  secours: { quoi: 'les chiffres des secours' },
  elus: { quoi: 'tous les élus' },
  intercommunalites: { quoi: 'toutes les intercommunalités', autres: 'intercommunalités' },
  communes: { quoi: 'toutes les communes', autres: 'communes' },
};

const nombre = (n: number) => n.toLocaleString('fr-FR');

/** Le texte du bouton. `visible` : la phrase laissée hors du repli ; `listees`, `cachees` : les lignes comptées. */
export function libelleDuDetail(id: string, visible: string, listees: number, cachees: number, table = DETAILS_BLOCS): string {
  const d = table[id];
  if (!d) return 'Voir le détail';
  if (d.autres && cachees > 1) return `Voir les ${nombre(cachees)} autres ${d.autres}`;
  // Le total est le premier nombre de la phrase, ou celui qui précède le nom
  // compté (« 6 équipements, dans 2 installations »). Un autre nombre égal par
  // hasard ne vaut pas : Vichy a 22 hébergements, dont 20 hôtels, et 20 listés.
  if (d.compte && listees > 1) {
    const dits = [...visible.matchAll(/(\d+(?:\s\d{3})*)(?![\d,])\s*(\p{L}*)/gu)].map((m) => ({ n: Number(m[1].replace(/\D/g, '')), nom: m[2] }));
    if (dits.some(({ n, nom }, rang) => n === listees && (rang === 0 || nom === d.compte))) return `Voir les ${nombre(listees)} ${d.compte}`;
  }
  return `Voir ${d.quoi}`;
}

export const detailDesEchelons = (id: string, visible: string, listees: number, cachees: number) =>
  libelleDuDetail(id, visible, listees, cachees, DETAILS_ECHELONS);
