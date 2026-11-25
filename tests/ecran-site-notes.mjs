// Site, page « Notes de version » (conception de la phase 16) : titre, première entrée = version de
// package.json avec sa date en français ; à 320 et 1440 px rien ne déborde, les images s'affichent ; captures.
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { CAPTURES, RACINE, creerJuge } from './outils/page.mjs';
import { demarrerServeurSite } from './outils/serveur-site.mjs';

const { version } = JSON.parse(await readFile(join(RACINE, 'package.json'), 'utf8'));
const juge = creerJuge();
const serveur = await demarrerServeurSite();
const navigateur = await chromium.launch();
const dossier = join(CAPTURES, 'site');
await mkdir(dossier, { recursive: true });

try {
  for (const [largeur, hauteur] of [
    [320, 640],
    [1440, 900],
  ]) {
    const page = await navigateur.newPage({ viewport: { width: largeur, height: hauteur } });
    const fautes = [];
    page.on('pageerror', e => fautes.push(e.message));
    await page.route(
      u => u.hostname !== 'localhost',
      r => (fautes.push(`requête hors du site : ${r.request().url()}`), r.abort()),
    );
    await page.goto(`${serveur.url}/notes-de-version.html`);
    await page.waitForSelector('[data-notes] article');
    juge.exige((await page.locator('h1').innerText()) === 'Notes de version', 'titre absent');
    const premiere = page.locator('[data-notes] article').first();
    juge.exige(
      (await premiere.locator('h2').innerText()).includes(`Version ${version}`),
      `${largeur} px : première entrée ≠ ${version}`,
    );
    juge.exige(
      /\d{1,2} \p{L}+ \d{4}/u.test(await premiere.locator('time').innerText()),
      `${largeur} px : date pas en français`,
    );
    const mesure = await page.evaluate(() => ({
      large: document.documentElement.scrollWidth,
      cassees: [...document.images].filter(i => !i.complete || i.naturalWidth === 0).length,
      petits: [...document.querySelectorAll('a, button, summary')]
        .filter(e => e.getClientRects().length && !e.closest('main p, main li > span'))
        .filter(e => e.getBoundingClientRect().height < 44)
        .map(e => e.textContent.trim().slice(0, 40)),
    }));
    // Sur mobile (au doigt), 44 px pour tout lien ou bouton, pied commun compris.
    if (largeur < 1000)
      juge.exige(mesure.petits.length === 0, `${largeur} px : moins de 44 px : ${mesure.petits.join(', ')}`);
    juge.exige(mesure.large <= largeur, `${largeur} px : la page déborde de côté (${mesure.large} px)`);
    juge.exige(mesure.cassees === 0, `${largeur} px : ${mesure.cassees} image(s) introuvable(s)`);
    juge.exige(fautes.length === 0, `${largeur} px : ${fautes.join(' | ')}`);
    await page.screenshot({ path: join(dossier, `site-notes-${largeur}.png`), fullPage: true });
    await page.close();
  }
} finally {
  await navigateur.close();
  await serveur.fermer();
}
juge.conclure('Site, notes de version', 'version courante en tête, formats');
