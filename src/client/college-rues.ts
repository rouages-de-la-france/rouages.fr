/**
 * « Le collège de votre rue », dans une commune partagée entre plusieurs
 * secteurs. Le fichier des rues se charge quand le champ prend la main ; la
 * recherche se fait ici, et l'adresse saisie n'est ni envoyée ni gardée.
 */
import type { RuesCommune } from '../../scripts/secondaire-emettre.ts';
import { aLieu } from '../modele/article-lieu.ts';
import { chercherRues, collegesDe, decouper, ditRue } from '../modele/college-rues.ts';
import { brancherCombobox } from './entete.ts';

const zone = document.querySelector<HTMLElement>('.cr-adresse');
if (zone) {
  const rue = zone.querySelector<HTMLInputElement>('#cr-rue')!;
  const numero = zone.querySelector<HTMLInputElement>('#cr-numero')!;
  const sortie = zone.querySelector<HTMLElement>('.cr-reponse')!;
  let donnees: Promise<RuesCommune> | null = null;
  let choisie = '';
  const charger = () => {
    donnees ??= fetch(`/territoires/college-rues/${zone.dataset.commune}.json`).then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json() as Promise<RuesCommune>;
    });
    // Un échec de réseau n'est pas définitif : la frappe suivante réessaie.
    donnees.catch(() => (donnees = null));
    return donnees;
  };
  const p = (t: string) => Object.assign(document.createElement('p'), { textContent: t });

  const repondre = async () => {
    if (!choisie) return;
    const d = await charger();
    const n = /^\d{1,4}/.exec(numero.value.trim());
    const { exact, reponses } = collegesDe(d, choisie, n ? Number(n[0]) : null);
    const liste = document.createElement('ul');
    for (const r of reponses) {
      const [nom, commune, communeNom, telephone] = d.u[r.college];
      const li = document.createElement('li');
      li.append(Object.assign(document.createElement('strong'), { textContent: nom.replace(/'/g, '’') }));
      if (commune !== zone.dataset.commune) li.append(`, ${aLieu(communeNom)}`);
      if (telephone) li.append(' : ', Object.assign(document.createElement('a'), { href: `tel:${telephone.replace(/\D/g, '')}`, textContent: telephone }));
      if (r.numeros) li.append(` — ${r.numeros}`);
      liste.append(li);
    }
    const ou = `${n && typeof d.r[choisie] !== 'number' ? `${numero.value.trim()}, ` : ''}${ditRue(choisie)}`;
    sortie.replaceChildren(
      p(
        exact
          ? reponses.length === 1 ? `${ou} :` : `${ou} : la carte cite plusieurs collèges, demandez au département lequel vaut pour vous.`
          : n ? `${ou} : la carte ne connaît pas ce numéro. Dans cette rue :` : `${ou} : cela dépend du numéro.`,
      ),
      liste,
    );
  };

  zone.hidden = false;
  brancherCombobox(rue, zone.querySelector<HTMLElement>('#cr-rue-liste')!, {
    preparer: () => void charger().catch(() => null),
    proposer: async (q) => chercherRues(await charger(), q).map((nom) => ({ nom: ditRue(nom), genre: '', detail: '', lien: '#college-lycee', cle: nom })),
    rien: 'La carte scolaire ne connaît pas cette rue. Le département peut répondre.',
    echec: () => sortie.replaceChildren(p('Les rues n’ont pas pu être lues. Réessayez dans un instant.')),
    choisir: (x) => {
      const { numero: n } = decouper(rue.value);
      if (n !== null) numero.value = String(n);
      choisie = (x as typeof x & { cle: string }).cle;
      rue.value = x.nom;
      void repondre();
    },
  });
  numero.addEventListener('input', () => void repondre());
  // Une rue qu'on retape efface la réponse de la précédente.
  rue.addEventListener('input', () => {
    choisie = '';
    sortie.replaceChildren();
  });
}
