# La réingestion sur une machine à nous

La réingestion complète (workflow « Réingestion des territoires ») tourne
sur un **runner auto-hébergé** : une machine que Rouages.fr loue ou possède,
inscrite auprès de GitHub avec l'étiquette `rouages`. Elle a d'abord tourné
par défaut sur les machines de GitHub ; depuis le 17 décembre 2026, elle ne
tourne plus que sur le runner. Ces machines-là bornent un job à six heures,
et les réingestions y prenaient de 4 h 15 à 6 h 15 : celle du 17 décembre a
été coupée au temps maximum.

## Pourquoi

- **La souveraineté du calcul.** Les données sont publiques : l'enjeu n'est
  pas leur confidentialité, mais de ne pas dépendre d'un seul acteur pour
  produire le site.
- **Le cache.** Sur GitHub, chaque ingestion repart de zéro et retélécharge
  plusieurs gigaoctets — le répertoire des associations, VigiEau, Palissy,
  FINESS. Le runner garde ces fichiers d'une fois sur l'autre.
- **Les ressources.** Mémoire et disque sont ceux du serveur, et le temps de
  calcul ne se décompte pas.
- **La durée.** Un job sur les machines de GitHub est arrêté à six heures ;
  le workflow s'y arrêtait de lui-même à 350 minutes. Sur le runner, il a
  vingt-quatre heures (réingestions du 14 novembre 2026, coupées toutes deux
  à la limite, la seconde 76 secondes après avoir écrit ses fichiers ;
  réingestion du 17 décembre 2026, coupée au temps maximum, après quoi les
  machines de GitHub ont été retirées du workflow).

Ce qu'on garde : le déclenchement depuis l'onglet Actions, le contrôle de la
CI dans le même job, la PR ouverte avec les fichiers réécrits et la liste des
collectes en échec. Il n'y a plus de secours sur les machines de GitHub :
quand le serveur est éteint, le job attend.

Ce que le runner change, ou non, selon la source :

- data.gouv.fr en gros volume et Légifrance, que l'environnement de
  développement ne joint pas, répondent depuis GitHub : là, le tunnel est une
  limite de l'environnement de développement, pas de GitHub.
- **Géorisques et sa copie au BRGM refusent aussi les machines de GitHub.**
  Constaté le 8 octobre 2026 par le workflow « Sonder des sources » :
  `georisques.gouv.fr` coupe la connexion ou ne l'établit pas, `files.georisques.fr`
  répond 403, et le service WFS `mapsref.brgm.fr` renvoie une page « Request
  Rejected » de pare-feu applicatif, comme depuis l'environnement de
  développement. Les sites et sols pollués (CASIAS, ex-BASOL, SIS) et les
  installations classées ne s'ingèrent donc que depuis une machine que ces
  services acceptent. L'hébergement o2switch en est une : le service du BRGM
  y a répondu le 8 octobre 2026, et `scripts/georisques-emettre.ts` ne
  produit ses fichiers que lancé de là.

## Le cache, et ce qui l'empêche de mentir

Le workflow relie `.cache/` à `~/rouages-cache` sur le serveur, hors de
l'espace de travail que le checkout nettoie à chaque fois, et lance
`npm run territoires -- --cache`.

Un fichier en cache n'est réutilisé que s'il vient de la même adresse
(`.source` à côté de lui) **et** s'il a moins de six jours
(`ROUAGES_CACHE_JOURS=6`) : certaines sources gardent la même adresse en
changeant de contenu, et un cache sans âge servirait un état périmé sans
le dire. Les collectes qui téléchargent toujours (HATVP, répertoire des
élus des autres échelons) ne passent pas par lui.

## Le serveur

- **Un hébergeur en France**, si l'objectif est la souveraineté. Un runner
  GitHub est un service qui reste à l'écoute : il demande une machine où un
  processus peut tourner en permanence, ce que l'hébergement mutualisé
  d'o2switch ne permet pas. L'hébergement lui-même peut porter l'ingestion
  par une autre voie, sans runner : voir plus bas.
- **De quoi tenir l'ingestion** : elle demande 12 Go de mémoire à Node
  (`--max-old-space-size=12288` ; à 6 Go, elle n'a plus tenu le 9 octobre
  2026) et lit en flux des fichiers de plusieurs gigaoctets. Prévoir 16 Go de
  mémoire au moins, et un disque qui garde le
  cache — une soixantaine de gigaoctets laisse de la marge.
- **Un système Linux à jour**, avec `git`, `curl`, `unzip`, et un utilisateur
  dédié sans droits d'administration pour le runner. Node n'a pas à être
  installé : le workflow le pose avec `actions/setup-node`.

## L'installation

1. Sur GitHub : *Settings → Actions → Runners → New self-hosted runner*,
   système Linux. La page donne les commandes exactes, avec un jeton valable
   une heure : télécharger l'archive du runner, puis `./config.sh` avec
   l'adresse du dépôt et le jeton.
2. Pendant `./config.sh`, ajouter l'étiquette **`rouages`** : c'est elle que
   le workflow demande, avec `self-hosted`.
3. L'installer comme service, pour qu'il survive à un redémarrage :
   `sudo ./svc.sh install <utilisateur>` puis `sudo ./svc.sh start`.
4. Vérifier que le secret `ROUAGES_RETRAITS_SECRET` est défini dans le dépôt
   (*Settings → Secrets and variables → Actions*) : le workflow le passe au
   runner.
5. Lancer : onglet *Actions → Réingestion des territoires → Run workflow*.

## Sur un PC, avec Docker

L'image de `docker/ingestion/` porte tout ce qu'il faut : Node 26, git,
curl, unzip, `gh` pour ouvrir la PR, les bibliothèques du runner. Le même
`compose.yaml` en tire trois services :

- **`runner`**, le runner auto-hébergé, à l'écoute : le workflow
  « Réingestion des territoires » tourne chez
  vous et ouvre sa PR comme d'habitude. C'est la voie à préférer. Le workflow
  « Lecture des recueils d'actes » a le même choix de machine : les sites de
  certaines préfectures refusent les machines de GitHub (Cantal, Haute-Loire,
  Nièvre, le 29 novembre 2026) et répondent à une connexion ordinaire. Le
  runner ne fait qu'un job à la fois : les lectures lancées ensemble y passent
  l'une après l'autre ;
- **`ingestion`**, l'ingestion à la main sur le dépôt cloné, suivie du
  contrôle de la CI ; on relit le diff et on committe soi-même ;
- **`sonde`**, `scripts/sonder-sources.ts` depuis cette connexion : ce
  qu'elle joint parmi les sources que GitHub ne joint pas (Géorisques, le
  BRGM, Kohesio). Une connexion domestique n'est pas une adresse
  d'hébergeur : c'est à constater, pas à supposer.

Les deux premiers partagent le cache des gros fichiers (volume
`rouages-cache`), avec la même règle des six jours.

### Sous Windows

- **Docker Desktop, moteur WSL 2.**
- **Le dépôt cloné depuis le terminal Ubuntu de WSL**, avec le Git de WSL,
  pas avec Git Bash (le Git de Windows) : celui-ci met par défaut des fins de
  ligne Windows dans les fichiers, et les scripts du conteneur échouent alors
  sur « /usr/bin/env: 'bash\r' » (16 novembre 2026). Le `.gitattributes` du
  dépôt l'empêche désormais, et l'image retire de toute façon ces fins de
  ligne de ses scripts. Un clone déjà touché se répare dans WSL :
  `git config core.autocrlf false`, puis `git rm -rq --cached . && git reset --hard`
  (ce qui jette les modifications non commitées ; le `.env` n'est pas suivi
  et reste). Ce n'est plus nécessaire pour le conteneur.
- **L'image se met à jour seule.** `docker compose run` et `up` vérifient
  l'image à chaque lancement (`pull_policy: build`) et ne reconstruisent que
  ce qui a changé : un `git pull` suffit, sans `docker compose build`. Quand
  rien n'a changé, la vérification prend moins d'une seconde et le runner
  n'est pas redémarré. Avant ce réglage, une image construite une fois
  restait en place même après un correctif du dépôt.
- **Le dépôt cloné dans WSL** (`\\wsl$\Ubuntu\home\…`), pas sur `C:` :
  l'ingestion réécrit des dizaines de milliers de fichiers, et un dossier
  Windows passe par une couche réseau, bien plus lente. Le conteneur tourne
  sous l'utilisateur à qui appartient le dépôt : les fichiers réécrits
  restent les vôtres.
- **La mémoire.** WSL prend par défaut la moitié de la mémoire du PC ;
  l'ingestion demande 12 Go à Node. Pour lui en donner davantage, ou le
  borner, dans `%UserProfile%\.wslconfig` :

  ```
  [wsl2]
  memory=40GB
  ```

  puis `wsl --shutdown` et relancer Docker Desktop.
- **La veille.** Une réingestion dure six à sept heures : un PC qui se met
  en veille ou en veille prolongée pendant le job coupe le runner de GitHub,
  et le job échoue sur « The self-hosted runner lost communication with the
  server » (réingestion du 18 décembre 2026, lancée le soir, coupée dans la
  nuit). Sur secteur, désactiver la veille et la veille prolongée, depuis
  *Paramètres → Système → Alimentation*, ou dans un terminal :
  `powercfg /change standby-timeout-ac 0` et
  `powercfg /change hibernate-timeout-ac 0`. Un job coupé ainsi n'a rien
  poussé : il suffit de le relancer, et le cache gardé rend le second passage
  plus court. Si le runner reste « Offline » dans *Settings → Actions →
  Runners* après le réveil, `docker compose restart runner`.
- **Le disque.** Les volumes vivent dans le disque virtuel de Docker
  Desktop : compter une soixantaine de gigaoctets pour le cache, le dépôt et
  ses modules.

### La mise en route

0. **Docker Desktop à jour** : `compose.yaml` déclare le fichier `.env`
   facultatif (`required: false`), ce que Compose comprend depuis sa
   version 2.24.0 (`docker compose version`). Et, sur GitHub, les deux
   réglages de la section « La sécurité » avant d'inscrire le runner.
1. `cp .env.exemple .env`, et remplir `ROUAGES_RETRAITS_SECRET` (le même
   que dans GitHub Actions ; jamais publié ni changé).
2. Sonder : `docker compose run --rm sonde`.
3. Le runner : sur GitHub, *Settings → Actions → Runners → New self-hosted
   runner*, recopier le jeton de la ligne `./config.sh … --token` dans
   `RUNNER_TOKEN`, puis `docker compose up -d runner`. Au premier lancement,
   il télécharge la dernière version du runner et s'inscrit avec
   l'étiquette `rouages` ; `docker compose logs -f runner` le montre. Le
   jeton ne sert plus ensuite : l'inscription est gardée dans le volume
   `rouages-runner`, et le service repart avec Docker Desktop.
4. Lancer : onglet *Actions → Réingestion des territoires*. Si le PC est
   éteint, le job attend un runner — jusqu'à vingt-quatre heures — : il n'y a
   plus de repli sur les machines de GitHub, il faut allumer le PC ou
   annuler.

À la main, sans GitHub : `docker compose run --rm ingestion` fait
l'ingestion complète et le contrôle de la CI. Une collecte seule, par
exemple les DPE de l'Allier :

```
docker compose run --rm ingestion bash -c "npm ci && ROUAGES_DEPS=03 npx tsx scripts/dpe-maisons-emettre.ts"
```

Le runner dans un conteneur garde la règle de la section « La sécurité » :
il n'exécute que ce workflow, déclenché à la main. Le conteneur n'ajoute pas
d'accès au PC — il ne voit que ses volumes —, mais il partage la connexion
du réseau local.

## L'autre voie : une tâche planifiée sur l'hébergement o2switch

Une première version de cette page disait que l'hébergement mutualisé « ne
fait pas tourner une tâche d'une heure ». C'était écrit sans vérification, et
c'est faux pour l'essentiel. Ce qui est vérifié, d'après la documentation
d'o2switch (octobre 2026) :

- l'offre donne **12 threads, 48 Go de mémoire et 42 Mo/s d'entrées-sorties**,
  partagés et non réservés comme sur un serveur dédié, et un disque NVMe sans
  plafond annoncé ; elle compte **huit sous-comptes**, chacun avec les mêmes
  ressources ;
- **Node.js s'y exécute**, et les **tâches cron** lancent des commandes shell ;
  seule la méthode par appel web est coupée à 360 secondes ;
- **pas de processus permanent** : c'est ce qui exclut le runner, pas la durée.

Ce qui reste à vérifier, par un premier essai à la main :

- **la durée effective.** Aucune limite n'est documentée pour une commande
  cron, mais l'environnement mutualisé (CloudLinux LVE) peut tuer un
  processus qui consomme trop de CPU ou d'entrées-sorties sur une fenêtre
  courte — un cas est rapporté sur o2switch pour une décompression de
  plusieurs dizaines de gigaoctets. L'ingestion décompresse et lit en flux
  plusieurs gigaoctets : il faut le constater, pas le supposer ;
- **la version de Node** : le projet tourne sur Node 26. Le sélecteur de
  cPanel ou une installation dans le dossier personnel (`nvm`) y pourvoit ;
- **les conditions d'utilisation** de l'offre pour un traitement qui n'est
  pas du service web : à demander au support avant d'en faire une habitude.

Si l'essai passe, la voie est simple :

1. **Un sous-compte dédié**, pour que l'ingestion — et les dépendances npm
   qu'elle exécute — n'ait aucun accès aux fichiers du site en ligne.
2. Un clone du dépôt, `npm ci`, et le secret `ROUAGES_RETRAITS_SECRET` dans
   l'environnement du sous-compte.
3. **Une tâche cron en commande shell**, protégée par `flock` comme le
   recommande o2switch : récupérer `main`, `npm run territoires -- --cache`
   avec `ROUAGES_CACHE_JOURS=6`, refaire les contrôles de la CI, pousser une
   branche et ouvrir la PR par l'API de GitHub, avec un jeton à portée
   limitée à ce dépôt (contenu et pull requests).
4. Le contrôle de la CI s'exécute toujours sur la PR.

Ce qu'on y gagne : pas de serveur à louer, un hébergement français déjà
payé, le cache gardé sur place. Ce qu'on y perd : la garantie de ressources
d'une machine dédiée, et l'exécution n'est plus visible dans l'onglet
Actions — le journal reste sur le sous-compte, et la PR dit ce qui a échoué.

## La sécurité

Le dépôt est public. Un runner auto-hébergé exécute le code qu'on lui donne :
s'il acceptait les workflows déclenchés par une pull request, quelqu'un
pourrait lui faire exécuter le sien. D'où trois règles :

- **Seuls deux workflows, déclenchés à la main, visent l'étiquette
  `rouages`** : la réingestion et la lecture des recueils d'actes
  (`lire-recueils.yml`, ajoutée le 29 novembre 2026 sur décision du mainteneur,
  parce que des préfectures refusent les machines de GitHub). Les
  workflows déclenchés par une pull request (`ci.yml`, `sonder-sources.yml`)
  tournent sur les machines de GitHub (`ubuntu-26.04`) et doivent y rester ; un ajout qui viserait
  `self-hosted` sur `pull_request` est à refuser en relecture.
- **Le déclenchement manuel demande les droits d'écriture sur le dépôt** :
  un contributeur extérieur ne peut lancer ni la réingestion ni la lecture.
- **Le runner tourne sous un utilisateur dédié**, sans `sudo`, sur une
  machine qui ne sert qu'à cela — dans Docker, l'utilisateur `node` du
  conteneur, qui ne voit que ses volumes. Ce que la machine contient d'autre, un
  workflow compromis pourrait le lire.
- **Le conteneur du runner ne reçoit du `.env` que le jeton d'inscription**,
  l'adresse et le nom du runner (depuis le 1er janvier 2027) : les secrets
  viennent du workflow. Après la mise à jour : `git pull`, puis
  `docker compose up -d runner`. L'inscription, gardée dans son volume, tient.

Dans *Settings → Actions → General*, rubrique *Approval for running fork
pull request workflows from contributors*, choisir **Require approval for
all external contributors**. Le réglage par défaut ne demande l'approbation
qu'à un premier contributeur : après une première PR acceptée, un
contributeur extérieur verrait ses workflows tourner seuls. Or une PR venue
d'un fork apporte ses propres fichiers de workflow : elle pourrait en ajouter
un qui vise le runner. **Avant d'approuver l'exécution d'une PR extérieure,
lire ce qu'elle change dans `.github/workflows/`.** Un workflow déclenché par
`pull_request_target` tourne sans approbation, dans le contexte de la branche
de base : le dépôt n'en a aucun, et il ne doit jamais viser le runner.

`npm run valider` refuse un workflow autre que `reingerer.yml` et
`lire-recueils.yml` qui viserait `self-hosted` ou l'étiquette `rouages`, et
l'un de ces deux déclenché autrement qu'à la main. C'est un garde-fou contre la mégarde, pas contre une
PR malveillante, qui tournerait avant ce contrôle : contre elle, c'est
l'approbation qui protège.

## La suite possible

Quitter GitHub pour une forge européenne (Codeberg, ou Forgejo hébergé par
Rouages.fr) irait plus loin : le code, les PR et l'intégration continue
quitteraient tous un acteur américain. C'est un chantier — les workflows,
les jetons, l'habitude des contributeurs —, à mettre en balance avec la
visibilité qu'apporte GitHub. Le runner auto-hébergé n'engage pas ce choix.
