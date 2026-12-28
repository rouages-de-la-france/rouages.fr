/**
 * À qui s'adresser : le téléphone, le courriel, le site, le formulaire et les
 * horaires de chaque intercommunalité, département et région, d'après
 * l'Annuaire de l'administration de service-public.fr — la source des mairies
 * (`mairies-emettre.ts`).
 *
 * La page d'une commune disait qui exerce une compétence sans dire comment le
 * joindre. L'annuaire a une fiche pour chaque intercommunalité à fiscalité
 * propre, et pour les départements et les régions, sauf une ; il n'en a pour
 * aucun syndicat (28 décembre 2026).
 *
 * **Les syndicats** viennent donc d'ailleurs, et la page le dit :
 * - le téléphone et le courriel du siège déclarés à BANATIC, dans l'export
 *   national que l'ingestion lit déjà. Ce registre vieillit : là où l'annuaire
 *   permet de le contrôler — les intercommunalités —, 893 numéros sur 1 021
 *   sont les mêmes (87 %) ;
 * - le site internet que BANATIC ou SINOE (ADEME, pour les déchets) donne ;
 * - le téléphone que le syndicat donne dans un avis de marché récent, qui confirme
 *   celui de BANATIC, ou s'affiche à côté (`boamp-telephones.ts`) ;
 * - `VERIFIES`, un numéro relevé à la main sur le site de la structure quand
 *   celui de BANATIC est faux.
 * L'export contient aussi le nom des présidents : on ne le lit pas.
 *
 * Ce sont des coordonnées d'institutions : une adresse qui nomme une personne
 * n'est pas reprise (`nominative`, dans `acheteurs-contacts.ts`), ni une fiche
 * que l'annuaire ne diffuse pas.
 *
 * Lancé seul — `npx tsx scripts/contacts-emettre.ts` —, il réécrit
 * `public/territoires/contacts.json`.
 */
import { spawn } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { COLLECTIVITES_SIRENS } from '../src/modele/collectivites-sirens.ts';
import type { ContactStructure } from '../src/modele/contacts.ts';
import { meilleurAvis, telephonesDesAvis, type AvisTelephone } from './boamp-telephones.ts';
import { ANNUAIRE, nominative, prenomsConnus } from './acheteurs-contacts.ts';
import { acteursSinoe } from './dechets-collecte-emettre.ts';
import { indisponible } from './echecs.ts';
import { adresseWeb, horaires } from './mairies-emettre.ts';
import { telechargerSiAbsent } from './par-departement.ts';

const URL_CONTACTS =
  `${ANNUAIRE}/exports/json?select=nom,siren,siret,pivot,telephone,adresse_courriel,site_internet,formulaire_contact,plage_ouverture,url_service_public,statut_de_diffusion` +
  `&where=${encodeURIComponent('siren is not null and not pivot like "mairie" and not pivot like "ccas"')}`;

type Fiche = Record<
  'nom' | 'siren' | 'siret' | 'pivot' | 'telephone' | 'adresse_courriel' | 'site_internet' | 'formulaire_contact' | 'plage_ouverture' | 'url_service_public',
  string | null
> & { statut_de_diffusion: string | boolean | null };

export interface Contacts {
  maj: string;
  c: Record<string, ContactStructure>;
}

/** Les groupements que le site connaît : ceux des fichiers `dep/XX.json`. */
function groupements(sortie: string): Set<string> {
  const s = new Set<string>();
  for (const f of readdirSync(join(sortie, 'dep'))) {
    if (!/^(\d{2,3}|2[AB])\.json$/.test(f)) continue;
    for (const g of (JSON.parse(readFileSync(join(sortie, 'dep', f), 'utf8')) as { g: [string][] }).g) s.add(g[0]);
  }
  return s;
}

const premiereValeur = (champ: string | null): string => {
  try {
    const v = JSON.parse(champ ?? '[]') as { valeur?: string }[];
    return v.map((x) => (x.valeur ?? '').trim()).find(Boolean) ?? '';
  } catch {
    return '';
  }
};
const web = (u: string | null) => adresseWeb(JSON.stringify([{ valeur: u ?? '' }]));
/** « +33470595050 » → « 04 70 59 50 50 » ; un numéro court ou déjà écrit reste tel quel. */
export const telephone = (t: string) => {
  const n = t.replace(/^\+33\s*\(?0?\)?\s*/, '0').replace(/[\s.]/g, '');
  return /^0\d{9}$/.test(n) ? n.replace(/(\d{2})(?=\d)/g, '$1 ') : t;
};

/**
 * Un numéro relevé sur le site de la structure, qui remplace celui de BANATIC.
 * Chaque ligne dit où et quand il a été lu.
 */
const VERIFIES: Record<string, { tel: string }> = {
  // SICTOM Sud-Allier : https://www.sictomsudallier.fr/, lu le 28 décembre 2026.
  '250300050': { tel: '04 70 45 51 67' },
};

/**
 * Dans BANATIC, l'adresse est parfois celle d'un agent, sans prénom que le
 * filtre commun reconnaisse (« j.martin@… ») : on ne garde que celle qui
 * commence par un mot d'institution.
 */
const INSTITUTION =
  /^(mairie|commune|ville|contact|accueil|secretariat|info|courrier|direction|administration|finances|comptabilite|syndicat|synd|bureau|service|eau|ecole|college|dechets|sictom|sirtom|smictom|sitom|siaep|siae|siep|siea|sivos|sivom|sivu|sirp|sipr|rpi|smaep|smep|petr|pays|sde\d|sded|sdee|cc[.-]|si[.-]|sie[.-]|sm[.-])[^@]*@/;

/** « www.sictom.fr » → « http://www.sictom.fr » : les deux registres écrivent l'adresse sans protocole. */
const complete = (u: string) => (!u || /^https?:\/\//i.test(u) ? u : `http://${u}`);

/** Le siège de chaque groupement, tel qu'il l'a déclaré à BANATIC. */
interface Siege {
  nom: string;
  tel: string;
  courriel: string;
  site: string;
}

/** L'export national de BANATIC : 1,4 Go de XML, lus en flux, une ligne par membre d'un groupement. */
async function siegesBanatic(chemin: string): Promise<Map<string, Siege>> {
  const flux = spawn('unzip', ['-p', chemin, 'xl/worksheets/sheet1.xml']);
  const fini = new Promise<void>((ok, ko) => {
    flux.on('error', () => ko(new Error('« unzip » est requis pour lire l’export BANATIC')));
    flux.on('close', () => ok());
  });
  const clair = (t: string) =>
    t.replace(/&#0?39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim();
  const cellule = (ligne: string, colonne: string) => {
    const m = new RegExp(`<c r="${colonne}\\d+"[^>]*>(?:<is>)?<(?:t|v)[^>]*>([^<]*)<`).exec(ligne);
    return m ? clair(m[1]) : '';
  };
  const col: Record<string, string> = {};
  const sieges = new Map<string, Siege>();
  let reste = '';
  for await (const morceau of flux.stdout.setEncoding('utf8')) {
    const rangees = (reste + (morceau as string)).split('</row>');
    reste = rangees.pop()!;
    for (const ligne of rangees) {
      if (!col.siren) {
        for (const m of ligne.matchAll(/<c r="([A-Z]+)\d+"[^>]*>(?:<is>)?<(?:t|v)[^>]*>([^<]*)</g)) {
          const cle = { 'N° SIREN': 'siren', 'Nom du groupement': 'nom', 'Téléphone du siège': 'tel', 'Courriel du siège': 'courriel', 'Site internet du siège': 'site' }[clair(m[2])];
          if (cle) col[cle] = m[1];
        }
        if (Object.keys(col).length < 5) throw new Error('colonnes du siège absentes — l’export a changé de forme');
        continue;
      }
      // Les trente premières colonnes suffisent : la ligne entière en a plus de deux cents.
      const debut = ligne.slice(0, 6000);
      const siren = cellule(debut, col.siren);
      if (!siren || sieges.has(siren)) continue;
      sieges.set(siren, { nom: cellule(debut, col.nom), tel: cellule(debut, col.tel), courriel: cellule(debut, col.courriel), site: cellule(debut, col.site) });
    }
  }
  await fini;
  return sieges;
}

/** L'accueil de la structure, pas une maison départementale ni des archives qui portent son SIREN. */
const EST_ACCUEIL = /"type_service_local": ?"(epci|cg|cr)"/;

export async function collecterContactsStructures(
  lireJson: (url: string) => Promise<unknown>,
  sortie: string,
  cache: string,
  dire: (m: string) => void,
  telecharger: (url: string, vers: string) => Promise<void>,
): Promise<Contacts | null> {
  const fiches = (await lireJson(URL_CONTACTS)) as Fiche[];
  const connus = groupements(sortie);
  const prenoms = prenomsConnus(sortie);
  const retenues = new Map<string, Fiche>();
  for (const f of fiches) {
    const siren = f.siren ?? '';
    if (String(f.statut_de_diffusion ?? 'true') === 'false' || !f.nom) continue;
    const collectivite = COLLECTIVITES_SIRENS.has(siren);
    if (!collectivite && !connus.has(siren)) continue;
    // Un syndicat sans type propre peut aussi avoir sa fiche ; une collectivité, seulement son accueil.
    if (!EST_ACCUEIL.test(f.pivot ?? '') && (collectivite || (f.pivot ?? '[]') !== '[]')) continue;
    const deja = retenues.get(siren);
    if (!deja || (f.siret ?? '9') < (deja.siret ?? '9')) retenues.set(siren, f);
  }
  const c: Record<string, ContactStructure> = {};
  let ecartees = 0;
  for (const [siren, f] of [...retenues].sort(([a], [b]) => a.localeCompare(b))) {
    const courriels = (f.adresse_courriel ?? '').split(/[;,\s]+/).filter((x) => /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(x));
    const courriel = courriels.find((x) => !nominative(x, f.nom!, prenoms)) ?? '';
    if (courriels.length && !courriel) ecartees++;
    c[siren] = [
      telephone(premiereValeur(f.telephone)),
      courriel,
      adresseWeb(f.site_internet),
      web(f.formulaire_contact),
      horaires(f.plage_ouverture),
      (f.url_service_public ?? '').startsWith('https://') ? f.url_service_public! : '',
    ];
  }
  const n = Object.keys(c).length;
  const syndicats = await contactsSyndicats(lireJson, connus, c, prenoms, cache, sortie, dire, telecharger);
  Object.assign(c, syndicats);
  if (n < 1000) return indisponible(dire, `Contacts : ${n} structures seulement, on garde l’ingestion précédente.`);
  dire(
    `Contacts : ${n.toLocaleString('fr-FR')} structures, dont ${[...COLLECTIVITES_SIRENS.keys()].filter((s) => c[s]).length} départements et régions ` +
      `sur ${COLLECTIVITES_SIRENS.size} ; ${ecartees} adresses nominatives écartées.`,
  );
  return { maj: new Date().toISOString().slice(0, 10), c };
}

/**
 * Les structures que l'annuaire ne connaît pas. Si BANATIC ou SINOE manquent,
 * les coordonnées de l'ingestion précédente restent, plutôt que de disparaître.
 */
async function contactsSyndicats(
  lireJson: (url: string) => Promise<unknown>,
  connus: Set<string>,
  annuaire: Record<string, ContactStructure>,
  prenoms: ReturnType<typeof prenomsConnus>,
  cache: string,
  sortie: string,
  dire: (m: string) => void,
  telecharger: (url: string, vers: string) => Promise<void>,
): Promise<Record<string, ContactStructure>> {
  const r: Record<string, ContactStructure> = {};
  const chemin = join(sortie, 'contacts.json');
  const avant = existsSync(chemin) ? (JSON.parse(readFileSync(chemin, 'utf8')) as Contacts).c : {};
  const syndicats = [...connus].filter((s) => !annuaire[s]).sort();
  // Un second témoin, qui ne doit pas emporter le premier : sans le BOAMP, les avis de l'ingestion précédente restent.
  let avis: Map<string, AvisTelephone[]>;
  try {
    avis = await telephonesDesAvis(new Set(syndicats), telecharger, cache);
  } catch (e) {
    dire(`  téléphones du BOAMP : ${(e as Error).message} ; ceux de l’ingestion précédente restent.`);
    avis = new Map(syndicats.flatMap((s) => (avant[s]?.[7] ? [[s, [avant[s][7]!]] as [string, AvisTelephone[]]] : [])));
  }
  try {
    const export_ = join(cache, 'banatic-france.xlsx');
    if (!existsSync(export_)) throw new Error('l’export national de BANATIC n’est pas dans le cache');
    const sieges = await siegesBanatic(export_);
    const sites = new Map((await acteursSinoe(lireJson)).filter((a) => a.siret && a.site_internet_acteur).map((a) => [a.siret!.slice(0, 9), a.site_internet_acteur!]));
    for (const siren of syndicats) {
      const s = sieges.get(siren);
      if (!s) continue;
      const brut = VERIFIES[siren]?.tel ?? telephone(s.tel);
      const tel = /^0[1-9]( \d{2}){4}$/.test(brut) ? brut : '';
      const adresse = /[^\s<>;,]+@[^\s<>;,]+\.[a-z]{2,}/i.exec(s.courriel)?.[0].toLowerCase() ?? '';
      const courriel = INSTITUTION.test(adresse) && !nominative(adresse, s.nom, prenoms) ? adresse : '';
      const site = web(complete(s.site)) || web(complete(sites.get(siren) ?? ''));
      const a = meilleurAvis(avis.get(siren) ?? [], tel);
      const source = VERIFIES[siren] ? 'site' : !tel && a ? 'boamp' : 'banatic';
      if (tel || courriel || site || a) r[siren] = [tel || (a?.[0] ?? ''), courriel, site, '', '', '', source, ...(a ? ([a] as const) : ([] as const))];
    }
  } catch (e) {
    dire(`  coordonnées des syndicats : ${(e as Error).message} ; celles de l’ingestion précédente restent.`);
    for (const [siren, x] of Object.entries(avant)) if (x[6] && !annuaire[siren]) r[siren] = x;
  }
  const v = Object.values(r);
  dire(`Contacts des syndicats : ${v.length.toLocaleString('fr-FR')} sur ${syndicats.length.toLocaleString('fr-FR')}, dont ${v.filter((x) => x[0]).length} téléphones, ${v.filter((x) => x[1]).length} courriels, ${v.filter((x) => x[2]).length} sites. Avis de marché : ${v.filter((x) => x[7] && x[6] !== 'boamp' && x[7][0] === x[0]).length} numéros confirmés, ${v.filter((x) => x[7] && x[7][0] !== x[0]).length} différents, ${v.filter((x) => x[6] === 'boamp').length} ajoutés.`);
  return r;
}

export function ecrireContactsStructures(sortie: string, contacts: Contacts): void {
  writeFileSync(join(sortie, 'contacts.json'), JSON.stringify(contacts));
}

// Lancé seul.
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { lireJson, telecharger, sortie, cache } = telechargerSiAbsent(join(fileURLToPath(new URL('.', import.meta.url)), '..'));
  const r = await collecterContactsStructures(lireJson, sortie, cache, console.log, telecharger);
  if (r) ecrireContactsStructures(sortie, r);
}
