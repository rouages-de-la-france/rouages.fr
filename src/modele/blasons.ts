/**
 * Les blasons, tels que `scripts/blasons-emettre.ts` les écrit : l'image est
 * dans `/territoires/blasons/`, l'auteur et la licence dans `dep/XX-blasons.json`
 * (communes) et `blasons.json` (départements et régions).
 */
import { national, parDepartement } from './fiche-commune.ts';

/** Identifiant de l'image, largeur, licence, son adresse (ou vide), auteur (ou vide), fichier sur Commons, blasonnement (vide s'il n'est pas donné, absent s'il n'a pas été lu). */
export type BlasonBrut = [id: string, largeur: number, licence: string, licenceUrl: string, auteur: string, fichier: string, blasonnement?: string];

export interface Blason {
  src: string;
  largeur: number;
  licence: string;
  licenceUrl: string | null;
  auteur: string;
  page: string;
  blasonnement: string;
}

const communesDe = parDepartement<{ c: Record<string, BlasonBrut> }>('blasons');
const echelons = national<{ c: Record<string, BlasonBrut> }>('blasons.json');

const blason = (cle: string, b: BlasonBrut | undefined): Blason | null =>
  b
    ? {
        src: `/territoires/blasons/${cle}.webp`,
        largeur: b[1],
        licence: b[2] === 'Public domain' ? 'domaine public' : b[2],
        licenceUrl: /^https?:\/\//.test(b[3]) ? b[3].replace(/^http:/, 'https:') : null,
        auteur: b[4],
        blasonnement: b[6] ?? '',
        page: `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(b[5].replace(/ /g, '_'))}`,
      }
    : null;

/** Les communes d'un département qui ont un blason, pour le jeu. */
export const communesBlasonnees = (dep: string) => Object.keys(communesDe.get(dep)?.c ?? {});
export const blasonCommune = (code: string, dep: string) => blason(code, communesDe.get(dep)?.c[code]);
export const blasonEchelon = (echelon: 'departement' | 'region', code: string) => {
  const cle = `${echelon === 'region' ? 'reg' : 'dep'}-${code}`;
  return blason(cle, echelons()?.c[cle]);
};
