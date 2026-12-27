/**
 * Pourquoi une source n'a pas répondu, dit dans ses propres mots.
 *
 * La réingestion du 26 décembre 2026 a perdu cinq collectes sans que son
 * journal en donne la cause : Géorisques, fermé pour les fêtes, renvoyait vers
 * une page de maintenance servie en 200, et le journal disait « Unexpected
 * token '<' » ; Sitadel répondait 400 avec la date de son retour, et le journal
 * disait « n'a pas répondu ». Ce module lit la réponse avant de conclure.
 */

/** Sur une ligne, et courte : le workflow relève les échecs ligne par ligne. */
const uneLigne = (s: string) => s.replace(/\s+/g, ' ').trim().slice(0, 200);

const estHtml = (corps: string) => /^\uFEFF?\s*<(!doctype html|html)/i.test(corps);

function titreDe(html: string): string {
  return uneLigne((/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? '').replace(/&#0?39;|&#x27;/gi, "'").replace(/&amp;/g, '&'));
}

/** Ce que dit le corps d'un refus : le message d'une API, ou le titre d'une page. */
function motif(corps: string): string {
  if (estHtml(corps)) {
    const titre = titreDe(corps);
    return titre ? `page « ${titre} »` : 'page HTML';
  }
  try {
    const { message } = JSON.parse(corps) as { message?: unknown };
    if (typeof message === 'string') return uneLigne(message);
  } catch {
    // Ni page ni JSON : le statut suffit.
  }
  return '';
}

/**
 * La raison d'un refus, ou `null` si la réponse est bonne à lire. Un renvoi vers
 * une page de maintenance est un refus, même servi en 200. Le corps n'est
 * consommé que dans ce cas.
 */
export async function raisonDuRefus(r: Response): Promise<string | null> {
  const maintenance = r.redirected && /maintenance/i.test(r.url);
  if (r.ok && !maintenance) return null;
  const dit = motif(await r.text().catch(() => ''));
  const tete = maintenance ? `en maintenance (${r.url})` : `HTTP ${r.status}`;
  return dit ? `${tete}, ${dit}` : tete;
}

/**
 * Une erreur réseau de Node ne dit que « fetch failed » : la cause est à côté.
 * L'adresse en tête d'un message est ôtée, elle peut être plus longue que lui.
 */
export function direErreur(e: unknown): string {
  const { message, cause } = (e ?? {}) as { message?: string; cause?: { code?: string; message?: string } };
  const precision = cause?.code ?? cause?.message;
  return uneLigne(`${(message ?? String(e)).replace(/^https?:\/\/\S+ : /, '')}${precision ? ` (${precision})` : ''}`);
}

/** Le JSON d'une réponse ; une page web reçue à sa place est nommée. */
export async function lireJsonDe<T>(r: Response): Promise<T> {
  const corps = await r.text();
  if (estHtml(corps)) throw new Error(`une page web au lieu des données, ${motif(corps)}`);
  return JSON.parse(corps) as T;
}

/**
 * Demande et lit, en recommençant quand la lecture du corps échoue. Demander est
 * déjà obstiné ; mais un corps lent dépasse le délai après coup, et la collecte
 * tombait alors au premier essai (zones d'activité, 26 décembre 2026).
 */
export async function lireObstinement<T>(
  url: string,
  demander: () => Promise<Response>,
  lire: (r: Response) => Promise<T>,
  options: { essais?: number; pause?: number; dire?: (m: string) => void } = {},
): Promise<T> {
  const { essais = 3, pause = 5000, dire } = options;
  for (let k = 1; ; k++) {
    const r = await demander();
    try {
      return await lire(r);
    } catch (e) {
      if (k >= essais) throw new Error(`${url} : ${direErreur(e)}`);
      dire?.(`  ${url.slice(0, 80)}… : ${direErreur(e)}, on recommence`);
    }
    await new Promise((ok) => setTimeout(ok, k * pause));
  }
}
