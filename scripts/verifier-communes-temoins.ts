/**
 * Vérifie ce que les pages disent dans quatre communes dont on connaît la
 * réponse : Le Mayet-de-Montagne, notre commune de référence, et Paris, Lyon
 * et Marseille, dont les données sont faites autrement (arrondissements,
 * métropole, commune et département à la fois).
 *
 * Décembre 2026 : la page de Paris présentait la mairie du 10e arrondissement
 * comme la mairie de la ville, et celle du Mayet donnait le prix de l'eau d'un
 * syndicat voisin. Rien ne le signalait : les contrôles ne regardaient qu'une
 * petite commune, et l'accessibilité.
 *
 * Il lit les fichiers du dépôt par les modèles des pages, sans réseau ni
 * build. Une réingestion qui change une de ces réponses l'arrête : c'est à un
 * humain de dire si la réponse a changé, ou si la donnée est fausse.
 */
import { contactDuSiren } from '../src/modele/contacts.ts';
import { complementsVie } from '../src/modele/fiche-vie.ts';
import { parDepartement } from '../src/modele/fiche-commune.ts';
import { quiAgit } from '../src/modele/qui-agit.ts';
import { serviceEau, type EauDep } from '../src/modele/service-eau.ts';
import { communes, ficheCommune } from '../src/modele/territoires.ts';

const ROUGE = '\x1b[31m', VERT = '\x1b[32m', RAZ = '\x1b[0m';
let echecs = 0;
function attendre(quoi: string, obtenu: unknown, attendu: RegExp) {
  const ok = attendu.test(String(obtenu ?? ''));
  if (!ok) echecs++;
  console.log(`${ok ? VERT + '  ok  ' : ROUGE + 'ÉCHEC '}${RAZ}${quoi} : ${obtenu ?? 'rien'}${ok ? '' : ` (attendu : ${attendu.source})`}`);
}

interface Temoin {
  code: string;
  /** L'adresse de la mairie centrale : celle que la page montre en premier. */
  mairie: RegExp;
  eau: RegExp;
  dechets: RegExp;
  /** Le nombre de mairies d’arrondissement ou de secteur, au moins. */
  arrondissements: number;
}
const TEMOINS: Temoin[] = [
  { code: '03165', mairie: /Mayet-de-Montagne/, eau: /Vichy Communauté/, dechets: /SICTOM Sud-Allier/, arrondissements: 0 },
  { code: '75056', mairie: /Rivoli|Hôtel.de.Ville/i, eau: /Paris/, dechets: /Paris/, arrondissements: 17 },
  { code: '69123', mairie: /Comédie/i, eau: /Métropole de Lyon/, dechets: /Métropole de Lyon/, arrondissements: 9 },
  { code: '13055', mairie: /Quai du Port|Villeneuve.Bargemon/i, eau: /Marseille/, dechets: /Marseille/, arrondissements: 8 },
];

const eau = parDepartement<EauDep>('eau');
for (const t of TEMOINS) {
  const c = communes().find((x) => x.code === t.code)!;
  const vie = complementsVie(c);
  const premiere = vie.mairies?.liste[0];
  attendre(`${c.nom}, l’adresse de la mairie`, premiere?.adresse, t.mairie);
  attendre(`${c.nom}, son téléphone`, premiere?.telephone, /^(0[1-9]( \d{2}){4}|\d{4}|\d{2} \d{2})$/);
  // Une mairie d'arrondissement ou annexe ne passe jamais devant la mairie centrale.
  attendre(`${c.nom}, le nom de la première mairie`, premiere?.nom, /^(?!.*(arrondissement|annexe|déléguée|secteur)).+$/i);
  attendre(`${c.nom}, le nombre de mairies`, (vie.mairies?.liste.length ?? 0) >= t.arrondissements ? 'assez' : `${vie.mairies?.liste.length} seulement`, /assez/);

  const fiche = ficheCommune(c, []);
  const service = serviceEau(eau.get(c.dep), c.code);
  const agit = quiAgit(c, fiche?.structures ?? [], service, vie.assainissement);
  attendre(`${c.nom}, qui distribue l’eau`, agit.get('eau-potable')?.acteurs.map((a) => a.nom).join(' · '), t.eau);
  attendre(`${c.nom}, le prix de l’eau`, service?.prix, /^[1-9](\.\d+)?$/);
  attendre(`${c.nom}, qui ramasse les déchets`, agit.get('dechets-menagers')?.acteurs.map((a) => a.nom).join(' · '), t.dechets);
  // Pour l'eau et les déchets, chaque structure nommée est reconnue, et on sait comment la joindre.
  for (const a of ['eau-potable', 'dechets-menagers'].flatMap((id) => agit.get(id)?.acteurs ?? [])) {
    attendre(`${c.nom}, joindre ${a.nom}`, a.commune ? 'la mairie' : contactDuSiren(a.siren)?.tel || contactDuSiren(a.siren)?.site, /./);
  }
}

console.log(echecs === 0 ? `\n${VERT}Communes témoins conformes.${RAZ}` : `\n${ROUGE}${echecs} réponse(s) ne sont plus celles qu’on connaît.${RAZ}`);
process.exit(echecs === 0 ? 0 : 1);
