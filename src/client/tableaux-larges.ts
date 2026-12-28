/**
 * Un tableau plus large que l'écran défile dans son cadre, et rien ne le
 * disait : il paraissait coupé. Ici, le bord par où il continue s'estompe, et
 * une ligne au-dessus invite à le faire glisser, tant qu'il déborde.
 */
const cadres = document.querySelectorAll<HTMLElement>('.cpt-defile, .dip-defile, .rq-cadre[tabindex], .ve-cadre[tabindex]');
if (cadres.length) {
  const juger = (c: HTMLElement) => {
    // Replié ou dans un onglet fermé, il ne se mesure pas : l'observateur rappellera.
    if (!c.clientWidth) return;
    const deborde = c.scrollWidth > c.clientWidth + 4;
    c.classList.toggle('deborde', deborde);
    c.classList.toggle('deborde-au-bout', deborde && c.scrollLeft + c.clientWidth >= c.scrollWidth - 2);
    const avant = c.previousElementSibling;
    const indice = avant?.classList.contains('defile-indice') ? (avant as HTMLElement) : null;
    if (indice) indice.hidden = !deborde;
    else if (deborde) {
      const p = document.createElement('p');
      p.className = 'defile-indice';
      // Le nom de la région le dit déjà aux lecteurs d'écran.
      p.setAttribute('aria-hidden', 'true');
      p.textContent = c.matches('.ve-cadre') ? 'Le graphique continue à droite : faites-le glisser →' : 'Le tableau continue à droite : faites-le glisser →';
      c.before(p);
    }
  };
  const observateur = new ResizeObserver((entrees) => {
    for (const e of entrees) juger(e.target as HTMLElement);
  });
  for (const c of cadres) {
    observateur.observe(c);
    c.addEventListener('scroll', () => juger(c), { passive: true });
  }
}

// Un module, pas un script global : ses noms ne rencontrent pas ceux des autres scripts.
export {};
