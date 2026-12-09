/**
 * La dépense publique par fonction (comptes nationaux de l'INSEE), écrite par
 * `scripts/depense-fonction-emettre.ts`. Montants en milliards d'euros
 * courants ; chaque série est alignée sur `annees`, `null` là où l'INSEE ne
 * publie rien.
 */
import { national } from './fiche-commune.ts';

export interface LigneFonction {
  /** Le code de l'INSEE : GF01 à GF10 pour une fonction, GF0101… pour un groupe. */
  code: string;
  nom: string;
  v: (number | null)[];
  groupes?: LigneFonction[];
}

export interface DepenseFonction {
  maj: string;
  edition: string;
  source: string;
  annees: number[];
  /** Le total des dépenses des administrations publiques. */
  total: (number | null)[];
  /** Le produit intérieur brut en valeur. */
  pib: (number | null)[];
  fonctions: LigneFonction[];
  /** La même dépense par sous-secteur, consolidée, à partir de `debut`. */
  secteurs: {
    debut: number;
    liste: { code: string; nom: string; total: (number | null)[]; fonctions: Record<string, (number | null)[]> }[];
    /** L'ensemble des administrations publiques selon ce tableau. */
    ensemble: (number | null)[];
    /** Les années où cet ensemble diffère du total de `total` (en Md€). */
    ecarts: { annee: number; t3301: number; t3307: number }[];
  };
}

export const depenseFonction = national<DepenseFonction>('depense-fonction.json');
