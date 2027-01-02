# 07 — Risques, limites et garde-fous

> Statut : à relire avant chaque changement de phase.

## 1. Péremption du contenu — le risque n°1

Le droit et les compétences changent en permanence (transferts commune/EPCI,
réformes, jurisprudence). Un site d'explication institutionnelle non entretenu
devient **activement nuisible** : il fait rater des délais.

**Garde-fous** : `verifie_le` et `perime_apres_mois` obligatoires ; mention
automatique passé la date ; contrôle « fraîcheur » et vérification des liens une
fois par semaine en intégration continue ; plafond volontaire du nombre de nœuds
selon la capacité réelle de relecture.

Le format graphe atténue ce risque plus qu'un format d'articles : un nœud porte
une phrase et des liens, pas trois écrans de développements à réviser. Ce qui
périme vraiment, ce sont les **attributions de compétences** — et elles sont
concentrées dans un seul fichier.

## 2. Exactitude juridique

Nous ne sommes ni juristes ni administration. Une erreur sur un délai de recours
a des conséquences concrètes pour un usager.

**Garde-fous** : ne jamais formuler de conseil personnalisé ; toujours renvoyer
au texte et à l'interlocuteur compétent ; afficher le niveau de `confiance` ;
pour les procédures à enjeu, faire relire par un praticien avant publication.

Le parti pris « on ne rédige pas » est aussi une protection : moins nous
affirmons, moins nous pouvons nous tromper. Le lien vers Légifrance ne périme
pas de la même façon qu'un paragraphe d'explication.

## 3. Neutralité perçue et famille « influence »

Le prebunking peut faire basculer la perception du site de « ressource » à
« militant », et rétroactivement discréditer les familles A à C.

**Garde-fous** : mécanismes uniquement, **aucun nom de personne physique dans
le contenu** — le graphe de `contenu/` ; la règle est vérifiée automatiquement,
sur tout `contenu/` et non plus seulement sur cette famille. Les données
territoriales, elles, nomment depuis le 1er octobre 2026 les catégories que
`CLAUDE.md` énumère (« Les noms dans les données »), chacune justifiée plus bas
avant sa collecte ; sources académiques ou cas documentés
publiquement ; publication seulement après la phase 2 ; séparation visuelle
claire de cette famille.

### La frontière, depuis que le site nomme les maires

*Écrit quand seuls les maires étaient nommés. La frontière entre le graphe et
les données tient toujours ; la liste de ce qui est collecté s'est étendue
depuis — conseillers, année de naissance, titulaires, entrepreneurs
individuels, déclarations à la HATVP —, chaque fois par une section datée
ci-dessous, et `CLAUDE.md` en tient la liste à jour.*

La règle n'a pas été levée, elle a été **précisée** — et en le devenant, elle
s'est durcie plutôt qu'assouplie.

- Le **graphe** décrit des fonctions. Le nœud est « le maire », « le préfet »,
  jamais leur titulaire. Rien n'a changé de ce côté.
- Le **nom** du titulaire est une **donnée territoriale**, produite depuis le
  répertoire national des élus et affichée dans le bloc « chez vous », au même
  rang que le nom de la communauté de communes. Il ne crée aucun nœud, aucune
  arête, aucune page.

Trois conséquences pratiques :

1. **Aucun nom n'entre dans `contenu/`.** Le contrôle des civilités, qui ne
   visait que la famille « influence », porte désormais sur tous les textes
   visibles. Un nom en dur s'y périmerait en silence — le contenu n'a pas de
   date de rafraîchissement, les fichiers de données en ont une.
2. **Minimisation.** Le répertoire publie la date de naissance, le sexe et la
   catégorie socio-professionnelle de chaque élu. Aucun des trois ne sert à
   savoir qui décide : seuls le nom, le prénom et la date de prise de fonction
   sont collectés. Ce qui n'est pas collecté n'a pas à être protégé.
3. **La péremption est le risque principal**, avant la vie privée : le nom est
   public par nature, mais un nom périmé envoie écrire à quelqu'un qui n'est
   plus en poste. D'où la date de prise de fonction affichée avec le nom, la
   surveillance du répertoire dans la veille, et le mécanisme de signalement
   ouvert à qui constate l'erreur.

Ce qui reste interdit est inchangé : relier une personne à une opinion, à un
financement, à un réseau. C'est ce que visait la règle, et cela ne devient pas
permis parce qu'un annuaire est devenu lisible.

### Les adjoints et les entrepreneurs individuels (1er octobre 2026)

Le site nomme désormais, en plus du maire, **ses adjoints** et **les
entrepreneurs individuels** de la commune. Les conditions — registre dont la
finalité couvre l'usage, source liée, aucune conclusion, retrait possible —
sont dans `CLAUDE.md`, « Les noms dans les données ». Voici la justification
de chacun, que la règle exige avant la collecte.

- **Les adjoints.** Le répertoire national des élus est publié pour rendre
  lisible la vie publique ; un adjoint détient des délégations du maire et
  signe en son nom. Savoir qui exerce une fonction exécutive est la question
  même du site, et c'est l'attente raisonnable de qui accepte un mandat. On
  retient la fonction et la date de prise de fonction, comme pour le maire.
- **Les entrepreneurs individuels.** SIRENE et le BODACC rendent publique
  l'identité de qui exerce une activité économique en son nom propre, pour que
  ses clients et ses créanciers sachent avec qui ils traitent. Nommer
  l'entreprise de la commune reste dans cette finalité. Deux limites la
  bornent : l'entrepreneur qui s'est opposé à la diffusion au répertoire SIRENE
  n'est pas nommé, et une procédure collective — la défaillance d'une personne
  — reste comptée, pas nommée.

**Révision du même jour, après relecture.** Deux conditions de la première
version sont levées : la minimisation (ni adresse, ni date de naissance, ni
âge) et l'interdiction d'indexer une personne ou de la rapprocher d'une source
à l'autre. Pappers le fait couramment pour les dirigeants, et la finalité est
la même : savoir qui exerce quoi. La date de naissance reste limitée au mois
et à l'année, comme l'INPI la diffuse.

Ce qui reste à tenir relève de l'autre règle, celle des chiffres : un
rapprochement est une affirmation, et on ne publie pas ce qu'on n'a pas
vérifié. Il n'existe pas d'identifiant commun entre le répertoire des élus et
SIRENE, et les homonymes sont nombreux. Un rapprochement faux entre un élu et
une entreprise qui a obtenu un marché serait diffamatoire. La collecte qui
rapproche dit donc sur quoi elle s'appuie — le nom seul, ou le nom avec le
mois et l'année de naissance et la commune — et la page le montre.

**Mise en œuvre.** Le statut de diffusion SIRENE est relu à chaque
ingestion, et un SIREN inconnu de la copie vaut refus. Les oppositions sont
tenues dans `retraits.yaml` par identifiant seulement ; la demande passe par
le courriel de l'éditeur, jamais par une issue publique, qui exposerait la
personne au moment même où elle demande à ne plus l'être. Une limite connue :
le retrait vaut pour Rouages.fr, pas pour la source, et une copie du site faite
avant la mise à jour garde l'ancien état.

**Retirer ou ne plus nommer (19 novembre 2026).** La première demande reçue
ne voulait pas faire disparaître l'annonce de sa création d'activité, mais
ne plus y voir son nom, en gardant si possible le nom commercial de
l'établissement et la commune. Une opposition peut donc
garder l'annonce du BODACC sous le seul nom commercial (`affichage:
commercial`), ou sans aucun nom (`affichage: anonyme`), au lieu de la retirer.
La page de la commune garde l'information sans nommer. Une précaution, née
du même cas : un nom commercial qui contient un mot du prénom ou du nom — qui
exerce sous son propre nom — nommerait encore ; l'annonce devient alors
anonyme. Depuis le
19 novembre aussi, l'opposition s'applique dès la publication suivante du
site : chaque annonce garde les SIREN des personnes qu'elle nomme, et le
build relit `retraits.yaml`, sans attendre la réingestion.

**Le titulaire d'un marché qui demande le retrait de son nom (26 décembre
2026).** Jusqu'ici, une opposition l'effaçait du marché : il rejoignait les
« titulaires non nommés », un simple nombre. Deux demandes reçues en décembre
— un entrepreneur individuel, une société et celle qui la préside — ont fait
revoir la règle avant qu'elle ne serve : aucun des trois n'était titulaire
d'un marché publié. Désormais le titulaire reste au marché sous son **SIREN
seul**, avec le lien vers sa fiche de l'annuaire des entreprises et la
mention « retrait du nom demandé ».

- **Pourquoi ne pas l'effacer.** Les données essentielles de la commande
  publique sont publiées pour qu'on sache à qui va la dépense, et c'est le
  SIRET qu'elles donnent. Effacer le titulaire retirait de la page la
  réponse à cette question, pour une société comme pour une personne ;
  l'opposition, elle, porte sur le nom. C'est la règle déjà tenue pour les
  opérateurs bio, les entreprises RGE et les établissements alimentaires :
  on sait que l'opérateur existe, sans son nom.
- **Ce que la personne peut en attendre.** Son nom n'est plus écrit par
  Rouages.fr, ni sur ses pages ni dans ses fichiers. Le numéro reste, et il mène
  à l'annuaire des entreprises, qui nomme selon ses propres règles : pour un
  entrepreneur individuel, c'est la diffusion partielle au répertoire SIRENE
  qui y masque le nom, et elle se demande à l'INSEE. La réponse à une
  demande de retrait le dit.
- **Ce qui ne suit pas le SIREN seul.** Ni la situation (procédure
  collective, cessation), ni la mention du répertoire des représentants
  d'intérêts, ni le rapprochement par le nom avec la déclaration d'un élu, ni
  le recoupement avec une subvention : ils ne valent que pour un titulaire
  nommé.
- **La mention.** Elle dit pourquoi la page montre un numéro et pas un nom ;
  c'est un fait, pas une appréciation. Un entrepreneur non diffusible, un
  titulaire inconnu du répertoire ou hors de France restent comptés, comme
  avant.
- **Mise en œuvre.** Le champ `ts` des fichiers de marchés, à côté de `t`
  (nommés) et de `tx` (comptés) ; un lecteur de ces fichiers qui ne le
  connaît pas ne voit simplement pas ce titulaire. La page applique une
  opposition dès la publication suivante ; les fichiers, et la suite des
  marchés que le navigateur va y chercher, à la collecte suivante des
  marchés. Vérifié par `npm run verifier-retraits`.

### Les nuances politiques et l'année de naissance (1er octobre 2026)

Décision du mainteneur, le même jour : **les élus ont choisi leur engagement
et répondent de leurs actes et de leurs idées.** Le site rapporte des faits,
et ils ont un droit de rectification.

- **La nuance d'une liste ou d'un candidat** est attribuée par le préfet,
  d'après une grille que le ministère publie (référentiel `nuances.xml`), dans
  les communes de 3 500 habitants et plus et les chefs-lieux d'arrondissement.
  Le Conseil d'État a rejeté en février 2026 les recours contre la circulaire
  qui la fixe. Le site reprend le code et son libellé officiel, jamais une
  appréciation à lui ; là où aucune n'est attribuée, il n'en devine pas.
  L'étiquette qu'une liste revendique peut différer, et la page le dit.
- **L'année de naissance des élus**, sans le jour ni le mois : elle dit la
  génération de qui décide. Le répertoire publie la date complète ; la
  réduire à l'année garde l'information utile et retire ce qui sert à
  identifier une personne hors de sa fonction.

### Les conseillers, les têtes de liste, les titulaires, la HATVP (1er octobre 2026)

Décision du mainteneur, le même jour : le site n'a pas d'opinion, il montre
des recoupements de données sourcées. Justification de chaque ajout, écrite
avant la collecte :

- **Les conseillers municipaux.** Le répertoire national des élus les publie
  tous, et un conseiller vote les délibérations : savoir qui siège est la
  question même du site. On retient le nom, le prénom, l'année de naissance
  et le siège au conseil communautaire ; ni le sexe ni la profession, qui
  restent des décomptes. Le siège communautaire vient d'un second fichier du
  même répertoire, rapproché sur quatre champs — commune, nom, prénom, date
  de naissance complète — : 61 115 sièges sur 62 111 trouvent leur
  conseiller ; les autres ne sont pas affichés plutôt que devinés. Le
  retrait d'un conseiller sans fonction passe par une empreinte, pour que
  `retraits.yaml` ne le nomme pas.
- **Les têtes de liste.** Le fichier des candidatures est publié par le
  ministère pour que l'électeur sache qui se présente. La tête de liste est
  nommée avec sa liste, rien de plus.
- **Les titulaires des marchés.** Les données essentielles de la commande
  publique sont publiées pour la transparence de la dépense : le SIRET du
  titulaire y figure, et SIRENE dit à qui il appartient. Une société est
  nommée par sa dénomination ; un entrepreneur individuel seulement s'il est
  diffusible au répertoire, comme au BODACC.
- **Les représentants d'intérêts.** Le répertoire de la HATVP est tenu pour
  que le public sache qui cherche à influencer la décision publique ; ses
  dirigeants y sont déclarés par l'organisation elle-même. On reprend
  l'organisation, ses dirigeants et leur fonction, avec le lien vers la fiche
  de la HATVP ; ni les collaborateurs, ni les adresses, ni les téléphones.
  C'est le seul registre public qui nomme des dirigeants d'associations, et
  seulement pour celles qui font de la représentation d'intérêts : les
  autres restent anonymes, faute de source.

### Les déclarations des élus à la HATVP (1er octobre 2026)

Demande du mainteneur : sourcer les déclarations de patrimoine des élus. Ce
que la loi permet, vérifié avant la collecte :

- **Les déclarations de situation patrimoniale des élus locaux ne sont jamais
  publiées.** La HATVP les contrôle, l'électeur n'y a pas accès, et leur
  publication ou leur divulgation hors des cas prévus est punie (article 26
  de la loi n° 2013-907). Le site n'en reprend rien, pas même l'existence.
- **Les déclarations d'intérêts le sont** (article 12), pour les maires des
  communes de plus de 20 000 habitants, les adjoints délégués de celles de
  plus de 100 000, les présidents et vice-présidents délégués des grandes
  intercommunalités. La HATVP publie la liste des déclarations en données
  ouvertes, avec leur statut et la page nominative de chaque déclarant.

Ce qui est repris : pour un élu que le site nomme déjà, chaque déclaration
d'intérêts — sa qualité, son statut, sa date — et le lien vers sa page à la
HATVP. **Et, depuis le 2 octobre 2026, le contenu de sa dernière déclaration
d'intérêts publiée**, à la demande du mainteneur : c'est la partie la plus
obscure de la transparence de la vie publique, publiée mais rarement lue.

Vérifié avant la collecte : la délibération de la HATVP n° 2017-111 (article
7) dit que les déclarations publiées « peuvent être réutilisées librement »,
sous licence ouverte, libre et gratuite, dans le respect de l'article
L. 322-1 du code des relations entre le public et l'administration — ne pas
altérer, ne pas dénaturer, citer la source et la date. Aucune restriction
d'usage commercial n'y figure. Le site reprend donc les rubriques telles
quelles, en disant que ce sont des extraits et où lire la déclaration
entière.

Retenu : les activités professionnelles des cinq dernières années, les
activités de conseil, les mandats électifs, les participations aux organes
dirigeants, les participations financières, les fonctions bénévoles, et les
rémunérations que la déclaration publie.

**Puis, le même jour, le reste de ce que la HATVP publie**, à la demande du
mainteneur : l'activité professionnelle du conjoint, les collaborateurs, les
commentaires de chaque ligne et les observations libres. La première version
les écartait parce qu'ils concernent d'autres personnes ; le mainteneur a
tranché qu'ils sont publiés précisément pour cela — un employeur du conjoint
qui contracte avec la collectivité, un collaborateur parlementaire de la
famille, comme dans l'affaire du couple Fillon. Ce qui protège les tiers est
ce que la HATVP elle-même masque, et le site s'y tient : le nom du conjoint
est « [Données non publiées] » dans le fichier, et reste absent ; tout ce qui
porte cette mention est retiré. Les collaborateurs ne figurent que dans les
déclarations des parlementaires : ils apparaissent pour un député ou un
sénateur qui siège aussi au conseil municipal. Un collaborateur ou un
conjoint qui demande le retrait de la ligne qui le concerne l'obtient par
`retraits.yaml`, sans y être nommé — pour un collaborateur, voir le
paragraphe suivant. Le contenu est rapproché du
répertoire des élus sur le nom, le prénom **et la date de naissance
complète**, que la déclaration et le répertoire portent tous deux.

Le statut des déclarations, lui, vient de la liste, qui ne porte pas la date
de naissance : il est rapproché sur le nom, le prénom et le département, et
seulement quand un seul conseiller municipal du département porte ce nom et
ce prénom ; quand la qualité nomme la commune, elle doit concorder.

**Le collaborateur qui demande le retrait de son nom (28 décembre 2026).**
La première demande est arrivée ce jour-là, d'un collaborateur de député :
supprimer son nom ou l'anonymiser, à défaut empêcher son indexation. Le
mainteneur a tranché comme pour le titulaire d'un marché : **la ligne reste,
le nom seul est retiré**, avec la mention « nom retiré à sa demande ».

- *Pourquoi la ligne reste.* La déclaration est celle de l'élu : qu'il
  emploie un collaborateur, pour quelle fonction, c'est un fait qui le
  concerne, lui, et que la HATVP publie pour cela. L'effacer ferait croire
  qu'il en déclare un de moins.
- *Pourquoi le nom part.* Le collaborateur n'exerce aucun mandat et n'a pas
  choisi cette publicité ; son nom sous celui d'un élu dit pour qui il
  travaille, ce qu'on peut lire comme une opinion. Il n'a pas à motiver sa
  demande, et le site n'a rien à lui opposer : la HATVP reste la source, et
  qui veut le nom l'y trouve.
- *Ce qui change dans le code.* Jusque-là, le retrait se faisait par la
  rubrique entière : un collaborateur qui écrivait effaçait aussi les autres,
  qui n'avaient rien demandé. Il se fait maintenant par l'empreinte SHA-256
  de la page nominative de l'élu et du nom
  (`npx tsx scripts/retraits.ts --collaborateur`), appliquée à l'ingestion et
  dès le build (`src/modele/retraits-declarations.ts`). La précision et le
  commentaire de la ligne tombent aussi s'ils reprennent un mot du nom.
- *Ce que l'empreinte ne fait pas.* Elle évite d'écrire le nom dans un
  fichier public ; elle ne cache pas de qui il s'agit à qui compare la page
  avec la déclaration de la HATVP. C'est dit à qui demande.
- *Ce que la demande ne touche pas.* Une personne qui est par ailleurs élue
  ou candidate reste nommée à ce titre, sous les règles des élus et des
  candidats : l'opposition porte sur la ligne de collaborateur, pas sur le
  mandat.

Le retrait de la rubrique entière reste possible pour un conjoint, dont la
HATVP masque déjà le nom, et pour une observation.

**Le conseiller municipal qui demande le retrait de son nom (31 décembre
2026).** La première demande d'un élu. Jusqu'ici, un conseiller sans fonction
qui s'opposait disparaissait de la liste : la page annonçait un conseiller de
moins. Son siège reste maintenant, sans son nom ni son année de naissance,
avec la mention « nom retiré à sa demande ».

- *Pourquoi le siège reste.* Le conseil compte ce conseiller, et la page le
  compte aussi ; retirer la ligne donnerait un effectif faux.
- *Pourquoi le nom part, alors que le mandat est public.* Le site s'y est
  engagé auprès de tous ceux qu'il nomme, sans demander de motif
  (`/signaler`, `CLAUDE.md`, condition 4). Le répertoire national des élus
  reste la source, et la mairie dit qui siège.
- *Ce qui change dans le code.* La ligne est vidée à l'ingestion
  (`ligneConseiller`, `scripts/conseils-emettre.ts`) et passe en dernier : sa
  place dans l'ordre alphabétique désignerait encore le nom. L'empreinte
  reste celle des conseillers, un HMAC calculé avec la clé privée.
- *Ce que la mention ne cache pas.* Qui compare la page au répertoire retrouve
  le nom manquant.
- *Ce qui ne change pas.* Un maire ou un adjoint se retire par sa fonction, et
  sa ligne disparaît, comme avant.

**L'élu qui demande le retrait de sa seule année de naissance (2 janvier
2027).** Le retrait d'un conseiller emportait son nom ; une demande ne visait
que l'année, et voulait garder le mandat. C'est maintenant possible, pour un
maire, un adjoint ou un conseiller.

- *Pourquoi l'accepter.* Savoir qui siège est la question du site ; l'année
  n'est qu'un complément, et l'élu garde le nom et la fonction publics. Retirer
  moins que le nom sert mieux le lecteur que de retirer les deux.
- *Ce qui reste.* L'âge de l'élu compte toujours dans les âges du conseil
  (le plus jeune, la médiane, le plus âgé), qui ne désignent personne.
- *Ce qui change dans le code.* `src/modele/retraits-annees.ts` : une empreinte
  SHA-256 de la commune et du nom, sans clé privée — le nom est affiché, elle
  n'a rien à cacher que la page ne montre. Appliquée à l'ingestion et au build.
  Les élus des départements, des régions et du Parlement n'y sont pas encore :
  aucune demande à ce jour.

**Le retrait ne réécrit pas l'historique du dépôt (31 décembre 2026).** Un
nom retiré du site reste dans les anciennes versions du fichier, que GitHub
garde en public. Décision du mainteneur : l'historique reste entier, et le
dépôt reste le même — en changer pour repartir sans historique manquerait de
transparence.

- *Pourquoi.* L'historique dit ce que le site a publié, à quelle date, et ce
  qu'il a corrigé ; le modifier après coup lui ôterait cette valeur. Une
  réécriture changerait l'identifiant de tous les commits suivants, sans
  garantir l'effacement : les références des PR fermées ne se réécrivent que
  par le support de GitHub, et les clones gardent tout.
- *Le fondement.* L'intérêt légitime (RGPD, article 6, paragraphe 1, point f)
  et la liberté d'information (article 17, paragraphe 3, point a). Pour les
  élus, le décret n° 2014-1479 du 9 décembre 2014 (relu à Légifrance le
  31 décembre 2026) donne au répertoire la finalité d'informer les citoyens
  (article 4), y range la date de naissance (article 5) et la rend
  communicable à toute personne, coordonnées exclues (article 8). La CNIL a
  jugé ces données « adéquates, pertinentes et non excessives »
  (délibération n° 2013-406 du 19 décembre 2013).
- *Ce que ce fondement ne règle pas.* La délibération est antérieure au RGPD et
  porte sur le fichier du ministère, où le droit d'opposition ne s'applique
  pas ; il s'applique ici. Chaque demande s'examine donc pour elle-même, et un
  refus se motive par écrit, avec la voie de la CNIL, dans le mois. Une donnée
  publiée par erreur, que sa source ne publiait pas, n'est pas couverte par
  cette décision.
- *Ce que le lecteur en sait.* `/signaler` et `/mentions` disaient que « le
  dépôt n'en garde que l'identifiant, jamais le nom » : c'est vrai de
  `retraits.yaml`, pas de l'historique. Les deux pages le disent maintenant.

### Les élus des départements, des régions et du Parlement (2 octobre 2026)

Le répertoire national des élus publie aussi les conseillers départementaux,
les conseillers régionaux, les députés et les sénateurs, pour la même raison
que les conseillers municipaux : rendre lisible qui exerce un mandat. Le
site les nomme sur la page du département — les conseillers départementaux
par canton, les sénateurs, les députés par circonscription — et sur celle de
la région, avec leur fonction et leur année de naissance ; ni le jour de
naissance, ni le sexe, ni la profession.

Leurs déclarations d'intérêts à la HATVP suivent la règle déjà écrite pour
les élus municipaux : statut et lien d'après la liste, rapprochés sur le nom,
le prénom et le département quand un seul élu de l'échelon les porte ;
contenu de la dernière déclaration publiée d'après le fichier XML, rapproché
sur le nom, le prénom et la date de naissance complète. Celles-là sont
publiées en nombre, contrairement à celles des communes élues en 2026. **Les
déclarations de patrimoine restent exclues à tous les échelons** : celles
des élus locaux ne sont jamais publiques, celles des parlementaires ne se
consultent qu'en préfecture et leur divulgation est punie.

Le site ne rattache pas encore ces élus à une commune : le découpage qu'il
lit ne donne ni le canton ni la circonscription, et une correspondance
devinée nommerait le mauvais élu. La page de la commune renvoie à celle du
département.

### Les exploitants des sites pollués et des installations classées (8 octobre 2026)

Écrit avant la première collecte, qui ne tourne que depuis l'hébergement
français : Géorisques et le service du BRGM refusent les machines de GitHub.

Deux registres de l'État, tenus pour l'information du public sur
l'environnement :

- **La carte des anciens sites industriels et activités de services
  (CASIAS)**, avec les pollutions connues (ex-BASOL) et les secteurs
  d'information sur les sols. Le BRGM la tient « pour conserver la mémoire
  d'anciens sites industriels et activités de service » et fournir des
  informations utiles à l'urbanisme et à la santé publique. Elle nomme
  l'exploitant de chaque site, y compris d'activités fermées depuis des
  décennies, souvent sans SIRET.
- **Les installations classées pour la protection de l'environnement**, avec
  leur régime, leur classement Seveso et la date de la dernière inspection.
  Géorisques nomme l'exploitant ; c'est presque toujours une société, parfois
  un éleveur ou un artisan en nom propre.

Ce qu'une personne peut en attendre : qu'une activité soumise au contrôle de
l'État, ou qui a pu polluer un terrain, soit connue de ceux qui y vivent ou
y achètent, sous le nom qu'elle exploitait — le registre le publie pour
cela. Un entrepreneur qui s'est opposé à la diffusion de son identité peut,
lui, attendre qu'on respecte ce choix.

Ce qui est retenu, pour chaque site ou installation : le code du registre et
le lien vers sa fiche, l'inventaire ou le régime, l'état d'activité, le
classement Seveso, les natures cochées (élevage, carrière, éolien,
industrie), la priorité nationale d'inspection, l'année de la dernière
inspection, l'activité. Ce qui ne l'est pas : l'adresse, les coordonnées,
les rubriques de la nomenclature, la description des pollutions — la fiche
d'origine les donne.

**Les pollutions instruites par l'administration (ex-BASOL)**, ajoutées le
3 décembre 2026 (`scripts/ssp-instructions-emettre.ts`) : les informations de
l'administration concernant une pollution suspectée ou avérée, que l'État
publie sur Géorisques pour informer le public et les acteurs locaux. Ce qui
est retenu : le code de l'instruction, le nom du site tel que publié, son état
(« En cours », « Clôturée ») et sa date de mise à jour, le lien vers la fiche.
Ce qui ne l'est pas : la description, un texte libre que rien ne garantit sans
nom de personne, l'adresse et les coordonnées. La couche ne donne pas de
SIRET : le statut de diffusion ne peut pas y être relu, et une opposition
s'inscrit par le code de l'instruction sous `sites` dans `retraits.yaml`. Le
nom publié est presque toujours celui d'un site (« Remblai uranifère »,
« Ancienne décharge ») plutôt que d'un exploitant.

**Les friches de Cartofriches (Cerema)**, ajoutées le 6 décembre 2026
(`scripts/friches-emettre.ts`) : **aucun nom n'est repris.** Le nom d'un site
y reprend une ancienne raison sociale de BASIAS (« Ent. … »), un titre de
dossier du Fonds friches (« friche : Maison … ») ou celui d'une étude, et il
contient parfois le nom d'une personne, sans SIRET qui permette de relire sa
diffusion. Le propriétaire, que la fiche détaillée donne en clair pour une
personne morale et masque pour une personne physique, n'est pas repris non
plus, ni les références cadastrales, qui permettraient de le retrouver, ni le
producteur de la fiche. Restent l'identifiant, le statut, le type, la source
et la surface de l'unité foncière, avec un lien vers la fiche du Cerema.

**Les zones d'activité de la BD TOPO (IGN)**, ajoutées le 7 décembre 2026
(`scripts/zones-activite-emettre.ts`) : le nom affiché est le toponyme que
l'IGN donne à la zone (« Za de Mornier »), un nom de lieu. Dans le périmètre,
les établissements de SIRENE et les friches de Cartofriches sont **comptés,
jamais nommés** : aucun SIRET, aucune raison sociale, aucun nom de site. Seuls
comptent les établissements dont SIRENE publie la position ; un
établissement en diffusion partielle, dont l'adresse est masquée, n'en a
pas. Ce n'est pas l'inventaire
des zones d'activité économique de l'article L. 318-8-2 du code de
l'urbanisme, ni son taux de vacance, calculé sur des données fiscales que la
loi ne rend pas publiques : la page le dit.

Le nom de l'exploitant est repris tel que le registre le publie, anciennes
entreprises comprises : c'est la trace historique que la CASIAS est faite
pour garder (décision du mainteneur, 8 octobre 2026). Deux exceptions :

- **un entrepreneur individuel en diffusion partielle** au répertoire
  SIRENE — il a exercé son droit d'opposition (article R123-232-1 du code de
  commerce) — n'est pas nommé, même quand le registre le nomme ; avec un
  SIRET diffusible, il est nommé sous le nom que publie SIRENE ;
- **une opposition inscrite dans `retraits.yaml`**, par SIREN ou, sans SIRET,
  par le code du site ou de l'installation, retire le nom à l'ingestion
  suivante.

Sans SIRET, rien ne permet de vérifier une opposition : le nom est repris
comme le registre le publie, et le retrait reste ouvert à tout moment.

Le site ne conclut rien : un site recensé à la CASIAS n'est pas un sol
pollué, et la page le dit à chaque fois ; une installation classée n'est
pas une infraction. Aucun rapprochement entre un exploitant et un élu ou un
marché n'est fait.

### Les coordonnées des acheteurs et les avis du BOAMP (8 octobre 2026)

Écrit avant la première collecte. Deux sources de plus pour les fichiers
nationaux des marchés, qu'aucune personne physique ne doit traverser :

- **L'annuaire de l'administration** (service-public.fr, Licence Ouverte)
  publie pour chaque mairie et chaque intercommunalité un téléphone, une
  adresse électronique et un site, pour que le public puisse les joindre.
  C'est l'usage qu'en fait le site : dire à qui écrire au sujet d'un marché.
  Est retenue la fiche de la mairie principale ou de l'intercommunalité, pas
  celle d'un service ni d'une mairie déléguée ; le nom d'un responsable, que
  certaines fiches portent (`affectation_personne`), n'est pas lu. Une petite
  commune publie parfois l'adresse de sa secrétaire — « prénom.nom@… » — :
  une adresse dont un morceau est un prénom connu des conseils municipaux,
  hors du nom de la collectivité, n'est pas reprise. Le filtre se trompe dans
  les deux sens : il écarte une adresse faite d'un prénom seul « @mairie-… »,
  qui est peut-être celle du secrétariat, et laisserait passer une initiale
  suivie d'un nom, qui ne contient pas de prénom entier. Le second cas se signale et se retire comme le reste.
- **Le BOAMP** (DILA, Licence Ouverte) publie les avis de marché pour que les
  entreprises y répondent. Il nomme souvent la personne à contacter, voire
  le maire en tant que représentant du pouvoir adjudicateur
  (`correspondantPRM`). Rien de cela n'est retenu : de chaque avis, le site
  garde l'identifiant, la date de parution, la date limite, l'objet, le code
  CPV, la nature du marché, le lien vers l'avis, et l'acheteur rattaché —
  une collectivité. Le rattachement dit sur quoi il repose (`par` : le SIRET
  publié dans l'avis, ou le nom dans le même département), et un nom qui
  désigne plusieurs acheteurs ne rattache rien.

### La situation des titulaires : procédures collectives et cessations (8 octobre 2026)

Écrit avant la première collecte, sur décision du mainteneur du même jour :
**les procédures collectives sont nommées, entrepreneurs individuels
compris**, sous le titulaire d'un marché. La règle du 1er octobre les
comptait sans les nommer ; elle est levée pour cet usage, parce qu'un
service qui suit les marchés publics doit être complet sur qui les tient.

- **Ce que le registre publie, et pourquoi.** Le BODACC publie les jugements
  des procédures collectives — sauvegarde, redressement, liquidation, plan,
  clôture — pour que les créanciers et les partenaires de l'entreprise le
  sachent. L'acheteur public est un partenaire : un titulaire en liquidation
  ne finira peut-être pas son marché, et le marché reviendra plus tôt. Ses
  concurrents sont dans la même attente légitime. SIRENE publie de même
  qu'une unité légale a cessé.
- **Ce qu'une personne peut en attendre.** L'entrepreneur individuel sait que
  le jugement est publié sous son nom, au BODACC, en accès libre ; il n'attend
  pas qu'un service qui le nomme déjà comme titulaire d'un marché taise la
  procédure. La DILA rappelle que la réutilisation reste soumise au RGPD :
  la finalité, la durée et le retrait ci-dessous en sont la réponse.
- **Ce qui est retenu.** Pour un SIREN déjà nommé comme titulaire d'un marché,
  et seulement pour lui : le dernier jugement publié au BODACC dans les
  **vingt-quatre derniers mois** (sa nature telle que le BODACC l'écrit, sa
  date, le lien vers l'annonce), et le fait que SIRENE dise l'unité légale
  cessée. Au-delà de vingt-quatre mois, plus rien. Les avis de dépôt (état des
  créances, état de collocation), qui ne disent rien de la marche de
  l'entreprise, ne sont pas retenus ; ni le complément du jugement, ni le
  mandataire, ni l'adresse.
- **Ce qui ne l'est pas.** Un entrepreneur en **diffusion partielle** au
  répertoire SIRENE n'est toujours pas nommé : c'est un droit d'opposition
  légal (article R123-232-1 du code de commerce), pas un choix du site. Les
  avis de rétablissement personnel, que la DILA n'ouvre pas, non plus.
- **Le site ne conclut rien.** Il écrit le jugement tel que publié, avec sa
  date et son lien ; jamais « en difficulté » ni « à risque ».
- **Le retrait.** Une opposition reçue par `/signaler` va dans `retraits.yaml`,
  par SIREN, et s'applique à l'ingestion suivante, comme pour les titulaires :
  le titulaire reste sous son SIREN seul, sans sa situation (26 décembre 2026).

### Les bénéficiaires des aides de la PAC (8 octobre 2026)

Écrit avant toute collecte, pour que le mainteneur tranche. Il a tranché le
8 octobre 2026 pour l'option 3 : voir « La décision », à la fin de cette
section, et `CLAUDE.md`.

**Le registre.** Chaque année, le ministère de l'Agriculture publie, par
le module de l'Agence de services et de paiement, la liste des
bénéficiaires du FEAGA (premier pilier : aides directes, marchés) et du
FEADER (second pilier : développement rural). C'est une obligation de
l'article 98 du règlement (UE) 2021/2116 : publication *a posteriori*,
chaque année, avec la commune où le bénéficiaire réside ou est enregistré
et le code postal, et les montants par mesure. Sa finalité est la
transparence de l'usage des fonds agricoles européens — la plus grosse
dépense de l'Union, et souvent la première aide publique d'une commune
rurale.

**Ce que le registre lui-même retient.** Le même article fixe deux limites,
vérifiées sur son texte le 8 octobre 2026 :

- le nom n'est pas publié quand le bénéficiaire a reçu **1 250 € ou moins**
  dans l'année ;
- l'information reste accessible **deux ans** à compter de sa première
  publication, et l'article 99 oblige à prévenir les bénéficiaires.

Ces limites viennent de l'arrêt *Volker und Markus Schecke et Eifert* de la
Cour de justice (grande chambre, 9 novembre 2010, affaires C-92/09 et
C-93/09), qui a invalidé en partie l'ancienne publication nominative des
personnes physiques, jugée disproportionnée.

**Ce qu'une personne peut en attendre.** Un exploitant en nom propre sait
que son nom, sa commune et ses aides sont publiés, pour deux ans. Il n'a
pas choisi d'être public au sens d'un candidat ou d'un élu : il a demandé
une aide. Republier au-delà de deux ans, ou rendre le nom trouvable depuis
la page de sa commune pour des années, dépasserait ce que le registre
annonce. Une société — GAEC, EARL, SCEA — porte souvent le nom de la
famille qui l'exploite.

**Trois options, de la plus prudente à la plus large.**

1. **Des totaux par commune, sans aucun nom** : nombre de bénéficiaires,
   montants FEAGA et FEADER, répartition par grandes mesures, sur la
   dernière année publiée. C'est un agrégat : il ne nomme personne et ne
   relève pas de la règle des noms. Une commune de moins de quelques
   bénéficiaires ne serait pas détaillée par mesure, pour qu'on ne puisse
   pas remonter à un exploitant.
2. **Les totaux, plus les bénéficiaires qui ne sont pas des personnes
   physiques** — collectivités, établissements publics, associations,
   sociétés —, sous leur dénomination, avec le lien vers le module de
   l'ASP, retirés après deux ans. À vérifier sur le fichier : qu'il
   distingue les personnes physiques, sinon la forme juridique dans la
   dénomination ne suffira pas à les écarter sans erreur.
3. **Tout ce que le ministère publie**, personnes physiques comprises au-delà
   de 1 250 €, retiré après deux ans, avec les oppositions de
   `retraits.yaml`.

**Recommandation.** L'option 1 d'abord : elle répond à la question qu'on
se pose sur une commune rurale — combien l'Europe y verse par l'agriculture
— sans exposer personne. L'option 2 se décide ensuite, fichier en main.
L'option 3 n'est pas recommandée : le site la rendrait plus durable et plus
trouvable que le registre ne l'annonce.

**La décision (8 octobre 2026) : l'option 3.** Le mainteneur retient tout ce
que le ministère publie, pour croiser le plus d'informations possible. La
recommandation ci-dessus reste écrite : c'est la trace de ce qui a été pesé.
La collecte suit ces conditions, qui reprennent celles de `CLAUDE.md` et
les limites du registre lui-même :

- **Ce qui est repris** : la dénomination telle que le fichier la publie,
  la commune, le code postal, le montant de chaque mesure FEAGA et FEADER,
  le total de l'exercice. Un bénéficiaire que le registre anonymise
  (1 250 € ou moins) reste anonyme : il est compté, jamais nommé.
- **Pas plus longtemps que le registre** : le site ne garde que les
  exercices encore en ligne au registre, deux ans à compter de leur
  première publication. Un exercice sorti du registre sort du site à
  l'ingestion suivante ; il ne reste que les totaux par commune.
- **Avec sa source** : l'exercice, la date de publication, et le lien vers
  le module de l'ASP, sous chaque bénéficiaire.
- **Sans conclure** : un montant est un fait publié, pas un jugement. Un
  recoupement avec d'autres données — un élu, un marché, une entreprise —
  dit sur quels champs il repose ; un rapprochement par le nom et la commune
  seuls n'est pas un constat (les homonymes sont fréquents dans une même
  commune rurale), et la page le dit.
- **Le retrait** : le fichier ne donne pas de SIREN, donc ni le statut de
  diffusion SIRENE ni une opposition par SIREN ne s'appliquent. Une
  opposition s'inscrit dans `retraits.yaml` par la commune et l'empreinte
  (HMAC, avec `ROUAGES_RETRAITS_SECRET`) de la dénomination, comme pour un
  conseiller sans fonction : le fichier public ne contient pas le nom.
  `/mentions` dit ce qui est collecté.

**Ce qui bloque encore.** Le fichier n'est pas joignable depuis
l'environnement de développement : la page du ministère coupe la connexion,
et le module de l'ASP renvoie à l'identification. Il faut l'adresse du
fichier national, relevée depuis une autre machine, pour écrire la collecte ;
la première ingestion dira si les machines de GitHub le joignent.

### Les recoupements (9 octobre 2026)

Le mainteneur veut le plus de recoupements possible, pour la transparence.
Un recoupement rapproche deux registres publics ; le site montre la
coïncidence, dit sur quel champ elle repose, et n'en conclut rien.

**Ceux qui reposent sur un identifiant, en place :**

- **Un titulaire de marché inscrit au répertoire des représentants
  d'intérêts** de la HATVP. Champ : le SIREN, que les données essentielles
  des marchés et le répertoire publient l'un et l'autre. Le titulaire porte
  la mention « inscrit au répertoire des représentants d'intérêts », avec
  le lien vers sa fiche ; une note sous les marchés dit que l'inscription
  signifie qu'il déclare chercher à influencer la décision publique,
  quelque part, et non qu'il l'a fait auprès de cet acheteur. Ce sont des
  personnes morales, ou des indépendants qui se sont inscrits eux-mêmes.
- **Un bénéficiaire de subvention qui est aussi titulaire d'un marché de
  la même collectivité.** Champ : le SIREN tiré du SIRET que la convention
  déclare (`idBeneficiaire`, schéma national des subventions), comparé aux
  titulaires des marchés publiés de cette collectivité. Les bénéficiaires
  nommés sont déjà des associations, jamais des personnes : la collecte
  écarte un intitulé qui nomme quelqu'un.

**Celui qui repose sur un nom — décision du 10 octobre 2026 :** le
mainteneur a validé la méthode proposée le 9 octobre ; elle est en place
(`src/modele/recoupements.ts`).

- **Un titulaire de marché qui porte le même nom qu'une société ou un
  organisme de la déclaration d'intérêts d'un élu** de la collectivité qui a
  passé le marché. La HATVP publie le nom, pas le SIREN : le rapprochement
  se fait par le nom plié (casse, accents, ponctuation, formes juridiques
  retirées), et seulement à l'identique. C'est un recoupement fragile —
  deux sociétés peuvent porter le même nom, une société change de nom, une
  filiale n'est pas sa maison mère, une déclaration peut dater d'avant ou
  d'après le marché — et il touche une personne nommée, l'élu. D'où :
  1. **seulement les marchés des collectivités où l'élu siège** : sa
     commune ; son intercommunalité quand le répertoire des élus lui donne
     un siège au conseil communautaire ; le département ou la région dont il
     est conseiller. Pas les parlementaires, qui ne siègent dans aucune ;
  2. **seulement les rubriques qui parlent de lui** : activités
     professionnelles et de conseil, organes dirigeants, participations
     financières. Ni l'employeur du conjoint, ni celui d'un collaborateur —
     ce sont d'autres personnes —, ni les fonctions bénévoles ;
  3. **affiché sous l'élu et sous le marché**, avec la phrase « même nom
     que l'organisme déclaré par … dans sa déclaration d'intérêts du … —
     rapprochement par le nom seul, que la HATVP ne double d'aucun numéro »,
     le lien vers la déclaration et celui vers la fiche du titulaire ;
  4. **rien de plus** — ni conflit d'intérêts, ni participation au vote : le
     site ne sait pas si l'élu a pris part à la décision, et le dit ;
  5. **un faux rapprochement signalé est retiré** au build suivant : la page
     nominative de l'élu et le SIREN du titulaire, sous `rapprochements`
     dans `retraits.yaml`. Un acheteur déclaré titulaire de son propre
     marché, erreur de saisie, n'est jamais rapproché.

  Au 10 octobre 2026, sur les données de la réingestion du 9 : 3
  rapprochements sur des marchés de communes, 7 d'intercommunalités, une
  trentaine de départements. La plupart sont des sociétés publiques locales,
  des syndicats ou des associations où l'élu siège au titre de sa
  collectivité, et des participations dans de grands groupes (ENGIE,
  Orange) : la mention le dit tel quel, sans les trier.

### Les ventes immobilières du jeu des prix (10 octobre 2026)

Décision du mainteneur du 10 octobre : le premier jeu de la section « Jeux »
fait deviner le prix d'une vraie vente, située à la commune et à l'année.
Jusque-là, le site ne publiait de DVF que des médianes et des quartiles par
commune. Le jeu publie des ventes une par une : c'est une autre exposition,
écrite ici avant la collecte.

**Ce que DVF permet.** Les conditions générales d'utilisation de la DGFiP
(octobre 2020, fondées sur les articles L. 112 A et R.* 112 A-1 à A-3 du
livre des procédures fiscales) posent quatre règles. La réutilisation sert
l'objectif de la loi, la transparence des marchés fonciers et immobiliers.
Elle ne peut avoir « ni pour objet ni pour effet » de réidentifier les
personnes, et ne doit pas aboutir à une identification plus poussée que celle
du jeu publié. Les informations ne sont pas indexées par les moteurs de
recherche, et leur consultation « doit résulter d'une démarche volontaire ».
Le RGPD s'applique : DVF contient des données personnelles, même sans nom.

**Ce que le jeu retient, et ce qu'il laisse.**

1. **Moins que DVF, jamais plus.** DVF publie l'adresse, la parcelle et la
   date de l'acte ; le jeu donne la commune, l'année, maison ou appartement,
   et des valeurs arrondies : le prix au millier d'euros, la surface
   habitable à 5 m², le terrain à 100 m² (au millier au-delà d'un hectare),
   le nombre de pièces. Aucun recoupement avec une autre source, aucun lien
   vers la parcelle ou la carte.
2. **Pas de commune où une vente serait seule.** Seulement les communes d'au
   moins dix ventes d'un logement sur les trois ans.
3. **Le marché, pas les cas particuliers.** Une vente hors du 1er et du
   9e décile du prix au m² de sa commune n'entre pas : une cession entre
   parents ou un bien d'exception ne dit rien du marché.
4. **Pas d'indexation.** Les fichiers vont dans `/territoires/jeux/`, fermé
   par `robots.txt` et servi avec l'en-tête `X-Robots-Tag: noindex`. La page
   du jeu porte `noindex` ; elle ne contient aucune vente : elles ne sont
   lues qu'au clic sur « Commencer », ce qui fait la démarche volontaire.
5. **Pas plus longtemps que la source.** Les trois dernières années
   publiées, réécrites à chaque ingestion : une vente sort du jeu quand elle
   sort de la fenêtre.
6. **Le retrait est possible.** Une demande reçue par `/signaler` retire la
   vente à la main ; `/mentions` dit ce que le jeu montre et d'où il vient.

7. **Le partage ne transporte aucune vente.** Le défi du jour (mêmes cinq
   ventes pour tout le monde sur un lieu donné) se partage par un texte, ou
   pour Instagram par une image qui dit la même chose : le
   lieu, une case de couleur par vente, le score, l'adresse du défi. Ni
   prix, ni surface, ni année : publié sur un réseau social, il ne fait
   pas sortir DVF de la page non indexée. Le score et le dernier lieu joué
   restent dans le navigateur (`localStorage`), jamais sur un serveur.

**Ce qui reste exclu** : l'adresse, la rue, la parcelle, le mois ou le jour,
les coordonnées, et toute vente d'un local professionnel, d'un terrain seul ou
de plusieurs logements à la fois.

### Les ventes rapprochées des DPE, pour le simulateur d'estimation (11 octobre 2026)

Décision du mainteneur du 11 octobre : mesurer l'effet de l'étiquette
énergétique sur le prix des maisons, d'abord sur l'Allier. DVF ne dit pas
l'étiquette du bien vendu ; la base des DPE de l'ADEME donne l'adresse de
chaque diagnostic. Le rapprochement des deux, vente par vente, est un
traitement nouveau, écrit ici avant la collecte.

Étendu à toute la France le même jour, après l'essai sur l'Allier : les DPE
des maisons de tous les départements (4,7 millions), l'effet mesuré région
par région. Rien d'autre ne change — mêmes champs, mêmes sorties.

**Ce qui est rapproché.** Une vente d'une maison et un DPE de maison de la
même commune, à moins de 30 m l'un de l'autre, établi dans les deux ans
avant la vente, pour une surface habitable à ±20 %. Rien d'autre que ces
champs n'est lu : ni nom, ni numéro de DPE conservé, ni adresse écrite.

**Ce qui en sort.** Seulement des coefficients agrégés : l'écart de prix de
chaque étiquette par rapport à D, mesuré par région sur des milliers de
ventes, et le gain de précision ; par commune, le multiplicateur moyen tiré
de la répartition des étiquettes, déjà publiée (`dep/XX-dpe.json`). Le rapprochement vit le temps du calcul, en mémoire ; il
n'est ni publié, ni écrit dans un fichier du dépôt. Les DPE téléchargés
restent dans `.cache/`, hors du dépôt, comme les fichiers de DVF.

**Pourquoi c'est tenable.** Les conditions d'utilisation de DVF interdisent
un traitement qui aboutirait à identifier davantage les personnes que le jeu
publié : un coefficient régional n'identifie personne, et rien n'est montré
vente par vente. La base des DPE est publiée par l'ADEME sous Licence
Ouverte 2.0, adresses comprises (« DPE Logements existants depuis juillet
2021 », 15,7 millions de diagnostics au 30 juin 2026) ; les notaires publient
chaque année une mesure de même nature, la « valeur verte ».

### Les opérateurs certifiés en agriculture biologique (27 novembre 2026)

Écrit avant la collecte. Le mainteneur a tranché le 27 novembre 2026 : les
opérateurs sont nommés, et un entrepreneur en diffusion partielle à SIRENE
apparaît sous son seul SIREN, pour qu'on sache qu'il existe sans le nommer.

**Le registre.** L'article 34, paragraphe 6, du règlement (UE) 2018/848
oblige chaque État membre à tenir à jour la liste des noms et adresses des
opérateurs ayant notifié leur activité biologique, et à la rendre publique
avec les informations de leurs certificats, « including by means of links to
a single internet website », dans le respect de la protection des données
personnelles (texte lu sur legislation.gov.uk le 27 novembre 2026, version
du 31 décembre 2020 ; le règlement d'exécution (UE) 2025/1470 précise la
publication de ces listes). En France, l'Agence Bio tient cette liste et la
publie sur data.gouv.fr (« Professionnels engagés en BIO », jeu
622f52bb6b1fe2b127f0ce64, Licence Ouverte 2.0, mise à jour quotidienne) :
SIRET, numéro bio, dénomination, code postal du siège, activités certifiées,
organisme certificateur, date d'engagement. Sa finalité est que
l'acheteur, le consommateur et l'administration puissent vérifier qu'un
opérateur est bien certifié.

**Ce qu'une personne peut en attendre.** Un opérateur qui se notifie sait
que la notification le fait figurer à l'annuaire officiel : le guide de la
notification de l'Agence Bio le dit (« figurer sur l'annuaire officiel des
opérateurs notifiés en agriculture biologique », et « L'opérateur bio y
figure tant qu'il reste engagé en agriculture biologique » ;
notification.agencebio.org/files/GUIDE-NOTIFICATION.pdf, lu le 27 novembre
2026). C'est une publicité qu'il
recherche le plus souvent — la certification se vend. Une exploitation en
nom propre porte le nom de son exploitant, et beaucoup de sociétés agricoles
(GAEC, EARL) celui de la famille.

**Ce qui est repris.**

- la dénomination telle que la liste la publie pour une personne morale ;
  pour un entrepreneur individuel, le nom que publie SIRENE, **seulement
  s'il y est diffusible** — le statut relu à l'INSEE à chaque ingestion,
  comme pour les entrepreneurs du BODACC ;
- un entrepreneur individuel en **diffusion partielle** apparaît sous son
  **SIREN seul**, avec ses activités certifiées et sa date d'engagement.
  L'INSEE masque alors « les nom, prénoms, pseudonyme, enseigne et nom
  commercial de l'entreprise et de l'établissement le cas échéant, ainsi que
  l'adresse exacte dans la commune ; les variables de géolocalisation sont
  également non-diffusées. Les autres informations concernant l'unité légale
  restent diffusées » (insee.fr/fr/information/7456564, lu le 27 novembre
  2026) : le SIREN et la commune en font partie, le site ne montre donc rien
  que l'INSEE ne diffuse. Le nom commercial que la liste de l'Agence Bio
  publie pour lui n'est pas repris. Un SIRET que SIRENE ne connaît pas suit
  la même règle : le refus est le cas par défaut ;
- la commune est celle de l'établissement à SIRENE ; à défaut, celle que
  désigne seul le code postal du siège ;
- les activités certifiées, l'organisme certificateur, la date
  d'engagement, et le lien vers la fiche de l'unité légale à l'annuaire des
  entreprises, qui montre les certificats bio.

**Ce qui n'est pas repris.** Ni le gérant, ni le téléphone, ni le courriel,
ni l'adresse que l'API de l'Agence Bio publie aussi : ils ne servent pas à
dire qu'un opérateur est certifié, et l'API ne déclare pas de licence. Ni les
opérateurs qui ont arrêté la certification.

**Sans conclure.** Le site dit qu'un opérateur figure sur la liste à la
date de la liste ; il ne dit rien de la qualité de ses produits. Un
opérateur absent n'est pas un opérateur « non bio » : la liste ne recense
que ceux qui se sont notifiés.

**Le retrait.** Une opposition s'inscrit par le SIREN sous `entreprises`
dans `retraits.yaml` ; l'opérateur est alors montré comme un entrepreneur en
diffusion partielle, sous son SIREN seul. `/mentions` dit ce qui est collecté.

**À valider par un avocat** : que la republication du nom d'un entrepreneur
individuel, hors du site unique que vise l'article 34, paragraphe 6, reste
dans la finalité du registre ; et que l'affichage du SIREN seul d'un
entrepreneur en diffusion partielle, que l'INSEE diffuse lui-même, ne
contrevient pas à son opposition.

### Les délibérations publiées en PDF par les communes (29 novembre 2026)

Écrit avant la collecte. Le mainteneur a fixé le cadre le 29 novembre 2026 :
une indexation qui range chaque délibération dans une catégorie, la résume et
donne le résultat du vote, **sans aucun nom de personne — ni élu, ni
particulier —**, filtrable sur la page de commune, chaque délibération
renvoyant à sa source complète.

**La source.** Depuis le 1er juillet 2022 (ordonnance n° 2021-1310 du 7
octobre 2021), la liste des délibérations examinées en séance est affichée en
mairie et mise en ligne sur le site de la commune, s'il existe, dans un délai
d'une semaine (article L2121-25 du code général des collectivités territoriales,
d'après la fiche de la DGCL sur collectivites-locales.gouv.fr, consultée le 29
novembre 2026 ; Légifrance n'est pas joignable d'ici). Beaucoup ne le font qu'en PDF, souvent
scanné : au Mayet-de-Montagne, les listes de délibérations de 2022 à 2026 et les
procès-verbaux sont des images sans texte (constaté le 29 novembre 2026). La
publication a pour finalité l'information des habitants ; l'information est
publique, mais pratiquement introuvable.

**Ce qui est fait.** Le programme (`scripts/deliberations-lues-emettre.ts`,
workflow « Lecture des délibérations ») lit les pages de délibérations et de
procès-verbaux déclarées pour chaque commune, et chacun de leurs PDF une fois. Deux lectures indépendantes : un
modèle de langue (Claude, par l'API d'Anthropic) et une reconnaissance de
caractères classique (Tesseract). Pour chaque délibération sont gardés :

- la séance (date) et le numéro de la délibération ;
- la famille d'actes, dans la nomenclature ACTES du contrôle de légalité (celle
  du bloc des délibérations en données ouvertes), et les compétences que le site
  explique, d'après les règles de `src/modele/themes-deliberations.ts` ;
- l'intitulé tel que la liste l'imprime, gardé si ses mots se retrouvent dans
  la lecture de Tesseract ;
- pour un procès-verbal, un **résumé** d'une phrase, neutre, sans nom de
  personne ; un nombre n'y reste que s'il figure dans la lecture de Tesseract, et
  la moitié au moins de ses mots doivent s'y retrouver ;
- pour une délibération qui porte sur une personne, ni intitulé ni résumé — sauf
  la **désignation d'élus** par le conseil (ses représentants dans un syndicat ou
  une régie, les membres de ses commissions, le maire et ses adjoints) : son
  intitulé est gardé, sans résumé, s'il ne nomme personne (décision du 2 janvier
  2027). Un agent, un habitant ou un référent désigné, une démission, l'élu
  chargé de signer le permis du maire restent sans intitulé ;
- le résultat du vote : unanimité, adoptée, rejetée, retirée, et les nombres de
  voix pour, contre et d'abstentions, contrôlés sur la lecture de Tesseract ;
  un nombre que le document n'imprime pas n'est pas montré (« 40 pour, 12 contre »,
  décision du 2 janvier 2027), et un décompte sans les voix pour est écarté ;
  quand la liste et le procès-verbal donnent des nombres différents, aucun n'est
  repris ;
- le lien vers le PDF et sa page, sur le site de la commune.

La lecture de Tesseract n'est jamais écrite : elle porte les noms des présents.
Elle sert aussi à les relever — après une civilité, dans les lignes de
présence — pour retirer un intitulé ou un résumé qui en porterait un, avec les
noms des élus que le répertoire national donne déjà.

Le résumé est un texte écrit par le modèle : la page le dit (« les résumés sont
automatiques : la délibération fait foi »), et le lien vers la source est
toujours à côté.

**Ce qui n'est pas repris.** Aucun nom : ni les élus présents, absents ou qui
votent contre, ni les particuliers que l'objet cite (« vente à M. … ») — ils
sont retirés du résumé, et une délibération sur le cas d'une personne est
comptée sous sa famille d'actes, sans intitulé ni résumé. Pas le contenu des
débats, ni qui a voté quoi.

**Le respect des sites.** Le fichier `robots.txt` de chaque site est lu et
suivi ; un site qui refuse les robots, ou les robots d'intelligence
artificielle, n'est pas lu — sauf une cible déclarée, depuis la décision du
17 décembre 2026 (section 13). La page de la commune le dit alors, renvoie à la
page de ses délibérations, et invite la commune à nous écrire pour lever le
blocage. Une seconde entre deux pages d'un même site.

**À valider par un avocat** : qu'un résumé sans nom et des décomptes de vote,
tirés d'actes que la commune publie elle-même, n'appellent pas d'autre
précaution au regard du règlement général sur la protection des données. Le
modèle reçoit le document entier, noms compris, comme tout lecteur ; l'espace
de travail de l'API est dédié à cette lecture.

### Les recueils des actes administratifs des préfectures (29 novembre 2026)

Écrit avant la collecte. Le mainteneur a lancé le pilote sur l'Allier le
29 novembre 2026.

**Le registre.** Chaque préfecture publie ses arrêtés et décisions dans un
recueil des actes administratifs, en fascicules PDF numérotés (« N°03-2026-230,
publié le 27 novembre 2026 »), sur son site (allier.gouv.fr, rubrique
« Recueil des actes administratifs (arrêtés) », lue le 29 novembre 2026). La
publication y rend les actes opposables : c'est leur finalité. Elle dit ce que
l'État décide sur chaque commune — un rassemblement interdit, l'usage de l'eau
limité, une installation autorisée, une enquête publique ouverte —, mais en
fascicules de quelques pages à plusieurs centaines, sans index par commune :
l'information est publique et introuvable.

**Ce qui est fait.** Un programme lit chaque fascicule, une fois : le texte des
pages, et l'image de celles qui n'ont pas de texte (des arrêtés signés,
scannés). Un modèle de langue (Claude, de la société Anthropic, appelé par
l'API) dresse la liste des actes : numéro, service, nature, objet, date,
communes concernées. Rien n'est publié sur sa seule lecture :

- le numéro de l'acte doit figurer dans le texte du fascicule ;
- l'objet n'est repris que s'il figure mot pour mot dans le texte ; sinon (un
  acte scanné), c'est le titre que le fascicule imprime en tête de l'acte ;
- une commune n'est rattachée que si son nom est celui d'une commune du
  département au code officiel géographique ; un rattachement lu sur l'image
  d'une page scannée le dit ;
- chaque acte renvoie au fascicule et à sa page.

**Ce qui n'est pas repris.** Les fascicules « nominatifs », que la préfecture
publie à part. Le site relaie un objet, une date et un lien, jamais le contenu
de l'acte.

**Les actes qui portent sur une personne** (nomination, agrément,
habilitation, autorisation individuelle, sanction) — décision du mainteneur du
29 novembre 2026, qui remplace la règle du même jour qui les comptait sans
objet : ils sont repris avec leur objet, **le nom retiré** (« portant agrément
de [nom retiré] en qualité de garde-pêche particulier »). L'information utile
au lecteur est l'acte — qu'un agrément a été donné, qu'une autorisation de taxi
a été accordée sur la commune —, pas l'identité de son bénéficiaire. Le nom se
retire en trois temps : les noms que le modèle relève dans l'objet, une
civilité et les mots à majuscule qui la suivent, un prénom courant suivi d'un
nom (`anonymiser`, `src/modele/civilites.ts`). S'il reste un nom que le filtre
des particuliers repère, l'objet n'est pas publié ; l'émission refait ce
contrôle avant d'écrire. Le lien mène au fascicule, où la préfecture a publié
l'acte en entier.

**À valider par un avocat** : un objet sans nom, rattaché à une commune et
daté, peut encore désigner quelqu'un dans un petit village (le seul
garde-pêche agréé, le seul taxi autorisé). La question est de savoir si
reprendre un acte que la préfecture publie elle-même, sans le nom, appelle une
autre précaution au regard du règlement général sur la protection des
données.

**Sans conclure.** La page dit que la préfecture a publié tel acte sur la
commune ; elle ne le qualifie pas.

**Le retrait.** Un acte mal rattaché ou mal lu se signale par `/signaler` ; il
est corrigé dans le cache du fascicule (`donnees/raa/`), versionné, à
l'ingestion suivante.

**Le coût et la trace.** La lecture tourne dans un workflow GitHub, avec un
plafond de dépense par passage ; chaque fascicule lu est gardé dans
`donnees/raa/<département>/`, avec le modèle et le coût, et n'est jamais relu.

### Les entreprises reconnues garantes de l'environnement (28 novembre 2026)

Écrit avant la collecte. Le mainteneur a tranché le 28 novembre 2026 : les
entreprises RGE sont nommées et comptées sur la page de commune, avec la même
règle de diffusion que les opérateurs bio.

**Le registre.** L'ADEME publie chaque jour la liste des entreprises qui
détiennent la mention « Reconnu garant de l'environnement » (data.gouv.fr,
« Liste des entreprises RGE », jeu 62bd63b70ff1edf452b83a6b ; données sur
data.ademe.fr, Licence Ouverte), avec leurs domaines de travaux. La fiche du
jeu le dit : la mention « est une mention indispensable pour que les clients
bénéficient des aides de l'État (MaPrimeRénov', aides ANAH, ECO-Prêt à Taux
Zéro, fiches CEE, Fonds chaleur de l'ADEME...) » (lu le 28 novembre 2026).
Les critères de qualification sont fixés par le décret n° 2014-812 du
16 juillet 2014 (JORFTEXT000029257515, relevé par recherche, Légifrance
refusant cet environnement), et la fiche du jeu renvoie à france-renov.gouv.fr
« pour plus d'informations sur les entreprises RGE ». La finalité du registre est exactement celle de la page : qu'un
habitant trouve une entreprise dont les travaux ouvrent droit aux aides.

**Ce qu'une entreprise peut en attendre.** Elle a demandé la mention pour
être trouvée par des clients ; la liste de l'ADEME publie déjà, avec son nom,
son adresse, son téléphone, son courriel et son site.

**Ce qui est repris.** Pour chaque entreprise : son nom — la dénomination
publiée pour une personne morale, le nom SIRENE d'un entrepreneur individuel
diffusible, le **SIREN seul** pour un entrepreneur en diffusion partielle,
un SIRET inconnu de SIRENE ou une opposition, comme pour les opérateurs bio —,
ses domaines de travaux, ses qualifications et leur organisme, la date de fin
de chaque qualification, si elle travaille pour les particuliers, le lien vers
l'attestation de qualification publiée par l'organisme, et le lien vers la
fiche de l'annuaire des entreprises. La commune est celle de l'adresse que
donne la liste, placée par ses coordonnées.

**Ce qui ne l'est pas.** Ni l'adresse, ni le téléphone, ni le courriel : le
lien vers l'attestation et vers l'annuaire suffit à joindre l'entreprise, et
un entrepreneur travaille souvent à son domicile.

**Sans conclure.** La page dit qu'une entreprise détient la mention à la date
de la liste, rien de la qualité de ses travaux.

**Le retrait.** Par le SIREN, sous `entreprises` dans `retraits.yaml` :
l'entreprise est alors montrée par son seul SIREN.

**À valider par un avocat** : la republication du nom d'un entrepreneur
individuel hors de l'annuaire de France Rénov'.

### Les contrôles sanitaires d'Alim'confiance (7 décembre 2026)

Écrit avant la collecte. Le mainteneur a tranché le 7 décembre 2026 : les
établissements alimentaires contrôlés sont nommés sur la page de commune, avec
la règle de diffusion des opérateurs bio et des entreprises RGE, et le fichier
se lit malgré le robots.txt du portail qui le sert.

**Le registre.** Le ministère de l'Agriculture publie les résultats des
contrôles sanitaires officiels des établissements de la chaîne alimentaire
(data.gouv.fr, « Résultats des contrôles officiels sanitaires : dispositif
d'information Alim'confiance », jeu 5593aab9c751df35d8a453ba, Licence Ouverte ;
données sur dgal.opendatasoft.com, mises à jour chaque semaine). La
publication est prévue par les articles D. 231-3-8 à D. 231-3-12 du code rural
et de la pêche maritime, créés par le décret n° 2016-1750 du 15 décembre 2016
(JORFTEXT000033623846), en vigueur au 7 décembre 2026 d'après Légifrance
(D. 231-3-8 modifié par le décret n° 2021-1858 du 28 décembre 2021) :

- D. 231-3-9 : sont rendus publics le nom de l'établissement, son adresse, la
  date du dernier contrôle et la mention du niveau d'hygiène, attribuée à
  l'exploitant identifié par son SIRET ;
- D. 231-3-10 : ces données restent disponibles **un an** à compter du
  contrôle ;
- D. 231-3-11 : quatre niveaux — très satisfaisant, satisfaisant, à
  améliorer, à corriger de manière urgente — et, avant que l'un des trois
  derniers soit attribué, l'exploitant dispose de quinze jours pour faire
  valoir ses observations sur la mention et sur sa publication.

La base légale du décret est l'article L. 231-1 du même code, modifié par
l'article 45 de la loi n° 2014-1170 du 13 octobre 2014 ; son texte en vigueur
n'a pas pu être relu (Légifrance refuse cet environnement). La finalité du
registre est celle de la page : qu'un habitant sache comment l'hygiène d'un
établissement a été jugée à son dernier contrôle.

**Ce qu'un exploitant peut en attendre.** La publication est une obligation
réglementaire qu'il connaît, sur laquelle il a pu présenter ses observations ;
le site officiel publie déjà le nom et l'adresse.

**Ce qui est repris.** Pour chaque établissement contrôlé depuis moins d'un
an : son nom, son activité, la date du contrôle et le niveau, avec le lien
vers la fiche de l'annuaire des entreprises. Le nom est le libellé
qu'Alim'confiance publie quand l'exploitant est une personne morale ou un
entrepreneur individuel diffusible au répertoire SIRENE — c'est le plus
souvent l'enseigne, que SIRENE diffuse aussi, et plus utile qu'un nom de
personne pour reconnaître un commerce (choix confirmé par le mainteneur le
7 décembre 2026 : c'est le nom que les gens connaissent) — ; le **SIREN seul** pour un
entrepreneur en diffusion partielle, un SIREN inconnu de SIRENE ou une
opposition. La commune est celle que le fichier donne à l'établissement.

**Ce qui ne l'est pas.** Ni l'adresse, ni les suites administratives
(avertissement, mise en demeure, fermeture) que le fichier contient mais que
le décret ne fait pas publier, ni le numéro d'inspection. Un contrôle de plus
d'un an n'est pas repris, et il est aussi retiré au build si l'ingestion date.

**Sans conclure.** La page dit que le niveau décrit l'état constaté le jour du
contrôle, qu'un établissement a pu corriger depuis, et que tous ne sont pas
contrôlés chaque année.

**Le téléchargement.** Le robots.txt de dgal.opendatasoft.com refuse aux
robots les chemins `/api/` et `/explore/dataset/*/download`. Le fichier est
pourtant la ressource principale que le producteur déclare sur data.gouv.fr
pour qu'on le réutilise. La collecte ne parcourt aucune page : elle télécharge
ce seul fichier, une fois par ingestion. Décision du mainteneur ; la règle
générale est depuis celle de la section 13 (17 décembre 2026).

**Le retrait.** Par le SIREN, sous `entreprises` dans `retraits.yaml` :
l'établissement est alors montré par son seul SIREN.

**À valider par un avocat** : la republication des résultats hors du site
officiel, sous le nom d'un entrepreneur individuel, et l'usage d'un chemin que
le robots.txt refuse aux robots.

### Les noms qui rendent hommage (28 novembre 2026)

**Décision du mainteneur.** Le nom d'un lieu culturel, d'un équipement
sportif, d'un objet protégé ou d'une association est montré tel que son
registre le publie, même s'il porte le nom de quelqu'un. Le stade, la
médiathèque, le gymnase nommés d'après une personne lui rendent presque
toujours hommage, souvent après sa mort ; un objet protégé nomme une figure
historique (« portrait de M. … ») ; une association porte un nom de personne
morale. Les écarter privait le lecteur d'une information publique, utile pour
s'orienter, sans protéger personne.

**Ce qui changeait jusque-là.** Les lieux culturels (base Basilic) et les
équipements sportifs (Data ES) perdaient leur nom quand il ressemblait à un
nom de personne sans dire ce qu'est le lieu ; les objets protégés (Palissy)
et les associations (répertoire national) dont le titre portait une civilité
n'étaient pas repris du tout.

**Ce qui reste écarté.**

- le domicile d'un particulier : un point lecture « chez Mme … » ou un
  « domicile de … » dans la base des lieux culturels, un « domicile » dans
  le recensement sportif. Ce n'est pas un lieu public ; le lieu est montré
  par son type, sans nom ;
- les particuliers cités dans l'objet d'une délibération (règle de
  `CLAUDE.md`), dans l'intitulé d'un projet subventionné par l'État
  (« acquisition de la maison de M. … ») et parmi les bénéficiaires des
  subventions : ce sont des personnes vivantes, nommées pour une transaction
  ou une aide, pas pour un hommage.

## 4. Risques juridiques directs

- **Diffamation** (famille D) : traitée par la règle « pas de personnes » dans
  le graphe, et, dans les données, par celle des noms : un nom ne vient que
  d'un registre public, avec sa source, sans qualificatif ni conclusion.
- **Droit d'auteur** : ne pas recopier service-public.fr ou Wikipédia — citer,
  lier, reformuler. Vérifier la licence de chaque jeu de données réutilisé
  (Licence Ouverte, ODbL : obligations de partage à l'identique différentes).
- **RGPD (phase 4)** : les délibérations de conseils municipaux sont publiques,
  mais contiennent des noms de personnes physiques. Republier et **indexer**
  n'est pas neutre au regard du droit à l'effacement et du référencement. Le
  cadrage de la recherche est à la section 8.

## 5. L'assistance à la lecture du PLU

C'est la fonctionnalité la plus demandée et la plus dangereuse. Un modèle qui
répond « votre terrain est constructible » alors qu'il ne l'est pas cause un
préjudice réel.

**Garde-fous** : l'outil **retrouve et cite**, il ne **conclut jamais**.
Réponse attendue : « voici l'article du règlement applicable à votre zone, son
texte intégral, et le lien vers le document opposable ». Toute réponse non
étayée par une citation littérale est refusée par le système. Avertissement
permanent. Aucune réponse à une question de faisabilité.

## 6. Soutenabilité

Un projet bénévole d'explication institutionnelle meurt généralement par la
maintenance, pas par le lancement.

**Garde-fous** : rester statique et sans compte utilisateur le plus longtemps
possible (coût d'exploitation ≈ 0) ; automatiser la détection de péremption
plutôt que de compter sur la vigilance ; concevoir la contribution externe dès
la phase 2 ; se donner un critère d'arrêt explicite par phase.

## 7. Concurrence de l'existant

Risque de produire un doublon moins bon de vie-publique.fr.

**Garde-fous** : l'entité `levier` et la vue V4 (« où puis-je agir ») ; l'échelon
local ; le format graphique. Si une fiche n'apporte rien de plus que la page
service-public correspondante, ne pas la publier — la lier.

## 8. La recherche dans les délibérations (cadrage du 16 octobre 2026)

La phase 4 annonce une « recherche dans les délibérations ». Ce cadrage est
écrit avant toute ligne de code, comme le demande la feuille de route.

### Ce qui existe, et pourquoi c'était acceptable

Le site relaie déjà l'objet, la date et le lien de 586 022 délibérations de
1 400 collectivités, sur la page de chaque commune, sans en reprendre le
document. Lier n'est ni republier ni indexer : le document reste chez la
collectivité qui l'a publié, sous sa responsabilité. Les délibérations dont
l'objet nomme un particulier sont écartées à la collecte — par une civilité,
et depuis le 16 octobre 2026 par un prénom courant suivi d'un nom
(`src/modele/civilites.ts`).

### Ce qu'une recherche change : la trouvabilité

Un nom qui échappe au filtre, sur la page d'une commune, ne se lit que si
l'on ouvre cette page. Dans une recherche nationale, il devient une
requête : on cherche une personne et l'on obtient tout ce que 1 400
collectivités ont délibéré à son sujet. C'est le rapprochement que la règle
du site refuse de faire de lui-même. Le risque n'est pas théorique : la
mesure du 16 octobre a trouvé une vingtaine de particuliers publiés malgré
le filtre des civilités (`docs/05-roadmap.md`). Un filtre par motifs
laissera toujours passer un nom sans prénom courant (« vente Dupont »).

### Trois niveaux, du moins au plus risqué

1. **Chercher dans les intitulés déjà publiés**, par mot, en filtrant par
   territoire, par période et par famille de la nomenclature des actes.
   Aucune donnée nouvelle. Acceptable sous les garde-fous ci-dessous.
2. **Ranger les intitulés par compétence du graphe** — l'eau, la voirie,
   l'urbanisme —, par règles écrites et publiées, pas par un modèle qui
   jugerait. Acceptable : c'est le niveau 1 avec un index de plus, et il
   relie l'acte à la fiche qui l'explique.
3. **Chercher dans le texte des documents** (les PDF). **Refusé en l'état.**
   Ce serait republier et indexer le contenu, noms compris : le principe
   posé par la loi pour une République numérique (article L312-1-2 du code
   des relations entre le public et l'administration) subordonne la mise en
   ligne d'un document comportant des données personnelles à un traitement
   qui empêche d'identifier les personnes, sauf disposition législative
   contraire, accord des intéressés ou catégorie fixée par décret après avis
   de la CNIL. Le texte en vigueur est à relire sur Légifrance, et la
   question de savoir si l'obligation de publier les actes (ordonnance
   n° 2021-1310) couvre une republication par un tiers est à soumettre à un
   juriste. Une occultation automatique n'est pas fiable : un nom sans
   civilité, une adresse, une référence cadastrale suffisent à identifier.

### Les garde-fous des niveaux 1 et 2

- **L'index ne lit que des intitulés déjà publiés**, après les deux filtres
  de la collecte. Rien n'est ajouté pour la recherche.
- **Un mot n'entre dans l'index que s'il figure dans les intitulés d'au
  moins trois collectivités.** Un nom de famille, un lieu-dit, un nom
  d'entreprise locale ne se cherchent pas ; « cantine », « assainissement »
  ou « PLU » si. Mesuré sur les intitulés publiés : 71 % des mots distincts
  sont exclus, et 45 % des intitulés ont au moins un mot qui ne se cherche
  pas — ils restent trouvables par leurs autres mots. Le seuil est un
  paramètre à remesurer sur les 586 022 intitulés, pas sur l'échantillon.
- **Les références cadastrales ne s'indexent pas** (« parcelle AC 0151 ») :
  le cadastre les relie à un propriétaire. 68 intitulés publiés en portent.
- **La recherche tourne dans le navigateur**, sur un index statique ; aucune
  page de résultats n'est produite pour les moteurs, et la page de recherche
  porte `noindex`. Le site ne garde aucune requête.
- **Les résultats sont rangés par date**, jamais par une « importance », et
  aucun total n'est présenté comme une comparaison entre collectivités : une
  collectivité absente ne délibère pas moins, elle ne verse pas ses actes en
  données ouvertes. Chaque page de résultats le dit.
- **Le retrait** : un intitulé signalé par `/signaler` s'inscrit dans
  `retraits.yaml` par la collectivité et l'empreinte de l'intitulé ;
  l'ingestion suivante l'écarte de la page et de l'index.
- **Un contrôle en CI** tient des cas aux noms inventés
  (`npm run verifier-particuliers`), comme pour les autres filtres.

### Avant d'écrire le code — fait le 16 octobre 2026

- Le seuil, remesuré sur l'année 2025 de Mégalis (73 084 intitulés retenus,
  1 064 écartés par le filtre des particuliers, 1 832 collectivités) : à
  trois collectivités, 31 % des mots restent cherchables, 26 % des intitulés
  ont un mot qui ne se cherche pas, 692 sont introuvables. Ce qui passe de
  justesse est surtout des noms de lieux (Kervignac, Loctudy) et des mots
  courants, mais aussi des prénoms (Yann, Brigitte, Sébastien) : **l'index
  écarte en plus les prénoms du dictionnaire** (`estUnPrenomCourant`).
- La taille : les adresses des actes pèsent plus que tout le reste (16,8 Mo
  par an avec elles, 6,9 Mo sans). L'index couvre donc **vingt-quatre mois**,
  par morceaux de deux mille intitulés que le navigateur ne charge qu'à
  l'affichage — 8,7 Mo pour une année d'Ille-et-Vilaine.
- Le niveau 3 attend un avis juridique écrit. Sans lui, il ne se fait pas.

Le niveau 1 est en place (`/deliberations`, `src/client/recherche-deliberations.ts`,
`ecrireRechercheDeliberations`) : par département, par mot, famille d'actes
et année ; la page porte `noindex`, ne garde rien de ce qu'on cherche, dit
qu'un mot absent n'est pas cherchable et pourquoi, et rappelle que la
couverture se compare mal. L'index se construit à l'ingestion.

Le niveau 2 aussi (`src/modele/themes-deliberations.ts`) : soixante et onze
règles, une par compétence du réseau, rangent un intitulé sous une fiche
quand il contient l'un des termes de la règle et aucun de ses termes
d'exclusion. Les règles sont publiées en entier sur la page de recherche,
chaque résultat dit sous quelles fiches elles le rangent, et une compétence
choisie restreint la recherche. Rien n'est ajouté aux intitulés : l'index
par compétence (`t.json`) ne contient que des rangs. Relues sur un
échantillon de chaque compétence parmi les 124 081 intitulés de 2025 de
Mégalis, elles en rangent 36 % ; les faux positifs trouvés à la relecture
(« concert* » qui prenait « concertation », « PPR » une période de
reclassement, « CADA » un centre de demandeurs d'asile, « APA » l'activité
physique adaptée, « chaussée » un nom de commune) sont corrigés et tenus
par `npm run verifier-themes`, en CI. Le personnel, les subventions aux
associations et la commande publique n'ont pas de fiche : ils ne sont rangés
nulle part, et la page le dit.

La même relecture a trouvé un agent nommé par une délégation, avec un
prénom trop rare pour le dictionnaire (« arrêté donnant délégation de
signature à … ») : le filtre des particuliers écarte désormais une
délégation ou un arrêté qui finit sur un prénom et un nom, sauf un nom de
collectivité. Sur les intitulés de 2025, il n'a pris que ces deux-là.


## 9. Dire quelle autorisation demander (cadrage du 16 octobre 2026)

La « recherche de la procédure applicable » de la phase 4 : à quelqu'un qui
veut poser un abri de jardin, agrandir sa maison, creuser une piscine,
monter une véranda ou une clôture, dire s'il lui faut une déclaration
préalable, un permis de construire, l'architecte, ou rien.

### Ce qui peut mal tourner

- **Une réponse trop légère** — « aucune formalité » quand il fallait une
  déclaration — expose la personne à un délit (construire sans autorisation,
  article L480-4 du code de l'urbanisme) et à une démolition. C'est l'erreur
  qui compte ; une réponse trop lourde coûte un dossier de trop.
- **Le droit change** : le décret n° 2026-117 du 20 février 2026 a dispensé
  certaines pompes à chaleur et relevé des seuils pour le solaire en
  toiture ; une fiche de service-public.fr peut avoir quelques mois de
  retard sur le texte.
- **Le terrain décide** : la zone urbaine d'un PLU ou non, un secteur
  protégé (abords d'un monument historique, site patrimonial remarquable,
  site classé, cœur de parc national), une commune qui soumet les clôtures
  à déclaration. Le site ne le sait pas à la parcelle.
- **L'existant fait mieux** : l'État publie l'assistance aux demandes
  d'autorisation d'urbanisme, et service-public.fr une fiche par type de
  travaux. Refaire leur travail, c'est risquer de se tromper là où ils ont
  raison (section 7).

### Ce qui est acceptable

Un **orienteur**, pas un simulateur qui conclut :

1. **Des cas courants seulement** — construction indépendante (abri,
   garage), extension ou surélévation, véranda, piscine, clôture ou mur,
   changement de destination —, avec les seuils tels que service-public.fr
   les présente dans ses fiches, chaque fiche citée avec **sa date de
   vérification** et les articles du code qu'elle donne. Rien au-delà : ni
   les lotissements, ni les démolitions, ni l'agricole, ni les
   installations techniques.
2. **Le doute penche vers la formalité** : sans réponse sur la zone ou le
   secteur protégé, l'outil prend le cas le plus exigeant et le dit.
3. **Jamais « vous pouvez »** : la réponse est « d'après les règles
   générales, ce projet relève de… », suivie de ce qui peut la changer
   (PLU, secteur protégé, délibération de la commune) et de la mairie à
   qui demander — son service urbanisme, d'après l'annuaire de
   l'administration. Un certificat d'urbanisme reste la seule réponse
   opposable.
4. **Ce que le site sait de la commune**, montré sans conclure : s'il y a
   un PLU et des zones urbaines (Géoportail de l'urbanisme), des monuments
   historiques (leurs abords sont des secteurs protégés), un site
   patrimonial remarquable, un parc national — comme indices à vérifier.
5. **Rien n'est gardé** : le calcul se fait dans le navigateur.
6. **Relecture avant publication** : la section 2 le demande pour les
   procédures à enjeu. La page se construit, mais elle reste hors des
   moteurs et du menu tant qu'un praticien — instructeur, juriste,
   architecte — n'a pas relu les cas ; la décision de l'ouvrir revient au
   mainteneur.

### Ce qui est refusé

Répondre sur la constructibilité d'un terrain (section 5), interpréter un
règlement de PLU, ou dire qu'une autorisation sera accordée.

## 10. La lecture assistée du PLU (cadrage du 18 octobre 2026)

La section 5 pose la règle : l'outil **retrouve et cite**, il ne conclut
jamais, et rien ne répond à une question de faisabilité. Cette section dit
ce que la règle permet de construire, ce qu'on a mesuré avant, et ce qui
reste refusé. Rien n'est codé avant l'accord du mainteneur.

### Ce qui existe, et ce qui manque

La page de commune montre déjà, à la demande, le zonage du PLU ou du PLUi
tel que le Géoportail de l'urbanisme le publie à l'instant, chaque zone avec
son libellé et un lien vers la page du règlement qui la décrit
(`src/client/zonage-plu.ts`). Elle dit aussi quel document s'applique, et le
dernier dépôt de la collectivité quand l'enquête annuelle ne l'a pas vu
(`scripts/plu-emettre.ts`).

Ce qui manque à un habitant, c'est **sa parcelle** : quelles zones, quelles
prescriptions, quelles informations et quelles servitudes la touchent, et
quelles pages lire. Le Géoportail de l'urbanisme le permet déjà, en cliquant
sur sa carte, pour qui sait s'y retrouver. L'apport possible tient en quatre
choses : partir d'une adresse ou d'une parcelle cadastrale plutôt que d'une
carte ; tout réunir en une liste ; traduire les codes du standard CNIG
(type de zone, de prescription, d'information, de servitude) en mots ; et
relier au reste du site — l'orienteur des autorisations, le permis de
construire, la mairie. Si un prototype n'apporte pas cela, on lie le
Géoportail et on s'arrête là (section 7).

### Ce qu'on a mesuré (18 octobre 2026)

Sur le service WFS de la Géoplateforme (`data.geopf.fr/wfs`), au
Mayet-de-Montagne, dans le PLUi de la Montagne bourbonnaise :

- **Le filtre du service est lâche.** Une requête par petit rectangle rend
  les entités dont l'*enveloppe* le touche, pas celles qui le couvrent. En
  un point : trois ou quatre zones rendues (UA, UB, N, A), une seule le
  contient ; deux prescriptions surfaciques rendues, une le contient ; sept
  assiettes de servitudes rendues — dont l'emprise ferroviaire de tout le
  Puy-de-Dôme —, aucune ne le contient. **Le test d'appartenance doit être
  refait sur la géométrie**, sans quoi l'outil afficherait des règles qui ne
  s'appliquent pas.
- **Le règlement ne se lit pas seul.** La page de la zone UA renvoie au
  rapport de présentation, aux orientations d'aménagement (« pièce n° 3 »)
  et à un lexique (les astérisques). Au même point s'appliquent aussi des
  prescriptions graphiques (sismicité) et des informations (droit de
  préemption urbain, exposition au plomb, retrait-gonflement des argiles,
  réglementation des boisements), chacune publiée dans sa couche.
- **Le texte extrait trahit le document.** La page 27 du règlement se lit
  (pypdf, 1 991 caractères), mais le tableau des destinations — interdit,
  autorisé, autorisé sous conditions — perd ses coches : il ne reste que les
  intitulés de colonnes. Des mots se coupent (« Aménagem ent », « Saint
  -Clément »). **Un texte extrait ne peut pas servir de citation.**
- **Le document bouge.** L'identifiant du PLUi est passé de
  `200071363_PLUi_20260108_A` (mesure du 23 septembre) à
  `200071363_PLUi_20260911_A`, avec un nouveau fichier de règlement. Une
  page de règlement gardée par le site serait déjà fausse : tout se lit au
  moment de la demande.

### Ce qui peut encore mal tourner

- **Le Géoportail n'est pas toujours le document qui s'applique.** Depuis
  le 1er janvier 2023, la publication sur le Géoportail conditionne le
  caractère exécutoire d'un PLU (article L153-23 du code de l'urbanisme,
  réécrit par l'ordonnance n° 2021-1310 du 7 octobre 2021, d'après la fiche
  de la DGCL — à confirmer contre le texte par le relecteur). Mais en cas
  de difficulté technique, une collectivité peut publier autrement et
  verser au Géoportail dans les six mois ; une carte communale n'en dépend
  pas ; et un document antérieur peut n'y être qu'en partie. Le document
  tenu en mairie fait foi, et la page le dit.
- **Une limite de zone n'est pas une limite de parcelle.** Le zonage et le
  cadastre sont dessinés séparément ; une parcelle peut chevaucher deux
  zones, ou en sembler la voisine. L'outil part donc de la parcelle entière,
  dit toutes les zones qu'elle touche, et signale une zone qui n'en couvre
  qu'une bande étroite plutôt que de la taire.
- **Une absence ne prouve rien.** Les servitudes d'utilité publique ne sont
  pas toutes numérisées ; une commune au règlement national d'urbanisme n'a
  pas de règlement de zone ; un plan de sauvegarde remplace le PLU sur son
  périmètre. L'outil dit ce que le Géoportail publie, jamais « aucune
  contrainte ».
- **L'adresse est approximative.** Le géocodage peut tomber à la rue ou à
  la commune (au Mayet-de-Montagne, la recherche « mairie » rend le centre
  de la commune, pas la mairie). L'outil montre la précision obtenue et fait
  choisir la parcelle sur la carte.
- **L'adresse est une donnée personnelle.** Elle part au service de
  géocodage et au service WFS de l'IGN, qui voient l'adresse IP ; rien n'est
  gardé par le site, et `/mentions` le dit, comme pour le zonage.

### Ce qui est acceptable

**Niveau 1 — ce qui touche ma parcelle.** Depuis une adresse ou une
parcelle cadastrale, la liste des zones, prescriptions, informations et
servitudes dont la géométrie touche la parcelle, chacune avec :

1. son libellé tel que publié, sans reformulation ;
2. son type en clair, d'après le standard CNIG, cité ;
3. le lien vers la pièce qui la décrit — la page du règlement, l'annexe —
   sur les annexes de la Géoplateforme ;
4. le document, son état et sa date, comme le Géoportail les donne.

Le calcul se fait dans le navigateur ; rien n'est stocké. Chaque réponse se
termine sur la mairie, l'orienteur des autorisations et le certificat
d'urbanisme, seule réponse qui engage l'administration.

**Niveau 2 — la page elle-même.** Afficher la page du règlement *telle
qu'elle est*, rendue depuis le PDF (sans en extraire le texte), avec un
rappel des autres pièces à lire : dispositions générales, lexique,
orientations d'aménagement. C'est la « citation littérale » de la section
5 : le document, pas une copie.

### Ce qui est refusé

- Répondre à une question — « puis-je construire une piscine ? », « quelle
  hauteur maximale ? » — ou dire qu'un terrain est constructible
  (section 5).
- Résumer un règlement, en extraire une règle chiffrée, ou le faire lire par
  un modèle de langue : le tableau des destinations perd ses coches à la
  première extraction, et une règle a ses exceptions ailleurs dans le
  document.
- Garder une copie du zonage, du règlement ou de ses numéros de page.

### Avant d'écrire le code

1. L'accord du mainteneur sur ce cadrage.
2. Un prototype sur le Mayet-de-Montagne, quelques parcelles choisies avec
   le mainteneur — dans le bourg, en limite de zone, en zone agricole —,
   comparé à ce que montre le Géoportail.
3. La même porte que l'orienteur : la page reste hors du menu et des
   moteurs tant qu'un praticien n'a pas relu ses réponses, sur une fiche de
   relecture tirée des cas.

### Où on en est (19 octobre 2026)

Le cadrage validé, le niveau 1 est codé et reste fermé :
`/simulateurs/ma-parcelle`, hors du menu et des moteurs (`PUBLIE` dans
`src/modele/parcelle-plu.ts`). Ce qui a été tranché en l'écrivant :

- **Le test d'appartenance** se fait dans le navigateur sur la géométrie de
  chaque entité rendue. Une zone touche la parcelle entière, une partie, ou
  seulement une bande : moins du dixième de la surface, et rien à plus de
  trois mètres de la limite. Une ligne ou un point compte s'il passe sur la
  parcelle, ou à moins d'un mètre de sa limite, et la page le dit. Les cas
  sont fixés sans réseau par `npm run verifier-parcelle`.
- **Les types en clair** viennent du standard CNIG PLU v2024-01, mot pour
  mot (`src/modele/cnig.ts`). Le libellé d'une catégorie de servitude n'est
  pas écrit dans le dépôt : il vient de l'API du Géoportail, avec la fiche de
  la catégorie, au moment de la demande, comme l'état du document.
- **Aucun chiffre calculé n'est affiché** : ni part de la parcelle en
  pourcentage, ni distance. La contenance est celle du cadastre.
- Le service WFS sait filtrer sur l'intersection (`CQL_FILTER=INTERSECTS`),
  mais la parcelle entière ne tient pas dans une adresse : on garde le
  rectangle et le test dans le navigateur.

La fiche de relecture, `docs/11-relecture-parcelle.md`, est tirée de quatre
parcelles du Mayet-de-Montagne, proposées le 19 octobre et retenues par le
mainteneur le 22 octobre 2026 : le bourg (AC 62), une limite entre zone
urbaine et zone agricole (AC 184), la zone agricole (AE 14), et une parcelle
que la zone urbaine voisine ne touche qu'au bord (AE 1). Reste la relecture
par un praticien de l'urbanisme.

**Le niveau 2 (22 octobre 2026).** Sous chaque zone dont le document donne
la page, un bouton « Voir la page ici » dessine la page du règlement dans
la page, en image, avec pdf.js (`src/client/page-reglement.ts`) : pas de
couche de texte, pas d'extraction, un lien vers le PDF original pour le
lecteur d'écran et pour le reste du document. Mesures faites avant :

- **Le fichier entier.** Le service des annexes ne sert pas le PDF par
  morceaux — une requête `Range` reçoit tout le fichier, sans longueur
  annoncée. Le règlement du PLUi qui couvre le Mayet-de-Montagne pèse
  4 Mo pour 108 pages : il est téléchargé au clic, une fois par visite.
- **Pas de signets.** Ce règlement n'a pas de table des matières lisible
  par la machine : la page ne peut pas désigner d'elle-même les
  dispositions générales ou le lexique sans lire le texte, ce que le
  cadrage refuse. Elle les rappelle donc en général, sous l'image, avec le
  lien vers le document entier.
- **Ce que l'image garde.** À la page 27, le tableau des destinations garde
  ses coches — interdit, autorisé, autorisé sous conditions —, que
  l'extraction du texte perdait.

L'API du Géoportail de l'urbanisme était en panne le 22 octobre 2026 (page
« 503 – Service temporairement indisponible », 404 sur l'API) : l'état du
document ne s'affiche pas, et une servitude garde au moins son code de
catégorie, tiré de la couche, faute du libellé.

## 11. Les bases de condamnations d'élus (1er novembre 2026)

Le mainteneur a signalé Casier Politique (casier-politique.fr), une base de
313 condamnations de 204 personnalités politiques, publiée en données
ouvertes, et demandé s'il fallait la croiser avec les déclarations
d'intérêts publiées par la HATVP. **Décision : on ne l'intègre pas.**

- **Ce n'est pas un registre public.** C'est une initiative personnelle : une
  extraction automatique de Wikipédia et de Wikidata, dont les passages sont
  analysés par un modèle de langue. Les règles du site n'admettent un nom que
  s'il vient d'un registre dont la finalité couvre l'usage ; l'auteur
  reconnaît lui-même des biais de couverture.
- **Les condamnations pénales sont la catégorie la plus encadrée.**
  L'article 10 du RGPD n'en permet le traitement que sous le contrôle de
  l'autorité publique ou si la loi l'autorise ; en France, l'article 46 de la
  loi Informatique et Libertés en fixe la liste. Lu dans des commentaires,
  Légifrance refusant cet environnement : **à valider par un avocat** avant
  toute autre décision.
- **Le rapprochement conclurait.** Placer une condamnation à côté d'une
  déclaration d'intérêts, c'est suggérer un lien que le site ne constate
  pas, contre la règle : « le site ne conclut rien ».

**Un lien vers la base sous un élu qui y figure** pose les mêmes problèmes :
savoir quand l'afficher, c'est lire la base, donc traiter des données de
condamnation ; et sous un nom, le lien affirme une condamnation — une erreur
de l'extraction deviendrait une imputation relayée par le site. **Reste
possible**, sur décision du mainteneur : un lien général, le même pour tous,
dans une rubrique « ailleurs », qui ne dépend d'aucun élu et ne traite
aucune donnée personnelle.

**Décidé le 2 novembre 2026** : ce lien général est posé, avec deux autres
sites qui suivent les responsables politiques — Poligraph (association
Sankofa) et Datan (association de bénévoles) —, dans la rubrique « La commune
vue d'ailleurs » et sous « Ses élus » des départements et des régions
(`SITES_ELUS`, `src/composants/AilleursElus.astro`). La liste est la même sur
toutes les pages, chaque site avec son éditeur et sa méthode, et une phrase
dit que le lien ne signifie pas qu'un élu d'ici y figure. Non retenus :
NosDéputés.fr, qui ne couvrait pas encore la législature élue en 2024, et
NosSénateurs.fr, dont la page d'accueil ne montrait rien de plus récent que
mars 2026.

Les décisions de justice publiées en données ouvertes, elles, sont
pseudonymisées : elles ne permettent pas de rapprochement nominatif.

## 12. La mesure d'audience (7 novembre 2026)

Jusqu'ici, le site ne mesurait rien, et `/mentions` le disait. Il faut
désormais savoir si le site est lu : c'est la condition, fixée par le
mainteneur, pour publier la famille « influence » (`docs/12-rouages-influence.md`).

**Ce qui est retenu** : une instance **Umami** administrée par l'éditeur, sur un serveur loué chez
netcup GmbH, en Allemagne (sous-traitant ; précisé le 28 novembre 2026),
dont le disque est entièrement chiffré, sans que netcup en ait la clé. Aucun
cookie ; un identifiant de visite calculé par Umami à partir de l'adresse IP
et du navigateur, mêlés à une valeur renouvelée chaque mois ; des statistiques
agrégées par page, provenance, navigateur, appareil et pays.

**Les conditions de l'exemption de consentement** (lignes directrices de la
CNIL sur les traceurs, article 5, et sa recommandation consolidée de janvier
2026, d'après ses pages lues le 7 novembre 2026) : une finalité limitée à la
mesure d'audience du seul site, pour le compte de l'éditeur ; aucun suivi d'un
site à l'autre ; aucun recoupement avec un autre traitement ni transmission à
un tiers ; des statistiques anonymes ; une information des personnes ; une
conservation limitée — la CNIL recommande vingt-cinq mois au plus.

**Ce que le site fait pour les tenir** (`src/modele/audience.ts`) :

- le script n'est inséré que si l'adresse de l'instance et l'identifiant du
  site sont configurés, et ne compte que le domaine rouages.fr ;
- la recherche et le fragment de l'adresse ne sont jamais transmis : une
  référence cadastrale (`?parcelle=`), un nom cherché ne partent pas ;
- le signal « ne pas me suivre » du navigateur est respecté ;
- `/mentions` décrit la mesure dès qu'elle est active.

**Ce qui revient à l'éditeur, côté instance** : l'héberger lui-même, en
France ou dans l'Union ; n'y suivre que rouages.fr (et pro.rouages.fr, comme
un site distinct, s'il le souhaite) ; ne partager les statistiques avec
personne ; effacer les données de plus de vingt-cinq mois ; ne pas activer
les fonctions qui sortent de la mesure d'audience (rejeu de session,
identification des visiteurs). *Que ce montage entre dans l'exemption est
une lecture des textes de la CNIL, à valider par un avocat.*


## 13. Lire malgré un robots.txt (décision du 17 décembre 2026)

**La règle d'avant.** Un site dont le `robots.txt` refusait les robots, ou
nommément les robots d'intelligence artificielle, n'était pas lu (section 8,
« Le respect des sites ») ; Alim'confiance faisait seule exception (ci-dessus).

**La décision** (du mainteneur). Un document public, dont la réutilisation
est légale, peut se lire malgré un refus du `robots.txt` — générique ou visant
les robots d'IA — quand la cible est **déclarée** : les pages exactes, le
motif, la date. Le refus ne se contourne jamais par la technique : pas de
faux User-Agent, pas de navigateur automatisé, rien qui franchisse un captcha,
un pare-feu applicatif, une limite de débit ou une authentification. Ce
qu'une barrière technique protège, **un humain le récupère lui-même**, comme
le ferait un chercheur, et le verse au dépôt avec son adresse d'origine ; la
chaîne le traite ensuite comme le reste.

**Le motif.**

- Le `robots.txt` règle l'exploration automatique d'un site par les moteurs
  et les collecteurs ; il ne règle pas l'accès d'un lecteur. Google lui-même
  le distingue : ses robots d'exploration le suivent, ses lectures déclenchées
  par un utilisateur, une requête à la fois, « generally ignore robots.txt
  rules » (documentation des *user-triggered fetchers*, lue le 17 décembre
  2026).
- Les refus nommés des robots d'IA (GPTBot, ClaudeBot…) visent l'entraînement
  des modèles sur le contenu d'un site. La lecture de Rouages.fr n'entraîne
  rien : un modèle lit un document à la place d'un humain, pour en tirer une
  fiche sourcée qui renvoie au document. Que l'outil soit un modèle ne doit
  pas réduire ce qu'un lecteur peut obtenir.
- Les documents visés sont publics, souvent par obligation : la liste des
  délibérations et le procès-verbal se mettent en ligne (CGCT, articles
  L. 2121-25 et L. 2121-15), et les informations publiées par une
  administration sont librement réutilisables (CRPA, article L. 321-1).

**L'exception : les agents qui lisent pour une personne.** Un `robots.txt`
qui refuse nommément Claude-User, ChatGPT-User, Perplexity-User — les
assistants qui lisent une page à la demande d'un utilisateur — ou Rouages.fr
lui-même (`rouages.fr`) refuse exactement l'usage de Rouages.fr, pas
l'entraînement. Ce refus n'est **jamais levé** par une déclaration : la
commune reste bloquée, sa page le dit, et la lecture le **signale** — un
avertissement dans le journal du workflow et un encadré en tête de la PR qu'il
ouvre, un avertissement à chaque émission. Un document qu'une personne a
récupéré elle-même peut toujours être versé à la main (précision du
mainteneur, 17 décembre 2026).

**Les conditions.**

1. **Une cible déclarée**, jamais un site entier : pour les délibérations,
   le champ `malgreRobots` de `COMMUNES` (`scripts/deliberations-lues-emettre.ts`),
   avec le motif et la date ; pour une autre collecte, l'équivalent dans son
   script et une ligne ici.
2. **Aucune page parcourue** au-delà des pages déclarées, une seconde au
   moins entre deux requêtes, un document lu une fois.
3. **La page le dit** : que le `robots.txt` refuse la lecture, que Rouages.fr lit
   malgré tout ces seuls documents, et que la commune peut demander l'arrêt.
4. **Une demande de l'éditeur du site arrête la lecture** à l'ingestion
   suivante : le champ est retiré, la décision notée.
5. **Un document versé à la main** porte `verse: 'main'`, son adresse
   d'origine et son empreinte ; le PDF déposé dans `a-lire/` est retiré du
   dossier une fois lu.

**Ce qui ne change pas.** Le site n'a pas d'opinion ; aucun nom de personne
n'est gardé des délibérations ; un refus écrit de la commune, en clair, vaut
plus qu'un `robots.txt`.

**À valider par un avocat.**

- Que passer outre un `robots.txt` pour lire un document public ne constitue
  ni un accès ou un maintien frauduleux dans un système (code pénal,
  article 323-1) — aucune barrière technique n'est franchie —, ni une faute
  civile.
- Qu'un refus nommé des robots d'IA ne soit pas, pour ces documents,
  l'« opposition par procédés lisibles par machine » de l'exception de fouille
  de textes et de données (CPI, article L. 122-5-3). La question suppose que
  la délibération ou le procès-verbal soit une œuvre protégée, ce qui est
  lui-même à établir ; et la réutilisation des informations publiques
  (CRPA, L. 321-1 et L. 321-3) en est une base distincte.

## 14. Les blasons des collectivités (décision du 28 décembre 2026)

**Ce qui est publié.** En tête de la page d'une commune, d'un département ou
d'une région, son blason en petite image servie par le site, avec l'auteur du
dessin, la licence et le lien vers sa page de Wikimedia Commons.

**La source.** Pour les communes, « Logos et blasons des communes » de l'ANCT
(data.gouv.fr). La Licence Ouverte couvre la collection, pas les images : elles
gardent leur licence d'origine, que le jeu donne une par une. Pour les
départements et les régions, Wikidata et Wikimedia Commons.

**Le nom d'un auteur.** C'est souvent un pseudonyme, parfois un nom. Il est
publié par Commons parce que les licences Creative Commons demandent de le
citer, et c'est la seule raison de le reprendre ici : l'auteur, tel que
publié, et rien d'autre. La décision du 13 novembre 2026 sur les photos — ne
rien conserver des auteurs — ne change pas pour elles : elles restent chargées
depuis Commons, au clic.

**Ce qui n'est pas repris.**

- **Les logos** des collectivités : leur licence n'est pas donnée, et un logo
  peut être protégé par le droit d'auteur et le droit des marques.
- **Le blason d'une autre collectivité.** Le jeu de l'ANCT met celui du
  département, de la région ou d'une ancienne province aux communes qui n'en
  ont pas. Un blason n'est retenu que si Wikidata donne le même fichier à la
  même commune, et s'il n'est pas partagé, sauf à porter son nom.
- **Une image sans auteur connu**, quand sa licence demande de le citer.
- **Une origine ou une explication du blason** : aucune source ouverte et
  structurée ne la donne (28 décembre 2026). Le blasonnement, lui — la
  description héraldique —, est repris de la page de Commons quand elle le
  donne, tel quel, entre guillemets (texte sous CC BY-SA 4.0).

**Ce qui peut mal tourner.** Un blason peut être inexact, ou ne pas être celui
que la collectivité a adopté : la page dit « d'après Wikimedia Commons ». Un
dessinateur ou une collectivité peut demander le retrait : le code s'inscrit
sous `blasons` dans `retraits.yaml`, et l'image disparaît à la collecte
suivante.

**À valider par un avocat.** Que l'affichage du blason d'une collectivité par
un site qui n'en émane pas ne crée pas de confusion avec un service officiel.
