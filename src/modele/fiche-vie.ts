/**
 * Ce que la page d'une commune dit de la vie qu'on y mène : se soigner, l'eau
 * du robinet, la fibre, l'électricité et le gaz, le logement et son prix,
 * l'emploi et les trajets, les écoles, la délinquance enregistrée, la terre
 * agricole et les votes ; le sol consommé, le radon et les étiquettes
 * énergétiques des logements.
 *
 * Chaque jeu est écrit par son collecteur (`scripts/*-emettre.ts`), un fichier
 * par département. Ce module ne calcule rien qu'une page ne puisse refaire à
 * la main : des parts, des rapports, jamais un agrégat que la source ne
 * publie pas.
 */
import type { College as CollegeLu, Secondaire as SecondaireLu, SecondaireCommune as SecondaireBrut, Voisin as VoisinLu } from '../../scripts/secondaire-emettre.ts';
import { champsCorriges, correctionsCommunes, type ChampMairie, type DitDeLaMairie } from './corrections-communes.ts';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { national, parDepartement, type CommuneFiche } from './fiche-commune.ts';
import { communes, intercommunalites } from './territoires.ts';
import { leaderDe, type LeaderCommune } from './leader.ts';

/* ------------------------------------------------------------------ *
 * Les fichiers, tels que les collecteurs les écrivent.
 * ------------------------------------------------------------------ */

type SanteDep = {
  maj: string;
  annees: number[];
  dep: (number | null)[] | null;
  france: (number | null)[] | null;
  c: Record<string, [number | null, number | null][]>;
};
type EauQualiteDep = { maj: string; du: string; au: string; c: Record<string, [number, number, number, number, string | null, string, string]> };
type FibreDep = { maj: string; trimestre: string; annees: number[]; c: Record<string, [number, number, string, string, number[]]> };
type Valeurs = (number[] | null)[];
type ParcDep = { maj: string; millesimes: number[]; libelles: string[]; dep: Valeurs | null; france: Valeurs | null; c: Record<string, Valeurs> };
type EmploiDep = {
  maj: string;
  millesimes: number[];
  activite: string[];
  navettes: string[];
  dep: [Valeurs | null, number[] | null];
  france: [Valeurs | null, number[] | null];
  c: Record<string, [Valeurs | null, number[] | null]>;
};
type PrixLigne = [number, number | null, number | null, number, number | null, ...number[]];
type DetailLigne = [
  [number, number, number, number, number] | null,
  [number, number, number, number] | null,
  [number, number | null, number | null, number | null, number | null],
  [number, number | null, number | null],
  [number, number | null, number | null],
  /** Les maisons vendues avec des terres ou des bois, hors de la médiane : [ventes, prix médian] ; absent d'une ingestion antérieure. */
  [number, number | null]?,
  /** Année par année : [prix médian au m² des maisons sans terres ni bois, ventes] ; absent d'une ingestion antérieure. */
  [number | null, number][]?,
];
type DvfDep = {
  maj: string;
  annees: number[];
  fin?: string;
  minimum: number;
  dep: PrixLigne | null;
  c: Record<string, PrixLigne>;
  /** Le détail — fourchettes, surfaces, terrains nus —, quand la collecte l'a écrit. */
  x?: Record<string, DetailLigne>;
  xdep?: DetailLigne | null;
};
type Reference = { dep: (number | null)[]; france: (number | null)[] };
type IpsDep = {
  maj: string;
  rentrees: Record<'école' | 'collège', string>;
  references: Record<'école' | 'collège', Reference> | null;
  /** Les indicateurs du brevet, par UAI (`scripts/ips-emettre.ts`) ; absents des fichiers d'avant le 26 novembre 2026. */
  brevet?: { session: string; u: Record<string, [number | null, number | null, number | null, number | null, number | null, number | null]> };
  c: Record<string, [string, string, 'public' | 'privé', number, 'école' | 'collège'][]>;
};
type DelinquanceDep = {
  maj: string;
  annees: number[];
  indicateurs: [string, string][];
  dep: (number | null)[] | null;
  c: Record<string, ([number, ...(number | null)[]] | null)[]>;
};
type AgricultureDep = { maj: string; recensement: number; c: Record<string, [number, number, number, number]> };
type FiliereLigne = [number, number, number, number, string[]];
type EnergieDep = { maj: string; annee: number; c: Record<string, [FiliereLigne | null, FiliereLigne | null]> };

const santeDep = parDepartement<SanteDep>('sante');
const eauDep = parDepartement<EauQualiteDep>('eau-qualite');
const fibreDep = parDepartement<FibreDep>('fibre');
type ServiceAssainissementBrut = [string, string, string, string, string, string, string, string];
type AssainissementDep = { maj: string; exercices: { AC: number; ANC: number }; c: Record<string, [ServiceAssainissementBrut[], ServiceAssainissementBrut[]]> };
const assainissementDep = parDepartement<AssainissementDep>('assainissement');
type VacanceDep = { maj: string; millesimes: number[]; c: Record<string, [number, number | null, number | null, number | null][]> };
const vacanceDep = parDepartement<VacanceDep>('vacance');
type BatimentsBrut = [number, number, number, number[], number[], [number, number], [number, number, [number, string, string, string][]], [number, number, number, number], number[]];
type BatimentsDep = { maj: string; millesime: string; periodes: string[]; usages: string[]; argile: string[]; c: Record<string, BatimentsBrut> };
const batimentsDep = parDepartement<BatimentsDep>('batiments');
type DecheteriesDep = { maj: string; annee: number; c: Record<string, [string, string, string, 0 | 1, number | null][]> };
const decheteriesDep = parDepartement<DecheteriesDep>('decheteries');
type PoliceDep = { maj: string; annee: number; c: Record<string, [number, number, number, 0 | 1]> };
const policeDep = parDepartement<PoliceDep>('police');
type CantineBrute = [string, string, 0 | 1 | null, 0 | 1 | null, string, number | null, string, number | null, number | null, 0 | 1 | null];
type CantinesDep = { maj: string; campagne: number | null; c: Record<string, CantineBrute[]> };
const cantinesDep = parDepartement<CantinesDep>('cantines');
type SteuDep = { maj: string; c: Record<string, [string, number | null, number | null, string, string][]> };
const steuDep = parDepartement<SteuDep>('steu');
type VoirieDep = { maj: string; annee: number | null; c: Record<string, number | [number, number | null]> };
const voirieDep = parDepartement<VoirieDep>('voirie');
type ForetsDep = { maj: string; c: Record<string, { f: [string, string, number, 0 | 1][]; b: [number, number, number, number, number, number | null] | null }> };
const foretsDep = parDepartement<ForetsDep>('forets');
const parcDep = parDepartement<ParcDep>('parc');
const emploiDep = parDepartement<EmploiDep>('emploi');
const dvfDep = parDepartement<DvfDep>('dvf');
const ipsDep = parDepartement<IpsDep>('ips');
const secondaireDep = parDepartement<Pick<SecondaireLu, 'maj' | 'carte' | 'rentree' | 'session'> & { u: Record<string, CollegeLu>; y: Record<string, VoisinLu>; c: Record<string, SecondaireBrut> }>('secondaire');
const delinquanceDep = parDepartement<DelinquanceDep>('delinquance');
const agricultureDep = parDepartement<AgricultureDep>('agriculture');
type RpgDep = { m: string; groupes: Record<string, string>; c: Record<string, [number, number, number, [number, number][]]> };
const rpgDep = parDepartement<RpgDep>('rpg');
const energieDep = parDepartement<EnergieDep>('energie');
export type Participation = [number, number, number, number, number];
/** Les premiers candidats ou listes [libellé, voix], les voix des autres, le nombre de circonscriptions. */
export type Voix = [[string, number][], number, number];
type VotesDep = {
  maj: string;
  scrutins: { id: string; nom: string; date: string; france: Participation | null }[];
  c: Record<string, [Participation | null, Voix | null][]>;
};
const votesDep = parDepartement<VotesDep>('votes');
type ConsoDep = { maj: string; annees: number[]; c: Record<string, [number[], number, number, number, number, number | null, number | null]> };
type RadonDep = { maj: string; arrete: string; publie?: string | null; c: Record<string, number[]> };
type DpeDep = { maj: string; base: string; dep: number[] | null; france: number[]; c: Record<string, number[]> };
const consoDep = parDepartement<ConsoDep>('artificialisation');
const radonDep = parDepartement<RadonDep>('radon');
const dpeDep = parDepartement<DpeDep>('dpe');
type DotationsDep = { maj: string; annees: number[]; c: Record<string, [(number | null)[], (number | null)[] | null, number[]]> };
const dotationsDep = parDepartement<DotationsDep>('dotations');
type CafDep = { maj: string; annees: number[]; c: Record<string, [(number[] | null)[], number]> };
const cafDep = parDepartement<CafDep>('caf');
type DaeDep = { maj: string; c: Record<string, [number, number]> };
type AccidentsDep = { maj: string; annees: number[]; c: Record<string, [number, number, number]> };
const daeDep = parDepartement<DaeDep>('dae');
const accidentsDep = parDepartement<AccidentsDep>('accidents');
type GaresDep = {
  maj: string;
  annee: number;
  c: Record<string, { g: [string, number][] } | { p: [string, string, number, number] }>;
};
const garesDep = parDepartement<GaresDep>('gares');
type TransportsDep = {
  maj: string;
  /** Le lundi de la semaine dont les passages sont comptés. */
  s?: string;
  /** Les réseaux cités : titre, éditeur, fiche au Point d'accès national. */
  r: Record<string, [string, string, string]>;
  c: Record<string, ({ n: number; r: string[]; a?: string[] } | { p: [string, string, number, string[]] }) & { h?: [string, number[], number]; z?: 1 }>;
};
const transportsDep = parDepartement<TransportsDep>('transports');
type AntennesDep = { maj: string; trimestre: string; operateurs: string[]; c: Record<string, [number, number, number, number][]> };
const antennesDep = parDepartement<AntennesDep>('antennes');
type PartsDep = [number[], number[][]];
type CouvertureDep = { maj: string; t: string; au: string; ops: string[]; carroyage?: number; c: Record<string, { n: number; s?: PartsDep; h?: number; p?: PartsDep }> };
const couvertureDep = parDepartement<CouvertureDep>('couverture');
type AccesDep = {
  maj: string;
  s?: string;
  carroyage: number;
  bpe: number;
  /** Les services, dans l'ordre des distances de chaque commune : clé et nom. */
  services: [string, string][];
  c: Record<string, { h: number; s: [number, number, number, number][]; a?: [number, number] }>;
};
const accesDep = parDepartement<AccesDep>('acces');
type ProductionDep = { maj: string; au: string; filieres: string[]; c: Record<string, [number, number, number, number, 0 | 1 | 2][]> };
const productionDep = parDepartement<ProductionDep>('production');
type MonumentsDep = { maj: string; c: Record<string, [string, string, 0 | 1][]> };
const monumentsDep = parDepartement<MonumentsDep>('monuments');
type CultureDep = { maj: string; base: string; types: string[]; c: Record<string, [number, string, string, number][]> };
const cultureDep = parDepartement<CultureDep>('culture');
type InvestissementDep = { maj: string; exercices: number[]; c: Record<string, [number, string, string, number, number][]> };
const investissementDep = parDepartement<InvestissementDep>('investissement');
type LoyerBrut = [number, number, number, 0 | 1 | 2, number, number];
type LoyersDep = { maj: string; millesime: number; c: Record<string, [LoyerBrut | null, LoyerBrut | null]> };
const loyersDep = parDepartement<LoyersDep>('loyers');
type RechargeDep = { maj: string; dates: { irve: string; bnlc: string }; c: Record<string, [number, number, number, number, number]> };
const rechargeDep = parDepartement<RechargeDep>('recharge');
type ObjetsDep = { maj: string; c: Record<string, [number, number, [string, string, 0 | 1][]]> };
const objetsDep = parDepartement<ObjetsDep>('objets');
type EuropeDep = {
  maj: string;
  periode: string;
  c: Record<string, { n: number; ue: number; total: number; f: [string, number, number][]; m?: number; p: ProjetEurope[] }>;
};
/** Voir `Projet` dans `scripts/europe-emettre.ts`. */
type ProjetEurope = [
  string, string, number, number, number, string, string, string, string, number, number,
  { s: [string, string][]; c: string; k: [number, number] | null; d?: string } | 0,
  number?,
];
const europeDep = parDepartement<EuropeDep>('europe');
const europe21Dep = parDepartement<EuropeDep>('europe21');
type LigneMairie = [string, string, string, string, string, number | null, number | null, string, string, string, ([string, string, 'page' | 'ios' | 'android' | 'site'][])?];
type MairiesDep = { maj: string; c: Record<string, LigneMairie[]> };
const mairiesDep = parDepartement<MairiesDep>('mairies');
const titresDep = parDepartement<{ maj: string; annee: string; c: Record<string, [string, number][]> }>('titres');
type SolsPolluesDep = {
  maj: string;
  inventaires: string[];
  etats: string[];
  activites: string[];
  c: Record<string, { n: number; i: number[]; s: [string, string | null, number, number[], string, number][] }>;
};
const solsPolluesDep = parDepartement<SolsPolluesDep>('sols-pollues');
type InstructionsSspDep = { maj: string; statuts: string[]; c: Record<string, [string, string | null, number, string][]> };
const instructionsSspDep = parDepartement<InstructionsSspDep>('instructions-ssp');
type FrichesDep = { maj: string; statuts: string[]; types: string[]; sources: string[]; c: Record<string, [string, number, number, number, number | null][]> };
const frichesDep = parDepartement<FrichesDep>('friches');
type ZonesActiviteDep = { maj: string; natures: string[]; statutsFriches: string[]; c: Record<string, [string | null, number, number, number, number, number[]][]> };
const zonesActiviteDep = parDepartement<ZonesActiviteDep>('zones-activite');
type AlimconfianceDep = { maj: string; activites: string[]; niveaux: string[]; c: Record<string, [string | null, string, number, string, number][]> };
const alimconfianceDep = parDepartement<AlimconfianceDep>('alimconfiance');
type IcpeDep = {
  maj: string;
  regimes: string[];
  activites: string[];
  c: Record<string, { n: number; r: number[]; sv: [number, number]; l: [string, string | null, number, 0 | 1 | 2, number, string, number][] }>;
};
const icpeDep = parDepartement<IcpeDep>('icpe');
type Couverture = [number, number, number, number, number];
const petiteEnfanceFichier = national<{
  maj: string;
  annee: number;
  france: Couverture;
  e: Record<string, Couverture>;
  c: Record<string, Couverture>;
  d?: Record<string, Couverture>;
  r?: Record<string, Couverture>;
}>('petite-enfance.json');
type ProjetBrut = [number, string, string, number, number];
const investissementCollectivites = national<{ maj: string; exercices: number[]; e: Record<string, ProjetBrut[]>; d: Record<string, ProjetBrut[]> }>(
  'investissement-collectivites.json',
);
let intercoDe: Map<string, { siren: string; nom: string }> | null = null;
type TravailDep = {
  maj: string;
  debut: number;
  fin: number;
  secteurs: string[];
  debutInscrits: number;
  finInscrits: number;
  c: Record<string, [(number | null)[], [number, number, number][], (number | null)[]]>;
};
const travailDep = parDepartement<TravailDep>('travail');
type AppellationsDep = { maj: string; dates: { ao: string; ig: string }; c: Record<string, [string[], string[]]> };
const appellationsDep = parDepartement<AppellationsDep>('appellations');
type SecheresseDep = { maj: string; annee: number; du: string; au: string; debut: number; c: Record<string, [number, number, number, number, number, number[]]> };
const secheresseDep = parDepartement<SecheresseDep>('secheresse');
type ZonagesDep = { maj: string; dates: Record<string, string>; c: Record<string, [string[], string, string, 0 | 1 | 2, string?, string[]?, (0 | 1 | 2)?, (0 | 1)?, number?, string?]> };
const zonagesDep = parDepartement<ZonagesDep>('zonages');
type LieuDep = string | [string, string];
type LieuxDep = { maj: string; c: Record<string, [LieuDep[], LieuDep[], LieuDep[]]> };
const lieuxDep = parDepartement<LieuxDep>('lieux');
type HebergementsDep = { maj: string; c: Record<string, [string, string, string, string, number | null][]> };
const hebergementsDep = parDepartement<HebergementsDep>('hebergements');
type ToilettesDep = { maj: string; c: Record<string, [number, number, 'gratuit' | 'payant' | 'clientele' | 'inconnu', string, 0 | 1 | null, string, string][]> };
const toilettesDep = parDepartement<ToilettesDep>('toilettes');
type CarburantsDep = { maj: string; services: string[]; c: Record<string, [number, number, string, 0 | 1, 0 | 1, [string, number | null, string, '' | 't' | 'd', string][], number[], number][]> };
const carburantsDep = parDepartement<CarburantsDep>('carburants');
type BioDep = { maj: string; annee: number; anneeSurfaces: number; c: Record<string, { o: [number, number][]; a: [number, number, number, number]; p: [string, number][]; s: [number, number | null, number | null, number | null] | null; h: [number, number | null][] }> };
const bioDep = parDepartement<BioDep>('bio');
type BioOperateursDep = { maj: string; c: Record<string, [string | null, string, string, string, string][]> };
const bioOperateursDep = parDepartement<BioOperateursDep>('bio-operateurs');
type CovoiturageDep = { maj: string; c: Record<string, [number, number][]> };
const covoiturageDep = parDepartement<CovoiturageDep>('covoiturage');
type SportDep = { maj: string; c: Record<string, [string, string, string, string, string, string, string, number, number, string[], number, number][]> };
const sportDep = parDepartement<SportDep>('sport');
type RgeDep = { maj: string; c: Record<string, [string | null, string, string[], 0 | 1, [string, string, string, string][]][]> };
const rgeDep = parDepartement<RgeDep>('rge');
type RaaDep = { maj: string; fascicules: Record<string, [string, string]>; c: Record<string, [string, string, string, string, string, string, number, 0 | 1, 0 | 1, (0 | 1)?][]> };
const raaDep = parDepartement<RaaDep>('raa');
type DelibLuesDep = {
  maj: string;
  familles: string[];
  c: Record<string, { page: string; sources?: [string, string][]; bloque: '' | 'robots' | 'robots-ia' | 'robots-agent'; malgre?: '' | 'robots' | 'robots-ia'; manque?: ManqueDeliberations; docs: [string, string, string?, string?, string?][]; d: [string, string, number, string, string, string, [number, number | null, number | null] | 0, number, number][] }>;
};
const delibLuesDep = parDepartement<DelibLuesDep>('deliberations-lues');
type BaignadeDep = { maj: string; saison: number; c: Record<string, [string, string, string, string][]> };
const baignadeDep = parDepartement<BaignadeDep>('baignade');

/* ------------------------------------------------------------------ *
 * Les formes, telles que la page les affiche.
 * ------------------------------------------------------------------ */

export interface Sante {
  annees: number[];
  /** Par année : l'APL aux généralistes, puis aux généralistes de 65 ans ou moins. */
  apl: [number | null, number | null][];
  /** Moyennes pondérées par la population, comme l'INSEE les publie. */
  departement: (number | null)[] | null;
  france: (number | null)[] | null;
  /** Paris, Lyon, Marseille : chaque arrondissement, la dernière année. */
  arrondissements: { code: string; apl: number }[];
  maj: string;
}

export interface EauRobinet {
  du: string;
  au: string;
  prelevements: number;
  /** Prélèvements non conformes aux limites de qualité microbiologiques. */
  bacterio: number;
  /** … aux limites de qualité chimiques. */
  chimique: number;
  /** Conformes sous dérogation préfectorale. */
  derogation: number;
  dernierNonConforme: string | null;
  maitreOuvrage: string;
  exploitant: string;
  maj: string;
}

/** Un service d'assainissement qui dessert la commune (SISPEA). */
export interface ServiceAssainissement {
  entite: string;
  /** La collectivité qui en a la charge, et son SIREN. */
  collectivite: string;
  siren: string;
  /** « Régie », « Délégation »… */
  mode: string;
  /** « Régie à autonomie financière », « Délégation de service public »… */
  statut: string;
  /** Le délégataire, quand il y en a un. */
  operateur: string;
  /** Les dates du mode de gestion, AAAA-MM-JJ ou vides. */
  debut: string;
  fin: string;
}

export interface Assainissement {
  collectif: ServiceAssainissement[];
  nonCollectif: ServiceAssainissement[];
  exercices: { AC: number; ANC: number };
  maj: string;
}

/** Les stations d'épuration situées dans la commune, d'après le Sandre (`scripts/steu-emettre.ts`). */
export interface Stations {
  stations: { nom: string; capacite: number | null; annee: number | null; principale: string }[];
  maj: string;
}

/** Les forêts de la commune : les forêts publiques de l'ONF et le taux de boisement (`scripts/forets-emettre.ts`). */
export interface Forets {
  publiques: { nom: string; id: string; part: number; domaniale: boolean }[];
  boisement: { hectares: number; taux: number; feuillus: number; coniferes: number; mixtes: number; annee: number | null } | null;
  maj: string;
}

/** Une déchèterie de la commune (annuaire SINOE de l'ADEME). */
export interface Decheterie {
  nom: string;
  /** L'exploitant, s'il est public ; vide s'il est privé (jamais nommé). */
  exploitant: string;
  /** REGIE, ENTRE, GESDE, PRIVE (voir `scripts/decheteries-emettre.ts`). */
  mode: string;
  professionnels: boolean;
  ouverture: number | null;
}

export interface Decheteries {
  sites: Decheterie[];
  annee: number;
  maj: string;
}

/**
 * La police municipale d'après l'enquête du ministère de l'Intérieur
 * (`scripts/police-emettre.ts`). `null` dans les effectifs : la commune n'a pas
 * déclaré de service cette année-là.
 */
export interface Police {
  effectifs: { agents: number; asvp: number; gardes: number; enCommun: boolean } | null;
  annee: number;
  maj: string;
}

/** Un restaurant collectif, d'après le registre de Ma Cantine (`scripts/cantines-emettre.ts`). */
export interface Cantine {
  nom: string;
  secteurs: string[];
  public: boolean | null;
  concede: boolean | null;
  /** S sur place, L livré, C cuisine centrale, CS cuisine centrale qui sert aussi sur place. */
  production: string;
  repas: number | null;
  centrale: string;
  bio: number | null;
  egalimHorsBio: number | null;
  /** La déclaration est celle de la cuisine centrale qui le livre. */
  viaCentrale: boolean;
}
export interface Cantines {
  restaurants: Cantine[];
  campagne: number | null;
  maj: string;
}

/** Les bâtiments de la commune, d'après la BDNB (`scripts/batiments-emettre.ts`). */
export interface Batiments {
  groupes: number;
  /** Groupes décrits par les fichiers fonciers, et leurs logements. */
  decrits: number;
  logements: number;
  /** Bâtiments par période de construction, sur ceux dont l'année est connue. */
  periodes: { periode: string; n: number }[];
  usages: { usage: string; n: number }[];
  coproprietes: { n: number; logements: number };
  social: { ensembles: number; logements: number; detail: { logements: number; annees: string; types: string; etiquette: string }[] };
  chaleur: { raccordes: number; moins100: number; de100a200: number; de200a400: number };
  argile: { alea: string; n: number }[];
  millesime: string;
  maj: string;
}

/** Les logements vacants du parc privé, millésime par millésime (LOVAC, `scripts/vacance-emettre.ts`) ; null sous le secret. */
export interface Vacance {
  serie: { millesime: number; vacants: number | null; longue: number | null; parc: number | null }[];
  maj: string;
}

export interface Fibre {
  trimestre: string;
  locaux: number;
  raccordables: number;
  porteur: string;
  zone: string;
  /** L'année à partir de laquelle tous les locaux sont concernés par la fin du cuivre, s'il y en a une. */
  finCuivre: number | null;
  /** Les locaux concernés, fin d'année par fin d'année. */
  cuivre: { annee: number; locaux: number }[];
  maj: string;
}

export interface Parc {
  millesimes: number[];
  libelles: string[];
  commune: Valeurs;
  departement: Valeurs | null;
  france: Valeurs | null;
  maj: string;
}

export interface Emploi {
  millesimes: number[];
  libellesActivite: string[];
  libellesNavettes: string[];
  activite: Valeurs | null;
  navettes: number[] | null;
  departement: [Valeurs | null, number[] | null];
  france: [Valeurs | null, number[] | null];
  maj: string;
}

export interface PrixVentes {
  maisons: number;
  m2Maison: number | null;
  prixMaison: number | null;
  appartements: number;
  m2Appartement: number | null;
  parAnnee: number[];
}

/** La fourchette et les surfaces des logements vendus, et les terrains nus ; voir `scripts/dvf-emettre.ts`. */
export interface DetailVentes {
  maison: { q1: number; q3: number; surface: number; pieces: number; terrain: number | null } | null;
  appartement: { q1: number; q3: number; surface: number; pieces: number } | null;
  batir: { ventes: number; m2: number | null; q1: number | null; q3: number | null; surface: number | null };
  terres: { ventes: number; hectare: number | null; surface: number | null };
  bois: { ventes: number; hectare: number | null; surface: number | null };
  /** Les maisons vendues avec des terres ou des bois, comptées à part de la médiane ; null avant la décision du 20 novembre 2026. */
  avecTerres: { ventes: number; prix: number | null } | null;
  /** Le prix médian au m² des maisons sans terres ni bois, année par année (null sous dix ventes). */
  parAnnee: { m2: number | null; ventes: number }[] | null;
}

export interface Immobilier {
  annees: number[];
  /** Le dernier mois couvert quand la dernière année n'est qu'un semestre (`src/modele/periode-ventes.ts`). */
  fin: string | null;
  minimum: number;
  commune: PrixVentes;
  departement: PrixVentes | null;
  detail: DetailVentes | null;
  detailDepartement: DetailVentes | null;
  maj: string;
}

export interface Etablissement {
  uai: string;
  nom: string;
  secteur: 'public' | 'privé';
  ips: number;
  type: 'école' | 'collège';
}

/** Le brevet d'un collège, série générale, d'après les indicateurs de valeur ajoutée de la DEPP. */
export interface BrevetCollege {
  uai: string;
  nom: string;
  secteur: 'public' | 'privé';
  candidats: number | null;
  /** Taux de réussite, en %. */
  taux: number | null;
  /** Sa valeur ajoutée, en points : constaté moins attendu ; null sous quarante candidats. */
  vaTaux: number | null;
  /** Note moyenne aux épreuves écrites, sur 20. */
  note: number | null;
  vaNote: number | null;
  /** Taux d'accès de la sixième à la troisième, en %. */
  acces: number | null;
}

export interface Ecoles {
  rentrees: Record<'école' | 'collège', string>;
  etablissements: Etablissement[];
  /** La session du brevet, et ses collèges de la commune. */
  brevet: { session: string; colleges: BrevetCollege[] } | null;
  references: Record<'école' | 'collège', Reference> | null;
  maj: string;
}

/** Le bac d'un lycée dans une voie, d'après les indicateurs de valeur ajoutée de la DEPP. Taux en %, valeurs ajoutées en points. */
export interface BacVoie {
  candidats: number | null;
  reussite: number | null;
  vaReussite: number | null;
  /** De la seconde au bac. */
  acces: number | null;
  vaAcces: number | null;
  mentions: number | null;
  vaMentions: number | null;
}

/** Les mairies équipées pour les cartes d'identité et les passeports, la plus proche d'abord. */
export interface TitresIdentite {
  mairies: { code: string; nom: string; km: number; telephone: string | null }[];
  annee: string;
  maj: string;
}

export interface SecondaireCommune {
  /** Les collèges publics de secteur ; vide quand la carte scolaire ne dit rien de la commune. */
  colleges: { nom: string; commune: string; communeNom: string; telephone: string; autre?: string }[];
  /** Vrai quand toute la commune relève du ou des mêmes collèges. */
  entier: boolean;
  /** Vrai quand la commune est partagée et que le fichier de ses rues est publié. */
  rues: boolean;
  /** Quand la commune n'a pas de lycée public : les plus proches, à vol d'oiseau de son centre. */
  proches: { nom: string; autre?: string; commune: string; communeNom: string; secteur: 'public' | 'privé'; voies: string; km: number }[];
  lycees: { nom: string; /** Quand l'annuaire et les indices du ministère ne lui donnent pas le même nom. */ autre?: string; secteur: 'public' | 'privé'; ips: number | null; ipsDep: number | null; ipsFrance: number | null; gt: BacVoie | null; pro: BacVoie | null }[];
  carte: string;
  rentree: string;
  session: string;
  maj: string;
}

export interface IndicateurDelinquance {
  nom: string;
  unite: string;
  /** Pour mille habitants — pour mille logements pour les cambriolages. */
  taux: number;
  tauxDepartement: number | null;
  /** Le nombre, année par année ; null quand l'année n'est pas diffusée. */
  serie: (number | null)[];
}

export interface Delinquance {
  annees: number[];
  indicateurs: IndicateurDelinquance[];
  /** Les indicateurs que le SSMSI ne diffuse pas pour cette commune. */
  masques: string[];
  maj: string;
}

export interface Agriculture {
  recensement: number;
  sau: number;
  cereales: number;
  prairies: number;
  permanentes: number;
  maj: string;
}

/** Les surfaces agricoles déclarées dans la commune, d'après le RPG de l'IGN (`scripts/rpg-emettre.ts`). */
export interface Terres {
  millesime: string;
  /** En hectares. */
  ha: number;
  bio: number;
  parcelles: number;
  groupes: { nom: string; ha: number }[];
  /** La surface de la commune, en hectares, d'après le Cerema, pour situer la part cultivée. */
  surface: number | null;
}

export interface FiliereEnergie {
  residentiel: number;
  points: number;
  total: number;
  mailles: number;
  distributeurs: string[];
}

export interface Energie {
  annee: number;
  electricite: FiliereEnergie | null;
  gaz: FiliereEnergie | null;
  maj: string;
}

export interface Votes {
  scrutins: VotesDep['scrutins'];
  resultats: (Participation | null)[];
  voix: (Voix | null)[];
  maj: string;
}

/** Les espaces naturels, agricoles et forestiers consommés, en hectares. */
export interface Artificialisation {
  annees: number[];
  /** Chaque année, du 1er janvier au 1er janvier suivant. */
  serie: number[];
  total: number;
  habitat: number;
  activites: number;
  /** La décennie de référence de la loi, 2011 à 2021, et ce qui a suivi. */
  reference: number | null;
  depuis: number | null;
  /** La surface de la commune. */
  surface: number;
  maj: string;
}

export interface Radon {
  /** Les zones, de 1 à 3 ; plusieurs quand la commune en a réuni plusieurs. */
  zones: number[];
  arrete: string;
  /** L'année de publication du fichier. */
  publie: string | null;
  maj: string;
}

/** Diagnostics de performance énergétique, par étiquette de A à G. */
export interface Dpe {
  commune: number[];
  departement: number[] | null;
  france: number[];
  base: string;
  maj: string;
}

/** La DGF notifiée chaque année, et ce qui la compose la dernière. */
export interface Dotations {
  annees: number[];
  dgf: (number | null)[];
  /** La dotation des communes nouvelles, hors du total « DGF » de la DGCL. */
  communeNouvelle: (number | null)[] | null;
  /** Nul quand les parts de la dernière année ne font pas le total. */
  parts: {
    forfaitaire: number;
    dsu: number;
    dsr: number;
    dnp: number;
    dacom: number;
    bourgCentre: number;
    perequation: number;
    cible: number;
  } | null;
  /** La longueur de voirie retenue pour la DSR, en mètres, et l'année d'avant (`scripts/voirie-emettre.ts`). */
  voirie: { metres: number; avant: number | null; annee: number | null; maj: string } | null;
  maj: string;
}

/** Les foyers allocataires de la CAF en décembre, arrondis à 5 par elle. */
export interface Caf {
  annee: number;
  foyers: number;
  personnes: number;
  rsa: number;
  primeActivite: number;
  logement: number;
  familiales: number;
  jeuneEnfant: number;
  /** Les foyers de chaque année, pour la tendance. */
  serie: (number | null)[];
  annees: number[];
  /** Paris, Lyon, Marseille : une somme d'arrondissements, donc d'arrondis. */
  somme: boolean;
  maj: string;
}

/** Les défibrillateurs déclarés à Géo'DAE ; zéro est une réponse. */
export interface Defibrillateurs {
  appareils: number;
  exterieurs: number;
  maj: string;
}

/** Les accidents corporels de la circulation, sur plusieurs années ; zéro est une réponse. */
export interface Route {
  debut: number;
  fin: number;
  accidents: number;
  tues: number;
  blesses: number;
  maj: string;
}

/**
 * Les gares de voyageurs de la commune ; à défaut, la plus proche de sa
 * mairie, à vol d'oiseau. Rien sur les trains qui s'y arrêtent.
 */
export interface Gares {
  ici: { nom: string; voyageurs: number }[];
  proche: { nom: string; code: string; commune: string; km: number; voyageurs: number } | null;
  annee: number;
  maj: string;
}

/**
 * Les arrêts de transport en commun de la commune et les réseaux qui les
 * inscrivent dans leurs horaires ; à défaut, l'arrêt le plus proche de son
 * centre. Rien sur la fréquence.
 */
export interface Transports {
  arrets: number;
  /** Les arrêts nommés, quand ils sont peu nombreux. */
  noms: string[] | null;
  reseaux: { titre: string; editeur: string; url: string }[];
  proche: { nom: string; code: string; commune: string; km: number } | null;
  /** L'arrêt le plus desservi (ou l'arrêt le plus proche) : ses passages du lundi au dimanche, ses lignes. */
  desserte: { nom: string; jours: number[]; lignes: number } | null;
  /** Les fichiers d'horaires qui couvrent la semaine n'y prévoient aucun passage. */
  aucunPassage: boolean;
  /** Le lundi de la semaine comptée. */
  semaine: string | null;
  maj: string;
}

/**
 * Les sites mobiles installés sur la commune, par opérateur ; aucun est une
 * réponse. Des antennes, pas une couverture.
 */
export interface Antennes {
  operateurs: { nom: string; sites: number; g4: number; g5: number }[];
  /** La date de la liste, AAAA-MM-JJ : le dernier jour du trimestre. */
  au: string;
  maj: string;
}

/** Une part de la surface, en pour cent, par niveau de la carte de couverture 4G. */
export interface PartsCouverture {
  tbc: number;
  bc: number;
  cl: number;
  aucune: number;
}

/** Les parts pour au moins un opérateur, puis opérateur par opérateur. */
export interface PartsParOperateur {
  meilleure: PartsCouverture;
  operateurs: ({ nom: string } & PartsCouverture)[];
}

/**
 * La couverture 4G théorique de la commune : en part de sa surface (`null`
 * quand la commune est trop petite pour la grille de mesure) et en part de
 * ses habitants (`null` hors du carroyage de l'INSEE, ou sans carreau habité).
 */
export interface CouvertureMobile {
  surface: PartsParOperateur | null;
  habitants: number | null;
  parHabitants: PartsParOperateur | null;
  /** L'année du carroyage de l'INSEE. */
  carroyage: number | null;
  /** La date des cartes, AAAA-MM-JJ : le dernier jour du trimestre. */
  au: string;
  maj: string;
}

/** Un service de la vie courante : la part des habitants à 1, 5 et 10 km ou moins, en pour cent ; la distance médiane en km, null au-delà de 60 km. */
export interface DistanceService {
  cle: string;
  /** « une pharmacie », « La Poste (bureau, relais ou agence postale) ». */
  nom: string;
  parts: [number, number, number];
  mediane: number | null;
}

/**
 * Les habitants à distance, d'après le carroyage de l'INSEE : des services
 * de la vie courante — le médecin généraliste d'abord — et des arrêts
 * desservis dans la semaine comptée. Distances à vol d'oiseau, du centre de
 * chaque carreau de 200 m. Voir `scripts/acces-emettre.ts`.
 */
export interface Acces {
  habitants: number;
  services: DistanceService[];
  /** Le médecin généraliste, parmi les services. */
  medecin: DistanceService | null;
  /** Part des habitants à 800 m ou moins d'un arrêt desservi dans la semaine, puis dix fois chaque jour ouvré. */
  arrets: { desservi: number; frequent: number } | null;
  /** Le lundi de la semaine comptée. */
  semaine: string | null;
  carroyage: number;
  bpe: number;
  maj: string;
}

/**
 * L'électricité produite dans la commune, par filière, d'après le registre
 * national des installations ; aucune installation est une réponse. L'énergie
 * est celle injectée sur le réseau sur un an, autoconsommation exclue.
 */
export interface Production {
  /** `energie` : connue, partielle — un minimum —, ou inconnue. */
  filieres: { nom: string; installations: number; kw: number; mwh: number; energie: 'connue' | 'partielle' | 'inconnue' }[];
  au: string;
  maj: string;
}

/** Les immeubles protégés au titre des monuments historiques ; aucun est une réponse. */
export interface Monuments {
  liste: { reference: string; titre: string; classe: boolean }[];
  maj: string;
  /** Les objets mobiliers protégés (base Palissy), quand la collecte a tourné. */
  objets: { classes: number; inscrits: number; liste: { reference: string; titre: string; classe: boolean }[]; maj: string } | null;
}

/**
 * Les lieux culturels recensés par le ministère de la Culture (base Basilic) ;
 * aucun est une réponse, sur ce que la base recense. Un nom null : le lieu est
 * montré sans son nom, qui aurait pu être celui d'un particulier
 * (`scripts/culture-emettre.ts`).
 */
export interface Culture {
  types: { type: string; lieux: { nom: string | null; label: string | null; ecrans: number }[] }[];
  total: number;
  maj: string;
  base: string;
}

/**
 * Les sites et sols pollués (CASIAS, ex-BASOL, SIS) ; aucun est une réponse,
 * sur ce que l'inventaire a recensé.
 */
export interface SolsPollues {
  total: number;
  /** Combien de sites par inventaire, un site pouvant figurer à plusieurs. */
  parInventaire: { inventaire: string; n: number }[];
  liste: { code: string; nom: string | null; etat: string; inventaires: string[]; fiche: string | null; activite: string | null }[];
  maj: string;
  /**
   * Les pollutions que l'administration instruit (ex-BASOL), d'après InfoSols :
   * null quand le fichier manque, une liste vide quand la commune n'en a pas.
   */
  instructions: { code: string; nom: string | null; statut: string; date: string; fiche: string }[] | null;
  majInstructions: string | null;
}

/**
 * Les friches que Cartofriches (Cerema) recense dans la commune, une unité
 * foncière comptée une fois. Null quand le fichier du département manque ;
 * une liste vide quand la commune n'en a pas.
 */
export interface Friches {
  sites: { id: string; statut: string; type: string | null; source: string | null; surface: number | null; fiche: string }[];
  maj: string;
}

/**
 * Les zones d'activité de la commune d'après la BD TOPO de l'IGN, avec les
 * établissements actifs que SIRENE situe dans leur périmètre et les friches
 * que Cartofriches y recense. Null quand le fichier du département manque.
 */
export interface ZonesActivite {
  zones: { nom: string | null; nature: string | null; hectares: number; actifs: number; employeurs: number; friches: { statut: string; n: number }[] }[];
  maj: string;
}

/** Les projets de la politique de cohésion localisés dans la commune, d'après Kohesio, période par période. */
export interface Europe {
  /** 2021-2027 d'abord, puis 2014-2020. */
  periodes: EuropePeriode[];
}

/** Une période de programmation ; aucun projet est une réponse, sur ce que la base localise. */
export interface EuropePeriode {
  periode: string;
  /** Les projets propres à la commune, ceux dont les montants entrent dans les totaux. */
  projets: number;
  /** Les projets partagés avec d'autres communes : listés, hors des totaux. */
  partages: number;
  ue: number;
  total: number;
  fonds: { nom: string; projets: number; ue: number }[];
  liste: {
    nom: string;
    fonds: string;
    ue: number;
    total: number;
    taux: number;
    debut: string;
    fin: string;
    kohesio: string | null;
    autorite: string;
    /** Le nombre de communes où le projet est localisé, quand il y en a plusieurs. */
    communes: number;
    /** Le point retenu, celui de Kohesio ou celui de la correction. */
    point: Point;
    /** Rouages.fr a corrigé la localisation : d'après quoi, pourquoi, et où Kohesio le plaçait. */
    correction: { sources: { titre: string; url: string }[]; constat: string; kohesio: Point | null; signale: string | null } | null;
  }[];
  maj: string;
}

/** Un point, et ses liens vers deux cartes. */
export interface Point {
  lat: number;
  lon: number;
  cartes: string;
  osm: string;
}

function point(lat: number, lon: number): Point {
  return {
    lat,
    lon,
    cartes: `https://cartes.gouv.fr/explorer-les-cartes/?c=${lon},${lat}&z=18&p=${lon},${lat}&permalink=yes`,
    osm: `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=18/${lat}/${lon}`,
  };
}

/** Les mairies de la commune — la mairie, puis ses mairies déléguées —, d'après l'Annuaire de l'administration. */
export interface Mairies {
  liste: {
    nom: string;
    site: string | null;
    telephone: string | null;
    courriels: string[];
    adresse: string | null;
    position: { lat: number; lon: number } | null;
    horaires: string | null;
    precision: string | null;
    fiche: string | null;
    /**
     * Les applications d'information que la mairie déclare à l'annuaire : le nom (vide pour une
     * application propre à la commune), l'adresse, et sa nature — `page` montre les messages de la
     * commune dans l'application.
     */
    applis: { nom: string; url: string; nature: 'page' | 'ios' | 'android' | 'site' }[];
  }[];
  maj: string;
  /** Ce que la mairie a fait corriger sur la première, et quand on l'a vérifié (`corrections-communes.ts`). */
  corrige: { champs: ChampMairie[]; le: string } | null;
}

/** Les installations classées ; aucune est une réponse. */
export interface Installations {
  total: number;
  parRegime: { regime: string; n: number }[];
  seveso: { bas: number; haut: number };
  liste: {
    code: string;
    nom: string | null;
    regime: string;
    seveso: 0 | 1 | 2;
    /** Ce que Géorisques coche : élevage, carrière, éolien, industrie, directive IED, priorité nationale. */
    natures: string[];
    ied: boolean;
    prioriteNationale: boolean;
    inspection: string | null;
    activite: string | null;
  }[];
  maj: string;
}

/**
 * Ce qui mérite une visite, d'après les offices de tourisme (DATAtourisme) :
 * patrimoine, sites naturels, itinéraires. Rien n'est une réponse aussi — mais
 * une réponse sur ce qu'ils ont saisi, pas sur ce qui existe.
 */
/** Un lieu, et sa fiche sur DATAtourisme quand le fichier la donne. */
export interface Lieu {
  nom: string;
  fiche: string | null;
}

/** Un hébergement touristique classé, d'après Atout France (`scripts/hebergements-emettre.ts`). */
export interface Hebergement {
  nom: string;
  type: string;
  classement: string;
  /** Date du classement, ISO ; vide si le fichier ne la donne pas. */
  date: string;
  capacite: number | null;
}

/** Une toilette publique, d'après OpenStreetMap (`scripts/toilettes-emettre.ts`). */
export interface Toilette {
  /** En dix-millièmes de degré. */
  x: number;
  y: number;
  acces: 'gratuit' | 'payant' | 'clientele' | 'inconnu';
  /** `yes`, `limited`, `no`, ou vide si OpenStreetMap ne le dit pas. */
  fauteuil: string;
  langer: 0 | 1 | null;
  horaires: string;
  /** L'objet OpenStreetMap : « n123 », « w456 », « r789 ». */
  osm: string;
}

export interface Toilettes {
  liste: Toilette[];
  maj: string;
}

/** Un carburant d'une station : son dernier prix déclaré et sa date, ou sa rupture. */
export interface CarburantStation {
  /** `gazole`, `sp95`, `e10`, `sp98`, `e85`, `gplc`. */
  cle: string;
  prix: number | null;
  /** Date du dernier prix, ISO. */
  maj: string;
  rupture: '' | 'temporaire' | 'definitive';
  /** Début de la rupture, ISO ; vide sans rupture. */
  depuis: string;
}

/** Une station-service, d'après le flux « Prix des carburants » de la DGCCRF (`scripts/carburants-emettre.ts`). */
export interface Station {
  x: number;
  y: number;
  adresse: string;
  autoroute: boolean;
  automate: boolean;
  carburants: CarburantStation[];
  services: string[];
  id: number;
}

/** L'agriculture biologique dans la commune, d'après l'Agence Bio (`scripts/bio-emettre.ts`) : des comptes, sans nom. */
export interface Bio {
  annee: number;
  /** Les opérateurs de la dernière année, et par activité principale. */
  operateurs: number;
  production: number;
  transformation: number;
  distribution: number;
  importation: number;
  /** Les producteurs par production principale, du plus nombreux au moins nombreux. */
  productions: { libelle: string; n: number }[];
  /** Les opérateurs de chaque année depuis 2008 ; 0 pour une année où la commune n'en avait aucun. */
  serie: { annees: number[]; valeurs: number[] };
  /** Les surfaces de la dernière année, en hectares ; null sous le secret statistique. */
  surfaces: { annee: number; exploitations: number; bio: number | null; certifiee: number | null; conversion: number | null } | null;
  /**
   * Les opérateurs de la liste du jour de l'Agence Bio (`scripts/bio-operateurs-emettre.ts`) : nommés,
   * ou sous leur seul SIREN (entrepreneur en diffusion partielle, inconnu de SIRENE, ou opposé) ;
   * null sans le fichier.
   */
  liste: { operateurs: { nom: string | null; siren: string; activites: string; organisme: string; depuis: string }[]; maj: string } | null;
  maj: string;
}

/** Un équipement sportif, d'après Data ES (`scripts/sport-emettre.ts`). */
export interface EquipementSportif {
  numero: string;
  installation: string;
  /** Le nom de l'installation et de l'équipement ; vides quand ils ne sont pas gardés. */
  nomInstallation: string;
  nom: string;
  type: string;
  famille: string;
  /** Le type de propriétaire (« Commune », « Département »…), jamais son nom. */
  proprietaire: string;
  /** L'année de mise en service ; 0 si inconnue. */
  annee: number;
  libre: boolean;
  ouvert: boolean;
  fauteuil: boolean;
  horsService: boolean;
  activites: string[];
}

export interface Sport {
  equipements: EquipementSportif[];
  maj: string;
}

/** Une entreprise reconnue garante de l'environnement, d'après la liste de l'ADEME (`scripts/rge-emettre.ts`). */
export interface EntrepriseRge {
  /** Null quand elle n'est montrée que par son SIREN. */
  nom: string | null;
  siren: string;
  domaines: string[];
  particuliers: boolean;
  qualifications: { nom: string; organisme: string; fin: string; attestation: string | null }[];
}

/** Le dernier contrôle sanitaire d'un établissement alimentaire, d'après Alim'confiance (`scripts/alimconfiance-emettre.ts`). */
export interface ControleSanitaire {
  /** Null quand l'établissement n'est montré que par son SIREN. */
  nom: string | null;
  siren: string;
  activite: string;
  date: string;
  /** 0 très satisfaisant, 1 satisfaisant, 2 à améliorer, 3 à corriger de manière urgente. */
  niveau: number;
  libelle: string;
}

export interface Alimconfiance {
  controles: ControleSanitaire[];
  maj: string;
}

export interface Rge {
  entreprises: EntrepriseRge[];
  maj: string;
}

/** Une délibération lue dans un PDF que la commune publie (`scripts/deliberations-lues-emettre.ts`). */
export interface DeliberationLue {
  seance: string;
  numero: string;
  /** La famille d'actes (nomenclature ACTES), vide si inconnue. */
  famille: string;
  /** L'intitulé tel qu'imprimé, vide s'il n'a pas été retrouvé ou s'il porte sur une personne. */
  objet: string;
  /** Le résumé du modèle, contrôlé ; vide sinon. */
  resume: string;
  resultat: 'unanimite' | 'adoptee' | 'rejetee' | 'retiree' | '';
  /** Un nombre est null quand le document ne l'imprime pas. */
  voix: { pour: number; contre: number | null; abstention: number | null } | null;
  /** Le document : son adresse, sa nature, la page. */
  url: string;
  document: 'liste' | 'proces-verbal';
  page: number;
  /** Le procès-verbal de la séance, quand la délibération y renvoie par la liste ; vide si la commune n'en a pas publié. */
  pv: string;
}

/** Un document intégral d'une séance : son adresse, le jour de sa mise en ligne, et celui d'un dépôt antérieur. */
export interface DocumentSeance {
  url: string;
  /** Vides quand le site ne les fait pas connaître. */
  enLigne: string;
  anterieur: string;
}

/** Une séance du conseil : la date, le nombre de délibérations reprises, et ses documents intégraux. */
export interface SeanceConseil {
  date: string;
  /** La séance suivante connue, où le procès-verbal est arrêté ; vide pour la dernière. */
  suivante: string;
  n: number;
  /** Le procès-verbal et la liste des délibérations ; null quand la commune ne les a pas publiés. */
  pv: DocumentSeance | null;
  liste: DocumentSeance | null;
}

/** Ce qu'on sait qu'il manque aux délibérations lues d'une commune. */
export interface ManqueDeliberations {
  /** Documents que la page de la commune annonce : le lien ne mène plus à un fichier, le fichier est abîmé, ou trop long. */
  morts: number;
  illisibles: number;
  longs: number;
  /** Documents en ligne que Rouages.fr n'a pas encore lus. */
  aLire?: number;
  /** Documents lus, dont la date de séance n'est pas sûre : leurs délibérations ne sont pas affichées. */
  sansDate: number;
  /** Une phrase par document incomplet, écrite à la relecture. */
  notes: string[];
}

export interface DeliberationsLues {
  /** La page du site de la commune où elles se lisent. */
  page: string;
  /** Les pages lues, chacune avec ce qu'elle publie (« les procès-verbaux ») : les sources citées. */
  sources: { url: string; quoi: string }[];
  /** Pourquoi le site n'est pas lu : son robots.txt refuse les robots, ou ceux d'intelligence artificielle. */
  bloque: '' | 'robots' | 'robots-ia' | 'robots-agent';
  /** Le refus du robots.txt que Rouages.fr a passé outre, pour ces seuls documents (décision du 17 décembre 2026). */
  malgre: '' | 'robots' | 'robots-ia';
  liste: DeliberationLue[];
  /** Les séances, de la plus récente à la plus ancienne. */
  seances: SeanceConseil[];
  /** Null quand on ne sait pas qu'il manque quelque chose — ce qui ne prouve pas que tout y est. */
  manque: ManqueDeliberations | null;
  maj: string;
}

/** Un acte que la préfecture a publié sur la commune, lu dans son recueil (`scripts/raa-emettre.ts`). */
export interface ActePrefecture {
  numero: string;
  date: string;
  nature: string;
  objet: string;
  /** L'objet est recopié du texte de l'acte, ou c'est le titre que le recueil imprime en tête. */
  objetDuTexte: boolean;
  service: string;
  /** Le fascicule : son adresse, sa date de publication, et la page de l'acte. */
  fascicule: string;
  url: string;
  publie: string;
  page: number;
  /** La commune a été lue sur une page scannée de l'acte, pas dans son texte. */
  surImage: boolean;
  /** L'acte porte sur une personne : son nom est retiré de l'objet. */
  nominatif: boolean;
}

export interface ActesPrefecture {
  actes: ActePrefecture[];
  maj: string;
}

export interface Carburants {
  stations: Station[];
  /**
   * Pour chaque carburant, la médiane des prix déclarés dans le département depuis moins de huit
   * jours (à la date du flux), et sur combien de stations : le repère que la page donne à côté du
   * prix de chaque station. Absent sous dix stations.
   */
  medianes: Record<string, { prix: number; n: number }>;
  maj: string;
}

/** Un site de baignade et son classement, d'après le rapportage de la saison balnéaire (`scripts/baignade-emettre.ts`). */
export interface SiteBaignade {
  nom: string;
  typeEau: string;
  /** Le code du ministère : 1 excellent … 7 ; vide s'il n'y en a pas de publié. */
  classement: string;
  profil: string | null;
}

export interface Baignade {
  saison: number;
  sites: SiteBaignade[];
  maj: string;
}

export interface Hebergements {
  liste: Hebergement[];
  maj: string;
}

export interface Lieux {
  patrimoine: Lieu[];
  nature: Lieu[];
  itineraires: Lieu[];
  maj: string;
}

/**
 * Les programmes de l'ANCT dont la commune bénéficie, et son classement en
 * zone de montagne ; rien est une réponse.
 */
export interface Zonages {
  programmes: string[];
  territoireIndustrie: string | null;
  crte: string | null;
  /** La zone agricole défavorisée de montagne, celle des aides à l'agriculture. */
  montagne: 'non' | 'oui' | 'en partie';
  /** La zone de montagne au sens de l'urbanisme ; null quand la collecte ne l'a pas encore lue. */
  montagneUrbanisme: 'non' | 'oui' | null;
  /** Le groupe d'action locale LEADER ; null quand la région de la commune n'est pas couverte. */
  leader: LeaderCommune | null;
  /** Le niveau de France ruralités revitalisation ; null quand la collecte ne l'a pas encore lu. */
  frr: 'non' | 'plus' | 'socle' | 'beneficiaire' | 'socle-partiel' | 'beneficiaire-partiel' | null;
  /** La zone du zonage ABC — A bis, A, B1, B2, C —, ou null si inconnue. */
  abc: string | null;
  quartiersPrioritaires: string[];
  /** Le zonage de la taxe sur les logements vacants, au dernier décret ; null quand la collecte ne l'a pas encore lu. */
  tendue: 'non' | 'tendue' | 'touristique et tendue' | null;
  /**
   * La convention d'opération de revitalisation de territoire : sa date de
   * signature (AAAA-MM-JJ), ou « signée » quand la liste ne la donne pas ;
   * « non » sans convention signée ; null quand la collecte ne l'a pas lue.
   */
  ort: string | null;
  dates: Record<string, string>;
  maj: string;
}

/**
 * Les projets de la commune que l'État a subventionnés au titre de ses
 * dotations d'investissement (DETR, DSIL, DPV) ; aucun est une réponse.
 */
export interface Investissement {
  projets: { annee: number; dispositif: string; intitule: string; cout: number; subvention: number }[];
  exercices: number[];
  maj: string;
}

/** Le loyer d'annonce estimé pour un logement type, d'après la carte des loyers. */
export interface LoyerEstime {
  euros: number;
  bas: number;
  haut: number;
  niveau: 'commune' | 'intercommunalité' | 'maille';
  annonces: number;
  r2: number;
  /** Ce que le guide demande de lire avec prudence. */
  fragile: boolean;
}

export interface Loyers {
  appartement: LoyerEstime | null;
  maison: LoyerEstime | null;
  millesime: number;
  maj: string;
}

/** Les bornes de recharge électrique et les lieux de covoiturage ; zéro est une réponse. */
export interface Recharge {
  stations: number;
  points: number;
  rapides: number;
  lieuxCovoiturage: number;
  places: number;
  dates: { irve: string; bnlc: string };
  /**
   * Les trajets de covoiturage par plateforme au départ de la commune, année par année, d'après le
   * Registre de preuve de covoiturage (`scripts/covoiturage-emettre.ts`, ODbL) ; null sans le fichier.
   */
  trajets: { annees: number[]; valeurs: number[]; maj: string } | null;
  maj: string;
}

/** Places d'accueil formel pour cent enfants de moins de trois ans, d'après la CNAF. */
export interface TauxCouverture {
  global: number;
  eaje: number;
  assistantesMaternelles: number;
  ecole: number;
  domicile: number;
}

export interface PetiteEnfance {
  /** Le taux de la commune quand la CAF le publie, sinon celui de son intercommunalité. */
  echelle: 'commune' | 'intercommunalité' | 'département' | 'région';
  nomInterco: string | null;
  taux: TauxCouverture;
  france: TauxCouverture;
  annee: number;
  maj: string;
}

/** Les salariés du privé employés dans la commune (URSSAF) et les habitants inscrits à France Travail (DARES). */
export interface Travail {
  salaries: (number | null)[];
  annees: number[];
  secteurs: { nom: string; salaries: number; etablissements: number }[];
  inscrits: (number | null)[];
  anneesInscrits: number[];
  maj: string;
}

/** Les appellations dont l'aire comprend la commune, d'après l'INAO ; aucune est une réponse. */
export interface Appellations {
  origine: string[];
  geographiques: string[];
  dates: { ao: string; ig: string };
  maj: string;
}

/**
 * Les restrictions d'eau pour sécheresse depuis le 1er janvier, d'après
 * VigiEau : les jours passés à chaque niveau — le plus grave des trois
 * ressources ce jour-là —, le niveau du dernier jour publié (0 : aucun), et
 * les années précédentes à date égale.
 */
export interface Secheresse {
  jours: { vigilance: number; alerte: number; renforcee: number; crise: number };
  dernier: 0 | 1 | 2 | 3 | 4;
  /** Jours en alerte ou plus, chaque année depuis `debut`, du 1er janvier au même jour que `au`. */
  parAnnee: { annee: number; jours: number }[];
  annee: number;
  du: string;
  au: string;
  maj: string;
}

export interface ComplementsVie {
  sante: Sante | null;
  eau: EauRobinet | null;
  assainissement: Assainissement | null;
  stations: Stations | null;
  forets: Forets | null;
  decheteries: Decheteries | null;
  vacance: Vacance | null;
  batiments: Batiments | null;
  fibre: Fibre | null;
  parc: Parc | null;
  emploi: Emploi | null;
  immobilier: Immobilier | null;
  ecoles: Ecoles | null;
  delinquance: Delinquance | null;
  police: Police | null;
  cantines: Cantines | null;
  agriculture: Agriculture | null;
  terres: Terres | null;
  energie: Energie | null;
  votes: Votes | null;
  artificialisation: Artificialisation | null;
  radon: Radon | null;
  dpe: Dpe | null;
  dotations: Dotations | null;
  caf: Caf | null;
  defibrillateurs: Defibrillateurs | null;
  route: Route | null;
  gares: Gares | null;
  transports: Transports | null;
  antennes: Antennes | null;
  couvertureMobile: CouvertureMobile | null;
  acces: Acces | null;
  production: Production | null;
  monuments: Monuments | null;
  culture: Culture | null;
  solsPollues: SolsPollues | null;
  friches: Friches | null;
  zonesActivite: ZonesActivite | null;
  secondaire: SecondaireCommune | null;
  titres: TitresIdentite | null;
  alimconfiance: Alimconfiance | null;
  mairies: Mairies | null;
  europe: Europe | null;
  installations: Installations | null;
  lieux: Lieux | null;
  hebergements: Hebergements | null;
  baignade: Baignade | null;
  toilettes: Toilettes | null;
  carburants: Carburants | null;
  sport: Sport | null;
  rge: Rge | null;
  raa: ActesPrefecture | null;
  deliberationsLues: DeliberationsLues | null;
  bio: Bio | null;
  zonages: Zonages | null;
  investissement: Investissement | null;
  loyers: Loyers | null;
  recharge: Recharge | null;
  petiteEnfance: PetiteEnfance | null;
  travail: Travail | null;
  appellations: Appellations | null;
  secheresse: Secheresse | null;
}

/* ------------------------------------------------------------------ *
 * Les assemblages.
 * ------------------------------------------------------------------ */

/** Les arrondissements de Paris, Lyon et Marseille, par le préfixe de leur code. */
const ARRONDISSEMENTS: Record<string, RegExp> = { '75056': /^751\d\d$/, '69123': /^6938\d$/, '13055': /^132\d\d$/ };

function sante(c: CommuneFiche): Sante | null {
  const d = santeDep.get(c.dep);
  const x = d?.c[c.code];
  if (!d || !x || !x.some((a) => a[0] !== null)) return null;
  const motif = ARRONDISSEMENTS[c.code];
  const dernier = d.annees.length - 1;
  const arrondissements = motif
    ? Object.entries(d.c)
        .filter(([code, v]) => motif.test(code) && v[dernier]?.[0] != null)
        .map(([code, v]) => ({ code, apl: v[dernier][0]! }))
    : [];
  return { annees: d.annees, apl: x, departement: d.dep ?? null, france: d.france ?? null, arrondissements, maj: d.maj };
}

function eau(c: CommuneFiche): EauRobinet | null {
  const d = eauDep.get(c.dep);
  const x = d?.c[c.code];
  if (!d || !x || x[0] === 0) return null;
  const [prelevements, bacterio, chimique, derogation, dernierNonConforme, maitreOuvrage, exploitant] = x;
  return { du: d.du, au: d.au, prelevements, bacterio, chimique, derogation, dernierNonConforme, maitreOuvrage, exploitant, maj: d.maj };
}

export function assainissement(c: CommuneFiche): Assainissement | null {
  const d = assainissementDep.get(c.dep);
  const x = d?.c[c.code];
  if (!d || !x || (x[0].length === 0 && x[1].length === 0)) return null;
  const service = ([entite, collectivite, siren, mode, statut, operateur, debut, fin]: ServiceAssainissementBrut): ServiceAssainissement => ({
    entite, collectivite, siren, mode, statut, operateur, debut, fin,
  });
  return { collectif: x[0].map(service), nonCollectif: x[1].map(service), exercices: d.exercices, maj: d.maj };
}

function forets(c: CommuneFiche): Forets | null {
  const d = foretsDep.get(c.dep);
  const x = d?.c[c.code];
  if (!d || !x || (x.f.length === 0 && !x.b)) return null;
  const b = x.b;
  return {
    publiques: x.f.map(([nom, id, part, domaniale]) => ({ nom, id, part, domaniale: domaniale === 1 })),
    boisement: b ? { hectares: b[0], taux: b[1], feuillus: b[2], coniferes: b[3], mixtes: b[4], annee: b[5] } : null,
    maj: d.maj,
  };
}

function stations(c: CommuneFiche): Stations | null {
  const d = steuDep.get(c.dep);
  const x = d?.c[c.code];
  if (!d || !x || x.length === 0) return null;
  return { stations: x.map(([nom, capacite, annee, , principale]) => ({ nom, capacite, annee, principale })), maj: d.maj };
}

function batiments(c: CommuneFiche): Batiments | null {
  const d = batimentsDep.get(c.dep);
  const x = d?.c[c.code];
  if (!d || !x || x[0] === 0) return null;
  const [groupes, decrits, logements, periodes, usages, [nc, lc], [ns, ls, detail], [r, m100, m200, m400], argile] = x;
  return {
    groupes,
    decrits,
    logements,
    periodes: d.periodes.map((periode, i) => ({ periode, n: periodes[i] ?? 0 })),
    usages: d.usages.map((usage, i) => ({ usage, n: usages[i] ?? 0 })),
    coproprietes: { n: nc, logements: lc },
    social: { ensembles: ns, logements: ls, detail: detail.map(([n, annees, types, etiquette]) => ({ logements: n, annees, types, etiquette })) },
    chaleur: { raccordes: r, moins100: m100, de100a200: m200, de200a400: m400 },
    argile: d.argile.map((alea, i) => ({ alea, n: argile[i] ?? 0 })),
    millesime: d.millesime.replace(/-([a-z])$/, '.$1'),
    maj: d.maj,
  };
}

function vacance(c: CommuneFiche): Vacance | null {
  const d = vacanceDep.get(c.dep);
  const x = d?.c[c.code];
  if (!d || !x || x.length === 0) return null;
  return { serie: x.map(([millesime, vacants, longue, parc]) => ({ millesime, vacants, longue, parc })), maj: d.maj };
}

function cantines(c: CommuneFiche): Cantines | null {
  const d = cantinesDep.get(c.dep);
  const x = d?.c[c.code];
  if (!d || !x || x.length === 0) return null;
  return {
    restaurants: x.map(([nom, secteurs, modele, gestion, production, repas, centrale, bio, egalim, origine]) => ({
      nom,
      secteurs: secteurs ? secteurs.split(' ; ') : [],
      public: modele === null ? null : modele === 0,
      concede: gestion === null ? null : gestion === 1,
      production,
      repas,
      centrale,
      bio,
      egalimHorsBio: egalim,
      viaCentrale: origine === 1,
    })),
    campagne: d.campagne,
    maj: d.maj,
  };
}

function police(c: CommuneFiche): Police | null {
  const d = policeDep.get(c.dep);
  if (!d) return null;
  const x = d.c[c.code];
  return {
    effectifs: x ? { agents: x[0], asvp: x[1], gardes: x[2], enCommun: x[3] === 1 } : null,
    annee: d.annee,
    maj: d.maj,
  };
}

function decheteries(c: CommuneFiche): Decheteries | null {
  const d = decheteriesDep.get(c.dep);
  const x = d?.c[c.code];
  if (!d || !x || x.length === 0) return null;
  return {
    sites: x.map(([nom, exploitant, mode, pro, ouverture]) => ({ nom, exploitant, mode, professionnels: pro === 1, ouverture })),
    annee: d.annee,
    maj: d.maj,
  };
}

function fibre(c: CommuneFiche): Fibre | null {
  const d = fibreDep.get(c.dep);
  const x = d?.c[c.code];
  if (!d || !x || x[0] <= 0) return null;
  const [locaux, raccordables, porteur, zone, cuivre] = x;
  const annees = d.annees.map((annee, i) => ({ annee, locaux: cuivre[i] ?? 0 }));
  const toute = annees.find((a) => a.locaux >= locaux);
  return { trimestre: d.trimestre, locaux, raccordables, porteur, zone, finCuivre: toute?.annee ?? null, cuivre: annees, maj: d.maj };
}

function parc(c: CommuneFiche): Parc | null {
  const d = parcDep.get(c.dep);
  const x = d?.c[c.code];
  if (!d || !x || !x[0] || x[0][0] <= 0) return null;
  return { millesimes: d.millesimes, libelles: d.libelles, commune: x, departement: d.dep, france: d.france, maj: d.maj };
}

function emploi(c: CommuneFiche): Emploi | null {
  const d = emploiDep.get(c.dep);
  const x = d?.c[c.code];
  if (!d || !x) return null;
  const [activite, navettes] = x;
  if (!(activite?.[0]?.[0] && activite[0][0] > 0) && !(navettes?.[0] && navettes[0] > 0)) return null;
  return {
    millesimes: d.millesimes,
    libellesActivite: d.activite,
    libellesNavettes: d.navettes,
    activite: activite?.[0]?.[0] ? activite : null,
    navettes: navettes?.[0] ? navettes : null,
    departement: d.dep,
    france: d.france,
    maj: d.maj,
  };
}

function ventes(x: PrixLigne): PrixVentes {
  const [maisons, m2Maison, prixMaison, appartements, m2Appartement, ...parAnnee] = x;
  return { maisons, m2Maison, prixMaison, appartements, m2Appartement, parAnnee };
}

function detailVentes(x: DetailLigne | null | undefined): DetailVentes | null {
  if (!x) return null;
  const [m, a, b, t, w, at, pa] = x;
  return {
    maison: m ? { q1: m[0], q3: m[1], surface: m[2], pieces: m[3], terrain: m[4] || null } : null,
    appartement: a ? { q1: a[0], q3: a[1], surface: a[2], pieces: a[3] } : null,
    batir: { ventes: b[0], m2: b[1], q1: b[2], q3: b[3], surface: b[4] },
    terres: { ventes: t[0], hectare: t[1], surface: t[2] },
    bois: { ventes: w[0], hectare: w[1], surface: w[2] },
    avecTerres: at ? { ventes: at[0], prix: at[1] } : null,
    parAnnee: pa ? pa.map(([m2, ventes]) => ({ m2, ventes })) : null,
  };
}

function immobilier(c: CommuneFiche): Immobilier | null {
  const d = dvfDep.get(c.dep);
  const x = d?.c[c.code];
  if (!d || !x) return null;
  return {
    annees: d.annees,
    fin: d.fin ?? null,
    minimum: d.minimum,
    commune: ventes(x),
    departement: d.dep ? ventes(d.dep) : null,
    detail: detailVentes(d.x?.[c.code]),
    detailDepartement: detailVentes(d.xdep),
    maj: d.maj,
  };
}

const bacVoie = (b: (number | null)[] | null): BacVoie | null =>
  b && { candidats: b[0], reussite: b[1], vaReussite: b[2], acces: b[3], vaAcces: b[4], mentions: b[5], vaMentions: b[6] };

let parCode: Map<string, CommuneFiche> | undefined;

function titres(c: CommuneFiche): TitresIdentite | null {
  const d = titresDep.get(c.dep);
  const x = d?.c[c.code];
  if (!d || !x?.length) return null;
  parCode ??= new Map(communes().map((y) => [y.code, y]));
  return {
    mairies: x.flatMap(([code, km]) => {
      const m = parCode!.get(code);
      return m ? [{ code, nom: m.nom, km, telephone: mairies(m)?.liste[0]?.telephone ?? null }] : [];
    }),
    annee: d.annee,
    maj: d.maj,
  };
}

function collegeEtLycees(c: CommuneFiche): SecondaireCommune | null {
  const d = secondaireDep.get(c.dep);
  const x = d?.c[c.code];
  if (!d || !x) return null;
  return {
    colleges: (x.s?.[1] ?? []).map((uai) => {
      const [nom, commune, communeNom, telephone, autre] = d.u[uai];
      return { nom, commune, communeNom, telephone, autre };
    }),
    entier: x.s?.[0] === 1,
    rues: x.s?.[0] === 0 && existsSync(join(process.cwd(), 'public', 'territoires', 'college-rues', `${c.code}.json`)),
    proches: (x.p ?? []).map(([uai, km]) => {
      const [nom, commune, communeNom, secteur, voies, autre] = d.y[uai];
      return { nom, autre, commune, communeNom, secteur, voies: ['', 'général ou technologique', 'professionnel', 'général ou technologique, et professionnel'][voies], km };
    }),
    lycees: (x.l ?? []).map(([, nom, secteur, , [ips, ipsDep, ipsFrance], gt, pro, autre]) => ({ nom, autre, secteur, ips, ipsDep, ipsFrance, gt: bacVoie(gt), pro: bacVoie(pro) })),
    carte: d.carte,
    rentree: d.rentree,
    session: d.session,
    maj: d.maj,
  };
}

function ecoles(c: CommuneFiche): Ecoles | null {
  const d = ipsDep.get(c.dep);
  const x = d?.c[c.code];
  if (!d || !x || x.length === 0) return null;
  return {
    rentrees: d.rentrees,
    etablissements: x.map(([uai, nom, secteur, ips, type]) => ({ uai, nom, secteur, ips, type })),
    brevet: d.brevet
      ? {
          session: d.brevet.session,
          colleges: x
            .filter(([uai, , , , type]) => type === 'collège' && d.brevet!.u[uai])
            .map(([uai, nom, secteur]) => {
              const [candidats, taux, vaTaux, note, vaNote, acces] = d.brevet!.u[uai];
              return { uai, nom, secteur, candidats, taux, vaTaux, note, vaNote, acces };
            }),
        }
      : null,
    references: d.references,
    maj: d.maj,
  };
}

function delinquance(c: CommuneFiche): Delinquance | null {
  const d = delinquanceDep.get(c.dep);
  const x = d?.c[c.code];
  if (!d || !x) return null;
  const indicateurs: IndicateurDelinquance[] = [];
  const masques: string[] = [];
  d.indicateurs.forEach(([nom, unite], i) => {
    const v = x[i];
    if (!v) masques.push(nom);
    else indicateurs.push({ nom, unite, taux: v[0], tauxDepartement: d.dep?.[i] ?? null, serie: v.slice(1) as (number | null)[] });
  });
  if (indicateurs.length === 0) return null;
  return { annees: d.annees, indicateurs, masques, maj: d.maj };
}

function agriculture(c: CommuneFiche): Agriculture | null {
  const d = agricultureDep.get(c.dep);
  const x = d?.c[c.code];
  if (!d || !x) return null;
  const [sau, cereales, prairies, permanentes] = x;
  return { recensement: d.recensement, sau, cereales, prairies, permanentes, maj: d.maj };
}

function terres(c: CommuneFiche): Terres | null {
  const d = rpgDep.get(c.dep);
  const x = d?.c[c.code];
  if (!d || !x) return null;
  const [ha, bio, parcelles, groupes] = x;
  const surface = consoDep.get(c.dep)?.c[c.code]?.[3] ?? null;
  return {
    millesime: d.m,
    ha,
    bio,
    parcelles,
    groupes: groupes.map(([g, h]) => ({ nom: d.groupes[String(g)] ?? '', ha: h })),
    surface: surface && surface > 0 ? surface : null,
  };
}

function filiere(x: FiliereLigne | null): FiliereEnergie | null {
  if (!x) return null;
  const [residentiel, points, total, mailles, distributeurs] = x;
  return { residentiel, points, total, mailles, distributeurs };
}

function energie(c: CommuneFiche): Energie | null {
  const d = energieDep.get(c.dep);
  const x = d?.c[c.code];
  if (!d || !x || (!x[0] && !x[1])) return null;
  return { annee: d.annee, electricite: filiere(x[0]), gaz: filiere(x[1]), maj: d.maj };
}

function votes(c: CommuneFiche): Votes | null {
  const d = votesDep.get(c.dep);
  const x = d?.c[c.code];
  if (!d || !x || !x.some((r) => r[0] && r[0][0] > 0)) return null;
  return { scrutins: d.scrutins, resultats: x.map((r) => r[0]), voix: x.map((r) => r[1]), maj: d.maj };
}

function artificialisation(c: CommuneFiche): Artificialisation | null {
  const d = consoDep.get(c.dep);
  const x = d?.c[c.code];
  if (!d || !x) return null;
  // La loi compare 2021-2031 à 2011-2021 : le Cerema publie les deux totaux.
  const [serie, habitat, activites, surface, total, reference, depuis] = x;
  return { annees: d.annees, serie, total, habitat, activites, reference, depuis, surface, maj: d.maj };
}

function radon(c: CommuneFiche): Radon | null {
  const d = radonDep.get(c.dep);
  const x = d?.c[c.code];
  if (!d || !x || x.length === 0) return null;
  return { zones: x, arrete: d.arrete, publie: d.publie ?? null, maj: d.maj };
}

function dpe(c: CommuneFiche): Dpe | null {
  const d = dpeDep.get(c.dep);
  const x = d?.c[c.code];
  if (!d || !x || x.reduce((s, n) => s + n, 0) === 0) return null;
  return { commune: x, departement: d.dep, france: d.france, base: d.base, maj: d.maj };
}

function dotations(c: CommuneFiche): Dotations | null {
  const d = dotationsDep.get(c.dep);
  const x = d?.c[c.code];
  if (!d || !x || !x[0].some((v) => v !== null && v > 0)) return null;
  const [dgf, cn, p] = x;
  const [forfaitaire, dsu, dsr, dnp, dacom, bourgCentre, perequation, cible] = p;
  const derniere = dgf[dgf.length - 1] ?? 0;
  const ok = Math.abs(forfaitaire + dsu + dsr + dnp + dacom - derniere) <= 1;
  return {
    annees: d.annees,
    dgf,
    communeNouvelle: cn,
    parts: ok ? { forfaitaire, dsu, dsr, dnp, dacom, bourgCentre, perequation, cible } : null,
    voirie: (() => {
      const v = voirieDep.get(c.dep);
      const x = v?.c[c.code];
      const [m, avant] = Array.isArray(x) ? x : [x, null];
      return v && m ? { metres: m, avant, annee: v.annee, maj: v.maj } : null;
    })(),
    maj: d.maj,
  };
}

function caf(c: CommuneFiche): Caf | null {
  const d = cafDep.get(c.dep);
  const x = d?.c[c.code];
  const n = x?.[0][x[0].length - 1];
  if (!d || !x || !n || n[0] <= 0) return null;
  const [foyers, personnes, rsa, primeActivite, logement, familiales, jeuneEnfant] = n;
  return {
    annee: d.annees[d.annees.length - 1],
    foyers,
    personnes,
    rsa,
    primeActivite,
    logement,
    familiales,
    jeuneEnfant,
    serie: x[0].map((a) => a?.[0] ?? null),
    annees: d.annees,
    somme: x[1] === 1,
    maj: d.maj,
  };
}

// Une commune absente des deux fichiers n'a rien de déclaré : la page le dit,
// tant que le fichier du département existe.
function defibrillateurs(c: CommuneFiche): Defibrillateurs | null {
  const d = daeDep.get(c.dep);
  if (!d) return null;
  const [appareils, exterieurs] = d.c[c.code] ?? [0, 0];
  return { appareils, exterieurs, maj: d.maj };
}

function route(c: CommuneFiche): Route | null {
  const d = accidentsDep.get(c.dep);
  if (!d) return null;
  const [accidents, tues, blesses] = d.c[c.code] ?? [0, 0, 0];
  return { debut: d.annees[0], fin: d.annees[d.annees.length - 1], accidents, tues, blesses, maj: d.maj };
}

let nomsCommunes: Map<string, string> | null = null;

function gares(c: CommuneFiche): Gares | null {
  const d = garesDep.get(c.dep);
  const f = d?.c[c.code];
  if (!d || !f) return null;
  if ('g' in f) {
    return { ici: f.g.map(([nom, voyageurs]) => ({ nom, voyageurs })), proche: null, annee: d.annee, maj: d.maj };
  }
  nomsCommunes ??= new Map(communes().map((x) => [x.code, x.nom]));
  const [nom, code, km, voyageurs] = f.p;
  return {
    ici: [],
    proche: { nom, code, commune: nomsCommunes.get(code) ?? code, km, voyageurs },
    annee: d.annee,
    maj: d.maj,
  };
}

function transports(c: CommuneFiche): Transports | null {
  const d = transportsDep.get(c.dep);
  const f = d?.c[c.code];
  if (!d || !f) return null;
  const reseau = (id: string) => {
    const [titre, editeur, url] = d.r[id] ?? [id, '', 'https://transport.data.gouv.fr/datasets'];
    return { titre, editeur, url };
  };
  const horaires = {
    desserte: f.h ? { nom: f.h[0], jours: f.h[1], lignes: f.h[2] } : null,
    aucunPassage: !!f.z,
    semaine: d.s ?? null,
  };
  if ('n' in f) return { arrets: f.n, noms: f.a ?? null, reseaux: f.r.map(reseau), proche: null, ...horaires, maj: d.maj };
  nomsCommunes ??= new Map(communes().map((x) => [x.code, x.nom]));
  const [nom, code, hm, r] = f.p;
  return { arrets: 0, noms: null, reseaux: r.map(reseau), proche: { nom, code, commune: nomsCommunes.get(code) ?? code, km: hm / 10 }, ...horaires, maj: d.maj };
}

const FIN_TRIMESTRE = ['03-31', '06-30', '09-30', '12-31'];

function antennes(c: CommuneFiche): Antennes | null {
  const d = antennesDep.get(c.dep);
  const m = d ? /^(\d{4})_T([1-4])$/.exec(d.trimestre) : null;
  if (!d || !m) return null;
  return {
    operateurs: (d.c[c.code] ?? []).map(([i, sites, g4, g5]) => ({ nom: d.operateurs[i] ?? '', sites, g4, g5 })),
    au: `${m[1]}-${FIN_TRIMESTRE[Number(m[2]) - 1]}`,
    maj: d.maj,
  };
}

function couvertureMobile(c: CommuneFiche): CouvertureMobile | null {
  const d = couvertureDep.get(c.dep);
  const f = d?.c[c.code];
  if (!d || !f) return null;
  const parts = ([tbc, bc, cl]: number[]): PartsCouverture => ({ tbc, bc, cl, aucune: Math.max(0, 100 - tbc - bc - cl) });
  const parOperateur = (x?: PartsDep): PartsParOperateur | null =>
    x ? { meilleure: parts(x[0]), operateurs: x[1].map((p, i) => ({ nom: d.ops[i] ?? '', ...parts(p) })) } : null;
  return {
    surface: parOperateur(f.s),
    habitants: f.h ?? null,
    parHabitants: parOperateur(f.p),
    carroyage: d.carroyage ?? null,
    au: d.au,
    maj: d.maj,
  };
}

function acces(c: CommuneFiche): Acces | null {
  const d = accesDep.get(c.dep);
  const f = d?.c[c.code];
  if (!d || !f || !f.h) return null;
  const services: DistanceService[] = d.services.map(([cle, nom], i) => {
    const [p1, p5, p10, hm] = f.s[i];
    return { cle, nom, parts: [p1, p5, p10], mediane: hm >= 0 ? hm / 10 : null };
  });
  return {
    habitants: f.h,
    services,
    medecin: services.find((x) => x.cle === 'medecin') ?? null,
    arrets: f.a ? { desservi: f.a[0], frequent: f.a[1] } : null,
    semaine: d.s ?? null,
    carroyage: d.carroyage,
    bpe: d.bpe,
    maj: d.maj,
  };
}

function production(c: CommuneFiche): Production | null {
  const d = productionDep.get(c.dep);
  if (!d) return null;
  return {
    filieres: (d.c[c.code] ?? []).map(([i, installations, kw, mwh, e]) => ({
      nom: d.filieres[i] ?? '',
      installations,
      kw,
      mwh,
      energie: e === 2 ? 'inconnue' : e === 1 ? 'partielle' : 'connue',
    })),
    au: d.au,
    maj: d.maj,
  };
}

function monuments(c: CommuneFiche): Monuments | null {
  const d = monumentsDep.get(c.dep);
  if (!d) return null;
  const o = objetsDep.get(c.dep);
  const [classes, inscrits, liste] = o?.c[c.code] ?? [0, 0, []];
  return {
    liste: (d.c[c.code] ?? []).map(([reference, titre, classe]) => ({ reference, titre, classe: classe === 1 })),
    maj: d.maj,
    objets: o
      ? { classes, inscrits, liste: liste.map(([reference, titre, classe]) => ({ reference, titre, classe: classe === 1 })), maj: o.maj }
      : null,
  };
}

function culture(c: CommuneFiche): Culture | null {
  const d = cultureDep.get(c.dep);
  if (!d) return null;
  const lieux = d.c[c.code] ?? [];
  const types = d.types
    .map((type, i) => ({
      type,
      lieux: lieux.filter(([t]) => t === i).map(([, nom, label, ecrans]) => ({ nom: nom || null, label: label || null, ecrans })),
    }))
    .filter((t) => t.lieux.length > 0);
  return { types, total: lieux.length, maj: d.maj, base: d.base };
}

function europe(c: CommuneFiche): Europe | null {
  const periodes = [europe21Dep.get(c.dep), europeDep.get(c.dep)]
    .filter((d): d is EuropeDep => Boolean(d))
    .map((d) => periodeEurope(d, c.code));
  return periodes.length ? { periodes } : null;
}

function periodeEurope(d: EuropeDep, code: string): EuropePeriode {
  const x = d.c[code];
  return {
    periode: d.periode,
    projets: x?.n ?? 0,
    partages: x?.m ?? 0,
    ue: x?.ue ?? 0,
    total: x?.total ?? 0,
    fonds: (x?.f ?? []).map(([nom, projets, ue]) => ({ nom, projets, ue })),
    liste: (x?.p ?? []).map(([nom, fonds, ue, total, taux, debut, fin, id, autorite, lat, lon, corr, communes]) => ({
      nom,
      fonds,
      ue,
      total,
      taux,
      debut,
      fin,
      kohesio: id ? `https://kohesio.ec.europa.eu/fr/projets/${id}` : null,
      autorite,
      communes: communes ?? 1,
      point: point(lat, lon),
      correction: corr
        ? {
            sources: corr.s.map(([titre, url]) => ({ titre, url })),
            constat: corr.c,
            kohesio: corr.k ? point(corr.k[0], corr.k[1]) : null,
            signale: corr.d ?? null,
          }
        : null,
    })),
    maj: d.maj,
  };
}

/**
 * La mairie centrale d'abord : l'annuaire range Paris et Lyon par numéro
 * d'arrondissement, et « La mairie » de Paris était celle du 10e.
 */
const secondaire = (nom: string) => Number(/arrondissement|d[ée]l[ée]guée|annexe/i.test(nom));

const RANG_CHAMP = { site: 1, telephone: 2, courriel: 3, adresse: 4, horaires: 7 } as const satisfies Record<ChampMairie, number>;
const ditDeLaMairie = (l: LigneMairie) => Object.fromEntries(Object.entries(RANG_CHAMP).map(([k, i]) => [k, l[i]])) as DitDeLaMairie;

/** Ce que l'annuaire dit de la mairie principale, sans correction : pour `npm run valider`. */
export function annuaireDeLaMairie(c: { code: string; dep: string }): DitDeLaMairie | null {
  const l = mairiesDep.get(c.dep)?.c[c.code];
  return l?.length ? ditDeLaMairie([...l].sort((a, b) => secondaire(a[0]) - secondaire(b[0]))[0]) : null;
}

function mairies(c: CommuneFiche): Mairies | null {
  const d = mairiesDep.get(c.dep);
  const l = d?.c[c.code];
  if (!d || !l || l.length === 0) return null;
  const lues = [...l].sort((a, b) => secondaire(a[0]) - secondaire(b[0]));
  // Ce que la mairie a fait corriger, tant que l'annuaire dit encore ce qui était faux.
  const correction = correctionsCommunes().get(c.code);
  const [premiere, ...autres] = lues;
  const corriges = champsCorriges(correction, ditDeLaMairie(premiere));
  const corrigee: LigneMairie = [...premiere];
  for (const [k, i] of Object.entries(RANG_CHAMP) as [ChampMairie, 1 | 2 | 3 | 4 | 7][]) corrigee[i] = corriges[k] ?? corrigee[i];
  return {
    corrige: Object.keys(corriges).length > 0 ? { champs: Object.keys(corriges) as ChampMairie[], le: correction!.le } : null,
    liste: [corrigee, ...autres].map(([nom, site, telephone, courriel, adresse, lat, lon, horaires, precision, fiche, applis]) => ({
      nom,
      site: site || null,
      telephone: telephone || null,
      courriels: courriel.split(/[;,\s]+/).filter((x) => x.includes('@')),
      adresse: adresse || null,
      position: lat !== null && lon !== null ? { lat, lon } : null,
      horaires: horaires || null,
      precision: precision || null,
      fiche: fiche || null,
      applis: (applis ?? []).map(([n, url, nature]) => ({ nom: n, url, nature })),
    })),
    maj: d.maj,
  };
}

/**
 * Un contrôle de plus d'un an n'est plus publié (code rural, art. D. 231-3-10) :
 * on le retire aussi au build, quand l'ingestion date un peu.
 */
function alimconfiance(c: CommuneFiche): Alimconfiance | null {
  const d = alimconfianceDep.get(c.dep);
  if (!d) return null;
  const limite = new Date();
  limite.setUTCFullYear(limite.getUTCFullYear() - 1);
  const depuis = limite.toISOString().slice(0, 10);
  return {
    controles: (d.c[c.code] ?? [])
      .filter((x) => x[3] >= depuis)
      .map(([nom, siren, activite, date, niveau]) => ({ nom, siren, activite: d.activites[activite] ?? '', date, niveau, libelle: d.niveaux[niveau] ?? '' })),
    maj: d.maj,
  };
}

function zonesActivite(c: CommuneFiche): ZonesActivite | null {
  const d = zonesActiviteDep.get(c.dep);
  if (!d) return null;
  return {
    zones: (d.c[c.code] ?? []).map(([nom, nature, hectares, actifs, employeurs, friches]) => ({
      nom,
      nature: nature >= 0 ? (d.natures[nature] ?? null) : null,
      hectares,
      actifs,
      employeurs,
      friches: d.statutsFriches.map((statut, k) => ({ statut, n: friches[k] ?? 0 })).filter((x) => x.n > 0),
    })),
    maj: d.maj,
  };
}

function friches(c: CommuneFiche): Friches | null {
  const d = frichesDep.get(c.dep);
  if (!d) return null;
  return {
    sites: (d.c[c.code] ?? []).map(([id, statut, type, source, surface]) => ({
      id,
      statut: d.statuts[statut] ?? '',
      type: type >= 0 ? (d.types[type] ?? null) : null,
      source: source >= 0 ? (d.sources[source] ?? null) : null,
      surface,
      fiche: `https://cartofriches.cerema.fr/?site=${encodeURIComponent(id)}`,
    })),
    maj: d.maj,
  };
}

function solsPollues(c: CommuneFiche): SolsPollues | null {
  const d = solsPolluesDep.get(c.dep);
  const ins = instructionsSspDep.get(c.dep);
  if (!d && !ins) return null;
  const x = d?.c[c.code];
  return {
    total: x?.n ?? 0,
    parInventaire: x && d ? d.inventaires.map((inventaire, k) => ({ inventaire, n: x.i[k] ?? 0 })).filter((v) => v.n > 0) : [],
    liste: (x?.s ?? []).map(([code, nom, etat, inv, fiche, act]) => ({
      code,
      nom,
      etat: d!.etats[etat] ?? '',
      inventaires: inv.map((k) => d!.inventaires[k]),
      fiche: fiche ? `https://fiches-risques.brgm.fr/georisques/${fiche}` : null,
      activite: act >= 0 ? d!.activites[act] : null,
    })),
    maj: d?.maj ?? '',
    instructions: ins
      ? (ins.c[c.code] ?? []).map(([code, nom, statut, date]) => ({
          code,
          nom,
          statut: ins.statuts[statut] ?? '',
          date,
          fiche: `https://fiches-risques.brgm.fr/georisques/infosols/instruction/${code}`,
        }))
      : null,
    majInstructions: ins?.maj ?? null,
  };
}

const NATURES_ICPE: [number, string][] = [
  [1, 'élevage de bovins'],
  [2, 'élevage de porcs'],
  [4, 'élevage de volailles'],
  [8, 'carrière'],
  [16, 'éoliennes'],
  [32, 'industrie'],
];

function installations(c: CommuneFiche): Installations | null {
  const d = icpeDep.get(c.dep);
  if (!d) return null;
  const x = d.c[c.code];
  return {
    total: x?.n ?? 0,
    parRegime: x ? d.regimes.map((regime, k) => ({ regime, n: x.r[k] ?? 0 })).filter((v) => v.n > 0) : [],
    seveso: { bas: x?.sv[0] ?? 0, haut: x?.sv[1] ?? 0 },
    liste: (x?.l ?? []).map(([code, nom, regime, seveso, drapeaux, inspection, act]) => ({
      code,
      nom,
      regime: d.regimes[regime] ?? '',
      seveso,
      natures: NATURES_ICPE.filter(([bit]) => drapeaux & bit).map(([, n]) => n),
      ied: (drapeaux & 64) !== 0,
      prioriteNationale: (drapeaux & 128) !== 0,
      inspection: inspection || null,
      activite: act >= 0 ? d.activites[act] : null,
    })),
    maj: d.maj,
  };
}

function lieux(c: CommuneFiche): Lieux | null {
  const d = lieuxDep.get(c.dep);
  if (!d) return null;
  // Les fichiers d'avant le 9 octobre 2026 ne portent que le nom.
  const lieu = (x: string | [string, string]): Lieu =>
    typeof x === 'string' ? { nom: x, fiche: null } : { nom: x[0], fiche: x[1] ? `https://data.datatourisme.fr/${x[1]}` : null };
  const [patrimoine, nature, itineraires] = d.c[c.code] ?? [[], [], []];
  return { patrimoine: patrimoine.map(lieu), nature: nature.map(lieu), itineraires: itineraires.map(lieu), maj: d.maj };
}

function deliberationsLues(c: CommuneFiche): DeliberationsLues | null {
  const d = delibLuesDep.get(c.dep);
  const x = d?.c[c.code];
  if (!d || !x || (!x.d.length && !x.bloque)) return null;
  const RESULTATS = { u: 'unanimite', a: 'adoptee', r: 'rejetee', w: 'retiree' } as const;
  // Les documents de chaque séance : la date que l'émission porte, sinon celle des délibérations qui y renvoient.
  const seanceDoc = x.docs.map(([, , s]) => s ?? '');
  for (const l of x.d) if (!seanceDoc[l[7]]) seanceDoc[l[7]] = l[0];
  const indexDe = (seance: string, nature: string) => x.docs.findIndex((t, i) => t[1] === nature && seanceDoc[i] === seance);
  // Un document émis sans adresse se montre par la page de la commune.
  const docDe = (seance: string, nature: string) => { const t = x.docs[indexDe(seance, nature)]; return t ? t[0] || x.page : ''; };
  const documentDe = (seance: string, nature: string): DocumentSeance | null => {
    const t = x.docs[indexDe(seance, nature)];
    return t ? { url: t[0] || x.page, enLigne: t[3] ?? '', anterieur: t[4] ?? '' } : null;
  };
  const dates = [...new Set([...x.d.map((l) => l[0]), ...seanceDoc.filter(Boolean)])].sort().reverse();
  return {
    page: x.page,
    sources: (x.sources ?? [[x.page, 'ses délibérations']]).map(([url, quoi]) => ({ url, quoi })),
    bloque: x.bloque,
    malgre: x.malgre ?? '',
    liste: x.d.map(([seance, numero, famille, objet, resume, resultat, voix, doc, page]) => ({
      seance, numero, famille: d.familles[famille] ?? '', objet, resume,
      resultat: RESULTATS[resultat as keyof typeof RESULTATS] ?? '',
      // Un décompte n'est montré qu'entier : un fichier qui n'en donnerait qu'une partie ne fait pas tomber le build.
      voix: voix && voix.length === 3 && Number.isInteger(voix[0]) && voix.some((n, i) => i > 0 && Number.isInteger(n)) ? { pour: voix[0], contre: voix[1], abstention: voix[2] } : null,
      url: x.docs[doc]?.[0] ?? '', document: x.docs[doc]?.[1] === 'l' ? 'liste' : 'proces-verbal', page,
      pv: docDe(seance, 'p'),
    })),
    seances: dates.map((date, i) => ({ date, suivante: i ? dates[i - 1] : '', n: x.d.filter((l) => l[0] === date).length, pv: documentDe(date, 'p'), liste: documentDe(date, 'l') })),
    manque: x.manque ?? null,
    maj: d.maj,
  };
}

function raa(c: CommuneFiche): ActesPrefecture | null {
  const d = raaDep.get(c.dep);
  const l = d?.c[c.code];
  if (!d || !l?.length) return null;
  return {
    actes: l.map(([numero, date, nature, objet, service, fascicule, page, image, duTexte, nominatif]) => ({
      numero, date, nature, objet, objetDuTexte: duTexte === 1, nominatif: nominatif === 1, service, fascicule,
      url: d.fascicules[fascicule]?.[0] ?? '', publie: d.fascicules[fascicule]?.[1] ?? '', page, surImage: image === 1,
    })),
    maj: d.maj,
  };
}

function rge(c: CommuneFiche): Rge | null {
  const d = rgeDep.get(c.dep);
  if (!d) return null;
  return {
    entreprises: (d.c[c.code] ?? []).map(([nom, siren, domaines, part, q]) => ({
      nom, siren, domaines, particuliers: part === 1,
      qualifications: q.map(([n, organisme, fin, attestation]) => ({ nom: n, organisme, fin, attestation: attestation || null })),
    })),
    maj: d.maj,
  };
}

function sport(c: CommuneFiche): Sport | null {
  const d = sportDep.get(c.dep);
  if (!d) return null;
  return {
    equipements: (d.c[c.code] ?? []).map(([numero, installation, nomInstallation, nom, type, famille, proprietaire, annee, f, activites]) => ({
      numero, installation, nomInstallation, nom, type, famille, proprietaire, annee,
      libre: (f & 1) > 0, ouvert: (f & 2) > 0, fauteuil: (f & 4) > 0, horsService: (f & 8) > 0, activites,
    })),
    maj: d.maj,
  };
}

function carburants(c: CommuneFiche): Carburants | null {
  const d = carburantsDep.get(c.dep);
  if (!d) return null;
  const R = { t: 'temporaire', d: 'definitive', '': '' } as const;
  return {
    stations: (d.c[c.code] ?? []).map(([x, y, adresse, autoroute, automate, cs, sv, id]) => ({
      x, y, adresse, autoroute: autoroute === 1, automate: automate === 1, id,
      carburants: cs.map(([cle, prix, maj, r, depuis]) => ({ cle, prix, maj, rupture: R[r], depuis })),
      services: sv.map((i) => d.services[i]).filter(Boolean),
    })),
    medianes: medianesCarburants(c.dep, d),
    maj: d.maj,
  };
}

const medianesParDep = new Map<string, Record<string, { prix: number; n: number }>>();
function medianesCarburants(dep: string, d: CarburantsDep): Record<string, { prix: number; n: number }> {
  const deja = medianesParDep.get(dep);
  if (deja) return deja;
  const seuil = new Date(Date.parse(`${d.maj}T00:00:00Z`) - 8 * 86_400_000).toISOString().slice(0, 10);
  const prix = new Map<string, number[]>();
  for (const stations of Object.values(d.c))
    for (const st of stations)
      for (const [cle, p, maj, r] of st[5]) if (p !== null && !r && maj >= seuil) prix.set(cle, [...(prix.get(cle) ?? []), p]);
  const sortie: Record<string, { prix: number; n: number }> = {};
  for (const [cle, l] of prix) {
    if (l.length < 10) continue;
    l.sort((a, b) => a - b);
    const m = l.length % 2 ? l[(l.length - 1) / 2] : (l[l.length / 2 - 1] + l[l.length / 2]) / 2;
    sortie[cle] = { prix: Math.round(m * 1000) / 1000, n: l.length };
  }
  medianesParDep.set(dep, sortie);
  return sortie;
}

function listeBio(c: CommuneFiche): Bio['liste'] {
  const d = bioOperateursDep.get(c.dep);
  if (!d) return null;
  return { operateurs: (d.c[c.code] ?? []).map(([nom, siren, activites, organisme, depuis]) => ({ nom, siren, activites, organisme, depuis })), maj: d.maj };
}

function bio(c: CommuneFiche): Bio | null {
  const d = bioDep.get(c.dep);
  if (!d) return null;
  const x = d.c[c.code];
  const debut = 2008;
  const annees = Array.from({ length: d.annee - debut + 1 }, (_, i) => debut + i);
  const par = new Map(x?.o ?? []);
  const n = par.get(d.annee) ?? 0;
  const [p, t, di, im] = x?.a ?? [0, 0, 0, 0];
  const s = x?.s;
  return {
    annee: d.annee,
    operateurs: n,
    production: p,
    transformation: t,
    distribution: di,
    importation: im,
    productions: (x?.p ?? []).map(([libelle, k]) => ({ libelle, n: k })),
    serie: { annees, valeurs: annees.map((a) => par.get(a) ?? 0) },
    surfaces: s ? { annee: d.anneeSurfaces, exploitations: s[0], bio: s[1], certifiee: s[2], conversion: s[3] } : null,
    liste: listeBio(c),
    maj: d.maj,
  };
}

function toilettes(c: CommuneFiche): Toilettes | null {
  const d = toilettesDep.get(c.dep);
  if (!d) return null;
  return { liste: (d.c[c.code] ?? []).map(([x, y, acces, fauteuil, langer, horaires, osm]) => ({ x, y, acces, fauteuil, langer, horaires, osm })), maj: d.maj };
}

function baignade(c: CommuneFiche): Baignade | null {
  const d = baignadeDep.get(c.dep);
  const x = d?.c[c.code];
  if (!d || !x?.length) return null;
  return { saison: d.saison, sites: x.map(([nom, typeEau, classement, profil]) => ({ nom, typeEau, classement, profil: profil || null })), maj: d.maj };
}

function hebergements(c: CommuneFiche): Hebergements | null {
  const d = hebergementsDep.get(c.dep);
  if (!d) return null;
  const x = d.c[c.code] ?? [];
  return { liste: x.map(([nom, type, classement, date, capacite]) => ({ nom, type, classement, date, capacite })), maj: d.maj };
}

function zonages(c: CommuneFiche): Zonages | null {
  const d = zonagesDep.get(c.dep);
  if (!d) return null;
  const [programmes, ti, crte, m, abc, quartiers, t, u, f, o] = d.c[c.code] ?? [[], '', '', 0];
  return {
    programmes,
    territoireIndustrie: ti || null,
    crte: crte || null,
    montagne: m === 1 ? 'oui' : m === 2 ? 'en partie' : 'non',
    abc: abc || null,
    quartiersPrioritaires: quartiers ?? [],
    montagneUrbanisme: !d.dates.montagneUrbanisme ? null : u === 1 ? 'oui' : 'non',
    frr: !d.dates.frr ? null : NIVEAUX_FRR[f ?? 0] ?? 'non',
    leader: leaderDe(c.dep, c.code),
    tendue: !d.dates.tlv ? null : t === 1 ? 'tendue' : t === 2 ? 'touristique et tendue' : 'non',
    ort: !d.dates.ort ? null : o || 'non',
    dates: d.dates,
    maj: d.maj,
  };
}

function investissement(c: CommuneFiche): Investissement | null {
  const d = investissementDep.get(c.dep);
  if (!d) return null;
  return {
    projets: (d.c[c.code] ?? []).map(([annee, dispositif, intitule, cout, subvention]) => ({ annee, dispositif, intitule, cout, subvention })),
    exercices: d.exercices,
    maj: d.maj,
  };
}

function loyerEstime(x: LoyerBrut | null): LoyerEstime | null {
  if (!x) return null;
  const [euros, bas, haut, n, annonces, r2] = x;
  return {
    euros,
    bas,
    haut,
    niveau: n === 0 ? 'commune' : n === 1 ? 'intercommunalité' : 'maille',
    annonces,
    r2: r2 / 100,
    // Les trois cas du guide : moins de trente annonces, R² sous 0,5, intervalle très large
    // — plus de la moitié du loyer de part et d'autre, seuil du site.
    fragile: annonces < 30 || r2 < 50 || haut - bas > euros,
  };
}

function loyers(c: CommuneFiche): Loyers | null {
  const d = loyersDep.get(c.dep);
  const x = d?.c[c.code];
  if (!d || !x) return null;
  return { appartement: loyerEstime(x[0]), maison: loyerEstime(x[1]), millesime: d.millesime, maj: d.maj };
}

function recharge(c: CommuneFiche): Recharge | null {
  const d = rechargeDep.get(c.dep);
  if (!d) return null;
  const [stations, points, rapides, lieuxCovoiturage, places] = d.c[c.code] ?? [0, 0, 0, 0, 0];
  const cv = covoiturageDep.get(c.dep);
  const t = cv?.c[c.code];
  const trajets = cv && t?.length ? { annees: t.map(([a]) => a), valeurs: t.map(([, v]) => v), maj: cv.maj } : null;
  return { stations, points, rapides, lieuxCovoiturage, places, dates: d.dates, trajets, maj: d.maj };
}

const taux = ([global, eaje, assistantesMaternelles, ecole, domicile]: Couverture): TauxCouverture => ({
  global,
  eaje,
  assistantesMaternelles,
  ecole,
  domicile,
});

function petiteEnfance(c: CommuneFiche): PetiteEnfance | null {
  const d = petiteEnfanceFichier();
  if (!d) return null;
  const ici = d.c[c.code];
  if (ici) return { echelle: 'commune', nomInterco: null, taux: taux(ici), france: taux(d.france), annee: d.annee, maj: d.maj };
  if (!intercoDe) {
    intercoDe = new Map();
    for (const e of intercommunalites()) for (const x of e.communes) intercoDe.set(x.code, { siren: e.siren, nom: e.nom });
  }
  const e = intercoDe.get(c.code);
  const t = e ? d.e[e.siren] : undefined;
  if (!e || !t) return null;
  return { echelle: 'intercommunalité', nomInterco: e.nom, taux: taux(t), france: taux(d.france), annee: d.annee, maj: d.maj };
}

/** Les projets subventionnés d'une intercommunalité (par SIREN) ou d'un département (par le code de sa page). */
export function investissementCollectivite(echelon: 'intercommunalite' | 'departement', cle: string): Investissement | null {
  const d = investissementCollectivites();
  if (!d) return null;
  const brut = (echelon === 'intercommunalite' ? d.e : d.d)[cle] ?? [];
  return {
    projets: brut.map(([annee, dispositif, intitule, cout, subvention]) => ({ annee, dispositif, intitule, cout, subvention })),
    exercices: d.exercices,
    maj: d.maj,
  };
}

type SecoursFichier = {
  maj: string;
  annees: number[];
  familles: string[];
  services: Record<string, { nom: string; categorie: string; serie: ((number | null)[] | null)[] }>;
};
const secoursFichier = national<SecoursFichier>('secours.json');

/** Un service d'incendie et de secours et ses interventions (`scripts/secours-emettre.ts`). */
export interface ServiceSecours {
  /** « le SDIS », « la brigade de sapeurs-pompiers de Paris », « le bataillon de marins-pompiers de Marseille ». */
  nom: string;
  /** Ce que le service couvre, quand ce n'est pas tout le département. */
  couvre: string | null;
  serie: ((number | null)[] | null)[];
}
export interface Secours {
  services: ServiceSecours[];
  annees: number[];
  familles: string[];
  maj: string;
}

const PETITE_COURONNE = new Set(['75', '92', '93', '94']);

const voirieDepartementsFichier = national<{ maj: string; annee: number; d: Record<string, [number, number, number | null, number | null]> }>('voirie-departements.json');

/** La voirie d'un département, hors montagne et en montagne, que la DGCL retient (`scripts/voirie-emettre.ts`). */
export interface VoirieDepartement {
  horsMontagne: number;
  montagne: number;
  avant: { horsMontagne: number | null; montagne: number | null };
  annee: number;
  maj: string;
}

export function voirieDepartement(dep: string): VoirieDepartement | null {
  const f = voirieDepartementsFichier();
  const x = f?.d[dep];
  if (!f || !x || x[0] + x[1] <= 0) return null;
  return { horsMontagne: x[0], montagne: x[1], avant: { horsMontagne: x[2], montagne: x[3] }, annee: f.annee, maj: f.maj };
}

/** Les services d'incendie et de secours qui interviennent dans un département. */
export function secoursDepartement(dep: string): Secours | null {
  const d = secoursFichier();
  if (!d) return null;
  const services: ServiceSecours[] = [];
  if (PETITE_COURONNE.has(dep) && d.services.BSPP) {
    services.push({ nom: 'la brigade de sapeurs-pompiers de Paris', couvre: 'Paris, les Hauts-de-Seine, la Seine-Saint-Denis et le Val-de-Marne', serie: d.services.BSPP.serie });
  } else if (d.services[dep]) {
    services.push({ nom: 'le service départemental d’incendie et de secours (SDIS)', couvre: dep === '13' ? 'le département hors Marseille' : null, serie: d.services[dep].serie });
  }
  if (dep === '13' && d.services.BMPM) {
    services.push({ nom: 'le bataillon de marins-pompiers de Marseille', couvre: 'Marseille', serie: d.services.BMPM.serie });
  }
  if (services.length === 0) return null;
  return { services, annees: d.annees, familles: d.familles, maj: d.maj };
}

type OuvertureFichier = {
  maj: string;
  edition: string;
  organisations: Record<string, [string, string, string, string, number | null, string, number | null]>;
  communes: Record<string, string>;
};
const ouvertureFichier = national<OuvertureFichier>('opendata.json');

/** Ce que l'Observatoire open data des territoires disait d'une organisation (`scripts/opendata-emettre.ts`). */
export interface Publication {
  plateforme: string;
  adressePlateforme: string;
  jeuxPlateforme: number | null;
  adresseDatagouv: string;
  jeuxDatagouv: number | null;
}
export interface Ouverture {
  /** null : la commune ne figurait pas à l'observatoire. */
  commune: Publication | null;
  /** L'intercommunalité, quand elle figurait à l'observatoire. */
  epci: (Publication & { nom: string }) | null;
  edition: string;
  maj: string;
}

const publication = (o: OuvertureFichier['organisations'][string]): Publication => ({
  plateforme: o[2],
  adressePlateforme: o[3],
  jeuxPlateforme: o[4],
  adresseDatagouv: o[5],
  jeuxDatagouv: o[6],
});

/** La commune et son intercommunalité à l'Observatoire open data des territoires. */
export function ouverture(code: string, epci: { siren: string; nom: string } | null): Ouverture | null {
  const d = ouvertureFichier();
  if (!d) return null;
  const sirenCommune = d.communes[code];
  const oc = sirenCommune ? d.organisations[sirenCommune] : undefined;
  const oe = epci ? d.organisations[epci.siren] : undefined;
  return {
    commune: oc ? publication(oc) : null,
    epci: oe && epci ? { ...publication(oe), nom: epci.nom } : null,
    edition: d.edition,
    maj: d.maj,
  };
}

type ZfeFichier = { licence: string; source: string; maj: string; c: Record<string, [string, number, string, 0 | 1, string][]> };
const zfeFichier = national<ZfeFichier>('zfe.json');

/** Les zones à faibles émissions en vigueur qui couvrent une commune (`scripts/zfe-emettre.ts`), base sous ODbL. */
export interface Zfe {
  zones: { porteur: string; part: number; debut: string; sansRestriction: boolean; site: string }[];
  maj: string;
}

export function zfe(code: string): Zfe | null {
  const d = zfeFichier();
  const x = d?.c[code];
  if (!d || !x || x.length === 0) return null;
  return { zones: x.map(([porteur, part, debut, sans, site]) => ({ porteur, part, debut, sansRestriction: sans === 1, site })), maj: d.maj };
}

/** Le taux d'accueil du jeune enfant d'une intercommunalité, d'un département ou d'une région. */
export function petiteEnfanceCollectivite(echelon: 'intercommunalite' | 'departement' | 'region', cle: string): PetiteEnfance | null {
  const d = petiteEnfanceFichier();
  if (!d) return null;
  const t = (echelon === 'intercommunalite' ? d.e : echelon === 'departement' ? d.d : d.r)?.[cle];
  if (!t) return null;
  return {
    echelle: echelon === 'intercommunalite' ? 'intercommunalité' : echelon === 'departement' ? 'département' : 'région',
    nomInterco: null,
    taux: taux(t),
    france: taux(d.france),
    annee: d.annee,
    maj: d.maj,
  };
}

/** Les niveaux de France ruralités revitalisation, par leur code dans les fichiers de zonage. */
export const NIVEAUX_FRR: Record<number, NonNullable<Zonages['frr']>> = {
  0: 'non',
  1: 'plus',
  2: 'socle',
  3: 'beneficiaire',
  4: 'socle-partiel',
  5: 'beneficiaire-partiel',
};

/** Les programmes et zonages d'un groupe de communes, réunis : pour les pages d'intercommunalité et de département. */
export interface ZonagesGroupe {
  communes: number;
  montagne: number;
  partieMontagne: number;
  /** Les communes en zone de montagne au sens de l'urbanisme ; null quand la collecte ne l'a pas encore lue. */
  montagneUrbanisme: number | null;
  /** Les communes par niveau de France ruralités revitalisation ; null quand la collecte ne l'a pas encore lu. */
  frr: Record<string, number> | null;
  /** Les communes signataires d'une convention d'opération de revitalisation de territoire ; null quand la collecte ne l'a pas lue. */
  ort: string[] | null;
  /**
   * Les groupes d'action locale LEADER des communes, avec leur nombre de
   * communes, et combien de communes sont dans une région que la collecte n'a
   * pas lue ; null quand aucune collecte n'a tourné.
   */
  leader: { gals: { nom: string; n: number }[]; inconnues: number } | null;
  programmes: Record<string, string[]>;
  territoiresIndustrie: string[];
  crte: string[];
  abc: Record<string, number>;
  quartiers: { nom: string; commune: string }[];
  dates: Record<string, string>;
  maj: string;
}

export function zonagesGroupe(liste: { code: string; dep: string; nom: string }[]): ZonagesGroupe | null {
  let dates: Record<string, string> | null = null;
  let maj = '';
  const g: ZonagesGroupe = { communes: 0, montagne: 0, partieMontagne: 0, montagneUrbanisme: null, frr: null, ort: null, leader: null, programmes: {}, territoiresIndustrie: [], crte: [], abc: {}, quartiers: [], dates: {}, maj: '' };
  const gals = new Map<string, number>();
  const ti = new Set<string>();
  const crte = new Set<string>();
  for (const c of liste) {
    const d = zonagesDep.get(c.dep);
    if (!d) continue;
    dates ??= d.dates;
    maj = d.maj;
    g.communes++;
    const [programmes, nomTi, nomCrte, m, abc, quartiers, , u, f, o] = d.c[c.code] ?? [[], '', '', 0];
    if (d.dates.ort) {
      g.ort ??= [];
      if (o) g.ort.push(c.nom);
    }
    const l = leaderDe(c.dep, c.code);
    if (l) {
      g.leader ??= { gals: [], inconnues: 0 };
      if (l.gal) gals.set(l.gal, (gals.get(l.gal) ?? 0) + 1);
      else if (!l.couvert) g.leader.inconnues++;
    }
    if (d.dates.frr) {
      g.frr ??= {};
      const k = NIVEAUX_FRR[f ?? 0] ?? 'non';
      g.frr[k] = (g.frr[k] ?? 0) + 1;
    }
    if (m === 1) g.montagne++;
    if (d.dates.montagneUrbanisme) g.montagneUrbanisme = (g.montagneUrbanisme ?? 0) + (u === 1 ? 1 : 0);
    if (m === 2) g.partieMontagne++;
    for (const p of programmes) (g.programmes[p] ??= []).push(c.nom);
    if (nomTi) ti.add(nomTi);
    if (nomCrte) crte.add(nomCrte);
    if (abc) g.abc[abc] = (g.abc[abc] ?? 0) + 1;
    for (const q of quartiers ?? []) g.quartiers.push({ nom: q, commune: c.nom });
  }
  if (!dates) return null;
  g.territoiresIndustrie = [...ti].sort((a, b) => a.localeCompare(b, 'fr'));
  g.crte = [...crte].sort((a, b) => a.localeCompare(b, 'fr'));
  if (g.leader) g.leader.gals = [...gals].map(([nom, n]) => ({ nom, n })).sort((a, b) => b.n - a.n || a.nom.localeCompare(b.nom, 'fr'));
  g.dates = dates;
  g.maj = maj;
  return g;
}

function travail(c: CommuneFiche): Travail | null {
  const d = travailDep.get(c.dep);
  const x = d?.c[c.code];
  if (!d || !x) return null;
  const [salaries, secteurs, inscrits] = x;
  return {
    salaries,
    annees: Array.from({ length: d.fin - d.debut + 1 }, (_, i) => d.debut + i),
    secteurs: secteurs.map(([k, s, e]) => ({ nom: d.secteurs[k] ?? '', salaries: s, etablissements: e })),
    inscrits,
    anneesInscrits: Array.from({ length: d.finInscrits - d.debutInscrits + 1 }, (_, i) => d.debutInscrits + i),
    maj: d.maj,
  };
}

function appellations(c: CommuneFiche): Appellations | null {
  const d = appellationsDep.get(c.dep);
  if (!d) return null;
  const [origine, geographiques] = d.c[c.code] ?? [[], []];
  return { origine, geographiques, dates: d.dates, maj: d.maj };
}

function secheresse(c: CommuneFiche): Secheresse | null {
  const d = secheresseDep.get(c.dep);
  const x = d?.c[c.code];
  if (!d || !x) return null;
  return {
    jours: { vigilance: x[0], alerte: x[1], renforcee: x[2], crise: x[3] },
    dernier: x[4] as Secheresse['dernier'],
    parAnnee: x[5].map((jours, i) => ({ annee: d.debut + i, jours })),
    annee: d.annee,
    du: d.du,
    au: d.au,
    maj: d.maj,
  };
}

/** Ce que « Près de chez moi » ajoute au journal, sans assembler toute la page de la commune. */
export const vieLocale = (c: CommuneFiche) => ({ raa: raa(c), deliberationsLues: deliberationsLues(c), secheresse: secheresse(c) });

export function complementsVie(c: CommuneFiche): ComplementsVie {
  return {
    sante: sante(c),
    eau: eau(c),
    assainissement: assainissement(c),
    stations: stations(c),
    forets: forets(c),
    decheteries: decheteries(c),
    vacance: vacance(c),
    batiments: batiments(c),
    fibre: fibre(c),
    parc: parc(c),
    emploi: emploi(c),
    immobilier: immobilier(c),
    ecoles: ecoles(c),
    secondaire: collegeEtLycees(c),
    titres: titres(c),
    delinquance: delinquance(c),
    police: police(c),
    cantines: cantines(c),
    agriculture: agriculture(c),
    terres: terres(c),
    energie: energie(c),
    votes: votes(c),
    artificialisation: artificialisation(c),
    radon: radon(c),
    dpe: dpe(c),
    dotations: dotations(c),
    caf: caf(c),
    defibrillateurs: defibrillateurs(c),
    route: route(c),
    gares: gares(c),
    transports: transports(c),
    antennes: antennes(c),
    couvertureMobile: couvertureMobile(c),
    acces: acces(c),
    production: production(c),
    monuments: monuments(c),
    culture: culture(c),
    solsPollues: solsPollues(c),
    friches: friches(c),
    zonesActivite: zonesActivite(c),
    alimconfiance: alimconfiance(c),
    mairies: mairies(c),
    europe: europe(c),
    installations: installations(c),
    lieux: lieux(c),
    hebergements: hebergements(c),
    baignade: baignade(c),
    toilettes: toilettes(c),
    carburants: carburants(c),
    sport: sport(c),
    rge: rge(c),
    raa: raa(c),
    deliberationsLues: deliberationsLues(c),
    bio: bio(c),
    zonages: zonages(c),
    investissement: investissement(c),
    loyers: loyers(c),
    recharge: recharge(c),
    petiteEnfance: petiteEnfance(c),
    travail: travail(c),
    appellations: appellations(c),
    secheresse: secheresse(c),
  };
}
