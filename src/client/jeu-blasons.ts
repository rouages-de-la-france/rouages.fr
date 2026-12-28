/**
 * « À quelle commune est ce blason ? » : cinq blasons du lieu choisi, quatre
 * communes à chaque fois, toutes du même périmètre. L'auteur et la licence
 * sont sous l'image dès la question ; le lien vers Commons, dont l'adresse dit
 * la commune, attend la réponse.
 */
import { brancherChampLieu, departementDe, quandLieu, resoudre, retenirLieu, type Lieu, type OptionsLieu } from './jeux-lieu.ts';
import { brancherPartage, EMOJI, feter, hasard, jourDuJeu, melanger, memoire, progression, reussie, type Case, type Resultat } from './jeux-commun.ts';
import { distance, perimetre, type Communes } from './jeux-communes.ts';
import { deLieu } from '../modele/article-lieu.ts';

type BlasonJeu = [largeur: number, licence: string, licenceUrl: string | null, auteur: string, page: string, blasonnement: string];
interface Question {
  code: string;
  options: string[];
  choix?: string;
}

const MANCHES = 5;
/** En dessous, le périmètre s'élargit aux communes voisines. */
const MINIMUM = 12;
const LIEUX: OptionsLieu = { source: '/jeux/territoires.json', genres: ['cp', 'interco', 'departement'] };

export function brancherBlasons(): void {
  const $ = <T extends HTMLElement>(id: string) => document.getElementById(`jb-${id}`) as T;
  if (!$('manche')) return;
  brancherChampLieu('jb-lieu', LIEUX);
  const garde = memoire('rouages-jeu-blason');
  const jour = jourDuJeu();
  let lieu: Lieu | null = null;
  let codes: string[] = [];
  let data: Communes = { i: [], c: {} };
  let blasons: Record<string, BlasonJeu> = {};
  let partie: Question[] = [];
  let courante = 0;
  let duJour = true;
  const cleDuJour = () => `${jour}:${lieu!.cle}`;
  const juste = (q: Question) => q.choix === q.code;
  const cases = (): Case[] => partie.filter((q) => q.choix).map((q) => (juste(q) ? 'vert' : 'rouge'));
  const nomDe = (code: string) => data.c[code][0];

  const message = (t: string) => {
    $('message').textContent = t;
    $('message').hidden = !t;
  };
  const lien = (href: string, texte: string) => Object.assign(document.createElement('a'), { href, textContent: texte, ...(href.startsWith('http') ? { target: '_blank', rel: 'noopener nofollow' } : {}) });

  const resultat = (): Resultat | null =>
    lieu && partie.length
      ? { jeu: 'À quelle commune est ce blason ?', embleme: '🛡️', lieu: lieu.nom, jour, cases: cases(), score: `${partie.filter(juste).length}/${partie.length}`, adresse: `${location.origin}${location.pathname}?t=${encodeURIComponent(lieu.cle)}` }
      : null;
  const remplirPartage = brancherPartage('jb', resultat, 'blason');

  /** Cinq communes qui ont un blason ; pour chacune, trois de ses plus proches voisines du périmètre. */
  const tirer = (alea: () => number): Question[] => {
    const cibles = melanger(codes.filter((c) => blasons[c]), alea).slice(0, MANCHES);
    return cibles.map((code) => {
      const proches = codes
        .filter((c) => c !== code && nomDe(c) !== nomDe(code))
        .sort((a, b) => distance(data.c[a], data.c[code]) - distance(data.c[b], data.c[code]) || a.localeCompare(b))
        .slice(0, 9);
      return { code, options: melanger([code, ...melanger(proches, alea).slice(0, 3)], alea) };
    });
  };

  const repondre = (choix: string) => {
    const q = partie[courante];
    if (q.choix) return;
    q.choix = choix;
    progression($('compteur'), cases(), partie.length);
    $('options').querySelectorAll('button').forEach((b, i) => {
      b.disabled = true;
      if (q.options[i] === q.code) b.classList.add('juste');
      else if (q.options[i] === choix) b.classList.add('faux');
    });
    $('verdict').replaceChildren(Object.assign(document.createElement('strong'), { textContent: juste(q) ? 'Bravo ! ' : 'Pas tout à fait. ' }), `C’est le blason ${deLieu(nomDe(q.code))}.`);
    $('contexte').replaceChildren(lien(`/commune/${q.code}`, 'La page de la commune'), ' · ', lien(blasons[q.code][4], 'L’image sur Wikimedia Commons'));
    $('reponse').hidden = false;
    if (duJour && courante + 1 === partie.length) garde.ecrire(cleDuJour(), partie.map((x) => x.choix));
    $('suivante').textContent = courante + 1 < partie.length ? 'Blason suivant' : 'Voir mon score';
    $('suivante').focus();
  };

  const afficherQuestion = () => {
    const q = partie[courante];
    const [, licence, licenceUrl, auteur, , blasonnement] = blasons[q.code];
    $('compteur').textContent = `${duJour ? 'Défi du jour' : 'Partie libre'} · ${courante + 1} sur ${partie.length}`;
    progression($('compteur'), cases(), partie.length);
    const image = Object.assign(document.createElement('img'), { src: `/territoires/blasons/${q.code}.webp`, alt: 'Le blason à reconnaître', height: 160 });
    $('image').replaceChildren(image);
    $('credit').replaceChildren(`${auteur ? `${auteur}, ` : ''}`, licenceUrl ? lien(licenceUrl, licence) : licence, ', d’après Wikimedia Commons, image réduite.');
    // Un blasonnement qui nomme la commune donnerait la réponse.
    const dit = blasonnement && !blasonnement.toLowerCase().includes(nomDe(q.code).toLowerCase()) ? blasonnement : '';
    $('description').hidden = !dit;
    $('blasonnement').textContent = dit;
    $<HTMLDetailsElement>('description').open = false;
    $('options').replaceChildren(
      ...q.options.map((code) => {
        const b = Object.assign(document.createElement('button'), { type: 'button', className: 'jeu-option', textContent: nomDe(code) });
        b.addEventListener('click', () => repondre(code));
        const li = document.createElement('li');
        li.append(b);
        return li;
      }),
    );
    $('reponse').hidden = true;
    $('fin').hidden = true;
    $('manche').hidden = false;
    $('options').querySelector('button')?.focus();
  };

  const afficherFin = () => {
    const r = resultat()!;
    $('score').textContent = `${partie.filter(juste).length} sur ${partie.length}`;
    $('cases').textContent = r.cases.map((c) => EMOJI[c]).join('');
    $('recap').replaceChildren(
      ...partie.map((q) => {
        const li = document.createElement('li');
        li.append(`${juste(q) ? EMOJI.vert : EMOJI.rouge} `, lien(`/commune/${q.code}`, nomDe(q.code)));
        return li;
      }),
    );
    $('partage').hidden = !duJour;
    if (duJour) remplirPartage(r);
    $('manche').hidden = true;
    $('fin').hidden = false;
    if (reussie(r.cases)) feter();
  };

  const lancer = (modeDuJour: boolean) => {
    if (!lieu || codes.length === 0) return;
    duJour = modeDuJour;
    partie = tirer(duJour ? hasard(`${cleDuJour()}:blason`) : Math.random);
    courante = 0;
    const deja = duJour ? garde.lire<string[]>(cleDuJour()) : null;
    if (deja?.length === partie.length && deja.every((c, i) => partie[i].options.includes(c))) {
      partie.forEach((q, i) => (q.choix = deja[i]));
      afficherFin();
    } else afficherQuestion();
  };

  quandLieu(LIEUX, garde.lire<string>('lieu'), (demande) => {
    void (async () => {
      const l = await resoudre(demande, LIEUX).catch(() => null);
      $('choix').hidden = true;
      $('manche').hidden = true;
      $('fin').hidden = true;
      if (!l) return message('Cherchez un code postal, une intercommunalité ou un département.');
      try {
        const p = await perimetre(l, MINIMUM);
        const lus = await Promise.all([...new Set(p.codes.map(departementDe))].map((d) => fetch(`/jeux/blasons/${d}.json`).then((r) => (r.ok ? (r.json() as Promise<{ c: Record<string, BlasonJeu> }>) : { c: {} }))));
        lieu = l;
        codes = p.codes;
        data = p.communes;
        blasons = Object.assign({}, ...lus.map((x) => x.c)) as Record<string, BlasonJeu>;
        const n = codes.filter((c) => blasons[c]).length;
        if (n < MANCHES || codes.length < 4) return message('Trop peu de blasons connus ici : essayez l’intercommunalité ou le département.');
        garde.ecrire('lieu', l.cle);
        retenirLieu(l.cle);
        message('');
        $('lieu-nom').textContent = l.nom;
        $('lieu-detail').textContent = `(${n} blasons${p.elargi ? ', communes voisines comprises' : ''})`;
        $('jouer').textContent = garde.lire(cleDuJour()) ? 'Revoir mon résultat du jour' : 'Jouer le défi du jour';
        $('choix').hidden = false;
      } catch {
        message('Les blasons n’ont pas pu être lus. Réessayez dans un instant.');
      }
    })();
  });
  $('jouer').addEventListener('click', () => lancer(true));
  $('libre').addEventListener('click', () => lancer(false));
  $('suivante').addEventListener('click', () => {
    courante++;
    if (courante < partie.length) afficherQuestion();
    else afficherFin();
  });
}
