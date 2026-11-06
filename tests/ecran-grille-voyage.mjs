// Grille de la phase 14 : l'écran du voyage (liste, tuiles ou trois colonnes), son menu « ⋮ », la fiche d'objet,
// les ajouts, les pièces à sortir du baluchon, les Courses, la fiche d'achat et le bandeau « Annuler » (d'un objet
// retiré, d'un achat), à chaque format et chaque thème (voir tests/outils/grille.mjs). Les formats bloquants
// jugent par le code de sortie ; telephone-paysage et telephone-etroit sont mis au rapport, en clair et en
// sombre, dans captures-travail/phase-14/rapports/.
// Hors grille, le voyage ouvert dans une fenêtre Debian basse et moyenne (1000 × 560, sans doigt) est jugé
// par ses seules commandes : grand écran par la largeur, pas par la hauteur.
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import { attendreQue, calme } from './outils/attente.mjs';
import { ESSAI, ajouter, oui } from './outils/ajout-bibliotheque.mjs';
import { toucherAjouter } from './outils/ajouter.mjs';
import { attendreQuestion, fr, ouvrirFiche, repondre, toucherFiche } from './outils/ajuster.mjs';
import { avecMarques, caseDe } from './outils/courses.mjs';
import { FORMATS_BLOQUANTS, parcourirGrille } from './outils/grille.mjs';
import {
  LONG,
  bandeauEntierEtTouchable,
  dernierBoutonAtteignable,
  fenetreEntiere,
  figerHorloge,
  installerHorloge,
} from './outils/grille-fenetres.mjs';
import { creerJuge, attendreEcran, ouvrir, verifierCommandes } from './outils/page.mjs';
import { demarrerServeur } from './outils/serveur.mjs';
import { DONNEES, avecPieces } from './outils/voyage-essai.mjs';

const MAINTENANT = new Date('2026-10-08T10:00:00');
const VOYAGE = '#/voyage/v1';
const COURSES = '#/voyage/v1/courses';
const BANDEAU = '.bandeau-annuler';
const FICHE_ACHAT = 'dialog.fiche-achat';

const NOMS_LONGS = {
  ...DONNEES,
  voyages: DONNEES.voyages.map(v => (v.id === 'v1' ? { ...v, nom: LONG } : v)),
  etiquettesDuVoyage: DONNEES.etiquettesDuVoyage.map(e => (e.nom === 'Camping' ? { ...e, nom: LONG } : e)),
  categoriesDuVoyage: DONNEES.categoriesDuVoyage.map(c => (c.id === 'c-vet' ? { ...c, nom: LONG } : c)),
  objetsDuVoyage: DONNEES.objetsDuVoyage.map(o => (o.id === 'o-tsh' ? { ...o, nom: LONG, aAcheter: true } : o)),
};

// Tout est emballé, sauf : T-shirts 8 prévus et 9 dans le baluchon ; Chaussures de marche retirées (0 prévu, 1 dans le baluchon).
const emballe = avecPieces(o => o.quantite);
const AVEC_EXCEDENT = {
  ...emballe,
  objetsDuVoyage: [
    ...emballe.objetsDuVoyage.map(o => (o.id === 'o-tsh' ? { ...o, dansLeSac: 9 } : o)),
    { ...emballe.objetsDuVoyage[0], id: 'o-chm', nom: 'Chaussures de marche', quantite: 0, dansLeSac: 1 },
  ],
};

// sansHeure : pas d'heure imposée à la page (une heure fixée empêche l'horloge simulée du bandeau de tourner).
const sur = (nom, adresse, donnees, preparer, { sansHeure = false } = {}) => ({
  nom,
  adresse,
  donnees,
  ...(!sansHeure && { maintenant: MAINTENANT }),
  preparer,
});
const voyage = async page => attendreEcran(page, 'voyage');
const courses = async page => attendreEcran(page, 'courses');
const bandeauVenu = page =>
  attendreQue(page, s => document.querySelector(s)?.matches(':popover-open') ?? false, BANDEAU);

const menuOuvert = async page => {
  await voyage(page);
  await page.click('.voyage-titre .menu-voyage-bouton');
  await attendreQue(page, () => document.querySelector('.menu-voyage:popover-open') !== null);
};
const filtre = async page => {
  await voyage(page);
  await page.click('#app [data-action="filtre"]');
  await calme(page);
};
const fiche = id => async page => {
  await voyage(page);
  await ouvrirFiche(page, id);
};
// Review Focus 1 : la fiche défilée jusqu'en bas ; son dernier bouton est dans l'écran, hors de la barre du bas.
const ficheDefilee = async page => {
  await fiche('o-rep')(page);
  await dernierBoutonAtteignable(page, 'dialog.fiche-voyage[open]');
};
const ficheNomsLongs = async page => {
  await fiche('o-tsh')(page);
  await fenetreEntiere(page);
};
const ajoutNouvel = async page => {
  await voyage(page);
  await toucherAjouter(page);
};
const ajoutQuestion = async page => {
  await voyage(page);
  await ajouter(page, { nom: 'Gants', categorie: 'c-vet' });
};
const ajoutListe = async page => {
  await ajoutQuestion(page);
  await oui(page);
};
const ficheAchat = id => async page => {
  await courses(page);
  await page.click(`#app .objet[data-id="${id}"] .objet-corps`);
  await attendreQue(page, s => document.querySelector(`${s}[open]`) !== null, FICHE_ACHAT);
  await calme(page);
  if (id === 'o-tsh') await fenetreEntiere(page);
};
// Retirer Dentifrice (rien dans le baluchon) du voyage : la fiche se ferme, le bandeau « Annuler » vient.
const retirerDentifrice = async page => {
  await voyage(page);
  await installerHorloge(page);
  await ouvrirFiche(page, 'o-den');
  await toucherFiche(page, 'retirer');
  await attendreQuestion(page);
  await repondre(page, fr.ajustement.retrait.retirer);
  await bandeauVenu(page);
  await calme(page);
};
const bandeauFige = async page => {
  await retirerDentifrice(page);
  await figerHorloge(page);
  await bandeauEntierEtTouchable(page, BANDEAU, "bandeau « Annuler » absent ou perdu après l'arrêt de l'horloge");
};
// Review Focus 3 : le bandeau apparu, une fiche s'ouvre ; il reste entier et touchable.
const bandeauFicheOuverte = async page => {
  await retirerDentifrice(page);
  await ouvrirFiche(page, 'o-rep');
  await figerHorloge(page);
  await bandeauEntierEtTouchable(page, BANDEAU, 'bandeau « Annuler » sous une fiche');
};
// Courses : le Café soluble (1 à acheter) acheté quitte l'écran, le bandeau « Annuler » vient.
const bandeauAchat = async page => {
  await courses(page);
  await installerHorloge(page);
  await page.click(caseDe('o-caf'));
  await bandeauVenu(page);
  await calme(page);
  await figerHorloge(page);
  await bandeauEntierEtTouchable(page, BANDEAU, 'bandeau « Annuler » après un achat');
};

export const ETATS = [
  sur('voyage', VOYAGE, DONNEES, voyage),
  sur('voyage-menu', VOYAGE, DONNEES, menuOuvert),
  sur('voyage-reste-a-emballer', VOYAGE, DONNEES, filtre),
  sur('fiche-objet', VOYAGE, DONNEES, fiche('o-rep')),
  sur('fiche-objet-defilee', VOYAGE, DONNEES, ficheDefilee),
  sur('ajout-nouvel-objet', VOYAGE, DONNEES, ajoutNouvel),
  sur('ajout-bibliotheque-question', VOYAGE, ESSAI, ajoutQuestion),
  sur('ajout-bibliotheque-liste', VOYAGE, ESSAI, ajoutListe),
  sur('a-sortir', VOYAGE, AVEC_EXCEDENT, voyage),
  sur('a-sortir-fiche', VOYAGE, AVEC_EXCEDENT, fiche('o-tsh')),
  sur('courses', COURSES, avecMarques(), courses),
  sur('courses-fiche-achat', COURSES, avecMarques(), ficheAchat('o-rep')),
  sur('courses-bandeau-annuler', COURSES, avecMarques(), bandeauAchat, { sansHeure: true }),
  sur('bandeau-annuler', VOYAGE, DONNEES, bandeauFige, { sansHeure: true }),
  sur('bandeau-fiche-ouverte', VOYAGE, DONNEES, bandeauFicheOuverte, { sansHeure: true }),
  sur('noms-longs', VOYAGE, NOMS_LONGS, voyage),
  sur('noms-longs-fiche', VOYAGE, NOMS_LONGS, ficheNomsLongs),
  sur('noms-longs-courses', COURSES, NOMS_LONGS, courses),
  sur('noms-longs-fiche-achat', COURSES, NOMS_LONGS, ficheAchat('o-tsh')),
];

// Review Focus 5 : une fenêtre Debian de 1000 × 560, à la souris ; le voyage sans défilement de côté et
// avec des cibles de 44 px (verifierCommandes, seule règle jugée ici), sans erreur ni requête sortante.
async function fenetreBasse() {
  const juge = creerJuge();
  const serveur = await demarrerServeur();
  const navigateur = await chromium.launch();
  try {
    const { contexte, page, erreurs, sorties } = await ouvrir(navigateur, serveur.url, {
      taille: { width: 1000, height: 560 },
      theme: 'light',
      donnees: DONNEES,
      maintenant: MAINTENANT,
      adresse: VOYAGE,
      tactile: false,
    });
    const cas = 'voyage · 1000 × 560';
    await attendreEcran(page, 'voyage');
    await verifierCommandes(page, juge, cas);
    juge.exige(erreurs.length === 0, `${cas} : erreurs de page : ${erreurs.join(' | ')}`);
    juge.exige(sorties.length === 0, `${cas} : requêtes sortantes : ${sorties.join(', ')}`);
    await contexte.close();
  } finally {
    await navigateur.close();
    await serveur.fermer();
  }
  juge.conclure('fenêtre basse', 'le voyage à 1000 × 560 : cibles de 44 px, rien ne défile de côté');
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await parcourirGrille({ titre: 'voyage', etats: ETATS, formats: FORMATS_BLOQUANTS });
  await fenetreBasse();
}
