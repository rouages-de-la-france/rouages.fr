/**
 * « C'est ma commune » : le visiteur dit laquelle est la sienne, son
 * navigateur la garde (`memoire.ts`), et la recherche, « Près de chez moi » et
 * l'accueil y mènent. Un second appui l'oublie. Rien n'est retenu sans ce
 * geste.
 */
import { memorisee, memoriser } from './memoire.ts';
import type { CommuneBreve } from './recherche-commune.ts';

export function brancherMaCommune(bouton: HTMLButtonElement, c: CommuneBreve): void {
  const dire = () => {
    const mienne = memorisee()?.code === c.code;
    bouton.setAttribute('aria-pressed', String(mienne));
    // Le nom du bouton ne change pas : c'est son état qui dit le reste.
    bouton.textContent = `${mienne ? '★' : '☆'} C’est ma commune`;
    bouton.title = mienne ? 'Un nouvel appui, et ce navigateur l’oublie' : 'La recherche y mènera directement. Gardé dans ce navigateur seulement.';
  };
  bouton.addEventListener('click', () => {
    memoriser(memorisee()?.code === c.code ? null : c);
    dire();
  });
  dire();
  bouton.hidden = false;
}

/** Celui de la page d'une commune, que le HTML porte. */
const ici = document.querySelector<HTMLButtonElement>('button[data-ma-commune]');
if (ici) {
  const { code = '', nom = '', cp = '', dep = '', depNom = '', population = '0' } = ici.dataset;
  brancherMaCommune(ici, { code, nom, cp, cps: [cp], dep, depNom, population: Number(population) });
}
