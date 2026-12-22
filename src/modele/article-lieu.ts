/**
 * Un nom de lieu après « à » ou « de », avec la contraction de son article :
 * « au Mayet-de-Montagne », « du Breuil », « aux Aix-d'Angillon », « des
 * Mureaux ».
 *
 * Un tiers des communes françaises portent un article, et la contraction est
 * ce qui distingue un texte écrit d'un texte assemblé. « La » et « L' » ne se
 * contractent pas : on va à La Rochelle, on vient de L'Aigle. Le même usage
 * vaut pour les acteurs du graphe dont le nom porte un article (« Le
 * Parlement européen »).
 */
export function aLieu(nom: string): string {
  if (nom.startsWith('Le ')) return `au ${nom.slice(3)}`;
  if (nom.startsWith('Les ')) return `aux ${nom.slice(4)}`;
  return `à ${nom}`;
}

export function deLieu(nom: string): string {
  if (nom.startsWith('Le ')) return `du ${nom.slice(3)}`;
  if (nom.startsWith('Les ')) return `des ${nom.slice(4)}`;
  return `de ${nom}`;
}

/** Un libellé de relation suivi d'un nom : « verse à » + « Le Breuil » donne « verse au Breuil ». */
export function suiviDe(libelle: string, nom: string): string {
  if (libelle.endsWith(' à')) return `${libelle.slice(0, -2)} ${aLieu(nom)}`;
  if (libelle.endsWith(' de')) return `${libelle.slice(0, -3)} ${deLieu(nom)}`;
  return `${libelle} ${nom}`;
}

/**
 * La préposition et le nom séparés, pour mettre le seul nom dans un lien :
 * « au » et « Breuil », « à » et « La Chabanne ».
 */
export function aLieuParties(nom: string): [string, string] {
  const tout = aLieu(nom);
  const i = tout.indexOf(' ');
  return [tout.slice(0, i), tout.slice(i + 1)];
}
