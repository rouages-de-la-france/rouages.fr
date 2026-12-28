/**
 * Les blasons des communes d'un département, pour « À quelle commune est ce
 * blason ? » : [largeur pour 80 de haut, licence, son adresse, auteur, page sur
 * Commons, blasonnement], par code. L'image est dans `/territoires/blasons/`.
 */
import type { APIRoute, GetStaticPaths } from 'astro';
import { blasonCommune, communesBlasonnees } from '../../../modele/blasons.ts';
import { communes } from '../../../modele/territoires.ts';

export const getStaticPaths: GetStaticPaths = () => {
  const filtre = process.env.ROUAGES_DEPS?.split(',').map((d) => d.trim()).filter(Boolean);
  const deps = [...new Set(communes().map((c) => c.dep))].filter((d) => !filtre?.length || filtre.includes(d));
  return deps.map((dep) => ({ params: { dep } }));
};

export const GET: APIRoute = ({ params }) => {
  const c = Object.fromEntries(
    communesBlasonnees(params.dep!).map((code) => {
      const b = blasonCommune(code, params.dep!)!;
      return [code, [b.largeur, b.licence, b.licenceUrl, b.auteur, b.page, b.blasonnement]];
    }),
  );
  return new Response(JSON.stringify({ c }), { headers: { 'Content-Type': 'application/json' } });
};
