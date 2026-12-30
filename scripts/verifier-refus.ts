/**
 * Pourquoi une source a refusé, contre un petit serveur local qui rejoue les
 * réponses du 26 décembre 2026 ; et l'édition de Sitadel à demander.
 */
import { champsCorriges, controlerCorrections, lireCorrections } from '../src/modele/corrections-communes.ts';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { direErreur, lireJsonDe, lireObstinement, raisonDuRefus } from './refus.ts';
import { editionLisible } from './logements-emettre.ts';
import { meilleurAvis, numeroFixe, telephonesDeLAvis } from './boamp-telephones.ts';
import { collecteReliee, reperes } from '../src/modele/fraicheur.ts';
import { lireRues, lireSecteurs, lyceesProches, type College } from './secondaire-emettre.ts';
import { agenda, controlerEcheances, echeances, plier } from '../src/modele/echeances.ts';
import { codeDeLaBalance, communesEquipees, mairiesProches } from './titres-emettre.ts';
import { chercherRues, collegesDe, decouper, ditRue } from '../src/modele/college-rues.ts';
import { nomEtablissement } from '../src/vues/nom-ecole.ts';
import type { Ingestion } from '../src/modele/versions.ts';

/** Les collectes dont l'échec ne se dit que sur /methode et /sources : pas de paragraphe de source à elles. */
const SANS_BLOC: string[] = [
  'Délibérations',
  'Subventions',
  'Déclarations des élus (HATVP)',
  'Cantons des communes (COG de l’INSEE)',
  'Autorités de la mobilité',
  'Indices de l’INSEE (IRL, prix des logements anciens)',
  'Déflateurs de l’INSEE (IPC, prix du PIB)',
  'DPE des maisons',
  'Banc d’essai de l’estimation',
  'Circonscriptions législatives',
  'Budget de l’État',
  'Budget voté et exécuté',
  'Budget voté et exécuté, par programme',
  'Budget exécuté, par action, depuis 2010',
  'Dépense publique par fonction',
  'Performance des programmes',
  'Voirie de la DGF',
  'Blasons',
  'Trajets de covoiturage',
  'Contours des communes',
  'Groupes d’action locale LEADER',
  'Zones à faibles émissions',
  'Patrimoine mondial',
  'Délibérations lues dans les PDF des communes',
  'Habitants à distance',
  'Proximité',
];

const VERT = '\x1b[32m', ROUGE = '\x1b[31m', RAZ = '\x1b[0m';
let echecs = 0;
function attendre(nom: string, obtenu: unknown, voulu: unknown) {
  const ok = JSON.stringify(obtenu) === JSON.stringify(voulu);
  if (!ok) echecs++;
  console.log(`${ok ? `${VERT}  ok  ` : `${ROUGE}ÉCHEC `}${RAZ}${nom}${ok ? '' : ` → ${JSON.stringify(obtenu)}, attendu ${JSON.stringify(voulu)}`}`);
}

const PAGE = (titre: string) => `<!DOCTYPE html>\n<html><head><title>${titre}</title></head><body></body></html>`;
let coupures = 0;
const serveur = createServer((q, r) => {
  const rendre = (statut: number, corps: string) => r.writeHead(statut).end(corps);
  if (q.url === '/bon') rendre(200, '{"a":1}');
  else if (q.url === '/ferme') r.writeHead(302, { location: '/maintenance/georisques' }).end();
  else if (q.url === '/maintenance/georisques') rendre(200, PAGE('Service temporairement\n indisponible'));
  else if (q.url === '/demenage') r.writeHead(302, { location: '/bon' }).end();
  else if (q.url === '/portail') rendre(503, PAGE('Géoportail de l&#39;Urbanisme - Maintenance'));
  else if (q.url === '/didon') rendre(400, '{"code":400,"message":"pas disponible avant 2026-12-30"}');
  else if (q.url === '/nu') rendre(404, '');
  else if (q.url === '/page') rendre(200, PAGE('Accueil'));
  else if (q.url === '/coupe') {
    // Un corps annoncé plus long qu'il ne l'est, deux fois ; entier la troisième.
    if (++coupures < 3) {
      r.writeHead(200, { 'content-length': '100' });
      r.write('{"a":');
      setTimeout(() => r.destroy(), 20);
    } else rendre(200, '{"a":2}');
  }
});
await new Promise<void>((ok) => serveur.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${(serveur.address() as AddressInfo).port}`;
const raison = async (chemin: string) => (await raisonDuRefus(await fetch(base + chemin)))?.replace(base, '') ?? null;
const erreurDe = async (f: () => Promise<unknown>) => {
  try {
    return await f();
  } catch (e) {
    return (e as Error).message.replace(base, '');
  }
};

try {
  attendre('une réponse bonne', await raison('/bon'), null);
  attendre('un renvoi ordinaire', await raison('/demenage'), null);
  attendre('un renvoi vers une page de maintenance, servie en 200', await raison('/ferme'),
    'en maintenance (/maintenance/georisques), page « Service temporairement indisponible »');
  attendre('une page de maintenance en 503', await raison('/portail'), 'HTTP 503, page « Géoportail de l\'Urbanisme - Maintenance »');
  attendre('le message d’une API', await raison('/didon'), 'HTTP 400, pas disponible avant 2026-12-30');
  attendre('un refus sans corps', await raison('/nu'), 'HTTP 404');

  const lire = (chemin: string) =>
    erreurDe(() => lireObstinement(base + chemin, () => fetch(base + chemin), (r) => lireJsonDe(r), { pause: 1 }));
  attendre('une page web à la place des données', await lire('/page'), '/page : une page web au lieu des données, page « Accueil »');
  attendre('un corps coupé deux fois se relit', [await lire('/coupe'), coupures], [{ a: 2 }, 3]);

  attendre('une erreur réseau dit sa cause', direErreur(new TypeError('fetch failed', { cause: { code: 'ECONNRESET' } })), 'fetch failed (ECONNRESET)');
  attendre('l’adresse en tête d’un message est ôtée', direErreur(new Error(`https://exemple.fr/${'x'.repeat(300)} : HTTP 503`)), 'HTTP 503');
} finally {
  serveur.closeAllConnections();
  serveur.close();
}

const FICHE = {
  millesime: '2026-12',
  date_diffusion: '2026-12-30T07:45:00.000Z',
  next_millesime_href: 'https://exemple.fr/catalogue?page=datafile&datafileRid=577a&datafileMillesime=2026-11',
};
attendre('avant la diffusion, l’édition précédente', editionLisible(FICHE, new Date('2026-12-26T12:00:00Z')), '2026-11');
attendre('après la diffusion, la nouvelle', editionLisible(FICHE, new Date('2026-12-30T08:00:00Z')), '2026-12');
attendre('sans édition précédente connue, aucun choix', editionLisible({ ...FICHE, next_millesime_href: undefined }, new Date('2026-12-26T12:00:00Z')), null);
attendre('une fiche qui a changé de forme, aucun choix', editionLisible({}), null);

// Ce que le lecteur en voit : le repère de l'encadré « Sources » (src/modele/fraicheur.ts).
const LUE = (...e: string[]): Ingestion => ({ nature: 'complete', fin: new Date('2026-12-27T01:20:00Z'), debut: null, echecs: e });
const RISQUES = 'D’après GASPAR , la base du ministère de la Transition écologique (2026-11-02).';
attendre('un bloc dont la source n’a pas été relue le dit', reperes(RISQUES, LUE('GASPAR indisponible : les risques restent ceux de l’ingestion précédente.')).map((r) => r.court), ['Pas relu à la dernière mise à jour']);
attendre('un autre bloc ne le dit pas', reperes('D’après la base Mérimée du ministère de la Culture', LUE('GASPAR indisponible')).length, 0);
attendre('un chiffre de 2020 est signalé', reperes('D’après le recensement agricole 2020 du service statistique', LUE()).map((r) => r.court), ['Chiffres de 2020']);
attendre('un chiffre de 2023 ne l’est pas', reperes('D’après le recensement de l’INSEE, table « logements ». Le millésime 2023 combine', LUE()).length, 0);
{
  // Une collecte que l'ingestion lance sans bloc relié resterait muette pour le lecteur.
  const lancees = [...readFileSync('scripts/ingerer-territoires.ts', 'utf8').matchAll(/tenter(?:<[^>]*>)?\(\s*'([^']+)'/g)].map((m) => m[1]);
  attendre('chaque collecte est reliée à un bloc, ou dite sans bloc', lancees.filter((n) => !collecteReliee(n) && !SANS_BLOC.includes(n)), []);
}

// Le téléphone d'un syndicat dans ses avis de marché (boamp-telephones.ts).
attendre('un numéro international', numeroFixe('+33 (0)4 70 45 51 67'), '04 70 45 51 67');
attendre('un mobile n’est pas repris', numeroFixe('06 12 34 56 78'), '');
attendre('un numéro incomplet non plus', numeroFixe('04 70 45'), '');
const organisation = (id: string, siret: string, tel: string) => ({
  'efac:Company': { 'cac:PartyIdentification': { 'cbc:ID': { '#text': id } }, 'cac:PartyLegalEntity': { 'cbc:CompanyID': siret }, 'cac:Contact': { 'cbc:Telephone': tel } },
});
const AVIS = JSON.stringify({ EFORMS: { ContractNotice: {
  'cac:ContractingParty': { 'cac:Party': { 'cac:PartyIdentification': { 'cbc:ID': 'ORG-0001' } } },
  'ext:UBLExtensions': { 'ext:UBLExtension': { 'ext:ExtensionContent': { 'efext:EformsExtension': { 'efac:Organizations': { 'efac:Organization': [
    organisation('ORG-0001', '250300000 00010', '+33470455167'), organisation('ORG-0002', '17630000000011', '0473146100'),
  ] } } } } },
} } });
attendre('l’acheteur seul, pas le tribunal', telephonesDeLAvis(AVIS), [['250300000', '04 70 45 51 67']]);
attendre('un avis illisible', telephonesDeLAvis('{'), []);
attendre('l’avis qui confirme passe devant un plus récent', meilleurAvis([['04 70 00 00 00', '2026-10-01', 'b'], ['04 70 45 51 67', '2025-10-01', 'a']], '04 70 45 51 67')?.[2], 'a');
attendre('à défaut, le plus récent', meilleurAvis([['04 70 00 00 01', '2025-10-01', 'a'], ['04 70 00 00 00', '2026-10-01', 'b']], '')?.[2], 'b');

// Ce qu'une mairie fait corriger (corrections-communes.ts) ne vaut que tant que l'annuaire n'a pas changé.
const DIT = { telephone: '04 70 59 70 52', courriel: '', site: '', adresse: '', horaires: '' };
const [corrige] = lireCorrections("corrections:\n- { commune: '03165', le: 2026-12-29, mairie: { telephone: { avant: '04 70 59 70 52', apres: '04 70 00 00 00' } } }");
attendre('la correction d’une mairie s’applique', champsCorriges(corrige, DIT), { telephone: '04 70 00 00 00' });
attendre('elle cesse quand l’annuaire change', champsCorriges(corrige, { ...DIT, telephone: '04 70 11 11 11' }), {});
attendre('et la validation demande de la retirer', controlerCorrections([corrige], () => ({ ...DIT, telephone: '04 70 11 11 11' }), new Set(), () => new Set()).avertissements.length, 1);

// Le collège de secteur : une commune entière, partagée par rues, ou née d'une fusion.
const rang = (code_insee: string, code_rne: string, secteur_unique: string, n = 1) => ({ code_insee, code_rne, secteur_unique, n });
const SECTEURS = lireSecteurs(
  [rang('03165', '0030023J', 'O'), rang('03310', '0030049M', 'N', 90), rang('03310', '0030050N', 'N', 282), rang('01001', '0010001A', 'O'), rang('01002', '0010002B', 'O'), rang('99999', '0030023J', 'O')],
  (c) => (c === '01002' ? '01001' : c === '99999' ? null : c),
);
attendre('une commune qui relève en entier d’un collège', SECTEURS.get('03165'), [1, ['0030023J']]);
attendre('une commune partagée : le plus de rues d’abord', SECTEURS.get('03310'), [0, ['0030050N', '0030049M']]);
attendre('deux communes fusionnées, deux collèges : partagée', SECTEURS.get('01001'), [0, ['0010001A', '0010002B']]);
attendre('un code inconnu n’entre pas', SECTEURS.has('99999'), false);
// Les rues d'une commune partagée (boulevard Denière, à Vichy) et les lycées des environs.
const COL = new Map<string, College>([['0030049M', ['A', '03310', 'Vichy', '']], ['0030050N', ['B', '03310', 'Vichy', '']]]);
const voie = (type_et_libelle: string, n_de_voie_debut: number, n_de_voie_fin: number, parite: string, code_rne: string, code_insee = '03310') => ({ code_insee, type_et_libelle, n_de_voie_debut, n_de_voie_fin, parite, code_rne });
const RUES = lireRues(
  [
    voie('RUE D AMIENS', 1, 999, 'PI', '0030049M'),
    voie('BOULEVARD DENIERE', 1, 119, 'I', '0030049M'),
    voie('BOULEVARD DENIERE', 2, 124, 'P', '0030049M'),
    voie('BOULEVARD DENIERE', 121, 999, 'I', '0030050N'),
    voie('BOULEVARD DENIERE', 126, 9999, 'P', '0030050N'),
    voie('RUE HAUTE', 1, 999, 'PI', '0030049M', '03190'),
    voie('RUE BASSE', 1, 999, 'PI', '0030099Z', '03190'),
  ],
  (c) => c,
  COL,
);
const VICHY = RUES.get('03310')!;
attendre('une rue entière : son collège', VICHY.r['RUE D AMIENS'], 0);
attendre('un collège sans nom : la commune n’a pas de fichier de rues', RUES.has('03190'), false);
attendre('un numéro impair, un pair, de part et d’autre', [119, 121, 124, 126].map((n) => collegesDe(VICHY, 'BOULEVARD DENIERE', n).reponses.map((r) => r.college).join()), ['0', '1', '0', '1']);
attendre('sans numéro, les deux collèges et leurs numéros', collegesDe(VICHY, 'BOULEVARD DENIERE', null), {
  exact: false,
  reponses: [{ college: 0, numeros: 'jusqu’au 119, côté impair ; jusqu’au 124, côté pair' }, { college: 1, numeros: 'à partir du 121, côté impair ; à partir du 126, côté pair' }],
});
attendre('une rue saisie avec ses accents, ses articles et son numéro', chercherRues(VICHY, '12 bis, bd Denière'), ['BOULEVARD DENIERE']);
attendre('le numéro et le nom de la rue', [decouper('12 bis rue de Paris'), decouper('8 mai 1945')], [{ numero: 12, rue: 'rue de Paris' }, { numero: null, rue: '8 mai 1945' }]);
attendre('la rue réécrite', [ditRue('RUE D AMIENS'), ditRue('PLACE DE L HOTEL DE VILLE')], ['Rue d’Amiens', 'Place de l’Hotel de Ville']);
const ly = (uai: string, x: number, voies: number, prive = false) => ({ uai, x, y: 46000, voies, prive });
attendre(
  'les lycées des environs : deux généraux, un professionnel, un privé, du plus près au plus loin',
  lyceesProches([3000, 46000], [ly('a', 3100, 1), ly('b', 3200, 1), ly('c', 3300, 1), ly('d', 3400, 2), ly('e', 3150, 1, true), ly('f', 3500, 2)]).map(([u]) => u),
  ['a', 'e', 'b', 'd'],
);
attendre('le code d’une balance, en métropole et outre-mer', [codeDeLaBalance('003', '165'), codeDeLaBalance('02A', '348'), codeDeLaBalance('103', '213')], ['03165', '2A348', '97213']);
attendre(
  'une commune équipée a reçu au moins une part forfaitaire',
  [...communesEquipees([{ ndept: '003', insee: '165', sd: 0, sc: 9500 }, { ndept: '064', insee: '233', sd: 0, sc: 1352 }, { ndept: '003', insee: '310', sd: 500, sc: 9000 }, { ndept: '003', insee: '999', sd: 0, sc: 9000 }], (c) => (c === '03999' ? null : c))],
  ['03165'],
);
attendre(
  'les mairies équipées : la sienne d’abord, puis les plus proches, même au loin',
  [mairiesProches('a', [3000, 46000], [['b', [3100, 46000]], ['a', [3000, 46000]], ['c', [3050, 46000]]]), mairiesProches('z', [3000, 46000], [['loin', [9000, 46000]]]).map(([c]) => c)],
  [[['a', 0], ['c', 4], ['b', 8]], ['loin']],
);
const dates = { ...echeances(), echeances: [{ id: 'x', nom: 'Vacances, zone A', debut: '2027-02-27', fin: '2027-02-28', genre: 'vacances' as const, zones: ['A' as const], texte: 'Fin ; un mot', sources: ['s'] }], a_venir: [], sources_zones: [] };
attendre('un agenda : la fin d’une journée entière est le lendemain, les virgules sont échappées', agenda(dates, 'A', 'https://rouages.fr').split('\r\n').filter((l) => /^(DT(START|END)|SUMMARY)/.test(l)), ['DTSTART;VALUE=DATE:20270227', 'DTEND;VALUE=DATE:20270301', 'SUMMARY:Vacances\\, zone A']);
attendre('les vacances d’une zone ne vont pas dans l’agenda d’une autre', agenda(dates, 'B', 'https://rouages.fr').includes('VEVENT'), false);
attendre('une ligne d’agenda tient en 75 octets, accents compris', plier('é'.repeat(80)).split('\r\n').every((l) => Buffer.byteLength(l) <= 75), true);
attendre('une date impossible ou une source inconnue est refusée', [controlerEcheances(dates, new Set(['s'])).length, controlerEcheances({ ...dates, echeances: [{ ...dates.echeances[0], debut: '2027-02-30' }] }, new Set()).length], [0, 2]);
attendre('le nom bien écrit de l’annuaire', nomEtablissement('x', 'COLLEGE MADAME DE LA FAYETTE', 'Collège Madame de Lafayette'), { nom: 'Collège Madame de Lafayette', autre: '' });
attendre('deux noms sans un mot commun : les deux', nomEtablissement('x', 'COLLEGE ROMAIN ROLLAND', 'Collège Sébastienne Guyot'), { nom: 'Collège Sébastienne Guyot', autre: 'Collège Romain Rolland' });
attendre('au Mayet-de-Montagne, le nouveau nom d’abord', nomEtablissement('0030023J', 'COLLEGE ALICE ARTEIL', 'Collège Jules Verne').nom, 'Collège Alice Arteil');

console.log(echecs === 0 ? `\n${VERT}Refus conformes.${RAZ}` : `\n${ROUGE}${echecs} règle(s) ne tiennent plus.${RAZ}`);
process.exit(echecs === 0 ? 0 : 1);
