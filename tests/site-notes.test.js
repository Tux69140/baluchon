// Notes de version du site (site/src/notes/notes.js) : la version de package.json a sa note avant toute
// publication, les versions vont de la plus récente à la plus ancienne, et aucune note n'est vide.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NOTES } from '../site/src/notes/notes.js';

const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const rang = v => v.split('.').reduce((total, n) => total * 1000 + Number(n), 0);

test(`la version de package.json a sa note de version`, () => {
  assert.ok(
    NOTES.some(n => n.version === version),
    `aucune note pour la version ${version}`,
  );
});

test(`les versions vont de la plus récente à la plus ancienne, chacune datée`, () => {
  for (let i = 1; i < NOTES.length; i += 1) assert.ok(rang(NOTES[i - 1].version) > rang(NOTES[i].version));
  for (const n of NOTES) assert.match(n.date, /^\d{4}-\d{2}-\d{2}$/);
});

test(`aucune note n'est vide`, () => {
  for (const n of NOTES) {
    assert.ok(n.notes.length > 0, `version ${n.version} sans note`);
    for (const note of n.notes) assert.ok(note.texte.trim(), `note vide dans la version ${n.version}`);
  }
});
