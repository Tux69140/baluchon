// Les notes de version de la page « Notes de version », la plus récente en tête. Seul ce que voit
// l'utilisateur y figure ; mots d'interface entre ** (en gras) ; `appareil` quand un changement n'en concerne
// qu'un. Textes validés par le chef de projet avant chaque publication ; tests/site-notes.test.js refuse une
// version de package.json sans sa note.
export const NOTES = [
  {
    version: '0.1.0',
    date: '2026-11-25',
    notes: [
      {
        texte:
          'Première version publique : des listes de bagages tirées d’une bibliothèque qu’on adapte, sans compte ni connexion.',
      },
    ],
  },
];
