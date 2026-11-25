// La page « Télécharger » à l'écran (structure de Paré, telechargements.js) : l'appareil du visiteur dans la
// carte en avant, les autres repliés dessous, les empreintes en bas de page. Tout texte de la fiche est échappé.
import { APPAREILS, ORDRE } from './appareils.js';
import { dateLisible, tailleLisible } from './fiche.js';
import { echapper, riche } from '../texte.js';

const INDISPONIBLE = 'Téléchargements momentanément indisponibles.';
const href = fichier => `/telechargements/${encodeURIComponent(fichier.nom)}`;

function ligneFichier(source, fichier, fiche) {
  const taille = fichier.taille ? ` · ${tailleLisible(fichier.taille)}` : '';
  return `${source.format}${taille} · Version ${fiche.version} · ${dateLisible(fiche.publieLe)}`;
}

function sources(appareil, fiche, variante) {
  const fichiers = fiche?.fichiers ?? {};
  const principales = appareil.sources.filter(s => !s.discrete);
  if (!fiche) return `<p class="message-appareil">${INDISPONIBLE}</p>`;
  if (!principales.some(s => fichiers[s.cle]))
    return `<p class="message-appareil">${echapper(appareil.attente ?? INDISPONIBLE)}</p>`;
  const lignes = principales
    .filter(s => fichiers[s.cle])
    .map(
      s => `
    <li class="source">
      <div>
        <p class="source-qui">${echapper(s.qui)}</p>
        <p class="source-fichier">${echapper(ligneFichier(s, fichiers[s.cle], fiche))}</p>
        <p class="source-aide">${echapper(s.aide)}</p>
      </div>
      <a class="bouton ${variante}" href="${href(fichiers[s.cle])}" download>${echapper(s.libelle)}</a>
    </li>`,
    )
    .join('');
  const discretes = appareil.sources
    .filter(s => s.discrete && fichiers[s.cle])
    .map(
      s => `<p class="source-discrete">${echapper(s.condition)}
      <a href="${href(fichiers[s.cle])}" download>${echapper(s.libelle)}</a></p>`,
    )
    .join('');
  return `<ul class="sources">${lignes}</ul>${discretes}`;
}

const etapes = liste =>
  `<ol class="etapes-installation">${liste.map(e => `<li><span>${riche(e.texte)}</span>${e.note ? `<span class="etape-note">${riche(e.note)}</span>` : ''}</li>`).join('')}</ol>`;

function contenu(appareil, fiche, variante) {
  if (appareil.absent) return `<p class="message-appareil">${echapper(appareil.absent)}</p>`;
  return [
    sources(appareil, fiche, variante),
    appareil.conseil ? `<p class="appareil-conseil">${echapper(appareil.conseil)}</p>` : '',
    appareil.etapes ? `<h3 class="etapes-titre">${echapper(appareil.etapesTitre)}</h3>${etapes(appareil.etapes)}` : '',
    appareil.bloque
      ? `<details class="bloque"><summary>${echapper(appareil.bloque.titre)}</summary><div><p>${riche(appareil.bloque.intro)}</p>${appareil.bloque.etapes.length ? etapes(appareil.bloque.etapes) : ''}</div></details>`
      : '',
  ].join('');
}

function brancherEmpreintes(fiche) {
  const bloc = document.querySelector('details.empreintes');
  const liste = bloc?.querySelector('[data-empreintes]');
  const avec = Object.values(fiche?.fichiers ?? {}).filter(f => f.empreinte);
  if (!liste || !avec.length) return;
  liste.innerHTML = avec.map(f => `<dt>${echapper(f.nom)}</dt><dd><code>${echapper(f.empreinte)}</code></dd>`).join('');
  bloc.hidden = false;
}

export function brancherPageTelechargements(fiche, courant) {
  const cible = document.querySelector('[data-telechargements]');
  if (!cible) return;
  const enAvant = APPAREILS[courant];
  const carte = enAvant
    ? `<section class="appareil-en-avant" aria-labelledby="appareil-principal" data-appareil="${courant}">
      <h2 id="appareil-principal">${echapper(enAvant.titre)}</h2>
      ${contenu(enAvant, fiche, 'bouton-principal')}
    </section>`
    : '';
  const autres = ORDRE.filter(cle => cle !== courant)
    .map(
      cle => `
    <details data-appareil="${cle}">
      <summary><span class="autre-nom">${echapper(APPAREILS[cle].nom)}</span><span class="autre-statut">${echapper(APPAREILS[cle].statut)}</span></summary>
      <div class="autre-contenu">${contenu(APPAREILS[cle], fiche, 'bouton-secondaire')}</div>
    </details>`,
    )
    .join('');
  cible.innerHTML = `${carte}
    <section class="autres-appareils" aria-labelledby="autres-titre">
      <h2 id="autres-titre">${enAvant ? 'Sur un autre appareil' : 'Choisissez votre appareil'}</h2>
      ${autres}
    </section>`;
  brancherEmpreintes(fiche);
}
