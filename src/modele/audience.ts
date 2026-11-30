/**
 * La mesure d'audience : une instance Umami hébergée par l'éditeur
 * (décision du 7 novembre 2026, `docs/07-risques.md`, section 12).
 *
 * Elle n'est active que si le build connaît l'adresse du script et
 * l'identifiant du site — deux variables publiques, posées dans les
 * variables du dépôt et lues par le workflow de déploiement. Sans elles, ni
 * script ni mention : un build local ou une copie du dépôt ne mesure rien.
 *
 * Les réglages gardent la mesure dans l'exemption de consentement de la
 * CNIL : aucun cookie, le seul domaine rouages.fr compté, la recherche et le
 * fragment des adresses jamais transmis (une référence cadastrale ou un nom
 * cherché n'ont pas à partir), le signal « ne pas me suivre » respecté.
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RACINE } from './racine.ts';

export interface Audience {
  /** L'adresse du script de l'instance : n'en sert que l'origine, où partent les mesures. */
  script: string;
  site: string;
  domaine: string;
  /** L'origine de l'instance (`data-host-url`, et la seule exception de `connect-src`). */
  hote: string;
  /** L'empreinte de `public/mesure.js`, la copie du script que le site sert lui-même (issue #257). */
  empreinte: string;
}

/** L'empreinte sha384 de la copie servie, que porte l'attribut `integrity`. */
function empreinteMesure(): string {
  const code = readFileSync(join(RACINE, 'public', 'mesure.js'));
  return `sha384-${createHash('sha384').update(code).digest('base64')}`;
}

function lire(): Audience | null {
  const script = (import.meta.env.PUBLIC_UMAMI_SCRIPT ?? '').trim();
  const site = (import.meta.env.PUBLIC_UMAMI_SITE ?? '').trim();
  if (!script || !site) return null;
  try {
    if (new URL(script).protocol !== 'https:') return null;
  } catch {
    return null;
  }
  if (!/^[0-9a-f-]{36}$/i.test(site)) return null;
  return { script, site, domaine: 'rouages.fr', hote: new URL(script).origin, empreinte: empreinteMesure() };
}

export const audience = lire();
