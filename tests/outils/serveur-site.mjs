// Le serveur de développement du site (site/vite.config.js), démarré par le test lui-même sur un port libre,
// comme celui de l'appli (serveur.mjs).
import { join } from 'node:path';
import { createServer } from 'vite';
import { RACINE } from './page.mjs';

export async function demarrerServeurSite() {
  const serveur = await createServer({
    configFile: join(RACINE, 'site/vite.config.js'),
    logLevel: 'error',
    server: { port: 0, strictPort: false },
  });
  await serveur.listen();
  const adresse = serveur.httpServer.address();
  return { url: `http://localhost:${adresse.port}`, fermer: () => serveur.close() };
}
