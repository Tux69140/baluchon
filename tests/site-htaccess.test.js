// Le .htaccess du site (site/public/.htaccess), versé dans le dépôt depuis le serveur o2switch : la CSP
// stricte telle qu'elle est en ligne, et la fiche de version jamais servie périmée (conception de la
// phase 16, page de téléchargement).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const htaccess = readFileSync(new URL('../site/public/.htaccess', import.meta.url), 'utf8');

test(`la CSP du serveur est gardée : tout vient du site, aucun formulaire`, () => {
  assert.match(htaccess, /Content-Security-Policy "default-src 'self';/);
  assert.match(htaccess, /connect-src 'self'/);
  assert.match(htaccess, /form-action 'none'/);
});

test(`la fiche de version est toujours revalidée`, () => {
  assert.match(htaccess, /<FilesMatch "\^versions\\\.json\$">\s*\n\s*Header set Cache-Control "no-cache"/);
});

test(`les paquets AppImage sont servis comme des fichiers à télécharger`, () => {
  assert.match(htaccess, /AddType application\/octet-stream \.AppImage/);
});
