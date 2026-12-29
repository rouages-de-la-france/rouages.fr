/**
 * Retire de `dist/` les données que seul le build lit.
 *
 * Les fichiers de `public/territoires/` sont copiés tels quels dans `dist/`.
 * Tant que le panneau de la carte dressait sa propre fiche de commune, le
 * navigateur en lisait dix-neuf par département ; il n'en lit plus que deux —
 * les groupements et le prix de l'eau —, le reste étant écrit dans la page de
 * chaque commune au build. Les laisser dans `dist/` envoyait à chaque
 * déploiement quelque deux mille fichiers que personne ne demande.
 *
 * La liste est celle de ce qu'on garde, pas de ce qu'on retire : un jeu ajouté
 * demain reste hors du site tant qu'un script du navigateur n'en a pas besoin.
 */
import { readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Ce que le navigateur lit à la racine de `/territoires` — dont les listes
 * complètes des marchés et des associations, chargées à la demande —, et
 * `echeances.json`, `attributions.json`, `avis.json` et `aides-locales.json`, que personne ne lit
 * sur le site : ils sont publiés pour être téléchargés. Et `jeux`, les ventes
 * que le jeu des prix lit au clic, et `simulateurs`, les prix unitaires du
 * simulateur d'estimation.
 */
const RACINE_GARDEE = new Set([
  'index.json',
  'deps.json',
  'meta.json',
  'dep',
  'marches',
  'associations',
  // L'index de recherche des délibérations, que lit le navigateur.
  'recherche-deliberations',
  'echeances.json',
  'attributions.json',
  'avis.json',
  // Le registre des aides locales, que suit l'alerte de pro.rouages.fr.
  'aides-locales.json',
  'jeux',
  'proximite',
  // Le collège de chaque rue, dans les communes partagées entre plusieurs secteurs.
  'college-rues',
  // Les images des blasons ; l'auteur et la licence sont écrits dans la page.
  'blasons',
  'simulateurs',
  // Le chemin des crédits de chaque programme, que « L'argent public » charge au choix.
  'budget-etat-programmes.json',
  // Les objectifs et indicateurs de chaque programme, chargés avec son chemin.
  'performance',
]);

/**
 * Par département : les groupements (`03.json`), le prix de l'eau
 * (`03-eau.json`), qui organise les transports (`03-mobilite.json`), et les monuments et objets protégés (`03-monuments.json`,
 * `03-objets.json`), que la galerie de photos lit au clic pour savoir quels
 * éléments chercher sur Wikidata — 13 Mo en tout (2,3 Mo de monuments, 11 Mo d'objets), lus seulement à la demande.
 */
const DEP_GARDE = /^[0-9AB]{2,3}(-eau|-mobilite|-monuments|-objets)?\.json$/;

export function elaguer() {
  return {
    name: 'rouages-elaguer',
    hooks: {
      'astro:build:done': ({ dir, logger }) => {
        const territoires = join(fileURLToPath(dir), 'territoires');
        let retires = 0;
        let entrees;
        try {
          entrees = readdirSync(territoires);
        } catch {
          return;
        }
        for (const nom of entrees) {
          if (RACINE_GARDEE.has(nom)) continue;
          rmSync(join(territoires, nom), { recursive: true, force: true });
          retires++;
        }
        const dep = join(territoires, 'dep');
        for (const nom of readdirSync(dep)) {
          if (DEP_GARDE.test(nom)) continue;
          rmSync(join(dep, nom), { force: true });
          retires++;
        }
        logger.info(`${retires} fichiers de données retirés de dist/ : seul le build les lit.`);
      },
    },
  };
}
