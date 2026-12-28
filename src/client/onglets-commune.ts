/**
 * Les onglets de la page d'une commune, et la recherche dans la page.
 *
 * Le HTML porte tous les blocs, dans l'ordre : sans JavaScript, la page reste
 * entière et le sommaire y conduit. Ici, les blocs sont rangés par grande
 * famille — `familles-commune` dit laquelle, et un bloc qui n'y figure pas
 * suit celle du bloc qui le précède — et un seul onglet est montré à la fois.
 *
 * Chaque bloc est une boîte qui ne montre d'abord que son premier constat ; le
 * reste se déplie par le bouton du pied de la boîte, qui dit ce qu'il cache
 * (`modele/details-blocs.ts`), et s'ouvre seul quand une recherche ou un lien
 * y mène. Ce qui se déplie avec le bloc ne se replie pas une seconde fois.
 * « Tout déplier » et « Tout replier », en tête de chaque onglet, valent pour
 * tous les onglets, et le choix est gardé d'une commune à l'autre.
 *
 * Un lien vers un bloc (`#risques`), depuis le sommaire, « L'essentiel » ou
 * une adresse partagée, ouvre l'onglet qui le contient avant d'y descendre.
 *
 * La recherche parcourt le texte de tous les onglets, encadrés « Sources et
 * méthode » et listes repliées compris, sans tenir compte des accents ni des
 * majuscules : les visiteurs connaissent rarement Ctrl+F, et Ctrl+F ne voit
 * pas ce qu'un onglet cache.
 */
import { libelleDuDetail } from '../modele/details-blocs.ts';
import { equivalents } from '../modele/synonymes.ts';
import { compter } from './mesure.ts';

const conteneur = document.querySelector<HTMLElement>('[data-onglets]');
const carte = document.getElementById('familles-commune');
if (conteneur && carte) {
  const familleDe = JSON.parse(carte.textContent ?? '{}') as Record<string, string>;
  const boutons = [...conteneur.querySelectorAll<HTMLButtonElement>('button[data-famille]')];
  const liens = [...document.querySelectorAll<HTMLAnchorElement>('.c-sommaire a[data-famille]')];
  const sommaire = document.querySelector<HTMLElement>('.c-sommaire');
  const champ = conteneur.querySelector<HTMLInputElement>('.c-chercher-champ')!;
  // Au téléphone, la ligne d'onglets défile : le fondu du bord droit s'efface
  // quand il n'y a plus rien au-delà.
  const barreOnglets = conteneur.querySelector<HTMLElement>('.c-onglets-barre');
  if (barreOnglets) {
    const bout = () => barreOnglets.classList.toggle('au-bout', barreOnglets.scrollLeft + barreOnglets.clientWidth >= barreOnglets.scrollWidth - 2);
    barreOnglets.addEventListener('scroll', bout, { passive: true });
    addEventListener('resize', bout);
    requestAnimationFrame(bout);
  }
  // Une question « Vous cherchez… » suivie, sans dire laquelle.
  document.querySelector('.c-questions')?.addEventListener('click', (e) => {
    if ((e.target as Element).closest('a')) compter('question-suivie');
  });
  const resultats = conteneur.querySelector<HTMLElement>('.c-chercher-resultats')!;
  const nomDe = new Map(boutons.map((b) => [b.dataset.famille!, b.querySelector('.c-onglet-nom')?.textContent?.trim() ?? '']));

  // Les blocs : les sections qui suivent la barre d'onglets, chacune avec sa famille.
  const blocs: { section: HTMLElement; famille: string }[] = [];
  let courante = boutons[0]?.dataset.famille ?? '';
  for (const section of document.querySelectorAll<HTMLElement>('main section')) {
    if (!(conteneur.compareDocumentPosition(section) & Node.DOCUMENT_POSITION_FOLLOWING)) continue;
    if (section.parentElement?.closest('section')) continue;
    courante = (section.id && familleDe[section.id]) || courante;
    blocs.push({ section, famille: courante });
  }
  const familleDuBloc = (el: Element) => blocs.find((b) => b.section.contains(el))?.famille;

  // Un constat par bloc, le détail sur demande. Sous le titre reste le premier
  // élément qui dit quelque chose — « Sources et méthode » et les intertitres
  // ne comptent pas —, et d'une longue liste ses trois premières lignes ; le
  // reste se replie derrière un bouton. Rien n'est retiré de la page : la
  // recherche y lit toujours, et y conduire déplie.
  const NEUTRES = 'details.sm, script, style, h3, h4';
  const LIGNES = 3;
  type Pli = { bouton: HTMLButtonElement; caches: HTMLElement[]; suite: HTMLElement; section: HTMLElement; titre: string; quoi: string };
  const pliDe = new Map<Element, Pli>();
  const longueur = (els: Element[]) =>
    els.filter((e) => !e.matches('details.sm, script')).reduce((n, e) => n + (e.textContent?.trim().length ?? 0), 0);
  let numero = 0;
  for (const { section, famille } of blocs) {
    if (famille === 'apercu') continue;
    const enfants = [...section.children].filter((e) => !e.matches('h2')) as HTMLElement[];
    const premier = enfants.findIndex((e) => !e.matches(NEUTRES));
    if (premier === -1) continue;
    const tete = enfants[premier];
    const reste = enfants.slice(premier + 1);
    const lignes = tete.matches('ul, ol, dl') ? ([...tete.children] as HTMLElement[]).slice(LIGNES) : [];
    const lignesCachees = lignes.length > 1 ? lignes : [];
    // Ne replier que ce qui en vaut la peine : un encadré de sources seul, ou deux lignes, restent.
    if (longueur(reste) + longueur(lignesCachees) < 250) continue;
    const suite = document.createElement('div');
    suite.className = 'c-bloc-suite';
    suite.id = `${section.id || 'bloc'}-suite-${++numero}`;
    const bouton = document.createElement('button');
    bouton.type = 'button';
    bouton.className = 'c-bloc-deplier';
    bouton.setAttribute('aria-controls', suite.id);
    bouton.append(document.createElement('span'));
    // Au pied de la boîte, après le détail : au même endroit pour replier que
    // pour déplier, sans remonter.
    tete.after(suite);
    suite.append(...reste);
    section.append(bouton);
    // Un seul repli par bloc : qui a demandé le détail voit tout, sans
    // avoir à rouvrir une liste repliée dedans. Restent fermés les encadrés de
    // sources, les tableaux qui doublent un graphique, et ce qui le demande
    // (`data-replie`).
    for (const d of suite.querySelectorAll<HTMLDetailsElement>(':scope > details:not(.sm):not(.pyr-tableau):not([data-replie])')) d.open = true;
    // Les lignes de la première liste, ou du premier tableau, du détail.
    const liste = reste.find((e) => e.matches('ul, ol') || e.querySelector('tbody'));
    const listees = liste ? (liste.matches('ul, ol') ? liste.children.length : liste.querySelectorAll('tbody tr').length) : 0;
    const pli: Pli = {
      bouton, suite, section, caches: [suite, ...lignesCachees],
      titre: section.querySelector('h2')?.textContent?.trim() ?? '',
      quoi: libelleDuDetail(section.id, tete.textContent ?? '', listees, lignesCachees.length),
    };
    for (const e of pli.caches) {
      pliDe.set(e, pli);
      e.classList.add('c-pli-cache');
    }
    suite.tabIndex = -1;
    bouton.addEventListener('click', () => {
      const ouvrir = bouton.getAttribute('aria-expanded') !== 'true';
      if (ouvrir) {
        deplier(pli, true);
        // Le détail s'ouvre au-dessus du bouton : le clavier et le lecteur d'écran y reprennent.
        if (reste.length) suite.focus({ preventScroll: true });
      } else enPlace(bouton, () => deplier(pli, false));
    });
    deplier(pli, false);
  }

  function deplier(pli: Pli, ouvrir: boolean) {
    for (const e of pli.caches) e.hidden = !ouvrir;
    const libelle = ouvrir ? 'Replier' : pli.quoi;
    pli.bouton.setAttribute('aria-expanded', String(ouvrir));
    pli.bouton.firstElementChild!.textContent = libelle;
    if (pli.titre) pli.bouton.setAttribute('aria-label', `${libelle} — ${pli.titre}`);
    pli.section.classList.toggle('c-bloc-ouvert', ouvrir);
  }

  /**
   * Fait un changement qui raccourcit ou allonge la page en gardant un élément
   * à la même hauteur de l'écran : replier un long bloc ne perd pas le lecteur.
   */
  function enPlace(repere: Element, faire: () => void) {
    const avant = repere.getBoundingClientRect().top;
    document.documentElement.style.overflowAnchor = 'none';
    faire();
    scrollBy({ top: repere.getBoundingClientRect().top - avant, behavior: 'instant' });
    requestAnimationFrame(() => document.documentElement.style.removeProperty('overflow-anchor'));
  }

  // « Tout déplier », « Tout replier » : pour tous les onglets, et retenu dans
  // ce navigateur. Replier est l'état ordinaire : le demander efface le choix.
  const CLE_BLOCS = 'rouages:blocs';
  const plis = [...new Set(pliDe.values())];
  const tout = document.querySelector<HTMLElement>('[data-tout]');
  tout?.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('button[data-tout-ouvrir]');
    if (!b) return;
    const ouvrir = b.dataset.toutOuvrir === 'oui';
    enPlace(b, () => plis.forEach((p) => deplier(p, ouvrir)));
    try {
      if (ouvrir) localStorage.setItem(CLE_BLOCS, 'deplies');
      else localStorage.removeItem(CLE_BLOCS);
    } catch {
      // Sans stockage, le choix vaut pour cette page.
    }
    tout.querySelector('[data-tout-dit]')!.textContent = ouvrir ? 'Tous les blocs sont dépliés.' : 'Tous les blocs sont repliés.';
  });
  try {
    if (localStorage.getItem(CLE_BLOCS) === 'deplies') plis.forEach((p) => deplier(p, true));
  } catch {
    // Pas de stockage : tout reste replié.
  }

  const suivants = document.querySelector<HTMLElement>('[data-suivants]');

  function activer(famille: string, focaliser = false) {
    for (const b of boutons) {
      const actif = b.dataset.famille === famille;
      b.setAttribute('aria-selected', String(actif));
      b.tabIndex = actif ? 0 : -1;
      if (actif && focaliser) b.focus();
      // Sur un téléphone, la barre défile : l'onglet ouvert y reste visible.
      if (actif) {
        const barre = b.parentElement!;
        if (barre.scrollWidth > barre.clientWidth) barre.scrollTo({ left: b.offsetLeft - (barre.clientWidth - b.clientWidth) / 2 });
      }
    }
    for (const b of blocs) b.section.hidden = b.famille !== famille;
    for (const l of liens) l.hidden = l.dataset.famille !== famille;
    // « En bref » n'a pas de sommaire : on ne laisse pas un cadre vide.
    if (sommaire) sommaire.hidden = !liens.some((l) => !l.hidden);
    const montres = blocs.filter((b) => b.famille === famille);
    if (tout) {
      tout.hidden = !plis.some((p) => montres.some((b) => b.section === p.section));
      tout.querySelector('[data-tout-nombre]')!.textContent = `${montres.length} rubrique${montres.length > 1 ? 's' : ''}`;
    }
    // Au pied de l'onglet, celui d'avant et celui d'après.
    if (suivants) {
      const i = boutons.findIndex((b) => b.dataset.famille === famille);
      for (const [sens, voisin] of [['avant', boutons[i - 1]], ['apres', boutons[i + 1]]] as const) {
        const b = suivants.querySelector<HTMLButtonElement>(`[data-sens="${sens}"]`)!;
        b.hidden = !voisin;
        b.dataset.vers = voisin?.dataset.famille ?? '';
        b.querySelector('[data-nom]')!.textContent = voisin ? nomDe.get(voisin.dataset.famille!)! : '';
      }
      suivants.hidden = false;
    }
    situer();
  }

  /** La rubrique en cours de lecture, marquée dans le sommaire. */
  function situer() {
    if (!sommaire || sommaire.hidden) return;
    const seuil = conteneur!.getBoundingClientRect().bottom + innerHeight * 0.2;
    let lu = '';
    for (const { section } of blocs) if (!section.hidden && section.id && section.getBoundingClientRect().top <= seuil) lu = section.id;
    for (const l of liens) {
      const ici = !!lu && l.getAttribute('href') === `#${lu}`;
      if (ici === l.hasAttribute('aria-current')) continue;
      if (!ici) {
        l.removeAttribute('aria-current');
        continue;
      }
      l.setAttribute('aria-current', 'true');
      // Dans la marge, un sommaire plus haut que l'écran suit la lecture.
      if (sommaire.scrollHeight > sommaire.clientHeight) sommaire.scrollTop = l.offsetTop - sommaire.clientHeight / 2;
    }
  }

  /** Un onglet s'ouvre par son début, pas au milieu : on revient à la barre si on l'avait dépassée. */
  const seuilOnglets = document.querySelector<HTMLElement>('[data-debut-onglets]');
  function auDebut() {
    const haut = seuilOnglets?.getBoundingClientRect().top ?? 0;
    if (haut < 0) scrollBy({ top: haut, behavior: 'instant' });
  }

  /** Ouvre l'onglet d'un élément, déplie ce qui le cache, et y descend. */
  function montrer(el: HTMLElement, centrer = false) {
    const famille = familleDuBloc(el);
    if (famille) activer(famille);
    for (let p: HTMLElement | null = el; p; p = p.parentElement) {
      if (p instanceof HTMLDetailsElement) p.open = true;
      const pli = pliDe.get(p);
      if (pli) deplier(pli, true);
    }
    // Un lien vers le bloc entier (« Vous cherchez… », le sommaire, une
    // adresse partagée) le montre entier : arriver sur un bloc replié, c'était
    // laisser la réponse derrière son bouton.
    for (const pli of plis) if (el.contains(pli.bouton)) deplier(pli, true);
    // Une ligne visée (`#exerce-dechets-menagers`) se repère d'un coup d'œil.
    const ligne: HTMLElement | null = el.tagName !== 'SECTION' && el.id ? el : null;
    if (ligne) {
      for (const v of document.querySelectorAll('.c-vise')) v.classList.remove('c-vise');
      ligne.classList.add('c-vise');
      centrer = true;
    }
    document.documentElement.style.setProperty('--hauteur-onglets', `${conteneur!.offsetHeight}px`);
    el.scrollIntoView({ block: centrer ? 'center' : 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  function depuisAdresse() {
    const id = decodeURIComponent(location.hash.slice(1));
    const cible = id ? document.getElementById(id) : null;
    if (cible && familleDuBloc(cible)) {
      montrer(cible);
      return true;
    }
    return false;
  }

  conteneur.hidden = false;
  // La hauteur de la barre collée, pour que ce qu'un lien vise n'arrive pas dessous.
  const mesurer = () => document.documentElement.style.setProperty('--hauteur-onglets', `${conteneur.offsetHeight}px`);
  mesurer();
  new ResizeObserver(mesurer).observe(conteneur);
  if (!depuisAdresse()) activer(boutons[0]?.dataset.famille ?? '');

  for (const b of boutons) {
    b.addEventListener('click', () => {
      activer(b.dataset.famille!);
      auDebut();
      history.replaceState(null, '', location.pathname + location.search);
    });
    // Les flèches passent d'un onglet à l'autre, comme le veut le motif ARIA.
    b.addEventListener('keydown', (e) => {
      const i = boutons.indexOf(b);
      const j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? boutons.length - 1 : -2;
      if (j === -2) return;
      e.preventDefault();
      const suivant = boutons[(j + boutons.length) % boutons.length];
      activer(suivant.dataset.famille!, true);
    });
  }

  suivants?.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('button[data-vers]');
    if (!b) return;
    activer(b.dataset.vers!, true);
    auDebut();
    history.replaceState(null, '', location.pathname + location.search);
  });

  let trame = 0;
  addEventListener('scroll', () => {
    trame ||= requestAnimationFrame(() => {
      trame = 0;
      situer();
    });
  }, { passive: true });

  // Tout lien interne vers un bloc : sommaire, « L'essentiel », liens dans le texte.
  document.addEventListener('click', (e) => {
    const a = (e.target as Element | null)?.closest?.('a[href^="#"]');
    if (!a) return;
    const id = decodeURIComponent((a.getAttribute('href') ?? '').slice(1));
    const cible = id ? document.getElementById(id) : null;
    if (!cible || !familleDuBloc(cible)) return;
    e.preventDefault();
    history.pushState(null, '', `#${id}`);
    montrer(cible);
  });
  addEventListener('hashchange', depuisAdresse);
  addEventListener('popstate', depuisAdresse);

  // --- la recherche ---------------------------------------------------------

  /** Le texte sans accents ni majuscules, et pour chaque caractère sa position d'origine. */
  function plier(t: string): { plie: string; origine: number[] } {
    let plie = '';
    const origine: number[] = [];
    for (let i = 0; i < t.length; i++) {
      const c = t[i].normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
      for (let k = 0; k < c.length; k++) origine.push(i);
      plie += c;
    }
    return { plie, origine };
  }

  const MAX = 40;
  // Le surlignage ne touche pas au texte de la page : l'API des surlignages
  // CSS quand le navigateur l'a, la sélection sinon.
  type Surlignages = { set(nom: string, h: unknown): void; delete(nom: string): void };
  const surlignages = (globalThis.CSS as unknown as { highlights?: Surlignages } | undefined)?.highlights;
  const Surlignage = (globalThis as unknown as { Highlight?: new (...r: Range[]) => unknown }).Highlight;
  function effacerMarques() {
    surlignages?.delete('rouages-recherche');
  }

  function titreDe(el: Element): string {
    const section = blocs.find((b) => b.section.contains(el))?.section;
    return section?.querySelector('h2')?.textContent?.trim() ?? '';
  }

  function chercher(q: string) {
    if (q.trim().length >= 2) compter('recherche-page');
    effacerMarques();
    resultats.textContent = '';
    for (const b of boutons) b.querySelector('[data-trouves]')!.textContent = '';
    const { plie: aiguille } = plier(q.trim());
    // Hors recherche, aucun nombre : il passait pour un compte d'informations.
    if (aiguille.length < 2) return;
    // Le mot tapé, puis ceux que les pages emploient pour la même chose
    // (« poubelle » → « déchets », « ordures ») : `contenu/synonymes.yaml`.
    const autres = equivalents(q);
    const aiguilles = [aiguille, ...autres];
    const trouves: { noeud: Text; debut: number; fin: number; famille: string }[] = [];
    const parFamille = new Map<string, number>();
    for (const { section, famille } of blocs) {
      const marche = document.createTreeWalker(section, NodeFilter.SHOW_TEXT, {
        acceptNode: (n) =>
          n.parentElement?.closest('script, style, svg, .c-chercher') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
      });
      for (let n = marche.nextNode() as Text | null; n; n = marche.nextNode() as Text | null) {
        const { plie, origine } = plier(n.data);
        // Une position n'est comptée qu'une fois, même si deux mots la trouvent.
        const pris = new Set<number>();
        for (const a of aiguilles) {
          for (let i = plie.indexOf(a); i !== -1; i = plie.indexOf(a, i + a.length)) {
            if (pris.has(i)) continue;
            pris.add(i);
            parFamille.set(famille, (parFamille.get(famille) ?? 0) + 1);
            if (trouves.length < MAX) {
              trouves.push({ noeud: n, debut: origine[i], fin: origine[i + a.length - 1] + 1, famille });
            }
          }
        }
      }
    }
    // Seulement là où la recherche trouve : un « 0 » laissait croire l'onglet vide.
    for (const b of boutons) {
      const n = parFamille.get(b.dataset.famille!) ?? 0;
      const pastille = b.querySelector<HTMLElement>('[data-trouves]')!;
      pastille.textContent = n ? String(n) : '';
      pastille.title = n ? `${n} résultat${n > 1 ? 's' : ''} pour cette recherche` : '';
    }
    const total = [...parFamille.values()].reduce((a, b) => a + b, 0);
    const resume = document.createElement('p');
    resume.className = 'c-chercher-resume';
    resume.textContent =
      total === 0
        ? 'Rien trouvé dans la page.'
        : `${total} occurrence${total > 1 ? 's' : ''}` +
          (autres.length ? `, avec ${autres.map((a) => `« ${a} »`).join(', ')}` : '') +
          (total > MAX ? `, les ${MAX} premières :` : ' :');
    resultats.append(resume);
    if (total === 0) return;
    const ul = document.createElement('ul');
    for (const t of trouves) {
      const li = document.createElement('li');
      const bouton = document.createElement('button');
      bouton.type = 'button';
      bouton.className = 'c-chercher-resultat';
      const ou = document.createElement('span');
      ou.className = 'c-chercher-ou';
      ou.textContent = `${nomDe.get(t.famille) ?? ''} · ${titreDe(t.noeud.parentElement!)}`;
      const extrait = document.createElement('span');
      const avant = t.noeud.data.slice(Math.max(0, t.debut - 50), t.debut);
      const apres = t.noeud.data.slice(t.fin, t.fin + 70);
      const mot = document.createElement('mark');
      mot.textContent = t.noeud.data.slice(t.debut, t.fin);
      extrait.append(`${t.debut > 50 ? '…' : ''}${avant}`, mot, `${apres}${t.fin + 70 < t.noeud.data.length ? '…' : ''}`);
      bouton.append(ou, extrait);
      bouton.addEventListener('click', () => aller(t));
      li.append(bouton);
      ul.append(li);
    }
    resultats.append(ul);
  }

  /** Surligne l'occurrence, ouvre son onglet et y descend. */
  function aller(t: { noeud: Text; debut: number; fin: number }) {
    effacerMarques();
    if (!t.noeud.isConnected || t.fin > t.noeud.length) {
      chercher(champ.value);
      return;
    }
    const plage = document.createRange();
    plage.setStart(t.noeud, t.debut);
    plage.setEnd(t.noeud, t.fin);
    // La liste se replie pour laisser voir la page ; elle revient quand on retourne au champ.
    resultats.hidden = true;
    montrer(t.noeud.parentElement!, true);
    if (surlignages && Surlignage) surlignages.set('rouages-recherche', new Surlignage(plage));
    else {
      const sel = getSelection();
      sel?.removeAllRanges();
      sel?.addRange(plage);
    }
  }

  // La recherche se range derrière une loupe : la barre collée en haut ne
  // garde que les onglets. Fermée, elle ne laisse ni résultats ni compte.
  const loupe = conteneur.querySelector<HTMLButtonElement>('[data-loupe]')!;
  const formulaire = conteneur.querySelector<HTMLFormElement>('.c-chercher')!;
  function ouvrirRecherche(ouvrir: boolean) {
    formulaire.hidden = !ouvrir;
    loupe.setAttribute('aria-expanded', String(ouvrir));
    if (ouvrir) champ.focus({ preventScroll: true });
    else {
      champ.value = '';
      chercher('');
    }
  }
  loupe.addEventListener('click', () => ouvrirRecherche(!!formulaire.hidden));

  let delai = 0;
  champ.addEventListener('focus', () => {
    resultats.hidden = false;
  });
  champ.addEventListener('input', () => {
    resultats.hidden = false;
    clearTimeout(delai);
    delai = window.setTimeout(() => chercher(champ.value), 200);
  });
  champ.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      clearTimeout(delai);
      ouvrirRecherche(false);
      loupe.focus({ preventScroll: true });
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      resultats.querySelector<HTMLButtonElement>('.c-chercher-resultat')?.click();
    }
  });
  formulaire.addEventListener('submit', (e) => e.preventDefault());
}
