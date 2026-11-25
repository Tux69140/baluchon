// Le pied de site de Zou Baluchon : son contenu. La présentation commune est dans pied-de-site.js, recopié tel
// quel de Paré (comme pied-de-site.css). Chaque page l'importe ; il compose aussi les adresses e-mail des
// pages légales (la CSP interdit les scripts en ligne).
import { version } from '../../package.json';
import { poserPied } from './pied-de-site.js';
import './baluchon.js';
import './pied-de-site.css';
import './pied-zou-baluchon.css';

const LOGO =
  '<svg viewBox="0 0 120 120" aria-hidden="true" style="fill:none"><path d="M18 104 92 22" stroke="#C99A6B" stroke-width="7" stroke-linecap="round"/><path d="M84 34c14-4 26 6 24 22-2 18-20 30-38 28-16-2-24-14-20-26 3-10 12-14 20-14" fill="#FF7A5C"/><path d="M80 28c-6-10 0-16 6-12 3 2 2 8-2 12 6-4 14-4 14 2s-10 6-16 0" fill="#FF7A5C"/></svg>';

poserPied({
  nom: 'Zou Baluchon',
  logo: LOGO,
  phrase: 'Le départ commence ici.',
  engagement: 'Sans publicité ni mesure d’audience',
  version,
  liens: [
    { texte: 'Comment ça marche', href: '/#marche' },
    { texte: 'Télécharger', href: '/telecharger/' },
    { texte: 'Notes de version', href: '/notes-de-version.html' },
    { texte: 'Soutenir Zou Baluchon', href: '/#soutenir' },
    { texte: 'Code source (GitHub)', href: 'https://github.com/Tux69140/baluchon' },
  ],
  legal: [
    { texte: 'Mentions légales', href: '/mentions-legales.html' },
    { texte: 'Confidentialité', href: '/confidentialite.html' },
    { texte: 'Conditions d’utilisation', href: '/conditions-utilisation.html' },
  ],
});

for (const a of document.querySelectorAll('.email-link')) {
  const { user, domain } = a.dataset;
  if (!user || !domain) continue;
  a.href = `mailto:${user}@${domain}`;
  a.textContent = `${user} [at] ${domain}`;
}
