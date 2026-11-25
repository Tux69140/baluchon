// Le Baluchon de l'appli (src/images/baluchon.svg), seule définition du dessin, posé dans chaque page : les
// images marquées data-baluchon et l'icône de l'onglet. Une page HTML ne sait pas viser un fichier hors du
// site ; un module, si.
import baluchon from '../../src/images/baluchon.svg';

for (const image of document.querySelectorAll('img[data-baluchon]')) image.src = baluchon;
const icone = Object.assign(document.createElement('link'), { rel: 'icon', type: 'image/svg+xml', href: baluchon });
document.head.append(icone);
