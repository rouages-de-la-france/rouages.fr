/** « Copier l'adresse du flux » : elle se colle dans un lecteur de flux, l'ouvrir ne sert à rien. */
const bouton = document.querySelector<HTMLButtonElement>('.c-copier-flux');
const lien = bouton?.parentElement?.querySelector<HTMLAnchorElement>('a[href$="-flux.xml"]');
if (bouton && lien && navigator.clipboard) {
  bouton.hidden = false;
  bouton.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(lien.href);
      bouton.textContent = 'Adresse copiée';
    } catch {
      bouton.textContent = 'Copie refusée par le navigateur';
    }
  });
}
export {};
