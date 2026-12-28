/**
 * À qui s'adresser : le téléphone, le courriel, le site, le formulaire et les
 * horaires de chaque intercommunalité, département et région, d'après
 * l'Annuaire de l'administration de service-public.fr — la source des mairies
 * (`mairies-emettre.ts`).
 *
 * La page d'une commune disait qui exerce une compétence sans dire comment le
 * joindre. L'annuaire a une fiche pour chaque intercommunalité à fiscalité
 * propre, et pour les départements et les régions, sauf une ; il n'en a pour
 * aucun des 5 500 syndicats (28 décembre 2026), et la page le dit.
 *
 * Ce sont des coordonnées d'institutions : une adresse qui nomme une personne
 * n'est pas reprise (`nominative`, dans `acheteurs-contacts.ts`), ni une fiche
 * que l'annuaire ne diffuse pas.
 *
 * Lancé seul — `npx tsx scripts/contacts-emettre.ts` —, il réécrit
 * `public/territoires/contacts.json`.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { COLLECTIVITES_SIRENS } from '../src/modele/collectivites-sirens.ts';
import type { ContactStructure } from '../src/modele/contacts.ts';
import { ANNUAIRE, nominative, prenomsConnus } from './acheteurs-contacts.ts';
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

/** L'accueil de la structure, pas une maison départementale ni des archives qui portent son SIREN. */
const EST_ACCUEIL = /"type_service_local": ?"(epci|cg|cr)"/;

export async function collecterContactsStructures(
  lireJson: (url: string) => Promise<unknown>,
  sortie: string,
  dire: (m: string) => void,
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
  if (n < 1000) return indisponible(dire, `Contacts : ${n} structures seulement, on garde l’ingestion précédente.`);
  dire(
    `Contacts : ${n.toLocaleString('fr-FR')} structures, dont ${[...COLLECTIVITES_SIRENS.keys()].filter((s) => c[s]).length} départements et régions ` +
      `sur ${COLLECTIVITES_SIRENS.size} ; ${ecartees} adresses nominatives écartées.`,
  );
  return { maj: new Date().toISOString().slice(0, 10), c };
}

export function ecrireContactsStructures(sortie: string, contacts: Contacts): void {
  writeFileSync(join(sortie, 'contacts.json'), JSON.stringify(contacts));
}

// Lancé seul.
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { lireJson, sortie } = telechargerSiAbsent(join(fileURLToPath(new URL('.', import.meta.url)), '..'));
  const r = await collecterContactsStructures(lireJson, sortie, console.log);
  if (r) ecrireContactsStructures(sortie, r);
}
