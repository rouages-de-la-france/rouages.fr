/**
 * Les garde-fous de sécurité du site, sur le build (issue #257) — l'équivalent
 * des `check-csp.py` et `check-third-party.py` des autres sites du dispositif :
 *
 * 1. la politique de sécurité de `dist/.htaccess` n'autorise de script que du
 *    site (`script-src 'self'`), sans `'unsafe-inline'`, `'unsafe-eval'`,
 *    joker ni autre origine ; `object-src 'none'`, `base-uri`, `frame-ancestors` ;
 * 2. aucune page n'écrit de script exécutable en ligne (seuls les blocs de
 *    données JSON le sont), ni de gestionnaire d'événement (`onclick=`…) ;
 * 3. aucune page ne charge de script, de feuille de style, de police ou de
 *    cadre depuis un autre site ;
 * 4. le script de mesure d'audience est la copie servie par le site
 *    (`/mesure.js`), et son `integrity` est bien l'empreinte de ce fichier.
 *
 * Lancé après `astro build` : `npm run verifier-securite`.
 */
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const DIST = join(process.cwd(), 'dist');
const erreurs: string[] = [];
const faute = (m: string) => erreurs.push(m);

if (!existsSync(DIST)) {
  console.error('dist/ absent : lancer le build avant ce contrôle.');
  process.exit(1);
}

// 1. La politique de sécurité.
const htaccess = readFileSync(join(DIST, '.htaccess'), 'utf8');
const csp = /^\s*Header set Content-Security-Policy "([^"]+)"/m.exec(htaccess)?.[1];
if (!csp) faute('.htaccess : pas de Content-Security-Policy');
else {
  const d = new Map(
    csp
      .split(';')
      .map((x) => x.trim().split(/\s+/))
      .filter((x) => x[0])
      .map(([nom, ...v]) => [nom, v] as [string, string[]]),
  );
  if ((d.get('script-src') ?? []).join(' ') !== "'self'") faute(`CSP : script-src ${(d.get('script-src') ?? ['absent']).join(' ')}, 'self' attendu`);
  if ((d.get('object-src') ?? []).join(' ') !== "'none'") faute("CSP : object-src 'none' attendu");
  if (!d.has('base-uri')) faute('CSP : base-uri absent');
  if (!d.has('frame-ancestors')) faute('CSP : frame-ancestors absent');
  for (const [nom, valeurs] of d)
    for (const v of valeurs) {
      if (["'unsafe-inline'", "'unsafe-eval'", "'unsafe-hashes'", '*'].includes(v)) faute(`CSP : ${nom} ${v}`);
      if (/^(https?:|\*\.)/.test(v) && nom !== 'connect-src') faute(`CSP : ${v} hors de connect-src (${nom})`);
    }
}

// 2 à 4. Les pages.
const mesure = join(DIST, 'mesure.js');
const empreinte = existsSync(mesure) ? `sha384-${createHash('sha384').update(readFileSync(mesure)).digest('base64')}` : null;
const DONNEES = new Set(['application/json', 'application/ld+json']);

function* pages(dossier: string): Generator<string> {
  for (const nom of readdirSync(dossier)) {
    const chemin = join(dossier, nom);
    if (statSync(chemin).isDirectory()) yield* pages(chemin);
    else if (nom.endsWith('.html')) yield chemin;
  }
}

let vues = 0;
let mesurees = 0;
for (const fichier of pages(DIST)) {
  vues++;
  const html = readFileSync(fichier, 'utf8');
  const p = relative(DIST, fichier);
  for (const m of html.matchAll(/<script\b([^>]*)>/gi)) {
    const attributs = m[1];
    const src = /\ssrc="([^"]*)"/i.exec(attributs)?.[1];
    const type = /\stype="([^"]*)"/i.exec(attributs)?.[1] ?? '';
    if (!src) {
      if (!DONNEES.has(type)) faute(`${p} : script écrit dans la page (type="${type}")`);
      continue;
    }
    if (!src.startsWith('/') || src.startsWith('//')) faute(`${p} : script d’un autre site : ${src}`);
    if (src === '/mesure.js') {
      mesurees++;
      const integrite = /\sintegrity="([^"]*)"/i.exec(attributs)?.[1];
      if (!empreinte) faute(`${p} : /mesure.js chargé mais absent de dist/`);
      else if (integrite !== empreinte) faute(`${p} : integrity de /mesure.js ${integrite ?? 'absent'}, ${empreinte} attendu`);
    }
  }
  for (const [balise] of html.matchAll(/<(?:link|iframe|embed|object)\b[^>]*>/gi)) {
    if (/^<link\b/i.test(balise) && !/\srel="(?:stylesheet|preload|modulepreload|icon)"/i.test(balise)) continue;
    const url = /\s(?:src|href|data)="([^"]*)"/i.exec(balise)?.[1] ?? '';
    if (/^(?:https?:)?\/\//i.test(url)) faute(`${p} : ressource d’un autre site : ${balise.slice(0, 160)}`);
  }
  for (const m of html.matchAll(/<[a-z][^>]*\son[a-z]+=/gi)) faute(`${p} : gestionnaire d’événement en ligne : ${m[0].slice(0, 120)}`);
  if (erreurs.length > 50) break;
}

if (vues === 0) faute('aucune page dans dist/');
if (erreurs.length) {
  for (const e of erreurs.slice(0, 50)) console.error(`✗ ${e}`);
  console.error(`\n${erreurs.length} défaut(s) de sécurité sur ${vues} pages.`);
  process.exit(1);
}
console.log(
  `Sécurité : ${vues} pages, script-src 'self', aucun script en ligne ni ressource d’un autre site` +
    (mesurees ? ` ; mesure d’audience sur ${mesurees} pages, empreinte vérifiée.` : ' ; mesure d’audience absente de ce build.'),
);
