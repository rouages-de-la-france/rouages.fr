/**
 * Un champ qui choisit une commune sans changer de page : « Près de chez
 * moi », la fiche à imprimer. La commune est dans l'adresse (`?c=03165`), qui
 * se partage ; à défaut, celle que le visiteur a choisie (`memoire.ts`).
 */
import { brancherCombobox, proposerCommunes } from './entete.ts';
import { memorisee } from './memoire.ts';
import { chargerIndex, type CommuneBreve } from './recherche-commune.ts';

export function brancherChampCommune(id: string, choisie: (c: CommuneBreve) => void, inconnue: (code: string) => void): void {
  const champ = document.getElementById(id) as HTMLInputElement | null;
  const liste = document.getElementById(`${id}-liste`);
  if (!champ || !liste) return;
  brancherCombobox(champ, liste, {
    proposer: proposerCommunes(),
    preparer: () => void chargerIndex().catch(() => null),
    rien: 'Aucune commune ne correspond.',
    choisir: (p) => {
      if (!p.commune) return;
      champ.value = p.commune.nom;
      history.pushState(null, '', `?c=${p.commune.code}`);
      choisie(p.commune);
    },
  });
  const depuisAdresse = async () => {
    const code = new URLSearchParams(location.search).get('c');
    const m = memorisee();
    if (!code && !m) return;
    const c = !code || code === m?.code ? m : ((await chargerIndex().catch(() => null))?.find((x) => x.code === code) ?? null);
    if (!c) return inconnue(code ?? '');
    champ.value = c.nom;
    choisie(c);
  };
  void depuisAdresse();
  addEventListener('popstate', () => void depuisAdresse());
}
