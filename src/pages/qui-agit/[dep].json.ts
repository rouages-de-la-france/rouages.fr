/**
 * Qui rend vraiment le service, pour la carte et le signalement : les réponses
 * mêmes de la page de commune (`quiAgit`), pas une copie. La carte lisait le
 * registre seul et nommait cinq structures pour l'eau du Mayet-de-Montagne là
 * où sa page n'en nommait qu'une.
 *
 * `t` : les textes, une fois chacun. `c` : par commune et par compétence,
 * les rangs dans `t` de [qui, ce qu'il fait, mode de gestion, source].
 */
import type { APIRoute, GetStaticPaths } from 'astro';
import { assemblerCentres, assemblerEau } from '../../modele/fiche-commune.ts';
import { assainissement } from '../../modele/fiche-vie.ts';
import { libelleActeur, quiAgit } from '../../modele/qui-agit.ts';
import type { QuiAgitDep } from '../../modele/verdict.ts';
import { communes, verdictsCommune } from '../../modele/territoires.ts';

export const getStaticPaths: GetStaticPaths = () => {
  const filtre = process.env.ROUAGES_DEPS?.split(',').map((d) => d.trim()).filter(Boolean);
  const deps = [...new Set(communes().map((c) => c.dep))].filter((d) => !filtre?.length || filtre.includes(d));
  return deps.map((dep) => ({ params: { dep } }));
};

export const GET: APIRoute = ({ params }) => {
  const t: string[] = [];
  const rangs = new Map<string, number>();
  const rang = (s: string) => {
    if (!rangs.has(s)) rangs.set(s, t.push(s) - 1);
    return rangs.get(s)!;
  };
  const c: QuiAgitDep['c'] = {};
  for (const commune of communes().filter((x) => x.dep === params.dep)) {
    const agit = quiAgit(commune, verdictsCommune(commune, [])?.structures ?? [], assemblerEau(commune), assainissement(commune), assemblerCentres(commune));
    if (agit.size === 0) continue;
    c[commune.code] = Object.fromEntries(
      [...agit].map(([id, a]) => [id, [a.acteurs.map((x) => rang(libelleActeur(x))), rang(a.fait), rang(a.mode), rang(a.source)]]),
    );
  }
  return new Response(JSON.stringify({ t, c } satisfies QuiAgitDep), { headers: { 'Content-Type': 'application/json' } });
};
