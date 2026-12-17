/**
 * Les mots du visiteur, et ceux de l'administration.
 *
 * L'accueil demande « Qui ramasse mes poubelles ? », et la page de la commune
 * dit « déchets ménagers » et « ordures » : chercher « poubelle » n'y trouvait
 * rien (audit d'utilisabilité du 17 décembre 2026). Chaque entrée dit, pour un
 * mot que le visiteur tape, les mots que les pages emploient. Les recherches
 * de la page de commune et de la carte des institutions cherchent le mot tapé
 * et ses équivalents.
 *
 * Les clés et les valeurs sont écrites sans accents ni majuscules, comme la
 * recherche les compare. Une valeur doit être un mot qu'on trouve vraiment dans
 * les pages : un équivalent qui ne trouve rien n'aide personne.
 */
export const SYNONYMES: Record<string, string[]> = {
  poubelle: ['dechets', 'ordures', 'decheterie'],
  ordures: ['dechets'],
  dechets: ['ordures', 'decheterie'],
  dechetterie: ['decheterie'],
  'eau du robinet': ['eau potable'],
  egout: ['assainissement'],
  egouts: ['assainissement'],
  impot: ['taxe', 'preleve'],
  impots: ['taxe', 'preleve'],
  'impots locaux': ['taxe fonciere', 'taxe d’habitation'],
  mairie: ['maire', 'conseil municipal'],
  elu: ['conseil', 'maire', 'adjoint'],
  elus: ['conseil', 'maire', 'adjoint'],
  docteur: ['medecin', 'generaliste'],
  generaliste: ['medecin'],
  pharmacie: ['sante'],
  creche: ['petite enfance', 'tout-petits', 'jeune enfant'],
  nounou: ['assistante maternelle', 'assistantes maternelles', 'petite enfance'],
  'carte scolaire': ['ouverture et fermeture de classes', 'classes', 'classe'],
  classe: ['carte scolaire'],
  bus: ['transport', 'car'],
  car: ['transport', 'bus'],
  train: ['gare', 'sncf'],
  route: ['voirie'],
  routes: ['voirie'],
  trottoir: ['voirie'],
  'permis de construire': ['autorisation d’urbanisme', 'urbanisme', 'permis'],
  internet: ['fibre', 'mobile', 'numerique'],
  wifi: ['fibre', 'numerique'],
  telephone: ['mobile', 'antennes'],
  gendarme: ['gendarmerie', 'securite'],
  gendarmes: ['gendarmerie', 'securite'],
  policier: ['police', 'securite'],
  delinquance: ['securite'],
  pompier: ['secours', 'sdis'],
  pompiers: ['secours', 'sdis'],
  inondation: ['risque', 'crue'],
  budget: ['comptes', 'depenses'],
  argent: ['comptes', 'financeurs', 'dotations'],
  subvention: ['subventions', 'aides'],
  travaux: ['renovation', 'marches'],
  isolation: ['renovation', 'rge'],
  loyer: ['loyers'],
  vote: ['election', 'scrutin', 'votes'],
  elections: ['election', 'scrutin'],
  association: ['associations'],
  entreprise: ['entreprises'],
  emploi: ['travail', 'france travail', 'chomage'],
  chomage: ['france travail', 'demandeurs d’emploi'],
};

/** Sans accents ni majuscules, espaces réduites : la forme des clés. */
export function plierMot(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

/**
 * Les équivalents d'une recherche, déjà pliés, sans la recherche elle-même.
 * Le pluriel le plus simple suffit : « poubelles » trouve « poubelle ».
 */
export function equivalents(recherche: string): string[] {
  const q = plierMot(recherche);
  const cles = [q, q.replace(/s$/, ''), `${q}s`];
  const vus = new Set<string>();
  for (const c of cles) for (const v of SYNONYMES[c] ?? []) vus.add(plierMot(v));
  vus.delete(q);
  return [...vus];
}
