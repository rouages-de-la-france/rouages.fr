/**
 * Le formulaire des mairies. Ce que le site affiche est lu sur la page publiée
 * de la commune, pour que la correction dise à la fois ce qui est faux et ce
 * qui est juste. Rien n'est envoyé : la page compose un courriel.
 */
import { brancherChampCommune } from './champ-commune.ts';
import { compter } from './mesure.ts';
import type { CommuneBreve } from './recherche-commune.ts';

const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const texte = (e: Element | null | undefined) => (e?.textContent ?? '').replace(/[ \n\t]+/g, ' ').trim();
const CHAMPS = { telephone: 'Téléphone', courriel: 'Courriel', site: 'Site internet', adresse: 'Adresse', horaires: 'Horaires' } as const;
type Champ = keyof typeof CHAMPS;

const formulaire = el<HTMLFormElement>('mc-formulaire');
const etat = el('mc-etat');
const service = el<HTMLSelectElement>('mc-service');
let commune: CommuneBreve | null = null;
let affiche: Record<Champ, string> = { telephone: '', courriel: '', site: '', adresse: '', horaires: '' };
let services = new Map<string, { nom: string; qui: string }>();

/** La mairie telle que sa page la montre (`Mairies.astro`). */
function lire(doc: Document) {
  const lignes = [...doc.querySelectorAll('#mairie .c-mairie-ligne')];
  const lien = (debut: string) => lignes.flatMap((l) => [...l.querySelectorAll('a')]).filter((a) => a.getAttribute('href')?.startsWith(debut));
  const contacts = lignes.find((l) => l.querySelector('a[href^="tel:"], a[href^="mailto:"]'));
  const adresse = lignes.find((l) => /^\D*\d{5} |la situer sur/.test(texte(l)) && l !== contacts);
  affiche = {
    telephone: texte(lien('tel:')[0]),
    courriel: lien('mailto:').map(texte).join(', '),
    site: contacts?.querySelector('a[href^="http"]')?.getAttribute('href') ?? '',
    adresse: texte(adresse).replace(/ · la situer sur.*$/, ''),
    horaires: texte(lignes.find((l) => /^Ouverte /.test(texte(l)))).replace(/^Ouverte /, '').replace(/\.$/, ''),
  };
  services = new Map(
    [...doc.querySelectorAll('.c-verdicts > div[id^="exerce-"]')].map((d) => [
      d.id.slice('exerce-'.length),
      { nom: texte(d.querySelector('dt')), qui: texte(d.querySelector('.c-verdict')) },
    ]),
  );
}

function corps(): string {
  const l: string[] = [`Commune : ${commune!.nom} (code INSEE ${commune!.code})`, ''];
  for (const [id, nom] of Object.entries(CHAMPS) as [Champ, string][]) {
    const juste = el<HTMLInputElement>(`mc-${id}`).value.trim();
    if (juste) l.push(`${nom}`, `  affiché : ${affiche[id] || 'rien'}`, `  juste : ${juste}`, '');
  }
  const s = services.get(service.value);
  if (s) l.push(`Service : ${s.nom} (${service.value})`, `  affiché : ${s.qui}`, `  juste : ${el<HTMLInputElement>('mc-qui').value.trim()}`, '');
  const autre = el<HTMLTextAreaElement>('mc-autre').value.trim();
  if (autre) l.push(autre, '');
  return l.join('\n');
}

function composer() {
  if (!commune) return;
  el<HTMLAnchorElement>('mc-envoyer').href =
    `mailto:${formulaire.dataset.contact}?subject=${encodeURIComponent(`Correction de la mairie : ${commune.nom} (${commune.code})`)}&body=${encodeURIComponent(corps().replace(/\n/g, '\r\n'))}`;
  el('mc-service-affiche').textContent = services.has(service.value) ? `Affiché : ${services.get(service.value)!.qui}` : '';
  el('mc-copie').textContent = '';
}

let demande = 0;
async function montrer(c: CommuneBreve) {
  const mienne = ++demande;
  commune = null;
  formulaire.hidden = true;
  etat.textContent = 'Lecture de la page de la commune…';
  let doc: Document;
  try {
    const r = await fetch(`/commune/${c.code}`);
    if (!r.ok) throw new Error(String(r.status));
    doc = new DOMParser().parseFromString(await r.text(), 'text/html');
  } catch {
    if (mienne === demande) etat.textContent = 'La page de la commune n’a pas pu être lue. Réessayez dans un instant.';
    return;
  }
  if (mienne !== demande) return;
  lire(doc);
  // Ce qui était écrit pour une autre commune ne vaut pas pour celle-ci.
  formulaire.reset();
  commune = c;
  for (const id of Object.keys(CHAMPS) as Champ[]) el(`mc-${id}-affiche`).textContent = affiche[id] ? `Affiché : ${affiche[id]}` : 'Rien n’est affiché.';
  service.replaceChildren(new Option('Aucun', ''), ...[...services].map(([id, s]) => new Option(s.nom, id)));
  const fiche = doc.querySelector<HTMLAnchorElement>('#mairie .p-source-territoire a[href*="lannuaire.service-public"]')
    ?? doc.querySelector<HTMLAnchorElement>('a[href*="lannuaire.service-public"]');
  el('mc-annuaire').hidden = !fiche;
  if (fiche) el<HTMLAnchorElement>('mc-annuaire-lien').href = fiche.href;
  const a = document.createElement('a');
  a.href = `/commune/${c.code}`;
  a.textContent = c.nom;
  etat.replaceChildren('Vous corrigez la page de : ', a, ` (${c.depNom}).`);
  formulaire.hidden = false;
  composer();
}

formulaire.addEventListener('input', composer);
formulaire.addEventListener('submit', (e) => e.preventDefault());
el('mc-envoyer').addEventListener('click', () => compter('correction-mairie'));
el('mc-copier').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(corps());
    el('mc-copie').textContent = 'Copié.';
  } catch {
    el('mc-copie').textContent = 'La copie a été refusée par le navigateur.';
  }
});

brancherChampCommune('mc-champ', (c) => void montrer(c), (code) => {
  etat.textContent = `Aucune commune actuelle n’a le code ${code}. Cherchez-la par son nom.`;
});
