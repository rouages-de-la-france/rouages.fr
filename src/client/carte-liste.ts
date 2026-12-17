/**
 * La carte des institutions en liste, ou en graphe.
 *
 * Au téléphone, le graphe est trop petit pour être lu (audit d'utilisabilité
 * du 17 décembre 2026, R15) : la page s'ouvre sur la liste par étage, et un
 * bouton montre le graphe. Au-delà, le graphe d'abord, et un bouton pour la
 * liste. Sans JavaScript, la liste seule. Chercher un acteur ouvre le graphe,
 * où s'affiche sa fiche.
 */
const racine = document.documentElement;
const versGraphe = document.getElementById('vers-graphe') as HTMLButtonElement | null;
const versListe = document.getElementById('vers-liste') as HTMLButtonElement | null;

if (versGraphe && versListe && document.getElementById('carte-liste')) {
  racine.classList.add('carte-js');
  const montrer = (mode: 'liste' | 'graphe', recadrer = false) => {
    racine.classList.toggle('carte-en-liste', mode === 'liste');
    versGraphe.hidden = mode !== 'liste';
    versListe.hidden = mode === 'liste';
    // Le graphe caché n'avait pas de taille : on le recadre en le montrant.
    if (mode === 'graphe' && recadrer) requestAnimationFrame(() => document.getElementById('ajuster')?.click());
  };
  montrer(matchMedia('(max-width: 699px)').matches && !location.hash ? 'liste' : 'graphe');
  versGraphe.addEventListener('click', () => montrer('graphe', true));
  versListe.addEventListener('click', () => {
    montrer('liste');
    document.getElementById('carte-liste')?.scrollIntoView({ block: 'start' });
  });
  const passerAuGraphe = () => {
    if (racine.classList.contains('carte-en-liste')) montrer('graphe', true);
  };
  document.getElementById('resultats')?.addEventListener('click', passerAuGraphe);
  document.getElementById('recherche')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') passerAuGraphe();
  });
  addEventListener('hashchange', passerAuGraphe);
}

// Un module, pas un script global : ses noms ne rencontrent pas ceux des autres scripts.
export {};
