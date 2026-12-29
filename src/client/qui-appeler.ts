/**
 * « J'ai un problème, qui appeler ? » et les autres pages de situation (`src/modele/problemes.ts`), pour une commune.
 *
 * Comme la fiche à imprimer, la page ne calcule rien : elle charge la page
 * publiée de la commune et en reprend la mairie et les lignes de « Qui exerce
 * quoi ». Le service et le numéro sont donc les mêmes, avec les mêmes réserves. Une fois remplies, les
 * cartes donnent la feuille à imprimer, à afficher au mur de la mairie.
 */
import { aLieu } from '../modele/article-lieu.ts';
import { brancherChampCommune } from './champ-commune.ts';
import type { CommuneBreve } from './recherche-commune.ts';

const pageQa = document.getElementById('qa-page')!;
const etat = document.getElementById('qa-etat')!;
const cartes = [...document.querySelectorAll<HTMLElement>('.qa-carte')];
/** Ce que la carte disait avant qu'une commune soit choisie. */
const dAbord = new Map(cartes.map((c) => [c, [...(c.querySelector('.qa-qui, .qa-numero')?.childNodes ?? [])].map((n) => n.cloneNode(true))]));

const texte = (e: Element | null | undefined) => (e?.textContent ?? '').replace(/[ \n\t]+/g, ' ').trim();
const texteDe = (n: Node | string) => (typeof n === 'string' ? n : (n.textContent ?? '')).trim();
const majuscule = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
function balise(nom: string, classe: string, ...contenu: (Node | string)[]): HTMLElement {
  const e = document.createElement(nom);
  if (classe) e.className = classe;
  e.append(...contenu);
  return e;
}
function lien(href: string, contenu: string): HTMLAnchorElement {
  const a = document.createElement('a');
  a.href = href;
  a.textContent = contenu;
  return a;
}

/** Une ligne de la page de la commune, dont les ancres mènent à cette page. */
function reprise(source: Element, page: string): DocumentFragment {
  const f = document.createDocumentFragment();
  for (const n of source.childNodes) f.append(document.importNode(n, true));
  for (const a of f.querySelectorAll('a')) if (a.getAttribute('href')?.startsWith('#')) a.setAttribute('href', page + a.getAttribute('href'));
  f.querySelectorAll('[id]').forEach((x) => x.removeAttribute('id'));
  return f;
}

function laMairie(doc: Document, page: string): (Node | string)[] {
  const lignes = [...doc.querySelectorAll('#mairie .c-mairie-ligne')].slice(0, 3);
  const tel = lignes.map((p) => p.querySelector<HTMLAnchorElement>('a[href^="tel:"]')).find(Boolean);
  const horaires = lignes.map(texte).find((t) => /^Ouvert/.test(t));
  if (!tel) return [balise('strong', '', 'La mairie'), ' : ', lien(page, 'la page de la commune')];
  return [balise('strong', '', 'La mairie'), ' : ', lien(tel.getAttribute('href')!, texte(tel)), ...(horaires ? [balise('span', 'qa-horaires', horaires)] : [])];
}

function laCompetence(doc: Document, id: string, page: string): (Node | string)[] | null {
  const l = doc.querySelector(`#exerce-${id}`);
  const verdict = l?.querySelector('.c-verdict');
  if (!l || !verdict) return null;
  const contacts = [...l.querySelectorAll('.c-aqui')].find((x) => !/^Démarche/.test(texte(x)));
  return [
    balise('strong', '', majuscule(texte(verdict.querySelector('strong') ?? verdict))),
    ...(contacts ? [balise('span', 'qa-contacts', reprise(contacts, page))] : []),
    ...(l.querySelector('.c-reserve') ? [balise('span', 'qa-horaires', texte(l.querySelector('.c-reserve')))] : []),
  ];
}

/** Le collège public de secteur, ou ceux que la commune se partage. */
function leCollege(doc: Document, page: string): (Node | string)[] | null {
  const liste = [...doc.querySelectorAll('#college-lycee .c-secteur li')];
  if (liste.length === 0) return null;
  const deLaRue = /dépend de la rue/.test(texte(doc.querySelector('#college-lycee')));
  return [
    ...(deLaRue ? [balise('span', 'qa-contacts', lien(`${page}#college-lycee`, 'Selon votre rue'), ', au collège :')] : []),
    ...liste.map((li) => balise('span', 'qa-contacts', reprise(li, page))),
  ];
}

/** La feuille A4 : une ligne par situation, reprise des cartes. Seule l'impression la montre. */
function laFeuille(c: CommuneBreve, mairie: string) {
  // Les liens ne se cliquent pas sur le papier, et les horaires de la mairie sont dits une fois, en tête.
  const reponse = (qui: Element): string => {
    if (qui.closest('.qa-carte')?.getAttribute('data-qui') === 'college-de-secteur') return [...qui.childNodes].map((n) => texteDe(n).replace(/\s+/g, ' ').replace(/ :$/, ' :')).join(' ; ').replace(' : ; ', ' : ');
    const nom = texte(qui.querySelector('strong'));
    const contacts = texte(qui.querySelector('.qa-contacts')).replace(/, ses (coordonnées|horaires)/g, '');
    if (contacts) return nom === 'La commune' || contacts.startsWith(nom) ? contacts : `${nom} — ${contacts}`;
    const brut = qui.cloneNode(true) as Element;
    brut.querySelectorAll('.qa-horaires').forEach((x) => x.remove());
    return [...brut.childNodes].map((n) => (n.textContent ?? '').trim()).filter(Boolean).join(' ').replace(/ :\s+/g, ' : ');
  };
  const lignes = (s: Element) =>
    [...s.querySelectorAll('.qa-carte')].map((carte) => balise('div', '', balise('dt', '', texte(carte.querySelector('h3'))), balise('dd', '', reponse(carte.querySelector('.qa-qui, .qa-numero')!))));
  const jour = new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  const urgence = document.querySelector('.qa-urgence');
  document.getElementById('qa-feuille')!.replaceChildren(
    balise('h2', '', `${pageQa.dataset.titre} ${aLieu(c.nom)}`),
    ...(urgence ? [balise('p', 'qa-feuille-urgence', texte(urgence))] : []),
    balise('p', 'qa-feuille-mairie', mairie),
    balise('div', 'qa-feuille-groupes', ...[...document.querySelectorAll('section[id^="qa-"]')].map((s) => balise('section', '', balise('h3', '', texte(s.querySelector('h2'))), balise('dl', 'fiche-qui', ...lignes(s))))),
    balise('div', 'fiche-pied', balise('p', '', `Les sources et les dates : rouages.fr/commune/${c.code}. Rouages.fr rassemble des données publiques ; ce n’est pas un site de l’administration. Feuille éditée le ${jour}. Une erreur ? rouages.fr/signaler`)),
  );
  pageQa.classList.add('page--fiche');
  document.getElementById('qa-actions')!.hidden = false;
}
document.getElementById('qa-imprimer')!.addEventListener('click', () => print());

let demande = 0;
async function montrer(c: CommuneBreve) {
  const mienne = ++demande;
  etat.textContent = 'Recherche des services de la commune…';
  const page = `/commune/${c.code}`;
  let doc: Document;
  try {
    const r = await fetch(page);
    if (!r.ok) throw new Error(String(r.status));
    doc = new DOMParser().parseFromString(await r.text(), 'text/html');
  } catch {
    if (mienne === demande) etat.textContent = 'Les services de la commune n’ont pas pu être lus. Réessayez dans un instant.';
    return;
  }
  if (mienne !== demande) return;
  // Le lien vers le département est celui de la page : la Corse, Paris et l'Alsace ont le leur.
  const dep = doc.querySelector<HTMLAnchorElement>('a[href^="/departement/"]');
  for (const carte of cartes) {
    const qui = carte.dataset.qui!;
    const bloc = carte.querySelector<HTMLAnchorElement>('.qa-bloc');
    if (bloc) {
      bloc.href = `${page}#${carte.dataset.bloc}`;
      bloc.hidden = !doc.getElementById(carte.dataset.bloc!);
    }
    const d = carte.querySelector<HTMLAnchorElement>('.qa-dep');
    if (d) {
      d.href = dep ? `${dep.getAttribute('href')!.split('#')[0]}#joindre` : '/chez-moi';
      d.textContent = dep ? `Joindre le département : ${texte(dep)}` : 'Joindre le département';
    }
    if (qui === 'aucun') continue;
    if (qui === 'numero') {
      const p = carte.querySelector<HTMLElement>('.qa-numero')!;
      p.replaceChildren(...dAbord.get(carte)!.map((n) => n.cloneNode(true)));
      const modele = p.dataset.numero!;
      if (!modele.includes('{dep}')) continue;
      const code = c.code.startsWith('97') ? c.code.slice(0, 3) : c.code.slice(0, 2);
      if (carte.dataset.sauf?.split(',').includes(code)) p.replaceChildren(balise('span', '', 'Enedis n’exploite pas le réseau ici : le numéro de dépannage est sur votre facture d’électricité.'));
      else {
        const n = modele.replace('{dep}', code);
        p.querySelector('strong')?.replaceWith(lien(`tel:${n.replace(/\D/g, '')}`, n));
      }
      continue;
    }
    const p = carte.querySelector('.qa-qui')!;
    const reponse = qui === 'mairie' ? laMairie(doc, page) : qui === 'college-de-secteur' ? leCollege(doc, page) : laCompetence(doc, qui, page);
    p.replaceChildren(...(reponse ?? dAbord.get(carte)!.map((n) => n.cloneNode(true))));
    p.classList.toggle('qa-qui--trouve', !!reponse);
  }
  etat.replaceChildren('Vos services : ', lien(page, c.nom), ` (${c.depNom}).`);
  document.title = `${pageQa.dataset.titre} ${aLieu(c.nom)} — Rouages.fr`;
  laFeuille(c, laMairie(doc, page).map(texteDe).join(' '));
}

brancherChampCommune('qa-champ', (c) => void montrer(c), (code) => {
  etat.textContent = `Aucune commune actuelle n’a le code ${code}. Cherchez-la par son nom.`;
});
