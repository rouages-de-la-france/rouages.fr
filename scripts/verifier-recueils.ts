/**
 * Le contrôle de la lecture des recueils d'actes (`raa-emettre.ts`), sans
 * réseau ni modèle : à partir d'un fascicule simulé — en-têtes, une page de
 * texte, une page scannée —, ce que le modèle dit n'est gardé que s'il se
 * retrouve dans le fascicule.
 */
import { controler, entetesDe, pagesScannees, plier } from './raa-emettre.ts';

let echecs = 0;
const attendre = (vrai: boolean, quoi: string) => {
  if (!vrai) {
    echecs++;
    console.log(`✗ ${quoi}`);
  } else console.log(`✓ ${quoi}`);
};

const pages = [
  'ALLIER\nRECUEIL DES ACTES\nADMINISTRATIFS SPÉCIAL\nN°03-2026-230\nPUBLIÉ LE 27 NOVEMBRE 2026',
  "Sommaire\n03_Préf_Préfecture de l'Allier / Bureau du Cabinet\n03-2026-11-27-00001 - Arrêté-musique (4 pages) Page 3",
  "03_Préf_Préfecture de l'Allier - 03-2026-11-27-00001 - Arrêté-interdisant-rassemblement-musique 3",
  "03_DDT_Direction départementale des territoires - 03-2026-11-27-00002 - AP-eau-Le-Mayet 4\n" +
    "Arrêté portant limitation provisoire des usages de l’eau sur la commune du Mayet-de-Montagne. " +
    "Le préfet de l'Allier arrête : article 1, les prélèvements sont limités sur le territoire de la commune du Mayet-de-Montagne et de Vichy.",
  "03_Préf_Préfecture de l'Allier - 03-2026-11-27-00003 - Arrêté-agrément-garde-Jean-DUPONT 5\n" +
    'Arrêté portant agrément de M. Jean DUPONT en qualité de garde-pêche particulier sur la commune de Vichy. Le présent arrêté sera notifié à l’intéressé et publié au recueil des actes administratifs de la préfecture de l’Allier.',
  "03_Préf_Préfecture de l'Allier - 03-2026-11-27-00004 - Arrêté-taxi 6\n" +
    'Arrêté autorisant Pierre Lefèvre à exploiter une autorisation de stationnement de taxi à Vichy. Le présent arrêté sera notifié à l’intéressé et publié au recueil des actes administratifs de la préfecture de l’Allier.',
];
const scannees = pagesScannees(pages);
attendre(scannees.length === 1 && scannees[0] === 3, 'la page qui n’a que l’en-tête est vue comme scannée');
const entetes = entetesDe(pages.join('\n'));
attendre(entetes.get('03-2026-11-27-00002')?.service === 'Direction départementale des territoires', 'le service se lit dans l’en-tête');
attendre(plier('Le Mayet-de-Montagne') === 'le mayet de montagne', 'le pliage retire tirets, accents et majuscules');

const communes = new Map([
  [plier('Le Mayet-de-Montagne'), '03165'],
  [plier('Vichy'), '03310'],
  [plier('Moulins'), '03190'],
]);
const base = { nature: 'arrêté' as const, date: '2026-11-27', tout_departement: false, personne_nommee: false, noms_cites: [] as string[] };
const { actes, ecartes } = controler(
  [
    // Lu sur le texte : objet recopié, deux communes nommées dans le texte, une inventée.
    { ...base, numero: '03-2026-11-27-00002', objet: 'portant limitation provisoire des usages de l’eau', communes: ['Le Mayet-de-Montagne', 'Vichy', 'Moulins'], premiere_page: 4 },
    // Lu sur l'image : objet introuvable dans le texte, commune lue sur la page scannée.
    { ...base, numero: '03-2026-11-27-00001', objet: 'portant interdiction d’un rassemblement festif à Moulins', communes: ['Moulins'], premiere_page: 3 },
    // Un numéro qui n'est pas dans le fascicule.
    { ...base, numero: '03-2026-11-27-00099', objet: 'portant quelque chose', communes: ['Vichy'], premiere_page: 4 },
    // Une personne nommée : comptée, sans objet.
    { ...base, numero: '03-2026-11-27-00002', objet: 'doublon', communes: [], premiere_page: 4 },
  ],
  pages,
  scannees,
  entetes,
  communes,
);
const eau = actes.find((a) => a.numero === '03-2026-11-27-00002');
attendre(eau?.source === 'texte' && eau.objet.startsWith('portant limitation'), 'un objet recopié mot pour mot est gardé');
attendre(JSON.stringify(eau?.communes) === JSON.stringify([['03165', 'texte'], ['03310', 'texte']]), 'une commune que le texte ne nomme pas n’est pas rattachée');
const musique = actes.find((a) => a.numero === '03-2026-11-27-00001');
attendre(musique?.source === 'titre' && musique.objet === 'Arrêté interdisant rassemblement musique', 'un objet introuvable dans le texte cède la place au titre de l’en-tête');
attendre(JSON.stringify(musique?.communes) === JSON.stringify([['03190', 'image']]), 'une commune lue sur une page scannée le dit');
attendre(ecartes.some(([n, m]) => n === '03-2026-11-27-00099' && /absent/.test(m)), 'un numéro absent du fascicule est écarté');
attendre(actes.length === 2, 'un numéro en double n’est gardé qu’une fois');

const nominatifs = controler(
  [
    { ...base, numero: '03-2026-11-27-00003', objet: 'portant agrément de M. Jean DUPONT en qualité de garde-pêche particulier', communes: ['Vichy'], personne_nommee: true, premiere_page: 5 },
    // Un prénom que le dictionnaire écarte (« Pierre ») : c'est le nom relevé par le modèle qui le retire.
    { ...base, numero: '03-2026-11-27-00004', objet: 'autorisant Pierre Lefèvre à exploiter une autorisation de stationnement de taxi', communes: ['Vichy'], personne_nommee: true, noms_cites: ['Pierre Lefèvre'], premiere_page: 6 },
  ],
  pages,
  scannees,
  entetes,
  communes,
).actes;
attendre(
  nominatifs[0].nominatif && nominatifs[0].objet === 'portant agrément de [nom retiré] en qualité de garde-pêche particulier',
  'un acte sur une personne garde son objet, le nom retiré (civilité)',
);
attendre(nominatifs[1].objet === 'autorisant [nom retiré] à exploiter une autorisation de stationnement de taxi', 'le nom relevé par le modèle est retiré');
attendre(!nominatifs.some((a) => /dupont|lef[eè]vre/i.test(a.objet)), 'aucun nom ne reste dans l’objet');

if (echecs) {
  console.log(`\n${echecs} échec(s).`);
  process.exit(1);
}
console.log('\nLe contrôle des recueils tient.');
