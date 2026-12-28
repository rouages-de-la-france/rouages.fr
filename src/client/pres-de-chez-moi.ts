/**
 * La page « Que se passe-t-il près de chez moi ? » : les faits d'une commune
 * et de ses groupements, tirés du fichier de son département, rangés par mois.
 */
import { aLieu } from '../modele/article-lieu.ts';
import type { FaitLocal, FaitsDuDepartement } from '../modele/pres-de-chez-moi.ts';
import { brancherChampCommune } from './champ-commune.ts';
import { brancherMaCommune } from './ma-commune.ts';
import type { CommuneBreve } from './recherche-commune.ts';

const PAS = 25;
const el = (id: string) => document.getElementById(id)!;
const nb = (n: number) => n.toLocaleString('fr-FR');

/** Les familles du filtre. Les entreprises attendent qu'on les demande : elles noieraient le reste. */
const FAMILLES: { id: string; nom: string; genres: RegExp; dabord: boolean }[] = [
  { id: 'conseil', nom: 'Les votes et les élus', genres: /^(Vote du conseil|Délibération|Subvention|Élection|Compétence|Rattachement)/, dabord: true },
  { id: 'prefecture', nom: 'La préfecture', genres: /^(Acte de la préfecture|Catastrophe)/, dabord: true },
  { id: 'marches', nom: 'Les marchés', genres: /^Marché/, dabord: true },
  { id: 'vie', nom: 'Associations, état civil', genres: /^(Association|État civil)/, dabord: true },
  { id: 'entreprises', nom: 'Les entreprises', genres: /./, dabord: false },
];
const familleDe = (genre: string) => FAMILLES.find((f) => f.genres.test(genre))!.id;

const fichiers = new Map<string, Promise<FaitsDuDepartement>>();
function charger(dep: string): Promise<FaitsDuDepartement> {
  if (!fichiers.has(dep)) {
    const p = fetch(`/pres-de-chez-moi/${dep}.json`).then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json() as Promise<FaitsDuDepartement>;
    });
    p.catch(() => fichiers.delete(dep));
    fichiers.set(dep, p);
  }
  return fichiers.get(dep)!;
}

function balise<K extends keyof HTMLElementTagNameMap>(nom: K, classe: string, ...contenu: (Node | string)[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(nom);
  if (classe) e.className = classe;
  e.append(...contenu);
  return e;
}
function lien(href: string, texte: string): HTMLAnchorElement {
  const a = document.createElement('a');
  a.href = href;
  a.textContent = texte;
  return a;
}
const web = (u: string) => /^https?:\/\//.test(u);
const jour = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' }).replace(/^1 /, '1er ');
const jourLong = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).replace(/^1 /, '1er ');
const mois = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' });

let demande = 0;
async function montrer(c: CommuneBreve) {
  const mienne = ++demande;
  const etat = el('pres-etat');
  etat.textContent = `Chargement des faits ${aLieu(c.nom)}…`;
  let d: FaitsDuDepartement;
  try {
    d = await charger(c.dep);
  } catch {
    if (mienne === demande) etat.textContent = 'Les faits n’ont pas pu être chargés. Réessayez, ou ouvrez la page de la commune.';
    return;
  }
  if (mienne !== demande) return;
  etat.textContent = '';
  el('pres').hidden = false;
  document.title = `Que se passe-t-il ${aLieu(c.nom)} ? — Rouages.fr`;
  el('pres-titre').textContent = `${c.nom} et autour, depuis le ${jourLong(d.depuis)}`;

  const ici = d.communes[c.code] ?? { g: [] };
  const siens = new Set(ici.g);
  const faits = d.faits.filter((f) => (f[6] ? f[6] === c.code : siens.has(f[5])));

  const bouton = balise('button', 'ma-commune');
  bouton.type = 'button';
  brancherMaCommune(bouton, c);
  el('pres-liens').replaceChildren(lien(`/commune/${c.code}`, 'Toute la page de la commune'), ' · ', lien(`/fiche-a-imprimer?c=${c.code}`, 'sa fiche à imprimer'), ' ', bouton);

  dessinerEau(d, ici.a ?? null, c);
  dessinerManque(d, !!ici.d, c);
  dessinerFaits(d, faits);
  // Le flux existe dès que la commune a un fait : celui de sa page, avec les mêmes actes et les mêmes votes.
  const abonner = el('pres-abonner');
  abonner.hidden = faits.length === 0;
  (abonner.querySelector('a') as HTMLAnchorElement).href = `/commune/${c.code}-flux.xml`;
}

function dessinerEau(d: FaitsDuDepartement, a: [number, number, number] | null, c: CommuneBreve) {
  const zone = el('pres-eau');
  zone.hidden = !d.eau;
  if (!d.eau) return;
  const total = a ? a[0] + a[1] + a[2] : 0;
  zone.replaceChildren(
    balise('strong', '', 'Restrictions d’eau : '),
    total === 0
      ? `aucun jour en ${d.eau.annee}, au ${jourLong(d.eau.au)}. `
      : `${nb(total)} jour${total > 1 ? 's' : ''} en ${d.eau.annee}, au ${jourLong(d.eau.au)}${!a![2] ? '' : a![2] === total ? (total > 1 ? ', tous en crise' : ', en crise') : `, dont ${nb(a![2])} en crise`}. `,
    lien('https://vigieau.gouv.fr/', 'Ce qui s’applique aujourd’hui, à votre adresse : VigiEau'),
    ...(total ? [' · ', lien(`/commune/${c.code}#secheresse`, 'année par année')] : []),
    '.',
  );
}

function dessinerManque(d: FaitsDuDepartement, deliberations: boolean, c: CommuneBreve) {
  const manques = [
    ...(deliberations ? [] : [`les votes du conseil municipal ${aLieu(c.nom)} : Rouages.fr ne les a pas lus, demandez-les en mairie ou cherchez-les sur le site de la commune`]),
    ...(d.prefecture ? [] : ['les arrêtés de la préfecture : Rouages.fr ne lit pas encore le recueil de ce département']),
  ];
  el('pres-manque').textContent = manques.length ? `Ce qui manque ici : ${manques.join(' ; ')}.` : '';
}

function ligne(d: FaitsDuDepartement, [g, date, quoi, detail, url, par]: FaitLocal): HTMLLIElement {
  const fait = balise('span', 'journal-fait', balise('span', 'journal-genre', d.genres[g]), web(url) ? lien(url, quoi) : balise('span', '', quoi));
  const [nom, page] = d.groupements[par] ?? ['', ''];
  if (nom || detail) {
    const s = balise('span', 'journal-detail', nom ? (page ? lien(page, nom) : nom) : '');
    if (detail) s.append(`${nom ? ' · ' : ''}${detail}`);
    fait.append(s);
  }
  return balise('li', '', balise('span', 'journal-date', jour(date)), fait);
}

function dessinerFaits(d: FaitsDuDepartement, faits: FaitLocal[]) {
  const familles = d.genres.map(familleDe);
  const compte = (id: string) => faits.filter((f) => familles[f[0]] === id).length;
  const presentes = FAMILLES.filter((f) => compte(f.id) > 0);
  const filtres = el('pres-filtres');
  const legende = filtres.querySelector('legend')!;
  // Une commune où seules des entreprises ont bougé : les montrer plutôt qu'une page vide.
  const seules = !presentes.some((f) => f.dabord);
  const choisies = new Set(presentes.filter((f) => f.dabord || seules).map((f) => f.id));
  let montres = PAS;

  const dessiner = () => {
    const retenus = faits.filter((f) => choisies.has(familles[f[0]]));
    const zone = el('pres-liste');
    zone.textContent = '';
    if (retenus.length === 0) zone.append(balise('p', 'c-vide', faits.length ? 'Rien dans les familles choisies.' : 'Aucun fait daté sur la période, dans les sources que le site lit.'));
    let titre = '';
    let ul: HTMLUListElement | null = null;
    for (const f of retenus.slice(0, montres)) {
      if (mois(f[1]) !== titre) {
        titre = mois(f[1]);
        ul = balise('ul', 'journal');
        zone.append(balise('h3', 'pres-mois', titre), ul);
      }
      ul!.append(ligne(d, f));
    }
    const plus = el('pres-plus') as HTMLButtonElement;
    const reste = retenus.length - montres;
    plus.hidden = reste <= 0;
    plus.textContent = `Voir la suite (${nb(reste)})`;
    plus.onclick = () => {
      const premier = montres;
      montres += PAS * 2;
      dessiner();
      // Le clavier reprend au premier fait ajouté.
      const suivant = zone.querySelectorAll<HTMLElement>('.journal li')[premier];
      if (suivant) {
        suivant.tabIndex = -1;
        suivant.focus({ preventScroll: true });
      }
    };
  };

  filtres.replaceChildren(legende);
  filtres.hidden = presentes.length < 2;
  for (const f of presentes) {
    const case_ = balise('input', '');
    case_.type = 'checkbox';
    case_.checked = choisies.has(f.id);
    case_.addEventListener('change', () => {
      if (case_.checked) choisies.add(f.id);
      else choisies.delete(f.id);
      montres = PAS;
      dessiner();
    });
    filtres.append(balise('label', '', case_, ` ${f.nom} (${nb(compte(f.id))})`));
  }
  dessiner();
}

brancherChampCommune('pres-champ', (c) => void montrer(c), (code) => {
  el('pres-etat').textContent = `Aucune commune actuelle n’a le code ${code}. Cherchez-la par son nom.`;
});
