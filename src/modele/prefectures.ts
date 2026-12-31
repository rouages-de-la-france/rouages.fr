/**
 * Les préfectures dont les recueils des actes administratifs sont lus
 * (`scripts/raa-emettre.ts`), et la page qui les liste. La collecte en part, et
 * la page de commune y renvoie : une seule table, pour que le lien affiché soit
 * bien celui de la préfecture du département.
 */
export const PREFECTURES: Record<string, { site: string; entree: string }> = {
  '03': { site: 'https://www.allier.gouv.fr', entree: '/Publications/Recueil-des-actes-administratifs-arretes' },
  '15': { site: 'https://www.cantal.gouv.fr', entree: '/Publications/Recueil-des-Actes-Administratifs' },
  '18': { site: 'https://www.cher.gouv.fr', entree: '/raa-recueils-des-actes-administratifs' },
  '23': { site: 'https://www.creuse.gouv.fr', entree: '/Publications/Les-Recueils-des-actes-administratifs' },
  '43': { site: 'https://www.haute-loire.gouv.fr', entree: '/Publications/Recueils-des-actes-administratifs' },
  '58': { site: 'https://www.nievre.gouv.fr', entree: '/Publications/Recueil-des-actes-administratifs' },
  '01': { site: 'https://www.ain.gouv.fr', entree: '/Publications/Recueil-des-actes-administratifs-RAA' },
  '07': { site: 'https://www.ardeche.gouv.fr', entree: '/Publications/Recueil-des-actes-administratifs' },
  '12': { site: 'https://www.aveyron.gouv.fr', entree: '/Publications/Recueil-des-actes-administratifs' },
  '19': { site: 'https://www.correze.gouv.fr', entree: '/Publications/Recueil-des-actes-administratifs' },
  '21': { site: 'https://www.cote-dor.gouv.fr', entree: '/Publications/Recueils-des-Actes-Administratifs' },
  '26': { site: 'https://www.drome.gouv.fr', entree: '/Publications/Recueil-des-actes-administratifs-RAA' },
  '36': { site: 'https://www.indre.gouv.fr', entree: '/raa-recueils-des-actes-administratifs' },
  '69': { site: 'https://www.rhone.gouv.fr', entree: '/Publications/Recueil-des-actes-administratifs-du-Rhone-RAA' },
  '87': { site: 'https://www.haute-vienne.gouv.fr', entree: '/Publications/Recueil-des-actes-administratifs' },
};
