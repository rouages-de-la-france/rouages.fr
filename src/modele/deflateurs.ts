/**
 * Les euros constants : une série en euros courants ramenée aux prix d'une
 * année de base, par l'un des deux indices de `scripts/deflateurs-emettre.ts`.
 *
 * valeur constante (a) = valeur courante (a) × indice (base) ÷ indice (a)
 *
 * Une année sans indice reste sans valeur : on ne prolonge pas un indice.
 */
import { national } from './fiche-commune.ts';

export interface Indice {
  idbank: string;
  nom: string;
  annees: Record<number, number>;
}
export interface Deflateurs {
  maj: string;
  ipc: Indice;
  pib: Indice;
}

export const deflateurs = national<Deflateurs>('deflateurs.json');

/** La dernière année que l'indice connaît parmi `annees` : la base des euros constants. */
export function anneeDeBase(indice: Indice, annees: number[]): number | null {
  const connues = annees.filter((a) => indice.annees[a] !== undefined);
  return connues.length ? Math.max(...connues) : null;
}

export function enEurosConstants(valeurs: (number | null)[], annees: number[], indice: Indice, base: number): (number | null)[] {
  const ib = indice.annees[base];
  return valeurs.map((v, i) => {
    const ia = indice.annees[annees[i]];
    return v === null || ia === undefined || ib === undefined ? null : (v * ib) / ia;
  });
}
