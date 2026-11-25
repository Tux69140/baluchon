// Page « Notes de version » : une entrée par version, la plus récente en tête.
import '../site.css';
import './notes.css';
import '../pied-zou-baluchon.js';
import { dateLisible } from '../telechargements/fiche.js';
import { echapper, riche } from '../texte.js';
import { NOTES } from './notes.js';

const note = n =>
  `<li>${riche(n.texte)}${n.appareil ? ` <span class="note-appareil">${echapper(n.appareil)}</span>` : ''}</li>`;

document.querySelector('[data-notes]').innerHTML = NOTES.map(
  v => `<article>
    <h2>Version ${echapper(v.version)}</h2>
    <time datetime="${echapper(v.date)}">${dateLisible(v.date)}</time>
    <ul>${v.notes.map(note).join('')}</ul>
  </article>`,
).join('');
