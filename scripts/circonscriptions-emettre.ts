/**
 * La circonscription législative de chaque commune, d'après les résultats
 * définitifs du premier tour des législatives de 2024 publiés par le
 * ministère de l'Intérieur, par commune — le fichier que lit déjà
 * `votes-emettre.ts` —, recoupée avec les députés du répertoire national des
 * élus (décision du 17 décembre 2026, audit d'utilisabilité, R11).
 *
 * Une commune partagée entre plusieurs circonscriptions a une ligne par
 * circonscription : on les garde toutes. Chaque code est cherché parmi les
 * circonscriptions du répertoire des élus (`dep/XX-elus-echelons.json`) ;
 * l'accord est noté comme pour les cantons (`cantons-emettre.ts`).
 *
 * Le fichier n'a pas pu être relu depuis l'environnement de développement le
 * jour de l'écriture : la colonne se cherche donc par son nom, et la collecte
 * **renonce sans rien écrire** si elle ne la trouve pas, ou si plus d'un code
 * sur vingt manque au répertoire des élus — signe qu'on lit mal le code.
 *
 * Un fichier par département : `dep/XX-circonscriptions.json`. À lancer après
 * les élus des échelons et les votes. Lancé seul : `npx tsx scripts/circonscriptions-emettre.ts`.
 */
import { createReadStream, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SCRUTINS } from './votes-emettre.ts';
import { departementDe, lignesCsv, telechargerSiAbsent } from './par-departement.ts';
import { indisponible } from './echecs.ts';

const SCRUTIN = SCRUTINS.find((s) => s.id === 'legi2024-t1')!;

export type Accord = 'ok' | 'absent' | 'sans';
/** Par commune : [code de la circonscription (« 0301 »), accord][] */
export type CirconscriptionsCommune = [string, Accord][];

/** « 03 » et « 1 », ou « 0301 », ou « 03-01 » : toujours « 0301 ». */
export function codeCirconscription(dep: string, brut: string): string | null {
  const b = brut.trim().replace(/[\s-]/g, '');
  const d = dep.trim().toUpperCase();
  if (/^\d{1,2}$/.test(b) && /^(\d{2,3}|2[AB])$/.test(d)) return `${d}${b.padStart(2, '0')}`;
  if (/^(\d{2,3}|2[AB])\d{2}$/.test(b)) return b;
  return null;
}

function codeCommune(dep: string, commune: string): string | null {
  const c = commune.trim();
  if (/^\d[\dAB]\d{3}$/.test(c)) return c;
  if (/^\d{4}$/.test(c)) return `0${c}`;
  if (/^\d{1,3}$/.test(c) && /^\d{2}$/.test(dep.trim())) return `${dep.trim()}${c.padStart(3, '0')}`;
  return null;
}

function circonscriptionsDuRepertoire(sortie: string, dep: string): Set<string> | null {
  const f = join(sortie, 'dep', `${dep}-elus-echelons.json`);
  if (!existsSync(f)) return null;
  const d = JSON.parse(readFileSync(f, 'utf8')) as { dep?: [string][] };
  return new Set((d.dep ?? []).map((e) => e[0]).filter(Boolean));
}

export async function lireCirconscriptions(chemin: string): Promise<Map<string, Set<string>>> {
  const decodeur = new TextDecoder('utf-8');
  async function* texte() {
    for await (const m of createReadStream(chemin) as unknown as AsyncIterable<Uint8Array>) yield decodeur.decode(m, { stream: true });
  }
  const out = new Map<string, Set<string>>();
  let col: { dep: number; commune: number; circo: number } | null = null;
  for await (const v of lignesCsv(texte(), ';')) {
    if (!col) {
      const noms = v.map((n) => n.trim().toLowerCase());
      const k = (motif: RegExp) => noms.findIndex((n) => motif.test(n));
      col = { dep: k(/^code (du )?d[ée]partement$/), commune: k(/^code (de la )?commune$/), circo: k(/^code (de la )?circonscription/) };
      if (col.dep === -1 || col.commune === -1 || col.circo === -1) throw new Error(`colonnes absentes (en-tête : ${noms.slice(0, 8).join(' | ')})`);
      continue;
    }
    const commune = codeCommune(v[col.dep] ?? '', v[col.commune] ?? '');
    const circo = codeCirconscription(v[col.dep] ?? '', v[col.circo] ?? '');
    if (!commune || !circo) continue;
    if (!out.has(commune)) out.set(commune, new Set());
    out.get(commune)!.add(circo);
  }
  return out;
}

export async function collecterCirconscriptions(
  telecharger: (url: string, vers: string) => Promise<void>,
  cache: string,
  sortie: string,
  dire: (m: string) => void,
): Promise<Map<string, CirconscriptionsCommune> | null> {
  const vers = join(cache, `elections-${SCRUTIN.id}.csv`);
  let brut: Map<string, Set<string>>;
  try {
    await telecharger(SCRUTIN.url, vers);
    brut = await lireCirconscriptions(vers);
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
