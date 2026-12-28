/**
 * Le flux des nouveautés du site : celui auquel on s'abonne pour suivre
 * Rouages.fr lui-même, et non une commune. Toutes les entrées y sont : il y en a
 * peu, et un agrégateur qui arrive tard doit pouvoir tout relire.
 */
import type { APIRoute } from 'astro';
import { flux } from '../modele/flux.ts';
import { GENRES, nouveautes } from '../modele/nouveautes.ts';

export const GET: APIRoute = ({ site }) => {
  const base = site?.href.replace(/\/$/, '') ?? 'https://rouages.fr';
  return flux({
    self: `${base}/nouveautes.xml`,
    page: `${base}/nouveautes`,
    titre: 'Rouages.fr — nouveautés',
    resume: 'Ce qui change sur Rouages.fr : les données qui arrivent, les pages qui changent, les erreurs corrigées.',
    // Le même domaine que les flux des communes, une autre branche : les
    // identifiants ne peuvent pas se croiser.
    tag: 'rouages.fr,2026',
    entrees: nouveautes().map((n) => ({
      cle: `nouveautes/${n.id}`,
      titre: n.titre,
      date: n.date,
      texte: n.texte,
      lien: n.lien ? `${base}${n.lien}` : undefined,
      categorie: GENRES[n.genre],
    })),
  });
};
