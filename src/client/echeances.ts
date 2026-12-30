/**
 * « Les dates à ne pas manquer » : ce qui est passé se range en bas, ce qui
 * approche dit dans combien de jours, et la commune choisie ne garde que les
 * vacances et l'agenda de sa zone.
 */
import { brancherChampCommune } from './champ-commune.ts';

const pageEc = document.getElementById('ec-page')!;
const etat = document.getElementById('ec-etat')!;
const zones = JSON.parse(pageEc.dataset.zones!) as Record<string, string>;

const deux = (n: number) => String(n).padStart(2, '0');
const d = new Date();
const aujourdhui = `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`;
const ecart = (j: string) => Math.round((Date.parse(j) - Date.parse(aujourdhui)) / 86400000);

const passees = document.getElementById('ec-passees')!;
for (const li of document.querySelectorAll<HTMLElement>('.ec-mois li[data-fin]')) {
  if (li.dataset.fin! < aujourdhui) {
    passees.querySelector('ul')!.append(li);
    passees.hidden = false;
    continue;
  }
  const n = ecart(li.dataset.debut!);
  const dit = n > 45 ? '' : n > 1 ? `dans ${n} jours` : n === 1 ? 'demain' : n === 0 ? 'aujourd’hui' : 'en ce moment';
  if (!dit) continue;
  const s = document.createElement('span');
  s.className = 'ec-bientot';
  s.textContent = dit;
  li.querySelector('.ec-quand')!.append(' ', s);
}

/** Un mois dont plus rien ne se montre disparaît avec son titre. */
function rangerLesMois() {
  for (const s of document.querySelectorAll<HTMLElement>('.ec-mois')) s.hidden = !s.querySelector('li:not([hidden])');
}
let zoneGardee: string | null = null;
const genre = document.getElementById('ec-genre') as HTMLSelectElement;
function garder(zone: string | null) {
  zoneGardee = zone;
  for (const li of pageEc.querySelectorAll<HTMLElement>('li[data-zone], li[data-genre]')) {
    const horsZone = !!zone && !!li.dataset.zone && !li.dataset.zone.split(' ').includes(zone);
    li.hidden = horsZone || (!!genre.value && !!li.dataset.genre && li.dataset.genre !== genre.value);
  }
  rangerLesMois();
}
genre.addEventListener('change', () => garder(zoneGardee));
document.getElementById('ec-filtre')!.hidden = false;
garder(null);

brancherChampCommune(
  'ec-champ',
  (c) => {
    const zone = zones[c.dep] ?? zones[c.code.slice(0, c.code.startsWith('97') ? 3 : 2)];
    garder(zone ?? null);
    etat.textContent = !zone || zone === 'autre'
      ? `${c.nom} (${c.depNom}) : l’académie fixe ses propres vacances, elles ne sont pas dans cette page.`
      : `${c.nom} (${c.depNom}) : ${zone === 'corse' ? 'les vacances de la Corse' : `les vacances de la zone ${zone}`}.`;
  },
  (code) => {
    garder(null);
    etat.textContent = `Aucune commune actuelle n’a le code ${code}. Cherchez-la par son nom.`;
  },
);
