/**
 * Le canton de chaque commune, d'après le Code officiel géographique de
 * l'INSEE, recoupé avec le répertoire national des élus (décision du
 * 17 décembre 2026, audit d'utilisabilité, R11).
 *
 * L'INSEE dit à quel canton appartient la commune (`v_commune`, colonne CAN)
 * et comment ce canton s'appelle (`v_canton`). Le répertoire des élus, lu par
 * `elus-echelons-emettre.ts`, dit quels cantons ont des conseillers
 * départementaux, sous quel nom. On garde les deux, et l'accord :
 *
 * - `ok` : le répertoire connaît le code, sous le même nom ;
 * - `nom` : il connaît le code sous un autre nom ;
 * - `absent` : il ne connaît pas ce code ;
 * - `sans` : pas de fichier des élus pour ce département.
 *
 * Un code de type V ou N n'est pas un canton électoral : l'INSEE le donne à
 * une commune qui s'étend sur plusieurs cantons. La page le dit, sans en
 * nommer aucun.
 *
 * Un fichier par département : `dep/XX-cantons.json`. À lancer après les
 * élus des échelons. Lancé seul : `npx tsx scripts/cantons-emettre.ts`.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lireCsvOuvert } from './donnees-ouvertes.ts';
import { departementDe } from './par-departement.ts';
import { indisponible } from './echecs.ts';

const PAGE_COG = 'https://www.insee.fr/fr/information/2560452';

export type Accord = 'ok' | 'nom' | 'absent' | 'sans';
/** Code du canton, son nom selon l'INSEE, son type (C, V, N), l'accord, et le nom selon le répertoire s'il diffère. */
export type CantonCommune = [string, string, string, Accord, string?];

/** Deux écritures du même nom : sans accents ni ligatures (« Nœux », « Noeux »), ni article en tête (« L'Île d'Oléron »). */
const plier = (s: string) =>
  s
    .replace(/œ/g, 'oe').replace(/Œ/g, 'Oe').replace(/æ/g, 'ae').replace(/Æ/g, 'Ae')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[’'`-]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase()
    .replace(/^(l|le|la|les) /, '');

/** L'adresse des deux fichiers du dernier millésime publié du COG. */
export async function fichiersCog(texte: (url: string) => Promise<string>): Promise<{ an: number; communes: string; cantons: string }> {
  const index = await texte(PAGE_COG);
  const millesimes = [...index.matchAll(/Mill[ée]sime (\d{4})(?:&nbsp;|\s)*:\s*<a[^>]+href="\/fr\/information\/(\d+)"/g)]
    .map((m) => ({ an: Number(m[1]), page: m[2] }))
    .sort((a, b) => b.an - a.an);
  if (!millesimes.length) throw new Error('page du COG : aucun millésime trouvé');
  const { an, page } = millesimes[0];
  const html = await texte(`https://www.insee.fr/fr/information/${page}`);
  const lien = (f: string) => new RegExp(`href="(/fr/statistiques/fichier/\\d+/${f}_${an}\\.csv)"`).exec(html)?.[1];
  const communes = lien('v_commune');
  const cantons = lien('v_canton');
  if (!communes || !cantons) throw new Error(`COG ${an} : v_commune ou v_canton introuvable`);
  return { an, communes: `https://www.insee.fr${communes}`, cantons: `https://www.insee.fr${cantons}` };
}

/** Les cantons du répertoire des élus d'un département : code → nom. */
function cantonsDuRepertoire(sortie: string, dep: string): Map<string, string> | null {
  const f = join(sortie, 'dep', `${dep}-elus-echelons.json`);
  if (!existsSync(f)) return null;
  const d = JSON.parse(readFileSync(f, 'utf8')) as { cd?: [string, string][] };
  return new Map((d.cd ?? []).filter((e) => e[0]).map((e) => [e[0], e[1]]));
}

export function cantonsParCommune(
  communes: Record<string, string>[],
  cantons: Record<string, string>[],
  repertoire: (dep: string) => Map<string, string> | null,
): Map<string, CantonCommune> {
  const nomDe = new Map(cantons.map((c) => [c.CAN, { nom: c.LIBELLE, type: c.TYPECT }]));
  const out = new Map<string, CantonCommune>();
  const memo = new Map<string, Map<string, string> | null>();
  for (const c of communes) {
    if (c.TYPECOM !== 'COM' || !c.CAN) continue;
    const ca = nomDe.get(c.CAN);
    if (!ca) continue;
    const dep = departementDe(c.COM);
    if (!memo.has(dep)) memo.set(dep, repertoire(dep));
    const rne = memo.get(dep)!;
    let accord: Accord;
    let autre: string | undefined;
    if (ca.type !== 'C') accord = rne ? 'ok' : 'sans';
    else if (!rne) accord = 'sans';
    else if (!rne.has(c.CAN)) accord = 'absent';
    else if (plier(rne.get(c.CAN)!) === plier(ca.nom)) accord = 'ok';
    else {
      accord = 'nom';
      autre = rne.get(c.CAN);
    }
    out.set(c.COM, autre ? [c.CAN, ca.nom, ca.type, accord, autre] : [c.CAN, ca.nom, ca.type, accord]);
  }
  return out;
}

export async function collecterCantons(
  octets: (url: string) => Promise<Uint8Array>,
  texte: (url: string) => Promise<string>,
  sortie: string,
  dire: (m: string) => void,
): Promise<{ an: number; communes: Map<string, CantonCommune> } | null> {
  const f = await fichiersCog(texte);
  const communes = lireCsvOuvert(await octets(f.communes));
  const cantons = lireCsvOuvert(await octets(f.cantons));
  if (communes.length < 30000 || cantons.length < 1500) return indisponible(dire, `Cantons : COG ${f.an} trop court (${communes.length} lignes, ${cantons.length} cantons).`);
  const r = cantonsParCommune(communes, cantons, (dep) => cantonsDuRepertoire(sortie, dep));
  const compte = (a: Accord) => [...r.values()].filter((x) => x[3] === a).length;
  dire(`Cantons (COG ${f.an}) : ${r.size} communes ; accord avec le répertoire des élus ${compte('ok')}, nom différent ${compte('nom')}, code absent ${compte('absent')}, sans répertoire ${compte('sans')}.`);
  return { an: f.an, communes: r };
}

export function ecrireCantons(sortie: string, r: { an: number; communes: Map<string, CantonCommune> }): number {
  const parDep = new Map<string, Record<string, CantonCommune>>();
  for (const [code, v] of [...r.communes].sort()) {
    const dep = departementDe(code);
    if (!parDep.has(dep)) parDep.set(dep, {});
    parDep.get(dep)![code] = v;
  }
  let n = 0;
  for (const [dep, c] of parDep) {
    if (!existsSync(join(sortie, 'dep', `${dep}.json`))) continue;
    writeFileSync(join(sortie, 'dep', `${dep}-cantons.json`), JSON.stringify({ maj: new Date().toISOString().slice(0, 10), cog: r.an, c }));
    n++;
  }
  return n;
}

// Lancé seul.
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const sortie = join(fileURLToPath(new URL('.', import.meta.url)), '..', 'public', 'territoires');
  const get = async (url: string) => {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`${url} : ${r.status}`);
    return r;
  };
  const r = await collecterCantons(async (u) => new Uint8Array(await (await get(u)).arrayBuffer()), async (u) => (await get(u)).text(), sortie, console.log);
  if (r) console.log(`${ecrireCantons(sortie, r)} fichiers écrits.`);
}
