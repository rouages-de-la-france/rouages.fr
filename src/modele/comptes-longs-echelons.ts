/**
 * Les comptes des intercommunalités, des départements et des régions dans la
 * durée, d'après la DGFiP (`scripts/comptes-longs-echelons-emettre.ts`) : en
 * euros par habitant, une série par poste, alignée sur `annees`.
 */
import { national } from './fiche-commune.ts';

export interface ComptesLongsEchelon {
  annees: number[];
  /** Par code (SIREN, département, région) : une série par poste, `null` l'année sans compte. */
  c: Record<string, (number | null)[][]>;
  /** L'année à partir de laquelle une collectivité est seule ; avant, les comptes de plusieurs sont additionnés. */
  fusions: Record<string, number>;
}
export interface ComptesLongsEchelons {
  maj: string;
  postes: string[];
  intercommunalites: ComptesLongsEchelon;
  departements: ComptesLongsEchelon;
  regions: ComptesLongsEchelon;
}

export const comptesLongsEchelons = national<ComptesLongsEchelons>('comptes-longs-echelons.json');
