// Page « Télécharger » : lit la fiche de version, puis montre les appareils. Fiche injoignable ou illisible :
// la page le dit à la place des boutons (lireFiche rend null).
import '../site.css';
import './page.css';
import '../pied-zou-baluchon.js';
import { appareilDuNavigateur } from './appareils.js';
import { lireFiche } from './fiche.js';
import { brancherPageTelechargements } from './page.js';

async function chargerFiche() {
  try {
    const reponse = await fetch('/telechargements/versions.json', { cache: 'no-cache' });
    return reponse.ok ? lireFiche(await reponse.json()) : null;
  } catch {
    return null;
  }
}

brancherPageTelechargements(await chargerFiche(), appareilDuNavigateur(navigator.userAgent, navigator.platform));
