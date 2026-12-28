/**
 * Sous le grand champ de l'accueil et de « Chez moi » : la commune que le
 * visiteur a déjà choisie, pour y revenir sans la retaper.
 */
import { aLieu } from '../modele/article-lieu.ts';
import { memorisee } from './memoire.ts';

const c = memorisee();
if (c)
  for (const p of document.querySelectorAll<HTMLElement>('[data-commune-choisie]')) {
    const lien = (href: string, texte: string) => {
      const a = document.createElement('a');
      a.href = href;
      a.textContent = texte;
      return a;
    };
    p.append('Votre commune : ', lien(`/commune/${c.code}`, c.nom), ' · ', lien(`/pres-de-chez-moi?c=${c.code}`, `ce qui s’est passé ${aLieu(c.nom)} et autour`), '.');
    p.hidden = false;
  }

export {};
