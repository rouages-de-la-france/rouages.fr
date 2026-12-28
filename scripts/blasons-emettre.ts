/**
 * Les blasons des communes, des départements et des régions, en petites images
 * servies par le site (`docs/07-risques.md`, section 14).
 *
 * Ceux des communes viennent des « Logos et blasons des communes » de l'ANCT
 * (data.gouv.fr), qui les a repris de Wikimedia Commons avec leur licence, leur
 * auteur et leur page. Le jeu met le blason du département, de la région ou
 * d'une ancienne province à la place de celui des communes qui n'en ont pas :
 * un blason n'est retenu que si Wikidata donne le même fichier à la même
 * commune, et s'il n'est pas partagé — sauf à porter le nom de la commune. Les
 * logos ne sont pas repris : leur licence n'est pas donnée.
 *
 * Ceux des départements et des régions sont ceux de Wikidata ; l'image vient du
 * jeu de l'ANCT quand il l'a, sinon de Wikimedia Commons.
 *
 * Une licence qui demande de citer l'auteur l'exige : quand le jeu ne le donne
 * pas, il est lu sur la page de Commons, et un blason qui reste sans auteur n'est
 * pas publié. La même page donne souvent le blasonnement, la description
 * héraldique, repris tel quel. Une image déjà là et inchangée n'est pas téléchargée de nouveau.
 *
 * Lancé seul — `tsx scripts/blasons-emettre.ts` —, il réécrit
 * `public/territoires/blasons/`, `blasons.json` et `dep/XX-blasons.json`.
 */
import { createReadStream, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import type { BlasonBrut } from '../src/modele/blasons.ts';
import { communeDe, departementDe, ecrireParDepartement, lignesCsv, reportsDuDecoupage, telechargerSiAbsent } from './par-departement.ts';
import { indisponible } from './echecs.ts';
import { retraits } from './retraits.ts';

export const FICHIER = 'https://annuaire-des-collectivites-production-storage.s3.fr-par.scw.cloud/logos-blasons-communes.csv';
const SPARQL = 'https://query.wikidata.org/sparql';
const COMMONS = 'https://commons.wikimedia.org/w/api.php';
/** Wikimedia demande un nom et une adresse à qui l'interroge par programme. */
const AGENT = process.env.ROUAGES_AGENT ?? 'Rouages.fr (blasons ; https://rouages.fr)';
/** Deux fois la hauteur affichée, pour les écrans à haute définition. */
const HAUTEUR = 80;

/** Ce que Wikidata n'a pas et que le jeu de l'ANCT donne. */
const COMPLEMENTS: Record<string, string> = { 'dep-64': 'Blason département fr Pyrénées-Atlantiques.svg' };

interface Ligne {
  id: string;
  code: string;
  nom: string;
  url: string;
  licence: string;
  licenceUrl: string;
  auteur: string;
  fichier: string;
  restrictions: string;
}
export type Choix = Pick<Ligne, 'id' | 'url' | 'licence' | 'licenceUrl' | 'auteur' | 'fichier'> & { blasonnement?: string };
export interface Blasons {
  maj: string;
  communes: Map<string, BlasonBrut>;
  echelons: Map<string, BlasonBrut>;
}

/** Le nom du fichier Commons d'une adresse de page ou de `Special:FilePath`. */
const fichierDe = (url: string) => decodeURIComponent(url.split(/File:|Special:FilePath\//)[1] ?? '').replace(/_/g, ' ').trim();
const plier = (s: string) => s.toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, ' ').trim();
const sansBalises = (s: string) => s.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#0?39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const pause = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

/** Une licence qui permet la réutilisation ; et si elle demande de citer l'auteur. */
export const reutilisable = (l: string) => /^(CC BY(-SA)? [\d.]+( \w+)?|CC0|Public domain|FAL|GFDL [\d.]+|Copyrighted free use)$/.test(l);
const sansAttribution = (l: string) => /^(CC0|Public domain|Copyrighted free use)$/.test(l);

/** Le blason de chaque commune, parmi les lignes du jeu et d'après Wikidata (code INSEE -> fichiers). */
export function choisir(lignes: Ligne[], wikidata: Map<string, Set<string>>, actuelles: Set<string>): Map<string, Ligne> {
  const communesDe = new Map<string, Set<string>>();
  for (const l of lignes) communesDe.set(l.fichier, (communesDe.get(l.fichier) ?? new Set()).add(communeDe(l.code)));
  const choix = new Map<string, Ligne>();
  for (const l of lignes) {
    if (!actuelles.has(l.code) || choix.has(l.code) || !wikidata.get(l.code)?.has(l.fichier)) continue;
    if (/d[ée]partement|r[ée]gion/i.test(l.fichier) || !reutilisable(l.licence) || !/^(insignia)?$/.test(l.restrictions)) continue;
    if (communesDe.get(l.fichier)!.size > 1 && !plier(l.fichier).includes(plier(l.nom))) continue;
    choix.set(l.code, l);
  }
  return choix;
}

async function wikidata(requete: string): Promise<Map<string, Set<string>>> {
  const r = await fetch(`${SPARQL}?query=${encodeURIComponent(requete)}`, {
    headers: { Accept: 'application/sparql-results+json', 'User-Agent': AGENT },
    signal: AbortSignal.timeout(120_000),
  });
  if (!r.ok) throw new Error(`Wikidata : ${r.status}`);
  const m = new Map<string, Set<string>>();
  for (const x of ((await r.json()) as { results: { bindings: { c: { value: string }; b: { value: string } }[] } }).results.bindings) {
    m.set(x.c.value, (m.get(x.c.value) ?? new Set()).add(fichierDe(x.b.value)));
  }
  return m;
}

/** Ce qu'une page de Commons dit d'un blason. */
export interface Commons {
  licence: string;
  licenceUrl: string;
  auteur: string;
  vignette: string;
  blasonnement: string;
}

/** Un champ d'un modèle de wikitexte (`|artist = …`), jusqu'au champ suivant ou à la fin du modèle. */
function champ(wikitexte: string, nom: string): string {
  const m = new RegExp(`\\|\\s*${nom}\\s*=`, 'i').exec(wikitexte);
  if (!m) return '';
  let profondeur = 0;
  let i = m.index + m[0].length;
  const debut = i;
  for (; i < wikitexte.length; i++) {
    const deux = wikitexte.slice(i, i + 2);
    if (deux === '{{' || deux === '[[') (profondeur++, i++);
    else if (deux === '}}' || deux === ']]') {
      if (profondeur === 0) break;
      (profondeur--, i++);
    } else if (wikitexte[i] === '|' && profondeur === 0) break;
  }
  return wikitexte.slice(debut, i).trim();
}

/** Le texte d'un champ, sans liens, sans mise en forme ; vide s'il y reste un modèle qu'on ne sait pas lire. */
function texteWiki(t: string): string {
  const s = sansBalises(
    t
      .replace(/<!--[\s\S]*?-->|<ref[^>]*\/>|<ref[\s\S]*?<\/ref>/g, '')
      .replace(/\[\[(?:[^\]|]*\|)?([^\]|]*)\]\]/g, '$1')
      .replace(/\[https?:\S+\s+([^\]]+)\]/g, '$1')
      .replace(/'{2,}/g, '')
      .replace(/&nbsp;/g, ' '),
  );
  return /[{}[\]|]|https?:/.test(s) ? '' : s;
}

/** Un nom, tiré de ce que Commons écrit à la place de l'auteur ; vide si on n'y reconnaît pas de nom. */
export function nomDAuteur(t: string): string {
  const s = t.replace(/[\u200e\u200f]/g, '').trim();
  const dit = /^No machine-readable author provided\. (.+?) assumed/.exec(s) ?? /This illustration was made by (.+?) \. /.exec(s);
  const a = (dit ? dit[1] : s)
    .replace(/~commonswiki$/, '')
    .replace(/^(?:The )?original uploader was /i, '')
    .replace(/ at (?:\w+ Wikipedia|\w+\.wikipedia) ?\.?$/i, '')
    .replace(/(?:\b[a-z]{2}:)?\bUser:/gi, '')
    .replace(/\s+,/g, ',')
    .trim();
  return a.length <= 60 && !/^(unknown|inconnu|anonym|own work|self|travail personnel|this (vector|svg|image|file)|\?|-+$)|[{}[\]|]/i.test(a) ? a : '';
}

/** L'auteur du dessin, d'après `artist` ou `author` : `{{U|Nom}}`, `[[User:Nom|…]]` ou un texte. */
export function auteurDe(wikitexte: string): string {
  for (const nom of ['artist', 'author']) {
    const brut = champ(wikitexte, nom);
    const u = /\{\{\s*(?:u[a-z]{0,2}|user|utilisateur)\s*\|\s*(?:1=)?([^|}]+)/i.exec(brut) ?? /\[\[\s*:?(?:[a-z]{2,3}:)?(?:user|utilisateur|benutzer)\s*:\s*([^|\]/]+)/i.exec(brut);
    const a = nomDAuteur(u ? u[1] : texteWiki(brut));
    if (a) return a;
  }
  return '';
}

/** Le blasonnement en français : `|blazon = {{fr|1=''D'azur…''}}`. */
export function blasonnementDe(wikitexte: string): string {
  const brut = champ(wikitexte, 'blazon');
  const fr = /\{\{\s*fr\s*\|/i.exec(brut);
  let t = brut;
  if (fr) {
    // Le modèle de langue, jusqu'à sa propre fin.
    let profondeur = 1;
    let i = fr.index + fr[0].length;
    const debut = i;
    for (; i < brut.length && profondeur > 0; i++) {
      if (brut.startsWith('{{', i)) (profondeur++, i++);
      else if (brut.startsWith('}}', i)) (profondeur--, i++);
    }
    t = brut.slice(debut, i - 2).replace(/^\s*1\s*=/, '');
  } else {
    // Rangé par erreur sous une autre langue : gardé si le texte est bien du français.
    const autre = /^\s*\{\{\s*[a-z]{2}\s*\|(?:\s*1\s*=)?([\s\S]*)\}\}\s*$/.exec(brut);
    if (autre) t = /\b(gueules|azur|d['’]or)\b/i.test(autre[1]) ? autre[1] : '';
  }
  // Les ordinaux et les annotations du modèle : {{1er}}, {{2e}}, {{refnec}}.
  t = t.replace(/\{\{\s*(\d+(?:er|re|e|d|de|nd))\s*\}\}/gi, '$1').replace(/\{\{\s*(refnec|référence nécessaire)[^{}]*\}\}/gi, '').replace(/\*/g, '');
  const s = texteWiki(t).replace(/^[«"“:\s]+|[»"”\s]+$/g, '').replace(/\s+([,.])/g, '$1');
  // Sans un émail nommé en français, ce n'est pas un blasonnement.
  if (/pas de blasonnement/i.test(s)) return '';
  return s.length >= 8 && s.length <= 700 && /\b(or|argent|azur|gueules|sable|sinople|pourpre|hermines?|vair)\b/i.test(s) ? s[0].toUpperCase() + s.slice(1) : '';
}

/**
 * Les pages de Commons, par cinquante. Ce qui est lu est gardé dans le cache.
 * S'arrête quand Commons demande trop d'attente : le reste viendra à l'ingestion suivante.
 */
async function lireCommons(noms: string[], cache: string, dire: (m: string) => void): Promise<Map<string, Commons>> {
  type Brut = { licence: string; licenceUrl: string; auteur: string; vignette: string; wikitexte: string };
  const fichierCache = join(cache, 'blasons-commons.json');
  const bruts = new Map<string, Brut>(existsSync(fichierCache) ? Object.entries(JSON.parse(readFileSync(fichierCache, 'utf8')) as Record<string, Brut>) : []);
  const absents = noms.filter((n) => !bruts.has(n));
  let refus = 0;
  for (let i = 0; i < absents.length; ) {
    const corps = new URLSearchParams({
      action: 'query', format: 'json', prop: 'imageinfo|revisions', iiprop: 'url|extmetadata', iiurlheight: '160', iiurlwidth: '320',
      rvprop: 'content', rvslots: 'main', iiextmetadatafilter: 'Artist|LicenseShortName|LicenseUrl',
      titles: absents.slice(i, i + 50).map((n) => `File:${n}`).join('|'),
    });
    const r = await fetch(`${COMMONS}?${corps}`, { headers: { 'User-Agent': AGENT }, signal: AbortSignal.timeout(60_000) }).catch(() => null);
    if (!r?.ok) {
      if (++refus > 12) {
        dire(`Blasons : Wikimedia Commons limite les requêtes (${r?.status ?? 'sans réponse'}), ${absents.length - i} fichiers restent à lui demander.`);
        break;
      }
      await pause(1000 * Math.max(3, Math.min(60, Number(r?.headers.get('retry-after')) || 5)));
      continue;
    }
    refus = 0;
    type Page = { title: string; imageinfo?: { thumburl?: string; extmetadata?: Record<string, { value: string }> }[]; revisions?: { slots?: { main?: { '*'?: string } } }[] };
    for (const p of Object.values(((await r.json()) as { query?: { pages?: Record<string, Page> } }).query?.pages ?? {})) {
      const ii = p.imageinfo?.[0];
      const v = (k: string) => sansBalises(String(ii?.extmetadata?.[k]?.value ?? ''));
      if (ii) bruts.set(p.title.replace(/^File:/, ''), { licence: v('LicenseShortName'), licenceUrl: v('LicenseUrl'), auteur: v('Artist'), vignette: ii.thumburl ?? '', wikitexte: (p.revisions?.[0]?.slots?.main?.['*'] ?? '').slice(0, 6000) });
    }
    i += 50;
    if (i % 1000 === 0) {
      dire(`Blasons : ${i.toLocaleString('fr-FR')} pages de Commons lues sur ${absents.length.toLocaleString('fr-FR')}…`);
      writeFileSync(fichierCache, JSON.stringify(Object.fromEntries(bruts)));
    }
    await pause(1000);
  }
  writeFileSync(fichierCache, JSON.stringify(Object.fromEntries(bruts)));
  return new Map(noms.filter((n) => bruts.has(n)).map((n) => {
    const { wikitexte, ...b } = bruts.get(n)!;
    return [n, { ...b, auteur: nomDAuteur(b.auteur) || auteurDe(wikitexte), blasonnement: blasonnementDe(wikitexte) }];
  }));
}

export async function collecterBlasons(
  sortie: string,
  telecharger: (url: string, vers: string) => Promise<void>,
  cache: string,
  dire: (m: string) => void,
): Promise<Blasons | null> {
  const maj = new Date().toISOString().slice(0, 10);
  const vers = join(cache, `logos-blasons-communes-${maj}.csv`);
  await telecharger(FICHIER, vers);
  const lignes: Ligne[] = [];
  let col: Record<string, number> | null = null;
  for await (const v of lignesCsv(createReadStream(vers) as unknown as AsyncIterable<Uint8Array>, ',')) {
    if (!col) {
      col = Object.fromEntries(v.map((n, i) => [n.trim(), i]));
      for (const n of ['file_id', 'field', 'commune_name', 'code_insee', 'url', 'licence', 'licence_url', 'auteur', 'urlSource', 'restrictions']) {
        if (col[n] === undefined) return indisponible(dire, `Blasons : colonne « ${n} » absente, le fichier a changé de forme.`);
      }
      continue;
    }
    const x = (n: string) => (v[col![n]] ?? '').trim();
    const fichier = fichierDe(x('urlSource'));
    if (x('field') !== 'blason' || !fichier) continue;
    lignes.push({ id: x('file_id'), code: x('code_insee'), nom: x('commune_name'), url: x('url'), licence: x('licence'), licenceUrl: x('licence_url'), auteur: nomDAuteur(sansBalises(x('auteur'))), fichier, restrictions: x('restrictions') });
  }
  if (lignes.length < 25000) return indisponible(dire, `Blasons : ${lignes.length} lignes seulement, on garde l’ingestion précédente.`);

  const parCommune = await wikidata('SELECT ?c ?b WHERE { ?i wdt:P374 ?c ; wdt:P94 ?b }');
  if (parCommune.size < 15000) return indisponible(dire, `Blasons : ${parCommune.size} communes seulement dans Wikidata, on garde l’ingestion précédente.`);
  const enVigueur = (p: string) => `SELECT ?c ?b WHERE { ?i wdt:${p} ?c ; wdt:P94 ?b . FILTER NOT EXISTS { ?i wdt:P576 ?f } }`;
  const deps = await wikidata(enVigueur('P2586'));
  // Wikidata range la commune de Monaco sous le code 99.
  deps.delete('99');
  const regions = await wikidata(enVigueur('P2585'));

  const choix = new Map<string, Choix>(choisir(lignes, parCommune, reportsDuDecoupage().actuelles));
  const duJeu = new Map(lignes.map((l) => [l.fichier, l] as const));
  const echelons = [...[...deps].map(([c, f]) => [`dep-${c}`, f] as const), ...[...regions].map(([c, f]) => [`reg-${c}`, f] as const)];
  const voulus = new Map<string, string>(echelons.map(([cle, f]) => [cle, [...f].sort()[0]] as const));
  for (const [cle, f] of Object.entries(COMPLEMENTS)) if (!voulus.has(cle)) voulus.set(cle, f);
  for (const [cle, fichier] of voulus) choix.set(cle, duJeu.get(fichier) ?? { id: `commons:${fichier}`, url: '', licence: '', licenceUrl: '', auteur: '', fichier });
  for (const c of retraits().blasons) choix.delete(c);

  // Ce qu'on a déjà : l'image, et l'auteur demandé à Commons une fois précédente.
  const images = join(sortie, 'blasons');
  mkdirSync(images, { recursive: true });
  const avant = new Map<string, BlasonBrut>();
  for (const f of ['blasons.json', ...readdirSync(join(sortie, 'dep')).filter((n) => n.endsWith('-blasons.json')).map((n) => join('dep', n))]) {
    if (existsSync(join(sortie, f))) for (const [c, b] of Object.entries((JSON.parse(readFileSync(join(sortie, f), 'utf8')) as { c: Record<string, BlasonBrut> }).c)) avant.set(c, b);
  }
  for (const [c, l] of choix) {
    const b = avant.get(c);
    if (b?.[5] !== l.fichier) continue;
    choix.set(c, { ...l, blasonnement: b[6], licence: l.licence || b[2], licenceUrl: l.licenceUrl || b[3], auteur: l.auteur || b[4] });
  }

  const incomplet = (cle: string, l: Choix) => !l.licence || (!l.auteur && !sansAttribution(l.licence)) || (!l.url && !existsSync(join(images, `${cle}.webp`)));
  // Les départements et les régions d'abord : ils sont peu, et chacun est vu par tous leurs habitants.
  // Le blasonnement se demande une fois par fichier : lu et vide, il est noté vide.
  const aDemander = [...choix]
    .filter(([c, l]) => incomplet(c, l) || l.blasonnement === undefined)
    .sort(([a], [b]) => Number(b.includes('-')) - Number(a.includes('-')))
    .map(([, l]) => l.fichier);
  if (aDemander.length) {
    dire(`Blasons : ${aDemander.length.toLocaleString('fr-FR')} pages à lire sur Wikimedia Commons, pour l’auteur et le blasonnement…`);
    const lus = await lireCommons([...new Set(aDemander)], cache, dire);
    for (const [c, l] of choix) {
      const x = lus.get(l.fichier);
      if (x) choix.set(c, { ...l, url: l.url || x.vignette, licence: l.licence || x.licence, licenceUrl: l.licenceUrl || x.licenceUrl, auteur: l.auteur || x.auteur, blasonnement: x.blasonnement });
    }
  }

  const retenus = new Map<string, BlasonBrut>();
  const file = [...choix].filter(([c, l]) => reutilisable(l.licence) && !incomplet(c, l)).sort(([a], [b]) => a.localeCompare(b));
  const sansAuteur = choix.size - file.length;
  let rates = 0;
  let i = 0;
  const ouvrier = async () => {
    while (i < file.length) {
      const [cle, l] = file[i++];
      const image = join(images, `${cle}.webp`);
      const b = avant.get(cle);
      let largeur = b?.[0] === l.id && existsSync(image) ? b[1] : 0;
      for (let essai = 0; !largeur && l.url && essai < 3; essai++) {
        try {
          const r = await fetch(l.url, { headers: { 'User-Agent': AGENT }, signal: AbortSignal.timeout(60_000) });
          if (!r.ok) throw new Error(String(r.status));
          const { data, info } = await sharp(Buffer.from(await r.arrayBuffer())).resize({ height: HAUTEUR, width: HAUTEUR * 2, fit: 'inside' }).webp({ quality: 75 }).toBuffer({ resolveWithObject: true });
          writeFileSync(image, data);
          largeur = info.width;
        } catch {
          await pause(1500 * (essai + 1));
        }
      }
      if (largeur) {
        const brut: BlasonBrut = [l.id, largeur, l.licence, l.licenceUrl, l.auteur, l.fichier];
        if (l.blasonnement !== undefined) brut.push(l.blasonnement);
        retenus.set(cle, brut);
      }
      else rates++;
    }
  };
  await Promise.all(Array.from({ length: 6 }, ouvrier));
  if (rates > file.length * 0.05) return indisponible(dire, `Blasons : ${rates} images sur ${file.length} n’ont pas pu être lues, on garde l’ingestion précédente.`);
  for (const f of readdirSync(images)) if (!retenus.has(f.replace(/\.webp$/, ''))) rmSync(join(images, f));

  const communes = new Map([...retenus].filter(([c]) => !c.includes('-')));
  const autres = new Map([...retenus].filter(([c]) => c.includes('-')));
  dire(
    `Blasons : ${communes.size.toLocaleString('fr-FR')} communes, ${autres.size} départements et régions` +
      ` ; ${sansAuteur.toLocaleString('fr-FR')} laissés de côté, sans auteur ou licence connus${rates ? `, ${rates} images illisibles` : ''}.`,
  );
  return { maj, communes, echelons: autres };
}

export function ecrireBlasons(sortie: string, b: Blasons): number {
  const c = Object.fromEntries([...b.echelons].sort(([x], [y]) => x.localeCompare(y)));
  writeFileSync(join(sortie, 'blasons.json'), JSON.stringify({ maj: b.maj, c }));
  // Un département qui n'a plus aucun blason ne garde pas l'ancien fichier.
  const encore = new Set([...b.communes.keys()].map(departementDe));
  for (const f of readdirSync(join(sortie, 'dep'))) {
    const m = /^(.+)-blasons\.json$/.exec(f);
    if (m && !encore.has(m[1])) rmSync(join(sortie, 'dep', f));
  }
  return ecrireParDepartement(sortie, 'blasons', b.communes, () => ({ maj: b.maj }));
}

// Lancé seul.
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { telecharger, cache, sortie } = telechargerSiAbsent(join(fileURLToPath(new URL('.', import.meta.url)), '..'));
  const b = await collecterBlasons(sortie, telecharger, cache, console.log);
  if (b) console.log(`${ecrireBlasons(sortie, b)} départements écrits.`);
}
