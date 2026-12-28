/**
 * Les collaborateurs d'élus qui ont demandé à ne plus être nommés
 * (`retraits.yaml`, section `declarations`, entrées `empreinte`).
 *
 * Décision du 28 décembre 2026 (`docs/07-risques.md`) : la ligne de la
 * déclaration reste — l'élu emploie quelqu'un, pour telle fonction, c'est ce
 * que la HATVP publie de lui —, et le nom seul est retiré, avec la mention
 * « nom retiré à sa demande ». Retirer la rubrique entière effaçait aussi les
 * collaborateurs qui n'avaient rien demandé.
 *
 * Le fichier ne garde que l'empreinte SHA-256 de la page nominative de l'élu
 * et du nom du collaborateur — ni l'un ni l'autre. Elle évite d'écrire le nom
 * une fois de plus ; elle ne cache pas de qui il s'agit à qui compare la page
 * avec la déclaration de la HATVP, qui continue de le publier. La collecte
 * l'applique à l'ingestion (`scripts/declarations-emettre.ts`) ; les pages
 * l'appliquent dès le build suivant, sans attendre, et même si une
 * réingestion lancée avant l'opposition réécrit le nom dans un fichier.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { RACINE } from './racine.ts';

/** Une ligne de déclaration telle que les fichiers la portent : rubrique, intitulé, précision, période, montant, commentaire. */
type Ligne = [string, string, string, string, string, string?];

/** Les mots d'un nom, sans accents ni casse : « Ménand-Chambon » et « MENAND CHAMBON » donnent les mêmes. */
const mots = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .split(/[^A-Z]+/)
    .filter(Boolean);

/**
 * L'empreinte d'un collaborateur : la page nominative de l'élu à la HATVP et
 * les mots du nom, triés — une déclaration écrit « Prénom NOM », la suivante
 * « NOM Prénom ».
 */
export function empreinteCollaborateur(page: string, nom: string): string {
  return createHash('sha256')
    .update([page.trim().toLowerCase().replace(/\/+$/, ''), mots(nom).sort().join(' ')].join('|'))
    .digest('hex');
}

/** Les empreintes inscrites dans un `retraits.yaml`. */
export function empreintesCollaborateursDe(texte: string): Set<string> {
  const brut = ((texte ? parse(texte) : null) ?? {}) as { declarations?: { empreinte?: string }[] };
  return new Set((brut.declarations ?? []).filter((d) => d?.empreinte).map((d) => String(d.empreinte).trim()));
}

let lues: Set<string> | null = null;

function empreintes(): Set<string> {
  if (lues) return lues;
  const chemin = join(RACINE, 'retraits.yaml');
  lues = empreintesCollaborateursDe(existsSync(chemin) ? readFileSync(chemin, 'utf8') : '');
  return lues;
}

/**
 * Les lignes d'une déclaration, sans le nom des collaborateurs qui s'y sont
 * opposés : l'intitulé vide dit « nom retiré ». La précision et le
 * commentaire tombent aussi s'ils reprennent un mot du nom — « assistante de
 * M. Untel, son père » nommerait encore.
 */
export function lignesSansOpposes<L extends Ligne>(page: string, lignes: L[], opposes: Set<string> = empreintes()): L[] {
  if (opposes.size === 0) return lignes;
  return lignes.map((l) => {
    if (l[0] !== 'collaborateur' || !l[1] || !opposes.has(empreinteCollaborateur(page, l[1]))) return l;
    const duNom = mots(l[1]).filter((m) => m.length > 2);
    const sansNom = (t = '') => (mots(t).some((m) => duNom.includes(m)) ? '' : t);
    return [l[0], '', sansNom(l[2]), l[3], l[4], sansNom(l[5])] as unknown as L;
  });
}
