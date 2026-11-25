// Le texte posé dans une page du site : échappé, et **mot** (le nom d'un bouton ou d'un écran) en gras.
export const echapper = texte =>
  String(texte).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const riche = texte => echapper(texte).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
