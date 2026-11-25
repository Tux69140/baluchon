// Accueil : les illustrations posées dans leurs places (data-dessin), puis le haut de page animé ; le bouton
// « Installer » nomme l'appareil du visiteur quand il est reconnu.
import '../site.css';
import './accueil.css';
import './accueil-appli.css';
import '../pied-zou-baluchon.js';
import { DESSINS } from './dessins.js';
import { brancherHero } from './hero.js';
import { APPAREILS, appareilDuNavigateur } from '../telechargements/appareils.js';

for (const place of document.querySelectorAll('[data-dessin]')) place.innerHTML = DESSINS[place.dataset.dessin]();

const appareil = APPAREILS[appareilDuNavigateur(navigator.userAgent, navigator.platform, navigator.maxTouchPoints)];
const bouton = document.querySelector('[data-installer]');
if (bouton && appareil?.sources.length && !appareil.attente)
  bouton.firstChild.textContent = `Télécharger pour ${appareil.nom} `;

brancherHero(document.querySelector('.scene'));
