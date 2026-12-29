/**
 * Contrôle qualité du contenu — la ligne éditoriale rendue exécutable.
 *
 *   npm run valider              structure, références, règles éditoriales
 *   npm run valider -- --liens   vérifie en plus que les URL répondent (réseau)
 *   npm run fraicheur            échoue si une fiche a dépassé sa date de péremption
 *
 * Le build appelle `valider` : une fiche sans source, sans levier ou avec une
 * référence cassée ne peut pas être mise en ligne.
 */
import { chargerGraphe, estPerime, formaterDate } from '../src/modele/graphe.ts';
import { ancreDuMot, construireGlossaire } from '../src/modele/glossaire.ts';
import { construireReseau } from '../src/modele/reseau.ts';
import { ATTENTE_EDITEUR } from '../src/modele/schemas.ts';
import { nommeUnePersonne } from '../src/modele/civilites.ts';
import { aidesDeCommune, aidesLocales, controlerAidesLocales } from '../src/modele/aides-locales.ts';
import { textesRevenus } from '../src/modele/deliberations-retraits.ts';
import { controlerCorrections, correctionsCommunes } from '../src/modele/corrections-communes.ts';
import { communes, verdictsCommune } from '../src/modele/territoires.ts';
import { annuaireDeLaMairie } from '../src/modele/fiche-vie.ts';
import { controlerEcheances, echeances } from '../src/modele/echeances.ts';
import { controlerProblemes, etapesActivite, etapesDeces, etapesEmmenager, etapesHandicap, etapesVieillir, problemes } from '../src/modele/problemes.ts';
import { controlerNouveautes, idsRetires } from '../src/modele/nouveautes.ts';
import { execFileSync } from 'node:child_process';
import { controlerSynonymes } from '../src/modele/synonymes-du-site.ts';
import { controlerSujets } from '../src/modele/sujets.ts';
import { controlerDispositifs } from '../src/modele/dispositifs.ts';
import { controlerJeuxClasse } from '../src/modele/jeux-classe.ts';
import { existsSync, readdirSync, readFileSync } from 'node:fs';

const args = new Set(process.argv.slice(2));
const verifierLiens = args.has('--liens');
const fraicheurBloquante = args.has('--fraicheur');
/** Le déploiement le passe : c'est la mise à disposition du public qui oblige. */
const publication = args.has('--publication');

const ROUGE = '\x1b[31m';
const JAUNE = '\x1b[33m';
const VERT = '\x1b[32m';
const GRIS = '\x1b[90m';
const RAZ = '\x1b[0m';

const erreurs: string[] = [];
const avertissements: string[] = [];

const g = chargerGraphe();

for (const a of g.anomalies) {
  const ligne = `${a.fichier}${a.chemin ? ` → ${a.chemin}` : ''} : ${a.message}`;
  (a.gravite === 'erreur' ? erreurs : avertissements).push(ligne);
}

/* ------------------------------------------------------------------ *
 * Règles éditoriales
 * ------------------------------------------------------------------ */

// Une source déclarée mais citée par personne est du bruit : on la signale.
const citees = new Set<string>();
const recolter = (s: string[]) => s.forEach((id) => citees.add(id));
for (const a of g.acteurs.values()) recolter(a.liens);
for (const c of g.competences.values()) recolter(c.liens);
for (const d of g.documents.values()) recolter(d.liens);
for (const f of g.flux.values()) recolter(f.liens);
for (const p of g.processus.values()) {
  recolter(p.liens);
  p.etapes.forEach((e) => recolter(e.liens));
  p.leviers.forEach((l) => recolter(l.liens));
}
// Le glossaire affiche ses liens comme n'importe quelle fiche : les oublier
// ici signalait comme orpheline une source pourtant bien citée.
for (const s of g.sigles.values()) recolter(s.liens);
for (const m of g.mots.values()) recolter(m.liens);
for (const r of g.reperes.values()) recolter(r.sens ? [...r.liens, r.sens.lien] : r.liens);
// Les mentions légales citent chaque jeu surveillé par son lien : une source
// qui n'apparaît que là est publiée, pas orpheline.
for (const s of g.surveillances.values()) if (s.lien) citees.add(s.lien);
// Un jeu sous ODbL impose de republier sous ODbL ce qu'on en dérive : les
// mentions doivent dire quels fichiers, et la liste ne s'écrit pas après coup.
for (const s of g.surveillances.values()) {
  if ((s.licence === 'odbl' || s.licence === 'cc-by-sa-4.0' || s.licence === 'etalab-partage-identique') && !s.fichiers?.length) {
    erreurs.push(`surveillance « ${s.id} » sous ${s.licence === 'odbl' ? 'ODbL' : 'CC BY-SA'} sans la liste des fichiers qui en dérivent (champ fichiers)`);
  }
}
for (const p of [...problemes(), ...etapesEmmenager(), ...etapesVieillir(), ...etapesActivite(), ...etapesHandicap(), ...etapesDeces(), ...echeances().echeances, ...echeances().a_venir]) recolter(p.sources ?? []);
recolter(echeances().sources_zones);
for (const id of g.sources.keys()) {
  if (!citees.has(id)) avertissements.push(`page de référence « ${id} » déclarée mais liée depuis aucun nœud`);
}

// Une source qui annonce un article dans son titre doit pointer cet article, et
// non la racine du code. Trois d'entre elles renvoyaient au sommaire : le
// lecteur qui suivait le lien pour vérifier n'avait aucun moyen de retrouver la
// disposition citée, ce qui vide de son sens la règle « on cite l'article qui
// fonde l'affirmation ». Sur Légifrance, un lien vérifiable porte LEGIARTI pour
// un article ou LEGISCTA pour une section.
for (const s of g.sources.values()) {
  if (s.type !== 'droit') continue;
  if (!s.url.includes('legifrance.gouv.fr')) continue;
  if (!/\bart\./.test(s.titre)) continue;
  if (/LEGIARTI|LEGISCTA/.test(s.url)) continue;
  erreurs.push(
    `page de référence « ${s.id} » annonce un article dans son titre mais renvoie à la racine du code — ` +
      `pointez l'article (LEGIARTI) ou la section (LEGISCTA).`,
  );
}

// Tout sigle employé doit avoir son entrée au glossaire. C'est la règle qui
// empêche le site de redevenir illisible pour qui n'est pas du métier — et elle
// se renforce toute seule à mesure que le réseau grossit.
const glossaire = construireGlossaire([...g.sigles.values()]);
const textesVisibles: [string, string][] = [];
const noter = (ou: string, ...textes: (string | undefined)[]) => {
  for (const t of textes) if (t) textesVisibles.push([ou, t]);
};
for (const a of g.acteurs.values()) noter(`acteur ${a.id}`, a.nom, a.nom_court, a.resume);
for (const c of g.competences.values()) noter(`compétence ${c.id}`, c.nom, c.nom_court, c.resume);
for (const d of g.documents.values()) noter(`document ${d.id}`, d.nom, d.resume, d.ou_le_trouver);
for (const f of g.flux.values()) noter(`flux ${f.id}`, f.nom, f.resume, f.ordre_de_grandeur);
for (const s of g.sources.values()) noter(`source ${s.id}`, s.titre);
for (const s of g.sigles.values()) noter(`sigle ${s.sigle}`, s.definition);
for (const m of g.mots.values()) noter(`mot « ${m.mot} »`, m.definition);
for (const r of g.reperes.values()) noter(`repère ${r.id}`, r.nom, r.explication);
for (const j of g.jeux.values()) noter(`jeu ${j.id}`, j.nom, j.principe, j.donnees);
for (const p of g.processus.values()) {
  noter(`processus ${p.id}`, p.nom, p.resume, p.declencheur, p.sortie);
  for (const e of p.etapes) noter(`processus ${p.id}, étape ${e.ordre}`, e.action, e.note);
  for (const l of p.leviers) noter(`levier ${l.id}`, l.quoi, l.quand, l.aupres_de, l.piege, l.recours_si_refus);
}

// Une forme n'appartient qu'à un mot, et l'ancre d'un mot dans la page n'est pas celle d'un sigle.
const formesVues = new Map<string, string>();
const ancresSigles = new Set([...g.sigles.values()].map((s) => s.sigle.toLowerCase()));
for (const m of g.mots.values()) {
  if (ancresSigles.has(ancreDuMot(m))) erreurs.push(`mot « ${m.mot} » : son ancre est déjà celle d'un sigle`);
  for (const f of m.formes) {
    if (f.includes('’')) erreurs.push(`mot « ${m.mot} » : la forme « ${f} » s'écrit avec l'apostrophe droite`);
    if (formesVues.has(f)) erreurs.push(`la forme « ${f} » est déclarée deux fois au glossaire : ${formesVues.get(f)} et ${m.mot}`);
    formesVues.set(f, m.mot);
  }
}

const sigleManquant = new Map<string, string>();
for (const [ou, texte] of textesVisibles) {
  for (const inconnu of glossaire.inconnus(texte)) {
    if (!sigleManquant.has(inconnu)) sigleManquant.set(inconnu, ou);
  }
}
for (const [sigle, ou] of sigleManquant) {
  erreurs.push(
    `sigle « ${sigle} » employé dans ${ou} sans entrée au glossaire — ajoutez-le à contenu/glossaire.yaml`,
  );
}

// « Un nœud isolé n'apporte rien » : le premier critère d'admission de
// docs/02-familles.md, jusqu'ici seulement écrit. Un nœud que rien ne relie est
// invisible depuis tout autre point du réseau — sur un site qui *est* un
// réseau, c'est une page morte.
//
// Un document fait exception, en avertissement seulement : il ne peut être
// relié que par un processus qui le produit, et tous les processus qui
// comptent ne sont pas encore décrits. L'exiger reviendrait à interdire de
// nommer un document avant d'avoir modélisé son processus.
for (const n of construireReseau().noeuds) {
  if (n.degre > 0) continue;
  const ligne =
    `${n.type} « ${n.id} » n'est relié à aucun autre nœud — ` +
    `un nœud isolé n'apporte rien (docs/02-familles.md).`;
  (n.type === 'document' ? avertissements : erreurs).push(ligne);
}

// Une compétence déclarée obligatoire par la loi doit citer le texte qui le
// dit. Sans cette règle, le site pourrait affirmer « l'intercommunalité, la loi
// l'y oblige » sans que rien ne permette de le vérifier — et se tromper avec
// l'autorité de la loi est pire que se tromper tout court.
for (const c of g.competences.values()) {
  if (c.obligatoire_pour.length === 0) continue;
  const cite = c.liens.some((l) => g.sources.get(l)?.type === 'droit');
  if (!cite) {
    erreurs.push(
      `compétence « ${c.id} » est déclarée obligatoire pour ${c.obligatoire_pour.join(', ')} ` +
        `sans citer de texte de droit — ajoutez l'article aux liens.`,
    );
  }
}

// La branche du pouvoir est exigée là où elle a un sens, et refusée ailleurs.
// Sans cette règle, `pouvoirs` serait un champ facultatif que personne ne
// remplirait : la classification par branche resterait à moitié faite, et une
// vue « par branche » à moitié faite est pire que pas de vue du tout.
//
// Le critère n'est pas seulement l'échelon. Une chambre régionale des comptes
// siège en région tout en étant une juridiction de l'État : c'est le fait
// d'être une juridiction ou une autorité indépendante qui appelle la réponse,
// autant que d'être une entité nationale.
for (const a of g.acteurs.values()) {
  // Les personnes physiques sont exclues : un commissaire enquêteur est
  // désigné pour une mission, il n'incarne pas une branche. Un mandat électif,
  // lui, en est bien un organe — d'où la distinction entre les deux types.
  //
  // Un service déconcentré est un organe de l'État par définition, où qu'il
  // siège : une DREAL est régionale, une chambre régionale des comptes aussi,
  // et toutes deux relèvent de l'État. C'est la nature qui tranche, pas
  // l'adresse — la première version de cette règle ne regardait que l'échelon
  // et refusait la DREAL.
  // La séparation des pouvoirs décrite ici est celle de la France : une
  // institution de l'Union ou une organisation internationale, une cour
  // comprise, n'y a pas de branche.
  const concerne =
    a.echelon !== 'union_europeenne' &&
    a.echelon !== 'international' &&
    ((a.echelon === 'etat' && a.type !== 'personne') ||
      // Ce qui relève de l'État déclare sa branche, où qu'il agisse : le préfet
      // agit dans le département et reste un organe de l'exécutif.
      a.releve_de === 'etat' ||
      a.type === 'service_deconcentre' ||
      a.type === 'juridiction' ||
      a.type === 'autorite_independante');
  if (concerne && !a.pouvoirs) {
    erreurs.push(
      `acteur « ${a.id} » relève de l'État ou d'une juridiction sans déclarer sa branche — ` +
        `ajoutez « pouvoirs: [...] » (docs/02-familles.md).`,
    );
  }
  if (!concerne && a.pouvoirs) {
    erreurs.push(
      `acteur « ${a.id} » déclare une branche du pouvoir alors qu'il n'est ni national, ` +
        `ni juridiction, ni autorité indépendante — la séparation des pouvoirs ne s'y joue pas.`,
    );
  }
}

// À qui appartient un acteur : une entité qui existe, qui est une collectivité
// (au sens large : l'État et l'Union compris), et qui n'appartient elle-même à
// personne. Un niveau, pas une arborescence : la carte dessine une boîte par
// entité, et une boîte dans une boîte d'une autre colonne ne se dessine pas.
for (const a of g.acteurs.values()) {
  if (!a.releve_de) continue;
  const p = g.acteurs.get(a.releve_de);
  if (!p) erreurs.push(`acteur « ${a.id} » : relève d'une entité inconnue « ${a.releve_de} »`);
  else if (p.id === a.id) erreurs.push(`acteur « ${a.id} » : ne peut relever de lui-même`);
  else if (p.type !== 'collectivite' && p.type !== 'organisation_internationale') erreurs.push(`acteur « ${a.id} » : relève de « ${p.id} », qui n'est ni une collectivité ni une organisation internationale`);
  else if (p.releve_de) erreurs.push(`acteur « ${a.id} » : relève de « ${p.id} », qui relève lui-même de « ${p.releve_de} » — un seul niveau`);
}

// Le domaine d'action range la colonne « International » : exigé de toute
// organisation internationale qui ne relève de personne, refusé ailleurs —
// un organe prend celui de son entité.
for (const a of g.acteurs.values()) {
  const attendu = a.echelon === 'international' && !a.releve_de;
  if (attendu && !a.domaine) erreurs.push(`acteur « ${a.id} » : organisation internationale sans « domaine »`);
  if (!attendu && a.domaine) erreurs.push(`acteur « ${a.id} » : « domaine » réservé aux organisations internationales qui ne relèvent de personne`);
}

// Mécanismes, jamais de personnes — dans tout le contenu, plus seulement dans
// la famille « influence ».
//
// Depuis que le site nomme le maire de chaque commune, la frontière compte
// davantage, et elle est nette : le **graphe** décrit des fonctions — « le
// maire », « le préfet » — et le nom de leur titulaire est une **donnée**,
// produite depuis le répertoire national des élus et affichée dans la
// résolution territoriale. Un nom qui entrerait dans `contenu/` brouillerait
// exactement cette distinction, en plus de se périmer sans que rien ne le
// signale : le contenu n'a pas de date de rafraîchissement, les fichiers de
// données en ont une.
//
// Le motif vit dans `src/modele/civilites.ts` : l'ingestion des délibérations
// s'en sert aussi, pour écarter celles qui statuent sur le cas d'une personne.
// Deux copies auraient fini par diverger.
for (const [ou, t] of textesVisibles) {
  if (!nommeUnePersonne(t)) continue;
  erreurs.push(
    `${ou} semble nommer une personne physique : « ${t.slice(0, 80)}… ». Le contenu décrit ` +
      `des fonctions ; le nom de leur titulaire est une donnée, pas un nœud (docs/07-risques.md).`,
  );
}

// Une entreprise est nommée quand une source publique la désigne pour ce que
// le site en dit — décision du 19 octobre 2026 (docs/10-rouages-economiques.md).
// Un archétype se reconnaît à son article : « le délégataire », « les
// employeurs », « une boulangerie ». Un nom propre doit porter `designee_par`,
// une source de droit, de données ouvertes ou une page officielle, citée parmi
// ses liens : c'est elle qu'on lit pour savoir pourquoi cette entreprise-là.
const ARCHETYPE = /^(le|la|les|l['’]|un|une|des)\s?/i;
const DESIGNANTES = new Set(['droit', 'donnees_ouvertes', 'page_officielle']);
for (const a of g.acteurs.values()) {
  if (a.type !== 'entreprise') {
    if (a.designee_par) erreurs.push(`acteur « ${a.id} » : « designee_par » est réservé aux entreprises`);
    continue;
  }
  if (ARCHETYPE.test(a.nom)) continue;
  const src = a.designee_par ? g.sources.get(a.designee_par) : undefined;
  if (!a.designee_par) erreurs.push(`acteur « ${a.id} » : une entreprise nommée dit la source publique qui la désigne (« designee_par »), sinon elle reste un archétype — « le délégataire », « une boulangerie »`);
  else if (!src || !DESIGNANTES.has(src.type)) erreurs.push(`acteur « ${a.id} » : « designee_par » doit être une source de droit, de données ouvertes ou une page officielle`);
  else if (!a.liens.includes(a.designee_par)) erreurs.push(`acteur « ${a.id} » : la source qui le désigne, « ${a.designee_par} », doit figurer parmi ses liens`);
}

// Dans la famille « influence », aucune organisation privée n'est nommée, même
// désignée par une source (décision du 7 novembre 2026,
// docs/12-rouages-influence.md) : présentée comme l'exemple d'un mécanisme
// d'influence, elle serait mise en cause. Seules les institutions publiques y
// ont un nom ; les autres sont des archétypes, sans « designee_par ».
for (const p of g.processus.values()) {
  if (p.famille !== 'influence') continue;
  const ids = new Set([p.decideur, ...p.etapes.map((e) => e.acteur), ...p.leviers.map((l) => l.acteur).filter((x): x is string => !!x)]);
  for (const id of ids) {
    const a = g.acteurs.get(id);
    if (a?.designee_par) erreurs.push(`processus « ${p.id} » : l'acteur « ${id} » est une organisation nommée (« designee_par ») ; la famille « influence » ne nomme aucune organisation privée`);
  }
}

// Tout montant ou pourcentage d'un processus économique dit d'où il vient
// (docs/10-rouages-economiques.md) : soit un texte qui le fixe, ou la page
// officielle qui le présente, cité parmi les liens de l'élément ; soit une
// étude ou des données publiques, citées aussi, et l'année à laquelle le
// chiffre se rapporte, écrite dans la phrase. Un pourcentage porte son année
// dans tous les cas. Un « qui gagne quoi sur une baguette » sans millésime est exactement le chiffre
// que la règle refuse.
const CHIFFRE = /\d[\d\s\u202f\u00a0.,]*\s?(%|€|euros?\b|pour\s?cent)/i;
const MILLESIME = /\b(19|20)\d{2}\b/;
for (const p of g.processus.values()) {
  if (p.famille !== 'economiques') continue;
  const elements: [string, string[], (string | undefined)[]][] = [
    [`processus « ${p.id} »`, p.liens, [p.resume, p.declencheur, p.sortie]],
    ...p.etapes.map((e): [string, string[], (string | undefined)[]] => [`processus « ${p.id} », étape ${e.ordre}`, e.liens, [e.action, e.note]]),
    ...p.leviers.map((l): [string, string[], (string | undefined)[]] => [`processus « ${p.id} », levier « ${l.id} »`, l.liens, [l.quoi, l.quand, l.piege, l.aupres_de]]),
  ];
  for (const [ou, liens, textes] of elements) {
    const types = new Set(liens.map((id) => g.sources.get(id)?.type));
    for (const t of textes) {
      if (!t || !CHIFFRE.test(t)) continue;
      // Le texte lui-même, ou la page officielle qui le présente : Légifrance refuse souvent la lecture
      // automatique, et la fiche de service-public.fr dit le montant avec sa date de vérification.
      // Un pourcentage porte toujours son année : un taux légal change, une part de marge aussi.
      const pourcentage = /%|pour\s?cent/i.test(t.match(CHIFFRE)?.[0] ?? '');
      const parLeTexte = (types.has('droit') || types.has('page_officielle')) && (!pourcentage || MILLESIME.test(t));
      const parUneEtude = (types.has('etude') || types.has('donnees_ouvertes')) && MILLESIME.test(t);
      if (!parLeTexte && !parUneEtude)
        erreurs.push(`${ou} : « ${t.slice(0, 70)}… » porte un montant ou un pourcentage sans texte qui le fixe, ni étude citée avec son année`);
    }
  }
}

// Un levier sans « quand » exploitable ne sert à rien : c'est la question 5.
for (const p of g.processus.values()) {
  for (const l of p.leviers) {
    if (l.quand.trim().length < 8) {
      erreurs.push(`levier « ${l.id} » : le champ « quand » doit dire jusqu'à quand on peut agir`);
    }
  }
}

// Un processus ne peut pas être plus sûr que ses étapes.
//
// La règle est venue de la relecture : les onze processus portaient
// `confiance: etabli` ou `a_confirmer` indépendamment de leurs étapes, si bien
// qu'un processus pouvait se déclarer établi pendant que cinq de ses six étapes
// restaient à vérifier. Or c'est l'étape qui porte le délai, et le délai est ce
// qu'un lecteur vient chercher : un processus « établi » dont les délais ne le
// sont pas afficherait une assurance qu'il n'a pas.
//
// La réciproque n'est pas vraie : un processus dont toutes les étapes sont
// vérifiées peut rester `a_confirmer` si son ordonnancement, lui, ne l'est pas.
// On ne contraint donc que dans un sens.
for (const p of g.processus.values()) {
  if (p.confiance !== 'etabli') continue;
  const restent = [
    ...p.etapes.filter((e) => e.confiance === 'a_confirmer').map((e) => `étape ${e.ordre}`),
    ...p.leviers.filter((l) => l.confiance === 'a_confirmer').map((l) => `levier ${l.id}`),
  ];
  if (restent.length > 0) {
    erreurs.push(
      `processus « ${p.id} » se déclare établi alors que ${restent.length} de ses ` +
        `éléments restent à confirmer (${restent.slice(0, 3).join(', ')}` +
        `${restent.length > 3 ? '…' : ''}) — un processus n'est pas plus sûr que ses étapes.`,
    );
  }
}

/* ------------------------------------------------------------------ *
 * Fraîcheur
 * ------------------------------------------------------------------ */

const perimees: string[] = [];
const controlerFraicheur = (type: string, id: string, e: { verifie_le: Date; perime_apres_mois: number }) => {
  if (estPerime(e)) perimees.push(`${type} « ${id} » — dernière vérification le ${formaterDate(e.verifie_le)}`);
};
for (const [id, a] of g.acteurs) controlerFraicheur('acteur', id, a);
for (const [id, c] of g.competences) controlerFraicheur('compétence', id, c);
for (const [id, f] of g.flux) controlerFraicheur('flux', id, f);
for (const [id, p] of g.processus) controlerFraicheur('processus', id, p);

/**
 * Les fichiers territoriaux disent-ils encore ce que dit le contenu ?
 *
 * `public/territoires/meta.json` est écrit par `npm run territoires`, pas par
 * le build : corriger une réserve dans les compétences ne suffit donc pas à la
 * corriger sur le site. C'est la panne la plus silencieuse possible — le
 * contenu est juste, la validation passe, et le panneau affiche l'ancien
 * texte. On l'a vécu en écrivant la réserve du cimetière.
 *
 * Quatre champs seulement sont recopiés dans meta.json, et ce sont eux qu'on
 * compare. Les autres — couverture, natures, découpage — sont des mesures
 * faites sur la donnée, pas du contenu : elles ne peuvent pas diverger d'une
 * source qu'on tiendrait à jour ici.
 */
const META = 'public/territoires/meta.json';
if (existsSync(META)) {
  const meta = JSON.parse(readFileSync(META, 'utf8')) as {
    obligatoires?: Record<string, string[]>;
    reserves?: Record<string, string>;
    aDefaut?: Record<string, string>;
    partiels?: Record<string, unknown>;
  };
  const comp = [...g.competences.values()];
  const attendu = {
    obligatoires: Object.fromEntries(
      comp.filter((c) => c.obligatoire_pour.length > 0).map((c) => [c.id, c.obligatoire_pour]),
    ),
    reserves: Object.fromEntries(comp.filter((c) => c.reserve).map((c) => [c.id, c.reserve])),
    aDefaut: Object.fromEntries(comp.filter((c) => c.a_defaut).map((c) => [c.id, c.a_defaut])),
    partiels: Object.fromEntries(comp.filter((c) => c.transfert_partiel).map((c) => [c.id, c.transfert_partiel])),
  };
  for (const champ of ['obligatoires', 'reserves', 'aDefaut', 'partiels'] as const) {
    const ici = JSON.stringify(attendu[champ]);
    const la = JSON.stringify(meta[champ] ?? {});
    if (ici !== la) {
      erreurs.push(
        `${META} → ${champ} ne reflète plus contenu/competences.yaml — ` +
          `relancez « npm run territoires -- --cache » pour le régénérer.`,
      );
    }
  }
}

/* Les délibérations lues : un texte retiré par le contrôle ne revient pas en silence. */
for (const commune of existsSync('donnees/deliberations') ? readdirSync('donnees/deliberations') : [])
  for (const f of readdirSync(`donnees/deliberations/${commune}`).filter((x) => x.endsWith('.json') && x !== 'commune.json'))
    for (const m of textesRevenus(JSON.parse(readFileSync(`donnees/deliberations/${commune}/${f}`, 'utf8'))))
      erreurs.push(`délibérations, ${commune}/${f} : ${m}`);

/* Les nouveautés du site (`contenu/nouveautes.yaml`) : un id stable et lisible,
 * une date passée, un lien vers une page du site, aucune personne nommée. */
erreurs.push(...controlerNouveautes().erreurs);
// Et aucune de celles de la branche principale ne disparaît (`ROUAGES_BASE` pour comparer à une autre
// référence). La CI récupère `origin/main` avant de valider ; sans elle, le contrôle est sauté et le dit.
{
  const base = process.env.ROUAGES_BASE ?? 'origin/main';
  let ancien: string | null = null;
  try {
    ancien = execFileSync('git', ['show', `${base}:contenu/nouveautes.yaml`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  } catch {
    avertissements.push(`nouveautés : « ${base} » introuvable, le contrôle des id retirés est sauté`);
  }
  if (ancien !== null)
    for (const id of idsRetires(ancien))
      erreurs.push(`nouveautés, « ${id} » : publiée sur ${base}, elle a disparu du fichier — un id publié ne se retire pas (une entrée se corrige, elle ne se renomme pas)`);
}

// Les synonymes de recherche (`contenu/synonymes.yaml`) : écrits comme la
// recherche les compare, sans équivalent vide ni en double.
erreurs.push(...controlerSynonymes());
// Les sujets de la recherche (`contenu/recherche.yaml`) : chacun mène à un bloc ou à une page qui existe.
erreurs.push(...controlerSujets());
// « J'ai un problème, qui appeler ? » (`contenu/problemes.yaml`).
erreurs.push(...controlerProblemes());
// « Les dates à ne pas manquer » (`contenu/echeances.yaml`).
erreurs.push(...controlerEcheances());
// Ce que les mairies ont fait corriger (`contenu/corrections-communes.yaml`).
{
  const parCode = new Map(communes().map((c) => [c.code, c]));
  const r = controlerCorrections(
    [...correctionsCommunes().values()],
    (code) => (parCode.has(code) ? annuaireDeLaMairie(parCode.get(code)!) : undefined),
    new Set(construireReseau().noeuds.filter((n) => n.banatic?.length).map((n) => n.id)),
    (code) => new Set(verdictsCommune(parCode.get(code)!, [])?.structures.map((s) => s.siren)),
  );
  erreurs.push(...r.erreurs);
  avertissements.push(...r.avertissements);
}

/* ------------------------------------------------------------------ *
 * Les aides locales à la rénovation (`contenu/aides-locales.yaml`) :
 * pas de montant sans citation de son texte, un périmètre en communes
 * connues, aucune personne nommée.
 * ------------------------------------------------------------------ */

{
  const r = controlerAidesLocales();
  erreurs.push(...r.erreurs);
  avertissements.push(...r.avertissements);
  // Le cas de référence : le mainteneur le connaît. Le Mayet-de-Montagne n'a pas
  // reconduit l'OPAH-RU de Vichy Communauté, qui ne couvre plus que Vichy et
  // Cusset ; le Pacte territorial, lui, vaut sur les 39 communes.
  const auMayet = new Set(aidesDeCommune('03165', '03').map((a) => a.id));
  const attendu: [string, boolean][] = [
    ['vichy-communaute-opah-ru-vichy-cusset-2025-2030', false],
    ['vichy-communaute-pacte-territorial-france-renov', true],
    ['vichy-communaute-adaptation-modestes', true],
  ];
  for (const [id, ici] of attendu) {
    if (aidesLocales().some((a) => a.id === id) && auMayet.has(id) !== ici) {
      erreurs.push(`aides locales : ${id} ${ici ? 'devrait' : 'ne devrait pas'} valoir au Mayet-de-Montagne (03165)`);
    }
  }
}

/* ------------------------------------------------------------------ *
 * Les dispositifs (`contenu/dispositifs.yaml`) : chaque phrase porte une
 * source déclarée, une évaluation ou la phrase qui dit qu'il n'y en a pas,
 * aucune personne nommée.
 * ------------------------------------------------------------------ */

erreurs.push(...controlerDispositifs());

// Les jeux pour les plus jeunes : chaque bonne réponse est celle de sa fiche.
erreurs.push(...controlerJeuxClasse());

/* ------------------------------------------------------------------ *
 * Liens (réseau, sur demande)
 * ------------------------------------------------------------------ */

if (verifierLiens) {
  const urls = [...g.sources.values()];
  console.log(`${GRIS}Vérification de ${urls.length} liens…${RAZ}`);
  const lots = 5;
  for (let i = 0; i < urls.length; i += lots) {
    await Promise.all(
      urls.slice(i, i + lots).map(async (s) => {
        try {
          const r = await fetch(s.url, { method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(15000) });
          if (!r.ok && r.status !== 405) avertissements.push(`source « ${s.id} » : ${r.status} sur ${s.url}`);
        } catch (e) {
          avertissements.push(`source « ${s.id} » : injoignable (${(e as Error).message})`);
        }
      }),
    );
  }
}

/* ------------------------------------------------------------------ *
 * Les mentions légales
 *
 * L'article 1-1 de la loi pour la confiance dans l'économie numérique impose à
 * tout site accessible au public de dire qui l'édite et qui l'héberge. Ces
 * informations ne se déduisent d'aucune donnée : elles sont déclarées dans
 * `contenu/editeur.yaml`.
 *
 * L'obligation naît de la mise à disposition du public, pas de l'écriture du
 * contenu : le manque est donc un avertissement ici, et une erreur avec
 * `--publication`, que le déploiement passe. Travailler sur le site reste
 * possible ; le publier avec des mentions vides ne l'est pas.
 * ------------------------------------------------------------------ */

const signaler = (m: string) => (publication ? erreurs : avertissements).push(m);
if (!g.editeur) {
  signaler('contenu/editeur.yaml est absent — un site public doit nommer son éditeur et son hébergeur');
} else {
  for (const [champ, valeur] of Object.entries(g.editeur)) {
    if (valeur.trim() === ATTENTE_EDITEUR) {
      signaler(`mentions légales : « ${champ} » est encore à compléter dans contenu/editeur.yaml`);
    }
  }
}

/* ------------------------------------------------------------------ *
 * Rapport
 * ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ *
 * Le runner auto-hébergé
 * ------------------------------------------------------------------ */

// Le dépôt est public : un workflow lancé par une pull request qui viserait le runner y ferait exécuter le
// code d'un inconnu. Seuls des workflows déclenchés à la main peuvent le viser, et ils sont nommés ici : la
// réingestion, et la lecture des recueils d'actes, dont certaines préfectures refusent les machines de GitHub
// (décision du mainteneur, 29 novembre 2026) — docs/08-runner-auto-heberge.md, « La sécurité ». Le contrôle
// ne remplace pas l'approbation des workflows venus d'un fork : il empêche qu'on ouvre la porte par mégarde.
// security.txt (RFC 9116) ne vaut plus rien après sa date d'expiration : la
// validation le rappelle trois mois avant, et refuse de publier un fichier
// expiré (issue #138). Le contact se vérifie en même temps.
{
  const chemin = 'public/.well-known/security.txt';
  const texte = existsSync(chemin) ? readFileSync(chemin, 'utf8') : '';
  const expire = /^Expires:\s*(\S+)/m.exec(texte)?.[1];
  const date = expire ? new Date(expire) : null;
  if (!texte) erreurs.push(`${chemin} absent`);
  else if (!date || Number.isNaN(date.getTime())) erreurs.push(`${chemin} : champ Expires absent ou illisible`);
  else {
    const jours = Math.floor((date.getTime() - Date.now()) / 86_400_000);
    if (jours < 0) erreurs.push(`${chemin} expiré depuis le ${date.toISOString().slice(0, 10)} : repousser Expires d'un an et revérifier le contact`);
    else if (jours < 90) avertissements.push(`${chemin} expire dans ${jours} jours (${date.toISOString().slice(0, 10)}) : repousser Expires d'un an et revérifier le contact`);
  }
  if (texte && !/^Contact:/m.test(texte)) erreurs.push(`${chemin} : aucun champ Contact`);
}

if (existsSync('.github/workflows')) {
  for (const f of readdirSync('.github/workflows').filter((n) => /\.ya?ml$/.test(n))) {
    const code = readFileSync(`.github/workflows/${f}`, 'utf8')
      .split('\n')
      .filter((l) => !/^\s*#/.test(l))
      .join('\n');
    const vise = /self-hosted|[\s"',[]rouages[\s"',\]]/.test(code);
    const AUTORISES = ['reingerer.yml', 'lire-recueils.yml'];
    if (vise && !AUTORISES.includes(f))
      erreurs.push(`.github/workflows/${f} : vise le runner auto-hébergé, que seuls ${AUTORISES.join(' et ')}, lancés à la main, peuvent viser`);
    if (AUTORISES.includes(f)) {
      const on = /^on:\s*\n((?:[ \t]+.*\n|[ \t]*\n)*)/m.exec(code)?.[1] ?? '';
      const declencheurs = [...on.matchAll(/^ {2}([a-z_]+):/gm)].map((m) => m[1]);
      if (declencheurs.join(',') !== 'workflow_dispatch')
        erreurs.push(`.github/workflows/${f} : déclenché par ${declencheurs.join(', ') || '?'} — il vise le runner auto-hébergé, il ne doit l'être qu'à la main (workflow_dispatch)`);
    }
  }
}

const total =
  g.acteurs.size +
  g.competences.size +
  g.documents.size +
  g.processus.size +
  g.flux.size +
  g.sources.size +
  g.sigles.size +
  g.mots.size +
  g.reperes.size +
  g.surveillances.size;
console.log(
  `${GRIS}${total} entités : ${g.acteurs.size} acteurs, ${g.competences.size} compétences, ` +
    `${g.processus.size} processus, ${g.documents.size} documents, ${g.flux.size} flux, ` +
    `${g.sources.size} sources, ${g.sigles.size} sigles, ${g.mots.size} mots, ${g.reperes.size} repères, ` +
    `${g.surveillances.size} surveillances, ${aidesLocales().length} aides locales.${RAZ}`,
);

for (const a of avertissements) console.log(`${JAUNE}avertissement${RAZ} ${a}`);
for (const p of perimees) console.log(`${JAUNE}périmé${RAZ}       ${p}`);
for (const e of erreurs) console.log(`${ROUGE}erreur${RAZ}        ${e}`);

if (erreurs.length > 0) {
  console.log(`\n${ROUGE}${erreurs.length} erreur(s) — contenu non publiable.${RAZ}`);
  process.exit(1);
}
if (fraicheurBloquante && perimees.length > 0) {
  console.log(`\n${ROUGE}${perimees.length} fiche(s) à revérifier.${RAZ}`);
  process.exit(1);
}
console.log(`\n${VERT}Contenu valide.${RAZ}${perimees.length ? ` ${perimees.length} fiche(s) à revérifier bientôt.` : ''}`);
