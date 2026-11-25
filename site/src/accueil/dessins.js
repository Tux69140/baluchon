// Les illustrations de l'accueil (maquette acceptée le 2026-11-05) : le Baluchon et ses humeurs, l'appli dessinée
// dans une tablette ou un téléphone, la pile de valises. Décor seulement (aria-hidden) : tout le texte de la page
// est dans index.html. Le Baluchon est celui de l'appli (src/images/baluchon.svg) ; seuls changent son visage et
// ce qui l'entoure.
import dessinBaluchon from '../../../src/images/baluchon.svg?raw';
import camera from '@phosphor-icons/core/duotone/camera-duotone.svg?raw';
import firstAid from '@phosphor-icons/core/duotone/first-aid-duotone.svg?raw';
import forkKnife from '@phosphor-icons/core/duotone/fork-knife-duotone.svg?raw';
import plug from '@phosphor-icons/core/duotone/plug-duotone.svg?raw';
import tShirt from '@phosphor-icons/core/duotone/t-shirt-duotone.svg?raw';
import tooth from '@phosphor-icons/core/duotone/tooth-duotone.svg?raw';

const ICONES = { camera, 'first-aid': firstAid, 'fork-knife': forkKnife, plug, 't-shirt': tShirt, tooth };
const YEUX = {
  ravis:
    '<path d="M70 63c2-3 5-3 7 0M84 61c2-3 5-3 7 0" fill="none" stroke="#1A263C" stroke-width="2.6" stroke-linecap="round"/>',
  fermes:
    '<path d="M70 62c2 2.4 5 2.4 7 0M84 60c2 2.4 5 2.4 7 0" fill="none" stroke="#1A263C" stroke-width="2.6" stroke-linecap="round"/>',
};
const BOUCHES = {
  rire: '<path d="M75 69c4 7 11 7 14-1z" fill="#1A263C" stroke="#1A263C" stroke-width="2" stroke-linejoin="round"/>',
  dort: '<path d="M79 71c2 1.4 4 1.4 6 0" fill="none" stroke="#1A263C" stroke-width="2.6" stroke-linecap="round"/>',
};
const DECOR = {
  etincelles:
    '<path d="M22 44l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5zM40 18l1.8 4.2 4.2 1.8-4.2 1.8-1.8 4.2-1.8-4.2-4.2-1.8 4.2-1.8z" fill="#FFC93C" stroke="#1A263C" stroke-width="2" stroke-linejoin="round"/>',
  sommeil:
    '<text x="100" y="24" font-family="Baumans" font-size="20" fill="#1A263C">z</text><text x="110" y="12" font-family="Baumans" font-size="14" fill="#1A263C">z</text>',
  coeur:
    '<path d="M30 42c-4-8-16-4-13 6 2 7 13 13 13 13s11-6 13-13c3-10-9-14-13-6z" fill="#F0598A" stroke="#1A263C" stroke-width="3.5" stroke-linejoin="round"/>',
  vitesse:
    '<path d="M6 60h16M2 74h14M10 88h10" fill="none" stroke="#1A263C" stroke-width="3.5" stroke-linecap="round"/>',
};
// Le visage du dessin de l'appli : ses yeux (deux ronds de 2,6) et sa bouche (le sourire).
const YEUX_APPLI = /<circle cx="74" cy="62"[^\n]*\n/;
const BOUCHE_APPLI = /<path d="M76 70[^\n]*\n/;

function baluchon({ yeux, bouche, decor } = {}) {
  let svg = dessinBaluchon.replace('<svg ', '<svg aria-hidden="true" focusable="false" ');
  if (yeux) svg = svg.replace(YEUX_APPLI, `${YEUX[yeux]}\n`);
  if (bouche) svg = svg.replace(BOUCHE_APPLI, `${BOUCHES[bouche]}\n`);
  return decor ? svg.replace('</svg>', `${DECOR[decor]}</svg>`) : svg;
}

const coche =
  '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5 6.5 11.5 12.5 4.5" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ligne = (nom, quantite, fait) =>
  `<li class="objet${fait ? ' fait' : ''}"><span class="case">${fait ? coche : ''}</span><span class="objet-nom">${nom}</span><span class="objet-qte">${quantite}</span></li>`;
const categorie = (nom, couleur, picto, fait, total) =>
  `<div class="categorie"><span class="pave" data-c="${couleur}" style="background:var(--${couleur})">${ICONES[picto]}</span><div class="categorie-texte"><strong>${nom}</strong><span class="jauge"><i style="width:${(fait / total) * 100}%"${fait === total ? ' class="pleine"' : ''}></i></span></div>${fait === total ? '<span class="tampon">Bouclé !</span>' : `<span class="compte">${fait} / ${total}</span>`}</div>`;
const entete = '<p class="voyage-titre">Lisbonne</p><p class="voyage-sous">4 jours · 2 voyageurs</p>';
const sac = (fait, total) =>
  `<div class="sac"><span>Dans le baluchon</span><b>${fait} / ${total}</b><span class="jauge"><i style="width:${(fait / total) * 100}%"></i></span></div>`;
const toutes = () =>
  [
    ['Vêtements', 'corail', 't-shirt', 9],
    ['Toilette', 'lagon', 'tooth', 3],
    ['Alimentation', 'pomme', 'fork-knife', 3],
    ['Santé', 'framboise', 'first-aid', 3],
    ['Électronique', 'ciel', 'plug', 2],
    ['Photo', 'tournesol', 'camera', 2],
  ].map(([nom, couleur, picto, n]) => categorie(nom, couleur, picto, n, n));
const tablette = (classe, contenu) =>
  `<div class="tablette" aria-hidden="true"><div class="tablette-vue"><div class="ecran ${classe}">${contenu}</div></div></div>`;
const puce = (texte, actif) => `<span class="puce${actif ? ' active' : ''}">${texte}</span>`;

export const DESSINS = {
  // Le haut de page : la tablette montre six catégories ; chacune en sort et devient une valise (hero.js).
  scene: () => {
    const [vetements, toilette, alimentation, sante, electronique, photo] = toutes();
    const valise = (couleur, picto, largeur, extra = '') =>
      `<div class="valise" data-c="${couleur}" style="--c:var(--${couleur});flex-basis:${largeur}%">${ICONES[picto]}${extra}</div>`;
    return `${tablette('ecran-hero', `<div class="ecran-hero-tete"><div>${entete}</div>${sac(15, 15)}</div><div class="ecran-hero-liste">${vetements}${toilette}${alimentation}${sante}${electronique}${photo}</div>`)}
      <div class="pile" aria-hidden="true">
        <div class="pile-mascotte">${baluchon()}</div>
        <div class="rang">${valise('framboise', 'first-aid', 42)}</div>
        <div class="rang">${valise('pomme', 'fork-knife', 48)}${valise('tournesol', 'camera', 36)}</div>
        <div class="rang">${valise('ciel', 'plug', 28)}${valise('corail', 't-shirt', 44, '<span class="tampon">Bouclé !</span>')}${valise('lagon', 'tooth', 28)}</div>
      </div>`;
  },
  'tablette-voyage': () =>
    tablette(
      'ecran-assistant',
      `<p class="voyage-titre">Nouveau voyage</p>
      <div class="champs"><div class="champ"><span>Destination</span><b>Lisbonne</b></div><div class="champ"><span>Dates</span><b>12 au 15 mai</b></div><div class="champ"><span>Voyageurs</span><b>2 adultes</b></div></div>
      <p class="champ-titre">Le genre de voyage</p>
      <div class="puces">${puce('Ville', true)}${puce('Week-end', true)}${puce('Randonnée')}${puce('Plage')}${puce('Camping')}${puce('Travail')}${puce('Avion', true)}${puce('Voiture')}</div>
      <p class="champ-titre">Zou Baluchon prépare 6 catégories et 34 objets</p>
      <div class="paves-apercu">${[
        'corail:t-shirt',
        'lagon:tooth',
        'pomme:fork-knife',
        'framboise:first-aid',
        'ciel:plug',
        'tournesol:camera',
      ]
        .map(c => {
          const [couleur, picto] = c.split(':');
          return `<span class="pave" style="background:var(--${couleur})">${ICONES[picto]}</span>`;
        })
        .join('')}<span class="faux-bouton">Préparer la liste</span></div>`,
    ),
  'telephone-liste': () =>
    `<div class="telephone" aria-hidden="true"><div class="ecran">${entete}${sac(12, 15)}
      ${categorie('Vêtements', 'corail', 't-shirt', 9, 9)}${categorie('Toilette', 'lagon', 'tooth', 2, 3)}
      <ul class="objets">${ligne('Dentifrice', 1, false)}${ligne('Brosse à dents', 2, true)}${ligne('Gel douche', 1, true)}</ul>
      ${categorie('Alimentation', 'pomme', 'fork-knife', 1, 3)}${categorie('Santé', 'framboise', 'first-aid', 3, 3)}</div></div>`,
  'tablette-bouclee': () => {
    const [vetements, ...reste] = toutes();
    return tablette(
      'ecran-large',
      `<div>${entete}${sac(15, 15)}${vetements}<div class="reussite">${baluchon({ yeux: 'ravis', bouche: 'rire' })}<strong>Baluchon bouclé !</strong></div></div><div>${reste.join('')}</div>`,
    );
  },
  'chemin-droite': () => chemin('M200 0C200 80 800 40 800 120'),
  'chemin-gauche': () => chemin('M800 0C800 80 200 40 200 120'),
  'baluchon-etincelles': () => baluchon({ decor: 'etincelles' }),
  'baluchon-ravi': () => baluchon({ yeux: 'ravis' }),
  'baluchon-file': () => baluchon({ yeux: 'ravis', bouche: 'rire', decor: 'vitesse' }),
  'baluchon-dort': () => baluchon({ yeux: 'fermes', bouche: 'dort', decor: 'sommeil' }),
  'baluchon-coeur': () => baluchon({ yeux: 'ravis', decor: 'coeur' }),
  'baluchon-marque': () => baluchon(),
};

function chemin(trace) {
  return `<svg class="chemin" viewBox="0 0 1000 120" preserveAspectRatio="none" aria-hidden="true"><path d="${trace}" fill="none" stroke="#817D71" stroke-width="3" stroke-dasharray="2 12" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`;
}
