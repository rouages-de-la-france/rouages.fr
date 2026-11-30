/**
 * Recopie le script de mesure d'audience de l'instance Umami de l'éditeur
 * dans `public/mesure.js` (issue #257) : le site le sert lui-même, sous son
 * empreinte, que `src/modele/audience.ts` calcule au build. Aucune page ne
 * charge de script d'un autre site ; seul l'envoi des mesures part vers
 * l'instance.
 *
 * À relancer quand l'instance change de version, puis relire le diff :
 *
 *   npx tsx scripts/mesure-copier.ts [https://ct.mayetco.fr/script.js]
 */
import { writeFileSync } from 'node:fs';

const adresse = process.argv[2] ?? 'https://ct.mayetco.fr/script.js';
if (new URL(adresse).protocol !== 'https:') throw new Error(`${adresse} : https attendu`);
const r = await fetch(adresse);
if (!r.ok) throw new Error(`${adresse} : ${r.status}`);
const code = await r.text();
if (code.length < 1000 || !code.includes('host-url')) throw new Error(`${adresse} : ce n'est pas le script d'Umami`);
writeFileSync(new URL('../public/mesure.js', import.meta.url), code);
console.log(`public/mesure.js : ${code.length} octets, recopié de ${adresse}`);
