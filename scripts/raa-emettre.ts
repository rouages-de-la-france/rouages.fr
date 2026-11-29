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
 * personne nommée est compté, sans objet.
 *
 * Lancé seul : `tsx scripts/raa-emettre.ts [--lire] [--departements 03]
 * [--annees 2026] [--plafond 2] [--limite 5]`.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';
import { nommeUnePersonne } from '../src/modele/civilites.ts';
import { communeDe, ecrireParDepartement } from './par-departement.ts';

const RACINE = join(fileURLToPath(new URL('.', import.meta.url)), '..');
export const DONNEES = join(RACINE, 'donnees', 'raa');

/** Les préfectures lues, et où elles publient leurs recueils par année. */
export const PREFECTURES: Record<string, { site: string; annee: (a: number) => string }> = {
  '03': {
    site: 'https://www.allier.gouv.fr',
    annee: (a) => `https://www.allier.gouv.fr/Publications/Recueil-des-actes-administratifs-arretes/Recueil-des-actes-administratifs-de-l-annee-${a}`,
  },
};

/** Les prix publiés par million de jetons (entrée, sortie, lecture de cache), en dollars. */
const PRIX: Record<string, [number, number, number]> = {
  'claude-opus-5-5': [4, 20, 0.2],
  'claude-sonnet-5-5': [2, 10, 0.1],
  'claude-haiku-5-5': [0.1, 0.5, 0.01],
};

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
    try {
      const r = await lire(url, { dispatcher: agent, headers: { 'user-agent': 'rouages.fr (collecte de données ouvertes)' } });
      if (r.ok) return new Uint8Array(await r.arrayBuffer());
      derniere = new Error(`${url} : ${r.status}`);
      if (r.status === 404) break;
    } catch (e) {
      derniere = e;
    }
    await new Promise((ok) => setTimeout(ok, 5000 * 3 ** i));
  }
  throw derniere;
}

export interface Fascicule {
  id: string;
  url: string;
}

/** Les fascicules d'une année, nominatifs écartés, du plus ancien au plus récent. */
export async function listerFascicules(dep: string, annee: number): Promise<Fascicule[]> {
  const p = PREFECTURES[dep];
  const html = new TextDecoder().decode(await lireSite(p.annee(annee)));
  const vus = new Map<string, Fascicule>();
  for (const m of html.matchAll(/href="(\/contenu\/telechargement\/[^"]+\.pdf)"/gi)) {
    const chemin = m[1];
    if (/nominatif/i.test(chemin)) continue;
    const fichier = decodeURIComponent(chemin.split('/').pop() ?? '');
    const num = /recueil-(\d{2}-\d{4}-\d{3})/i.exec(fichier);
    const id = num ? num[1] : `${dep}-${annee}-${fichier.replace(/\.pdf$/i, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').toLowerCase().slice(0, 60)}`;
    vus.set(id, { id, url: new URL(chemin.replace(/ /g, '%20'), p.site).href });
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
  premiere_page: z.number().int().describe('Le numéro de la page du fascicule où l’acte commence.'),
});
const Reponse = z.object({ actes: z.array(Acte) });

const CONSIGNE = `Tu lis un fascicule du recueil des actes administratifs d'une préfecture française.
Dresse la liste des actes qu'il contient (arrêtés, décisions, avis…), un par numéro d'acte de la forme 03-2026-11-27-00001.
Règles :
- recopie l'objet mot pour mot, sans le reformuler ni le résumer ; s'il est illisible, laisse-le vide ;
- ne cite une commune que si l'acte la vise expressément ; n'invente rien ;
- ne liste que les actes qui commencent dans les pages fournies.`;

export interface ActeLu {
  numero: string;
  service: string;
  nature: string;
  /** Vide pour un acte nominatif. */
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

/**
 * Un seul client pour toute la lecture. Avec la fédération d'identité, chaque
 * client échange le jeton OIDC de GitHub, qui ne sert qu'une fois : un client
 * par fascicule faisait refuser le deuxième (401, 29 novembre 2026). Le client
 * renouvelle ensuite son accès avec les jetons que le workflow redemande.
 */
let client: Anthropic | null = null;
async function clientApi(): Promise<Anthropic> {
  if (!client) {
    const { default: Client } = await import('@anthropic-ai/sdk');
    client = new Client();
  }
  return client;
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
  const client = await clientApi();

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
    const rep = await client.messages.parse({
      model: modele,
      max_tokens: 16000,
      system: CONSIGNE,
      messages: [{ role: 'user', content: blocs }],
      output_config: { format: zodOutputFormat(Reponse), effort: 'low' },
    });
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
    const nominatif = a.personne_nommee || nommeUnePersonne(objetLu) || nommeUnePersonne(e?.titre ?? '');
    const objet = nominatif ? '' : objetVerifie ? objetLu : (e?.titre ?? '').replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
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
      source: objetVerifie && !nominatif ? 'texte' : 'titre',
      date: /^\d{4}-\d{2}-\d{2}$/.test(a.date) && a.date.startsWith(numero.slice(3, 7)) ? a.date : numero.slice(3, 13),
      communes: rattachees,
      toutDepartement: a.tout_departement,
      nominatif,
      page: a.premiere_page,
    });
  }
  return { actes, ecartes };
}

/** Lit les fascicules nouveaux, jusqu'au plafond de dépense. */
export async function lire(deps: string[], annees: number[], plafond: number, limite: number, modele: string, dire: (m: string) => void): Promise<number> {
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
      const nouveaux = liste.filter((f) => !existsSync(join(dossier, `${f.id}.json`))).reverse();
      dire(`Recueils ${dep}, ${annee} : ${liste.length} fascicules non nominatifs, ${nouveaux.length} à lire.`);
      for (const f of nouveaux) {
        if (depense >= plafond || lus >= limite) {
          dire(`Recueils : arrêt au plafond (${depense.toFixed(2)} $ sur ${plafond} $, ${lus} fascicules).`);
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
        }
      }
    }
  }
  dire(`Recueils : ${lus} fascicules lus, ${depense.toFixed(2)} $.`);
  return depense;
}

/** Un acte sur la page de commune : numéro, date, nature, objet, service, fascicule, page, lu sur une page scannée (1/0), objet contrôlé dans le texte (1/0). */
export type ActeCommune = [string, string, string, string, string, string, number, 0 | 1, 0 | 1];

/** Les fichiers gardés, par commune ; les actes nominatifs comptés à part. */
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
        if (a.nominatif) continue;
        for (const [code, lu] of a.communes) {
          const c = communeDe(code);
          communes.set(c, [...(communes.get(c) ?? []), [a.numero, a.date, a.nature, a.objet, a.service, f.id, a.page, lu === 'image' ? 1 : 0, a.source === 'texte' ? 1 : 0]]);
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
  if (process.argv.includes('--lire')) {
    const deps = arg('departements', '03').split(',');
    const annees = arg('annees', String(new Date().getFullYear())).split(',').map(Number);
    await lire(deps, annees, Number(arg('plafond', '2')), Number(arg('limite', '1000')), process.env.RAA_MODELE || 'claude-opus-5-5', console.log);
  }
  emettreRaa(join(RACINE, 'public', 'territoires'), console.log);
}
