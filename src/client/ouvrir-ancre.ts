/**
 * Une adresse qui vise un élément replié dans un <details> l'ouvre : un lien
 * « votre canton » qui arrive sur une liste fermée ne montrerait rien. La page
 * de commune a son propre mécanisme (`onglets-commune.ts`).
 */
function ouvrir() {
  const id = decodeURIComponent(location.hash.slice(1));
  const cible = id ? document.getElementById(id) : null;
  if (!cible) return;
  let ouvert = false;
  for (let p = cible.parentElement; p; p = p.parentElement) {
    if (p instanceof HTMLDetailsElement && !p.open) {
      p.open = true;
      ouvert = true;
    }
  }
  if (ouvert) cible.scrollIntoView({ block: 'start' });
}
ouvrir();
addEventListener('hashchange', ouvrir);

// Un module, pas un script global : ses noms ne rencontrent pas ceux des autres scripts.
export {};
