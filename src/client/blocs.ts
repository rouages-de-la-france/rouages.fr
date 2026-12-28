/**
 * Des boîtes qui ne montrent d'abord que leur premier constat, « Tout
 * déplier » et « Tout replier », et le sommaire qui suit la lecture. Partagé
 * par la page d'une commune (`onglets-commune.ts`) et celles d'une
 * intercommunalité, d'un département, d'une région, d'un syndicat
 * (`blocs-echelon.ts`).
 *
 * Le reste d'une boîte se déplie par le bouton de son pied, qui dit ce qu'il
 * cache (`modele/details-blocs.ts`). Ce qui se déplie avec le bloc ne se
 * replie pas une seconde fois. Rien n'est retiré de la page : la recherche y
 * lit toujours, et y conduire déplie.
 */
import { libelleDuDetail } from '../modele/details-blocs.ts';

/** Les encadrés de sources et les intertitres ne comptent pas comme un constat. */
const NEUTRES = 'details.sm, script, style, h3, h4';
/** D'une longue liste, ses trois premières lignes. */
const LIGNES = 3;

export type Pli = { bouton: HTMLButtonElement; caches: HTMLElement[]; suite: HTMLElement; section: HTMLElement; titre: string; quoi: string };

/**
 * Fait un changement qui raccourcit ou allonge la page en gardant un élément
 * à la même hauteur de l'écran : replier un long bloc ne perd pas le lecteur.
 */
export function enPlace(repere: Element, faire: () => void) {
  const avant = repere.getBoundingClientRect().top;
  document.documentElement.style.overflowAnchor = 'none';
  faire();
  scrollBy({ top: repere.getBoundingClientRect().top - avant, behavior: 'instant' });
  requestAnimationFrame(() => document.documentElement.style.removeProperty('overflow-anchor'));
}

export function deplier(pli: Pli, ouvrir: boolean) {
  for (const e of pli.caches) e.hidden = !ouvrir;
  const libelle = ouvrir ? 'Replier' : pli.quoi;
  pli.bouton.setAttribute('aria-expanded', String(ouvrir));
  pli.bouton.firstElementChild!.textContent = libelle;
  if (pli.titre) pli.bouton.setAttribute('aria-label', `${libelle} — ${pli.titre}`);
  pli.section.classList.toggle('c-bloc-ouvert', ouvrir);
}

/**
 * Replie chaque section. Sous le titre reste le premier élément qui dit
 * quelque chose ; une boîte dont le reste ne vaut pas un bouton reste entière.
 */
export function replierBlocs(sections: HTMLElement[], libelle = libelleDuDetail): { plis: Pli[]; pliDe: Map<Element, Pli>; deplier: typeof deplier } {
  const pliDe = new Map<Element, Pli>();
  const longueur = (els: Element[]) =>
    els.filter((e) => !e.matches('details.sm, script')).reduce((n, e) => n + (e.textContent?.trim().length ?? 0), 0);
  let numero = 0;
  for (const section of sections) {
    const enfants = [...section.children].filter((e) => !e.matches('h2')) as HTMLElement[];
    const premier = enfants.findIndex((e) => !e.matches(NEUTRES));
    if (premier === -1) continue;
    const tete = enfants[premier];
    const reste = enfants.slice(premier + 1);
    const lignes = tete.matches('ul, ol, dl') ? ([...tete.children] as HTMLElement[]).slice(LIGNES) : [];
    const lignesCachees = lignes.length > 1 ? lignes : [];
    // Ne replier que ce qui en vaut la peine : un encadré de sources seul, ou deux lignes, restent.
    if (longueur(reste) + longueur(lignesCachees) < 250) continue;
    const suite = document.createElement('div');
    suite.className = 'c-bloc-suite';
    suite.id = `${section.id || 'bloc'}-suite-${++numero}`;
    const bouton = document.createElement('button');
    bouton.type = 'button';
    bouton.className = 'c-bloc-deplier';
    bouton.setAttribute('aria-controls', suite.id);
    bouton.append(document.createElement('span'));
    // Au pied de la boîte, après le détail : au même endroit pour replier que
    // pour déplier, sans remonter.
    tete.after(suite);
    suite.append(...reste);
    section.append(bouton);
    // Un seul repli par bloc : qui a demandé le détail voit tout, sans
    // avoir à rouvrir une liste repliée dedans. Restent fermés les encadrés de
    // sources, les tableaux qui doublent un graphique, et ce qui le demande
    // (`data-replie`).
    for (const d of suite.querySelectorAll<HTMLDetailsElement>(':scope > details:not(.sm):not(.pyr-tableau):not([data-replie])')) d.open = true;
    // Les lignes de la première liste, ou du premier tableau, du détail.
    const liste = reste.find((e) => e.matches('ul, ol') || e.querySelector('tbody'));
    const listees = liste ? (liste.matches('ul, ol') ? liste.children.length : liste.querySelectorAll('tbody tr').length) : 0;
    const pli: Pli = {
      bouton, suite, section, caches: [suite, ...lignesCachees],
      titre: section.querySelector('h2')?.textContent?.trim() ?? '',
      quoi: libelle(section.id, tete.textContent ?? '', listees, lignesCachees.length),
    };
    for (const e of pli.caches) {
      pliDe.set(e, pli);
      e.classList.add('c-pli-cache');
    }
    suite.tabIndex = -1;
    bouton.addEventListener('click', () => {
      const ouvrir = bouton.getAttribute('aria-expanded') !== 'true';
      if (ouvrir) {
        deplier(pli, true);
        // Le détail s'ouvre au-dessus du bouton : le clavier et le lecteur d'écran y reprennent.
        if (reste.length) suite.focus({ preventScroll: true });
      } else enPlace(bouton, () => deplier(pli, false));
    });
    deplier(pli, false);
  }
  return { plis: [...new Set(pliDe.values())], pliDe, deplier };
}

/**
 * « Tout déplier », « Tout replier » : pour toute la page, et retenu dans ce
 * navigateur, d'une commune ou d'un échelon à l'autre. Replier est l'état
 * ordinaire : le demander efface le choix.
 */
export function brancherTout(plis: Pli[]): HTMLElement | null {
  const CLE_BLOCS = 'rouages:blocs';
  const tout = document.querySelector<HTMLElement>('[data-tout]');
  tout?.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('button[data-tout-ouvrir]');
    if (!b) return;
    const ouvrir = b.dataset.toutOuvrir === 'oui';
    enPlace(b, () => plis.forEach((p) => deplier(p, ouvrir)));
    try {
      if (ouvrir) localStorage.setItem(CLE_BLOCS, 'deplies');
      else localStorage.removeItem(CLE_BLOCS);
    } catch {
      // Sans stockage, le choix vaut pour cette page.
    }
    tout.querySelector('[data-tout-dit]')!.textContent = ouvrir ? 'Tous les blocs sont dépliés.' : 'Tous les blocs sont repliés.';
  });
  try {
    if (localStorage.getItem(CLE_BLOCS) === 'deplies') plis.forEach((p) => deplier(p, true));
  } catch {
    // Pas de stockage : tout reste replié.
  }
  return tout;
}

/** La rubrique en cours de lecture, marquée dans le sommaire. `haut` : le bas de ce qui colle en haut de l'écran. */
export function situerSommaire(sommaire: HTMLElement | null, liens: HTMLAnchorElement[], sections: HTMLElement[], haut: number) {
  if (!sommaire || sommaire.hidden) return;
  const seuil = haut + innerHeight * 0.2;
  let lu = '';
  for (const s of sections) if (!s.hidden && s.id && s.getBoundingClientRect().top <= seuil) lu = s.id;
  for (const l of liens) {
    const ici = !!lu && l.getAttribute('href') === `#${lu}`;
    if (ici === l.hasAttribute('aria-current')) continue;
    if (!ici) {
      l.removeAttribute('aria-current');
      continue;
    }
    l.setAttribute('aria-current', 'true');
    // Dans la marge, un sommaire plus haut que l'écran suit la lecture.
    if (sommaire.scrollHeight > sommaire.clientHeight) sommaire.scrollTop = l.offsetTop - sommaire.clientHeight / 2;
  }
}

/** Une fois par image, pendant le défilement. */
export function auDefilement(faire: () => void) {
  let trame = 0;
  addEventListener('scroll', () => {
    trame ||= requestAnimationFrame(() => {
      trame = 0;
      faire();
    });
  }, { passive: true });
}
