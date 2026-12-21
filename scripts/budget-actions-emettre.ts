/**
 * Le dépensé de l'État, action par action, en crédits de paiement, budget
 * général seul, d'après les lois de règlement (PLR) publiées en données
 * ouvertes et, faute de mieux pour les années récentes, d'après les budgets
 * verts. Les montants sont en euros ; les sous-actions sont additionnées à
 * leur action, et le code d'action est ramené à deux chiffres (« 105-01 »,
 * « 1 », « 01 » → « 01 »).
 *
 * Les sources, année par année (data.economie.gouv.fr sauf mention) :
 *
 * - **2010** : `execution-2010-du-budget-general-en-cp` (action × titre,
 *   colonne `total_general`). Le jeu ne nomme pas la mission : on la prend à
 *   `execution-du-budget-de-letat-2010-par-ministere`, dont le total du
 *   budget général sert aussi de référence.
 * - **2011** : `execution-2011-du-budget-general-en-cp` ; référence, le même
 *   exercice par ministère (`execution-du-budget-de-letat-2011-par-ministere-budget-general-en-cp`).
 * - **2012** : `execution-2012-du-budget-de-letat-en-cp-suivant-la-nomenclature-mission-programm`
 *   (colonnes `t1` à `t7`) ; référence, le même PLR par catégorie
 *   (`…-en-ae-et-cp-suivant-la-nomenclature-mission-pr`). Ces deux jeux
 *   portent aussi les comptes spéciaux, sans colonne pour les distinguer.
 * - **2013** et **2014** : pièces CSV (cp1252, quatre lignes d'en-tête,
 *   « Type Budget All ») de `execution-2013-du-budget-de-letat-en-cp-et-ae-`
 *   et de `plr-2014-donnees-de-lexecution-2015-…` — ce dernier titre dit 2015,
 *   ses fichiers disent « GESTION 2014 » : c'est l'exécution 2014.
 * - **2015 à 2017** : sur data.gouv.fr seulement, jeux
 *   `57559e6c88ee382aa2640390`, `595e006288ee3831bd5f689f`,
 *   `5b116de2c751df6f660cccab`, pièce `PLR20xx-Exec-Msn_CP-BG.csv`.
 *   **Ce lecteur n'a pas pu être essayé** : le 9 décembre 2026,
 *   www.data.gouv.fr et static.data.gouv.fr coupaient toutes les connexions
 *   depuis l'environnement de développement. Il suppose le format des
 *   pièces 2013-2014 (même producteur, même nommage) et cherche l'en-tête par
 *   ses colonnes plutôt que par sa place. Une année qui ne se lit pas reste
 *   absente, et la collecte le dit ; la réingestion en CI les lira.
 * - **2018** : `projet-de-loi-de-reglement-2019-plr-20190` (titre « PLR
 *   2018 », sous-action × catégorie, `type_de_budget_hors_budgets_annexes`
 *   = BG).
 * - **2019** et **2020** : pièce `PLR20xx-Credits_Destination_Nature.xls`
 *   de `projet-de-loi-de-reglement-2019-plr-20192` et de
 *   `projet-de-loi-de-reglement-2020-plr-2020` (codes seuls ; les libellés
 *   viennent de `PLR20xx-Nomenclature.xls`). Le fichier 2020 se termine par
 *   une ligne de total sans `typeBudget` (748 Md€) : elle est écartée.
 * - **2022 à 2024** : la colonne `execution_N_cp` du budget vert le plus
 *   récent qui donne l'année (PLF 2024, 2025, 2026). Ce sont des montants
 *   **retraités au format du PLF suivant**. Les lignes par action portent le
 *   titre 2 entier : la contribution au CAS Pensions est retirée à part, sur
 *   des lignes sans action (`code_depense` « T2_CAS » par programme en 2023
 *   et 2024, une ligne globale de −43,7 Md€ en 2022), comme les mesures de
 *   périmètre (« MP/MT ») et les fonds de concours (« FDC/ADP »). Le budget
 *   vert ne porte pas les remboursements et dégrèvements (200, 201) ni la
 *   dette (117, 355, 369). Rapprochées des annexes 1 des PLRG (dépenses
 *   constatées), ces cinq programmes mis à part, les actions restent en
 *   dessous des comptes de 2,1 % en 2023 et de 1,9 % en 2024, et une
 *   vingtaine de programmes s'écartent de plus de 1 % (203 : −4,3 Md€ ;
 *   345 : −2,3 et −3,2 ; 174 ; 217 ; 135 : +1,2 et +1,4…). Ni les mesures de
 *   périmètre, ni les fonds de concours du budget vert ou du PLRG ne
 *   referment ces écarts (essais du 10 décembre 2026), et 2022 n'a pas de
 *   comptes par programme en données ouvertes. Ces années restent donc dans
 *   `absentes`.
 *
 * Le budget général se distingue, dans les jeux qui mêlent les budgets, par
 * le numéro de programme : sous 600 le budget général, 6xx les budgets
 * annexes, 7xx les comptes d'affectation spéciale, 8xx les comptes de
 * concours financiers. Sur 2013 et 2014, ce filtre retrouve le total de la
 * situation mensuelle à l'euro près.
 *
 * Absentes : 2006 à 2009 (aucune donnée ouverte trouvée), 2021 (ni PLR ni
 * budget vert PLF 2023 sur data.economie.gouv.fr), 2025 (le PLRG ne descend
 * pas à l'action, et le budget vert du PLF 2027 n'est pas paru).
 *
 * Les contrôles. Le total du budget général d'une année doit tomber à ±2 %
 * de sa référence :
 *
 * - de 2013 à 2025, les dépenses brutes de la situation mensuelle de
 *   décembre (`budget-etat-execution.json`) : dépenses nettes, plus les
 *   remboursements et dégrèvements d'impôts d'État, plus — jusqu'en 2020,
 *   quand la situation les retirait aussi des dépenses nettes — ceux
 *   d'impôts locaux (la règle que `budget-programmes-emettre.ts` a constatée) ;
 * - de 2010 à 2012, une autre pièce du même PLR (par ministère ou par
 *   catégorie) : un contrôle de cohérence, pas une source indépendante.
 *
 * Pour 2019 et 2020, chaque programme est aussi comparé au dépensé de
 * `budget-etat-programmes.json` (synthèse des RAP). Une année qui échoue
 * n'est pas écrite : elle passe dans `absentes`, avec l'écart.
 *
 * Lancé seul — `NODE_USE_ENV_PROXY=1 npx tsx scripts/budget-actions-emettre.ts`
 * —, il réécrit `public/territoires/budget-etat-actions.json`.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import XLSX from 'xlsx';
import type { BudgetActions } from '../src/modele/budget-etat.ts';

const PORTAIL = 'https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets';
const DATAGOUV = 'https://www.data.gouv.fr/api/2/datasets';
/** L'écart admis entre le total du budget général et sa référence. */
const TOLERANCE = 0.02;

type LireJson = (url: string) => Promise<unknown>;
type LireOctets = (url: string) => Promise<ArrayBuffer>;

/** Une ligne lue : un programme, une action, un montant. */
interface Ligne {
  programme: number;
  libelleProgramme: string | null;
  mission: string | null;
  action: string;
  libelleAction: string | null;
  cp: number;
}
interface Annee {
  annee: number;
  nature: string;
  source: { jeu: string; piece?: string };
  lignes: Ligne[];
  /** Les lignes laissées de côté, comptées pour le dire. */
  ecartees: number;
  reference?: number;
}

const PLR = 'PLR';
const VERT = 'budget vert (retraité au format du PLF suivant)';

const propre = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim();
const nombre = (s: unknown) => {
  if (typeof s === 'number') return Number.isFinite(s) ? s : 0;
  const t = String(s ?? '').replace(/[\s  ]/g, '').replace(',', '.');
  return t && Number.isFinite(Number(t)) ? Number(t) : 0;
};
/** « 105-01 », « 105-01-02 », « 1 », « 01 » → « 01 » ; null si rien de lisible. */
export function codeAction(brut: unknown, programme?: number): string | null {
  let s = propre(brut);
  if (!s) return null;
  if (programme !== undefined) s = s.replace(new RegExp(`^0*${programme}-`), '');
  const m = /^(\d{1,2})(?:-\d+)*$/.exec(s);
  return m ? m[1].padStart(2, '0') : null;
}
const numeroProgramme = (brut: unknown) => {
  const m = /^P?0*(\d{1,3})(?:\.0+)?$/.exec(propre(brut));
  return m ? Number(m[1]) : null;
};
const budgetGeneral = (p: number) => p > 0 && p < 600;

/**
 * Les rangs d'un CSV à point-virgule. Un champ entre guillemets peut contenir
 * un point-virgule, un guillemet doublé ou un saut de ligne : l'en-tête du PLR
 * 2017 écrit « "EXEC CP 2017⏎RAP 2017" » sur deux lignes.
 */
export function rangsCsv(texte: string): string[][] {
  const rangs: string[][] = [];
  let rang: string[] = [];
  let champ = '';
  let cite = false;
  for (let i = 0; i < texte.length; i++) {
    const c = texte[i];
    if (cite) {
      if (c === '"' && texte[i + 1] === '"') {
        champ += '"';
        i++;
      } else if (c === '"') cite = false;
      else champ += c;
    } else if (c === '"' && champ === '') cite = true;
    else if (c === ';') {
      rang.push(champ);
      champ = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && texte[i + 1] === '\n') i++;
      rang.push(champ);
      rangs.push(rang);
      rang = [];
      champ = '';
    } else champ += c;
  }
  if (champ || rang.length) {
    rang.push(champ);
    rangs.push(rang);
  }
  return rangs;
}

/** Un CSV de PLR : cp1252, point-virgule, l'en-tête quelque part dans les premières lignes. */
function tableauCsv(octets: ArrayBuffer): Record<string, string>[] {
  const b = Buffer.from(octets);
  let texte: string;
  try {
    texte = new TextDecoder('utf-8', { fatal: true }).decode(b).replace(/^﻿/, '');
  } catch {
    texte = new TextDecoder('windows-1252').decode(b);
  }
  const rangs = rangsCsv(texte).filter((r) => r.some((c) => c.trim())).map((r) => r.map(propre));
  const i = rangs.findIndex((r) => r.includes('Programme') && r.some((c) => /^Action$/i.test(c)));
  if (i < 0) throw new Error('en-tête introuvable (colonnes « Programme » et « Action »)');
  const tete = rangs[i];
  return rangs.slice(i + 1).map((r) => Object.fromEntries(tete.map((h, j) => [h, r[j] ?? ''])));
}

/**
 * Les pièces 2013-2016 : Mission ; Programme ; Libellé programme ; Action ;
 * Libellé action ; T1…T7 ; Total général. Celle de 2017 met les codes à part
 * (« Code Programme », « Code Action », le libellé sous « Programme » et
 * « Action ») et descend à la sous-action et à la catégorie, avec une seule
 * colonne de montant, « EXEC CP 2017 RAP 2017 » : ses lignes s'additionnent
 * par action.
 */
export function lireCsvPlr(octets: ArrayBuffer): { lignes: Ligne[]; ecartees: number } {
  const lignes: Ligne[] = [];
  let ecartees = 0;
  for (const r of tableauCsv(octets)) {
    const codes = 'Code Programme' in r;
    const p = numeroProgramme(codes ? r['Code Programme'] : r.Programme);
    const a = p === null ? null : codeAction(codes ? r['Code Action'] : r.Action, p);
    // Une ligne de total ou de sous-total n'a pas de numéro de programme lisible.
    if (p === null || a === null) {
      ecartees++;
      continue;
    }
    if (!budgetGeneral(p)) continue;
    const exec = Object.keys(r).find((k) => /^EXEC CP\b/i.test(k));
    const total =
      'Total général' in r ? nombre(r['Total général']) : exec ? nombre(r[exec]) : ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'].reduce((s, t) => s + nombre(r[t]), 0);
    const libelleProgramme = propre(codes ? r.Programme : r['Libellé programme']) || null;
    const libelleAction = propre(codes ? r.Action : r['Libellé action']) || null;
    lignes.push({ programme: p, libelleProgramme, mission: propre(r.Mission) || null, action: a, libelleAction, cp: total });
  }
  return { lignes, ecartees };
}

export async function collecterActions(lireJson: LireJson, lireOctets: LireOctets, dire: (m: string) => void, sortie?: string): Promise<BudgetActions> {
  const exporter = async (id: string, where?: string) => {
    const q = where ? `?${new URLSearchParams({ where })}` : '';
    return (await lireJson(`${PORTAIL}/${id}/exports/json${q}`)) as Record<string, unknown>[];
  };
  const piece = async (id: string, motif: RegExp) => {
    const r = (await lireJson(`${PORTAIL}/${id}/attachments`)) as { attachments?: { metas: { title: string; url: string } }[] };
    const p = r.attachments?.map((a) => a.metas).find((m) => motif.test(m.title));
    if (!p) throw new Error(`${id} : pièce ${motif} introuvable`);
    return p;
  };

  const annees: Annee[] = [];
  const absentes: BudgetActions['absentes'] = [
    ...[2006, 2007, 2008, 2009].map((annee) => ({ annee, motif: 'aucune donnée ouverte de l’exécution par action trouvée (avant les jeux de 2010)' })),
    { annee: 2021, motif: 'ni loi de règlement en données ouvertes ni budget vert du PLF 2023 sur data.economie.gouv.fr' },
    { annee: 2025, motif: 'le PLRG 2025 ne descend pas à l’action, et le budget vert du PLF 2027 n’est pas paru' },
  ];
  const essayer = async (annee: number, f: () => Promise<Annee>) => {
    try {
      const a = await f();
      annees.push(a);
      dire(`${annee} : ${a.lignes.length} lignes lues${a.ecartees ? `, ${a.ecartees} écartée${a.ecartees > 1 ? 's' : ''} (totaux, lignes sans programme)` : ''}.`);
    } catch (e) {
      const motif = 'la source n’a pas pu être lue à la dernière collecte';
      absentes.push({ annee, motif });
      dire(`${annee} : ${motif} (${(e as Error).message})`);
    }
  };
  const somme = (lignes: Record<string, unknown>[], f: (l: Record<string, unknown>) => number) => lignes.reduce((s, l) => s + f(l), 0);

  // 2010 : la mission vient du jeu par ministère, qui donne aussi la référence.
  await essayer(2010, async () => {
    const jeu = 'execution-2010-du-budget-general-en-cp';
    const parMinistere = await exporter('execution-du-budget-de-letat-2010-par-ministere', `type_de_budget="Budget général"`);
    const missions = new Map(parMinistere.map((l) => [Number(l.code_programme), propre(l.mission)]));
    const lignes: Ligne[] = [];
    let ecartees = 0;
    for (const l of await exporter(jeu)) {
      const p = numeroProgramme(l.pgm);
      const a = p === null ? null : codeAction(l.action, p);
      if (p === null || a === null) {
        ecartees++;
        continue;
      }
      lignes.push({ programme: p, libelleProgramme: propre(l.libelle_pgm) || null, mission: missions.get(p) ?? null, action: a, libelleAction: propre(l.libelle_action) || null, cp: nombre(l.total_general) });
    }
    return { annee: 2010, nature: PLR, source: { jeu }, lignes, ecartees, reference: somme(parMinistere, (l) => nombre(l.consommation_cp)) };
  });

  await essayer(2011, async () => {
    const jeu = 'execution-2011-du-budget-general-en-cp';
    const lignes: Ligne[] = [];
    let ecartees = 0;
    for (const l of await exporter(jeu)) {
      const p = numeroProgramme(l.programme);
      const a = p === null ? null : codeAction(l.action, p);
      if (p === null || a === null) {
        ecartees++;
        continue;
      }
      lignes.push({ programme: p, libelleProgramme: propre(l.libelle_programme) || null, mission: propre(l.mission) || null, action: a, libelleAction: propre(l.libelle_action) || null, cp: nombre(l.total_general) });
    }
    const reference = somme(await exporter('execution-du-budget-de-letat-2011-par-ministere-budget-general-en-cp'), (l) => nombre(l.total_general));
    return { annee: 2011, nature: PLR, source: { jeu }, lignes, ecartees, reference };
  });

  await essayer(2012, async () => {
    const jeu = 'execution-2012-du-budget-de-letat-en-cp-suivant-la-nomenclature-mission-programm';
    const lignes: Ligne[] = [];
    let ecartees = 0;
    for (const l of await exporter(jeu)) {
      const p = numeroProgramme(l.programme);
      const a = p === null ? null : codeAction(l.action, p);
      if (p === null || a === null) {
        ecartees++;
        continue;
      }
      if (!budgetGeneral(p)) continue;
      const cp = ['t1', 't2', 't3', 't4', 't5', 't6', 't7'].reduce((s, t) => s + nombre(l[t]), 0);
      lignes.push({ programme: p, libelleProgramme: propre(l.libelle_programme) || null, mission: propre(l.mission) || null, action: a, libelleAction: propre(l.libelle_action) || null, cp });
    }
    const parCategorie = await exporter('execution-2012-du-budget-de-letat-en-ae-et-cp-suivant-la-nomenclature-mission-pr');
    const reference = somme(parCategorie, (l) => (budgetGeneral(numeroProgramme(l.programme) ?? 0) ? nombre(l.cp) : 0));
    return { annee: 2012, nature: PLR, source: { jeu }, lignes, ecartees, reference };
  });

  for (const [annee, jeu, motif] of [
    [2013, 'execution-2013-du-budget-de-letat-en-cp-et-ae-', /en CP suivant la nomenclature Mission/i],
    [2014, 'plr-2014-donnees-de-lexecution-2015-publiees-dans-les-annexes-rap-du-projet-de-l', /Exec-Msn_CP/i],
  ] as const) {
    await essayer(annee, async () => {
      const p = await piece(jeu, motif);
      return { annee, nature: PLR, source: { jeu, piece: p.title }, ...lireCsvPlr(await lireOctets(p.url)) };
    });
  }

  // 2015 à 2017 : data.gouv.fr, par son API, puis la pièce elle-même.
  for (const [annee, jeu] of [
    [2015, '57559e6c88ee382aa2640390'],
    [2016, '595e006288ee3831bd5f689f'],
    [2017, '5b116de2c751df6f660cccab'],
  ] as const) {
    await essayer(annee, async () => {
      const r = (await lireJson(`${DATAGOUV}/${jeu}/resources/?page_size=100`)) as { data?: { title: string; url: string }[] };
      const p = r.data?.find((x) => /Exec-Msn_CP-BG\.csv$/i.test(x.url));
      if (!p) throw new Error(`data.gouv.fr ${jeu} : pièce Exec-Msn_CP-BG.csv introuvable`);
      const nom = p.url.split('/').pop() ?? p.title;
      return { annee, nature: PLR, source: { jeu: `data.gouv.fr ${jeu}`, piece: nom }, ...lireCsvPlr(await lireOctets(p.url)) };
    });
  }

  await essayer(2018, async () => {
    const jeu = 'projet-de-loi-de-reglement-2019-plr-20190';
    const lignes: Ligne[] = [];
    let ecartees = 0;
    for (const l of await exporter(jeu, `type_de_budget_hors_budgets_annexes="BG"`)) {
      const p = numeroProgramme(l.code_programme);
      const a = p === null ? null : codeAction(l.code_action, p);
      if (p === null || a === null) {
        ecartees++;
        continue;
      }
      lignes.push({ programme: p, libelleProgramme: propre(l.programme) || null, mission: propre(l.mission) || null, action: a, libelleAction: propre(l.action) || null, cp: nombre(l.exec_cp_2018_rap_2018) });
    }
    return { annee: 2018, nature: PLR, source: { jeu }, lignes, ecartees };
  });

  for (const [annee, jeu] of [
    [2019, 'projet-de-loi-de-reglement-2019-plr-20192'],
    [2020, 'projet-de-loi-de-reglement-2020-plr-2020'],
  ] as const) {
    await essayer(annee, async () => {
      const credits = await piece(jeu, /Credits_Destination_Nature\.xls$/i);
      const nomenclature = await piece(jeu, /Nomenclature\.xls$/i);
      const feuille = (octets: ArrayBuffer) => {
        const c = XLSX.read(Buffer.from(octets));
        return XLSX.utils.sheet_to_json<unknown[]>(c.Sheets[c.SheetNames[0]], { header: 1, blankrows: false, defval: null });
      };
      // La nomenclature : type de ligne, budget, code, mission, ministère, libellé.
      const libelles = new Map<string, string>();
      const missionDu = new Map<number, string>();
      for (const r of feuille(await lireOctets(nomenclature.url)).slice(1)) {
        const type = propre(r[0]);
        if (propre(r[1]) !== 'BG') continue;
        libelles.set(`${type}|${propre(r[2])}`, propre(r[5]));
        if (type === 'PGM') missionDu.set(Number(r[2]), propre(r[3]));
      }
      const rangs = feuille(await lireOctets(credits.url));
      const tete = (rangs[0] ?? []).map(propre);
      const col = (nom: string) => {
        const i = tete.indexOf(nom);
        if (i < 0) throw new Error(`${credits.title} : colonne « ${nom} » introuvable`);
        return i;
      };
      const [cBudget, cProgramme, cAction, cCp] = [col('typeBudget'), col('programme'), col('action'), col('CP EXEC')];
      const lignes: Ligne[] = [];
      let ecartees = 0;
      for (const r of rangs.slice(1)) {
        // La ligne de total de 2020 n'a ni budget ni programme.
        if (propre(r[cBudget]) !== 'BG') {
          if (!propre(r[cBudget])) ecartees++;
          continue;
        }
        const p = numeroProgramme(r[cProgramme]);
        const a = p === null ? null : codeAction(r[cAction], p);
        if (p === null || a === null) {
          ecartees++;
          continue;
        }
        const m = missionDu.get(p);
        lignes.push({
          programme: p,
          libelleProgramme: libelles.get(`PGM|${p}`) ?? null,
          mission: m ? (libelles.get(`MSN|${m}`) ?? null) : null,
          action: a,
          libelleAction: libelles.get(`ACT|${p}-${a}`) ?? null,
          cp: nombre(r[cCp]),
        });
      }
      return { annee, nature: PLR, source: { jeu, piece: credits.title }, lignes, ecartees };
    });
  }

  // 2022 à 2024 : le budget vert le plus récent qui donne l'exécution de l'année.
  for (const [annee, jeu] of [
    [2022, 'budgetvert_plf2024_opendata_vf'],
    [2023, 'plf25-budget-vert'],
    [2024, 'plf-2026-budget-vert'],
  ] as const) {
    await essayer(annee, async () => {
      const lignes: Ligne[] = [];
      let ecartees = 0;
      for (const l of await exporter(jeu, `type_depense="Crédits budgétaires"`)) {
        const p = numeroProgramme(l.numero_programme);
        // Les retraitements sans programme (neutralisations) et les prélèvements sur recettes n'ont pas d'action.
        if (p === null) {
          ecartees++;
          continue;
        }
        if (!budgetGeneral(p)) continue;
        const a = codeAction(l.code_action ?? l.code_action_si_credit_budgetaire, p);
        if (a === null) {
          ecartees++;
          continue;
        }
        lignes.push({ programme: p, libelleProgramme: propre(l.programme) || null, mission: propre(l.mission) || null, action: a, libelleAction: propre(l.action_si_credit_budgetaire) || null, cp: nombre(l[`execution_${annee}_cp`]) });
      }
      return { annee, nature: VERT, source: { jeu }, lignes, ecartees };
    });
  }

  // Les références de 2013 à 2025 : la situation mensuelle de décembre, en dépenses brutes.
  const lire = (nom: string) => (sortie && existsSync(join(sortie, nom)) ? JSON.parse(readFileSync(join(sortie, nom), 'utf8')) : null);
  const execution = lire('budget-etat-execution.json') as { lignes: { ligne: string; execution: Record<string, number> }[] } | null;
  const ligneSmb = (nom: string) => execution?.lignes.find((l) => l.ligne === nom)?.execution ?? {};
  const nettes = ligneSmb('Total dépenses nettes du budget général');
  const rdEtat = ligneSmb("Remboursements et dégrèvements d'impôts d'Etat");
  const rdLocaux = ligneSmb("Remboursements et dégrèvements d'impôts locaux");
  const brutes = (annee: number) => {
    const [n, e, l] = [nettes[annee], rdEtat[annee], rdLocaux[annee]];
    if (n === undefined || e === undefined) return undefined;
    if (annee > 2020) return n + e;
    return l === undefined ? undefined : n + e + l;
  };
  const programmesRap = lire('budget-etat-programmes.json') as { programmes: { numero: number; categorie: string; annees: Record<string, (number | null)[]> }[] } | null;

  const programmes: BudgetActions['programmes'] = {};
  const controles: BudgetActions['controles'] = {};
  const natures: BudgetActions['natures'] = {};
  const sources: BudgetActions['sources'] = {};
  const retenues: number[] = [];
  const mission: Record<number, [number, string]> = {};

  for (const a of annees.sort((x, y) => x.annee - y.annee)) {
    const totalBG = Math.round(a.lignes.reduce((s, l) => s + l.cp, 0));
    const reference = a.reference ?? brutes(a.annee);
    const ecart = reference === undefined ? undefined : (totalBG - reference) / reference;
    if (ecart !== undefined && Math.abs(ecart) > TOLERANCE) {
      const motif = `le total par action (${Math.round(totalBG / 1e9)} Md€) ne retrouve pas celui des comptes de l’année (${Math.round(reference! / 1e9)} Md€, écart de ${Math.abs(Math.round(ecart * 100))} %)${/budget vert/i.test(a.nature) ? ' : ces chiffres viennent du budget vert, qui laisse de côté la dette et les remboursements d’impôts et range autrement une vingtaine de programmes, sans que l’écart se mesure' : ''}`;
      absentes.push({ annee: a.annee, motif });
      dire(`${a.annee} : ${motif}`);
      continue;
    }
    // 2019 et 2020 : programme par programme, contre la synthèse des RAP.
    const parProgramme = new Map<number, number>();
    for (const l of a.lignes) parProgramme.set(l.programme, (parProgramme.get(l.programme) ?? 0) + l.cp);
    const divergents: string[] = [];
    for (const p of programmesRap?.programmes ?? []) {
      const depense = p.categorie === 'Budget général' ? p.annees[a.annee]?.[7] : null;
      if (typeof depense !== 'number') continue;
      const ici = parProgramme.get(p.numero) ?? 0;
      if (Math.abs(ici - depense) > Math.max(1e6, 0.001 * Math.abs(depense))) divergents.push(`${p.numero} (${Math.round(ici)} ≠ ${depense})`);
    }
    if (divergents.length) {
      const motif = `contrôle échoué : ${divergents.length} programme${divergents.length > 1 ? 's' : ''} différent${divergents.length > 1 ? 's' : ''} de la synthèse des RAP — ${divergents.slice(0, 5).join(', ')}`;
      absentes.push({ annee: a.annee, motif });
      dire(`${a.annee} : ${motif}`);
      continue;
    }

    retenues.push(a.annee);
    natures[a.annee] = a.nature;
    sources[a.annee] = a.source;
    controles[a.annee] = { totalBG, ...(reference !== undefined ? { reference: Math.round(reference), ecart: Math.round(ecart! * 1e5) / 1e5 } : {}) };
    for (const l of a.lignes) {
      const p = (programmes[l.programme] ??= { mission: '', missions: {}, libelles: {}, actions: {} });
      if (l.libelleProgramme) p.libelles[a.annee] = l.libelleProgramme;
      // Et celle de chaque année : un programme change parfois de mission, et la série de la mission le dit.
      if (l.mission) p.missions![a.annee] = l.mission;
      // La mission de l'année la plus récente qui la nomme.
      if (l.mission && (mission[l.programme]?.[0] ?? 0) <= a.annee) mission[l.programme] = [a.annee, l.mission];
      const act = (p.actions[l.action] ??= { libelles: {}, cp: {} });
      if (l.libelleAction) act.libelles[a.annee] = l.libelleAction;
      act.cp[a.annee] = (act.cp[a.annee] ?? 0) + l.cp;
    }
    dire(`${a.annee} : budget général ${(totalBG / 1e9).toFixed(2)} Md€${reference !== undefined ? `, référence ${(reference / 1e9).toFixed(2)} Md€ (écart ${(ecart! * 100).toFixed(3)} %)` : ', sans référence'}.`);
  }
  for (const [n, p] of Object.entries(programmes)) {
    p.mission = mission[Number(n)]?.[1] ?? '';
    for (const act of Object.values(p.actions)) for (const k of Object.keys(act.cp)) act.cp[Number(k)] = Math.round(act.cp[Number(k)]);
  }

  return {
    maj: new Date().toISOString().slice(0, 10),
    annees: retenues,
    natures,
    sources,
    absentes: absentes.sort((x, y) => x.annee - y.annee),
    programmes,
    controles,
  };
}

export function ecrireActions(sortie: string, d: BudgetActions): void {
  writeFileSync(join(sortie, 'budget-etat-actions.json'), JSON.stringify(d));
}

// Lancé seul (Node ne passe par le mandataire de l'environnement qu'avec NODE_USE_ENV_PROXY=1).
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const sortie = join(fileURLToPath(new URL('.', import.meta.url)), '..', 'public', 'territoires');
  if (!existsSync(sortie)) throw new Error('public/territoires absent');
  const obstine = async (url: string): Promise<Response> => {
    let derniere: unknown;
    for (let i = 0; i < 4; i++) {
      try {
        const r = await fetch(url, { signal: AbortSignal.timeout(300_000) });
        if (r.ok) return r;
        derniere = new Error(`${url} : ${r.status}`);
      } catch (e) {
        derniere = e;
      }
      await new Promise((ok) => setTimeout(ok, 2000 * (i + 1)));
    }
    throw derniere;
  };
  const d = await collecterActions(
    async (url) => (await obstine(url)).json(),
    async (url) => (await obstine(url)).arrayBuffer(),
    console.log,
    sortie,
  );
  ecrireActions(sortie, d);
  console.log(`budget-etat-actions.json : ${d.annees.join(', ')} ; absentes : ${d.absentes.map((a) => a.annee).join(', ')}`);
}
