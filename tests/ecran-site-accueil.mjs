// Site, accueil (maquette acceptée le 2026-11-05, conception de la phase 16) : haut de page marine avec la
// tablette dont les pavés deviennent des valises et le bouton « Rejouer l'animation » ; « Comment ça marche »
// en trois étapes reliées par un chemin ; « Vos listes restent chez vous » ; « Installer Zou Baluchon » ; le don
// par un simple lien vers PayPal (nouvel onglet, aucun code PayPal) ; « Bon voyage ! » au bord du pied.
// - Liens : Télécharger mène à /telecharger/, le code source à GitHub, le don à la page PayPal.
// - Aucune requête hors du site, aucune erreur ; « Rejouer l'animation » rejoue sans erreur.
// - À 320, 412, 1100, 1440 et 1920 px : rien ne déborde de côté, images entières ; au doigt (320, 412), chaque
//   lien ou bouton fait au moins 44 px ; captures site-accueil-<largeur>.png.
// - Pas de rangs d'oignons (1100 à 1920 px) : deux blocs voisins ne s'alignent ni à gauche, ni à droite, ni entre
//   colonnes (24 px d'écart au moins), mesure de la maquette.
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { CAPTURES, creerJuge } from './outils/page.mjs';
import { demarrerServeurSite } from './outils/serveur-site.mjs';

const DON = 'https://www.paypal.com/donate/?hosted_button_id=4YHTM39MA8VPY';
const SUITE = [
  '.hero-texte|.scene',
  '.parcours h2',
  '.etape:nth-child(1) .etape-texte|.etape:nth-child(1) .tablette',
  '.etape:nth-child(3) .telephone|.etape:nth-child(3) .etape-texte',
  '.etape:nth-child(5) .etape-texte|.etape:nth-child(5) .tablette',
  '.chez-vous-texte|.chez-vous .scene-mascotte',
  '.installer-texte|.installer-actions',
  '.soutenir .scene-mascotte|.soutenir-texte',
  '.depart',
];

const juge = creerJuge();
const serveur = await demarrerServeurSite();
const navigateur = await chromium.launch();
const dossier = join(CAPTURES, 'site');
await mkdir(dossier, { recursive: true });

async function ouvrir(largeur, hauteur, options = {}) {
  const contexte = await navigateur.newContext({ viewport: { width: largeur, height: hauteur }, ...options });
  const page = await contexte.newPage();
  const fautes = [];
  page.on('pageerror', e => fautes.push(e.message));
  page.on('console', m => m.type() === 'error' && fautes.push(m.text()));
  await page.route(
    u => u.hostname !== 'localhost',
    r => (fautes.push(`requête hors du site : ${r.request().url()}`), r.abort()),
  );
  await page.goto(`${serveur.url}/`);
  await page.waitForSelector('.pile .valise');
  await page.evaluate(() => document.fonts.ready);
  return { contexte, page, fautes };
}

try {
  // Contenu, liens et animation.
  {
    const { contexte, page, fautes } = await ouvrir(1440, 900);
    juge.exige((await page.locator('h1').innerText()) === 'Le départ commence ici.', 'titre du haut de page');
    const don = page.getByRole('link', { name: 'Faire un don' });
    juge.exige((await don.getAttribute('href')) === DON, `don : ${await don.getAttribute('href')}`);
    juge.exige((await don.getAttribute('target')) === '_blank', 'le don ne s’ouvre pas dans un nouvel onglet');
    const telecharger = await page.locator('main a').evaluateAll(as => as.map(a => a.getAttribute('href')));
    juge.exige(telecharger.includes('/telecharger/'), 'aucun lien vers /telecharger/ dans la page');
    juge.exige(telecharger.includes('https://github.com/Tux69140/baluchon'), 'pas de lien vers le code source');
    for (const t of [
      'Préparer son baluchon, en trois temps.',
      'Vos listes restent chez vous.',
      'Installer Zou Baluchon.',
      'Un don pour la route ?',
      'Bon voyage !',
    ])
      juge.exige(await page.getByText(t).first().isVisible(), `« ${t} » absent`);
    juge.exige((await page.locator('.pile .valise').count()) === 6, 'la pile n’a pas six valises');
    await page.getByRole('button', { name: 'Rejouer l’animation' }).click();
    await page.waitForTimeout(400);
    juge.exige(!/organis|planifi/i.test(await page.locator('main').innerText()), 'parle d’organiser ou de planifier');
    juge.exige(fautes.length === 0, `1440 px : ${fautes.join(' | ')}`);
    await contexte.close();
  }

  // Formats : débordement, images, 44 px au doigt, captures.
  for (const [largeur, hauteur] of [
    [320, 640],
    [412, 915],
    [1100, 800],
    [1440, 900],
    [1920, 1080],
  ]) {
    const doigt = largeur < 1000;
    const { contexte, page, fautes } = await ouvrir(largeur, hauteur, { hasTouch: doigt, reducedMotion: 'reduce' });
    const mesure = await page.evaluate(() => ({
      large: document.documentElement.scrollWidth,
      cassees: [...document.images].filter(i => !i.complete || i.naturalWidth === 0).length,
      petits: [...document.querySelectorAll('a, button, summary')]
        .filter(e => e.getClientRects().length && !e.closest('main p, main li > span'))
        .filter(e => e.getBoundingClientRect().height < 44)
        .map(e => `« ${e.textContent.trim().slice(0, 30)} » (${Math.round(e.getBoundingClientRect().height)} px)`),
    }));
    juge.exige(mesure.large <= largeur, `${largeur} px : la page déborde de côté (${mesure.large} px)`);
    juge.exige(mesure.cassees === 0, `${largeur} px : ${mesure.cassees} image(s) introuvable(s)`);
    if (doigt) juge.exige(mesure.petits.length === 0, `${largeur} px : moins de 44 px : ${mesure.petits.join(', ')}`);
    juge.exige(fautes.length === 0, `${largeur} px : ${fautes.join(' | ')}`);
    if (largeur >= 1100) {
      const blocs = await page.evaluate(
        s =>
          s.map(g =>
            g.split('|').map(q => {
              const e = document.querySelector(q);
              const r = document.createRange();
              r.selectNodeContents(e);
              const a = /texte|h2/.test(q) ? r.getBoundingClientRect() : e.getBoundingClientRect();
              return { q, l: Math.round(a.left), r: Math.round(a.right) };
            }),
          ),
        SUITE,
      );
      for (let i = 0; i + 1 < blocs.length; i += 1) {
        const [A, B] = [blocs[i], blocs[i + 1]];
        const ecarts = [
          ['gauche', A[0].l, B[0].l],
          ['droite', A.at(-1).r, B.at(-1).r],
        ];
        if (A.length > 1 && B.length > 1) ecarts.push(['entre colonnes', A[1].l, B[1].l]);
        for (const [cote, u, v] of ecarts)
          juge.exige(Math.abs(u - v) >= 24, `${largeur} px : ${A[0].q} et ${B[0].q} alignés (${cote}, ${u} / ${v})`);
      }
    }
    await page.screenshot({ path: join(dossier, `site-accueil-${largeur}.png`), fullPage: true });
    await contexte.close();
  }
} finally {
  await navigateur.close();
  await serveur.fermer();
}
juge.conclure('Site, accueil', 'contenu, liens, animation, formats, pas de rangs d’oignons');
