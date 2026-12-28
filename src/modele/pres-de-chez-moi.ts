/**
 * Ce qui s'est passé près de chez soi : le journal de la commune et de ses
 * groupements, les actes que la préfecture a publiés sur elle et ce que son
 * conseil a voté, réunis par date. Un fichier par département, que la page
 * `/pres-de-chez-moi` charge pour la commune choisie.
 *
 * Rien n'est collecté ici : tout vient des modèles de la page d'une commune,
 * retraits compris — une délibération ou une annonce retirée à la demande n'y
 * est donc pas davantage.
 */
import { vieLocale } from './fiche-vie.ts';
import { FENETRE_MOIS } from './journal.ts';
import { communes, empreinte, intercommunalite, journalCommune, journalEntier, lienIntercommunalite, type CommuneIndex } from './territoires.ts';

/** Genre (indice), date, intitulé, détail, adresse, auteur (indice, -1 : la commune ou le genre le dit), commune (vide : le groupement entier). */
export type FaitLocal = [genre: number, date: string, quoi: string, detail: string, url: string, par: number, commune: string];

export interface FaitsDuDepartement {
  /** Le premier jour de la fenêtre. */
  depuis: string;
  /** Le fait le plus récent du fichier. */
  jusquau: string;
  genres: string[];
  /** Les groupements : nom, et sa page sur le site quand il en a une. */
  groupements: [nom: string, page: string][];
  faits: FaitLocal[];
  /** Commune → ses groupements, par indice ; `d` : ses délibérations sont connues ; `a` : jours d'alerte, d'alerte renforcée, de crise. */
  communes: Record<string, { g: number[]; d?: 1; a?: [number, number, number] }>;
  /** Les restrictions d'eau : l'année, et le jour de la lecture. */
  eau: { annee: number; au: string } | null;
  /** Le recueil de la préfecture est-il lu ? */
  prefecture: boolean;
}

export const GENRE_CONSEIL = 'Vote du conseil municipal';
export const GENRE_PREFECTURE = 'Acte de la préfecture';

const RESULTAT = { unanimite: 'adoptée à l’unanimité', adoptee: 'adoptée', rejetee: 'rejetée', retiree: 'retirée', '': '' } as const;

/** Le même jour, `FENETRE_MOIS` plus tôt. */
function debut(aujourdhui: Date): string {
  const d = new Date(aujourdhui);
  d.setUTCMonth(d.getUTCMonth() - FENETRE_MOIS);
  return d.toISOString().slice(0, 10);
}

/** Un fait que le journal ne porte pas : un acte de la préfecture, un vote lu dans un compte rendu. */
interface FaitLu {
  /** Stable d'une ingestion à l'autre : c'est l'identité d'une entrée de flux. */
  cle: string;
  genre: string;
  date: string;
  quoi: string;
  detail: string;
  url: string;
}

/** Ce que Rouages.fr a lu sur la commune en plus du journal, sans ordre ; un acte qui porte sur une personne n'est pas une nouvelle du voisinage. */
function faitsLus(v: ReturnType<typeof vieLocale>): FaitLu[] {
  const actes = (v.raa?.actes ?? []).flatMap((a): FaitLu[] => {
    if (a.nominatif || !a.objet) return [];
    const date = a.publie || a.date;
    const nature = a.nature.charAt(0).toUpperCase() + a.nature.slice(1);
    return [{
      cle: `raa-${date}-${a.numero}-${a.page}`, genre: GENRE_PREFECTURE, date, quoi: a.objet,
      detail: [`${nature} n° ${a.numero}`, a.service].filter(Boolean).join(' · '), url: a.url ? `${a.url}#page=${a.page}` : '',
    }];
  });
  const lues = v.deliberationsLues;
  const votes = (lues?.liste ?? []).map((x): FaitLu => ({
    cle: `lue-${x.seance}-${x.page}-${empreinte(x.objet)}`, genre: GENRE_CONSEIL, date: x.seance, quoi: x.objet,
    detail: [RESULTAT[x.resultat], x.famille].filter(Boolean).join(' · '), url: x.url ? `${x.url}#page=${x.page}` : lues!.page,
  }));
  return [...actes, ...votes];
}

/**
 * Combien d'entrées un flux porte. Quinze du journal couvrent plus d'un mois
 * dans la commune la plus active, et chacune pèse trois cents octets dans
 * trente-trois mille flux. Les actes et les votes, que seules quelques communes
 * ont, viennent en plus : un seul conseil peut voter trente délibérations.
 */
const ENTREES_JOURNAL = 15;
const ENTREES_LUES = 40;

/** Les entrées du flux d'une commune : son journal, les actes de la préfecture et les votes du conseil, du plus récent au plus ancien. */
export function faitsDuFlux(c: CommuneIndex): (FaitLu & { par: string | null })[] {
  const lus = faitsLus(vieLocale(c)).filter((f) => /^\d{4}-\d{2}-\d{2}$/.test(f.date));
  return [
    ...journalCommune(c, ENTREES_JOURNAL).map((e) => ({ cle: e.cle, genre: e.genre, date: e.date, quoi: e.quoi, detail: e.detail ?? '', url: e.url ?? '', par: e.par })),
    ...lus.sort((a, b) => b.date.localeCompare(a.date) || a.cle.localeCompare(b.cle)).slice(0, ENTREES_LUES).map((f) => ({ ...f, par: null })),
  ].sort((a, b) => b.date.localeCompare(a.date));
}

export function faitsDuDepartement(dep: string, aujourdhui = new Date()): FaitsDuDepartement {
  const depuis = debut(aujourdhui);
  const jour = aujourdhui.toISOString().slice(0, 10);
  const genres: string[] = [];
  const genre = (g: string) => (genres.includes(g) ? genres.indexOf(g) : genres.push(g) - 1);
  const groupements: [string, string][] = [];
  const rang = new Map<string, number>();
  const groupement = (siren: string, nom: string) => {
    if (!rang.has(siren)) rang.set(siren, groupements.push([nom, intercommunalite(siren) ? lienIntercommunalite(siren) : '']) - 1);
    return rang.get(siren)!;
  };
  // Un fait du groupement revient dans le journal de chacune de ses communes : on ne l'écrit qu'une fois.
  const faits = new Map<string, FaitLocal>();
  const liste: FaitsDuDepartement['communes'] = {};
  let eau: FaitsDuDepartement['eau'] = null;
  let prefecture = false;
  for (const c of communes()) {
    if (c.dep !== dep) continue;
    const siens = new Set<number>();
    let deliberations = false;
    for (const e of journalEntier(c)) {
      const g = e.siren ? groupement(e.siren, e.par ?? '') : -1;
      if (g >= 0) siens.add(g);
      if (e.genre === 'Délibération' && g < 0) deliberations = true;
      if (e.date < depuis || e.date > jour) continue;
      faits.set(e.cle, [genre(e.genre), e.date, e.quoi, e.detail ?? '', e.url ?? '', g, g < 0 ? c.code : '']);
    }
    const v = vieLocale(c);
    if (v.raa) prefecture = true;
    for (const f of faitsLus(v)) {
      if (f.date < depuis || f.date > jour) continue;
      faits.set(`${c.code}-${f.cle}`, [genre(f.genre), f.date, f.quoi, f.detail, f.url, -1, c.code]);
    }
    if (v.deliberationsLues?.liste.length) deliberations = true;
    const s = v.secheresse;
    if (s) eau = { annee: s.annee, au: s.au };
    const jours: [number, number, number] | null = s && [s.jours.alerte, s.jours.renforcee, s.jours.crise];
    liste[c.code] = { g: [...siens], ...(deliberations ? { d: 1 as const } : {}), ...(jours?.some((n) => n > 0) ? { a: jours } : {}) };
  }
  const tries = [...faits.values()].sort((a, b) => b[1].localeCompare(a[1]) || a[0] - b[0] || a[2].localeCompare(b[2], 'fr'));
  return { depuis, jusquau: tries[0]?.[1] ?? '', genres, groupements, faits: tries, communes: liste, eau, prefecture };
}
