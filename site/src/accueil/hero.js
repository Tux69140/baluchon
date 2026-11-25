// Le haut de page (maquette acceptée le 2026-11-05) : les pavés de la tablette en sortent, grandissent et
// deviennent des valises ; le Baluchon se pose au sommet. La pile est visible d'office : l'animation part de sa
// place finale, et rien ne bouge si l'appareil demande moins d'animations. « Rejouer l'animation » la relance.
const DOUCEUR = 'cubic-bezier(.22, 1, .36, 1)';
const reduit = matchMedia('(prefers-reduced-motion: reduce)');
// Comme l'en-tête de Paré : la scène suit le pointeur, jamais le doigt.
const permis = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');

function jouer(scene) {
  if (reduit.matches) return;
  for (const a of scene.getAnimations({ subtree: true })) if (!(a instanceof CSSTransition)) a.cancel();
  const valises = [...scene.querySelectorAll('.rang')].reverse().flatMap(rang => [...rang.children]);
  valises.forEach((valise, rang) => {
    const pave = scene.querySelector(`.pave[data-c="${valise.dataset.c}"]`);
    const a = pave.getBoundingClientRect();
    const b = valise.getBoundingClientRect();
    const dx = a.left + a.width / 2 - (b.left + b.width / 2);
    const dy = a.top + a.height / 2 - (b.top + b.height / 2);
    const delai = 350 + rang * 190;
    valise.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) scale(${a.width / b.width}, ${a.height / b.height})`, opacity: 0 },
        { opacity: 1, offset: 0.12 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: 820, delay: delai, easing: DOUCEUR, fill: 'backwards' },
    );
    pave.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.22)' }, { transform: 'scale(1)' }], {
      duration: 360,
      delay: delai - 120,
      easing: 'ease-out',
    });
  });
  const fin = 350 + valises.length * 190 + 500;
  scene.querySelector('.pile-mascotte').animate(
    [
      { transform: 'translateY(-70px)', opacity: 0 },
      { opacity: 1, offset: 0.3 },
      { transform: 'translateY(5px)', offset: 0.75 },
      { transform: 'none', opacity: 1 },
    ],
    { duration: 620, delay: fin, easing: 'ease-out', fill: 'backwards' },
  );
  scene.querySelector('.valise .tampon').animate(
    [
      { transform: 'rotate(-7deg) scale(1.9)', opacity: 0 },
      { transform: 'rotate(-7deg) scale(1)', opacity: 1 },
    ],
    { duration: 300, delay: fin + 520, easing: DOUCEUR, fill: 'backwards' },
  );
}

export function brancherHero(scene) {
  if (!scene) return;
  const hero = scene.closest('.hero');
  const geste = (x, y) => {
    scene.style.setProperty('--geste-x', x);
    scene.style.setProperty('--geste-y', y);
  };
  hero.addEventListener('pointermove', e => {
    if (!permis.matches || e.pointerType !== 'mouse') return;
    const r = scene.getBoundingClientRect();
    const borne = v => Math.max(-1, Math.min(1, v)).toFixed(3);
    geste(
      borne((e.clientX - (r.left + r.width / 2)) / (r.width / 2)),
      borne((e.clientY - (r.top + r.height / 2)) / (r.height / 2)),
    );
  });
  hero.addEventListener('pointerleave', () => geste(0, 0));

  // Les écrans de tablette suivent la largeur de leur cadre sans changer de proportions.
  const suivi = new ResizeObserver(cadres => {
    for (const c of cadres) c.target.style.setProperty('--echelle', c.contentRect.width / 640);
  });
  for (const cadre of document.querySelectorAll('.tablette-vue')) suivi.observe(cadre);

  scene.querySelector('.rejouer').addEventListener('click', () => jouer(scene));
  document.fonts.ready.then(() => jouer(scene));
}
