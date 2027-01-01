/**
 * Les fichiers d'où viennent les chiffres, pour l'encadré « Sources et
 * méthode » de chaque bloc.
 *
 * Chaque bloc nomme déjà sa source en toutes lettres — « D'après la base
 * Mérimée du ministère de la Culture… ». Ce répertoire reconnaît ces mentions
 * et y ajoute les liens : la page du jeu de données, où l'on voit qui le
 * publie, sa licence et ses mises à jour, et, quand la collecte lit un fichier
 * fixe, le fichier lui-même. Les adresses sont celles que lisent les collectes
 * de `scripts/*-emettre.ts` : un lien qui casse ici casse d'abord l'ingestion.
 *
 * Un motif qui ne reconnaît rien ne fait pas d'erreur : l'encadré garde son
 * texte, sans liens. Les motifs ne sont essayés que sur les paragraphes de
 * source, jamais sur les réserves : une réserve qui parle de décès ou de
 * dotations n'appelle pas de lien.
 */

export interface LienSource {
  titre: string;
  url: string;
}

interface Entree {
  /** Reconnu dans le texte de l'encadré, sans tenir compte de la casse. */
  motif: RegExp;
  liens: LienSource[];
}

const dg = (id: string) => `https://www.data.gouv.fr/datasets/${id}/`;
const ofgl = (id: string) => `https://data.ofgl.fr/explore/dataset/${id}/`;
const melodi = (jeu: string, an: number) => `https://api.insee.fr/melodi/file/${jeu}/${jeu}_${an}_CSV_FR`;

const ENTREES: Entree[] = [
  // --- L'argent -------------------------------------------------------------
  {
    motif: /comptes des communes publiés par l.OFGL|comptes consolidés des communes/i,
    liens: [{ titre: 'Comptes consolidés des communes (OFGL)', url: ofgl('ofgl-base-communes-consolidee') }],
  },
  {
    motif: /comptes des collectivités publiés par l.OFGL/i,
    liens: [
      { titre: 'Comptes des départements (OFGL)', url: ofgl('ofgl-base-departements') },
      { titre: 'Comptes des régions (OFGL)', url: ofgl('ofgl-base-regions') },
      { titre: 'Comptes des intercommunalités (OFGL)', url: ofgl('ofgl-base-gfp') },
    ],
  },
  {
    motif: /centres d.action sociale publiés par l.OFGL/i,
    liens: [{ titre: 'Comptes des CCAS et CIAS (OFGL)', url: ofgl('ofgl-base-ccas-cias') }],
  },
  {
    motif: /notifiés par la Direction générale des collectivités locales|dotations? (de l.État|globale de fonctionnement)/i,
    liens: [{ titre: 'Dotations des communes (OFGL)', url: ofgl('dotations-communes') }],
  },
  {
    motif: /projets financés par les dotations de soutien à l.investissement/i,
    liens: [
      { titre: 'Projets financés par les dotations d’investissement (DGCL)', url: dg('6176785207139a929a2776fe') },
      { titre: 'Projets subventionnés par le Fonds vert', url: dg('66a215a463a9da4fb801b8cf') },
    ],
  },
  {
    motif: /indices Notaires-INSEE des prix des logements anciens/i,
    liens: [{ titre: 'Indices Notaires-INSEE des prix des logements anciens (INSEE, BDM)', url: 'https://www.insee.fr/fr/statistiques/serie/010760744' }],
  },
  {
    motif: /droits de mutation|\bDMTO\b|recettes mensuelles publiées par la direction générale des finances publiques/i,
    liens: [{ titre: 'Droits de mutation à titre onéreux (DGFiP)', url: 'https://data.economie.gouv.fr/explore/dataset/dmto_attrib/' }],
  },
  {
    motif: /fiscalité directe locale/i,
    liens: [
      {
        titre: 'Recensement des éléments d’imposition (DGFiP)',
        url: 'https://data.economie.gouv.fr/explore/dataset/impots-locaux-fichier-de-recensement-des-elements-dimposition-a-la-fiscalite-dir/',
      },
    ],
  },
  {
    motif: /données essentielles de la commande publique|marchés publics/i,
    liens: [{ titre: 'Marchés publics validés (DECP)', url: 'https://data.economie.gouv.fr/explore/dataset/decp-2022-marches-valides/' }],
  },
  {
    motif: /données essentielles des subventions/i,
    liens: [{ titre: 'Le schéma national des subventions', url: 'https://schema.data.gouv.fr/scdl/subventions/' }],
  },
  {
    motif: /délibérations versées/i,
    liens: [{ titre: 'Le schéma national des délibérations', url: 'https://schema.data.gouv.fr/scdl/deliberations/' }],
  },
  {
    motif: /BANATIC/,
    liens: [{ titre: 'BANATIC, la base nationale de l’intercommunalité', url: 'https://www.banatic.interieur.gouv.fr/' }],
  },
  {
    motif: /données communales de la Caisse nationale des allocations familiales/i,
    liens: [{ titre: 'Foyers allocataires par commune (CNAF)', url: 'https://data.caf.fr/explore/dataset/s_ben_com_f/' }],
  },

  // --- La vie démocratique ------------------------------------------------
  {
    motif: /répertoire national des élus/i,
    liens: [{ titre: 'Répertoire national des élus', url: dg('repertoire-national-des-elus-1') }],
  },
  {
    motif: /résultats publiés par le ministère de l.Intérieur/i,
    liens: [
      { titre: 'Municipales 2026, premier tour', url: dg('69b82a7de5d58cc06ad35ce0') },
      { titre: 'Municipales 2026, second tour', url: dg('69c17fed9f18c7781fd11a14') },
    ],
  },

  {
    motif: /résultats définitifs publiés par le ministère de l.Intérieur/i,
    liens: [
      { titre: 'Présidentielle 2022, premier tour', url: dg('election-presidentielle-des-10-et-24-avril-2022-resultats-definitifs-du-1er-tour') },
      { titre: 'Présidentielle 2022, second tour', url: dg('election-presidentielle-des-10-et-24-avril-2022-resultats-definitifs-du-2nd-tour') },
      { titre: 'Européennes 2024', url: dg('resultats-des-elections-europeennes-du-9-juin-2024') },
      { titre: 'Législatives 2024, premier tour', url: dg('elections-legislatives-des-30-juin-et-7-juillet-2024-resultats-definitifs-du-1er-tour') },
      { titre: 'Législatives 2024, second tour', url: dg('elections-legislatives-des-30-juin-et-7-juillet-2024-resultats-definitifs-du-2nd-tour') },
    ],
  },

  // --- Les habitants --------------------------------------------------------
  {
    motif: /recensements de l.INSEE, de 1876|séries historiques/i,
    liens: [
      { titre: 'Séries historiques de population (INSEE)', url: 'https://www.insee.fr/fr/statistiques/3698339' },
      { titre: 'Le fichier', url: 'https://www.insee.fr/fr/statistiques/fichier/3698339/base-pop-historiques-1876-2025.xlsx' },
    ],
  },
  {
    motif: /naissances et (les )?décès|état civil/i,
    liens: [
      { titre: 'Naissances par commune (INSEE)', url: melodi('DS_ETAT_CIVIL_NAIS_COMMUNES', 2025) },
      { titre: 'Décès par commune (INSEE)', url: melodi('DS_ETAT_CIVIL_DECES_COMMUNES', 2025) },
    ],
  },
  {
    motif: /par sexe et âge|âge et sexe/i,
    liens: [{ titre: 'Population par âge et sexe, recensement 2023 (INSEE)', url: melodi('DS_RP_TD_POPULATION_AGESEX_PRINC', 2023) }],
  },
  {
    motif: /table « logements »/i,
    liens: [{ titre: 'Logements, recensement 2023 (INSEE)', url: melodi('DS_RP_LOGEMENT_PRINC', 2023) }],
  },
  {
    motif: /population active|domicile-travail/i,
    liens: [
      { titre: 'Emploi et activité, recensement 2023 (INSEE)', url: melodi('DS_RP_EMPLOI_LR_PRINC', 2023) },
      { titre: 'Déplacements domicile-travail, recensement 2023 (INSEE)', url: melodi('DS_RP_NAVETTES_PRINC', 2023) },
    ],
  },
  {
    motif: /diplômes et formation/i,
    liens: [{ titre: 'Diplômes et formation, recensement 2023 (INSEE)', url: melodi('DS_RP_DIPLOMES_PRINC', 2023) }],
  },
  {
    // Le carroyage (« Filosofi 2021, carreaux de 200 mètres ») a son entrée plus bas.
    motif: /Filosofi(?! \d{4}, carreaux)|niveau de vie/i,
    liens: [{ titre: 'Revenus et pauvreté, Filosofi 2023 (INSEE)', url: melodi('DS_FILOSOFI_CC', 2023) }],
  },

  // --- Les logements et le sol -------------------------------------------
  {
    motif: /valeurs foncières/i,
    liens: [
      { titre: 'Demandes de valeurs foncières géolocalisées', url: dg('demandes-de-valeurs-foncieres-geolocalisees') },
      { titre: 'Les fichiers, année par année', url: 'https://files.data.gouv.fr/geo-dvf/latest/csv/' },
    ],
  },
  {
    motif: /carte des loyers/i,
    liens: [{ titre: 'Carte des loyers 2025 : indicateurs par commune', url: dg('693aa2feed1bf4da603faa49') }],
  },
  {
    motif: /taux de couverture d.accueil du jeune enfant/i,
    liens: [
      { titre: 'Taux de couverture par intercommunalité (CNAF)', url: 'https://data.caf.fr/explore/dataset/txcouv_pe_epci/' },
      { titre: 'Taux de couverture par commune (CNAF)', url: 'https://data.caf.fr/explore/dataset/txcouv_pe_com/' },
    ],
  },
  {
    motif: /performance énergétique/i,
    liens: [{ titre: 'Diagnostics de performance énergétique (ADEME)', url: 'https://data.ademe.fr/datasets/meg-83tjwtg8dyz4vv7h1dqe' }],
  },
  {
    motif: /Sitadel/,
    liens: [{ titre: 'Logements autorisés et commencés par commune (Sitadel)', url: dg('689c430033671e3d26466245') }],
  },
  {
    motif: /Géoportail de l.urbanisme|SuDocUH|documents? d.urbanisme/i,
    liens: [
      { titre: 'État des documents d’urbanisme par commune (SuDocUH)', url: dg('620b924d90e837a5ce0ba819') },
      { titre: 'Géoportail de l’urbanisme', url: 'https://www.geoportail-urbanisme.gouv.fr/' },
    ],
  },
  {
    motif: /artificialisation|fichiers fonciers retraités/i,
    liens: [
      { titre: 'Consommation d’espaces naturels, agricoles et forestiers', url: dg('6a01b9280dd2d45907e5fc61') },
      {
        titre: 'Le fichier',
        url: 'https://static.data.gouv.fr/resources/consommation-despaces-naturels-agricoles-et-forestiers-du-1er-janvier-2011-au-1er-janvier-2025/20260724-142909/conso-com.csv',
      },
    ],
  },
  {
    motif: /article 55 de la loi SRU|inventaire SRU/i,
    liens: [{ titre: 'Communes soumises à l’article 55 de la loi SRU', url: dg('communes-et-inventaire-sru') }],
  },

  // --- Les risques ----------------------------------------------------------
  {
    motif: /GASPAR/,
    liens: [
      { titre: 'Base GASPAR des procédures relatives aux risques', url: dg('536995eea3a729239d20486b') },
      { titre: 'Le fichier', url: 'https://files.georisques.fr/GASPAR/gaspar.zip' },
    ],
  },
  {
    motif: /radon/i,
    liens: [
      { titre: 'Potentiel radon des communes (IRSN)', url: dg('53834c53a3a72906c7ec5c4c') },
      { titre: 'Le fichier', url: 'https://static.data.gouv.fr/resources/connaitre-le-potentiel-radon-de-ma-commune/20190506-174309/radon.csv' },
    ],
  },

  // --- Vivre là -------------------------------------------------------------
  {
    // La base géolocalisée a son entrée plus bas.
    motif: /base permanente des équipements(?! géolocalisée)/i,
    liens: [
      { titre: 'Base permanente des équipements (INSEE)', url: 'https://www.insee.fr/fr/statistiques/8217527' },
      { titre: 'Le fichier', url: 'https://www.insee.fr/fr/statistiques/fichier/8217527/DS_BPE_CSV_FR.zip' },
    ],
  },
  {
    motif: /annuaire de l.administration/i,
    liens: [{ titre: 'Annuaire de l’administration', url: dg('service-public-gouv-fr-annuaire-de-ladministration-base-de-donnees-locales') }],
  },
  {
    motif: /compte 7485 des balances comptables/i,
    liens: [{ titre: 'Balances comptables des communes', url: 'https://data.economie.gouv.fr/explore/?q=balances+comptables+des+communes' }],
  },
  {
    motif: /FINESS/,
    liens: [{ titre: 'Référentiel FINESS', url: dg('referentiel-finess-t-finess') }],
  },
  {
    motif: /annuaire de l.éducation/i,
    liens: [{ titre: 'Annuaire de l’éducation', url: 'https://data.education.gouv.fr/explore/dataset/fr-en-annuaire-education/' }],
  },
  {
    motif: /accessibilité potentielle localisée/i,
    liens: [
      { titre: 'Accessibilité potentielle localisée (DREES)', url: 'https://data.drees.solidarites-sante.gouv.fr/explore/dataset/530_l-accessibilite-potentielle-localisee-apl/' },
    ],
  },
  {
    motif: /effectifs (d.élèves|scolaires)|nombre de classes/i,
    liens: [{ titre: 'Effectifs et classes des écoles', url: 'https://data.education.gouv.fr/explore/dataset/fr-en-ecoles-effectifs-nb_classes/' }],
  },
  {
    motif: /carte scolaire des collèges publics/i,
    liens: [{ titre: 'Carte scolaire des collèges publics', url: 'https://data.education.gouv.fr/explore/dataset/fr-en-carte-scolaire-colleges-publics/' }],
  },
  {
    motif: /indicateurs de valeur ajoutée des lycées/i,
    liens: [
      { titre: 'IPS des lycées', url: 'https://data.education.gouv.fr/explore/dataset/fr-en-ips-lycees-ap2023/' },
      { titre: 'Résultats des lycées, voie générale et technologique', url: 'https://data.education.gouv.fr/explore/dataset/fr-en-indicateurs-de-resultat-des-lycees-gt_v2/' },
      { titre: 'Résultats des lycées, voie professionnelle', url: 'https://data.education.gouv.fr/explore/dataset/fr-en-indicateurs-de-resultat-des-lycees-pro_v2/' },
    ],
  },
  {
    motif: /position sociale(?! des lycées)/i,
    liens: [
      { titre: 'IPS des écoles', url: 'https://data.education.gouv.fr/explore/dataset/fr-en-ips-ecoles-ap2022/' },
      { titre: 'IPS des collèges', url: 'https://data.education.gouv.fr/explore/dataset/fr-en-ips-colleges-ap2023/' },
    ],
  },
  {
    motif: /D’après OpenStreetMap/i,
    liens: [
      { titre: 'OpenStreetMap — les toilettes publiques (amenity=toilets)', url: 'https://wiki.openstreetmap.org/wiki/FR:Tag:amenity%3Dtoilets' },
      { titre: 'La licence ODbL d’OpenStreetMap', url: 'https://www.openstreetmap.org/copyright/fr' },
    ],
  },
  {
    motif: /rapportage de la saison balnéaire/i,
    liens: [{ titre: 'Données de rapportage de la saison balnéaire (ministère chargé de la santé)', url: dg('57fce28ac751df0e4079df72') }],
  },
  {
    motif: /covoiturage intermédié du Tableau de bord/i,
    liens: [
      { titre: 'Nombre de trajets réalisés en covoiturage intermédié (Tableau de bord des mobilités durables)', url: dg('69b9892671a02fb27d4bd716') },
      { titre: 'Trajets réalisés en covoiturage — Registre de preuve de covoiturage', url: dg('5e8ee97c16601da4ee24ffb7') },
    ],
  },
  {
    motif: /liste des entreprises RGE publiée/i,
    liens: [
      { titre: 'Liste des entreprises RGE (ADEME)', url: dg('62bd63b70ff1edf452b83a6b') },
      { titre: 'France Rénov’', url: 'https://france-renov.gouv.fr/' },
    ],
  },
  {
    motif: /D’après Data ES/i,
    liens: [
      { titre: 'Data ES — recensement des équipements sportifs et lieux de pratique', url: dg('6a5036faf53d94a0ff7fa58f') },
      { titre: 'Le site du recensement', url: 'https://equipements.sports.gouv.fr/' },
    ],
  },
  {
    motif: /professionnels engagés en bio publiée par l’Agence Bio/i,
    liens: [
      { titre: 'Professionnels engagés en BIO (Agence Bio)', url: dg('622f52bb6b1fe2b127f0ce64') },
      { titre: 'L’annuaire officiel des opérateurs bio', url: 'https://annuaire.agencebio.org/' },
    ],
  },
  {
    motif: /opérateurs par commune publié par l’Agence Bio/i,
    liens: [{ titre: 'Historique détaillé des surfaces, cheptels et opérateurs bio par commune (Agence Bio)', url: dg('61a6250d8660681353681fa8') }],
  },
  {
    motif: /prix des carburants publié par la DGCCRF/i,
    liens: [
      { titre: 'Prix des carburants en France — flux instantané (DGCCRF)', url: 'https://data.economie.gouv.fr/explore/dataset/prix-des-carburants-en-france-flux-instantane-v2/' },
      { titre: 'Le site public des prix des carburants', url: 'https://www.prix-carburants.gouv.fr/' },
    ],
  },
  {
    motif: /hébergements touristiques classés/i,
    liens: [
      { titre: 'Hébergements touristiques classés en France (Atout France)', url: dg('59c36c6a88ee3826d5998a35') },
      { titre: 'Le fichier, mis à jour chaque jour', url: 'https://data.classement.atout-france.fr/static/exportHebergementsClasses/hebergements_classes.csv' },
    ],
  },
  {
    motif: /valeur ajoutée des collèges/i,
    liens: [
      { titre: 'Indicateurs de valeur ajoutée des collèges (DEPP)', url: 'https://data.education.gouv.fr/explore/dataset/fr-en-indicateurs-valeur-ajoutee-colleges/' },
      { titre: 'Guide méthodologique des IVAC, session 2025 (DEPP)', url: 'https://www.education.gouv.fr/sites/default/files/document/Depp_Guide_m%C3%A9thodologique_IVAC_2025.pdf-515492.pdf' },
    ],
  },
  {
    motif: /Géo.DAE|défibrillateurs/i,
    liens: [{ titre: 'Géo’DAE, la base nationale des défibrillateurs', url: dg('61556e1e9d6adb2df86eb0fc') }],
  },
  {
    motif: /répertoire national des associations/i,
    liens: [
      { titre: 'Répertoire national des associations', url: dg('repertoire-national-des-associations') },
      { titre: 'Le fichier', url: 'https://data-pipeline-open.s3.sbg.io.cloud.ovh.net/rna/waldec.csv' },
    ],
  },
  {
    motif: /représentants d.intérêts de la HATVP|répertoire de la HATVP/i,
    liens: [
      { titre: 'Répertoire des représentants d’intérêts (HATVP)', url: 'https://www.hatvp.fr/open-data-repertoire/' },
      { titre: 'Le fichier JSON du répertoire', url: 'https://www.hatvp.fr/agora/opendata/agora_repertoire_opendata.json' },
    ],
  },
  {
    motif: /BODACC/,
    liens: [{ titre: 'Annonces commerciales du BODACC', url: 'https://bodacc-datadila.opendatasoft.com/explore/dataset/annonces-commerciales/' }],
  },
  {
    motif: /SIRENE/,
    liens: [{ titre: 'Base SIRENE des établissements', url: 'https://public.opendatasoft.com/explore/dataset/economicref-france-sirene-v3/' }],
  },

  // --- Les réseaux ----------------------------------------------------------
  {
    motif: /autorités organisatrices de la mobilité/,
    liens: [
      { titre: 'Autorités organisatrices de la mobilité (Cerema)', url: dg('5b90e9338b4c413448c4b22a') },
      { titre: 'La licence ODbL', url: 'https://opendatacommons.org/licenses/odbl/1-0/' },
    ],
  },
  {
    // L'annuaire des déchèteries a son entrée plus bas.
    motif: /(?<!déchèteries )SINOE/,
    liens: [
      { titre: 'SINOE, les communes desservies par la collecte des déchets (ADEME)', url: 'https://data.ademe.fr/datasets/communes-desservies-par-annee-donnees-publiques' },
      { titre: 'SINOE, les services de collecte (ADEME)', url: 'https://data.ademe.fr/datasets/liste-des-services-de-collecte-par-annee-donnees-publiques' },
    ],
  },
  {
    motif: /SISPEA|prix de l.eau|services d.eau/i,
    liens: [{ titre: 'SISPEA, les services d’eau et d’assainissement', url: 'https://www.services.eaufrance.fr/' }],
  },
  {
    motif: /contrôle sanitaire/i,
    liens: [{ titre: 'Résultats du contrôle sanitaire de l’eau distribuée', url: dg('resultats-du-controle-sanitaire-de-leau-distribuee-commune-par-commune') }],
  },
  {
    motif: /France Très Haut Débit|fibre optique/i,
    liens: [
      {
        titre: 'Déploiement de la fibre et fin du cuivre (ANCT)',
        url: dg('indicateur-france-tres-haut-debit-etat-des-deploiements-de-la-fibre-optique-et-decommissionnement-du-cuivre'),
      },
    ],
  },
  {
    motif: /Agence ORE/,
    liens: [
      { titre: 'Consommation d’électricité et de gaz par commune (Agence ORE)', url: 'https://opendata.agenceore.fr/datasets/consommation-annuelle-d-electricite-et-gaz-par-commune' },
    ],
  },
  {
    motif: /carroyage de l.INSEE/i,
    liens: [{ titre: 'Revenus, pauvreté et niveau de vie, données carroyées à 200 mètres (Filosofi 2021, INSEE)', url: 'https://www.insee.fr/fr/statistiques/8735162' }],
  },
  {
    motif: /équipements géolocalisée/i,
    liens: [
      { titre: 'Équipements géolocalisés 2025 (INSEE)', url: 'https://www.insee.fr/fr/statistiques/8217525' },
      { titre: 'Le fichier', url: 'https://www.insee.fr/fr/statistiques/fichier/8217525/BPE25.zip' },
    ],
  },
  {
    motif: /sites que l.Arcep collecte/i,
    liens: [{ titre: 'Les sites mobiles, trimestre par trimestre (Arcep)', url: 'https://data.arcep.fr/mobile/sites/' }],
  },
  {
    motif: /registre national des installations de production/i,
    liens: [
      {
        titre: 'Registre national des installations de production (ODRÉ)',
        url: 'https://odre.opendatasoft.com/explore/dataset/registre-national-installation-production-stockage-electricite-agrege/',
      },
    ],
  },

  // --- Le territoire --------------------------------------------------------
  {
    motif: /effectifs salariés du secteur privé/i,
    liens: [
      {
        titre: 'Établissements et effectifs salariés par commune et activité (URSSAF)',
        url: 'https://open.urssaf.fr/explore/dataset/etablissements-et-effectifs-salaries-au-niveau-commune-x-ape-last/',
      },
    ],
  },
  {
    motif: /inscrits à France Travail/i,
    liens: [
      { titre: 'Inscrits à France Travail, données communales (DARES)', url: dg('66df098924d76afbdd70938a') },
      { titre: 'Les catégories A, B, C (INSEE)', url: 'https://www.insee.fr/fr/metadonnees/definition/c2010' },
    ],
  },
  {
    motif: /ADMIN EXPRESS/,
    liens: [
      { titre: 'Admin Express COG, contours des communes (IGN)', url: dg('5808de39c751df1e0679df72') },
      { titre: 'Admin Express sur la Géoplateforme', url: 'https://data.geopf.fr/wfs/ows?service=WFS&version=2.0.0&request=GetCapabilities' },
    ],
  },
  {
    motif: /Inventaire national du patrimoine naturel/,
    liens: [
      { titre: 'Espaces naturels protégés (INPN)', url: dg('66601a40716de0ce799fc8f4') },
      { titre: 'Les couches de l’INPN sur la Géoplateforme', url: 'https://data.geopf.fr/wfs/ows?service=WFS&version=2.0.0&request=GetCapabilities' },
      { titre: 'Parcs naturels régionaux, la charte (code de l’environnement, art. L333-1)', url: 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000042017264' },
      { titre: 'Protection des biotopes (code de l’environnement, art. R411-15 à R411-17)', url: 'https://www.legifrance.gouv.fr/codes/section_lc/LEGITEXT000006074220/LEGISCTA000006188789/' },
    ],
  },
  {
    motif: /VigiEau/,
    liens: [
      { titre: 'Données sécheresse VigiEau, restrictions par commune', url: dg('662a5e2cd71b24df5e9a0827') },
      { titre: 'VigiEau, les restrictions en vigueur', url: 'https://vigieau.gouv.fr/' },
    ],
  },
  {
    motif: /Institut national de l.origine et de la qualité/i,
    liens: [
      { titre: 'Aires géographiques des AOC et AOP (INAO)', url: dg('53698ecca3a729239d203579') },
      { titre: 'Aires géographiques des IGP et IG (INAO)', url: dg('53698ec7a3a729239d20356a') },
    ],
  },
  {
    motif: /Agence nationale de la cohésion des territoires/i,
    liens: [
      { titre: 'Petites villes de demain (ANCT)', url: dg('5fc1259b703620ed60a49d97') },
      { titre: 'Action cœur de ville (ANCT)', url: dg('5acc7eddc751df5e21efdf20') },
      { titre: 'Villages d’avenir (ANCT)', url: dg('65a11234a86f08c56f0c47b0') },
      { titre: 'Territoires d’industrie (ANCT)', url: dg('5fc1472f114718d419e42f8a') },
      { titre: 'Contrats pour la réussite de la transition écologique (ANCT)', url: dg('60799532757dbdef335c00c5') },
      { titre: 'Croisement des dispositifs de l’ANCT', url: dg('617322c7c8e7b27041570e71') },
      { titre: 'Quartiers prioritaires de la politique de la ville (ANCT)', url: dg('5a561801c751df42d7fca9b6') },
    ],
  },
  {
    motif: /zonage ABC/i,
    liens: [
      { titre: 'Liste des communes selon le zonage ABC', url: dg('656715871172d08f8f680063') },
      { titre: 'Le zonage A, B, C expliqué (ministère)', url: 'https://www.ecologie.gouv.fr/politiques-publiques/zonage-b-c' },
    ],
  },
  {
    motif: /zonage de la taxe sur les logements vacants/i,
    liens: [
      { titre: 'Liste des communes selon le zonage de la taxe sur les logements vacants', url: dg('657c88da2947e13be0597058') },
      { titre: 'Majoration de la taxe d’habitation sur les résidences secondaires (CGI, art. 1407 ter)', url: 'https://www.legifrance.gouv.fr/codes/section_lc/LEGITEXT000006069577/LEGISCTA000006191695/' },
    ],
  },
  {
    motif: /zones défavorisées/i,
    liens: [
      { titre: 'Communes classées en zones défavorisées (ministère de l’Agriculture)', url: dg('5369911ea3a729239d203b94') },
      { titre: 'Loi Montagne, article 3', url: 'https://www.legifrance.gouv.fr/loda/article_lc/LEGIARTI000006847491' },
    ],
  },
  {
    motif: /Basilic/,
    liens: [{ titre: 'Base des lieux et équipements culturels (Basilic), ministère de la Culture', url: dg('61777ddaa9101d073e5506cd') }],
  },
  {
    // « Comme dans la base Mérimée » (patrimoine mondial) compare, ne cite pas.
    motif: /(?<!comme dans la )base Mérimée/i,
    liens: [
      { titre: 'Immeubles protégés au titre des monuments historiques', url: dg('5af120e5b595087cfabcde81') },
      { titre: 'Le fichier', url: 'https://ministere-culture.s3.sbg.io.cloud.ovh.net/POP/merimee.csv' },
    ],
  },
  {
    motif: /Kohesio/i,
    liens: [
      { titre: 'Kohesio, projets 2014-2020 (Commission européenne)', url: 'https://cohesiondata.ec.europa.eu/dataset/2014-2020-Kohesio-projects/557j-pmg8' },
      { titre: 'Mention légale de la Commission européenne (CC BY 4.0)', url: 'https://commission.europa.eu/legal-notice_fr' },
      { titre: 'Kohesio, la plateforme', url: 'https://kohesio.ec.europa.eu/fr/' },
    ],
  },
  {
    motif: /Annuaire de l.administration/i,
    liens: [
      { titre: 'Annuaire de l’administration, base de données locales (DILA)', url: 'https://www.data.gouv.fr/datasets/service-public-gouv-fr-annuaire-de-ladministration-base-de-donnees-locales/' },
      { titre: 'L’annuaire, interrogé par la collecte', url: 'https://api-lannuaire.service-public.fr/explore/dataset/api-lannuaire-administration/' },
    ],
  },
  {
    motif: /anciens sites industriels et activités de services/i,
    liens: [
      { titre: 'Carte des anciens sites industriels et activités de services (CASIAS)', url: dg('66602812d3819d98f09fc8f5') },
      { titre: 'Le fichier, couche des points', url: 'https://mapsref.brgm.fr/wxs/georisques/georisques_dl?service=wfs&version=2.0.0&request=getfeature&typename=etablissement_point&outputformat=csvtext' },
    ],
  },
  {
    motif: /installations classées publiée sur Géorisques/i,
    liens: [
      { titre: 'Les installations classées sur Géorisques', url: 'https://www.georisques.gouv.fr/risques/installations/donnees' },
      { titre: 'Le fichier, couche nationale', url: 'https://mapsref.brgm.fr/wxs/georisques/georisques_dl?service=wfs&version=2.0.0&request=getfeature&typename=InstallationsClassees&outputformat=csvtext' },
    ],
  },
  {
    motif: /base Palissy/i,
    liens: [
      { titre: 'Objets mobiliers protégés (base Palissy)', url: dg('615bcdd729be9185b3b0681a') },
      { titre: 'Le fichier', url: 'https://ministere-culture.s3.sbg.io.cloud.ovh.net/POP/palissy.csv' },
    ],
  },
  {
    motif: /DATAtourisme/,
    liens: [{ titre: 'DATAtourisme, les fichiers régionaux', url: dg('5b598be088ee387c0c353714') }],
  },
  {
    motif: /délinquance enregistrée|SSMSI/i,
    liens: [
      {
        titre: 'Délinquance enregistrée par commune (SSMSI)',
        url: dg('bases-statistiques-communale-departementale-et-regionale-de-la-delinquance-enregistree-par-la-police-et-la-gendarmerie-nationales'),
      },
    ],
  },
  {
    motif: /ONISR|accidents corporels/i,
    liens: [{ titre: 'Bases des accidents corporels de la circulation', url: dg('53698f4ca3a729239d2036df') }],
  },
  {
    motif: /infrastructures de recharge/i,
    liens: [{ titre: 'Base nationale des infrastructures de recharge (IRVE)', url: dg('5448d3e0c751df01f85d0572') }],
  },
  {
    motif: /lieux de covoiturage/i,
    liens: [{ titre: 'Base nationale des lieux de covoiturage', url: dg('5d6eaffc8b4c417cdc452ac3') }],
  },
  {
    motif: /SNCF Gares/,
    liens: [
      { titre: 'Gares de voyageurs (SNCF)', url: 'https://ressources.data.sncf.com/explore/dataset/gares-de-voyageurs/' },
      { titre: 'Fréquentation des gares (SNCF)', url: 'https://ressources.data.sncf.com/explore/dataset/frequentation-gares/' },
    ],
  },
  {
    motif: /recensement agricole|Agreste/i,
    liens: [
      {
        titre: 'Recensement agricole 2020, surface par commune (Agreste)',
        url: 'https://agreste.agriculture.gouv.fr/agreste-web/download/publication/publie/RA2020_1013/RA2020_1013_SAU_Communes.zip',
      },
    ],
  },

  // --- Relevé du 31 décembre 2026 : les blocs qui citaient leur source sans lien
  {
    motif: /comptes individuels des communes/i,
    liens: [{ titre: 'Comptes individuels des communes, année par année (DGFiP)', url: 'https://data.economie.gouv.fr/explore/?q=comptes+individuels+des+communes' }],
  },
  {
    motif: /comptes individuels des groupements/i,
    liens: [{ titre: 'Comptes individuels des groupements à fiscalité propre, année par année (DGFiP)', url: 'https://data.economie.gouv.fr/explore/?q=comptes+individuels+des+groupements' }],
  },
  {
    motif: /comptes individuels des départements/i,
    liens: [{ titre: 'Comptes individuels des départements, année par année (DGFiP)', url: 'https://data.economie.gouv.fr/explore/?q=comptes+individuels+des+departements' }],
  },
  {
    motif: /comptes individuels des régions/i,
    liens: [{ titre: 'Comptes individuels des régions, année par année (DGFiP)', url: 'https://data.economie.gouv.fr/explore/?q=comptes+individuels+des+regions' }],
  },
  {
    motif: /comptes des intercommunalités publiés par l.OFGL/i,
    liens: [{ titre: 'Comptes des intercommunalités (OFGL)', url: ofgl('ofgl-base-gfp') }],
  },
  {
    motif: /dotations des départements publiés par la DGCL/i,
    liens: [{ titre: 'Dotations des départements (OFGL)', url: ofgl('dotations-departements') }],
  },
  {
    motif: /services d.incendie et de secours de la direction générale/i,
    liens: [{ titre: 'Interventions des services d’incendie et de secours', url: dg('interventions-realisees-par-les-services-d-incendie-et-de-secours') }],
  },
  {
    motif: /effectifs de police municipale/i,
    liens: [{ titre: 'Police municipale, effectifs par commune', url: dg('police-municipale-effectifs-par-commune') }],
  },
  {
    motif: /déclarations que la HATVP publie/i,
    liens: [
      { titre: 'Les déclarations en données ouvertes (HATVP)', url: 'https://www.hatvp.fr/open-data/' },
      { titre: 'La liste des déclarations', url: 'https://www.hatvp.fr/livraison/opendata/liste.csv' },
    ],
  },
  {
    motif: /Observatoire open data des territoires/i,
    liens: [{ titre: 'Observatoire open data des territoires, édition 2022 (OpenDataFrance)', url: dg('63db8d9c1d2a80d301eb3891') }],
  },
  {
    motif: /Marché du travail de France Travail/i,
    liens: [
      { titre: 'API Référentiel des agences (France Travail)', url: 'https://francetravail.io/data/api/referentiel-agences' },
      { titre: 'API Marché du travail (France Travail)', url: 'https://francetravail.io/data/api/marche-travail' },
    ],
  },
  {
    motif: /forêts publiques de l.Office national des forêts/i,
    liens: [
      { titre: 'Forêts publiques (Office national des forêts)', url: dg('6491b09a3dbe0ea1e23311b1') },
      { titre: 'Le taux de boisement communal sur la Géoplateforme (IGN)', url: 'https://data.geopf.fr/wfs/ows?service=WFS&version=2.0.0&request=GetCapabilities' },
    ],
  },
  {
    motif: /registre parcellaire graphique/i,
    liens: [{ titre: 'Registre parcellaire graphique (IGN)', url: 'https://cartes.gouv.fr/rechercher-une-donnee/dataset/IGNF_RPG' }],
  },
  {
    motif: /publiée par le Cerema avec la consommation d.espaces/i,
    liens: [{ titre: 'Consommation d’espaces naturels, agricoles et forestiers', url: dg('6a01b9280dd2d45907e5fc61') }],
  },
  {
    motif: /BD TOPO/,
    liens: [{ titre: 'BD TOPO (IGN)', url: 'https://cartes.gouv.fr/rechercher-une-donnee/dataset/IGNF_BD-TOPO' }],
  },
  {
    motif: /Cartofriches/,
    liens: [
      { titre: 'Sites référencés dans Cartofriches (Cerema)', url: dg('61892a26c94e39bde1dbf7ac') },
      { titre: 'Cartofriches, la carte', url: 'https://cartofriches.cerema.fr/' },
    ],
  },
  {
    motif: /LOVAC/,
    liens: [{ titre: 'Logements vacants du parc privé, LOVAC en version ouverte', url: dg('61816c6e23197bb34835228e') }],
  },
  {
    motif: /base (de données )?nationale des bâtiments/i,
    liens: [{ titre: 'Base de données nationale des bâtiments (CSTB)', url: dg('base-de-donnees-nationale-des-batiments') }],
  },
  {
    motif: /ex-BASOL/,
    liens: [{ titre: 'Information de l’administration sur une pollution suspectée ou avérée, ex-BASOL (BRGM)', url: dg('666028129ef292c03b9fc8f5') }],
  },
  {
    motif: /couverture théorique 4G/i,
    liens: [{ titre: 'Cartes de couverture théorique, trimestre par trimestre (Arcep)', url: 'https://data.arcep.fr/mobile/couvertures_theoriques/' }],
  },
  {
    motif: /annuaire des déchèteries SINOE/i,
    liens: [{ titre: 'SINOE, annuaire des déchèteries (ADEME)', url: 'https://data.ademe.fr/datasets/sinoe-(r)-annuaire-des-decheteries-dma' }],
  },
  {
    motif: /registre national des cantines/i,
    liens: [
      { titre: 'Registre national des cantines', url: dg('6482def590d4cf8cea3aa33e') },
      { titre: 'Résultats des campagnes de télédéclaration', url: dg('6482ed2ee3f9ec5215b41828') },
    ],
  },
  {
    motif: /Alim.confiance/i,
    liens: [{ titre: 'Résultats des contrôles sanitaires, Alim’confiance', url: dg('5593aab9c751df35d8a453ba') }],
  },
  {
    motif: /stations de traitement des eaux usées du Sandre/i,
    liens: [{ titre: 'Systèmes de traitement des eaux usées (Sandre)', url: dg('6663269f7683aed116fd0fbc') }],
  },
  {
    motif: /arrêts du Point d.accès national/i,
    liens: [
      { titre: 'Arrêts de transport en France (Point d’accès national)', url: dg('651d2ece3af956b8dd0d7648') },
      { titre: 'Les horaires de chaque réseau', url: 'https://transport.data.gouv.fr/' },
    ],
  },
  {
    motif: /Territoires & Climat/,
    liens: [
      { titre: 'Plans climat, démarches de la version 2 du registre (ADEME)', url: 'https://data.ademe.fr/datasets/pcaet-(v2)-demarches-partie-1-entete' },
      { titre: 'Plans climat, démarches de la version 1 (ADEME)', url: 'https://data.ademe.fr/datasets/pcaet-demarches-partie-1-entete' },
    ],
  },
  {
    motif: /périmètres de l.\s?INPN/i,
    liens: [{ titre: 'Espaces naturels protégés (INPN)', url: dg('66601a40716de0ce799fc8f4') }],
  },
  {
    motif: /liste de l.\s?UNESCO/i,
    liens: [{ titre: 'Liste du patrimoine mondial (UNESCO)', url: 'https://data.unesco.org/explore/dataset/whc001/' }],
  },
  {
    motif: /populations légales de l.\s?INSEE/i,
    liens: [{ titre: 'Les résultats des recensements de la population (INSEE)', url: 'https://www.insee.fr/fr/information/2008354' }],
  },
  {
    motif: /découpage administratif publié par Etalab/i,
    liens: [{ titre: 'Découpage administratif, communes', url: 'https://geo.api.gouv.fr/decoupage-administratif/communes' }],
  },
  {
    motif: /API Recherche d.entreprises/i,
    liens: [{ titre: 'API Recherche d’entreprises', url: 'https://www.data.gouv.fr/dataservices/api-recherche-dentreprises' }],
  },
  {
    motif: /jeux de délibérations publiés au schéma/i,
    liens: [{ titre: 'Le schéma national des délibérations', url: 'https://schema.data.gouv.fr/scdl/deliberations/' }],
  },
  // Les séries de `scripts/indices-emettre.ts`, une par territoire et par secteur.
  ...(
    [
      ['en France métropolitaine', [['secteur libre', '010600351'], ['secteur social', '010600358']]],
      ['en Guadeloupe', [['secteur libre', '010600354'], ['secteur social', '010600361']]],
      ['en Martinique', [['secteur libre', '010600355'], ['secteur social', '010600362']]],
      ['en Guyane', [['tous secteurs', '010600370']]],
      ['à La Réunion', [['secteur libre', '010600357'], ['secteur social', '010600364']]],
    ] as [string, [string, string][]][]
  ).map(([ou, series]) => ({
    motif: new RegExp(`indice des loyers de l.INSEE ${ou}`),
    liens: series.map(([secteur, id]) => ({ titre: `Indice des loyers ${ou}, ${secteur} (INSEE)`, url: `https://www.insee.fr/fr/statistiques/serie/${id}` })),
  })),
];

/** Les liens des sources que nomme un texte, sans doublon, dans l'ordre du répertoire. */
export function liensDesSources(texte: string): LienSource[] {
  const vus = new Set<string>();
  const out: LienSource[] = [];
  for (const e of ENTREES) {
    if (!e.motif.test(texte)) continue;
    for (const l of e.liens) {
      if (vus.has(l.url)) continue;
      vus.add(l.url);
      out.push(l);
    }
  }
  return out;
}

/** Toutes les adresses, pour les vérifier. */
export function toutesLesAdresses(): string[] {
  return [...new Set(ENTREES.flatMap((e) => e.liens.map((l) => l.url)))];
}

/** Les adresses de chaque source, groupées : la fiche d'un jeu et son fichier vont ensemble. */
export function sourcesEtLiens(): string[][] {
  return ENTREES.map((e) => e.liens.map((l) => l.url));
}
