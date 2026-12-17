/**
 * Le champ de recherche de commune de l'en-tête.
 *
 * Un combobox au sens de l'ARIA : les flèches parcourent les propositions, Entrée
 * ouvre la page de celle qui est active — la première si aucune ne l'est —, et
 * Échap referme. Chaque proposition est un vrai lien : un clic du milieu ouvre
 * la commune dans un nouvel onglet, comme partout ailleurs.
 */
import { chargerIndex, chercher, indexCharge, type CommuneBreve } from './recherche-commune.ts';

/**
 * Branche un champ de commune. Par défaut celui de l'en-tête ; une page peut en
 * porter un autre (« Et chez vous ? » sur une fiche de compétence), qui mène
 * à un endroit précis de la page de la commune : `ancre` est ajoutée à
 * l'adresse (`#exerce-dechets-menagers`).
 */
export function brancherRechercheCommune(racine: ParentNode = document, prefixe = 'entete-commune', ancre = ''): void {
  const lien = racine.querySelector<HTMLAnchorElement>('.entete-communes');
  const zone = racine.querySelector<HTMLElement>('.entete-recherche');
  const champ = racine.querySelector<HTMLInputElement>(`#${prefixe}-champ`);
  const liste = racine.querySelector<HTMLElement>(`#${prefixe}-liste`);
  if (!lien || !zone || !champ || !liste) return;
  const adresse = (c: CommuneBreve) => `/commune/${c.code}${ancre}`;

  lien.hidden = true;
  zone.hidden = false;

  let trouvees: CommuneBreve[] = [];
  let active = -1;
  let enCours = 0;

  const fermer = () => {
    liste.textContent = '';
    trouvees = [];
    active = -1;
    champ.setAttribute('aria-expanded', 'false');
    champ.removeAttribute('aria-activedescendant');
  };

  const marquer = (i: number) => {
    active = i;
    for (const [k, li] of [...liste.children].entries()) {
      li.setAttribute('aria-selected', String(k === i));
    }
    if (i >= 0) champ.setAttribute('aria-activedescendant', `${prefixe}-${i}`);
    else champ.removeAttribute('aria-activedescendant');
  };

  const afficher = (communes: CommuneBreve[]) => {
    liste.textContent = '';
    trouvees = communes;
    active = -1;
    for (const [i, c] of communes.entries()) {
      const li = document.createElement('li');
      li.id = `${prefixe}-${i}`;
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', 'false');
      const a = document.createElement('a');
      a.href = adresse(c);
      a.tabIndex = -1;
      const nom = document.createElement('span');
      nom.className = 'commune-nom';
      const dep = document.createElement('span');
      dep.className = 'commune-dep';
      // Le département en toutes lettres : c'est lui qui départage les
      // homonymes, une commune sur dix en ayant un.
      dep.textContent = `${c.depNom} · ${c.cp}`;
      nom.append(document.createTextNode(c.nom), dep);
      const pop = document.createElement('span');
      pop.className = 'commune-pop';
      pop.textContent = `${c.population.toLocaleString('fr-FR')} hab.`;
      a.append(nom, pop);
      li.append(a);
      liste.append(li);
    }
    champ.setAttribute('aria-expanded', String(communes.length > 0));
  };

  // L'index des communes (1,5 Mo, 450 Ko compressés) se charge dès que le champ
  // prend la main, pas à la première lettre ; tant qu'il n'est pas là, la liste
  // le dit — sur un réseau lent, rien n'apparaissait pendant trois secondes
  // (audit d'utilisabilité du 17 décembre 2026).
  champ.addEventListener('focus', () => void chargerIndex().catch(() => null), { once: true });
  const patienter = () => {
    if (indexCharge()) return;
    liste.textContent = '';
    const li = document.createElement('li');
    li.className = 'commune-attente';
    li.setAttribute('role', 'option');
    li.setAttribute('aria-disabled', 'true');
    li.textContent = 'Chargement de la liste des communes…';
    liste.append(li);
  };

  champ.addEventListener('input', () => {
    const mien = ++enCours;
    const q = champ.value;
    if (q.trim().length < 2) {
      fermer();
      return;
    }
    patienter();
    chercher(q)
      .then((communes) => {
        if (mien === enCours) afficher(communes);
      })
      // L'index n'a pas pu venir : le lien vers la liste reste le chemin sûr.
      .catch(() => {
        if (mien !== enCours) return;
        fermer();
        lien.hidden = false;
      });
  });

  champ.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' && trouvees.length > 0) {
      e.preventDefault();
      marquer((active + 1) % trouvees.length);
    } else if (e.key === 'ArrowUp' && trouvees.length > 0) {
      e.preventDefault();
      marquer(active <= 0 ? trouvees.length - 1 : active - 1);
    } else if (e.key === 'Enter') {
      const c = trouvees[active >= 0 ? active : 0];
      if (c) {
        e.preventDefault();
        location.href = adresse(c);
      }
    } else if (e.key === 'Escape') {
      fermer();
    }
  });

  // Un clic ailleurs referme la liste ; un clic dedans suit le lien.
  document.addEventListener('click', (e) => {
    if (!zone.contains(e.target as Node)) fermer();
  });
}
