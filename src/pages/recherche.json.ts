/**
 * Les sujets de la recherche — fiches, démarches, pages, rubriques d'une
 * commune — et la table des synonymes. Chargés quand le champ de l'en-tête
 * prend la main, comme l'index des communes ; voir `src/client/recherche.ts`.
 */
import type { APIRoute } from 'astro';
import { sujetsDuSite } from '../modele/sujets.ts';
import { synonymesDuSite } from '../modele/synonymes-du-site.ts';

export const GET: APIRoute = () =>
  new Response(JSON.stringify({ synonymes: synonymesDuSite(), sujets: sujetsDuSite() }), { headers: { 'Content-Type': 'application/json' } });
