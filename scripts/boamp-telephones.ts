/**
 * Le téléphone qu'un syndicat donne lui-même dans ses avis de marché.
 *
 * L'annuaire de service-public.fr ne recense aucun syndicat, et le numéro
 * déclaré à BANATIC vieillit. Dans un avis européen (eForms), l'acheteur écrit
 * son SIRET et son téléphone, à une date connue : c'est un second témoin.
 *
 * **Ce qu'il prouve, et ce qu'il ne prouve pas.** Le même numéro des deux
 * côtés confirme celui de BANATIC. Un numéro différent ne le dément pas :
 * c'est souvent la ligne du service des marchés. Mesuré le 28 décembre 2026
 * sur les intercommunalités, dont l'annuaire donne l'accueil : 433 numéros sur
 * 550 se retrouvent dans leurs avis, les autres non. On montre donc l'autre
 * numéro à côté, avec sa date, sans choisir.
 *
 * Un numéro de mobile (06, 07) n'est jamais repris : c'est celui d'un agent.
 * Le nom et le courriel du contact, présents dans l'avis, ne sont pas lus.
 */
import { createReadStream } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline';

const BASE = 'https://boamp-datadila.opendatasoft.com/api/explore/v2.1/catalog/datasets/boamp/exports/jsonl';
/** Le BOAMP n'a pas de champ « syndicat » : on demande les noms qui y ressemblent, le SIREN fait le tri. */
const NOMS = ['syndicat', 'si*', 'sm*', 'sy*', 'sd*', 'se*', 'pole*', 'petr'].map((n) => `nomacheteur like "${n}"`).join(' or ');
const TRIMESTRES = 8;

/** Numéro à dix chiffres, date de l'avis, adresse de l'avis. */
export type AvisTelephone = [tel: string, date: string, url: string];

type Noeud = Record<string, unknown> | undefined;
const liste = <T>(v: T | T[] | undefined | null): T[] => (v == null ? [] : Array.isArray(v) ? v : [v]);
const texte = (v: unknown): string => (typeof v === 'string' ? v : v && typeof v === 'object' ? String((v as Record<string, unknown>)['#text'] ?? '') : '');

/** « +33 4 70 45 51 67 » → « 04 70 45 51 67 » ; vide pour un mobile, un numéro étranger ou incomplet. */
export function numeroFixe(t: string): string {
  const n = t.trim().replace(/^(?:\+|00)33\s*(?:\(0\))?\s*0?/, '0').replace(/\D/g, '');
  return /^0[1-589]\d{8}$/.test(n) ? n.replace(/(\d{2})(?=\d)/g, '$1 ') : '';
}

/** Le SIREN et le téléphone de chaque acheteur d'un avis eForms ; ni la plateforme, ni le tribunal, qui y figurent aussi. */
export function telephonesDeLAvis(donnees: unknown): [siren: string, tel: string][] {
  let doc = donnees as Record<string, unknown> | null;
  if (typeof donnees === 'string') {
    try {
      doc = JSON.parse(donnees) as Record<string, unknown>;
    } catch {
      return [];
    }
  }
  const racine = Object.values((doc?.EFORMS as Record<string, Noeud>) ?? {})[0];
  if (!racine) return [];
  const id = (n: Noeud) => texte((n?.['cac:PartyIdentification'] as Noeud)?.['cbc:ID']);
  const acheteurs = new Set(liste(racine['cac:ContractingParty'] as Noeud[]).flatMap((cp) => liste(cp?.['cac:Party'] as Noeud[]).map(id)));
  const r: [string, string][] = [];
  for (const e of liste((racine['ext:UBLExtensions'] as Noeud)?.['ext:UBLExtension'] as Noeud[])) {
    const orgs = ((e?.['ext:ExtensionContent'] as Noeud)?.['efext:EformsExtension'] as Noeud)?.['efac:Organizations'] as Noeud;
    for (const o of liste(orgs?.['efac:Organization'] as Noeud[])) {
      const c = o?.['efac:Company'] as Noeud;
      if (!acheteurs.has(id(c))) continue;
      const tel = numeroFixe(texte((c?.['cac:Contact'] as Noeud)?.['cbc:Telephone']));
      if (!tel) continue;
      for (const l of liste(c?.['cac:PartyLegalEntity'] as Noeud[])) {
        const siret = texte(l?.['cbc:CompanyID']).replace(/\s/g, '');
        if (/^\d{14}$/.test(siret)) r.push([siret.slice(0, 9), tel]);
      }
    }
  }
  return r;
}

/** Celui qui confirme le numéro connu, même ancien ; à défaut, le plus récent. */
export function meilleurAvis(avis: AvisTelephone[], connu: string): AvisTelephone | null {
  const tries = [...avis].sort((a, b) => b[1].localeCompare(a[1]));
  return tries.find((a) => a[0] === connu) ?? tries[0] ?? null;
}

/** Les avis des deux dernières années des groupements demandés, un trimestre par fichier. */
export async function telephonesDesAvis(
  sirens: ReadonlySet<string>,
  telecharger: (url: string, vers: string) => Promise<void>,
  cache: string,
  aujourdhui = new Date(),
): Promise<Map<string, AvisTelephone[]>> {
  const r = new Map<string, AvisTelephone[]>();
  const debut = Date.UTC(aujourdhui.getUTCFullYear(), Math.floor(aujourdhui.getUTCMonth() / 3) * 3, 1);
  const mois = (n: number) => {
    const d = new Date(debut);
    d.setUTCMonth(d.getUTCMonth() + n);
    return d.toISOString().slice(0, 10);
  };
  for (let t = 0; t < TRIMESTRES; t++) {
    const [de, a] = [mois(-3 * t), mois(3 - 3 * t)];
    const q = new URLSearchParams({ select: 'dateparution,donnees,url_avis', where: `(${NOMS}) and dateparution >= date'${de}' and dateparution < date'${a}'` });
    // Le trimestre en cours grossit chaque jour : son fichier porte la date de la lecture.
    const fichier = join(cache, `boamp-syndicats-${de}${t === 0 ? `-lu-${aujourdhui.toISOString().slice(0, 10)}` : ''}.jsonl`);
    await telecharger(`${BASE}?${q}`, fichier);
    let lignes = 0;
    for await (const l of createInterface({ input: createReadStream(fichier, 'utf8'), crlfDelay: Infinity })) {
      if (!l.trim()) continue;
      lignes++;
      const { dateparution, donnees, url_avis } = JSON.parse(l) as { dateparution: string; donnees: unknown; url_avis: string };
      for (const [siren, tel] of telephonesDeLAvis(donnees)) {
        if (!sirens.has(siren)) continue;
        const deja = r.get(siren) ?? [];
        if (!deja.some((x) => x[0] === tel && x[1] >= dateparution)) r.set(siren, [...deja.filter((x) => x[0] !== tel), [tel, dateparution, url_avis]]);
      }
    }
    if (t > 0 && lignes < 500) throw new Error(`BOAMP, trimestre du ${de} : ${lignes} avis seulement`);
  }
  return r;
}
