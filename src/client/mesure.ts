/**
 * Les événements de la mesure d'audience : savoir si une tâche aboutit.
 *
 * Décision du 17 décembre 2026 (audit d'utilisabilité, R16) : quelques gestes
 * comptés, sous un nom fixe, **sans rien de ce que le visiteur a saisi** — ni
 * commune, ni texte cherché, ni montant. Umami joint à l'événement l'adresse
 * de la page, sans recherche ni fragment (`Base.astro`), comme pour une page
 * vue. Sans mesure active, ou si le navigateur demande à ne pas être suivi,
 * rien ne part : c'est le script d'Umami qui en décide, et il peut manquer.
 */
export type Evenement =
  | 'question-suivie'
  | 'chez-vous-commune'
  | 'recherche-page'
  | 'recherche-sujet'
  | 'carte-recherche'
  | 'signalement-issue'
  | 'signalement-courriel'
  | 'correction-mairie'
  | `resultat-${string}`;

interface Umami {
  track(nom: string): unknown;
}

const comptes = new Set<string>();

/** Compte un événement, une fois par page vue. */
export function compter(nom: Evenement): void {
  if (comptes.has(nom)) return;
  comptes.add(nom);
  try {
    (window as unknown as { umami?: Umami }).umami?.track(nom);
  } catch {
    // La mesure ne doit jamais casser une page.
  }
}
