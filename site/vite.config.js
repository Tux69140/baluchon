// Le site de Zou Baluchon (https://zoubaluchon.biovibralyon.fr/) : pages HTML, JavaScript simple, construit
// dans dist-site/ (`pnpm site`). Il reprend les jetons et les polices de l'appli (src/styles/), d'où l'accès
// à la racine du dépôt. Chaque page HTML du dossier (hors public/) est une entrée : en ajouter une suffit.
import { readdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const ICI = dirname(fileURLToPath(import.meta.url));
const RACINE = join(ICI, '..');
// Mêmes moteurs anciens que l'appli (vite.config.js) : light-dark() et le reste traduits par Lightning CSS.
const MOTEURS_ANCIENS = { chrome: 116 << 16, safari: 17 << 16 };

function pages(dossier = ICI) {
  return readdirSync(dossier, { withFileTypes: true }).flatMap(entree => {
    const chemin = join(dossier, entree.name);
    if (entree.isDirectory()) return ['public', 'src', 'node_modules'].includes(entree.name) ? [] : pages(chemin);
    return entree.name.endsWith('.html') ? [chemin] : [];
  });
}

export default defineConfig({
  root: ICI,
  publicDir: join(ICI, 'public'),
  clearScreen: false,
  // Plusieurs pages, sans repli sur l'accueil : une adresse absente répond 404, comme sur le serveur.
  appType: 'mpa',
  css: { transformer: 'lightningcss', lightningcss: { targets: MOTEURS_ANCIENS } },
  server: { fs: { allow: [RACINE] } },
  build: {
    outDir: join(RACINE, 'dist-site'),
    emptyOutDir: true,
    target: 'es2022',
    rollupOptions: {
      input: Object.fromEntries(pages().map(p => [relative(ICI, p).replace(/\.html$/, ''), p])),
    },
  },
});
