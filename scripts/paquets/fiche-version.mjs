// `pnpm fiche-version` : la fiche de version (versions.json) des paquets déposés dans artifacts/, à placer avec
// eux dans le dossier telechargements/ du site. Elle est lue par la page « Télécharger » du site
// (site/src/telechargements/fiche.js). À relancer après chaque fabrication, y compris celle du paquet Windows.
// Un paquet absent est annoncé nul : la page le dit, sans bouton.
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lireVersion, nomPaquet } from './regles.mjs';

// Clé de la fiche → sorte de paquet (regles.mjs).
const SORTES = {
  android: 'android',
  android32: 'android-anciens',
  deb: 'deb',
  rpm: 'rpm',
  appimage: 'appimage',
  windows: 'windows',
};

export async function ficheVersion(dossier, version, date) {
  const fiche = { version, publie_le: date, fichiers: {}, tailles: {}, empreintes: {} };
  for (const [cle, sorte] of Object.entries(SORTES)) {
    const nom = nomPaquet(version, sorte);
    let contenu;
    try {
      contenu = await readFile(join(dossier, nom));
    } catch {
      fiche.fichiers[cle] = null;
      continue;
    }
    fiche.fichiers[cle] = nom;
    fiche.tailles[cle] = contenu.length;
    fiche.empreintes[cle] = createHash('sha256').update(contenu).digest('hex');
  }
  return fiche;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const racine = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
  const version = await lireVersion(racine);
  const fiche = await ficheVersion(join(racine, 'artifacts'), version, new Date().toISOString().slice(0, 10));
  await writeFile(join(racine, 'artifacts', 'versions.json'), `${JSON.stringify(fiche, null, 2)}\n`);
  const presents = Object.entries(fiche.fichiers).filter(([, nom]) => nom);
  console.log(
    `artifacts/versions.json : version ${version}, ${presents.length} paquet(s) sur ${Object.keys(SORTES).length}.`,
  );
  for (const [cle, nom] of Object.entries(fiche.fichiers)) console.log(`  ${cle} : ${nom ?? 'absent'}`);
}
