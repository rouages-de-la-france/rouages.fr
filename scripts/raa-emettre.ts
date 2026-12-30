/**
 * Les recueils des actes administratifs des préfectures : ce que l'État publie
 * sur chaque commune — un rassemblement interdit, l'usage de l'eau limité, une
 * installation autorisée, une enquête publique ouverte —, lu dans des
 * fascicules PDF qui n'ont pas d'index par commune. Justification et limites :
 * `docs/07-risques.md`, « Les recueils des actes administratifs des
 * préfectures ».
 *
 * **Deux temps.**
 *
 * 1. **La lecture** (`--lire`, payante, dans le workflow « Lecture des recueils
 *    d'actes ») : chaque fascicule nouveau est téléchargé, son texte lu page par
 *    page (pdf.js) ; les pages scannées — celles qui n'ont que l'en-tête du
 *    recueil — sont envoyées en PDF. Un modèle de langue (Claude, par l'API
 *    d'Anthropic) dresse la liste des actes. Le résultat, contrôlé, est gardé
 *    dans `donnees/raa/<département>/<fascicule>.json` avec le modèle et le
 *    coût : un fascicule n'est jamais relu, et la lecture s'arrête au plafond
 *    de dépense (`--plafond`, en dollars).
 * 2. **L'émission** (sans `--lire`, gratuite, dans l'ingestion) : les fichiers
 *    gardés donnent `public/territoires/dep/XX-raa.json`, par commune.
 *
 * **Rien n'est publié sur la seule lecture du modèle.** Le numéro de l'acte
 * doit figurer dans le texte du fascicule ; l'objet n'est repris que s'il y
 * figure mot pour mot, sinon c'est le titre que le recueil imprime en tête de
 * l'acte ; une commune n'est rattachée que si son nom est celui d'une commune
 * du département, et un rattachement lu sur une page scannée le dit. Les
 * fascicules « nominatifs » ne sont pas lus ; un acte qui porte sur une
 * personne nommée garde son objet, le nom retiré (« [nom retiré] »), ou n'en a
 * pas si un nom y resterait.
 *
 * Les serveurs des préfectures sont ménagés : trois secondes au moins entre deux
 * requêtes au même site, le `Retry-After` écouté, dix minutes de pause après un
 * téléchargement en échec.
 *
 * Lancé seul : `tsx scripts/raa-emettre.ts [--lire] [--departements 03]
 * [--annees 2026] [--plafond 2] [--limite 5]` ; `--renommer` reprend l'objet,
 * le nom retiré, des actes sur une personne lus avant le 29 novembre 2026.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';
import { anonymiser, nommeUnePersonne, nommeUnParticulier } from '../src/modele/civilites.ts';
import { appelerApi } from './client-anthropic.ts';
import { communeDe, ecrireParDepartement } from './par-departement.ts';

const RACINE = join(fileURLToPath(new URL('.', import.meta.url)), '..');
export const DONNEES = join(RACINE, 'donnees', 'raa');

/**
 * Les préfectures lues : la page d'entrée de leur recueil. Le site des
 * préfectures est le même logiciel partout, mais chacune range ses fascicules à
 * sa façon — une page par année, ou une page par fascicule —, et la découverte
 * (`listerFascicules`) s'en accommode. Ajouter une préfecture, c'est ajouter sa
 * page d'entrée ici, puis vérifier la liste qu'elle donne (`--lister`).
 *
 * Essayés le 29 novembre 2026 et laissés de côté, leur rangement n'étant pas
 * encore lu : le Puy-de-Dôme et le Loiret (aucun fascicule trouvé), l'Isère
 * (aucun), la Lozère (un), la Saône-et-Loire (six) ; l'Indre-et-Loire, dont la
 * découverte ramène aussi des PDF qui ne sont pas des recueils (accords,
 * accusés de réception). La Loire et l'Yonne : page des recueils non trouvée.
 */
export const PREFECTURES: Record<string, { site: string; entree: string }> = {
  '03': { site: 'https://www.allier.gouv.fr', entree: '/Publications/Recueil-des-actes-administratifs-arretes' },
  '15': { site: 'https://www.cantal.gouv.fr', entree: '/Publications/Recueil-des-Actes-Administratifs' },
  '18': { site: 'https://www.cher.gouv.fr', entree: '/raa-recueils-des-actes-administratifs' },
  '23': { site: 'https://www.creuse.gouv.fr', entree: '/Publications/Les-Recueils-des-actes-administratifs' },
  '43': { site: 'https://www.haute-loire.gouv.fr', entree: '/Publications/Recueils-des-actes-administratifs' },
  '58': { site: 'https://www.nievre.gouv.fr', entree: '/Publications/Recueil-des-actes-administratifs' },
  '01': { site: 'https://www.ain.gouv.fr', entree: '/Publications/Recueil-des-actes-administratifs-RAA' },
  '07': { site: 'https://www.ardeche.gouv.fr', entree: '/Publications/Recueil-des-actes-administratifs' },
  '12': { site: 'https://www.aveyron.gouv.fr', entree: '/Publications/Recueil-des-actes-administratifs' },
  '19': { site: 'https://www.correze.gouv.fr', entree: '/Publications/Recueil-des-actes-administratifs' },
  '21': { site: 'https://www.cote-dor.gouv.fr', entree: '/Publications/Recueils-des-Actes-Administratifs' },
  '26': { site: 'https://www.drome.gouv.fr', entree: '/Publications/Recueil-des-actes-administratifs-RAA' },
  '36': { site: 'https://www.indre.gouv.fr', entree: '/raa-recueils-des-actes-administratifs' },
  '69': { site: 'https://www.rhone.gouv.fr', entree: '/Publications/Recueil-des-actes-administratifs-du-Rhone-RAA' },
  '87': { site: 'https://www.haute-vienne.gouv.fr', entree: '/Publications/Recueil-des-actes-administratifs' },
};

/** Les prix publiés par million de jetons (entrée, sortie, lecture de cache), en dollars. */
const PRIX: Record<string, [number, number, number]> = {
  'claude-opus-5-5': [4, 20, 0.2],
  'claude-sonnet-5-5': [2, 10, 0.1],
  'claude-haiku-5-5': [0.1, 0.5, 0.01],
};

/**
 * Une page d'attente anti-robots, servie avec un code 200 : sans ce contrôle, elle passait pour une page sans
 * document (Henrichemont, le 29 décembre 2026). C'est une barrière technique : on ne la franchit pas, on la dit.
 */
export const controleAntiRobots = (octets: Uint8Array): boolean =>
  octets.length < 60_000 && /<title>\s*(One moment, please|Just a moment)/i.test(new TextDecoder().decode(octets));

/**
 * Lit une adresse du site de la préfecture, en HTTP/1.1, avec reprises
 * espacées. Le `fetch` de Node 26 parle HTTP/2, et le site de la préfecture de
 * l'Allier y a répondu depuis GitHub par `ENHANCE_YOUR_CALM` (29 novembre
 * 2026) ; en HTTP/1.1, il répond.
 */
export async function lireSite(url: string, essais = 5): Promise<Uint8Array> {
  const { Agent, fetch: lire } = await import('undici');
  const agent = new Agent({ allowH2: false });
  let derniere: unknown;
  for (let i = 0; i < essais; i++) {
    let attente = 5000 * 3 ** i;
    try {
      await tourDuSite(url);
      const r = await lire(url, { dispatcher: agent, headers: { 'user-agent': 'rouages.fr (collecte de données ouvertes)' } });
      if (r.ok) {
        const octets = new Uint8Array(await r.arrayBuffer());
        if (!controleAntiRobots(octets)) return octets;
        derniere = new Error(`${url} : page de contrôle anti-robots, servie à la place du contenu`);
        break;
      }
      derniere = new Error(`${url} : ${r.status}`);
      if (r.status === 404) break;
      // Un serveur qui demande d'attendre est écouté, un quart d'heure au plus.
      const apres = Number(r.headers.get('retry-after'));
      if ((r.status === 429 || r.status === 503) && Number.isFinite(apres) && apres > 0) attente = Math.min(apres * 1000, 15 * 60_000);
    } catch (e) {
      derniere = e;
    }
    await pause(attente);
  }
  throw derniere;
}

/**
 * Le respect des serveurs : trois secondes au moins entre deux requêtes au même
 * site, quel que soit l'appelant (découverte, téléchargement, robots.txt). La
 * lecture du 29 novembre 2026 a fini par trois téléchargements refusés de suite
 * sur le site de la préfecture de l'Allier.
 */
const ESPACEMENT = 3000;
const dernierAppel = new Map<string, number>();
async function tourDuSite(url: string): Promise<void> {
  const hote = new URL(url).host;
  const attente = (dernierAppel.get(hote) ?? 0) + ESPACEMENT - Date.now();
  if (attente > 0) await pause(attente);
  dernierAppel.set(hote, Date.now());
}

export interface Fascicule {
  id: string;
  url: string;
}

/** Les liens d'une page : adresse absolue et texte. */
function liens(html: string, base: string): { url: string; texte: string }[] {
  const l: { url: string; texte: string }[] = [];
  for (const m of html.matchAll(/<a\b[^>]*href="([^"#]+)"[^>]*>([\s\S]*?)<\/a>/gi)) {
    try {
      const url = new URL(m[1].replace(/&amp;/g, '&').replace(/ /g, '%20'), base).href;
      l.push({ url, texte: m[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() });
    } catch {
      // Une adresse mal formée n'est pas suivie.
    }
  }
  return l;
}

const pause = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

/**
 * Les fascicules d'une année, nominatifs écartés, du plus ancien au plus récent.
 * Depuis la page d'entrée : les pages de l'année (celles dont l'adresse ou le
 * titre la nomme, et leurs pages suivantes), puis les PDF qu'elles donnent ; une
 * page de l'année qui ne donne pas de PDF est suivie un niveau plus bas — une
 * préfecture fait une page par fascicule. Une seconde entre deux pages.
 */
export async function listerFascicules(dep: string, annee: number): Promise<Fascicule[]> {
  const p = PREFECTURES[dep];
  const racine = new URL(p.entree, p.site).href;
  const chemin = new URL(racine).pathname.replace(/\/$/, '');
  const lirePage = async (u: string) => {
    await pause(1000);
    return new TextDecoder().decode(await lireSite(u));
  };
  const sous = (u: string, sousChemin: string) => {
    const x = new URL(u);
    return x.origin === new URL(p.site).origin && x.pathname.startsWith(sousChemin) && !/\.pdf$/i.test(x.pathname);
  };
  const pdfs = new Map<string, string>();
  const ajouterPdf = (l: { url: string; texte: string }) => {
    if (/\.pdf$/i.test(new URL(l.url).pathname) && !/nominatif/i.test(l.url + ' ' + l.texte)) pdfs.set(l.url, l.texte);
  };
  const vues = new Set<string>();
  let injoignables = 0;
  const accueil = liens(await lirePage(racine), racine);
  let pagesAnnee = accueil.filter((l) => sous(l.url, chemin) && (l.url.includes(String(annee)) || l.texte.includes(String(annee)))).map((l) => l.url);
  if (!pagesAnnee.length) pagesAnnee = [racine];
  for (const l of accueil) if (l.url.includes(String(annee)) || l.texte.includes(String(annee))) ajouterPdf(l);
  const file = [...new Set(pagesAnnee)].map((u) => ({ u, profondeur: 0 }));
  while (file.length && vues.size < 1500) {
    const { u, profondeur } = file.shift()!;
    if (vues.has(u)) continue;
    vues.add(u);
    // Une page de la liste qui ne répond pas est passée, pas toute la liste : la
    // lecture suivante la reprendra. Seule la page d'entrée est indispensable.
    let ici: { url: string; texte: string }[];
    try {
      ici = liens(await lirePage(u), u);
    } catch {
      injoignables++;
      continue;
    }
    const avant = pdfs.size;
    for (const l of ici) ajouterPdf(l);
    const cheminIci = new URL(u).pathname.replace(/\/$/, '').replace(/\/\(offset\)\/\d+$/, '');
    // La pagination « /(offset)/10 … /(offset)/230 » : toutes les pages, du pas au maximum.
    const decalages = ici
      .map((l) => new RegExp(`^${cheminIci.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/\\(offset\\)/(\\d+)$`).exec(new URL(l.url).pathname))
      .filter((m): m is RegExpExecArray => !!m)
      .map((m) => Number(m[1]));
    if (decalages.length) {
      const pas = Math.min(...decalages);
      for (let n = pas; n <= Math.max(...decalages); n += pas) {
        const v = new URL(`${cheminIci}/(offset)/${n}`, p.site).href;
        if (!vues.has(v)) file.push({ u: v, profondeur });
      }
    }
    for (const l of ici) {
      if (vues.has(l.url) || !sous(l.url, chemin)) continue;
      // Les pages suivantes de la même liste, et, une fois, les pages filles.
      const suivante = new URL(l.url).pathname.replace(/\/$/, '') === cheminIci && /[?&](page|start|debut)=/i.test(l.url);
      const fille = profondeur === 0 && sous(l.url, cheminIci + '/') && pdfs.size === avant;
      if (suivante) file.push({ u: l.url, profondeur });
      else if (fille || (profondeur === 0 && sous(l.url, cheminIci + '/') && l.url.includes(String(annee)))) file.push({ u: l.url, profondeur: profondeur + 1 });
    }
  }
  // Aucun PDF et des pages qui n'ont pas répondu : c'est le site qui refuse, pas une année vide.
  // Le dire en erreur, sinon la lecture passe pour réussie (Aveyron, Côte-d'Or, Haute-Vienne,
  // Allier depuis GitHub, le 29 novembre 2026 : « 0 fascicules »).
  if (!pdfs.size && injoignables) throw new Error(`${injoignables} page(s) de la liste sans réponse, aucun fascicule trouvé`);
  const vus = new Map<string, Fascicule>();
  for (const url of pdfs.keys()) {
    const fichier = decodeURIComponent(new URL(url).pathname.split('/').pop() ?? '');
    const num = /recueil-(\d{2}-\d{4}-\d{3})/i.exec(fichier);
    const id = num ? num[1] : `${dep}-${annee}-${fichier.replace(/\.pdf$/i, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').toLowerCase().slice(0, 60)}`;
    if (!vus.has(id)) vus.set(id, { id, url });
  }
  return [...vus.values()].sort((a, b) => a.id.localeCompare(b.id));
}

/** Le texte de chaque page, dans l'ordre. */
export async function lirePages(octets: Uint8Array): Promise<string[]> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const doc = await pdfjs.getDocument({ data: octets.slice(), useSystemFonts: true, verbosity: 0 }).promise;
  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const t = await (await doc.getPage(i)).getTextContent();
    pages.push(t.items.map((x) => ('str' in x ? x.str + (x.hasEOL ? '\n' : '') : '')).join(''));
  }
  return pages;
}

/** L'en-tête qu'imprime le recueil sur chaque page d'un acte : « 03_Préf_… - 03-2026-11-27-00001 - Titre ». */
export const ENTETE = /^(\d{2}_[^\n]*?)\s+-\s+(\d{2}-\d{4}-\d{2}-\d{2}-\d{5})\s+-\s+([^\n]+?)\s*\d*\s*$/gm;

/** Une page scannée : passé l'en-tête, presque rien. */
export function pageScannee(texte: string): boolean {
  const reste = texte.replace(ENTETE, '').replace(/\s+/g, ' ').trim();
  return reste.length < 150;
}

/** « le mayet de montagne » → « mayet de montagne ». */
export const sansArticle = (s: string) => s.replace(/^(le|la|les|l) /, '');

/** Le service et le titre de chaque acte, d'après l'en-tête que le recueil imprime sur ses pages. */
export function entetesDe(texte: string): Map<string, { service: string; titre: string }> {
  const entetes = new Map<string, { service: string; titre: string }>();
  for (const m of texte.matchAll(ENTETE)) if (!entetes.has(m[2])) entetes.set(m[2], { service: m[1].replace(/^\d{2}_[^_]+_/, '').trim(), titre: m[3].trim() });
  return entetes;
}

/** Les pages scannées (numérotées à partir de 1), la couverture et le sommaire exceptés. */
export const pagesScannees = (pages: string[]) => pages.map((p, i) => (i >= 2 && pageScannee(p) ? i + 1 : 0)).filter(Boolean);

/** Pour comparer : minuscules, sans accents, la ponctuation et les tirets ramenés à une espace. */
export const plier = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[’']/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

export const Acte = z.object({
  numero: z.string().describe('Le numéro de l’acte tel qu’imprimé, par exemple 03-2026-11-27-00001.'),
  nature: z.enum(['arrêté', 'décision', 'avis', 'délibération', 'convention', 'autre']),
  objet: z
    .string()
    .describe('L’objet de l’acte, recopié mot pour mot depuis le document (« portant interdiction… », « relatif à… »), 300 caractères au plus ; vide si illisible.'),
  date: z.string().describe('La date de signature, AAAA-MM-JJ ; vide si elle n’est pas lisible.'),
  communes: z.array(z.string()).describe('Les communes du département que l’acte vise, écrites comme dans le document ; vide si aucune.'),
  tout_departement: z.boolean().describe('Vrai si l’acte vaut pour tout le département.'),
  personne_nommee: z
    .boolean()
    .describe('Vrai si l’acte porte sur une personne physique nommée : nomination, agrément, habilitation, autorisation individuelle, sanction.'),
  noms_cites: z
    .array(z.string())
    .describe('Les noms de personnes physiques que l’objet cite, recopiés tels qu’écrits (« Jean DUPONT ») ; vide s’il n’en cite pas. Pas les entreprises ni les organismes.'),
  premiere_page: z.number().int().describe('Le numéro de la page du fascicule où l’acte commence.'),
});
const Reponse = z.object({ actes: z.array(Acte) });

const CONSIGNE = `Tu lis un fascicule du recueil des actes administratifs d'une préfecture française.
Dresse la liste des actes qu'il contient (arrêtés, décisions, avis…), un par numéro d'acte de la forme 03-2026-11-27-00001.
Règles :
- recopie l'objet mot pour mot, sans le reformuler ni le résumer ; s'il est illisible, laisse-le vide ;
- ne cite une commune que si l'acte la vise expressément ; n'invente rien ;
- relève dans noms_cites chaque nom de personne physique que l'objet contient, tel qu'écrit : il sera retiré avant publication ;
- ne liste que les actes qui commencent dans les pages fournies.`;

export interface ActeLu {
  numero: string;
  service: string;
  nature: string;
  /** L'objet, les noms de personnes remplacés par « [nom retiré] » ; vide s'il n'a pas pu en être nettoyé. */
  objet: string;
  /** D'où vient l'objet : le texte du fascicule (contrôlé mot pour mot) ou le titre de l'en-tête. */
  source: 'texte' | 'titre';
  date: string;
  /** [code INSEE, lu dans le texte ou sur une page scannée]. */
  communes: [string, 'texte' | 'image'][];
  toutDepartement: boolean;
  nominatif: boolean;
  page: number;
}

export interface FasciculeLu {
  id: string;
  url: string;
  sha256: string;
  publie: string;
  lu: string;
  modele: string;
  cout: number;
  pages: number;
  scannees: number;
  actes: ActeLu[];
  /** Les actes que le modèle a donnés et que le contrôle a écartés : numéro, motif. */
  ecartes: [string, string][];
}

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

/** Les communes actuelles du département, par nom plié. */
function communesDu(dep: string): Map<string, string> {
  const chemin = createRequire(import.meta.url).resolve('@etalab/decoupage-administratif/data/communes.json');
  const toutes = JSON.parse(readFileSync(chemin, 'utf8')) as { code: string; nom: string; type: string; departement?: string }[];
  const m = new Map<string, string>();
  for (const c of toutes) {
    if (c.type !== 'commune-actuelle' || c.departement !== dep) continue;
    m.set(plier(c.nom), c.code);
    // Sans l'article, seulement s'il ne désigne pas une autre commune.
    const court = sansArticle(plier(c.nom));
    if (court !== plier(c.nom)) m.set(court, m.has(court) && m.get(court) !== c.code ? '' : c.code);
  }
  for (const [k, v] of m) if (!v) m.delete(k);
  return m;
}

/** Lit un fascicule avec le modèle et contrôle ce qu'il en dit. */
export async function lireFascicule(
  f: Fascicule,
  dep: string,
  modele: string,
  dire: (m: string) => void,
): Promise<FasciculeLu> {
  const { zodOutputFormat } = await import('@anthropic-ai/sdk/helpers/zod');
  const { PDFDocument } = await import('pdf-lib');
  const prix = PRIX[modele];
  if (!prix) throw new Error(`Modèle « ${modele} » sans prix connu : ajoutez-le à PRIX.`);

  const octets = await lireSite(f.url);
  const pages = await lirePages(octets);
  const texte = pages.join('\n');
  const publie = /PUBLI[ÉE]\s+LE\s+(\d{1,2})(?:ER)?\s+([A-ZÉÛa-zéû]+)\s+(\d{4})/i.exec(texte);
  const mois = publie ? MOIS.indexOf(publie[2].toLowerCase()) + 1 : 0;

  // Le service et le titre de chaque acte, d'après l'en-tête imprimé sur ses pages.
  const entetes = entetesDe(texte);
  const scannees = pagesScannees(pages);

  // Par tranches de 60 pages ; les pages scannées de la tranche, jointes en PDF (40 au plus).
  const source = await PDFDocument.load(octets, { ignoreEncryption: true });
  const lus: z.infer<typeof Acte>[] = [];
  let cout = 0;
  for (let debut = 1; debut <= pages.length; debut += 60) {
    const fin = Math.min(pages.length, debut + 59);
    const blocs: Anthropic.ContentBlockParam[] = [];
    const ici = scannees.filter((p) => p >= debut && p <= fin).slice(0, 40);
    if (ici.length) {
      const extrait = await PDFDocument.create();
      for (const pg of await extrait.copyPages(source, ici.map((p) => p - 1))) extrait.addPage(pg);
      blocs.push({ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: Buffer.from(await extrait.save()).toString('base64') } });
      blocs.push({ type: 'text', text: `Le PDF joint contient, dans l'ordre, les pages scannées ${ici.join(', ')} du fascicule.` });
    }
    blocs.push({
      type: 'text',
      text: `Texte des pages ${debut} à ${fin} du fascicule ${f.id} :\n\n` + pages.slice(debut - 1, fin).map((t, i) => `=== Page ${debut + i} ===\n${t}`).join('\n\n'),
    });
    const rep = await appelerApi((client) => client.messages.parse({
      model: modele,
      max_tokens: 16000,
      system: CONSIGNE,
      messages: [{ role: 'user', content: blocs }],
      output_config: { format: zodOutputFormat(Reponse), effort: 'low' },
    }), dire);
    const u = rep.usage;
    cout += ((u.input_tokens + (u.cache_creation_input_tokens ?? 0) * 1.25) * prix[0] + u.output_tokens * prix[1] + (u.cache_read_input_tokens ?? 0) * prix[2]) / 1e6;
    if (rep.stop_reason !== 'end_turn' || !rep.parsed_output) {
      throw new Error(`${f.id}, pages ${debut}-${fin} : réponse inutilisable (${rep.stop_reason}).`);
    }
    lus.push(...rep.parsed_output.actes.filter((a) => a.premiere_page >= debut && a.premiere_page <= fin));
  }

  const { actes, ecartes } = controler(lus, pages, scannees, entetes, communesDu(dep));
  dire(`  ${f.id} : ${pages.length} pages (${scannees.length} scannées), ${actes.length} actes, ${ecartes.length} écartés, ${cout.toFixed(3)} $.`);
  return {
    id: f.id,
    url: f.url,
    sha256: createHash('sha256').update(octets).digest('hex'),
    publie: publie && mois ? `${publie[3]}-${String(mois).padStart(2, '0')}-${publie[1].padStart(2, '0')}` : '',
    lu: new Date().toISOString().slice(0, 10),
    modele,
    cout: Math.round(cout * 10000) / 10000,
    pages: pages.length,
    scannees: scannees.length,
    actes,
    ecartes,
  };
}

/**
 * Le contrôle de ce que le modèle a lu : rien n'est gardé qui ne se retrouve
 * dans le fascicule. Exporté pour `scripts/verifier-recueils.ts`.
 */
export function controler(
  lus: z.infer<typeof Acte>[],
  pages: string[],
  scannees: number[],
  entetes: Map<string, { service: string; titre: string }>,
  communes: Map<string, string>,
): { actes: ActeLu[]; ecartes: [string, string][] } {
  const texte = pages.join('\n');
  const plie = plier(texte);
  const actes: ActeLu[] = [];
  const ecartes: [string, string][] = [];
  const vus = new Set<string>();
  for (const a of lus) {
    const numero = a.numero.trim();
    if (!/^\d{2}-\d{4}-\d{2}-\d{2}-\d{5}$/.test(numero)) {
      ecartes.push([numero, 'numéro de forme inconnue']);
      continue;
    }
    if (!texte.includes(numero)) {
      ecartes.push([numero, 'numéro absent du texte']);
      continue;
    }
    if (vus.has(numero)) continue;
    vus.add(numero);
    const e = entetes.get(numero);
    // Le texte de l'acte : de sa première page à la première page de l'acte suivant.
    const pagesActe = pages.filter((p) => p.includes(numero)).join('\n');
    const scanne = pages.some((p, i) => p.includes(numero) && scannees.includes(i + 1));
    const objetLu = a.objet.replace(/\s+/g, ' ').trim().slice(0, 300);
    const objetVerifie = objetLu.length >= 12 && plie.includes(plier(objetLu));
    const nominatif = a.personne_nommee || a.noms_cites.length > 0 || nommeUnePersonne(objetLu) || nommeUnePersonne(e?.titre ?? '');
    // Un acte qui porte sur une personne garde son objet, le nom retiré ; s'il en reste un, l'objet part.
    const brut = objetVerifie ? objetLu : (e?.titre ?? '').replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
    const nettoye = nominatif ? anonymiser(brut, a.noms_cites) : brut;
    const objet = nominatif && nommeUnParticulier(nettoye) ? '' : nettoye;
    if (nominatif && !objet && brut) ecartes.push([numero, 'objet nominatif dont le nom n’a pas pu être retiré']);
    const rattachees: [string, 'texte' | 'image'][] = [];
    const plieActe = ` ${plier(pagesActe)} `;
    for (const nom of a.communes) {
      const code = communes.get(plier(nom)) ?? communes.get(sansArticle(plier(nom)));
      if (!code) continue;
      // « du Mayet-de-Montagne » : le texte contracte souvent l'article du nom.
      const lu = plieActe.includes(` ${sansArticle(plier(nom))} `) ? 'texte' : scanne ? 'image' : null;
      if (lu && !rattachees.some(([c]) => c === code)) rattachees.push([code, lu]);
    }
    actes.push({
      numero,
      service: e?.service ?? '',
      nature: a.nature,
      objet,
      source: objetVerifie ? 'texte' : 'titre',
      date: /^\d{4}-\d{2}-\d{2}$/.test(a.date) && a.date.startsWith(numero.slice(3, 7)) ? a.date : numero.slice(3, 13),
      communes: rattachees,
      toutDepartement: a.tout_departement,
      nominatif,
      page: a.premiere_page,
    });
  }
  return { actes, ecartes };
}

const PAUSE_APRES_ECHEC = 10 * 60_000;

/**
 * Le temps donné à la lecture (`LECTURE_MINUTES`, posé par le workflow) : passé
 * ce délai, aucun fascicule nouveau n'est commencé, et le job a le temps de
 * pousser ce qu'il a lu avant la limite de GitHub. Sans lui, un job coupé à sa
 * limite perdait toute sa lecture, déjà payée.
 */
export const FIN_LECTURE = Date.now() + (Number(process.env.LECTURE_MINUTES) || Infinity) * 60_000;

/** Lit les fascicules nouveaux, jusqu'au plafond de dépense. */
export async function lire(
  deps: string[],
  annees: number[],
  plafond: number,
  limite: number,
  modele: string,
  dire: (m: string) => void,
  /** Les fascicules déjà lus ailleurs — dans une PR de lecture pas encore fusionnée — : « 03/03-2026-230 ». */
  deja: Set<string> = new Set(),
): Promise<number> {
  let depense = 0;
  let lus = 0;
  let echecs = 0;
  for (const dep of deps) {
    if (!PREFECTURES[dep]) {
      dire(`Recueils : la préfecture ${dep} n'est pas encore décrite dans PREFECTURES.`);
      continue;
    }
    const dossier = join(DONNEES, dep);
    mkdirSync(dossier, { recursive: true });
    for (const annee of annees) {
      let liste: Fascicule[];
      try {
        liste = await listerFascicules(dep, annee);
      } catch (e) {
        dire(`Recueils ${dep}, ${annee} : la liste des fascicules ne se lit pas (${(e as Error).message}).`);
        process.exitCode = 1;
        continue;
      }
      const nouveaux = liste.filter((f) => !existsSync(join(dossier, `${f.id}.json`)) && !deja.has(`${dep}/${f.id}`)).reverse();
      dire(`Recueils ${dep}, ${annee} : ${liste.length} fascicules non nominatifs, ${nouveaux.length} à lire.`);
      for (const f of nouveaux) {
        if (depense >= plafond || lus >= limite) {
          dire(`Recueils : arrêt au plafond (${depense.toFixed(2)} $ sur ${plafond} $, ${lus} fascicules).`);
          return depense;
        }
        if (Date.now() > FIN_LECTURE) {
          dire(`Recueils : temps de lecture écoulé (${lus} fascicules, ${depense.toFixed(2)} $) ; la suite au prochain lancement.`);
          return depense;
        }
        try {
          const r = await lireFascicule(f, dep, modele, dire);
          writeFileSync(join(dossier, `${f.id}.json`), JSON.stringify(r, null, 1) + '\n');
          depense += r.cout;
          lus++;
          echecs = 0;
        } catch (e) {
          const m = (e as Error).message;
          dire(`  ${f.id} : ${m}`);
          // Une clé refusée ou trois échecs de suite : inutile de continuer.
          if (/401|403|authentication|permission/i.test(m) || ++echecs >= 3) {
            dire('Recueils : lecture interrompue.');
            // Un accès refusé ou des échecs en série ne sont pas « rien de nouveau » : le workflow doit échouer.
            process.exitCode = 1;
            return depense;
          }
          // Un échec laisse le serveur se reposer dix minutes avant le fascicule suivant.
          dire(`  pause de ${PAUSE_APRES_ECHEC / 60_000} minutes avant le fascicule suivant.`);
          await pause(PAUSE_APRES_ECHEC);
        }
      }
    }
  }
  dire(`Recueils : ${lus} fascicules lus, ${depense.toFixed(2)} $.`);
  return depense;
}

const ObjetNominatif = z.object({
  actes: z.array(
    z.object({
      numero: z.string(),
      objet: z.string().describe('L’objet de l’acte, recopié mot pour mot (« portant agrément de… »), 300 caractères au plus.'),
      noms_cites: z.array(z.string()).describe('Les noms de personnes physiques que l’objet cite, tels qu’écrits.'),
    }),
  ),
});

/**
 * Les actes sur une personne lus avant le 29 novembre 2026 ont été gardés sans
 * objet. Le mainteneur a décidé ce jour-là de les montrer, le nom retiré : on
 * ne renvoie au modèle que les pages de ces actes (trois au plus chacun), qui
 * en recopie l'objet et relève les noms ; le contrôle est celui de la lecture.
 */
export async function renommer(modele: string, plafond: number, dire: (m: string) => void): Promise<number> {
  const { zodOutputFormat } = await import('@anthropic-ai/sdk/helpers/zod');
  const { PDFDocument } = await import('pdf-lib');
  const prix = PRIX[modele];
  if (!prix) throw new Error(`Modèle « ${modele} » sans prix connu : ajoutez-le à PRIX.`);
  let depense = 0;
  let repris = 0;
  for (const dep of existsSync(DONNEES) ? readdirSync(DONNEES) : []) {
    for (const nom of readdirSync(join(DONNEES, dep)).filter((x) => x.endsWith('.json')).sort()) {
      const chemin = join(DONNEES, dep, nom);
      const f = JSON.parse(readFileSync(chemin, 'utf8')) as FasciculeLu;
      const vides = f.actes.filter((a) => a.nominatif && !a.objet);
      if (!vides.length) continue;
      if (depense >= plafond) {
        dire(`Renommage : arrêt au plafond (${depense.toFixed(2)} $).`);
        return depense;
      }
      try {
        const octets = await lireSite(f.url);
        const pages = await lirePages(octets);
        const debuts = [...new Set(f.actes.map((a) => a.page))].sort((a, b) => a - b);
        const voulues = new Set<number>();
        for (const a of vides) {
          const suivant = debuts.find((p) => p > a.page) ?? pages.length + 1;
          for (let p = a.page; p < Math.min(suivant, a.page + 3); p++) if (p >= 1 && p <= pages.length) voulues.add(p);
        }
        const liste = [...voulues].sort((a, b) => a - b);
        const extrait = await PDFDocument.create();
        const source = await PDFDocument.load(octets, { ignoreEncryption: true });
        for (const pg of await extrait.copyPages(source, liste.map((p) => p - 1))) extrait.addPage(pg);
        const donnees = Buffer.from(await extrait.save()).toString('base64');
        const rep = await appelerApi((client) => client.messages.parse({
          model: modele,
          max_tokens: 8000,
          system: CONSIGNE,
          messages: [{ role: 'user', content: [
            { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: donnees } },
            { type: 'text', text: `Ce PDF contient les pages ${liste.join(', ')} du fascicule ${f.id}. Pour chacun de ces actes — ${vides.map((a) => a.numero).join(', ')} —, recopie l'objet mot pour mot et relève les noms de personnes qu'il cite.` },
          ] }],
          output_config: { format: zodOutputFormat(ObjetNominatif), effort: 'low' },
        }), dire);
        const u = rep.usage;
        const cout = ((u.input_tokens + (u.cache_creation_input_tokens ?? 0) * 1.25) * prix[0] + u.output_tokens * prix[1]) / 1e6;
        depense += cout;
        const plie = plier(pages.join('\n'));
        const entetes = entetesDe(pages.join('\n'));
        let ici = 0;
        for (const a of vides) {
          const lu = rep.parsed_output?.actes.find((x) => x.numero.trim() === a.numero);
          const objetLu = (lu?.objet ?? '').replace(/\s+/g, ' ').trim().slice(0, 300);
          const verifie = objetLu.length >= 12 && plie.includes(plier(objetLu));
          const brut = verifie ? objetLu : (entetes.get(a.numero)?.titre ?? '').replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
          const nettoye = anonymiser(brut, lu?.noms_cites ?? []);
          if (!brut || nommeUnParticulier(nettoye)) continue;
          a.objet = nettoye;
          a.source = verifie ? 'texte' : 'titre';
          ici++;
        }
        f.cout = Math.round((f.cout + cout) * 10000) / 10000;
        writeFileSync(chemin, JSON.stringify(f, null, 1) + '\n');
        repris += ici;
        dire(`  ${f.id} : ${ici} objets repris sur ${vides.length}, ${liste.length} pages, ${cout.toFixed(3)} $.`);
      } catch (e) {
        dire(`  ${f.id} : ${(e as Error).message}`);
        if (/401|403|authentication|permission/i.test((e as Error).message)) {
          process.exitCode = 1;
          return depense;
        }
      }
    }
  }
  dire(`Renommage : ${repris} objets repris, ${depense.toFixed(2)} $.`);
  return depense;
}

/**
 * L'essai d'un autre modèle : il relit des fascicules déjà lus (par le modèle de
 * référence) et garde sa lecture à part, dans `donnees/raa-essai/<modèle>/`,
 * pour la comparer. Rien de ce qu'il lit n'est publié.
 */
export async function essayer(modele: string, plafond: number, limite: number, dire: (m: string) => void): Promise<number> {
  let depense = 0;
  let lus = 0;
  for (const dep of existsSync(DONNEES) ? readdirSync(DONNEES) : []) {
    const dossier = join(DONNEES, '..', 'raa-essai', modele, dep);
    mkdirSync(dossier, { recursive: true });
    for (const nom of readdirSync(join(DONNEES, dep)).filter((x) => x.endsWith('.json')).sort()) {
      if (existsSync(join(dossier, nom))) continue;
      if (depense >= plafond || lus >= limite) return depense;
      const ref = JSON.parse(readFileSync(join(DONNEES, dep, nom), 'utf8')) as FasciculeLu;
      if (ref.modele === modele) continue;
      try {
        const r = await lireFascicule({ id: ref.id, url: ref.url }, dep, modele, dire);
        writeFileSync(join(dossier, nom), JSON.stringify(r, null, 1) + '\n');
        depense += r.cout;
        lus++;
      } catch (e) {
        dire(`  ${ref.id} : ${(e as Error).message}`);
        if (/401|403|authentication|permission/i.test((e as Error).message)) {
          process.exitCode = 1;
          return depense;
        }
      }
    }
  }
  dire(`Essai ${modele} : ${lus} fascicules relus, ${depense.toFixed(2)} $.`);
  return depense;
}

/**
 * La comparaison d'un essai à la lecture de référence, fascicule par fascicule :
 * les actes retrouvés, les communes retrouvées et ajoutées, les objets
 * identiques, et le coût. En Markdown, pour la PR.
 */
export function comparer(modele: string): string {
  const base = join(DONNEES, '..', 'raa-essai', modele);
  if (!existsSync(base)) return `Aucun essai de ${modele}.`;
  let [actesRef, actesTrouves, communesRef, communesTrouvees, communesEnPlus, objetsRef, objetsEgaux, coutRef, coutEssai, n] = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  const lignes: string[] = [];
  for (const dep of readdirSync(base)) {
    for (const nom of readdirSync(join(base, dep)).filter((x) => x.endsWith('.json')).sort()) {
      const ref = JSON.parse(readFileSync(join(DONNEES, dep, nom), 'utf8')) as FasciculeLu;
      const e = JSON.parse(readFileSync(join(base, dep, nom), 'utf8')) as FasciculeLu;
      const parNum = new Map(e.actes.map((a) => [a.numero, a]));
      let trouves = 0;
      for (const a of ref.actes) {
        const b = parNum.get(a.numero);
        actesRef++;
        if (!b) continue;
        trouves++;
        actesTrouves++;
        const cr = new Set(a.communes.map(([c]) => c));
        const ce = new Set(b.communes.map(([c]) => c));
        communesRef += cr.size;
        communesTrouvees += [...cr].filter((c) => ce.has(c)).length;
        communesEnPlus += [...ce].filter((c) => !cr.has(c)).length;
        if (a.objet && !a.nominatif) {
          objetsRef++;
          if (plier(a.objet) === plier(b.objet)) objetsEgaux++;
        }
      }
      coutRef += ref.cout;
      coutEssai += e.cout;
      n++;
      lignes.push(`| ${ref.id} | ${ref.pages} (${ref.scannees}) | ${trouves}/${ref.actes.length} | ${ref.cout.toFixed(3)} $ | ${e.cout.toFixed(3)} $ |`);
    }
  }
  const pc = (a: number, b: number) => (b ? `${Math.round((100 * a) / b)} %` : '—');
  return [
    `## ${modele} contre la lecture de référence, sur ${n} fascicules`,
    '',
    `- actes retrouvés : ${actesTrouves} sur ${actesRef} (${pc(actesTrouves, actesRef)})`,
    `- communes retrouvées : ${communesTrouvees} sur ${communesRef} (${pc(communesTrouvees, communesRef)}) ; communes en plus : ${communesEnPlus}`,
    `- objets identiques : ${objetsEgaux} sur ${objetsRef} (${pc(objetsEgaux, objetsRef)})`,
    `- coût : ${coutEssai.toFixed(2)} $, contre ${coutRef.toFixed(2)} $ pour la référence`,
    '',
    '| Fascicule | Pages (scannées) | Actes retrouvés | Référence | Essai |',
    '|---|---|---|---|---|',
    ...lignes,
  ].join('\n');
}

/**
 * Un acte sur la page de commune : numéro, date, nature, objet, service,
 * fascicule, page, lu sur une page scannée (1/0), objet contrôlé dans le texte
 * (1/0), acte qui porte sur une personne, son nom retiré (1/0).
 */
export type ActeCommune = [string, string, string, string, string, string, number, 0 | 1, 0 | 1, 0 | 1];

/** Les fichiers gardés, par commune ; un acte qui porte sur une personne y figure, son nom retiré. */
export function emettreRaa(sortie: string, dire: (m: string) => void): number {
  if (!existsSync(DONNEES)) return 0;
  const communes = new Map<string, ActeCommune[]>();
  const fascicules = new Map<string, { url: string; publie: string }>();
  let n = 0;
  for (const dep of readdirSync(DONNEES)) {
    for (const nom of readdirSync(join(DONNEES, dep)).filter((x) => x.endsWith('.json'))) {
      const f = JSON.parse(readFileSync(join(DONNEES, dep, nom), 'utf8')) as FasciculeLu;
      fascicules.set(f.id, { url: f.url, publie: f.publie });
      for (const a of f.actes) {
        // Une dernière garde : un objet où resterait un nom n'est pas publié.
        const objet = nommeUnParticulier(a.objet) ? '' : a.objet;
        // Un acte sur une personne sans objet nettoyé n'apprend rien au lecteur : il attend son renommage.
        if (a.nominatif && !objet) continue;
        for (const [code, lu] of a.communes) {
          const c = communeDe(code);
          communes.set(c, [
            ...(communes.get(c) ?? []),
            [a.numero, a.date, a.nature, objet, a.service, f.id, a.page, lu === 'image' ? 1 : 0, a.source === 'texte' ? 1 : 0, a.nominatif ? 1 : 0],
          ]);
          n++;
        }
      }
    }
  }
  for (const l of communes.values()) l.sort((a, b) => b[1].localeCompare(a[1]) || b[0].localeCompare(a[0]));
  const ecrits = ecrireParDepartement(sortie, 'raa', communes, (dep) => ({
    maj: new Date().toISOString().slice(0, 10),
    fascicules: Object.fromEntries([...fascicules].filter(([id]) => id.startsWith(`${dep}-`)).map(([id, v]) => [id, [v.url, v.publie]])),
  }));
  dire(`Recueils : ${n} rattachements d’actes à ${communes.size} communes, ${ecrits} départements écrits.`);
  return ecrits;
}

// Lancé seul.
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const arg = (n: string, d: string) => {
    const i = process.argv.indexOf(`--${n}`);
    return i > 0 ? process.argv[i + 1] : d;
  };
  if (process.argv.includes('--lister')) {
    // Pour ajouter une préfecture : ce que la découverte trouve, sans rien lire ni payer.
    for (const dep of arg('departements', '03').split(',')) {
      for (const annee of arg('annees', String(new Date().getFullYear())).split(',').map(Number)) {
        const l = await listerFascicules(dep, annee);
        console.log(`${dep} ${annee} : ${l.length} fascicules non nominatifs`);
        for (const f of [...l.slice(0, 3), ...l.slice(-2)]) console.log(`  ${f.id}  ${f.url}`);
      }
    }
    process.exit(0);
  }
  const modele = arg('modele', '') || process.env.RAA_MODELE || 'claude-opus-5-5';
  if (process.argv.includes('--renommer')) {
    await renommer(modele, Number(arg('plafond', '2')), console.log);
    emettreRaa(join(RACINE, 'public', 'territoires'), console.log);
    process.exit();
  }
  if (process.argv.includes('--essai')) {
    await essayer(modele, Number(arg('plafond', '2')), Number(arg('limite', '1000')), console.log);
    console.log('\n' + comparer(modele));
    process.exit();
  }
  if (process.argv.includes('--lire')) {
    const deps = arg('departements', '03').split(',');
    const annees = arg('annees', String(new Date().getFullYear())).split(',').map(Number);
    // « --deja fichier » : les fascicules lus dans une PR de lecture pas encore fusionnée, un par ligne.
    const fichierDeja = arg('deja', '');
    const deja = new Set(
      fichierDeja && existsSync(fichierDeja)
        ? readFileSync(fichierDeja, 'utf8')
            .split('\n')
            .map((l) => l.trim().replace(/^donnees\/raa\//, '').replace(/\.json$/, ''))
            .filter(Boolean)
        : [],
    );
    await lire(deps, annees, Number(arg('plafond', '2')), Number(arg('limite', '1000')), modele, console.log, deja);
  }
  emettreRaa(join(RACINE, 'public', 'territoires'), console.log);
}
