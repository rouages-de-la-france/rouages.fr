# Conventions de travail sur Rouages.fr

## Le nom du projet : Rouages.fr, ou Rouages de la France

Le projet s'appelle **Rouages.fr** ou **Rouages de la France**, jamais
« Rouages » tout court (décision du 26 décembre 2026). Le mot seul est trop
vague : l'éditeur a d'autres projets sous ce nom — rouages.net en est un, et
ce n'est pas celui-ci —, et ni un lecteur, ni un correspondant, ni une
recherche ne sait duquel on parle.

La règle vaut pour tout ce qui s'écrit : les pages, les nouveautés, la
documentation, les messages de commit et les PR, et les réponses envoyées à
qui nous écrit. « Rouages Pro » est le nom d'un service et reste tel quel ;
les identifiants techniques (`ROUAGES_…`, les noms de fichiers et de
branches) ne changent pas. Un texte ancien qui dit « Rouages » seul se
corrige quand on y touche.

## La commune de référence : Le Mayet-de-Montagne

Code INSEE **03165**, code postal **03250**, Allier.

C'est elle qu'il faut prendre pour tous les exemples, captures et tests
manuels. La raison n'est pas esthétique : le mainteneur connaît cette commune,
donc il y repère une erreur d'un coup d'œil, ce qu'aucune vérification
automatique ne remplace.

Attention à l'homonyme : **Mayet** (Sarthe, 72191) est une autre commune. Les
deux figurent volontairement dans `scripts/verifier-recherche.ts`, qui fixe le
fait que la correspondance exacte doit passer avant le nom le plus long — c'est
un test de tri, pas un exemple.

Quelques repères utiles au Mayet-de-Montagne : CA Vichy Communauté pour la
mobilité et le développement économique, école primaire Yves Duteil (une classe
de moins à la rentrée 2021), commune non soumise à l'article 55 de la loi SRU.

## Commandes

```
npm run valider              structure, références, règles éditoriales
npm run verifier-recherche   le classement des communes homonymes
npm run verifier-journal     la fenêtre et les plafonds du journal
npm run comparer-reingestion  ce qu'une réingestion a changé, jeu par jeu, contre HEAD (repris dans sa PR)
npm run verifier-comparaison  les alertes de cette comparaison : baisses, fichiers vidés ou supprimés
npm run verifier-refus       le motif d'une source qui refuse (maintenance, message d'une API), l'édition de Sitadel à lire, le repère d'âge des blocs (`src/modele/fraicheur.ts`), le téléphone lu dans un avis de marché
npm run verifier-rattachement  les annonces du BODACC rattachées à la bonne commune
npm run verifier-retraits    une opposition : annonce retirée, sous le nom commercial seul, ou anonyme
npm run verifier-diffusion   le statut de diffusion des entrepreneurs, relu à l'INSEE
npm run verifier-marches     les fichiers des marchés, identiques quel que soit l'ordre de lecture
npm run verifier-communes-temoins  qui agit et qui appeler au Mayet-de-Montagne, à Paris, Lyon et Marseille
npm run verifier-presence    aucune donnée n'a disparu depuis donnees/inventaire.json (`-- --accepter` pour l'admettre)
npm run verifier-liens       une adresse venue d'un registre ne devient un lien qu'en http(s)
npm run verifier-ressources  une ressource data.gouv.fr se trouve par son titre, puis par son adresse
npm run verifier-geo         la projection Lambert 93 et les lecteurs GML et Shapefile
npm run verifier-particuliers  les particuliers nommés dans l'objet d'une délibération
npm run verifier-recueils    la lecture des recueils d'actes ne garde que ce qui est dans le fascicule
npm run lire-recueils -- --plafond 2   lit les recueils d'actes nouveaux (payant, accès à l'API d'Anthropic)
npm run verifier-deliberations-lues  la lecture des délibérations en PDF : contrôle par Tesseract, aucun nom
npx tsx scripts/deliberations-decouvrir.ts --dep 42 --sortie /tmp/42.jsonl  les communes qui publient leurs délibérations en PDF, à déclarer après relecture
npx tsx scripts/deliberations-lues-emettre.ts --liens  reteste les liens morts des communes, sans rien lire ni payer
npm run verifier-themes      les délibérations rangées sous la bonne compétence
npm run verifier-horaires    la lecture des horaires GTFS et le choix de la semaine de classe
npm run verifier-autorisations  l'orienteur des autorisations d'urbanisme, contre les fiches de service-public.fr
npm run relecture-autorisations  réécrit la fiche de relecture du praticien (docs/09-…)
npm run verifier-parcelle    le test d'appartenance de la lecture du PLU, sans réseau
npm run relecture-parcelle   réécrit la fiche de relecture de la parcelle (docs/11-…), en lisant le Géoportail
npm run verifier-types       les types, fichiers .astro compris — `tsc` seul ne les voit pas
npm run verifier-accessibilite  axe-core sur quarante-quatre pages du build, en clair, en sombre et à 390 px
npm run verifier-securite    sur le build : script-src 'self', aucun script en ligne ni ressource d'un autre site
npm run verifier-sources     sur le build : chaque encadré « Sources » qui dit « d’après… » porte un lien
npx tsx scripts/mesure-copier.ts  recopie le script d'Umami dans public/ct.js (à relire)
npm run build                valide puis génère (le build refuse un contenu invalide)
npm run relire               les fiches encore à vérifier contre leur source
npm run veille               l'état des sources surveillées
npm run territoires -- --cache   réingère tout en réutilisant les gros fichiers
npx tsx scripts/contacts-emettre.ts  téléphone, horaires et site des intercommunalités, départements et régions ; ceux des syndicats, déclarés à BANATIC et confrontés à leurs avis de marché (BOAMP)
npx tsx scripts/eau-emettre.ts   le service d'eau de chaque commune et son prix (SISPEA)
npx tsx scripts/secondaire-emettre.ts  le collège de secteur de chaque commune, rue par rue quand elle est partagée, l’IPS et les résultats au bac des lycées, les plus proches
npx tsx scripts/titres-emettre.ts  les mairies équipées pour les cartes d'identité et les passeports, les plus proches de chaque commune (dotation pour les titres sécurisés, DGFiP)
npx tsx scripts/dechets-collecte-emettre.ts  qui ramasse les ordures dans chaque commune (SINOE, ADEME)
npx tsx scripts/mobilite-emettre.ts  qui organise les transports de chaque commune (liste des AOM, Cerema)
npx tsx scripts/comptes-emettre.ts  les comptes seuls (communes, départements, régions)
npx tsx scripts/comptes-longs-emettre.ts  les comptes des communes depuis 2000 (DGFiP, budget principal)
npx tsx scripts/comptes-longs-echelons-emettre.ts  intercommunalités, départements, régions depuis 2007-2008 (DGFiP)
npx tsx scripts/depense-fonction-emettre.ts  la dépense publique par fonction (INSEE) ; l'édition est à changer chaque année
npx tsx scripts/budget-actions-emettre.ts  le dépensé de l'État par action depuis 2010 (lois de règlement)
npx tsx scripts/blasons-emettre.ts  les blasons des communes, départements et régions (ANCT, Wikidata, Wikimedia Commons)
npx tsx scripts/zonage-emettre.ts  la part de chaque commune par usage du PLU (Géoportail de l’urbanisme)
docker compose up -d runner      le runner auto-hébergé, dans Docker (PC du mainteneur)
docker compose run --rm ingestion  l'ingestion à la main dans Docker, puis le contrôle de la CI
docker compose run --rm sonde    ce que la connexion de la machine joint
```

`npm run territoires` dure une quarantaine de minutes et touche plus de trente
sources — dont quatre-vingt-seize collectes facultatives, isolées : celle qui échoue laisse en
place les fichiers de l'ingestion précédente plutôt que de tout emporter. Ce qui
reste fatal, ce sont les référentiels dont dépend la structure du réseau,
BANATIC et le découpage.

Les sources lourdes : le répertoire national des associations (1,2 Go), les
séries communales Sitadel (400 Mo, demandés année par année), trois années de ventes immobilières DVF
(300 Mo), les résultats des élections nationales (240 Mo), trois tables du
recensement (230 Mo), le référentiel FINESS (244 Mo), les objets protégés de la base
Palissy (365 Mo), les bornes de recharge électrique (160 Mo) et l'historique
des restrictions d'eau de VigiEau (590 Mo, 12 Go lus en flux) et les espaces
naturels de l'INPN et les contours des communes d'Admin Express, lus sur la
Géoplateforme par pages (350 et 420 Mo, mis en cache pour la journée), et les
fichiers d'horaires GTFS de tous les réseaux (plus de 0,8 Go, Île-de-France
Mobilités seule 160 Mo, gardés dans `.cache/gtfs/`), et les cartes de
couverture 4G de l'Arcep (1,1 Go en 7z, recalculées seulement quand un
nouveau trimestre paraît), avec le carroyage Filosofi de l'INSEE (92 Mo,
2,3 millions de carreaux de 200 m) et la base des équipements géolocalisée
(143 Mo, 1,5 Go lus en flux, pour la position des services du quotidien), et la base
nationale des bâtiments du CSTB (40 Go pour la France, un fichier par département,
effacé dès qu'il est lu ; recalculée seulement à un nouveau millésime). `--cache` les
réutilise, et sans lui il faut compter le téléchargement en plus.

La réingestion complète se lance aussi en intégration continue : workflow
« Réingestion des territoires » (onglet Actions, à la main). Il tourne sur le
runner auto-hébergé de Rouages.fr seul, qui joint les sources sans tunnel et
garde le cache des gros fichiers six jours (`ROUAGES_CACHE_JOURS`), refait le
contrôle de la CI et ouvre une PR avec les fichiers réécrits et la liste des
collectes en échec. C'est la voie à préférer pour tout rafraîchir. Les
machines de GitHub ne le portent plus depuis le 17 décembre 2026 : la
réingestion y dépassait les six heures qu'elles accordent. Si le runner est
éteint, le job l'attend : voir `docs/08-runner-auto-heberge.md`.

Les quatre workflows qui ouvrent une PR (réingestion, marchés, recueils,
délibérations) passent par `scripts/ouvrir-pr.sh`. Le script assigne la PR à la variable du
dépôt `ROUAGES_RELECTEUR`, ou à défaut à qui a lancé le workflow, et lui en
demande la relecture. Puis il lance `ci.yml` sur la branche : une PR ouverte par
`github-actions[bot]` met la CI en attente d'approbation, alors qu'un lancement
par le workflow part seul.

Les recueils des actes administratifs des préfectures se lisent avec un modèle
de langue, dans le workflow « Lecture des recueils d'actes » (onglet Actions, à
la main, avec un plafond en dollars). L'accès à l'API se fait par fédération
d'identité, sans clé stockée : un compte de service limité à un espace de
travail dédié, une règle qui n'accepte que le jeton OIDC de ce dépôt sur
`main`, et les variables du dépôt `ANTHROPIC_FEDERATION_RULE_ID` et
`ANTHROPIC_ORGANIZATION_ID` (le secret `ANTHROPIC_API_KEY` reste un repli). La
variable `RAA_MODELE` choisit le modèle (`claude-opus-5-5` par défaut).
Chaque fascicule lu est gardé dans `donnees/raa/<département>/` avec son coût,
n'est jamais relu, et arrive par PR ; l'ingestion n'en fait que l'émission,
gratuite. Une clé d'API Anthropic ne peut pas être un secret réseau de
l'environnement de développement : l'essai se fait par le workflow. Ajouter
une préfecture, c'est ajouter sa page d'entrée à `PREFECTURES` dans
`src/modele/prefectures.ts`, puis vérifier ce que `--lister` en trouve. Le mode
`essai` du workflow relit les fascicules déjà lus avec un autre modèle et
compare.

Les délibérations que les communes publient en PDF, souvent scannées, se
lisent de la même façon : workflow « Lecture des délibérations », qui lit chaque
document avec le modèle (`DELIB_MODELE`, `claude-sonnet-5-5` par défaut) et
avec Tesseract, installé dans le job, qui sert au contrôle et n'est jamais
écrit. Le résultat va dans `donnees/deliberations/<commune>/`, sans aucun nom
de personne. Un site dont le `robots.txt` refuse les robots, ou ceux
d'intelligence artificielle, n'est pas lu : la page le dit et invite la
commune à nous écrire — sauf si la commune est déclarée avec `malgreRobots`
(le motif, la date), voir ci-dessous. Un PDF qu'un humain a récupéré lui-même
se verse dans `donnees/deliberations/<commune>/a-lire/` avec un fichier
`<nom>.pdf.url` qui donne son adresse d'origine. Ajouter une commune, c'est ajouter ses pages à
`COMMUNES` dans `scripts/deliberations-lues-emettre.ts`. Les communes trouvées par
`scripts/deliberations-decouvrir.ts` se déclarent, après relecture, dans
`scripts/deliberations-communes.json`. Un PDF qui contient son propre texte est
contrôlé par ce texte plutôt que par Tesseract. Tesseract s'installe
ici par `apt-get install tesseract-ocr tesseract-ocr-fra`.

La lecture peut aussi se faire dans une session de Claude Code, sans l'API :
`--lire --session` dépose chaque document nouveau et sa lecture par Tesseract
dans `.cache/lecture-session/<commune>/`, avec la consigne (`CONSIGNE.md`) ; la
session écrit `<id>.reponse.json` à côté de chaque PDF, et la même commande,
relancée, passe ces réponses par les mêmes contrôles et range le document
(`modele: "session"`, `cout: 0`).

Chaque collecte de `scripts/*-emettre.ts` se lance aussi seule — `npx tsx
scripts/dvf-emettre.ts` — et réécrit ses fichiers `dep/XX-<jeu>.json`. Depuis
ici, le tunnel coupe parfois un gros téléchargement sans erreur : le
téléchargeur autonome compare à la longueur annoncée, mais un fichier de
l'INSEE servi compressé n'en annonce pas. En cas de doute, `curl -C -` dans
`.cache/`, puis `unzip -t`.

## Ce qu'une mairie fait corriger

Une mairie écrit par `/corriger-ma-commune` : la page compose un courriel, rien
n'est enregistré. La correction vérifiée — l'adresse officielle de l'expéditeur,
le site de la commune, une délibération — entre dans
`contenu/corrections-communes.yaml`, qui dit comment. Elle cesse de s'appliquer
quand la source change, et `npm run valider` demande alors de la retirer.

## Les nouveautés

Un changement que le lecteur voit — une donnée qui arrive, une page qui
change, une erreur corrigée — s'annonce dans `contenu/nouveautes.yaml`, dans
la PR qui le fait : la page `/nouveautes` et son flux Atom `/nouveautes.xml`
en sont tirés. Pas l'outillage. L'`id` d'une entrée ne change plus une fois
publiée : c'est lui qui dit à un lecteur de flux ce qu'il a déjà vu, et
`npm run valider` refuse qu'un id de `main` disparaisse du fichier — attention
en résolvant un conflit, quatre entrées s'y sont déjà perdues. La date
est celle de la mise en ligne ; une donnée qui n'arrive qu'à la réingestion
suivante s'annonce quand elle est en ligne, pas avant.

## Ce que l'environnement de développement ne joint pas

`www.data.gouv.fr` ne répond que par intermittence — les grosses réponses font
tomber le tunnel au bout de sept secondes. Ce qui marche :

- `tabular-api.data.gouv.fr` pour lire une ressource par pages de cent ;
- `https://www.data.gouv.fr/api/2/datasets/search/?q=…` pour chercher, la
  réponse étant plus légère que celle de l'API v1 ;
- les portails Opendatasoft : `data.economie.gouv.fr`, `data.education.gouv.fr`,
  `data.ofgl.fr`, `data.drees.solidarites-sante.gouv.fr`,
  `api-lannuaire.service-public.fr`.

Légifrance refuse les requêtes automatisées depuis cet environnement (403) : on
vérifie un article par recherche web, jamais de mémoire. Un identifiant
`LEGIARTI` écrit de tête a déjà été faux une fois.

Géorisques et le service de téléchargement du BRGM (`mapsref.brgm.fr`)
refusent cet environnement **et les machines de GitHub** : « Request
Rejected », connexions coupées. Ils répondent depuis l'hébergement français
(constaté le 8 octobre 2026). `scripts/georisques-emettre.ts` ne produit donc
ses fichiers que lancé de là ; partout ailleurs il échoue et laisse les
précédents en place.
Le service cartographique de Géorisques (`www.georisques.gouv.fr/services`)
répond en revanche à cet environnement depuis le 3 décembre 2026 : les
pollutions instruites (ex-BASOL) s'y lisent, par `scripts/ssp-instructions-emettre.ts`.

Les API de France Travail (`francetravail.io`) demandent un compte gratuit :
`FRANCETRAVAIL_IDENTIFIANT` et `FRANCETRAVAIL_SECRET`, dans GitHub Actions et
dans le `.env` de l'ingestion locale ; sans eux, `scripts/francetravail-emettre.ts`
renonce. Le jeton se demande en client credentials, et Node ne passe par le
mandataire de l'environnement qu'avec `NODE_USE_ENV_PROXY=1`. L'API Marché du
travail refuse l'échelon de la commune : elle sert l'intercommunalité.

L'API de Kohesio (`kohesio.ec.europa.eu/api`) refuse les adresses des
hébergeurs : la sortie directe d'ici (curl comme Node, 403 d'un répartiteur
AWS) **et les machines de GitHub** (réingestion du 9 octobre 2026). Elle
répond par le mandataire de l'environnement : lancer
`scripts/europe-emettre.ts` avec `NODE_USE_ENV_PROXY=1`, puis committer les
`dep/XX-europe21.json`. La période 2014-2020, lue sur cohesiondata, passe
partout.

**`npm run veille` ment depuis ici, et il écrit ce mensonge dans un fichier
suivi.** Les sources lourdes décrochent à 6,5 secondes — trois essais sur le
répertoire national des élus ont donné exactement 6,53 s, ce qui est le tunnel
et non la source ; le même jour, l'inventaire SRU répondait en 0,6 s et l'INSEE
en tête seule. Le contrôle qui fait autorité est celui du lundi matin en
intégration continue, qui tourne sur un réseau qui joint ces sources. Si on
lance la veille ici pour voir, on **jette `veille/etat.json`** au lieu de le
committer : sinon le dépôt garde des pannes qui n'ont pas eu lieu.

## Le robots.txt et les barrières techniques

Décision du 17 décembre 2026 (`docs/07-risques.md`, section 13) : un document
public, dont la réutilisation est légale, peut se lire malgré un `robots.txt`
qui refuse les robots — génériques ou d'intelligence artificielle — quand la
cible est **déclarée** dans le script (pages exactes, motif, date) ; la page
le dit, et une demande de l'éditeur du site l'arrête. **Sauf un refus nommé
des agents qui lisent pour une personne** (Claude-User, ChatGPT-User,
Perplexity-User) **ou de Rouages.fr** : il n'est jamais levé, et la lecture le
signale (journal, encadré de la PR, émission). **Une barrière
technique ne se franchit jamais par la machine** : pas de faux User-Agent, pas
de navigateur automatisé, ni captcha, ni pare-feu, ni authentification
contournés. Ce qu'elle protège, un humain le récupère lui-même et le verse au
dépôt avec son adresse d'origine.

## Deux règles qui ne se négocient pas

- **Le contenu ne nomme aucune personne physique.** Le graphe décrit des
  fonctions ; le nom d'un titulaire est une donnée produite depuis un
  répertoire, jamais un nœud. La validation refuse un nom dans `contenu/`.
- **On ne publie pas un chiffre qu'on n'a pas vérifié**, et on refuse un
  agrégat dont on sait qu'il serait faux — voir le total des marchés publics
  dans `docs/05-roadmap.md`.

## Les noms dans les données

Décision du 1er octobre 2026 : la première règle vaut pour `contenu/` et pour
le graphe, pas pour les données territoriales. Un nom de personne physique
peut figurer dans `public/territoires/` **si toutes ces conditions tiennent** :

1. **Il vient d'un registre public dont la finalité couvre l'usage**, et la
   justification est écrite dans `docs/07-risques.md` *avant* la collecte :
   pourquoi le registre le publie, ce qu'une personne peut raisonnablement en
   attendre, ce qui est retenu et ce qui ne l'est pas.
2. **Il est affiché avec sa source, sa date et un lien vers la fiche
   d'origine.**
3. **Le site ne conclut rien.** Il montre le fait et nomme le décideur, sans
   qualificatif et sans rapprochement présenté comme un constat.
4. **Le retrait est possible.** Une opposition reçue par `/signaler` est
   appliquée à l'ingestion suivante, et `/mentions` dit ce qui est collecté.
   **L'historique public du dépôt n'est pas réécrit** (décision du 31 décembre
   2026, `docs/07-risques.md`) : `/signaler` le dit, une réponse à une demande
   aussi, et un refus se motive.

Les empreintes de conseillers sans fonction reposent sur le secret privé
`ROUAGES_RETRAITS_SECRET` (au moins 32 octets aléatoires), configuré dans GitHub
Actions et dans l'environnement de l'ingestion locale. Ne jamais le publier ni
le changer tant qu'une empreinte correspondante reste dans `retraits.yaml`.

Ce qui est autorisé à ce jour :

- **les membres du conseil municipal** — maire, adjoints, conseillers —
  d'après le répertoire national des élus : nom, prénom, fonction, date de
  prise de fonction, et le siège au conseil communautaire, rapproché sur la
  commune, le nom, le prénom et la date de naissance complète. Le sexe et la
  profession restent des agrégats. **Un conseiller sans fonction qui demande le
  retrait de son nom garde son siège dans la liste** (décision du 31 décembre
  2026) : ni nom ni année de naissance, la mention « nom retiré à sa
  demande », par son empreinte dans `retraits.yaml` ;
- **les élus des autres échelons** — conseillers départementaux par canton,
  conseillers régionaux par section départementale, députés par
  circonscription, sénateurs par département — d'après le même répertoire :
  nom, prénom, fonction, année de naissance, sur la page du département et de
  la région ;
- **la date de naissance**, quand une source la donne, au mois et à l'année
  seulement, comme l'INPI la diffuse pour les dirigeants. Pour les élus,
  **l'année seule** : elle dit la génération, c'est ce qui sert. Le répertoire
  des élus publie le jour : on ne le reprend pas. **Un élu municipal peut faire
  retirer cette seule année** (décision du 2 janvier 2027) : son nom et sa
  fonction restent, par l'empreinte `annee` dans `retraits.yaml` ;
- **les candidats et les listes aux élections, avec leur nuance politique**,
  telle que le ministère de l'Intérieur l'attribue et sous son libellé
  officiel, sans commentaire, et **les têtes de liste** d'après le fichier des
  candidatures. Un candidat a choisi de se présenter ; la nuance est un acte
  public de l'administration, et l'élu a son droit de rectification ;
- **les titulaires des marchés publics**, d'après le SIRET que donnent les
  données essentielles et le nom que publie SIRENE : sous le marché obtenu,
  avec un lien vers la fiche de l'annuaire des entreprises. Mêmes exclusions
  de diffusion que pour les entrepreneurs individuels ; les oppositions vont dans
  `retraits.yaml`. **Un titulaire qui a demandé le retrait de son nom n'est
  pas effacé du marché** (décision du 26 décembre 2026) : il y reste sous son
  SIREN seul, avec la mention « retrait du nom demandé », sans situation ni
  recoupement ;
- **les exploitants des sites et sols pollués et des installations classées**,
  d'après Géorisques et le BRGM, sous le site ou l'installation, avec le lien
  vers sa fiche : le nom tel que le registre le publie, anciennes entreprises
  comprises, pour garder la trace historique — sauf un entrepreneur
  individuel en diffusion partielle à SIRENE et les retraits de
  `retraits.yaml` (par SIREN, ou par code du site sans SIRET). Un site
  recensé à la CASIAS n'est pas présenté comme un sol pollué ;
- **les dirigeants déclarés au répertoire des représentants d'intérêts** de
  la HATVP : nom, prénom, fonction, l'organisation et le lien vers sa fiche.
  Le registre est publié pour dire qui cherche à influencer la décision
  publique ;
- **les déclarations des élus à la HATVP** : pour un élu déjà nommé, le
  type de chaque déclaration, son statut, sa date et le lien vers sa page
  nominative ; et le **contenu de sa dernière déclaration d'intérêts
  publiée**, tel quel — activités professionnelles et de conseil, mandats,
  participations aux organes dirigeants, participations financières,
  fonctions bénévoles, activité du conjoint, collaborateurs, commentaires et
  observations, avec les montants publiés — tout ce que la HATVP publie, et
  seulement cela : ce qu'elle masque (« [Données non publiées] », dont le nom
  du conjoint) reste masqué. **Un collaborateur qui demande le retrait de son
  nom n'est pas effacé de la déclaration** (décision du 28 décembre 2026) : sa
  ligne reste, avec sa fonction et la mention « nom retiré à sa demande »,
  par son empreinte dans `retraits.yaml`. Les déclarations publiées sont librement réutilisables
  (délibération HATVP n° 2017-111, article 7), sans altération ni
  dénaturation, avec leur source et leur date (article L. 322-1 du code des
  relations entre le public et l'administration). **Jamais une déclaration de
  patrimoine d'élu local** : la loi ne la rend pas publique, et sa divulgation
  est un délit (article 26 de la loi du 11 octobre 2013) ;
- **le rapprochement par le nom** entre la déclaration d'intérêts d'un élu
  et les titulaires des marchés des collectivités où il siège — décision du
  10 octobre 2026 : activités, organes dirigeants et participations
  financières de l'élu, jamais celles du conjoint ni d'un collaborateur ; le
  nom plié, comparé à l'identique ; affiché sous l'élu et sous le marché,
  avec la phrase qui dit qu'il repose sur le nom seul et ne dit pas si l'élu
  a pris part à la décision. Retrait par la page nominative et le SIREN,
  sous `rapprochements` dans `retraits.yaml`. Voir `docs/07-risques.md` ;
- **les bénéficiaires des aides de la PAC** (FEAGA et FEADER), d'après la
  liste que le ministère de l'Agriculture publie en application de l'article
  98 du règlement (UE) 2021/2116 — décision du 8 octobre 2026 : la
  dénomination telle que publiée, la commune, le code postal, les montants
  par mesure et le total, avec l'exercice et le lien vers le module de
  l'ASP. Un bénéficiaire que le registre anonymise (1 250 € ou moins) reste
  anonyme. **Pas plus longtemps que le registre** : deux ans à compter de la
  première publication, puis les totaux par commune seulement. Faute de
  SIREN, les oppositions s'inscrivent dans `retraits.yaml` par la commune et
  l'empreinte de la dénomination. Voir `docs/07-risques.md` ;
- **les entrepreneurs individuels** d'après SIRENE et le BODACC : le nom tel
  que publié, l'activité, la commune, le lien vers la fiche ou l'annonce.
  Jamais un entrepreneur en **diffusion partielle** au répertoire SIRENE — il
  a exercé son droit d'opposition (article R123-232-1 du code de commerce) :
  le statut se relit à chaque ingestion — dans l'API Sirene de l'INSEE
  (`INSEE_SIRENE_CLE`), la copie d'Opendatasoft n'étant mise à jour qu'au 1er
  du mois —, et un établissement non diffusible est compté, pas nommé ;
- **la situation des titulaires des marchés**, entrepreneurs individuels
  compris (décision du 8 octobre 2026, justifiée dans `docs/07-risques.md`) :
  le dernier jugement de procédure collective publié au BODACC dans les
  vingt-quatre derniers mois — sa nature telle que publiée, sa date, le lien
  vers l'annonce — et la cessation dite par SIRENE. Ni avis de dépôt, ni
  complément du jugement, ni qualificatif. Sur la page de commune, les
  annonces de procédures collectives restent pour l'instant comptées ;
- **les opérateurs certifiés en agriculture biologique**, d'après la liste
  que l'Agence Bio publie en application de l'article 34, paragraphe 6, du
  règlement (UE) 2018/848 — décision du 27 novembre 2026, justifiée dans
  `docs/07-risques.md` : la dénomination d'une personne morale telle que
  publiée, le nom SIRENE d'un entrepreneur individuel diffusible, les
  activités certifiées, l'organisme certificateur, la date d'engagement, la
  commune et le lien vers l'annuaire des entreprises. **Un entrepreneur en
  diffusion partielle apparaît sous son SIREN seul**, que l'INSEE diffuse :
  on sait qu'il existe, sans son nom. Ni gérant, ni téléphone, ni courriel,
  ni adresse. Une opposition s'inscrit par le SIREN dans `retraits.yaml` et
  ramène l'opérateur à son SIREN seul ;
- **les entreprises reconnues garantes de l'environnement (RGE)**, d'après
  la liste quotidienne de l'ADEME — décision du 28 novembre 2026, justifiée
  dans `docs/07-risques.md` : même règle de nom que les opérateurs bio
  (personne morale par sa dénomination, entrepreneur diffusible par son nom
  SIRENE, sinon le SIREN seul), les domaines de travaux, les qualifications
  et leur échéance, le lien vers l'attestation et vers l'annuaire des
  entreprises. Ni adresse, ni téléphone, ni courriel ;
- **les auteurs des blasons**, tels que Wikimedia Commons les publie, sous le
  blason d'une commune, d'un département ou d'une région — décision du
  28 décembre 2026, justifiée dans `docs/07-risques.md` : la licence demande de
  les citer. Rien d'autre sur eux ; un retrait s'inscrit sous `blasons` dans
  `retraits.yaml` et ôte l'image ;
- **les établissements alimentaires contrôlés**, d'après Alim'confiance
  (articles D. 231-3-8 à D. 231-3-12 du code rural) — décision du 7 décembre
  2026, justifiée dans `docs/07-risques.md` : le libellé publié pour une
  personne morale ou un entrepreneur diffusible, sinon le SIREN seul ;
  l'activité, la date et le niveau d'hygiène du dernier contrôle, **un an au
  plus**, comme le registre. Ni adresse, ni suites administratives. Le
  fichier se lit par le lien que donne data.gouv.fr, malgré le robots.txt du
  portail : un téléchargement ciblé, aucune page parcourue.

Le nom d'un lieu, d'un équipement, d'un objet protégé ou d'une association
est montré tel que son registre le publie, même s'il porte le nom de
quelqu'un : c'est le plus souvent un hommage (décision du 28 novembre 2026,
`docs/07-risques.md`). Seul le domicile d'un particulier (« chez Mme … »,
« domicile de … ») y reste sans nom.

Ce qui reste exclu : les particuliers cités dans les délibérations, les
dirigeants d'associations hors du répertoire de la HATVP — aucun registre
public ne les nomme —, et toute opinion du site. **Le site n'a pas d'opinion :
il montre des recoupements de données sourcées**, et chaque recoupement dit
sur quels champs il repose.
