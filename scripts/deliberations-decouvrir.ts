/**
 * Trouve les communes d'un département qui publient leurs délibérations en PDF et ne sont pas encore dans
 * `COMMUNES` (`scripts/deliberations-lues-emettre.ts`).
 *
 * Le site est celui que donne l'annuaire de l'administration (`XX-mairies.json`). Le `robots.txt` est lu d'abord :
 * une page qu'il refuse n'est pas ouverte, et la commune est seulement signalée. Depuis l'accueil, les liens dont le
 * texte ou l'adresse parle du conseil sont suivis, sur le même hôte, quinze pages au plus sauf `--pages`, trois secondes entre deux
 * requêtes. Rien n'est téléchargé d'autre que ces pages. Le résultat est une proposition à relire, jamais déclarée
 * d'elle-même.
 *
 * `tsx scripts/deliberations-decouvrir.ts --dep 42 --sortie /tmp/42.jsonl [--paralleles 20] [--communes 42001,42002] [--pages 15]`
 */
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { acces, COMMUNES, pdfsDe } from './deliberations-lues-emettre.ts';
import { lireSite, plier } from './raa-emettre.ts';

const RACINE = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const arg = (n: string, d = '') => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : d; };
const PAGES_MAX = Number(arg('pages', '15'));
/** Ce qu'un lien doit dire pour être suivi, du plus sûr au moins sûr. */
const FORT = /deliberation|proces.?verba|comptes?.?rendu|\bpv\b|\bcrcm\b|seances?.du.conseil|reunions?.du.conseil|conseils?.municipa/;
const FAIBLE = /vie.municipale|municipalite|\bmairie\b|la.commune|publications|bulletins?.officiel|affichage|actes|documents|telechargement/;
/** Un PDF du conseil, d'après son nom. */
const DOCUMENT = /delib|proces.?verb|compte.?rendu|\bpv\b|\bcr\b|\bcm\b|crcm|pvcm|seance|conseil/;

const delai = <T>(p: Promise<T>, ms: number) => Promise.race([p, new Promise<T>((_, ko) => setTimeout(() => ko(new Error('délai dépassé')), ms).unref())]);
const lisible = (s: string) => plier(decodeURIComponent(s.replace(/%(?![0-9a-f]{2})/gi, '%25'))).replace(/[^a-z0-9]+/g, ' ');

export type Trouvaille = { code: string; nom: string; site: string; acces: string; erreur?: string; pages: { url: string; pdf: number; conseil: number; ex: string[] }[] };

export async function decouvrir(code: string, nom: string, site: string): Promise<Trouvaille> {
  const t: Trouvaille = { code, nom, site, acces: 'ouvert', pages: [] };
  try {
    const depart = new URL(site);
    const robots = new Map<string, string>();
    const permis = async (u: URL) => {
      if (!robots.has(u.origin)) {
        robots.set(u.origin, await delai(lireSite(`${u.origin}/robots.txt`, 1), 40_000).then((x) => new TextDecoder().decode(x), (e) => {
          if (/ : 4(?!03|29)\d\d$/.test(e.message)) return '';
          throw e;
        }));
      }
      return acces(robots.get(u.origin)!, u.pathname);
    };
    const hote = (u: URL) => u.host.replace(/^www\./, '');
    const file: { url: string; rang: number; fond: number }[] = [{ url: depart.toString(), rang: 0, fond: 0 }];
    const vus = new Set<string>([depart.toString()]);
    for (let n = 0; file.length && n < PAGES_MAX; n++) {
      file.sort((a, b) => a.rang - b.rang || a.fond - b.fond);
      const { url, fond } = file.shift()!;
      const u = new URL(url);
      const a = await permis(u);
      if (a !== 'ouvert') {
        if (fond === 0) t.acces = a;
        if (a === 'robots-agent') { t.acces = a; break; }
        continue;
      }
      let html: string;
      try {
        html = new TextDecoder().decode(await delai(lireSite(url, 1), 40_000));
      } catch (e) {
        if (fond === 0) throw e;
        continue;
      }
      const pdf = pdfsDe(html, url);
      const conseil = pdf.filter((p) => DOCUMENT.test(lisible(new URL(p).pathname.split('/').slice(-2).join(' '))));
      if (pdf.length) t.pages.push({ url, pdf: pdf.length, conseil: conseil.length, ex: (conseil.length ? conseil : pdf).slice(0, 6) });
      if (fond >= 3) continue;
      for (const m of html.matchAll(/<a\b[^>]*?href\s*=\s*["']([^"'#]+)[^"']*["'][^>]*>([\s\S]*?)<\/a>/gi)) {
        let v: URL;
        try { v = new URL(m[1].replace(/&amp;/g, '&'), url); } catch { continue; }
        if (!/^https?:$/.test(v.protocol) || hote(v) !== hote(depart) || /\.(pdf|jpe?g|png|docx?|zip|xlsx?|gif|webp|ics)$/i.test(v.pathname) || vus.has(v.toString())) continue;
        const dit = lisible(`${v.pathname} ${m[2].replace(/<[^>]+>/g, ' ')}`);
        const rang = FORT.test(dit) ? 1 : FAIBLE.test(dit) ? 2 : 0;
        if (!rang) continue;
        vus.add(v.toString());
        file.push({ url: v.toString(), rang, fond: fond + 1 });
      }
    }
  } catch (e) {
    const c = (e as { cause?: { code?: string } }).cause?.code;
    t.erreur = `${e instanceof Error ? e.message : String(e)}${c ? ` (${c})` : ''}`;
  }
  return t;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const dep = arg('dep');
  const sortie = arg('sortie');
  if (!dep || !sortie) throw new Error('--dep et --sortie sont attendus.');
  const lire = (jeu: string) => JSON.parse(readFileSync(join(RACINE, 'public', 'territoires', 'dep', `${dep}-${jeu}.json`), 'utf8')).c;
  const mairies = lire('mairies') as Record<string, [string, string, ...unknown[]][]>;
  const faites = new Set(existsSync(sortie) ? readFileSync(sortie, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l).code) : []);
  const demandees = arg('communes') ? new Set(arg('communes').split(',')) : null;
  const cibles = Object.entries(mairies)
    .map(([code, m]) => ({ code, nom: m[0][0].replace(/^Mairie( déléguée)? - /, ''), site: m.find((x) => x[1])?.[1] ?? '' }))
    .filter((c) => c.site && !COMMUNES[c.code] && !faites.has(c.code) && (!demandees || demandees.has(c.code)));
  console.log(`${dep} : ${Object.keys(mairies).length} communes, ${cibles.length} à visiter.`);
  await Promise.all(Array.from({ length: Number(arg('paralleles', '20')) }, async () => {
    for (let c = cibles.shift(); c; c = cibles.shift()) appendFileSync(sortie, JSON.stringify(await decouvrir(c.code, c.nom, c.site)) + '\n');
  }));
}
