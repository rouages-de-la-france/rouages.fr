/**
 * Comment joindre une intercommunalité, un département, une région, d'après
 * l'annuaire de service-public.fr, et un syndicat, que cet annuaire ignore,
 * d'après ce qu'il a déclaré à BANATIC (`scripts/contacts-emettre.ts`).
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { COLLECTIVITES_SIRENS } from './collectivites-sirens.ts';
import { lienWeb } from './lien-web.ts';
import { RACINE } from './racine.ts';

/** D'où vient le téléphone, quand ce n'est pas de l'annuaire : du registre BANATIC, du site de la structure, relu à la main, ou d'un de ses avis de marché. */
export type SourceContact = 'banatic' | 'site' | 'boamp';
/** Téléphone, courriel, site, formulaire de contact, horaires, fiche de l'annuaire ; vide quand la source ne dit rien. */
export type ContactStructure = [
  tel: string, courriel: string, site: string, formulaire: string, horaires: string, fiche: string, source?: SourceContact,
  /** Le téléphone que la structure donne dans un avis de marché, sa date, son adresse (`scripts/boamp-telephones.ts`). */
  avis?: [tel: string, date: string, url: string],
];

export interface Contact {
  tel: string;
  courriel: string;
  site: string | null;
  formulaire: string | null;
  horaires: string;
  fiche: string | null;
  source: 'annuaire' | SourceContact;
  /** `confirme` : le même numéro que `tel`, ou `tel` lui-même. */
  avis: { tel: string; date: string; url: string | null; confirme: boolean } | null;
  maj: string;
}

let lu: { maj: string; c: Record<string, ContactStructure> } | null | undefined;
function fichier() {
  if (lu === undefined) {
    const f = join(RACINE, 'public', 'territoires', 'contacts.json');
    lu = existsSync(f) ? (JSON.parse(readFileSync(f, 'utf8')) as NonNullable<typeof lu>) : null;
  }
  return lu;
}

export function contactDuSiren(siren: string): Contact | null {
  const f = fichier();
  const c = f?.c[siren];
  if (!f || !c) return null;
  const [tel, courriel, site, formulaire, horaires, fiche, source, avis] = c;
  if (!tel && !courriel && !site && !formulaire) return null;
  return { tel, courriel, site: lienWeb(site), formulaire: lienWeb(formulaire), horaires, fiche: lienWeb(fiche), source: source ?? 'annuaire', avis: avis ? { tel: avis[0], date: avis[1], url: lienWeb(avis[2]), confirme: avis[0] === tel } : null, maj: f.maj };
}

const sirenDe = new Map([...COLLECTIVITES_SIRENS].map(([siren, c]) => [`${c.echelon}-${c.code}`, siren]));

/** Un département ou une région, par le code de sa page. */
export function contactCollectivite(echelon: string, code: string): Contact | null {
  const siren = sirenDe.get(`${echelon}-${code}`);
  return siren ? contactDuSiren(siren) : null;
}
