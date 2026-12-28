/**
 * La fiche d'une commune sur une page A4.
 *
 * Comme la comparaison (`comparer.ts`), elle ne calcule rien : elle charge la
 * page publiée de la commune et en retient la mairie, le maire, l'essentiel,
 * qui exerce quoi, et l'accueil des structures. Ce qu'elle imprime a donc été
 * écrit et sourcé une fois, et la fiche donne l'adresse de la page.
 */
import { brancherChampCommune } from './champ-commune.ts';
import type { CommuneBreve } from './recherche-commune.ts';

/** Au-delà, la fiche déborde de sa page. */
const CHIFFRES = 12;
const el = (id: string) => document.getElementById(id)!;

function balise<K extends keyof HTMLElementTagNameMap>(nom: K, classe: string, ...contenu: (Node | string)[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(nom);
  if (classe) e.className = classe;
  e.append(...contenu);
  return e;
}
/** Le blason, et sous la fiche son crédit : la licence demande l'auteur. */
function leBlason(doc: Document): { image: HTMLImageElement; credit: HTMLElement } | null {
  const i = doc.querySelector<HTMLImageElement>('.titre-blason > img');
  const c = doc.querySelector('.credit-blason');
  if (!i || !c) return null;
  const image = document.createElement('img');
  image.src = i.getAttribute('src')!;
  image.alt = i.alt;
  image.height = 64;
  const credit = c.cloneNode(true) as HTMLElement;
  credit.querySelector('.blasonnement')?.remove();
  return { image, credit: balise('p', '', ...[...credit.childNodes].map((n) => document.importNode(n, true))) };
}
/** Le texte d'un élément, sans les liens « la situer sur… » ni les blancs du HTML. */
const texte = (e: Element | null | undefined) => (e?.textContent ?? '').replace(/[ \n\t]+/g, ' ').trim();
const majuscule = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

function laMairie(doc: Document): HTMLElement | null {
  const m = doc.querySelector('#mairie');
  const s = balise('section', 'fiche-mairie', balise('h3', '', 'La mairie'));
  // La première seulement : une grande ville en a une par arrondissement.
  for (const p of [...(m?.querySelectorAll('.c-mairie-ligne') ?? [])].slice(0, 3)) {
    const t = texte(p).replace(/ · la situer sur.*$/, '');
    if (t) s.append(balise('p', '', t));
  }
  const maire = doc.querySelector('.p-maire');
  if (maire) s.append(balise('p', '', `Maire : ${texte(maire.querySelector('.p-maire-nom'))}${maire.querySelector('.p-maire-depuis') ? `, ${texte(maire.querySelector('.p-maire-depuis'))}` : ''} (d’après le répertoire national des élus).`));
  return s.children.length > 1 ? s : null;
}

function lEssentiel(doc: Document): HTMLElement | null {
  const cartes = [...doc.querySelectorAll('.c-essentiel-carte')].filter((c) => c.getAttribute('href') !== '#journal').slice(0, CHIFFRES);
  if (cartes.length === 0) return null;
  const dl = balise('dl', 'fiche-chiffres');
  for (const c of cartes) {
    const detail = texte(c.querySelector('.c-essentiel-detail'));
    dl.append(
      balise('div', '',
        balise('dt', '', texte(c.querySelector('.c-essentiel-nom'))),
        balise('dd', '', balise('strong', '', texte(c.querySelector('.c-essentiel-valeur'))), ...(detail ? [balise('span', '', detail)] : [])),
      ),
    );
  }
  return balise('section', '', balise('h3', '', 'L’essentiel'), dl);
}

function quiExerce(doc: Document): HTMLElement | null {
  // Regrouper par exerçant : « la commune : cimetière, écoles » tient en une ligne, quinze lignes non.
  const par = new Map<string, string[]>();
  for (const d of doc.querySelectorAll('.c-verdicts > div')) {
    const qui = majuscule(texte(d.querySelector('.c-verdict strong') ?? d.querySelector('.c-verdict')));
    const quoi = texte(d.querySelector('dt'));
    if (qui && quoi) par.set(qui, [...(par.get(qui) ?? []), quoi]);
  }
  if (par.size === 0) return null;
  const dl = balise('dl', 'fiche-qui');
  for (const [qui, quoi] of [...par].sort((a, b) => b[1].length - a[1].length)) dl.append(balise('div', '', balise('dt', '', qui), balise('dd', '', quoi.join(', '))));
  const s = balise('section', '', balise('h3', '', 'Qui exerce quoi'), dl);
  for (const li of doc.querySelectorAll('#qui-exerce .c-structures > li')) {
    const c = li.querySelector('.joindre');
    const nom = texte(li.querySelector('strong'));
    // Celles que la liste nomme : une commune dépend parfois de quinze syndicats, et la fiche tient sur une page.
    if (c && [...par.keys()].some((qui) => qui.includes(nom))) s.append(balise('p', 'fiche-joindre', balise('strong', '', nom), ` : ${texte(c)}`));
  }
  return s;
}

let demande = 0;
async function montrer(c: CommuneBreve) {
  const mienne = ++demande;
  const etat = el('fiche-etat');
  const fiche = el('fiche');
  etat.textContent = 'Préparation de la fiche…';
  let doc: Document;
  try {
    const r = await fetch(`/commune/${c.code}`);
    if (!r.ok) throw new Error(String(r.status));
    doc = new DOMParser().parseFromString(await r.text(), 'text/html');
  } catch {
    if (mienne === demande) etat.textContent = 'La fiche n’a pas pu être préparée. Réessayez dans un instant.';
    return;
  }
  if (mienne !== demande) return;
  etat.textContent = '';
  const blason = leBlason(doc);
  const jour = new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  fiche.replaceChildren(
    balise('header', 'fiche-tete',
      ...(blason ? [blason.image] : []),
      balise('div', '', balise('h2', '', c.nom), balise('p', '', `${c.depNom} · code postal ${c.cp} · ${c.population.toLocaleString('fr-FR')} habitants`)),
    ),
    ...[laMairie(doc), lEssentiel(doc), quiExerce(doc)].filter((x): x is HTMLElement => !!x),
    // Pas un `footer` : l'impression retire celui du site.
    balise('div', 'fiche-pied',
      balise('p', '', `Le détail, les sources et les dates de chaque chiffre : `, balise('strong', '', `rouages.fr/commune/${c.code}`)),
      balise('p', '', `Rouages.fr rassemble des données publiques ; ce n’est pas un site de l’administration. Fiche éditée le ${jour}. Une erreur ? rouages.fr/signaler`),
      ...(blason ? [blason.credit] : []),
    ),
  );
  fiche.hidden = false;
  el('fiche-actions').hidden = false;
  (el('fiche-page') as HTMLAnchorElement).href = `/commune/${c.code}`;
  // Le nom que le navigateur propose pour le PDF.
  document.title = `${c.nom} (${c.code}) — la fiche — Rouages.fr`;
}

el('fiche-imprimer').addEventListener('click', () => print());
brancherChampCommune('fiche-champ', (c) => void montrer(c), (code) => {
  el('fiche-etat').textContent = `Aucune commune actuelle n’a le code ${code}. Cherchez-la par son nom.`;
});
