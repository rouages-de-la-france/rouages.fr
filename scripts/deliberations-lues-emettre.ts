/**
 * Les délibérations que les communes publient en PDF sur leur site, souvent
 * scannées : la liste des délibérations de chaque séance (article L2121-25 du
 * code général des collectivités territoriales) et le procès-verbal. Une
 * information publique, mais pratiquement introuvable. Justification et
 * limites : `docs/07-risques.md`, « Les délibérations publiées en PDF par les
 * communes ».
 *
 * **Deux temps, comme les recueils d'actes (`scripts/raa-emettre.ts`).**
 *
 * 1. **La lecture** (`--lire`, payante, workflow « Lecture des délibérations ») :
 *    le `robots.txt` du site est lu d'abord ; un site qui refuse les robots, ou
 *    les robots d'intelligence artificielle, n'est pas lu, et la commune est
 *    marquée bloquée — sauf si sa déclaration porte `malgreRobots`, le motif de
 *    la lecture des seules pages déclarées (décision du 17 décembre 2026,
 *    `docs/07-risques.md`). Un PDF qu'un humain a récupéré lui-même (derrière un
 *    captcha, par exemple) se verse dans `donnees/deliberations/<commune>/a-lire/`,
 *    avec un fichier `<nom>.pdf.url` qui donne son adresse d'origine : il est lu
 *    comme les autres, puis retiré du dossier. Chaque PDF nouveau est lu deux fois,
 *    indépendamment : par un modèle de langue (Claude, par l'API d'Anthropic),
 *    qui en tire les délibérations, et par Tesseract, une reconnaissance de
 *    caractères classique, qui sert au contrôle. Le résultat contrôlé est gardé
 *    dans `donnees/deliberations/<commune>/<document>.json` avec le modèle et le
 *    coût : un document n'est jamais relu. **La lecture de Tesseract n'est
 *    jamais écrite** : elle porte les noms des présents.
 * 2. **L'émission** (sans `--lire`, gratuite, dans l'ingestion) : les fichiers
 *    gardés donnent `public/territoires/dep/XX-deliberations-lues.json`.
 *
 * **Aucun nom de personne n'est gardé, ni d'élu ni de particulier.** Le résumé
 * qui en porte un, ou une civilité, est retiré ; une délibération sur le cas
 * d'une personne est comptée sous sa famille d'actes, sans objet ni résumé.
 *
 * **Rien n'est publié sur la seule lecture du modèle.** Un numéro, un nombre de
 * voix, un nombre du résumé ne sont gardés que s'ils figurent dans la lecture
 * de Tesseract ; l'intitulé, que si ses mots s'y retrouvent.
 *
 * Lancé seul : `tsx scripts/deliberations-lues-emettre.ts [--lire]
 * [--liens] [--communes 03165] [--plafond 2] [--limite 5] [--modele claude-sonnet-5-5]`.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';
import { estUnPrenomCourant, nommeUnePersonne, nommeUnParticulier } from '../src/modele/civilites.ts';
import { appelerApi } from './client-anthropic.ts';
import { ecrireParDepartement } from './par-departement.ts';
import { FIN_LECTURE, lireSite, plier } from './raa-emettre.ts';
import { FAMILLES_ACTES } from './deliberations-emettre.ts';

const RACINE = join(fileURLToPath(new URL('.', import.meta.url)), '..');
export const DONNEES = join(RACINE, 'donnees', 'deliberations');

/**
 * Les communes lues : les pages où elles publient leurs listes de délibérations
 * et leurs procès-verbaux. Ajouter une commune, c'est ajouter ses pages ici, avec
 * ce que chacune publie (« les procès-verbaux ») : la page de la commune cite
 * chacune comme source. Si son site refuse les robots, elle est marquée bloquée
 * et sa page le dit, sauf `malgreRobots` : le motif pour lequel ces pages, et elles
 * seules, se lisent malgré le refus — des documents que la loi oblige la commune à
 * publier en ligne. La page le dit aussi. Une demande de la commune retire le champ.
 */
/**
 * `horodatage` : le nom de chaque fichier commence par l'instant de son dépôt sur le site, en secondes Unix.
 * Ce n'est vrai que du logiciel de certains sites : à vérifier contre l'en-tête Last-Modified avant de l'activer.
 */
/**
 * `sansLien` : débuts de noms de fichiers lus et affichés, mais dont la source affichée est la page de la
 * commune, sans lien direct vers le PDF.
 * `fiches` : les pages liées dont le chemin y répond sont lues aussi (une fiche par séance, ou les pages suivantes
 * d'une liste) ; elles ne sont pas citées comme sources, et chacune passe par le robots.txt.
 * `garder` : seuls les documents dont le chemin y répond sont lus, quand la page mêle aux listes et aux
 * procès-verbaux des documents que l'émission ne reprend pas (délibérations une à une, ordres du jour) : leur
 * lecture serait payée pour rien.
 */
// `enHttps` : la page donne des liens en http que le site redirige vers une adresse fausse ; ils se lisent et se publient en https.
interface Declaration { site: string; pages: string[]; quoi: string[]; horodatage?: boolean; enHttps?: boolean; malgreRobots?: string; garder?: RegExp; fiches?: RegExp; sansLien?: string[] }

/**
 * Les communes trouvées par `scripts/deliberations-decouvrir.ts` et relues, dans `deliberations-communes.json` : les
 * mêmes champs, `garder` et `fiches` en texte (insensibles à la casse), `note` pour ce qui reste de côté.
 */
const RELEVEES: Record<string, Declaration> = Object.fromEntries(
  Object.entries(JSON.parse(readFileSync(new URL('./deliberations-communes.json', import.meta.url), 'utf8')) as Record<string, Omit<Declaration, 'garder' | 'fiches'> & { garder?: string; fiches?: string; note?: string }>)
    .map(([code, { garder, fiches, note: _note, ...c }]) => [code, { ...c, ...(garder ? { garder: new RegExp(garder, 'i') } : {}), ...(fiches ? { fiches: new RegExp(fiches, 'i') } : {}) }]),
);

export const COMMUNES: Record<string, Declaration> = {
  ...RELEVEES,
  // Le Mayet-de-Montagne : listes de 2022 à 2026 et procès-verbaux, scannés.
  '03165': {
    site: 'https://www.le-mayet-de-montagne.fr',
    pages: ['/liste-des-deliberations-de-la-commune', '/proces-verbaux-de-la-commune'],
    quoi: ['les listes des délibérations', 'les procès-verbaux'],
    // Vérifié le 17 décembre 2026 : l'horodatage du nom et le Last-Modified du serveur donnent le même jour pour
    // les 63 documents. Un fichier redéposé garde l'horodatage du dépôt précédent en second
    // (« 1712840240-1676446794-PV-… »), dont l'adresse ne répond plus.
    horodatage: true,
  },
  // Les communes voisines, relevées le 18 décembre 2026 : pages et robots.txt lus, documents comptés.
  // Le Breuil : même logiciel que Le Mayet-de-Montagne. Listes de 2022 à 2026, procès-verbaux depuis 2017.
  '03042': {
    site: 'https://www.lebreuil03.fr',
    pages: ['/deliberations-du-conseil-municipa', '/proces-verbaux'],
    quoi: ['les listes des délibérations', 'les procès-verbaux'],
    // Vérifié le 18 décembre 2026 : l'horodatage du nom et le Last-Modified donnent le même jour pour les 84
    // documents déposés depuis 2021. Les 27 plus anciens portent tous un Last-Modified du 28 avril 2021, celui
    // d'une migration du serveur : pour eux, c'est le nom qui garde la date du dépôt.
    horodatage: true,
  },
  // Molles : comptes rendus et procès-verbaux depuis 2011. Les PDF sont rangés sous /images/, que le robots.txt
  // d'origine de Joomla refuse à tous les robots, avec /cache/, /tmp/ et les dossiers du logiciel.
  '03174': {
    site: 'https://www.molles.fr',
    pages: ['/index.php?option=com_content&view=article&id=85:compte-rendus-conseil-municipal&catid=57:le-conseil-municipal&Itemid=83'],
    quoi: ['les comptes rendus et procès-verbaux du conseil'],
    malgreRobots:
      'Décision du 17 décembre 2026 (docs/07-risques.md, section 13), déclarée le 18 décembre 2026 : les procès-verbaux que la commune doit publier sur son site (article L. 2121-15 du CGCT), désignés par la seule page des comptes rendus. Le refus est celui que Joomla écrit par défaut pour ses dossiers techniques, à tous les robots ; il ne nomme ni les assistants ni Rouages.fr.',
  },
  // Ferrières-sur-Sichon, Saint-Clément, Abrest : sites IntraMuros, documents servis par files.appli-intramuros.com
  // et cloudfront.net, sans robots.txt.
  '03113': {
    site: 'https://www.ferrieres-sur-sichon.fr',
    pages: ['/page/les-reunions-du-conseil-7'],
    quoi: ['les comptes rendus du conseil'],
  },
  '03224': {
    site: 'https://www.saint-clement.fr',
    pages: ['/page/comptes-rendus'],
    quoi: ['les procès-verbaux'],
  },
  '03001': {
    site: 'https://www.abrest.fr',
    pages: ['/page/deliberations_4'],
    quoi: ['les listes des délibérations'],
  },
  // La Chabanne : procès-verbaux de 2026, en texte.
  '03050': {
    site: 'https://www.lachabanne.fr',
    pages: ['/conseil-et-proces-verbaux/'],
    quoi: ['les procès-verbaux'],
  },
  // Mariol : comptes rendus, numérotés.
  '03163': {
    site: 'https://mariol.fr',
    pages: ['/mairie/comptes-rendus'],
    quoi: ['les comptes rendus du conseil'],
  },
  // Creuzier-le-Vieux : listes, comptes rendus et procès-verbaux depuis 2011. Le préfixe des noms est une date
  // (AAAAMMJJ), pas un horodatage.
  '03094': {
    site: 'https://www.creuzier-le-vieux.com',
    pages: ['/conseil/reunions-conseil-municipal/'],
    sansLien: ['Compte-rendu-du-12-avril-2017', 'Compte-rendu-23-mai-2022', 'Compte-rendu-du-10-juillet-2020'],
    quoi: ['les listes des délibérations', 'les procès-verbaux'],
  },
  // Bellerive-sur-Allier : listes et procès-verbaux ; les ordres du jour de la même page ne sont pas lus.
  '03023': {
    site: 'https://www.ville-bellerive-sur-allier.fr',
    pages: ['/je-vis/ma-ville/conseil-municipal/'],
    quoi: ['les listes des délibérations', 'les procès-verbaux'],
    garder: /\/[^/]*(liste|deliberation|pv|proces)[^/]*$/i,
  },
  // Saint-Yorre : listes et procès-verbaux ; les délibérations une à une (« 20-26.pdf »), deux cents fichiers, ne
  // sont pas lues : l'émission ne reprend que listes et procès-verbaux.
  '03264': {
    site: 'https://www.ville-saint-yorre.fr',
    pages: ['/la-mairie/la-municipalite/deliberations-du-conseil-municipal/'],
    quoi: ['les listes des délibérations', 'les procès-verbaux'],
    garder: /\/[^/]*(liste|pv|proces)[^/]*$/i,
  },
  // Relevé du 22 décembre 2026 : robots.txt ouverts, PDF servis par le site lui-même (Brugheas : IntraMuros).
  // Le Vernet : comptes rendus depuis 2014 ; le certificat HTTPS ne porte pas le nom du site, seul HTTP répond.
  '03306': {
    site: 'http://www.levernet.fr',
    pages: ['/index.php/levernet/page/comptes-rendus-du-conseil-municipal'],
    sansLien: ['levernet_656063bf59f36'],
    quoi: ['les comptes rendus du conseil'],
  },
  // Magnet : comptes rendus depuis 2020. Les copies « SLOW » doublent un document, le règlement n'en est pas un.
  '03157': {
    site: 'https://www.magnet03.fr',
    pages: ['/vie-municipale/comptes-rendus-du-conseil/'],
    quoi: ['les comptes rendus du conseil'],
    garder: /\/(?![^/]*(slow|reglement))[^/]*$/i,
  },
  // Espinasse-Vozelle : procès-verbaux depuis 2024.
  '03110': {
    site: 'https://espinasse-vozelle.fr',
    pages: ['/la-vie-municipale/les-decisions-du-conseil/'],
    quoi: ['les procès-verbaux'],
  },
  // Vendat : procès-verbaux depuis 2025.
  '03304': {
    site: 'https://www.vendat.fr',
    pages: ['/conseils-municipaux-mairie-vendat-03'],
    quoi: ['les procès-verbaux'],
  },
  // Brugheas : la même page publie les procès-verbaux du conseil d'administration du CCAS, qui ne sont pas lus.
  '03044': {
    site: 'https://www.brugheas.fr',
    pages: ['/page/conseil-delib'],
    quoi: ['les délibérations et les procès-verbaux'],
    garder: /\/(?![^/]*administration)[^/]*$/i,
  },
  // Seuillet : procès-verbaux depuis 2021, ceux de l'année sur l'accueil, les autres sur une page d'archives par
  // année. Le magazine municipal et l'autorisation de programme, publiés à côté, ne sont pas lus.
  '03273': {
    site: 'https://seuillet.fr',
    pages: ['/', '/archives-2025/', '/archives-2024/', '/archives-2023-2/', '/archives-2022/', '/archives-2021/'],
    quoi: ['les procès-verbaux'],
    garder: /\/(?![^/]*(leptitmag|ap20))[^/]*$/i,
  },
  // Serbannes : une page par séance, de 2021 à avril 2022 ; rien depuis.
  '03271': {
    site: 'https://www.serbannes.fr',
    pages: ['/page/cm2', '/page/cm4', '/page/cm07072021', '/page/cm03092021', '/page/cm24112021', '/page/cm_1', '/page/cm_2'],
    quoi: ['les comptes rendus du conseil'],
  },
  // Relevé du 22 décembre 2026, deuxième série : robots.txt ouverts (seuls les dossiers des logiciels refusés), PDF
  // liés directement depuis la page.
  // Lapalisse : la page lie les procès-verbaux depuis octobre 2023, mais aussi chaque délibération une à une
  // (« 99_DE-003-… »), les convocations et des annexes : seuls les procès-verbaux sont lus, comme à Saint-Yorre.
  '03138': {
    site: 'https://www.ville-lapalisse.fr',
    pages: ['/mairie/les-comptes-rendus.html'],
    quoi: ['les procès-verbaux'],
    garder: /\/[^/]*proc[^/]*$/i,
  },
  // Isserpent : comptes rendus depuis 2012, sur six pages. Le bulletin et les articles de presse ne sont pas lus.
  '03131': {
    site: 'https://www.mairie-isserpent.fr',
    pages: ['/document-category/conseil-municipal/', ...[2, 3, 4, 5, 6].map((n) => `/document-category/conseil-municipal/page/${n}/`)],
    quoi: ['les comptes rendus du conseil'],
    garder: /\/(?![^/]*(bulletin|montagne|journal))[^/]*$/i,
  },
  // Bellenaves : comptes rendus depuis 2020. La délibération qui désigne les délégués aux sénatoriales n'est pas lue.
  '03022': {
    site: 'https://www.bellenaves.fr',
    pages: ['/votre-mairie/conseils-municipaux/'],
    quoi: ['les comptes rendus du conseil'],
    garder: /\/(?![^/]*senateur)[^/]*$/i,
  },
  // Gannat : procès-verbaux depuis 2024. Les « listes des délibérations » sont des recueils de 25 à 227 pages qui
  // reprennent chaque délibération en entier, ce que le procès-verbal de la séance dit déjà : seuls les
  // procès-verbaux sont lus. Le « sens des votes » de chaque séance, vote par élu, ne l'est pas non plus.
  '03118': {
    site: 'https://ville-gannat.fr',
    pages: ['/ma-mairie/vie-municipale/les-seances-du-conseil-municipal/'],
    quoi: ['les procès-verbaux'],
    garder: /\/pv-[^/]*$/i,
  },
  // Varennes-sur-Allier : listes, comptes rendus et procès-verbaux de 2026, sur deux pages.
  '03298': {
    site: 'https://www.varennes-sur-allier.fr',
    pages: ['/ma-mairie/les-seances-du-conseil/', '/ma-mairie/les-seances-du-conseil/?jsf=jet-engine:listing-seances&pagenum=2'],
    quoi: ['les listes des délibérations', 'les procès-verbaux'],
  },
  // Saint-Pourçain-sur-Sioule : les listes des délibérations de l'année écoulée, que la page ne garde pas plus.
  '03254': {
    site: 'https://www.ville-saint-pourcain-sur-sioule.com',
    pages: ['/votre-mairie/publications/actes-administratifs/conseil-municipal/'],
    quoi: ['les listes des délibérations'],
  },
  // La Guillermie : comptes rendus de 2020-2021 et de 2026 (IntraMuros).
  '03125': {
    site: 'https://www.la-guillermie.fr',
    pages: ['/page/compterendureunionconseilmunicipal'],
    quoi: ['les comptes rendus du conseil'],
  },
  // Saint-Nicolas-des-Biefs : procès-verbaux et comptes rendus de 2026 (IntraMuros) ; les ordres du jour ne sont pas lus.
  '03248': {
    site: 'https://www.saint-nicolas-des-biefs.fr',
    pages: ['/page/conseils-municipaux'],
    quoi: ['les procès-verbaux'],
    garder: /\/(?!oj_)[^/]*$/i,
  },
  // Relevé du 22 décembre 2026, troisième série : robots.txt ouverts, PDF liés directement depuis la page.
  // Creuzier-le-Neuf : comptes rendus depuis 2016, listes et résumés depuis 2022, sur la page des téléchargements,
  // mêlés aux affiches, au bulletin et aux arrêtés, qui ne sont pas lus. La convocation non plus. Trois séances de
  // 2022-2023 y renvoient au même fichier : une seule se lit.
  '03093': {
    site: 'https://www.commune-creuzier-le-neuf.fr',
    pages: ['/index.php?idPage=telechargepdf.php'],
    quoi: ['les comptes rendus du conseil', 'les listes des délibérations'],
    garder: /\/(?![^/]*convoc)[^/]*(d[ée]lib|rendu|r[ée]sum[ée]|cm\s|conseil|DOC130924)[^/]*$|\/\d[^/]*\.pdf$/i,
  },
  // Commentry : comptes rendus et listes des délibérations depuis 2015, sur neuf pages. Les procès-verbaux
  // « complets » et deux listes de 2026 joignent toutes les annexes (de 77 à 1 616 pages) : ils ne sont pas lus.
  '03082': {
    site: 'https://commentry.fr',
    pages: [1, 2, 3, 4, 5, 6, 7, 8, 9].map(
      (n) =>
        `/ma-ville/vie-municipale/conseils-municipaux/listes-des-deliberations-du-conseil-municipal/?jsf=jet-engine:delib&pagenum=${n}`,
    ),
    quoi: ['les comptes rendus du conseil', 'les listes des délibérations'],
    garder: /\/(?![^/]*complet)[^/]*$/i,
  },
  // Busset : listes et procès-verbaux de 2026, sur le site propre de la commune (busset03.fr) ; l'ordre du jour et
  // les délibérations d'approbation des procès-verbaux (« document principal ») ne sont pas lus.
  '03045': {
    site: 'https://www.busset03.fr',
    pages: ['/page/seance-du-09122025-proces-verbal'],
    quoi: ['les listes des délibérations', 'les procès-verbaux'],
    garder: /\/(?![^/]*(ordre-du-jour|document.principal))[^/]*$/i,
  },
  // Relevé du 22 décembre 2026, quatrième série : aucun robots.txt n'y refuse ces pages, PDF liés directement.
  // Cosne-d'Allier : procès-verbaux depuis avril 2025.
  '03084': {
    site: 'https://www.cosnedallier.fr',
    pages: ['/comptes-rendus-2/'],
    quoi: ['les procès-verbaux'],
  },
  // Bourbon-l'Archambault : procès-verbaux depuis 2023. Les noms de fichiers sont des empreintes, sans date.
  '03036': {
    site: 'https://www.bourbonlarchambault.com',
    pages: ['/compte-rendu'],
    quoi: ['les procès-verbaux'],
  },
  // Lurcy-Lévis : comptes rendus et procès-verbaux depuis 2025. Le bulletin n'est pas lu.
  '03155': {
    site: 'https://lurcylevis.fr',
    pages: ['/la-mairie/'],
    quoi: ['les comptes rendus et procès-verbaux du conseil'],
    garder: /\/(?![^/]*bulletin)[^/]*$/i,
    sansLien: ['PV-10-mars-2026'],
  },
  // Huriel : procès-verbaux depuis septembre 2025. Les délibérations sont sur publis2low.adullact.org, dont le
  // robots.txt refuse tous les robots : elles ne sont pas lues.
  '03128': {
    site: 'https://huriel.fr',
    pages: ['/votre-mairie/le-conseil-municipal/documents-administratifs/'],
    quoi: ['les procès-verbaux'],
  },
  // Domérat : listes et procès-verbaux, une page par année, une par séance en 2022. Les délibérations une à une
  // (« del260303-01_… »), près de quatre cents fichiers, ne sont pas lues. La liste du 10 juillet 2025 s'appelle « Registre ».
  '03101': {
    site: 'https://www.domerat.fr',
    pages: [
      '/deliberation/conseils-municipaux-2026/',
      '/deliberation/proces-verbaux-2026/',
      '/deliberation/conseils-municipaux-2025/',
      '/deliberation/proces-verbaux-2025/',
      '/deliberation/conseils-municipaux-2024/',
      '/deliberation/proces-verbaux-2024/',
      '/deliberation/conseils-municipaux-2023/',
      '/deliberation/proces-verbaux/',
      '/deliberation/conseil-municipal-du-17-decembre-2022/',
      '/deliberation/conseil-municipal-du-22-octobre-2022/',
      '/deliberation/conseil-municipal-du-8-juin-2022/',
    ],
    quoi: ['les listes des délibérations', 'les procès-verbaux'],
    garder: /\/(liste|pv|proces|registre)[^/]*$/i,
    sansLien: ['PV_CM250207'],
  },
  // Prémilhat : comptes rendus et procès-verbaux depuis 2024.
  '03211': {
    site: 'https://www.premilhat.fr',
    pages: ['/proces-verbaux'],
    quoi: ['les comptes rendus et procès-verbaux du conseil'],
  },
  // Saint-Victor : comptes rendus de 2021 à février 2022, puis de 2026. Les fichiers sont numérotés ; le 277, au
  // menu de toutes les pages, est une fiche sur le budget.
  '03262': {
    site: 'https://www.saint-victor.org',
    pages: ['/pp-p-v-des-seances-du-c-m.html'],
    quoi: ['les comptes rendus et procès-verbaux du conseil'],
    garder: /\/(?!277\.pdf)[^/]*$/i,
  },
  // Cérilly : comptes rendus depuis 2018. Les listes de concessions du cimetière et les tarifs, sur la même page, ne
  // sont pas lus.
  '03048': {
    site: 'https://mairiecerilly.fr',
    pages: ['/la-mairie/'],
    quoi: ['les comptes rendus du conseil'],
    garder: /\/(compte|cr|pv-seance)[^/]*$/i,
  },
  // Montmarault : procès-verbaux depuis 2020, quatre listes. Les quinze comptes rendus de 2020 à 2022, dont deux sous
  // un nom de numériseur, doublent le procès-verbal de la même séance et ne sont pas lus.
  '03186': {
    site: 'https://www.montmarault.fr',
    pages: ['/comptes-rendus-du-conseil-mairie-montmarault-allier'],
    sansLien: ['1695364612-', '1632466299-'],
    quoi: ['les procès-verbaux', 'les listes des délibérations'],
    garder: /\/(?!\d+-(CR-|Compte-rendu|doc008917|doc005610))[^/]*$/i,
  },
  // Souvigny : procès-verbaux depuis 2023. Une délibération isolée de 2022 n'est pas lue.
  '03275': {
    site: 'https://souvigny.fr',
    pages: ['/mairie-et-services/'],
    quoi: ['les procès-verbaux'],
    garder: /\/(?!delib)[^/]*$/i,
  },
  // Avermes : comptes rendus et procès-verbaux depuis 2013. Les « délibérations » de chaque séance depuis 2023 sont des
  // recueils (14 Mo pour les deux mesurés) : seuls les procès-verbaux sont lus, comme à Gannat. Le bulletin non plus.
  '03013': {
    site: 'https://www.avermes.fr',
    pages: ['/la-mairie/le-conseil-municipal/les-comptes-rendus.html'],
    quoi: ['les comptes rendus et procès-verbaux du conseil'],
    garder: /\/(?![^/]*(d[ée]lib[ée]ration|bulletin))[^/]*$/i,
  },
  // Le Donjon : comptes rendus de 2020 à avril 2022, puis listes et procès-verbaux depuis juillet 2022. La seconde page
  // publie aussi les arrêtés et les autorisations d'urbanisme, au nom des demandeurs : le motif ne nomme donc que ce
  // qui est lu. Neuf listes et procès-verbaux portent un nom de numériseur (« DOC100826.pdf »), relevés un à un.
  '03103': {
    site: 'https://www.mairie-le-donjon.fr',
    pages: ['/le-bulletin-municipal-et-les-comptes-rendus-du-conseil', '/publicite-actes-administratifs'],
    quoi: ['les comptes rendus du conseil', 'les listes des délibérations et les procès-verbaux'],
    garder:
      /\/[^/]*(compte-rendu|liste|pv (?:du |approuv|definitif|\d)|proc[^/]*verbal|DOC(100826(-002)?|240426|150425-001|060225(-001)?|300426|180825|030725)\.pdf)[^/]*$/i,
  },
  // Chantelle : comptes rendus et procès-verbaux depuis 2022. Celui du 28 mars 2025 est déposé deux fois.
  '03053': {
    site: 'https://www.chantelle-bourbonnais.fr',
    pages: ['/cm-conseil-municipal-allier-03'],
    quoi: ['les comptes rendus et procès-verbaux du conseil'],
    garder: /\/(?!1743672657-)[^/]*$/i,
  },
  // Broût-Vernet (IntraMuros) : listes et procès-verbaux depuis 2024. Les titres des pages ne suivent pas les années :
  // « 2023 » porte 2024, « 2025-1 » porte janvier et février 2026. Les délibérations une à une ne sont pas lues.
  '03043': {
    site: 'https://www.brout-vernet.fr',
    pages: [
      '/page/conseils-municipaux-2026',
      '/page/conseils-municipaux-2025-1',
      '/page/conseils-municipaux-2025',
      '/page/conseils-municipaux-2023',
    ],
    quoi: ['les listes des délibérations', 'les procès-verbaux'],
    garder: /\/(\d{4}-\d\d-\d\d-)?(pv|listes?)_[^/]*$/i,
  },
  // Bessay-sur-Allier : comptes rendus et procès-verbaux depuis 2025. Les délibérations de quatre séances de 2025, déjà
  // dites par leur compte rendu, et la seconde copie du procès-verbal du 5 novembre 2025 ne sont pas lues.
  '03025': {
    site: 'https://mairie-bessay-sur-allier.fr',
    pages: ['/mairie/'],
    quoi: ['les comptes rendus et procès-verbaux du conseil'],
    garder: /\/(?!2025\/12\/pv-reunion)\d{4}\/\d\d\/(cr|pv|compte|liste)[^/]*$/i,
  },
  // Neuilly-le-Réal : comptes rendus depuis 2020 ; neuillylereal.fr n'est qu'un cadre vers ce site.
  '03197': {
    site: 'https://neuillylereal.wordpress.com',
    pages: ['/2021/07/01/conseils-municipaux/'],
    sansLien: ['cr-cm-du-11-04-24', 'cr-cm-du-18-10-23', 'cr-cm-du-13-02-24'],
    quoi: ['les comptes rendus du conseil'],
  },
  // Pas encore : Tronget répond 403 dès le robots.txt. Désertines ne répond pas d'ici. Néris-les-Bains lie presque
  // tous ses actes sur Google Drive, puis depuis juin 2025 sur publis2low.adullact.org, dont le robots.txt refuse tous
  // les robots. Le site du Montet est en construction. Jaligny-sur-Besbre n'a pas d'acte du conseil sur les pages lues
  // (constaté le 22 décembre 2026).
  // Pas encore : Ébreuil publie par un partage Nextcloud dont le robots.txt refuse tout et dont les pages se
  // remplissent par script ; Billezois ne répond pas d'ici. Laprugne, Châtelus, Le Mayet-d'École, Saint-Prix,
  // Droiturier, Andelaroche, Servilly, Périgny et Bost n'ont pas de site qui publie ses délibérations ; Lavoine
  // n'en publie pas, Nizerolles s'est arrêtée en 2022.
  // Pas encore : Saint-Germain-des-Fossés et Charmeil ne lient pas leurs PDF depuis la page du conseil, mais
  // renvoient à une page par document, qui n'a pas non plus de lien vers le PDF (Saint-Germain l'affiche par un
  // script, Charmeil n'en montre que la vignette). Cognat-Lyonne (Akamai) oppose une barrière
  // technique ; Hauterive et Saint-Pont ne répondent pas d'ici (constaté le 22 décembre 2026), Saint-Rémy-en-Rollat
  // affiche une erreur de base de données.
  // Pas encore : Cusset publie des procès-verbaux signés et scannés de 66 à 98 pages, à lire quand le coût des
  // autres sera connu. Vichy montre des dossiers Google Drive, sans lien vers un PDF. Arronnes (Cloudflare) et
  // Billy (Akamai) opposent une barrière technique, qu'on ne franchit pas ; Busset aussi sur intramuros.org, mais
  // son site propre est ouvert. Yzeure exige une vérification par JavaScript, une barrière technique. Moulins
  // affiche ses actes par un script de publiact.fr, sans lien vers un PDF. Montluçon, et les archives de
  // Dompierre-sur-Besbre (dematdoc.eu), ne répondent pas d'ici (22 décembre 2026).
  // Châtel-Montagne n'y est pas : son robots.txt ne refuse rien d'utile (les robots
  // d'intelligence artificielle y partagent le groupe de « * »), mais ses actes
  // (« /publicite-des-actes ») sont des fichiers Google Drive qu'un script affiche :
  // la page n'a aucun lien vers un PDF à lire (constaté le 29 novembre 2026).
};

const PRIX: Record<string, [number, number]> = {
  'claude-opus-5-5': [4, 20],
  'claude-sonnet-5-5': [2, 10],
  'claude-haiku-5-5': [0.1, 0.5],
};

/** Les robots d'intelligence artificielle qu'un site peut refuser nommément : surtout l'entraînement des modèles. */
const ROBOTS_IA = ['anthropic-ai', 'claudebot', 'claude-searchbot', 'gptbot', 'ccbot', 'google-extended'];
/**
 * Les agents qui lisent pour le compte d'une personne, et Rouages.fr lui-même (`rouages.fr`, le User-Agent de
 * `lireSite`). Un site qui les refuse refuse exactement l'usage de Rouages.fr : `malgreRobots` ne lève pas ce refus
 * (décision du 17 décembre 2026), et la lecture le signale.
 */
const AGENTS = ['claude-user', 'chatgpt-user', 'perplexity-user', 'rouages', 'rouages.fr'];

export type Acces = 'ouvert' | 'robots' | 'robots-ia' | 'robots-agent';

/** Ce que dit un refus, pour le journal et la page. */
export const REFUS: Record<Exclude<Acces, 'ouvert'>, string> = {
  robots: 'les robots',
  'robots-ia': 'les robots d’intelligence artificielle',
  'robots-agent': 'les assistants qui lisent pour le compte d’une personne (Claude-User, ChatGPT-User…) ou Rouages.fr nommément',
};

/**
 * Ce que le `robots.txt` permet sur un chemin : refusé nommément aux agents qui
 * lisent pour une personne ou à Rouages.fr (`robots-agent`, le plus fort, cherché
 * d'abord), refusé à tous (`robots`), refusé aux robots d'intelligence
 * artificielle (`robots-ia`), ou ouvert.
 * Lecture simple des groupes `User-agent`, `Disallow` et `Allow` : la règle la
 * plus longue l'emporte.
 */
export function acces(robots: string, chemin: string): Acces {
  type Regles = { agents: string[]; refus: string[]; permis: string[] };
  const groupes: Regles[] = [];
  let g: Regles | null = null;
  let dansAgents = false;
  for (const brute of robots.split(/\r?\n/)) {
    const l = brute.replace(/#.*/, '').trim();
    const m = /^([a-z-]+)\s*:\s*(.*)$/i.exec(l);
    if (!m) continue;
    const cle = m[1].toLowerCase();
    const val = m[2].trim();
    if (cle === 'user-agent') {
      if (!g || !dansAgents) {
        g = { agents: [], refus: [], permis: [] };
        groupes.push(g);
      }
      g.agents.push(val.toLowerCase());
      dansAgents = true;
    } else {
      dansAgents = false;
      if (g && cle === 'disallow' && val) g.refus.push(val);
      if (g && cle === 'allow' && val) g.permis.push(val);
    }
  }
  // Un motif de robots.txt : un préfixe, où « * » vaut n'importe quelle suite et « $ » la fin du chemin.
  const motif = (r: string) =>
    new RegExp('^' + r.replace(/[.+?^{}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\\?\$$/, '$'));
  // La règle la plus longue l'emporte, et « Allow » à égalité (RFC 9309, 2.2.2) : Thiers refuse /wp-content/ mais
  // permet /wp-content/uploads/, où sont ses procès-verbaux.
  const plusLongue = (regles: string[]) => Math.max(-1, ...regles.filter((r) => motif(r).test(chemin)).map((r) => r.length));
  const refuse = (x: Regles) => plusLongue(x.refus) > plusLongue(x.permis);
  if (groupes.some((x) => x.agents.some((a) => AGENTS.includes(a)) && refuse(x))) return 'robots-agent';
  if (groupes.some((x) => x.agents.includes('*') && refuse(x))) return 'robots';
  if (groupes.some((x) => x.agents.some((a) => ROBOTS_IA.includes(a)) && refuse(x))) return 'robots-ia';
  return 'ouvert';
}

export const Delib = z.object({
  numero: z.string().describe('Le numéro de la délibération tel qu’imprimé, par exemple « 70/2026 » ; vide s’il n’y en a pas.'),
  objet: z.string().describe('L’intitulé de la délibération tel qu’imprimé, sans nom de personne.'),
  famille: z.number().int().min(0).max(9).describe('La famille d’actes, de 1 à 9 (nomenclature ACTES), 0 si on ne sait pas.'),
  resume: z.string().describe('Pour un procès-verbal : une phrase neutre qui dit ce qui est décidé, avec les montants ; sans aucun nom de personne. Vide pour une liste.'),
  resultat: z.enum(['unanimite', 'adoptee', 'rejetee', 'retiree', 'non_indique']),
  pour: z.number().int().nullable(),
  contre: z.number().int().nullable(),
  abstention: z.number().int().nullable(),
  sur_une_personne: z.boolean().describe('Vrai si la délibération statue sur le cas d’une personne physique (vente à un particulier, aide, recrutement, indemnité nominative…).'),
  page: z.number().int(),
});
export const Reponse = z.object({
  nature: z.enum(['liste', 'proces-verbal', 'autre']),
  seance: z.string().describe('La date de la séance, AAAA-MM-JJ ; vide si absente.'),
  deliberations: z.array(Delib),
});
/**
 * En séance, un PDF qui réunit plusieurs séances (Saint-Bonnet-de-Rochefort, un fichier par année) se date
 * délibération par délibération ; `seance` reste alors vide pour le document.
 */
const DelibDatee = Delib.extend({ seance: z.string().optional() });
const ReponseSession = Reponse.extend({ deliberations: z.array(DelibDatee) });

export const CONSIGNE = `Tu lis un document qu'une commune française publie sur son site : la liste des délibérations d'une séance du conseil municipal, ou son procès-verbal. Le document est souvent scanné.

Relève chaque délibération, dans l'ordre :
- son numéro tel qu'imprimé, et son intitulé tel qu'imprimé ;
- sa famille dans la nomenclature ACTES : ${FAMILLES_ACTES.map((f, i) => `${i + 1} ${f}`).join(' ; ')} ;
- pour un procès-verbal seulement, un résumé d'une phrase, neutre et factuel, qui dit ce que le conseil décide, avec les montants, les durées et les organismes concernés ;
- le résultat et, s'ils sont imprimés, les nombres de voix pour, contre et d'abstentions.

N'écris AUCUN nom de personne, ni d'élu ni de particulier, ni dans l'intitulé ni dans le résumé : écris « le maire », « un adjoint », « un particulier », « un agent ». Les noms d'entreprises, d'associations, d'organismes et de lieux restent. Ne rapporte pas les débats ni qui a voté quoi. Si la délibération porte sur le cas d'une personne, mets sur_une_personne à vrai.

L'approbation du procès-verbal précédent et la désignation du secrétaire de séance ne sont pas des délibérations à relever. N'invente rien : ce qui n'est pas imprimé reste vide ou nul.`;

/** La consigne de la lecture en séance : celle du modèle, et le format de la réponse attendue. */
export const CONSIGNE_SESSION = `# Lecture en séance

Pour chaque \`<id>.pdf\` de ce dossier sans \`<id>.reponse.json\` : lire le PDF (sa lecture par Tesseract,
\`<id>.ocr.txt\`, sert à vérifier un chiffre, pas à remplacer l'image), puis écrire \`<id>.reponse.json\`.

${CONSIGNE}

Format de \`<id>.reponse.json\` (JSON strict) :

{
  "nature": "liste" | "proces-verbal" | "autre",
  "seance": "AAAA-MM-JJ, vide si absente",
  "deliberations": [
    {
      "seance": "AAAA-MM-JJ, seulement si le document réunit plusieurs séances (celle du document reste alors vide)",
      "numero": "tel qu'imprimé, vide s'il n'y en a pas",
      "objet": "intitulé tel qu'imprimé, sans nom de personne",
      "famille": 0 à 9 (0 si on ne sait pas),
      "resume": "procès-verbal seulement, une phrase neutre ; vide pour une liste",
      "resultat": "unanimite" | "adoptee" | "rejetee" | "retiree" | "non_indique",
      "pour": nombre ou null, "contre": nombre ou null, "abstention": nombre ou null,
      "sur_une_personne": true | false,
      "page": numéro de la page du PDF, à partir de 1
    }
  ]
}
`;

export interface DelibLue {
  numero: string;
  objet: string;
  /** Index dans `FAMILLES_ACTES`, -1 si inconnue. */
  famille: number;
  resume: string;
  resultat: 'unanimite' | 'adoptee' | 'rejetee' | 'retiree' | 'non_indique';
  /** Pour, contre, abstentions, contrôlés sur la lecture de Tesseract ; nuls sinon. */
  voix: Decompte | null;
  page: number;
  /** La date de sa séance, quand le document en réunit plusieurs. */
  seance?: string;
}

export interface DocumentLu {
  id: string;
  url: string;
  sha256: string;
  nature: 'liste' | 'proces-verbal' | 'autre';
  seance: string;
  lu: string;
  modele: string;
  cout: number;
  pages: number;
  deliberations: DelibLue[];
  /** Ce que le contrôle a retiré, et pourquoi (sans nom). */
  ecartes: string[];
  /** Un document qu'un humain a récupéré et versé au dépôt, au lieu de la lecture automatique de la page. */
  verse?: 'main';
}

export interface CommuneLue {
  code: string;
  site: string;
  page: string;
  acces: Acces;
  /** Lue malgré le refus du robots.txt, par la déclaration `malgreRobots`. */
  malgre?: boolean;
  verifie: string;
  /** Les documents que la page de la commune annonce et que la dernière lecture n'a pas pu ouvrir. */
  manque?: Echecs;
}

/** Un lien qui ne mène plus à un fichier, un fichier abîmé, un recueil trop long pour être lu, un document en ligne pas encore lu. */
export interface Echecs { morts: number; illisibles: number; longs: number; aLire?: number }
/** Dans quelle catégorie range-t-on un échec ? Une panne de réseau ou de lecture n'est pas un document manquant. */
export const categorieEchec = (msg: string): 'morts' | 'illisibles' | 'longs' | null =>
  / : (?:403|404|410|500)$/.test(msg) ? 'morts' : /pages, au-delà de/.test(msg) ? 'longs' : /Command failed: pdf/.test(msg) ? 'illisibles' : null;

/** Ce que `garder` examine : le chemin du document, ou le paramètre qui le porte (« conseil-municipal.html?file=…/PV.pdf », Vierzon). */
export function cheminDe(url: string): string {
  const u = new URL(url);
  const enParametre = /\.pdf$/i.test(u.pathname) ? undefined : [...u.searchParams.values()].find((v) => /\.pdf$/i.test(v));
  return enParametre ? `/${enParametre}` : decodeURIComponent(u.pathname);
}

/** Une adresse écrite avec des entités HTML (« proc&egrave;s.pdf », Verosvres) : la lettre, non son nom. */
const ACCENTS: Record<string, string> = { grave: '\u0300', acute: '\u0301', circ: '\u0302', uml: '\u0308', cedil: '\u0327' };
const sansEntites = (u: string) =>
  u
    .replace(/&([a-z])(grave|acute|circ|uml|cedil);/gi, (_, l: string, a: string) => (l + ACCENTS[a.toLowerCase()]).normalize('NFC'))
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&(?:rsquo|lsquo);/g, '’')
    .replace(/&amp;/g, '&');

/** Les liens vers des PDF d'une page HTML, en adresses absolues. */
/**
 * L'adresse complète des documents que leur page publie avec une signature à durée limitée (cdn.website-editor.net,
 * Saint-Victor-en-Marche, 2026) : elle sert à les ouvrir, et l'adresse sans signature reste leur identité. Sans
 * signature, le serveur refuse : la source affichée est alors la page de la commune (`sansLienDirect`).
 */
const SIGNEES = new Map<string, string>();
const HOTES_SIGNES = ['cdn.website-editor.net'];
/**
 * Le dossier des fichiers de Saint-Georges (Cantal) renvoie vers celui de son hébergeur, mais l'un de ses serveurs
 * oublie parfois la redirection et répond « Access Denied » (30 décembre 2026) : on demande l'adresse d'arrivée.
 */
const REDIRIGES: [string, string][] = ['https://www.saint-georges-cantal.fr/fs/', 'https://www.omps.fr/fs/'].map((de) => [de, 'https://v-assets.cdnsw.com/fs/']);
export function adresseALire(url: string): string {
  const d = REDIRIGES.find(([de]) => url.startsWith(de));
  return SIGNEES.get(url) ?? (d ? d[1] + url.slice(d[0].length) : url);
}

/** L'adresse dont partent les liens relatifs d'une page : sa balise `<base>`, sinon la page elle-même, comme dans un navigateur. */
export function baseDe(html: string, page: string): string {
  const m = html.match(/<base\s[^>]*href\s*=\s*["']([^"']+)["']/i);
  try {
    return m ? new URL(sansEntites(m[1]), page).toString() : page;
  } catch {
    return page;
  }
}

export function pdfsDe(html: string, base: string): string[] {
  const vus = new Set<string>();
  for (const m of html.matchAll(/href\s*=\s*["']([^"'#]+\.pdf)(\?[^"'#]*\bSignature=[^"'#]*)["']/gi)) {
    try {
      SIGNEES.set(new URL(sansEntites(m[1]), base).toString(), new URL(sansEntites(m[1] + m[2]), base).toString());
    } catch {
      /* adresse illisible */
    }
  }
  for (const m of html.matchAll(/href\s*=\s*["']([^"'#]+\.pdf)(?:[?#][^"']*)?["']/gi)) {
    try {
      vus.add(new URL(sansEntites(m[1]), base).toString());
    } catch {
      /* adresse illisible */
    }
  }
  // Les sites de Neopse servent leurs pièces jointes sans « .pdf » dans l'adresse, et donnent leur type à côté.
  for (const m of html.matchAll(/<a\s[^>]*href="(https:\/\/api\.neopse\.com\/rest\/site\/files\/download\/\d+)"[^>]*data-type="PDF"/gi)) vus.add(m[1]);
  // Le site des Aix-d'Angillon (« document-315.html ») et une présentation plus récente de Neopse ne disent « (PDF … » que dans le texte du lien.
  for (const m of html.matchAll(/<a\s[^>]*href="(document-\d+\.html|https:\/\/api\.neopse\.com\/rest\/site\/files\/download\/\d+)"[^>]*>((?:(?!<\/a>)[\s\S]){0,600})<\/a>/gi)) if (/\(PDF\s/i.test(m[2])) vus.add(new URL(m[1], base).toString());
  // WordPress Download Manager (Aurillac) : le numéro suffit à l'adresse, `refresh` change à chaque visite.
  for (const m of html.matchAll(/data-downloadurl="(https:\/\/[^"?]+\/download\/[^"?/]+\/)\?wpdmdl=(\d+)/gi)) vus.add(`${m[1]}?wpdmdl=${m[2]}`);
  // Le site d'Arpajon-sur-Cère sert ses PDF sous « /fr/media/<nom>/ » ; `garder` y choisit les comptes rendus.
  if (/cab-SlideshowItem/.test(html)) for (const m of html.matchAll(/href="(\/fr\/media\/[^"/?#]+\/)"/gi)) vus.add(new URL(m[1], base).toString());
  for (const u of affichageIntraMuros(html)) vus.add(u);
  // La visionneuse pdf.js (« viewer.html?file=https://…/PV.pdf », Arlebosc) : le document est celui qu'elle montre.
  return [...new Set([...vus].map((u) => (/\/viewer\.html$/i.test(new URL(u).pathname) && new URL(u).searchParams.get('file')?.match(/^https?:\/\/\S+$/)?.[0]) || u))];
}

const MOIS_ECRITS = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'];
/** « 2026-12-14 » pour « … du 14 décembre 2026 », « … du 14.12.2026 » ou « … du 14/12/2026 » ; `''` sans date complète. */
function seanceEcrite(titre: string): string {
  const t = titre.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const m = t.match(/\b(\d{1,2})(?:er)?\s+([a-z]+)\s+(20\d\d)\b/) ?? t.match(/\b(\d{1,2})[./](\d{1,2})[./](20\d\d)\b/);
  if (!m) return '';
  const mois = /^\d/.test(m[2]) ? Number(m[2]) : MOIS_ECRITS.indexOf(m[2]) + 1;
  return mois >= 1 && mois <= 12 ? `${m[3]}-${String(mois).padStart(2, '0')}-${m[1].padStart(2, '0')}` : '';
}

/**
 * L'« affichage légal » d'IntraMuros (Maurs, Vic-le-Comte, 2026) porte ses documents dans les données de la page, sans
 * lien. On en garde les procès-verbaux du conseil et, des seules séances sans procès-verbal, le compte rendu ou, à
 * défaut, les délibérations : les autres diraient deux fois la même chose. Ni ordre du jour, ni arrêté, ni constat.
 */
export function affichageIntraMuros(html: string): string[] {
  const m = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (!m || !m[1].includes('"legalDisplayDocuments"')) return [];
  type Publication = { name?: string; category_name?: string; files?: { file?: string; name?: string }[] };
  const publies = (JSON.parse(m[1]) as { props?: { pageProps?: { legalDisplayDocuments?: Publication[] } } }).props?.pageProps?.legalDisplayDocuments ?? [];
  const fichiers = (motif: RegExp) =>
    publies
      .filter((d) => /^(Procès-verbal|Délibération|Conseil Municipal)$/.test(d.category_name ?? '') && motif.test((d.name ?? '').normalize('NFD').replace(/\p{M}/gu, '')))
      .flatMap((d) => (d.files ?? []).filter((f) => /^https:\/\/files\.appli-intramuros\.com\/.+\.pdf$/i.test(f.file ?? '')).map((f) => ({ url: f.file!, seance: seanceEcrite(f.name ?? '') || seanceEcrite(d.name ?? '') })));
  const pris = fichiers(/^(pv|proces[- ]verb(al|aux)) d.*conseils? municip/i);
  const tenues = new Set(pris.map((f) => f.seance));
  for (const f of fichiers(/^comptes?[- ]rendus? du conseil municip/i)) {
    if (!f.seance || tenues.has(f.seance)) continue;
    tenues.add(f.seance);
    pris.push(f);
  }
  return [...pris, ...fichiers(/deliberations du (conseil|cm)\b/i).filter((f) => f.seance && !tenues.has(f.seance))].map((f) => f.url);
}

/**
 * Une page de LegalView (Montceau-les-Mines, 2026) ne contient aucun lien : elle demande ses documents, en JSON, à
 * une adresse publique du même site. Rend cette adresse pour la page d'un thème, ou `''` pour toute autre page.
 */
export function apiLegalView(page: string): string {
  const m = page.match(/^(https:\/\/www\.saas-legalview\.fr)\/public\/legalview\/([^/]+)\/theme\/([0-9a-f]{24})$/);
  return m ? `${m[1]}/api/public/legalview/org/${m[2]}/theme/${m[3]}` : '';
}

/** Les PDF d'un thème de LegalView, avec leur titre, et les pages de ses sous-thèmes non vides. */
export function themeLegalView(json: string, page: string): { pdfs: { url: string; titre: string }[]; sousThemes: string[] } {
  const d = JSON.parse(json) as { documents?: { _id: string; title?: string; documentType?: string }[]; subThemes?: { _id: string; documentCount?: number }[]; pagination?: { hasMore?: boolean } };
  if (d.pagination?.hasMore) throw new Error('LegalView : thème sur plusieurs pages, non prévu');
  return {
    pdfs: (d.documents ?? []).filter((x) => x.documentType === 'pdf').map((x) => ({ url: new URL(`/api/public/legalview/doc/${x._id}/file`, page).toString(), titre: x.title ?? '' })),
    sousThemes: (d.subThemes ?? []).filter((x) => x.documentCount).map((x) => new URL(x._id, page).toString()),
  };
}

/**
 * La page d'Aubenas (2026) charge ses documents dossier par dossier, en JSON, à une adresse publique du même site
 * (« …/navigationTableau/6691?sujetID=… »). Rend l'adresse du tableau que cite la page, ou `''`.
 */
export const tableauDe = (html: string, page: string): string => {
  const u = html.match(/"(https:\/\/[^"?]+\/navigationTableau\/\d+)"/)?.[1] ?? '';
  return u && new URL(u).origin === new URL(page).origin ? u : '';
};

/** Une réponse de ce tableau : les PDF, avec leur titre, et les adresses des dossiers qu'il ouvre. */
export function lignesDuTableau(json: string, page: string): { pdfs: { url: string; titre: string }[]; dossiers: string[] } {
  const lignes = (JSON.parse(json) as { data?: (string | number)[][] }).data ?? [];
  const seul = (t: string | number) => sansEntites(String(t).replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
  return {
    pdfs: lignes.filter((l) => l[5] === 'acte' && /^https:\/\//.test(String(l[6]))).map((l) => ({ url: String(l[6]), titre: seul(l[0]) })),
    dossiers: lignes.filter((l) => l[5] === 'dossier').map((l) => `${page.split('?')[0]}?sujetID=${Number(l[6])}`),
  };
}

/** Un captcha servi à la place de la page (SiteGround, Massiac, 2026), avec un code 200 : la commune est reportée, et cela se dit. */
export const pageDeControle = (html: string): boolean => /\/\.well-known\/sgcaptcha\//.test(html);

/** Les fiches liées depuis une page : mêmes hôte et motif, sans ancre. */
export function fichesDe(html: string, page: string, motif: RegExp): string[] {
  const vues = new Set<string>();
  for (const m of html.matchAll(/href\s*=\s*["']([^"'#]+)(?:#[^"']*)?["']/gi)) {
    try {
      const u = new URL(m[1].replace(/&amp;/g, '&'), page);
      if (u.origin === new URL(page).origin && motif.test(u.pathname)) vues.add(u.toString());
    } catch {
      /* adresse illisible */
    }
  }
  return [...vues];
}

/** La même adresse, chaque lettre accentuée écrite en deux caractères ; inchangée sans accent. */
export function accentsDecomposes(url: string): string {
  const u = new URL(url);
  try {
    const lu = decodeURIComponent(u.pathname);
    if (lu.normalize('NFD') === lu) return url;
    u.pathname = u.pathname.split('/').map((p) => encodeURIComponent(decodeURIComponent(p).normalize('NFD'))).join('/');
  } catch {
    return url;
  }
  return u.toString();
}

/** L'identifiant d'un document : le nom de son fichier, plié, sans extension. */
export function idDe(url: string): string {
  // LegalView range tous ses PDF sous « …/doc/<identifiant>/file » ; Aurillac et Arpajon-sur-Cère finissent l'adresse par une barre.
  const nom = decodeURIComponent(new URL(url).pathname.replace(/^(\/api\/public\/legalview\/doc\/[^/]+)\/file$/, '$1').replace(/^(\/download\/[^/]+|\/fr\/media\/[^/]+)\/$/, '$1').replace(/^(\/download_file\/[0-9a-f-]{36})\/\d+$/, '$1').split('/').pop() ?? '').replace(/\.pdf$/i, '');
  const base = plier(nom).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 90) || createHash('sha256').update(url).digest('hex').slice(0, 16);
  const suffixe = SUFFIXES.get(url);
  return suffixe ? `${base}-${suffixe}` : base;
}

/**
 * Les documents d'une commune dont le nom de fichier en recouvre un autre (« liste-des-deliberations.pdf » dans
 * deux dossiers de téléversement) : leur identifiant prend un suffixe tiré de l'adresse. Celui qui est déjà rangé
 * sous le nom seul le garde, pour n'être pas relu.
 */
const SUFFIXES = new Map<string, string>();
export function departager(urls: string[], dossier: string) {
  const groupes = new Map<string, string[]>();
  for (const u of urls) {
    SUFFIXES.delete(u);
    const id = idDe(u);
    groupes.set(id, [...(groupes.get(id) ?? []), u]);
  }
  for (const [id, membres] of groupes) {
    if (membres.length < 2) continue;
    const fichier = join(dossier, `${id}.json`);
    const garde = existsSync(fichier) ? (JSON.parse(readFileSync(fichier, 'utf8')) as { url?: string }).url : undefined;
    for (const u of membres) if (!memeAdresse(u, garde ?? '') && accentsDecomposes(u) !== garde) SUFFIXES.set(u, createHash('sha256').update(u).digest('hex').slice(0, 8));
  }
}

/** Au-delà, ce n'est plus un procès-verbal mais un recueil avec ses annexes : jusqu'à 1 616 pages à Commentry.
 * En séance, sans coût par page, la limite est plus haute : des villes publient leurs débats en plus de cent pages. */
const PAGES_MAX = process.argv.includes('--session') ? 1200 : 120;

/** Un seul fil par page : à plusieurs communes lues à la fois, les fils de Tesseract se disputent les processeurs. */
const tesseract = (image: string, mode: string, options: string[] = []) =>
  execFileSync('tesseract', [image, '-', '-l', 'fra', '--dpi', '300', '--psm', mode, ...options], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
    maxBuffer: 1 << 26,
    env: { ...process.env, OMP_THREAD_LIMIT: '1' },
  });

/** La part des points sombres d'une image PGM (huit bits), sur un échantillon. */
export function encre(pgm: Uint8Array): number {
  let sombres = 0, vus = 0;
  for (let i = 64; i < pgm.length; i += 7, vus++) if (pgm[i] < 128) sombres++;
  return sombres / Math.max(1, vus);
}

/** Une image PGM (P5, huit bits) tournée d'un quart de tour, vers la droite (90) ou vers la gauche (270). */
export function tournerPgm(pgm: Uint8Array, sens: 90 | 270): Uint8Array {
  const tete = /^P5\s+(\d+)\s+(\d+)\s+255\s/.exec(Buffer.from(pgm.subarray(0, 64)).toString('latin1'));
  if (!tete) throw new Error('image PGM inattendue.');
  const [l, h] = [Number(tete[1]), Number(tete[2])];
  const source = pgm.subarray(tete[0].length);
  const debut = Buffer.from(`P5\n${h} ${l}\n255\n`, 'latin1');
  const sortie = new Uint8Array(debut.length + l * h);
  sortie.set(debut);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < l; x++) {
      const [nx, ny] = sens === 90 ? [h - 1 - y, x] : [y, l - 1 - x];
      sortie[debut.length + ny * h + nx] = source[y * l + x];
    }
  return sortie;
}

/** La part des petits mots du français dans une page : un cinquième à un tiers d'un texte, presque rien d'une page
 * lue à l'envers. « à » ne compte pas : c'est aussi ce que Tesseract voit dans le bruit. */
export function petitsMots(page: string): number {
  const mots = page.toLowerCase().split(/[^a-zà-ÿ]+/).filter(Boolean);
  return mots.filter((m) => /^(de|du|des|la|le|les|et|au|en|un|une|par|pour)$/.test(m)).length / Math.max(1, mots.length);
}

/** Une page presque vide passe. */
export function lisible(page: string): boolean {
  return page.replace(/\s/g, '').length < 100 || petitsMots(page) >= 0.12;
}

/** La surface des images de chaque page, en pouces carrés, d'après `pdfimages -list`. Une résolution illisible compte
 * pour une page entière. Un masque de transparence double son image : il ne compte pas. */
export function surfacesImages(liste: string): Map<number, number> {
  const s = new Map<number, number>();
  for (const l of liste.split('\n').slice(2)) {
    const c = l.trim().split(/\s+/);
    if (c.length < 14 || c[2] === 'smask') continue;
    const aire = (Number(c[3]) / Number(c.at(-4))) * (Number(c[4]) / Number(c.at(-3)));
    s.set(Number(c[0]), (s.get(Number(c[0])) ?? 0) + (Number.isFinite(aire) ? aire : 999));
  }
  return s;
}

/** Une page porte son propre texte si aucune image n'en couvre plus d'un douzième (une page A4 fait 97 pouces carrés) :
 * au-delà, une partie du texte peut être dans l'image, et le texte caché d'un scan est lui-même une reconnaissance.
 * Une page courte (des signatures) n'est crue que dans un document dont le reste a son texte : ailleurs, ses lettres
 * peuvent être des dessins. */
export function pageNumerique(texte: string, aire: number, courte = false): boolean {
  return aire < 8 && (courte || texte.replace(/\s/g, '').length >= 200) && lisible(texte);
}

/**
 * Le texte que le PDF contient, page par page, `null` pour une page à lire par Tesseract. Ce texte est celui que la
 * commune a publié : il contrôle mieux qu'une reconnaissance de caractères. La décision se prend page par page : un
 * grand logo ou une annexe scannée ne renvoie pas tout le document à Tesseract.
 */
function texteNumerique(pdf: string, pages: number): (string | null)[] {
  const lire = (cmd: string, args: string[]) => execFileSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] });
  try {
    const aires = surfacesImages(lire('pdfimages', ['-list', pdf]));
    const textes = lire('pdftotext', ['-layout', pdf, '-']).split('\f').slice(0, pages);
    if (textes.length !== pages) return Array(pages).fill(null);
    const fourni = textes.join('').length > 600 * pages;
    return textes.map((t, i) => (pageNumerique(t, aires.get(i + 1) ?? 0, fourni) ? t : null));
  } catch {
    return Array(pages).fill(null);
  }
}

/** Les textes venus du document lui-même : en séance, ils se lisent à la place de l'image. */
const NUMERIQUES = new WeakSet<string[]>();
/** Dans un document en partie scanné, les pages qui ont leur propre texte. */
const PROPRES = new WeakMap<string[], boolean[]>();

/** Le texte du document, page par page, en mémoire seulement : le sien s'il en a un, sinon la lecture de Tesseract. */
export function ocr(octets: Uint8Array): string[] {
  const dossier = mkdtempSync(join(tmpdir(), 'delib-'));
  try {
    writeFileSync(join(dossier, 'd.pdf'), octets);
    const pages = Number(/^Pages:\s+(\d+)/m.exec(execFileSync('pdfinfo', [join(dossier, 'd.pdf')], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }))?.[1] ?? 0);
    if (pages > PAGES_MAX) throw new Error(`${pages} pages, au-delà de ${PAGES_MAX} : un recueil avec ses annexes, non lu.`);
    const numerique = texteNumerique(join(dossier, 'd.pdf'), pages);
    if (numerique.every((x) => x !== null)) {
      NUMERIQUES.add(numerique as string[]);
      return numerique as string[];
    }
    // En PGM, non en PNG : les mêmes pixels, sans la compression, qui prenait l'essentiel du temps de rendu.
    // Une page à la fois : un procès-verbal de trois cents pages en image prendrait trois gigaoctets.
    const textes = Array.from({ length: pages }, (_, i) => {
      if (numerique[i] !== null) return numerique[i]!;
      const image = join(dossier, 'p.pgm');
      execFileSync('pdftoppm', ['-r', '300', '-gray', '-f', String(i + 1), '-l', String(i + 1), '-singlefile', join(dossier, 'd.pdf'), join(dossier, 'p')]);
      const page = tesseract(image, '4');
      const courte = (t: string) => t.replace(/\s/g, '').length < 100;
      // Presque rien de lu : une page blanche ou de signatures, ou bien une page couchée. L'encre les départage.
      if (lisible(page) && !(courte(page) && encre(readFileSync(image)) > 0.01)) return page;
      // Une page scannée à l'envers ou couchée : le mode 1 cherche d'abord son sens. On garde la plus lisible.
      const redressee = tesseract(image, '1');
      if (lisible(redressee) && !courte(redressee)) return redressee;
      // Une page couchée au texte rare : le mode 1 n'en trouve pas le sens. On la tourne nous-mêmes, d'un côté puis
      // de l'autre (listes de Saint-Jean-de-Muzols et de Sampzon, 2025-2026).
      const pgm = readFileSync(image);
      const lectures = [page, redressee];
      for (const sens of [90, 270] as const) {
        writeFileSync(image, tournerPgm(pgm, sens));
        lectures.push(tesseract(image, '4'));
        if (lisible(lectures.at(-1)!) && !courte(lectures.at(-1)!)) return lectures.at(-1)!;
      }
      if (courte(page)) return page;
      return lectures.reduce((a, b) => (petitsMots(b) > petitsMots(a) ? b : a));
    });
    PROPRES.set(textes, numerique.map((x) => x !== null));
    return textes;
  } finally {
    rmSync(dossier, { recursive: true, force: true });
  }
}

/** La première page relue avec un seuil calculé zone par zone : une date imprimée dans un cadre de couleur échappe
 * au seuil unique de la page (Saint-Victor, 2026). Ne sert qu'à la date de séance. */
export function entete(octets: Uint8Array): string {
  const dossier = mkdtempSync(join(tmpdir(), 'delib-'));
  try {
    writeFileSync(join(dossier, 'd.pdf'), octets);
    execFileSync('pdftoppm', ['-r', '300', '-gray', '-l', '1', '-singlefile', '-png', join(dossier, 'd.pdf'), join(dossier, 'p')]);
    return tesseract(join(dossier, 'p.png'), '4', ['-c', 'thresholding_method=2']);
  } finally {
    rmSync(dossier, { recursive: true, force: true });
  }
}

/** Le texte plié pour comparer : minuscules, sans accents, espaces simples. */
const aplatir = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’'`]/g, ' ').replace(/\s+/g, ' ');
/** Les chiffres d'un texte, groupes de milliers recollés : « 214 113,60 » → « 214113,60 ». */
const chiffres = (s: string) => s.replace(/(\d)[\s  .](?=\d{3}\b)/g, '$1');

/** Les mots de la langue courante, relevés en minuscules dans les délibérations lues (`mots-courants.json`). */
const MOTS_COURANTS = new Set((JSON.parse(readFileSync(new URL('./mots-courants.json', import.meta.url), 'utf8')) as { m: string }).m.split(' '));
/** Des prénoms que `estUnPrenomCourant` tient aussi pour des mots : à côté d'un nom, ce sont des prénoms. */
const PRENOMS_MOTS = new Set('pierre claire rose noel olive marin marine florence mathieu cecile aime constant constance ange grace juste prosper victoire aurore fleur modeste fortune prudence blanche toussaint urbain paris'.split(' '));
const prenom = (mot: string) => mot.split(/[\s-]+/).every((x) => estUnPrenomCourant(x) || PRENOMS_MOTS.has(plier(x)));

/** Les communes du département, par leur premier mot : « Nevers » ou « Montceau », sur la ligne des présents, est la ville. */
const lieuxDuDepartement = new Map<string, Set<string>>();
export function lieuxDe(code: string): Set<string> {
  const dep = code.slice(0, code.startsWith('97') ? 3 : 2);
  if (!lieuxDuDepartement.has(dep)) {
    const f = join(RACINE, 'public', 'territoires', 'index.json');
    const { c: communes = [], deps = {} } = existsSync(f) ? (JSON.parse(readFileSync(f, 'utf8')) as { c?: [string, string, ...unknown[]][]; deps?: Record<string, string> }) : {};
    lieuxDuDepartement.set(dep, new Set([...communes.filter(([c]) => c.startsWith(dep)).map(([, nom]) => nom), ...Object.values(deps)].map(plier).map((n) => (/^(?:l[ea]s?|saint|sainte)[ -]/.test(n) ? n : n.split(/[\s-]+/)[0])).filter((n) => !/\s/.test(n))));
  }
  return lieuxDuDepartement.get(dep)!;
}

/**
 * Les noms de personnes que le document porte, d'après la lecture de
 * Tesseract, plus les élus que le site connaît déjà. Un mot de l'intitulé ou du
 * résumé qui en est un les fait retirer.
 *
 * Deux degrés. **Sûr** : le mot suit une civilité, touche un prénom dans la
 * liste des présents, ou est le nom d'un élu connu ; il reste, même s'il est
 * aussi un mot de la langue (M. Petit). **Faible** : il est seulement sur une
 * ligne de présence ou de pouvoir ; il tombe si c'est un mot courant, un
 * prénom, ou une commune du département. « Nombre de présents : 12 » ou
 * « Ville de Nevers » faisaient sans cela disparaître des intitulés sans nom.
 */
export function nomsDu(texte: string, elus: string[], lieux: Set<string> = new Set()): Set<string> {
  const surs = new Set<string>();
  const faibles = new Set<string>();
  /** Range une suite de mots à majuscule de la même ligne : « Jean PETIT », « PETIT Jean », « Mme LE GOFF ». */
  const ranger = (suite: string[], civilite: boolean) => {
    suite.forEach((n, i) => {
      const voisinPrenom = [suite[i - 1], suite[i + 1]].some((v) => v && prenom(v));
      const estPrenom = prenom(n);
      // « M. BERNARD », « BERNARD Paul » : le prénom est un nom de famille ; « M. Paul DURAND » : il ne l'est pas.
      const sur = estPrenom ? (i === 0 && civilite && (!suite[1] || prenom(suite[1]))) || (voisinPrenom && n === n.toUpperCase()) : voisinPrenom || (i === 0 && civilite) || (civilite && i === 1 && suite[0].length <= 3);
      for (const x of plier(n).split(/[\s-]+/)) if (x.length >= 3) (sur ? surs : faibles).add(x);
    });
  };
  for (const m of texte.matchAll(/\b(?:M\.?|Mme|Mlle|Monsieur|Madame|Mademoiselle|MM\.?|MME|MLLE|MONSIEUR|MADAME)[ \t]*\n?[ \t]*((?:[A-ZÀ-Ý][A-Za-zÀ-ÿ'-]+[ \t]*){1,3})/g)) ranger(m[1].trim().split(/[ \t]+/), true);
  // Une ligne de présence, et celles qui la suivent jusqu'à la ligne vide.
  let presence = false;
  // « Prime de pouvoir d'achat », « donne pouvoir au maire », « poste de secrétaire de mairie » ne nomment personne.
  const matiere = /pouvoirs?\s+(?:d.\s?achat|de police|(?:sp[ée]ciaux\s+)?(?:au|du|à|a)\s+(?:m\.?\s|monsieur\s|madame\s)?(?:le\s+|la\s+)?maire)|(?:donne|donnent|donner|d[ée]l[ée]gations?\s+de)\s+(?:tous?\s+)?pouvoirs?|secr[ée]taires?\s+(?:g[ée]n[ée]rale?s?\s+)?(?:de|des)\s+mairies?/i;
  for (const l of texte.split('\n')) {
    // La liste des présents court sur plusieurs lignes ; elle s'arrête à la ligne vide ou à la rubrique suivante.
    if (!l.trim() || /d[ée]lib[ée]ration|lesquels|vote|ordre du jour/i.test(l)) presence = false;
    const seule = /secr[ée]taire|pouvoir|procuration/i.test(l) && !(matiere.test(l) && !/\b(?:M\.|Mme|Mlle|MM\.|Monsieur|Madame)\s+(?!le\b|la\b|l['’])[A-ZÀ-Ý]/.test(l));
    if (/pr[ée]sents?\s*:|excus[ée]s?\s*:|absents?\s*:/i.test(l)) presence = true;
    if (!presence && !seule) continue;
    if (seule && !/pr[ée]sents?\s*:|excus[ée]s?\s*:|absents?\s*:/i.test(l)) presence = false;
    for (const s of l.match(/[A-ZÀ-Ý][A-Za-zÀ-ÿ'-]+(?:[ \t]+[A-ZÀ-Ý][A-Za-zÀ-ÿ'-]+)*/g) ?? []) ranger(s.split(/[ \t]+/), false);
  }
  // Un mot que le document écrit aussi en minuscules est un mot de la langue, si rien d'autre n'en fait un nom.
  const minuscules = new Set((texte.match(/(?<!\p{L})\p{Ll}[\p{L}-]{2,}/gu) ?? []).map(plier));
  const connus = new Set(elus.map(plier).filter((x) => x.length >= 3));
  const noms = new Set<string>([...connus, ...surs]);
  for (const x of faibles) if (!MOTS_COURANTS.has(x) && !minuscules.has(x) && !prenom(x) && !lieux.has(x)) noms.add(x);
  // Les mots de la langue courante qu'une ligne de présence porte aussi.
  for (const commun of ['presents', 'present', 'excuse', 'excuses', 'absent', 'absents', 'secretaire', 'seance', 'pouvoir', 'monsieur', 'madame', 'maire', 'adjoint', 'adjointe', 'conseil', 'municipal', 'neant', 'votes', 'exprimes', 'procuration', 'donne', 'les', 'des']) noms.delete(commun);
  // Le vocabulaire des intitulés, qu'une colonne voisine de la liste des présents y fait entrer.
  for (const x of VOCABULAIRE) if (!connus.has(x)) noms.delete(x);
  // Un mot que le document fait précéder d'un article n'est pas un nom de famille : « l'Allier », « la Prime », « au Centre ».
  for (const m of texte.matchAll(/(?<!\p{L})(?:l['’]|(?:la|les|au|aux) )(\p{Lu}[\p{L}-]{2,})/gu)) if (m[1] && !connus.has(plier(m[1]))) noms.delete(plier(m[1]));
  return noms;
}

/** Les mots des intitulés de délibération et les territoires de la région : jamais, ici, le nom de quelqu'un. */
const VOCABULAIRE = (
  'accord achat adhesion adjoints administratif administration affectation affaires agence agents agglomeration amenagement annexe annule annulation approbation arrete assainissement associations attribution autorisation autorisent avenant avis ' +
  'batiment batiments budget budgets cantine ccas cdg centre cession changement choix classement comite commission commissions communal communale communaute commune communes compte comptes confondues conseillere contrat convention conventions creation credits ' +
  'decision delegation delegations deliberation deliberations demande demandes departement departemental depenses designation detr devis directeur division eau eclairage ecole ecoles effectifs elagage election emploi emplois energies entretien epci exceptionnelle exercice ' +
  'finances fixation fonds fonctionnement france general generale gestion groupement indemnites informations instauration investissement location mairie maintenance marche mise modification nomination ordre parcelle participation personnel plan pmr police poste pour prefet prefecture prime prise programme projet public ' +
  'questions rapport recettes recrutement redacteur regime reglement regional remplacement renouvellement restes resultat resultats revision rifseep rpqs sdis secretariat service services siel signature sivom social sps statuts subvention subventions syndicat tableau tarif tarifs taux taxe taxes terrain toutes transfert travaux ttc une urbanisme vente versement vidange virement voirie vote votes ' +
  'agedi alliade amo atsem axa axians batigere caf ccfe cdd cdc cee cfu cgct chu clect cnas cnp dexia dgd dgfip dsil edf enedis epf evolis fdaec feader fic fiphfp fsil grdf groupama hlm leader lfa lidl npnru opac opah payfip plu plui psmv qpv rdc rgpd rodp rpi sanofi scot sde siaep sieeen sieg sig sitiv smaf smeal spl sydel sydesl syder syme tdf vmc zac ' +
  'allier alpes ardeche ardeches arnon arverne auvergne beaujolais berry boischaut bourbonnais bourgogne bresse cantal cher chatelguyon combraille combrailles creuse cotiere dombes forez gier jarez limagne livradois loire lyonnais montagne morge morvan nievre pilat puisaye forterre puy puy-de-dome rhone roannais sancerrois sancy saone sauldre semene sioule sologne velay vivarais volcans'
).split(' ');

/**
 * Un lieu public garde le nom qu'on lui a donné en hommage : « avenue Jean Jaurès » ne nomme pas l'élu qui s'appelle
 * Jean. Ôte ces noms avant de chercher ceux des présents ; « la maison de », « la propriété de » n'y sont pas.
 */
/** « Maison » n'y est pas : « préemption : maison Durand » nomme un particulier. */
const MOTS_DE_LIEU = (() => {
  const mots = "rue avenue boulevard place allée impasse chemin quai square pont parc stade gymnase école collège lycée musée médiathèque bibliothèque salle espace résidence centre foyer crèche piscine halle groupe site secteur quartier conservatoire usine association club mjc spl caf groupe\\ scolaire centre\\ social centre\\ sportif complexe\\ sportif".split(/(?<!\\) /).map((m) => m.replace('\\', ''));
  const formes = mots.flatMap((m) => m.split(' ').length > 1 ? [m, m.replace(/(\p{L}+)/gu, '$1s')] : [m, `${m}s`]);
  const sansAccent = (m: string) => m.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const casse = (m: string) => [m, m[0].toUpperCase() + m.slice(1), m.toUpperCase(), sansAccent(m).toUpperCase(), sansAccent(m[0]).toUpperCase() + m.slice(1)];
  return [...new Set([...formes.flatMap(casse), 'Amis de', "Amis d'", 'amis de', "amis d'", 'AMIS DE'])].sort((a, b) => b.length - a.length).join('|');
})();
/** Jusqu'à trois mots de ce nom-là, sans enjamber un destinataire : « LOCATION SALLE A DURAND ». */
const APRES_MOT_DE_LIEU = new RegExp(
  `(?<!\\p{L})(${MOTS_DE_LIEU})(?: (?:maternelles?|élémentaires?|primaires?|publiques?|communale?s?|municipale?s?|polyvalente|MATERNELLES?|[ÉE]L[ÉE]MENTAIRES?|PRIMAIRES?|PUBLIQUES?|COMMUNALE?S?|MUNICIPALE?S?|POLYVALENTE))*(?: (?:du|de la|de|des|DU|DE LA|DE|DES))? ?[«"“]? ?(?!(?:A|À|AU|AUX|PAR|POUR|AVEC|ET|VENTE|CESSION)\\b)\\p{Lu}[\\p{L}'’-]*(?: (?!(?:A|À|AU|AUX|PAR|POUR|AVEC|ET|VENTE|CESSION)(?!\\p{L}))(?:(?:du|de|de la|DU|DE|DE LA) )?\\p{Lu}[\\p{L}'’-]*){0,2}`,
  'gu',
);
const sansLieux = (t: string) =>
  t.replace(APRES_MOT_DE_LIEU, '$1')
    // Une commune : « Saint Martin de Boisy », « la commune de Commentry », « communauté de communes du Pays d'Urfé ».
    .replace(/(?<!\p{L})(?:S(?:ain)?te?|SAINTE?|STE?)\.?[ -]\p{Lu}[\p{L}'’-]*(?: (?:de|des|du|d['’]) ?(?:la |l['’])?\p{Lu}[\p{L}'’-]*)?/gu, ' ')
    .replace(/(?<!\p{L})([Cc]ommunes?|[Cc]ommunauté de communes)(?: déléguée)?(?: du [Pp]ays)? (?:de |d['’]|du |des )(?:la |le |les |l['’])?\p{Lu}[\p{L}'’-]*(?: \p{Lu}[\p{L}'’-]*)?/gu, '$1');

/** Devant un mot qui est aussi un mot de la langue, un prénom ou une commune, ce qui en fait le nom de quelqu'un : « vente PETIT », « consorts Roche ». */
const DEVANT_NOM =
  /(?<!\p{L})(?:m|mr|mme|consorts?|famille|[ée]poux|succession|indivision|h[ée]ritiers|propri[ée]t[ée]|propri[ée]taires?|vente|cession|[ée]change|acquisition|terrain|parcelles?|bail|locataire|affaire|contentieux|litige|dossier|demande|remboursement|mandat|d[ée]l[ée]gation|recrutement|indemnisation|contre|envers)\.? $/iu;

/** Ce qui, dans un intitulé, nomme quelqu'un : une civilité, un particulier, ou les mots qui sont le nom d'un présent ou d'un élu. */
export function pourquoiNomme(t: string, noms: Set<string>, lieux: Set<string> = new Set()): string[] {
  if (nommeUnePersonne(t)) return ['civilité'];
  if (nommeUnParticulier(t)) return ['particulier'];
  const u = sansLieux(t);
  return [...u.matchAll(/(?<![\p{L}])\p{Lu}[\p{L}-]{2,}/gu)]
    .filter((m) => {
      const x = aplatir(m[0]);
      if (!noms.has(x)) return false;
      const ambigu = MOTS_COURANTS.has(x) || lieux.has(x) || prenom(x);
      if (!ambigu) return true;
      const [avant, apres] = [u.slice(0, m.index), u.slice(m.index + m[0].length)];
      // « loué à Martin » finit sur le nom ; « à Petit prix » continue, et « à Nevers » dit un lieu.
      return DEVANT_NOM.test(avant) || (!lieux.has(x) && /(?<!\p{L})(?:à|a|et|par|pour|de) $/iu.test(avant) && !/^[ ’'-]?\p{L}/u.test(apres) && (prenom(x) || /(?<!\p{L})(?:à|par|pour) $/iu.test(avant)));
    })
    .map((m) => m[0]);
}

/**
 * La désignation d'élus par le conseil : ses représentants dans un organisme, les membres de ses commissions, le maire
 * et ses adjoints. Son intitulé se garde s'il ne nomme personne (décision du 2 janvier 2027) ; son résumé, non. Un
 * agent, un habitant, un juré ou un référent désigné n'est pas un élu, et une protection fonctionnelle n'est pas une
 * désignation.
 */
export function designationDElus(objet: string): boolean {
  const t = aplatir(objet);
  const designe = /\b(?:designations?|designer|elections?|elire|nominations?|remplacements?|renouvellements?)\b/;
  const elus = /\b(?:representants?|delegue(?:e?s)?|(?:conseillers?|elus?) (?:municipa|communautair|referent|correspondant)\w*|membres?|commissions?|administrateurs?|maires?|adjoints?|elue?s?|syndicats?|correspondante?s? (?:\w+ ){0,2}(?:defense|incendie)|presidente?s? de (?:la )?seance)\b/;
  const autre =
    /\b(?:agents?|directeurs?|directrices?|personnel|recrut\w*|protection fonctionnelle|avocats?|notaires?|habitants?|citoyens?|usagers?|benevoles?|personnes? qualifiees?|personnalites?|particuliers?|deontolog\w*|jures?|jury|assises|impots? directs?|ccid|recens\w*|quartiers?|consultatif|extra municipale?|jeunes|enfants|regisseurs?|secretaire general|laureats?|locataires?|candidats? (?:au|a l|pour)|dpo|protection des donnees|assistants?|stagiaires?|indemnit\w*|salaires?|contentieux|litige|salariee?s?|demissions?|demissionnaires?|deces|decedee?s?|maladie|sante|revocation|retrait|signer|signature|signataire|permis|declaration prealable|parcelles?|cession|vente)\b/;
  const mots = t.replace(/[^a-z0-9]+/g, ' ');
  return designe.test(mots) && elus.test(mots) && !autre.test(mots);
}

/**
 * Le contrôle de ce que le modèle a lu, sur la lecture de Tesseract. Exporté
 * pour `scripts/verifier-deliberations-lues.ts`.
 */
export function controler(
  lues: z.infer<typeof DelibDatee>[],
  pagesOcr: string[],
  noms: Set<string>,
  lieux: Set<string> = new Set(),
): { deliberations: DelibLue[]; ecartes: string[] } {
  const texte = aplatir(chiffres(pagesOcr.join('\n')));
  const ecartes: string[] = [];
  const deliberations: DelibLue[] = [];
  // Chaque décompte imprimé ne vaut que pour une délibération.
  const restants = new Map<string, number>();
  const compter = (motif: RegExp) => (texte.match(motif) ?? []).length;
  const prendre = (cle: string, motif: RegExp) => {
    const n = restants.has(cle) ? restants.get(cle)! : compter(motif);
    if (n <= 0) return false;
    restants.set(cle, n - 1);
    return true;
  };
  const nommeQuelquun = (t: string) => pourquoiNomme(t, noms, lieux).length > 0;
  const motsRetrouves = (t: string, seuil: number) => {
    const mots = aplatir(t).split(/[^a-z0-9]+/).filter((m) => m.length >= 4);
    return !mots.length || mots.filter((m) => texte.includes(m)).length / mots.length >= seuil;
  };
  // « 7 640, 55 € » : une espace après la virgule, avant deux décimales.
  const texteNombres = `${texte} ${texte.replace(/(\d) ?([,.]) (?=\d{2}(?!\d))/g, '$1$2')}`;
  const nombresRetrouves = (t: string) =>
    (chiffres(t).match(/\d+(?:[,.]\d+)?/g) ?? []).every((n) => texteNombres.includes(n) || texteNombres.includes(n.replace('.', ',')) || texteNombres.includes(n.replace(',', '.')));

  for (const d of lues) {
    const etiquette = d.numero || `page ${d.page}`;
    let numero = d.numero.trim();
    if (numero && !numeroRetrouve(numero, texte)) {
      ecartes.push(`${etiquette} : numéro absent de la lecture de Tesseract, retiré`);
      numero = '';
    }
    let objet = d.objet.trim();
    let resume = d.resume.trim();
    if (d.sur_une_personne && designationDElus(objet)) {
      resume = '';
      ecartes.push(`${etiquette} : désignation d'élus, gardée sans résumé`);
    } else if (d.sur_une_personne) {
      objet = '';
      resume = '';
      ecartes.push(`${etiquette} : porte sur une personne, compté sans objet ni résumé`);
    }
    if (objet && nommeQuelquun(objet)) {
      objet = '';
      ecartes.push(`${etiquette} : l'intitulé nomme quelqu'un, retiré`);
    }
    if (objet && !(motsRetrouves(objet, 0.6) && nombresRetrouves(objet))) {
      objet = '';
      ecartes.push(`${etiquette} : intitulé introuvable dans la lecture de Tesseract, retiré`);
    }
    if (resume && nommeQuelquun(resume)) {
      resume = '';
      ecartes.push(`${etiquette} : le résumé nomme quelqu'un, retiré`);
    }
    if (resume && !nombresRetrouves(resume)) {
      resume = '';
      ecartes.push(`${etiquette} : un nombre du résumé est absent de la lecture de Tesseract, résumé retiré`);
    }
    // Un résumé reformule, mais avec les mots du document : la moitié au moins doit s'y retrouver.
    if (resume && !motsRetrouves(resume, 0.5)) {
      resume = '';
      ecartes.push(`${etiquette} : résumé trop éloigné de la lecture de Tesseract, retiré`);
    }
    let voix: DelibLue['voix'] = null;
    const decompte = [d.pour, d.contre, d.abstention];
    if (voixLisibles(decompte)) {
      // « Pour : 17, contre : 2, abstention : 0 », ou « 17 voix pour, 2 voix contre et 0 abstention » : les trois nombres
      // dans la même forme, sinon le « 17 pour, 2 contre » de l'une confirmerait un « pour 2 » de l'autre.
      const apres = (mot: string, n: number) => new RegExp(`${mot}[^a-z0-9]{0,5}${n === 0 ? '[0o]{1,3}' : `0?${n}`}\\b`, 'g');
      const avant = (mot: string, n: number) => new RegExp(`(?<!\\d)(?<!\\d[,.])(?:${nombreDit(n)})\\)?\\s*(?:voix|votes?|suffrages?|bulletins?)?\\s*[«»"(]?\\s*${mot}\\b`, 'g');
      const forme = (nom: string, motif: typeof apres) => {
        // Un nombre que le document n'imprime pas n'est ni cherché ni inventé : « 40 pour, 12 contre », sans abstention.
        const mots: [string, string, number | null][] = [['p', 'pour', d.pour], ['c', 'contre', d.contre], ['a', '(?:abstentions?|abst|absentions?)', d.abstention]];
        const cles = mots.flatMap(([lettre, mot, n]): [string, RegExp][] => (n === null ? [] : [[`${nom}${lettre}${n}`, motif(mot, n)]]));
        return cles.every(([cle, m]) => (restants.get(cle) ?? compter(m)) > 0) && cles.every(([cle, m]) => prendre(cle, m));
      };
      const ok = (d.contre !== null && d.abstention !== null || partielImprime(decompte, pagesOcr.slice(d.page - 1, d.page + 1))) && (forme('apres', apres) || forme('avant', avant));
      if (ok) voix = decompte;
      else ecartes.push(`${etiquette} : décompte des voix absent de la lecture de Tesseract, retiré`);
    }
    // Les mots par lesquels un conseil dit ce résultat : un refus s'écrit plus souvent « refuse » ou « avis défavorable » que « rejeté ».
    const temoins: Record<DelibLue['resultat'], RegExp> = {
      unanimite: /unanim/,
      adoptee: /adopt|approuv|accept|valid|autoris|majorit|\bdecid|accord|(?<!de)favorable/,
      rejetee: /rejet|refus|defavorable|\bs.oppose|\bne (?:souhaite|donne|desire|veut|retient|valide|approuve|se prononce) pas|\bn.(?:accepte|autorise|approuve|adhere|est) pas|pas (?:donner|de) suite|\bne pas\b|\bconseil(?: municipal)? vote (?:donc )?contre/,
      retiree: /retir|retrait|report|ajourn|differe|\bsurs/,
      non_indique: /./,
    };
    let resultat = d.resultat;
    // Un décompte confirmé dit le résultat à lui seul.
    const parVoix = voix && voix[1] !== null && ((resultat === 'adoptee' && voix[0] > voix[1]) || (resultat === 'rejetee' && voix[0] < voix[1]));
    if (!parVoix && !temoins[resultat].test(texte)) {
      ecartes.push(`${etiquette} : résultat « ${resultat} » absent de la lecture de Tesseract, retiré`);
      resultat = 'non_indique';
    }
    if (!numero && !objet && !resume && d.famille === 0) {
      ecartes.push(`${etiquette} : rien de vérifiable, écarté`);
      continue;
    }
    // La séance s'ouvre avant la délibération, ou sur sa page : une date imprimée plus loin ne la confirme pas.
    const seance = d.seance ? seanceVerifiee(d.seance, pagesOcr.slice(0, d.page)) : '';
    if (d.seance && !seance) ecartes.push(`${numero || `page ${d.page}`} : date de séance ${d.seance} absente de la lecture de Tesseract, retirée`);
    deliberations.push({ numero, objet, famille: d.famille - 1, resume, resultat, voix, page: d.page, ...(seance ? { seance } : {}) });
  }
  return { deliberations, ecartes };
}

/** Un numéro d'acte se retrouve dans le texte par ses lettres et ses chiffres, dans l'ordre : « DE_2025_38 » se lit
 * souvent « DE 2025 38 ». Un numéro plus long n'en confirme pas un plus court. */
export function numeroRetrouve(numero: string, texte: string): boolean {
  const morceaux = aplatir(numero).match(/[a-z]+|\d+/g);
  if (!morceaux) return false;
  const debut = /\d/.test(morceaux[0]) ? '(?<!\\d)' : '(?<![a-z])';
  const fin = /\d/.test(morceaux.at(-1)!) ? '(?!\\d)' : '(?![a-z])';
  return new RegExp(debut + morceaux.join('[^a-z0-9]{0,3}') + fin).test(aplatir(texte));
}

/** La date de séance n'est gardée que si Tesseract la lit aussi, en lettres ou en chiffres. */
export function seanceVerifiee(seance: string, pagesOcr: string[]): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(seance);
  if (!m) return '';
  const texte = aplatir(pagesOcr.join('\n'));
  const MOIS = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'];
  const j = String(Number(m[3]));
  // « 1er » que Tesseract lit « 1° » : le petit « er » en exposant devient un degré.
  const er = j === '1' ? '(?:er|[°"”]{1,2})?' : '(?:er)?';
  // « O5 juin » : un zéro lu comme la lettre O. « 25FÉVRIER 2026 », « OCTOBRE2017 » : une espace perdue.
  const enLettres = new RegExp(`\\b[0o]?${j}${er}\\s*${MOIS[Number(m[2]) - 1]}\\s*(?:${m[1]}|deux mil)`).test(texte);
  // « 28/07/2020 », « 28/7/2020 », « 14 / 10 /2020 ».
  const enChiffres = new RegExp(`\\b0?${j}\\s?[./]\\s?0?${Number(m[2])}\\s?[./]\\s?(?:${m[1]}|${m[1].slice(2)})\\b`).test(texte);
  // « L'an deux mil vingt-six, le mercredi 09 décembre », « l'an deux mille seize, le premier décembre » : l'année
  // en lettres avant le jour, écrit en chiffres ou en lettres. Le procès-verbal officiel de l'élection du maire écrit
  // « le vingt du mois de mars ».
  const an = anneeEnLettres(Number(m[1]));
  const lettres = (s: string) => s.replace(/[ -]/g, '[ -]');
  const jour = `(?:0?${j}${er}|${lettres(jourEnLettres(Number(m[3])))})`;
  const anAvant =
    an !== '' &&
    new RegExp(`\\bdeux[ -]mil(?:le)?[ -]${lettres(an)}\\b[^.]{0,60}?\\b${jour}\\s+(?:du mois d(?:e |.\\s?))?${MOIS[Number(m[2]) - 1]}\\b`).test(texte);
  // « Séance du vingt quatre novembre deux mil vingt trois » : tout en lettres. « Quatre » n'y est pas le jour, ni
  // « vingt » l'année.
  const toutLettres =
    an !== '' &&
    new RegExp(
      `(?<!\\bvingt[ -]|\\bdix[ -]|\\bet )\\b${lettres(jourEnLettres(Number(m[3])))}[ -]${MOIS[Number(m[2]) - 1]} deux[ -]mil(?:le)?[ -]${lettres(an)}\\b(?![ -](?:et un|un|deux|trois|quatre|cinq|six|sept|huit|neuf)\\b)`,
    ).test(texte);
  // L'identifiant de l'acte transmis en préfecture porte la date de la décision : 003-210300018-20261209-…
  const actes = new RegExp(`\\b\\d{3}-\\d{9}-${m[1]}${m[2]}${m[3]}-`).test(texte);
  return enLettres || enChiffres || anAvant || toutLettres || actes ? seance : '';
}

/** La date lue sur l'image est aussi celle que la commune a mise dans le nom de son fichier : « PV-23-01-2023.pdf »,
 * « Liste-deliberation_CM241012.pdf ». Le nom confirme une date lue, il n'en donne jamais une : il arrive qu'il se trompe. */
export function seanceDuNom(seance: string, url: string): boolean {
  const m = /^(\d{2})(\d{2})-(\d{2})-(\d{2})$/.exec(seance);
  if (!m) return false;
  let nom = url.split('/').pop() ?? '';
  try { nom = decodeURIComponent(decodeURIComponent(nom)); } catch { /* un « % » isolé : le nom tel quel */ }
  nom = aplatir(nom).replace(/[_+.\s-]+/g, ' ');
  const [, siecle, an, mois, jour] = m;
  const j = Number(jour);
  const enLettres = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'][Number(mois) - 1];
  return new RegExp(
    `(?<!\\d)(?:0?${j}(?:er)? ?${enLettres} ?(?:${siecle})?${an}|${jour} ?${mois} ?(?:${siecle})?${an}|(?:${siecle})?${an} ?${mois} ?${jour})(?!\\d)`,
  ).test(nom);
}

/** L'adresse d'un fichier qui nomme quelqu'un avec sa civilité (« installation-de-Mme-… », Royat, 2026). */
export function adresseNominative(url: string): boolean {
  const nom = plier(decodeURIComponent(new URL(url).pathname.split('/').pop() ?? '')).replace(/[_%+]/g, ' ');
  return /(?:^|[^a-z])(?:mme|mlle|mr|monsieur|madame|mademoiselle)[^a-z0-9]+(?!le |la |les |l |maire)[a-z]{2,}/.test(nom) || /(?:^|[^a-z])(?:consorts|epoux|indivision)[^a-z0-9]+(?!le |la |les |l |de |du |des |et )[a-z]{3,}/.test(nom) || /(?:^|[^a-z])(?:de|a|par|avec|contre) m[-. ]+[a-z]{3,}/.test(nom.replace(/-/g, ' '));
}

/** Pour, contre, abstentions ; null pour un nombre que le document n'imprime pas. */
export type Decompte = [number, number | null, number | null];

/**
 * Un décompte qui se montre : les voix pour, et au moins l'un des deux autres nombres. Un « 52 pour » seul ne dit rien
 * de plus que le résultat, et un « 1 contre » seul laisserait croire le reste (décision du 2 janvier 2027).
 */
export const voixLisibles = (v: unknown): v is Decompte => {
  const entier = (n: unknown) => Number.isInteger(n) && (n as number) >= 0;
  return Array.isArray(v) && v.length === 3 && entier(v[0]) && v.slice(1).every((n) => n === null || entier(n)) && v.slice(1).some(entier);
};

/**
 * Un décompte partiel se confirme plus strictement qu'un décompte entier, où trois nombres se tiennent : les deux
 * nombres se suivent sur la page, et celui que la lecture dit absent n'est pas imprimé à côté — sinon elle l'a oublié,
 * ou elle a pris « 24 pour, 7 abstentions » pour sept voix contre (Roche-la-Molière, 2016).
 */
export function partielImprime(v: Decompte, pages: string[]): boolean {
  const texte = pages.join(' ').replace(/\s+/g, ' ');
  const mots = ['pour\\b', 'contre(?:\\(s\\))?', 'abst(?:entions?|ention\\(s\\))?'];
  const motif = (i: number, n: string) => `(?:(?<!\\d)0?${n}\\)?[^\\p{L}\\d]{0,3}(?:voix|votes?)?[^\\p{L}\\d]{0,3}${mots[i]}|${mots[i]}[^\\p{L}\\d]{0,5}0?${n}(?!\\d))`;
  const places = (i: number) => [...texte.matchAll(new RegExp(motif(i, String(v[i])), 'giu'))].map((m) => [m.index, m.index + m[0].length]);
  const dit = v[1] === null ? 2 : 1;
  const absent = new RegExp(motif(3 - dit, '\\d{1,3}'), 'iu');
  // Le passage le plus serré est celui du vote : un autre, plus loin dans la page, ne le rachète pas.
  const passages = places(0)
    .flatMap(([a, b]) => places(dit).map(([c, d]) => [Math.min(a, c), Math.max(b, d)]))
    .sort((x, y) => x[1] - x[0] - (y[1] - y[0]));
  if (passages.length === 0) return false;
  const [debut, fin] = passages[0];
  return fin - debut < 400 && !absent.test(texte.slice(Math.max(0, debut - 25), fin + 260));
}

/** Deux lectures d'un même vote : chacune complète l'autre ; 0 si elles se contredisent. */
export function accorderVoix(a: Decompte, b: Decompte): Decompte | 0 {
  if (a.some((n, i) => n !== null && b[i] !== null && n !== b[i])) return 0;
  return [a[0], a[1] ?? b[1], a[2] ?? b[2]];
}

/** Un nombre de voix en chiffres ou en lettres : 1 → « 1|01|un|une », 0 → « 0|00|zero|aucune? ». */
function nombreDit(n: number): string {
  const lettres = n === 0 ? 'zero|aucune?' : n === 1 ? 'une?' : n < 100 ? anneeEnLettres(2000 + n).replace(/[ -]/g, '[ -]') : '';
  // Tesseract lit souvent le zéro comme la lettre O : « O abstention », « 0O ».
  return [n === 0 ? '(?<![a-z])[0o]{1,3}' : `0?${n}`, lettres].filter(Boolean).join('|');
}

/** Le jour du mois en lettres, comme l'écrit un procès-verbal : 1 → « premier », 21 → « vingt et un ». */
export function jourEnLettres(jour: number): string {
  return jour === 1 ? 'premier' : anneeEnLettres(2000 + jour);
}

/** 2026 → « vingt-six », 2000 → « » (« deux mil » seul), au-delà de 2099 rien. */
export function anneeEnLettres(annee: number): string {
  const n = annee - 2000;
  if (n < 1 || n > 99) return '';
  const U = ['', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze',
    'treize', 'quatorze', 'quinze', 'seize'];
  const D = ['', 'dix', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante', 'quatre-vingt', 'quatre-vingt'];
  if (n <= 16) return U[n];
  if (n < 20) return `dix-${U[n - 10]}`;
  const d = Math.floor(n / 10);
  let u = n % 10;
  if (d === 7 || d === 9) u += 10;
  if (u === 0) return d === 8 ? 'quatre-vingts' : D[d];
  if (u === 1 && d !== 8 && d !== 9) return `${D[d]} et ${u === 1 ? 'un' : U[u]}`;
  if (u === 11 && d === 7) return 'soixante et onze';
  return `${D[d]}-${u < 17 ? U[u] : `dix-${U[u - 10]}`}`;
}

export function elusDe(code: string): string[] {
  const dep = code.slice(0, code.startsWith('97') ? 3 : 2);
  const lire = (jeu: string) => {
    const f = join(RACINE, 'public', 'territoires', 'dep', `${dep}-${jeu}.json`);
    return existsSync(f) ? (JSON.parse(readFileSync(f, 'utf8')) as { c?: Record<string, unknown> }).c?.[code] : undefined;
  };
  // `elus` : le maire, [prénom, nom, prise de fonction, année] ; `conseils` : les conseillers, [prénom, nom, année], et les adjoints, [fonction, prénom, nom, …]. Seuls les noms servent.
  const maire = lire('elus') as string[] | undefined;
  const conseil = lire('conseils') as { m?: string[][]; a?: string[][] } | undefined;
  return [...new Set([maire?.[1], ...(conseil?.m ?? []).map((m) => m[1]), ...(conseil?.a ?? []).map((a) => a[2])].flatMap((nom) => (typeof nom === 'string' ? nom.split(/[\s-]+/) : [])).filter((x) => x.length >= 3))];
}

/**
 * Qui lit le document. Par défaut, le modèle par l'API (le workflow, payant). En séance (`--session`), la lecture
 * est faite dans une session de Claude Code : le script dépose le PDF et sa lecture par Tesseract dans
 * `.cache/lecture-session/<commune>/`, la session écrit à côté `<id>.reponse.json` au format de `Reponse`, en
 * suivant `CONSIGNE`, et une seconde passe la reprend. Dans les deux cas, la réponse passe par les mêmes
 * contrôles (`controler`, `seanceVerifiee`) : un chiffre ou une date absents de Tesseract sont retirés, un nom
 * de personne aussi.
 */
export interface Lecteur {
  /** Les octets déjà déposés, pour ne pas télécharger deux fois. */
  octets?: (code: string, url: string) => Uint8Array | undefined;
  /** La lecture de Tesseract déjà faite, pour ne pas la refaire. */
  ocr?: (code: string, url: string) => string[] | undefined;
  /** La réponse, ou `null` si elle n'est pas encore écrite (le document attend la session). */
  lire: (o: { octets: Uint8Array; url: string; code: string; pagesOcr: string[]; dire: (m: string) => void }) => Promise<{ r: z.infer<typeof ReponseSession>; cout: number; modele: string } | null>;
}

export const SESSION = join(RACINE, '.cache', 'lecture-session');
const baseSession = (code: string, url: string) => join(SESSION, code, idDe(url));

/** La même adresse, au protocole près : le site des Vans donne ses liens tantôt en https, tantôt en http. */
export const memeAdresse = (a: string, b: string) => a.trim().replace(/^http:/i, 'https:') === b.trim().replace(/^http:/i, 'https:');

/** Le dépôt de séance est-il bien celui de cette adresse ? */
const deposeDe = (code: string, url: string) => {
  const base = baseSession(code, url);
  return existsSync(`${base}.url`) && memeAdresse(readFileSync(`${base}.url`, 'utf8'), url);
};

export const lecteurSession: Lecteur = {
  octets: (code, url) => (deposeDe(code, url) && existsSync(`${baseSession(code, url)}.pdf`) ? new Uint8Array(readFileSync(`${baseSession(code, url)}.pdf`)) : undefined),
  ocr: (code, url) => (deposeDe(code, url) && existsSync(`${baseSession(code, url)}.ocr.json`) ? JSON.parse(readFileSync(`${baseSession(code, url)}.ocr.json`, 'utf8')) : undefined),
  lire: async ({ octets, url, code, pagesOcr }) => {
    const base = baseSession(code, url);
    if (deposeDe(code, url) && existsSync(`${base}.reponse.json`)) return { r: ReponseSession.parse(JSON.parse(readFileSync(`${base}.reponse.json`, 'utf8'))), cout: 0, modele: 'session' };
    mkdirSync(join(SESSION, code), { recursive: true });
    writeFileSync(`${base}.pdf`, octets);
    writeFileSync(`${base}.url`, url + '\n');
    writeFileSync(`${base}.ocr.json`, JSON.stringify(pagesOcr));
    writeFileSync(`${base}.${NUMERIQUES.has(pagesOcr) ? 'texte' : 'ocr'}.txt`, pagesOcr.map((t, i) => `=== page ${i + 1} ===${PROPRES.get(pagesOcr)?.[i] ? ' texte du document' : ''}\n${t}`).join('\n'));
    return null;
  },
};

/** Retire les fichiers de séance d'un document lu et versé. */
export function nettoyerSession(code: string, url: string) {
  const base = baseSession(code, url);
  for (const ext of ['.pdf', '.url', '.ocr.json', '.ocr.txt', '.texte.txt', '.reponse.json']) rmSync(base + ext, { force: true });
}

const lecteurApi = (modele: string): Lecteur => ({
  lire: async ({ octets, dire }) => {
    const { zodOutputFormat } = await import('@anthropic-ai/sdk/helpers/zod');
    const prix = PRIX[modele];
    if (!prix) throw new Error(`Modèle « ${modele} » sans prix connu : ajoutez-le à PRIX.`);
    const rep = await appelerApi((client) => client.messages.parse({
    model: modele,
    max_tokens: 16000,
    system: CONSIGNE,
    messages: [
      {
        role: 'user',
        content: [
          { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: Buffer.from(octets).toString('base64') } },
          { type: 'text', text: 'Relève les délibérations de ce document.' },
        ],
      },
    ],
    output_config: { format: zodOutputFormat(Reponse), effort: 'low' },
  }), dire);
    const u = rep.usage;
    const cout = ((u.input_tokens + (u.cache_creation_input_tokens ?? 0) * 1.25) * prix[0] + u.output_tokens * prix[1]) / 1e6;
    if (rep.stop_reason !== 'end_turn' || !rep.parsed_output) throw new Error(`réponse inutilisable (${rep.stop_reason}).`);
    return { r: rep.parsed_output, cout, modele };
  },
});

export async function lireDocument(url: string, code: string, modele: string, dire: (m: string) => void, verse?: Uint8Array, lecteur: Lecteur = lecteurApi(modele)): Promise<DocumentLu | null> {
  let adresse = url;
  const octets = verse ?? lecteur.octets?.(code, url) ?? await lireSite(adresseALire(url)).catch(async (e) => {
    // Isserpent, 2026 : le lien écrit « é » en un caractère, le fichier s'appelle « e » suivi de son accent. Le
    // lien de la commune ne s'ouvre donc pas, mais le document est là : c'est son adresse vraie qui se publie.
    adresse = accentsDecomposes(url);
    if (adresse === url || !/: 404$/.test(e instanceof Error ? e.message : String(e))) throw e;
    return lireSite(adresse, 1).catch(() => {
      throw e;
    });
  });
  const pagesOcr = lecteur.ocr?.(code, url) ?? ocr(octets);
  const lu = await lecteur.lire({ octets, url, code, pagesOcr, dire });
  if (!lu) return null;
  const { r, cout } = lu;
  modele = lu.modele;
  const { deliberations, ecartes } = controler(r.deliberations, pagesOcr, nomsDu(pagesOcr.join('\n'), elusDe(code), lieuxDe(code)), lieuxDe(code));
  const seance = seanceVerifiee(r.seance, pagesOcr) || (r.seance ? seanceVerifiee(r.seance, [entete(octets)]) : '') || (seanceDuNom(r.seance, url) ? r.seance : '');
  if (r.seance && !seance) ecartes.push(`date de séance ${r.seance} absente de la lecture de Tesseract, retirée`);
  dire(`  ${idDe(url)} : ${r.nature}, ${pagesOcr.length} pages, ${deliberations.length} délibérations, ${ecartes.length} retraits, ${cout.toFixed(3)} $.`);
  return {
    id: idDe(url),
    url: adresse,
    sha256: createHash('sha256').update(octets).digest('hex'),
    nature: r.nature,
    seance,
    lu: new Date().toISOString().slice(0, 10),
    modele,
    cout: Math.round(cout * 10000) / 10000,
    pages: pagesOcr.length,
    deliberations,
    ecartes,
    ...(verse ? { verse: 'main' as const } : {}),
  };
}

/** Une erreur de `lireSite` qui dit l'absence du fichier (4xx), et non une panne. */
export const robotsAbsent = (e: unknown) => /: 4\d\d$/.test(e instanceof Error ? e.message : String(e));

/** Ce document est-il déjà rangé à cette adresse exacte ? */
function dejaRangee(dossier: string, url: string): boolean {
  const f = join(dossier, `${idDe(url)}.json`);
  return existsSync(f) && memeAdresse((JSON.parse(readFileSync(f, 'utf8')) as { url: string }).url, url);
}

/** Lit les documents nouveaux des communes, jusqu'au plafond. */
export async function lire(codes: string[], plafond: number, limite: number, modele: string, dire: (m: string) => void, deja = new Set<string>(), lecteur?: Lecteur): Promise<number> {
  let depense = 0;
  let lus = 0;
  /** En séance : les documents déposés pour la session, qui attendent leur réponse. */
  let attente = 0;
  for (const code of codes) {
    const c = COMMUNES[code];
    if (!c) {
      dire(`${code} : commune absente de COMMUNES, ignorée.`);
      continue;
    }
    const dossier = join(DONNEES, code);
    mkdirSync(dossier, { recursive: true });
    // Le robots.txt de chaque hôte, lu une fois : celui du site pour ses pages, et celui de l'hôte de chaque
    // document, que la page désigne parfois ailleurs (IntraMuros les sert depuis files.appli-intramuros.com).
    // Un robots.txt absent (4xx) ne refuse rien ; injoignable (5xx, réseau), il ne dit pas s'il refuse
    // (RFC 9309, 2.3.1) : la commune est alors reportée, plutôt que lue à tort ou dite bloquée à tort.
    const robotsDe = new Map<string, Promise<string>>();
    const accesDe = async (u: string) => {
      const o = new URL(u).origin;
      if (!robotsDe.has(o))
        robotsDe.set(o, lireSite(`${o}/robots.txt`, 2).then((x) => new TextDecoder().decode(x), (e) => {
          if (robotsAbsent(e)) return '';
          throw e;
        }));
      return acces(await robotsDe.get(o)!, new URL(u).pathname);
    };
    const pages = c.pages.map((p) => new URL(p, c.site).toString());
    let injoignable = '';
    const relevés = await Promise.all(pages.map(accesDe)).catch((e) => ((injoignable = `${e instanceof Error ? e.message : String(e)} (robots.txt)`), [] as Acces[]));
    const pagesPermises = !injoignable && (relevés.every((a) => a === 'ouvert') || (!!c.malgreRobots && !relevés.includes('robots-agent')));
    const urls: string[] = [];
    if (pagesPermises) {
      const aLire = [...pages];
      for (let i = 0; i < aLire.length && i < 300; i++) {
        const p = aLire[i];
        try {
          // Une fiche que le robots.txt refuse n'est pas ouverte, sauf refus levé pour la commune (jamais un refus nommé).
          const a: Acces = i < pages.length ? 'ouvert' : await accesDe(p);
          if (a !== 'ouvert' && (!c.malgreRobots || a === 'robots-agent')) {
            (relevés as Acces[]).push(a);
            continue;
          }
          const legalview = apiLegalView(p);
          const html = new TextDecoder().decode(await lireSite(legalview || p));
          if (pageDeControle(html)) throw new Error(`${p} : page de contrôle anti-robot, qui ne se franchit pas`);
          if (legalview) {
            const theme = themeLegalView(html, p);
            for (const s of theme.sousThemes) if (!aLire.includes(s)) aLire.push(s);
            // L'adresse d'un document n'y dit rien : `garder` se lit sur son titre.
            urls.push(...theme.pdfs.filter((d) => !c.garder || c.garder.test(d.titre)).map((d) => d.url));
          }
          const tableau = tableauDe(html, p);
          if (tableau && !aLire.includes(tableau)) aLire.push(tableau);
          if (/\/navigationTableau\/\d+(\?|$)/.test(p)) {
            const lu = lignesDuTableau(html, p);
            for (const d of lu.dossiers) if (!aLire.includes(d)) aLire.push(d);
            urls.push(...lu.pdfs.filter((d) => !c.garder || c.garder.test(d.titre)).map((d) => d.url));
            continue;
          }
          if (c.fiches) for (const f of fichesDe(html, baseDe(html, p), c.fiches)) if (!aLire.includes(f)) aLire.push(f);
          urls.push(...pdfsDe(html, baseDe(html, p)).map((u) => (c.enHttps ? u.replace(/^http:/, 'https:') : u)).filter((u) => !c.garder || c.garder.test(cheminDe(u))));
        } catch (e) {
          injoignable = e instanceof Error ? e.message : String(e);
          break;
        }
        await new Promise((ok) => setTimeout(ok, 1000));
      }
    }
    // Le même fichier lié avec et sans « www. », en http et en https (Ambierle, 2026) : une seule fois, à l'adresse déjà lue.
    const lies = new Map<string, string>();
    for (const u of urls) {
      const cle = u.replace(/^https?:\/\/(www\.)?/, '');
      if (!lies.has(cle) || dejaRangee(dossier, u)) lies.set(cle, u);
    }
    let documents = [...lies.values()];
    // L'adresse d'un document est publiée avec lui : si elle nomme quelqu'un, le document reste de côté.
    const nominatives = documents.filter(adresseNominative);
    if (nominatives.length) dire(`${code} : ${nominatives.length} documents écartés, l'adresse de leur fichier nomme une personne.`);
    documents = documents.filter((u) => !adresseNominative(u));
    // Une page permise ne suffit pas : un robots.txt peut refuser le dossier des documents (`/images/` de Joomla).
    // Un hôte de documents injoignable ne dit pas s'il refuse : ses documents attendent, ceux des autres hôtes se
    // lisent (Ferrières-sur-Sichon, le 22 décembre 2026 : trois liens vers un serveur disparu sur soixante).
    if (!injoignable && documents.length) {
      const lus = await Promise.all(documents.map((u) => accesDe(u).catch((e) => (e instanceof Error ? e : new Error(String(e))))));
      const pannes = documents.filter((_, i) => lus[i] instanceof Error);
      if (pannes.length === documents.length) injoignable = `${(lus[0] as Error).message} (robots.txt)`;
      else if (pannes.length)
        dire(`${process.env.GITHUB_ACTIONS ? '::warning title=Hôte injoignable::' : '⚠ '}${code} : ${pannes.length} documents non lus, leur hôte ne répond pas (${[...new Set(pannes.map((u) => new URL(u).host))].join(', ')}).`);
      documents = documents.filter((_, i) => !(lus[i] instanceof Error));
      relevés.push(...lus.filter((a): a is Acces => !(a instanceof Error)));
    }
    // Un site en panne (503 à Molles, le 21 décembre 2026) ne fait pas tomber la lecture des autres communes :
    // celle-ci est reportée à la lecture suivante, et sa fiche reste celle de la dernière lecture réussie.
    if (injoignable) {
      dire(`${process.env.GITHUB_ACTIONS ? '::warning title=Site injoignable::' : '⚠ '}${code} : ${injoignable} — commune reportée à la prochaine lecture.`);
      continue;
    }
    const pire = relevés.find((a) => a === 'robots-agent') ?? relevés.find((a) => a !== 'ouvert') ?? 'ouvert';
    // Un refus des agents qui lisent pour une personne, ou de Rouages.fr, n'est jamais levé : il se signale.
    const malgre = pire !== 'ouvert' && pire !== 'robots-agent' && !!c.malgreRobots;
    if (pire === 'robots-agent') {
      dire(`${process.env.GITHUB_ACTIONS ? '::warning title=Refus des assistants::' : '⚠ '}${code} : le robots.txt de ${c.site} refuse ${REFUS[pire]}. Pages non lues${c.malgreRobots ? ', malgré la déclaration malgreRobots, qui ne lève pas ce refus' : ''} ; un document récupéré par une personne peut être versé dans a-lire/.`);
    }
    const fiche: CommuneLue = { code, site: c.site, page: new URL(c.pages[0], c.site).toString(), acces: pire, ...(malgre ? { malgre } : {}), verifie: new Date().toISOString().slice(0, 10) };
    writeFileSync(join(dossier, 'commune.json'), JSON.stringify(fiche, null, 2) + '\n');
    const refus = pire === 'ouvert' ? '' : REFUS[pire];
    // Les documents versés à la main d'abord : un humain les a récupérés, la page n'est pas lue pour eux.
    const versement = join(dossier, 'a-lire');
    for (const nom of existsSync(versement) ? readdirSync(versement).filter((f) => f.toLowerCase().endsWith('.pdf')) : []) {
      if (depense >= plafond || lus >= limite) break;
      const source = join(versement, `${nom}.url`);
      const url = existsSync(source) ? readFileSync(source, 'utf8').trim() : '';
      if (!/^https?:\/\//.test(url)) {
        dire(`  ${nom} : versé sans son adresse d'origine (${nom}.url), non lu.`);
        continue;
      }
      try {
        const d = await lireDocument(url, code, modele, dire, new Uint8Array(readFileSync(join(versement, nom))), lecteur);
        if (!d) {
          attente++;
          continue;
        }
        if (lecteur === lecteurSession) nettoyerSession(code, url);
        writeFileSync(join(dossier, `${d.id}.json`), JSON.stringify(d, null, 2) + '\n');
        rmSync(join(versement, nom));
        rmSync(source);
        depense += d.cout;
        lus++;
      } catch (e) {
        dire(`  ${nom} : échec — ${e instanceof Error ? e.message : String(e)}`);
      }
    }
    if (pire !== 'ouvert' && !malgre) {
      dire(`${code} : le robots.txt du site refuse ${refus}, pas de lecture des pages (voir \`malgreRobots\`).`);
      continue;
    }
    if (malgre) dire(`${code} : le robots.txt refuse ${refus} ; pages déclarées lues malgré tout — ${c.malgreRobots}`);
    departager(documents, dossier);
    const nouveaux = documents.filter((u) => !existsSync(join(dossier, `${idDe(u)}.json`)) && !deja.has(`${code}/${idDe(u)}`));
    // En session, les documents déjà lus se rangent d'abord : un téléchargement en panne ne les retient pas.
    if (lecteur === lecteurSession) {
      const rang = (u: string) => (deposeDe(code, u) && existsSync(`${baseSession(code, u)}.reponse.json`) ? 0 : 1);
      nouveaux.sort((a, b) => rang(a) - rang(b));
    }
    dire(`${code} : ${documents.length} documents, ${nouveaux.length} nouveaux.`);
    const manque: Echecs = { morts: 0, illisibles: 0, longs: 0 };
    const noter = () => {
      if (manque.morts + manque.illisibles + manque.longs) writeFileSync(join(dossier, 'commune.json'), JSON.stringify({ ...fiche, manque }, null, 2) + '\n');
    };
    for (const url of nouveaux) {
      if (depense >= plafond || lus + attente >= limite) {
        dire(`Plafond atteint (${depense.toFixed(2)} $, ${lus} documents) : la suite à la prochaine lecture.`);
        return lus;
      }
      if (Date.now() > FIN_LECTURE) {
        dire(`Temps de lecture écoulé (${lus} documents, ${depense.toFixed(2)} $) : la suite à la prochaine lecture.`);
        return lus;
      }
      try {
        const d = await lireDocument(url, code, modele, dire, undefined, lecteur);
        if (!d) {
          attente++;
          continue;
        }
        if (lecteur === lecteurSession) nettoyerSession(code, url);
        writeFileSync(join(dossier, `${d.id}.json`), JSON.stringify(d, null, 2) + '\n');
        depense += d.cout;
        lus++;
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        dire(`  ${idDe(url)} : échec — ${msg}`);
        const categorie = categorieEchec(msg);
        if (categorie) manque[categorie]++;
        noter();
        if (/\b(401|403)\b/.test(msg)) {
          process.exitCode = 1;
          return lus;
        }
      }
      await new Promise((ok) => setTimeout(ok, 1000));
    }
  }
  dire(`Lecture finie : ${lus} documents, ${depense.toFixed(2)} $${attente ? ` ; ${attente} déposés dans ${SESSION}, en attente de leur lecture en séance` : ''}.`);
  return lus;
}

/**
 * Une délibération sur la page : [date de séance, numéro, famille, intitulé,
 * résumé, résultat, voix ou 0, document, page]. Le résultat : u unanimité, a
 * adoptée, r rejetée, w retirée, '' non indiqué.
 */
export type LigneDelib = [string, string, number, string, string, string, Decompte | 0, number, number];

export interface DeliberationsCommune {
  /** La page de la commune où elles se lisent. */
  page: string;
  /** Toutes les pages lues, chacune avec ce qu'elle publie : les sources à citer. */
  sources: [string, string][];
  /** Pourquoi le site n'est pas lu, s'il ne l'est pas. */
  bloque: '' | 'robots' | 'robots-ia' | 'robots-agent';
  /** Le refus du robots.txt passé outre par la déclaration `malgreRobots`, que la page dit. */
  malgre: '' | 'robots' | 'robots-ia';
  /**
   * Les documents lus : adresse, nature (l liste, p procès-verbal), date de la séance, et, quand le site les donne,
   * le jour de la mise en ligne et celui d'un dépôt antérieur que le nom du fichier garde.
   */
  docs: [string, string, string, string?, string?][];
  d: LigneDelib[];
  /** Ce qu'on sait qu'il manque : documents non ouverts, lus sans date de séance sûre, et remarques. Absent s'il ne manque rien. */
  manque?: Echecs & { sansDate: number; notes: string[] };
}

/** Ce qui manque et que seule une lecture a relevé (pages absentes d'un scan) : une phrase par document. */
const REMARQUES = JSON.parse(readFileSync(new URL('./deliberations-manques.json', import.meta.url), 'utf8')) as Record<string, string[]>;

const RESULTAT: Record<DelibLue['resultat'], string> = { unanimite: 'u', adoptee: 'a', rejetee: 'r', retiree: 'w', non_indique: '' };

/** Les mots d'un intitulé, pliés, sans les petits mots ni le pluriel : pour reconnaître une même délibération. */
const motsObjet = (t: string) => new Set(aplatir(chiffres(t)).split(/[^a-z0-9]+/).filter((m) => m.length > 2 || /\d/.test(m)).map((m) => (/\d/.test(m) ? m : m.replace(/s$/, ''))));
/** La part des mots du plus court des deux intitulés qu'on retrouve dans l'autre (0 si l'un est vide). */
export function ressemblance(a: string, b: string): number {
  const [x, y] = [motsObjet(a), motsObjet(b)];
  const [court, long] = x.size <= y.size ? [x, y] : [y, x];
  if (!court.size) return 0;
  // Deux intitulés qui portent des nombres différents (« décision modificative n° 2 » et « n° 3 ») ne se confondent pas.
  const nombres = (m: Set<string>) => [...m].filter((w) => /\d/.test(w));
  if (nombres(x).length && nombres(y).length && !nombres(x).some((n) => y.has(n))) return 0;
  return [...court].filter((m) => long.has(m)).length / court.size;
}

/**
 * L'écart entre les numéros d'un document et ceux déjà connus pour la séance,
 * mesuré sur chaque intitulé presque identique (null quand il n'y en a pas) :
 * une lecture peut décaler une partie des numéros seulement.
 */
export function ecartsDe(items: { numero: string; objet: string }[], connues: LigneDelib[]): (number | null)[] {
  return items.map((x) => {
    const n = /^(\d+)\/\d{4}$/.exec(x.numero.replace(/\s/g, ''));
    if (!n || !x.objet) return null;
    // L'intitulé le plus proche, s'il l'est nettement plus que le suivant : deux conventions jumelles ne mesurent rien.
    const proches = connues.filter((l) => l[3]).map((l) => ({ l, r: ressemblance(x.objet, l[3]) })).sort((a, b) => b.r - a.r);
    const l = proches[0] && proches[0].r >= 0.8 && (proches[1]?.r ?? 0) < proches[0].r ? proches[0].l : undefined;
    const m = l && /^(\d+)\/\d{4}$/.exec(l[1].replace(/\s/g, ''));
    return m ? Number(m[1]) - Number(n[1]) : null;
  });
}

/** Un numéro tel qu'on le compare : « 01 » dans l'extrait et « 1 » dans la liste sont le même. */
export const cleNumero = (n: string): string => n.replace(/\s/g, '').replace(/^0+(?=\d)/, '');

/** Le numéro d'un point sans intitulé est-il sûr ? Oui si les intitulés reconnus les plus proches, avant et après, ne sont pas décalés. */
const numeroSur = (ecarts: (number | null)[], k: number) => {
  const avant = ecarts.slice(0, k).reverse().find((e) => e !== null);
  const apres = ecarts.slice(k + 1).find((e) => e !== null);
  return (avant ?? 0) === 0 && (apres ?? 0) === 0;
};

/**
 * Les documents gardés, réunis par commune. Une délibération lue dans la liste
 * et dans le procès-verbal n'apparaît qu'une fois : l'intitulé de la liste, le
 * résumé du procès-verbal, et les voix seulement si les deux lectures
 * s'accordent (ou si une seule les donne). Le lien mène au procès-verbal, qui
 * dit ce qui a été décidé ; la liste ne donne que les titres.
 *
 * Le rapprochement se fait par le numéro quand les intitulés s'accordent (ou
 * que l'un manque), sinon par l'intitulé le plus proche : une lecture a déjà décalé tous les numéros d'un
 * procès-verbal d'un cran (séance du 28 juillet 2026), ce qui mettait le
 * résumé d'une délibération sous l'intitulé de la suivante. Un numéro que
 * l'intitulé contredit n'est pas repris.
 */
/** Un document affiché sans lien direct vers son PDF (`sansLien`). */
export function sansLienDirect(url: string, debuts: string[] = []): boolean {
  if (HOTES_SIGNES.includes(new URL(url).host)) return true;
  // Avec les paramètres : sur certains sites, seul un numéro distingue les fichiers (`imageProvider.aspx?resource=…`).
  const fin = decodeURIComponent(url.slice(url.lastIndexOf('/', url.includes('?') ? url.indexOf('?') : undefined) + 1)).toLowerCase();
  return debuts.some((e) => fin.startsWith(e.toLowerCase()));
}

/** Le jour, à Paris, d'un instant : AAAA-MM-JJ. */
const jourParis = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris' });
/** Les jours de dépôt que porte le nom d'un fichier horodaté : le dernier, puis un dépôt antérieur s'il y en a un. */
export function deposes(url: string): [string] | [string, string] | [] {
  const jours = (/\/((?:\d{10}-)+)[^/]*$/.exec(url)?.[1] ?? '').split('-').filter(Boolean)
    .map((t) => jourParis.format(new Date(Number(t) * 1000))).filter((j) => j >= '2010-01-01' && j <= new Date().toISOString().slice(0, 10));
  return jours.length >= 2 ? [jours[0], jours[1]] : jours.length === 1 ? [jours[0]] : [];
}

/**
 * Les délibérations sans intitulé ni résumé comptées deux fois. Une nomination lue dans la liste et dans le procès-verbal
 * n'a, des deux côtés, ni intitulé ni résumé : rien ne permet de rapprocher les deux lectures. Quand une séance a une
 * liste et un procès-verbal, elle ne compte pas plus de délibérations que le plus fourni des deux : le surplus se prend
 * sur ces points vides (de deux procès-verbaux, la liste dit déjà le total), d'abord ceux qui n'ont pas de numéro. Un extrait, qui ne porte qu'une délibération, est gardé.
 */
export function lignesEnTrop(docs: DocumentLu[], lignes: LigneDelib[], extraits: Set<LigneDelib>): Set<LigneDelib> {
  const compte = new Map<string, { liste: number; pv: number; extraits: number }>();
  for (const d of docs) {
    if (d.nature === 'autre' || !d.seance) continue;
    const c = compte.get(d.seance) ?? { liste: 0, pv: 0, extraits: 0 };
    if (d.nature === 'liste') c.liste += d.deliberations.length;
    else if (d.deliberations.length === 1) c.extraits += 1;
    else c.pv = Math.max(c.pv, d.deliberations.length);
    compte.set(d.seance, c);
  }
  const enTrop = new Set<LigneDelib>();
  for (const [seance, c] of compte) {
    if (!c.liste || !c.pv) continue;
    const celles = lignes.filter((l) => l[0] === seance);
    const surplus = celles.length - Math.max(c.liste, c.pv + c.extraits);
    if (surplus <= 0) continue;
    const vides = celles.filter((l) => !l[3] && !l[4] && !extraits.has(l)).sort((x, y) => Number(!!x[1]) - Number(!!y[1]) || Number(!!x[5]) - Number(!!y[5]));
    for (const l of vides.slice(0, surplus)) enTrop.add(l);
  }
  return enTrop;
}

export function reunir(fiche: CommuneLue, docs: DocumentLu[]): DeliberationsCommune {
  const c = COMMUNES[fiche.code];
  const sources: [string, string][] = c ? c.pages.map((p, i) => [new URL(p, c.site).toString(), c.quoi[i] ?? 'ses délibérations']) : [[fiche.page, 'ses délibérations']];
  const refus = fiche.acces === 'ouvert' ? '' : fiche.acces;
  // `malgre` ne vaut jamais pour un refus des agents qui lisent pour une personne, même si un vieux commune.json le portait.
  const leve = fiche.malgre && refus !== 'robots-agent';
  const sortie: DeliberationsCommune = { page: fiche.page, sources, bloque: leve ? '' : refus, malgre: leve ? refus : '', docs: [], d: [] };
  const lignes: LigneDelib[] = [];
  // Les délibérations publiées seules dans leur document.
  const extraits = new Set<LigneDelib>();
  // Un document qui réunit plusieurs séances se lit comme autant de documents, un par séance.
  docs = docs.flatMap((d) => {
    const dates = [...new Set(d.deliberations.map((x) => x.seance ?? d.seance))];
    return dates.length > 1 || (dates[0] ?? d.seance) !== d.seance ? dates.map((s) => ({ ...d, seance: s, deliberations: d.deliberations.filter((x) => (x.seance ?? d.seance) === s) })) : [d];
  });
  // Un document dont la date de séance n'a pas passé le contrôle reprend celle de l'autre document, d'autre nature,
  // qui porte exactement les mêmes numéros — contrôlés, et uniques dans l'année —, s'il est le seul dans ce cas.
  const numeros = (d: DocumentLu) => d.deliberations.map((x) => x.numero.replace(/\s/g, '')).filter(Boolean).sort().join(' ');
  docs = docs.map((d) => {
    if (d.seance || d.nature === 'autre' || d.deliberations.length < 2 || d.deliberations.some((x) => !x.numero.trim())) return d;
    const memes = docs.filter((o) => o.seance && o.nature !== 'autre' && o.nature !== d.nature && numeros(o) === numeros(d));
    return memes.length === 1 ? { ...d, seance: memes[0].seance } : d;
  });
  const sansDate = new Set(docs.filter((d) => !d.seance && d.nature !== 'autre' && d.deliberations.length).map((d) => d.id)).size;
  const notes = REMARQUES[fiche.code] ?? [];
  const echecs = fiche.manque ?? { morts: 0, illisibles: 0, longs: 0 };
  if (sansDate || notes.length || fiche.manque) sortie.manque = { ...echecs, sansDate, notes };
  const ordre = [...docs].sort((a, b) => (a.nature === 'liste' ? 0 : 1) - (b.nature === 'liste' ? 0 : 1) || a.id.localeCompare(b.id));
  for (const doc of ordre) {
    if (doc.nature === 'autre' || !doc.seance) continue;
    const i = sortie.docs.push([sansLienDirect(doc.url, c?.sansLien) ? '' : doc.url, doc.nature === 'liste' ? 'l' : 'p', doc.seance, ...(c?.horodatage ? deposes(doc.url) : [])] as DeliberationsCommune['docs'][number]) - 1;
    const pv = doc.nature !== 'liste';
    const extrait = pv && doc.deliberations.length === 1;
    // Les délibérations de la séance déjà connues, qu'un même document ne complète qu'une fois chacune.
    const libres = lignes.filter((l) => l[0] === doc.seance);
    const prendre = (l: LigneDelib) => libres.splice(libres.indexOf(l), 1);
    // Les écarts de numéros de ce document, d'après les intitulés qui se reconnaissent sans doute possible.
    const ecarts = ecartsDe(doc.deliberations, libres);
    for (const [k, brute] of doc.deliberations.entries()) {
      // Un décompte sans les voix pour (le Chambon-sur-Lignon, séance du 17 octobre 2013, a fait tomber le build du
      // 23 décembre 2026) est émis sans décompte.
      const x = voixLisibles(brute.voix) ? brute : { ...brute, voix: null };
      const num = cleNumero(x.numero);
      const parNumero = num ? libres.find((l) => cleNumero(l[1]) === num) : undefined;
      // 1. Même numéro, et des intitulés qui s'accordent ou dont l'un manque.
      // 2. Sinon, l'intitulé le plus proche, s'il l'est assez : 0,6, ou 0,5 quand l'un des deux n'a pas de numéro.
      // 3. Sinon, une délibération à part, sans le numéro qu'un autre intitulé porte.
      // Un intitulé manque : le numéro seul ne vaut que là où la lecture n'est pas décalée.
      const accord =
        parNumero && (x.objet && parNumero[3] ? ressemblance(x.objet, parNumero[3]) >= 0.5 : numeroSur(ecarts, k)) ? parNumero : undefined;
      const parObjet = x.objet
        ? libres
            .map((l) => ({ l, r: ressemblance(x.objet, l[3]) }))
            .filter((o) => o.r >= (!num || !o.l[1] ? 0.5 : 0.6))
            // Deux extraits d'une seule délibération, aux numéros différents, en font deux, si proches que soient leurs
            // intitulés : l'une annule et remplace l'autre (Sainte-Agathe-en-Donzy, 2023), ou vise un autre budget.
            .filter((o) => !num || !o.l[1] || cleNumero(o.l[1]) === num || !extrait || !extraits.has(o.l))
            .sort((a, b) => b.r - a.r)[0]?.l
        : undefined;
      // Un même numéro aux intitulés qui s'accordent l'emporte ; puis l'intitulé ; le numéro seul en dernier.
      const deja = accord && accord[3] && x.objet ? accord : parObjet ?? accord;
      if (!deja) {
        // Un point sans intitulé ni résumé, dans une lecture décalée : sans doute une délibération déjà comptée.
        if (!x.objet && !x.resume && !numeroSur(ecarts, k)) continue;
        const numero = parNumero || !numeroSur(ecarts, k) ? '' : x.numero;
        const ligne: LigneDelib = [doc.seance, numero, x.famille, x.objet, x.resume, RESULTAT[x.resultat], x.voix ?? 0, i, x.page];
        lignes.push(ligne);
        if (extrait) extraits.add(ligne);
        continue;
      }
      prendre(deja);
      if (!deja[1] && x.numero && !lignes.some((l) => l !== deja && l[0] === doc.seance && l[1] === x.numero)) deja[1] = x.numero;
      if (!deja[3] && x.objet) deja[3] = x.objet;
      if (!deja[4] && x.resume) deja[4] = x.resume;
      if (deja[2] < 0) deja[2] = x.famille;
      const lu = RESULTAT[x.resultat];
      if (!deja[5]) deja[5] = lu;
      // « Approuvée » dans la liste, neuf contre dans l'extrait : la lecture qui donne les voix l'emporte ; sinon, rien.
      else if (lu && (lu === 'r') !== (deja[5] === 'r')) deja[5] = x.voix && !deja[6] ? lu : deja[6] && !x.voix ? deja[5] : '';
      if (x.voix && deja[6] === 0) deja[6] = x.voix;
      else if (x.voix && deja[6]) deja[6] = accorderVoix(deja[6], x.voix);
      if (pv) {
        deja[7] = i;
        deja[8] = x.page;
      }
    }
  }
  // Dans une séance, par numéro ; une délibération dont le numéro n'a pas été retrouvé, à la fin.
  const enTrop = lignesEnTrop(ordre, lignes, extraits);
  sortie.d = lignes.filter((l) => !enTrop.has(l)).sort((a, b) => b[0].localeCompare(a[0]) || Number(!a[1]) - Number(!b[1]) || a[1].localeCompare(b[1], 'fr', { numeric: true }));
  return sortie;
}

export function emettreDeliberationsLues(sortie: string, dire: (m: string) => void): number {
  if (!existsSync(DONNEES)) return 0;
  const communes = new Map<string, DeliberationsCommune>();
  let n = 0;
  for (const code of readdirSync(DONNEES)) {
    const f = join(DONNEES, code, 'commune.json');
    if (!existsSync(f)) continue;
    // Une commune retirée de COMMUNES ne s'affiche plus, quel que soit son état passé.
    if (!COMMUNES[code]) continue;
    const fiche = JSON.parse(readFileSync(f, 'utf8')) as CommuneLue;
    const docs = readdirSync(join(DONNEES, code))
      .filter((x) => x.endsWith('.json') && x !== 'commune.json')
      .map((x) => JSON.parse(readFileSync(join(DONNEES, code, x), 'utf8')) as DocumentLu);
    const c = reunir(fiche, docs);
    if (c.bloque === 'robots-agent') console.warn(`⚠ ${code} : le robots.txt refuse ${REFUS['robots-agent']} — délibérations non lues (relevé du ${fiche.verifie}).`);
    if (!c.d.length && !c.bloque) continue;
    communes.set(code, c);
    n += c.d.length;
  }
  const ecrits = ecrireParDepartement(sortie, 'deliberations-lues', communes, () => ({
    maj: new Date().toISOString().slice(0, 10),
    familles: FAMILLES_ACTES,
  }));
  dire(`Délibérations lues : ${n} délibérations pour ${communes.size} communes, ${ecrits} départements écrits.`);
  return ecrits;
}

/**
 * Retester les liens morts (`--liens`), sans rien lire ni rien payer : pour les
 * communes qui en comptent, chaque document non lu est rouvert. Le compteur
 * baisse quand la commune a réparé ou retiré un lien ; un document qui s'ouvre
 * à nouveau reste compté (`aLire`) tant que personne ne l'a lu.
 */
export async function retesterLiens(codes: string[], dire: (m: string) => void): Promise<void> {
  for (const code of codes) {
    const f = join(DONNEES, code, 'commune.json');
    if (!COMMUNES[code] || !existsSync(f)) continue;
    const avant = readFileSync(f, 'utf8');
    const { manque: ancien } = JSON.parse(avant) as CommuneLue;
    if (!ancien?.morts && !ancien?.aLire) continue;
    let ouverts = 0;
    const dits: string[] = [];
    await lire([code], Infinity, Infinity, '', (m) => dits.push(m), new Set(), { ocr: () => [], lire: async () => (ouverts++, null) });
    const fiche = JSON.parse(readFileSync(f, 'utf8')) as CommuneLue;
    // Site en panne, ou refus : on n'a rien appris, la fiche d'avant reste.
    // Un refus (401, 403) arrête la lecture en route : le compte serait partiel.
    process.exitCode = 0;
    if (!dits.some((m) => /\d+ documents, \d+ nouveaux\./.test(m)) || dits.some((m) => /\b(401|403)$/.test(m))) {
      writeFileSync(f, avant);
      dire(`${code} : non retesté — ${dits.join(' ')}`);
      continue;
    }
    const aLire = Math.max(0, ouverts - ancien.illisibles - ancien.longs);
    const manque: Echecs = { morts: fiche.manque?.morts ?? 0, illisibles: ancien.illisibles, longs: ancien.longs, ...(aLire ? { aLire } : {}) };
    delete fiche.manque;
    writeFileSync(f, JSON.stringify({ ...fiche, ...(manque.morts + manque.illisibles + manque.longs + aLire ? { manque } : {}) }, null, 2) + '\n');
    dire(`${code} : ${ancien.morts} liens morts → ${manque.morts}${aLire ? `, ${aLire} s'ouvrent et restent à lire` : ''}.`);
  }
}

// Lancé seul.
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const arg = (nom: string, d: string) => {
    const i = process.argv.indexOf(`--${nom}`);
    return i > 0 ? process.argv[i + 1] : d;
  };
  if (process.argv.includes('--liens')) {
    await retesterLiens(arg('communes', Object.keys(COMMUNES).join(',')).split(','), console.log);
    if (process.argv.includes('--sans-emettre')) process.exit(0);
  }
  if (process.argv.includes('--lire')) {
    const modele = arg('modele', '') || process.env.DELIB_MODELE || 'claude-sonnet-5-5';
    const fichierDeja = arg('deja', '');
    const deja = new Set(
      fichierDeja && existsSync(fichierDeja)
        ? readFileSync(fichierDeja, 'utf8')
            .split('\n')
            .map((l) => l.trim().replace(/^donnees\/deliberations\//, '').replace(/\.json$/, ''))
            .filter(Boolean)
        : [],
    );
    const session = process.argv.includes('--session');
    if (session) {
      mkdirSync(SESSION, { recursive: true });
      writeFileSync(join(SESSION, 'CONSIGNE.md'), CONSIGNE_SESSION);
    }
    await lire(arg('communes', Object.keys(COMMUNES).join(',')).split(','), session ? Infinity : Number(arg('plafond', '2')), Number(arg('limite', '1000')), modele, console.log, deja, session ? lecteurSession : undefined);
  }
  emettreDeliberationsLues(join(RACINE, 'public', 'territoires'), console.log);
}
