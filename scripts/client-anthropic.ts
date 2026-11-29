/**
 * Le client de l'API d'Anthropic, partagé par les lectures payantes
 * (`raa-emettre.ts`, `deliberations-lues-emettre.ts`).
 *
 * **Un seul client pour toute la lecture.** Avec la fédération d'identité,
 * chaque client échange le jeton OIDC de GitHub, qui ne sert qu'une fois : un
 * client par fascicule faisait refuser le deuxième (401, 29 novembre 2026).
 *
 * **Un échange refusé en cours de route se rattrape.** L'accès obtenu dure un
 * temps donné ; à son terme, le SDK relit le fichier du jeton et l'échange de
 * nouveau. La lecture des délibérations du 29 novembre 2026 a été refusée à ce
 * second échange, au bout de dix-huit minutes et trente-neuf documents. On
 * attend alors que le workflow ait écrit un jeton neuf dans le fichier (il en
 * redemande un toutes les quatre minutes), on refait un client, et on reprend ;
 * deux fois au plus. Le journal dit l'âge du jeton refusé, sans le jeton.
 */
import { readFileSync, statSync } from 'node:fs';
import type Anthropic from '@anthropic-ai/sdk';

let client: Anthropic | null = null;

export async function clientApi(): Promise<Anthropic> {
  if (!client) {
    const { default: Client } = await import('@anthropic-ai/sdk');
    client = new Client();
  }
  return client;
}

const echangeRefuse = (e: unknown) => /Token exchange failed with status 401/.test(e instanceof Error ? e.message : String(e));

/** Ce qu'on peut dire du jeton du fichier sans le montrer : son âge, et ses dates d'émission et d'expiration. */
export function decrireJeton(chemin: string | undefined, maintenant = Date.now()): string {
  if (!chemin) return 'pas de fichier de jeton (clé d’API ?)';
  try {
    const age = Math.round((maintenant - statSync(chemin).mtimeMs) / 1000);
    const jeton = readFileSync(chemin, 'utf8').trim();
    const charge = jeton.split('.')[1];
    if (!charge) return `fichier écrit il y a ${age} s, contenu qui n’est pas un jeton (${jeton.length} caractères)`;
    const { iat, exp } = JSON.parse(Buffer.from(charge, 'base64url').toString('utf8')) as { iat?: number; exp?: number };
    const s = (t?: number) => (t ? `${Math.round(t - maintenant / 1000)} s` : '?');
    return `fichier écrit il y a ${age} s, jeton émis à ${s(iat)}, expirant à ${s(exp)}`;
  } catch (e) {
    return `fichier illisible (${e instanceof Error ? e.message : String(e)})`;
  }
}

/** Attend que le fichier du jeton soit réécrit après `depuis`, cinq minutes au plus. */
async function jetonNeuf(chemin: string, depuis: number): Promise<boolean> {
  for (let i = 0; i < 60; i++) {
    try {
      if (statSync(chemin).mtimeMs > depuis) return true;
    } catch {
      /* fichier en cours d'écriture */
    }
    await new Promise((ok) => setTimeout(ok, 5000));
  }
  return false;
}

/** Un appel à l'API, repris après un échange de jeton refusé. */
export async function appelerApi<T>(appel: (c: Anthropic) => Promise<T>, dire: (m: string) => void = console.log): Promise<T> {
  const chemin = process.env.ANTHROPIC_IDENTITY_TOKEN_FILE;
  for (let essai = 0; ; essai++) {
    try {
      return await appel(await clientApi());
    } catch (e) {
      if (!echangeRefuse(e) || !chemin || essai >= 2) throw e;
      const refus = Date.now();
      dire(`  échange du jeton refusé (${decrireJeton(chemin, refus)}) : attente d’un jeton neuf.`);
      if (!(await jetonNeuf(chemin, refus))) throw e;
      client = null;
    }
  }
}
