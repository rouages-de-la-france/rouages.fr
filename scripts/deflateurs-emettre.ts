/**
 * Deux indices de prix de l'INSEE, pour lire en euros constants une dépense
 * publique écrite en euros courants (décision du 17 décembre 2026, audit
 * d'utilisabilité, R13 et Q8 : « proposer le maximum d'outils d'analyse ») :
 *
 * - **l'indice des prix à la consommation** (IPC), ensemble des ménages,
 *   France, ensemble, base 2015, série mensuelle 001759970. Ce qu'un ménage
 *   paie. La moyenne de l'année est calculée ici, sur ses douze mois, et
 *   seulement quand les douze sont publiés. L'INSEE a arrêté cette série en
 *   décembre 2025, au passage à la base 2025 : les années suivantes restent
 *   sans indice tant qu'on ne raccorde pas les deux bases, ce qui serait un
 *   calcul à nous ;
 * - **l'indice de prix chaîné du produit intérieur brut**, comptes nationaux
 *   annuels base 2020, série annuelle 011779990. Le prix de tout ce qui est
 *   produit en France, dépense publique comprise.
 *
 * Les deux disent des choses différentes, et aucun n'est « le bon » : la page
 * montre les deux, et dit lequel est lequel. Le titre de chaque série est
 * contrôlé avant d'écrire, pour qu'un identifiant réaffecté ne passe pas.
 *
 * Un seul fichier national, `public/territoires/deflateurs.json`.
 * Lancé seul : `tsx scripts/deflateurs-emettre.ts`.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { indisponible } from './echecs.ts';

const BDM = 'https://bdm.insee.fr/series/sdmx/data/SERIES_BDM/';

export const SERIES = {
  ipc: {
    idbank: '001759970',
    titre: /^Indice des prix à la consommation - Base 2015 - Ensemble des ménages - France - Ensemble\b/,
    nom: 'l’indice des prix à la consommation de l’INSEE (ensemble des ménages, France, base 2015), en moyenne annuelle',
  },
  pib: {
    idbank: '011779990',
    titre: /^Comptes nationaux annuels base 2020 - Produit intérieur brut .*Indice de prix chaîné/,
    nom: 'l’indice de prix du produit intérieur brut de l’INSEE (comptes nationaux annuels, base 2020)',
  },
} as const;

export interface Indice {
  idbank: string;
  nom: string;
  /** L'année, et l'indice de l'année. */
  annees: Record<number, number>;
}

export interface Deflateurs {
  maj: string;
  ipc: Indice;
  pib: Indice;
}

const attrs = (s: string) => Object.fromEntries([...s.matchAll(/(\w+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));

/** Les observations d'une série SDMX de la BDM, avec son titre. */
export function lireSerie(xml: string): { titre: string; obs: [string, number][] } | null {
  const m = /<Series ([^>]*)>([\s\S]*?)<\/Series>/.exec(xml);
  if (!m) return null;
  const obs: [string, number][] = [];
  for (const o of m[2].matchAll(/<Obs ([^>]*)\/>/g)) {
    const a = attrs(o[1]);
    const v = Number(a.OBS_VALUE);
    if (a.TIME_PERIOD && Number.isFinite(v)) obs.push([a.TIME_PERIOD, v]);
  }
  return { titre: attrs(m[1]).TITLE_FR ?? '', obs };
}

/** La moyenne de chaque année dont les douze mois sont publiés. */
export function moyennesAnnuelles(obs: [string, number][]): Record<number, number> {
  const parAn = new Map<number, number[]>();
  for (const [p, v] of obs) {
    const m = /^(\d{4})-(\d{2})$/.exec(p);
    if (!m) continue;
    const a = Number(m[1]);
    parAn.set(a, [...(parAn.get(a) ?? []), v]);
  }
  const out: Record<number, number> = {};
  for (const [a, vs] of parAn) if (vs.length === 12) out[a] = Math.round((vs.reduce((s, v) => s + v, 0) / 12) * 1000) / 1000;
  return out;
}

export async function collecterDeflateurs(texte: (url: string) => Promise<string>, dire: (m: string) => void): Promise<Deflateurs | null> {
  const ipc = lireSerie(await texte(`${BDM}${SERIES.ipc.idbank}?startPeriod=2000-01`));
  const pib = lireSerie(await texte(`${BDM}${SERIES.pib.idbank}?startPeriod=2000`));
  if (!ipc || !SERIES.ipc.titre.test(ipc.titre)) return indisponible(dire, `Déflateurs : la série ${SERIES.ipc.idbank} n’est plus l’IPC attendu (« ${ipc?.titre ?? 'absente'} »).`);
  if (!pib || !SERIES.pib.titre.test(pib.titre)) return indisponible(dire, `Déflateurs : la série ${SERIES.pib.idbank} n’est plus le prix du PIB attendu (« ${pib?.titre ?? 'absente'} »).`);
  const annuel: Record<number, number> = {};
  for (const [p, v] of pib.obs) if (/^\d{4}$/.test(p)) annuel[Number(p)] = v;
  const d: Deflateurs = {
    maj: new Date().toISOString().slice(0, 10),
    ipc: { idbank: SERIES.ipc.idbank, nom: SERIES.ipc.nom, annees: moyennesAnnuelles(ipc.obs) },
    pib: { idbank: SERIES.pib.idbank, nom: SERIES.pib.nom, annees: annuel },
  };
  const bornes = (r: Record<number, number>) => `${Math.min(...Object.keys(r).map(Number))}-${Math.max(...Object.keys(r).map(Number))}`;
  if (Object.keys(d.ipc.annees).length < 10 || Object.keys(d.pib.annees).length < 10) return indisponible(dire, 'Déflateurs : séries trop courtes.');
  dire(`Déflateurs de l’INSEE : IPC ${bornes(d.ipc.annees)}, prix du PIB ${bornes(d.pib.annees)}.`);
  return d;
}

export function ecrireDeflateurs(sortie: string, d: Deflateurs): void {
  writeFileSync(join(sortie, 'deflateurs.json'), JSON.stringify(d));
}

// Lancé seul.
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const sortie = join(fileURLToPath(new URL('.', import.meta.url)), '..', 'public', 'territoires');
  const d = await collecterDeflateurs(async (url) => {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`${url} : ${r.status}`);
    return r.text();
  }, console.log);
  if (d) ecrireDeflateurs(sortie, d);
}
