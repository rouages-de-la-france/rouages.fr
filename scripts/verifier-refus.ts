/**
 * Pourquoi une source a refusé, contre un petit serveur local qui rejoue les
 * réponses du 26 décembre 2026 ; et l'édition de Sitadel à demander.
 */
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { direErreur, lireJsonDe, lireObstinement, raisonDuRefus } from './refus.ts';
import { editionLisible } from './logements-emettre.ts';

const VERT = '\x1b[32m', ROUGE = '\x1b[31m', RAZ = '\x1b[0m';
let echecs = 0;
function attendre(nom: string, obtenu: unknown, voulu: unknown) {
  const ok = JSON.stringify(obtenu) === JSON.stringify(voulu);
  if (!ok) echecs++;
  console.log(`${ok ? `${VERT}  ok  ` : `${ROUGE}ÉCHEC `}${RAZ}${nom}${ok ? '' : ` → ${JSON.stringify(obtenu)}, attendu ${JSON.stringify(voulu)}`}`);
}

const PAGE = (titre: string) => `<!DOCTYPE html>\n<html><head><title>${titre}</title></head><body></body></html>`;
let coupures = 0;
const serveur = createServer((q, r) => {
  const rendre = (statut: number, corps: string) => r.writeHead(statut).end(corps);
  if (q.url === '/bon') rendre(200, '{"a":1}');
  else if (q.url === '/ferme') r.writeHead(302, { location: '/maintenance/georisques' }).end();
  else if (q.url === '/maintenance/georisques') rendre(200, PAGE('Service temporairement\n indisponible'));
  else if (q.url === '/demenage') r.writeHead(302, { location: '/bon' }).end();
  else if (q.url === '/portail') rendre(503, PAGE('Géoportail de l&#39;Urbanisme - Maintenance'));
  else if (q.url === '/didon') rendre(400, '{"code":400,"message":"pas disponible avant 2026-12-30"}');
  else if (q.url === '/nu') rendre(404, '');
  else if (q.url === '/page') rendre(200, PAGE('Accueil'));
  else if (q.url === '/coupe') {
    // Un corps annoncé plus long qu'il ne l'est, deux fois ; entier la troisième.
    if (++coupures < 3) {
      r.writeHead(200, { 'content-length': '100' });
      r.write('{"a":');
      setTimeout(() => r.destroy(), 20);
    } else rendre(200, '{"a":2}');
  }
});
await new Promise<void>((ok) => serveur.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${(serveur.address() as AddressInfo).port}`;
const raison = async (chemin: string) => (await raisonDuRefus(await fetch(base + chemin)))?.replace(base, '') ?? null;
const erreurDe = async (f: () => Promise<unknown>) => {
  try {
    return await f();
  } catch (e) {
    return (e as Error).message.replace(base, '');
  }
};

try {
  attendre('une réponse bonne', await raison('/bon'), null);
  attendre('un renvoi ordinaire', await raison('/demenage'), null);
  attendre('un renvoi vers une page de maintenance, servie en 200', await raison('/ferme'),
    'en maintenance (/maintenance/georisques), page « Service temporairement indisponible »');
  attendre('une page de maintenance en 503', await raison('/portail'), 'HTTP 503, page « Géoportail de l\'Urbanisme - Maintenance »');
  attendre('le message d’une API', await raison('/didon'), 'HTTP 400, pas disponible avant 2026-12-30');
  attendre('un refus sans corps', await raison('/nu'), 'HTTP 404');

  const lire = (chemin: string) =>
    erreurDe(() => lireObstinement(base + chemin, () => fetch(base + chemin), (r) => lireJsonDe(r), { pause: 1 }));
  attendre('une page web à la place des données', await lire('/page'), '/page : une page web au lieu des données, page « Accueil »');
  attendre('un corps coupé deux fois se relit', [await lire('/coupe'), coupures], [{ a: 2 }, 3]);

  attendre('une erreur réseau dit sa cause', direErreur(new TypeError('fetch failed', { cause: { code: 'ECONNRESET' } })), 'fetch failed (ECONNRESET)');
  attendre('l’adresse en tête d’un message est ôtée', direErreur(new Error(`https://exemple.fr/${'x'.repeat(300)} : HTTP 503`)), 'HTTP 503');
} finally {
  serveur.closeAllConnections();
  serveur.close();
}

const FICHE = {
  millesime: '2026-12',
  date_diffusion: '2026-12-30T07:45:00.000Z',
  next_millesime_href: 'https://exemple.fr/catalogue?page=datafile&datafileRid=577a&datafileMillesime=2026-11',
};
attendre('avant la diffusion, l’édition précédente', editionLisible(FICHE, new Date('2026-12-26T12:00:00Z')), '2026-11');
attendre('après la diffusion, la nouvelle', editionLisible(FICHE, new Date('2026-12-30T08:00:00Z')), '2026-12');
attendre('sans édition précédente connue, aucun choix', editionLisible({ ...FICHE, next_millesime_href: undefined }, new Date('2026-12-26T12:00:00Z')), null);
attendre('une fiche qui a changé de forme, aucun choix', editionLisible({}), null);

console.log(echecs === 0 ? `\n${VERT}Refus conformes.${RAZ}` : `\n${ROUGE}${echecs} règle(s) ne tiennent plus.${RAZ}`);
process.exit(echecs === 0 ? 0 : 1);
