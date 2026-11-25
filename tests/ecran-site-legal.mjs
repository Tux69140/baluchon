// Site, pages légales (conception de la phase 16) : chacune a son titre, le pied commun, un lien vers les autres
// pages légales ; aucun script en ligne (CSP) ; jamais « organiser » ni « planifier » un voyage (marque
// « Cartable et Baluchon ») ; l'adresse e-mail se compose dans la page ; à 320 et 1440 px rien ne déborde ;
// captures. La confidentialité parle du don (PayPal), de la recherche de mises à jour, des sauvegardes dans
// Téléchargements et de la CNIL ; les conditions d'utilisation citent la GPL et le code source.
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { CAPTURES, creerJuge } from './outils/page.mjs';
import { demarrerServeurSite } from './outils/serveur-site.mjs';

const PAGES = [
  { chemin: 'mentions-legales', titre: 'Mentions légales', contient: ['o2switch', 'SIRET'] },
  {
    chemin: 'confidentialite',
    titre: 'Confidentialité',
    contient: ['PayPal', 'mise à jour', 'Téléchargements', 'CNIL', 'aucun cookie'],
  },
  {
    chemin: 'conditions-utilisation',
    titre: 'Conditions d’utilisation',
    contient: ['GPL', 'https://github.com/Tux69140/baluchon', 'garantie', 'don'],
  },
];
const LEGALES = ['/mentions-legales.html', '/confidentialite.html', '/conditions-utilisation.html'];

const juge = creerJuge();
const serveur = await demarrerServeurSite();
const navigateur = await chromium.launch();
const dossier = join(CAPTURES, 'site');
await mkdir(dossier, { recursive: true });

try {
  for (const { chemin, titre, contient } of PAGES) {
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
      await page.goto(`${serveur.url}/${chemin}.html`);
      await page.waitForSelector('.pied-haut');
      const quoi = `${chemin} à ${largeur} px`;
      juge.exige(
        (await page.locator('h1').innerText()) === titre,
        `${quoi} : titre « ${await page.locator('h1').innerText()} »`,
      );
      const html = await page.content();
      const texte = await page.locator('main').innerText();
      for (const mot of contient) juge.exige(html.includes(mot), `${quoi} : « ${mot} » absent`);
      juge.exige(!/organis|planifi/i.test(texte), `${quoi} : parle d’organiser ou de planifier`);
      const liens = await page.locator('main a, .entete a').evaluateAll(as => as.map(a => a.getAttribute('href')));
      for (const autre of LEGALES.filter(l => l !== `/${chemin}.html`))
        juge.exige(liens.includes(autre), `${quoi} : pas de lien vers ${autre}`);
      const mesure = await page.evaluate(() => ({
        large: document.documentElement.scrollWidth,
        enLigne: [...document.scripts].filter(s => !s.src).length,
        email: document.querySelector('.email-link')?.getAttribute('href') ?? '',
        cassees: [...document.images].filter(i => !i.complete || i.naturalWidth === 0).length,
        petits: [...document.querySelectorAll('a, button, summary')]
          .filter(e => e.getClientRects().length && !e.closest('main p, main li > span'))
          .filter(e => e.getBoundingClientRect().height < 44)
          .map(e => e.textContent.trim().slice(0, 40)),
      }));
      juge.exige(mesure.enLigne === 0, `${quoi} : ${mesure.enLigne} script(s) en ligne`);
      juge.exige(mesure.email === 'mailto:stephane@biovibralyon.fr', `${quoi} : adresse e-mail « ${mesure.email} »`);
      // Sur mobile (au doigt), 44 px pour tout lien ou bouton, pied commun compris.
      if (largeur < 1000)
        juge.exige(mesure.petits.length === 0, `${quoi} : moins de 44 px : ${mesure.petits.join(', ')}`);
      juge.exige(mesure.large <= largeur, `${quoi} : la page déborde de côté (${mesure.large} px)`);
      juge.exige(mesure.cassees === 0, `${quoi} : ${mesure.cassees} image(s) introuvable(s)`);
      juge.exige(fautes.length === 0, `${quoi} : ${fautes.join(' | ')}`);
      await page.screenshot({ path: join(dossier, `site-${chemin}-${largeur}.png`), fullPage: true });
      await page.close();
    }
  }
} finally {
  await navigateur.close();
  await serveur.fermer();
}
juge.conclure('Site, pages légales', 'titres, liens, pas de script en ligne, formats');
