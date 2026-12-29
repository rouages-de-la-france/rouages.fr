/** Un agenda par zone de vacances, à télécharger ou auquel s'abonner. */
import type { APIRoute } from 'astro';
import { agenda, echeances, ZONES, type Zone } from '../../modele/echeances.ts';

export const getStaticPaths = () => Object.entries(ZONES).map(([cle, z]) => ({ params: { zone: z.fichier }, props: { cle } }));

export const GET: APIRoute = ({ props, site }) =>
  new Response(agenda(echeances(), props.cle as Zone, site?.href.replace(/\/$/, '') ?? 'https://rouages.fr'), {
    headers: { 'content-type': 'text/calendar; charset=utf-8' },
  });
