// Les appareils de la page « Télécharger » (conception de la phase 16), repris de la page de Paré
// (~/Documents/Evacuation/web/src/telechargements-donnees.js). Chaque source nomme sa clé dans la fiche de
// version (/telechargements/versions.json) : le fichier, sa taille et sa date viennent de la fiche, jamais d'ici.
// Un appareil sans fichier dit pourquoi : `attente` tant que son paquet n'est pas déposé, `absent` s'il n'en
// aura pas.

export const APPAREILS = {
  android: {
    nom: 'Android',
    statut: 'Téléphone et tablette',
    titre: 'Pour votre téléphone ou tablette Android',
    sources: [
      {
        cle: 'android',
        qui: 'Android 7 ou plus récent',
        format: 'Fichier APK',
        aide: 'à ouvrir depuis le téléphone ou la tablette, puis à installer.',
        libelle: 'Télécharger l’application',
      },
      {
        cle: 'android32',
        discrete: true,
        condition: 'Si Android refuse d’installer l’application, prenez la version pour anciens appareils.',
        libelle: 'Télécharger la version pour anciens appareils',
      },
    ],
    etapesTitre: 'L’installer en quatre étapes',
    etapes: [
      { texte: 'Ouvrez le fichier téléchargé, depuis la notification ou le dossier «\u00a0Téléchargements\u00a0».' },
      {
        texte:
          'Android demande votre accord : touchez **Paramètres**, puis activez **Autoriser à partir de cette source**.',
        note: 'Cet accord ne se donne qu’une fois.',
      },
      { texte: 'Revenez en arrière et touchez **Installer**.' },
      {
        texte: 'Si Play Protect vous avertit, touchez **Plus de détails**, puis **Installer quand même**.',
        note: 'C’est normal : Zou Baluchon ne vient pas du Play Store.',
      },
    ],
    bloque: {
      titre: 'Si l’installation est bloquée',
      intro: 'Play Protect peut refuser une application qu’il n’a jamais vue. Pour passer outre :',
      etapes: [
        { texte: 'Ouvrez le **Play Store** et touchez votre photo de profil, en haut à droite.' },
        { texte: 'Touchez **Play Protect**, puis l’engrenage en haut à droite.' },
        { texte: 'Désactivez **Analyser les applications avec Play Protect**, puis installez Zou Baluchon.' },
        { texte: 'Réactivez ensuite cette option.' },
      ],
    },
  },
  linux: {
    nom: 'Linux',
    statut: '.deb, .rpm, AppImage',
    titre: 'Pour votre ordinateur Linux',
    sources: [
      {
        cle: 'deb',
        qui: 'Debian, Ubuntu, Linux Mint',
        format: 'Fichier .deb',
        aide: 's’ouvre avec l’installateur de logiciels.',
        libelle: 'Télécharger',
      },
      {
        cle: 'rpm',
        qui: 'Fedora, openSUSE',
        format: 'Fichier .rpm',
        aide: 's’ouvre avec l’installateur de logiciels.',
        libelle: 'Télécharger',
      },
      {
        cle: 'appimage',
        qui: 'Toutes les distributions',
        format: 'Fichier AppImage',
        aide: 'sans installation : clic droit sur le fichier, Propriétés, cochez «\u00a0Autoriser l’exécution\u00a0», puis double-cliquez.',
        libelle: 'Télécharger',
      },
    ],
    conseil:
      'Vous ne savez pas lequel choisir ? Le .deb ou le .rpm s’installe d’un double-clic ; l’AppImage fonctionne partout, mais demande une étape de plus.',
  },
  windows: {
    nom: 'Windows',
    statut: 'Windows 10 et 11',
    titre: 'Pour votre ordinateur Windows',
    attente: 'Bientôt disponible pour Windows.',
    sources: [
      {
        cle: 'windows',
        qui: 'Windows 10 et 11',
        format: 'Fichier .exe',
        aide: 'l’installateur ajoute Zou Baluchon au menu Démarrer.',
        libelle: 'Télécharger',
      },
    ],
    etapesTitre: 'L’installer en trois étapes',
    etapes: [
      { texte: 'Ouvrez le fichier téléchargé, depuis la liste des téléchargements de votre navigateur.' },
      {
        texte:
          'Windows affiche «\u00a0Windows a protégé votre ordinateur\u00a0» : cliquez **Informations complémentaires**, puis **Exécuter quand même**.',
        note: 'C’est normal : Zou Baluchon n’a pas de signature Microsoft.',
      },
      { texte: 'Suivez l’installateur jusqu’au bout : Zou Baluchon s’ajoute au menu Démarrer.' },
    ],
    bloque: {
      titre: 'Si le téléchargement est bloqué',
      intro:
        'Votre navigateur peut prévenir que ce fichier est rarement téléchargé. Cliquez sur les trois points à côté du fichier, puis sur **Conserver**.',
      etapes: [],
    },
  },
  apple: {
    nom: 'iPhone, iPad et Mac',
    statut: 'Pas de version',
    titre: 'Pour votre iPhone, iPad ou Mac',
    absent: 'Zou Baluchon n’existe pas pour l’iPhone, l’iPad ni le Mac.',
    sources: [],
  },
};

export const ORDRE = ['android', 'linux', 'windows', 'apple'];

/** L'appareil du visiteur (logique de Paré). Android avant Linux (son navigateur se dit aussi « Linux ») ; un
 *  iPad récent se dit Mac, ce qui revient au même ici : rien pour Apple ; un Chromebook se dit Linux mais
 *  n'installe pas nos paquets. Une tablette Android en mode « site pour ordinateur » se dit Linux : son
 *  processeur ARM la trahit ; à défaut, un écran tactile empêche de la prendre pour un ordinateur Linux. */
export function appareilDuNavigateur(ua = '', plateforme = '', pointsTactiles = 0) {
  if (/Android/i.test(ua)) return 'android';
  if (/iPhone|iPad|iPod|Macintosh/i.test(ua)) return 'apple';
  if (/Windows/i.test(ua)) return 'windows';
  if (/CrOS/i.test(ua)) return 'autre';
  if (/Linux/i.test(ua) || /Linux/i.test(plateforme)) {
    if (/arm|aarch64/i.test(plateforme)) return 'android';
    return pointsTactiles > 0 ? 'autre' : 'linux';
  }
  return 'autre';
}
