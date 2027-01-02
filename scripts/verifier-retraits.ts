/**
 * Vérifie ce qu'une annonce du BODACC montre d'une entreprise qui a demandé à
 * ne plus être nommée (`retraits.yaml`, section `entreprises`).
 *
 * Le premier cas réel (novembre 2026) l'a montré : pour l'une des deux
 * activités, le « nom commercial » déclaré était le nom de la personne. Garder
 * le nom commercial l'aurait nommée encore. Les noms ci-dessous sont inventés.
 */
import { nomAffiche, nommables, type PersonneAnnonce } from './entreprises-emettre.ts';
import { retraitsDe } from './retraits.ts';
import { ligneConseiller, parNom } from './conseils-emettre.ts';
import { anneeMontree, empreinteAnnee, empreintesAnneesDe } from '../src/modele/retraits-annees.ts';
import { annonceRetenue, titulairesMontres, titulairesRetenus, type AnnonceFichier } from '../src/modele/retraits-entreprises.ts';
import { empreinteCollaborateur, empreintesCollaborateursDe, lignesSansOpposes } from '../src/modele/retraits-declarations.ts';

const ROUGE = '\x1b[31m', VERT = '\x1b[32m', GRIS = '\x1b[90m', RAZ = '\x1b[0m';
let echecs = 0;
function attendre<T>(obtenu: T, attendu: T, pourquoi: string) {
  const ok = JSON.stringify(obtenu) === JSON.stringify(attendu);
  if (!ok) echecs++;
  console.log(
    `${ok ? VERT + '  ok  ' : ROUGE + 'ÉCHEC '}${RAZ}${JSON.stringify(obtenu)}${ok ? '' : ` (attendu ${JSON.stringify(attendu)})`}\n      ${GRIS}${pourquoi}${RAZ}`,
  );
}

const yaml = `
entreprises:
  - "111 111 111"
  - siren: "222222222"
    affichage: commercial
  - siren: "333333333"
    affichage: anonyme
  - siren: "444444444"
    affichage: commercial
  - siren: "555555555"
    affichage: commercial
  - siren: "666666666"
    affichage: autre
`;
const r = retraitsDe(yaml);
attendre([...r.entreprises].sort(), ['111111111', '222222222', '333333333', '444444444', '555555555', '666666666'], 'toutes les oppositions comptent, quel que soit l’affichage');
attendre(r.affichages.get('111111111') ?? null, null, 'un SIREN seul : retrait complet');
attendre(r.affichages.get('666666666') ?? null, null, 'un affichage inconnu vaut retrait complet');
attendre(retraitsDe('').entreprises.size, 0, 'sans fichier, aucune opposition');

const pp = (siren: string, prenom: string, nom: string, commercial = ''): PersonneAnnonce => ({
  siren,
  pp: true,
  nom: `${prenom} ${nom}${commercial ? ` (${commercial})` : ''}`,
  famille: `${prenom} ${nom}`,
  commercial,
});
const vu = (p: PersonneAnnonce[]) => nomAffiche(p, r.entreprises, r.affichages);

attendre(vu([pp('999999999', 'Jeanne', 'DURAND-FICTIF', 'Les Tilleuls')]), 'Jeanne DURAND-FICTIF (Les Tilleuls)', 'sans opposition, rien ne change');
attendre(vu([pp('111111111', 'Jeanne', 'DURAND-FICTIF', 'Les Tilleuls')]), null, 'retrait complet : l’annonce n’est plus montrée');
attendre(vu([pp('222222222', 'Jeanne', 'DURAND-FICTIF', 'Gîte Les Tilleuls')]), 'Gîte Les Tilleuls', 'commercial : le seul nom commercial');
attendre(vu([pp('333333333', 'Jeanne', 'DURAND-FICTIF', 'Gîte Les Tilleuls')]), 'Entreprise individuelle', 'anonyme : aucun nom');
attendre(vu([pp('444444444', 'Jeanne', 'Durand-Fictif', 'JEANNE DURAND FICTIF')]), 'Entreprise individuelle', 'commercial, mais le nom commercial est le nom de la personne : anonyme');
attendre(vu([pp('444444444', 'Jeanne', 'Bénard', 'Atelier Benard')]), 'Entreprise individuelle', 'le nom de famille dans le nom commercial, accents et casse mis à part : anonyme');
attendre(vu([pp('555555555', 'Jeanne', 'DURAND-FICTIF')]), 'Entreprise individuelle', 'commercial sans nom commercial : anonyme');
attendre(vu([pp('222222222', 'Jeanne', 'Bernard', 'Bernardin Traiteur')]), 'Bernardin Traiteur', 'un nom qui en contient un autre n’est pas le même mot');
attendre(
  vu([{ siren: '333333333', pp: false, nom: 'SCI DES TILLEULS', famille: '', commercial: '' }, pp('999999999', 'Paul', 'MARTIN-FICTIF')]),
  'Société, Paul MARTIN-FICTIF',
  'une société anonyme parmi d’autres personnes : seule elle perd son nom',
);
attendre(
  vu([{ siren: '222222222', pp: false, nom: 'SCI DES TILLEULS', famille: '', commercial: '' }]),
  'SCI DES TILLEULS',
  'une société en commercial garde sa dénomination',
);

// La liste des personnes telle que le BODACC la publie.
const annonce = JSON.stringify({
  personne: {
    typePersonne: 'pp',
    nom: 'DURAND-FICTIF',
    prenom: 'Jeanne, Marie',
    nomCommercial: 'Gîte Les Tilleuls',
    numeroImmatriculation: { numeroIdentification: '222 222 222' },
  },
});
const n = nommables(annonce)!;
attendre(n.noms, ['Jeanne DURAND-FICTIF (Gîte Les Tilleuls)'], 'le nom affiché sans opposition');
attendre(nomAffiche(n.personnes, r.entreprises, r.affichages), 'Gîte Les Tilleuls', 'de l’annonce publiée au nom affiché');

attendre(vu([pp('222222222', 'Jeanne', 'DURAND-FICTIF', 'Chez Jeanne')]), 'Entreprise individuelle', 'le prénom dans le nom commercial nomme aussi');

// Au build : une opposition inscrite après l'ingestion, sur le fichier tel qu'écrit.
const fichier = (nom: string, sirens: string[], ei: 0 | 1 = 1, n?: number): AnnonceFichier =>
  n ? ['2026-04-23', 0, nom, 'B2026', 'activité', ei, sirens, n] : ['2026-04-23', 0, nom, 'B2026', 'activité', ei, sirens];
const build = (a: AnnonceFichier) => annonceRetenue(a, r)?.[2] ?? null;
attendre(build(fichier('Jeanne DURAND-FICTIF (Gîte Les Tilleuls)', ['999999999'])), 'Jeanne DURAND-FICTIF (Gîte Les Tilleuls)', 'build, sans opposition : rien ne change');
attendre(build(fichier('Jeanne DURAND-FICTIF (Gîte Les Tilleuls)', ['111111111'])), null, 'build, retrait complet');
attendre(build(fichier('Jeanne DURAND-FICTIF (Gîte Les Tilleuls)', ['222222222'])), 'Gîte Les Tilleuls', 'build, commercial');
attendre(build(fichier('Jeanne DURAND-FICTIF (Gîte Les Tilleuls)', ['333333333'])), 'Entreprise individuelle', 'build, anonyme');
attendre(build(fichier('Jeanne DURAND-FICTIF (Jeanne Durand Fictif)', ['444444444'])), 'Entreprise individuelle', 'build, nom commercial qui nomme : anonyme');
attendre(build(fichier('Jeanne DURAND-FICTIF (Bar (le) du Port)', ['222222222'])), 'Bar (le) du Port', 'build, parenthèses dans le nom commercial');
attendre(build(fichier('Jeanne DURAND-FICTIF', ['555555555'])), 'Entreprise individuelle', 'build, sans nom commercial : anonyme');
attendre(build(fichier('SCI DES TILLEULS, Paul MARTIN-FICTIF', ['333333333', '999999999'], 1, 2)), null, 'build, plusieurs personnes dont une s’oppose : retirée jusqu’à l’ingestion');
attendre(build(fichier('SCI DES TILLEULS', ['222222222'], 0)), 'SCI DES TILLEULS', 'build, une société en commercial');
attendre(build(['2026-04-23', 0, 'Jeanne DURAND-FICTIF', 'B2026', 'activité', 1]), 'Jeanne DURAND-FICTIF', 'un fichier d’avant, sans SIREN : le build n’y peut rien, l’ingestion le fera');
// Ce que l'ingestion a déjà appliqué n'est pas appliqué deux fois : le SIREN n'est plus dans le fichier.
attendre(build(fichier('Gîte Les Tilleuls', [])), 'Gîte Les Tilleuls', 'build après une ingestion qui a déjà appliqué');
// L'ingestion et le build disent la même chose.
for (const [siren, commercial] of [['222222222', 'Gîte Les Tilleuls'], ['222222222', 'Jeanne Durand Fictif'], ['333333333', 'Gîte'], ['555555555', '']] as const) {
  const p = pp(siren, 'Jeanne', 'DURAND-FICTIF', commercial);
  attendre(build(fichier(p.nom, [siren])), vu([p]), `ingestion et build d’accord (${siren}, « ${commercial} »)`);
}

// Le titulaire d'un marché qui a demandé le retrait de son nom : il reste au
// marché, sous son SIREN seul (décision du 26 décembre 2026).
const sirene = new Map([['999999999', 'TRAVAUX FICTIFS SARL'], ['111111111', 'Jeanne DURAND-FICTIF'], ['888888888', 'ÉTUDES FICTIVES']]);
const nomDe = (s: string) => sirene.get(s);
attendre(titulairesMontres(['999999999'], nomDe, r.entreprises), { t: [['999999999', 'TRAVAUX FICTIFS SARL']], ts: [], tx: 0 }, 'marché, sans opposition : le titulaire est nommé');
attendre(titulairesMontres(['111111111'], nomDe, r.entreprises), { t: [], ts: ['111111111'], tx: 0 }, 'marché, opposition : le SIREN seul, jamais le nom, et pas un simple nombre');
attendre(
  titulairesMontres(['999999999', '111111111', '777777777', '?DE123'], nomDe, r.entreprises),
  { t: [['999999999', 'TRAVAUX FICTIFS SARL']], ts: ['111111111'], tx: 2 },
  'marché à plusieurs : un nommé, un sous son SIREN, un non diffusible et un étranger comptés',
);
attendre(titulairesMontres(['333333333'], nomDe, r.entreprises), { t: [], ts: ['333333333'], tx: 0 }, 'une opposition vaut même si SIRENE ne donne pas de nom');
attendre(
  titulairesMontres(['999999999', '111111111', '888888888'], nomDe, r.entreprises, 2),
  { t: [['999999999', 'TRAVAUX FICTIFS SARL']], ts: ['111111111'], tx: 1 },
  'le plafond des titulaires montrés compte aussi les SIREN seuls',
);
attendre(JSON.stringify(titulairesMontres(['111111111'], nomDe, r.entreprises)).includes('DURAND'), false, 'le nom d’un opposé ne s’écrit dans aucun champ');
// Au build : une opposition inscrite après la collecte, sur un fichier qui nomme encore.
attendre(
  titulairesRetenus([['999999999', 'TRAVAUX FICTIFS SARL'], ['111111111', 'Jeanne DURAND-FICTIF']], undefined, r),
  { t: [['999999999', 'TRAVAUX FICTIFS SARL']], ts: ['111111111'] },
  'build : le fichier nomme encore, la page montre le SIREN seul',
);
attendre(titulairesRetenus([['999999999', 'TRAVAUX FICTIFS SARL']], ['111111111'], r), { t: [['999999999', 'TRAVAUX FICTIFS SARL']], ts: ['111111111'] }, 'build après la collecte : rien à refaire');
attendre(titulairesRetenus([['111111111', 'Jeanne DURAND-FICTIF']], ['111111111'], r).ts, ['111111111'], 'build : un SIREN n’est pas montré deux fois');
attendre(titulairesRetenus(undefined, undefined, r), { t: [], ts: [] }, 'build : un marché sans titulaire');

// Un collaborateur d'élu qui demande à ne plus être nommé : sa ligne reste,
// sans son nom, et les autres collaborateurs ne changent pas. Noms inventés.
const PAGE = 'https://www.hatvp.fr/pages_nominatives/exemple-fictif';
const opposes = empreintesCollaborateursDe(`
declarations:
  - page: "${PAGE}"
    rubrique: observation
  - empreinte: "${empreinteCollaborateur(PAGE, 'Camille MARTIN-FICTIF')}"
  - empreinte: "${empreinteCollaborateur(PAGE, 'Dominique Lefictif')}"
`);
type L = [string, string, string, string, string, string];
const declaration: L[] = [
  ['activité professionnelle', 'Camille MARTIN-FICTIF', 'cabinet inventé', '', '', ''],
  ['collaborateur', 'Claude AUTRE-FICTIF', 'secrétariat', '', '', ''],
  ['collaborateur', 'Martin-Fictif Camille', 'travail législatif', 'depuis 07/2024', '', ''],
  ['collaborateur', 'Dominique LEFICTIF', 'assistante de M. Lefictif', '', '', 'fille de Mme LEFICTIF'],
];
attendre(opposes.size, 2, 'une rubrique retirée en entier n’est pas une empreinte');
attendre(empreinteCollaborateur(PAGE + '/', 'MARTIN FICTIF, Camille'), empreinteCollaborateur(PAGE, 'Camille Martin-Fictif'), 'l’empreinte ne dépend ni de l’ordre, ni de la casse, ni des accents, ni de la ponctuation');
const masquees = lignesSansOpposes(PAGE, declaration, opposes);
attendre(masquees[2], ['collaborateur', '', 'travail législatif', 'depuis 07/2024', '', ''], 'collaborateur opposé : la ligne reste, avec la fonction et la période, sans le nom');
attendre(masquees[1], declaration[1], 'un autre collaborateur du même élu reste nommé');
attendre(masquees[0], declaration[0], 'le même nom dans une autre rubrique n’est pas un collaborateur : inchangé');
attendre(masquees[3], ['collaborateur', '', '', '', '', ''], 'une précision ou un commentaire qui reprend le nom tombe aussi');
attendre(masquees.length, declaration.length, 'aucune ligne ne disparaît');
attendre(lignesSansOpposes('https://www.hatvp.fr/pages_nominatives/autre-fictif', declaration, opposes), declaration, 'l’opposition vaut pour la déclaration d’un élu, pas pour un homonyme chez un autre');
attendre(lignesSansOpposes(PAGE, masquees, opposes), masquees, 'build après la collecte : rien à refaire');
attendre(JSON.stringify(masquees.slice(2)).toUpperCase().includes('FICTIF'), false, 'le nom d’un opposé ne s’écrit dans aucun champ');

// Un conseiller municipal qui demande à ne plus être nommé : son siège reste. Noms inventés.
const conseil = [
  ligneConseiller('Claude', 'ZFICTIF', '1960', false),
  ligneConseiller('Camille', 'AFICTIF', '1980', true),
  ligneConseiller('Dominique', 'BFICTIF', '1970', false),
].sort(parNom);
attendre(conseil.length, 3, 'conseiller opposé : son siège reste compté');
attendre(conseil[2], ['', '', ''], 'ni nom, ni prénom, ni année de naissance ; en dernier, pas à sa place alphabétique');
attendre(conseil.slice(0, 2).map((x) => x[1]), ['BFICTIF', 'ZFICTIF'], 'les autres conseillers restent nommés, par nom');
attendre(
  [...retraitsDe('elus:\n  - commune: "03165"\n    empreinte: "abc"\n').empreintes],
  ['abc'],
  'l’empreinte d’un conseiller se lit sans sa fonction',
);

// Un élu qui demande le retrait de sa seule année de naissance : son nom reste. Noms inventés.
const annees = empreintesAnneesDe(`
elus:
  - commune: "03165"
    empreinte: "abc"
  - commune: "03165"
    annee: "${empreinteAnnee('03165', 'Zoé LE-FICTIF')}"
`);
attendre(annees.size, 1, 'le retrait d’un nom n’est pas celui d’une année');
attendre(empreinteAnnee('03165', 'le fictif zoe'), empreinteAnnee('03165', 'Zoé LE-FICTIF'), 'ni l’ordre, ni la casse, ni les accents ne comptent');
attendre(anneeMontree('03165', 'Zoé', 'LE-FICTIF', '1970', annees), '', 'année retirée');
attendre(anneeMontree('03165', 'Zoé', 'AUTRE-FICTIF', '1971', annees), '1971', 'un autre élu de la commune garde la sienne');
attendre(anneeMontree('72191', 'Zoé', 'LE-FICTIF', '1970', annees), '1970', 'un homonyme d’une autre commune garde la sienne');
attendre(
  retraitsDe(`elus:\n  - commune: "03165"\n    annee: "${'a'.repeat(64)}"\n`).empreintes.size,
  0,
  'le retrait d’une année ne retire pas le nom',
);

console.log(echecs ? `${ROUGE}${echecs} échec(s).${RAZ}` : `${VERT}Retraits des entreprises, des collaborateurs et des élus conformes.${RAZ}`);
process.exit(echecs ? 1 : 0);
