/**
 * Sur la page « introuvable » : ce que l'adresse demandée laisse deviner.
 *
 * `/commune/03250` est un code postal — la page de la commune porte son code
 * INSEE —, `/commune/le-mayet-de-montagne` un nom, `/n/dechets` une fiche
 * renommée. Rien n'est redirigé : on propose, le visiteur choisit.
 */
import { proposerCommunes } from './entete.ts';
import { proposer, type Proposition } from './recherche.ts';

/** Les mots de la dernière partie de l'adresse. */
function morceau(chemin: string): string {
  const dernier = chemin.split('/').filter(Boolean).pop() ?? '';
  try {
    return decodeURIComponent(dernier).replace(/\.html?$/, '').replace(/[-_+]+/g, ' ').trim();
  } catch {
    return '';
  }
}

async function deviner() {
  const zone = document.querySelector<HTMLElement>('[data-absente-propositions]');
  const texte = document.querySelector<HTMLElement>('[data-absente-texte]');
  if (!zone || !texte) return;
  const chemin = location.pathname;
  const commune = /^\/communes?\//.test(chemin);
  const mot = morceau(chemin);
  if (commune) {
    texte.textContent =
      /^\d[\dAB]\d{3}$/.test(mot)
        ? `Aucune commune actuelle n’a le code INSEE ${mot}. L’adresse porte peut-être un code postal, qui est un autre numéro, ou la commune a fusionné avec une autre. Cherchez-la par son nom :`
        : 'Cette adresse ne mène à aucune commune. Cherchez-la par son nom ou son code postal :';
  }
  if (mot.length < 3) return;
  let liste: Proposition[] = [];
  try {
    liste = await (commune ? proposerCommunes()(mot) : proposer(mot));
  } catch {
    return;
  }
  const ul = zone.querySelector('ul')!;
  for (const p of liste.slice(0, 5)) {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = p.lien;
    a.textContent = p.nom;
    li.append(a, p.detail ? ` — ${p.detail}` : '');
    ul.append(li);
  }
  zone.hidden = liste.length === 0;
}
void deviner();
