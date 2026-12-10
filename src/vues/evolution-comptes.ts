/**
 * L'évolution des comptes d'une collectivité, en grand : quatre petits
 * graphiques côte à côte, en euros par habitant, une échelle chacun, toutes
 * partant de zéro.
 *
 * - le fonctionnement, recettes et dépenses sur le même graphique : l'écart
 *   entre les deux courbes est ce qui reste pour investir ou rembourser ;
 * - la dotation de l'État ;
 * - les dépenses d'équipement ;
 * - l'encours de la dette.
 *
 * Jamais deux échelles sur un même graphique : la dette se compte en centaines
 * d'euros par habitant quand l'équipement en compte des dizaines.
 *
 * Une rupture — une fusion de collectivités, un changement de statut — est
 * un trait pointillé, numéroté, et la note qui suit les graphiques dit ce
 * qu'elle est. Les euros sont courants : la page le dit sous les graphiques.
 *
 * Écrit en SVG au build, avec un tableau pour qui ne lit pas les courbes ; le
 * survol d'une année donne ses chiffres (`<title>`), sans script.
 */
const echapper = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const eur = (v: number) => `${Math.round(v).toLocaleString('fr-FR')} €`;

export interface Rupture {
  annee: number;
  texte: string;
}

interface Serie {
  nom: string;
  valeurs: (number | null)[];
  /** `a` : la première couleur ; `b` : la seconde. */
  classe: 'a' | 'b';
}

export interface Panneau {
  titre: string;
  series: Serie[];
}

/** L'unité des graphiques : les euros par habitant par défaut. */
export interface Unite {
  /** Une valeur écrite, « 1 234 € », « 8,9 % ». */
  valeur: (v: number) => string;
  /** Ce qui suit la valeur dans le survol et la description : « par habitant », « du PIB ». */
  suite: string;
  /** La légende du tableau. */
  legende: string;
  /** La phrase sous les graphiques. */
  lecture: (debut: number, fin: number) => string;
}
export const EUROS_PAR_HABITANT: Unite = {
  valeur: eur,
  suite: 'par habitant',
  legende: 'En euros par habitant, chaque année',
  lecture: (d, f) => `En euros par habitant et en euros courants, sans correction de l’inflation, de ${d} à ${f}. Le survol d’une année donne ses chiffres.`,
};

/** Les repères tracés, dans l'ordre des panneaux. Le premier panneau en porte deux. */
export const PANNEAUX: { titre: string; reperes: { id: string; nom: string }[] }[] = [
  {
    titre: 'Fonctionnement',
    reperes: [
      { id: 'repere-recettes-fonctionnement', nom: 'recettes' },
      { id: 'repere-fonctionnement', nom: 'dépenses' },
    ],
  },
  { titre: 'Dotation de l’État', reperes: [{ id: 'repere-dgf', nom: 'dotation' }] },
  { titre: 'Dépenses d’équipement', reperes: [{ id: 'repere-equipement', nom: 'équipement' }] },
  { titre: 'Encours de dette', reperes: [{ id: 'repere-dette', nom: 'dette' }] },
];

/** Les panneaux d'une collectivité, d'après ses repères : ceux qui n'ont pas trois années renseignées tombent. */
export function panneauxDe(reperes: { id: string; serie?: (number | null)[] | null }[]): Panneau[] {
  const par = new Map(reperes.map((r) => [r.id, r.serie ?? null]));
  return PANNEAUX.map((p) => ({
    titre: p.titre,
    series: p.reperes
      .map((r, i) => ({ nom: r.nom, valeurs: par.get(r.id) ?? [], classe: (i === 0 ? 'a' : 'b') as 'a' | 'b' }))
      .filter((s) => s.valeurs.filter((v) => v !== null).length >= 3),
  })).filter((p) => p.series.length > 0);
}

function pasRond(max: number): number {
  const brut = max / 3;
  const puissance = 10 ** Math.floor(Math.log10(brut || 1));
  return [1, 2, 2.5, 5, 10].map((m) => m * puissance).find((p) => p >= brut) ?? 10 * puissance;
}

function graphique(p: Panneau, annees: number[], ruptures: Rupture[], u: Unite): string {
  const L = 320;
  const H = 168;
  const gauche = 42;
  const droite = p.series.length > 1 ? 252 : 300;
  const haut = 14;
  const bas = H - 24;
  const toutes = p.series.flatMap((s) => s.valeurs.filter((v): v is number => v !== null));
  const min = Math.min(0, ...toutes);
  const pas = pasRond(Math.max(...toutes, 1) - min);
  const max = Math.ceil(Math.max(...toutes, 1) / pas) * pas;
  const plancher = min < 0 ? Math.floor(min / pas) * pas : 0;
  const a0 = annees[0];
  const etendue = annees[annees.length - 1] - a0 || 1;
  const x = (a: number) => gauche + ((a - a0) / etendue) * (droite - gauche);
  const y = (v: number) => bas - ((v - plancher) / (max - plancher)) * (bas - haut);

  const grille: string[] = [];
  for (let v = plancher; v <= max + 1e-9; v += pas) {
    grille.push(
      `<line class="evc-grille${v === 0 ? ' evc-zero' : ''}" x1="${gauche}" x2="${droite}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/>` +
        `<text class="evc-tick" x="${gauche - 6}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end">${v.toLocaleString('fr-FR')}</text>`,
    );
  }
  // Les années : la première, la dernière, et quelques-unes entre, sans se toucher.
  const espacement = Math.max(1, Math.ceil(annees.length / 5));
  const reperesX = annees.filter((_, i) => i === 0 || i === annees.length - 1 || (i % espacement === 0 && annees.length - 1 - i >= espacement));
  const axe = reperesX
    .map((a) => `<text class="evc-tick" x="${x(a).toFixed(1)}" y="${H - 6}" text-anchor="middle">${a}</text>`)
    .join('');
  const traits = ruptures
    .filter((r) => r.annee > a0 && r.annee <= annees[annees.length - 1])
    .map((r) => {
      const n = ruptures.indexOf(r) + 1;
      const xr = x(r.annee - 0.5);
      return (
        `<line class="evc-rupture" x1="${xr.toFixed(1)}" x2="${xr.toFixed(1)}" y1="${haut}" y2="${bas}"/>` +
        `<text class="evc-rupture-num" x="${(xr + 3).toFixed(1)}" y="${haut + 8}">${n}</text>`
      );
    })
    .join('');
  const courbes = p.series
    .map((s) => {
      // Une année manquante coupe le trait : on ne relie pas ce qu'on ne sait pas.
      let d = '';
      let leve = true;
      s.valeurs.forEach((v, i) => {
        if (v === null) {
          leve = true;
          return;
        }
        d += `${leve ? 'M' : 'L'} ${x(annees[i]).toFixed(1)} ${y(v).toFixed(1)} `;
        leve = false;
      });
      const isoles = s.valeurs
        .map((v, i) => ({ v, i }))
        .filter(({ v, i }) => v !== null && (s.valeurs[i - 1] ?? null) === null && (s.valeurs[i + 1] ?? null) === null)
        .map(({ v, i }) => `<circle class="evc-point evc-${s.classe}" cx="${x(annees[i]).toFixed(1)}" cy="${y(v!).toFixed(1)}" r="2.5"/>`)
        .join('');
      return `<path class="evc-trait evc-${s.classe}" d="${d.trim()}"/>${isoles}`;
    })
    .join('');
  // Le nom au bout de chaque courbe quand il y en a deux, écarté si les deux bouts se touchent.
  let etiquettes = '';
  if (p.series.length > 1) {
    const bouts = p.series
      .map((s) => {
        const i = s.valeurs.map((v, k) => (v === null ? -1 : k)).filter((k) => k >= 0).at(-1)!;
        return { s, yv: y(s.valeurs[i]!), xv: x(annees[i]) };
      })
      .sort((a, b) => a.yv - b.yv);
    for (let k = 1; k < bouts.length; k++) if (bouts[k].yv - bouts[k - 1].yv < 13) bouts[k].yv = bouts[k - 1].yv + 13;
    etiquettes = bouts
      .map((b) => `<text class="evc-nom" x="${(b.xv + 7).toFixed(1)}" y="${(b.yv + 4).toFixed(1)}">${echapper(b.s.nom)}</text>`)
      .join('');
  }
  // Une bande par année : son survol dit les chiffres.
  const bandes = annees
    .map((a, i) => {
      const morceaux = p.series.map((s) => (s.valeurs[i] == null ? null : `${s.nom} ${u.valeur(s.valeurs[i]!)}`)).filter(Boolean);
      if (!morceaux.length) return '';
      const larg = (droite - gauche) / Math.max(1, etendue);
      return `<rect class="evc-cible" x="${(x(a) - larg / 2).toFixed(1)}" y="${haut}" width="${larg.toFixed(1)}" height="${bas - haut}"><title>${echapper(`${a} : ${morceaux.join(' · ')} ${u.suite}`)}</title></rect>`;
    })
    .join('');
  const resume = p.series
    .map((s) => {
      const pts = s.valeurs.map((v, i) => ({ v, a: annees[i] })).filter((q) => q.v !== null);
      return `${s.nom} : ${u.valeur(pts[0].v!)} en ${pts[0].a}, ${u.valeur(pts.at(-1)!.v!)} en ${pts.at(-1)!.a}`;
    })
    .join(' ; ');
  return (
    `<figure class="evc-panneau"><figcaption class="evc-titre">${echapper(p.titre)}</figcaption>` +
    `<svg class="evc-svg" viewBox="0 0 ${L} ${H}" role="img" aria-label="${echapper(`${p.titre}, ${u.legende.replace(/, chaque année$/, '').toLowerCase()} — ${resume}`)}">` +
    grille.join('') +
    bandes +
    traits +
    courbes +
    etiquettes +
    axe +
    `</svg></figure>`
  );
}

/** Les quatre graphiques, la note des ruptures et le tableau ; `null` quand la série est trop courte. */
export function evolutionComptes(
  panneaux: Panneau[],
  annees: number[],
  ruptures: Rupture[] = [],
  /** Le nom du tableau : deux tableaux d'une même page ne portent pas le même. */
  nom = 'L’évolution des comptes',
  u: Unite = EUROS_PAR_HABITANT,
): string | null {
  if (annees.length < 3 || panneaux.length === 0) return null;
  const graphiques = panneaux.map((p) => graphique(p, annees, ruptures, u)).join('');
  const colonnes = panneaux.flatMap((p) => p.series.map((s) => ({ titre: p.series.length > 1 ? `${p.titre} — ${s.nom}` : p.titre, s })));
  const tableau =
    `<details class="sm evc-tableau"><summary>Le même en tableau</summary><div class="cpt-defile" role="region" tabindex="0" aria-label="${echapper(nom)}, en tableau">` +
    `<table><caption>${echapper(u.legende)}</caption><thead><tr><th scope="col">Année</th>` +
    colonnes.map((c) => `<th scope="col">${echapper(c.titre)}</th>`).join('') +
    `</tr></thead><tbody>` +
    annees
      .map(
        (a, i) =>
          `<tr><th scope="row">${a}</th>` +
          colonnes.map((c) => `<td>${c.s.valeurs[i] == null ? '—' : u.valeur(c.s.valeurs[i]!)}</td>`).join('') +
          `</tr>`,
      )
      .join('') +
    `</tbody></table></div></details>`;
  const notes = ruptures.length
    ? `<ol class="evc-ruptures">${ruptures.map((r) => `<li><strong>${r.annee}</strong> — ${echapper(r.texte)}</li>`).join('')}</ol>`
    : '';
  const lecture = `<p class="evc-lecture">${echapper(u.lecture(annees[0], annees[annees.length - 1]))}</p>`;
  return `<div class="evc">${graphiques}</div>${lecture}${notes}${tableau}`;
}

/**
 * Les ruptures connues des séries de l'OFGL, d'après les libellés des budgets
 * qu'il publie (lus le 9 décembre 2026). Avant une fusion, l'OFGL range les
 * anciennes collectivités sous le code de la nouvelle ; la collecte les
 * additionne (`scripts/echelons-emettre.ts`).
 */
const REGIONS_FUSIONNEES = ['27', '28', '32', '44', '75', '76', '84'];
export function rupturesCollectivite(echelon: 'departement' | 'region', code: string): Rupture[] {
  if (echelon === 'region') {
    const r: Rupture[] = [];
    if (REGIONS_FUSIONNEES.includes(code))
      r.push({ annee: 2016, texte: 'Les régions fusionnent : avant, les comptes des anciennes régions sont additionnés.' });
    if (code === '02' || code === '03')
      r.push({ annee: 2016, texte: 'La collectivité territoriale unique remplace la région et le département : ses comptes sont ceux des deux.' });
    if (code === '94')
      r.push({ annee: 2018, texte: 'La Collectivité de Corse remplace la région et les deux départements : ses comptes sont ceux des trois.' });
    r.push({ annee: 2018, texte: 'La dotation globale de fonctionnement des régions est remplacée par une part de la TVA nationale.' });
    return r.sort((a, b) => a.annee - b.annee);
  }
  switch (code) {
    case '69':
      return [{ annee: 2015, texte: 'La Métropole de Lyon exerce sur son territoire les compétences du département : avant, le Rhône entier ; depuis, le Rhône sans la Métropole.' }];
    case '75':
      return [{ annee: 2019, texte: 'La Ville de Paris réunit la commune et le département : avant, les comptes du seul département.' }];
    case '67A':
      return [{ annee: 2021, texte: 'La Collectivité européenne d’Alsace réunit le Bas-Rhin et le Haut-Rhin : avant, les comptes des deux départements additionnés.' }];
    case '2A':
    case '2B':
      return [{ annee: 2018, texte: 'La Collectivité de Corse reprend les compétences du département : ses comptes s’arrêtent en 2017.' }];
    case '972':
    case '973':
      return [{ annee: 2016, texte: 'La collectivité territoriale unique reprend les compétences du département : ses comptes s’arrêtent en 2015.' }];
    default:
      return [];
  }
}
