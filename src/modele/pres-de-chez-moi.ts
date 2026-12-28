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
import { communes, intercommunalite, journalEntier, lienIntercommunalite } from './territoires.ts';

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
    for (const a of v.raa?.actes ?? []) {
      const date = a.publie || a.date;
      // Un acte qui porte sur une personne n'est pas une nouvelle du voisinage.
      if (a.nominatif || !a.objet || date < depuis || date > jour) continue;
      const nature = a.nature.charAt(0).toUpperCase() + a.nature.slice(1);
      faits.set(`${c.code}-raa-${a.numero}-${a.page}`, [
        genre(GENRE_PREFECTURE), date, a.objet, [`${nature} n° ${a.numero}`, a.service].filter(Boolean).join(' · '), a.url ? `${a.url}#page=${a.page}` : '', -1, c.code,
      ]);
    }
    const lues = v.deliberationsLues;
    if (lues?.liste.length) deliberations = true;
    lues?.liste.forEach((x, i) => {
      if (x.seance < depuis || x.seance > jour) return;
      faits.set(`${c.code}-lue-${i}`, [
        genre(GENRE_CONSEIL), x.seance, x.objet, [RESULTAT[x.resultat], x.famille].filter(Boolean).join(' · '), x.url ? `${x.url}#page=${x.page}` : lues.page, -1, c.code,
      ]);
    });
    const s = v.secheresse;
    if (s) eau = { annee: s.annee, au: s.au };
    const jours: [number, number, number] | null = s && [s.jours.alerte, s.jours.renforcee, s.jours.crise];
    liste[c.code] = { g: [...siens], ...(deliberations ? { d: 1 as const } : {}), ...(jours?.some((n) => n > 0) ? { a: jours } : {}) };
  }
  const tries = [...faits.values()].sort((a, b) => b[1].localeCompare(a[1]) || a[0] - b[0] || a[2].localeCompare(b[2], 'fr'));
  return { depuis, jusquau: tries[0]?.[1] ?? '', genres, groupements, faits: tries, communes: liste, eau, prefecture };
}
