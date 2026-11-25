// Page de téléchargement du site (conception de la phase 16) : l'appareil du visiteur reconnu, et la fiche de
// version (/telechargements/versions.json) lue sans jamais inventer un fichier.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { appareilDuNavigateur } from '../site/src/telechargements/appareils.js';
import { dateLisible, lireFiche, tailleLisible } from '../site/src/telechargements/fiche.js';

const UA = {
  android:
    'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0 Mobile Safari/537.36',
  iphone:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148',
  mac: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15',
  windows:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0 Safari/537.36',
  chromebook:
    'Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0 Safari/537.36',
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
  empreintes: {
    android: 'a'.repeat(64),
    android32: 'b'.repeat(64),
    deb: 'c'.repeat(64),
    rpm: 'd'.repeat(64),
    appimage: 'e'.repeat(64),
  },
};

test(`l'appareil se reconnaît au navigateur ; un iPad récent, qui se dit Mac, se trahit par son écran tactile`, () => {
  assert.equal(appareilDuNavigateur(UA.android, 'Linux armv8l', 5), 'android');
  assert.equal(appareilDuNavigateur(UA.iphone, 'iPhone', 5), 'apple');
  assert.equal(appareilDuNavigateur(UA.mac, 'MacIntel', 5), 'apple');
  assert.equal(appareilDuNavigateur(UA.mac, 'MacIntel', 0), 'apple');
  assert.equal(appareilDuNavigateur(UA.windows, 'Win32', 0), 'windows');
  assert.equal(appareilDuNavigateur(UA.linux, 'Linux x86_64', 0), 'linux');
  assert.equal(appareilDuNavigateur('', 'Linux x86_64', 0), 'linux');
});

test(`une tablette Android en mode « site pour ordinateur », qui se dit Linux, n'est pas prise pour un ordinateur`, () => {
  assert.equal(appareilDuNavigateur(UA.linux, 'Linux armv8l', 5), 'android');
  assert.equal(appareilDuNavigateur(UA.linux, 'Linux aarch64', 0), 'android');
  assert.equal(appareilDuNavigateur(UA.linux, 'Linux x86_64', 5), 'autre');
});

test(`un Chromebook, qui se dit Linux mais n'installe pas nos paquets, n'est mis en avant pour aucun appareil`, () => {
  assert.equal(appareilDuNavigateur(UA.chromebook, 'Linux x86_64', 0), 'autre');
});

test(`une fiche complète donne chaque fichier avec son nom, sa taille et son empreinte`, () => {
  const fiche = lireFiche(FICHE);
  assert.equal(fiche.version, '0.1.0');
  assert.equal(fiche.publieLe, '2026-12-03');
  assert.deepEqual(Object.keys(fiche.fichiers).sort(), ['android', 'android32', 'appimage', 'deb', 'rpm']);
  assert.deepEqual(fiche.fichiers.android, {
    nom: 'zou-baluchon-0.1.0.apk',
    taille: 8296598,
    empreinte: 'a'.repeat(64),
  });
});

test(`un fichier absent de la fiche (Windows pas encore fabriqué) n'apparaît pas, qu'il soit nul ou sans clé`, () => {
  assert.equal(lireFiche(FICHE).fichiers.windows, undefined);
  const sansCle = structuredClone(FICHE);
  delete sansCle.fichiers.windows;
  assert.equal(lireFiche(sansCle).fichiers.windows, undefined);
});

test(`un fichier sans taille ni empreinte garde son nom`, () => {
  const partielle = structuredClone(FICHE);
  delete partielle.tailles.deb;
  delete partielle.empreintes.deb;
  assert.deepEqual(lireFiche(partielle).fichiers.deb, { nom: 'zou-baluchon-0.1.0-amd64.deb' });
});

test(`une fiche illisible ou incomplète ne donne rien`, () => {
  assert.equal(lireFiche({}), null);
  assert.equal(lireFiche('texte'), null);
  assert.equal(lireFiche(null), null);
  assert.equal(lireFiche({ version: '0.1.0', publie_le: '2026-12-03' }), null);
  assert.equal(lireFiche({ ...FICHE, version: 3 }), null);
});

test(`un nom de fichier qui sortirait du dossier des téléchargements est refusé`, () => {
  const piegee = structuredClone(FICHE);
  piegee.fichiers.deb = '../index.html';
  piegee.fichiers.rpm = 'https://ailleurs.example/x.rpm';
  const fiche = lireFiche(piegee);
  assert.equal(fiche.fichiers.deb, undefined);
  assert.equal(fiche.fichiers.rpm, undefined);
});

test(`une taille se lit en Mo arrondis, 1 Mo au moins`, () => {
  assert.equal(tailleLisible(8296598), '8 Mo');
  assert.equal(tailleLisible(100829688), '101 Mo');
  assert.equal(tailleLisible(1000), '1 Mo');
});

test(`une date de publication se lit en français`, () => {
  assert.equal(dateLisible('2026-12-03'), '3 décembre 2026');
  assert.equal(dateLisible('2027-01-01'), '1 janvier 2027');
});
