/** Les faits des derniers mois, par département : voir `src/modele/pres-de-chez-moi.ts`. */
import type { APIRoute } from 'astro';
import { faitsDuDepartement } from '../../modele/pres-de-chez-moi.ts';
import { communes } from '../../modele/territoires.ts';

export function getStaticPaths() {
  const filtre = process.env.ROUAGES_DEPS?.split(',').map((d) => d.trim()).filter(Boolean);
  return [...new Set(communes().map((c) => c.dep))].filter((d) => !filtre?.length || filtre.includes(d)).map((dep) => ({ params: { dep } }));
}

export const GET: APIRoute = ({ params }) =>
  new Response(JSON.stringify(faitsDuDepartement(params.dep!)), { headers: { 'Content-Type': 'application/json' } });
