/**
 * La commune que le visiteur a choisie, gardée dans son navigateur et nulle
 * part ailleurs : la recherche, « Près de chez moi » et la carte y mènent sans
 * la redemander. Séparé de `territoire.ts` pour que l'en-tête de chaque page
 * le lise sans embarquer ce que la carte sait faire d'une commune.
 */
import type { CommuneBreve } from './recherche-commune.ts';

const CLE_MEMOIRE = 'rouages.commune';

export function memoriser(c: CommuneBreve | null): void {
  try {
    if (c) localStorage.setItem(CLE_MEMOIRE, JSON.stringify(c));
    else localStorage.removeItem(CLE_MEMOIRE);
  } catch {
    // Navigation privée, stockage refusé : le choix vaut pour la session, c'est tout.
  }
}

export function memorisee(): CommuneBreve | null {
  try {
    const brut = localStorage.getItem(CLE_MEMOIRE);
    const c = brut ? (JSON.parse(brut) as CommuneBreve) : null;
    return c && /^[0-9AB]{5}$/.test(c.code) && typeof c.nom === 'string' ? c : null;
  } catch {
    return null;
  }
}
