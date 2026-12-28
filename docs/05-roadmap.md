# 05 — Feuille de route

Principe : **densifier le réseau avant de l'élargir.** Un graphe clairsemé ne
montre rien ; c'est la densité des relations qui fait la valeur, pas le nombre
de nœuds.

## Phase 0 — Cadrage ✔

Vision, familles, modèle de données, vues, choix techniques.

## Phase 1 — Le réseau local ✔

Carte d'ensemble, focus, pages de nœud sans JavaScript, encodage visuel validé,
validation du contenu en intégration continue.

## Phase 2 — Densifier *(en cours)*

Fait :

- **5 processus**, choisis pour couvrir les quatre prises réelles d'un
  habitant : l'information (demander un document administratif), le contrôle
  (contester une délibération), la participation (une enquête publique),
  l'argent (le vote du budget communal), et l'urbanisme (le permis de
  construire) ;
- les acteurs qui manquaient à ces circuits : CADA, commissaire enquêteur,
  chambre régionale des comptes, Défenseur des droits, CCAS, conseil d'école ;
- les réseaux : syndicat d'énergie et Enedis, autorité organisatrice de la
  mobilité et son exploitant, syndicat de SCoT, agence d'urbanisme, employeurs ;
- huit flux de plus — versement mobilité, redevance de concession, compensation
  à l'exploitant, cotisations, données ouvertes de réseau ;
- au total : 75 acteurs, 84 compétences, 19 flux, 11 processus, 24 documents,
  541 relations et 346 pages de référence.

Reste :
- ~~la relecture des attributions marquées `confiance: a_confirmer`~~ — faite.
  Les 204 fiches sont relues contre leur source : 37 acteurs, 41 compétences,
  15 flux, 11 processus et tout ce qu'ils portent. `npm run relire` affiche
  désormais « aucune fiche à confirmer », et le détail est plus bas.
- ~~le plan local d'urbanisme, seul document que rien ne reliait~~ — fait&nbsp;:
  le douzième processus l'écrit, et `npm run valider` ne signale plus rien.
- ~~l'ingestion du Géoportail de l'urbanisme~~ — faite pour ce qu'elle apporte
  sans risque&nbsp;: le document approuvé que l'enquête annuelle ne peut pas
  connaître. Le zonage est sur la page de commune depuis le 16 octobre 2026,
  chargé à la demande plutôt qu'ingéré (voir « Le zonage d'urbanisme sur la
  page de commune, à la demande »). Vérifié le 11 décembre 2026 : sur les
  171 documents que la Géoplateforme sert dans le cadre de l'Allier, 170 sont
  en vigueur et le dernier n'a pas d'état d'application ; aucun plan approuvé
  mais pas encore applicable ne s'y superpose.
  Depuis le 11 décembre 2026, la part du territoire par usage (urbaine, à
  urbaniser, agricole, naturelle ; secteurs d'une carte communale) est en
  plus ingérée par `scripts/zonage-emettre.ts` et visible sans clic, avec la
  médiane du département et les principales zones liées à leur règlement.
  Seul un document en vigueur est retenu. Les parts sont mesurées par une
  grille de points ; recoupées par une intersection exacte des surfaces sur
  21 communes de l'Allier, dont six sous carte communale, elles s'en écartent
  de deux points au plus. Le reste « sans zone publiée » (1 à 2 %) est un
  effet des contours : il n'est affiché qu'à partir de 3 %.

**Fini quand** — le critère tenait en une phrase et n'avait jamais été
mesuré&nbsp;: « partir de n'importe quel nœud et atteindre n'importe quel autre
en trois clics, sans passer par une impasse ». Mesuré, il se révèle fait de deux
exigences de nature différente, et `npm run verifier-reseau` les tient chacune
comme elle le mérite&nbsp;:

- **sans impasse — un invariant.** Aucun nœud isolé, le graphe d'un seul tenant.
  Toute régression fait échouer le build. C'est acquis&nbsp;: 0 isolé,
  38 220 paires atteignables sur 38 220 ;
- **trois clics — un cliquet.** 67,5 % des paires y sont, diamètre 6 — contre
  62,0 % et 7 à la première mesure. À 215 nœuds, l'exiger de *toutes* les paires
  reviendrait à demander un graphe presque complet&nbsp;; le contrôle retient
  donc le plancher atteint et refuse de redescendre, plutôt que de poursuivre un
  absolu.

Le détail de la première mesure est plus bas.

### Une contrainte d'outillage levée ✔

Cette section décrivait une politique réseau qui refusait les hôtes d'open
data, et qui obligeait à écrire l'ingestion à l'aveugle. Ce n'est plus le cas :
BANATIC, l'OFGL, les portails Opendatasoft, `files.georisques.fr` et
`tabular-api.data.gouv.fr` répondent tous, et les huit sources sont ingérées
depuis cet environnement.

Ce qui reste fermé est consigné dans `CLAUDE.md` plutôt qu'ici, parce que c'est
une contrainte de travail et non une étape de la feuille de route : les grosses
réponses de `www.data.gouv.fr` font tomber le tunnel au bout de sept secondes —
on passe donc par l'API v2 de recherche ou par `tabular-api` — et Légifrance
refuse les requêtes automatisées, si bien qu'un article se vérifie par
recherche web et jamais de mémoire. Un identifiant `LEGIARTI` écrit de tête a
déjà été faux une fois.

## Phase 2 bis — Mettre en ligne ✔

Déploiement ✔, sitemap ✔, licences ✔, mentions légales ✔ — `contenu/editeur.yaml`
est rempli : éditeur, contact, directeur de la publication, hébergeur et
réalisation technique. C'étaient les seules informations du site que personne ne
peut déduire d'une source, et le déploiement refusait de publier tant qu'elles
manquaient.

Le domaine répond, et chaque poussée sur la branche par défaut valide, génère,
téléverse en FTPS et purge le cache. Il reste que rien n'est réel tant que
personne d'extérieur n'a touché le site — mais ce n'est plus une question de
mise en ligne.

## Phase 2 ter — « Chez moi » ✔ *(en place)*

La résolution territoriale : pour une commune donnée, qui exerce réellement les
compétences que le site décrit comme variables.

- `npm run territoires` fait la jointure entre l'export national BANATIC et le
  découpage administratif d'Etalab, puis écrit des fichiers versionnés dans
  `public/territoires`. **Le site n'appelle aucune interface à l'exécution** :
  la donnée vit dans le dépôt, le build est reproductible et hors ligne, et un
  changement se relit dans un diff.
- 34 875 communes, 9 290 groupements, 14 compétences résolues.
- Chargement en deux temps : un index de recherche léger, puis le seul
  département concerné — personne ne télécharge la France pour trouver sa
  commune.

**Le point le plus important n'est pas la jointure, c'est ce qu'on refuse de
dire.** Le registre a des trous : dans la Sarthe, 15 % des communes ont un
exerçant identifié pour la concession électrique, contre 94 % en France.
Conclure « la commune s'en charge » y serait faux — et faux avec aplomb, ce qui
est le pire défaut possible pour ce site. La couverture est donc mesurée par
département et comparée à la moyenne nationale, et le site distingue trois
états : transférée, communale, non renseignée.

**Choisir sa commune est la première marche, et elle est piégeuse.** 1 481 noms
de communes sont portés par plusieurs communes, soit 3 769 communes — plus d'une
sur dix. « Mayet » n'est pas « Le Mayet-de-Montagne ». La recherche classe donc
la correspondance exacte avant le préfixe, développe les abréviations — 3 885
communes commencent par Saint, personne ne l'écrit en entier — fait passer le
code postal devant le code INSEE, qui occupe le même espace de valeurs, et
affiche le département en toutes lettres avec la population pour départager.
`npm run verifier-recherche` fixe ces cas sur l'index réel : une régression de
tri est invisible à l'œil et proposerait la mauvaise commune.

### Les chiffres ✔

Six repères financiers par commune, tirés des comptes publiés par l'OFGL :
dotation de l'État, impôts locaux, dépenses de fonctionnement, frais de
personnel, dépenses d'équipement, encours de dette. En euros par habitant, et
rapportés à la médiane des communes de taille voisine — c'est précisément ce
que le site recommande par ailleurs de faire avant de conclure.

Là encore, ce qu'on refuse de dire compte : Paris exerce aussi des fonctions
départementales, ses comptes ne se comparent à ceux d'aucune autre commune, la
médiane lui est donc retirée et il est écarté du calcul des médianes des autres.
Et aucun montant faible n'est arrondi à zéro : la dotation communale de Paris
vaut 0,1 € par habitant, « 0 » se lirait « Paris ne reçoit rien ».

### Le prix de l'eau ✔

Rattaché au service qui la distribue réellement, puisque la structure est
identifiée pour chaque commune : prix TTC au m³, mode de gestion, et le nom du
délégataire quand il y en a un. 32 469 communes sur 34 875 sont couvertes ;
seules Mayotte, la Guadeloupe et le Territoire de Belfort décrochent, et
l'absence y est silencieuse plutôt qu'approximative.

**Le choix de source mérite d'être noté**, parce qu'il coûte cher. L'API
Hub'Eau expose ces indicateurs en JSON propre — mais s'arrête à 2018. Pour le
seul service de Mayet, le prix est passé de 2,11 € en 2018 à 2,73 € en 2024,
soit +30 % : un chiffre de 2018 serait faux aujourd'hui, même daté. La source à
jour n'existe que sous forme d'archive 7z contenant un classeur .xls, ce qui
impose deux dépendances de plus au script de rafraîchissement. On a préféré la
complexité au chiffre commode et faux.

### La veille ✔

Trois demandes distinctes — être alerté qu'une source change, réagir quand une
donnée plus fraîche paraît, se voir proposer de nouveaux jeux — sont le même
mécanisme avec trois déclencheurs. Elles ont été traitées ensemble.

Le point de bascule est celui-ci : la donnée sur le prix de l'eau avait déjà
deux ans avant qu'on s'en aperçoive, et on ne s'en est aperçu qu'en la
recoupant à la main. Un projet dont les sources se dégradent en silence ne
tombe pas en panne, il devient faux. Voir `06-stack-technique.md`.

### Le déploiement ✔

Publication automatique sur o2switch en FTPS, avec purge du cache Cloudflare.
Le piège n'était pas le FTP mais le DNS : Cloudflare ne relaie que HTTP et
HTTPS, un enregistrement proxifié ne transporte rien d'autre. Voir
`06-stack-technique.md`.

### Les branches du pouvoir ✔

Les entités de l'État étaient jusque-là un seul échelon indifférencié : sept
nœuds, sans distinction entre celui qui vote la loi, celui qui l'applique et
celui qui tranche. Elles sont maintenant 23, rangées par branche, avec une page
dédiée — la carte d'ensemble range par échelon, la séparation des pouvoirs est
orthogonale à cet axe.

Manquaient entièrement : le Parlement et ses deux chambres, le président de la
République, le Gouvernement, l'administration centrale, le Conseil d'État, le
Conseil constitutionnel, la Cour des comptes, les juridictions d'appel et
l'ordre judiciaire, la CNIL. Le Sénat méritait à lui seul d'être ajouté : ses
grands électeurs sont très majoritairement des conseillers municipaux, et les
textes sur l'organisation des collectivités lui sont soumis en premier.

La règle de validation a payé immédiatement : elle a révélé que le tribunal
administratif et la chambre régionale des comptes étaient typés
`service_deconcentre`, c'est-à-dire rangés parmi les bras de l'exécutif. Voir
`02-familles.md`.

### Où sont les services publics ✔

Écoles, collèges, lycées, France services, CCAS et établissements de santé —
83 719 implantations dans 22 958 communes, affichées sous le nom de la commune
choisie. Le reste du panneau dit qui décide ; ce bloc dit où l'on va.

Les casernes de pompiers manquent, et manqueront : elles ne sont pas publiées
en open data national, seuls les 98 états-majors départementaux le sont. On
nomme le SDIS compétent et on dit qu'on ne situe pas la caserne — plutôt que
d'inventer une proximité. Voir `06-stack-technique.md`.

### Ce qui a changé ✔ (et ce qui ne se tracera pas)

Les six repères financiers sont désormais suivis sur huit exercices, 2018-2025,
avec une courbe et la variation depuis le début de la série. Un chiffre isolé
ne se discute pas ; « +57 % depuis 2018 » appelle une question, et le site
nomme déjà celui à qui la poser.

Le traçage des **décisions** restait à voir. Une partie de ce constat était
fausse et a été corrigée depuis : voir « Ce qu'une école est devenue ». Ce qui
tient : ni les subventions de l'État aux communes, ni a fortiori le **motif**
d'une décision n'existent en open data national exploitable. Le détail des
vérifications est dans `06-stack-technique.md`. Mieux vaut le dire que le
simuler.

### Onze entités de plus ✔

Sécurité (gendarmerie, police nationale), services déconcentrés (DDT, DREAL,
finances publiques), médiation (conciliateur de justice, médiateur de
l'énergie) et agences (Anah, ANCT, ADEME, CAUE). 53 acteurs deviennent 64, et
66 compétences.

Le choix n'est pas encyclopédique : ce sont les entités qu'un habitant ou une
petite commune rencontre vraiment. Gendarmerie et police nationale ne se
partagent pas les tâches mais la carte, et c'est la première chose à savoir.
Le conciliateur de justice est gratuit et son passage est obligatoire avant le
juge sous 5 000 €. Le CAUE conseille gratuitement celui qui construit, et il
est déjà financé par la taxe d'aménagement qu'il paie.

Les liens pointent vers l'annuaire de Service-public plutôt que vers les pages
nationales : ce qu'on cherche, c'est sa brigade, sa DDT, sa DREAL.

Le repli par famille a tenu : « La commune » passe de 29 à 29 relations
partagées sans qu'une pastille de plus soit dessinée, et la colonne « État » du
plan d'ensemble s'est repliée d'elle-même en trois piles.

### La mobilité ne retombe jamais sur la commune ✔

La loi du 24 décembre 2019 ne laisse pas de trou : les communautés
d'agglomération, urbaines et les métropoles sont autorités organisatrices de
plein droit ; les communautés de communes le sont si elles ont délibéré avant
le 31 mars 2021 ; sinon la région exerce la compétence depuis le 1er juillet
2021. Le site répondait « la commune » là où le registre était muet —
c'est-à-dire dans le seul cas où la commune n'est certainement pas la réponse.

D'où un quatrième état du verdict : `a-defaut` nomme celui que la loi désigne,
et s'affiche à l'encre pleine parce que c'est une réponse, pas une incertitude.
12 113 communes répondent désormais avec leur région.

### Signaler une erreur ✔

Le site se trompera. Le registre ignore ce qui se décide en conseil
communautaire, une convention de mutualisation ne laisse aucune trace dans
l'open data, et le droit bouge. Le lecteur qui habite la commune en sait alors
plus que la donnée.

Un formulaire de contact générique aurait produit des messages incorrigeables.
« C'est faux » n'est pas une correction. `/signaler` ne reçoit donc que des
identifiants — un nœud, un code INSEE, un chemin interne — et recalcule le
relevé avec le code de l'explorateur : la page, la fiche, la commune, la
réponse exacte et son origine. Un relevé recopié depuis l'URL serait
falsifiable par qui fabrique un lien, et vieillirait sans qu'on le sache.

Le signalement devient une issue publique du dépôt : la correction se discute
au même endroit que le contenu. Pour qui n'a pas de compte, le même texte se
copie et part par un autre canal — pas d'adresse inventée, un lien mort vaut
moins que pas de lien.

### Culture, sport, funéraire, numérique ✔

Les quatre compétences qui manquaient, plus une cinquième que le référentiel
imposait de distinguer : BANATIC sépare les *activités* culturelles (5035) et
sportives (5040) des *équipements* qui les abritent (5000), et les
intercommunalités ne déclarent pas les mêmes.

Culture et sport sont un cas à part dans tout le site : l'article L1111-4 du
CGCT les déclare **partagés** entre commune, département, région et État.
Ailleurs, Rouages.fr répond « qui exerce » ; ici la réponse honnête est
« plusieurs à la fois », et la réserve le dit plutôt que de laisser croire à un
exerçant unique.

Le cimetière est l'enseignement le plus utile. Sa couverture est de 5 %, et
c'est **correct** — l'inverse du cas de la concession électrique, où un
département à 15 % contre 94 % en France signale un registre incomplet. Ici,
l'article L2223-1 oblige chaque commune à disposer d'un cimetière : presque
aucune ne le transfère, et le silence du registre veut bien dire « la commune ».
L'heuristique ne s'y trompe pas, parce qu'elle compare le département à la
moyenne nationale et non à 100 %.

Reste que la Métropole du Grand Paris déclare ce code, et le site la nomme donc
pour Paris. En conclure qu'elle gère le Père-Lachaise serait faux : déclarer la
compétence n'est pas gérer chaque cimetière. C'est le cas où la réserve compte
le plus, parce que la réponse est exacte et l'inférence qu'on en tire ne l'est
pas.

### Une panne qu'on ne pouvait pas voir ✔

`public/territoires/meta.json` est écrit par `npm run territoires`, pas par le
build. Corriger une réserve dans les compétences ne suffisait donc pas à la
corriger sur le site : le contenu était juste, la validation passait, et le
panneau affichait l'ancien texte. C'est arrivé en écrivant la réserve du
cimetière, et rien ne l'aurait signalé.

Une règle de validation compare désormais les trois champs recopiés —
`obligatoires`, `reserves`, `aDefaut` — et refuse de publier tant qu'ils
divergent. Elle a attrapé son auteur dans la minute.

### Chiffrer les flux ✔

Deux des flux dont on parle le plus à un habitant — la taxe d'enlèvement des
ordures ménagères et le versement mobilité — n'apparaissaient nulle part sur le
site. La raison est un piège d'échelon : ils ne sont presque jamais dans les
comptes d'une commune, c'est le groupement qui les perçoit. Les chercher au
mauvais endroit ramène 568 lignes au lieu de 1 942, et répondre « la commune ne
perçoit rien » aurait été exact et sans intérêt.

Un repère déclare donc désormais l'échelon où sa mesure a un sens, et le site
sait déjà quelle structure sert chaque commune : la jointure BANATIC lui donne
le SIREN de chacun de ses groupements. Il ne manquait que le chiffre en face.
1 016 structures sont chiffrées, sur huit exercices, dans un fichier de 88 ko
chargé à part — le fondre dans `meta.json` ferait payer ce poids à chaque
visite pour une information que peu de gens ouvriront.

Ce qui a été refusé : combler l'absence. 886 intercommunalités perçoivent la
taxe d'enlèvement et 281 le versement mobilité ; les autres financent le
service autrement, par une redevance ou par un syndicat qui n'est pas un
groupement à fiscalité propre. La médiane ne porte donc que sur celles qui
perçoivent — les compter pour zéro ferait passer un taux ordinaire pour une
anomalie — et une valeur manquante reste manquante.

En vérifiant l'affichage, un défaut plus ancien est apparu : l'évolution était
annoncée « depuis 2018 » quelle que soit la première année réellement
renseignée. La communauté de communes Sud Sarthe n'a de taxe d'enlèvement qu'à
partir de 2022, et le site écrivait pourtant « + 6 % depuis 2018 ». Les deux
blocs nomment maintenant l'année du premier chiffre.

La veille, enfin, ne surveillait que la base communale de l'OFGL. Un agrégat
peut disparaître d'une base sans bouger dans l'autre, et « Versement transport »
existe résiduellement dans les deux : le contrôle aurait été rassurant à tort.
Chaque surveillance déclare désormais l'échelon dont elle répond.

### Ce qu'une école est devenue ✔ *(et un constat corrigé)*

Cette feuille de route affirmait que les effectifs par école, année après
année, n'existaient pas en open data exploitable. **C'était faux.** L'Éducation
nationale les publie depuis 2009 : 859 372 lignes, 55 928 écoles, avec le
nombre de classes. Le constat a été écrit sans vérifier, et il a tenu jusqu'à
ce qu'on cherche.

Le site montre désormais, pour chaque école du premier degré d'une commune, son
nombre de classes et d'élèves sur dix rentrées, et nomme la dernière variation :
« −1 classe à la rentrée 2025 ». À Mayet, l'école Jules Ferry est passée de 7 à
6 classes en 2018 et la maternelle St Exupéry de 4 à 3 en 2025 ; au
Mayet-de-Montagne, l'école Yves Duteil a perdu une classe en 2021. 46 670
écoles sont suivies.

Ce qui reste refusé, c'est le **motif**. Ni le seuil appliqué cette année-là, ni
l'arbitrage du rectorat ne sont publiés. Montrer le fait et nommer le décideur
suffit à savoir à qui écrire — et c'est justement là que le site sert : la
carte scolaire relève des services de l'État, pas du maire, même quand la
commune est propriétaire des murs.

**La jointure méritait de la méfiance.** Le jeu des effectifs porte un champ
nommé `code_commune_insee` qui contient en réalité le code postal. Pour Mayet
(Sarthe) il vaut 72360 — qui est aussi un vrai code INSEE, celui de Trangé, à
quarante kilomètres. S'y fier aurait rattaché les écoles à la mauvaise commune,
sans erreur visible ni ligne perdue : le pire genre de bogue, celui qui produit
une réponse plausible. La clé retenue est le numéro UAI, que l'annuaire de
l'éducation fournit avec le bon code INSEE.

### Qui est le maire ✔

Le site nommait des structures et ne nommait personne. « La commune décide » ne
dit pas à qui écrire, et c'est la question qui amène le plus de monde. Les
34 743 communes pour lesquelles le répertoire national publie un maire
l'affichent désormais, avec sa date de prise de fonction.

**La règle « aucun nom de personne physique » n'a pas été levée, elle a été
précisée — et en le devenant, elle s'est durcie.** Le graphe décrit des
fonctions : le nœud reste « le maire ». Le nom du titulaire est une donnée
territoriale, au même rang que le nom de la communauté de communes ; il ne crée
ni nœud, ni arête, ni page. Et le contrôle des civilités, qui ne visait que la
famille « influence », porte maintenant sur **tout** le contenu : un nom en dur
dans `contenu/` s'y périmerait en silence, puisque le contenu n'a pas de date de
rafraîchissement là où les fichiers de données en ont une. La règle a été
éprouvée en y glissant volontairement un nom : elle l'a refusé.

Minimisation : le répertoire publie la date de naissance, le sexe et la
catégorie socio-professionnelle de chaque élu. Aucun des trois ne sert à savoir
qui décide, aucun n'est collecté — ce qui n'est pas collecté n'a pas à être
protégé.

Le risque principal n'est pas la vie privée, le mandat étant public par nature :
c'est la péremption. D'où la date affichée avec le nom, la surveillance du
répertoire dans la veille avec un seuil serré à 5 %, et le signalement ouvert à
qui constate l'erreur. Voir `07-risques.md`.

Note d'outillage : `data.gouv.fr` reste hors d'atteinte depuis l'environnement
de développement, mais son API tabulaire (`tabular-api.data.gouv.fr`) répond.
Elle sert la ressource par pages de cent — 349 pages, environ 90 secondes — et
l'ingestion refuse d'écrire si elle en a perdu plus d'un dixième : mieux vaut
échouer que publier un annuaire troué.

### Les « frais de notaire » sont un impôt ✔

C'est le malentendu le plus répandu de la fiscalité locale, et le site est fait
pour ce genre de chose. L'essentiel de ce qu'on appelle « frais de notaire » ne
va pas au notaire : ce sont les droits de mutation, qu'il collecte et reverse au
département et aux communes — deux échelons déjà décrits ici. Dans l'Allier :
37,7 M€ pour le département en 2025, 9,2 M€ pour les communes du département.
Et la série dit ce qu'un chiffre seul ne dirait pas : 42,7 M€ en 2021, 32,8 M€
en 2024, un quart de la recette perdu en trois ans sur un budget départemental.

**La part communale change de destinataire selon la taille de la commune**, et
c'est le seul endroit du site où une règle de droit dépend de la population.
Au-dessus de 5 000 habitants, l'article 1584 du CGI verse la taxe additionnelle
à la commune ; en dessous, l'article 1595 bis l'oriente vers un fonds de
péréquation départemental redistribué selon un barème voté par le conseil
départemental. Le site connaît la population : il tranche au lieu de décrire les
deux cas. Le Mayet-de-Montagne relève du second, Moulins du premier. Les
stations de tourisme classées font exception, et le site ne connaît pas ce
classement — il le dit.

**Le taux voté par chaque département n'est pas recopié.** Il existe, dans un
tableau officiel département par département, et le site y conduit. Recopier
cent une valeurs révisées chaque année, c'est se condamner à les laisser
vieillir : c'est exactement ce que le projet s'interdit ailleurs.

Trois professions entrent au graphe avec le notaire, parce que l'État leur
délègue une prérogative et que leur intervention est obligatoire, pas choisie :
le notaire qui donne force authentique, le commissaire de justice sans qui un
jugement gagné ne s'exécute pas, et le géomètre-expert seul habilité à fixer une
limite de propriété — le cadastre sert l'impôt et ne délimite rien. Aucune étude
n'est listée : le site renvoie vers l'annuaire de chaque profession, comme il le
fait pour la gendarmerie ou la DDT.

### Le conseil juridique gratuit ✔

2 524 points-justice — permanences d'avocat, de notaire, de conciliateur ou
d'association, gratuites, coordonnées par le conseil départemental de l'accès
au droit. Ils étaient déjà dans l'annuaire que le site ingère : il ne les
lisait pas.

Le travail n'a pas été de les collecter mais de **généraliser le voisinage**.
Une école est dans la commune ou elle n'y est pas ; un point-justice existe par
bassin de vie. Le mécanisme qui signalait les France services des communes
voisines ne servait qu'à elles ; il vaut maintenant pour toute famille qui le
mérite. Au Mayet-de-Montagne, le panneau répond « aucun dans la commune —
Saint-Germain-des-Fossés, Saint-Yorre » là où il n'aurait rien dit.

Les 110 points-justice installés en détention sont écartés : ils ne sont pas
ouverts au public. Dans l'Allier, 18 des 20 recensés sont retenus.

### L'obligation de logements sociaux ✔

L'article 55 de la loi SRU est l'une des rares obligations à la fois chiffrée,
datée et sanctionnée qui pèse sur une commune : un taux à atteindre, un écart
constaté, un prélèvement quand il n'est pas comblé, et la carence — seule
situation où le préfet peut se substituer au maire pour délivrer les permis.
L'inventaire annuel du ministère donne tout cela, commune par commune, avec un
code INSEE propre : 2 206 communes soumises, 1 140 déficitaires, 335 carencées,
690 prélevées pour 135 M€.

Deux silences sont volontaires. **Les communes absentes du fichier ne sont pas
en défaut** : elles n'atteignent pas les seuils de population et
d'agglomération, et écrire « 0 » se lirait comme un manquement. Et **« Pas
d'inventaire » n'est pas une donnée manquante** : Le Mans porte cette mention
avec un taux « >25% », parce que la commune dépasse la cible et que
l'inventaire détaillé ne lui est donc pas demandé. Le site reprend le texte du
fichier plutôt que d'afficher un trou.

La fragilité connue : l'identifiant de la ressource change à chaque millésime.
La veille la surveille pour que sa disparition se voie au lieu de se deviner.

**Le répertoire des logements locatifs sociaux (RPLS) proprement dit n'est pas
intégré** : le fichier national par commune n'est pas servi par une interface
requêtable joignable, et l'inventaire SRU couvre déjà les communes où
l'obligation — et le débat — existent.

### Ce qui est commandé ✔

Les données essentielles de la commande publique disent à quoi une collectivité
passe commande. C'est la forme la plus concrète de « où va l'argent » : un
objet, une date, un montant. Le site montre les marchés de la commune, puis
ceux de chacun de ses syndicats — qui dépensent souvent davantage et que
personne ne pense à regarder. 13 473 acheteurs du bloc communal sont couverts,
sur 379 986 marchés notifiés depuis 2023.

La jointure est sûre : `acheteur_id` est un SIRET dont les neuf premiers
chiffres sont le SIREN, et le site connaît déjà le SIREN de chaque commune
(découpage Etalab) comme de chaque groupement (BANATIC).

**Ce qui a demandé le plus de discernement, c'est de refuser le total.** Un
accord-cadre déclare un plafond, et chacun de ses lots le redéclare en entier :
sept marchés parisiens portent 21 M€ chacun pour un seul accord. Additionner
les 661 873 marchés attribue 185 Md€ au seul bloc communal en trois ans —
davantage que la commande publique française entière. Le chiffre aurait été
faux d'un ordre de grandeur, et personne ne l'aurait vu. Le site affiche donc
les lignes et pas de somme, et dit pourquoi.

Deux limites de plus sont dites plutôt que corrigées : un même marché figure
parfois deux fois sous deux libellés — le recensement n'est pas dédoublonné à
la source, et un rapprochement approximatif serait une devinette ; et le
recensement n'est complet que depuis 2023. Deux corrections seulement sont
appliquées, parce qu'aucune ne peut rien abîmer : `¿` tient lieu d'apostrophe
dans 3 603 objets, toujours entre deux lettres ; et les octets 0x80 à 0x9F de
Windows-1252 arrivent lus comme du Latin-1, donc comme des caractères de
commande — « GROS UVRE », « DACTIONS » — dans 1 783 objets sur
369 872. Un caractère de commande n'a aucune raison d'être dans un libellé, et
la table de Windows-1252 dit exactement lequel était visé.

### Les 88 % de marchés qu'on ne montrait pas ✔

Le fichier du département ne portait que les cinq marchés les plus récents de
chaque acheteur : **49 804 lignes sur 419 052**, et la mention « les 5 plus
récents » ne menait nulle part. Vichy Communauté en a 325, la ville de
Marseille 5 523 — un lecteur ne pouvait en voir cinq.

La suite de chaque liste a désormais son propre fichier, chargé au clic :
**6 670 fichiers, 45 Mo, 2 ko dans le cas médian**. Un fichier par acheteur et
non par département, parce qu'on ouvre la liste d'un acheteur, jamais celle de
tout un département — et 2 ko à télécharger au lieu de 1,5 Mo. Les cinq
premiers n'y sont pas répétés : le client les a déjà, et les redonner aurait
coûté cinq mégaoctets pour rien.

Côté panneau, le bouton se déplie par vingt-cinq et dit toujours combien il
reste : « voir les 295 autres ». Une liste de 5 523 marchés dépliée d'un coup
ne se lit pas, et fige le panneau sur un téléphone. Le décompte lui-même
informe : c'est lui qui donne la mesure de ce qu'une collectivité commande.

Le site passe ainsi de 36 000 à près de 43 000 fichiers, ce qui allonge
l'envoi FTP complet sans changer le poids de la page : qui ne clique pas ne
télécharge rien de plus.

### Une page par commune ✔

Le panneau « chez vous » répondait déjà, mais il ne répondait qu'à qui
exécutait le JavaScript et savait qu'il existait. 34 875 communes n'avaient
aucune adresse propre : rien à envoyer à un voisin, rien à indexer, rien à
ouvrir depuis un moteur de recherche.

Chaque commune a désormais sa page statique, `/commune/03165` pour
Le Mayet-de-Montagne, construite au build à partir des mêmes fichiers que le
panneau. Le verdict — qui exerce réellement chaque compétence — a été sorti
dans `src/modele/verdict.ts` pour que les deux rendus ne puissent pas diverger :
une seule fonction, deux appelants.

Le coût est réel et il est mesuré : **35 954 fichiers, 455 Mo, 108 secondes de
build**, environ 10 Ko par page, et de l'ordre d'une demi-heure de miroir FTP
complet. Le déploiement est passé à huit transferts parallèles pour tenir.

Le plan de site suit la même arithmétique : un index, un plan des pages du
réseau, puis un plan par département. Un fichier unique serait sous la limite
de 50 000 URL, mais sans aucune marge.

### Les comptes du département et de la région ✔

Le site nommait le département à chaque écran — le collège, la route, le revenu
de solidarité active, l'aide à l'autonomie — sans jamais montrer ce qu'il
dépense. Un lecteur pouvait connaître les six repères financiers de sa commune
de 1 400 habitants et rien de l'échelon qui décide de son collège.

Les mêmes agrégats de l'OFGL sont désormais lus pour les 97 départements et les
17 régions qu'il publie, sur huit exercices, et affichés sous les comptes
communaux avec la médiane de l'échelon. Deux précautions :

- **le budget principal seulement.** 230 391 lignes sur 318 638 sont des
  budgets annexes — un domaine, un laboratoire, un service d'incendie. Les
  additionner gonflerait tout sans rien expliquer.
- **« Impôts locaux » est retiré à ces deux échelons.** La part départementale
  de la taxe foncière est passée aux communes en 2021 ; départements et régions
  sont depuis compensés par une fraction de TVA, que cet agrégat ne porte pas.
  Il reste 65 € par habitant dans l'Allier contre 375 en 2020, et des valeurs
  *négatives* pour les régions — une écriture de restitution, pas un impôt.
  Afficher cela sous ce libellé ferait conclure qu'un département ne lève
  presque rien : vrai de l'agrégat, faux de ses recettes. Le repère est donc
  absent et la raison écrite dans le code qui l'écarte.

Les explications des repères ne sont pas recopiées non plus : celles de
`reperes.yaml` sont écrites pour une commune — « ce que l'État verse à la
commune » — et diraient autre chose que le chiffre affiché sous les comptes
d'un département.

### Cinq démarches de plus ✔

Le site savait décrire un permis de construire et une enquête publique, c'est-à-
dire ce qu'on subit. Il ne disait rien de ce qu'on demande. Cinq processus
comblent le trou, chacun avec ses leviers d'action et ses pièges :

- **inscrire un enfant à l'école** — la mairie inscrit, le directeur admet :
  deux actes, deux autorités, et un refus possible de chaque côté ;
- **demander le revenu de solidarité active** — le département décide, la
  caisse verse, France Travail accompagne. Écrire à la caisse pour contester
  fait perdre le délai ;
- **demander un logement social** — la date du premier enregistrement fixe
  l'ancienneté, et une part des logements est attribuée par des réservataires
  que le bailleur ne choisit pas ;
- **contester une facture d'eau** — le plafonnement après fuite n'est jamais
  automatique, et la médiation exige une réclamation écrite préalable ;
- **s'inscrire sur la liste électorale** — depuis 2019 le maire décide seul,
  le recours devant la commission de contrôle est un préalable obligatoire, et
  c'est le juge judiciaire qui tranche.

Deux acteurs et une compétence sont apparus avec eux : la Médiation de l'eau,
la commission de contrôle des listes électorales, et la tenue de la liste
électorale — une compétence que la commune exerce au nom de l'État, sans code
BANATIC, donc absente de la résolution territoriale et présente dans le réseau.

Les fiches `service-public.fr` sont enregistrées sous `service-public.gouv.fr` :
le portail a migré, les anciennes adresses redirigent.

### À quoi l'endroit est exposé ✔

Tout le reste du site dit qui décide. Ce bloc-là dit ce qui arrive — et c'est
la première question qu'on se pose en arrivant quelque part, bien avant de
savoir qui exerce la compétence voirie.

GASPAR, la base du ministère de la Transition écologique, tient en **une
archive de 8 Mo** : les risques recensés au dossier départemental, les
**247 141 arrêtés de catastrophe naturelle depuis 1982**, les 32 789 procédures
de plan de prévention et les documents d'information communaux. Un seul
téléchargement, là où l'interface par commune de Géorisques imposerait 34 875
appels.

**Deux listes, et le site refuse de les fondre.** Le dossier départemental
recense ce à quoi l'État estime la commune exposée ; les arrêtés disent ce qui
est arrivé. Au Mayet-de-Montagne, le premier retient le séisme et le feu de
forêt ; le second compte trois inondations, une sécheresse, une tempête et un
mouvement de terrain — aucun des deux risques recensés. Ce sont deux
instruments, l'un prospectif et l'autre constaté ; les rapprocher serait
tentant et faux. Le site les affiche côte à côte et dit qu'ils ne se recouvrent
pas.

Trois autres décisions :

- **Le nombre d'arrêtés ne vaut que comparé.** 34 699 communes sur 34 875 en
  ont au moins un : le chiffre brut ne distingue personne. La médiane
  nationale est de 6, et c'est elle qui donne son sens au chiffre local — Le
  Mayet-de-Montagne en compte exactement 6.
- **Les plans caducs sont écartés.** Seuls `Opposable` et `Prescrit` sont
  montrés : un plan caduc ne s'impose plus à personne, et l'afficher laisserait
  croire le contraire. « Opposable » est le mot qui compte — le plan vaut alors
  servitude d'utilité publique et s'impose aux permis, y compris à l'État
  (art. L562-4 du code de l'environnement).
- **L'absence de document d'information communal se dit, sans conclure.**
  9 744 communes sur 34 875 en ont publié un. Son absence ne dit rien des
  risques eux-mêmes, seulement que l'information n'a pas été faite — et le
  site distingue les deux cas, puisque l'obligation d'informer la population
  tous les deux ans ne pèse que là où un plan est prescrit ou approuvé.

Avec ce bloc viennent deux compétences que le graphe séparait mal : **l'État
prescrit la contrainte, le maire doit la faire connaître.** Un habitant qui
ignore laquelle est en jeu s'adresse presque toujours au mauvais des deux. Et
un processus, `s-informer-sur-les-risques`, dont les leviers portent les pièges
de forme habituels : l'état des risques doit dater de moins de six mois et
figurer dès l'annonce immobilière depuis 2023 ; le délai de déclaration après
un arrêté de catastrophe naturelle court depuis sa publication au Journal
officiel et non depuis le sinistre, et il est passé de dix à trente jours en
2023 ; et un particulier ne peut pas demander lui-même la reconnaissance —
seule la commune peut saisir le préfet, si bien que sans démarche du maire
aucun sinistré n'est couvert.

### Comment le conseil a été élu ✔

Le site nomme le maire. Il ne disait pas dans quelles conditions ce maire avait
été désigné — ce qui est la même question, posée en amont.

Les résultats du ministère de l'Intérieur, commune par commune, donnent trois
chiffres et **34 801 communes** couvertes : la participation, la part de
bulletins blancs ou nuls, et le nombre de listes en présence. Chacun rapporté à
sa médiane nationale, parce qu'un taux seul ne se discute pas — 57 % n'est ni
bon ni mauvais tant qu'on ignore que la médiane est à 63,2 %.

**Ce que le module ne collecte pas, et c'est la décision principale : les
nuances politiques.** Le fichier les porte, liste par liste. `07-risques.md`
est explicite : « relier une personne à une opinion, à un financement, à un
réseau » reste interdit, et la règle n'a pas été levée quand le site s'est mis
à nommer les maires — elle a été précisée. Le nom d'un titulaire est une donnée
d'annuaire ; sa couleur politique est autre chose. Le fichier des résultats par
commune ne porte d'ailleurs aucun nom de candidat : ils sont dans un fichier
séparé, que le site n'ouvre pas.

Ce qui reste est structurel, et parle de soi. Au Mayet-de-Montagne :
**56,8 % de participation, et 28,2 % de bulletins blancs ou nuls** — trois fois
la médiane nationale de 9,3 % — pour **une seule liste**. À Vichy, trois
listes : 50,5 % de participation et 3,2 % de blancs et nuls. Le rapprochement
se fait tout seul, et sans que le site ait à conclure quoi que ce soit.

Deux repères nationaux accompagnent chaque fiche : **23 681 communes sur
34 836 n'avaient qu'une seule liste au premier tour**, soit 68 % ; et 1 526
communes seulement ont connu un second tour. S'y ajoutent les sièges au conseil
municipal et **au conseil communautaire** — le poids de la commune là où se
décident les compétences transférées, que tout le reste du panneau décrit.

Le scrutin de 2026 est aussi le premier où toutes les communes votent au
scrutin de liste paritaire : la loi du 21 mai 2025 l'a étendu aux communes de
moins de 1 000 habitants, sept sur dix, et le panachage a disparu. Le processus
d'inscription électorale le dit.

### Les délibérations, sans recensement national ✔

C'est là que se décide ce que tout le reste du site décrit : une compétence
transférée l'a été par une délibération, un budget voté l'est en séance, un
marché est autorisé par une autorisation de signature. Le site montrait le
résultat sans jamais montrer l'acte.

**Il n'existe aucune consolidation nationale**, et la raison est juridique :
l'ordonnance n° 2021-1310 impose depuis le 1er juillet 2022 de publier les
actes en ligne — mais **sur le site de la collectivité**. Elle a dématérialisé
la publicité sans créer de dépôt central, et l'open data reste facultatif.

Ce qui existe, en revanche, c'est un **format commun** : le schéma SCDL
« délibérations ». Le collecteur s'y adosse, et se remplit par deux robinets :

- **la découverte**, par l'attribut de schéma que data.gouv expose — 211
  ressources aujourd'hui, ingérées sans qu'on ait à les connaître, et la
  couverture grossit d'elle-même ;
- **une liste déclarée**, pour les agrégateurs qui publient au format sans le
  déclarer sur leurs ressources. Mégalis Bretagne est le plus gros — la
  découverte seule le manquerait, et avec lui l'essentiel du volume.

Résultat : **570 916 délibérations depuis 2014, pour 1 260 collectivités** —
communes, intercommunalités, syndicats, un département et une région. Le
rattachement se fait par SIREN, exactement comme les marchés, si bien qu'une
délibération de la communauté d'agglomération ou du syndicat d'eau apparaît
sous la commune qu'elle engage.

**Le bloc ne vaut jamais zéro.** Une collectivité absente n'est pas une
collectivité qui ne délibère pas : c'est une collectivité qui ne verse pas ses
actes en données ouvertes, et la phrase de source le dit en toutes lettres. Ce
n'est pas la même chose que les subventions, où un total partiel aurait été un
chiffre faux ; ici, une liste absente est une liste absente.

**3 294 délibérations sont écartées** parce que leur objet nomme quelqu'un —
« cession de la parcelle AC 0151 à Madame X », « aide sociale à M. Y ». Ce sont
précisément celles qui statuent sur le cas d'une personne. Le filtre réutilise
le motif qui interdit déjà un nom dans `contenu/`, désormais dans
`src/modele/civilites.ts` pour que les deux usages ne divergent pas. Il est
grossier — un nom sans civilité lui échappe — et il ne remplace pas la
précaution qui vaut pour tout le bloc : **le site relaie un intitulé et un
lien, jamais le document**, qui reste chez la collectivité qui l'a publié.
C'était la réserve de `07-risques.md` sur les délibérations : elle visait
« republier et indexer », et lier ne fait ni l'un ni l'autre.

Deux défauts que le premier essai a révélés, et qu'aucune relecture de code
n'aurait attrapés : un producteur écrit en point-virgule et un autre en
virgule — le délimiteur se tranche sur l'en-tête ; et un fichier est en
Windows-1252 quand tous les autres sont en UTF-8 — le décodage strict échoue
sur ces octets, et c'est ce qui les signale, sans avoir à deviner.

Un troisième est resté tel quel, après vérification de la source : un
producteur retire les apostrophes de ses intitulés — « en application de
larticle L2122-22 ». Le réparer demanderait de distinguer « larticle » de
« larve », donc un dictionnaire. Le site rend l'intitulé tel qu'il a été
publié, comme il rend les majuscules sans accents des marchés publics.

### Les subventions aux associations ✔ *(revenues par une autre porte)*

Elles avaient été écartées : publiées collectivité par collectivité, sans
agrégat national, elles ne permettaient pas de reconstituer un total qui ne
soit pas trompeur. Le collecteur écrit pour les délibérations a changé la
donne — il ingère **tout jeu conforme à un schéma du socle commun**, sans
qu'on ait à connaître les producteurs, et le schéma « subventions » existe au
même titre que celui des délibérations.

La mécanique commune est sortie dans `scripts/donnees-ouvertes.ts` : détection
du délimiteur, détection de l'encodage, découverte par attribut de schéma.
Trois précautions qu'un fichier réel a exigées chacune, et qui servent
désormais deux collecteurs au lieu d'un.

**Aucun total n'est affiché, et cette fois la raison est dans le texte.** Le
décret n° 2017-779 n'impose la publication qu'au-dessus de **23 000 €**, et
seulement pour les collectivités de plus de 3 500 habitants employant plus de
cinquante agents. Certains producteurs publient tout, d'autres s'en tiennent
au seuil — le titre de leurs jeux le dit souvent : « subventions de
fonctionnement supérieures à 23 000 € ». Sommer les deux donnerait un chiffre
sous-estimé d'un facteur inconnu, variable d'une commune à l'autre. Le site
montre les lignes, les plus grosses d'abord, et dit pourquoi il ne les
additionne pas.

Deux découvertes en chemin :

- **Les trois quarts des lignes venaient de départements et de régions que le
  site ne savait pas rattacher.** Les collectivités territoriales portent un
  SIREN construit — `22` puis le code du département, `23` puis celui du
  département chef-lieu pour une région — et la règle a été vérifiée sur huit
  cas observés avant d'être écrite. Les collecteurs prennent désormais un
  prédicat plutôt qu'une liste figée, ce qui profite aussi aux délibérations :
  les assemblées départementales et régionales y entrent du même coup.
- **9 971 lignes sont perdues sans recours** : leur SIRET a été enregistré par
  un tableur en notation scientifique — `2,256E+13`. La précision est partie
  avec, et aucun traitement ne la rend. On le constate, on ne le devine pas.

Le mot-clé reste dans la veille : le jour où un agrégat national paraît, la
couverture cesse d'être une affaire de bonne volonté.

### Les obligations de publication ✔

La phase 2 bis listait « mentions légales, licence » sans que rien n'existe :
le pied de page affirmait un contenu « sous licence CC BY-SA 4.0 » qu'aucun
fichier du dépôt n'adoptait, et le README la donnait comme une « proposition ».

Ce qui est en place :

- **`LICENSE` pour le code, `LICENSE-CONTENU.md` (CC BY-SA 4.0) pour le
  contenu éditorial.** Le second est la licence de Wikipédia, ce qui est
  cohérent avec un projet qui relie plutôt qu'il ne réécrit. Le code, d'abord
  en MIT, est passé en **GNU AGPL 3.0** le 1er octobre 2026, titulaire
  MayetCo SAS, tant que personne d'extérieur n'y avait contribué : une
  licence permissive laissait n'importe qui en faire un service fermé. Les
  contributions passent désormais par `CONTRIBUTING.md`.
- **La licence de chaque jeu réutilisé, vérifiée une par une** plutôt que
  supposée : OFGL et DECP en Licence Ouverte v2.0, GASPAR et le répertoire des
  associations en Licence Ouverte, le découpage Etalab en Licence Ouverte
  également — ses codes postaux, autrefois sous ODbL, ne le sont plus.
  ~~Aucun ODbL~~ : ce n'est plus vrai depuis l'automne 2026 — voir « La
  licence de chaque jeu, affichée » plus bas. La seule obligation de la
  Licence Ouverte est de citer la source et sa date : chaque bloc de chiffres
  le fait déjà.
- **Une page `/mentions`** qui dit ce que le site sait de son lecteur — un
  site statique, aucune mesure d'audience, aucun cookie, une seule clé de
  stockage local pour la commune choisie — et qui **construit la liste des
  jeux réutilisés depuis la veille** plutôt que de la recopier : une liste
  écrite à la main vieillirait dès la source suivante.
- **L'identité de l'éditeur est du contenu, donc vérifiée par le build.**
  `contenu/editeur.yaml` la déclare, et `npm run publier` — ce que lance le
  déploiement — refuse de générer tant qu'un champ porte sa valeur d'attente.
  `npm run build` se contente d'un avertissement : l'obligation de l'article 6
  de la loi pour la confiance dans l'économie numérique naît de la mise à
  disposition du public, pas de l'écriture d'une fiche.

### Ce qu'une visite pesait vraiment ✔

Six blocs de données ont été ajoutés en quelques jours — risques, élections,
délibérations, subventions, comptes des échelons, marchés complets — sans que
personne mesure le cumul. La mesure, faite au navigateur sur
Le Mayet-de-Montagne, a donné **2 265 Ko pour une commune**, dont
**1 444 Ko pour le seul `index.json`** : les deux tiers du poids total.

Cet index est le catalogue des 34 875 communes, et il ne sert qu'à **chercher
par nom**. Or `trouverParCode` le chargeait entier pour résoudre un seul code
— c'est-à-dire à chaque arrivée sur une commune déjà choisie, par un lien
partagé ou par le choix mémorisé. Le catalogue de la France pour trois champs.

Le fichier du département porte déjà le nom et la population, et `resoudre`
allait le chercher juste après de toute façon. Il lui manquait les codes
postaux — trois kilo-octets par département — et le nom du département, sorti
dans un `deps.json` de deux kilo-octets. Le code INSEE donne le département
sans ambiguïté : vérifié sur les 34 875 communes avant d'écrire la règle.

**2 265 Ko → 826 Ko, soit 64 % de moins**, sans rien retirer du panneau.
L'index ne descend plus que si l'on ouvre la recherche.

**Un bug introduit et attrapé par la même mesure.** Ranger la structure du
département dès `trouverParCode` faisait passer la garde de `resoudre` pour
satisfaite, et les onze autres fichiers — finances, services, marchés,
risques — n'étaient plus chargés du tout. Le panneau s'affichait à moitié sans
rien signaler : 482 Ko et quatre blocs au lieu de neuf. Une relecture de code
ne l'aurait pas vu ; le compteur d'octets, si. La garde est désormais un
ensemble distinct, et son commentaire dit pourquoi.

Restait un chiffre que l'allègement ne pouvait pas corriger : le panneau
faisait **7 032 pixels de haut**, sept mètres de défilement sur un téléphone.
Ce n'était pas un poids, c'était une absence de navigation — traitée ci-dessous.

### Sept mètres de défilement, ramenés à un écran ✔

Jusqu'à douze blocs empilés, aucune hiérarchie, aucun moyen d'aller au dernier
sans passer par tous les autres. Au Mayet-de-Montagne, où neuf s'affichent, le
bloc « chez vous » mesurait **6 849 pixels** ; à Plouézec, qui publie en plus
ses délibérations et ses subventions, davantage encore.

Le remède n'est pas d'en retirer. Chaque bloc est désormais **replié derrière
son propre titre** — un `<details>` dont le résumé est le titre qui s'y
trouvait déjà, donc rien d'ajouté, rien de répété. Un **sommaire** de
pastilles, au-dessus, ouvre n'importe lequel et l'amène en haut de l'écran ;
le focus clavier suit, sans quoi la touche suivante repartirait du sommaire.

Un seul bloc reste ouvert : **qui exerce quoi**. C'est la réponse que le reste
du site ne sait pas donner sans connaître la commune, et la replier reviendrait
à cacher ce pour quoi on est venu. Il se referme comme les autres — un bloc
qu'on ne peut pas refermer redevient un mur.

| | Le Mayet-de-Montagne | Plouézec (12 blocs) |
| --- | --- | --- |
| Avant | 6 849 px | — |
| Après, à l'ouverture | 1 747 px | 2 242 px |
| Après, tout replié | 581 px | 641 px |

Mesuré au navigateur à 420 pixels de large, comme le reste : c'est la hauteur
réelle rendue, pas une estimation.

### Ce qui se crée en associations ✔

Le site disait ce que les institutions décident, dépensent, commandent et
versent. Il ne disait rien de ce qui se monte sans qu'aucune d'elles ait eu à
le décider — et c'est la forme d'organisation collective la plus répandue du
pays. Le répertoire national des associations le sait : **420 475 créations de
2020 à 2025, dans 27 541 communes**, dix au Mayet-de-Montagne.

**Un compte d'associations aurait été faux, et le site n'en publie pas.** Le
répertoire se lit en deux fichiers, et le ministère dit lui-même comment ils se
partagent : `waldec` porte les associations créées ou ayant déclaré un
changement depuis 2009, `import` celles créées depuis 1901 qui n'ont rien
déclaré depuis. Or `import` ne porte **aucun code INSEE** — seulement un code
postal, qui couvre plusieurs communes — et sa colonne de position marque encore
« active » des associations déclarées en 1903. Additionner les deux donnerait un
total faux dans les deux sens à la fois : trop haut par les dormantes, mal placé
par le code postal.

Une date de création, elle, est un fait daté. Les données le confirment : les
créations de `import` s'arrêtent en 2009 — 1 415 cette année-là, puis une
poignée de dates manifestement fautives, jusqu'à 2029. **Waldec est donc
complet pour tout ce qui se crée depuis 2010.** Le site compte des créations sur
une fenêtre de six années civiles complètes, les rapporte à mille habitants
(médiane nationale **5,3**, calculée sur toutes les communes peuplées, celles
sans création comprises), les répartit par domaine déclaré et nomme les quatre
dernières.

Trois choses qu'il ne reprend pas :

- **l'adresse.** Le siège d'une petite association est souvent le domicile de
  celui qui l'a déclarée. Le site en retient la commune, rien d'autre — ni la
  voie, ni le numéro, ni la civilité du dirigeant, que le répertoire publie
  pourtant ;
- **le jugement sur la vie de l'association.** Une dissolution se déclare, elle
  ne se constate pas ; le bloc dit qu'il compte ce qui s'ouvre ;
- **les intitulés qui nomment quelqu'un** — 334 écartés par le même motif qui
  interdit un nom dans `contenu/`.

Le rattachement a demandé une table, et le découpage la portait déjà. Onze pour
cent des créations ne tombaient sur aucune commune connue : quatre cinquièmes
parce que Paris, Lyon et Marseille déclarent par arrondissement, le reste parce
qu'une association déclarée à Annecy-le-Vieux porte encore le code d'avant la
fusion. Le fichier des communes d'Etalab nomme les deux — `commune` pour un
arrondissement municipal, `chefLieu` pour une commune déléguée ou associée — soit
**2 037 codes à reporter**. La perte tombe de 11,2 % à **0,02 %** : soixante-six
créations sur quatre cent vingt mille, dont onze sans code du tout. Écrire cette
table à la main aurait couvert les arrondissements et manqué les fusions.

**Trois départements n'ont aucun fichier, et ce n'est pas un trou.** Le
Bas-Rhin pèse vingt et une lignes dans tout le répertoire, la Moselle onze, le
Haut-Rhin deux — contre vingt-deux mille pour la Meurthe-et-Moselle voisine. En
Alsace-Moselle une association ne se déclare pas en préfecture : elle s'inscrit
au registre des associations tenu par le greffe du tribunal judiciaire, sous le
code civil local. Laisser le bloc absent se serait lu comme « on ne sait pas » ;
le panneau y affiche donc la phrase qui nomme l'institution qui tient le
registre. C'est exactement ce que ce site existe pour faire.

Le domaine vient de la nomenclature WALDEC, et **c'est le préfixe du code qui
fait foi, pas le rattachement déclaré** : sur ses 297 entrées, vingt se
contredisent — « cantines, restaurants d'entreprises » y est rangé sous la
représentation d'intérêts économiques, « amicale de sapeurs pompiers » sous un
parent que la table des parents ne nomme même pas. Le préfixe les range sous la
conduite d'activités économiques et sous la sécurité civile ; il tombe juste
dans les vingt cas.

La veille a gagné une nature de signal pour l'occasion. Le fichier est réécrit
au même nom à chaque millésime mensuel : un « 200 » n'y prouve rien, et c'est
exactement le ping que ce projet refuse. `fichier-date` lit la date de dernière
modification par une requête d'en-tête — on ne rapatrie pas 1,2 Go pour lire une
date — et alerte au-delà de six mois de silence.

Une visite au Mayet-de-Montagne passe de 826 à 885 Ko. Les triplets plutôt que
des objets, le mois plutôt que le jour et six domaines au lieu de tous ont ramené
le fichier du département de 77 à 54 Ko avant de l'ajouter.

### Le moteur du journal ✔

Le site répond « qui décide, combien, où ». Il ne répondait pas à « qu'est-ce
qui a changé depuis la dernière fois ? » — la question de celui qui habite là,
par opposition à celui qui découvre. Le journal est la matière de cette
réponse : **67 651 événements sur six mois**, dont trente au
Mayet-de-Montagne — cinq par mois, et presque tous intercommunaux.

**Il ne garde aucune mémoire, et c'est le choix qui structure le reste.** On
pourrait noter la date de première vue de chaque événement, pour classer un
flux par ordre de découverte plutôt que par ordre des faits : ce serait un état
à conserver entre deux ingestions, à faire grossir, et à réparer le jour où il
se désynchronise. Or **c'est le lecteur qui fait déjà ce travail** — un
agrégateur retient les identifiants d'entrée qu'il a montrés, si bien qu'un
marché notifié en juin mais publié en septembre lui apparaît comme nouveau même
daté de juin. Le journal reste donc une projection pure de la donnée du moment :
idempotente, incapable d'inventer un changement, et qui ne s'effondre pas quand
une source ne répond pas.

**Ce n'est pas non plus un diff des fichiers publiés**, et la raison est
mesurée : ce sont des vues tronquées — cinq marchés par acheteur, quatre
créations d'association par commune, deux cents dans les listes dites
complètes. Un diff signalerait comme nouveau ce qui vient d'entrer dans les cinq
premiers et manquerait ce qui en est sorti entre deux passages. Chaque
collecteur émet donc ses propres événements, puisque lui seul sait dater et
attribuer.

Fenêtre de six mois, plafond de douze par acteur **et par genre** — sans quoi
les cent marchés annuels d'une agglomération chasseraient ses délibérations. Un
événement d'acheteur est écrit une fois sous son SIREN : le marché d'une
agglomération est celui de ses cent quatre communes, et c'est au lecteur du
fichier de faire l'éventail. Les 68 495 lignes écrites pour 67 651 événements
retenus ne sont pas une erreur — un syndicat à cheval sur une frontière figure
dans les deux départements qu'il dessert.

| | Événements sur six mois |
| --- | --- |
| Associations créées | 26 003 |
| Marchés notifiés | 21 223 |
| Délibérations | 15 560 |
| Changements de maire | 5 708 |
| Subventions votées | 1 |

Dix méga-octets en tout, 1,4 Mo pour l'Ille-et-Vilaine, 398 événements pour
l'Allier. **Le poids d'une visite ne bouge pas** — 885 Ko : rien ne charge le
journal côté navigateur, il est là pour le flux et pour la page de commune, qui
se construisent au build.

`npm run verifier-journal` fixe les dix règles qui ne se voient pas : la
fenêtre, les deux plafonds, l'ordre, et le refus des dates futures — le
répertoire des associations porte onze créations datées de 2029, et une seule
occuperait la tête d'un flux pendant trois ans.

**Trois choses que le journal ne dit pas, et qui viennent des sources.** Une
seule subvention y figure : les producteurs publient tard et beaucoup ne datent
leur convention qu'à l'année, auquel cas elle n'entre pas plutôt que d'entrer au
premier janvier. Aucune catastrophe naturelle : l'arrêté le plus récent de
GASPAR date du 18 décembre 2025, l'archive du ministère a neuf mois de retard.
Et surtout, **aucun transfert de compétence** : BANATIC ne les date pas. Le jour
où une commune confie l'eau à son agglomération, rien dans la donnée ne dit
quand — c'est pourtant le changement que ce site devrait annoncer le premier, et
le repérer demandera un diff entre deux états du registre, justifié celui-là
puisqu'il n'y a aucune date à projeter.

### Une adresse recopiée la veille rendait déjà 404 ✔

Le journal a fait remonter une panne que rien ne signalait : sur six mois,
**soixante-douze délibérations dans toute la France**, pour mille trois cent
quatre-vingt-six collectivités qui publient.

La cause n'était pas le journal. Mégalis Bretagne — le plus gros agrégateur, et
le seul que la découverte par schéma ne voit pas — republie **chaque jour**,
sous un chemin qui porte l'horodatage de la publication. Les trois adresses
recopiées dans le collecteur rendaient 404 pour le millésime en cours : le site
montrait des délibérations qui s'arrêtaient au 31 décembre pendant que la source
publiait quotidiennement.

On nomme donc le jeu de données, jamais le fichier. `ressourcesDuJeu()` demande
ses ressources au moment de l'ingestion, par l'API v2 — plus légère que la v1,
et la seule des deux qui réponde depuis l'environnement de développement. Six
ressources résolues au lieu des trois figées, les millésimes 2021 à 2026 :
**586 022 délibérations au lieu de 496 110**, pour 1 400 collectivités, et
15 560 dans le journal au lieu de 72.

C'est le genre de panne pour lequel la veille existe, et qu'elle ne voyait pas :
elle surveillait le jeu de données, pas la validité des adresses que le
collecteur en avait recopiées. Ne plus rien recopier est le seul remède qui
tienne.

### Un flux par commune ✔

« Préviens-moi quand quelque chose bouge chez moi » est la seule demande
d'abonnement qui ait un sens ici. La réponse n'est pas le courriel : une
adresse est une donnée personnelle, elle veut un registre de traitement, un
double opt-in, un désabonnement, un responsable nommé — les quatre champs de
`contenu/editeur.yaml` sont encore à compléter — un expéditeur tiers, et
quelque chose qui tourne, là où le déploiement est un `lftp mirror` vers un
mutualisé. Elle renierait en une fois tout ce que les mentions légales
promettent.

Un site statique sait publier un **flux Atom**. Aucune adresse collectée, aucun
consentement à recueillir, aucun tiers, rien à faire tourner : le lecteur
s'abonne dans son agrégateur, qui va chercher le fichier comme il irait
chercher une page. **33 219 flux** — les communes où rien n'a bougé sur la
fenêtre n'en ont pas, parce qu'un flux vide ne s'abonne pas.

**Deux précautions décident si c'est déployable.** La première : `<updated>`
porte la date du fait le plus récent, jamais celle de la génération. Sinon les
trente-trois mille fichiers changeraient à chaque ingestion et l'envoi par FTP
repasserait de quelques minutes à plus d'une demi-heure — `mirror` ne transfère
que ce qui a changé, encore faut-il que l'inchangé reste identique à l'octet
près. La seconde : l'`id` d'une entrée est stable, et c'est lui qui dit à un
agrégateur ce qu'il a déjà montré. C'est ce qui permet au journal de n'avoir
aucune mémoire à tenir, et à un marché notifié en juin mais publié en septembre
d'apparaître comme nouveau tout en se rangeant à sa date.

**Le format a été resserré deux fois, sur mesure et non sur impression.**
Vingt entrées par flux et un lien répété dans chacune donnaient 287 Mo ;
quinze entrées et pas de lien quand l'entrée n'en a pas de propre — RFC 4287
l'autorise dès lors qu'elle porte un `content`, et le lien de tête y conduit
déjà — ramènent à 161 Mo. Puis le premier build complet a donné **1,1 Go et
76 552 fichiers**, pour un déploiement FTPS qui mettait déjà une demi-heure à
43 000. Deux causes :

- `/commune/03165/flux.xml` créait **33 219 dossiers**, soit 133 Mo de blocs et
  autant de commandes `MKD` en FTP, pour un chemin à peine plus joli.
  `/commune/03165-flux.xml` en crée zéro — `dist/` compte sept répertoires en
  tout — et le site nomme déjà ses plans de site ainsi ;
- la section de la page de commune pesait **4,4 Ko sur 16,1**, multipliés par
  34 875. C'est le raisonnement que cette page s'applique déjà à elle-même
  lorsqu'elle écarte les marchés et les courbes. Six lignes au lieu de douze :
  2,2 Ko, et la suite est dans le flux vers lequel la section conduit.

| | Avant | Après |
| --- | --- | --- |
| Poids de `dist/` | ~684 Mo | 889 Mo |
| Fichiers | ~43 300 | 76 552 |
| Répertoires | 7 | 7 |
| Durée du build | ~2 min 30 | 2 min 47 |

Les flux pèsent 161 Mo pour 33 219 fichiers, les sections de page 44 Mo. Un
envoi complet passe d'une demi-heure à environ une heure ; les suivants restent
de quelques minutes, puisqu'un flux dont la commune n'a rien vu bouger reste
identique à l'octet près.

La page de commune gagne la même liste, « ce qui a bougé récemment », et
déclare le flux dans son en-tête pour qu'un navigateur le trouve seul. Le
`.htaccess` sert ces fichiers en `application/atom+xml` plutôt qu'en XML
quelconque, sans toucher aux plans de site.

Au Mayet-de-Montagne, le flux ouvre sur l'aménagement de la place de la Mairie,
les compteurs d'eau télérelevés du SMEA et le gardiennage des bâtiments de
Vichy Communauté. Presque tout y est intercommunal — et c'est précisément ce
que personne ne regarde.

### Ce que pèse une commune dans son intercommunalité ✔ *(et un total refusé)*

Les sièges étaient déjà collectés et déjà affichés dans la carte&nbsp;; la page
de commune, elle, n'en disait rien. Elle le dit maintenant&nbsp;: quinze sièges
au conseil municipal du Mayet-de-Montagne, un au conseil de CA Vichy
Communauté.

**Le « sur combien » a été calculé, vérifié, et jeté.** Sommer les sièges de
toutes les communes membres donnait 53 pour Vichy Communauté&nbsp;; l'agglo en
publie **77**. La vérification a montré pourquoi&nbsp;: **vingt-quatre de ses
trente-neuf communes n'ont aucun siège dans le fichier des résultats**, et
toutes font moins de mille habitants. Sous ce seuil, les conseillers
communautaires ne sont pas élus au scrutin fléché — ce sont les conseillers
municipaux pris dans l'ordre du tableau, le maire puis les adjoints
(**article L273-11 du code électoral**). Le total était donc structurellement
sous-estimé, d'un montant qui varie d'une intercommunalité à l'autre. C'est
exactement l'agrégat que `CLAUDE.md` interdit de publier.

Le trou est devenu l'information. Là où le fichier ne porte pas de siège, la
commune ne se tait plus&nbsp;: elle explique qu'elle est représentée sans
élire ses représentants, et par qui. C'est plus utile qu'un nombre — et c'est
le sujet du site.

Le vrai total viendra du référentiel officiel, « Nombre de sièges à pourvoir
aux conseils municipaux et conseils communautaires », qui couvre toutes les
communes quel que soit leur mode de désignation. Son adresse est résolue, mais
le fichier n'a pas répondu depuis cet environnement au moment de l'écrire.

### « En fonction depuis » était faux ✔

Le site écrivait «&nbsp;Jean-Pierre RAYMOND, en fonction depuis mars 2026&nbsp;».
La formule se lit comme une ancienneté&nbsp;; elle n'en est pas une.

La vérification tient en une ligne&nbsp;: **les 34 743 maires nommés portent une
date de 2026, sans une exception**. Le répertoire national des élus remet le
compteur à chaque scrutin — la date qu'il publie est celle du mandat en cours,
et un maire reconduit depuis vingt ans y figure à la date des dernières
municipales. Le site écrit donc «&nbsp;**mandat en cours depuis** mars
2026&nbsp;», sur la page comme dans la carte, et la méthode explique pourquoi.

Le journal portait la même erreur, en pire&nbsp;: 5 708 événements intitulés
«&nbsp;Changement de maire&nbsp;» dont beaucoup sont des reconductions. Le
genre devient «&nbsp;**Élection du maire**&nbsp;», qui est vrai dans les deux
cas — le conseil élit son maire à sa première séance, reconduction comprise —
et le détail «&nbsp;prise de fonction&nbsp;» devient «&nbsp;début du
mandat&nbsp;». L'identité des entrées de flux ne change pas&nbsp;: elle repose
sur le rang du genre, pas sur son libellé.

### Le dénominateur a enfin une histoire ✔

Le site affichait «&nbsp;1 383 habitants&nbsp;» sans dire que la commune en
comptait **2 320 en 1931**. Or **tous ses autres chiffres sont par habitant** —
les comptes, les dotations, les créations d'associations, les droits de
mutation. Sans cette série, une dotation qui baisse se lit comme une décision
de l'État alors qu'elle suit souvent une population qui s'en va.

La source est le recensement lui-même&nbsp;: l'INSEE publie en un fichier de
sept méga-octets les populations communales **de 1876 à 2023**, ramenées à la
géographie en vigueur — ce qui règle d'avance le problème des fusions, puisque
c'est l'INSEE qui recompose les séries des communes nouvelles. **34 857 des
34 875 communes** du site y figurent.

Deux précisions que le bloc porte lui-même. **Trois définitions se succèdent
dans la même ligne**&nbsp;: population totale jusqu'en 1954, sans doubles
comptes jusqu'en 1999, municipale depuis. L'INSEE les publie comme une seule
série et c'est ainsi qu'on la rend, mais comparer les deux extrémités reste une
lecture de tendance, pas une soustraction exacte. Et le maximum est cherché sur
les **trente-sept** recensements du fichier, alors que la courbe n'en montre que
quatorze&nbsp;: le sommet du Mayet-de-Montagne est en 1931, une année que
l'échantillon ne porte pas.

La courbe a demandé une correction au tracé&nbsp;: **l'abscisse suit désormais
l'année et non le rang**. Sans cela, 1876→1901 aurait occupé la même largeur
que 2020→2023, écrasant un siècle pour étirer trois ans. Pour les séries
annuelles — les comptes, les droits de mutation — les deux coïncident et rien
ne change.

### De quoi un conseil est fait — sans nommer personne ✔

La question posée était bonne&nbsp;: la composition sociale d'une assemblée est
une information politique de premier ordre. La réponse ne demandait aucun nom.

Le répertoire national des élus publie **511 225 conseillers municipaux** avec
leur nom, leur date de naissance et leur profession. **Rien de tout cela
n'entre ici**&nbsp;: republier un annuaire indexable de cette taille n'est pas
le projet, et les mentions légales promettent le contraire. Ce qui entre est ce
qu'aucune liste de noms ne dirait — un effectif, une part de femmes, un âge
médian, huit compteurs&nbsp;:

> **Le Mayet-de-Montagne** — 15 élus, 47 % de femmes, âge médian 57 ans&nbsp;:
> 5 professions intermédiaires, 4 retraités, 2 artisans, 2 cadres, 1 employé,
> 1 ouvrier.
>
> **Vichy** — 35 élus, 49 % de femmes, âge médian 51 ans&nbsp;: **17 cadres**,
> 7 artisans, 7 retraités, 2 employés — **aucun ouvrier, aucun agriculteur**.

L'âge est donné avec son étendue, et non par la seule médiane&nbsp;: un conseil
de 57 ans de médiane dont le plus jeune a 28 ans et le plus âgé 73 ne ressemble
pas à celui où personne n'a moins de cinquante ans. La médiane le cachait.

Les huit groupes sont ceux de la **PCS 2003** de l'INSEE, pris au premier
chiffre du code comme les familles d'actes le sont au leur. Les quarante-deux
catégories du répertoire correspondent exactement aux quarante-deux de la
nomenclature, ce qui confirme le rattachement.

**Le répertoire décrit le conseil tel qu'il est, pas tel qu'il a été élu**, et
c'est une information en soi. Comparé au nombre de sièges à pourvoir du
scrutin&nbsp;: **32 767 conseils coïncident, 2 016 diffèrent**, et l'écart est
presque toujours négatif — un siège vacant qu'une démission ou un décès a
laissé. La page affiche donc l'effectif réel et nomme les sièges vacants.

Gain de côté&nbsp;: le répertoire porte les conseillers communautaires de
**toutes** les communes, y compris celles de moins de mille habitants dont le
fichier des résultats ne portait aucun siège. Espinasse-Vozelle affiche
désormais son représentant **et** l'explication de pourquoi il n'est pas élu.

**Ce qu'on refuse encore&nbsp;: le nombre total de sièges d'une
intercommunalité.** Compter les lignes du répertoire donne 81 pour CA Vichy
Communauté, qui en publie 77, et ne rattache ses élus qu'à 38 de ses 39
communes. Le nombre de représentants d'une commune, lui, est une donnée de
ligne et non un agrégat&nbsp;: il est repris tel quel.

Un défaut de lecture corrigé au passage. Le lecteur de CSV en flux décidait de
l'encodage en décodant le premier bloc amputé de quatre octets, pour éviter une
coupure au milieu d'un caractère — ce qui en recrée une ailleurs. Les
soixante-cinq méga-octets du répertoire, pourtant en UTF-8, repartaient donc en
Windows-1252 et toutes les colonnes accentuées devenaient introuvables. Le mode
«&nbsp;stream&nbsp;» d'un décodeur strict tolère une séquence incomplète en fin
de morceau&nbsp;: c'est exactement ce qu'il fallait.

### Qui écrit la règle de ce qui peut se construire ✔

Le site décrivait le permis de construire comme un acte du maire. C'est exact
de la signature, et faux de la règle appliquée&nbsp;: sur les **34 931 communes**
que l'enquête recense, **8 578 n'ont aucun document d'urbanisme local** (25 %)
et **10 141 relèvent d'une règle intercommunale** (29 %). Trois situations qui
n'ont rien de comparable pour un habitant, et qu'on découvrait jusqu'ici en
déposant un dossier.

> **Le Mayet-de-Montagne** — plan local d'urbanisme intercommunal sectoriel,
> approuvé le 31 mars 2022, porté par CA Vichy Communauté&nbsp;: ses règles sont
> votées par le conseil communautaire, où la commune a un siège.
>
> **Vichy** — plan local d'urbanisme communal de 2017, mais **la compétence est
> passée à l'agglomération**&nbsp;: c'est elle qui en votera la révision. Le
> fichier distingue les deux cas, le site aussi.
>
> **Agonges, Ainay-le-Château, et 8 576 autres** — aucun document&nbsp;: on ne
> construit en principe que dans les parties déjà urbanisées (art. L111-3 du code de
> l'urbanisme) et le préfet donne sur chaque permis un **avis conforme**, qu'un
> refus de sa part rend contraignant (art. L422-5). Les deux articles ont été
> vérifiés par recherche, Légifrance refusant les requêtes de cet environnement.

Quand une procédure est en cours, la page le dit et dit sa date de
prescription&nbsp;: c'est le seul moment où l'avis d'un habitant a encore prise
sur le texte, avant que l'enquête publique la clôture.

**Le Géoportail de l'urbanisme ne pouvait pas servir**&nbsp;: son interface
répond commune par commune, et trente-cinq mille appels ne sont pas une
ingestion. L'enquête **SuDocUH**, que la direction de l'habitat mène chaque
année auprès des directions départementales des territoires, publie le même
état des lieux en un seul classeur. Elle est annuelle et paraît avec quelques
mois de retard&nbsp;: la page ne prétend donc pas être à jour, elle dit jusqu'où
la donnée va — les approbations connues jusqu'au 10 janvier 2025, date lue dans
le fichier et non supposée.

Le jeu est désigné par son identifiant et la ressource par son intitulé, jamais
par son adresse&nbsp;: le classeur est redéposé sous une URL neuve à chaque
millésime. C'est la leçon de Mégalis, apprise une fois.

### Ce qui s'y construit, une fois la règle écrite ✔

L'autre moitié de l'urbanisme. Deux communes sous le même plan intercommunal ne
vivent pas la même chose selon que rien n'en sort ou que trente logements y sont
autorisés chaque année, et aucun document réglementaire ne le dit.

**Sitadel** publie, commune par commune et mois par mois depuis 2013, les
logements autorisés et commencés. Sur les dix dernières années pleines,
2016-2025&nbsp;: **4 311 126 logements autorisés** dans 33 694 communes, soit
431 000 par an — l'ordre de grandeur que le service statistique publie par
ailleurs, ce qui vaut vérification de la lecture.

> **Le Mayet-de-Montagne** — 29 logements autorisés en dix ans, 21,0 pour mille
> habitants contre 32,1 à la médiane des communes&nbsp;; 21 commencés (72 %),
> 25 maisons individuelles (86 %).
>
> **Vichy** — 1 539 autorisés, 61,3 pour mille&nbsp;; 769 commencés (50 %), et
> **86 maisons seulement** (6 %) — une ville qui construit en collectif.

**Trois précautions, reprises sur la page.** Un logement n'est pas un
permis&nbsp;: un permis d'immeuble en porte vingt, et c'est bien des logements
qu'on compte. La série est en *date de prise en compte*, le mois où
l'autorisation entre dans le système et non celui où le maire l'a signée. Et
autoriser n'est pas construire&nbsp;: les deux colonnes sont montrées à part,
parce que leur écart est l'information.

La fenêtre s'arrête à la dernière année **pleine**. Le fichier va jusqu'à
juillet 2026&nbsp;; afficher 2026 à côté de dix années entières se lirait comme
un effondrement de la construction, et ce serait faux.

### Ce qui est prélevé ici, et par qui ✔

Le site savait dire combien une commune dépense par habitant. Il ne savait pas
dire ce que son propriétaire paie, ni surtout **à qui**. Or la ligne « taxe
foncière » d'un avis d'imposition n'est pas un taux&nbsp;: c'est une somme de
taux votés par des assemblées différentes, et les séparer est exactement ce que
ce site existe pour faire.

> **Le Mayet-de-Montagne**, 39,24 % au total&nbsp;: 38,17 % pour la commune,
> 0,41 % pour l'intercommunalité, 0,21 % de taxes spéciales d'équipement,
> 0,45 % pour la gestion des milieux aquatiques. Médiane des communes&nbsp;:
> 40,34 %.
>
> **Vichy**, 48,88 %, avec une ligne de plus — 0,26 % pour des syndicats.

S'y ajoutent, sur la même base, les **ordures ménagères**&nbsp;: 14,76 % au
Mayet, perçus par l'intercommunalité. Le fichier dit *qui* perçoit, et la
réponse surprend — sur 34 873 communes, l'intercommunalité dans 24 199 cas, un
syndicat dans 203, et **la commune elle-même dans deux**. Les 10 468 restantes
n'ont pas de TEOM du tout&nbsp;: elles financent le service par une redevance
ou sur le budget général.

Puis la **taxe d'habitation des résidences secondaires** — celle sur la
résidence principale n'existe plus depuis 2023 — et la **cotisation foncière
des entreprises**, que sous fiscalité professionnelle unique la commune ne vote
plus et ne perçoit plus.

**La vérification.** Le total est la somme exhaustive des taux que la trace du
fichier déclare applicables au foncier bâti — commune, intercommunalité,
syndicats, TSE, TASA, GEMAPI. Testé sur Rennes&nbsp;: 45,66 % commune + 1,73 %
métropole + annexes = **47,703 %**, quand la valeur publiée ailleurs est
47,70 %. Testé sur Paris&nbsp;: 20,50 % pour la part communale, le chiffre que
la Ville affiche elle-même. Sans ces deux recoupements le total n'aurait pas
été publié.

**Un piège écarté.** Le taux communal a absorbé en 2021 l'ancienne part
départementale (article 16 de la loi de finances pour 2020)&nbsp;: le comparer à
celui de 2020 n'a aucun sens, et la page le dit plutôt que de laisser conclure
à un doublement. Le fichier compte sept cents colonnes aux noms opaques
(`E12`, `H52gGEMAPI`, `F71`)&nbsp;; aucune n'a été devinée — la trace publiée
avec le fichier les documente une à une, et c'est elle qui a servi.

### Ce qu'on trouve sur place, et ce pour quoi il faut partir ✔

Le site nommait les services publics d'une commune — ses écoles, ses
établissements de santé, ses guichets. Il ne disait rien de la boulangerie, de
l'épicerie, du médecin&nbsp;: ce n'est pas du service public, et c'est la
première chose qu'un habitant regarde.

La base permanente des équipements de l'INSEE recense 235 types d'équipements
ouverts au public, marchands compris. Surtout, elle les range en **gammes** —
proximité, intermédiaire, supérieure — et c'est ce classement-là que le site
reprend plutôt que d'inventer sa liste de « ce qui compte »&nbsp;: la gamme de
proximité est un objet statistique publié et daté, pas une opinion.

> **Le Mayet-de-Montagne** — 24 des 26 équipements de proximité, quand la
> médiane des communes est de 9&nbsp;: 9 infirmiers, 7 médecins généralistes,
> 5 boulangeries, 2 pharmacies, un bureau de poste, une bibliothèque, un
> collège. Manquent une agence immobilière et un boulodrome.
>
> **Agonges**, 250 habitants — 7 sur 26. Ni boulangerie, ni épicerie, ni
> médecin, ni école.

**Le piège qu'il a fallu écarter.** Compter par *type* faisait mentir la page&nbsp;:
Le Mayet a une école primaire, et « école maternelle » comme « école
élémentaire » apparaissaient alors comme absentes — deux écoles manquantes là
où il n'en manque aucune. L'INSEE publie précisément, pour cela, une colonne de
**regroupements**&nbsp;: les trois écoles n'en font qu'un, comme le bureau de
poste, le relais poste et l'agence postale. La présence et l'absence se
comptent donc par regroupement, et les 85 types suivis n'en forment que 74 —
26 de proximité, non 33.

C'est la seule liste du site qui affiche explicitement **ce qui manque**. Une
liste de ce qui existe ne dit pas pour quoi il faut prendre la voiture.

### Les fiches « à confirmer » : la relecture est finie ✔

Deux cent quatre attributions portaient `confiance: a_confirmer` — une
affirmation écrite mais jamais contrôlée contre sa source. C'était un nombre
dans cette feuille de route, et rien ne disait *lesquelles*.

**Les 37 acteurs sont faits.** Sept étaient faux ou imprécis, et c'est le
rendement de l'exercice&nbsp;:

| Fiche | Ce qui était écrit | Ce que dit le texte |
|---|---|---|
| Syndicat de SCoT | les PLU doivent s'y **conformer** | ils doivent être **compatibles** (L131-4) — un PLU peut s'en écarter sans en remettre en cause les orientations |
| DREAL | « c'est elle qui **autorise** » les installations classées | elle **instruit** et **inspecte** ; le préfet signe |
| SDIS | « dirigé opérationnellement par le **préfet** » | sous l'autorité du **maire ou** du préfet, selon le pouvoir de police (L1424-3) |
| DDT | instruit pour les communes **sans document d'urbanisme** | le critère est la **population**, dix mille habitants (L422-8) |
| Conseil d'école | « il est **consulté** » | il **vote** le règlement intérieur (D411-2) |
| Géomètre-expert | « le bornage **fait foi** » | c'est le **procès-verbal signé** par les voisins qui engage |
| Bailleur social | « sur des terrains largement publics » | non vérifié — remplacé par la liste des aides, elle documentée |

Trois précisions utiles au passage. Le **CCAS** est une personne morale
distincte de la commune et n'est obligatoire qu'au-dessus de 1 500 habitants —
Le Mayet-de-Montagne, 1 383, est en dessous. Le **versement mobilité** est dû à
partir de onze salariés, et seulement là où l'autorité organisatrice l'a
institué. Le **commissaire enquêteur** est désigné par le tribunal
administratif, non par le porteur du projet, et son rapport est public de droit.

Chaque fiche confirmée a gagné l'article qui la fonde&nbsp;: trente-deux pages
de référence sont entrées au contenu à cette occasion. Et la validation a fait
son travail pendant l'exercice — deux sigles employés sans entrée au glossaire,
refusés à la publication.

**`npm run relire`** transforme le reste en file de travail&nbsp;: pour chaque
fiche, l'affirmation exacte et les pages qui devraient la fonder. Toutes ne
finiront pas en `etabli` — un délai observé ou une pratique locale doit garder
sa réserve, et le site l'affiche plutôt que de la taire.

**La suite, sur les compétences, a appris quelque chose sur la méthode.** Trois
des erreurs corrigées sur les acteurs s'y répétaient mot pour mot — le service
d'incendie « sous l'autorité opérationnelle du préfet », les PLU qui doivent
« se conformer » au SCoT, l'instruction gratuite réservée aux « communes sans
document d'urbanisme ». Une formulation fausse recopiée d'une famille à l'autre
ne se voit pas en relisant une fiche&nbsp;: elle se voit en relisant la même
affirmation deux fois.

Et une **quatrième variante** de la même famille d'erreur est apparue&nbsp;: le
schéma régional « s'impose aux documents d'urbanisme locaux ». Il ne s'impose
pas. Ses **objectifs** sont pris en compte, ses **règles générales** respectées
en compatibilité (art. L4251-3), et il n'atteint le plan communal qu'à travers
le SCoT. Trois rapports juridiques différents dans une phrase de onze mots, et
c'est exactement la chaîne que ce site existe pour montrer.

Deux précisions valent d'être retenues. L'**intérêt communautaire** doit être
défini dans les deux ans suivant le transfert&nbsp;: à défaut, le groupement
exerce la compétence **en entier**. Le silence ne laisse donc rien à la commune,
il lui enlève tout. Et la **carte scolaire** relève du directeur académique
seul, la commune propriétaire de l'école n'étant qu'informée — ce que le
ministère écrit lui-même.

Deux leviers sont entrés au passage, tirés de la relecture des acteurs&nbsp;: le
**rapport annuel du délégataire**, dont l'assemblée « prend acte » sans
l'approuver et que la CADA tient pour communicable après occultation du secret
des affaires, et le **compte rendu annuel de la concession d'électricité**,
remis à l'autorité concédante — qui n'est pas la mairie là où la compétence a
été transférée, ce qui est précisément le piège.

**Les 41 compétences sont faites**, et la relecture y a trouvé autre chose
qu'une erreur&nbsp;: un **nœud en trop**. « Transports régionaux » disait
exactement ce que « Trains et cars régionaux » et « Transport scolaire » disent
déjà, en moins précis, et rien ne le référençait — ni processus, ni partage, ni
code BANATIC. Une région l'aurait affiché deux fois. Il est retiré.

Cinq précisions décident d'un droit, d'un refus, ou de l'adresse où écrire&nbsp;:

- l'**allocation personnalisée d'autonomie** s'arrête aux quatre premiers degrés
  de perte d'autonomie sur six&nbsp;; les deux derniers n'y ouvrent pas droit ;
- l'**intérêt communautaire** non défini dans les deux ans fait passer la
  compétence **entière** au groupement&nbsp;;
- le **plan de prévention des risques** approuvé vaut servitude d'utilité
  publique et s'impose directement aux permis, sans que le maire ait à le
  reprendre dans son arrêté&nbsp;;
- une **autorisation d'activité de soins** est signée par le directeur général
  de l'agence régionale de santé — une fermeture de maternité ne se plaide ni en
  mairie ni au département&nbsp;;
- la **clé de répartition d'une dotation** ne « se décide » pas dans les
  ministères&nbsp;: la loi la fixe, l'administration la calcule. On conteste un
  calcul devant le juge, pas un choix.

Deux fiches gagnent le **nom de l'autorité** plutôt que celui de
l'institution — le directeur académique pour la carte scolaire, le directeur
général de l'agence pour les soins. C'est à quelqu'un qu'on écrit, pas à un
sigle.

**Les 15 flux ensuite**, et la même mécanique&nbsp;: deux des erreurs déjà
corrigées y revenaient une **cinquième** fois — les pompiers « que le préfet
dirige en opération », le schéma « auquel leurs PLU devront se conformer ». Une
phrase fausse se recopie cinq fois avant qu'on la relise une.

Ce que la vérification a ajouté&nbsp;:

- la **taxe d'aménagement** a **trois** parts, pas deux&nbsp;: la fiche oubliait
  la part régionale d'Île-de-France ;
- le **versement mobilité** pèse environ **la moitié** des recettes des
  autorités organisatrices (Cerema), là où la fiche disait « souvent plus que la
  recette des billets » ;
- la **TEOM** partage la base de la taxe foncière, et son produit **ne doit pas
  être disproportionné** au coût du service — la délibération qui s'en écarte
  est illégale, et depuis la loi de finances pour 2019 le dégrèvement n'est plus
  supporté par l'État mais par la collectivité. Le levier qui en découle est
  écrit&nbsp;;
- la **redevance de concession** a deux parts nommées par le contrat&nbsp;: l'une
  finance le contrôle que l'autorité exerce sur le concessionnaire, l'autre les
  travaux qu'elle conduit elle-même.

Et une abstention&nbsp;: la part du billet dans le coût d'un réseau de transport
reste écrite « minoritaire », sans chiffre. Les taux publiés varient trop d'une
agglomération à l'autre et selon le périmètre retenu — charges d'exploitation ou
coût complet — pour qu'un nombre unique soit honnête.

**Les processus ont d'abord imposé une règle.** Les onze portaient leur niveau
de confiance indépendamment de leurs étapes&nbsp;: un processus pouvait se
déclarer établi pendant que cinq de ses six étapes restaient à vérifier. Or
c'est l'étape qui porte le délai, et le délai est ce qu'un lecteur vient
chercher. `npm run valider` refuse désormais un processus établi dont un
élément reste à confirmer, et `npm run relire` affiche ce qui bloque chacun.
La réciproque n'est pas imposée&nbsp;: un processus dont toutes les étapes sont
vérifiées peut rester `a_confirmer` si son ordonnancement ne l'est pas.

**Deux processus entiers sont relus.** « Demander un document administratif »
d'abord&nbsp;: les quatre délais tiennent, dits par la CADA elle-même — un mois
de silence vaut refus, deux mois pour la saisir, un mois pour son avis, et sa
saisine conditionne le recours au juge. Une précision manquait, ajoutée&nbsp;:
après l'avis, le silence de l'administration pendant deux mois vaut nouveau
refus, et c'est lui qu'on attaque.

« S'inscrire sur les listes électorales » ensuite, où une **erreur** attendait.
La fiche disait que « tout électeur de la commune peut être désigné assesseur ».
C'est l'inverse du mécanisme&nbsp;: ce sont les **candidats** qui désignent,
parmi les électeurs du **département**&nbsp;; la commune ne prend les siens qu'à
défaut. La formulation décourageait exactement les gens qu'elle aurait dû
appeler — un habitant du village voisin peut tenir un bureau de vote.

Trois délais y ont été chiffrés, là où la fiche renvoyait au vague&nbsp;: cinq
jours pour la décision du maire, **cinq jours** pour la contester devant la
commission — « les délais indiqués sur la décision », disait-elle —, et le
**troisième jour précédant le scrutin à dix-huit heures** pour se faire
désigner assesseur. Et une surprise confirmée&nbsp;: passé dix jours, la liste
d'émargement devient une archive fermée **cinquante ans**, parce qu'elle révèle
qui est allé voter.

**Le permis de construire**, troisième processus relu, a rendu deux
corrections qui vont toutes deux dans le sens du citoyen.

La première était une contradiction interne&nbsp;: une demande de pièces
manquantes « suspend l'instruction **et** fait repartir le compte à rebours ».
Ni l'un ni l'autre. Le dossier est **réputé complet** si la mairie n'a pas
notifié la liste dans le mois du dépôt, et une demande faite après ce mois **ne
décale plus rien** — l'administration ne peut pas repousser sa propre échéance
en réclamant tard.

La seconde tient à un détail du panneau. Un recours doit être notifié au
bénéficiaire du permis dans les quinze jours, sous peine d'irrecevabilité —
c'est ce que la fiche disait. Ce qu'elle ne disait pas&nbsp;: **si le panneau ne
mentionne pas cette obligation, l'irrecevabilité n'est pas opposable**. Le
voisin qui photographie le panneau le fait donc pour deux raisons, et la
seconde peut sauver son recours.

**L'enquête publique** a obligé à toucher au modèle. Sa durée ne peut pas être
inférieure à trente jours quand le projet est soumis à évaluation
environnementale — et la fiche l'annonçait comme un délai « indicatif ». Un
plancher n'est pas un plafond&nbsp;: le lecteur en déduisait qu'il pouvait être
raccourci, quand c'est le contraire. Le schéma a donc gagné une quatrième
nature de délai, `minimum_legal`, qui s'affiche « délai minimum prévu par les
textes — il ne peut pas être plus court ». L'avis de publicité, lui aussi un
plancher de quinze jours, en relève également.

Deux autres corrections sur ce seul processus&nbsp;:

- le résumé promettait « **le seul** moment où la loi organise votre prise de
  parole ». C'est faux — la concertation préalable et la participation par voie
  électronique en sont d'autres. L'enquête reste le plus **formel**&nbsp;;
- « passer outre un avis défavorable fragilise la décision devant le juge »
  sous-estimait beaucoup&nbsp;: après des conclusions défavorables, le juge des
  référés **suspend** dès qu'un moyen fait naître un doute sérieux, **sans**
  condition d'urgence à démontrer. Et une collectivité qui veut passer outre sur
  son propre projet doit le réitérer par délibération motivée.

**Les sept processus restants ont suivi.** Ce qu'ils ont rendu, dans l'ordre
où il faut le savoir&nbsp;:

- **Contester une délibération** décrivait l'**ancien régime**. L'ordonnance du
  7 octobre 2021, en vigueur depuis le 1er juillet 2022, a supprimé l'affichage
  du compte rendu sous huit jours au profit de la publication du procès-verbal,
  électronique là où la commune a un site. Le piège qui en découle est ajouté,
  et c'est le plus coûteux&nbsp;: le procès-verbal n'est publié qu'une fois
  **approuvé**, à la séance suivante, quand le délai de recours contre la
  délibération court déjà depuis sa propre publication. Le document qui donne
  les motifs arrive après la fenêtre pour s'en servir.
- **Inscrire un enfant à l'école** nommait le mauvais accord. Ce n'est pas
  celui de la commune d'accueil qui commande, c'est celui du maire de la commune
  de **résidence**, parce qu'il commande sa participation aux frais — et c'est
  sur ce coût qu'un refus se fonde presque toujours. L'article L212-8 prévoit
  **trois cas** où la participation est due sans cet accord&nbsp;: fratrie déjà
  scolarisée, obligations professionnelles des parents sans garde sur place,
  raisons médicales. Ce ne sont pas des arguments pour convaincre, ce sont les
  cas où l'argument du coût tombe.
- **Le RSA**&nbsp;: contester un indu a un **effet suspensif**, la récupération
  s'arrête pendant l'examen du recours. Beaucoup subissent les retenues en
  croyant devoir payer d'abord. Et la suspension de l'allocation est
  **réversible**&nbsp;: reprendre ses engagements la fait lever, avec
  régularisation des sommes retenues — ce qu'une notification de suspension ne
  dit pas.
- **Le budget communal** a gagné trois chiffres et deux conséquences. Le débat
  d'orientation budgétaire est une **formalité substantielle**&nbsp;: un budget
  adopté sans lui est illégal, c'est un moyen de recours. Et dès la saisine de
  la chambre régionale des comptes, le conseil **ne peut plus délibérer** sur
  son budget&nbsp;; c'est le préfet qui l'arrête. La commune perd la main, ce
  que « le préfet saisit la chambre » ne laissait pas voir.
- **Demander un logement social**&nbsp;: le contingent de l'État représente
  **30 %** du parc de chaque organisme. Relancer le bailleur pour un logement
  réservé ne sert à rien, et la fiche ne chiffrait pas la part. Le droit au
  logement opposable, lui, a des dents&nbsp;: faute de proposition, le tribunal
  administratif peut condamner l'État à une **astreinte**.
- **Contester une facture d'eau** est la **première fiche juste de bout en
  bout** — sept étapes, six leviers, rien à corriger. Les onze précédentes
  portaient toutes au moins une inexactitude.
- **S'informer sur les risques**, enfin, a rendu une correction et une
  abstention. Les dispositions d'un plan de prévention rendues opposables par
  anticipation **tombent si le plan n'est pas approuvé dans les trois ans** —
  une contrainte anticipée n'est pas définitive. Et l'affirmation qu'elles
  n'ouvrent « aucun droit à indemnisation » a été **retirée**&nbsp;: le principe
  existe, mais il n'a pas été vérifié ici, et la fiche n'en a pas besoin.

**Reste zéro fiche.** Deux cent quatre attributions écrites sans contrôle,
deux cent quatre relues contre leur source. Ce que l'exercice a appris tient en
une phrase&nbsp;: *une formulation fausse se recopie avant qu'on la relise.* Le
service d'incendie « sous l'autorité opérationnelle du préfet » et les PLU qui
doivent « se conformer » au SCoT sont apparus **cinq fois** chacun, dans trois
familles de nœuds différentes. Aucune relecture fiche par fiche ne les aurait
vus&nbsp;; c'est la deuxième occurrence de la même phrase qui les a trahis.

**Un levier repéré pendant la relecture a été écrit ensuite**, sur « contester
une délibération »&nbsp;: la **réclamation fiscale**. Une délibération qui fixe
un taux d'imposition se conteste deux fois — par le recours pour excès de
pouvoir, deux mois, et par la réclamation contre son propre avis d'imposition,
recevable **jusqu'au 31 décembre de l'année suivant la mise en recouvrement du
rôle**. La seconde voie est bien plus longue, et c'est la seule qui rende de
l'argent. Le piège est net&nbsp;: l'annulation obtenue par un autre contribuable
**ne rouvre pas votre délai**, parce que le juge qui censure la délibération ne
crée pas un « événement » au sens fiscal — le Bulletin officiel des finances
publiques l'écrit en toutes lettres. Qui n'a pas réclamé pour son propre compte
ne rattrape rien.

**Et un dernier défaut de la même famille a été transformé en règle.** Quatre
pages de référence annonçaient un article dans leur titre — « art. R600-1 et
R600-2 », « art. L424-2 », « art. A424-15 et s. », « art. 9 » — en renvoyant à
la racine du code ou du décret. Le lecteur qui suivait le lien pour vérifier
tombait sur un sommaire, ce qui vide de son sens la règle « on cite l'article
qui fonde l'affirmation ». `npm run valider` refuse désormais un renvoi à
Légifrance qui nomme un article sans le pointer. La règle a trouvé la quatrième
occurrence toute seule, à la minute où elle est entrée.

Au passage, les deux articles du contentieux de l'urbanisme ont été
**séparés**, parce qu'ils ne disent pas la même chose&nbsp;: R*600-1 impose la
notification du recours sous quinze jours à peine d'irrecevabilité, R*600-2 fait
courir le délai des tiers du premier jour d'une période continue de deux mois
d'affichage. Chaque affirmation cite maintenant celui des deux qui la fonde.

Ce qui reste vrai après coup&nbsp;: `npm run relire` ne repartira pas de zéro.
Chaque fiche porte un `perime_apres_mois`, et la file se remplira d'elle-même
au fil des péremptions. C'est le but — une relecture qui revient, pas une
campagne qu'on termine.

### Le douzième processus : faire évoluer le PLU ✔

Le plan local d'urbanisme était le seul document du site que rien ne reliait.
Un document ne s'attache au graphe que par le processus qui le produit, et
celui-là n'existait pas&nbsp;: le site montrait le permis qui applique la règle,
jamais l'écriture de la règle.

Il a fallu commencer par vérifier le droit en vigueur, et bien en prendre&nbsp;:
la **loi du 26 novembre 2025** a supprimé la révision allégée et la modification
simplifiée, ses dispositions de planification s'appliquent depuis le
**26 mai 2026**, et **pas** aux procédures engagées avant cette date. Une fiche
écrite de mémoire aurait décrit quatre procédures là où il en reste deux — la
même erreur que « contester une délibération » portait sur l'ordonnance de 2021.

Ce que la fiche apporte, et qu'aucune page officielle ne met côte à côte&nbsp;:

- **le choix de la procédure n'appartient pas à la collectivité.** Changer les
  orientations du projet d'aménagement et de développement durables impose la
  révision&nbsp;; tout le reste relève de la modification. C'est l'objet visé qui
  décide de la lourdeur — et donc de la longueur de la fenêtre offerte au
  public&nbsp;: des années pour l'une, **un mois** pour l'autre ;
- **la délibération de prescription est le document à lire en premier.** Elle
  fixe les objectifs de la révision *et* les modalités de la concertation, qui
  n'ont aucune forme imposée par la loi. Un objectif qui n'y figure pas ne sera
  pas traité&nbsp;; une observation déposée ailleurs que là où elle l'indique peut
  n'être jamais enregistrée ;
- **sous plan intercommunal, le conseil municipal a une prise chiffrée.** Son
  avis défavorable sur les orientations d'aménagement et de programmation ou sur
  les règles qui concernent directement la commune oblige le conseil
  communautaire à délibérer de nouveau, et à réunir **les deux tiers** des voix
  pour passer outre. C'est le seul endroit du droit de l'urbanisme où une
  commune pèse contre son groupement, et un habitant qui n'a pas de prise sur le
  conseil communautaire en a une sur le sien ;
- **le silence des personnes publiques associées ne bloque rien**&nbsp;: trois
  mois, puis avis réputé favorable ;
- et le piège qui ferme tout&nbsp;: passé **six mois** à compter de la prise
  d'effet du plan, un vice de forme ou de procédure ne peut plus être soulevé par
  voie d'exception contre un permis. Deux défauts y échappent — l'absence de mise
  à disposition du public, et la violation des règles de l'enquête publique.

### Le Géoportail de l'urbanisme : approuvé n'est pas opposable ✔

L'enquête SuDocUH dit quel document couvre chaque commune, mais elle est
annuelle&nbsp;: elle connaît les approbations jusqu'à sa clôture — **le
10 janvier 2025** pour le millésime en place — et rien au-delà. Le Géoportail,
lui, est alimenté au fil de l'eau par les collectivités.

Le standard CNIG distingue deux états que le langage courant confond, et c'est
toute la valeur de la collecte&nbsp;:

- **« opposable »** — le document est approuvé *et* a fait l'objet de toutes les
  transmissions et publicités nécessaires. C'est lui qui fonde un permis
  aujourd'hui ;
- **« approuvé »** — la délibération est prise, ces formalités ne sont pas
  achevées, **le document ne s'applique pas encore**.

Le Mayet-de-Montagne est le cas d'école. SuDocUH donne un plan intercommunal
sectoriel approuvé le 31 mars 2022. Le Géoportail porte, en plus, un plan
intercommunal de Vichy Communauté approuvé le **8 janvier 2026**, encore à
l'état « approuvé », couvrant **quinze** des trente-neuf communes du
groupement — et son règlement est en ligne. Dire que ce plan s'applique serait
faux&nbsp;; ne rien dire laisserait un habitant préparer son projet sur un texte
en sursis. La fiche de commune dit les deux, dans cet ordre.

**Trois pièges ont été trouvés en route, et chacun aurait publié un faux.**

1. **`partition` n'est pas la clé d'un document.** C'est un *lot de dépôt*&nbsp;:
   la direction départementale des territoires de l'Allier a versé cent
   trente-neuf documents sous la seule `DU_03053`. Joindre là-dessus faisait
   d'une carte communale de 2016 un document couvrant **cent vingt-neuf
   communes**, et l'attribuait au Mayet-de-Montagne, qui relève d'un plan
   intercommunal. La vraie clé est `idurba`.
2. **Les deux sources ne mesurent pas la même date.** Sur les 16 108 communes
   dont les deux connaissent le document opposable, elles s'accordent sur le
   **type** dans 86 % des cas mais sur la **date** dans 20 % seulement — parce
   que le Géoportail date la *dernière procédure ayant fait évoluer le
   document*, fût-ce une modification du seul règlement écrit. Le site ne publie
   donc pas l'opposable du Géoportail&nbsp;: il lui manque en outre plus de la
   moitié des communes que SuDocUH situe.
3. **L'état « approuvé » seul ne veut rien dire.** Le fichier en porte 7 536,
   dont plus de sept cents antérieurs à 2020 — des lignes jamais repassées à
   « opposable » — et des dates à `00000000`, une à 2035. Le filtre retenu n'est
   pas un seuil choisi&nbsp;: **on ne garde que ce qui est postérieur à l'horizon
   déclaré par SuDocUH**. En deçà, les deux sources ont eu la même occasion de
   voir le document et n'en disent pas la même chose — sans moyen de trancher,
   le site se tait. Il reste **4 809 communes**, toutes 2025 ou 2026.

Coût&nbsp;: trois couches, 69 643 lignes, **sept secondes**. La source entre à la
veille, et un défaut d'accord révélé au passage est corrigé — « une carte
communale, **approuvé** […] **Il** est voté » était écrit au masculin pour le
seul document féminin de la liste.

**Ce qui n'est pas fait, et ce qu'il en coûterait.** La couche `zone_urba`
porte, zone par zone, le libellé long et **jusqu'à la page du règlement** qui la
décrit — `200071363_reglement_20260108_A.pdf#page=38`. C'est la « lecture
assistée du PLU » de la phase 4, pour le prix d'une ingestion. Mesuré&nbsp;:
**1 341 261 entités**, environ 1,1 Mo par page de cinq mille, quelque **290 Mo**
en tout, et une vingtaine de secondes par page en pagination profonde. Faisable,
pas gratuit. Et une limite qui n'est pas de volume&nbsp;: un zonage se rapporte
au **document**, pas à la commune. Sans géométrie, on ne peut pas dire laquelle
de ces zones couvre une adresse — et le laisser croire serait pire que se taire.

### Le critère de fin, mesuré pour la première fois ✔

Il était écrit en 2026 et jamais éprouvé. La mesure, le 23 septembre&nbsp;:

```
196 nœuds, 555 arêtes
d'un seul tenant : 38 220 paires atteignables sur 38 220 — 0 nœud isolé
diamètre 7 · à trois clics ou moins : 62,0 % des paires
   hors échelon État : 71,6 %        échelon État seul : 50,0 %
```

La moitié « sans impasse » est acquise. La moitié « trois clics » ne l'est pas,
et la poursuivre telle quelle serait une erreur de cadrage&nbsp;: entre 196
nœuds, trois sauts pour toutes les paires demandent une densité qu'aucun réseau
lisible n'a. Le contrôle la tient donc en cliquet, avec un plancher à 60 % — deux
points sous la mesure, pour qu'une fiche nouvelle ne fasse pas échouer le build
en déplaçant le chiffre de quelques dixièmes.

**Là où la mollesse se trouve, elle est concentrée.** 43 nœuds sont de degré 1
ou 2, documents exclus, et l'échelon État en porte la moitié — le Conseil
constitutionnel, le député et la cour administrative d'appel tiennent chacun à
un seul fil. Deux cas sortent du lot&nbsp;:

| Assemblée | Arêtes |
|---|---|
| conseil municipal | 8, dont 4 processus |
| conseil communautaire | 2 |
| conseil départemental | 1 — le vote de son budget |
| conseil régional | 1 — le vote de son budget |

Les assemblées délibérantes de deux échelons entiers n'apparaissent dans **aucun
processus**. Ce n'est pas forcément un défaut — le RSA est décidé par le
*président* du conseil départemental, et le site a raison de le dire — mais
c'est la forme du réseau qui s'en ressent.

**Et 25 documents sont de degré 1 par construction**, soit 13 % du graphe. Un
document ne se relie qu'au processus qui le *produit*. La délibération, le
procès-verbal, le plan local d'urbanisme, le budget primitif&nbsp;: chacun pend
d'un seul fil alors qu'ils sont consultés, cités et contestés un peu partout.
D'où la question&nbsp;: faut-il une arête « utilise » à côté de « produit »&nbsp;?

**Non — et c'est la simulation qui le dit, contre l'intuition.** Avant de
toucher au modèle, les quatre cas ont été mesurés&nbsp;:

| Scénario | Part à trois clics | Diamètre |
|---|---|---|
| tel quel | 62,0 % | 7 |
| + les 6 arêtes « utilise » que les fiches énoncent déjà | **62,3 %** | 7 |
| documents retirés du graphe | 67,5 % | 7 |
| borne haute&nbsp;: chaque document relié à *tous* les processus (+300 arêtes) | 70,1 % | 7 |

Six arêtes honnêtes rapportent **trois dixièmes de point**, et le maximum
physiquement possible — qui serait un mensonge — en rapporte huit sans réduire
le diamètre d'un cran. La raison est structurelle&nbsp;: un nœud de degré 1 est
périphérique par définition, et le rapprocher d'un pôle déjà bien relié ne
raccourcit aucun chemin entre les *autres* paires.

**Ce qui pèse, c'est la densité, et elle pèse le plus à l'échelon État.** Mesuré
en ajoutant des arêtes au hasard&nbsp;:

| Arêtes ajoutées | Part à trois clics | Diamètre |
|---|---|---|
| +50 (9 % de plus) | 68,7 % | 7 |
| +100 réparties partout | 72,9 % | 6 |
| **+100 dans le seul échelon État** | **76,0 %** | 6 |
| +400 | 93,7 % | 5 |

Cent relations concentrées sur l'État rapportent plus que cent réparties au
hasard. Le chiffre ne bougera donc pas par un ajustement de modèle, mais par du
contenu — et du contenu placé là où le réseau est le plus mince.

L'arête « utilise » reste défendable pour une autre raison, qui n'est pas
métrique&nbsp;: un lecteur arrivé sur la fiche du plan local d'urbanisme aimerait
voir « s'applique au permis de construire ». C'est un argument de navigation, à
peser pour lui-même, pas un moyen d'atteindre un seuil.

### L'échelon État densifié : les institutions nationales agissent enfin ✔

L'inventaire a montré ce que le chiffre ne disait pas&nbsp;: les institutions
nationales se tenaient **entre elles**. Le Parlement partageait ses compétences
avec le Gouvernement, le Conseil constitutionnel avec les deux assemblées — et
aucune n'intervenait dans une seule démarche d'habitant. L'échelon ne touchait
le reste du réseau que par l'État et le préfet.

Densifier, ce n'était donc pas ajouter des partages mais **les faire agir**. Trois
processus, là où le site menait déjà sans le dire&nbsp;:

- **faire appel d'un jugement du tribunal administratif** — tous les contentieux
  du site s'arrêtaient au tribunal, du permis de construire au refus de
  document, sans dire ce qui suit ;
- **contester une loi au cours d'un procès** — la question prioritaire de
  constitutionnalité, seule voie par laquelle un habitant fait juger une loi ;
- **faire interroger le Gouvernement par son député ou son sénateur** — la
  question écrite, dont ce site cite lui-même plusieurs réponses parmi ses
  pages de référence.

Et un acteur qui manquait&nbsp;: **la Cour de cassation**. Le graphe avait le
sommet de l'ordre administratif et pas celui de l'ordre judiciaire, alors que
c'est elle qui filtre toute question de constitutionnalité posée devant un juge
judiciaire.

**Deux affirmations fausses ont été écartées avant publication**, et elles
auraient été crues sur parole&nbsp;:

1. Un résultat de recherche donnait la liste des appels dispensés d'avocat, en
   tête de laquelle **les recours pour excès de pouvoir**. C'était une ancienne
   version de l'article R811-7&nbsp;: aujourd'hui l'avocat est obligatoire en
   appel, y compris là où l'on plaidait seul devant le tribunal, et les
   exceptions se réduisent aux contraventions de grande voirie et aux demandes
   d'exécution. La fiche écrite de mémoire aurait dit à un habitant qu'il
   pouvait faire appel seul — et son appel aurait été irrecevable.
2. Le délai de réponse aux questions écrites était, de mémoire, d'**un mois**. Il
   est de **deux**, à l'Assemblée comme au Sénat.

Ce que les fiches apportent, et qui décide d'une issue&nbsp;:

- **en zone tendue, il n'y a pas d'appel** contre un permis de construire de plus
  de deux logements, pour les recours introduits jusqu'au 31 décembre 2027 — le
  tribunal juge en premier et dernier ressort, et seule la cassation reste ;
- **le pourvoi en cassation ne suspend pas la décision attaquée** — il faut
  demander à part qu'il soit sursis à son exécution ;
- **dans la QPC, le silence joue pour le justiciable** : si le Conseil d'État ou
  la Cour de cassation n'a pas statué dans les trois mois, le Conseil
  constitutionnel est saisi de plein droit ;
- **le refus de transmettre une QPC ne se conteste jamais seul**, et celui du
  second filtre est sans recours ;
- **un député n'a que cinquante-deux questions écrites par session** depuis
  2015 ; la page du Sénat ne mentionne aucun quota comparable.

Trois partages vérifiés complètent l'ensemble, pour des nœuds qui tenaient à un
seul fil&nbsp;: la police et la gendarmerie exécutent le **concours de la force
publique** qu'un commissaire de justice requiert auprès du préfet — et dont le
refus ouvre droit à réparation&nbsp;; l'ANCT **pilote le réseau France
Services**&nbsp;; l'ADEME **accompagne les collectivités compétentes pour les
déchets**.

| | Avant | Après |
|---|---|---|
| Nœuds | 196 | 202 |
| Arêtes | 555 | 591 |
| Diamètre | 7 | **6** |
| Part à trois clics, tout le graphe | 62,0 % | **64,5 %** |
| Part à trois clics, échelon État | 50,0 % | **60,6 %** |

Le cliquet de `npm run verifier-reseau` suit&nbsp;: plancher relevé à 62 %,
diamètre maximal abaissé à 6. On ne redescendra pas sans le voir.

### Le département et la région agissent à leur tour ✔

Le chiffre disait le contraire de l'intuition&nbsp;: département et région réunis
atteignaient déjà **84,8 %** à trois clics, parce que `departement` et `region`
sont des pôles de trente et vingt-deux arêtes. Le défaut n'était pas métrique
mais de fond — **une seule démarche** faisait intervenir le département, le RSA,
et la région n'apparaissait que par la chambre régionale des comptes, dans le
budget communal. Ni les assemblées, ni la maison départementale des
personnes handicapées, ni la DREAL n'agissaient nulle part.

Cinq processus, choisis parmi les démarches qu'une famille rencontre&nbsp;:

- **demander l'allocation personnalisée d'autonomie** — pour un parent qui perd
  son autonomie ;
- **demander une aide ou une reconnaissance à la MDPH** ;
- **s'opposer à une installation classée** — élevage, carrière, usine&nbsp;: la
  plus fréquente des oppositions en territoire rural ;
- **connaître le collège de secteur, et en demander un autre** ;
- **inscrire un enfant au transport scolaire.**

**Un contraste que personne ne met côte à côte.** Pour l'APA, deux mois de
silence du département **valent accord**, au forfait, jusqu'à la décision
expresse. Pour la MDPH, quatre mois de silence de la commission **valent
refus**. Deux démarches du même échelon, deux règles de silence opposées&nbsp;:
la famille qui attend sans rien faire gagne dans un cas et perd dans l'autre.

**Une réforme récente, encore.** Comme pour le plan local d'urbanisme, une fiche
écrite de mémoire aurait décrit un droit disparu&nbsp;: depuis la loi du
23 octobre 2023 sur l'industrie verte, pour les demandes déposées à partir du
22 octobre 2024, l'enquête publique sur une installation classée est remplacée
par une **consultation de trois mois menée en parallèle de l'instruction** —
toujours sous un commissaire enquêteur, avec deux réunions publiques. Attendre
la fin de l'examen par l'État pour réagir, c'est désormais arriver après la
fenêtre.

Ce qui décide d'une issue&nbsp;:

- **l'APA n'est jamais reprise sur la succession**, ni auprès d'un légataire,
  d'un donataire ou du bénéficiaire d'une assurance-vie — des familles s'en
  privent en croyant le contraire&nbsp;;
- **le règlement départemental d'aide sociale**, voté par le conseil
  départemental, peut être plus favorable que la loi&nbsp;: c'est le seul
  endroit où le département l'écrit&nbsp;;
- **à la MDPH, deux mentions d'une même carte relèvent de deux juges** — le
  stationnement du tribunal administratif, la priorité du tribunal
  judiciaire&nbsp;; et la conciliation suspend le délai du recours préalable
  seulement si on la demande avant lui&nbsp;;
- **contre une installation classée, le recours des tiers dure quatre mois**, doit
  être notifié à peine d'irrecevabilité comme pour un permis, et une
  **réclamation reste possible après la mise en service** contre des
  prescriptions insuffisantes&nbsp;;
- **le département trace le secteur du collège, l'État affecte l'élève**&nbsp;:
  protester auprès du collège ne sert à rien, il ne dessine pas son secteur&nbsp;;
- **un trajet scolaire qui franchit la limite de deux réseaux** peut exiger deux
  inscriptions et deux paiements — le règlement régional d'Auvergne-Rhône-Alpes
  le prévoit en toutes lettres.

**Ce qui n'est pas fait, et pourquoi.**

- ~~**Le conseil régional tient toujours à un seul fil.**~~ Il n'a pas été
  relié au transport scolaire, faute de preuve qu'il en vote le règlement — le
  règlement lu désigne le *président* de Région. Il l'a été ensuite par deux
  textes qui le nomment lui-même, voir la section suivante.
- **Les critères de priorité des dérogations au collège restent à confirmer.**
  Les pages du ministère et des académies refusent les requêtes de cet
  environnement&nbsp;; l'étape est marquée `a_confirmer`, la fiche avec elle, et
  `npm run relire` la signale.
- ~~La PMI, le CAUE, le service d'incendie et l'agence régionale de santé
  n'interviennent encore dans aucune démarche.~~ Fait, voir la section
  suivante.

| | Avant | Après |
|---|---|---|
| Nœuds / arêtes | 202 / 591 | 207 / 628 |
| Trois clics, tout le graphe | 64,5 % | **66,2 %** |
| Trois clics, département et région | 84,8 % | **87,4 %** |
| Démarches où intervient le département | 1 | **4** |
| Démarches où intervient un acteur régional | 1 — le budget communal, par la chambre régionale des comptes | **3** |

Le cliquet suit&nbsp;: plancher relevé à 64 %.

### La PMI, le CAUE, le SDIS et l'ARS rejoignent le réseau ✔

Quatre services qui tenaient chacun par deux partages et n'agissaient dans
aucune démarche. Pour chacun, la même question&nbsp;: *où un habitant le
rencontre-t-il vraiment&nbsp;?*

- **La PMI instruit l'agrément des assistants maternels** — un processus neuf,
  « devenir assistant maternel ». Dans une commune rurale, c'est souvent le seul
  mode de garde. Trois mois de silence du département valent agrément, et les
  cent vingt heures de formation obligatoire, dont quatre-vingts avant le premier
  enfant, sont organisées et financées par le département.
- **Le CAUE conseille gratuitement avant un permis** — une étape ajoutée en tête
  du permis de construire, conditionnelle, avec son levier. Au-delà de 150 m² de
  surface de plancher, un particulier qui construit pour lui-même doit prendre
  un architecte&nbsp;; en dessous, c'est le conseil du CAUE qui reste gratuit.
  L'insertion a décalé les sept étapes et les ancres des leviers d'un cran, par
  script et vérifié sur la page générée.
- **L'ARS contrôle l'eau du robinet** — un processus neuf, « connaître la qualité
  de l'eau du robinet », et un partage sur la compétence eau potable.
  L'exploitant surveille, l'agence contrôle, et les résultats sont affichés en
  mairie, publiés en ligne et résumés chaque année avec la facture.
- **Le SDIS** n'a pas de démarche d'habitant qui soit la sienne, et on ne lui en a
  pas inventé. Il gagne deux relations structurelles, toutes deux vérifiées&nbsp;:
  la **défense extérieure contre l'incendie** — les poteaux et réserves d'eau
  dont le maire répond, selon un règlement départemental que le SDIS élabore et
  que le préfet arrête — et la **contribution communale**, dépense obligatoire du
  budget de la commune dont le flux manquait, seul celui du département y
  figurant.

Au passage, une page de référence en double a été fusionnée&nbsp;: l'article
L421-3 du code de l'action sociale et des familles existait déjà, pointé sur la
section entière&nbsp;; il pointe désormais l'article.

| | PMI | CAUE | SDIS | ARS |
|---|---|---|---|---|
| Arêtes avant | 2 | 2 | 2 | 2 |
| Arêtes après | **3** | **3** | **4** | **4** |
| Démarches | 1 | 1 | — | 1 |

Réseau&nbsp;: 207 → 211 nœuds, 628 → 650 arêtes, 66,2 % → **67,0 %** à trois
clics. Plancher du cliquet relevé à 65 %.

### Le conseil régional, par les textes qui le nomment ✔

Il tenait au réseau par son seul budget, et la première tentative l'avait laissé
ainsi&nbsp;: rien ne prouvait qu'il votât le règlement du transport scolaire. La
règle a donc été de ne le relier que là où **la loi nomme l'assemblée
elle-même**, et non la région en général ou son président. Deux articles le
font&nbsp;:

- **le schéma régional d'aménagement est adopté par délibération du conseil
  régional**, dans les trois ans qui suivent son renouvellement, puis approuvé
  par arrêté du préfet de région — qui peut refuser par décision motivée
  (art. L4251-7). D'où un processus neuf, « peser sur le schéma régional
  d'aménagement », et le document qu'il produit&nbsp;;
- **le conseil régional est seul compétent pour définir les régimes d'aides aux
  entreprises** et en décider l'octroi&nbsp;; communes et intercommunalités n'y
  participent que par convention avec la région (art. L1511-2). D'où un partage
  sur la compétence développement économique.

Le processus rend visible ce que la chaîne d'urbanisme cache&nbsp;: ce que le PLU
d'une commune devra respecter dans dix ans se décide ici, par le SCoT interposé.
L'enquête publique sur le schéma est le seul moment où un habitant peut en
discuter les règles générales — et c'est justement parce qu'il ne se lit pas
comme un règlement de parcelle qu'on le laisse passer.

Écarté faute de pouvoir le lire&nbsp;: un jugement d'annulation partielle d'un
schéma régional, que les résultats de recherche mentionnaient mais dont la page
renvoie à l'accueil du Conseil d'État.

Conseil régional&nbsp;: **1 → 4 arêtes**, une démarche. Réseau&nbsp;: 211 → 213 nœuds,
650 → 663 arêtes, 67,0 % → **67,5 %** à trois clics.

### La chambre régionale des comptes, et une erreur d'avant 2023 ✔

La chambre n'apparaissait que comme une étape du budget communal. Son contrôle
des comptes et de la gestion est une procédure à part entière, et un processus
neuf la décrit&nbsp;: « suivre un contrôle de la chambre régionale des comptes ».

**Une vérification préalable a trouvé une fiche fausse.** Celle de la Cour des
comptes disait qu'elle « **juge** les comptes de l'État ». Le mot était faux
deux fois&nbsp;: la Cour **certifie** les comptes de l'État (art. 47-2 de la
Constitution), et le jugement des comptables publics a disparu le 1er janvier
2023, remplacé par un régime unique de responsabilité des gestionnaires publics
— jugé par une chambre du contentieux de la Cour où les magistrats des chambres
régionales siègent à parité. La fiche de la chambre régionale gagne au passage
sa quatrième mission, l'évaluation des politiques publiques, ouverte par la loi
du 21 février 2022.

Ce que le processus rend visible&nbsp;:

- **la publication ne peut pas être retardée**&nbsp;: le rapport est publié à
  l'issue du débat, et au plus tard deux mois après sa communication par la
  chambre, même si le conseil ne s'est pas réuni&nbsp;;
- **rien ne paraît en période électorale**, du premier jour du troisième mois
  précédant le scrutin jusqu'au lendemain du résultat — un rapport attendu avant
  une élection peut ne paraître qu'après&nbsp;;
- **sous une intercommunalité, le rapport revient devant chaque conseil
  municipal**, avec débat — celui du groupement ne se discute pas qu'entre ses
  délégués&nbsp;;
- **un an après, l'exécutif doit présenter ce qu'il a fait** des observations.
  C'est le seul document qui dise ce qui a changé, et presque personne ne le
  réclame&nbsp;;
- **un habitant peut proposer un thème de contrôle** sur la plateforme de
  participation de la Cour, qui vaut pour les chambres régionales — ce n'est pas
  une saisine, les juridictions retiennent ou non.

Laissé tel quel, et à réexaminer&nbsp;: la chambre régionale figure toujours parmi
les acteurs de la compétence « comptable public ». Le lien tenait au jugement des
comptes, qui a disparu&nbsp;; la chambre contrôle toujours les comptes que le
comptable produit, ce qui le rend défendable, mais il mérite une relecture à
part.

Chambre régionale des comptes&nbsp;: 7 → 8 arêtes, deux démarches au lieu d'une.
Réseau&nbsp;: 213 → 215 nœuds, 663 → 672 arêtes, 67,5 % à trois clics — inchangé,
les nouveaux nœuds ajoutant eux-mêmes des paires à relier.

### Une feuille de relecture pour les fiches de septembre

Treize démarches nouvelles en deux jours, vérifiées une à une mais jamais
relues par quelqu'un qui connaît le terrain. [`docs/relecture-2026-09.md`](relecture-2026-09.md)
retient les affirmations qui décident d'une issue, dit pour chacune si elle a
été vérifiée sur une page lue, sur un extrait d'article ou sur une source
secondaire, et les range par risque.

La préparer a suffi à en faire tomber deux au rang « à confirmer »&nbsp;: le
partage entre révision et modification du PLU, qui dépend d'un article réécrit
en mai 2026 que cet environnement ne peut pas lire, et un piège de la fiche MDPH
qui tirait du rejet implicite une conséquence probablement trop forte.
`npm run relire` en liste désormais trois, avec les dérogations au collège.

Le point le plus sérieux n'est pourtant pas dans les fiches mais dans les
données&nbsp;: la page du Mayet-de-Montagne annonce un plan intercommunal
« approuvé mais pas encore opposable » depuis janvier. Huit mois après, il est
plus probable que le Géoportail n'ait pas été mis à jour que les formalités ne
soient pas faites.

### Une ingestion qui ne se perd plus en route

Le rapatriement complet touche huit sources et dure une dizaine de minutes.
Qu'une seule soit momentanément injoignable — c'est arrivé sur le répertoire
des élus — et tout était perdu, y compris ce qui avait déjà abouti. Les
collectes facultatives sont désormais isolées : celle qui échoue laisse en
place les fichiers de l'ingestion précédente, datés, plutôt que de tout
emporter. Restent fatals les référentiels dont dépend la structure du réseau,
BANATIC et le découpage : sans eux il n'y a rien à écrire.

### Une seule fiche par commune, et la carte rendue à ce qu'elle sait faire ✔

La page d'une commune renvoyait vers la carte pour « les comptes, les marchés
publics, les droits de mutation et les courbes ». Deux programmes décrivaient
donc la même commune — l'un au build, l'autre dans le navigateur — et ils
avaient dérivé&nbsp;: la faute d'accord sur « une carte communale, approuvé »,
corrigée sur la page, restait dans le panneau&nbsp;; le plan intercommunal
approuvé en janvier, ajouté à la page, n'avait jamais atteint le panneau. Sur
trois communes témoins, **59 %** seulement des faits chiffrés du panneau se
retrouvaient sur la page.

La page est maintenant **la seule source**. Les assemblages du panneau ont été
repris tels quels dans `src/modele/fiche-commune.ts`, qui lit les mêmes
fichiers depuis le disque&nbsp;; chaque bloc a son composant sous
`src/composants/commune/`, avec les textes et les classes du panneau. Là où les
deux versions différaient, la plus complète l'a emporté&nbsp;: la liste entière
des équipements plutôt que les huit premiers, la médiane des ordures ménagères
et le foncier non bâti, la série annuelle des logements autorisés, la mention
des urgences — et **« −1 classe à la rentrée 2021 »** pour l'école Yves Duteil,
que la page ne disait pas. Mesuré au navigateur sur Le Mayet-de-Montagne,
Vichy et Quimper&nbsp;: **863 faits chiffrés du panneau sur
863** sont sur la page. Un sommaire de pastilles y conduit bloc par bloc.

La carte ne garde que ce qu'elle est seule à savoir faire&nbsp;: dire, sur
chaque compétence, qui l'exerce ici — et le prix de l'eau sur l'eau potable.
Le reste du panneau est un lien vers la page.

| | Avant | Après |
| --- | --- | --- |
| Fichiers chargés par la carte pour une commune | 19 | 4 |
| Poids d’une visite de la carte, Le Mayet-de-Montagne | 826 Ko (mesure précédente) | 431 Ko |
| `explorateur.ts` / `territoire.ts` | 3 425 / 2 017 lignes | 1 274 / 260 lignes |
| Page d'une commune, médiane | 19 Ko | 65 Ko (14 Ko compressée) |
| `dist/` complet | 889 Mo (dernière mesure) | 2,4 Go, 77 406 fichiers |
| Durée du build complet | 2 min 47 | 6 min |

**Le coût est réel et il est là**&nbsp;: ce que la page gagne se multiplie par
34 875. Deux économies sans perte ont été faites — la réglette dessinée en CSS
plutôt qu'en SVG (−5 Ko par page), la suite des marchés laissée dans son
fichier et chargée à la demande. L'assemblage des données coûte 0,2 ms par
commune&nbsp;: la durée du build suit le volume de HTML écrit, pas le calcul.
Si l'envoi FTPS s'en ressent, le premier gisement est connu — les comptes du
département et de la région, 6,5 Ko identiques sur chaque page d'un même
département, qui trouveraient leur place sur la page du département.

**Une commune se trouve depuis n'importe quelle page.** Le champ de l'en-tête
cherche par nom ou par code postal, avec le classement que
`verifier-recherche` garantit, et mène à la page. L'index national n'est
téléchargé qu'à la première frappe. Sans JavaScript, le champ est remplacé par
un lien vers `/communes`, qui liste les départements, puis les communes de
chacun — un chemin de liens que les moteurs suivent aussi, déclaré au plan du
site.

**Une année impossible, attrapée en relisant Quimper.** Quimper Bretagne
Occidentale publie trois conventions de subvention dont la date se lit
« 1735 » et dont l'objet dit 2025&nbsp;; le panneau affichait « 90 subventions
publiées, 1735-2024 ». L'ingestion refuse désormais une année hors de
2000 → l'an prochain (`src/modele/annees.ts`), et la page la tait dans les
fichiers déjà produits.

### Un déploiement qui n'envoie plus que ce qui a changé ✔

Les deux déploiements précédents avaient échoué après quatre heures chacun :
`lftp mirror` compare taille et date, et sur une machine d'intégration neuve
tout est daté du jour. Les 77 000 fichiers repartaient donc à chaque
publication, y compris les 33 000 flux par commune identiques à l'octet près.

Trois changements, et aucun ne retire rien au site :

- **un manifeste d'empreintes** déposé sur le serveur au dernier envoi réussi.
  Le suivant n'envoie que la différence. Essayé contre un serveur FTP local :
  un fichier modifié, un supprimé, un ajouté donnent deux envois et un
  effacement, les 8 628 autres ne bougent pas, et le serveur est ensuite
  identique à `dist/` ;
- **des noms sans empreinte dans `_astro/`.** Une retouche de CSS seule ne
  change plus qu'un fichier sur 8 630 — elle changeait toutes les pages ;
- **1 741 fichiers de données retirés de `dist/`**, que le navigateur ne lit
  plus depuis que la page de commune est la seule source.

**La vraie cause des échecs, trouvée au premier envoi du nouveau mode.** Il a
fini ses 35 000 pages en deux heures, puis a échoué sur la dernière ligne :
`Removing old file '.ftpquota'`. Ce fichier appartient au serveur FTP, qui
refuse qu'on l'efface, et `mirror --delete` s'y arrêtait en erreur — après
que tout était parti, donc sans manifeste déposé ni cache purgé. C'était déjà,
selon toute vraisemblance, la fin silencieuse des deux déploiements
précédents. Il est exclu du miroir, avec `.well-known/` et `cgi-bin/`, qui
appartiennent eux aussi à l'hébergement.

Les flux par commune restent : c'est ce que le site offre de plus utile à un
habitant, et une fois le manifeste en place ils ne coûtent plus rien tant que
rien ne bouge chez eux.

### Le HTML, contrôlé plutôt que supposé ✔

Onze pages représentatives passées à html-validate et à axe-core, en clair
comme en sombre. Le balisage était valide et la hiérarchie des titres sans
saut ; il manquait l'essentiel des repères. Corrigé :

- aucune page n'avait de `<main>`, ni de lien d'évitement ;
- le gris des sources, des médianes et des dates tenait 3,4:1 en clair et
  4,1:1 en sombre, sous les 4,5:1 qu'exige un petit texte — 642 éléments, un
  seul jeton, qui tient désormais au moins 4,6:1 sur chacun des fonds ;
- le schéma de voisinage était déclaré image alors qu'il contient des liens,
  que les lecteurs d'écran ne voyaient donc plus ;
- la carte n'avait pas de titre de premier niveau, et la navigation de
  l'en-tête pas de nom.

axe ne signale plus rien. html-validate garde une remarque, qu'on laisse :
il préférerait un `<select>` pour la recherche de commune, où 34 875 options
ne se parcourent pas.

### Trois acteurs qu'un habitant rencontre, enfin mis en action ✔

Le CCAS, les finances publiques et le conciliateur de justice étaient décrits
sans agir dans aucune démarche. Trois processus, chacun sur ses textes :

- **contester sa taxe foncière** — la réclamation jusqu'au 31 décembre de
  l'année suivante, six mois pour répondre, le silence qui vaut rejet et
  n'enferme dans aucun délai ; et la commission communale des impôts directs,
  nouvel acteur, où six contribuables de la commune évaluent avec
  l'administration les propriétés bâties ;
- **régler un litige par le conciliateur** — gratuit, obligatoire avant le juge
  jusqu'à 5 000 € et pour un trouble de voisinage depuis le 1ᵉʳ octobre 2023,
  après une annulation en 2022 : la fiche cite la version en vigueur de
  l'article 750-1 et le décret qui l'a rétabli, pas l'identifiant de 2019 ;
- **demander de l'aide au CCAS** — le dépôt de l'aide sociale légale, la
  transmission obligatoire dans le mois quel que soit l'avis du centre, les
  aides qu'il décide seul, et la domiciliation qu'il ne peut refuser qu'à qui
  n'a aucun lien avec la commune.

Réseau : 215 → 220 nœuds, 672 → 701 arêtes, 67,5 % → 68,1 % des paires à trois
clics. Les comptes des CCAS sont publiés par l'OFGL depuis 2018 — au
Mayet-de-Montagne, 12 504 € de recettes en 2024, dont 7 500 € de la commune ;
ils entreront sur la page de chaque commune.

### Ce que publient les entreprises ✔

Le BODACC publie chaque jour ce qui s'ouvre, change de mains et ferme :
créations, arrivées par transfert, modifications, ventes de fonds, radiations,
procédures collectives. La page de chaque commune en donne le décompte par
année depuis 2016, et les huit dernières annonces des sociétés, chacune liée à
sa page sur bodacc.fr ; le flux de la commune annonce les créations, arrivées,
cessions et radiations.

Trois règles, qui tiennent à celle des personnes physiques :

- **les entrepreneurs individuels sont comptés, jamais nommés** — ils exercent
  sous leur nom. Le nom affiché vient de la liste des personnes de l'annonce,
  et une annonce qui en cite une physique n'est pas nommée du tout : le champ
  « commerçant » mêlait, pour une vente, la société et l'ancien exploitant.
  *Levée le 1er octobre 2026, sous condition : voir « Les adjoints et les
  entrepreneurs individuels, nommés » ;*
- **les procédures collectives sont comptées, avec un lien** vers la
  recherche du BODACC lui-même, jamais listées ;
- **les dépôts de comptes ne sont pas repris.**

Le BODACC ne donne pas de code commune. Le rattachement passe par le code
postal, puis par le nom — débarrassé de « Cedex » et de l'arrondissement —
dans le département, communes déléguées et associées comprises : Lomme et
Hellemmes sont Lille. 10,5 % des annonces depuis 2016 restent sans commune,
dont dix points sans aucune adresse ; la page le dit. Au
Mayet-de-Montagne, 10 créations en 2024 et 8 annonces de procédure collective
en 2019, recoupées une à une avec le BODACC.

Les naissances et les décès (INSEE, depuis 2008) et le CCAS (comptes de
l'OFGL, établissements FINESS) sont entrés sur la même page juste avant.

### Qui sont les habitants : la pyramide des âges ✔

La courbe dit combien ils sont, les naissances et les décès pourquoi leur
nombre bouge ; la pyramide dit qui ils sont. Elle vient de la table POP1 du
recensement de l'INSEE, millésime 2023 — les enquêtes de 2021 à 2025, que
l'INSEE combine —, par sexe et par âge pour chaque commune et chaque
département.

- **En part des habitants, et le département en trait** à la même échelle :
  c'est ce qui permet de poser un village sur un département et de voir
  quelle tranche est plus fournie ou plus creuse qu'alentour.
- **Tranches de cinq ans**, de quinze sous 500 habitants, rien sous 100 ; aucun
  âge détaillé n'est publié. Les valeurs sont des estimations pondérées,
  arrondies à l'unité dans le tableau replié sous le dessin.
- **Le dessin pèse 2,8 Ko** : une chaîne SVG, un seul tracé par côté pour
  toutes les barres. La première version, un élément et une infobulle par
  barre, en pesait 10 — 350 Mo sur l'ensemble du site.

Au Mayet-de-Montagne : 1 383 habitants, le total même de la population
municipale ; 43 % ont 60 ans ou plus, contre 36 % dans l'Allier, et 19 % moins
de 20 ans, contre 20 %. Mayotte, hors du recensement annuel, n'a pas de
pyramide.

### Les voix de la liste arrivée en tête, en part des inscrits ✔

La prime majoritaire (code électoral, art. L262) donne d'office la moitié des
sièges à la liste arrivée en tête : elle tient le conseil, qu'elle ait réuni
30 % des inscrits ou 80 %. La participation et les bulletins blancs ou nuls ne
le disaient qu'à moitié ; le bloc de l'élection donne désormais ses voix
rapportées aux inscrits, au tour qui a attribué les sièges, contre la médiane
nationale — 48,1 %.

Le chiffre n'est pas une construction du site : le ministère le publie liste
par liste (« % Voix/inscrits »), et le collecteur recoupe le sien avec — 36 362
pourcentages, aucun écart. Il vaut pour toutes les communes depuis que la loi
du 21 mai 2025 a étendu le scrutin de liste à celles de moins de 1 000
habitants. La page dit « des inscrits », jamais « de la population » : les
mineurs, les étrangers hors Union européenne et les non-inscrits n'y sont pas.

Au Mayet-de-Montagne : une seule liste, 420 voix sur 1 030 inscrits, 40,8 % ;
165 bulletins blancs ou nuls sur 585 votants, 28 % contre une médiane de 9 %.

### Ce qui est installé : les établissements par secteur ✔

Le BODACC disait ce qui s'ouvre, change de mains et ferme ; la base SIRENE dit
ce qui est là. Le bloc des entreprises donne désormais les établissements
actifs de la commune, secteur par secteur, et parmi eux les employeurs — ceux
qui ont déclaré un salarié à l'URSSAF.

Les deux nombres vont ensemble : un établissement actif au répertoire n'est
pas forcément ouvert. Au Mayet-de-Montagne, 379 établissements actifs dont 72
employeurs ; 51 des 52 de l'immobilier et les 13 de l'énergie n'emploient
personne — des SCI, des toits équipés de panneaux solaires. La réglette porte
sur les employeurs rapportés aux habitants : 52,1 pour 1 000, contre une
médiane de 22,2 — un bourg-centre qui sert les villages autour.

La source est la copie de SIRENE que tient Opendatasoft, agrégeable côté
serveur : un département répond en deux secondes, la France en moins de deux
minutes. Rien n'est nommé.

### Déployer par archives — retiré le 30 septembre

**Le mécanisme est retiré** : `scripts/deploiement/`, le workflow « Sonder le
déballage » et le secret `DEPLOI_JETON` ne servent plus. Le déploiement reste
le miroir FTP par lots, avec son envoi sous nom temporaire et sa seconde
passe. La raison, établie par la sonde le 30 septembre : devant Apache, la
couche d'o2switch qui s'annonce « o2switch-PowerBoost-v3 » sert les pages
statiques aux machines de GitHub, mais leur refuse tout PHP — même un
`test.php` créé à la main, qui répond à n'importe quel autre client : 520 par
Cloudflare, 403 puis 453 en appelant le serveur directement, et cela encore
après que toutes les protections réglables du domaine ont été coupées. Le
fichier, ses droits, son propriétaire et son contenu ont été écartés un à un.
Une refonte de l'hébergement est attendue ; si le besoin revient d'ici là, la
voie qui ne dépend pas de l'hébergeur est un déballage lancé par une tâche
cron sur le serveur, sans aucun appel HTTP. Ce qui suit est l'historique.


Chaque nouveauté de la page de commune coûtait trois heures et demie de
déploiement — trente-cinq mille fichiers, une connexion FTP chacun — et deux
envois ont échoué sur un seul fichier coupé en route, laissant Paris et Lyon
tronquées en ligne. Deux correctifs d'abord : l'envoi sous nom temporaire, qui
ne laisse plus jamais une page à moitié écrite, et une seconde passe qui
rattrape les fichiers perdus.

Puis le changement de fond : au-delà de trois cents fichiers, ils partent par
archives de deux mille, et un script PHP déposé le temps du déploiement les
ouvre sur le serveur. Vingt fichiers au lieu de trente-cinq mille. Le script
est protégé par un jeton dont il ne connaît que l'empreinte, refuse tout
chemin ou fichier qui n'est pas du site, et disparaît à la fin. Sans jeton, ou
au moindre échec, rien ne change : le miroir fichier par fichier reprend.

Essayé contre un serveur FTP et un PHP locaux : 4 100 fichiers en trois
archives, déballées en plusieurs appels ; les chemins piégés refusés ; le repli
quand PHP ne répond pas, sans rien laisser derrière.

**Premier essai réel, le 26 septembre : repli.** 68 088 fichiers en 35
archives (708 Mo) sont partis en deux minutes, puis le premier appel au script
a reçu de Cloudflare un 520 — l'origine a rendu une réponse vide ou coupée.
Le repli a joué son rôle : le miroir a pris la suite, et le nettoyage n'a rien
laissé sur le serveur. Le journal ne gardait que les premiers octets de la page
d'erreur, le gabarit commun à toutes celles de Cloudflare ; il garde désormais
le code, le `cf-ray` et le titre de la page, retente un 52x, et commence par
une requête sans jeton qui doit rendre le 403 du script — ce qui sépare
« PHP ne répond pas » de « le POST est arrêté en route ».

**Diagnostic, le 30 septembre : la protection de l'hébergeur.** Le témoin et
la sonde sans jeton rendent eux aussi un 520. Le journal d'accès d'Apache de
septembre compte 207 000 lignes, jusqu'aux 404 sur des `.php` inexistants, et
aucune pour `temoin-*.php` ni `deballer-*.php` ; le journal d'erreurs n'en dit
rien non plus. Un `test.php` créé à la main depuis cPanel répond, à un client
qui n'est pas un navigateur, par un 403 « Accès interdit — Request ID » qui
n'est ni la page de Cloudflare ni celle d'Apache. Une requête vers un fichier
PHP qui existe est donc arrêtée devant Apache — vraisemblablement par
TigerProtect, l'anti-robot d'o2switch. À faire dans cPanel : le désactiver
pour rouages.fr (le site est statique ; le seul PHP est le script de
déballage, gardé par son jeton et effacé après usage), puis relancer « Sonder
le déballage ». Une liste blanche d'adresses ne servirait à rien : les
machines de GitHub changent d'adresse à chaque job.

TigerProtect désactivé le même jour, la requête atteint PHP et échoue : un
500 au corps vide, avec un navigateur comme avec la sonde, et rien dans le
journal d'erreurs d'Apache — PHP tourne sans doute à côté, sous PHP-FPM ou
LSAPI, qui journalise ailleurs. Reste à voir dans cPanel la version et le
gestionnaire PHP du domaine.

Le même journal d'erreurs a montré autre chose : `/communes` finissait en
403. Apache ajoute la barre finale au nom d'un dossier avant toute réécriture
(`DirectorySlash`), et `communes/` n'a pas d'index — la page est
`communes.html`. Le `.htaccess` sert désormais cette page à `/communes/` ;
essayé contre un Apache 2.4 local avec le même fichier.

Le même déploiement a buté sur une seconde limite : GitHub arrête un job au
bout de six heures, et soixante-huit mille fichiers un par un n'y tiennent
pas. Arrêté en route, il n'aurait déposé aucun manifeste, et le suivant
aurait tout renvoyé — sur une machine neuve, la date d'un fichier ne dit plus
s'il est parti. Le repli envoie désormais par lots de quatre mille et dépose
après chacun le manifeste de ce qui est en ligne ; passé cinq heures dix, il
ne commence plus de lot et s'arrête en le disant. Relancé, il reprend au lot
suivant. Essayé contre un serveur FTP local : 9 000 fichiers, arrêt après le
premier lot, reprise qui n'envoie que les 5 001 restants puis efface ce qui a
disparu.

### Une page qu'on lit sans la parcourir en entier ✔

La page de commune dépassait dix écrans. Quatre changements pour celui qui ne
descendra pas jusqu'au bout :

- **L'essentiel**, en haut : cinq ou six chiffres — habitants et part des 60
  ans ou plus, voix de la liste en tête, dépenses de fonctionnement par
  habitant, employeurs, CCAS, faits du journal —, chacun renvoyant au bloc qui
  le rapporte à sa médiane et à sa source. Rien n'y figure qui ne soit pas
  plus bas.
- **Les démarches liées**, sous neuf blocs : le graphe les décrivait, la page
  ne les montrait pas. Du CCAS à la demande d'aide, de la taxe foncière à sa
  contestation, de l'élection à l'inscription.
- **Depuis la dernière visite** : le navigateur retient, commune par commune,
  la date du dernier fait vu, et marque ce qui est plus récent. Rien ne part au
  serveur.
- **Les services plafonnés à quarante par famille**, les écoles qui ont gagné
  ou perdu une classe en tête. Paris passe de 612 à 136 Ko : ses 833 écoles en
  pesaient 520, repliées mais présentes dans le HTML.

Au passage, les bulletins blancs et nuls sont comptés à part — au
Mayet-de-Montagne, 41 blancs et 124 nuls —, et le rattachement des annonces du
BODACC a son script de vérification, `npm run verifier-rattachement`, lancé en
intégration continue.

### De quoi ils vivent, ce qu'ils ont étudié ✔

Deux sources de l'INSEE, au millésime 2023, dans une section qui suit celle des
habitants :

- **Le niveau de vie**, d'après Filosofi : la médiane et le taux de pauvreté,
  rapportés au département et à la France métropolitaine — une médiane de
  médianes communales ne voudrait rien dire, et c'est à la métropole que se
  mesure le seuil de pauvreté. Ce sont les deux seuls chiffres que l'INSEE
  publie sous le département. La médiane est publiée pour 30 794 communes, le
  taux de pauvreté pour 5 242 seulement ; quand le secret statistique couvre
  un chiffre, le bloc le dit et donne celui du département. Rien pour la
  Guadeloupe, la Martinique, la Guyane et Mayotte, et le bloc le dit aussi.
  Le millésime 2023 est le premier de « Filosofi 2 », refondu après la
  suppression de la taxe d'habitation : l'INSEE proscrit la comparaison avec
  les précédents, et le site ne montre aucune évolution.
- **Les diplômes**, d'après le recensement : le diplôme le plus élevé des
  habitants de 15 ans ou plus sortis de l'école, sept niveaux d'« aucun » à
  « bac + 5 ou plus », en barres rapportées au département, 2017 et la France
  dans le tableau replié. Le recensement ne va pas au-delà du bac + 5 : ni
  doctorat ni bac + 8 à l'échelle d'une commune, même dans la table détaillée.
  Sous 100 personnes, pas de graphique.

Au Mayet-de-Montagne : un niveau de vie médian de 22 680 € par an, contre
24 430 € dans l'Allier et 25 920 € en France métropolitaine ; taux de pauvreté
sous secret. 17 % des habitants sortis de l'école ont un diplôme du supérieur,
contre 24 % dans l'Allier et 34 % en France, 4 % un bac + 5 ou plus ; 25 %
n'ont aucun diplôme, contre 30 % en 2017. Le niveau de vie médian entre dans
« L'essentiel ».

### Toutes les recettes et les dépenses, en euros et par habitant ✔

Le bloc des comptes montrait six lignes, dont deux seulement de recettes : la
dotation de l'État et les impôts locaux. L'OFGL publie pourtant tout l'arbre —
recettes et dépenses de fonctionnement et d'investissement, poste par poste — et
le site l'affiche désormais, pour la commune, le département et la région :

- **En tête, huit lignes** avec leur réglette, leur médiane et leur série depuis
  2018, et désormais leur montant en euros : recettes et dépenses de
  fonctionnement, impôts levés par la commune, dotation de l'État, frais de
  personnel, dépenses d'équipement, épargne brute, encours de dette.
- **Dessous, un tableau poste par poste** : montant, euros par habitant, médiane.
  Les parts d'un poste sont en retrait sous lui ; « dont » marque celles qui
  n'en détaillent qu'une partie. Chez le département : RSA, APA, PCH, pompiers,
  droits de mutation, fraction de TVA ; chez la région : cartes grises.
- **L'arbre vient de `contenu/reperes.yaml`**, qui dit pour chaque poste son
  parent, s'il est un « dont », s'il a sa ligne en tête, et quels échelons le
  portent.
- **Les sommes sont contrôlées à l'ingestion**, commune par commune : les parts
  de chaque poste doivent refaire son total. Aucun écart sur les 34 778
  communes, les 97 départements et les 17 régions. Une ligne absente à l'OFGL
  vaut zéro — c'est ce que le contrôle montre pour la dotation globale (515
  absences) et les autres impôts (631).

**Une erreur corrigée au passage.** La ligne « Impôts locaux » était expliquée
comme « ce que la commune perçoit directement des contribuables ». D'après les
définitions de l'OFGL, elle comprend la fiscalité reversée — pour l'essentiel
ce que l'intercommunalité reverse. Le site sépare désormais les deux : au
Mayet-de-Montagne, sur 716 280 € d'impôts locaux en 2025, 245 408 € viennent
de Vichy Communauté, et la commune en lève elle-même 470 872 € — contre
260 160 € en 2018, le reversement restant stable.

Chez un département ou une région, les impôts locaux sont minces, parfois
négatifs — −72,9 M€ pour Auvergne-Rhône-Alpes : l'essentiel de ce qu'ils
levaient est remplacé depuis 2021 par une fraction de TVA, que l'OFGL range
dans les autres impôts et taxes. Le tableau montre l'un et l'autre.

`npx tsx scripts/comptes-emettre.ts` rejoue les comptes seuls, sans
l'ingestion complète.

**Une page par département et par région.** Les comptes de l'échelon
au-dessus pesaient une vingtaine de kilo-octets sur chaque page de commune,
identiques sur les trois cents communes d'un même département. Ils ont
désormais leur page — `/departement/03`, `/region/84` —, et la commune garde,
à la même place, deux chiffres et le lien : au Mayet-de-Montagne, la page
passe de 129 à 107 Ko. Au passage, trois cas que le site traitait mal : les
communes alsaciennes relèvent de la Collectivité européenne d'Alsace (`67A`),
dont les comptes ne s'affichaient pas ; celles de la Métropole de Lyon
relèvent d'elle (`691`), et non du Rhône, dont elles montraient les comptes ;
la Corse, la Martinique et la Guyane ont une collectivité unique, que la page
nomme ainsi.

### Deux déploiements tombés sur un village sans habitants ✔

Les déploiements #102 et #103 ont échoué au build, sur la même page : Beaumont-
en-Verdunois (55039), l'un des six villages de la Meuse détruits en 1916 et
jamais reconstruits. Le recensement leur donne des effectifs nuls, et le bloc
des diplômes calculait des parts sur zéro personne. Le contrôle des PR ne
construisait que trois départements ; il construit désormais la Meuse aussi.

Le déploiement #101, lui, est passé — par lots, en 2 h 47 : le déballage
reçoit un 520 jusque sur une requête GET sans jeton, ce qui écarte un POST
arrêté en route. Un témoin — le PHP le plus simple — est désormais déposé et
appelé avant le script : s'il répond et pas le script, c'est le script que
l'hébergeur bloque ; si aucun ne répond, c'est PHP.

### La vie qu'on y mène : dix sources de plus ✔

Onze pistes avaient été listées, sans vérification. Dix se sont révélées
publiées à la commune et joignables ; chacune a son collecteur
(`scripts/*-emettre.ts`, lançable seul), sa source, sa veille et son bloc :

- **Voir un médecin généraliste** — l'accessibilité potentielle localisée de
  la DREES, 2022 à 2024, rapportée au seuil de 2,5 consultations sous lequel
  l'INSEE tient une commune pour sous-dotée, et ce qui dépend des médecins de
  plus de 65 ans. Le zonage de l'ARS est cité par son article (L1434-4).
- **L'eau du robinet** — douze mois de contrôle sanitaire, les limites de
  qualité seulement, les dérogations préfectorales à part (R1321-31), avec le
  maître d'ouvrage du réseau.
- **La fibre et la fin du cuivre** — l'indicateur France Très Haut Débit de
  l'ANCT : locaux raccordables, porteur du réseau, année de fermeture du cuivre.
- **L'électricité et le gaz** — l'Agence ORE : consommation par logement et
  distributeur, Enedis ou l'une des entreprises locales qui desservent
  3 767 communes.
- **Les logements** — le recensement (principales, secondaires, vacantes, et
  qui les occupe, logement social compris) et le prix des ventes d'après DVF.
- **L'emploi et les trajets** — l'activité des 15-64 ans et où travaillent
  ceux qui ont un emploi, dans « De quoi ils vivent ».
- **Qui fréquente ses écoles** — l'indice de position sociale de chaque école
  et collège, comparé au département et à la France du même secteur.
- **La délinquance enregistrée** — la base communale du SSMSI.
- **La surface agricole** — le recensement agricole 2020.
- **La participation aux élections nationales** depuis 2022.

Au Mayet-de-Montagne : 8,9 consultations de généraliste par habitant en 2024,
7,7 sans les médecins de plus de 65 ans ; 24 prélèvements d'eau sur douze
mois, tous conformes ; 973 locaux sur 1 136 raccordables à la fibre, cuivre
fermé fin 2030 ; 18 % de logements vacants, contre 15 % en 2012 ; 59 maisons
vendues de 2023 à 2025, prix médian 52 000 €, 671 € le mètre carré contre
1 188 € dans l'Allier ; 13 % des actifs se déclarent au chômage, 77 % vont
travailler en voiture ; IPS de 93,7 à l'école Yves Duteil ; 1 512 hectares
cultivés par les exploitations de la commune, à 91 % en prairies.

**Ce qui a été vérifié, et comment.** Chaque collecte a été rapprochée de sa
source sur Le Mayet-de-Montagne : les valeurs du recensement contre l'API de
l'INSEE, cellule par cellule ; les prélèvements d'eau recomptés à part ; la
surface agricole totale — 26,9 millions d'hectares — contre le chiffre
qu'Agreste publie. Un recomptage indépendant des ventes immobilières trouvait
une maison de plus : c'est lui qui se trompait, la vente portait aussi sur une
parcelle de Ferrières-sur-Sichon, et la règle écarte les ventes à cheval sur
deux communes.

**Ce qui a été refusé :**

- **Le répertoire des logements sociaux (RPLS).** Il n'est publié que
  logement par logement — 5,4 millions de lignes — et aucun décompte communal
  n'est en données ouvertes nationales. Le logement social est lu par ses
  occupants, au recensement.
- **Les résultats au brevet par établissement** : le jeu national s'arrête à
  la session 2021.
- **La couverture mobile** : aucun jeu communal national trouvé, seulement des
  cartes et des relevés départementaux.
- **Une moyenne nationale de participation qui ne serait pas la bonne** : la
  référence additionne les communes de métropole et des départements
  d'outre-mer, et la page dit qu'elle n'est pas la participation officielle,
  qui compte les Français de l'étranger.

**Repris ensuite, une fois l'obstacle levé :**

- **La moyenne de l'APL.** L'écart avec l'INSEE — 3,745 calculé, 3,8 publié
  pour 2023 — venait de la pondération, pas d'une révision du fichier : la note
  de la DREES conseille la population standardisée, l'INSEE pondère par la
  population totale. Avec sa pondération, le calcul redonne ses deux chiffres
  publiés, 3,8 pour la France et 2,9 pour le Centre-Val de Loire (3,751 et
  2,924). Le bloc compare donc au département et à la France, par la méthode de
  l'INSEE, et Paris, Lyon et Marseille ont leur moyenne et le détail de chaque
  arrondissement.
- **Les voix.** Les six premiers candidats ou listes de la commune, en part des
  exprimés, le reste réuni — la somme retombe sur les exprimés, vérifié au
  Mayet-de-Montagne (694 + 78 = 772 au premier tour de 2022). Aux législatives,
  la nuance est l'abréviation du ministère, affichée telle quelle : sa grille
  de 2024 (UG, UXD, HOR…) n'est pas publiée en données ouvertes avec ses
  libellés, et le dictionnaire de data.gouv s'arrête avant. Les 126 communes qui
  couvrent plusieurs circonscriptions n'ont pas de classement : le fichier par
  commune les réunit en une ligne, et mélangerait des candidats qui ne
  s'affrontaient pas. On les reconnaît à deux candidats d'une même grande
  coalition — UG, RN, UXD, ENS n'en présentaient qu'un par circonscription.
- **Les noms d'écoles** de l'annuaire, rendus lisibles : abréviations
  parisiennes développées (« E E PU » → école élémentaire publique), accents
  rendus, nom répété dédoublé, adresse séparée par un tiret — c'est elle qui
  distingue deux homonymes.
- **« L'essentiel »** reçoit l'accès aux généralistes, le prix médian d'une
  maison et la part de locaux raccordables à la fibre, arrondis comme dans leur
  bloc.

**Deux obstacles d'outillage.** Le site d'Agreste ne présente pas toute sa
chaîne de certificats ; le collecteur fait ce que fait un navigateur — il va
chercher l'intermédiaire à l'adresse que donne le certificat et l'ajoute aux
autorités connues, sans jamais désactiver la vérification. Et depuis cet
environnement, le tunnel coupe les gros fichiers de l'INSEE servis compressés,
qui n'annoncent pas leur longueur : ils ont été repris par `curl -C -`, puis
contrôlés par `unzip -t`.

### Les données d'octobre : zonages, subventions, loyers, recharge, objets protégés ✔

Demandé le 30 septembre : « ajoute toutes les données que tu as suggérées ».
Six collectes nouvelles, chacune vérifiée sur Le Mayet-de-Montagne ; ce qui
n'a pas tenu est dit plus bas.

- **Programmes de l'État et zonages** (`zonages-emettre.ts`, bloc
  `#zonages`) : Petites villes de demain, Action cœur de ville, Villages
  d'avenir, Territoire d'industrie et contrat pour la réussite de la
  transition écologique (CRTE), chacun d'après sa liste de communes à l'ANCT,
  plus les petits programmes de son tableau de croisement (Avenir montagnes,
  cités éducatives, cités de l'emploi, Fabriques prospectives, habitat
  inclusif). La zone de montagne au sens de la loi de 1985 : son article 3
  renvoie aux zones agricoles défavorisées (vérifié par recherche web) ; la
  liste du ministère de l'Agriculture (2017, « Art 18 ») est reportée sur les
  communes actuelles, « en partie » quand une commune nouvelle n'est pas
  classée tout entière. Le zonage ABC (liste du ministère chargé du
  logement, en vigueur au 26 juin 2026), dans les mots du ministère : A bis,
  A et B1 sont les zones en déséquilibre important. Les quartiers prioritaires
  de 2024, par commune, avec leur nom ; un quartier sur deux communes compte
  dans chacune (834 communes). 5 990 communes en zone de montagne, 1 642 Petites
  villes de demain, 244 Action cœur de ville, 3 135 Villages d'avenir. Au
  Mayet-de-Montagne : zone de montagne, zone C, Territoire d'industrie « Riom
  – Vichy », CRTE Vichy Communauté, aucun programme de commune ; Vichy est en
  zone B2, compte deux quartiers prioritaires et est en Action cœur de ville ;
  Mayet (Sarthe) est en Petites villes de demain.
- **Les projets que l'État a subventionnés** (`investissement-emettre.ts`,
  bloc `#investissement`) : la liste de la DGCL des projets financés par la
  DETR, la DSIL et la DPV, et celle du Fonds vert, sur les trois derniers
  exercices — intitulé, coût hors taxes, subvention, projet par projet. Un
  intitulé nommant une personne est écarté (9 sur 72 600). Seuls les projets
  dont la commune est bénéficiaire : ceux de l'intercommunalité ne disent pas
  où ils se trouvent. Les exports du Fonds vert changent d'en-têtes chaque
  année, et celui de 2023 n'a pas de forme juridique : la commune s'y
  reconnaît à son SIREN, qui commence par 21. Au Mayet-de-Montagne : quatre
  projets DETR de 2023 et 2024, dont la réhabilitation de la maison Poyet et
  de la mairie (100 000 € sur 1,3 M€).
- **Les loyers** (`loyers-emettre.ts`, bloc `#loyers`) : la carte des loyers
  2025 du ministère chargé du logement, estimations ANIL — la mention que
  la licence exige est reprise. Un loyer d'annonce charges comprises, prédit
  pour un appartement de 52 m² et une maison de 92 m², avec l'intervalle à
  95 % et l'échelle de l'estimation (commune, intercommunalité ou maille de
  communes voisines). La page dit quand le guide demande la prudence (moins
  de 30 annonces, R² sous 0,5, intervalle très large), et qu'aucune évolution
  ne se lit d'un millésime à l'autre. Au Mayet-de-Montagne : 7,68 €/m² pour
  l'appartement, 6,91 €/m² pour la maison, estimés sur une maille.
- **Recharger, covoiturer** (`recharge-emettre.ts`, bloc `#recharge`) : la
  base nationale des bornes de recharge consolidée par data.gouv — stations,
  points de charge, dont de 50 kW ou plus — et la base nationale des lieux
  de covoiturage. Un quart des lignes de bornes n'a pas de code commune ; une
  partie est retrouvée par le code postal et le nom en fin d'adresse, le
  reste n'est pas compté, et la page dit que les nombres sont des minimums.
  Au Mayet-de-Montagne : 5 points de charge en 2 stations, dont 2 de 50 kW.
- **L'accueil des tout-petits** (`petite-enfance-emettre.ts`, bloc
  `#petite-enfance`) : le taux de couverture de la CNAF, places d'accueil
  formel pour 100 enfants de moins de trois ans — assistantes maternelles,
  crèches et autres EAJE, école dès deux ans, garde à domicile —, comparé à
  la France. La CAF ne le publie par commune qu'au-dessus de 10 000
  habitants (1 018 communes) ; ailleurs, la page montre celui de
  l'intercommunalité et le dit. Un fichier national,
  `petite-enfance.json`. Au Mayet-de-Montagne, en 2023 : 64,4 places dans
  Vichy Communauté, contre 60,9 en France, dont 43,7 chez une assistante
  maternelle.
- **Les objets mobiliers protégés** (`objets-emettre.ts`, dans le bloc des
  monuments) : la base Palissy, 260 882 objets classés ou inscrits dans
  24 555 communes, sous-dossiers et objets désinscrits écartés. Au
  Mayet-de-Montagne : aucun, ce qui recoupe ce que le mainteneur savait.

**Ce qui n'a pas tenu, ou reste à faire.**

- *L'Inventaire général du patrimoine* : le fichier Mérimée que lit le site
  ne contient que les immeubles protégés (448 notices sans protection sur
  46 760, toutes des recensements d'immeubles MH), et aucun export national
  de l'Inventaire n'existe sur data.gouv — seulement des inventaires
  régionaux. Remplacé par les objets protégés de Palissy.
- *France ruralités revitalisation* (ex-ZRR) : aucune liste nationale ouverte,
  seulement des listes départementales.
- *Loi Littoral* : la ressource du jeu national renvoie une page web, pas le
  tableur. *Zones tendues* (taxe sur les logements vacants) : pas de liste
  trouvée en données ouvertes.
- *Logements sociaux (RPLS)* : pas trouvé de fichier communal national à
  jour. *Covoiturage réalisé* (registre de preuve) : pas commencé. *URSSAF*,
  *France Travail*, *INAO* et *VigiEau* ont suivi dans les lots A à C ;
  assainissement, ICPE et INPN n'ont pas tenu — voir « Les collectivités
  enrichies, le travail, la sécheresse ».

### « Sources et méthode » : replié sous chaque bloc, avec les fichiers ✔

Les réserves et les sources rendent les blocs fiables, et faisaient aussi de
la page de commune un mur de texte. Elles sont désormais repliées, toutes,
dans un encadré « Sources et méthode » fermé par défaut, signalé par une
icône d'information. Ouvert, il garde le texte d'avant et ajoute les liens :
la page du jeu de données et, quand la collecte lit un fichier fixe, le
fichier lui-même.

Le repli est fait sur le HTML produit (`src/middleware.ts`,
`modele/replier-sources.ts`) et non dans chacun des cinquante composants :
ces paragraphes y sont presque toujours conditionnels, et un oubli aurait
laissé un bloc déplié parmi les autres. Toute suite de paragraphes
`p-strate` ou `p-source-territoire` devient un encadré ; un composant qui en
ajoute un est replié sans rien faire. Deux exceptions voulues, parce que leur
classe est composée : l'avertissement « statut particulier » des comptes, qui
doit se voir, et la ligne qui date le maire dans l'en-tête.

Les liens viennent de `modele/sources-donnees.ts`, qui reconnaît la source
nommée dans le paragraphe — « D'après la base Mérimée… » — et jamais dans les
réserves. Les adresses sont celles des collectes ; les identifiants de jeux
ont été vérifiés sur l'API de data.gouv.fr, et l'adresse des municipales 2026
corrigée en chemin : le chemin de fichier du second tour porte « scond », le
jeu, non. Sur la page du Mayet-de-Montagne, 57 encadrés, dont tous ceux qui
nomment une source portent au moins un lien.

### Trois portes : l'accueil, le fonctionnement, les données de chez moi ✔

La carte du réseau était la page d'accueil, et les retours disaient qu'elle
faisait peur : des centaines de nœuds et de traits avant d'avoir compris à
quoi ils servent. Le site a désormais trois sections, et l'en-tête les nomme :

- **L'accueil** (`/`) explique en une phrase ce que fait le site, propose
  aussitôt de chercher sa commune, puis ouvre deux portes. Il dit ce qu'on
  trouve sur une page de commune, pose trois questions qui mènent à des
  fiches (l'eau, les collèges, le permis de construire) et rappelle les
  engagements : sources citées, personne de nommé.
- **Le fonctionnement** (`/fonctionnement`) commence par la carte, et réunit
  ce qui l'accompagne sous un sous-menu : les pouvoirs, le glossaire, la
  méthode ; les fiches de nœud en font partie. L'ancienne adresse `/#nœud`
  renvoie au même nœud dans la carte.
- **Les données de chez moi** (`/chez-moi`) : un seul champ pour une commune,
  un code postal, une intercommunalité, un département ou une région, puis les
  régions et les départements en liste. Les communes viennent de l'index déjà
  classé par `verifier-recherche` ; les autres territoires d'un petit fichier,
  `/territoires-autres.json`, chargé à la première frappe. Un nom exact passe
  devant : « Allier » donne le département avant la commune des
  Hautes-Pyrénées, « 03 » donne l'Allier.

## Plan d'octobre 2026 : sept lots

Toutes les pistes proposées après les PR #10 et #11 ont été retenues. Elles sont
rangées en lots, un lot par PR. Chaque lot se termine de la même façon : chaque
source sondée puis vérifiée contre elle-même sur Le Mayet-de-Montagne, `npm run
verifier-types`, `npm run valider`, build sur le périmètre de l'intégration
continue, une entrée ici et une surveillance dans la veille.

**Contrainte de rythme.** Le déploiement par archives étant retiré, un lot qui touche toutes les pages de commune coûte un envoi complet de près de
trois heures. D'où l'ordre : le lot 0 d'abord, puis des lots assez gros pour
qu'un envoi en vaille la peine — pas une PR par source.

État des sources au 29 septembre 2026, sondées depuis l'environnement de
développement : « joignable » veut dire qu'on a lu le catalogue ou le fichier,
pas encore qu'on a vérifié ses chiffres.

### Lot 0 — Fiabiliser avant d'ajouter

- **Réingérer en intégration continue.** Fait : le workflow « Réingestion
  des territoires » (`.github/workflows/reingerer.yml`), déclenché à la main,
  lance `npm run territoires` sur le réseau de GitHub, refait le contrôle de
  `ci.yml` — une PR ouverte par le jeton du workflow ne le relance pas — et
  ouvre une PR avec les fichiers réécrits, les collectes en échec et le
  nombre de fichiers par jeu. Il faut autoriser GitHub Actions à ouvrir des
  PR (Settings → Actions → General) ; sinon la branche est poussée et le
  journal donne le lien. Premier passage à faire : c'est aussi celui des dix
  collectes de la PR #10 dans la chaîne entière. Depuis le 17 décembre 2026,
  il ne tourne plus que sur le runner auto-hébergé
  (`docs/08-runner-auto-heberge.md`) : sur les machines de GitHub, il
  dépassait les six heures permises.
- **Déploiement par archives.** Retiré le 30 septembre : l'hébergeur refuse
  tout PHP aux machines de GitHub. Voir « Déployer par archives ».

### Lot 1 — Une page par intercommunalité

Fait : `/intercommunalite/<SIREN>`, une page pour chacune des 1 264
intercommunalités à fiscalité propre — communautés de communes,
d'agglomération, urbaines, métropoles, établissements publics territoriaux du
Grand Paris. Au Mayet-de-Montagne : Vichy Communauté, 39 communes.

- **Ce que ses communes lui ont transféré**, d'après BANATIC, parmi les
  compétences que le site décrit, avec celles que la loi impose à sa nature.
- **Ses comptes** (OFGL, `ofgl-base-gfp`, budget principal), le même arbre de
  postes que pour les autres échelons, avec la fiscalité reversée et la
  fraction de TVA. Les sommes se vérifient à l'euro près pour les 1 262
  groupements de 2025. La médiane est celle de la **strate** : communautés de
  communes à fiscalité additionnelle (160) ou professionnelle unique (826),
  d'agglomération (229), communautés urbaines et métropoles (34),
  établissements publics territoriaux (11). Une médiane de tout l'échelon
  comparerait une communauté rurale à une métropole. La Métropole de Lyon et
  celle du Grand Paris, seules de leur espèce, n'ont pas de médiane.
- **Ce qu'elle perçoit à la place des communes** : ordures ménagères,
  versement mobilité.
- **Ses communes**, avec leur population.

La page de commune y renvoie depuis « Les structures dont elle dépend » et
« Les comptes des échelons au-dessus », qui donne maintenant l'intercommunalité
avant le département ; la page de département liste ses intercommunalités.
`npx tsx scripts/comptes-emettre.ts --echelons` rafraîchit ces comptes seuls.

**Refusé : le conseil communautaire.** La répartition des sièges est fixée par
arrêté préfectoral, que rien ne publie en données ouvertes. Le répertoire
national des élus ne la refait pas : à Vichy Communauté, il donne deux
conseillers à Bost (183 habitants) et à Châtel-Montagne, aucun à Molles, deux à
Saint-Rémy-en-Rollat là où le scrutin de 2026 en élit un — des suppléants et
des vacances, sans doute. Additionner ces nombres donnerait un conseil qui
n'existe pas.

**Vérifié, et retiré (30 septembre)** : la page de commune prenait ce même
nombre du répertoire pour les sièges au conseil communautaire. Le fichier n'a
aucune colonne qui distingue titulaire et suppléant. Sur les quelque dix mille
communes de moins de trois cents habitants, 9 785 y ont un conseiller et 192
en ont deux, dispersées dans cent intercommunalités : ce n'est pas un accord
local, qui vaudrait pour toutes les petites communes d'un même groupement.
La page prend désormais les sièges dans les résultats du scrutin, qui n'en
portent qu'à partir de mille habitants ; en dessous, elle dit comment les
représentants sont désignés, pas combien ils sont.

### Lot 2 — Le sol et les logements ✔

Trois collectes de plus, chacune lancée seule ou avec l'ingestion :

- **Les terres consommées** (`artificialisation-emettre.ts`, Cerema) : les
  hectares d'espaces naturels, agricoles et forestiers consommés chaque année
  du 1er janvier 2011 au 1er janvier 2025, l'habitat et les activités, la
  décennie 2011-2021 que la loi Climat et résilience prend pour référence et
  ce qui a suivi — les totaux tels que le Cerema les publie, pas des sommes
  d'années arrondies. La page dit que l'objectif de moitié moins en 2021-2031
  est national, décliné par la planification régionale puis le SCoT et le
  PLU : pas un plafond communal. Au Mayet-de-Montagne : 11,09 ha, dont
  10,24 ha de 2011 à 2021 et 0,85 ha depuis. Chaque millésime du Cerema est un
  jeu distinct sur data.gouv ; l'adresse est fixée dans le collecteur.
- **Le radon** (`radon-emettre.ts`, ASN) : la zone de l'arrêté du 27 juin
  2018, sur les communes au 1er janvier 2016, reportée sur les communes
  actuelles par le découpage ; 72 communes fusionnées en réunissent deux et la
  page le dit. Toutes les communes du site sauf quatre, recréées depuis. En
  zone 3, l'information de l'acquéreur ou du locataire est obligatoire
  (article R125-23 du code de l'environnement, vérifié). Au
  Mayet-de-Montagne : zone 3, que GASPAR ne recense pas.
- **Les étiquettes énergétiques** (`dpe-emettre.ts`, ADEME) : l'ADEME agrège
  elle-même, une requête par département, une minute en tout. Des
  diagnostics, pas des logements — faits à la vente ou à la location, parfois
  deux fois pour le même logement —, et seulement depuis la méthode de juillet
  2021. En dessous de vingt diagnostics, la page donne des nombres, pas une
  part. Au Mayet-de-Montagne : 364 diagnostics, 54 % en F ou G, contre 18 %
  dans l'Allier et 10 % en France. Seule l'interdiction de louer un logement
  G depuis 2025 est citée : un projet de loi de 2026 propose d'assouplir la
  suite du calendrier.

### Les rapports de la chambre régionale des comptes — un renvoi, pas une donnée

Demandé le 30 septembre : afficher les recommandations de la Cour des comptes
en regard des chiffres. Ce qui existe en données ouvertes ne le permet pas :
les rapports d'observations des chambres régionales sur data.gouv s'arrêtent
à 2019, les recommandations de la Cour à mai 2018, et le suivi annuel des
recommandations n'existe qu'en PDF, à l'échelle nationale. Afficher ces
rapports anciens comme une liste ferait lire « aucun contrôle » là où il y en
a peut-être eu un depuis. Les pages de commune, d'intercommunalité, de
département et de région renvoient donc à la recherche de leur chambre sur
ccomptes.fr (`src/vues/chambre-comptes.ts`).

ccomptes.fr ne répond ni depuis l'environnement de développement ni depuis
GitHub : le workflow « Sonder des sources » (`scripts/sonder-sources.ts`) le
montre, et c'est lui qu'on relancera pour voir si un plan du site ou un flux
permettrait un jour de lister les rapports par collectivité.

### Le plan « approuvé mais pas encore opposable » ne l'était pas ✔

La relecture de septembre avait signalé le risque (point 2.1). Il était
plus grave que prévu. Au Mayet-de-Montagne, le « PLUi approuvé le 8 janvier
2026 » du Géoportail est le PLUi de la Montagne bourbonnaise de 2022 : le
8 janvier est un arrêté de mise à jour des annexes, qui ajoute le règlement de
publicité modifié à tous les documents de Vichy Communauté. La date
`datappro` est celle de la dernière procédure déposée, pas de l'approbation.
L'état 07, lui, reste sur des centaines de documents de 2022 : il ne dit pas
qu'un document attend ses formalités.

Le site affirmait donc à 4 809 communes qu'un plan ne s'appliquait pas
encore. Il dit maintenant, pour les 12 779 où le Géoportail porte une version
plus récente que l'enquête SuDocUH, que cette version existe, à quelle date,
ce que peut être cette date, et où lire son règlement. Il ne dit plus ce
qui s'applique : c'est la mairie qui le sait. `npx tsx scripts/plu-emettre.ts`
réécrit ces fichiers seul.

### Lot 3 — Ce que l'État et la CAF versent ✔

- **Dotations de l'État** ✔ (`dotations-emettre.ts`) : la dotation globale de
  fonctionnement notifiée à chaque commune de 2018 à 2026, et ses parts la
  dernière année — forfaitaire, solidarité rurale et ses trois fractions,
  solidarité urbaine, péréquation, et outre-mer la dotation d'aménagement.
  Source : les notifications de la DGCL, que l'OFGL republie
  (`dotations-communes`) ; le site de la DGCL, qui les publie aussi, ne se
  prête pas à une collecte. Deux contrôles, comme pour les comptes : la DGF
  est la somme de ses parts, la DSR celle de ses fractions — exacts pour
  toutes les communes en 2018 et en 2026 ; de 2 à 19 communes nouvelles s'en
  écartent en 2021-2023 et en 2025 d'un montant que le fichier ne détaille
  pas, et leurs parts ne sont pas affichées pour ces années-là. La dotation
  des communes nouvelles, créée en 2024, est hors du total « DGF » du
  fichier : la page la donne à part. Au Mayet-de-Montagne : 432 707 € en
  2026, +10 % depuis 2018 ; 603 communes n'en reçoivent plus aucune, Paris
  depuis 2022.
- **CAF** ✔ (`caf-emettre.ts`) : les foyers allocataires de chaque commune en
  décembre, de 2020 à 2024 — au moins une prestation, personnes couvertes, et
  parmi eux RSA, prime d'activité, aide au logement, allocations familiales,
  accueil du jeune enfant. Le portail de la CNAF publie bien à la commune
  (`s_ben_com_f`). Nombres arrondis à 5 par la CAF, que la page dit ; Paris,
  Lyon et Marseille, publiées par arrondissement, sont des sommes d'arrondis
  précédées d'« environ ». Le taux de couverture de l'accueil du jeune enfant
  n'existe qu'au-delà de 10 000 habitants : pas repris. Au Mayet-de-Montagne :
  250 foyers en décembre 2024, dont 35 au RSA et 90 à la prime d'activité.

### Lot 4 — Se déplacer, et la sécurité

- **Transports en commun** — reporté, à faire comme un chantier à part.
  transport.data.gouv.fr (802 jeux, joignable) ne publie aucun fichier national
  des arrêts rattachés aux communes : il faudrait lire les centaines de flux
  GTFS et placer chaque arrêt dans sa commune par sa position, donc disposer
  des contours communaux, que le site n'a pas. Les horaires GTFS restent à
  faire (décision du 30 septembre : 6b, plus tard). — Fait depuis, le
  16 octobre : voir « La desserte des arrêts ».
- **Gares SNCF** ✔ (`gares-emettre.ts`, décision 6a) : les gares de voyageurs
  de SNCF Gares & Connexions jointes à leur fréquentation 2024 par code UIC ;
  une gare sans voyageurs est écartée, la liste comptant des gares fermées.
  Une commune sans gare reçoit la plus proche de sa mairie, à vol d'oiseau —
  position prise dans l'annuaire de l'administration, écartée hors de la
  métropole ou au-delà de 80 km (7 fiches de mairie fausses, à trois mille
  kilomètres). Deux limites dites sur la page : ce ne sont que les gares de
  SNCF — les gares du RER A exploitées par la RATP (Rueil-Malmaison, Chatou,
  Saint-Maur) et les Chemins de fer de Provence n'y sont pas, d'où aucune
  « gare la plus proche » en Île-de-France, en Corse et outre-mer —, et rien
  n'y dit la desserte. 2 766 gares dans 2 432 communes ; au Mayet-de-Montagne,
  pas de gare, Vichy à 19,3 km.
- **Accidents de la route** ✔ (`accidents-emettre.ts`) : les accidents
  corporels, les tués et les blessés sur les cinq dernières années publiées
  (2020-2024), d'après les bases de l'ONISR — une année seule, dans une petite
  commune, dirait surtout le hasard. Blessés hospitalisés et légers réunis. Les
  fichiers changent de nom et, en 2022, de nom de colonne (`Accident_Id`) : la
  collecte s'y attend. Au total 268 751 accidents et 16 372 tués ; au
  Mayet-de-Montagne, 4 accidents, 5 blessés, aucun tué.
- **Défibrillateurs** ✔ (`dae-emettre.ts`) : Géo'DAE, fiches validées,
  appareils en fonctionnement, hors mobiles et doublons signalés — l'état
  « actif » n'est pas exigé, la moitié des fiches le laissent vide. Ni nom
  d'appareil ni exploitant, qui peut être une personne : la page renvoie à la
  carte nationale. La déclaration est obligatoire pour tout exploitant (décret
  du 27 décembre 2018, arrêté du 29 octobre 2019, vérifiés). 138 074 appareils
  dans 17 044 communes ; au Mayet-de-Montagne, 4 dont 1 à l'extérieur — deux
  au même supermarché, probablement le même appareil déclaré deux fois.

### Lot 5 — Énergie produite et patrimoine

- **Production d'électricité** ✔ (`production-emettre.ts`) : par commune et
  par filière, installations, puissance, énergie injectée sur un an, d'après
  le registre national que tient RTE (au 31 juillet 2026, portail ODRÉ). La
  production communale de l'Agence ORE s'arrête à 2016. Ce que la page dit du
  registre : l'énergie est celle injectée, autoconsommation exclue ; la
  commune est celle du point de livraison ; les installations de moins de
  36 kW sont regroupées. Aucun nom d'installation — certains sont ceux de
  personnes —, et le stockage n'est pas compté. Des lignes ne portent pas
  l'énergie : la filière dit « non publiée », et le total devient « au
  moins » (2 697 filières-communes partielles, 1 074 inconnues). 1,2 million
  d'installations solaires dans 27 382 communes ; au Mayet-de-Montagne,
  50 installations solaires, 1,5 MW, 1,8 GWh injectés.
- **Monuments historiques** ✔ (`monuments-emettre.ts`) : les immeubles
  protégés de la base Mérimée (46 301 notices hors renvois, 16 126 communes),
  classés ou inscrits, avec un lien vers leur notice sur POP. La commune d'une
  notice est celle de la protection, reportée sur la commune actuelle ; un
  immeuble sur deux communes compte dans chacune. La page dit ce que cela
  change aux abords — l'architecte des Bâtiments de France, et les 500 mètres
  de l'article L621-30, vérifié par recherche web — et qu'elle n'a pas les
  périmètres. Au Mayet-de-Montagne : aucun ; à Vichy : 51, dont 4 classés.
  Les **équipements culturels** : sondés le 12 novembre 2026, voir « Les lieux culturels » plus bas.
- **À voir** ✔ (`lieux-emettre.ts`, demandé le 30 septembre en complément des
  monuments) : d'après DATAtourisme, la base que tiennent les offices de
  tourisme — un fichier par région, republié chaque nuit. Trois familles
  seulement : patrimoine (églises, chapelles, musées, lieux de mémoire,
  moulins, lavoirs…), sites naturels, itinéraires. Tout ce qui est aussi un
  commerce, un hébergement, un prestataire ou un événement est écarté — ce
  sont ces fiches qui portent des noms de personnes —, et la catégorie
  générique « site culturel » ne suffit pas (médiathèques, cinémas). La
  commune est retrouvée par code postal et nom, le fichier n'ayant pas de
  code INSEE (565 fiches sans correspondance sur 62 865). La page dit que ce
  n'est pas un inventaire : le petit patrimoine n'y est que là où un office
  l'a saisi. Au Mayet-de-Montagne : l'église Saint-Jean-Baptiste, l'Osarium,
  la stèle du Cluzel, le lac des Moines, treize itinéraires — dont des fiches
  du plan d'eau de Saint-Clément que l'office rattache au Mayet.

### Lot 6 — Outils

- **Comparer deux communes** ✔ (`/comparer?a=03165&b=03310`,
  `src/client/comparer.ts`) : la page charge les deux pages de commune déjà
  publiées et en rapproche les sections de même identifiant, dans l'ordre de
  la première. Rien n'est recalculé, donc aucun chiffre ne peut dériver de
  celui de la page d'origine ; un bloc absent d'un côté le dit. Les deux
  communes sont dans l'adresse : une comparaison se partage comme un lien.
  Chaque page de commune y renvoie depuis son en-tête. Sans JavaScript, la
  page le dit.
- **Antennes mobiles** ✔ (`antennes-emettre.ts`, demandé le 30 septembre) :
  les sites que l'Arcep collecte chaque trimestre auprès des opérateurs — ouverts
  commercialement, plus de 5 W —, par commune et par opérateur, avec la 4G et
  la 5G. Le dernier trimestre est lu dans le dossier de l'Arcep. Le fichier se
  dit en UTF-8 et arrive en Latin-1 : la collecte essaie l'un puis l'autre.
  129 043 sites d'opérateur dans 21 460 communes, douze opérateurs avec
  l'outre-mer. Au Mayet-de-Montagne, au 30 juin 2026 : six sites — Orange un,
  SFR deux, Bouygues Telecom deux, Free un —, tous en 4G, trois en 5G.

  **Ce que le bloc ne dit pas : la couverture.** Un site voisin peut couvrir
  la commune, un site d'ici ne la couvre pas toute ; la page le dit et renvoie
  à la carte de l'Arcep. — Mesurée depuis, le 16 octobre : voir « La
  couverture 4G de chaque commune ». Les cartes de couverture théorique, elles, sont des
  polygones par opérateur et par technologie — de 28 à 380 Mo compressés
  chacun — qu'on ne ramènerait à la commune qu'avec ses contours. Un site
  partagé compte une fois par opérateur : l'identifiant de partage n'est
  renseigné que pour certains programmes, on ne sait pas les réunir tous.

### Les collectivités enrichies, le travail, la sécheresse ✔

Trois lots demandés le 1er octobre, livrés d'une traite.

**Lot A — l'intercommunalité, le département, la région.** Ce que la page de
commune montrait pour la commune seule remonte d'un échelon quand la source le
permet. Les projets subventionnés par la DETR, la DSIL, la DSID et le Fonds
vert dont l'intercommunalité ou le département est le porteur
(`investissement-emettre.ts`, fichier national
`investissement-collectivites.json`) : l'intercommunalité s'y reconnaît à son
SIREN, lu dans les groupements à fiscalité propre du découpage. Les zonages des
communes membres, comptés (`ZonagesGroupe.astro`) : montagne, zonage A, B, C,
programmes de l'ANCT, quartiers prioritaires. Le taux d'accueil des tout-petits
de la CNAF par département et par région. « L'essentiel » gagne les loyers, les
tout-petits, l'investissement, les zonages, les salariés et la sécheresse.
Vichy Communauté : 15 projets portés pour 3,5 M€ de subventions, 16 de ses
39 communes en montagne et 3 en partie, 3 quartiers prioritaires, 64,4 places
pour 100 enfants. L'Allier : 22 de ses 317 communes en montagne, 63,1 places.

**L'écart à la médiane, en couleur là où le sens est établi.** Le mainteneur
demandait vert quand la valeur par habitant est meilleure que la médiane, rouge
quand elle est pire. « Meilleur » n'a pas de sens pour la plupart des postes :
des dépenses de personnel plus hautes que la médiane peuvent être une crèche
en régie. La couleur ne vient donc que d'un champ `sens` de `reperes.yaml`,
posé sur quatre lignes où l'analyse financière des collectivités a une
convention, sourcée par le dossier dette de l'OFGL : l'épargne brute (plus
haut, plus de marge), l'encours de dette, l'annuité et les charges financières
(plus bas, moins endettée). Les mots accompagnent toujours la couleur. Partout
ailleurs, une flèche neutre ▲ ▼, et ≈ à moins de 5 % de la médiane
(`modele/ecart-mediane.ts`).

**Lot B — le travail sur place, les appellations.** Les salariés du privé
employés dans la commune depuis 2015, d'après l'URSSAF, avec la dernière année
par grand secteur ; les habitants inscrits à France Travail en catégories A, B,
C au quatrième trimestre, d'après la DARES, qui arrondit à 5
(`travail-emettre.ts`). Les appellations d'origine et indications
géographiques dont l'aire comprend la commune, d'après l'INAO, déclinaisons
d'une même IGP de vin réunies (`appellations-emettre.ts`). Au
Mayet-de-Montagne : 242 salariés fin 2025 contre 263 fin 2015, 115 inscrits
fin 2024, et six IGP, de l'agneau du Bourbonnais aux volailles d'Auvergne, plus
le Val de Loire.

**Lot C — la sécheresse.** Les restrictions d'eau de VigiEau, jour par jour
depuis le 1er janvier (`secheresse-emettre.ts`) : 560 Mo de JSON décompressé,
lus en flux à la sortie d'`unzip`. Chaque jour compte au niveau le plus grave
des trois ressources (eau potable, eaux souterraines, cours d'eau). 34 875
communes. Au Mayet-de-Montagne, du 1er janvier au 15 septembre 2026 : 84 jours
en crise, sur les trois ressources, et toujours en crise le dernier jour.

**Ce qui n'a pas tenu dans le lot C.**

- *Stations d'épuration* : le seul fichier du jeu national est l'export de
  2014, et le portail de l'assainissement ne le sert plus (503).
- *Installations classées (ICPE)* : l'API de Géorisques coupe la connexion
  depuis l'environnement de développement, et le service cartographique du
  BRGM la rejette. À reprendre depuis la CI, qui joint ces sources.
- *Espaces protégés et ZNIEFF (INPN)* : publiés seulement en contours
  géographiques (shapefiles). Les croiser avec la commune demande ses contours,
  que le site n'a pas.

### La sécheresse dans la durée, et qui décide sous chaque bloc ✔

**Quinze ans de restrictions d'eau.** Le bloc lisait le fichier de l'année ;
il lit désormais l'historique de VigiEau, chaque jour depuis mai 2010 — 586
Mo compressés, 12 Go de JSON, lus en flux en deux minutes. Chaque année depuis
2012 est comptée à date égale, du 1er janvier au même jour que la dernière
date publiée, et dessinée en barres : l'année en cours en couleur, la plus
touchée étiquetée. La série commence en 2012 parce que le fichier ne compte
aucun jour en alerte dans aucune commune en 2010 ni en 2011, et que les
arrêtés publiés par VigiEau commencent en 2012 : un vide de données, pas une
absence de restrictions. Au passage, la vigilance — qui n'impose rien — ne
compte plus parmi les jours « sous restriction ».

Au Mayet-de-Montagne : 84 jours en crise au 15 septembre 2026, plus qu'aucune
année depuis 2012 à la même date ; la plus touchée jusqu'ici, 2022, en
comptait 82. À Vichy : 54 jours, contre 74 en 2019 et une médiane de 4,5.

**Qui en décide, sous chaque nouveau bloc.** Une ligne visible, hors de
l'encadré replié (`QuiDecide.astro`), relie le chiffre au graphe :

- la sécheresse au préfet et à la compétence *Restrictions d'eau* —
  l'arrêté-cadre (code de l'environnement, art. R211-67) —, et à VigiEau pour
  ce qui vaut à son adresse ;
- le travail à France Travail et à la mission locale, avec la démarche du RSA ;
- les appellations à l'INAO, nouvel acteur, et à sa compétence : les
  producteurs réunis en organisme de défense et de gestion demandent, l'INAO
  instruit, les ministres homologuent, et toute personne peut s'opposer
  pendant les deux mois de la procédure nationale d'opposition — ce dernier
  lien rattache l'INAO au citoyen et garde le diamètre du réseau à 6 ;
- l'investissement au préfet et à la compétence *DETR et DSIL* : la DETR
  attribuée par le préfet de département dans le cadre d'une commission
  d'élus consultée au-delà de 100 000 € (CGCT, art. L2334-37), la DSIL par le
  préfet de région (art. L2334-42) ; le flux correspondant va de l'État aux
  communes et aux intercommunalités ;
- les tout-petits à la démarche *Devenir assistant maternel*.

La page Méthode explique enfin le code couleur des comptes : pourquoi quatre
lignes seulement, et d'où vient leur sens.

### La carte de chaque commune, et ses espaces naturels ✔

**Une carte en tête de chaque page.** La commune en couleur, ses voisines —
chacune un lien vers sa page —, et en encart la silhouette de son département
(`CarteSituation.astro`). Les contours sont ceux d'Admin Express de l'IGN,
simplifiés à 100 m par Etalab en gardant la topologie (`contours-emettre.ts`) :
deux communes qui partagent deux sommets sont voisines, et la silhouette du
département se tire des segments qu'une seule de ses communes emprunte, sans
calcul d'union. 34 969 communes, 64 sans voisine — des îles. Le dessin est fait
au build en SVG, sans fond de carte ni service tiers : une dizaine de Ko par
page, et les couleurs suivent le thème. Au Mayet-de-Montagne : six voisines,
Arronnes, Châtel-Montagne, Ferrières-sur-Sichon, La Chapelle, Nizerolles et
Saint-Clément.

**Les espaces naturels** (`espaces-emettre.ts`, bloc `#nature`). Le site de
l'INPN est fermé depuis une attaque informatique, et ses fichiers répondent
403 ; ses couches sont servies en WFS par la Géoplateforme de l'IGN :
parcs nationaux et régionaux, réserves, arrêtés de protection de biotope,
Natura 2000 des deux directives, ZNIEFF de type I et II — 22 821 zones. Elles
sont croisées avec les contours sans bibliothèque de géométrie : une grille de
points sur la commune, la part de ceux qui tombent dans chaque zone. Un premier
passage comptait 6 433 communes dans un parc naturel régional : 1 419 l'étaient
à moins de 3 %, des voisines dont le contour simplifié mordait sur la limite
du parc. Une zone n'est donc retenue que si elle touche le cœur de la commune,
à plus de 120 m de sa limite, et un parc qu'au-delà de la moitié de la commune
— il en reste 4 950. La carte du bloc découpe les zones aux limites de la
commune : aplat vert pour ce qui protège ou relève de Natura 2000, hachures
ocre pour les inventaires, deux encodages validés ensemble. Les fiches de
l'INPN ne répondant pas, les zones sont nommées sans lien.

Au Mayet-de-Montagne : l'arrêté de protection de biotope de l'écrevisse à pieds
blancs et le site Natura 2000 des rivières de la Montagne bourbonnaise, sur
moins de 1 % et 1 % de la commune, et la ZNIEFF des Bois Noirs et des monts de
la Madeleine sur environ 15 %. À Vichy, la rivière Allier. À Ambert, le parc
Livradois-Forez.

### La licence de chaque jeu, affichée ; les contours de l'IGN ✔

**Chaque jeu porte sa licence**, relevée sur sa fiche — l'API de data.gouv,
les métadonnées des portails Opendatasoft et data-fair, les conditions de
l'INSEE et du Géoportail de l'urbanisme — et déclarée dans
`contenu/veille.yaml`. `/mentions` range les 75 jeux sous leur licence : 51 en
Licence Ouverte 2.0, 16 en 1.0, un sans version précisée, quatre en ODbL (les
effectifs de l'URSSAF, les gares et la fréquentation de la SNCF, les lieux de
covoiturage), un au choix de chaque publieur (les subventions au schéma), deux
dont la fiche ne dit rien (les droits de mutation et les dotations de l'OFGL).
L'ODbL est une licence ouverte, avec une obligation de plus : une base
dérivée se republie sous ODbL. La validation exige donc, pour chaque jeu sous
ODbL, la liste des fichiers du dépôt qui en dérivent, et `/mentions` l'affiche.
L'affirmation « aucun ODbL », répétée dans le README, `LICENSE-CONTENU.md` et
plus haut dans cette feuille de route, était fausse depuis les gares.

**Les contours de la carte viennent maintenant de l'IGN**, sous Licence
Ouverte, au lieu du découpage d'Etalab sous ODbL : Admin Express COG au
découpage 2026, dans sa version la plus précise, lue sur la Géoplateforme par
pages (420 Mo de JSON, en cache pour la journée). 27,6 millions de sommets,
ramenés à des limites simplifiées une seule fois chacune et reprises telles
quelles par les deux communes qu'elles séparent : pas de trou ni de
chevauchement entre voisines. Trois niveaux : 25 m pour la carte d'une commune
(199 points pour Le Mayet-de-Montagne, contre 82 avec Etalab), 200 m pour les
cartes d'intercommunalité et de département, 500 m pour l'encart. Les espaces
naturels sont recroisés sur ces contours, avec une marge de bord ramenée de
120 à 50 m.

**Une carte sur la page de chaque intercommunalité et de chaque département**
(`CarteCommunes.astro`) : toutes les communes, chacune un lien vers sa page,
et en trait fort la limite du territoire ou celle qui sépare deux
intercommunalités — un segment qu'une seule commune emprunte, ou que deux
communes de groupes différents se partagent. Les tracés sont arrondis au pixel
et écrits en écarts : la carte des 317 communes de l'Allier pèse 86 Ko.

### La commune vue d'ailleurs ✔

Des renvois vers les sites qui présentent la commune autrement, avec leur
éditeur — un classement fait par une société n'a pas le statut d'une donnée
publiée par l'État (`modele/sites-complementaires.ts`). Rien n'en est repris.

- **DataFrance** (JBMS Tech) : le rang de la commune dans son département sur
  neuf dimensions. Lien `/commune/{code}-{nom}`, vérifié sur huit communes,
  accents, apostrophes et ligatures compris ; la métropole seulement — le site
  ne classe pas l'outre-mer.
- **TerriSTORY** (consortium d'agences régionales de l'énergie, avec
  l'ADEME) : énergie, émissions, production renouvelable. Douze régions
  reconnaissent la commune par son code ; la Corse non, elle n'a pas de lien.
  Aussi sous le bloc de l'électricité produite.
- **Colibre** : chaque acheteur du bloc des marchés renvoie à sa page, par le
  SIRET sous lequel il notifie le plus de marchés — désormais gardé par la
  collecte des marchés, et vérifié présent pour les 13 606 acheteurs. Le
  `robots.txt` de Colibre exclut les robots de Claude : le lien se construit
  depuis nos propres données, sans parcourir leur site.
- **Magali parle marchés** (les outils) et **OnVeille CP**, sous le bloc des
  marchés, « pour qui achète ou répond » : des outils et une veille, pas des
  données sur la commune.

### Les zones tendues, et ce qui ne passe pas encore ✔

**Les zones tendues** s'ajoutent au bloc des zonages, d'après la liste du
ministère chargé du logement au décret du 22 décembre 2025 : 1 430 communes en
zone tendue, 2 259 en zone touristique et tendue. La ligne dit ce que le
classement entraîne — la taxe sur les logements vacants, la majoration
possible de la taxe d'habitation sur les résidences secondaires, ou à défaut
la taxe d'habitation sur les logements vacants que la commune peut instituer.
Brest et Clermont-Ferrand n'y sont pas, Rennes et Lyon si : c'est la liste.

**Ce qui ne passe pas, et pourquoi.**

- *Installations classées et registre des émissions polluantes* : l'API de
  Géorisques coupe la connexion depuis l'environnement de développement, et
  les fichiers de `files.georisques.fr` y répondent 403. Une collecte écrite
  sans avoir vu une réponse publierait des chiffres non vérifiés : elle se
  fera depuis la CI, en commençant par une sonde qui montre la forme des
  données.
- *Assainissement collectif* : l'extraction SISPEA existe, avec le prix au
  mètre cube (D204.0, médiane nationale 2,20 € en 2024), mais elle ne donne
  que le nombre de communes adhérentes d'un service, pas leur liste, et
  désigne parfois une intercommunalité par le SIREN de celle qui l'a précédée
  — Vichy Communauté y est encore la communauté d'agglomération de Vichy Val
  d'Allier, pour 31 communes sur 39. Attribuer ce prix au Mayet-de-Montagne
  serait une supposition.
- *Logements sociaux (RPLS)* : le service statistique ne publie en national
  que le fichier détaillé logement par logement ; le recensement, déjà lu,
  donne la part de locataires HLM de chaque commune.

### Ce qui se renouvelle bientôt, et combien d'offres ont été reçues ✔

Le bloc des marchés disait ce qui a été commandé. Il dit maintenant ce qui
devra l'être de nouveau : **les marchés dont l'échéance prévisible tombe dans
les douze mois qui suivent l'ingestion**, du plus proche au plus lointain,
toutes structures confondues — la commune et chacun de ses groupements. C'est
la question de qui veut répondre la prochaine fois, et celle de l'habitant qui
voit passer le contrat de la cantine ou du ramassage.

La source était déjà lue : les données essentielles de la commande publique
portent la durée de chaque marché en mois. Notification plus durée donne le
mois d'échéance. **Elle n'est que prévisible** : un avenant ou une reconduction
la déplace, et le jeu national ne publie pas ces modifications — le champ
`dureemoismodification` vaut « CDL » sur ses 669 164 lignes depuis 2023,
vérifié le 1er octobre.

**Le premier essai était faux, et Le Mayet-de-Montagne l'a montré d'un coup
d'œil.** Il annonçait « à échéance » l'achat d'un tracteur, un chantier de
voirie et le remplacement des menuiseries de l'école Yves Duteil : ils
s'achèvent, ils ne se relancent pas. Seuls comptent les marchés qui se
repassent à leur terme :

- **les accords-cadres**, quel que soit leur objet — le champ `techniques` les
  déclare, 261 000 lignes environ ;
- **les marchés de services récurrents d'au moins un an.** Le code CPV
  distingue les travaux (division 45), les fournitures (03 à 44 et 48) et les
  services. Le deuxième essai a montré qu'il fallait encore retirer les
  services attachés à un projet unique — maîtrise d'œuvre, études, assistance
  à maîtrise d'ouvrage durent plus d'un an et ne se repassent pas : les
  divisions 51, 70, 71, 73, 75 et 76 sont écartées.

Le tri suit ce que l'acheteur a déclaré, et la page le dit : une étude ou un
chantier déclarés en accord-cadre y figurent.

**20 988 échéances chez 3 250 acheteurs du bloc communal** d'octobre 2026 à
septembre 2027 ; 199 dans l'Allier, chez 19 acheteurs. Au Mayet-de-Montagne,
la commune n'en a aucune, et le bloc montre celles de Vichy Communauté :
l'entretien des espaces par secteur, la collecte des biodéchets des
professionnels, les chantiers d'insertion.

**Le nombre d'offres reçues** accompagne désormais chaque marché, quand
l'acheteur l'a déclaré : 291 873 marchés sur 372 751, dont **74 472 n'ont
reçu qu'une offre (25,5 %)**. Le site montre le fait sans le juger — une
spécialité rare n'a parfois qu'un candidat possible. Le champ arrive en texte
(« 1 », « MQ NC ») : un premier comptage qui l'attendait en nombre l'avait cru
vide.

**Le titulaire de chaque marché est nommé**, d'après SIRENE. La source donne
son SIRET ; la copie du répertoire que tient Opendatasoft donne le nom, lue
par lots de cent cinquante SIRET, six à la fois — trois minutes et demie
pour tout le pays. Sur 83 482 SIRET de titulaires du bloc communal, 83 313
sont trouvés, **66 756 entreprises nommées** ; 552 établissements restent
sans nom, parce que l'entrepreneur a demandé la diffusion partielle et que
le répertoire écrit « [ND] » à sa place. Un entrepreneur individuel est nommé
sous le nom qu'il a déclaré pour exercer, sinon sous son prénom et son nom.
Chaque nom renvoie à sa fiche de l'annuaire des entreprises de l'État, et
la page date la copie de SIRENE (15 août 2026). Un groupement d'entreprises
en nomme trois au plus, « et 2 autres » au-delà. La justification que la
règle des noms exige est dans `07-risques.md`, et les oppositions reçues
vont dans `retraits.yaml`. Au Mayet-de-Montagne : ADN Travaux publics pour
la place de la Mairie et la voirie, Alu FR pour les menuiseries de l'école
Yves Duteil, Faurie Agri Auvergne pour le tracteur.

Le code CPV n'est pas publié : il sert au tri, pas encore à l'affichage. `npx tsx scripts/marches-emettre.ts` relance
cette seule collecte pour les acheteurs déjà suivis.

### Les adjoints et les entrepreneurs individuels, nommés ✔

La décision du 1er octobre 2026 (`CLAUDE.md`, « Les noms dans les données »)
a déplacé deux limites ; la justification de chacune est dans
`docs/07-risques.md`, écrite avant la collecte.

- **Les adjoints.** Le fichier des conseillers municipaux du répertoire
  national des élus, déjà lu pour les agrégats, donne la fonction de chacun.
  La collecte des conseils garde, pour la commune, les adjoints et les maires
  délégués — fonction, prénom, nom, date de prise de fonction —, dans l'ordre
  du tableau. La page de commune les montre sous le maire, repliés au-delà de
  six. Le Mayet-de-Montagne en a deux, en fonction depuis le 20 mars 2026 ;
  Paris trente-six. Les autres conseillers restent des nombres.
- **Les entrepreneurs individuels au BODACC.** L'annonce qui ne cite qu'une
  personne physique avec un SIREN est désormais nommée — prénom, nom, nom
  commercial s'il y en a un —, avec l'activité déclarée, si et seulement si
  le répertoire SIRENE dit l'unité légale diffusible. Le statut est relu à
  chaque ingestion, par lots de cent SIREN ; un SIREN que la copie ne connaît
  pas encore n'est pas nommé, c'est le refus qui est le cas par défaut. Le
  cas que le contrôle empêche existe : un entrepreneur nommé au BODACC et en
  diffusion partielle au répertoire. Une annonce qui mêle une société et une
  personne physique reste muette, et les procédures collectives restent
  comptées. Le journal de la commune gagne trois genres — entreprise
  individuelle créée, arrivée, radiée.
- **Le retrait.** `retraits.yaml`, à la racine, tient les oppositions par
  identifiant — SIREN, ou commune et fonction —, jamais par nom : écrire le
  nom de qui demande à ne plus être nommé le nommerait une fois de plus. Les
  trois collectes qui nomment le lisent. La demande arrive par le courriel de
  l'éditeur, que `/signaler` donne à part de l'issue publique.

**Puis, le même jour, les nuances et l'âge.** Le bloc du scrutin municipal
donne chaque liste — libellé, voix, sièges — et la nuance que le préfet lui
attribue, sous le libellé du référentiel du ministère : à Vichy, « Vichy
passionnément », liste divers droite, 32 sièges. 3 282 communes ont des
listes nuancées ; ailleurs, aucune n'est attribuée et la page n'en devine
pas. Le maire et ses adjoints portent leur année de naissance, jamais le jour
ni le mois. La tête de chaque liste vient du fichier des candidatures,
rapprochée sur la commune, le numéro de panneau et le libellé abrégé :
53 975 listes sur 54 119, aux deux tours ; une liste fusionnée qui change de
libellé reste sans tête. Au Mayet-de-Montagne, la tête de liste n'est pas le
maire élu : le site montre les deux faits, sans les commenter.

**Et tout le conseil.** Chaque conseiller municipal est nommé — prénom, nom,
année de naissance —, avec son siège au conseil communautaire quand il en a
un : 61 115 sièges sur 62 111 rapprochés sur la commune, le nom, le prénom et
la date de naissance complète.

**Les titulaires des marchés.** Le SIRET de chaque titulaire, lu dans les
données essentielles, est nommé par SIRENE : 67 368 SIREN relus, 66 789
nommables — une société par sa dénomination, un entrepreneur individuel s'il
est diffusible —, chacun lié à sa fiche sur l'annuaire des entreprises. Au
Mayet-de-Montagne : ADN Travaux publics pour la place de la Mairie et la
voirie, Alu FR pour les menuiseries de l'école. Les listes complètes à la
demande passent de 47 à 78 Mo.

**Les représentants d'intérêts.** Le répertoire de la HATVP, rattaché par
l'adresse déclarée : 3 901 organisations dans 617 communes, avec 6 898
dirigeants déclarés. C'est le seul registre public qui nomme des dirigeants
d'associations ; les autres restent anonymes, faute de source.

**Les déclarations des élus.** Pour un élu nommé, ses déclarations d'intérêts
à la HATVP — qualité, statut, date, lien —, rapprochées sur le nom, le prénom
et le département quand un seul conseiller du département les porte : 3 053
déclarations dans 1 671 communes. Les déclarations de patrimoine des élus
locaux ne sont jamais publiques, et leur divulgation est un délit : le site
n'en dit rien.

**Puis leur contenu (2 octobre 2026).** Les déclarations publiées sont
librement réutilisables — délibération de la HATVP n° 2017-111, article 7,
vérifiée sur le texte —, sans altération et avec leur source et leur date. La
page reprend, pour chaque élu, les extraits de sa dernière déclaration
d'intérêts publiée : activités, mandats, organes dirigeants, participations
financières, fonctions bénévoles et montants, rapprochés sur le nom, le
prénom et la date de naissance complète. 203 déclarations à ce jour : celles
de la mandature précédente pour les élus reconduits, les déclarations de mars
2026 étant presque toutes « publication à venir ». Elles apparaîtront d'elles-
mêmes aux ingestions suivantes, à mesure que la HATVP les publie.

**Ce qui ne bouge pas.** Les dirigeants d'associations hors HATVP, les
particuliers cités dans les délibérations, une opinion que le site
attribuerait lui-même. Le titre d'une association qui porte une civilité reste filtré : la
décision n'a pas porté sur lui.

### Les échéances du pays en un fichier, et la collecte du lundi ✔

L'échéancier de la page de commune range douze échéances sous chaque
acheteur. Qui veut répondre cherche autrement : un métier, sur un territoire.
**`/territoires/echeances.json` donne toutes les échéances du pays** dans un
seul fichier — 20 987 chez 3 250 acheteurs, de 5,3 Mo —, chacune avec
l'acheteur nommé, ses départements, le **code CPV** (20 911 en ont un), le
titulaire (20 869) et les offres reçues. C'est une donnée publique, publiée
comme telle : les services construits au-dessus la lisent ici plutôt que de
refaire la collecte. Le fichier est écrit après ceux des départements, qu'il
relit pour nommer les acheteurs, et l'élagage du build le garde dans le site.

**La collecte des marchés tourne seule chaque lundi** (`marches.yml`, 4 h 17
UTC), parce que la source change chaque jour et que la réingestion complète
ne se lance qu'à la main. Dix minutes, titulaires compris. Elle ne suit que
les acheteurs déjà retenus — un acheteur nouveau n'entre qu'avec la
réingestion complète —, refait le contrôle de la CI et ouvre une PR.

### Les marchés tout juste attribués en un fichier, et les intercommunalités de chaque acheteur ✔

**`/territoires/attributions.json` donne les marchés notifiés ces
quatre-vingt-dix derniers jours**, pour tout le pays : 13 296 au 3 octobre
2026, depuis le 5 juillet, chez 2 249 acheteurs, chacun avec le code CPV
(13 241) et le titulaire (13 230). C'est le pendant d'`echeances.json` : l'un
dit ce qui va se rejouer, l'autre ce qui vient de se jouer. Quatre-vingt-dix
jours, parce que les données essentielles arrivent avec retard : un marché
publié cette semaine date souvent de plusieurs semaines.

**Les deux fichiers décrivent mieux chaque acheteur** : le code INSEE d'une
commune, et les intercommunalités où il agit — la sienne pour une commune,
elle-même pour une intercommunalité, celles de ses communes membres pour un
syndicat —, avec la liste des intercommunalités nommées (1 222). Tous les
acheteurs en ont une sauf L'Île-d'Yeu, commune sans intercommunalité. C'est
ce qui permet de chercher sur une intercommunalité plutôt que sur un
département, et à une intercommunalité de voir ce que ses membres
renouvellent ensemble.

### Les élus des départements, des régions et du Parlement ✔

La page de chaque département nomme l'exécutif et les membres du conseil
départemental par canton, ses députés par circonscription et ses sénateurs ;
celle de chaque région, l'exécutif et les membres du conseil régional par
département. Chacun avec ses déclarations d'intérêts à la HATVP, rapprochées
comme pour les élus municipaux : 5 080 déclarations, dont 1 875 au contenu
publié — bien plus qu'aux communes, dont les déclarations de 2026 attendent
leur publication. Dans l'Allier : le président du conseil départemental et
ses dix vice-présidents, 38 conseillers, 3 députés, 2 sénateurs.

Deux codes du répertoire ne sont pas des départements : « 69M », la section
de la Métropole de Lyon au conseil régional, rangée sous le Rhône, et
« 6AE », la Collectivité européenne d'Alsace, dont les cantons disent le
département. Ces élus ne sont pas rattachés à une commune : le découpage ne
donne ni le canton ni la circonscription, et une correspondance devinée
nommerait le mauvais élu. La page de la commune renvoie à celle du
département.

### Les sites et sols pollués, les installations classées — en attente de la première collecte

`scripts/georisques-emettre.ts` lit sur le service du BRGM la carte des
anciens sites industriels et activités de services (CASIAS, ex-BASIAS), les
pollutions connues (ex-BASOL), les secteurs d'information sur les sols et
les installations classées, et la page de la commune les montre sous « Les
risques », dans l'onglet Environnement. Chaque couche est comptée par le
service avant d'être lue ; un fichier qui rend moins de lignes qu'annoncé
arrête la collecte.

Le service refuse les machines de GitHub et l'environnement de
développement : la collecte ne tourne que depuis l'hébergement français, et
ses fichiers n'existent pas encore. Ni le nombre de sites ni celui des
installations n'est donc écrit ici : il le sera d'après la première
ingestion. Les exploitants sont nommés tels que le registre les publie,
anciennes entreprises comprises (`docs/07-risques.md`).

Les pollutions instruites par l'administration (ex-BASOL), avec leur état,
se lisent à part, sur le service cartographique de Géorisques
(`scripts/ssp-instructions-emettre.ts`) : 11 882 instructions rattachées à
5 166 communes le 3 décembre 2026, dont 7 024 en cours et 4 855 clôturées. La
carte des anciens sites n'en étiquetait que 261 ; la page de la commune ne
recompte plus celles-là à côté. Au Mayet-de-Montagne, une instruction
clôturée, « Remblai uranifère », mise à jour le 30 septembre 2026.

### La date de chaque source — en attente de la prochaine ingestion

Sous chaque lien de l'encadré « Sources » : le jour où l'ingestion
a récupéré la source, et la date de la version lue quand la source la publie
— l'en-tête `Last-Modified` du fichier, ou la date des données d'un portail
Opendatasoft quand elle précède la lecture. `scripts/provenance.ts` note
chaque lecture réussie et écrit `public/territoires/provenance.json` en fin
de course ; une collecte lancée seule l'écrit en se terminant, et une
collecte en échec garde ses dates. Un lien qu'aucune lecture ne rejoint —
un article de loi, une page d'explication — reste sans date.

### L'Europe dans la commune et dans le réseau — en attente de la prochaine ingestion

Sur la page de chaque commune, dans l'onglet « L'argent » : les projets de la
politique de cohésion 2014-2020 localisés dans la commune, d'après Kohesio
(Commission européenne, CC0) — 23 950 opérations françaises localisées sur
43 942, dans 3 977 communes. Au Mayet-de-Montagne, la chaufferie bois de
l'école Yves Duteil.

Chaque projet dit d'où vient sa localisation — « localisé par Kohesio », avec
le point sur cartes.gouv.fr et OpenStreetMap — ou qu'elle a été corrigée par
Rouages.fr, d'après quelles sources. Les corrections sont dans
`contenu/corrections-kohesio.yaml`, appliquées à chaque ingestion, et la
collecte échoue si le point corrigé ne tombe pas dans la commune déclarée. La
première : le plan de gestion des hêtres tortueux de la Bletterie, que Kohesio
place au lac des Moines, au Mayet-de-Montagne, et qui est à
Saint-Nicolas-des-Biefs, à 8 km. L'erreur est à signaler à Kohesio
(REGIO-KOHESIO@ec.europa.eu) ; `signale_le` en garde la date.

Dans le réseau, le flux « Fonds européens » est détaillé fonds par fonds,
d'après qui les gère en France sur 2021-2027 : FEDER, FSE+, FTJ, FEADER,
FEAMPA, et les trois fonds du ministère de l'Intérieur (FAMI, FSI, IGFV).

**La période 2021-2027** (8 octobre 2026). Elle n'est pas sur cohesiondata,
mais Kohesio l'a déjà : 6 804 projets français, lus dans l'API publique de
la plateforme (`/api/projects`), programme par programme puis fonds par
fonds, sous CC BY 4.0 d'après la mention légale de la Commission. 6 639 sont
localisés, dans 2 873 communes ; 1 132 ont des lieux dans plusieurs
communes, et leurs montants restent hors des totaux, faute de répartition.
Les bénéficiaires, que la base nomme désormais, ne sont pas repris : sans
SIREN, on ne distingue pas un entrepreneur individuel d'une société. Au
Mayet-de-Montagne, aucun projet 2021-2027 ; à Saint-Nicolas-des-Biefs, la
suite du plan de gestion des hêtres tortueux, correctement localisée cette
fois. Fichiers `dep/XX-europe21.json`, collecte isolée.

Restent à faire :
- le FEADER par commune : il passe par la liste des bénéficiaires de la PAC
  (FEAGA et FEADER ensemble), que le ministère publie chaque année. Le
  fichier n'est pas joignable d'ici. Décision du 8 octobre 2026 : tout ce
  que le ministère publie, pas plus longtemps que le registre (deux ans),
  conditions dans `docs/07-risques.md`. Il manque l'adresse du fichier
  national ;
- le FEAMPA par commune : aucune liste nationale d'opérations trouvée en
  données ouvertes le 8 octobre 2026 (programme national géré par la DGAMPA,
  appels instruits par FranceAgriMer) ;
- ~~les institutions européennes elles-mêmes comme acteurs du réseau
  (Commission, Parlement, Conseil), avec leurs liens aux compétences~~ —
  fait le 12 octobre 2026, voir plus bas.

### Les délibérations de Haute-Garonne, et le renvoi depuis la mairie (8 octobre 2026)

Le jeu agrégé de Haute-Garonne Open Data — 12 832 délibérations de 16
communes et 5 intercommunalités, au schéma mais en-têtes en minuscules —
rejoint Mégalis Bretagne dans la liste déclarée du collecteur, qui lit
désormais les colonnes sans tenir compte de la casse et les dates écrites
jj/mm/aaaa. Le bloc de la mairie renvoie aux délibérations ouvertes de la
commune quand il y en a, et dit sinon qu'elle n'en verse pas dans un fichier
que le site sait lire. Écartés après examen : Gironde numérique (le syndicat
seul), Bordeaux Métropole (un SIRET fictif, et le nom du rapporteur), Grand
Poitiers (une interface que la recherche ne joint pas).

### Le contact de chaque acheteur, et les avis ouverts du BOAMP (8 octobre 2026) ✔

**Les fichiers nationaux des marchés disent à qui écrire.** Chaque acheteur
d'`echeances.json`, d'`attributions.json` et d'`avis.json` porte, quand
l'annuaire de l'administration a sa fiche, un champ `contact` : le téléphone,
l'adresse électronique, le site et le lien vers la fiche de service-public.fr.
Le rapprochement se fait par le SIREN — les neuf premiers chiffres du SIRET de
la fiche —, sur la mairie principale ou l'intercommunalité, jamais une mairie
déléguée ni un CCAS : 11 550 des 12 862 acheteurs suivis ont une fiche, et
dans les fichiers, 2 831 des 3 255 acheteurs d'`echeances.json`, 1 968 des
2 166 d'`attributions.json`. Au Mayet-de-Montagne : 04 70 59 70 52,
mairie@lemayetdemontagne.fr ; à Vichy Communauté : 04 70 96 57 00,
accueil@vichy-communaute.fr. Dix adresses sur 11 489 sont écartées parce
qu'elles sont faites d'un prénom — la secrétaire de mairie plutôt que la
mairie —, d'après les prénoms des conseillers municipaux du pays.

**`/territoires/avis.json` donne les avis de marché encore ouverts** des
acheteurs suivis, parus ces soixante derniers jours : 3 098 au 8 octobre
2026, chez 1 529 acheteurs, chacun avec sa date de parution, sa date limite
en heure de Paris, l'objet, le code CPV (2 864) et la nature du marché. C'est
le troisième fichier national : ce qui va se rejouer, ce qui vient de se
jouer, ce qui se joue maintenant. Seuls les avis de marché comptent ; un
rectificatif corrige la date limite de l'avis qu'il vise, une annulation le
retire, et un avis dont la date est passée sort.

**Le rattachement dit sur quoi il repose.** 2 232 avis (72 %) portent dans
leurs données le SIRET d'un acheteur suivi ; 866 (28 %) sont rattachés par le
nom, plié et réduit (« Commune du Mayet-de-Montagne », « Le
Mayet-de-Montagne »), comparé aux acheteurs du même département, et seulement
quand il en désigne un seul. Pas de ressemblance approchée. Vérifié à la main
sur une centaine de rattachements par le nom, dont Lapalisse et Cusset
dans l'Allier : aucun faux.

**Ce que la collecte coûte.** Le premier passage lit la liste légère des
soixante jours (13 052 versions, 7 Mo), le texte des 794 rectificatifs
nationaux (1 Mo) et les données détaillées des 7 259 avis ouverts — 105 Mo,
16 Mo compressés —, en une minute. Les suivants ne relisent le détail que
depuis la collecte précédente moins deux jours : 809 avis et 10 Mo pour
le second passage du même jour, qui a recalculé toutes les dates limites
et gardé les rattachements du premier. La collecte du lundi
(`marches.yml`) le fait d'elle-même, en dix minutes comme avant. Les deux
collectes sont isolées : si l'annuaire tombe, les fichiers s'écrivent sans
contact ; si le BOAMP tombe, `avis.json` garde sa version précédente.

**Ce qui reste imparfait.** 107 avis ont une date limite inconnue (`null`) :
l'avis initial n'en donnait pas, ou un rectificatif national la change dans
une phrase qu'on ne sait pas lire — 171 des 794 rectificatifs en parlent sans
forme lisible, et donner l'ancienne date serait pire que n'en donner aucune.
Un avis dont l'acheteur s'écrit autrement que sur BANATIC (« Communauté
communes Coutances mer et bocage ») et sans SIRET n'est pas rattaché.

### Les marchés des départements et des régions (9 octobre 2026) ✔

**Le département et la région achètent autant que le bloc communal**, et qui
répond aux marchés publics les a pour clients : collèges, lycées, routes,
transports. Ils entrent dans la collecte des marchés. 109 d'entre eux ont une
échéance d'ici septembre 2027 : **3 867 échéances de plus** (24 940 au lieu
de 21 073), 2 659 marchés attribués de plus en quatre-vingt-dix jours,
98 avis ouverts de plus, et **1 837 entreprises titulaires** qu'aucune
commune ni intercommunalité ne nommait. Le Département de l'Allier a notifié
388 marchés depuis 2023, dont 16 arrivent à échéance.

**Leur SIREN vient d'une table, plus du seul préfixe.** La règle « `22` puis
le département, `23` puis le chef-lieu de la région » ne vaut que pour les
régions d'avant 2016 : les sept régions nées de la fusion —
Auvergne-Rhône-Alpes, Grand Est, Hauts-de-France, Normandie,
Nouvelle-Aquitaine, Occitanie, Bourgogne-Franche-Comté — ont un SIREN en
`200…`, comme la Collectivité européenne d'Alsace, la Collectivité de Corse,
celles de Guyane et de Martinique. Le préfixe ne les reconnaissait pas. La
table `src/modele/collectivites-sirens.ts` est tirée du répertoire SIRENE
(catégories juridiques 7220 et 7230, et ces quatre collectivités) par
`npx tsx scripts/collectivites-sirens.ts` : 95 collectivités au rang du
département, 17 au rang de la région, chacune avec les départements qu'elle
couvre. Les délibérations et les subventions s'en servent aussi : celles des
régions fusionnées entreront à la prochaine réingestion complète.

**Où ils apparaissent.** Dans les trois fichiers nationaux, nommés
(« Département de l'Allier », « Région Auvergne-Rhône-Alpes ») et rattachés
à tous les départements qu'ils couvrent ; avec le contact de leur conseil,
d'après l'annuaire de service-public.fr (108 sur 109) ; et sur la page du
département ou de la région, sous « Ses marchés publics ». Pas sur la page de
commune : leurs marchés noieraient ceux de la commune.

**Ce que la source ne dit pas.** La Région Auvergne-Rhône-Alpes n'a publié
que 26 marchés aux données essentielles depuis 2023 ; la Creuse et le
Pas-de-Calais n'ont aucune échéance dans la fenêtre. La page montre ce qui
est publié, pas ce qui est acheté.

### Tous les acheteurs publics, dans les fichiers nationaux (10 octobre 2026) ✔

**Les fichiers nationaux des marchés couvrent désormais tous les acheteurs
des données essentielles**, et plus seulement les collectivités : hôpitaux,
lycées et collèges, offices HLM, sociétés d'économie mixte, SDIS, chambres de
commerce, établissements de recherche, services de l'État. Le site décrit
les collectivités et ne leur fait pas de page ; mais ce qu'ils renouvellent
est un fait public, et qui répond aux marchés publics les a pour clients.

| | Collectivités seules | Tous les acheteurs |
|---|---|---|
| Échéances d'ici septembre 2027 (`echeances.json`) | 24 940 | **37 308** |
| Marchés attribués en quatre-vingt-dix jours (`attributions.json`) | 14 487 | 23 106 |
| Avis ouverts du BOAMP (`avis.json`) | 3 198 | 3 388 |
| Titulaires nommés dans `echeances.json` | 12 503 | 17 175 |

1 679 acheteurs de plus ont une échéance ; 4 672 entreprises ne tiennent un
marché à renouveler que chez eux. Dans l'Allier : Allier Habitat, Montluçon
Habitat, le SDIS, Evolea, Assemblia.

**Où ils sont.** Le jeu donne le SIRET de l'acheteur : le répertoire SIRENE
donne la commune de chaque établissement qui a passé un marché, donc son
département (`scripts/acheteurs-nationaux.ts`). Un centre hospitalier est
dans le sien ; le CNRS dans les seize départements où ses délégations
achètent ; une administration centrale à Paris — 151 acheteurs n'y sont que
là —, ce qui dit d'où vient la commande, pas où elle s'exécute.

**Comment ils s'appellent.** Leur dénomination au répertoire, telle que
publiée, en capitales. Le champ `hors: 1` les distingue des collectivités :
ils n'ont ni fichier par département, ni liste à la demande, ni page, ni
contact (l'annuaire de service-public.fr n'est lu que pour les mairies, les
intercommunalités, les départements et les régions). Un avis du BOAMP ne
leur est rattaché que par son SIRET, jamais par le nom.

**Ce que ça coûte.** `echeances.json` passe de 9,8 à 14,3 Mo,
`attributions.json` de 5,6 à 8,6 Mo ; la collecte relit au répertoire
98 637 titulaires au lieu de 75 030, et 2 490 SIRET d'acheteurs de plus.

**Ce que chaque acheteur commande, par division CPV** (6 décembre 2026). Les
marchés d'une commune ou d'un groupement sont comptés par division du code
CPV déclaré — ses deux premiers chiffres —, sous l'intitulé que lui donne
l'annexe I du règlement (CE) n° 213/2008 (`src/vues/divisions-cpv.ts`) : les
quatre plus fréquentes nommées, les autres comptées, et ceux dont le code ne
se lit pas. Compté comme le total de l'acheteur, ligne par ligne, et jamais
en montants. Le partage en travaux, fournitures et services n'est pas fait :
le règlement ne le fait pas par division. Le code reste celui de l'acheteur :
au Mayet-de-Montagne, 9 marchés sur 12 en « Travaux de construction », mais
des travaux de voirie de juillet 2026 rangés en division 90, et un tracteur
déclaré « INX 29370000-3 », une division que la nomenclature de 2008 n’a pas, compté sans
code lisible. Le décompte (`d` dans `dep/XX-marches.json`) arrive avec la
prochaine collecte des marchés.

### Les friches (6 décembre 2026)

Cartofriches, l'inventaire national des friches du Cerema, sous Licence
ouverte 2.0, lu sur l'API Données foncières (`apidf-preprod.cerema.fr`)
département par département (`scripts/friches-emettre.ts`) : 32 729 sites le
6 décembre, 31 756 unités foncières dans 9 902 communes une fois les doubles
signalements réunis ; un site marqué « A supprimer » par le Cerema est écarté,
et les collectivités d'outre-mer, que l'API refuse, ne sont pas lues. Le site cartofriches.cerema.fr refuse les robots ; la collecte ne
le parcourt pas, la page y renvoie par un lien. Sur la page de commune, à côté
des sols pollués : le statut (avec projet, sans projet, potentielle,
reconvertie), le type, la source et la surface de l'unité foncière, sans nom
de site (voir `docs/07-risques.md`). Deux sources signalent parfois le même
terrain : les sites d'une commune aux mêmes parcelles sont comptés une fois.
Au Mayet-de-Montagne, cinq sites pour quatre unités foncières : une friche
sans projet de l'étude de l'ADEME de 2021 (3,5 ha, la même que l'ancienne
carrière de granite de BASIAS) et trois friches potentielles tirées de
BASIAS sans vérification du Cerema (ancienne carrière du Bizin, ancienne
décharge communale, ancienne carrière de granite). Dans l'Allier, 247 des
449 sites sont des friches potentielles non vérifiées : la page le dit, pour
qu'on n'y lise pas un constat d'abandon.

### Les zones d'activité (7 décembre 2026)

Les zones de nature « Zone industrielle » de la BD TOPO de l'IGN (zones
d'activités, zones artisanales, parcs d'activités tertiaires), en service,
lues sur le WFS de la Géoplateforme sous Licence ouverte 2.0
(`scripts/zones-activite-emettre.ts`). Pour chacune : sa nature, sa surface
(le contour moins ses trous), les établissements actifs que SIRENE situe dans
le périmètre, dont les employeurs, et les friches de Cartofriches dont un
point du contour y tombe, par statut. Une zone incluse dans une autre prend
ce qui tombe en elle. Le 7 décembre : 14 513 zones dans 7 507 communes,
704 960 établissements actifs et 2 375 friches dans leurs périmètres. Au
Mayet-de-Montagne, la zone artisanale de Mornier : 5,9 ha, 8 établissements
actifs dont 5 employeurs, aucune friche. Dans l'Allier, 116 zones dans
72 communes.

Ce n'est pas l'inventaire des zones d'activité économique que l'article
L. 318-8-2 du code de l'urbanisme fait dresser par l'intercommunalité, ni
son taux de vacance : celui-ci repose sur la cotisation foncière des
entreprises, une donnée fiscale, et la loi n'impose pas de le publier. La
page le dit. Quand une intercommunalité publie son inventaire en données
ouvertes, il faudra le préférer pour son territoire.

**État des inventaires publiés (relevé du 8 décembre 2026).** Le format
existe : le standard CNIG « Sites économiques » (version 2024-10), décliné
en schémas sur schema.data.gouv.fr (`cnigfr/sites-economiques-site-eco`,
v1.0.1), avec un champ `site_taux_vacance` facultatif. Les inventaires,
eux, manquent : sur data.gouv.fr, deux jeux seulement disent être
l'inventaire de la loi Climat et résilience — la Métropole de Lyon et
Montfort Communauté —, deux déclarent le schéma — Grand Besançon et la base
FUSAC du Cerema —, et aucun ne publie le taux de vacance. Vichy Communauté a
lancé le sien par une délibération du 11 décembre 2025, dix-neuf zones dont
celle de Mornier au Mayet-de-Montagne, avec un atlas de cartes en PDF et
le registre consultable au siège : aucune donnée à lire. Sa couche de
périmètres de 2024 (CRAIG) n'est pas l'inventaire. Un lecteur pour trois
fichiers ne vaut pas encore son code ; à revoir quand une région ou le
Cerema consolidera les inventaires. FUSAC (Cerema, Licence ouverte 2.0,
annuelle) est la piste nationale la plus proche, mais elle est construite
depuis les sources nationales — la BD TOPO comprise — et sans la vacance.

### Les terres cultivées (7 décembre 2026)

Le registre parcellaire graphique de l'IGN, tiré des déclarations de la PAC
(Licence ouverte 2.0), lu région par région en GeoPackage
(`scripts/rpg-emettre.ts`) : chaque parcelle compte, par sa surface déclarée,
dans la commune qui contient le barycentre de son contour, sous son groupe de
cultures (les 24 groupes de la table de référence de l'IGN), avec la part en
agriculture biologique. Sur la page de commune, après la surface agricole du
recensement : celle-ci compte au siège de l'exploitation, le RPG là où est la
terre. Le millésime 2025 (campagne PAC 2025) : en Auvergne-Rhône-Alpes,
1 329 756 parcelles, 3 059 950 ha dans 4 008 communes, 21 952 ha (0,7 %)
hors des contours simplifiés des communes de la région. Au
Mayet-de-Montagne, 1 497,7 ha en 572 parcelles, dont 1 172,3 ha de
prairies permanentes, 177,1 ha de prairies temporaires et 3,3 ha en bio ;
le relevé par l'API Carto de l'IGN (parcelles qui touchent la commune) donnait
1 494 ha le 6 décembre. Seule l'archive des parcelles est extraite (les îlots
et les surfaces non agricoles pèsent 2,7 Go dans cette région) ; le calcul
prend une minute par région et n'est refait qu'à un nouveau millésime. Le
dernier millésime se cherche par le nom de la ressource `RPG_4-0__…` : si
l'IGN change de version de produit, la veille le verra, et il faudra changer
ce nom.

### Les contrôles sanitaires (7 décembre 2026)

Alim'confiance, les résultats des contrôles officiels sanitaires que le
ministère de l'Agriculture publie chaque semaine (articles D. 231-3-8 à
D. 231-3-12 du code rural), lus par le fichier que data.gouv.fr donne comme
ressource principale (`scripts/alimconfiance-emettre.ts`). Le 7 décembre :
70 425 contrôles du 8 décembre 2025 au 4 décembre 2026, dont 70 197 retenus
dans 11 856 communes ; 228 écartés faute de SIRET français ou de commune.
Sur la page de commune, onglet « Au quotidien », après les cantines : chaque
établissement, son activité, la date et le niveau d'hygiène du dernier
contrôle, nommé selon la règle des opérateurs bio (544 sous leur SIREN seul),
un an au plus. Rien au Mayet-de-Montagne, où aucun contrôle n'est publié
depuis un an ; 36 contrôles à Vichy, 35 à Montluçon, 344 dans l'Allier. La
justification du nom et du téléchargement malgré le robots.txt du portail
est dans `docs/07-risques.md`. Un export temporaire de data.gouv.fr existe
mais il est archivé et s'arrête au 6 mai 2025 : il n'est pas lu.

### Les lieux culturels — en attente de la prochaine ingestion

Sur la page de chaque commune, onglet « Environnement et patrimoine » : les
bibliothèques, cinémas, théâtres et scènes, musées, conservatoires, services
d'archives, sites patrimoniaux remarquables, parcs et jardins, lieux de
mémoire et lieux archéologiques, d'après la base des lieux et équipements
culturels (Basilic) du ministère de la Culture (`scripts/culture-emettre.ts`,
fichiers `dep/XX-culture.json`, collecte isolée, surveillée par la veille).
Version lue : celle du 18 février 2026.

Écartés : les monuments historiques, que la page tient déjà de Mérimée ; les
librairies, papeteries et maisons de la presse, des commerces souvent au nom
de leur exploitant, donc des entrepreneurs individuels que le site ne nomme
que d'après SIRENE. La base nomme aussi des points lecture d'après la
personne qui les tient (« Domicile de Mme … », un prénom et un nom suivis de
« Mairie ») : un nom qui porte une civilité ou « domicile », ou qui ressemble
à celui d'une personne sans dire ce qu'est le lieu, n'est pas repris — la
page dit le type de lieu sans son nom. 120 lieux sur 25 939 ; le prix en est
une soixantaine de cinémas montrés sans leur nom (Jean Gabin, Max Linder…).
Un lieu qui porte le nom de quelqu'un qu'on honore, avec ce qu'il est
(« médiathèque Louis Aragon »), garde son nom, comme l'école Yves Duteil.

Recoupé le 12 novembre 2026 par un calcul indépendant : 25 956 lieux des
types retenus ; 17 à l'étranger ou sans commune (la villa Médicis, Hauteville
House…), 44 dans des collectivités d'outre-mer sans page — 25 895 écrits. Au
Mayet-de-Montagne, la bibliothèque, place de l'Église, seule ; la base des
équipements de l'INSEE, qui ne garde de la culture que les bibliothèques, en
compte une aussi. À Vichy, huit lieux, dont l'Étoile Palace (Art et essai,
sept écrans) et le site patrimonial remarquable.

### Une page par dispositif, premier lot (13 novembre 2026)

`/dispositif/<id>`, d'après le cadrage `docs/13-programmes-et-zonages.md`
et les décisions du mainteneur du 13 novembre. Petites villes de demain,
Action cœur de ville et Villages d'avenir ont chacun leur page : ce que
c'est, qui décide, ce que ça apporte, ce que ça coûte, chaque phrase
renvoyant à sa source ; ses communes, par département ; puis, nettement
séparés, ce qu'en disent les évaluations publiées — le Sénat (2025) pour
le premier, la Cour des comptes (2022) pour le deuxième, aucune encore pour
le troisième — et ce que le site calcule sur ses communes, les logements
autorisés par an et la population aux recensements, sous un avertissement
qui dit que ces séries décrivent et ne mesurent pas l'effet du programme.

Le texte est dans `contenu/dispositifs.yaml`, contrôlé par la validation
(`src/modele/dispositifs.ts`) : chaque phrase a une source déclarée, chaque
dispositif une évaluation ou la phrase qui dit qu'il n'y en a pas, aucune
personne nommée. Les pages de commune, d'intercommunalité et de département
lient le nom du programme à sa page.

Recoupé par un calcul indépendant : 1 642 communes pour Petites villes de
demain (le Sénat en compte 1 646 en 2025), 244 pour Action cœur de ville,
3 152 pour Villages d'avenir (3 081 annoncées en juillet 2026) — les listes
n'ont pas la même date. Les sources se contredisent sur le coût de Petites
villes de demain : 4 milliards d'euros engagés selon l'ANCT, une enveloppe
de 3 milliards annoncée qui n'était pas de l'argent nouveau selon le Sénat ;
la page donne les deux.

**Le zonage ABC** a sa page : la définition de l'article D. 304-1 du code de
la construction et de l'habitation, ses révisions jusqu'à l'arrêté du
23 juin 2026, les aides dont il fixe le périmètre et les barèmes, d'après la
page du ministère chargé du logement. Les communes y sont données zone par
zone — liste pour les zones de moins de 1 000 communes, décompte par
département au-delà —, sans séries avant / après, qui n'ont de sens que
pour un programme lancé à une date. Recoupé avec la liste du ministère du
26 juin 2026 : 134, 870, 2 383, 3 162 et 28 326 communes, à l'unité.

**La zone de montagne** a sa page (décision du 13 novembre 2026 : les deux
délimitations, chacune pour ce qu'elle règle). La collecte des zonages lit
désormais aussi la zone de montagne au sens de l'urbanisme, publiée par
l'Observatoire des territoires de l'ANCT (huitième champ de
`dep/XX-zonages.json`) ; une panne de l'Observatoire laisse le champ absent
sans emporter le reste. La page de commune dit les deux : l'urbanisme (les
règles de la loi Montagne, dont la continuité de l'urbanisation) et la zone
agricole défavorisée de montagne (les indemnités compensatoires de handicaps
naturels) ; l'intercommunalité et le département les comptent séparément. La
page `/dispositif/zone-de-montagne` s'appuie sur l'Observatoire, le rapport du
120e congrès des notaires, la décision n° 2026-912 DC du Conseil
constitutionnel, la notice ICHN 2025 et, pour l'évaluation, le rapport
d'information du Sénat du 7 juillet 2026. Avant la réingestion, elle dit que
la liste n'est pas encore collectée.

Recoupé par un calcul indépendant sur le fichier de l'Observatoire :
5 577 communes en zone de montagne pour l'urbanisme, dont Le Mayet-de-Montagne
(Mayet, dans la Sarthe, n'en est pas). Les deux délimitations diffèrent pour
766 communes : 412 en montagne pour l'agriculture seulement, 82 pour
l'urbanisme seulement, 272 « en partie » pour l'agriculture.

**France ruralités revitalisation** a sa page, et la page de commune dit le
niveau de chacune (« plus », « socle », « bénéficiaire », ou en partie),
d'après la liste de la direction générale des collectivités locales du
10 juillet 2025, lue par la collecte des zonages (neuvième champ de
`dep/XX-zonages.json`, facultatif comme la montagne de l'urbanisme). La liste
n'est pas sur data.gouv : la réutilisation « carte des ZRR » proposée
s'arrêtait au jeu de l'ANCT de 2021, d'avant la réforme. La page s'appuie
sur la foire aux questions de la DGCL (juillet 2025) et sur Service Public
Entreprendre, qui donne le report à 2029 des communes « bénéficiaires » voté
en loi de finances pour 2026 — la FAQ dit encore 2027. Coût : 10 millions
d'euros prévus en 2025 pour l'exonération d'impôt sur les bénéfices
(voies et moyens), plus de 40 millions par an pour les communes
« bénéficiaires » (réponse ministérielle du 8 juillet 2025). Évaluation :
celles des ZRR, que FRR remplace, citées par le rapport d'information de
l'Assemblée de 2014.

Recoupé par un calcul indépendant sur le fichier de la DGCL : 4 456 FRR
« plus » (l'arrêté du 9 juillet 2025 en compte 4 466), 13 313 « socle »,
2 134 « bénéficiaires », 20 classées en partie, 11 bénéficiaires en partie,
à l'unité dans les fichiers écrits. Le Mayet-de-Montagne est « bénéficiaire ».

**Les quatre derniers zonages de commune** ont leur page, sans collecte
nouvelle — les fichiers de zonage les portaient déjà : les quartiers
prioritaires (chaque commune avec ses quartiers), les zones tendues (par
catégorie, et la fusion des deux taxes sur les logements vacants au
1er janvier 2027, que la page de commune annonce aussi), Territoires
d'industrie et les contrats pour la réussite de la transition écologique
(la liste des territoires et des contrats, avec leur nombre de communes ; pas
de séries avant / après pour les CRTE, qui couvrent tout le pays).
Évaluations citées : la Cour des comptes sur l'attractivité des quartiers
prioritaires (2020), sur Territoires d'industrie (2024) et sur la transition
écologique (2025, pour les CRTE). Pour les zones tendues, l'évaluation de
2016 sur les logements vacants est hébergée sur vie-publique.fr, qui refuse
cet environnement : la page le dit au lieu de la citer de seconde main.

Recoupé par un calcul indépendant sur les fichiers de zonage : 183
Territoires d'industrie (18 730 communes), 846 contrats nommés (849 signés
selon l'ANCT) couvrant 34 716 communes, 824 communes à quartier prioritaire,
1 430 communes en zone tendue et 2 259 en zone touristique et tendue — les
mêmes nombres que les pages.

**Les désignations internationales** ont une page par type, pas par bien
(décision du 13 novembre 2026) : les sites Ramsar, les réserves de
biosphère et le patrimoine mondial, sous `/dispositif/`, avec la nature
« désignation » (pas de séries avant / après). Les communes viennent des
données que le site avait déjà : les périmètres de l'INPN pour Ramsar et la
biosphère (les trois zones d'une réserve réunies sous son nom), la liste de
l'UNESCO et les périmètres régionaux pour le patrimoine mondial ; chaque page
donne la liste des sites, réserves ou biens, avec leur nombre de communes, et
dit ce que les fichiers ne couvrent pas (50 sites Ramsar sur 58, 15 réserves
sur 18, 50 biens sur 56). La section internationale de la page de commune y
renvoie. Sources : ministère de la Transition écologique (milieux humides,
patrimoine mondial), UNESCO et MAB France ; aucune évaluation publiée des
effets de ces désignations n'a été trouvée, et les pages le disent.

Recoupé par un calcul indépendant : 1 184 communes touchées par un site
Ramsar, 2 247 par une réserve de biosphère, 1 167 par un bien du patrimoine
mondial — les mêmes nombres que les pages.

**LEADER** a sa page (décision du 13 novembre 2026 : collecter région par
région, et préparer la demande d'un fichier national — brouillon dans le
dépôt privé). Aucune liste nationale ouverte des communes des groupes
d'action locale 2023-2027 n'existe. `scripts/leader-emettre.ts` lit ce que
publient les Régions : les Hauts-de-France (la liste des communes, y compris
25 communes du Val-d'Oise que compte le GAL du PNR Oise-Pays de France) et
les Pays de la Loire (les contours des 23 GAL, sous ODbL, croisés avec ceux
des communes par un point intérieur ; le contact nominatif du fichier n'est
pas lu). Chaque fichier `dep/XX-leader.json` porte la liste des régions
lues : la page de commune dit le GAL, ou « dans aucun GAL » dans une région
couverte, et rien ailleurs. La page du dispositif dit en tête que la liste
est partielle et nomme les régions couvertes. Pas encore lus : le Grand
Est (seule la partie lorraine de la Grande Région est publiée, dans la
projection luxembourgeoise) et la Normandie (son SIG refuse
l'environnement de développement).

Recoupé par un calcul indépendant : les 2 346 communes actuelles du
fichier des Hauts-de-France, à l'unité ; pour les Pays de la Loire, 953
communes par le point intérieur contre 952 par le barycentre — un seul
écart, une commune de la Sarthe en bordure de périmètre.

**La page générale des dispositifs** (`/dispositif`) dit ce que le site
appelle ainsi, range les dix-huit pages en cinq familles — programmes de
l'État, contrats, programmes européens, zonages, désignations
internationales —, explique comment chacune fonctionne, comment lire une
page de dispositif (sources, communes, évaluations, séries descriptives) et
ce que le site ne dit pas. Chaque page de dispositif et la section des
programmes et zonages de la commune y renvoient.

**LEADER ne se tait plus** dans les régions que la collecte n'a pas lues :
la page de commune dit que le site ne sait pas, faute de liste nationale et
de liste de sa région.

**LEADER en Normandie** (14 novembre 2026). La page du SIG de la Région
refuse les lectures automatiques, mais son jeu sur data.gouv.fr
(`6ab70e7d55b2020a2104fa96`, Licence ouverte 2.0) désigne le service WFS de
la Région, fait pour elles : les contours des 18 GAL, lus en GeoJSON et
croisés avec les communes par le même point intérieur que les Pays de la
Loire. La couche porte aussi un « Territoire urbain inéligible » — Caen,
Rouen, Le Havre, Cherbourg-en-Cotentin, Évreux et leurs voisines —, qui
n'est pas un GAL et que la collecte écarte. 2 359 communes ; recoupé par un
calcul indépendant sur les centres des communes de geo.api.gouv.fr : 2 354
dans le même GAL, six écarts, tous en limite de périmètre (Granville et
Genêts, dont le centre tombe hors du tracé côtier). La base « Découpage
Normandie » de la Région a aussi une colonne `gal`, mais elle décrit la
programmation précédente : elle ne recoupe pas 2023-2027.

**LEADER en Auvergne-Rhône-Alpes** (15 novembre 2026). Les contours des 13
GAL de 2023-2027 sont publiés par le CRAIG pour la Région, sous Licence
ouverte 2.0, sur un service WFS (métadonnées
`7be81825-3576-4f58-9c8d-894361e6668e`) : la fiche dit « FEADER
2023-2027 », version du 5 mai 2023, métropoles exclues. Croisés par le même
point intérieur : 3 536 communes. Recoupé sur les centres des communes de
geo.api.gouv.fr : 3 533 dans le même GAL, trois écarts en limite de
périmètre (Léoncel, Ponsas, La Chambonie). Les communes hors GAL sont
celles des métropoles de Lyon, de Saint-Étienne, de Grenoble et de
Clermont, et de quelques autres agglomérations. Le Mayet-de-Montagne est
dans le GAL « des Terroirs bourbonnais », avec Vichy et Moulins.

Le tour des autres régions (même jour) : la Bourgogne-Franche-Comté et la
Corse ne publient que leurs GAL de 2014-2020 ; le Grand Est publie 35 GAL
sous Licence ouverte, dont les noms correspondent à ceux de 2023-2027, mais
avec des métadonnées de 2016-2019 — la programmation n'est pas confirmée
(voir plus bas : elle l'a été le 6 décembre) ;
le Centre-Val de Loire (23 GAL, « périmètre de candidature 2023-2027 ») et
la Nouvelle-Aquitaine (54 GAL) ont des services cartographiques publics
sans licence nommée, et le second ne dit pas sa programmation. Rien de
trouvé pour l'Île-de-France, la Bretagne, l'Occitanie, PACA et les
outre-mer.

**LEADER dans le Grand Est** (6 décembre 2026). La couche
`region-grand-est:gal` de DataGrandEst (fiche `FR-200052264-GAL_Grand_Est`,
Licence ouverte Etalab, mise à jour quotidienne, fiche datée du 3 décembre
2026) ne dit pas sa programmation ; elle se recoupe de deux côtés. Ses 35
GAL sont le nombre que la Banque des Territoires (Localtis, 13 octobre 2023)
donne pour la région en 2023-2027 ; 31 de ses noms sont ceux de la carte
2023-2027 de LEADER France, qui n'en montre que 31 ; les quatre autres sont
Alsace centrale, Pays de Briey, Épernay et Plaine des Vosges. Les contours sont tracés sur GéoFLA 2016 : croisés par
le point intérieur, 3 892 communes. La population de nos communes, pour les
dix-sept GAL entièrement lus dans les Ardennes, l'Aube, la Marne, la Meuse et
les Vosges que LEADER France chiffre, est à moins de 6 % de la sienne pour
quatorze d'entre eux ; trois s'en écartent (Pays d'Épinal, 134 000 contre 168 000 ;
Cœur de Lorraine, 25 000 contre 35 000 ; PNR des Ardennes, 58 000 contre
86 000 pour un GAL « Ardennes ») — un périmètre redessiné depuis 2016 ou un
chiffre de candidature, que la page ne tranche pas. La Normandie était déjà
lue (14 novembre).

**Rouages Pro dans l'en-tête, et une page « Participer »** (16 novembre
2026, demande du mainteneur). Un menu discret, « Rouages Pro », ouvert au
clic, liste les services de l'éditeur qui financent le site — marchés
publics, collectivités, immobilier, financements, financements de l'ESS,
données et extraits sur mesure — et le dit. C'est un `<details>` natif ;
`src/client/menu-pro.ts` le referme d'un clic ailleurs ou d'Échap. La page
`/participer` recueille les sources à suggérer et les avis, par une issue
publique ou par courriel ; elle dit ce que le site ne sait pas encore lire
faute de moyens (les délibérations publiées en PDF, qu'il faudrait passer à
la reconnaissance de caractères puis à une analyse automatique), et comment
il se finance, avec la contribution volontaire des structures de l'ESS sur
Pro — une prestation facturée, pas un don. Le pied de page y renvoie.
Le même jour, la contribution s'ouvre à toutes les structures (les
particuliers attendent l'avis d'un avocat sur la rétractation) ; sa seule
contrepartie, sur demande, est une ligne sans lien sur `/remerciements`, lue
dans `remerciements.yaml`, à la racine — hors de `contenu/`, dont la
validation refuse les noms de personnes. Le menu gagne « Sur mesure »
(`pro.rouages.fr/sur-mesure`, exemples de prestations et d'études).

**La réingestion n° 11** (14 novembre 2026, après #166) a été coupée à
350 minutes, 76 secondes après avoir écrit ses 101 départements. Trois
corrections : Sitadel était bien téléchargé mais lu à la virgule, alors que
DiDo sépare par des points-virgules (« aucune ligne lue ») ; Melodi
s'arrêtait net tous les 24 Mo et Node attendait cinq minutes avant de le
dire — un flux muet depuis trente secondes est maintenant coupé et repris ;
sur le runner auto-hébergé, le workflow a vingt-quatre heures au lieu de
350 minutes. Restent longs : les horaires de transport (une heure) et le
BODACC (vingt minutes).

**Les opérations de revitalisation de territoire** (16 novembre 2026) ont leur
page, `/dispositif/operations-de-revitalisation-de-territoire`, rangée parmi
les contrats. La liste vient du tableur du ministère chargé de la cohésion
des territoires sur data.gouv.fr (`63c69d70de98bf9a1fa11948`, Licence
ouverte 2.0), onglet « Suivi conventions » — la ressource CSV du même jeu
ne compte que 78 lignes. Seules les conventions signées sont retenues
(2 232 lignes), avec leur date de signature, dixième champ de
`dep/XX-zonages.json` ; une convention terminée, non signée ou en cours ne
l'est pas. 2 227 communes actuelles ; recoupé en Python sur le tableur :
2 225 à la même date, deux signées sans date (la page dit « signée »), quatre
anciennes communes de Hesdin et de Vars reportées sur la commune actuelle,
elle-même signataire, et Saint-Gervais-en-Belin (72287), dont le code n'est
plus dans le découpage. Le texte de la page cite la fiche outils du Cerema
(avril 2021) ; aucune évaluation propre aux ORT n'a été trouvée.

**La réingestion du 14 novembre 2026 a dépassé ses 350 minutes.** Le
correctif de la veille (reprise par plage) a marché pour FINESS et VigiEau,
mais deux sources ont mangé près de quatre heures à elles seules :

- **Sitadel** : le fichier communal entier compte 53 millions de lignes depuis
  2002, plus de 1,9 Go, servis par l'API DiDo sans taille annoncée. Quatre
  essais coupés à trente minutes, puis l'échec. On ne demande plus que ce que
  la fenêtre de dix ans lit — les douze dernières années, une par requête,
  les deux types de logement (« Tous Logements », « Individuel pur ») et six
  colonnes —, filtrés par l'API : environ 35 Mo par année. L'année en cours,
  vide en janvier (DiDo répond 400, « Le fichier est vide »), peut manquer
  sans changer la fenêtre. Recoupé sur l'Allier : 2025 filtré redonne les
  chiffres publiés pour 299 communes sur 306 ; les sept écarts sont des
  révisions entre le millésime de juillet et celui d'octobre (957 logements
  autorisés en 2025 dans le fichier publié, 979 aujourd'hui).
- **Melodi** (INSEE, fichiers du recensement) : les flux s'arrêtaient vers
  18 Mo, et chaque essai repartait de zéro, une vingtaine de fois. Le serveur
  accepte les plages d'octets mais ne l'annonce pas dans sa réponse entière ;
  la reprise est maintenant tentée dès que la taille du fichier est connue,
  et refusée si la taille totale d'une plage n'est pas celle du premier
  envoi.

**Cordouan et les sites de la Grande Guerre** ont leurs communes. Le phare,
que l'UNESCO situe en mer, est rattaché au Verdon-sur-Mer comme dans la base
Mérimée (PA00083858). Les 96 sites français du bien « Sites funéraires et
mémoriels de la Première Guerre mondiale (Front Ouest) », que la liste
ouverte de l'UNESCO ne détaille pas, viennent du résumé du dossier
d'inscription publié par le ministère de la Culture
(`scripts/patrimoine-mondial-complements.ts`) : 84 par le point central
du tableau, recoupé avec la commune qu'il nomme ; 12 par les communes
nommées, quand le site en couvre plusieurs ou que les coordonnées du
tableau sont fausses. 84 communes en tout. Seuls les biens de
Nouvelle-Calédonie, de Polynésie et des Terres australes restent sans
commune.

**Des photos, au clic** (décision du 13 novembre 2026). La page de commune a
deux boutons : « Voir en photo », en tête, pour l'image principale de la
commune sur Wikidata (le même que dans « La commune mystère ») ; « Voir les
monuments et les objets en photo », dans la section des monuments
historiques, pour les images des éléments Wikidata qui portent leur
identifiant Mérimée ou Palissy (`src/client/photos-patrimoine.ts`). Rien ne
part vers Wikimedia sans clic ; l'auteur et la licence sont lus sur Commons
à l'affichage et ne sont conservés nulle part ; `/mentions` le dit. Les
photos de la base POP sont écartées : elles portent un droit de la RMN-GP,
que POP exclut de sa licence ouverte. Couverture mesurée le 13 novembre
sur Wikidata : 98,5 % des communes, 85 % des monuments historiques, 6 % des
objets mobiliers. Les fichiers `dep/XX-monuments.json` et
`dep/XX-objets.json` restent désormais dans le site (13 Mo), lus seulement
au clic (`integrations/elaguer.mjs`).

**Les communes en photo** sur la page d'une intercommunalité et d'un
département : le même bouton au clic, l'image principale de chaque commune
sur Wikidata, les plus peuplées d'abord, soixante au plus
(`PhotosCommunes.astro`, `src/client/photos-communes.ts`). Les galeries
partagent désormais leur code (`src/client/commons.ts`).

## Phase 3 — Élargir

- **Rouages économiques** : métiers, filières, chaînes de valeur. Même modèle,
  autres nœuds. Cadrés le 18 octobre 2026 dans `10-rouages-economiques.md` :
  trois sources qui tiennent (ROME 4.0, Observatoire des prix et des marges,
  les textes), aucune entité nouvelle, trois règles de validation, et un
  premier lot de trois processus — la commune qui achète, la commande à la
  facture, du blé à la baguette. Validé le 19 octobre 2026, avec la règle
  reformulée — une entreprise est nommée quand une source publique la
  désigne — ; le premier lot est écrit le même jour (voir le document).
- **Rouages de l'influence** (prebunking), une fois la neutralité installée, et
  sous la règle absolue : des mécanismes, jamais des personnes.

## Phase 4 — Les outils communautaires

Recherche dans les délibérations · lecture assistée du PLU · recherche de la
procédure applicable. Adossés au graphe, jamais construits isolément. Voir
`07-risques.md` avant la première ligne de code.

Où en sont les trois : la recherche dans les délibérations est en ligne
(section 8 du cadrage) ; la procédure applicable est construite et attend
la relecture d'un praticien (section 9, `docs/09-relecture-autorisations.md`) ;
la lecture assistée du PLU est cadrée le 18 octobre 2026 (section 10) —
« ce qui touche ma parcelle », puis la page du règlement elle-même ; le
premier niveau est construit le 19 octobre (`/simulateurs/ma-parcelle`) et
attend, comme la procédure, la relecture d'un praticien
(`docs/11-relecture-parcelle.md`).

## Ce qu'on ne fait pas

- Pas d'articles. Jamais. Le plafond de 280 signes sur les résumés est là pour
  ça, et il est appliqué par le schéma.
- Pas de comptes utilisateurs avant la phase 4.
- Pas de commentaires : coût de modération sans rapport avec la valeur.
- Pas de couverture nationale exhaustive : mieux vaut un réseau dense et juste
  qu'un annuaire creux.

### Relecture sur les vraies données, qui finance la commune, les recoupements (9 octobre 2026)

**Relecture**, après la réingestion du 9 octobre, sur l'Allier, Paris, le
Finistère et la Haute-Garonne (1 181 pages de communes) : aucune erreur
JavaScript, aucun « NaN » ni « undefined », aucun débordement. Deux
défauts corrigés : l'ordre des associations existantes, rangées par leur
dernière déclaration sans le dire ; et les 1 796 représentants d'intérêts
de Paris décrits en entier (942 Ko), désormais trente décrits et les autres
nommés. Reste un constat : une page de commune pèse 327 Ko de HTML en
médiane, dont 19 % de marchés — ceux de l'intercommunalité, repris sur la
page de chacune de ses communes — et 28 % de SVG. À traiter pour le poids
du déploiement.

**Décision du mainteneur, 12 novembre 2026** : les marchés de
l'intercommunalité quittent la page de ses communes pour la sienne
(`/intercommunalite/<SIREN>#marches`), et la commune garde une phrase qui
dit combien elle en a notifié, avec le lien. Le rapprochement par le nom
suit : sous l'élu, sur la page de sa commune, comme avant ; sous le marché,
sur la page de l'intercommunalité, pour chaque élu de ses communes qui siège
au conseil communautaire — vérifié sur tout le pays, les 6 rapprochements
concernés y sont, aucun ne se perd. Mesuré sur l'Allier : la page de commune
passe de 393 à 383 Ko en médiane. Le reste des doublons vient des syndicats
départementaux (énergie, déchets, eau), repris chacun sur 130 à 200 pages :
non touché, faute de page à eux.

**Même décision pour les syndicats, 12 novembre 2026** : chaque syndicat
qui publie des marchés a sa page (`/syndicat/<SIREN>`) — ses compétences
d'après BANATIC, ses marchés et ses échéances, ses communes membres —, et la
page de commune ne garde que ses propres marchés, suivis de la liste de ses
groupements, l'intercommunalité d'abord, chacun avec son nombre de marchés et
le lien vers sa page. 1 318 pages de syndicat en France. Pas de rapprochement
par le nom sous leurs marchés : le répertoire des élus ne dit pas qui
représente sa commune au comité d'un syndicat. Allier : page de commune
médiane de 383 à 327 Ko ; au Mayet-de-Montagne, de 478 à 413 Ko.

**Qui finance la commune**, en tête de l'onglet de l'argent : les postes
des comptes qui viennent d'autres que la commune, par habitant et face à la
médiane, puis les subventions d'investissement de l'État et les fonds
européens, projet par projet. Les deux niveaux ne s'additionnent pas, et le
bloc le dit.

**Recoupements** : titulaire de marché inscrit au répertoire des
représentants d'intérêts (par le SIREN), bénéficiaire de subvention aussi
titulaire d'un marché de la même collectivité (par le SIREN, à la prochaine
réingestion). Le rapprochement par le nom avec les déclarations d'intérêts
des élus attendait la décision du mainteneur : validé le 10 octobre (voir
plus bas).

**Validé par le mainteneur le 10 octobre** : l'ordre des associations, les
représentants d'intérêts de Paris, « Qui finance la commune ». Le poids des
pages lui paraît raisonnable tant qu'il sert la compréhension : pas de
réduction prévue.


### L'argent public : le budget de l'État, première phase (10 octobre 2026)

Une troisième section du site, `/argent-public`, à côté du fonctionnement
et des données de chez soi : ce que l'État dépense, mission par mission,
programme par programme, action par action.

**La source** : le jeu « PLF 2026 — Budget vert » de la direction du Budget
(`scripts/budget-etat-emettre.ts`, un fichier national
`budget-etat.json`). Il sert au rapport environnemental, mais porte toute la
dépense sur le périmètre des dépenses de l'État : 479,5 Md€ de crédits et
21,4 Md€ de taxes affectées pour 2026 — les 501 Md€ que dit sa description,
vérifié à la somme —, plus 88,3 Md€ de dépenses fiscales. Le ministère de
chaque programme vient des données de comptabilité générale de l'État
(DGFiP, exercice 2025) ; 18 programmes sur 157 n'y en ont pas, et restent
sans.

**Les règles** : un seul chiffre affiché à la fois, au choix — dépensé en
2024, voté pour 2025, proposé pour 2026 —, la page dit toujours lequel, et
les listes se rangent selon l'exercice choisi. Une seule échelle pour toutes
les barres. Les taxes affectées et les dépenses fiscales restent à part ;
aucune somme ne mêle dépenses fiscales et crédits. Les prélèvements sur
recettes sont présentés pour ce qu'ils sont, pas comme des missions. La ligne
négative « T3 – contribution au CAS » est dite telle que le fichier la nomme,
sans explication inventée.

**Les liens** : les programmes et prélèvements dont le libellé nomme un
acteur du réseau (gendarmerie, police, juridictions administratives,
Assemblée, Sénat, Conseil constitutionnel, Présidence, collectivités, Union
européenne) renvoient à sa fiche, et sa fiche y renvoie. « Qui la finance »,
sur la page de commune, situe la dotation globale parmi les prélèvements sur
recettes.

**La suite** :

- **le voté face au dépensé, pour une même année** — le souhait du
  mainteneur : la loi de finances initiale face à l'exécution, programme par
  programme. Ce jeu ne le permet pas (l'exécution 2024 face au voté 2025) ;
  il faudra les lois de règlement ou les situations mensuelles ;
- **les comptes de l'État sur dix ans** (`balances_des_comptes_etat`,
  2016-2025) : la comptabilité générale, une troisième nature de chiffres ;
- **l'exécution mois par mois** (situations mensuelles budgétaires) ;
- **le budget 2027** : le jeu du projet 2027 portera un autre identifiant ;
  la veille surveille celui de 2026, qui ne doit plus bouger ;
- **les totaux de la Sécurité sociale et des collectivités**, pour que la
  dépense publique entière ait sa place, chacune avec sa nature.

### Le rapprochement par le nom, élus et titulaires (10 octobre 2026)

La méthode proposée le 9 octobre, validée le 10 : un titulaire de marché qui
porte le même nom qu'une société ou un organisme de la déclaration
d'intérêts d'un élu, sur les seuls marchés des collectivités où il siège
(`src/modele/recoupements.ts`, détail dans `docs/07-risques.md`). Affiché
sous l'élu — sur la page de la commune et sur celle du département ou de la
région — et sous le marché, y compris dans les lignes que « Voir les autres »
fait apparaître. Calculé au build sur les données déjà collectées : rien à
réingérer. Au passage, les objets de marchés qui arrivaient avec des
entités HTML (« d&#8217;électricité ») sont rendus en clair.

### Les jeux : une quatrième section (10 octobre 2026)

Une section `/jeux`, à côté du fonctionnement, des données de chez soi et
de l'argent public, sur l'idée du mainteneur : apprendre qui décide quoi en
jouant, dans un esprit collaboratif et complémentaire.

**D'abord ce qui existe** : `contenu/jeux.yaml` recense les jeux tenus
ailleurs, rangés en trois genres — deviner un lieu d'après une donnée
(Worldle, Tradle), contribuer à une base en jouant (Hunger Games d'Open Food
Facts, Wikidata Game), simuler une décision publique. Chaque entrée dit son
principe en une phrase, les données d'où il part et le jour où on l'a vu en
ligne ; la validation y applique les règles de tout `contenu/` (pas de nom de
personne, sigles au glossaire). Écartés après vérification : le
« cyber-budget » du ministère (2006), qui ne répond plus, et le jeu de table
de Citéco sur l'équilibre budgétaire, qui ne part d'aucune donnée. Aucun jeu
trouvé, à ce jour, sur les communes françaises, sur les ventes de DVF ou sur
la répartition des compétences : c'est la place de ceux de Rouages.fr.

**Ce que Rouages.fr prépare** — rien n'en paraît sur le site : décision du
mainteneur, on n'annonce pas un jeu avant qu'il soit jouable. La page ne
montre que les jeux tenus ailleurs.

- **Qui décide ?** — pour une commune tirée au sort (ou la sienne), retrouver
  qui exerce une compétence. Données : la résolution territoriale déjà
  calculée (BANATIC et le graphe). Le cas `variable_selon_territoire` se
  joue comme les autres, puisque la réponse locale est connue ; une
  compétence `a_confirmer` n'entre pas dans les questions.
- **La commune mystère** — des indices successifs tirés de la page de
  commune (département, intercommunalité, tranche de population, écoles,
  gare), la distance et la direction après chaque essai, comme Worldle.
  Données : `public/territoires/`, les contours d'Admin Express.
- **Plus ou moins** — deux communes, laquelle a le plus de… Seulement des
  indicateurs déjà affichés, avec leur millésime, et jamais deux millésimes
  différents face à face.
- **Le bon ordre** — remettre les étapes d'un processus dans l'ordre. Données :
  `contenu/processus/`. Seuls les processus `etabli` entrent.
- **Où va l'argent** — classer des missions du budget de l'État. Données :
  `budget-etat.json`, un seul exercice par partie, dit à l'écran.
- **À combien s'est-elle vendue ?** — fait le 10 octobre, voir plus bas.

**Les règles**, celles du site : aucune personne à deviner — ni élu, ni
nuance politique, ni titulaire de marché — ; aucun palmarès de communes
présenté comme un jugement ; chaque réponse renvoie à la page qui la source ;
un chiffre n'entre dans une question que s'il est affiché ailleurs sur le
site. Pour DVF, si un « juste prix » vient un jour : la commune et le type de
bien, jamais l'adresse ni la parcelle.

**Techniquement** : des pages statiques, les questions tirées au build ou
dans le navigateur depuis les fichiers déjà publiés, aucun compte, aucun
classement entre joueurs (pas de comptes avant la phase 4).

### Le premier jeu : « À combien s'est-elle vendue ? » (10 octobre 2026)

Choisi par le mainteneur : deviner le prix d'une vraie vente de DVF, située à
la commune et à l'année. `/jeux/prix`, annoncé sur `/jeux` maintenant qu'il
est jouable.

**Les données** : `scripts/dvf-emettre.ts` garde, en plus des médianes, les
ventes d'un seul logement de chaque commune d'au moins dix ventes sur trois
ans, sans les 10 % extrêmes du prix au m² de son type, quarante au plus dans
un ordre fixe, arrondies (prix au millier, surface à 5 m², terrain à
100 m²), sans adresse, parcelle ni date (`ventesDuJeu`). Un fichier par
département, `public/territoires/jeux/dvf/XX.json` : 14 Mo pour 97
départements, 445 Ko pour le plus lourd (le Nord). Lu au 10 octobre : 247
communes de l'Allier, dont Le Mayet-de-Montagne (40 maisons, aucun
appartement).

**Les garde-fous** de `docs/07-risques.md` : pas d'indexation (`robots.txt`,
`X-Robots-Tag` par `public/territoires/jeux/.htaccess`, `noindex` sur la
page), lecture des ventes au clic seulement, retrait sur signalement,
mention dans `/mentions`.

**La partie** : un département, une commune si l'on veut ; cinq ventes,
tirées commune d'abord pour que les villages sortent autant que la
préfecture ; 100 points pour le prix exact, 2 de moins par point d'écart.
Après chaque réponse, le prix médian de la commune — déjà publié sur sa
page — et le lien vers elle.

**Le lieu et le défi du jour** (demande du mainteneur, même jour) : un seul
champ pour une commune, un code postal — souvent plusieurs villages —, une
intercommunalité ou un département (`src/client/jeu-prix-lieu.ts`, les
territoires jouables dans `/jeux/prix-territoires.json`). Chaque lieu a son
adresse, `?t=c-03165`, `?t=cp-03250`, `?t=e-200071363`, `?t=d-03`. Pour un
lieu et un jour (heure de Paris), les cinq mêmes ventes pour tous, tirées
d'une graine : le score se compare, il se partage. Le défi se joue une fois
— le navigateur garde les essais et rend le résultat au retour —, puis des
parties libres. Une commune de moins de dix ventes renvoie à son
intercommunalité et à son département.

**Le partage** : un texte — lieu, date, une case par vente (🟩 80 points et
plus, 🟨 50, 🟧 moins, 🟥 aucun), score, adresse du défi —, par le partage
natif du téléphone, la copie, ou X, Bluesky, Facebook, WhatsApp et LinkedIn
(qui ne reprend plus de texte : l'adresse seule). Instagram n'a pas
d'adresse de partage : une image du résultat (1 080 × 1 350, le même
contenu), partagée comme fichier quand le téléphone le permet, sinon
enregistrée pour être publiée depuis l'application. Aucune vente dans le
texte ni dans l'image (`docs/07-risques.md`).

**La suite possible** : partir de la page d'une commune (« jouer avec les
ventes de la commune ») ; un mode appartements seuls dans les grandes villes ;
une image de partage par défi, si les aperçus de liens le demandent.

### Cinq jeux de plus (10 octobre 2026)

Demandés par le mainteneur le même jour. Tous ont le défi du jour du jeu
des prix — la même partie pour tout le monde, un lieu et un jour donnant la
même graine —, la mémoire du navigateur et le partage (texte, et image pour
Instagram), sortis du jeu des prix dans un socle commun :
`src/client/jeux-commun.ts`, `jeux-lieu.ts` (le champ de lieu, réglé par
jeu : quels genres de lieu, quelle liste de territoires), `jeux-communes.ts`,
`jeux-classement.ts`, et les composants `src/composants/jeux/`. Le jeu des
prix y est rebranché à l'identique : mêmes tirages, même mémoire.

- **Qui décide ?** (`/jeux/qui-decide`) — sur une commune, cinq compétences
  et pour chacune la commune, son intercommunalité, un syndicat (toujours
  un, pour que sa présence ne trahisse pas la réponse), le département, la
  région. Les réponses sont les verdicts de la page de la commune : le
  calcul sort de `ficheCommune` dans `verdictsCommune`, que lisent la page
  et `/jeux/qui-decide/XX.json`. Ni « non renseigné », ni compétence à
  confirmer. Au Mayet-de-Montagne, la mobilité : CA Vichy Communauté.
- **La commune mystère** (`/jeux/commune-mystere`) — sur un code postal,
  une intercommunalité ou un département ; moins de huit communes, et le
  périmètre s'élargit aux voisines, anneau par anneau. Six essais, deux
  indices au départ et un de plus par erreur, la distance et la direction
  entre les centres des contours d'Admin Express. Taper son village propose
  son code postal et son intercommunalité.
- **Plus ou moins** (`/jeux/plus-ou-moins`) — huit duels sur les chiffres
  des pages de commune : habitants (et en 1901), niveau de vie médian, prix
  médian d'une maison, distance à la gare, écoles ; jamais moins de 5 %
  d'écart, jamais la même commune deux duels de suite. Les communes, leurs
  voisines et leurs chiffres : `/jeux/communes/XX.json`, partagé avec la
  commune mystère.
- **Le bon ordre** (`/jeux/ordre`) — une des démarches du réseau (toutes
  « établies »), étapes mélangées, trois essais ; une étape bien placée se
  fige. Les éléments se déplacent par boutons : clavier, lecteur d'écran,
  doigt.
- **Où va l'argent ?** (`/jeux/argent`) — cinq missions du budget de l'État
  à ranger, crédits votés pour 2025, jamais deux à moins de 10 % l'une de
  l'autre, sans les prélèvements sur recettes. Même moteur que le bon ordre.

Aucun de ces jeux ne montre de donnée personnelle ni de chiffre absent des
pages du site. Ils sont indexables, au contraire du jeu des prix.

### Comparer jusqu'à cinq, « Là où je suis », vérifier une entreprise (10 octobre 2026)

- **Comparer jusqu'à cinq communes** : une colonne par commune, cinq sur un
  grand écran ; en dessous, la grille défile de côté, et un téléphone
  empile les communes. L'adresse devient `?c=03165,03310,…` ; l'ancienne,
  `?a=…&b=…`, est toujours lue.
- **« Là où je suis »**, sous le grand champ de l'accueil et des « Données de
  chez moi » : la position, demandée par le navigateur, arrondie à une
  dizaine de mètres, est envoyée une fois à l'API Découpage administratif
  (geo.api.gouv.fr), qui renvoie la commune. `/mentions` le dit.
- **Vérifier une entreprise**, sous les marchés et sous les entreprises :
  l'Annuaire des entreprises, l'avis de situation SIRENE, Data INPI, VIES pour
  la TVA intracommunautaire, le BODACC, la Base adresse nationale.

**Proposé, puis fait le 11 octobre (voir plus bas) :**

- **Un requêteur** : choisir des critères (moins de N habitants, un club de
  football, une école, une commune soumise à la loi SRU…) et obtenir la
  liste des communes, avec des recoupements à la volée. Faisable sans
  serveur : un index national des indicateurs déjà publiés, lu dans le
  navigateur, comme l'index de recherche. Chaque critère dit sa source ; la
  liste ne calcule rien qui ne soit déjà sur les pages.
- **Le plus proche** : fait le 11 octobre (voir plus bas).

### Le plus proche : équipements, entreprises, associations (11 octobre 2026)

Une page `/le-plus-proche` : depuis une commune — saisie, ou « Là où je
suis » —, l'équipement, l'entreprise ou l'association la plus proche, quand
elle manque sur place. Un lien y mène depuis les équipements et les
associations de chaque commune.

- **Les équipements** (85 types de la base permanente des équipements) et
  **les associations** (29 domaines du répertoire national) sont comptés par
  commune : la distance va du centre d'une commune à celui de l'autre, à vol
  d'oiseau. `scripts/proximite-emettre.ts` réordonne, en fin d'ingestion, ce
  que les autres collectes ont écrit : le centre de chaque commune (le
  barycentre du plus grand anneau de son contour, au millième de degré) et,
  par type ou par domaine, les communes qui en ont. Un petit fichier par
  question, chargé à la demande ; 4,4 Mo en tout, rien à télécharger de plus.
- **Les entreprises** viennent de l'API Recherche d'entreprises de l'État,
  autour du centre de la commune, dans un rayon de 5, puis 15, puis 50 km :
  34 activités du quotidien, chacune avec ses codes NAF, vérifiés contre la
  nomenclature de l'INSEE (`src/modele/activites-proches.ts`). L'API filtre
  l'entreprise, pas l'établissement : la page ne garde que les
  établissements ouverts qui exercent l'activité. Un établissement non
  diffusible est compté, pas nommé. Seul le centre de la commune part vers
  l'API ; `/mentions` le dit.
- **L'annuaire RGE** de France Rénov' rejoint les outils pour vérifier une
  entreprise.

### Trouver des communes : le requêteur (11 octobre 2026)

Une page `/trouver-des-communes` : des critères qu'on combine, et la liste
des communes qui y répondent toutes, de la plus peuplée à la moins peuplée,
avec un export CSV et une adresse qui garde la recherche.

- **Les critères demandés par le mainteneur** : la population (de… à…), et
  « au moins N » ou « aucun » pour les équipements sportifs (12 types), les
  écoles (maternelle, élémentaire, primaire, collège) et la santé (13 types,
  de la maison de santé à la pharmacie), d'après la base permanente des
  équipements. S'y ajoutent le département, les autres types de la base et
  les domaines d'associations, déjà prêts.
- **Rien de nouveau à collecter ni à calculer** : la page lit l'index des
  communes et les fichiers de `proximite/` — un par critère choisi.
- La page dit ce que la liste ne dit pas : un terrain n'est pas un club, une
  école se compte sous trois noms, un médecin compté n'est pas un rendez-vous.
- Vérifié contre un calcul indépendant : dans l'Allier, 26 communes de 500
  habitants au plus ont une école primaire et pas de pharmacie, 18 avec un
  terrain de grands jeux.

### Les jeux : revenir, apprendre, partager (11 octobre 2026)

Les cinq pistes proposées le 10 octobre, validées en bloc par le mainteneur.

**Revenir chaque jour.** Chaque jeu garde dans le navigateur l'historique de
ses défis du jour (soixante jours, `jeux-commun.ts`) : la fin d'un défi
montre la série de jours, les sept derniers jours et le temps avant le
prochain défi, à minuit à Paris. La page `/jeux` dit pour chaque jeu si le
défi du jour reste à jouer, ou le score s'il est fait.

**Moins de friction.** Le lieu choisi dans un jeu sert aux autres
(`quandLieu` et `retenirLieu`, `jeux-lieu.ts`) : un jeu qui ne se joue pas
sur une commune seule en prend le code postal, à défaut l'intercommunalité.
Chaque page de commune propose, dans « Aller plus loin », les jeux réglés sur
elle ou sur son code postal. Le jeu des prix a un curseur et des pas de
± 1 000 et ± 10 000 € ; le haut du curseur suit la vente la plus chère du
périmètre.

**Des retours plus parlants.** La commune mystère dessine son périmètre (les
contours au trait grossier, ajoutés à `/jeux/communes/XX.json`) : les essais
s'y colorent selon la distance, une commune se propose d'un clic, la commune
mystère s'éclaire à la fin. Le jeu des prix place sur une même règle
l'estimation, le prix et la médiane de la commune. Une animation brève
marque les bonnes réponses et les erreurs, sauf pour qui a demandé à son
système de réduire les animations.

**Apprendre.** « Qui décide ? » donne après chaque réponse le résumé de la
fiche de la compétence ; « Le bon ordre » révèle avec la réponse le délai de
chaque étape — au plus, au moins, environ, selon sa nature. Les récapitulatifs
de fin mènent à chaque fiche ou page de commune.

**Finitions.** Une image d'aperçu par jeu et pour le site (`og:image`,
1 200 × 630, `public/apercus/`, refaite par `scripts/apercus.mjs`). Les six
jeux ont été joués au clavier seul, focus visible partout.

**La fréquentation, sans traceur.** Rien n'est ajouté aux pages : ni script,
ni cookie, ni pixel. La piste est de lire les journaux que le serveur tient
déjà — chez l'hébergeur (un outil comme AWStats ou GoAccess, s'il est
proposé), ou les statistiques de trafic du service placé devant le site.
Ce qui se compte ainsi : les pages vues par jeu et la fréquentation de
`/jeux/*.json`, qui dit combien de parties commencent. À vérifier auprès de
l'hébergeur avant d'en promettre quoi que ce soit dans `/mentions`.

### Des jeux à partager : courbes, cartes, récits et duels (17 octobre 2026)

Les six pistes proposées le 16 octobre, toutes retenues par le mainteneur.

- **Devine la courbe** (`/jeux/devine-la-courbe`). On trace au doigt la
  population de sa commune depuis 1876, puis la vraie courbe se dessine par
  dessus. Une case par époque, d'après les séries historiques de l'INSEE
  (`/jeux/courbes/XX.json`).
- **La silhouette** (`/jeux/silhouette`). On reconnaît une commune à sa
  forme : la distance et la direction à chaque essai, les voisines au
  troisième, la première lettre au cinquième.
- **Le chrono de l'interco** (`/jeux/chrono`). On nomme toutes les communes
  de son intercommunalité, à quatre secondes par commune, et la carte se
  remplit à chaque bonne réponse.
- **Ta commune en 30 secondes**, en deux formats :
  - le récit, sur chaque page de commune : un bouton, des cartes animées
    qui défilent seules, une image au format story à partager, et le lien
    `#en-30-secondes` ;
  - le jeu (`/jeux/en-30-secondes`), où une question précède chaque carte.

  Les chiffres sont ceux de la page : population, naissances et décès,
  budget sur 100 €, prix d'une maison, associations, participation aux
  municipales, prix de l'eau (`/jeux/recit/XX.json`). Une carte sans
  chiffre est sautée.
- **Le duel**, commun à tous les jeux du jour. Le lien porte le jeu, le jour,
  le lieu, le score et, si on le souhaite, un pseudo : l'autre joueur
  rejoue la même partie, puis une course compare les deux scores. Rien ne
  part vers un serveur, et une partie rejouée pour un duel ne compte pas
  dans la série.
- **Les cartes des départements** (`/jeux/cartes-departements`). Une
  bataille de huit chiffres en cinq manches contre l'ordinateur, avec la
  collection des 101 départements gardée dans le navigateur
  (`/jeux/cartes.json`, contours allégés à 290 ko).

Les animations s'arrêtent pour qui demande à son système de les réduire.
Chaque jeu se joue au clavier, les flèches suffisant pour tracer la courbe.

### Une section « Simulateurs » : estimer un bien ou un terrain (11 octobre 2026)

Demandée par le mainteneur, avec sa méthode : un bien vaut la somme de ses
parts — l'habitable, le terrain constructible, les terres, les bois, les
locaux d'activité comptés pour une part de l'habitable — et un modificateur
pour l'état. Une entrée au menu, une porte sur l'accueil, `/simulateurs`,
et un premier simulateur, `/simulateurs/estimation`.

**Les prix de chaque part** sont mesurés sur les ventes DVF des trois
dernières années, à la collecte (`scripts/estimation-emettre.ts`, appelé par
`dvf-emettre.ts`), par commune avec ses voisines jusqu'à cent ventes de
maisons et quinze de chaque terrain (trois anneaux au plus, voisines
d'après les contours de l'ingestion précédente) :

- terres et bois : médianes à l'hectare des terrains nus d'une seule nature,
  les terres par taille (moins d'un demi-hectare, jusqu'à deux, au-delà) —
  un petit pré se vend bien plus cher à l'hectare qu'un grand ;
- terrain constructible vendu seul : médiane au m² ;
- habitable et terrain de la maison : régression robuste (Huber), sans
  constante, sur prix − terres − bois ;
- locaux d'activité : un quart de l'habitable, l'hypothèse du mainteneur —
  DVF n'en vend pas assez et ne donne aucune surface pour les dépendances ;
- l'état : un curseur au jugement de qui estime, de −40 % à +40 % sur le
  bâti ; aucun pourcentage n'est attribué à un état, les ventes ne le
  disent pas.

**La précision** est mesurée par validation croisée en cinq parts sur les
ventes de maisons du voisinage : écart médian et quartiles du rapport prix /
estimation, qui font la fourchette affichée. Au Mayet-de-Montagne, avec ses
voisines (183 maisons) : 481 €/m² habitable, 34,8 €/m² de terrain de
maison, 13,8 €/m² de terrain seul, terres 2 013 €/ha entre un demi et deux
hectares, bois 2 887 €/ha, écart médian 40 %. Le mainteneur avait établi la
méthode à la main sur les ventes de 2017 à 2022 : le prix des terrains
constructibles vendus, retranché des prix totaux pour trouver la valeur du
reste, et des propriétés semblables comparées pour la part des dépendances.
Ses valeurs d'alors ne se transposent ni dans le temps ni ailleurs : c'est
la démarche qui est reprise, pas les chiffres.

Les départements que DVF ne couvre pas (Alsace, Moselle, Mayotte) n'ont pas
d'estimation, plutôt que celle de leurs voisins. Les fichiers
(`territoires/simulateurs/estimation/XX.json`, 2,8 Mo pour la France) ne
contiennent que des prix agrégés, aucune vente.

**Le DPE, essayé sur l'Allier.** Les ventes DVF ne disent pas l'étiquette du
bien ; la base des DPE de l'ADEME donne l'adresse de chaque diagnostic. En
rapprochant une vente de maison d'un DPE de la même commune, à moins de 30 m,
établi dans les deux ans avant la vente, pour une surface à ±20 % : 3 930
ventes sur 10 187 (39 %) de 2023 à 2025. À surface, terrain et commune
égaux, par rapport à D : A +35 %, B +30 %, C +12 %, E −15 %, F −28 %,
G −37 %. L'écart médian de l'estimation passe de 26 à 22 % sur ces ventes.
Le même modèle, en pourcentages et avec un effet par commune, s'écarte de
30 % sur toutes les ventes de maisons de l'Allier, contre 32 % pour le calcul
additif publié : la forme du modèle compte peu, le DPE davantage.

**Le DPE dans le simulateur, sur l'Allier seulement (11 octobre 2026).**
`scripts/dpe-maisons-emettre.ts` met en cache (`.cache/dpe-maisons-XX.json`,
hors du dépôt) le point, l'étiquette, la surface et la date des DPE de
maisons — 33 474 pour l'Allier ; `estimation-emettre.ts` les rapproche des
ventes quand le cache est là et publie les seuls multiplicateurs par
étiquette, le nombre de ventes rapprochées et, par commune, le multiplicateur
moyen des maisons du lieu, tiré de la répartition des étiquettes. Le
simulateur propose l'étiquette ; sans elle, l'estimation vaut pour une maison
ordinaire de la commune, et l'écart s'applique à l'habitable et au terrain de
la maison, mesurés ensemble. Justification dans `docs/07-risques.md`. Au
Mayet-de-Montagne, une maison F vaut −9 % par rapport à la maison ordinaire
de la commune, où les étiquettes basses sont nombreuses.

**Le DPE pour toute la France, mesuré par région (11 octobre 2026).** Les
DPE des maisons de tous les départements — 4,58 millions, 547 Mo en cache,
une vingtaine de minutes à trois départements à la fois — sont collectés par
l'ingestion avant l'estimation. L'effet de l'étiquette est mesuré région par
région, sur 25 000 à 80 000 ventes rapprochées chacune. Il est plus faible
que sur l'Allier seul : par rapport à D, F de −8 % (Île-de-France) à −22 %
(Hauts-de-France), G de −12 % à −30 % ; l'écart médian passe de 17-22 % à
15-19 % sur les ventes rapprochées. En Île-de-France, l'emplacement écrase
l'étiquette. La Corse et les départements d'outre-mer n'ont pas assez de
ventes rapprochées (moins de cinq cents) : pas d'étiquette proposée. Au
Mayet-de-Montagne, une maison F vaut −5 % par rapport à la maison ordinaire
de la commune. Le rapprochement ne regarde que les DPE de la bande de
latitude de la vente : les 17 minutes de la collecte DVF, estimation et
mesure régionale comprises, tiennent sur la France entière.

**Rénover : ce que ça coûte, ce que ça rapporte (12 octobre 2026).** Un
second simulateur, `/simulateurs/renovation` : la valeur de la maison avant
et après travaux, d'après l'effet de l'étiquette mesuré dans la région ;
MaPrimeRénov' pour une rénovation d'ampleur au barème des dossiers déposés
depuis le 1er septembre 2026 (guide de l'Anah, édition septembre 2026, et
délibération n° 2026-23) ; la décence énergétique pour louer (décret
n° 2023-796). Les barèmes sont dans `src/modele/bareme-renovation.ts`, avec
leurs textes et leur date de relecture : à relire à chaque changement de
l'Anah. Ni économies d'énergie, ni coût des travaux estimé : aucune source
publique ne les mesure logement par logement, le simulateur part des devis.

**Frais d'achat : qui touche quoi (12 octobre 2026).** Un troisième
simulateur, `/simulateurs/frais-achat` : les « frais de notaire » d'un achat,
poste par poste et bénéficiaire par bénéficiaire — le département au taux
qu'il a voté (tableau de la DGFiP au 1er juin 2026 : 89 départements sur 101
à 5 %), la taxe communale et son destinataire (la commune au-delà de 5 000
habitants, sinon le fonds départemental de péréquation), l'État, le
notaire ; le surcoût de la hausse votée, l'exonération des primo-accédants,
le neuf ; et ce que ces droits rapportent au département. Ce que le
calculateur des notaires ne dit pas : à qui va l'argent, et qui en décide.
Les taux sont dans `src/modele/bareme-achat.ts`, à mettre à jour à chaque
tableau de la DGFiP (1er juin et 1er janvier).

**Louer : ce que ça rapporte (12 octobre 2026).** Un quatrième simulateur,
`/simulateurs/locatif` : le rendement brut et net, avant impôt, d'un
logement mis en location. Le prix est prérempli avec le prix médian au m²
des ventes de la commune (ou du département), le loyer avec la carte des
loyers (charges comprises, avec sa fourchette) ; les frais d'achat suivent
le taux voté par le département ; l'étiquette énergétique dit jusqu'à quand
le logement peut être loué ; un crédit facultatif donne la mensualité et ce
qui reste chaque mois. Les données viennent de
`/simulateurs/locatif/XX.json`, produit au build depuis les fichiers que
publient déjà les pages de commune. Ni fiscalité, ni encadrement des loyers.

**Le rapport d'un simulateur (12 octobre 2026).** Chaque simulateur porte un
bouton « Télécharger le rapport (PDF) » : la page imprimée par le
navigateur, avec une mise en page dédiée — titre, date, référence, la saisie
en tableau, les résultats, la méthode, les sources avec leurs adresses, et le
lien qui refait le même calcul (la saisie est mise dans l'adresse ; « Copier
le lien de ce calcul » la donne aussi). Rien ne part d'ici : le rapport se
fabrique sur l'appareil. C'est la base d'une offre professionnelle — rapport
daté et sourcé à remettre à une banque ou un notaire ; un rapport signé ou
horodaté par un tiers demanderait un serveur, que le site n'a pas.

**La suite** : une vraie mesure de la précision des terrains ; d'autres
simulateurs. La vente par une agence ou de particulier à particulier ne se
mesure pas : aucune donnée publique ne le dit, DVF pas davantage.

### L'argent public : le voté et l'exécuté, année par année (12 octobre 2026)

Le souhait du mainteneur depuis la première phase : contraster le budget
voté et le résultat. Une section de `/argent-public` le montre de 2013 à
2025, pour vingt-six lignes — le solde, les dépenses nettes du budget général
par nature, les prélèvements sur recettes, les recettes par impôt, les
remboursements et dégrèvements —, une figure par ligne, au choix.

- **La source** : les situations mensuelles budgétaires de l'État, en série
  longue (`scripts/budget-execution-emettre.ts`, un fichier national
  `budget-etat-execution.json`). Leurs pièces jointes « textes législatifs »
  donnent, pour chaque exercice, la loi de finances initiale, la dernière loi
  rectificative ou de fin de gestion (pour les lignes de total), et
  l'exécution.
- **Une erreur de la source, trouvée et corrigée** : pour les dépenses
  nettes du budget général de 2019, 2020 et 2021, le fichier des textes
  donnait l'exécution de l'année précédente. La série mensuelle de décembre,
  que le jeu dit définitive, et la somme des dépenses par nature du même
  fichier concordent entre elles : la collecte prend la série, garde la trace
  de chaque écart, et la page le dit. À signaler au producteur.
- **La forme** : un haltère par année, du voté (cercle creux, orange) à
  l'exécuté (point plein, bleu), la dernière loi rectificative en trait ;
  l'écart écrit en bout de ligne, en milliards et en pourcentage ; une table
  sous chaque figure. Paire de couleurs vérifiée au validateur, en clair et
  en sombre.
- **Les limites, dites sur la page** : chaque année se compare à elle-même
  (le contour du budget général change d'une année à l'autre) ; ces chiffres
  sont ceux de la comptabilité budgétaire, pas le périmètre des dépenses de
  l'État de l'explorateur, et ne s'additionnent pas avec lui.
- **La suite** : l'exercice 2026 quand sa loi de finances initiale entrera
  dans le fichier.

#### Programme par programme (12 octobre 2026)

La même section se prolonge au niveau des programmes, de 2023 à 2025, avec
les annexes des projets de loi relatifs aux résultats de la gestion (PLRG,
ex-lois de règlement) — `scripts/budget-programmes-emettre.ts`, un fichier
national `budget-etat-programmes.json` (206 programmes, 103 Ko, chargé à la
demande).

- **Le chemin des crédits de paiement** : voté, loi rectificative, reports,
  mouvements, fonds de concours, fongibilité, crédits ouverts, annulés,
  reportés, dépensé. Les titres sont réunis ; les autorisations
  d'engagement ne sont pas reprises.
- **Rien n'est publié qui ne se referme** : les deux égalités du chemin sont
  vérifiées ligne par ligne (deux lignes du PLRG 2023, dont le programme
  200, se referment à l'arrondi près, moins d'un million) ; et les dépenses
  du budget général, hors programme 200, égalent au million près les
  dépenses nettes de la situation mensuelle de décembre, les trois années.
  Un écart arrête la collecte.
- **La forme** : les douze plus gros écarts de la dernière année au budget
  général, en barres divergentes sur une seule échelle ; puis un programme
  au choix, son chemin en table, année par année, l'adresse gardant le
  choix. L'explorateur renvoie au chemin d'un programme quand le PLRG le
  donne.
- **Une limite dite** : les crédits évaluatifs (charge de la dette,
  remboursements, appels en garantie) — la loi y fixe une estimation, pas un
  plafond. Un programme sans crédits votés en loi initiale (plan de relance)
  n'a pas de pourcentage d'écart.
- **2019 et 2020, ajoutés le même jour** : les projets de loi de règlement
  de ces deux années joignent une synthèse des rapports annuels de
  performances (`RAP_synthese_*.xls`) qui donne, par programme, la prévision
  en loi de finances initiale et la consommation. Le voté et le dépensé,
  donc, sans les étapes entre les deux : la table les marque « n. p. ». Les
  budgets annexes, absents des annexes des PLRG, sont laissés de côté.
- **Une définition qui change, trouvée au recoupement** : jusqu'en 2020, les
  dépenses nettes du budget général de la situation mensuelle retirent les
  remboursements et dégrèvements d'impôts d'État *et* d'impôts locaux
  (programmes 200 et 201) ; depuis 2023, ceux d'impôts d'État seulement. Avec
  la bonne définition, le voté et le dépensé recoupent au million près, les
  cinq années. La collecte essaie les deux et garde celle qui tombe juste ;
  la page le dit.
- **Ce qui manque** : 2021 et 2022 ne sont publiés par programme ni sur
  data.economie.gouv.fr ni sur data.gouv.fr ; avant 2019, les PLR publiés
  (2010 à 2014, 2018) donnent l'exécution sans le voté à côté.

Au passage : le logo du site, le même que le favicon, devant « Rouages »
dans l'en-tête.

### Ce qui manque ici, et où le trouver (12 octobre 2026)

La page de commune disait déjà ce qui manque, parmi les regroupements de la
gamme de proximité de l'INSEE, et ajoutait qu'« une commune sans équipement
n'est pas une commune sans accès : le bourg voisin est parfois à trois
kilomètres, ce que ce fichier ne dit pas ». Elle le dit maintenant : sous
chaque manque, la commune la plus proche qui l'a, avec la distance.

- **Le calcul** se fait à l'ingestion, dans `scripts/proximite-emettre.ts`,
  avec les centres des communes et les présences par type déjà produits pour
  « Le plus proche » : un fichier `dep/XX-manques.json` par département, lu
  au build seulement. Une grille d'un dixième de degré : six secondes pour
  les 484 000 absences de France. Vérifié contre un calcul exhaustif sur 834
  cas tirés dans six départements, métropole, Corse et La Réunion : aucun
  écart.
- **La liste reste celle de l'INSEE** (gamme de proximité, par regroupement :
  une école primaire ne fait pas manquer la maternelle), pas une liste
  établie ici.
- **La distance dite pour ce qu'elle est** : entre les centres des deux
  communes, à vol d'oiseau — pas la route, ni l'adresse de l'équipement.
  La recherche reste en métropole pour une commune de métropole, dans le
  département pour une commune d'outre-mer.

### La performance des programmes, à côté de leur argent (12 octobre 2026)

Sous le chemin des crédits d'un programme, sur `/argent-public` : ses
objectifs et ses indicateurs au dernier rapport annuel de performances (RAP
2025, 144 programmes, 1 820 sous-indicateurs), avec le réalisé des trois
dernières années, la cible et la cotation du ministère. Et, pour tous les
programmes réunis, la part des cibles atteintes de 2007 à 2024, telle que
le ministère la publie.

- **La source** : les jeux « Performance de la dépense (RAP) » et
  « Performance : atteinte de la cible générale du budget de l'État depuis
  2007 » de data.economie.gouv.fr (`scripts/budget-performance-emettre.ts`,
  un dossier `performance/` : un index, un fichier par programme chargé au
  choix).
- **Tel que publié** : les valeurs sont des textes (« 180,9 », « En
  baisse », « Suivi », « Non déterminé ») et le restent ; la cotation —
  « cible atteinte », « amélioration », « absence amélioration », « donnée
  non renseignée », « donnée non retenue » — est celle du ministère.
- **Pas d'agrégat de notre cru** : recalculée sur le RAP 2024, la part
  nationale donne 38 / 15 / 28 / 20 % là où le ministère publie
  38 / 15 / 27 / 20 %. La méthode exacte n'est pas écrite ; la page montre
  donc la série du ministère et ne calcule pas celle de 2025, qu'il n'a pas
  encore publiée. Les comptes par programme sont des comptes de cotations
  publiées, pas des taux.
- **Ce qui n'est pas repris** : les indicateurs de mission (qui reprennent
  ceux des programmes), et le sens d'évolution du jeu (colonne
  « evolution »), dont la définition n'est pas donnée.

### Les institutions européennes dans le réseau (12 octobre 2026)

« L'Union européenne » était un nœud unique, d'où partaient les fonds et les
normes. Cinq institutions la rejoignent, dans la même colonne : le Parlement
européen, le Conseil de l'Union européenne, la Commission européenne, le
Conseil européen et la Cour de justice de l'Union européenne. Chaque phrase
vient du traité sur l'Union européenne (articles 10 et 13 à 19) ou du traité
sur son fonctionnement (articles 258, 267, 288, 314), vérifiée par recherche
le 12 octobre 2026.

- **Trois compétences et un flux les relient au reste** :
  - les lois européennes : la Commission propose, le Parlement et le Conseil
    — où siègent les ministres du Gouvernement — adoptent ;
  - le budget de l'Union : adopté par le Parlement et le Conseil, exécuté
    par la Commission, et pour la cohésion par les autorités de gestion,
    surtout les conseils régionaux ;
  - les orientations de l'Union et la désignation de la Commission : le
    Conseil européen, où la France est représentée par le président de la
    République ;
  - le respect et l'interprétation du droit de l'Union : la Commission peut
    poursuivre un État, et les juges français posent leurs questions à la
    Cour — le Conseil d'État et la Cour de cassation y sont tenus en cas de
    doute ;
  - le flux « Directives à transposer », du Conseil de l'Union vers l'État,
    le Gouvernement et le Parlement.
- **Les propriétés du réseau tiennent** : d'un seul tenant, diamètre 6,
  66,8 % des paires à trois clics (68,8 % avant ; le plancher est 65 %). La
  première version, avec six compétences distinctes, faisait monter le
  diamètre à 8 : deux paires ont été fusionnées.
- **La Cour de justice n'a pas de branche du pouvoir** : la page « Les
  pouvoirs » décrit la séparation des pouvoirs en France, et
  `scripts/valider.ts` n'exige plus de branche des institutions de l'Union.
- **La suite** : les instances internationales (Nations unies, Organisation
  mondiale de la santé…), à la demande du mainteneur.

Au passage : dans le menu, « Fonctionnement » devient « Fonctionnement des
institutions ».

### La carte en boîtes : une entité contient ses organes (12 octobre 2026)

Sur la carte d'ensemble, la commune, l'intercommunalité, le département, la
région, l'État et l'Union ne sont plus dessinés à côté de leurs propres
organes : chacun devient une boîte dont il est l'en-tête. L'État se
subdivise par branche du pouvoir ; l'ARS, la DREAL et la chambre régionale
des comptes forment, dans la colonne Région, la boîte en pointillés
« L'État en région ». Les acteurs qui sont des personnes morales à part
(syndicats, associations, CAF, SDIS, MDPH) restent hors des boîtes.

Le classement est une donnée — le champ `releve_de` de chaque acteur,
validé —, la règle est écrite dans `docs/02-familles.md` (« La colonne et la
boîte »). Le graphe ne change pas : 233 nœuds, diamètre 6, 66,8 % des paires
à trois clics.

Le même jour, à la demande du mainteneur : le préfet, la DDT et
l'architecte des Bâtiments de France passent dans la colonne Département,
boîte en pointillés « L'État dans le département ». Le préfet, typé à tort
« mandat électif », devient un service déconcentré. Le graphe ne change pas
(diamètre 6, 66,8 % à trois clics).

### Les aides locales à la rénovation : l'Allier (12 octobre 2026) ✔

Un registre écrit à la main, `contenu/aides-locales.yaml` : 81 aides de
14 porteurs de l'Allier, chacune depuis le texte de la collectivité, avec
la citation de chaque montant, le périmètre en communes, le guichet et la
démarche. Affiché sur la page de commune et dans le simulateur de
rénovation. La base de l'ANIL sert à savoir quels textes lire ; rien n'en
est repris (voir `src/modele/aides-locales.ts`).

**Plus tard : les autres départements.** Département par département, de la
même façon :
- relever les porteurs et leurs dispositifs (les fiches de l'ANIL comme
  pistes, sans rien en reprendre) ;
- lire les textes primaires, écrire les entrées avec leurs citations, les
  vérifier sur pièces — les documents scannés se relisent sur l'image ;
- `npm run valider`, puis un cas de référence que le mainteneur ou un
  relecteur local connaît.

L'Allier a demandé une demi-journée de recherche en cinq lots parallèles,
puis la relecture. Ordre proposé : les départements voisins (Puy-de-Dôme,
Loire, Saône-et-Loire, Nièvre, Cher, Creuse), puis le reste de la région.
Une réponse favorable de l'ANIL — accord de réutilisation ou export —
changerait l'échelle : le registre se pré-remplirait, la vérification
restant la nôtre.

**Les départements voisins (17 octobre 2026) ✔.** Six lots de recherche
en parallèle, sur la méthode de l'Allier, puis le contrôle de chaque
citation contre son texte en ligne. Le registre passe de 81 à 269 aides :

| Lot | Aides | Ce qui manque encore |
| --- | --- | --- |
| Puy-de-Dôme | 74 | les montants de Clermont Auvergne Métropole ; la CC du Pays de Saint-Éloy, dont le site est en reconstruction |
| Loire | 48 | le règlement des aides du PLH 2026 de Saint-Étienne Métropole ; Roannais Agglomération, dont le site bloque les robots |
| Saône-et-Loire | 31 | Chalon-sur-Saône et Le Grand Chalon, dont les sites bloquent les robots |
| Nièvre | 9 | |
| Cher | 8 | Bourges Plus et la ville de Bourges : leurs sites refusent cet environnement, aucune entrée sans texte lu |
| Creuse | 13 | |
| Régions | 5 | Bourgogne-Franche-Comté et Nouvelle-Aquitaine ; Auvergne-Rhône-Alpes et Centre-Val de Loire n'ont aucune aide aux logements des particuliers trouvée |

Deux corrections de la veille, trouvées au contrôle :
- elle décode maintenant les entités HTML (« d&eacute;pos&eacute;es »),
  et un mot coupé en deux par l'extraction d'un tableau ;
- un barème recopié depuis une image, dit « en image » dans le titre de sa
  source, n'est plus cherché dans le texte, comme un PDF scanné.

**Relecture après la décision du 17 décembre 2026** (`docs/07-risques.md`,
section 13). Le tableau dit « bloque les robots » pour Roannais
Agglomération, Chalon-sur-Saône et Le Grand Chalon ; vérifié le
18 décembre 2026, ce n'est pas un robots.txt. `aggloroanne.fr` et
`legrandchalon.fr` répondent par une page « Anti-DDoS Flood Protection and
Firewall » (HTTP 418), et `roannais-agglomeration.fr` comme
`chalonsursaone.fr` renvoient sur la même page, robots.txt compris. C'est une
barrière technique : la machine ne la franchit pas, et la décision de lire
une cible déclarée malgré un robots.txt ne s'y applique pas. Reste la voie
humaine : quelqu'un télécharge le règlement d'aides depuis son navigateur,
le verse avec son adresse d'origine, et l'aide s'écrit depuis ce texte. La
veille hebdomadaire signalera alors la source « injoignable » à chaque
passage, sans alerte : c'est le prix de la barrière. Cartofriches, l'autre
site mis de côté, refuse bien les robots (`User-agent: *`, `Disallow: /`),
mais la collecte n'en a pas besoin : tout ce qu'elle reprend vient de l'API
Données foncières du Cerema, l'hôte que la page de Cartofriches désigne.

Les SIREN des départements et des régions correspondent à la liste de
référence du dépôt ; ceux des intercommunalités sont contrôlés par la
validation.

**Haute-Loire, Cantal, Corrèze (1er novembre 2026) ✔.** Les trois
départements des zones de prospection de pro.rouages.fr qui n'avaient encore
rien. Trois lots en parallèle, puis le contrôle de chaque citation contre le
texte lu, et des montants revérifiés en ligne ou sur l'image. Le registre
passe de 269 à 359 aides :

| Lot | Aides | Ce qui manque encore |
| --- | --- | --- |
| Haute-Loire | 27 | les montants des OPAH de Loire Semène, Brioude Sud Auvergne, Auzon et Cayres-Pradelles, non publiés ; le texte des primes du Département dans les OPAH ; le règlement des façades de Cayres-Pradelles, sur Calaméo seulement ; rien trouvé pour les Sucs, Marches du Velay-Rochebaron, le Haut-Lignon et le Haut Pays du Velay |
| Cantal | 36 | Aurillac Agglomération, dont le site refuse cet environnement : OPAH sans montant ; le Pays Gentiane, injoignable ; les barèmes du Pays de Salers et du Carladès ; les aides de neuf communes du Pays de Mauriac |
| Corrèze | 27 | le Bassin de Brive, Ventadour-Égletons-Monédières, le Pays d'Uzerche, Vézère-Monédières-Millesources et Lubersac-Pompadour, sans texte en vigueur ; les montants des OPAH intercommunales, non publiés |

Ce qui reste à trancher à la relecture :
- **la Haute-Loire ne publie qu'une carte** pour les 37 communes de son aide
  aux toitures en lauze : la liste est relevée commune par commune sur
  l'image ;
- **les façades d'Ussel, Bort-les-Orgues, Meymac et Neuvic** et les barèmes de
  Sumène Artense viennent de projets de convention : à confirmer ;
- **les délibérations de Saint-Flour Communauté** sont des PDF scannés,
  transcrits depuis l'image ;
- **à Hautes Terres**, le périmètre des aides aux bailleurs est retenu sur les
  39 communes, celui des toitures sur les quatre communes à périmètre ORT.

**Le reste d'Auvergne-Rhône-Alpes (11 décembre 2026) ✔.** Sept lots en
parallèle, un par département, sur la même méthode ; chaque lot a passé
`controlerAidesLocales`, et ses citations ont été comparées au texte
extrait de leur source. À la fusion, une aide de Vienne Condrieu
Agglomération relevée par deux lots a été bornée aux communes de l'Isère,
le dépliant du Rhône ayant sa propre entrée. Le registre passe de 359 à
632 aides :

| Lot | Aides | Avec montant | Ce qui manque encore |
| --- | --- | --- | --- |
| Ain | 22 | 22 | le Département, Haut-Bugey Agglomération, Bresse et Saône, Dombes Saône Vallée et Pont-de-Vaux opposent un défi anti-robot, non contourné ; Terre Valserhône injoignable ; l'OPAH Bugey Sud et ses opérations façades closes le 31 octobre 2026, sans suite publiée |
| Ardèche | 32 | 25 | le Département n'a aucune aide aux travaux ; le règlement en vigueur d'ARCHE Agglo (le plus récent trouvé porte « PROJET ») ; les barèmes d'Annonay Rhône Agglo, de Privas Centre Ardèche, de Val'Eyrieux, Berg et Coiron, Val de Ligne et Pays des Vans, non publiés ; Rhône Crussol, sur Calaméo seulement |
| Drôme | 37 | 27 | Valence Romans Agglo, Valence et Pierrelatte opposent un défi anti-robot ; les aides des communes de Montélimar Agglomération sans règlement en ligne ; le règlement façades des Pilles se contredit (25 % ou 3 000 €) ; les aides « à la carte » du Département, sans les conventions qui en fixent le périmètre |
| Isère | 54 | 41 | les Balcons du Dauphiné (pare-feu), Entre Bièvre et Rhône, Bièvre Est et Collines Isère Nord, injoignables ; Mur Mur maisons de la Métropole, chiffres discordants entre la Métropole et l'ALEC, laissé sans montant ; les barèmes du Pays Voironnais et de Vienne Condrieu, non publiés |
| Rhône | 50 | 34 | le Département (défi anti-robot) : ses aides énergie arrêtées au 1er janvier 2025, connues par un avenant ; les Vallons du Lyonnais (anti-robot) ; la Métropole de Lyon, sans programme d'actions 2026 trouvé ; le règlement de l'Écopass de la COR |
| Savoie | 51 | 47 | Savoie Rénov'énergie du Département, « temporairement suspendu » : barème repris, à confirmer ; les montants de la Ville de Chambéry dans son OPAH-RU ; Haute Maurienne Vanoise (403) ; rien trouvé en Tarentaise |
| Haute-Savoie | 27 | 14 | Annemasse, Thonon-les-Bains, Évian-les-Bains et Rumilly Terre de Savoie opposent un défi anti-robot ; Chamonix (pare-feu) ; le Pays du Mont-Blanc injoignable ; les OPAH du Pays Rochois et des Vallées de Thônes sans montant publié |

Ce qui reste à trancher à la relecture :
- **les tableaux recomposés** : quand `pdftotext` mêle les colonnes, la
  citation reprend les cellules dans l'ordre de lecture, séparées par
  « […] » ou « | », et la condition le dit ; la veille les retrouve mot à
  mot, pas dans l'ordre ;
- **les aides marquées « à confirmer » malgré un montant** (36 sur les 210 qui en ont un) :
  un dispositif suspendu, un dépliant sans délibération, un règlement sans
  date ;
- **les intercommunalités à cheval sur deux départements** (Porte de
  DrômArdèche, ARCHE Agglo, Villefranche Beaujolais Saône) : relevées dans
  le lot de leur siège.

**Les sites qu'on n'a pas pu lire (11 décembre 2026) ✔.** Dix-sept porteurs
refusent la lecture automatique (403 ou 418, défi anti-robot) ou ne répondent
pas (certificat, connexion) : le Département de l'Ain, onze intercommunalités
et cinq villes. Ils sont listés sous `sites_non_lus` dans
`contenu/aides-locales.yaml`. La page de commune le dit, avec le lien vers
leur site : « ses aides éventuelles ne sont pas relevées ici », ou
« relevées en partie » quand un document lu ailleurs en a donné. Le
simulateur de rénovation le dit de même, depuis le fichier
`/simulateurs/aides-locales/<département>.json`, qui porte aussi ces sites. La protection
n'est jamais contournée. L'adresse est celle de l'annuaire de
service-public.fr. Six porteurs signalés par les lots n'y sont pas, faute
d'avoir essayé la bonne adresse : COPAMO (l'annuaire donne
`cc-paysmornantais.fr`), Entre Bièvre et Rhône, Collines Isère Nord, Bièvre
Est, Haute Maurienne Vanoise et Chalon-sur-Saône. Ils sont à relire à la
prochaine passe. Ni le Rhône, ni les Vallons du Lyonnais, ni les Gorges de
l'Ardèche, ni Dombes Saône Vallée n'y figurent non plus : leur page d'accueil
répond, et le refus ne portait que sur certaines pages.

**La veille des textes (15 octobre 2026).** Chaque lundi, la veille des
sources relit les 79 textes du registre (`scripts/veille-aides.ts`). Elle
cherche dans chacun les citations qui fondent les montants et les
conditions, et `pdftotext` lit les PDF. Elle relève trois sortes de
constats :

- **une alerte** quand une citation est introuvable ou qu'un texte n'est
  plus en ligne ;
- **un point à voir** quand un texte a changé sans que ses citations en
  souffrent ;
- **les dates** : une aide dont la fin approche, à deux mois, et une
  vérification qui aura bientôt un an.

La comparaison tolère les glyphes de ligature perdus et les tableaux lus
colonne par colonne. Elle ne tolère pas un nombre changé :
`npm run verifier-veille-aides` le garantit sur des cas tirés des vrais
textes. Une aide dite ouverte après sa date de fin n'arrête plus le build :
elle est affichée fermée et la veille la signale. Le registre est publié
dans `/territoires/aides-locales.json`, que suit l'alerte de pro.rouages.fr.

### La colonne International (12 octobre 2026)

Une colonne à gauche de l'Union européenne, rangée par domaine d'action.
Premier lot, chaque mécanisme vérifié par recherche :

- **Droits et démocratie locale** : le Conseil de l'Europe, avec dans sa
  boîte la Cour européenne des droits de l'homme (saisie après épuisement des
  recours français, arrêts auxquels la France s'engage à se conformer) et le
  Congrès des pouvoirs locaux et régionaux (qui contrôle la Charte
  européenne de l'autonomie locale, ratifiée par la France le 17 janvier
  2007) ;
- **Paix et sécurité** : les Nations unies, avec l'Assemblée générale (qui
  répartit les dépenses entre les États) et le Conseil de sécurité (où la
  France est membre permanent) ;
- **Santé** : l'OMS et le Règlement sanitaire international, mis en œuvre
  par l'État, les agences régionales de santé et les points d'entrée ;
- **Travail** : l'OIT, tripartite, et ses conventions ratifiées ;
- **Culture et patrimoine** : l'UNESCO et le patrimoine mondial — zone
  tampon et plan de gestion élaborés par l'État et les collectivités,
  pris en compte par le SCoT et le PLU.

Un flux « Contributions des États membres » relie l'État aux cinq
organisations. Règles dans `docs/02-familles.md`, « La colonne International ».

Le 13 octobre, à la demande du mainteneur :

- **Environnement** : la Conférence des parties sur le climat (COP) et
  l'accord de Paris — ratifié par la loi du 15 juin 2016, décliné par la
  stratégie nationale bas-carbone, que chaque intercommunalité de plus de
  20 000 habitants prend en compte dans son plan climat-air-énergie
  territorial ;
- **Les liens sont vrais avant tout** : le diamètre et la part des paires à
  trois clics ne font plus échouer le build — ils sont affichés, et signalés
  sous leur repère. Le cliquet poussait à relier des nœuds pour le chiffre ;
  un lien existe parce qu'une source le dit. Restent bloquants : aucun nœud
  isolé, un graphe d'un seul tenant. Mesure du jour : 251 nœuds, diamètre 6,
  65,2 % des paires à trois clics.

### Ce qui s'applique ici depuis l'international (13 octobre 2026)

Sur la page de commune, un bloc relie la commune aux engagements de la
colonne International :

- **le plan climat-air-énergie de l'intercommunalité**, d'après le registre
  Territoires & Climat de l'ADEME (`scripts/pcaet-emettre.ts`, 569
  collectivités porteuses) — le bout local de l'accord de Paris. Sans les
  noms des chefs de projet, des contacts ni des élus référents, que le
  registre publie ; une absence du registre ne dit pas qu'un plan manque, et
  la page le dit ;
- **les désignations internationales** qui touchent la commune : site
  Ramsar, réserve de biosphère et bien naturel du patrimoine mondial de
  l'UNESCO — trois couches de l'INPN ajoutées à `scripts/espaces-emettre.ts`
  (rangs 10 à 12, en fin de liste pour ne pas décaler les rangs écrits) :
  1 184 communes touchent un site Ramsar, 2 247 une réserve de biosphère,
  165 un bien naturel du patrimoine mondial, dont la Chaîne des Puys et sa
  zone tampon. Les trois zones d'une réserve de biosphère sont réunies sur
  une ligne (zone tampon FR64…, zone de transition FR65… d'après l'INPN ;
  FR63…, la zone centrale). L'INPN n'a pas les biens culturels du
  patrimoine mondial ; aucune couche ouverte n'a été trouvée pour eux.

Dans le réseau, la colonne International s'enrichit de la convention de
Ramsar (environnement) et de l'Organisation mondiale du commerce (économie :
son accord sur les marchés publics fixe les seuils que les directives
reprennent, et le code de la commande publique après elles). L'OCDE n'est
pas ajoutée : sa convention contre la corruption d'agents publics étrangers
est contraignante, mais aucun mécanisme ne la relie aux collectivités.

### Trouver des communes : les indicateurs (13 octobre 2026)

Le requêteur compare maintenant cinq indicateurs à un seuil, « au moins » ou
« au plus » : le taux de taxe foncière sur le bâti, cumulé sur tous les
percepteurs (REI 2025 de la DGFiP), la part des logements vacants (recensement
2023), la part des 65 ans et plus et celle des moins de 20 ans (recensement
2023), le nombre de reconnaissances de catastrophe naturelle depuis 1982
(GASPAR). `scripts/proximite-emettre.ts` les écrit dans
`proximite/indicateurs/<clé>.json`, une valeur par commune dans l'ordre de
l'index, lue dans les fichiers par département que la page de commune affiche
déjà : rien n'est estimé, une part n'est que le rapport de deux chiffres
publiés. Une commune sans valeur est écartée par le critère et sa case montre
un tiret : un indicateur absent n'est pas un zéro. L'adresse garde le seuil
(`ifb:max40`, `ivacants:min15`).

Au Mayet-de-Montagne : 39,2 % de foncier bâti, 17,9 % de logements vacants,
34,4 % de 65 ans et plus, six reconnaissances.

### Le budget 2027 : pas encore en données ouvertes (13 octobre 2026)

Le projet de loi de finances pour 2027 a été déposé à l'Assemblée nationale le
1er octobre 2026 (texte n° 3210). Au 13 octobre, data.economie.gouv.fr ne
publie aucun de ses jeux : ni le budget vert, que `/argent-public` lit, ni les
tables du projet. La fiche du budget vert du PLF 2026 est datée du 13 novembre
2025.
Plutôt que d'attendre à la main, la veille guette le titre au catalogue
(`budget-vert-plf`, nouveau type `opendatasoft-catalogue`) : quand l'année
change, il faut repointer `JEU_BUDGET` et les trois colonnes de
`scripts/budget-etat-emettre.ts`, dont les noms portent les années.

### Frais d'achat : le notaire, ligne par ligne (13 octobre 2026)

Le simulateur détaille ce que touche le notaire, d'après le tarif lui-même :
le code de commerce consolidé au 1er octobre 2026, lu sur codes.droit.org
(Légifrance refuse cet environnement).

- **L'acte** : l'émolument de la vente, tranche par tranche (art. A444-91).
  Pour 200 000 €, 251,55 + 167,58 + 457,52 + 1 118,60 = 1 995,25 € HT,
  l'exemple que donne service-public.fr.
- **Les formalités** : des montants fixes (art. A444-169 à A444-173-1). Pour
  toute vente de logement, le forfait d'un acte publié au fichier immobilier
  (n° 194, 339,58 €), la réquisition de publication (n° 188, 18,87 €), la
  vérification du casier judiciaire de l'acquéreur, que l'article L551-1 du
  code de la construction impose pour tout logement (n° 181, 37,73 €), la
  transmission au Conseil supérieur du notariat (n° 195, 15,31 €). Deux cases
  ajoutent la copropriété (n° 182 et 220) et la purge d'un droit de
  préemption (n° 187). Les pièces que le notaire obtient selon le dossier
  sont dites par pièce, sans être comptées : leur nombre ne se devine pas.
- **L'écrêtement** à 10 % du prix, 90 € au moins (art. R444-9, A444-175), et
  **la remise** possible, 20 % au plus de l'émolument calculé au-delà de
  100 000 € (art. A444-174), affichée comme un plafond, pas déduite.
- **La publication** : la contribution de sécurité immobilière est rattachée
  à la publication au fichier immobilier.

Le total compte désormais les formalités : environ 410 € HT de plus pour une
maison, ce que le simulateur locatif reprend aussi.

### Le budget 2027 : la bascule est prête (13 octobre 2026)

`scripts/budget-etat-emettre.ts` ne nomme plus le jeu : il cherche au
catalogue le dernier « PLF N - Budget vert », puis ses colonnes par motif —
`execution_<N-2>_cp`, `lfi_<N-1>_cp…`, `plf_<N>_cp…`, le code d'action sous
ses deux noms. Le motif vaut pour les jeux 2025 et 2026, qui n'ont pas les
mêmes noms de colonnes ; une colonne introuvable fait échouer la collecte,
qui laisse le fichier précédent en place. `budget-etat.json` porte l'année
du projet (`plf`) et l'identifiant du jeu (`jeu`), et `/argent-public`, le
jeu « Où va l'argent ? » et les fiches du réseau en tirent leurs années et
leur lien. Le jour où le budget vert du PLF 2027 paraît, la réingestion le
prend ; la veille (`budget-vert-plf`) le signale pour qu'on relise la page.

### Trouver des communes : prix, résidences secondaires, niveau de vie (13 octobre 2026)

Cinq indicateurs de plus, lus comme les autres dans les fichiers par
département : la part des résidences secondaires (recensement 2023), le prix
médian au mètre carré des maisons et des appartements (DVF, ventes
2023-2025 d'un seul logement, cinq ventes au moins), le niveau de vie médian
et le taux de pauvreté (Filosofi 2023, là où le secret statistique le
permet : 30 794 et 5 242 communes). Au Mayet-de-Montagne : 11,5 % de
résidences secondaires, 671 €/m² pour une maison, 22 680 € de niveau de vie
médian ; ni prix d'appartement ni taux de pauvreté publiés.

### Le patrimoine mondial, biens culturels compris (15 octobre 2026)

L'INPN ne porte que sept biens du patrimoine mondial — naturels pour la
plupart, mais aussi le Mont-Saint-Michel et Taputapuātea : le libellé
« bien naturel » du rang 12 était faux, il devient « bien du patrimoine
mondial ». Pour les autres, `scripts/patrimoine-mondial-emettre.ts` croise
deux sources :

- **la liste de l'UNESCO** (data.unesco.org, jeu `whc001`, CC BY-SA 4.0) :
  les 56 biens français, leur nom, leur catégorie, leur année, et les
  coordonnées de 251 éléments situés dans une commune. Couverture nationale,
  mais ponctuelle : le Val de Loire n'a qu'un point, les Chemins de
  Saint-Jacques et les sites funéraires de la Grande Guerre aucun ;
- **les périmètres régionaux**, quand ils sont publiés en GeoJSON : DREAL
  d'Occitanie (biens et zones tampons), de Bretagne, de Nouvelle-Aquitaine,
  et Vichy Communauté pour Vichy. Chaque entité est rattachée au numéro
  UNESCO du bien, par un champ ou par le nom.

716 communes sont rattachées : 340 dans un bien, 236 dans une zone tampon,
152 par un élément. La page dit lequel des trois, avec le lien vers la fiche
de l'UNESCO, et ne répète pas un bien que l'INPN porte aussi. Au Mayet-de-
Montagne, rien ; à Vichy, « Les grandes villes d'eaux d'Europe », dans le
périmètre.

Le partage à l'identique de la CC BY-SA vaut pour `patrimoine-mondial.json` :
la validation l'exige comme pour l'ODbL, et /mentions le dit. Restent à
brancher : ~~Normandie et Provence-Alpes-Côte d'Azur (servies en GML),
Bourgogne-Franche-Comté et le Bassin minier (en Shapefile)~~ — fait, voir
plus bas —, et les régions qui ne publient rien. Le registre des plans climat de l'ADEME, oublié des
mentions le 13 octobre, y figure désormais.

### Rouages.fr passe à l'association Forge des communs (décision du 15 octobre 2026)

Rouages.fr sera porté par l'association **Forge des communs**, en cours de
formation, au lieu de MayetCo SAS. Les services professionnels — Rouages Pro —
restent à MayetCo SAS, par un partenariat avec l'association.

Une association n'a de personnalité juridique qu'une fois déclarée et publiée
au Journal officiel : avant, elle ne peut ni éditer le site au sens de la loi
pour la confiance dans l'économie numérique, ni détenir les droits sur le code.
D'ici là, rien ne change dans les mentions légales ni dans les titulaires ; ce
qui est fait aujourd'hui l'annonce et prépare le transfert :

- `/mentions` dit « ce qui va changer » (champ `transition` de
  `contenu/editeur.yaml`) ; le README le dit aussi ;
- la charte de contribution annonce la transmission, et la cession qu'elle
  organise prévoit expressément que MayetCo SAS puisse céder les droits à
  l'association ;
- Rouages Pro est nommé « service de MayetCo SAS », et non plus « de
  l'éditeur », pour rester exact après le transfert.

Ce qui reste à faire, dans l'ordre, et qui relève du mainteneur :

1. déclarer l'association en préfecture et attendre sa publication au
   Journal officiel des associations ;
2. signer l'acte par lequel MayetCo SAS cède à l'association les droits
   patrimoniaux sur le code et le contenu, et lui transmet le site (nom de
   domaine, hébergement, comptes) ;
3. signer la convention de partenariat pour Rouages Pro : quelles données
   publiques il réutilise, sous quelle licence, ce qu'il apporte en retour ;
4. alors seulement : réécrire `contenu/editeur.yaml` (nom, numéro RNA, siège,
   directeur de la publication — le président de l'association), le titulaire
   dans `LICENSE-CONTENU.md`, le README, `package.json`, `/mentions`, la charte
   de contribution et le modèle de demande de fusion, puis retirer le champ
   `transition`.

### Patrimoine mondial : GML et Shapefile (15 octobre 2026)

`scripts/geo-formats.ts` lit, sans bibliothèque, le GML 3.1.1 d'un WFS de
MapServer (latitude d'abord en EPSG:4326) et le Shapefile en archive zip,
projeté en Lambert 93 — la conversion vers la longitude et la latitude suit
la conique conforme de l'IGN, vérifiée sur l'origine (3° E, 46,5° N) et sur
Notre-Dame de Paris. Sa table attributaire est lue en UTF-8, ou en
Windows-1252 quand elle n'en est pas.

Trois sources de plus : la DREAL de Normandie (Mont-Saint-Michel, Le Havre,
les tours de Tatihou et de la Hougue, les plages du Débarquement), celle de
Bourgogne-Franche-Comté (les salines, les Climats, Fontenay, Vézelay, les
palafittes du Jura…) et la Mission Bassin Minier (les 109 éléments du bien et
sa zone tampon). 1 015 communes rattachées : 501 dans un bien, 449 dans une
zone tampon, 79 par un élément seulement. La Provence-Alpes-Côte d'Azur n'est
pas branchée : sa couche ne donne que le centre de chaque bien, ce que la
liste de l'UNESCO dit déjà.

### Trouver des communes : parcs, Natura 2000, patrimoine mondial, plan climat (15 octobre 2026)

Cinq critères « oui / non », sous « Protections et engagements » : dans un
parc naturel régional, dans un parc national (cœur ou aire d'adhésion),
touchée par un site Natura 2000, touchée par un bien du patrimoine mondial,
et une intercommunalité qui porte un plan climat au registre de l'ADEME.
« Non » n'est proposé que lorsque l'absence est une donnée : les périmètres de
l'INPN couvrent toute la France, une commune qui n'y figure pas est hors de
tout parc. Le patrimoine mondial — périmètres publiés dans six régions
seulement — et le registre des plans climat ne permettent de chercher que
« oui » ; une adresse qui demanderait `imondial:non` est lue comme « oui ».
4 949 communes sont dans un parc naturel régional, 456 dans un parc national,
12 493 touchées par un site Natura 2000. Au Mayet-de-Montagne : Natura 2000
(Bois Noirs), pas de parc, le plan climat de Vichy Communauté.

### Le patrimoine mondial sur la carte de la commune (15 octobre 2026)

La section « Ce qui s'applique ici depuis l'international » dessine le bien et
sa zone tampon, découpés aux limites de la commune, comme la carte des espaces
naturels — le cadrage est désormais partagé (`cadrerSurCommune`, dans
`src/modele/carte.ts`). La collecte écrit `dep/XX-mondial.json` : pour chaque
commune touchée par un périmètre, le tracé réduit à son cadre, simplifié à une
dizaine de mètres pour un monument et une centaine pour un paysage — 544 Ko
pour 39 départements. Une commune rattachée par un élément seulement n'a pas
de carte : l'UNESCO donne un point, pas un périmètre. Couleur propre
(`--patrimoine-mondial`), redéfinie en mode sombre.

### Patrimoine mondial : le Val de Loire, et les régions qui ne publient rien (15 octobre 2026)

La DREAL des Pays de la Loire publie la zone tampon du Val de Loire, entière,
de Sully-sur-Loire à Chalonnes : 154 communes de cinq départements. Ses
polygones englobent la vallée sans en retrancher le bien (pas de trou, à la
différence des zones tampons d'Occitanie), et le périmètre du bien, sur le
même catalogue, ne se télécharge pas (le lien rend une page) ; la Région des
Pays de la Loire, qui le publiait aussi, a retiré son jeu. La page dit donc
« dans le périmètre ou dans la zone tampon », et la carte le légende ainsi :
dire « zone tampon » de Tours, qui est dans le bien, aurait été faux.
1 168 communes sont désormais rattachées.

Rien n'a été trouvé, le 15 octobre 2026, pour l'Île-de-France (Versailles,
Fontainebleau, Provins, les rives de la Seine), le Grand Est (Strasbourg,
Nancy, Reims, la Champagne), le Centre-Val de Loire (Chartres, Bourges ; la
couche « valeur universelle exceptionnelle » du Val de Loire décrit ses
attributs, pas son périmètre) ni l'Auvergne-Rhône-Alpes au-delà de Vichy et
de la Chaîne des Puys (Lyon, Chauvet, les palafittes savoyards) : ni sur
data.gouv.fr, ni par recherche. Ces biens restent rattachés par leurs
éléments, d'après la liste de l'UNESCO. Le jeu « Périmètre UNESCO » de la
Ville du Havre double celui de la DREAL de Normandie et n'est pas repris.

### Patrimoine mondial : Paris et Strasbourg (16 octobre 2026)

Deuxième recherche, catalogue par catalogue : data.gouv.fr, la
Géoplateforme (sa couche « Bien du patrimoine mondial » est celle de l'INPN,
naturels seulement), le catalogue fédéré d'Opendatasoft, DataGrandEst, le
WFS de la Métropole de Lyon. Deux couches s'ajoutent :

- **la Ville de Paris** annexe à son PLU le bien et la zone tampon de chaque
  bien parisien — les rives de la Seine, deux éléments de l'œuvre de Le
  Corbusier, la tour Saint-Jacques des Chemins de Saint-Jacques —, sous
  ODbL : `dep/75-mondial.json` et les tracés qui en dérivent sont rediffusés
  sous la même licence ;
- **l'Eurométropole de Strasbourg** publie le contour du bien « Grande-Île et
  Neustadt » (185 ha, l'étendue que l'UNESCO lui donne depuis 2017), sans sa
  zone tampon.

La règle du centre d'un petit périmètre a été resserrée : il doit être à plus
de 50 m de la limite de la commune. L'immeuble Molitor, au 24 rue
Nungesser-et-Coli à Paris, est posé sur la limite de Boulogne-Billancourt, et
les contours des communes le mettaient côté Boulogne. À cette distance, on ne
tranche plus : la liste de l'UNESCO situe seule le monument, et la zone
tampon dit le reste. Quatre éléments de l'Occitanie, de la Dordogne et du
Pas-de-Calais, des ponts surtout, ne sont plus rattachés par leur périmètre.

Restent sans couche : Versailles, Fontainebleau et Provins (la DRIEAT ne
publie rien), Reims, Nancy et la Champagne (la Grande Région ne donne que des
points, l'atlas éolien de la DREAL Grand Est a disparu), Chartres et Bourges,
le site historique de Lyon, Chauvet, les palafittes. Le jeu « Patrimoine
mondial de l'UNESCO » de la Région des Pays de la Loire, qui couvrait aussi
le Centre-Val de Loire, rend toujours une erreur 404.

### Trouver des communes : la carte des résultats (16 octobre 2026)

Au-dessus du tableau, une carte : chaque commune est un point posé à son
centre (`proximite/centres.json`, déjà publié pour « le plus proche »), et
celles qui répondent aux critères sont en couleur. Sans département choisi,
la France métropolitaine ; l'outre-mer se voit en choisissant son
département, et la légende dit combien de résultats y sont. Survol : le nom,
le département, la population ; clic : la page de la commune. Le tableau reste
la vue complète et accessible. La couleur des résultats (`--carte-resultat`)
a été choisie au validateur de palette, en clair comme en sombre — la couleur
d'accent du site manquait de saturation pour marquer des points.

### Département et région : ce qui protège et engage leurs communes (16 octobre 2026)

Une section de plus sur la page du département et de la région, faite des
fichiers que la page de commune lit déjà (`src/modele/bilan-protections.ts`) :
combien de communes sont dans un parc naturel régional, dans un parc national
(cœur et aire d'adhésion réunis sous un même nom), touchées par un site Natura
2000 ; combien d'intercommunalités portent un plan climat au registre de
l'ADEME ; chaque parc nommé avec ses communes, et chaque bien du patrimoine
mondial avec les siennes et la façon dont elles y tiennent. Dans l'Allier :
aucun parc, 102 communes touchées par 22 sites Natura 2000, 11
intercommunalités sur 12 avec un plan climat, et Vichy et Bellerive-sur-Allier
pour « Les grandes villes d'eaux d'Europe ». Le bilan n'est donné qu'une fois
pour le Rhône et la Métropole de Lyon, qui se partagent les communes.

### Ramsar et biosphère sur la carte internationale (16 octobre 2026)

La collecte des espaces naturels garde désormais aussi les tracés des sites
Ramsar et des réserves de biosphère (rangs 10 et 11), et la carte de la
section internationale les dessine avec le patrimoine mondial : réserve de
biosphère (zone centrale pleine, zones tampon et de transition hachurées),
site Ramsar, bien et zone tampon du patrimoine mondial. Elle paraît dès qu'un
seul de ces périmètres touche la commune — à Arles, la Camargue. Les fichiers
ont été réécrits à partir des couches de l'INPN collectées le 13 octobre, et
gardent cette date : un million d'octets de plus en tout.

Trois catégories sur une même carte : la palette a été reprise au validateur.
Le violet du patrimoine mondial et le bleu de Ramsar étaient indiscernables
pour un daltonien ; ce sont désormais le bleu (Ramsar), l'orange (patrimoine
mondial) et le vert d'eau (biosphère), validés en clair et en sombre, chacun
nommé dans la légende.

### Trouver des communes : trier, copier le lien (16 octobre 2026)

Chaque en-tête du tableau est un bouton : un clic trie par la colonne — un
nombre du plus grand au plus petit, un nom de A à Z —, un second inverse le
sens, et l'en-tête le dit (`aria-sort`). À égalité, la plus peuplée d'abord ;
une valeur non publiée va en fin de liste, quel que soit le sens. Le tri
s'écrit dans l'adresse (`tri=3d`) quand il n'est pas celui d'origine, et le
fichier CSV suit l'ordre affiché. Un bouton copie le lien de la recherche ;
si le navigateur refuse, il affiche l'adresse à copier.

### Département et région : se situer parmi les autres (16 octobre 2026)

Sous les chiffres du bilan des protections, un tableau : la part des communes
dans un parc naturel régional, dans un parc national, touchées par Natura
2000, rattachées au patrimoine mondial, couvertes par un plan climat — ici,
dans la région (pour un département) et dans la France entière, outre-mer
compris. Mêmes fichiers et mêmes règles que le bilan, comptés une fois par
département pendant le build. L'Allier : aucun parc quand sa région en a
20,8 % et la France 14,2 % ; 32,2 % de communes Natura 2000 pour 45,1 % en
Auvergne-Rhône-Alpes ; 99,1 % sous un plan climat pour 58,8 % et 44,7 %. La
page dit que le patrimoine mondial se compare mal, faute de périmètres
publiés partout. Paris, une commune, n'a pas de comparaison.


### Le runner auto-hébergé : relu avant la mise en place (16 octobre 2026)

Relecture de `docs/08-runner-auto-heberge.md`, de l'image Docker et du
workflow avant que le runner ne soit installé. Deux contrôles ajoutés à la
CI depuis — les lecteurs géographiques, la veille des aides — manquaient à
la réingestion, dans le workflow comme dans `docker compose run ingestion` :
une réingestion pouvait ouvrir une PR que la CI aurait refusée. Le réglage
d'approbation est désormais nommé (« Require approval for all external
contributors »), avec la raison : une PR venue d'un fork apporte ses propres
workflows. `npm run valider` refuse un workflow autre que la réingestion qui
viserait le runner, et une réingestion déclenchée autrement qu'à la main.

### Les transports en commun de chaque commune (16 octobre 2026)

Reportés le 30 septembre faute des contours des communes, que le site a
depuis. Le Point d'accès national aux données de transport lit tous les
fichiers d'horaires GTFS qu'on y déclare et sert leurs arrêts par carreaux
(`/api/gtfs-stops`, au plus 20 000 points : un carreau trop dense est coupé
en quatre). Son export statique date de janvier 2026 ; les carreaux suivent
les republications. `scripts/transports-emettre.ts` place chaque arrêt dans
la commune dont le contour le contient, le compte une fois par nom dans la
commune, et nomme les réseaux qui l'inscrivent — un agrégat régional
seulement si aucun réseau propre n'a d'arrêt dans la commune. Une commune
sans arrêt reçoit le plus proche de son centre, jusqu'à 30 km.

742 075 points lus, 328 798 arrêts distincts : 22 978 communes en ont au
moins un, 11 880 reçoivent le plus proche, 4 Mo de fichiers. Au
Mayet-de-Montagne, deux arrêts — le lycée Claude Mercier et le collège —
du réseau interurbain de l'Allier ; à Vichy, 61 arrêts et quatre réseaux.
Le Point d'accès dit la couche expérimentale et demande qu'on ne s'en serve
pas pour l'information voyageur : la page dit qu'un arrêt existe et qui
l'inscrit, jamais quand on y passe, et renvoie à la fiche de chaque réseau.
Les fréquences, qui demanderaient de lire les horaires de chaque fichier,
restent à faire.

### Le zonage d'urbanisme sur la page de commune, à la demande (16 octobre 2026)

La mesure du 23 septembre portait sur les attributs : 1,3 million de zones,
290 Mo. Avec les géométries, c'est autre chose — 3,2 Mo pour les seuls
environs du Mayet-de-Montagne, des dizaines de gigaoctets pour la France, et
autant d'un dépôt qui les garderait. Le site ne stocke donc rien : un bouton,
dans « Ce qui peut s'y construire », demande les zones du PLU ou du PLUi
(`wfs_du:zone_urba`), à défaut les secteurs de la carte communale
(`wfs_du:secteur_cc`), au service WFS de la Géoplateforme de l'IGN, qui
sert le Géoportail de l'urbanisme. Le zonage est donc toujours celui que le
Géoportail publie à l'instant.

La carte reprend le cadrage des autres cartes de la commune
(`projectionSurCommune`), découpe les zones au contour, les colore par type
— U, AU (hachurée en plus), A, N : palette passée au validateur, en clair et
en sombre, l'orange et le jaune des PLU imprimés ne s'y distinguant pas — et
liste chaque zone avec son libellé et la page du règlement qui la décrit,
sur les annexes de la Géoplateforme. Une zone n'est retenue que si un de
ses sommets est dans la commune à plus de 50 m de sa limite, ou si elle la
contient : sans cela, les zones d'Issy et de Boulogne entraient dans la
liste de Paris. Au Mayet-de-Montagne, 17 zones du PLUi de Vichy
Communauté ; à Paris, le PLU et les deux plans de sauvegarde.

Le service voit l'adresse IP de qui clique : `/mentions` le dit, et rien ne
part sans le clic. La phrase sous la carte dit qu'une zone se lit avec son
règlement et que la carte ne dit pas ce qu'on peut construire sur une
parcelle.

### Accessibilité et poids de la page de commune, mesurés (16 octobre 2026)

Mesuré sur le build, dans Chromium, processeur ralenti quatre fois :

| Page | HTML | compressé | nœuds | DOMContentLoaded |
|---|---:|---:|---:|---:|
| Le Mayet-de-Montagne | 470 Ko | 95 Ko | 5 708 | 1,8 à 2,2 s |
| Paris | 800 Ko | 141 Ko | 10 876 | 1,8 à 2,0 s |

Les sections hors de l'onglet ouvert ne sont pas rendues, ce qui tient le
temps d'affichage malgré le poids. À Paris, la moitié du poids vient des
1 796 représentants d'intérêts dont le siège est dans la commune : c'est le
contenu, pas un doublon, et on l'a laissé.

L'audit axe-core (4.10), toutes sections ouvertes, en clair et en sombre, à
1 200 et 390 px, a trouvé trois défauts, corrigés : la carte de situation et
la carte des communes d'un département ou d'une intercommunalité étaient des
images (`role="img"`) contenant des liens — ce sont désormais des groupes,
chaque commune restant un lien ; la première case d'en-tête du tableau des
diagnostics énergétiques était vide. Plus aucune violation sur les pages de
commune, de département, du requêteur, d'accueil et des mentions. Au
clavier : le lien d'évitement vient en premier, le focus est visible
partout, les onglets suivent les flèches, Début et Fin. La carte des
communes d'un département fait passer le clavier par chaque commune (317
dans l'Allier) : un lien « Passer la carte », visible au focus, la saute.

### Les particuliers nommés sans civilité dans les délibérations (16 octobre 2026)

En préparant le cadrage de la recherche dans les délibérations, une mesure sur
les 6 931 intitulés publiés a trouvé ce que le filtre des civilités laissait
passer : « subv à » suivi d'un prénom et d'un nom, un cadeau de départ, un
remboursement d'assurance, une vente par un agent immobilier nommé — et des
civilités écrites en capitales (« AU PROFIT DE MADAME … »), que le motif ne
lisait pas. La règle exclut les particuliers cités dans les délibérations :
c'étaient des publications contraires à la règle.

Le motif des civilités lit désormais les capitales, sans prendre « maître
d'œuvre » ni « Madame la Maire » pour un nom. Un second motif,
`nommeUnParticulier`, cherche un prénom courant suivi d'un nom : les prénoms
portés par au moins cinq conseillers municipaux au répertoire des élus
(`src/modele/prenoms.json`, 2 325 prénoms, `scripts/prenoms-emettre.ts`),
moins ceux qui sont aussi des mots (« France », « Noël », « Maire »…), et
jamais après un mot de lieu (« rue Jean Moulin », « école publique Henri
Matisse »). Il écarte trop plutôt que pas assez — « grille tarifaire Jean
Moulin » part avec —, et c'est le sens voulu. 21 délibérations sont retirées
des fichiers publiés et 45 du journal, sans attendre la réingestion ;
`npm run verifier-particuliers`, en CI, tient 22 cas aux noms inventés.

### La recherche dans les délibérations : le cadrage, avant le code (16 octobre 2026)

`docs/07-risques.md`, section 8. Trois niveaux : chercher dans les intitulés
déjà publiés, les ranger par compétence du graphe — acceptables sous
garde-fous —, et chercher dans le texte des documents, refusé en l'état
faute d'avis juridique. Le garde-fou central : un mot ne se cherche que s'il
figure dans les intitulés d'au moins trois collectivités, ce qui rend
introuvables un nom de famille ou un lieu-dit sans priver la recherche de
« cantine » ou d'« assainissement ». Le cadrage a fait trouver le défaut du
filtre des civilités corrigé ci-dessus.

### La réingestion du 16 octobre sur GitHub, et Melodi de nouveau (16 octobre 2026)

Lancée sur les machines de GitHub : réussie en 2 h 38 d'ingestion, contrôle
de la CI passé, PR ouverte (20 933 fichiers). Cinq collectes en échec, leurs
fichiers d'avant restés en place : Kohesio et le BRGM, qui refusent les
machines de GitHub (attendu), et les trois tables du recensement servies par
Melodi — « unzip a rendu 9 », comme le 30 septembre.

La cause, cette fois : à un client qui accepte la compression — Node
l'accepte par défaut —, Melodi renvoie l'archive recompressée à la volée,
sans longueur annoncée ; la comparaison à la longueur ne pouvait donc rien
voir, et le délai de trois minutes de `obstine`, qui court jusqu'à la fin du
corps, coupait ces gros fichiers lents en route. Le téléchargeur demande
désormais le fichier tel quel (`accept-encoding: identity`, et Melodi
annonce alors ses 25 725 242 octets), laisse une demi-heure au
téléchargement, et ne garde une archive zip que si sa fin de répertoire
central est là. Même garde dans le téléchargeur des collectes lancées
seules. La limite du workflow passe de trois à quatre heures.

### Les retraits pour les délibérations (16 octobre 2026)

Le filet que le cadrage promettait : une délibération dont l'objet nomme
quelqu'un que les filtres ont laissé passer s'inscrit dans `retraits.yaml`,
section `deliberations`, par l'empreinte SHA-256 du SIREN de la
collectivité, de la date et de l'objet tel que publié — jamais l'objet —,
que calcule `npx tsx scripts/retraits.ts --deliberation <SIREN> <date>
"<objet>"`. La collecte l'écarte à l'ingestion ; la page de la commune et
le journal l'écartent dès le build suivant (`src/modele/retraits-deliberations.ts`),
comme les rapprochements. Essayé sur une délibération d'Ille-et-Vilaine :
présente sur la page de sa commune sans le retrait, absente avec. `/signaler`
et `/mentions` le disent.

### Chercher dans les délibérations (16 octobre 2026)

Le niveau 1 du cadrage (`docs/07-risques.md`, section 8). La collecte garde,
en plus des cinq dernières délibérations de chaque collectivité, toutes
celles des vingt-quatre derniers mois, et écrit pour chaque département
`recherche-deliberations/<dep>/` : les intitulés par morceaux de deux mille,
du plus récent au plus ancien, et pour chaque mot cherchable — présent chez
trois collectivités au moins, jamais un prénom — les rangs des intitulés qui
l'emploient. La page `/deliberations` croise les rangs des mots cherchés et
ne charge que les morceaux qu'elle affiche. Essayée sur l'année 2025 de
l'Ille-et-Vilaine (index d'essai, non publié) : 167 délibérations pour
« cantine », 34 pour « cantine scolaire » en 2025 ; « Sébastien » et un nom
de famille rare ne se cherchent pas, et la page le dit. L'index réel
arrivera avec la prochaine réingestion ; d'ici là, la page dit qu'il n'est
pas encore publié. La page de la commune y renvoie quand l'index de son
département existe.


### L'audit d'accessibilité en CI (16 octobre 2026)

`npm run verifier-accessibilite` sert `dist/` sur un port local et passe
axe-core (4.10.2, Playwright 1.56.1, versions figées) sur huit pages — l'accueil,
Le Mayet-de-Montagne et Paris toutes sections ouvertes, l'Allier, le
requêteur avec des résultats, la recherche dans les délibérations, les
mentions, signaler —, en clair et en sombre ; une violation fait échouer la
CI. Essayé dans les deux sens : aucune violation sur le build de la CI, et
une image sans texte de remplacement glissée dans la page du Mayet fait
échouer le contrôle. La CI installe Chromium (`npx playwright install
--with-deps chromium`) ; la réingestion ne refait pas cet audit, les données
ne changeant pas le balisage.

### Chercher dans les délibérations par compétence (16 octobre 2026)

Le niveau 2 du cadrage (`docs/07-risques.md`, section 8). Soixante et onze
règles écrites (`src/modele/themes-deliberations.ts`) rangent un intitulé
sous une ou plusieurs compétences du réseau — l'eau, l'assainissement, la
voirie, l'école, le cimetière, le budget… — d'après ses mots, mots entiers,
sans accents ni majuscules, avec des termes d'exclusion, et sans manquer un
mot dont l'apostrophe s'est perdue (« dorientations », « station
depuration »). La collecte écrit pour chaque département `t.json`, les
rangs par compétence ; la page `/deliberations` ajoute une liste
« Compétence » qui se croise avec les mots, la famille et l'année, met sous
chaque résultat les fiches où il est rangé, et publie toutes les règles.

Mesuré sur les 124 081 intitulés de 2025 de Mégalis : 36 % rangés. Chaque
compétence a été relue sur un échantillon ; les faux positifs trouvés —
« concert* » sur « concertation », « PPR » (période de préparation au
reclassement), « CADA » (centre d'accueil de demandeurs d'asile), « APA »
(activité physique adaptée), « ICPE » (une indemnité de chaussures),
« UNESCO » sur le patrimoine immatériel, « La Chapelle-Chaussée », la
redevance d'occupation du domaine public sous la police du maire, la ligne
de trésorerie sous le comptable public — sont corrigés. `npm run
verifier-themes`, en CI, vérifie que chaque règle mène à une fiche et tient
vingt-sept intitulés réels, dont ces faux positifs. Essayé sur un index
d'essai de l'Ille-et-Vilaine (non publié) : 1 228 délibérations sous
« Assainissement », 167 sous « Écoles » pour « cantine », 3 sous « RSA ».

La relecture a aussi trouvé un agent nommé dans une délégation de signature,
au prénom absent du dictionnaire : le filtre des particuliers écarte
désormais une délégation ou un arrêté qui finit sur un prénom et un nom,
hors noms de collectivités (`npm run verifier-particuliers`, 28 cas).
L'index par compétence arrivera avec la prochaine réingestion.

**Dans les deux sens** (17 octobre 2026). La fiche d'une compétence qui a
une règle (`/n/<id>`) mène à la recherche déjà réglée sur elle
(`/deliberations?t=<id>`), avec les mots recherchés ; sans département
choisi, la page dit lequel choisir pour cette compétence. Sur la page de
commune, chaque délibération récente dit « Comprendre : » et la fiche qui
explique son sujet, rangée au build par les mêmes règles ; la phrase de
source précise qu'elle dit le sujet, pas ce que la délibération décide.
Les fiches sous les délibérations n'attendent pas la réingestion : elles se
calculent sur les intitulés déjà publiés.

### L'audit d'accessibilité élargi (16 octobre 2026)

`npm run verifier-accessibilite` passe de huit à quinze pages — en plus : la
région, l'intercommunalité (Vichy Communauté), une fiche du réseau, la
comparaison de deux communes, les jeux et l'un d'eux, le simulateur des frais
d'achat, et la recherche dans les délibérations avec des résultats quand un
index est publié — et ajoute la largeur d'un téléphone (390 px, en clair).
À cette largeur, une page qui défile horizontalement fait aussi échouer le
contrôle. Une page absente du build est comptée à part au lieu de faire
planter l'audit.

Trois défauts trouvés et corrigés : dans la comparaison, les tableaux
défilants portaient le même nom de région dans chaque colonne — ils disent
maintenant la commune ; dans trois jeux, le récapitulatif de fin sautait du
titre de la page à un titre de niveau 3 ; sur la page de région, le texte
visuellement caché d'un tableau des comptes sortait de son cadre défilant et
faisait déborder la page de 10 px à 390 px — les cadres défilants sont
désormais positionnés. L'audit prend trois minutes et demie au lieu d'une.

### La desserte des arrêts : les passages d'une semaine de classe (16 octobre 2026)

La décision 6b du 30 septembre. La page de commune disait qu'un arrêt
existe ; elle dit maintenant combien de fois on y passe. `horaires-gtfs.ts`
lit chaque fichier GTFS déclaré au Point d'accès national (567 fichiers, plus
de 0,8 Go, Île-de-France Mobilités seule 160 Mo et 1,1 Go d'horaires
détaillés, lus en flux en 45 secondes) et compte, pour chaque arrêt et
chaque jour du lundi au dimanche, les arrêts de course où l'on peut monter.
La commune garde son arrêt le plus desservi : « 322 passages par jour du
lundi au vendredi, 289 le samedi et 38 le dimanche, sur 8 lignes ».

**Une semaine, pas un jour** : au Mayet-de-Montagne, les deux arrêts ne
voient passer que le car de l'internat vers Roanne, le lundi matin et le
vendredi soir — un mardi aurait dit « rien ». La page dit « 2 passages dans
la semaine, 1 le lundi et 1 le vendredi, sur 1 ligne ». **Une semaine de
classe** : la première à venir sans vacances scolaires dans les zones A, B, C
ni en Corse (calendrier de l'Éducation nationale, `data.education.gouv.fr`)
ni jour férié (`calendrier.api.gouv.fr`) ; le 16 octobre, celle du 2 au
8 novembre 2026. L'outre-mer a ses propres vacances, que la semaine retenue
ne regarde pas.

**Ne pas compter deux fois** : 43 jeux publient plusieurs GTFS, tantôt des
sous-réseaux (BreizhGo par département), tantôt des copies (trois pour
Île-de-France Mobilités, un « référentiel complet » en plus de chaque réseau
à Aix-Marseille). Entre fichiers d'un même jeu, on garde le plus grand
nombre de passages de chaque arrêt, jour par jour ; entre jeux, on
additionne ; contre un agrégat régional, qui reprend tous les réseaux, on
garde le plus grand des deux — ce qui compte aussi un réseau publié
seulement dans l'agrégat, ou dont le fichier propre a échoué (essayé à
Montluçon, dont le réseau urbain ne répondait pas d'ici). Un fichier qui ne
couvre pas la semaine ne dit pas « aucun passage » : il ne dit rien, et la
page ne parle de desserte que si un fichier couvrant la semaine inscrit
l'arrêt.

**Vérifié** : sur les fichiers de l'Allier, de Mobivie, d'Aléo et de Maelis,
un second compteur écrit à part en Python donne exactement les mêmes nombres,
le lundi comme le dimanche ; au Mayet-de-Montagne, le compte a été refait à
la main dans le fichier. `npm run verifier-horaires`, en CI, tient un GTFS
fabriqué (exceptions de calendrier, course à fréquence, arrêt où l'on ne
monte pas, fichier périmé), la fusion, le choix de la semaine et la phrase.
La collecte allonge la réingestion de quelques minutes à un quart d'heure ;
un échec des horaires laisse les arrêts. Les données arriveront avec la
prochaine réingestion.

**Ce que la donnée ne voit pas (23 octobre 2026).** Après la réingestion du
22 octobre, le mainteneur a relevé que la ligne F, un car qui relie Vichy au
Mayet-de-Montagne plusieurs fois par jour, manquait : la page ne voyait que
le car de l'internat. Elle n'est dans aucun fichier publié — ni celui de
Mobivie (Vichy Communauté : lignes A à I sans F, valable du 15 octobre 2026
au 29 août 2027), ni celui du réseau interurbain de l'Allier (Région), ni
l'agrégat Oùra, où les seuls arrêts à moins de 2,5 km du bourg sont les deux
arrêts scolaires de la ligne 366. Le calcul est juste, la donnée publiée est
incomplète, et rien ne le signale. La page le dit désormais à côté du chiffre
quand la desserte est faible (aucun arrêt, aucun passage, ou moins de deux
par jour en moyenne), avec un lien de signalement. Le signalement au
producteur, sur la fiche du jeu au Point d'accès national, reste à faire par
quelqu'un qui y a un compte.

### La couverture 4G de chaque commune, en part de sa surface (16 octobre 2026)

Le bloc des antennes disait ce qui est installé, pas ce qui est couvert. Les
cartes de couverture théorique que l'Arcep collecte chaque trimestre
(`couverture-emettre.ts`) le disent : une par opérateur — Orange, SFR,
Bouygues Telecom, Free Mobile —, pour la métropole et la Corse, en
GeoPackage archivé en 7z (122 à 369 Mo chacune, 928 Mo ouverte pour la plus
légère), en Lambert 93, un multipolygone par département et par niveau :
très bonne, bonne, limitée. Les niveaux ne se recouvrent pas (aucun point
dans deux niveaux sur les 184 000 de l'Allier).

**La mesure** : une grille d'un point tous les 200 m environ par
département ; chaque point prend sa commune et, pour chaque opérateur, son
niveau, par une rastérisation rangée par rangée (les abscisses où les
anneaux croisent la rangée, et la parité à gauche du point). La part d'une
commune est la part de ses points ; « au moins un opérateur » prend le
meilleur niveau des quatre, point par point. Une commune de moins de
vingt-cinq points (un kilomètre carré environ) est dite trop petite pour la
grille. **En part de la surface, pas de la population** (décision du
16 octobre) : le carroyage de l'INSEE viendra plus tard pondérer par les
habitants, et servira à d'autres croisements.

**Un trimestre, un calcul** : environ 85 secondes par opérateur, la carte
nationale étant décodée en entier — un quart d'heure pour la France. La
collecte s'arrête si les fichiers publiés portent déjà le dernier trimestre
de l'Arcep (`ROUAGES_COUVERTURE_FORCER=1` refait le calcul) ; elle ne
pèse donc sur la réingestion qu'une fois par trimestre. Il faut `7z` : il
est sur les machines de GitHub, le workflow l'installe sinon, et l'image
Docker l'embarque désormais. L'outre-mer, dont les cartes sont par
territoire et dans d'autres projections, viendra après.

**Vérifié** : au Mayet-de-Montagne (2026 T2), au moins un opérateur donne
86 % de la surface en très bonne couverture, 13 % en bonne, 1 % en limitée,
moins de 1 % sans couverture ; Orange seul 65 / 30 / 5 %. Un second calcul
écrit à part en Python — projection directe vers le Lambert 93 au lieu de
l'inverse, test du point dans le polygone réécrit, grille décalée — donne
64 / 30 / 5 % pour Orange. `npm run verifier-geo` tient la lecture d'une
géométrie GeoPackage et la grille (un anneau, son trou, le dehors, le
meilleur niveau gardé). La page de commune la montre sous les antennes,
dans une section renommée « Le téléphone mobile : antennes et
couverture ». Les données arriveront avec la prochaine réingestion.

### Le carroyage de l'INSEE, et la couverture mobile en habitants et outre-mer (16 octobre 2026)

**Le carroyage** (`scripts/carroyage.ts`) : les individus des ménages
fiscaux par carreau de 200 m, Filosofi 2021 (publié le 16 février 2026) —
2,3 millions de carreaux habités en métropole, 11 222 en Martinique,
14 773 à La Réunion ; les autres territoires d'outre-mer n'y sont pas.
L'identifiant d'un carreau porte son coin sud-ouest, en LAEA Europe
(EPSG:3035) pour la métropole, en UTM pour l'outre-mer : deux projections
inverses rejoignent `geo-formats.ts`, vérifiées par aller-retour contre des
formules directes écrites à part (`verifier-geo`, au millimètre). Une fois
projetés, 99,4 % des carreaux de métropole tombent dans l'une des communes
que l'INSEE leur donne (98,2 % en Martinique, 99,6 % à La Réunion) ; le reste
est en bordure, ou dans un arrondissement de Paris, Lyon ou Marseille que
l'INSEE nomme à la place de sa commune. Le lecteur est réutilisable pour
d'autres croisements (habitants près d'un arrêt desservi, d'un médecin…).

**La couverture mobile en habitants** : chaque carreau habité prend le
niveau et la commune du point de la grille où tombe son centre, et pèse
ses habitants. Au Mayet-de-Montagne, 86 % de la surface est en très bonne
couverture avec au moins un opérateur, mais 99 % des 1 279 habitants — le
bourg est mieux couvert que les bois. La page montre les deux tableaux, et
dit que le carroyage compte les ménages fiscaux (pas les personnes en
maison de retraite ou en internat) avec des valeurs estimées par l'INSEE
dans les carreaux de moins de onze ménages.

**L'outre-mer** : Guadeloupe, Martinique, Guyane, La Réunion et Mayotte,
chacune avec ses opérateurs (Orange Caraïbe, Outremer Telecom, Free
Caraïbe, Digicel ; Orange, SRR, Telco OI, Zeop à La Réunion ; Orange, SRR,
Telco OI à Mayotte), lus sur la page de l'Arcep à chaque trimestre, en UTM
(zones 20 nord, 22 nord, 40 sud, 38 sud). Les fichiers sont petits : un
territoire se lit en quelques secondes. En habitants pour la Martinique et
La Réunion ; ailleurs, la surface seule. À Fort-de-France, 96 % de la
surface et 100 % des habitants en très bonne couverture avec au moins un
opérateur. Saint-Barthélemy et Saint-Martin, sans page de commune ici, ne
sont pas lus.

La méthode porte un numéro (`v: 2` dans les fichiers) : un fichier d'une
autre version est refait à l'ingestion suivante, même si le trimestre de
l'Arcep n'a pas changé.

### Quelle autorisation pour mes travaux : l'orienteur, en relecture (16 octobre 2026)

La « recherche de la procédure applicable » de la phase 4, cadrée avant le
code (`docs/07-risques.md`, section 9). `/simulateurs/autorisation`
répond, pour les travaux les plus courants — abri ou annexe séparé ou
accolé, agrandissement ou surélévation, véranda, piscine, clôture ou mur ou
haie, changement de destination —, déclaration préalable, permis de
construire ou rien, et si l'architecte est obligatoire.

**Les règles** (`src/modele/autorisations.ts`) sont celles des fiches de
service-public.fr, lues le 16 octobre 2026 et citées chacune avec sa date
de vérification et les articles qu'elle donne : abri de jardin (F662,
21 mars 2025), agrandissement (F36777, 11 décembre 2024), véranda (F36768,
11 avril 2025), piscine (F31404, 31 janvier 2025), clôture (F3131,
5 décembre 2025), changement de destination (F35336, 24 avril 2026),
architecte (F20568, 7 septembre 2026). Légifrance refusant cet
environnement, les fiches officielles de la DILA ont servi de texte ; le
décret n° 2026-117 du 20 février 2026, postérieur à certaines fiches, ne
touche pas ces seuils d'après les synthèses lues (il dispense des pompes à
chaleur et relève des seuils pour le solaire, que l'orienteur ne couvre
pas), et la page le dit.

**Le doute penche vers la formalité** : sans réponse sur la zone urbaine,
le seuil de 20 m² au lieu de 40 ; sans réponse sur le secteur protégé, le
secteur protégé ; un abri accolé suit la règle de la construction nouvelle,
plus exigeante que celle de l'extension ; une clôture dans une commune dont
on ne sait pas si elle les soumet à déclaration, une déclaration. Chaque
supposition s'affiche. Une personne morale recourt à l'architecte pour tout
permis. La réponse dit toujours « d'après les règles générales », ce qui
peut la changer, la mairie, l'assistance de l'État et le certificat
d'urbanisme, et rappelle l'article L480-4.

`npm run verifier-autorisations`, en CI, tient 35 cas, chacun repris d'une
phrase des fiches. **La page reste hors du menu et des moteurs**
(`PUBLIE = false`) tant qu'un praticien — instructeur, juriste,
architecte — n'a pas relu ses réponses : c'est au mainteneur de passer le
drapeau, qui l'ajoute alors à la liste des simulateurs.

**La fiche de relecture** (`docs/09-relecture-autorisations.md`) est ce
que le praticien lit : chaque cas, les travaux et le terrain en clair, la
réponse de l'orienteur mot pour mot avec ses raisons et ses suppositions,
la fiche citée, et deux cases — d'accord, à corriger. Suivent sept
questions où l'orienteur a choisi faute de texte net (le décret de février
2026, l'abri accolé, l'agrandissement de 5 m² ou moins, le secteur protégé
en zone urbaine, la clôture sans réponse sur la commune, la piscine hors
sol, la surface qui décide de l'architecte). Elle est tirée des cas
(`scripts/autorisations-cas.ts`) et du modèle par
`npm run relecture-autorisations` ; `verifier-autorisations` échoue si
celle du dépôt ne correspond plus à ce que le site répond, les cases
cochées et les remarques mises à part.

### Les habitants à distance : d'un arrêt desservi, d'un généraliste (17 octobre 2026)

Le carroyage de l'INSEE sert une deuxième fois : `scripts/acces-emettre.ts`
mesure, du centre de chaque carreau habité et à vol d'oiseau, la distance
au cabinet de généraliste le plus proche et la présence d'un arrêt desservi
à 800 mètres, puis pondère par les habitants du carreau. La commune d'un
carreau est celle dont le contour contient son centre (`localiser.ts`,
extrait de la collecte des arrêts) ; un cabinet ou un arrêt de la commune
voisine compte.

**Les généralistes** viennent de la base permanente des équipements
géolocalisée 2025 (INSEE, `BPE25.zip`, type D265 : les lieux d'exercice
des généralistes libéraux d'après le RPPS, 61 214 lignes). Seule la
position est lue, jamais le nom. La page donne la distance sous laquelle
vit la moitié des habitants, et la part à un, cinq et dix kilomètres, sous
l'accessibilité potentielle localisée de la DREES, qui dit le reste —
l'activité des médecins, l'âge de la population, les salariés des centres
de santé.

**Les arrêts** sont ceux que la collecte des horaires trouve desservis dans
la semaine comptée : `transports-emettre.ts` les garde dans le cache
(`.cache/gtfs/arrets-desservis.json`, position et passages du jour ouvré le
moins desservi). Deux parts : au moins un passage dans la semaine, et au
moins dix passages chaque jour du lundi au vendredi.

Essayé sur l'Allier (données non publiées) : au Mayet-de-Montagne, la
moitié des 1 274 habitants vivent à 500 mètres ou moins d'un cabinet,
69 % à un kilomètre ou moins, tous à cinq ; 67 % à 800 mètres ou moins
d'un arrêt desservi, aucun d'un arrêt desservi dix fois par jour ouvré (un
réseau, l'interurbain de l'Allier, n'avait pas répondu ce jour-là). Un
calcul indépendant en Python — projection LAEA écrite à part, distances
dans le plan, carreaux pris par leur commune INSEE — donne 70 %, une
médiane de 535 mètres et 69 %. `verifier-geo` tient la distance à plat
contre la sphère, le plus proche de la grille contre la recherche
exhaustive, la lecture d'un extrait de la base et les phrases. Les chiffres
arriveront avec la prochaine réingestion, qui lit les horaires avant ce
croisement.

### Le réseau mobile, le car, le médecin : département et région (17 octobre 2026)

Les pages de département et de région réunissent ce que la page de commune
dit déjà (`src/modele/bilan-portee.ts`, sur le modèle du bilan des
protections) : les habitants en bonne ou très bonne couverture 4G d'au moins
un opérateur et ceux qui n'en ont aucune ; les communes où rien ne s'arrête
dans la semaine comptée — sans arrêt, ou sans passage — et leurs habitants ;
les habitants à 800 mètres d'un arrêt desservi, puis d'un arrêt desservi dix
fois par jour ouvré ; ceux qui vivent à un kilomètre ou moins d'un
généraliste, et à plus de dix. Chaque ligne a son dénominateur — habitants
du carroyage, ou communes dont la desserte est connue — et se compare à la
région et à la France entière, calculées des mêmes fichiers. Une commune
dont les arrêts ne figurent dans aucun fichier d'horaires couvrant la
semaine n'est pas comptée. Rien ne s'affiche avant la réingestion, qui
produira la couverture, la desserte et les distances.

### Les services de la vie courante à distance (18 octobre 2026)

`scripts/acces-emettre.ts` mesure désormais, du même passage dans la base
des équipements géolocalisée, six services : le médecin généraliste (D265),
la pharmacie (D307), l'école maternelle ou élémentaire (C107 à C109), La
Poste — bureau, relais ou agence postale, le regroupement de l'INSEE (A206
à A208) —, l'alimentation générale — hypermarché, supermarché, supérette,
épicerie (B104, B105, B201, B202) — et la boulangerie (B207). Les codes sont
ceux de la nomenclature 2025, relus dans `TYPEQU_2025.csv`. Pour chacun, la
part des habitants à un, cinq et dix kilomètres ou moins et la distance
médiane ; un minimum par service fait échouer la collecte si la base change
de forme.

La page de commune les donne en tableau sous « Ce qu'on trouve sur place »,
et le bilan du département et de la région compare, service par service, la
part des habitants à un kilomètre ou moins.

Essayé sur l'Allier (non publié) : au Mayet-de-Montagne, la moitié des
habitants vivent à 500 à 700 mètres de chacun des six services, et tous à
cinq kilomètres ou moins. Le calcul Python indépendant donne, pour la
pharmacie, 71 % à un kilomètre ou moins et une médiane de 435 mètres
(69 % et 500 mètres ici), pour l'école 69 % et 688 mètres (68 % et
700 mètres), pour La Poste 67 % et 672 mètres (66 % et 700 mètres) ; les
écarts tiennent aux carreaux de bordure, pris par leur commune INSEE d'un
côté, par le contour de l'autre. La collecte lit toute la France en deux
minutes et quart.

### Les comptes en séries longues relus sur les vraies données (14 décembre 2026)

Après la réingestion du 13 décembre, les fichiers ont été relus contre leur
source :

- **les comptes des communes (DGFiP)** : ceux du Mayet-de-Montagne pour 2025
  retrouvent le jeu de la DGFiP à l'euro par habitant près (produits 1 204,
  charges 1 004, dépenses d'équipement 405, dette 1 406). Les 317 communes de
  l'Allier ont une valeur pour chaque année de 2001 à 2025, et 314 pour 2000 ;
- **les intercommunalités, départements et régions** : aucun trou. Le nombre
  d'intercommunalités tombe en 2017 avec les fusions de la loi NOTRe, celui
  des départements avec les collectivités uniques : c'est attendu ;
- **l'État par action** : 2010 à 2016 et 2018 à 2020 retrouvent leur
  référence à l'euro près. **2017 était lu à zéro.** Sa pièce
  (`PLR2017-Exec-Msn_CP-BG.csv`) ne ressemble pas à celles de 2013 à 2016 :
  les codes sont dans « Code Programme » et « Code Action », les libellés sous
  « Programme » et « Action », une seule colonne de montant descend à la
  sous-action et à la catégorie, et son en-tête « EXEC CP 2017 / RAP 2017 »
  tient sur deux lignes, entre guillemets. Le lecteur de CSV prend désormais
  les champs entre guillemets. Relue ici, la pièce donne 2 854 lignes,
  562 actions de 115 programmes et 439,35 Md€, pour une référence de 439 Md€ :
  2017 entrera à la prochaine réingestion.

### Les nouveautés du site, et leur flux (14 décembre 2026)

Une page `/nouveautes` dit ce qui change pour le lecteur : les données qui
arrivent, les pages qui changent, les erreurs corrigées. Elle a son flux
Atom, `/nouveautes.xml`, et elle est liée depuis le pied de chaque page. Les
entrées s'écrivent à la main dans `contenu/nouveautes.yaml`, dans la PR qui
fait le changement. La validation contrôle que l'identifiant est stable et
unique, que la date n'est pas à venir, que le lien reste sur le site et
qu'aucune personne n'est nommée.

Le flux suffit pour un lecteur de flux, et pour un service qui relaie un
flux par courriel. **Si un tel service est installé pour rouages.fr, il
recueillera des adresses**, ce que le site ne fait pas aujourd'hui (seul
Rouages Pro en demande une, et `src/modele/flux.ts` part du principe
inverse) : `/mentions` devra le dire avant l'ouverture — qui garde les
adresses, pour quoi, combien de temps, comment se désinscrire.

### Les six porteurs relus à leur adresse (14 décembre 2026)

Les six porteurs laissés de côté le 11 décembre ont été essayés à l'adresse
que donne l'annuaire de service-public.fr :

- **la COPAMO** (`www.cc-paysmornantais.fr`) se lit. Ses deux aides, qu'on
  n'avait lues que dans la brochure 2024 de Mornant, sont réécrites d'après
  ses règlements de 2026 : la rénovation énergétique vaut désormais sur toute
  la COPAMO, en points, jusqu'à 8 000 € ; l'adaptation plafonne les travaux
  à 15 000 € HT. Deux aides de plus : les logements conventionnés et la
  sortie de vacance ;
- **Collines Isère Nord Communauté** se lit : trois aides, d'après ses
  délibérations (primes « Habiter Mieux » énergie et autonomie, fonds pour
  les situations exceptionnelles), prolongées avec le PLH jusqu'au 13 avril
  2028 ;
- **Bièvre Est** se lit : la Prime Air Bois ;
- **Haute Maurienne Vanoise** se lit, mais sa seule aide au logement
  résidentiel, l'ORIS (logements de saisonniers), n'a pas de montant publié
  et sa délibération est un scan : elle n'est pas reprise ;
- **la Ville de Chalon-sur-Saône** refuse la lecture (418, pare-feu
  anti-DDoS) et **Entre Bièvre et Rhône** coupe la connexion : tous deux sont
  ajoutés à `sites_non_lus`.

Le registre passe à 638 aides. Toutes les citations des neuf aides sont
retrouvées par la veille dans leurs seize textes en ligne.

