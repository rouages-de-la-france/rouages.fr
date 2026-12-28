/**
 * Qui exerce une compétence sur un territoire donné.
 *
 * Cette fonction est le cœur éditorial du site, et elle vit ici — hors du
 * client — parce que deux rendus la consultent désormais : le panneau
 * interactif de la carte, et la page statique de chaque commune. Si chacun
 * gardait sa copie, ils finiraient par se contredire, et la page indexée par
 * les moteurs dirait autre chose que le panneau. Une même question doit
 * recevoir une même réponse, quel que soit le chemin par lequel on arrive.
 *
 * Sept états, dans un ordre qui n'est pas négociable. Deux passent avant le
 * registre, parce qu'une source ou la loi répond mieux que lui : les secours,
 * que rend un service d'incendie et de secours même quand une communauté en
 * déclare le financement, et la mobilité, dont le Cerema publie l'autorité
 * organisatrice commune par commune. Ensuite :
 *
 * 1. le registre nomme une structure — et si la compétence peut n'avoir été
 *    transférée qu'en partie, la réponse est « la commune ou cette structure » ;
 * 2. sinon, la loi transfère la compétence de plein droit à une catégorie
 *    d'intercommunalité — 54 % seulement des intercommunalités à fiscalité
 *    propre déclarent le développement économique que la loi leur impose
 *    pourtant à toutes depuis 2017, et conclure « la commune » du silence du
 *    registre y était faux une fois sur deux ;
 * 3. sinon, la loi désigne un échelon à défaut — la région pour la mobilité ;
 * 4. sinon, le registre est-il assez renseigné dans ce département pour qu'on
 *    puisse conclure de son silence ? Dans la Sarthe, 15 % des communes ont un
 *    exerçant identifié pour la concession électrique contre 94 % en France :
 *    y répondre « la commune » serait faux avec aplomb ;
 * 5. alors seulement, la commune.
 */

export interface StructureExercante {
  siren: string;
  nom: string;
  /** Code de nature juridique : CC, CU, SIVU, PETR… */
  nature: string;
  natureLibelle: string;
}

export type Verdict =
  | { etat: 'transferee'; structures: StructureExercante[] }
  /** Déclarée au registre, qui ne dit pas quelle part : la commune ou la structure. */
  | { etat: 'partagee'; structures: StructureExercante[]; texte: string }
  /** L'autorité organisatrice de la mobilité, commune par commune, d'après le Cerema. */
  | { etat: 'selon-source'; structures: StructureExercante[]; source: string }
  /** Le service d'incendie et de secours ; les structures en déclarent le plus souvent le financement. */
  | { etat: 'secours'; qui: string; structures: StructureExercante[] }
  /** La loi opère le transfert, que le registre l'ait enregistré ou non. */
  | { etat: 'transferee-par-loi'; structures: StructureExercante[] }
  /** Personne ne s'en est saisi localement : la loi nomme qui prend le relais. */
  | { etat: 'a-defaut'; echelon: 'region' | 'departement' | 'etat'; qui: string }
  | { etat: 'communale' }
  | { etat: 'non-renseigne'; couvertureDep: number; couvertureNationale: number };

/** Une compétence que le registre déclare transférée sans dire pour quelle part. */
export interface TransfertPartiel {
  texte: string;
  /** Les natures d'intercommunalité auxquelles la loi la donne entière. */
  sauf: string[];
}

/** `dep/XX-mobilite.json` : l'autorité organisatrice de la mobilité de chaque commune. */
export interface MobiliteDep {
  maj: string;
  /** L'année de la liste du Cerema. */
  annee: number;
  /** SIREN, nom, forme juridique. */
  a: [string, string, string][];
  /** Commune -> rang dans `a`. */
  c: Record<string, number>;
}

/** `/qui-agit/XX.json` : qui rend le service, en rangs dans la table des textes `t`. */
export interface QuiAgitDep {
  t: string[];
  c: Record<string, Record<string, [qui: number[], fait: number, mode: number, source: number]>>;
}

/** Qui rend le service dans la commune, d'après une source plus précise que le registre. */
export interface ServiceRendu {
  /** Prêt à lire : « la commune », ou le nom de la structure. */
  acteurs: string[];
  /** « distribue l’eau », « ramasse les ordures ménagères ». */
  fait: string;
  mode: string;
  source: string;
}

export function serviceRendu(d: QuiAgitDep | null | undefined, commune: string, competence: string): ServiceRendu | null {
  const x = d?.c[commune]?.[competence];
  if (!d || !x) return null;
  return { acteurs: x[0].map((i) => d.t[i]), fait: d.t[x[1]], mode: d.t[x[2]], source: d.t[x[3]] };
}

/** Ce qu'il faut savoir du territoire pour trancher, et rien de plus. */
export interface ContexteVerdict {
  /** Le code INSEE de la commune et son département. */
  commune: string;
  dep: string;
  competence: string;
  /** Quand la compétence peut n'avoir été transférée qu'en partie. */
  partiel?: TransfertPartiel;
  /** Les autorités de la mobilité du département, quand on les a. */
  mobilite?: MobiliteDep | null;
  /** Les structures qui exercent cette compétence d'après le registre. */
  exercants: StructureExercante[];
  /** Toutes les structures dont la commune dépend, pour la règle de la loi. */
  structures: StructureExercante[];
  /** Natures d'intercommunalité auxquelles la loi transfère de plein droit. */
  obligatoirePour: string[];
  /** Échelon désigné par la loi à défaut d'exercice local. */
  aDefaut?: 'region' | 'departement' | 'etat';
  /** Nom de la région de la commune, pour pouvoir la nommer. */
  region?: string;
  /** Nom du département, même raison. */
  departement?: string;
  /** Part des communes du département ayant un exerçant identifié. */
  couvertureDep: number;
  /** La même part, au niveau national. */
  couvertureNationale: number;
}

/**
 * Le seuil au-delà duquel le silence du registre devient interprétable.
 *
 * Un département qui couvre moins de la moitié de la moyenne nationale est
 * probablement mal renseigné, pas dépourvu. Et la comparaison n'a de sens que
 * si la moyenne nationale est elle-même significative — d'où la seconde
 * condition. Le cimetière, couvert à 5 % en France parce que la loi impose à
 * chaque commune d'en avoir un, ne déclenche donc jamais ce cas : son silence
 * veut bien dire « la commune ».
 */
const COUVERTURE_SIGNIFICATIVE = 0.5;
const DECROCHAGE = 0.5;

/**
 * La Métropole du Grand Paris n'a pas les compétences des autres métropoles
 * (article L. 5219-1 du CGCT) : la voirie n'y est pas.
 */
const GRAND_PARIS = '200054781';

/**
 * Qui envoie les pompiers : la brigade de Paris dans la capitale et la petite
 * couronne (article R. 1321-19 du code de la défense), le bataillon de
 * marins-pompiers à Marseille (article L. 2513-3 du CGCT), le service
 * d'incendie et de secours du territoire partout ailleurs.
 */
export function pompiers(commune: string, dep: string): string {
  if (['75', '92', '93', '94'].includes(dep)) return 'la Brigade de sapeurs-pompiers de Paris';
  if (commune === '13055') return 'le Bataillon de marins-pompiers de Marseille';
  return 'le service d’incendie et de secours du département';
}

export function verdictDe(c: ContexteVerdict): Verdict {
  if (c.competence === 'secours-incendie') {
    return { etat: 'secours', qui: pompiers(c.commune, c.dep), structures: c.exercants };
  }

  if (c.competence === 'organisation-mobilite' && c.mobilite) {
    const a = c.mobilite.a[c.mobilite.c[c.commune]];
    // La région répond à défaut d'autorité locale : c'est l'état suivant, qui la nomme.
    if (a && a[2] === 'Région' && c.aDefaut === 'region') return { etat: 'a-defaut', echelon: 'region', qui: c.region ?? a[1] };
    if (a) {
      const [siren, nom, nature] = a;
      const connue = c.structures.find((s) => s.siren === siren);
      return {
        etat: 'selon-source',
        structures: [connue ?? { siren, nom, nature, natureLibelle: nature }],
        source: `liste des autorités organisatrices de la mobilité du Cerema, ${c.mobilite.annee}`,
      };
    }
  }

  if (c.exercants.length > 0) {
    const entiere = c.exercants.some((s) => c.partiel?.sauf.includes(s.nature) && s.siren !== GRAND_PARIS);
    return c.partiel && !entiere
      ? { etat: 'partagee', structures: c.exercants, texte: c.partiel.texte }
      : { etat: 'transferee', structures: c.exercants };
  }

  if (c.obligatoirePour.length > 0) {
    const tenues = c.structures.filter((s) => c.obligatoirePour.includes(s.nature));
    if (tenues.length > 0) return { etat: 'transferee-par-loi', structures: tenues };
  }

  if (c.aDefaut) {
    const qui =
      c.aDefaut === 'region'
        ? (c.region ?? 'la région')
        : c.aDefaut === 'departement'
          ? (c.departement ?? 'le département')
          : "l'État";
    return { etat: 'a-defaut', echelon: c.aDefaut, qui };
  }

  if (
    c.couvertureNationale >= COUVERTURE_SIGNIFICATIVE &&
    c.couvertureDep < c.couvertureNationale * DECROCHAGE
  ) {
    return {
      etat: 'non-renseigne',
      couvertureDep: c.couvertureDep,
      couvertureNationale: c.couvertureNationale,
    };
  }
  return { etat: 'communale' };
}

/**
 * Le verdict en une phrase.
 *
 * Le panneau rend chaque état avec ses nuances ; un signalement d'erreur ou une
 * page statique ont besoin d'une seule ligne. Le compilateur exige de cette
 * fonction qu'elle traite les cinq états, ce qui interdit à un nouvel état
 * d'apparaître sans qu'on décide comment il se dit.
 */
export function resumerVerdict(v: Verdict): string {
  switch (v.etat) {
    case 'transferee':
      return v.structures.map((s) => `${s.nom} (${s.natureLibelle})`).join(' · ');
    case 'transferee-par-loi':
      return (
        v.structures.map((s) => `${s.nom} (${s.natureLibelle})`).join(' · ') +
        ' — transfert prévu de plein droit par la loi'
      );
    case 'partagee':
      return `la commune ou ${v.structures.map((s) => `${s.nom} (${s.natureLibelle})`).join(' · ')} — le registre ne dit pas pour quelle part`;
    case 'selon-source':
      return v.structures.map((s) => `${s.nom} (${s.natureLibelle})`).join(' · ');
    case 'secours':
      return v.qui;
    case 'a-defaut':
      return `${v.qui} — la loi l'y oblige à défaut`;
    case 'communale':
      return 'la commune (aucun transfert enregistré)';
    case 'non-renseigne':
      return (
        `non renseigné ici — ${Math.round(v.couvertureDep * 100)} % des communes du ` +
        `département ont un exerçant identifié, contre ` +
        `${Math.round(v.couvertureNationale * 100)} % en France`
      );
  }
}

/**
 * D'où sort la réponse.
 *
 * Écrire « d'après BANATIC » sous une réponse que le registre ne contient pas
 * serait une fausse citation — c'est le cas des transferts de plein droit et
 * des compétences exercées à défaut.
 */
export function origineVerdict(v: Verdict, maj: string): string {
  switch (v.etat) {
    case 'transferee':
      return `transferts déclarés à BANATIC, mise à jour ${maj}`;
    case 'partagee':
      return `transferts déclarés à BANATIC, mise à jour ${maj}, qui ne disent pas quelle part a été transférée`;
    case 'selon-source':
      return v.source;
    case 'secours':
      return 'la loi (articles L. 1424-1 et L. 2513-3 du CGCT, R. 1321-19 du code de la défense)';
    case 'transferee-par-loi':
      return `la loi, qui opère le transfert de plein droit ; BANATIC (${maj}) ne l'enregistre pas`;
    case 'a-defaut':
      return `la loi, qui désigne cet échelon à défaut d'exercice local ; BANATIC (${maj}) est muet`;
    case 'communale':
      return `absence de transfert déclaré à BANATIC, mise à jour ${maj}`;
    case 'non-renseigne':
      return `BANATIC (${maj}), incomplet pour ce département`;
  }
}
