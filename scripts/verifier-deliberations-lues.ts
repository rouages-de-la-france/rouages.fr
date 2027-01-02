/**
 * Le contrôle de la lecture des délibérations (`scripts/deliberations-lues-emettre.ts`),
 * sans réseau ni modèle : ce qui ne se retrouve pas dans la lecture de
 * Tesseract est retiré, et aucun nom de personne ne passe.
 *
 * `npm run verifier-deliberations-lues`
 */
import { textesRevenus } from '../src/modele/deliberations-retraits.ts';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { designationDElus, accorderVoix, partielImprime, pageDeControle, apiLegalView, themeLegalView, accentsDecomposes, adresseALire, adresseNominative, fichesDe, sansLienDirect, COMMUNES, departager, robotsAbsent, deposes, ressemblance, acces, controler, Delib, idDe, lisible, nomsDu, numeroRetrouve, tableauDe, lignesDuTableau, pourquoiNomme, elusDe, baseDe, memeAdresse, tournerPgm, pdfsDe, categorieEchec, cheminDe, reunir, seanceDuNom, seanceVerifiee, type DocumentLu, pageNumerique, surfacesImages } from './deliberations-lues-emettre.ts';
import { controleAntiRobots } from './raa-emettre.ts';
import type { z } from 'zod';

let echecs = 0;
const ok = (vrai: boolean, quoi: string) => {
  console.log(`${vrai ? '✓' : '✗'} ${quoi}`);
  if (!vrai) echecs++;
};

// Une liste de délibérations telle que Tesseract la lit (noms inventés).
const OCR = [
  `MAIRIE DE SAINT-EXEMPLE
CONSEIL MUNICIPAL N° 8 du 28 septembre 2026
Présents : M. Paul TARTEMPION, Mme Lucie MACHINCHOSE, M Denis BIDULE,
Mme Anne TRUCMUCHE.

Secrétaire de séance : M BIDULE Denis
DELIBERATION n° 72/2026 | Finances- Décision modificative : amortissement des subventions | Approuvée à l'unanimité
DELIBERATION n° 75/2026 | Acquisition du 29 et 31 rue Pasteur | Approuvée à l'unanimité
Vote de l’assemblée délibérante :
POUR :_ 8
CONTRE : 7
ABSTENTION :0
DELIBERATION n° 80/2026 Fond de soutien aux communes sinistrées des incendies
Le conseil attribue une aide de 1 500,00 € au fonds départemental.`,
];
const lu = (x: Partial<z.infer<typeof Delib>> & { seance?: string }): z.infer<typeof Delib> & { seance?: string } => ({
  numero: '', objet: '', famille: 7, resume: '', resultat: 'non_indique', pour: null, contre: null, abstention: null, sur_une_personne: false, page: 1, ...x,
});
const noms = nomsDu(OCR[0], ['Paul', 'TARTEMPION']);
ok(noms.has('machinchose') && noms.has('trucmuche') && noms.has('bidule'), 'les noms des lignes de présence sont relevés, continuation comprise');
ok(!noms.has('maire') && !noms.has('seance'), 'les mots courants des lignes de présence ne sont pas des noms');

const { deliberations: d, ecartes } = controler(
  [
    lu({ numero: '72/2026', objet: 'Finances- Décision modificative : amortissement des subventions', resultat: 'unanimite' }),
    lu({ numero: '99/2026', objet: 'Acquisition du 29 et 31 rue Pasteur', resultat: 'unanimite' }),
    lu({ numero: '80/2026', objet: 'Fond de soutien aux communes sinistrées des incendies', resume: 'Le conseil attribue une aide de 1 500,00 € au fonds départemental.', resultat: 'adoptee', pour: 8, contre: 7, abstention: 0 }),
    lu({ numero: '80/2026', objet: 'Fond de soutien aux communes sinistrées', resume: 'Le conseil attribue une aide de 2 000 € au fonds.', resultat: 'adoptee', pour: 8, contre: 7, abstention: 0 }),
    lu({ objet: 'Subvention à Mme Lucie Machinchose', resume: 'Une aide est versée à Mme Machinchose.' }),
    lu({ objet: 'Indemnité de l’agent', resume: 'Le conseil accorde une indemnité à Lucie TRUCMUCHE pour ses fonctions.', sur_une_personne: false }),
    lu({ numero: '72/2026', objet: 'Recrutement d’un agent', sur_une_personne: true }),
    lu({ objet: 'Construction d’une piscine olympique', resultat: 'rejetee', famille: 0 }),
  ],
  OCR,
  noms,
);
for (const [objet, attendu] of [
  ['Désignation des représentants de la Ville à la régie municipale des parkings', true],
  ['ÉLECTION DES DÉLÉGUÉS AU SYNDICAT DES EAUX', true],
  ['Élection du 3e adjoint', true],
  ['Désignation d’un correspondant défense', true],
  ['Désignation des agents recenseurs', false],
  ['Nomination du directeur de la régie', false],
  ['Désignation d’un référent déontologue pour les élus', false],
  ['Désignation des membres de la commission communale des impôts directs', false],
  ['Octroi de la protection fonctionnelle à une ancienne élue, déléguée aux ressources humaines', false],
  ['Désignation d’un élu pour signer le permis de construire du maire', false],
  ['Remplacement d’un conseiller municipal démissionnaire', false],
  ['Cession d’une parcelle à un particulier', false],
] as const) ok(designationDElus(objet) === attendu, `${attendu ? 'une désignation d’élus garde' : 'le cas d’une personne perd'} son intitulé : « ${objet} »`);
{
  const page = ['DÉSIGNATION DES DÉLÉGUÉS AU SYNDICAT DES EAUX\nM. TRUCMUCHE est désigné. Le conseil désigne les délégués.'];
  const acte = (objet: string) => controler([lu({ objet, resume: 'Le conseil désigne les délégués.', sur_une_personne: true })], page, new Set(['trucmuche'])).deliberations[0];
  ok(acte('Désignation des délégués au syndicat des eaux').objet !== '' && acte('Désignation des délégués au syndicat des eaux').resume === '', 'une désignation d’élus garde son intitulé, sans résumé');
  ok(acte('Désignation de Trucmuche, délégué au syndicat des eaux').objet === '', 'une désignation qui nomme l’élu perd son intitulé');
}
ok(d[0].numero === '72/2026' && d[0].objet.startsWith('Finances') && d[0].resultat === 'unanimite', 'une délibération retrouvée garde numéro, intitulé et unanimité');
ok(d[1].numero === '' && d[1].objet.startsWith('Acquisition'), 'un numéro absent de Tesseract est retiré, l’intitulé reste');
ok(d[2].voix?.join() === '8,7,0' && d[2].resume.includes('1 500,00'), 'un décompte et un montant lus par Tesseract sont gardés (« POUR :_ 8 », « 1 500,00 »)');
ok(d[3].voix === null, 'un même décompte imprimé une fois ne vaut que pour une délibération');
ok(d[3].resume === '', 'un montant absent de Tesseract fait retirer le résumé');
ok(d[4].objet === '' && d[4].resume === '', 'une civilité suivie d’un nom fait retirer intitulé et résumé');
ok(d[5].resume === '' && ecartes.includes('page 1 : le résumé nomme quelqu\'un, retiré'), 'un nom de la ligne de présence, sans civilité, fait retirer le résumé');
ok(d[6].objet === '' && d[6].resume === '' && d[6].famille === 6, 'une délibération sur une personne est comptée sous sa famille, sans objet');
ok(d.length === 7 && ecartes.some((e) => e.includes('rien de vérifiable')), 'une délibération dont rien ne se retrouve est écartée');
ok(!ecartes.some((e) => /machinchose|trucmuche/i.test(e)), 'les motifs de retrait ne portent aucun nom');

ok(seanceVerifiee('2026-09-28', OCR) === '2026-09-28', 'une date de séance lue en lettres est gardée');
ok(seanceVerifiee('2026-09-29', OCR) === '', 'une date de séance absente de Tesseract est retirée');
ok(
  seanceVerifiee('2026-12-09', ["L'an deux mil vingt-six, le mercredi 09 décembre à 20 heures 00"]) === '2026-12-09',
  "une date de séance écrite « l'an deux mil vingt-six, le 09 décembre » est gardée",
);
ok(
  seanceVerifiee('2016-12-01', ["L’an deux mille seize, le premier décembre à vingt heures"]) === '2016-12-01' &&
    seanceVerifiee('2021-02-04', ["L’an deux mille vingt et un, le quatre février"]) === '2021-02-04' &&
    seanceVerifiee('2016-02-11', ["L’an deux mille seize, le onze février"]) === '2016-02-11',
  'un jour écrit en lettres après l’année en lettres est reconnu',
);
ok(
  seanceVerifiee('2016-12-02', ["L’an deux mille seize, le premier décembre"]) === '',
  'le jour en lettres doit être celui de la séance',
);
ok(
  seanceVerifiee('2025-12-09', ["L'an deux mil vingt-six, le mercredi 09 décembre"]) === '',
  "l'année en lettres doit être celle de la séance",
);
ok(
  seanceVerifiee('2026-06-05', ['SEANCE DU O5 juin 2026']) === '2026-06-05' &&
    seanceVerifiee('2017-10-18', ['CONSEIL MUNICIPAL DU 18 OCTOBRE2017']) === '2017-10-18' &&
    seanceVerifiee('2026-02-25', ['CONSEIL MUNICIPAL DU 25FÉVRIER 2026']) === '2026-02-25' &&
    seanceVerifiee('2026-02-05', ['CONSEIL MUNICIPAL DU 25FÉVRIER 2026']) === '',
  'une espace perdue ou un zéro lu « O » ne font pas perdre la date, et le 25 ne vaut pas le 5',
);
ok(
  lisible('Le conseil municipal, après en avoir délibéré, décide à l’unanimité des membres présents et représentés de voter le budget de la commune pour l’année et autorise le maire à signer les pièces du dossier') &&
    !lisible('PAL FR NIdSINNEIS SIOSUI on AN Hans SoSuoex Tu STOZ un IY InS AL ALININYNN Se ne ng SjeUU esue uoneqoiddy zz euuY LIWYAIHI NVIIYI Wepen ANS AH I E GU P HE AOPIA SUUY LINH NVIIV ALININVNN NOILVIOHddY quanou') &&
    !lisible('= F = = = Z 3 5 = ü © © Z 5 Y a Qu LU PA =! | 2 < 2 2 FF m © (e] < = = = u ui un © £o Ô = | ou | ou | ou | ou | vu sus eus LA — U v ne Lu [°] © Lu L 4 = £ > n n Lu Lu N N LU Li œ œŒ © [o) 2 À Ë ai Z 35 3 [es O à & Z Q W X K') &&
    lisible('Page 3'),
  'une page lue à l’envers se reconnaît',
);
ok(
  seanceVerifiee('2020-07-28', ['Conseil municipal du 28/7/2020 — Compte rendu']) === '2020-07-28' &&
    seanceVerifiee('2020-10-14', ['Compte rendu du conseil municipal du 14 / 10 /2020']) === '2020-10-14' &&
    seanceVerifiee('2020-07-28', ['Conseil municipal du 28/7/2021']) === '' &&
    seanceVerifiee('2020-01-28', ['Conseil municipal du 28/10/2020']) === '',
  'une date en chiffres se lit sans le zéro du mois et avec des espaces autour des barres',
);
ok(
  seanceVerifiee('2024-02-01', ['JEUDI 1°’ FEVRIER 2024']) === '2024-02-01' &&
    seanceVerifiee('2024-03-01', ['du vendredi 1°" mars 2024']) === '2024-03-01' &&
    seanceVerifiee('2019-10-01', ['CONSEIL MUNICIPAL du 1” octobre 2019']) === '2019-10-01' &&
    seanceVerifiee('2024-02-11', ['JEUDI 1°’ FEVRIER 2024']) === '',
  "« 1er » lu « 1° » par Tesseract vaut le premier du mois, et lui seul",
);
ok(
  seanceVerifiee('2026-12-09', ['ID : 003-210300018-20261209-2026DEL632026-DE']) === '2026-12-09',
  "la date de l'identifiant de l'acte transmis en préfecture vaut lecture de la séance",
);
ok(seanceVerifiee('2026-07-28', ['Liste délibération CM 7 du 28.07.26']) === '2026-07-28', 'une date en chiffres (28.07.26) est retrouvée');

// Le robots.txt : refus général, refus des robots d'intelligence artificielle, ouvert.
const SQUARESPACE = 'User-agent: AI2Bot\nUser-agent: anthropic-ai\nUser-agent: ClaudeBot\nUser-agent: GPTBot\nDisallow: /\n\nUser-agent: *\nDisallow: /config\n';
ok(acces(SQUARESPACE, '/') === 'robots-ia', 'un site qui refuse les robots d’intelligence artificielle est bloqué');
ok(acces('User-agent: *\nDisallow: /\n', '/deliberations') === 'robots', 'un site qui refuse tous les robots est bloqué');
ok(acces('User-agent: *\nDisallow: /modules/\nDisallow: /reservation/\n', '/liste-des-deliberations-de-la-commune') === 'ouvert', 'le robots.txt du Mayet-de-Montagne laisse lire les délibérations');
ok(acces('', '/') === 'ouvert', 'sans robots.txt, le site est ouvert');
// Châtel-Montagne : les robots d'intelligence artificielle et « * » forment un seul groupe, qui ne refuse que /config…
ok(acces('User-agent: GPTBot\nUser-agent: ClaudeBot\nUser-agent: *\nDisallow: /config\nDisallow:/*?author=*\n', '/publicite-des-actes') === 'ouvert', 'des robots nommés dans le groupe de « * » ne sont pas refusés pour autant');
// Des motifs à joker dans le groupe général (« /*?author=* ») ne refusent pas tout le site.
const JOKERS = SQUARESPACE.replace('Disallow: /config\n', 'Disallow: /config\nDisallow:/*?author=*\nDisallow: /account$\n');
ok(acces(JOKERS, '/') === 'robots-ia', 'un motif à joker du groupe général ne vaut pas refus de tout le site');
ok(acces('User-agent: *\nDisallow:/*?author=*\n', '/page?author=3') === 'robots', 'un motif à joker refuse les chemins qu’il décrit');
ok(acces('User-agent: *\nDisallow: /account$\n', '/account/x') === 'ouvert', '« $ » arrête le motif à la fin du chemin');

ok(
  pdfsDe('<a href="/userfile/a.pdf">x</a> <a href=\'https://autre.fr/b.PDF?v=2\'>y</a> <a href="/c.pdf">', 'https://www.exemple.fr/page').join() ===
    'https://www.exemple.fr/userfile/a.pdf,https://autre.fr/b.PDF,https://www.exemple.fr/c.pdf',
  'les liens vers des PDF sont relevés en adresses absolues',
);
ok(idDe('https://www.exemple.fr/userfile/1790868328-Liste-délibération-CM-8.pdf') === '1790868328-liste-deliberation-cm-8', 'l’identifiant d’un document est son nom de fichier plié');

// La réunion d'une liste et d'un procès-verbal de la même séance.
const doc = (nature: DocumentLu['nature'], id: string, dl: DocumentLu['deliberations']): DocumentLu => ({
  id, url: `https://www.exemple.fr/${id}.pdf`, sha256: '', nature, seance: '2026-09-28', lu: '', modele: '', cout: 0, pages: 1, deliberations: dl, ecartes: [],
});
const r = reunir({ code: '03999', site: '', page: 'https://www.exemple.fr/deliberations', acces: 'ouvert', verifie: '' }, [
  doc('proces-verbal', 'pv', [
    { numero: '80/2026', objet: 'Fonds de soutien', famille: 6, resume: 'Le conseil attribue 1 500 €.', resultat: 'adoptee', voix: [8, 7, 0], page: 3 },
    { numero: '81/2026', objet: 'Retrait', famille: 4, resume: '', resultat: 'unanimite', voix: [14, 0, 1], page: 4 },
  ]),
  doc('liste', 'liste', [
    { numero: '80/2026', objet: 'Fond de soutien aux communes sinistrées', famille: 6, resume: '', resultat: 'adoptee', voix: [8, 7, 0], page: 1 },
    { numero: '81/2026', objet: 'Retrait de la délibération', famille: 4, resume: '', resultat: 'unanimite', voix: [15, 0, 0], page: 1 },
  ]),
]);
ok(r.d.length === 2 && r.d[0][3] === 'Fond de soutien aux communes sinistrées' && r.d[0][4] === 'Le conseil attribue 1 500 €.', 'liste et procès-verbal réunis : l’intitulé de la liste, le résumé du procès-verbal');
ok(r.d[0][6] !== 0 && r.d[1][6] === 0, 'des voix qui diffèrent entre les deux lectures sont retirées');
ok(r.d.every((x) => r.docs[x[7]][1] === 'p'), 'le lien mène au procès-verbal, qui dit ce qui a été décidé, pas à la liste des titres');

// Un décompte incomplet dans une lecture gardée : émis sans décompte. Le cas réel (« 1 contre », sans les voix pour
// ni les abstentions) a fait tomber le build du 23 décembre 2026 sur la page de la commune.
{
  const partiel = reunir({ code: '03999', site: '', page: 'https://www.exemple.fr/deliberations', acces: 'ouvert', verifie: '' }, [
    doc('proces-verbal', 'pv', [
      { numero: '82/2026', objet: 'Avenant au marché de voirie', famille: 0, resume: '', resultat: 'adoptee', voix: [null, 1, null] as unknown as [number, number, number], page: 2 },
      { numero: '83/2026', objet: 'Tarifs de la cantine', famille: 6, resume: '', resultat: 'adoptee', voix: [12, 2, 1], page: 3 },
    ]),
  ]);
  ok(partiel.d.length === 2 && partiel.d[0][6] === 0, 'un décompte sans les voix pour n’est pas émis');
  ok(JSON.stringify(partiel.d[1][6]) === '[12,2,1]', 'un décompte entier l’est toujours');
}

// Des nominations, sans intitulé ni résumé dans aucune des deux lectures : comptées une fois.
{
  const vide = (numero: string, resultat: 'unanimite' | 'non_indique' = 'unanimite') => ({ numero, objet: '', famille: 4, resume: '', resultat, voix: null, page: 1 });
  const titre = (numero: string, objet: string) => ({ ...vide(numero), objet });
  const fiche = { code: '03999', site: '', page: 'https://www.exemple.fr/deliberations', acces: 'ouvert' as const, verifie: '' };
  // Amplepuis : « 01 » dans l’extrait, « 1 » dans la liste, sans intitulé d’aucun côté. C’est la même délibération.
  const zeros = reunir(fiche, [doc('proces-verbal', 'extrait', [vide('01')]), doc('liste', 'liste', [vide('1'), titre('2', 'Vote du budget')])]);
  ok(zeros.d.length === 2, 'un zéro devant le numéro ne fait pas deux délibérations');
  const x = reunir(fiche, [doc('liste', 'liste', [titre('1/2026', 'Vote du budget'), vide('2/2026'), vide('3/2026')]), doc('proces-verbal', 'pv', [titre('', 'Vote du budget'), vide(''), vide('')])]);
  ok(x.d.length === 3 && x.d.every((l) => l[1]), 'des points sans intitulé, dans la liste et le procès-verbal, comptent une fois, avec leur numéro');
  const y = reunir(fiche, [doc('liste', 'liste', [titre('1/2026', 'Vote du budget'), vide('2/2026')]), doc('proces-verbal', 'pv', [titre('', 'Achat d’un camion'), titre('', 'Réfection du toit')])]);
  ok(y.d.length === 3 && y.d.filter((l) => l[3]).length === 3, 'le surplus ne se prend jamais sur une délibération qui a un intitulé');
  const z = reunir(fiche, [doc('proces-verbal', 'a', [vide(''), vide('')]), doc('proces-verbal', 'b', [vide(''), vide('')])]);
  ok(z.d.length === 4, 'deux procès-verbaux sans liste peuvent être deux parties d’une séance : rien n’est retiré');
}

ok(
  decodeURIComponent(pdfsDe('<a href="/proc&egrave;s-verbal-ao&ucirc;t.pdf">', 'https://www.exemple.fr')[0]) === 'https://www.exemple.fr/procès-verbal-août.pdf',
  'une adresse écrite avec des entités HTML retrouve ses accents',
);
ok(
  cheminDe('https://www.exemple.fr/conseil.html?file=files/Compte rendu.pdf') === '/files/Compte rendu.pdf' && cheminDe('https://www.exemple.fr/a%20b.pdf?v=1') === '/a b.pdf',
  'un document donné en paramètre se trie par son nom',
);
// Un lien mort dont le fichier existe avec des accents écrits en deux caractères (Isserpent).
ok(accentsDecomposes('https://exemple.fr/CM-f%C3%A9vrier.pdf') === 'https://exemple.fr/CM-fe%CC%81vrier.pdf', 'les accents se décomposent dans l’adresse');
ok(accentsDecomposes('https://exemple.fr/a,b%20c.pdf') === 'https://exemple.fr/a,b%20c.pdf', 'une adresse sans accent ne change pas');
// Ce qu'on sait qu'il manque se dit ; quand on ne sait rien, rien n'est affirmé.
{
  const fiche = { code: '03999', site: '', page: 'https://www.exemple.fr/deliberations', acces: 'ouvert' as const, verifie: '' };
  const un = [{ numero: '1/2026', objet: 'Vote du budget', famille: 6, resume: '', resultat: 'unanimite' as const, voix: null, page: 1 }];
  ok(reunir(fiche, [doc('proces-verbal', 'pv', un)]).manque === undefined, 'rien de connu comme manquant : pas de message');
  const x = reunir({ ...fiche, manque: { morts: 2, illisibles: 0, longs: 1 } }, [doc('proces-verbal', 'pv', un), { ...doc('proces-verbal', 'sans-date', un), seance: '' }]);
  ok(x.manque?.morts === 2 && x.manque.longs === 1 && x.manque.sansDate === 1 && x.d.length === 1, 'liens morts, recueil trop long et document sans date de séance se comptent');
  ok(
    categorieEchec('https://www.exemple.fr/a.pdf : 404') === 'morts' && categorieEchec('1180 pages, au-delà de 420 : un recueil') === 'longs' && categorieEchec('fetch failed') === null,
    'une panne de réseau n’est pas un document manquant',
  );
}

// Deux délibérations publiées chacune dans son fichier, la seconde annulant la première : deux entrées.
{
  const seule = (id: string, numero: string, objet: string) => doc('proces-verbal', id, [{ numero, objet, famille: 6, resume: '', resultat: 'unanimite', voix: null, page: 1 }]);
  const deux = reunir({ code: '03999', site: '', page: 'https://www.exemple.fr/deliberations', acces: 'ouvert', verifie: '' }, [
    seule('a', '2023.06.05', "Acquisition d'un abri de stockage - Demande de subvention au Département"),
    seule('b', '2023.06.005', "Installation d'un abri de stockage - Demande de subvention au Département"),
  ]);
  ok(deux.d.length === 2, 'deux extraits aux numéros différents restent deux délibérations');
}

// Un procès-verbal lu avec les numéros décalés d'un cran (séance du 28 juillet 2026) : l'intitulé décide.
const decale = reunir({ code: '03999', site: '', page: 'https://www.exemple.fr/deliberations', acces: 'ouvert', verifie: '' }, [
  doc('liste', 'liste', [
    { numero: '66/2026', objet: 'Demande de subvention au titre du pacte FST', famille: 6, resume: '', resultat: 'unanimite', voix: null, page: 1 },
    { numero: '67/2026', objet: 'Avis pour projet d’arrêté liste du patrimoine géologique de l’Allier', famille: 7, resume: '', resultat: 'unanimite', voix: null, page: 1 },
    { numero: '68/2026', objet: 'Projet bâtiments Saint Joseph.', famille: 7, resume: '', resultat: 'unanimite', voix: null, page: 1 },
  ]),
  doc('proces-verbal', 'pv', [
    { numero: '67/2026', objet: 'Projet bâtiments Saint Joseph', famille: 7, resume: 'Le conseil décide de lancer le projet de salle des fêtes.', resultat: 'unanimite', voix: null, page: 5 },
    { numero: '66/2026', objet: 'Avis pour projet d’arrêté liste du patrimoine géologique de l’Allier', famille: 7, resume: 'Avis favorable.', resultat: 'unanimite', voix: null, page: 5 },
  ]),
]);
const ligne = (n: string) => decale.d.find((x) => x[1] === n)!;
ok(ressemblance('Décision modificative n° 2', 'Décision modificative N°3') < 0.5, 'deux décisions modificatives de numéros différents ne se confondent pas');
const sansIntitule = reunir({ code: '03999', site: '', page: 'https://www.exemple.fr/deliberations', acces: 'ouvert', verifie: '' }, [
  doc('liste', 'liste', [
    { numero: '20/2026', objet: 'Indemnités de fonction des élus', famille: 3, resume: '', resultat: 'unanimite', voix: null, page: 1 },
    { numero: '21/2026', objet: 'Désignation d’un délégué au CNAS', famille: 3, resume: '', resultat: 'unanimite', voix: null, page: 1 },
    { numero: '22/2026', objet: 'Commission d’appel d’offres', famille: 3, resume: '', resultat: 'unanimite', voix: null, page: 1 },
  ]),
  doc('proces-verbal', 'pv', [
    { numero: '19/2026', objet: 'Indemnités de fonction des élus', famille: 3, resume: 'Indemnités fixées.', resultat: 'unanimite', voix: null, page: 2 },
    { numero: '20/2026', objet: '', famille: 3, resume: 'Une déléguée est désignée.', resultat: 'unanimite', voix: null, page: 3 },
    { numero: '21/2026', objet: 'Commission d’appel d’offres', famille: 3, resume: 'La commission est créée.', resultat: 'unanimite', voix: null, page: 3 },
  ]),
]);
ok(
  sansIntitule.d.find((x) => x[1] === '20/2026')![4] === 'Indemnités fixées.' && sansIntitule.d.some((x) => !x[1] && x[4] === 'Une déléguée est désignée.'),
  'un point sans intitulé, dans une lecture décalée, n’est pas rattaché par son numéro',
);
ok(decale.d.length === 3, 'les décalages ne créent pas de doublons');
ok(ligne('68/2026')[4].startsWith('Le conseil décide de lancer') && ligne('67/2026')[4] === 'Avis favorable.' && ligne('66/2026')[4] === '', 'chaque résumé reste sous son intitulé, malgré le numéro décalé');

ok(r.docs.every((x) => x[2] === '2026-09-28'), 'chaque document porte la date de sa séance, pour la liste des séances');

// Une liste dont la date n'a pas passé le contrôle (1er octobre 2025) reprend celle du procès-verbal aux mêmes numéros.
const sansDate = (d: DocumentLu): DocumentLu => ({ ...d, seance: '' });
const numeros = (n: string[], page: number) => n.map((numero) => ({ numero, objet: `Point ${numero}`, famille: 1, resume: '', resultat: 'unanimite' as const, voix: null, page }));
const date = reunir({ code: '03999', site: '', page: 'https://www.exemple.fr/deliberations', acces: 'ouvert', verifie: '' }, [
  sansDate(doc('liste', 'liste', numeros(['46/2025', '47/2025'], 1))),
  { ...doc('proces-verbal', 'pv', numeros(['46/2025', '47/2025'], 2)), seance: '2025-10-01' },
  { ...doc('proces-verbal', 'pv2', numeros(['46/2025'], 2)), seance: '2025-11-01' },
]);
ok(date.docs.some((x) => x[1] === 'l' && x[2] === '2025-10-01'), 'une liste sans date reprend celle du seul procès-verbal aux mêmes numéros');
const deux = reunir({ code: '03999', site: '', page: 'https://www.exemple.fr/deliberations', acces: 'ouvert', verifie: '' }, [
  sansDate(doc('liste', 'liste', numeros(['46/2025', '47/2025'], 1))),
  { ...doc('proces-verbal', 'pv', numeros(['46/2025', '47/2025'], 2)), seance: '2025-10-01' },
  { ...doc('proces-verbal', 'pv2', numeros(['46/2025', '47/2025'], 2)), seance: '2026-10-01' },
]);
ok(!deux.docs.some((x) => x[1] === 'l'), 'deux procès-verbaux aux mêmes numéros : la liste reste sans date, donc écartée');

// Un résultat se dit avec d'autres mots que « adopté » et « rejeté » ; un décompte confirmé le dit aussi.
const resultatDe = (x: Partial<z.infer<typeof Delib>>, page: string) => controler([lu({ numero: '', resume: '', pour: null, contre: null, abstention: null, ...x })], [page], new Set()).deliberations[0].resultat;
ok(resultatDe({ resultat: 'rejetee' }, 'Le conseil municipal refuse la gratuité du loyer.') === 'rejetee', 'un refus se confirme par « refuse »');
ok(resultatDe({ resultat: 'rejetee' }, 'Le conseil vote donc contre à l’unanimité.') === 'rejetee', 'un refus se confirme par « le conseil vote contre »');
ok(resultatDe({ resultat: 'rejetee' }, 'Le conseil municipal émet un avis favorable.') === 'non_indique', 'un refus que rien ne dit est retiré');
ok(resultatDe({ resultat: 'adoptee' }, 'Avis défavorable du conseil municipal.') === 'non_indique', '« défavorable » ne confirme pas une adoption');
ok(resultatDe({ resultat: 'adoptee', pour: 10, contre: 0, abstention: 0 }, 'Vote : pour 10, contre 0, abstention 0') === 'adoptee', 'un décompte confirmé suffit à confirmer l’adoption');

// Un document montré sans lien direct est reconnu au début de son nom de fichier, et lui seul.
ok(
  sansLienDirect('https://www.exemple.fr/a/2024_05_23.pdf', ['2024_05_23']) && !sansLienDirect('https://www.exemple.fr/a/2024_05_24.pdf', ['2024_05_23']) && !sansLienDirect('https://www.exemple.fr/a/x.pdf'),
  'un document déclaré sans lien direct est reconnu',
);

// Une adresse qui nomme quelqu'un n'est pas publiée ; « C.M. du » n'est pas une civilité.
ok(
  ['installation-de-Mme-Une-Telle.pdf', 'convention-avec-M.-Untel.pdf', 'acquisition-parcelle-consorts-untel.pdf'].every((n) => adresseNominative(`https://www.exemple.fr/${n}`)) &&
    ['C.R._du_C.M._DU_23_MARS_2016.pdf', 'Compte-rendu-C-M-8-juin.pdf', 'delegations-a-Monsieur-le-Maire.pdf', 'D.M_2_BUDGET.pdf', 'PV-CM-4-mai.pdf'].every((n) => !adresseNominative(`https://www.exemple.fr/${n}`)),
  "une adresse de fichier qui nomme quelqu'un est reconnue",
);
ok(
  JSON.stringify(fichesDe('<a href="/fr/rp/1/2/seance"></a><a href="/fr/rb/3/autre"></a><a href="https://ailleurs.fr/fr/rp/1/4/x"></a>', 'https://www.exemple.fr/fr/rp/1/liste', /^\/fr\/rp\/1\//)) === '["https://www.exemple.fr/fr/rp/1/2/seance"]' &&
    pdfsDe('<a href="https://api.neopse.com/rest/site/files/download/215" class="x" data-type="PDF">', 'https://www.exemple.fr').length === 1,
  "les fiches d'une liste se suivent sur le même hôte, et leurs pièces jointes se trouvent",
);
{
  const f = (n: string, name: string) => ({ file: `https://files.appli-intramuros.com/legal_documents/1/${n}.pdf`, name });
  const publies = [
    { name: 'Procès-verbaux des Conseils municipaux année 2026', category_name: 'Procès-verbal', files: [f('pv', 'PV CM du 02 mars 2026')] },
    { name: "Constat d'abandon de concessions", category_name: 'Procès-verbal', files: [f('constat', 'Constat')] },
    { name: 'Délibérations du Conseil Municipal du 2 mars 2026', category_name: 'Délibération', files: [f('double', 'Tarifs')] },
    { name: 'Délibérations du Conseil Municipal du 14 décembre 2026', category_name: 'Délibération', files: [f('seule', 'Tarifs')] },
    { name: 'Compte rendu du Conseil Municipal du  02.03.2026', category_name: 'Conseil Municipal', files: [f('cr-double', 'Compte rendu')] },
    { name: 'Compte rendu du Conseil Municipal du 8.12.2025', category_name: 'Conseil Municipal', files: [f('cr', 'Compte rendu')] },
    { name: 'Compte rendu du Conseil Municipal du 08.12.2025', category_name: 'Conseil Municipal', files: [f('cr-bis', 'Compte rendu')] },
    { name: 'Ordre du jour du Conseil Municipal du 14 décembre 2026', category_name: 'Ordre du jour', files: [f('ordre', 'Ordre du jour')] },
  ];
  const page = `<script id="__NEXT_DATA__" type="application/json">${JSON.stringify({ props: { pageProps: { legalDisplayDocuments: publies } } })}</script>`;
  ok(
    pdfsDe(page, 'https://www.intramuros.org/embed/affichage-legal').map((u) => u.split('/').pop()).join() === 'pv.pdf,cr.pdf,seule.pdf',
    "l'affichage légal d'IntraMuros : les procès-verbaux, puis le compte rendu ou les délibérations des seules séances sans procès-verbal",
  );
}
ok(
  pdfsDe('<a href="https://api.neopse.com/rest/site/files/download/216" class="x" title="Télécharger">PV.pdf (PDF - 0.85Mo)</a>', 'https://www.exemple.fr').length === 1,
  "une pièce jointe de Neopse se reconnaît aussi au texte de son lien",
);
{
  const [u] = pdfsDe('<a data-downloadurl="https://www.aurillac.fr/download/pvcm-19062025/?wpdmdl=138105&refresh=6b34fa835b77c">Télécharger</a>', 'https://www.aurillac.fr/');
  const media = '<a class="cab-SlideshowItem-title" href="/fr/media/cr-cm-4-mars-2021/">CR</a>';
  const [m] = pdfsDe(media, 'https://www.arpajonsurcere.com/');
  ok(
    u === 'https://www.aurillac.fr/download/pvcm-19062025/?wpdmdl=138105' && idDe(u) === 'pvcm-19062025' &&
      idDe(m) === 'cr-cm-4-mars-2021' && pdfsDe(media.replace('cab-SlideshowItem', 'x'), 'https://www.exemple.fr/').length === 0,
    'un PDF dont l’adresse finit par une barre (Aurillac, Arpajon-sur-Cère) garde son nom, sans le jeton de visite',
  );
}
ok(
  pageDeControle('<html><head><meta http-equiv="refresh" content="0;/.well-known/sgcaptcha/?r=%2Fcomptes-rendus%2F"></meta></head></html>') && !pageDeControle('<a href="/cr.pdf">CR</a>'),
  'un captcha servi à la place de la page (Massiac) n’est pas pris pour une page sans document',
);
{
  const page = 'https://www.saas-legalview.fr/public/legalview/mairie-x/theme/638e117df8154713768d0ba5';
  const lu = themeLegalView('{"documents":[{"_id":"69dd","title":"CR CM","documentType":"pdf"},{"_id":"70aa","title":"Vidéo","documentType":"mp4"}],"subThemes":[{"_id":"6b11","documentCount":2},{"_id":"6b12","documentCount":0}]}', page);
  ok(
    apiLegalView(page) === 'https://www.saas-legalview.fr/api/public/legalview/org/mairie-x/theme/638e117df8154713768d0ba5' &&
      apiLegalView('https://www.exemple.fr/public/legalview/mairie-x/theme/638e117df8154713768d0ba5') === '' &&
      lu.pdfs.length === 1 && idDe(lu.pdfs[0].url) === '69dd' && lu.sousThemes.join() === 'https://www.saas-legalview.fr/public/legalview/mairie-x/theme/6b11',
    'un thème de LegalView donne ses PDF, avec leur propre identifiant, et ses sous-thèmes non vides',
  );
}
ok(
  pdfsDe('<a href="document-315.html"><span>compte rendu</span> (PDF 399.19 Ko)</a> <a href="document-176.html">compte rendu (DOCX 24 Ko)</a>', 'https://www.exemple.fr/').join() === 'https://www.exemple.fr/document-315.html',
  "un PDF servi sous « document-315.html » se reconnaît à ce qu'annonce son lien, un fichier Word n'est pas pris",
);

// Le décompte s'imprime dans les deux sens, en chiffres ou en lettres, mais ne se mélange pas.
{
  const voixDe = (pour: number, contre: number, abstention: number, page: string) => controler([lu({ numero: '', resume: '', pour, contre, abstention })], [page], new Set()).deliberations[0].voix?.join() ?? '';
  ok(voixDe(17, 2, 0, 'à la majorité (17 voix pour, 2 voix contre et 0 abstention)') === '17,2,0' && voixDe(12, 1, 1, 'douze voix pour, une voix contre et 1 abstention') === '12,1,1', 'un décompte « 17 voix pour » se confirme');
  ok(voixDe(18, 0, 0, 'Vote : Pour18 / ContreO / Abstention 0O') === '18,0,0' && voixDe(27, 0, 0, '27 voix pour,0 voix contre et O abstention') === '27,0,0' && voixDe(8, 0, 0, 'Pour : 08 Contre : 00 Abstentions : 00') === '8,0,0', 'un zéro lu comme la lettre O reste un zéro');
  // Décision du 2 janvier 2027 : Perpignan imprime « 40 POUR / 12 CONTRE(S) », sans ligne d'abstention.
  const nombres = (pour: number | null, contre: number | null, abstention: number | null, page: string) => JSON.stringify(controler([lu({ numero: '', resume: '', pour, contre, abstention })], [page], new Set()).deliberations[0].voix);
  ok(nombres(40, 12, null, 'adopte à la majorité\n40 POUR\n12 CONTRE(S) : trois élus') === '[40,12,null]' && nombres(51, null, 1, '51 POUR\n1 ABSTENTION(S)') === '[51,null,1]', 'un décompte partiel est gardé tel qu’imprimé');
  ok(nombres(40, 13, null, '40 POUR\n12 CONTRE(S)') === 'null' && nombres(52, null, null, '52 POUR') === 'null' && nombres(null, 1, 2, '1 contre, 2 abstentions') === 'null', 'un décompte partiel démenti, ou sans de quoi comparer, est retiré');
  ok(nombres(24, 7, null, 'Pour : 24 Abstention : 7 Contre : / NBRE VOIX\nPour 20 Contre 7') === 'null' && nombres(24, 3, null, '24 voix pour, 3 contre et 2 abstentions') === 'null', 'un décompte partiel dont le troisième nombre est imprimé à côté est retiré');
  ok(partielImprime([40, 12, null], ['Approuvée à la majorité : 40 pour, 12 contre (M. X).']), 'un vote imprimé sans abstention se garde tel quel');
  ok(!partielImprime([12, null, 1], ['par 12 voix pour, 1 abstention et 2 contre : vote le budget.', 'Point suivant : 12 voix pour, puis, après un long échange entre les élus, 1 abstention.']), 'le troisième nombre imprimé au même vote fait écarter le décompte partiel');
  ok(JSON.stringify(accorderVoix([40, 12, null], [40, 12, 3])) === '[40,12,3]' && accorderVoix([40, 12, null], [39, 12, 3]) === 0, 'deux décomptes d’un même vote se complètent, ou s’annulent');
  ok(voixDe(2, 0, 0, '17 voix pour, 2 voix contre, 0 abstention') === '' && voixDe(7, 2, 0, '17 voix pour, 2 voix contre, 0 abstention') === '', 'un autre décompte est retiré, même proche');
}

// Une prime de « pouvoir d'achat » n'est pas une procuration, et un intitulé voisin des présents n'est pas un nom.
{
  const texte = "Présents : M. DURAND Paul, Mme BUDGET Anne\nPIERREFEU Luc\n\nPrime de Pouvoir d'Achat Exceptionnelle\nCREATION D'UN POSTE DE SECRETAIRE DE MAIRIE\nM. Lenoir donne pouvoir à M. Vasseur\nPouvoir : ROUSSILLON à DURAND";
  const noms = nomsDu(texte, []);
  ok(['durand', 'pierrefeu', 'lenoir', 'vasseur', 'roussillon'].every((n) => noms.has(n)), 'les présents et les pouvoirs restent des noms à retirer');
  ok(!noms.has('exceptionnelle') && !noms.has('poste') && !noms.has('creation') && !noms.has('achat'), 'les mots d’un intitulé ne sont pas des noms');
  const garde = (objet: string) => controler([lu({ numero: '', objet, resume: '', pour: null, contre: null, abstention: null, resultat: 'non_indique' })], [`${texte}\n${objet}`], nomsDu(texte, ['Martin'])).deliberations[0].objet;
  ok(garde('Bâtiment de Saint Martin de Boisy') !== '' && garde('Terrain vendu à Martin') === '', 'une commune dont le nom est aussi celui d’un élu ne le nomme pas');
}

// Aubenas charge ses documents dossier par dossier, en JSON.
{
  const page = 'https://www.exemple.fr/seances', t = `${page}/navigationTableau/6691`;
  ok(tableauDe(`"url": "${t}",`, page) === t && tableauDe('"url": "https://autre.fr/navigationTableau/1"', page) === '', 'le tableau des séances se trouve dans la page, sur le même site seulement');
  const lu = lignesDuTableau(JSON.stringify({ data: [['Retour', '', '', '', '', 'parent', '12'], ['2026', '', '', '', 'Voir', 'dossier', 3361], ['16 mars &#39;23 - <b>procès verbal</b>', '', '', '', 'Télécharger', 'acte', 'https://www.exemple.fr/download_file/413cf138-4f9e-43e8-bd55-bd1250819b8d/308']] }), `${t}?sujetID=1`);
  ok(lu.dossiers.join() === `${t}?sujetID=3361` && lu.pdfs.length === 1 && lu.pdfs[0].titre === "16 mars '23 - procès verbal", 'un dossier et un document du tableau se lisent');
  ok(idDe(lu.pdfs[0].url) === '413cf138-4f9e-43e8-bd55-bd1250819b8d', 'un document du tableau a son propre identifiant');
}

// Un nom sûr (civilité, prénom voisin, élu connu) reste un nom ; un mot courant, un prénom ou une commune ne l'est qu'avec un contexte de personne.
{
  const texte = 'Présents : Jean PETIT, ROCHETTE Anne, Mme Vasseur\nNombre de conseillers : 12, Ville de Nevers, Foncier\n\nLe nombre de voix.';
  const lieux = new Set(['nevers']);
  const noms = nomsDu(texte, ['Moulin'], lieux);
  ok(['petit', 'rochette', 'vasseur', 'moulin'].every((n) => noms.has(n)) && !['nombre', 'nevers', 'foncier', 'jean', 'anne'].some((n) => noms.has(n)), 'une ligne de présence donne les noms, pas les mots qui les entourent');
  const nomme = (t: string) => pourquoiNomme(t, noms, lieux).length > 0;
  ok(['Vente PETIT, parcelle AB 12', 'Terrain vendu à Moulin', 'Préemption : maison Rochette', 'LOCATION SALLE A VASSEUR', 'Consorts Petit : échange'].every(nomme), 'un nom qui est aussi un mot reste retiré dans une vente ou devant un destinataire');
  ok(!['Fixation du nombre d’adjoints', 'Achat de petit matériel : PETIT ÉQUIPEMENT', 'Théâtre municipal de Nevers', 'Rue du Moulin : éclairage', 'SUBVENTION AU COLLEGE JEAN MOULIN'].some(nomme), 'un intitulé sans personne est gardé, même si un élu porte un de ses mots');
  ok(elusDe('03165').length > 3 && elusDe('03165').every((n) => n.length >= 3), 'les élus connus d’une commune sont lus par leur nom entier');
}

// Les numéros d'acte, sous toutes leurs formes.
ok(
  numeroRetrouve('20251905-02', '20251905-02 réhabilitation de la salle') && numeroRetrouve('DEL2026-063', 'Délibération DEL2026-063') && numeroRetrouve('DE_2025_38', 'objet : DE 2025 38 vote') && numeroRetrouve('12/2024', 'n° 12 / 2024'),
  'un numéro imprimé se retrouve, collé à une date, à des lettres ou à des soulignés',
);
ok(!numeroRetrouve('2023-4', 'délibération 2023-47') && !numeroRetrouve('2/2024', 'n° 12/2024') && !numeroRetrouve('DE_2025_38', 'DE_2025_39'), 'un autre numéro ne le confirme pas');

// Le nom du fichier confirme une date lue sur l'image, et elle seule.
ok(
  seanceDuNom('2023-01-23', 'https://a.fr/PROCES-VERBAL-du-23-janvier-2023.pdf') &&
    seanceDuNom('2024-10-12', 'https://a.fr/Liste-deliberation_CM241012.pdf') &&
    seanceDuNom('2017-11-24', 'https://a.fr/1513869667-20171124-Reunion.pdf') &&
    seanceDuNom('2025-09-16', 'https://a.fr/PV_16-09-25_sign%C3%A9_compressed.pdf'),
  'une date lue que répète le nom du fichier est gardée',
);
ok(
  !seanceDuNom('2022-06-28', 'https://a.fr/2022-06-22-releve-deliberations.pdf') && !seanceDuNom('', 'https://a.fr/PV-23-01-2023.pdf') && !seanceDuNom('2023-01-02', 'https://a.fr/PV-23-01-2023.pdf'),
  'un nom de fichier qui dit une autre date ne confirme rien',
);

// Un PDF qui réunit plusieurs séances (Saint-Bonnet-de-Rochefort, un fichier par année) : chaque délibération a la sienne.
const annuel = reunir({ code: '03999', site: '', page: 'https://www.exemple.fr/deliberations', acces: 'ouvert', verifie: '' }, [
  sansDate(doc('proces-verbal', 'annee', [...numeros(['1/2024'], 1).map((x) => ({ ...x, seance: '2024-01-15' })), ...numeros(['2/2024'], 3).map((x) => ({ ...x, seance: '2024-03-20' })), ...numeros(['3/2024'], 4)])),
]);
ok(annuel.d.map((x) => `${x[0]} ${x[1]}`).join() === '2024-03-20 2/2024,2024-01-15 1/2024', 'un fichier annuel se range par séance ; une délibération sans date reste écartée');
const dates = controler([lu({ numero: '', seance: '2024-01-15', page: 1 }), lu({ numero: '', seance: '2024-03-20', page: 1 })], ['Séance du 15 janvier 2024 : ', 'Séance du 20 mars 2024 : '], new Set());
ok(dates.deliberations[0].seance === '2024-01-15' && !dates.deliberations[1].seance, 'la date d’une séance imprimée plus loin ne vaut pas pour une délibération qui la précède');

// Le jour de dépôt que porte le nom du fichier, à Paris, et celui d'un dépôt antérieur gardé en second.
ok(deposes('https://www.exemple.fr/userfile/fichier-telechargement/1790868290-Proces-verbal-CM-N-7-du-28.07.26.pdf').join() === '2026-10-01', 'le jour de mise en ligne se lit dans l’horodatage du nom');
ok(deposes('https://www.exemple.fr/userfile/1712840240-1676446794-PV-CM-n9-DU-27.12.2022.pdf').join() === '2024-04-11,2023-02-15', 'un fichier redéposé garde le jour du dépôt antérieur');
ok(deposes('https://www.exemple.fr/userfile/1767222000-x.pdf').join() === '2026-01-01', 'le jour est celui de Paris : 31 décembre 23 h en temps universel, 1er janvier à Paris');
ok(deposes('https://www.exemple.fr/doc04365420220914162010.pdf').length === 0, 'un nom sans horodatage ne donne aucun jour');

// Un site qui refuse les robots : bloqué, sauf la déclaration `malgreRobots` (décision du 17 décembre 2026), que la page dit.
const commune = (acces: 'robots' | 'robots-ia', malgre?: boolean) =>
  reunir({ code: '03999', site: '', page: 'https://www.exemple.fr/deliberations', acces, ...(malgre ? { malgre } : {}), verifie: '' }, [doc('liste', 'liste', numeros(['46/2025', '47/2025'], 1))]);
ok(commune('robots').bloque === 'robots' && commune('robots').malgre === '', 'un refus du robots.txt sans déclaration bloque la commune');
ok(commune('robots-ia', true).bloque === '' && commune('robots-ia', true).malgre === 'robots-ia' && commune('robots-ia', true).d.length === 2, 'une déclaration malgreRobots fait lire la commune, et le refus reste dit');

{
  const noms = nomsDu('Secrétaire de séance : Mme DUVERT Anne, Conseil départemental de l’Allier\nSubvention demandée au Département de l’Allier, avis de la Commission.', ['ALLIER-DUPRE']);
  ok(noms.has('duvert') && !noms.has('allier'), 'un mot précédé d’un article dans le document n’est pas un nom : l’Allier');
}
{
  const titre = ['SEANCE DU VINGT QUATRE NOVEMBRE DEUX MIL VINGT TROIS'];
  ok(
    seanceVerifiee('2023-11-24', titre) === '2023-11-24' && seanceVerifiee('2023-11-04', titre) === '' && seanceVerifiee('2020-11-24', titre) === '',
    'une date de séance tout en lettres est gardée, sans confondre le 4 et le 24, ni 2020 et 2023',
  );
}
{
  const resume = (montant: string, page: string) =>
    controler([lu({ objet: 'Subvention de voirie', resume: `Le conseil demande une subvention de voirie de ${montant} €.` })], [`Subvention de voirie : le conseil demande une subvention de ${page} €`], new Set()).deliberations[0].resume !== '';
  ok(resume('7 640,55', '7 640, 55') && resume('3 820,27', '3820.27'), 'un montant imprimé « 7 640, 55 » ou « 3820.27 » confirme le même montant');
  ok(!resume('13 530,54', '18 530.54') && !resume('7 640,55', '7 640, 58'), 'un montant dont un chiffre diffère fait retirer le résumé');
}
{
  const x = { numero: '12', page: 3, objet: 'Budget', resume: '' };
  const e = ['12 : un nombre du résumé est absent de la lecture de Tesseract, résumé retiré'];
  ok(!textesRevenus({ deliberations: [x], ecartes: e }).length, 'un résumé retiré et vide passe la validation');
  ok(textesRevenus({ deliberations: [{ ...x, resume: 'Le budget est de 12 €.' }], ecartes: e }).length === 1, 'un résumé retiré, mais présent, est refusé');
  ok(textesRevenus({ deliberations: [{ ...x, numero: '', resume: 'Le budget.' }], ecartes: ["page 3 : l'intitulé nomme quelqu'un, retiré"] }).length === 1, 'un intitulé retiré, mais présent, est refusé, désigné par sa page');
}
ok(seanceVerifiee('2026-05-20', ["L'an deux-mille-vingt-six, le mercredi 20 mai à 18h30"]) === '2026-05-20', "l'année en lettres avec des traits d'union (Ambierle)");
ok(
  seanceVerifiee('2026-03-20', ["L'an deux mille vingt-six, le vingt du mois de mars à 18 heures"]) === '2026-03-20' &&
    seanceVerifiee('2026-04-20', ["L'an deux mille vingt-six, le vingt du mois d’avril à 18 heures"]) === '2026-04-20' &&
    seanceVerifiee('2026-03-27', ["L'an deux mille vingt-six, le vingt du mois de mars à 18 heures"]) === '',
  'le procès-verbal officiel de l’élection du maire écrit « le vingt du mois de mars » (Mazille)',
);
{
  const thiers = 'User-agent: *\nDisallow: /wp-content/\nAllow: /wp-content/uploads/\n';
  ok(acces(thiers, '/wp-content/uploads/2021/pv.pdf') === 'ouvert', 'un « Allow » plus précis rouvre un sous-dossier (Thiers)');
  ok(acces(thiers, '/wp-content/themes/x.pdf') === 'robots', 'le reste du dossier refusé le reste');
  ok(acces('User-agent: *\nAllow: /\nDisallow: /pv\n', '/pv/2026.pdf') === 'robots', "un « Allow: / » général n'ouvre pas ce qu'une règle plus précise refuse");
  ok(acces('User-agent: Claude-User\nDisallow: /\n\nUser-agent: *\nAllow: /\n', '/pv') === 'robots-agent', "l'autorisation générale ne lève pas un refus de Claude-User");
}
// Le nom d'un lieu public est un hommage : il ne se confond pas avec celui d'un élu. Celui d'un particulier part.
const nomme = (objet: string) =>
  controler(
    [{ numero: '', objet, famille: 1, resume: '', resultat: 'non_indique', pour: null, contre: null, abstention: null, sur_une_personne: false, page: 1 }],
    [objet],
    new Set(['jean', 'philippe', 'martin', 'durand']),
  ).ecartes.length > 0;
for (const lieu of ['Bail au 60 avenue Jean Jaurès', 'Travaux au musée Charles-Louis Philippe', 'Toiture de l’école Jean Moulin', 'Voirie de la rue de la mairie'])
  ok(!nomme(lieu), `un lieu garde son nom : ${lieu}`);
for (const qui of ['Vente à Durand', 'Salle louée à Martin', 'Mise à disposition de la salle des fêtes à Durand', 'Propriété Durand, rue Neuve', 'École Jean Moulin et Martin', 'Terrain de Durand, rue Jean Jaurès'])
  ok(nomme(qui), `un particulier ne reste pas nommé : ${qui}`);

// Un refus nommé des agents qui lisent pour une personne, ou de Rouages.fr, ne se lève pas (décision du 17 décembre 2026).
ok(acces('User-agent: Claude-User\nDisallow: /\n\nUser-agent: *\nDisallow: /', '/deliberations') === 'robots-agent', 'un refus de Claude-User passe avant le refus générique');
ok(acces('User-agent: rouages.fr\nDisallow: /pv', '/pv/2026') === 'robots-agent', 'un refus qui nomme Rouages.fr est un refus des agents');
ok(acces('User-agent: GPTBot\nDisallow: /', '/deliberations') === 'robots-ia', 'un refus des robots d’entraînement reste un refus des robots d’IA');
const agent = reunir({ code: '03999', site: '', page: 'https://www.exemple.fr/deliberations', acces: 'robots-agent', malgre: true, verifie: '' }, [doc('liste', 'liste', numeros(['46/2025'], 1))]);
ok(agent.bloque === 'robots-agent' && agent.malgre === '', 'malgreRobots ne lève pas un refus des agents, même inscrit dans commune.json');

// Le dossier des documents peut être refusé quand la page ne l'est pas : Joomla range ses PDF sous /images/.
ok(acces('User-agent: *\nDisallow: /images/', '/index.php') === 'ouvert' && acces('User-agent: *\nDisallow: /images/', '/images/stories/documents/pv.pdf') === 'robots', 'un PDF sous un dossier refusé est refusé, même si sa page ne l’est pas');
// Les filtres `garder` : listes et procès-verbaux lus, délibérations une à une, ordres du jour et recueils écartés.
const garde = (code: string, nom: string) => COMMUNES[code].garder!.test(`/wp-content/uploads/2026/04/${nom}`);
ok(['LISTE-DES-DELIBERATIONS-8.4.26.pdf', 'PV-du-27.04.26.pdf', 'Liste-deliberations-du-17-septembre-2026.pdf'].every((n) => garde('03264', n)) && !['20-26.pdf', 'DELIBERATIONS-60-A-70.pdf'].some((n) => garde('03264', n)), 'Saint-Yorre : listes et procès-verbaux, pas les délibérations une à une');
ok(['LISTE-DES-DELIBERATIONS-CM-20-MARS-2026.pdf', '05-JUIN-2026-PV-de-seance.pdf', 'PROCES-VERBAL-CM-26-mai-2020.pdf'].every((n) => garde('03023', n)) && !['2026-DECEMBRE-16-ODJ-du-CM.pdf', 'RECUEIL-DES-ACTES-ADMINISTRATIFS-DU-2eme-TRIMESTRE-2020.pdf'].some((n) => garde('03023', n)), 'Bellerive-sur-Allier : ni ordres du jour ni recueils d’actes');

// Une liste qui dit « Approuvée » et un extrait qui donne neuf voix contre : la page ne dit pas « adoptée ».
{
  const fiche = { code: '03999', site: '', page: 'https://www.exemple.fr/deliberations', acces: 'ouvert' as const, verifie: '' };
  const vote = (resultat: 'adoptee' | 'rejetee', voix: DocumentLu['deliberations'][number]['voix']) => [{ numero: '23-2024', objet: 'Signature de la convention', famille: 3, resume: '', resultat, voix, page: 1 }] as DocumentLu['deliberations'];
  const fusion = (l: DocumentLu['deliberations'], e: DocumentLu['deliberations']) => reunir(fiche, [doc('liste', 'liste', l), doc('proces-verbal', 'pv', e)]).d;
  const avec = fusion(vote('adoptee', null), vote('rejetee', [0, 9, 1]));
  ok(avec.length === 1 && avec[0][5] === 'r', 'résultats contraires : la lecture qui donne les voix l’emporte');
  ok(fusion(vote('adoptee', null), vote('rejetee', null))[0][5] === '', 'résultats contraires sans aucune voix : le résultat n’est pas indiqué');
}

// Un robots.txt absent ne refuse rien ; injoignable, il ne dit rien, et la commune est reportée (RFC 9309).
ok(robotsAbsent(new Error('https://files.appli-intramuros.com/robots.txt : 403')) && robotsAbsent(new Error('https://x.fr/robots.txt : 404')), 'un robots.txt en 4xx est absent : rien n’est refusé');
{
  const pgm = Buffer.from('P5\n3 2\n255\nabcdef', 'latin1');
  const lu = (sens: 90 | 270) => Buffer.from(tournerPgm(pgm, sens)).toString('latin1');
  ok(lu(90) === 'P5\n2 3\n255\ndaebfc' && lu(270) === 'P5\n2 3\n255\ncfbead', 'une page couchée se tourne d’un quart de tour, des deux côtés');
}
ok(
  pdfsDe('<a href="https://ex.fr/pdfjs/web/viewer.html?file=https://ex.fr/PV-1.pdf">x</a><a href="https://ex.fr/PV-1.pdf">x</a>', 'https://ex.fr/').join() === 'https://ex.fr/PV-1.pdf',
  'une visionneuse pdf.js ne compte pas pour un second document',
);
ok(
  memeAdresse('http://www.exemple.fr/a.pdf', 'https://www.exemple.fr/a.pdf\n') && !memeAdresse('https://www.exemple.fr/a.pdf', 'https://www.exemple.fr/b.pdf'),
  'une adresse passée de http à https reste le même document',
);
ok(
  baseDe('<p>', 'https://www.exemple.fr/conseil/cr.php') === 'https://www.exemple.fr/conseil/cr.php' && baseDe('<base href="/">', 'https://www.exemple.fr/conseil/cr.php') === 'https://www.exemple.fr/',
  'un lien relatif part de la page qui le porte, ou de sa balise <base>',
);
const signe = pdfsDe('<a href="https://cdn.website-editor.net/s/a/PV+1.pdf?Expires=1&amp;Signature=x~y__&amp;Key-Pair-Id=K">PV</a>', 'https://exemple.fr/');
ok(signe.length === 1 && signe[0] === 'https://cdn.website-editor.net/s/a/PV+1.pdf' && adresseALire(signe[0]) === `${signe[0]}?Expires=1&Signature=x~y__&Key-Pair-Id=K`, 'une adresse signée s’ouvre avec sa signature, et garde son adresse nue pour identité');
ok(sansLienDirect(signe[0]) && !sansLienDirect('https://exemple.fr/PV-1.pdf'), 'un document à adresse signée renvoie à la page de la commune');
ok(adresseALire('https://www.saint-georges-cantal.fr/fs/Root/a-PV.pdf') === 'https://v-assets.cdnsw.com/fs/Root/a-PV.pdf' && !sansLienDirect('https://www.saint-georges-cantal.fr/fs/Root/a-PV.pdf'), 'un dossier redirigé se lit chez son hébergeur, et le lien affiché reste celui de la commune');
const page = (titre: string) => new TextEncoder().encode(`<!DOCTYPE html><html><head><title>${titre}</title></head></html>`);
ok(controleAntiRobots(page('One moment, please...')) && !controleAntiRobots(page('Comptes rendus du conseil')), 'une page de contrôle anti-robots, servie en 200, n’est pas prise pour une page sans document');
ok(!robotsAbsent(new Error('https://www.molles.fr/robots.txt : 503')) && !robotsAbsent(new Error('fetch failed')), 'un robots.txt en 5xx ou injoignable n’est pas pris pour absent');

// Deux documents de même nom dans deux dossiers de téléversement : chacun son identifiant, et celui qui est déjà rangé garde le sien.
{
  const a = 'https://x.fr/wp-content/uploads/2023/06/Liste-des-deliberations.pdf';
  const b = 'https://x.fr/wp-content/uploads/2024/12/Liste-des-deliberations.pdf';
  const seul = 'https://x.fr/wp-content/uploads/2024/12/PV-du-5-juin.pdf';
  const vide = mkdtempSync(join(tmpdir(), 'delib-'));
  departager([a, b, seul], vide);
  ok(idDe(a) !== idDe(b) && idDe(a).startsWith('liste-des-deliberations-') && idDe(seul) === 'pv-du-5-juin', 'deux documents de même nom ont chacun leur identifiant');
  const range = mkdtempSync(join(tmpdir(), 'delib-'));
  writeFileSync(join(range, 'liste-des-deliberations.json'), JSON.stringify({ url: b }));
  departager([a, b, seul], range);
  ok(idDe(b) === 'liste-des-deliberations' && idDe(a) !== idDe(b), 'le document déjà rangé sous le nom seul le garde');
}

{
  // Une page de texte sous un grand logo garde son texte ; le texte caché d'un scan, ou une page de signatures seule, non.
  const entete = 'page num type width height color comp bpc enc interp object ID x-ppi y-ppi size ratio\n------';
  const s = surfacesImages(`${entete}\n 1 0 image 1200 1200 rgb 3 8 jpeg no 10 0 600 600 90K 2%\n 1 1 smask 5000 5000 gray 1 8 image no 11 0 100 100 1K 1%\n 2 2 image 2480 3508 rgb 3 8 jpeg no 12 0 300 300 1M 4%`);
  const prose = 'Le conseil municipal décide à l’unanimité de voter le budget de la commune pour l’année et autorise le maire à signer. '.repeat(4);
  ok(Math.round(s.get(1)!) === 4 && Math.round(s.get(2)!) === 97, 'la surface d’une image se compte en pouces, sans son masque');
  ok(pageNumerique(prose, s.get(1)!) && !pageNumerique(prose, s.get(2)!), 'un logo garde à la page son texte, une image de la page entière non');
  ok(!pageNumerique('Le maire', 0) && pageNumerique('Le maire', 0, true), 'une page courte n’est crue que dans un document qui a son texte');
}

if (echecs) {
  console.error(`\n${echecs} contrôle(s) en échec.`);
  process.exit(1);
}
console.log('\nLe contrôle des délibérations lues tient.');
