// Page « Télécharger » : lit la fiche de version, puis montre les appareils. Fiche injoignable, illisible ou
// qui tarde plus de ATTENTE_MS : la page le dit à la place des boutons (lireFiche rend null).
import '../site.css';
import './page.css';
import '../pied-zou-baluchon.js';
import { appareilDuNavigateur } from './appareils.js';
import { lireFiche } from './fiche.js';
import { brancherPageTelechargements } from './page.js';

const ATTENTE_MS = 8000;

async function chargerFiche() {
  try {
    const reponse = await fetch('/telechargements/versions.json', {
      cache: 'no-cache',
      signal: AbortSignal.timeout(ATTENTE_MS),
    });
    return reponse.ok ? lireFiche(await reponse.json()) : null;
  } catch {
    return null;
  }
}

brancherPageTelechargements(
  await chargerFiche(),
  appareilDuNavigateur(navigator.userAgent, navigator.platform, navigator.maxTouchPoints),
);
