// Site : aucun lien mort. Chaque page du site (toute page HTML de site/, hors public/) est ouverte ; chaque lien
// interne qu'elle contient, pied commun compris, doit mener à une page qui existe, et chaque ancre (#…) à un
// élément de la page visée. Le serveur du site ne renvoie jamais l'accueil à la place d'une page absente.
import { readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { chromium } from 'playwright';
import { RACINE, creerJuge } from './outils/page.mjs';
import { demarrerServeurSite } from './outils/serveur-site.mjs';

const SITE = join(RACINE, 'site');
function pages(dossier = SITE) {
  return readdirSync(dossier, { withFileTypes: true }).flatMap(e => {
    if (e.isDirectory()) return ['public', 'src'].includes(e.name) ? [] : pages(join(dossier, e.name));
    return e.name.endsWith('.html')
      ? [`/${relative(SITE, join(dossier, e.name)).replace(/(^|\/)index\.html$/, '$1')}`]
      : [];
  });
}

const juge = creerJuge();
const serveur = await demarrerServeurSite();
const navigateur = await chromium.launch();
const page = await navigateur.newPage();
await page.route(
  u => u.hostname !== 'localhost',
  r => r.abort(),
);
const vus = new Map();
async function existe(chemin) {
  if (!vus.has(chemin)) vus.set(chemin, (await fetch(`${serveur.url}${chemin}`)).status === 200);
  return vus.get(chemin);
}

try {
  const toutes = pages();
  juge.exige(toutes.includes('/') && toutes.includes('/confidentialite.html'), `pages trouvées : ${toutes.join(', ')}`);
  for (const chemin of toutes) {
    await page.goto(`${serveur.url}${chemin}`);
    await page.waitForSelector('.pied-haut');
    const liens = await page.evaluate(() =>
      [...document.querySelectorAll('a[href]')]
        .map(a => new URL(a.getAttribute('href'), location.href))
        .filter(u => u.origin === location.origin)
        .map(u => ({ chemin: u.pathname, ancre: u.hash.slice(1) })),
    );
    for (const lien of liens) {
      if (lien.ancre === '' && lien.chemin === chemin) continue;
      juge.exige(await existe(lien.chemin), `${chemin} : lien mort vers ${lien.chemin}`);
      if (lien.ancre && lien.chemin === chemin)
        juge.exige(
          await page.evaluate(id => document.getElementById(id) !== null, lien.ancre),
          `${chemin} : ancre #${lien.ancre} absente`,
        );
    }
  }
} finally {
  await navigateur.close();
  await serveur.fermer();
}
juge.conclure('Site, liens internes', 'aucun lien mort, ancres présentes');
