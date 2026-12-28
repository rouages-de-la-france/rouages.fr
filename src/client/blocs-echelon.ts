/**
 * Les pages d'une intercommunalité, d'un département, d'une région et d'un
 * syndicat : les boîtes de la page d'une commune (`blocs.ts`), sans onglets —
 * une dizaine de rubriques, que le sommaire suffit à parcourir.
 */
import { detailDesEchelons } from '../modele/details-blocs.ts';
import { auDefilement, brancherTout, replierBlocs, situerSommaire } from './blocs.ts';

const page = document.querySelector<HTMLElement>('.page--echelon');
if (page) {
  const sections = [...page.querySelectorAll<HTMLElement>(':scope > section')];
  const { plis, pliDe, deplier } = replierBlocs(sections, detailDesEchelons);
  const tout = brancherTout(plis);
  if (tout) {
    tout.hidden = plis.length === 0;
    tout.querySelector('[data-tout-nombre]')!.textContent = `${sections.length} rubrique${sections.length > 1 ? 's' : ''}`;
  }
  const sommaire = document.querySelector<HTMLElement>('.c-sommaire');
  const liens = [...(sommaire?.querySelectorAll<HTMLAnchorElement>('a') ?? [])];
  const situer = () => situerSommaire(sommaire, liens, sections, 0);
  auDefilement(situer);
  situer();

  /** Déplie ce qui cache un élément, et la boîte entière quand on y mène. */
  const montrer = (el: HTMLElement) => {
    for (let p: HTMLElement | null = el; p; p = p.parentElement) {
      if (p instanceof HTMLDetailsElement) p.open = true;
      const pli = pliDe.get(p);
      if (pli) deplier(pli, true);
    }
    for (const pli of plis) if (el === pli.section) deplier(pli, true);
    el.scrollIntoView({ block: 'start' });
  };
  const depuisAdresse = () => {
    const id = decodeURIComponent(location.hash.slice(1));
    const cible = id ? document.getElementById(id) : null;
    if (cible && page.contains(cible)) montrer(cible);
  };
  depuisAdresse();
  addEventListener('hashchange', depuisAdresse);
  // Un second appui sur le même lien ne change pas l'adresse : il doit déplier quand même.
  document.addEventListener('click', (e) => {
    const a = (e.target as Element | null)?.closest?.('a[href^="#"]');
    if (a && a.getAttribute('href') === location.hash) depuisAdresse();
  });
}
