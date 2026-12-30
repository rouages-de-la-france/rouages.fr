/**
 * L'âge des données, dit sur l'encadré « Sources » avant même de l'ouvrir
 * (`replier-sources.ts`) : un chiffre d'il y a quatre ans ou plus, ou une
 * source que la dernière réingestion n'a pas pu relire.
 *
 * Tout se déduit : l'année, du paragraphe de source, qui la nomme ; l'échec, de
 * `public/territoires/ingestion.json`. Le repère s'en va donc seul, au
 * millésime suivant ou à la réingestion réussie. L'année de comparaison est
 * celle de la réingestion, pas celle du jour : sinon toutes les pages
 * changeraient au 1er janvier.
 */
import { derniereIngestion, jourParis, type Ingestion } from './versions.ts';

/** À partir de combien d'années un chiffre est signalé comme ancien. */
export const ANCIEN = 4;

/** L'année du chiffre dans le texte de la source (premier groupe), et ce qu'elle date. */
const ANNEES: { motif: RegExp; quoi: string }[] = [
  { motif: /recensement agricole (\d{4})/i, quoi: 'Chiffres de' },
  { motif: /Filosofi (\d{4}), carreaux/i, quoi: 'Habitants comptés en' },
  { motif: /open data des territoires .*?édition arrêtée au 31 décembre (\d{4})/i, quoi: 'Relevé de' },
  { motif: /recensement de l.INSEE.*?millésime (\d{4})/i, quoi: 'Chiffres de' },
  { motif: /éléments d.imposition .*?millésime (\d{4})/i, quoi: 'Taux de' },
  { motif: /police municipale .*?, (\d{4}), sous/i, quoi: 'Effectifs de' },
  { motif: /accessibilité potentielle localisée .*?\d{4} à (\d{4})/i, quoi: 'Chiffres de' },
  { motif: /accueil du jeune enfant .*?, (\d{4}) \(/i, quoi: 'Chiffres de' },
  { motif: /télédéclaration \(données (\d{4})\)/i, quoi: 'Chiffres de' },
  { motif: /SISPEA .*?exercice (\d{4})/i, quoi: 'Chiffres de' },
  { motif: /carte des loyers (\d{4})/i, quoi: 'Loyers de' },
  { motif: /registre parcellaire graphique (\d{4})/i, quoi: 'Cultures de' },
];

/**
 * Le début du message d'échec d'une collecte (`scripts/echecs.ts`), la source
 * qu'il touche telle que les blocs la nomment, et son nom pour le lecteur.
 */
const COLLECTES: [echec: RegExp, source: RegExp, nom: string][] = [
  [/^(GASPAR|Risques majeurs)/, /GASPAR/, 'la base des risques GASPAR'],
  [/^Logements( autorisés)?( :|$)/, /Sitadel/, 'le recensement des permis de construire (Sitadel)'],
  [/^Pollutions des sols instruites/, /ex-BASOL/, 'la liste des pollutions suivies par l’administration'],
  [/^(Géorisques|Sites et sols pollués)/, /installations classées publiée sur Géorisques/, 'la liste des installations classées'],
  [/^Zones d.activité/, /BD TOPO de l.IGN \(zones d.activité/, 'la carte des zones d’activité'],
  [/^(Zonage|Géoportail de l.urbanisme)/, /Géoportail de l.urbanisme/, 'le Géoportail de l’urbanisme'],
  [/^Documents d.urbanisme/, /SuDocUH/, 'l’enquête sur les documents d’urbanisme'],
  [/^Radon|^Potentiel radon/, /potentiel radon/i, 'la carte du radon'],
  [/^Friches/, /Cartofriches, l.inventaire/, 'l’inventaire des friches'],
  [/^Marchés publics/, /données essentielles de la commande publique/i, 'la liste des marchés publics'],
  [/^(Répertoire des élus|Conseils|Élus des)/, /répertoire national des élus/i, 'le répertoire national des élus'],
  [/^Mairies/, /Annuaire de l.administration de service-public/i, 'l’annuaire des mairies'],
  [/^Contacts des structures/, /^Coordonnées : /, 'l’annuaire des structures'],
  [/^Comptes des communes depuis/, /comptes individuels des communes/, 'les comptes des communes depuis 2000'],
  [/^Comptes des intercommunalités, départements/, /comptes individuels des (départements|régions|groupements|intercommunalités)/, 'les comptes depuis 2007'],
  [/^Comptes du département/, /comptes des collectivités publiés par l.OFGL/, 'les comptes des collectivités'],
  [/^(Comptes des CCAS|Centres d.action sociale)/, /comptes des centres d.action sociale/, 'les comptes des centres d’action sociale'],
  [/^Dotations/, /montants notifiés par la Direction générale/, 'le montant des dotations'],
  [/^Subventions d.investissement/, /dotations de soutien à l.investissement/, 'la liste des projets aidés par l’État'],
  [/^Droits de mutation/, /Recettes mensuelles publiées/, 'les droits de mutation'],
  [/^(Fiscalité|Taux d.imposition)/, /éléments d.imposition/, 'les taux d’imposition'],
  [/^Inventaire SRU/, /article 55 de la loi SRU/, 'l’inventaire du logement social'],
  [/^(Population|Séries de population)/, /recensements de l.INSEE, de 1876/, 'les recensements depuis 1876'],
  [/^Naissances et décès/, /état civil de l.INSEE/, 'les naissances et les décès'],
  [/^Pyramide des âges/, /population par sexe et âge/, 'la population par âge'],
  [/^Diplômes/, /diplômes et formation/, 'les diplômes'],
  [/^Niveau de vie/, /niveau de vie est le revenu|Filosofi(?! \d{4}, carreaux)/, 'le niveau de vie'],
  [/^Logements, activité et trajets/, /table « logements »|tables « population active »/, 'le recensement des logements et des trajets'],
  [/^(Équipements|Base des équipements)( :|$| indisponible)/, /base permanente des équipements de l.INSEE/, 'la base des équipements'],
  [/^Accès aux généralistes/, /accessibilité potentielle localisée/, 'l’accès aux médecins'],
  [/^Contrôle sanitaire de l.eau/, /contrôle sanitaire de l.eau/, 'le contrôle de l’eau du robinet'],
  [/^(Eau potable|Assainissement)/, /SISPEA/, 'les services de l’eau (SISPEA)'],
  [/^Stations d.épuration/, /stations de traitement des eaux usées/, 'les stations d’épuration'],
  [/^Déchèteries/, /annuaire des déchèteries/, 'l’annuaire des déchèteries'],
  [/^Collecte des déchets/, /SINOE \(ADEME\)/, 'la collecte des déchets (SINOE)'],
  [/^(Logements vacants|LOVAC)/, /D.après LOVAC/, 'les logements vacants'],
  [/^Ventes immobilières/, /valeurs foncières/, 'les ventes immobilières'],
  [/^Carte des loyers/, /carte des loyers/, 'la carte des loyers'],
  [/^Diagnostics de performance/, /diagnostics de performance énergétique/, 'les diagnostics énergétiques'],
  [/^Bâtiments/, /base de données nationale des bâtiments du CSTB/, 'la base des bâtiments'],
  [/^Police municipale/, /effectifs de police municipale/, 'les effectifs de police municipale'],
  [/^Délinquance enregistrée/, /délinquance enregistrée/, 'la délinquance enregistrée'],
  [/^Accidents de la route/, /accidents corporels/, 'les accidents de la route'],
  [/^France Travail/, /API Référentiel des agences/, 'les données de France Travail'],
  [/^Salariés et inscrits/, /effectifs salariés du secteur privé/, 'les emplois salariés'],
  [/^Cartes d.identité et passeports/, /balances comptables des communes, publiées par la DGFiP/, 'les mairies équipées pour les passeports'],
  [/^Cantines/, /registre national des cantines/, 'le registre des cantines'],
  [/^Open data des territoires/, /Observatoire open data des territoires/, 'l’observatoire de l’open data'],
  [/^Fibre optique/, /France Très Haut Débit/, 'le déploiement de la fibre'],
  [/^Électricité et gaz/, /Agence ORE/, 'les consommations d’électricité et de gaz'],
  [/^Production d.électricité/, /registre national des installations de production/, 'les installations électriques'],
  [/^Indices de position sociale/, /indices de position sociale/, 'les indices des écoles'],
  [/^Collège de secteur/, /carte scolaire des collèges publics|indices de position sociale des lycées/, 'le collège de secteur et les lycées'],
  [/^Effectifs scolaires/, /effectifs et le nombre de classes/, 'les effectifs des écoles'],
  [/^Recensement agricole/, /recensement agricole/, 'le recensement agricole'],
  [/^Surfaces agricoles/, /registre parcellaire graphique/, 'les parcelles agricoles'],
  [/^Élections municipales/, /résultats publiés par le ministère de l.Intérieur/, 'les élections municipales'],
  [/^Élections nationales/, /résultats définitifs publiés par le ministère/, 'les élections nationales'],
  [/^Consommation d.espaces/, /fichiers fonciers retraités par le Cerema/, 'les terres construites'],
  [/^(Fonds européens|Kohesio)/, /Kohesio/, 'les fonds européens'],
  [/^Allocataires de la CAF/, /données communales de la Caisse nationale/, 'les allocataires de la CAF'],
  [/^Accueil du jeune enfant/, /accueil du jeune enfant/, 'l’accueil des jeunes enfants'],
  [/^Défibrillateurs/, /Géo.DAE/, 'les défibrillateurs'],
  [/^Gares de voyageurs/, /SNCF Gares/, 'les gares'],
  [/^Arrêts de transport/, /arrêts du Point d.accès national/, 'les arrêts de transport'],
  [/^(Recharge|Covoiturage)/, /infrastructures de recharge/, 'les bornes de recharge et le covoiturage'],
  [/^Sites mobiles/, /liste des sites que l.Arcep/, 'les antennes mobiles'],
  [/^Couverture mobile/, /cartes de couverture théorique/, 'la couverture mobile'],
  [/^(Monuments historiques|Objets protégés)/, /base Mérimée/, 'les monuments et objets protégés'],
  [/^Lieux culturels/, /Basilic/, 'les lieux culturels'],
  [/^Lieux à voir/, /DATAtourisme/, 'les lieux à voir'],
  [/^Équipements sportifs/, /Data ES/, 'les équipements sportifs'],
  [/^Toilettes publiques/, /OpenStreetMap \(©/, 'les toilettes publiques'],
  [/^Baignade/, /saison balnéaire/, 'les eaux de baignade'],
  [/^Hébergements classés/, /hébergements touristiques classés/, 'les hébergements classés'],
  [/^Agriculture biologique|^Agence Bio/, /historique des surfaces, cheptels et opérateurs/, 'l’agriculture biologique'],
  [/^Opérateurs bio/, /professionnels engagés en bio/, 'les professionnels bio'],
  [/^(Entreprises RGE|RGE)/, /liste des entreprises RGE/, 'la liste des entreprises RGE'],
  [/^(Contrôles sanitaires|Alim)/, /Alim.confiance/, 'les contrôles d’hygiène'],
  [/^(Stations-service|Carburants)/, /prix des carburants/, 'le prix des carburants'],
  [/^Appellations/, /aires géographiques des appellations/, 'les appellations'],
  [/^Restrictions d.eau/, /VigiEau/, 'les restrictions d’eau'],
  [/^Espaces naturels/, /Inventaire national du patrimoine naturel/, 'les espaces naturels'],
  [/^Forêts/, /forêts publiques de l.Office/, 'les forêts'],
  [/^Plans climat/, /Territoires & Climat/, 'les plans climat'],
  [/^Programmes de l.ANCT/, /programmes de l.Agence nationale de la cohésion/, 'les programmes de l’État'],
  [/^(BODACC|Annonces du BODACC)/, /annonces commerciales du BODACC/, 'les annonces légales'],
  [/^(SIRENE|Établissements SIRENE)/, /base SIRENE de l.INSEE/, 'le répertoire des entreprises'],
  [/^(RNA|Associations)/, /répertoire national des associations/, 'le répertoire des associations'],
  [/^(HATVP|Représentants d.intérêts)/, /répertoire des représentants d.intérêts/, 'le répertoire des représentants d’intérêts'],
  [/^Recueils des actes/, /recueils des actes administratifs/, 'les recueils de la préfecture'],
  [/^(Secours|Interventions des secours)/, /services d.incendie et de secours de la direction/, 'les interventions des secours'],
  [/^Voirie des départements/, /critères de répartition des dotations des départements/, 'les routes départementales'],
];

export interface Repere {
  /** Sur le bouton de l'encadré. */
  court: string;
  /** Dans l'encadré, une phrase. */
  phrase: string;
}

/** Les repères d'un encadré, d'après le texte de ses paragraphes de source. */
export function reperes(sources: string, ingestion: Ingestion | null = derniereIngestion()): Repere[] {
  if (!ingestion || !sources) return [];
  const out: Repere[] = [];
  const pasRelues = COLLECTES.filter(([echec, source]) => source.test(sources) && ingestion.echecs.some((e) => echec.test(e))).map(([, , nom]) => nom);
  if (pasRelues.length) {
    out.push({
      court: 'Pas relu à la dernière mise à jour',
      phrase: `À la mise à jour du ${jourParis(ingestion.fin)}, le site n’a pas pu relire ${pasRelues.join(', ni ')}. Il montre ce qu’il avait lu avant.`,
    });
  }
  const annee = ingestion.fin.getUTCFullYear();
  for (const { motif, quoi } of ANNEES) {
    const a = Number(motif.exec(sources)?.[1]);
    if (a && annee - a >= ANCIEN) out.push({ court: `${quoi} ${a}`, phrase: `C’est le dernier relevé que le site a trouvé : la situation a pu changer depuis ${a}.` });
  }
  return out;
}

/** Une collecte en échec est-elle reliée à un bloc ? Pour la vérification. */
export const collecteReliee = (echec: string): boolean => COLLECTES.some(([e]) => e.test(echec));
