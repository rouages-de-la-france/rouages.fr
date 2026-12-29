/**
 * Le menu du site, replié au téléphone derrière le bouton « Menu ».
 *
 * Sans script, le bouton reste caché et le menu ouvert : on ne cache jamais
 * un lien qu'on ne saurait pas rendre. En l'attendant, la feuille de style
 * réserve la place du bouton, pour que la page ne saute pas. Au-delà de 640 px, la feuille de
 * style ignore le repli et le bouton.
 */
const bouton = document.querySelector<HTMLButtonElement>('.menu-site-bouton');
const bandeau = document.querySelector<HTMLElement>('.bandeau');
if (bouton && bandeau) {
  bouton.hidden = false;
  bandeau.classList.add('menu-replie', 'menu-pret');
  bouton.addEventListener('click', () => {
    const ouvert = bouton.getAttribute('aria-expanded') !== 'true';
    bouton.setAttribute('aria-expanded', String(ouvert));
    bandeau.classList.toggle('menu-replie', !ouvert);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && bouton.getAttribute('aria-expanded') === 'true') {
      bouton.click();
      bouton.focus();
    }
  });
}

// Un module, pas un script global : ses noms ne rencontrent pas ceux des autres scripts.
export {};
