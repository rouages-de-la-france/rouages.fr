/**
 * Repérer qu'un texte nomme une personne physique.
 *
 * La règle du projet tient en une phrase : le graphe décrit des fonctions, et
 * le nom d'un titulaire est une donnée d'annuaire, jamais un nœud
 * (`docs/07-risques.md`). Deux usages en découlent, et c'est pour qu'ils ne
 * divergent pas que le motif vit ici plutôt que dans l'un des deux :
 *
 *   — `scripts/valider.ts` refuse un nom écrit en dur dans `contenu/` ;
 *   — `scripts/deliberations-emettre.ts` écarte les délibérations dont l'objet
 *     nomme quelqu'un, parce que ce sont précisément celles qui statuent sur
 *     le cas d'une personne — une cession de parcelle, une aide sociale, une
 *     préemption.
 *
 * Contrôle grossier — une civilité suivie d'une majuscule — mais il attrape
 * l'écart le plus probable. Il ne prétend pas être complet : « Vente Dupont »
 * y échappe, et aucune expression régulière ne rattrapera cela. Il rend la
 * relecture obligatoire, il ne la remplace pas.
 */
import prenoms from './prenoms.json' with { type: 'json' };
export const CIVILITES =
  /(?<!\b[DYE]\.\s?)(?<!\b(?:[Ss]ans|SANS)\s)\b(?:M\.|MM\.|Mme|Mmes|Monsieur|Madame|Maître|Mlle|MME|MMES|MLLE|MONSIEUR|MADAME|MAITRE|MAÎTRE)\s+(?!(?:la|le|les|l['’]|LA|LE|LES|L['’]|Le|La|Les)\s|(?:la|le|les|LA|LE|LES)$|D['’ ]|d['’]|D?OEUVRE|D?OUVRAGE|NAGEUR|Nageur|AUTEL|Autel)[A-ZÉÈÀÂÎÔÛÇ]/;

export function nommeUnePersonne(texte: string): boolean {
  return CIVILITES.test(texte);
}

/*
 * Un particulier nommé sans civilité : « subvention à Jean Dupont », « cadeau de
 * départ à Marie DURAND ». La règle du projet exclut les particuliers cités dans
 * les délibérations ; le motif des civilités n'en attrapait qu'une partie. Celui-ci
 * cherche un prénom courant — porté par au moins cinq conseillers municipaux au
 * répertoire des élus (`prenoms.json`, `scripts/prenoms-emettre.ts`) — suivi d'un
 * mot à majuscule, sauf quand il nomme un lieu (« rue Jean Moulin », « école
 * publique Henri Matisse ») ou un mot courant (« Agence France Locale »).
 *
 * Il écarte trop plutôt que pas assez : un équipement nommé d'après quelqu'un
 * sans mot de lieu devant (« grille tarifaire Jean Moulin ») part avec. C'est le
 * sens voulu — une délibération de moins sur la page, plutôt qu'un particulier
 * nommé. Mesuré le 16 octobre 2026 sur les 6 931 intitulés publiés : 30 écartés,
 * dont une vingtaine de particuliers que le motif des civilités laissait passer.
 */

const plier = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Des prénoms qui sont aussi des mots, des lieux ou des fonctions : jamais pris pour un prénom. */
const MOTS = new Set(
  (
    'france noel maire aime mercedes marine rose pierre claire ange olive constant grace aurore prudence victoire fleur marin ' +
    'modeste juste fortune prosper franc blanche avril mai juin ville lire loire seine garonne dordogne marne sarthe vienne ' +
    'charente gironde orne jura savoie corse florence valence lorraine champagne bretagne normandie provence sologne berry ' +
    'camargue esperance paris lyon nancy toussaint espace centre gare port mont val bois perle reine prince roi printemps ete ' +
    'automne hiver soleil etoile aube ciel lune vie foi joie paix liberte amour dimanche paques pentecote urbain urbaine ' +
    'cecile mathieu lou harmonie harmony john'
  ).split(' '),
);
const PRENOMS = new Set(prenoms.p.map(plier).filter((p) => !MOTS.has(p)));

const LIEUX =
  'rue|rues|avenue|av\\.?|place|pl\\.?|[ée]cole|coll[èe]ge|lyc[ée]e|salle|espace|all[ée]e|boulevard|bd|impasse|chemin|square|stade|gymnase|' +
  'centre|parc|quai|m[ée]diath[èe]que|r[ée]sidence|groupe|maison|foyer|pont|cit[ée]|lotissement|fondation|institut|saint|sainte|st|ste|' +
  'promenade|jardin|halle|piscine|complexe|cours|esplanade|rond-point|giratoire|passage|sentier|hameau|lieu-dit|clos|domaine|mus[ée]e|' +
  'th[ée][âa]tre|cin[ée]ma|biblioth[èe]que|ehpad|cr[èe]che|prix|troph[ée]e|bourse|label|gare|port|carrefour|plateau|zac|za|zone|parking|' +
  'aire|salon|auditorium|amphith[ée][âa]tre|monument|st[èe]le|plaque|statue|buste|association|amicale|club|comit[ée]|fonds|concours|' +
  'festival|exposition|hommage(?:\\s+[àa])?|ape|apel|canot|navire|bateau|vedette|refuge|chapelle|[ée]glise|abbaye|ch[âa]teau|manoir|ferme|moulin|' +
  'lavoir|fontaine|terrain|plaine|pr[ée]|bassin|base|campus|universit[ée]|h[ôo]pital|clinique|p[ôo]le|march[ée]|v[ée]lodrome|' +
  'boulodrome|skatepark|dojo|tennis|golf|camping|lande|landes|lieu|village|quartier|[îi]le|pointe|anse|cap|bourg';
const TITRES =
  "(?:(?:du|de la|des|de|d'|d’|l'|l’|le|la|aux?|g[ée]n[ée]ral|docteur|dr|abb[ée]|pr[ée]sident|mar[ée]chal|colonel|capitaine|commandant|" +
  'lieutenant|professeur|p[èe]re|fr[èe]re|s(?:œ|oe)ur|m[èe]re|saint|sainte|chanoine|amiral|aviateur|po[èe]te|r[ée]sistant|patron)\\s+)*';
/** Juste avant le prénom : un mot de lieu, un adjectif peut-être (« école publique »), des titres (« rue du Général »). */
const AVANT = new RegExp(`(?<![a-zà-ÿ])(?:[ld][_'’]?)?(?:${LIEUX})(?:\\s+(?!(?:[àa]|aux?|par|pour|avec|chez|contre)\\s)[a-zàâçéèêëîïôûùüÿœ'’-]+)?\\s+${TITRES}$`, 'i');
/** « écoles Joliot-Curie et Jean Jaurès », « centre de loisirs « Jules Verne » » : plusieurs lieux, ou un lieu dit en plusieurs mots. */
const LIEUX_SUITE =
  "rues?|avenues?|places?|boulevards?|impasses?|routes?|voies?|cours?|parvis|squares?|ronds?[- ]points?|giratoires?|[ée]coles?|groupes?|[ée]tablissements?|coll[èe]ges?|lyc[ée]es?|" +
  "conservatoires?|m[ée]diath[èe]ques?|biblioth[èe]ques?|mus[ée]es?|centres?|foyers?|r[ée]sidences?|[îi]lots?|salles?|halles?|gymnases?|stades?|complexes?|piscines?|espaces?|p[ôo]les?|" +
  "g[îi]tes?|cr[èe]ches?|cimeti[èe]res?|sivu|esat|erea|ehpad|m\\.?j\\.?c\\.?|d[ée]nominations?|parcours|arboretum|jardins?|parcs?|amis|garderies?";
const QUALITES =
  "maternelles?|[ée]l[ée]mentaires?|primaires?|publi(?:c|cs|que|ques)|priv[ée]s?|agricoles?|communa(?:l|le|les|ux)|municipa(?:l|le|les|ux)|intercommuna(?:l|le|les|ux)|d[ée]partementa(?:l|le|les|ux)|" +
  "socia(?:l|le|les|ux)|socio-?culturels?|culturels?|associatifs?|sportifs?|(?:p[ée]ri)?scolaires?|polyvalentes?|nautiques?|hospitaliers?|pluridisciplinaires?|collectifs?|r[ée]sidentiels?|[ée]v[ée]nementielles?|" +
  "sports?|f[êe]tes?|loisirs|musique|spectacles?|football|foot|basket|rugby|sant[ée]|justice|droit|retraite|autonomie|vie|h[ée]bergement|sans|personnes|[âa]g[ée]es|civilisations|fa[ïi]ence|foncier|dite?s?|du|de|des|la|le|et";
const APRES_LIEU = new RegExp(`(?<![a-zà-ÿ])(?:[ld][_'’]?)?(?:${LIEUX_SUITE})(?:\\s+(?:${QUALITES}))*\\s*[«"“']?\\s*${TITRES}$`, 'i');
/** Une suite de lieux : rien, entre leur mot au pluriel et le prénom, ne désigne un destinataire (« à », « pour », « par »…). */
const PLURIELS = 'rues|avenues|places|boulevards|impasses|[ée]coles|coll[èe]ges|lyc[ée]es|salles|gymnases|stades|centres|groupes|squares|m[ée]diath[èe]ques|r[ée]sidences|conservatoires|ronds-points';
const SUITE = new RegExp(`(?<![a-zà-ÿ])(?:${PLURIELS})\\s(?:(?!(?:^|\\s)(?:[àa]|au|aux|par|pour|avec|contre|envers|chez|profit|entre)\\s)[^.;()]){1,90}(?:\\set|,|/|&)\\s*[«"“]?\\s*${TITRES}$`, 'i');
/** Des personnages dont le nom seul désigne une école, une salle ou une rue. */
const HOMMAGES =
  /(?<!\p{L})(?:(?:pierre et |ir[èe]ne et |fr[ée]d[ée]ric )?(?:marie|pierre|ir[èe]ne|fr[ée]d[ée]ric)[ -](?:joliot[ -])?curie|l[ée]o lagrange|paul (?:bert|[ée]luard|langevin|doumer|lafargue|valéry|c[ée]zanne)|jean (?:jaur[èe]s|moulin|mac[ée]|giono|zay|mermoz|cocteau|rostand|vilar|monnet|de la fontaine)|vincent d['’ ]indy|simone (?:veil|signoret|de beauvoir)|louise (?:michel|lab[ée])|arnaud beltrame|jules (?:verne|ferry|renard|romains|michelet|vall[èe]s|guesde)|andr[ée] malraux|jacques (?:pr[ée]vert|brel|duclos|chirac|tati|cartier)|albert (?:camus|schweitzer|einstein)|marcel (?:pagnol|cachin|paul|proust)|ambroise (?:croizat|par[ée])|victor (?:hugo|schoelcher)|louis (?:braille|pasteur|aragon|jouvet|de broglie|leprince|armand)|fran[çc]oise? (?:dolto|mitterrand|rabelais|villon|sagan)|claude (?:bernard|monet|debussy)|[ée]mile (?:zola|roux)|nelson mandela|george sand|georges (?:brassens|pompidou|clemenceau)|anne (?:frank|sylvestre)|marc bloch|boris vian|anatole france|erik satie|romain (?:rolland|gary)|germaine (?:tillion|tailleferre)|rosa (?:bonheur|parks)|l[ée]on (?:b[ée]rard|blum|jouhaux|gambetta)|lucie aubrac|raymond aubrac|henri (?:barbusse|wallon|matisse|dunant|pourrat)|edgar var[èe]se|robert (?:badinter|desnos|schuman|debr[ée]|doisneau)|valentin ha[uü]y|blaise pascal|olivier de serres|camille claudel|charles (?:de gaulle|p[ée]guy|perrault|baudelaire)|pablo (?:neruda|picasso)|maurice (?:ravel|utrillo|genevoix)|g[ée]rard philipe|martin luther king|sonia delaunay|aristide briand|hubert reeves|pauline kergomard|marie marvingt|ren[ée] (?:cassin|descartes)|gabriel (?:p[ée]ri|faur[ée])|jeanne d['’]arc|antoine de saint[- ]exup[ée]ry|jean-jacques rousseau|jean-baptiste (?:lully|cl[ée]ment|corot)|alphonse (?:daudet|de lamartine)|arthur rimbaud|guy (?:m[ôo]quet|de maupassant)|joachim du bellay|denis diderot|alice (?:guy|milliat)|adrienne bolland|maryse basti[ée]|eug[ée]nie cotton|elsa triolet|pierre mend[èe]s[ -]france|joliot[ -]curie)(?!\p{L})/giu;
const ARTICLE = /\b(?:du|des)\s+$/i;
const MOTIF =
  /(?<![\p{L}-])(\p{Lu}[\p{L}]+(?:-\p{Lu}[\p{L}]+)?)\s+((?:(?:Le|La|De|Du|Des|Van|Von|Mac|Mc|Di|Da|Dos|D’|D'|LE|LA|DE|DU|DES)\s*)?\p{Lu}[\p{L}'’-]{1,})/gu;

/** Un prénom courant, plié : l'index de recherche des délibérations ne le retient pas. */
export const estUnPrenomCourant = (mot: string) => PRENOMS.has(plier(mot));

/**
 * Une délégation ou un arrêté qui finit sur un prénom et un nom (« arrêté
 * donnant délégation de signature à Pélagie Vergeade ») : l'agent est nommé
 * même quand son prénom est trop rare pour le dictionnaire. Sur les intitulés
 * de 2025 de Mégalis, le motif ne prend que ces cas-là, une fois écartés les
 * noms de collectivités (« à Morlaix Communauté »).
 */
const DELEGATION =
  /\b(?:d[ée]l[ée]gations?|arr[êe]t[ée]s?)\b.*\s(?:à|a|au profit de)\s+\p{Lu}[\p{Ll}-]{2,}\s+(\p{Lu}[\p{L}'’-]+)\s*$/iu;
const COLLECTIVITES = /^(?:communaut[ée]|agglom[ée]ration|agglo|m[ée]tropole|habitat|[ée]nergies?|territoires?|conseil|d[ée]partement|r[ée]gion|syndicat)$/i;

/** Après un prénom, ces mots ne sont pas un nom : « PIERRE ET MARIE CURIE », « LACHAMP RAPHAEL POUR LE… ». */
const SUITES_COURANTES = /^(?:et|pour|avec|par|dans|sur|des|scolaire|travaux|social|avenir)$/i;

export function nommeUnParticulier(texte: string): boolean {
  if (CIVILITES.test(texte)) return true;
  const d = DELEGATION.exec(texte);
  if (d && !COLLECTIVITES.test(d[1])) return true;
  const sansHommages = texte.replace(HOMMAGES, (n) => '·'.repeat(n.length));
  for (const m of sansHommages.matchAll(MOTIF)) {
    const prenom = plier(m[1]);
    if (!PRENOMS.has(prenom) && !prenom.split('-').every((x) => PRENOMS.has(x))) continue;
    if (MOTS.has(plier(m[2]).split(/\s+/).pop() ?? '')) continue;
    if (SUITES_COURANTES.test(m[2])) continue;
    const debut = texte.slice(0, m.index);
    if (AVANT.test(debut) || ARTICLE.test(debut) || APRES_LIEU.test(debut) || SUITE.test(debut)) continue;
    // Un nom entre guillemets est celui d'un lieu, d'une association ou d'un spectacle.
    if (/[«"“]\s*$/.test(debut) && /^\s*[»"”]/.test(texte.slice(m.index + m[0].length))) continue;
    return true;
  }
  return false;
}

/** Ce qui remplace un nom de personne dans un texte publié. */
export const NOM_RETIRE = '[nom retiré]';

const echapper = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Le texte sans les noms de personnes qu'il porte : ceux qu'on lui donne (lus
 * par le modèle), une civilité et les mots à majuscule qui la suivent, un
 * prénom courant suivi d'un nom — sauf quand il nomme un lieu (`AVANT`). Le
 * reste du texte est gardé tel quel. Au demandeur de vérifier ensuite, par
 * `nommeUnParticulier`, qu'il ne reste rien.
 */
export function anonymiser(texte: string, noms: string[] = []): string {
  let t = texte;
  for (const nom of [...noms].map((n) => n.trim()).filter((n) => n.length >= 3).sort((a, b) => b.length - a.length)) {
    t = t.replace(new RegExp(`(?<![\\p{L}])${echapper(nom).replace(/\s+/g, '\\s+')}(?![\\p{L}])`, 'giu'), NOM_RETIRE);
  }
  t = t.replace(
    /\b(?:M\.|MM\.|Mme|Mmes|Monsieur|Madame|Maître|Mlle|MME|MMES|MLLE|MONSIEUR|MADAME|MAITRE|MAÎTRE)\s+(?:(?:Le|La|De|Du|Des|Van|Von|D’|D')\s*)?(?:\p{Lu}[\p{L}'’-]*\.?(?:\s+|(?=[,;:)]|$))){1,4}/gu,
    `${NOM_RETIRE} `,
  );
  // Une civilité restée devant un nom déjà retiré.
  t = t.replace(new RegExp(`\\b(?:M\\.|MM\\.|Mme|Mmes|Monsieur|Madame|Maître|Mlle)\\s+${echapper(NOM_RETIRE)}`, 'gi'), NOM_RETIRE);
  t = t.replace(MOTIF, (tout, prenom: string, _nom: string, decalage: number, chaine: string) => {
    const p = plier(prenom);
    if (!PRENOMS.has(p) && !p.split('-').every((x) => PRENOMS.has(x))) return tout;
    const debut = chaine.slice(0, decalage);
    if (AVANT.test(debut) || ARTICLE.test(debut)) return tout;
    return NOM_RETIRE;
  });
  return t
    .replace(new RegExp(`${echapper(NOM_RETIRE)}(?:\\s*(?:et|,)?\\s*${echapper(NOM_RETIRE)})+`, 'g'), NOM_RETIRE)
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.;:)])/g, '$1')
    .trim();
}
