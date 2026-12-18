/**
 * La circonscription législative de chaque commune, d'après les résultats
 * définitifs du premier tour des législatives de 2024 publiés par le
 * ministère de l'Intérieur, recoupée avec les députés du répertoire national
 * des élus (décision du 17 décembre 2026, audit d'utilisabilité, R11).
 *
 * Aucun fichier du ministère ne donne la circonscription d'une commune : le
 * fichier par commune et celui par bureau de vote n'ont pas la colonne
 * (réingestion du 18 décembre 2026). Mais chaque bureau de vote porte la
 * liste de ses candidats, et le fichier par circonscription aussi : dans un
 * département, deux circonscriptions n'ont jamais la même liste. Le bureau
 * est donc rattaché à la circonscription dont il a les candidats — un
 * rapprochement interne, aucun nom n'est écrit. La collecte le vérifie :
 * **chaque bureau doit trouver sa circonscription, et les inscrits des bureaux
 * rattachés doivent faire exactement ceux de la circonscription**, sinon elle
 * renonce sans rien écrire. Le 18 décembre 2026 : 70 102 bureaux, 577
 * circonscriptions, aucun écart.
 *
 * Une commune partagée entre plusieurs circonscriptions (127 en 2024) les a
 * toutes. Chaque code est cherché parmi les circonscriptions du répertoire des
 * élus (`dep/XX-elus-echelons.json`) ; l'accord est noté comme pour les
 * cantons (`cantons-emettre.ts`).
 *
 * Un fichier par département : `dep/XX-circonscriptions.json`. À lancer après
 * les élus des échelons. Lancé seul : `npx tsx scripts/circonscriptions-emettre.ts`.
 */
import { createReadStream, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { departementDe, lignesCsv, telechargerSiAbsent } from './par-departement.ts';
import { indisponible } from './echecs.ts';

const R =
  'https://static.data.gouv.fr/resources/elections-legislatives-des-30-juin-et-7-juillet-2024-resultats-definitifs-du-1er-tour';
const SCRUTIN = {
  id: 'legi2024-t1',
  nom: 'Législatives 2024, premier tour',
  circonscriptions: `${R}/20240710-171413/resultats-definitifs-par-circonscriptions-legislatives.csv`,
  bureaux: `${R}/20240710-171445/resultats-definitifs-par-bureau-de-vote.csv`,
};

export type Accord = 'ok' | 'absent' | 'sans';
/** Par commune : [code de la circonscription (« 0301 »), accord][] */
export type CirconscriptionsCommune = [string, Accord][];

/** Le département du fichier, sur deux chiffres au moins : « 3 » → « 03 », « 971 » et « 2A » inchangés. */
function departement(brut: string): string | null {
  const d = brut.trim().toUpperCase();
  if (/^\d{1,2}$/.test(d)) return d.padStart(2, '0');
  if (/^(\d{3}|2[AB])$/.test(d)) return d;
  return null;
}

/** « 3 » et « 303 », « 971 » et « 97101 », « 2A » et « 2A01 » : toujours le département puis deux chiffres. */
export function codeCirconscription(dep: string, brut: string): string | null {
  const d = departement(dep);
  const b = brut.trim().toUpperCase();
  if (!d || !b.startsWith(dep.trim().toUpperCase())) return null;
  const n = b.slice(dep.trim().length);
  return /^\d{1,2}$/.test(n) ? `${d}${n.padStart(2, '0')}` : null;
}

/** « 3 » et « 3165 » → « 03165 » ; « 971 » et « 97101 », « 2A » et « 2A001 » inchangés. */
export function codeCommune(dep: string, commune: string): string | null {
  const d = departement(dep);
  const c = commune.trim().toUpperCase();
  if (!d) return null;
  const v = /^\d{4}$/.test(c) ? `0${c}` : c;
  return /^(\d{5}|2[AB]\d{3})$/.test(v) && v.startsWith(d) ? v : null;
}

function circonscriptionsDuRepertoire(sortie: string, dep: string): Set<string> | null {
  const f = join(sortie, 'dep', `${dep}-elus-echelons.json`);
  if (!existsSync(f)) return null;
  const d = JSON.parse(readFileSync(f, 'utf8')) as { dep?: [string][] };
  return new Set((d.dep ?? []).map((e) => e[0]).filter(Boolean));
}

async function* lignes(chemin: string): AsyncGenerator<{ v: string[]; col: (nom: string) => number }> {
  const decodeur = new TextDecoder('utf-8');
  async function* texte() {
    for await (const m of createReadStream(chemin) as unknown as AsyncIterable<Uint8Array>) yield decodeur.decode(m, { stream: true });
  }
  let noms: string[] | null = null;
  const col = (nom: string) => noms!.indexOf(nom);
  for await (const v of lignesCsv(texte(), ';')) {
    if (!noms) {
      noms = v.map((n) => n.trim().replace(/^\uFEFF/, ''));
      continue;
    }
    yield { v, col };
  }
}

/** Les candidats d'une ligne, numéro de panneau, nom et prénom, triés : la signature de la circonscription. */
function signature(v: string[], col: (nom: string) => number): string {
  const c: string[] = [];
  for (let i = 1; col(`Numéro de panneau ${i}`) !== -1; i++) {
    const p = (v[col(`Numéro de panneau ${i}`)] ?? '').trim();
    if (p) c.push([p, v[col(`Nom candidat ${i}`)], v[col(`Prénom candidat ${i}`)]].map((x) => (x ?? '').trim()).join('\u0001'));
  }
  return c.sort().join('\u0002');
}

const COLONNES = ['Code département', 'Inscrits', 'Numéro de panneau 1', 'Nom candidat 1', 'Prénom candidat 1'];

function exiger(col: (nom: string) => number, noms: string[], fichier: string) {
  const manque = noms.filter((n) => col(n) === -1);
  if (manque.length) throw new Error(`colonnes absentes du fichier ${fichier} : ${manque.join(', ')}`);
}

/**
 * La circonscription de chaque commune, par les candidats de ses bureaux de vote. Lève une erreur si un bureau
 * n'est rattaché à aucune circonscription, si deux circonscriptions ont les mêmes candidats, ou si les inscrits
 * ne tombent pas juste.
 */
export async function lireCirconscriptions(cheminCirconscriptions: string, cheminBureaux: string): Promise<Map<string, Set<string>>> {
  const parSignature = new Map<string, string>();
  const inscrits = new Map<string, number>();
  let premiere = true;
  for await (const { v, col } of lignes(cheminCirconscriptions)) {
    if (premiere) exiger(col, [...COLONNES, 'Code circonscription législative'], 'par circonscription');
    premiere = false;
    // Le code tel que publié : les Français de l'étranger (ZZ) et Saint-Martin/Saint-Barthélemy (ZX)
    // entrent dans le contrôle, même s'ils n'ont pas de commune au site.
    const dep = v[col('Code département')] ?? '';
    const circo = `${dep.trim()}\u0004${(v[col('Code circonscription législative')] ?? '').trim()}`;
    const cle = `${dep.trim()}\u0003${signature(v, col)}`;
    if (parSignature.has(cle)) throw new Error(`${circo.replace('\u0004', ' ')} et ${parSignature.get(cle)!.replace('\u0004', ' ')} ont les mêmes candidats`);
    parSignature.set(cle, circo);
    inscrits.set(circo, Number(v[col('Inscrits')]));
  }
  if (inscrits.size < 500) throw new Error(`${inscrits.size} circonscriptions seulement dans le fichier par circonscription`);

  const out = new Map<string, Set<string>>();
  const somme = new Map<string, number>();
  let orphelins = 0;
  premiere = true;
  for await (const { v, col } of lignes(cheminBureaux)) {
    if (premiere) exiger(col, [...COLONNES, 'Code commune'], 'par bureau de vote');
    premiere = false;
    const dep = v[col('Code département')] ?? '';
    const circo = parSignature.get(`${dep.trim()}\u0003${signature(v, col)}`);
    if (!circo) {
      orphelins++;
      continue;
    }
    somme.set(circo, (somme.get(circo) ?? 0) + Number(v[col('Inscrits')]));
    const commune = codeCommune(dep, v[col('Code commune')] ?? '');
    const [d, c] = circo.split('\u0004');
    const code = codeCirconscription(d, c);
    if (!commune || !code) continue;
    if (!out.has(commune)) out.set(commune, new Set());
    out.get(commune)!.add(code);
  }
  if (orphelins) throw new Error(`${orphelins} bureaux de vote sans circonscription aux mêmes candidats`);
  const ecarts = [...inscrits].filter(([c, n]) => somme.get(c) !== n);
  if (ecarts.length)
    throw new Error(
      `inscrits des bureaux différents de ceux de la circonscription pour ${ecarts.length} d'entre elles (${ecarts
        .slice(0, 3)
        .map(([c, n]) => `${c.replace('\u0004', ' ')} : ${somme.get(c) ?? 0} pour ${n}`)
        .join(', ')})`,
    );
  return out;
}

export async function collecterCirconscriptions(
  telecharger: (url: string, vers: string) => Promise<void>,
  cache: string,
  sortie: string,
  dire: (m: string) => void,
): Promise<Map<string, CirconscriptionsCommune> | null> {
  const versCirconscriptions = join(cache, `elections-${SCRUTIN.id}-circonscriptions.csv`);
  const versBureaux = join(cache, `elections-${SCRUTIN.id}-bureaux.csv`);
  let brut: Map<string, Set<string>>;
  try {
    await telecharger(SCRUTIN.circonscriptions, versCirconscriptions);
    await telecharger(SCRUTIN.bureaux, versBureaux);
    brut = await lireCirconscriptions(versCirconscriptions, versBureaux);
  } catch (e) {
    return indisponible(dire, `Circonscriptions : ${(e as Error).message}.`);
  }
  if (brut.size < 30000) return indisponible(dire, `Circonscriptions : ${brut.size} communes seulement.`);
  const memo = new Map<string, Set<string> | null>();
  const out = new Map<string, CirconscriptionsCommune>();
  let absents = 0;
  let total = 0;
  for (const [commune, codes] of brut) {
    const dep = departementDe(commune);
    if (!memo.has(dep)) memo.set(dep, circonscriptionsDuRepertoire(sortie, dep));
    const rne = memo.get(dep)!;
    out.set(
      commune,
      [...codes].sort().map((c) => {
        total++;
        const a: Accord = !rne ? 'sans' : rne.has(c) ? 'ok' : 'absent';
        if (a === 'absent') absents++;
        return [c, a];
      }),
    );
  }
  if (absents > total / 20) return indisponible(dire, `Circonscriptions : ${absents} codes sur ${total} absents du répertoire des élus — le code est sans doute mal lu.`);
  dire(`Circonscriptions (législatives 2024) : ${out.size} communes ; ${absents} codes absents du répertoire des élus sur ${total}.`);
  return out;
}

export function ecrireCirconscriptions(sortie: string, r: Map<string, CirconscriptionsCommune>): number {
  const parDep = new Map<string, Record<string, CirconscriptionsCommune>>();
  for (const [code, v] of [...r].sort()) {
    const dep = departementDe(code);
    if (!parDep.has(dep)) parDep.set(dep, {});
    parDep.get(dep)![code] = v;
  }
  let n = 0;
  for (const [dep, c] of parDep) {
    if (!existsSync(join(sortie, 'dep', `${dep}.json`))) continue;
    writeFileSync(join(sortie, 'dep', `${dep}-circonscriptions.json`), JSON.stringify({ maj: new Date().toISOString().slice(0, 10), scrutin: SCRUTIN.nom, c }));
    n++;
  }
  return n;
}

// Lancé seul.
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { cache, telecharger, sortie } = telechargerSiAbsent(join(fileURLToPath(new URL('.', import.meta.url)), '..'));
  const r = await collecterCirconscriptions(telecharger, cache, sortie, console.log);
  if (r) console.log(`${ecrireCirconscriptions(sortie, r)} fichiers écrits.`);
}
