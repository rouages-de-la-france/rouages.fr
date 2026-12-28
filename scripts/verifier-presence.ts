/**
 * Une donnée qui disparaît arrête la CI.
 *
 * Le prix de l'eau a manqué un mois entier sur toutes les pages avant qu'on le
 * voie : la collecte avait échoué, rien n'était faux, il n'y avait simplement
 * plus rien. `verifier-communes-temoins` contrôle quelques réponses connues ;
 * `comparer-reingestion` signale les baisses d'une ingestion à l'autre sans
 * bloquer. Celui-ci tient l'inventaire de ce qui est là — `donnees/inventaire.json`
 * — et échoue quand quelque chose qui y figure n'y est plus :
 *
 * - un fichier national, ou une rubrique de `meta.json` ;
 * - un jeu de données par département, ou plus de 5 % de ses départements, ou
 *   plus de 20 % de ses communes ;
 * - une rubrique de la page de quatre communes témoins : Le Mayet-de-Montagne,
 *   Paris, Lyon et Marseille, lues par les modèles des pages ; un simple champ,
 *   s'il manque dans deux d'entre elles.
 *
 * Une disparition peut être légitime : une source s'arrête, une commune n'a
 * plus de chantier en cours. On l'accepte alors en réécrivant l'inventaire,
 * `npm run verifier-presence -- --accepter`, et le commit garde la trace de ce
 * qu'on a laissé partir. La même commande inscrit ce qui est nouveau.
 *
 * `--markdown` sort le résultat pour le corps de la PR de réingestion.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { complementsFiche } from '../src/modele/fiche-commune.ts';
import { complementsVie } from '../src/modele/fiche-vie.ts';
import { communes, ficheCommune } from '../src/modele/territoires.ts';

const RACINE = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const INVENTAIRE = join(RACINE, 'donnees', 'inventaire.json');
const TEMOINS = ['03165', '75056', '69123', '13055'];

export interface Inventaire {
  /** Les fichiers de `public/territoires/`, et les rubriques non vides de `meta.json`. */
  nationaux: string[];
  /** Jeu -> nombre de départements, nombre de communes (null quand le fichier n'est pas par commune). */
  jeux: Record<string, [departements: number, communes: number | null]>;
  /** Commune témoin -> rubriques renseignées. */
  temoins: Record<string, string[]>;
}

const plein = (v: unknown): boolean => {
  if (v === null || v === undefined || v === '' || v === false || typeof v === 'function') return false;
  if (v instanceof Map || v instanceof Set) return v.size > 0;
  if (Array.isArray(v)) return v.length > 0;
  if (typeof v === 'object') return Object.values(v).some(plein);
  return true;
};

/** Les rubriques renseignées d'un objet : ses champs, et ceux des objets qu'il porte. */
export function rubriques(objet: Record<string, unknown>, prefixe = '', profondeur = 2): string[] {
  return Object.entries(objet).flatMap(([cle, v]) => {
    if (!plein(v)) return [];
    const nom = `${prefixe}${cle}`;
    // Les clés d'une table (des années, des codes) ne sont pas des rubriques.
    const champs = v && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Map) && !(v instanceof Set) && Object.keys(v).every((k) => /^[a-z][A-Za-z]*$/.test(k));
    return [nom, ...(champs && profondeur > 1 ? rubriques(v as Record<string, unknown>, `${nom}.`, profondeur - 1) : [])];
  });
}

export function relever(racine: string): Inventaire {
  const base = join(racine, 'public', 'territoires');
  const meta = JSON.parse(readFileSync(join(base, 'meta.json'), 'utf8')) as Record<string, unknown>;
  const nationaux = [
    ...readdirSync(base).sort(),
    ...Object.keys(meta).filter((k) => plein(meta[k])).sort().map((k) => `meta.json, ${k}`),
  ];
  const jeux: Inventaire['jeux'] = {};
  for (const f of readdirSync(join(base, 'dep')).sort()) {
    const m = /^[0-9AB]+(?:-(.+))?\.json$/.exec(f);
    if (!m) continue;
    const jeu = m[1] ?? 'structure';
    const { c } = JSON.parse(readFileSync(join(base, 'dep', f), 'utf8')) as { c?: unknown };
    const n = c && typeof c === 'object' ? Object.keys(c).length : null;
    jeux[jeu] ??= [0, null];
    jeux[jeu][0]++;
    if (n !== null) jeux[jeu][1] = (jeux[jeu][1] ?? 0) + n;
  }
  const temoins: Inventaire['temoins'] = {};
  for (const code of TEMOINS) {
    const c = communes().find((x) => x.code === code);
    const fiche = c ? ficheCommune(c, []) : null;
    if (!c || !fiche) {
      temoins[code] = [];
      continue;
    }
    temoins[code] = [
      ...rubriques(fiche as unknown as Record<string, unknown>),
      ...rubriques(complementsFiche(c, c.population, fiche.structures) as unknown as Record<string, unknown>),
      ...rubriques(complementsVie(c) as unknown as Record<string, unknown>),
    ].filter((r, i, l) => l.indexOf(r) === i).sort();
  }
  return { nationaux, jeux, temoins };
}

/** Ce que l'inventaire connaît et qui n'est plus là. */
export function disparitions(avant: Inventaire, apres: Inventaire): string[] {
  const r: string[] = [];
  const parRubrique: Record<string, string[]> = {};
  const pc = (a: number, b: number) => Math.round((1 - b / a) * 100);
  for (const x of avant.nationaux) if (!apres.nationaux.includes(x)) r.push(`national : ${x}`);
  for (const [jeu, [deps, n]] of Object.entries(avant.jeux)) {
    const la = apres.jeux[jeu];
    if (!la) r.push(`jeu « ${jeu} » : plus aucun fichier (${deps} départements avant)`);
    else if (la[0] < deps * 0.95) r.push(`jeu « ${jeu} » : ${la[0]} départements, contre ${deps}`);
    else if (n && (la[1] ?? 0) < n * 0.8) r.push(`jeu « ${jeu} » : ${la[1] ?? 0} communes, contre ${n} (−${pc(n, la[1] ?? 0)} %)`);
  }
  for (const [code, liste] of Object.entries(avant.temoins)) {
    const la = new Set(apres.temoins[code] ?? []);
    const perdues = liste.filter((x) => !la.has(x));
    for (const x of perdues) (parRubrique[x] ??= []).push(code);
  }
  for (const [x, codes] of Object.entries(parRubrique)) {
    const [mere, champ] = x.split('.');
    // La rubrique entière dit déjà que ses champs sont partis.
    if (champ && codes.every((c) => parRubrique[mere]?.includes(c))) continue;
    // Un champ peut se vider dans une commune sans que rien ne soit cassé — la
    // dernière restriction d'eau levée, un trimestre sans permis. Dans deux
    // communes à la fois, c'est la donnée.
    if (champ && codes.length < 2) continue;
    r.push(`rubrique « ${x} » vide : ${codes.join(', ')}`);
  }
  return r;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const ici = relever(RACINE);
  if (process.argv.includes('--accepter')) {
    if (existsSync(INVENTAIRE)) for (const d of disparitions(JSON.parse(readFileSync(INVENTAIRE, 'utf8')) as Inventaire, ici)) console.log(`accepté — ${d}`);
    writeFileSync(INVENTAIRE, JSON.stringify(ici, null, 1) + '\n');
    console.log(`Inventaire réécrit : ${Object.keys(ici.jeux).length} jeux, ${Object.values(ici.temoins).map((t) => t.length).join(', ')} rubriques.`);
    process.exit(0);
  }
  const avant = JSON.parse(readFileSync(INVENTAIRE, 'utf8')) as Inventaire;
  const perdus = disparitions(avant, ici);
  const nouveaux = [
    ...ici.nationaux.filter((x) => !avant.nationaux.includes(x)),
    ...Object.keys(ici.jeux).filter((x) => !avant.jeux[x]).map((x) => `jeu « ${x} »`),
  ];
  if (process.argv.includes('--markdown')) {
    if (perdus.length > 0) {
      console.log(`**${perdus.length} donnée(s) ont disparu** — la CI de cette PR échoue tant qu’elles ne sont pas revenues, ou acceptées par \`npm run verifier-presence -- --accepter\` :\n`);
      for (const d of perdus) console.log(`- ${d}`);
    } else console.log('Aucune donnée n’a disparu : fichiers, jeux et rubriques des quatre communes témoins sont tous là.');
  } else {
    for (const d of perdus) console.log(`\x1b[31mDISPARU\x1b[0m ${d}`);
    console.log(
      perdus.length === 0
        ? `\x1b[32mTout ce que l’inventaire connaît est là.\x1b[0m ${Object.keys(avant.jeux).length} jeux, ${Object.values(avant.temoins).map((t) => t.length).join(', ')} rubriques dans les communes témoins.`
        : `\n${perdus.length} disparition(s). Si elles sont voulues : npm run verifier-presence -- --accepter`,
    );
  }
  if (nouveaux.length > 0 && !process.argv.includes('--markdown')) console.log(`Pas encore à l’inventaire (--accepter pour l’inscrire) : ${nouveaux.join(', ')}`);
  process.exit(perdus.length === 0 ? 0 : 1);
}
