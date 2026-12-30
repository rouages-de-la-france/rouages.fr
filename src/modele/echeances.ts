/**
 * « Les dates à ne pas manquer » (`contenu/echeances.yaml`) : la page
 * `/dates-a-ne-pas-manquer` et un agenda par zone de vacances (`/agenda/….ics`),
 * auquel on s'abonne ou qu'on télécharge.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { nommeUnePersonne } from './civilites.ts';
import { chargerGraphe } from './graphe.ts';

export const GENRES_ECHEANCE = {
  voter: 'Voter',
  impots: 'Impôts',
  ecole: 'École, études',
  vacances: 'Vacances scolaires',
  logement: 'Logement',
  feries: 'Jour férié',
  autre: 'Vie quotidienne',
} as const;

/** Les agendas proposés. « autre » : l'outre-mer, dont les académies fixent leurs vacances. */
export const ZONES = {
  A: { fichier: 'zone-a', nom: 'Zone A' },
  B: { fichier: 'zone-b', nom: 'Zone B' },
  C: { fichier: 'zone-c', nom: 'Zone C' },
  corse: { fichier: 'corse', nom: 'Corse' },
  autre: { fichier: 'outre-mer', nom: 'Outre-mer, sans les vacances' },
} as const;
export type Zone = keyof typeof ZONES;

export interface Echeance {
  id: string;
  nom: string;
  debut: string;
  /** Dernier jour compris. */
  fin?: string;
  genre: keyof typeof GENRES_ECHEANCE;
  /** Les zones concernées ; absent : toute la France. */
  zones?: Zone[];
  texte: string;
  sources: string[];
}
export interface AVenir {
  id: string;
  nom: string;
  genre: keyof typeof GENRES_ECHEANCE;
  texte: string;
  sources: string[];
}
interface Fichier {
  /** Le jour où les dates ont été relues à la source. */
  lu_le: string;
  echeances: Echeance[];
  a_venir: AVenir[];
  zones: Record<string, Zone>;
  /** D'où vient l'académie, donc la zone, de chaque département. */
  sources_zones: string[];
}

let cache: Fichier | null = null;
export function echeances(racine = process.cwd()): Fichier {
  if (cache) return cache;
  const f = parse(readFileSync(join(racine, 'contenu', 'echeances.yaml'), 'utf8')) as Fichier;
  f.echeances.sort((a, b) => a.debut.localeCompare(b.debut) || a.id.localeCompare(b.id));
  return (cache = f);
}

const JOUR = /^\d{4}-\d{2}-\d{2}$/;
const vraiJour = (j: string) => JOUR.test(j) && !Number.isNaN(Date.parse(j)) && new Date(j).toISOString().startsWith(j);

/** Ce que `npm run valider` refuse. */
export function controlerEcheances(f: Fichier = echeances(), sources: ReadonlySet<string> = new Set(chargerGraphe().sources.keys())): string[] {
  const erreurs: string[] = [];
  const vus = new Set<string>();
  if (!vraiJour(f.lu_le)) erreurs.push('contenu/echeances.yaml : « lu_le » s’écrit entre guillemets, AAAA-MM-JJ');
  for (const e of [...f.echeances, ...f.a_venir] as (Echeance & AVenir)[]) {
    const err = (m: string) => erreurs.push(`contenu/echeances.yaml → ${e.id} : ${m}`);
    if (!/^[a-z0-9][a-z0-9-]*$/.test(e.id ?? '')) err('identifiant invalide');
    if (vus.has(e.id)) err('identifiant en double');
    vus.add(e.id);
    if (!e.nom || !e.texte) err('« nom » et « texte » sont requis');
    if (!(e.genre in GENRES_ECHEANCE)) err(`genre « ${e.genre} » inconnu`);
    if (!e.sources?.length) err('au moins une source');
    for (const s of e.sources ?? []) if (!sources.has(s)) err(`source « ${s} » inconnue`);
    for (const z of e.zones ?? []) if (!(z in ZONES)) err(`zone « ${z} » inconnue`);
    if (nommeUnePersonne(`${e.nom} ${e.texte}`)) err('nomme une personne');
  }
  for (const e of f.echeances) {
    if (!vraiJour(e.debut) || (e.fin !== undefined && (!vraiJour(e.fin) || e.fin < e.debut))) erreurs.push(`contenu/echeances.yaml → ${e.id} : dates impossibles`);
    if (e.genre === 'vacances' && !e.zones?.length) erreurs.push(`contenu/echeances.yaml → ${e.id} : des vacances disent leurs zones`);
  }
  for (const s of f.sources_zones) if (!sources.has(s)) erreurs.push(`contenu/echeances.yaml : source « ${s} » inconnue`);
  const deps = [...Array.from({ length: 95 }, (_, i) => String(i + 1).padStart(2, '0')).filter((d) => d !== '20'), '2A', '2B', '971', '972', '973', '974', '976'];
  for (const d of deps) if (!(f.zones[d] in ZONES)) erreurs.push(`contenu/echeances.yaml : le département ${d} n’a pas de zone`);
  return erreurs;
}

/** Ce qui concerne une zone : le national, et ses vacances. */
export const pourLaZone = (liste: Echeance[], zone: Zone) => liste.filter((e) => !e.zones || e.zones.includes(zone));

const echapper = (t: string) => t.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

/** RFC 5545 : une ligne ne dépasse pas 75 octets, la suite commence par une espace. */
export function plier(ligne: string): string {
  const morceaux: string[] = [];
  let courant = '';
  for (const c of ligne) {
    if (Buffer.byteLength(courant + c) > 74) {
      morceaux.push(courant);
      courant = '';
    }
    courant += c;
  }
  return [...morceaux, courant].join('\r\n ');
}

const compact = (j: string) => j.replaceAll('-', '');
const lendemain = (j: string) => new Date(Date.parse(j) + 86400000).toISOString().slice(0, 10);

/** L'agenda d'une zone, au format iCalendar. */
export function agenda(f: Fichier, zone: Zone, base: string): string {
  const page = `${base}/dates-a-ne-pas-manquer`;
  const lignes = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Rouages.fr//Les dates a ne pas manquer//FR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${echapper(`Les dates à ne pas manquer — ${ZONES[zone].nom}`)}`,
    'REFRESH-INTERVAL;VALUE=DURATION:P7D',
    'X-PUBLISHED-TTL:P7D',
    ...pourLaZone(f.echeances, zone).flatMap((e) => [
      'BEGIN:VEVENT',
      `UID:${e.id}@rouages.fr`,
      `DTSTAMP:${compact(f.lu_le)}T000000Z`,
      `DTSTART;VALUE=DATE:${compact(e.debut)}`,
      // La fin d'une journée entière est le lendemain, exclu.
      `DTEND;VALUE=DATE:${compact(lendemain(e.fin ?? e.debut))}`,
      `SUMMARY:${echapper(e.nom)}`,
      `DESCRIPTION:${echapper(`${e.texte}\nLes sources : ${page}#${e.id}`)}`,
      `URL:${page}#${e.id}`,
      // La journée reste libre : c'est un rappel, pas un rendez-vous.
      'TRANSP:TRANSPARENT',
      'END:VEVENT',
    ]),
    'END:VCALENDAR',
  ];
  return `${lignes.map(plier).join('\r\n')}\r\n`;
}
