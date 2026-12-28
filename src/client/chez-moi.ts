/**
 * Le grand champ de l'accueil et des « Données de chez moi » : un territoire,
 * de la commune à la région, ou un sujet — la recherche de l'en-tête
 * (`recherche.ts`), en plus grand.
 *
 * Une adresse `/chez-moi?sujet=cantines` vient de la recherche, quand la
 * commune n'était pas connue : le champ ne propose alors que des communes, et
 * chacune mène droit à cette rubrique de sa page.
 */
import { brancherCombobox, proposerCommunes } from './entete.ts';
import { nomDuBloc, preparerRecherche, proposer } from './recherche.ts';

export function brancherChezMoi(id: string): void {
  const champ = document.getElementById(id) as HTMLInputElement | null;
  const liste = document.getElementById(`${id}-liste`);
  if (!champ || !liste) return;
  const bloc = location.pathname.startsWith('/chez-moi') ? new URLSearchParams(location.search).get('sujet') : null;
  const sujet = bloc && /^[a-z-]{2,60}$/.test(bloc) ? bloc : null;
  brancherCombobox(champ, liste, {
    proposer: sujet ? proposerCommunes(`#${sujet}`) : proposer,
    preparer: preparerRecherche,
    rien: sujet ? 'Aucune commune ne correspond.' : 'Rien trouvé. Essayez un seul mot, ou le nom d’une commune.',
  });
  if (!sujet) return;
  const etiquette = document.querySelector<HTMLElement>(`label[for="${id}"]`);
  void nomDuBloc(sujet).then((nom) => {
    if (nom && etiquette) etiquette.textContent = `${nom} : dans quelle commune ?`;
    champ.focus({ preventScroll: true });
  });
}
