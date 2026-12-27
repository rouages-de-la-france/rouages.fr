/**
 * Ce que le registre des transferts a changé depuis la dernière fois.
 *
 * Le journal projette des faits datés : un marché porte sa date de
 * notification, une délibération sa date de séance. **BANATIC ne date rien.**
 * Le jour où une commune confie l'eau à son agglomération, le registre le dit
 * au présent et ne dit pas quand — or c'est le changement que ce site devrait
 * annoncer le premier, puisque c'est son sujet.
 *
 * Il faut donc comparer deux états, et c'est le seul endroit du journal où
 * cela se justifie : il n'y a aucune date à projeter. La comparaison ne
 * demande pourtant aucun état nouveau à conserver — **l'état précédent est
 * déjà versionné** dans `public/territoires/dep/<dep>.json`, qui porte les
 * groupements, leurs codes de compétence et le rattachement de chaque commune.
 *
 * Trois garde-fous :
 *
 *   — **la date d'export fait foi.** Chaque fichier porte celle de l'export
 *     BANATIC dont il est issu. Deux ingestions sur le même export ne peuvent
 *     rien avoir changé : on ne compare pas, et on ne date pas un changement
 *     du jour où on l'a remarqué mais du jour où le registre l'a publié ;
 *   — **BANATIC est une source fatale.** L'ingestion s'arrête sans elle, si
 *     bien qu'un export partiel ne peut pas exister et faire passer pour un
 *     retrait ce qui n'est qu'une réponse tronquée.
 *
 *   — **ce qui change de notre côté n'est pas un transfert.** Le site ne garde
 *     que les groupements qui exercent une rubrique suivie. Une rubrique qu'il
 *     se met à suivre fait apparaître des groupements anciens, et un syndicat
 *     qui passe à une rubrique non suivie disparaît sans avoir été dissous :
 *     `Contexte` porte de quoi distinguer ces cas (décembre 2026, 19 syndicats
 *     scolaires du Cher annoncés à tort comme quittés).
 *
 * L'événement est attribué au **groupement** quand c'est lui qui gagne ou perd
 * une compétence : une communauté d'agglomération qui prend l'eau, c'est un
 * fait, pas cent quatre. Il est attribué à la **commune** quand c'est son
 * rattachement qui bouge.
 */
import { GENRES, type Evenement } from '../src/modele/journal.ts';

/** La forme du fichier de département, telle qu'elle est écrite et relue. */
export interface EtatDep {
  maj: string;
  /** SIREN, nom, nature, codes de compétence. */
  g: [string, string, string, string[]][];
  /** Code INSEE, nom, population, indices dans `g`, codes postaux. */
  c: [string, string, number, number[], (string | undefined)?][];
}

/** Ce que l'état des fichiers ne dit pas, et qui distingue un fait d'un artefact. */
export interface Contexte {
  /** Les rubriques suivies à l'ingestion précédente ; `null` si on l'ignore. */
  suivisAvant: Set<string> | null;
  /** Rubrique BANATIC -> compétences de Rouages.fr, telles que suivies maintenant. */
  suivis: Map<string, string[]>;
  /** Tous les groupements d'une commune au registre, rubrique suivie ou non. */
  registre: (commune: string) => Set<string>;
}

/** Ce que le libellé d'un code devient dans une entrée de flux. */
function nommer(code: string, libelles: Map<string, string>): string {
  return libelles.get(code) ?? `compétence ${code}`;
}

export function comparerTransferts(
  ancien: EtatDep | null,
  nouveau: EtatDep,
  libelles: Map<string, string>,
  contexte?: Contexte,
): Evenement[] {
  // Même export, donc même registre : il n'y a rien à comparer, et prétendre
  // le contraire daterait un changement du jour où on l'a relu.
  if (!ancien || ancien.maj === nouveau.maj || !nouveau.maj) return [];
  const date = nouveau.maj;
  const evenements: Evenement[] = [];

  const transfere = GENRES.indexOf('Compétence transférée');
  const reprise = GENRES.indexOf('Compétence reprise');
  const rattachement = GENRES.indexOf('Rattachement modifié');

  const nouvellementSuivi = (code: string) =>
    !!contexte?.suivisAvant && !contexte.suivisAvant.has(code);
  // Le groupement porte-t-il la même compétence sous une rubrique qu'on ne
  // lisait pas ? Il a changé de rubrique, ou on lit enfin la sienne.
  const releve = (code: string, codes: string[]) =>
    codes.some(
      (k) =>
        nouvellementSuivi(k) &&
        (contexte!.suivis.get(k) ?? []).some((c) => contexte!.suivis.get(code)?.includes(c)),
    );

  // --- ce que chaque groupement gagne ou perd ---
  const avant = new Map(ancien.g.map(([siren, , , codes]) => [siren, new Set(codes)]));
  for (const [siren, nom, , codes] of nouveau.g) {
    const vieux = avant.get(siren);
    // Un groupement qui apparaît n'a rien « gagné » : c'est le rattachement
    // des communes qui le signale, et lister ses trente compétences le jour de
    // sa création noierait tout le reste.
    if (!vieux) continue;
    for (const code of codes) {
      if (!vieux.has(code) && !nouvellementSuivi(code)) {
        evenements.push({
          genre: transfere,
          date,
          quoi: nommer(code, libelles),
          detail: nom,
          siren,
        });
      }
    }
    for (const code of vieux) {
      if (!codes.includes(code) && !releve(code, codes)) {
        evenements.push({
          genre: reprise,
          date,
          quoi: nommer(code, libelles),
          detail: nom,
          siren,
        });
      }
    }
  }

  // --- ce à quoi chaque commune est rattachée ---
  const nomAncien = new Map(ancien.g.map(([siren, nom]) => [siren, nom]));
  const codesNouveaux = new Map(nouveau.g.map(([siren, , , codes]) => [siren, codes]));
  const nomNouveau = new Map(nouveau.g.map(([siren, nom]) => [siren, nom]));
  const rattachAncien = new Map(
    ancien.c.map(([code, , , indices]) => [code, new Set(indices.map((i) => ancien.g[i]?.[0] ?? ''))]),
  );
  for (const [code, , , indices] of nouveau.c) {
    const vieux = rattachAncien.get(code);
    // Une commune qui apparaît au découpage n'a pas « rejoint » : elle vient
    // de naître, ou de fusionner, et son histoire n'est pas un transfert.
    if (!vieux) continue;
    const maintenant = new Set(indices.map((i) => nouveau.g[i]?.[0] ?? ''));
    for (const siren of maintenant) {
      // Un groupement dont on ne lisait aucune rubrique était peut-être là
      // depuis vingt ans : on n'en sait rien, donc on n'annonce rien.
      const invisibleAvant = !nomAncien.has(siren) && (codesNouveaux.get(siren) ?? []).every(nouvellementSuivi);
      if (siren && !vieux.has(siren) && !invisibleAvant) {
        evenements.push({
          genre: rattachement,
          date,
          quoi: `Rattachement à ${nomNouveau.get(siren) ?? siren}`,
          commune: code,
        });
      }
    }
    const auRegistre = contexte?.registre(code);
    for (const siren of vieux) {
      if (siren && !maintenant.has(siren) && !auRegistre?.has(siren)) {
        evenements.push({
          genre: rattachement,
          date,
          quoi: `Sortie de ${nomAncien.get(siren) ?? siren}`,
          commune: code,
        });
      }
    }
  }

  return evenements;
}
