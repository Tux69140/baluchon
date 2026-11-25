// Site, page « Télécharger » (conception de la phase 16). La fiche de version est toujours simulée (jamais un
// fichier réellement publié) ; toute requête hors du site est coupée et comptée comme une faute.
// - Android : sa carte en avant, le bouton vers l'APK avec « Fichier APK · 8 Mo · Version 0.1.0 · 3 décembre
//   2026 », la version pour anciens appareils en lien discret (moins haut que le bouton), les étapes en texte.
// - Windows : « Bientôt disponible pour Windows. » sans bouton tant que la fiche ne l'annonce pas ; le bouton
//   vers l'installateur dès qu'elle l'annonce.
// - iPad (se dit Mac) : le message « n'existe pas » en avant, Android et Linux listés dessous.
// - Fiche absente (404), cassée ou qui ne vient jamais (serveur muet) : « Téléchargements momentanément
//   indisponibles. », aucun bouton de téléchargement, étapes toujours lisibles.
// - Tablette Android en paysage : le lien « anciens appareils » fait 44 px, moins que le bouton.
// - Linux : trois boutons, .deb, .rpm, AppImage. Les empreintes des fichiers en bas de page.
// - À 320, 412 et 1440 px : rien ne déborde de côté ; sur mobile (320, 412), chaque commande fait au moins 44 px
//   de haut (sauf un lien dans un texte courant), pied commun compris ; captures site-telecharger-<largeur>.png.
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { CAPTURES, creerJuge } from './outils/page.mjs';
import { demarrerServeurSite } from './outils/serveur-site.mjs';

const UA = {
  android:
    'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0 Mobile Safari/537.36',
  windows:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0 Safari/537.36',
  ipad: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15',
  linux: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0 Safari/537.36',
};
const FICHE = {
  version: '0.1.0',
  publie_le: '2026-12-03',
  fichiers: {
    android: 'zou-baluchon-0.1.0.apk',
    android32: 'zou-baluchon-0.1.0-anciens-appareils.apk',
    deb: 'zou-baluchon-0.1.0-amd64.deb',
    rpm: 'zou-baluchon-0.1.0.x86_64.rpm',
    appimage: 'zou-baluchon-0.1.0-x86_64.AppImage',
    windows: null,
  },
  tailles: { android: 8296598, android32: 6372488, deb: 2785980, rpm: 2787343, appimage: 100829688 },
  empreintes: { android: 'a'.repeat(64), deb: 'c'.repeat(64) },
};
const AVEC_WINDOWS = {
  ...FICHE,
  fichiers: { ...FICHE.fichiers, windows: 'zou-baluchon-0.1.0-x64-setup.exe' },
  tailles: { ...FICHE.tailles, windows: 4200000 },
};
const INDISPONIBLE = 'Téléchargements momentanément indisponibles.';

const juge = creerJuge();
const serveur = await demarrerServeurSite();
const navigateur = await chromium.launch();

// reponse : la fiche (objet), un code d'erreur (nombre), un texte cassé (chaîne) ou 'jamais' (serveur muet).
async function ouvrir({ ua, largeur = 412, hauteur = 915, reponse = FICHE, tactile = true }) {
  const contexte = await navigateur.newContext({
    viewport: { width: largeur, height: hauteur },
    userAgent: ua,
    hasTouch: tactile,
  });
  const page = await contexte.newPage();
  const fautes = [];
  page.on('pageerror', e => fautes.push(e.message));
  page.on('console', m => m.type() === 'error' && !/versions\.json|404/.test(m.text()) && fautes.push(m.text()));
  await page.route(
    u => u.hostname !== 'localhost',
    r => (fautes.push(`requête hors du site : ${r.request().url()}`), r.abort()),
  );
  await page.route(
    u => u.pathname === '/telechargements/versions.json',
    r =>
      reponse === 'jamais'
        ? undefined
        : typeof reponse === 'number'
          ? r.fulfill({ status: reponse, body: 'absent' })
          : r.fulfill({
              contentType: 'application/json',
              body: typeof reponse === 'string' ? reponse : JSON.stringify(reponse),
            }),
  );
  await page.goto(`${serveur.url}/telecharger/`);
  await page.waitForSelector('[data-telechargements] [data-appareil]');
  return { contexte, page, fautes };
}

const texteDe = (page, selecteur) =>
  page
    .locator(selecteur)
    .first()
    .innerText()
    .catch(() => '');

try {
  // Android : carte en avant, bouton, ligne du fichier, version pour anciens appareils discrète, étapes.
  {
    const { contexte, page, fautes } = await ouvrir({ ua: UA.android });
    const carte = page.locator('.appareil-en-avant');
    juge.exige(
      (await texteDe(page, '.appareil-en-avant h2')) === 'Pour votre téléphone ou tablette Android',
      `Android : titre de la carte « ${await texteDe(page, '.appareil-en-avant h2')} »`,
    );
    const bouton = carte.locator('a.bouton-principal[download]');
    juge.exige(
      (await bouton.getAttribute('href')) === '/telechargements/zou-baluchon-0.1.0.apk',
      `Android : bouton vers ${await bouton.getAttribute('href')}`,
    );
    juge.exige(
      await carte.getByText('Fichier APK · 8 Mo · Version 0.1.0 · 3 décembre 2026').isVisible(),
      'Android : ligne du fichier absente',
    );
    const discret = carte.getByRole('link', { name: 'Télécharger la version pour anciens appareils' });
    juge.exige(
      (await discret.getAttribute('href')) === '/telechargements/zou-baluchon-0.1.0-anciens-appareils.apk',
      'Android : lien anciens appareils',
    );
    const [hb, hd] = [(await bouton.boundingBox()).height, (await discret.boundingBox()).height];
    juge.exige(hd < hb, `Android : le lien discret (${hd} px) devrait être moins haut que le bouton (${hb} px)`);
    juge.exige(await carte.getByText('L’installer en quatre étapes').isVisible(), 'Android : étapes absentes');
    const empreintes = page.locator('details.empreintes');
    await empreintes.locator('summary').click();
    juge.exige((await empreintes.innerText()).includes('a'.repeat(64)), 'empreinte de l’APK absente du bas de page');
    juge.exige(fautes.length === 0, `Android : ${fautes.join(' | ')}`);
    await contexte.close();
  }

  // Windows : message d'attente sans fiche, bouton dès qu'elle l'annonce.
  {
    const { contexte, page, fautes } = await ouvrir({ ua: UA.windows, largeur: 1440, hauteur: 900, tactile: false });
    const carte = page.locator('.appareil-en-avant[data-appareil="windows"]');
    juge.exige(
      await carte.getByText('Bientôt disponible pour Windows.').isVisible(),
      'Windows : message d’attente absent',
    );
    juge.exige((await carte.locator('a[download]').count()) === 0, 'Windows : bouton de téléchargement sans fichier');
    juge.exige(fautes.length === 0, `Windows : ${fautes.join(' | ')}`);
    await contexte.close();
    const avec = await ouvrir({ ua: UA.windows, largeur: 1440, hauteur: 900, tactile: false, reponse: AVEC_WINDOWS });
    const href = await avec.page.locator('.appareil-en-avant a.bouton-principal[download]').getAttribute('href');
    juge.exige(href === '/telechargements/zou-baluchon-0.1.0-x64-setup.exe', `Windows : bouton vers ${href}`);
    await avec.contexte.close();
  }

  // Tablette Android en paysage (au doigt) : le lien « anciens appareils » fait 44 px, moins que le bouton.
  {
    const { contexte, page } = await ouvrir({ ua: UA.android, largeur: 1280, hauteur: 800 });
    const carte = page.locator('.appareil-en-avant');
    const hb = (await carte.locator('a.bouton-principal[download]').boundingBox()).height;
    const hd = (await carte.getByRole('link', { name: 'Télécharger la version pour anciens appareils' }).boundingBox())
      .height;
    juge.exige(hd >= 44 && hd < hb, `tablette en paysage : lien anciens appareils de ${hd} px (bouton ${hb} px)`);
    await contexte.close();
  }

  // iPad : rien à installer, le dire, et montrer les autres appareils.
  {
    const { contexte, page } = await ouvrir({ ua: UA.ipad, largeur: 820, hauteur: 1180 });
    const carte = page.locator('.appareil-en-avant');
    juge.exige(
      await carte.getByText('Zou Baluchon n’existe pas pour l’iPhone, l’iPad ni le Mac.').isVisible(),
      'iPad : message absent',
    );
    for (const cle of ['android', 'linux'])
      juge.exige(
        (await page.locator(`.autres-appareils [data-appareil="${cle}"]`).count()) === 1,
        `iPad : ${cle} pas listé dessous`,
      );
    await contexte.close();
  }

  // Fiche absente, cassée ou qui ne vient jamais : jamais de bouton vers un fichier inconnu, ni de page vide.
  for (const reponse of [404, '{ pas du json', 'jamais']) {
    const { contexte, page } = await ouvrir({ ua: UA.android, reponse });
    const quoi = { 404: 'fiche en 404', jamais: 'serveur muet' }[reponse] ?? 'fiche cassée';
    juge.exige(
      await page.locator('.appareil-en-avant').getByText(INDISPONIBLE).isVisible(),
      `${quoi} : message absent`,
    );
    juge.exige((await page.locator('a[download]').count()) === 0, `${quoi} : bouton de téléchargement affiché`);
    juge.exige(await page.getByText('L’installer en quatre étapes').isVisible(), `${quoi} : étapes absentes`);
    await contexte.close();
  }

  // Linux : trois fichiers.
  {
    const { contexte, page } = await ouvrir({ ua: UA.linux, largeur: 1440, hauteur: 900, tactile: false });
    const liens = await page
      .locator('.appareil-en-avant[data-appareil="linux"] a[download]')
      .evaluateAll(as => as.map(a => a.getAttribute('href')));
    juge.exige(
      JSON.stringify(liens) ===
        JSON.stringify([
          '/telechargements/zou-baluchon-0.1.0-amd64.deb',
          '/telechargements/zou-baluchon-0.1.0.x86_64.rpm',
          '/telechargements/zou-baluchon-0.1.0-x86_64.AppImage',
        ]),
      `Linux : ${liens.join(', ')}`,
    );
    await contexte.close();
  }

  // Formats : pas de défilement de côté, commandes de 44 px, captures.
  const dossier = join(CAPTURES, 'site');
  await mkdir(dossier, { recursive: true });
  for (const [largeur, hauteur, ua] of [
    [320, 640, UA.android],
    [412, 915, UA.android],
    [1440, 900, UA.linux],
  ]) {
    const { contexte, page } = await ouvrir({ ua, largeur, hauteur, tactile: largeur < 1000 });
    const mesure = await page.evaluate(() => {
      const visibles = [...document.querySelectorAll('a, button, summary')].filter(
        e => e.getClientRects().length && !e.closest('main p, main li > span'),
      );
      return {
        large: document.documentElement.scrollWidth,
        petits: visibles
          .filter(e => e.getBoundingClientRect().height < 44)
          .map(e => `« ${e.textContent.trim().slice(0, 40)} » (${Math.round(e.getBoundingClientRect().height)} px)`),
      };
    });
    const cassees = await page.evaluate(() =>
      [...document.images].filter(i => !i.complete || i.naturalWidth === 0).map(i => i.getAttribute('src')),
    );
    juge.exige(cassees.length === 0, `${largeur} px : images introuvables : ${cassees.join(', ')}`);
    juge.exige(mesure.large <= largeur, `${largeur} px : la page déborde de côté (${mesure.large} px)`);
    // Sur mobile (au doigt), 44 px pour tout, pied commun compris ; à la souris, le pied garde ses 32 px.
    if (largeur < 1000)
      juge.exige(
        mesure.petits.length === 0,
        `${largeur} px : commandes de moins de 44 px : ${mesure.petits.join(', ')}`,
      );
    await page.screenshot({ path: join(dossier, `site-telecharger-${largeur}.png`), fullPage: true });
    await contexte.close();
  }
} finally {
  await navigateur.close();
  await serveur.fermer();
}
juge.conclure('Site, page Télécharger', 'appareils, fiche absente ou partielle, formats');
