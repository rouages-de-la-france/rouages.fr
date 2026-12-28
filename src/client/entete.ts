/**
 * Le champ de recherche de l'en-tête, et ceux qui lui ressemblent.
 *
 * Un combobox au sens de l'ARIA : les flèches parcourent les propositions, Entrée
 * ouvre celle qui est active — la première si aucune ne l'est —, et Échap
 * referme. Chaque proposition est un vrai lien : un clic du milieu l'ouvre
 * dans un nouvel onglet, comme partout ailleurs.
 */
import { compter } from './mesure.ts';
import { chargerIndex, chercher, indexCharge, type CommuneBreve } from './recherche-commune.ts';
import { preparerRecherche, proposer, versCommune, type Proposition } from './recherche.ts';

export interface OptionsCombobox {
  /** Ce que propose une frappe. */
  proposer: (requete: string) => Promise<Proposition[]>;
  /** Appelé quand le champ prend la main : charger d'avance. */
  preparer?: () => void;
  /** Appelé quand rien n'a pu être chargé. */
  echec?: () => void;
  /** Suivre une proposition fait autre chose que d'ouvrir son lien. */
  choisir?: (p: Proposition) => void;
  /** Ce que dit la liste quand rien ne correspond ; vide : elle reste fermée. */
  rien?: string;
}

/** Branche un champ et sa liste. Les identifiants des propositions en dérivent. */
export function brancherCombobox(champ: HTMLInputElement, liste: HTMLElement, o: OptionsCombobox): void {
  let trouvees: Proposition[] = [];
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
    for (const [k, li] of [...liste.children].entries()) li.setAttribute('aria-selected', String(k === i));
    if (i >= 0) champ.setAttribute('aria-activedescendant', `${liste.id}-${i}`);
    else champ.removeAttribute('aria-activedescendant');
  };
  const dire = (texte: string) => {
    liste.textContent = '';
    const li = document.createElement('li');
    li.className = 'commune-attente';
    li.setAttribute('role', 'option');
    li.setAttribute('aria-disabled', 'true');
    li.textContent = texte;
    liste.append(li);
    champ.setAttribute('aria-expanded', 'true');
  };
  const suivre = (p: Proposition) => {
    if (p.sujet) compter('recherche-sujet');
    if (o.choisir) {
      fermer();
      o.choisir(p);
    } else location.href = p.lien;
  };
  const afficher = (props: Proposition[]) => {
    liste.textContent = '';
    trouvees = props;
    active = -1;
    for (const [i, p] of props.entries()) {
      const li = document.createElement('li');
      li.id = `${liste.id}-${i}`;
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', 'false');
      const a = document.createElement('a');
      a.href = p.lien;
      a.tabIndex = -1;
      for (const [classe, texte] of [['cm-genre', p.genre], ['cm-nom', p.nom], ['cm-detail', p.detail]] as const) {
        if (!texte) continue;
        const span = document.createElement('span');
        span.className = classe;
        span.textContent = texte;
        a.append(span);
      }
      a.addEventListener('click', (e) => {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        suivre(p);
      });
      li.append(a);
      liste.append(li);
    }
    champ.setAttribute('aria-expanded', String(props.length > 0));
    if (props.length === 0 && o.rien) dire(o.rien);
  };

  // L'index des communes (1,5 Mo, 450 Ko compressés) se charge dès que le champ
  // prend la main, pas à la première lettre ; tant qu'il n'est pas là, la liste
  // le dit — sur un réseau lent, rien n'apparaissait pendant trois secondes
  // (audit d'utilisabilité du 17 décembre 2026).
  champ.addEventListener('focus', () => o.preparer?.(), { once: true });
  champ.addEventListener('input', () => {
    const mien = ++enCours;
    const q = champ.value;
    if (q.trim().length < 2) {
      fermer();
      return;
    }
    if (!indexCharge()) dire('Chargement de la recherche…');
    o.proposer(q)
      .then((p) => {
        if (mien === enCours) afficher(p);
      })
      .catch(() => {
        if (mien !== enCours) return;
        fermer();
        o.echec?.();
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
      const p = trouvees[active >= 0 ? active : 0];
      if (p) {
        e.preventDefault();
        suivre(p);
      }
    } else if (e.key === 'Escape') {
      fermer();
    }
  });

  // Un clic ailleurs referme la liste ; un clic dedans suit le lien.
  document.addEventListener('click', (e) => {
    const cible = e.target as Node;
    if (!liste.contains(cible) && cible !== champ) fermer();
  });
}

/** Montre le champ à la place du lien de repli, et rend ses éléments. */
function decouvrir(racine: ParentNode, prefixe: string) {
  const lien = racine.querySelector<HTMLAnchorElement>('.entete-communes');
  const zone = racine.querySelector<HTMLElement>('.entete-recherche');
  const champ = racine.querySelector<HTMLInputElement>(`#${prefixe}-champ`);
  const liste = racine.querySelector<HTMLElement>(`#${prefixe}-liste`);
  if (!lien || !zone || !champ || !liste) return null;
  lien.hidden = true;
  zone.hidden = false;
  // L'index n'a pas pu venir : le lien vers la liste reste le chemin sûr.
  return { champ, liste, echec: () => (lien.hidden = false) };
}

/** La recherche de l'en-tête : communes, territoires et sujets. */
export function brancherRecherche(racine: ParentNode = document, prefixe = 'entete-commune'): void {
  const e = decouvrir(racine, prefixe);
  if (!e) return;
  brancherCombobox(e.champ, e.liste, {
    proposer,
    preparer: preparerRecherche,
    echec: e.echec,
    rien: 'Rien trouvé. Essayez un seul mot, ou le nom d’une commune.',
  });
}

/** Les communes seules, menant chacune à `ancre` sur sa page (`#exerce-dechets-menagers`). */
export const proposerCommunes =
  (ancre = '') =>
  async (q: string): Promise<Proposition[]> =>
    (await chercher(q)).map((c: CommuneBreve) => versCommune(c, ancre));

/** Un champ qui ne cherche que des communes : « Et chez vous ? » sur une fiche. */
export function brancherRechercheCommune(racine: ParentNode, prefixe: string, ancre = ''): void {
  const e = decouvrir(racine, prefixe);
  if (!e) return;
  brancherCombobox(e.champ, e.liste, {
    proposer: proposerCommunes(ancre),
    preparer: () => void chargerIndex().catch(() => null),
    echec: e.echec,
    rien: 'Aucune commune ne correspond.',
  });
}
