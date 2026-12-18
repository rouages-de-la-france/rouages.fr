/**
 * Chaque sigle du glossaire, expliqué au moins une fois par page.
 *
 * `Glose.astro` balise les sigles là où un composant l'appelle ; beaucoup de
 * textes passent sans lui — un montant d'aide, un libellé de registre, une
 * phrase de composant. L'audit d'utilisabilité du 17 décembre 2026 comptait,
 * sur la page du Mayet-de-Montagne, OPAH 13 fois, CASIAS 18 fois, CCAS 7 fois,
 * sans une seule explication. Plutôt que de retoucher chaque composant, on
 * balise après le build la **première** occurrence de chaque sigle connu que
 * la page n'explique pas encore, dans le `<main>` seulement.
 *
 * On ne touche jamais : un attribut, une balise `<script>`, `<style>`,
 * `<svg>`, `<code>`, `<pre>`, `<textarea>`, `<select>`, `<title>`, un lien ou
 * un bouton (le toucher doit suivre le lien, pas ouvrir une bulle), un
 * `<summary>`, ni un sigle déjà dans un `<abbr>`. Le texte reste le même
 * caractère pour caractère : la recherche dans la page n'en voit rien.
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const PROTEGES = new Set(['script', 'style', 'svg', 'code', 'pre', 'textarea', 'select', 'title', 'a', 'button', 'summary', 'abbr', 'option', 'optgroup', 'template', 'noscript', 'iframe', 'math']);

const echapperRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const echapperAttribut = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** Les sigles du glossaire : `{ sigle, titre }`, le titre étant celui de `Glose.astro`. */
export function lireGlossaire(fichier) {
  const { sigles } = parse(readFileSync(fichier, 'utf8'));
  return sigles.map((s) => ({ sigle: s.sigle, titre: s.definition ? `${s.developpe} — ${s.definition}` : s.developpe }));
}

/** Une fonction qui balise une page HTML, et le nombre de sigles qu'elle y a ajoutés. */
export function baliseur(entrees) {
  // Les plus longs d'abord, comme le glossaire : PLUi avant PLU.
  const tries = [...entrees].sort((a, b) => b.sigle.length - a.sigle.length);
  const titres = new Map(tries.map((e) => [e.sigle, e.titre]));
  const motif = new RegExp(`\\b(${tries.map((e) => echapperRegex(e.sigle)).join('|')})\\b`, 'g');
  const dejaBalises = /<abbr\b[^>]*>([^<]*)<\/abbr>/g;

  return (html) => {
    const debut = html.search(/<main\b/);
    const fin = html.lastIndexOf('</main>');
    if (debut < 0 || fin < debut) return { html, n: 0 };
    const vus = new Set();
    for (const m of html.matchAll(dejaBalises)) vus.add(m[1].trim());

    let n = 0;
    const pile = new Map();
    const protege = () => [...pile.values()].some((v) => v > 0);
    const morceau = html.slice(debut, fin).replace(/<!--[\s\S]*?-->|<[^>]*>|[^<]+/g, (jeton) => {
      if (jeton.startsWith('<!--')) return jeton;
      if (jeton.startsWith('<')) {
        const t = /^<(\/?)([a-zA-Z][\w-]*)/.exec(jeton);
        if (t) {
          const nom = t[2].toLowerCase();
          if (PROTEGES.has(nom) && !jeton.endsWith('/>')) pile.set(nom, (pile.get(nom) ?? 0) + (t[1] ? -1 : 1));
        }
        return jeton;
      }
      if (protege()) return jeton;
      return jeton.replace(motif, (sigle) => {
        if (vus.has(sigle)) return sigle;
        vus.add(sigle);
        n++;
        return `<abbr title="${echapperAttribut(titres.get(sigle))}">${sigle}</abbr>`;
      });
    });
    return { html: html.slice(0, debut) + morceau + html.slice(fin), n };
  };
}

export function sigles() {
  return {
    name: 'rouages-sigles',
    hooks: {
      'astro:build:done': ({ dir, logger }) => {
        const baliser = baliseur(lireGlossaire(fileURLToPath(new URL('../contenu/glossaire.yaml', import.meta.url))));
        let pages = 0;
        let ajoutes = 0;
        const parcourir = (d) => {
          for (const e of readdirSync(d, { withFileTypes: true })) {
            const p = join(d, e.name);
            if (e.isDirectory()) parcourir(p);
            else if (e.name.endsWith('.html')) {
              const { html, n } = baliser(readFileSync(p, 'utf8'));
              if (n) {
                writeFileSync(p, html);
                pages++;
                ajoutes += n;
              }
            }
          }
        };
        parcourir(fileURLToPath(dir));
        logger.info(`${ajoutes} sigles expliqués en plus, dans ${pages} pages.`);
      },
    },
  };
}
