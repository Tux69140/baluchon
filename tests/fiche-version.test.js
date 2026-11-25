// La fiche de version (/telechargements/versions.json) fabriquée à partir des paquets de artifacts/
// (scripts/paquets/fiche-version.mjs) : noms de docs/PAQUETS.md, tailles, empreintes SHA-256 ; un paquet
// absent (Windows pas encore fabriqué) est nul ; un paquet d'une autre version est ignoré.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ficheVersion } from '../scripts/paquets/fiche-version.mjs';
import { lireFiche } from '../site/src/telechargements/fiche.js';

const sha256 = texte => createHash('sha256').update(texte).digest('hex');

test(`la fiche annonce les paquets présents de la version, avec taille et empreinte`, async () => {
  const dossier = await mkdtemp(join(tmpdir(), 'fiche-'));
  try {
    await writeFile(join(dossier, 'zou-baluchon-0.1.0.apk'), 'apk');
    await writeFile(join(dossier, 'zou-baluchon-0.1.0-amd64.deb'), 'paquet debian');
    await writeFile(join(dossier, 'zou-baluchon-0.1.0-x86_64.AppImage'), 'appimage');
    await writeFile(join(dossier, 'zou-baluchon-0.0.9.apk'), 'ancienne');
    const fiche = await ficheVersion(dossier, '0.1.0', '2026-12-03');
    assert.equal(fiche.version, '0.1.0');
    assert.equal(fiche.publie_le, '2026-12-03');
    assert.equal(fiche.fichiers.android, 'zou-baluchon-0.1.0.apk');
    assert.equal(fiche.fichiers.deb, 'zou-baluchon-0.1.0-amd64.deb');
    assert.equal(fiche.tailles.deb, 'paquet debian'.length);
    assert.equal(fiche.empreintes.appimage, sha256('appimage'));
    assert.equal(fiche.fichiers.windows, null);
    assert.equal(fiche.fichiers.rpm, null);
    assert.equal(fiche.fichiers.android32, null);
    assert.equal(fiche.tailles.rpm, undefined);
    assert.notEqual(lireFiche(fiche), null);
  } finally {
    await rm(dossier, { recursive: true });
  }
});
