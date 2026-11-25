import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  codeVersionAndroid,
  nomPaquet,
  lireVersion,
  verifierCle,
  fichierSignature,
  verifierAJourAvecGithub,
  outilsAppimage,
  CIBLES_ANDROID,
} from '../scripts/paquets/regles.mjs';

async function avecDossier(travail) {
  const dossier = await mkdtemp(join(tmpdir(), 'baluchon-paquets-'));
  try {
    return await travail(dossier);
  } finally {
    await rm(dossier, { recursive: true, force: true });
  }
}

async function projet(racine, versionNpm, cargo) {
  await mkdir(join(racine, 'src-tauri'), { recursive: true });
  await writeFile(join(racine, 'package.json'), JSON.stringify({ version: versionNpm }));
  await writeFile(join(racine, 'src-tauri', 'Cargo.toml'), cargo);
}

test('le numéro interne du 64 bits dépasse celui du 32 bits de la même version', () => {
  assert.equal(codeVersionAndroid('0.1.0', 'arm64'), 10002);
  assert.equal(codeVersionAndroid('0.1.0', 'arm'), 10001);
  assert.equal(codeVersionAndroid('0.1.1', 'arm'), 10011);
  assert.equal(codeVersionAndroid('1.2.3', 'arm64'), 10020032);
});

test('une version mal formée ou trop grande est refusée', () => {
  for (const v of ['0.1', '0.1.0-beta', 'v0.1.0', ''])
    assert.throws(() => codeVersionAndroid(v, 'arm64'), /0\.1\.0|x\.y\.z/);
  assert.throws(() => codeVersionAndroid('211.0.0', 'arm64'), /2 ?100 ?000 ?000/);
});

test('les noms des paquets', () => {
  assert.equal(nomPaquet('0.1.0', 'android'), 'zou-baluchon-0.1.0.apk');
  assert.equal(nomPaquet('0.1.0', 'android-anciens'), 'zou-baluchon-0.1.0-anciens-appareils.apk');
  assert.equal(nomPaquet('0.1.0', 'deb'), 'zou-baluchon-0.1.0-amd64.deb');
  assert.equal(nomPaquet('0.1.0', 'rpm'), 'zou-baluchon-0.1.0.x86_64.rpm');
  assert.equal(nomPaquet('0.1.0', 'appimage'), 'zou-baluchon-0.1.0-x86_64.AppImage');
  assert.equal(nomPaquet('0.1.0', 'windows'), 'zou-baluchon-0.1.0-x64-setup.exe');
});

test('les cibles Android', () => {
  assert.deepEqual(CIBLES_ANDROID, [
    { cible: 'aarch64', architecture: 'arm64', sorte: 'android' },
    { cible: 'armv7', architecture: 'arm', sorte: 'android-anciens' },
  ]);
});

test('package.json et Cargo.toml portent la même version', async () => {
  assert.match(await lireVersion(process.cwd()), /^\d+\.\d+\.\d+$/);
});

test('lireVersion refuse deux versions différentes', async () => {
  await avecDossier(async racine => {
    await projet(racine, '0.1.1', '[package]\nname = "baluchon"\nversion = "0.1.0"\n');
    await assert.rejects(() => lireVersion(racine), /0\.1\.1[\s\S]*0\.1\.0|0\.1\.0[\s\S]*0\.1\.1/);
  });
});

test('lireVersion refuse un Cargo.lock resté à l’ancienne version', async () => {
  await avecDossier(async racine => {
    await projet(racine, '0.1.1', '[package]\nname = "baluchon"\nversion = "0.1.1"\n');
    await writeFile(
      join(racine, 'src-tauri', 'Cargo.lock'),
      '[[package]]\nname = "autre"\nversion = "9.9.9"\n\n[[package]]\nname = "baluchon"\nversion = "0.1.0"\n',
    );
    await assert.rejects(() => lireVersion(racine), /Cargo\.lock[\s\S]*cargo update -p baluchon/);
    await writeFile(
      join(racine, 'src-tauri', 'Cargo.lock'),
      '[[package]]\nname = "autre"\nversion = "9.9.9"\n\n[[package]]\nname = "baluchon"\nversion = "0.1.1"\n',
    );
    assert.equal(await lireVersion(racine), '0.1.1');
  });
});

test('la fenêtre de l’essai est celle du vrai projet, titre excepté', async () => {
  const lire = async f => JSON.parse(await readFile(join('src-tauri', f), 'utf8')).app.windows;
  const [vrai, essai] = [await lire('tauri.conf.json'), await lire('tauri.essai.conf.json')];
  assert.equal(essai.length, vrai.length);
  essai.forEach((fenetre, i) => assert.deepEqual({ ...fenetre, title: '' }, { ...vrai[i], title: '' }));
});

test('lireVersion lit la section [package], pas les versions des dépendances', async () => {
  await avecDossier(async racine => {
    await projet(
      racine,
      '0.2.0',
      '[dependencies]\ntauri = { version = "2" }\n\n[package]\nname = "baluchon"\nversion = "0.2.0"\n\n[profile.release]\nopt-level = "s"\n',
    );
    assert.equal(await lireVersion(racine), '0.2.0');
  });
});

test('lireVersion refuse une version qui n’est pas x.y.z', async () => {
  await avecDossier(async racine => {
    await projet(racine, '0.1.0-beta', '[package]\nversion = "0.1.0-beta"\n');
    await assert.rejects(() => lireVersion(racine), /x\.y\.z/);
  });
});

test('une clé absente ou incomplète est signalée avant toute fabrication', () => {
  assert.match(verifierCle(null, '/x/cle.properties')[0], /\/x\/cle\.properties/);
  assert.equal(verifierCle('storeFile=/a.jks\nkeyAlias=\n', '/x').length, 1);
  assert.equal(verifierCle('keyAlias=baluchon\n', '/x').length, 1);
  assert.deepEqual(verifierCle('storeFile=/a.jks\nkeyAlias=baluchon\n', '/x'), []);
});

test('le mot de passe ne doit jamais être écrit dans le fichier de clé', () => {
  const fautes = verifierCle('storeFile=/a.jks\nkeyAlias=baluchon\npassword=s3cret\n', '/x/cle.properties');
  assert.equal(fautes.length, 1);
  assert.match(fautes[0], /password/);
  assert.doesNotMatch(fautes[0], /s3cret/);
  assert.equal(verifierCle('storeFile=/a.jks\nkeyAlias=baluchon\npassword=\n', '/x').length, 1);
  for (const ligne of ['password: s3cret', 'password s3cret', '# password=s3cret', '  Password=s3cret'])
    assert.equal(verifierCle(`storeFile=/a.jks\nkeyAlias=baluchon\n${ligne}\n`, '/x').length, 1, ligne);
});

test('le fichier de signature passé à Android porte la clé et le mot de passe tapé', () => {
  const contenu = fichierSignature('storeFile=/a.jks\nkeyAlias=baluchon\n', 'Ab3!x?z@#');
  assert.equal(contenu, 'storeFile=/a.jks\nkeyAlias=baluchon\npassword=Ab3!x?z@#\n');
});

test('un mot de passe illisible par Android est refusé, sans être répété', () => {
  for (const mauvais of ['', 'zzQ\\cd', 'zzQéf', ' zzQdef', 'zzQdef ', 'zzQ\ncd', 'zzQ\tcd', 'zzQ\rcd', 'zzQ\x7f']) {
    assert.throws(
      () => fichierSignature('storeFile=/a.jks\nkeyAlias=baluchon\n', mauvais),
      erreur => /illisible/.test(erreur.message) && !erreur.message.includes('zzQ'),
      JSON.stringify(mauvais),
    );
  }
});

test('un mot de passe ASCII avec espaces intérieurs et signes est accepté', () => {
  for (const bon of ['a', 'a b', '#ab', '!ab', 'a=b:c'])
    assert.match(fichierSignature('storeFile=/a.jks\nkeyAlias=baluchon\n', bon), new RegExp(`password=${bon}\n$`));
});

const fauxGit = reponses => args => {
  const reponse = reponses[args[0]];
  if (reponse instanceof Error) throw reponse;
  return reponse;
};
const GIT_A_JOUR = { 'rev-parse': 'origin/main', fetch: '', 'rev-list': '0' };

test('la fabrication Windows refuse un dépôt en retard ou hors ligne', () => {
  assert.doesNotThrow(() => verifierAJourAvecGithub(fauxGit(GIT_A_JOUR)));
  assert.throws(
    () => verifierAJourAvecGithub(fauxGit({ ...GIT_A_JOUR, 'rev-list': '3' })),
    /3 modifications de retard sur GitHub \(origin\/main\) : lancer « git pull »/,
  );
  assert.throws(() => verifierAJourAvecGithub(fauxGit({ ...GIT_A_JOUR, 'rev-list': '1' })), /1 modification de retard/);
  assert.throws(
    () => verifierAJourAvecGithub(fauxGit({ ...GIT_A_JOUR, fetch: new Error('réseau') })),
    /GitHub ne répond pas \(pas de réseau \?\)/,
  );
  assert.throws(
    () => verifierAJourAvecGithub(fauxGit({ ...GIT_A_JOUR, 'rev-parse': new Error('sans amont') })),
    /ne suit aucune branche de GitHub/,
  );
});

test('outilsAppimage dit quoi faire quand le cache de Tauri est vide', async () => {
  await avecDossier(async cache => {
    await assert.rejects(() => outilsAppimage(cache), /pnpm paquets/);
  });
});

// Changements de nom des 6 et 25 novembre 2026 (Bouclé, puis Zou Baluchon) : trois applis « Baluchon » existaient déjà. L'identifiant reste, pour que les
// appareils installés reçoivent la mise à jour et gardent leurs données.
test('l’appli s’affiche sous le nom Zou Baluchon et garde son identifiant', async () => {
  const racine = new URL('..', import.meta.url);
  const reglages = JSON.parse(await readFile(new URL('src-tauri/tauri.conf.json', racine), 'utf8'));
  assert.equal(reglages.productName, 'Zou Baluchon');
  assert.equal(reglages.app.windows[0].title, 'Zou Baluchon');
  assert.equal(reglages.identifier, 'fr.biovibralyon.baluchon');
});

// Debian et rpm refusent espaces, majuscules et accents dans le nom interne du paquet. Il reste « baluchon », ce qui permet aussi aux
// installations existantes de se mettre à jour ; le menu du bureau affiche Zou Baluchon.
test('sous Linux, le paquet garde un nom interne simple et le menu affiche Zou Baluchon', async () => {
  const racine = new URL('..', import.meta.url);
  const linux = JSON.parse(await readFile(new URL('src-tauri/tauri.linux.conf.json', racine), 'utf8'));
  assert.match(linux.productName, /^[A-Za-z]+$/);
  assert.equal(linux.productName.toLowerCase(), 'baluchon');
  assert.equal(linux.bundle.linux.deb.desktopTemplate, linux.bundle.linux.rpm.desktopTemplate);
  const lanceur = await readFile(new URL(`src-tauri/${linux.bundle.linux.deb.desktopTemplate}`, racine), 'utf8');
  assert.match(lanceur, /^Name=Zou Baluchon$/m);
});

test("l'essai d'ordinateur a son propre identifiant et pnpm bureau l'utilise", async () => {
  const racine = new URL('..', import.meta.url);
  const essai = JSON.parse(await readFile(new URL('src-tauri/tauri.essai.conf.json', racine), 'utf8'));
  assert.equal(essai.identifier, 'fr.biovibralyon.baluchon.essai');
  assert.equal(essai.productName, 'Zou Baluchon essai');
  const paquet = JSON.parse(await readFile(new URL('package.json', racine), 'utf8'));
  assert.equal(paquet.scripts.bureau, 'tauri dev --config src-tauri/tauri.essai.conf.json');
});
