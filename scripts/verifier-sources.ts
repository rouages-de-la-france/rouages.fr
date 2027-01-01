/**
 * Une source citée se suit : sur le build, chaque encadré « Sources » qui dit
 * « d'après… » doit porter au moins un lien vers la source.
 *
 * Un motif de `src/modele/sources-donnees.ts` qui ne reconnaît rien ne fait pas
 * d'erreur au build : le 31 décembre 2026, une vingtaine de blocs nommaient
 * ainsi leur source sans lien, dont les élus municipaux. Le contrôle ne dit pas
 * que le lien est le bon — cela se relit.
 *
 * Lancé après `astro build` : `npm run verifier-sources`.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const DIST = join(process.cwd(), 'dist');
if (!existsSync(DIST)) {
  console.error('dist/ absent : lancer le build avant ce contrôle.');
  process.exit(1);
}

const texte = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/&#x27;|&#39;/g, '’').replace(/\s+/g, ' ').trim();

/** Le texte de chaque source sans lien, avec la première page où elle figure et leur nombre. */
const sans = new Map<string, { page: string; pages: number }>();
let pages = 0;
let encadres = 0;
for (const f of readdirSync(DIST, { recursive: true, withFileTypes: true })) {
  if (!f.isFile() || !f.name.endsWith('.html')) continue;
  const chemin = join(f.parentPath, f.name);
  pages++;
  for (const [bloc] of readFileSync(chemin, 'utf8').matchAll(/<details class="sm">[\s\S]*?<\/details>/g)) {
    encadres++;
    if (/<a [^>]*href="https?:/.test(bloc)) continue;
    const sources = [...bloc.matchAll(/<p class="p-source-territoire"[^>]*>([\s\S]*?)<\/p>/g)].map((m) => texte(m[1])).join(' ');
    if (!/d['’]après/i.test(sources)) continue;
    const cle = sources.slice(0, 90);
    const deja = sans.get(cle);
    if (deja) deja.pages++;
    else sans.set(cle, { page: relative(DIST, chemin), pages: 1 });
  }
}

if (encadres === 0) {
  console.error('Aucun encadré « Sources » dans dist/ : le contrôle ne contrôle plus rien.');
  process.exit(1);
}
if (sans.size) {
  for (const [t, { page, pages: n }] of sans) console.error(`✗ ${page}${n > 1 ? ` et ${n - 1} autre(s)` : ''} : « ${t}… » sans lien`);
  console.error(`\n${sans.size} source(s) citée(s) sans lien : compléter src/modele/sources-donnees.ts.`);
  process.exit(1);
}
console.log(`Sources : ${encadres} encadrés sur ${pages} pages, chaque source citée porte un lien.`);
