/**
 * Les onglets de la page « L'argent public » : une catégorie à la fois.
 *
 * Le HTML porte toutes les catégories, dans l'ordre ; chaque partie dit à
 * quels onglets elle appartient (`data-ap`, plusieurs séparés d'une espace :
 * la barre « Montrer » sert aux trois premiers). Sans JavaScript, la barre
 * d'onglets reste cachée et la page entière. Un onglet sans partie — une
 * source pas encore collectée — n'est pas montré.
 *
 * Renvoie la fonction qui ouvre l'onglet d'un élément, ou celui que nomme
 * une ancre `#onglet-…`, pour les liens.
 */
export function brancherOngletsArgent(): (cible: Element | string) => void {
  const barre = document.querySelector<HTMLElement>('[data-ap-onglets]');
  const parties = [...document.querySelectorAll<HTMLElement>('[data-ap]')];
  if (!barre || !parties.length) return () => {};
  const de = (p: HTMLElement) => p.dataset.ap!.split(' ');
  const boutons = [...barre.querySelectorAll<HTMLButtonElement>('button[data-ap-onglet]')].filter((b) => {
    const present = parties.some((p) => de(p).includes(b.dataset.apOnglet!));
    if (!present) b.remove();
    return present;
  });
  if (!boutons.length) return () => {};
  for (const b of boutons) b.setAttribute('aria-controls', parties.filter((p) => de(p).includes(b.dataset.apOnglet!)).map((p, i) => p.id || (p.id = `ap-partie-${b.dataset.apOnglet}-${i}`)).join(' '));

  function activer(onglet: string, focaliser = false) {
    for (const b of boutons) {
      const actif = b.dataset.apOnglet === onglet;
      b.setAttribute('aria-selected', String(actif));
      b.tabIndex = actif ? 0 : -1;
      if (actif && focaliser) b.focus();
    }
    for (const p of parties) p.hidden = !de(p).includes(onglet);
  }

  for (const b of boutons) {
    b.addEventListener('click', () => {
      activer(b.dataset.apOnglet!);
      // L'adresse garde l'onglet ouvert, pour qu'on puisse la partager.
      const premier = b === boutons[0];
      history.replaceState(null, '', premier ? location.pathname + location.search : `#onglet-${b.dataset.apOnglet}`);
    });
    b.addEventListener('keydown', (e) => {
      const i = boutons.indexOf(b);
      const j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? boutons.length - 1 : -2;
      if (j === -2) return;
      e.preventDefault();
      activer(boutons[(j + boutons.length) % boutons.length].dataset.apOnglet!, true);
    });
  }

  barre.hidden = false;
  const demande = /^#onglet-(.+)$/.exec(location.hash)?.[1];
  activer(boutons.some((b) => b.dataset.apOnglet === demande) ? demande! : boutons[0].dataset.apOnglet!);

  return (cible: Element | string) => {
    if (typeof cible === 'string') {
      const m = /^onglet-(.+)$/.exec(cible);
      if (m && boutons.some((b) => b.dataset.apOnglet === m[1])) activer(m[1]);
      return;
    }
    const el = cible;
    // La partie la plus intérieure qui contient l'élément décide ; la barre « Montrer » ne suffit pas.
    const partie = parties.filter((p) => p.contains(el)).at(-1);
    if (partie) activer(de(partie)[0]);
  };
}
