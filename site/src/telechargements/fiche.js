// La fiche de version (/telechargements/versions.json), commune à la page « Télécharger » et à la recherche de
// mises à jour de l'appli. Format : { version, publie_le: 'AAAA-MM-JJ', fichiers: { clé: nom | null },
// tailles: { clé: octets }, empreintes: { clé: sha256 } }, fabriquée par scripts/paquets/fiche-version.mjs.
// Rien n'est inventé : un fichier nul, sans nom ou au nom suspect (qui sortirait du dossier) est absent.

const NOM_SUR = /^[\w.-]+$/;
const texte = valeur => typeof valeur === 'string' && valeur !== '';
const objet = valeur => valeur !== null && typeof valeur === 'object' && !Array.isArray(valeur);

export function lireFiche(json) {
  if (!objet(json) || !texte(json.version) || !texte(json.publie_le) || !objet(json.fichiers)) return null;
  const tailles = objet(json.tailles) ? json.tailles : {};
  const empreintes = objet(json.empreintes) ? json.empreintes : {};
  const fichiers = {};
  for (const [cle, nom] of Object.entries(json.fichiers)) {
    if (!texte(nom) || !NOM_SUR.test(nom) || nom.startsWith('.')) continue;
    fichiers[cle] = { nom };
    if (Number.isFinite(tailles[cle]) && tailles[cle] > 0) fichiers[cle].taille = tailles[cle];
    if (texte(empreintes[cle])) fichiers[cle].empreinte = empreintes[cle];
  }
  return { version: json.version, publieLe: json.publie_le, fichiers };
}

export const tailleLisible = octets => `${Math.max(1, Math.round(octets / 1e6))} Mo`;

const DATE = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export const dateLisible = iso => DATE.format(new Date(`${iso}T00:00:00Z`));
