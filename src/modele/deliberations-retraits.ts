/**
 * Un texte que le contrôle des délibérations lues a retiré ne revient pas sans que son motif de retrait parte aussi.
 *
 * Le 22 décembre 2026, une remise en place d'intitulés retirés à tort pour un nom a rétabli avec eux des résumés dont
 * un nombre n'était pas confirmé par Tesseract. Les fichiers disaient encore « résumé retiré » : c'est ce que ce
 * contrôle relit.
 */
const MOTIFS: [RegExp, 'objet' | 'resume'][] = [
  [/un nombre du résumé est absent|résumé trop éloigné|le résumé nomme quelqu'un|résumé retiré$/, 'resume'],
  [/intitulé introuvable|l'intitulé nomme quelqu'un/, 'objet'],
];

export function textesRevenus(d: { deliberations?: { numero: string; page: number; objet: string; resume: string }[]; ecartes?: string[] }): string[] {
  const anomalies: string[] = [];
  for (const [motif, champ] of MOTIFS) {
    const retraits = new Map<string, number>();
    for (const e of d.ecartes ?? []) if (motif.test(e)) retraits.set(e.split(' : ')[0], (retraits.get(e.split(' : ')[0]) ?? 0) + 1);
    for (const [etiquette, n] of retraits) {
      // Un numéro retiré par le contrôle ne désigne plus sa délibération : rien à comparer alors.
      const visees = (d.deliberations ?? []).filter((x) => x.numero === etiquette || (!x.numero && `page ${x.page}` === etiquette));
      const vides = visees.filter((x) => !x[champ]).length;
      if (visees.length && vides < Math.min(n, visees.length)) anomalies.push(`« ${etiquette} » : ${champ === 'objet' ? "l'intitulé" : 'le résumé'} est présent alors que le contrôle l'a retiré`);
    }
  }
  return anomalies;
}
