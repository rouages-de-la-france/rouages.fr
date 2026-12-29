/**
 * Les pages du réseau : les fiches de nœuds et les quelques pages fixes.
 *
 * Elles sont séparées des communes parce qu'elles ne changent pas au même
 * rythme : une fiche bouge quand le contenu bouge, une page de commune quand la
 * donnée est réingérée.
 */
import type { APIRoute } from 'astro';
import { construireReseau } from '../modele/reseau.ts';
import { dispositifs } from '../modele/dispositifs.ts';
import { plan } from '../modele/sitemap.ts';
import { communes, intercommunalites, lienIntercommunalite, syndicats } from '../modele/territoires.ts';
import { collectivites, lienCollectivite, marchesGroupement } from '../modele/fiche-commune.ts';

export const GET: APIRoute = ({ site }) => {
  const base = site?.href.replace(/\/$/, '') ?? 'https://rouages.fr';
  const fixes = ['/', '/fonctionnement', '/chez-moi', '/etat', '/glossaire', '/methode', '/signaler', '/participer', '/a-propos', '/nouveautes', '/remerciements', '/communes', '/comparer', '/pres-de-chez-moi', '/qui-appeler', '/un-handicap-dans-la-famille', '/un-proche-est-decede', '/dates-a-ne-pas-manquer', '/j-emmenage', '/un-proche-vieillit', '/je-monte-mon-activite', '/corriger-ma-commune', '/fiche-a-imprimer', '/le-plus-proche', '/trouver-des-communes', '/argent-public', '/jeux', '/jeux/qui-decide', '/jeux/commune-mystere', '/jeux/plus-ou-moins', '/jeux/ordre', '/jeux/blasons', '/jeux/argent', '/simulateurs', '/simulateurs/estimation'];
  // Une liste par département : c'est par elles qu'un moteur suit le chemin
  // jusqu'aux communes, en plus de leurs propres plans.
  const departements = [...new Set(communes().map((c) => c.dep))].map((d) => `/communes/${d}`);
  const noeuds = construireReseau().noeuds.map((n) => `/n/${n.id}`);
  // Les intercommunalités, les départements et les régions, une page chacun.
  const echelons = collectivites().map(lienCollectivite);
  const intercos = intercommunalites().map((e) => lienIntercommunalite(e.siren));
  // Les syndicats qui publient des marchés : les seuls à avoir une page (src/pages/syndicat/).
  const synd = syndicats().filter((s) => marchesGroupement(s)).map((s) => `/syndicat/${s.siren}`);
  const disp = ['/dispositif', ...dispositifs().map((d) => `/dispositif/${d.id}`)];
  return plan(base, [...fixes, ...departements, ...echelons, ...intercos, ...synd, ...disp, ...noeuds]);
};
