# Phase 16 : page de téléchargement et pages légales — plan de construction

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for
> tracking.

**But :** poser le site de Zou Baluchon dans le dépôt avec sa page `/telecharger`, sa page « Notes de version »
et ses trois pages légales.

**Architecture :** un dossier `site/` à part de l'appli (pages HTML, JavaScript simple, Vite, construit dans
`dist-site/`), qui reprend les jetons et polices de l'appli (`src/styles/jetons.css`, `src/styles/polices.css`)
et le pied de site commun de Paré. La page de téléchargement lit `/telechargements/versions.json`, produit par
un script à partir de `artifacts/`. Les données (appareils, fiche, notes) sont des modules purs testés par
`node --test` ; chaque page a son test d'écran Playwright, servi par un serveur Vite du site.

**Outils :** Vite 6, Playwright 1.62, `node:test`, pnpm.

**Conception :** `docs/superpowers/specs/2026-11-25-phase-16-telechargement-pages-legales-design.md` (à lire
avant tout).

## Contraintes générales

- Tout vient du site : aucune police, image, script ni code PayPal chargé ailleurs ; CSP du serveur inchangée
  (`default-src 'self' … connect-src 'self'`).
- Textes en français. Jamais « organiser » ni « planifier » un voyage : on parle de bagages et de listes.
- Adresse de la page de téléchargement : `/telecharger` (déjà visée par `src/ecrans/a-propos.js`).
- Noms des paquets (`docs/PAQUETS.md`) : `zou-baluchon-V.apk`, `zou-baluchon-V-anciens-appareils.apk`,
  `zou-baluchon-V-amd64.deb`, `zou-baluchon-V.x86_64.rpm`, `zou-baluchon-V-x86_64.AppImage`,
  `zou-baluchon-V-x64-setup.exe`.
- Code source : `https://github.com/Tux69140/baluchon`. Contact : « stephane [at] biovibralyon.fr ».
- Le site reste en clair (`color-scheme: light`), comme la maquette acceptée de l'accueil (mon choix).
- AGENTS.md : TDD, fichiers de 500 lignes au plus, une seule définition par règle, `pnpm verif` vert avant
  chaque commit (commit local sur `phase-16`, jamais de push), capture vérifiée après toute modification
  visible.
- Rien n'est mis en ligne par ce plan : la publication du site attend l'accueil et l'accord du chef de projet.

## Points de vigilance

1. **Fiche périmée** : après une nouvelle version, un navigateur qui garde l'ancien `versions.json` proposerait
   l'ancien fichier. → `.htaccess` : `versions.json` en `no-cache` (tâche 1).
2. **Fiche partielle** : Windows absent (`null` ou clé manquante), une taille ou une empreinte manquante. → Windows
   affiche son message d'attente sans bouton ; un fichier sans taille garde son bouton, sans taille (tâche 2).
3. **Fiche injoignable** (hors ligne, 404, JSON cassé) : jamais de bouton vers un fichier inconnu. → message
   « Téléchargements momentanément indisponibles. », étapes lisibles (tâche 3).
4. **Appareil mal reconnu** : un iPad récent se dit Mac, un Chromebook se dit Linux. → iPad = iPhone et iPad
   (message), Chromebook = aucun appareil mis en avant (tâche 2).
5. **Téléphone étroit (320 px)** : rien ne déborde de côté, chaque lien ou bouton fait au moins 44 px de haut
   (tâches 3 à 5).

---

### Tâche 1 : squelette du site

**Fichiers :**
- Créer : `site/vite.config.js`, `site/public/.htaccess`, `site/src/site.css`, `site/src/pied-de-site.js`,
  `site/src/pied-de-site.css`, `site/src/pied-zou-baluchon.js`, `site/src/pied-zou-baluchon.css`,
  `tests/outils/serveur-site.mjs`, `tests/site-htaccess.test.js`
- Modifier : `package.json` (scripts), `eslint.config.js`, `.gitignore` (`dist-site/`),
  `scripts/controles/taille-fichiers.mjs` et `scripts/controles/exports-inutilises.mjs` (ajouter `site`)

**Interfaces :**
- Produit : `demarrerServeurSite(): Promise<{ url: string, fermer: () => Promise<void> }>` dans
  `tests/outils/serveur-site.mjs` (même forme que `demarrerServeur`, `configFile: site/vite.config.js`) ;
  `site/src/site.css` (socle commun : jetons et polices de l'appli importés, en-tête, titres, liens, boutons
  `.bouton` et `.bouton-principal` de 44 px au moins) ; `poserPiedZouBaluchon()` appelé par chaque page via
  `site/src/pied-zou-baluchon.js`.
- Scripts : `pnpm site` (`vite build --config site/vite.config.js`), `pnpm site:dev`
  (`vite --config site/vite.config.js`).

- [ ] **Étape 1 : test qui échoue**, `tests/site-htaccess.test.js` : lit `site/public/.htaccess` et vérifie
  qu'il contient la CSP du serveur mot pour mot (`connect-src 'self'`, `form-action 'none'`), une règle
  `<FilesMatch "^versions\.json$">` avec `Cache-Control "no-cache"`, et le type `.AppImage`.
- [ ] **Étape 2 :** `node --test tests/site-htaccess.test.js` → ÉCHEC (fichier absent).
- [ ] **Étape 3 : `.htaccess`** recopié du serveur (`ssh o2switch 'cat ~/zoubaluchon.biovibralyon.fr/.htaccess'`,
  lecture seule), plus la règle `versions.json` en `no-cache`. Rien n'est envoyé au serveur.
- [ ] **Étape 4 :** le test passe.
- [ ] **Étape 5 : squelette.** `site/vite.config.js` : `root: site/`, `publicDir: site/public`, `outDir:
  ../dist-site`, `server.fs.allow` sur la racine du dépôt (pour `src/styles` et `src/polices`), entrées
  multipages ajoutées par les tâches suivantes. `pied-de-site.js/.css` copiés **tels quels** de
  `~/Documents/Evacuation/web/src/`. `pied-zou-baluchon.js` reprend le contenu de la maquette
  (`~/.claude/projects/-home-stef-Documents-Baluchon/memory/maquette-site-phase-16/pied-baluchon.js`) avec le
  nom « Zou Baluchon », la version lue dans `package.json` et les liens : Télécharger `/telecharger`, Notes de
  version `/notes-de-version.html`, Code source (GitHub), légaux : Mentions légales, Confidentialité,
  Conditions d'utilisation (`/<nom>.html`). Couleurs du pied dans `pied-zou-baluchon.css`.
- [ ] **Étape 6 :** `pnpm site` construit sans erreur ; `pnpm verif` vert.
- [ ] **Étape 7 : commit** `feat(site): squelette du site, pied commun et .htaccess du serveur`.

### Tâche 2 : appareils et fiche de version (données)

**Fichiers :**
- Créer : `site/src/telechargements/appareils.js`, `site/src/telechargements/fiche.js`,
  `tests/site-telechargements.test.js`

**Interfaces :**
- Produit, dans `appareils.js` :
  - `appareilDuNavigateur(ua: string, plateforme: string, pointsTactiles: number): 'android'|'linux'|'windows'|'apple'|'autre'`
    (logique de Paré, `iphone` et `mac` réunis en `apple`) ;
  - `ORDRE = ['android', 'linux', 'windows', 'apple']` ;
  - `APPAREILS` : pour chacun `{ nom, titre, sources: [{ cle, qui, format, aide, libelle }], etapesTitre?,
    etapes?, bloque?, conseil?, attente?, absent? }`, textes repris de `telechargements-donnees.js` de Paré
    (« Paré » → « Zou Baluchon »). `cle` est la clé de la fiche (`android`, `android32`, `deb`, `rpm`,
    `appimage`, `windows`). Android : la source `android32` porte `discrete: true` et la condition « Si Android
    refuse d'installer l'application, prenez la version pour anciens appareils. ». Windows : `attente:
    'Bientôt disponible pour Windows.'`. Apple : `absent: 'Zou Baluchon n'existe pas pour l'iPhone, l'iPad
    ni le Mac.'`, aucune source.
- Produit, dans `fiche.js` :
  - `lireFiche(json: unknown): Fiche | null` avec `Fiche = { version: string, publieLe: string, fichiers:
    Record<cle, { nom: string, taille?: number, empreinte?: string }> }` ; `null` si `version`, `publie_le` ou
    `fichiers` manquent ; un fichier `null` ou sans nom est absent de `fichiers` ;
  - `tailleLisible(octets: number): string` → `'8 Mo'` (arrondi au Mo de 10⁶ octets, `'1 Mo'` au moins) ;
  - `dateLisible(iso: string): string` → `'3 décembre 2026'`.
- Format de `versions.json` (le même que lira la recherche de mises à jour) :
  `{ "version": "0.1.0", "publie_le": "2026-12-03", "fichiers": { "android": "zou-baluchon-0.1.0.apk", … ,
  "windows": null }, "tailles": { "android": 8296598, … }, "empreintes": { "android": "<sha256 hex>", … } }`.

- [ ] **Étape 1 : tests qui échouent**, `tests/site-telechargements.test.js` :
  - `appareilDuNavigateur` : UA Android 14 → `android` ; iPhone → `apple` ; `Macintosh` avec 5 points tactiles
    → `apple` ; `Macintosh` sans tactile → `apple` ; Windows NT 10 → `windows` ; `CrOS` → `autre` ; X11 Linux
    → `linux` ; UA vide et plateforme `Linux x86_64` → `linux`.
  - `lireFiche` : fiche complète → 5 fichiers avec taille et empreinte ; `windows: null` → pas de clé
    `windows` ; taille manquante pour `deb` → `deb` sans `taille` ; `{}` → `null` ; `'texte'` → `null`.
  - `tailleLisible(8296598) === '8 Mo'`, `tailleLisible(100829688) === '101 Mo'`, `tailleLisible(1000) === '1 Mo'`
    (Mo de 1 000 000 octets, comme Lumosphère).
  - `dateLisible('2026-12-03') === '3 décembre 2026'`.
- [ ] **Étape 2 :** `node --test tests/site-telechargements.test.js` → ÉCHEC.
- [ ] **Étape 3 : écrire `appareils.js` et `fiche.js`** (dates en français avec `Intl.DateTimeFormat('fr-FR',
  { timeZone: 'UTC' })`).
- [ ] **Étape 4 :** les tests passent ; `pnpm verif` vert.
- [ ] **Étape 5 : commit** `feat(site): appareils reconnus et fiche de version`.

### Tâche 3 : page `/telecharger`

**Fichiers :**
- Créer : `site/telecharger/index.html`, `site/src/telechargements/page.js`,
  `site/src/telechargements/page.css`, `tests/ecran-site-telecharger.mjs`
- Modifier : `site/vite.config.js` (entrée `telecharger/index`)

**Interfaces :**
- Consomme : `APPAREILS`, `ORDRE`, `appareilDuNavigateur` (tâche 2) ; `lireFiche`, `tailleLisible`,
  `dateLisible` (tâche 2) ; `demarrerServeurSite` (tâche 1).
- Produit : `brancherPageTelechargements(fiche: Fiche | null, appareil: string): void` qui remplit
  `[data-telechargements]` ; l'entrée de la page lit `/telechargements/versions.json` (`fetch`, `cache:
  'no-cache'`), puis appelle `brancherPageTelechargements`.

Rendu (croquis de la conception) : en-tête avec le Baluchon (`src/images/baluchon.svg`), titre « Télécharger
Zou Baluchon », phrase « Gratuit, sans compte, fonctionne sans connexion. » ; carte de l'appareil reconnu en
avant, les autres dessous en `<details>` (structure de Paré) ; bouton `<a download href="/telechargements/<nom>">`
avec la ligne « Fichier APK · 8 Mo · Version 0.1.0 · 3 décembre 2026 » ; source discrète en simple lien sous le
bouton, avec sa condition ; Windows sans fichier : son `attente` à la place du bouton ; Apple : son `absent` ;
fiche `null` : « Téléchargements momentanément indisponibles. » à la place de chaque bouton, étapes gardées. En
bas : « Notes de version » (`/notes-de-version.html`), « Code source (GitHub) », et un `<details>`
« Empreintes des fichiers » listant `nom` et empreinte SHA-256 des fichiers de la fiche. Baluchons mascottes
placés au choix du constructeur, sans rangs d'oignons (deux blocs voisins jamais alignés).

- [ ] **Étape 1 : test d'écran qui échoue**, `tests/ecran-site-telecharger.mjs` (outils de
  `tests/outils/page.mjs` : `creerJuge`, `FORMATS`, `CAPTURES`), `versions.json` toujours simulé par
  `page.route` (jamais de fichier réel) :
  - UA Android, 412 × 915 : la carte en avant s'intitule « Pour votre téléphone ou tablette Android » ; son
    bouton vise `/telechargements/zou-baluchon-0.1.0.apk` ; « Fichier APK · 8 Mo · Version 0.1.0 · 3 décembre
    2026 » visible ; lien « anciens appareils » visant `…-anciens-appareils.apk`, moins haut que le bouton.
  - UA Windows, fiche sans Windows : « Bientôt disponible pour Windows. » visible, aucun `a[download]` dans la
    carte Windows ; même UA, fiche avec `windows` : le bouton vise `zou-baluchon-0.1.0-x64-setup.exe`.
  - UA iPad (Macintosh + tactile) : message « n'existe pas » en avant, Android et Linux listés dessous.
  - Fiche en 404, puis JSON cassé : « Téléchargements momentanément indisponibles. » visible, `a[download]`
    compte 0, titre « L'installer en quatre étapes » visible.
  - UA Linux : carte Linux en avant, trois boutons `.deb`, `.rpm`, AppImage.
  - À 320, 412 et 1440 px de large : `scrollWidth` ≤ largeur ; chaque `a` et `button` visible fait au moins
    44 px de haut, sauf les liens dans un texte courant ; captures `site-telecharger-<format>.png`.
- [ ] **Étape 2 :** `node tests/ecran-site-telecharger.mjs` → ÉCHEC.
- [ ] **Étape 3 : écrire la page** (`echapper` et `riche` de Paré pour le texte ; aucun `innerHTML` d'une
  donnée non échappée de la fiche).
- [ ] **Étape 4 :** le test passe ; regarder les captures (Android 412, ordinateur 1440) et corriger ce qui
  déborde ou se chevauche.
- [ ] **Étape 5 :** `pnpm verif` vert. **Commit** `feat(site): page de téléchargement`.

### Tâche 4 : fiche de version fabriquée depuis `artifacts/`

**Fichiers :**
- Créer : `scripts/paquets/fiche-version.mjs`, `tests/fiche-version.test.js`
- Modifier : `package.json` (`"fiche-version": "node scripts/paquets/fiche-version.mjs"`), `docs/PAQUETS.md`
  (une section « Fiche de version » : quand la lancer, où elle écrit)

**Interfaces :**
- Produit : `ficheVersion(dossier: string, version: string, date: string): Promise<object>` qui rend
  l'objet `versions.json` (format de la tâche 2) à partir des fichiers de `dossier` nommés selon `docs/PAQUETS.md`
  pour `version` ; fichier absent → `null` dans `fichiers` et pas de taille ni d'empreinte. Lancé seul, le
  script écrit `artifacts/versions.json` avec la version de `package.json` et la date du jour.

- [ ] **Étape 1 : test qui échoue** : dossier temporaire avec trois faux paquets 0.1.0 (`.apk`, `.deb`,
  `-x86_64.AppImage`, contenus connus) → `fichiers.android === 'zou-baluchon-0.1.0.apk'`, `tailles.deb`
  égale la taille écrite, `empreintes.appimage` égale le SHA-256 du contenu, `fichiers.windows === null`,
  `fichiers.rpm === null` ; un paquet d'une autre version (`zou-baluchon-0.0.9.apk`) est ignoré ; le résultat
  passe `lireFiche` (tâche 2) sans être `null`.
- [ ] **Étape 2 :** `node --test tests/fiche-version.test.js` → ÉCHEC.
- [ ] **Étape 3 : écrire le script** (`node:crypto` `createHash('sha256')`).
- [ ] **Étape 4 :** le test passe ; `pnpm verif` vert. **Commit** `feat(paquets): fiche de version des paquets`.

### Tâche 5 : page « Notes de version »

**Fichiers :**
- Créer : `site/notes-de-version.html`, `site/src/notes/notes.js` (données), `site/src/notes/page.js`,
  `tests/site-notes.test.js`, `tests/ecran-site-notes.mjs`
- Modifier : `site/vite.config.js` (entrée `notes-de-version`)

**Interfaces :**
- Produit : `NOTES: Array<{ version: string, date: string, notes: Array<{ texte: string, appareil?: 'Android'|'Linux'|'Windows' }> }>`,
  la plus récente en tête ; `**mot**` rendu en gras.

- [ ] **Étape 1 : tests qui échouent** : `tests/site-notes.test.js` : la version de `package.json` a une
  entrée ; les versions sont en ordre décroissant ; aucune note vide. `tests/ecran-site-notes.mjs` : titre
  « Notes de version », première entrée = version de `package.json` avec sa date en français ; 320 et 1440 px
  sans débordement ; captures.
- [ ] **Étape 2 :** les deux échouent.
- [ ] **Étape 3 : texte de la première note demandé au chef de projet** (proposition : « Première version
  publique : listes de bagages tirées d'une bibliothèque qu'on adapte, sans compte ni connexion. »). Ne pas
  l'écrire sans son accord.
- [ ] **Étape 4 : écrire les données et la page.**
- [ ] **Étape 5 :** les tests passent ; `pnpm verif` vert. **Commit** `feat(site): notes de version`.

### Tâche 6 : mentions légales et conditions d'utilisation

**Fichiers :**
- Créer : `site/mentions-legales.html`, `site/conditions-utilisation.html`, `site/src/legal.css`,
  `tests/ecran-site-legal.mjs`
- Modifier : `site/vite.config.js` (deux entrées)

Textes : mentions légales recopiées d'Attablés (`~/Documents/applis/attables/site/mentions-legales.html`),
« Attablés » → « Zou Baluchon ». Conditions d'utilisation sur le plan d'Attablés, contenu de la conception
(ce que fait Zou Baluchon, ce qu'il n'est pas, gratuit sans compte et libre avec le lien du code source, don
libre et sans contrepartie, aucune garantie, droit français, contact), date du jour en bas. Adresse e-mail
composée au clic comme chez Attablés (`.email-link`, `data-user`, `data-domain`), script dans un fichier (CSP
`script-src 'self'`, pas de script en ligne).

- [ ] **Étape 1 : test d'écran qui échoue** : chaque page a son `h1` (« Mentions légales », « Conditions
  d'utilisation »), le pied commun, un lien vers les deux autres pages légales ; la page des conditions
  contient « GPL » et le lien `https://github.com/Tux69140/baluchon` ; aucune page ne contient « organis » ni
  « planifi » ; aucun `<script>` en ligne ; 320 et 1440 px sans débordement ; captures.
- [ ] **Étape 2 :** `node tests/ecran-site-legal.mjs` → ÉCHEC.
- [ ] **Étape 3 : écrire les deux pages.**
- [ ] **Étape 4 :** le test passe ; `pnpm verif` vert. **Commit** `feat(site): mentions légales et conditions
  d'utilisation`.

### Tâche 7 : confidentialité

**Préalable :** le don et la recherche de mises à jour sont construits (conceptions à part). Sinon, s'arrêter
et le dire au chef de projet : cette page décrit ce qu'ils font vraiment.

**Fichiers :**
- Créer : `site/confidentialite.html`
- Modifier : `site/vite.config.js`, `tests/ecran-site-legal.mjs` (troisième page)

Texte sur le plan de `~/Documents/applis/attables/site/confidentialite.html`, contenu de la conception
(données sur l'appareil, sauvegarde en fichier lisible dans Téléchargements, recherche de mises à jour sur
accord avec ce que le site voit, don par PayPal, visite sans cookie, contact, droits, CNIL), relu contre le code
réel du don et de la recherche de mises à jour.

- [ ] **Étape 1 : test qui échoue** : la page a son `h1` « Confidentialité », mentionne « PayPal », « mise à
  jour », « Téléchargements », « CNIL » ; mêmes règles que les autres pages légales.
- [ ] **Étape 2 :** ÉCHEC. **Étape 3 :** écrire la page. **Étape 4 :** le test passe ; `pnpm verif` vert.
- [ ] **Étape 5 : commit** `feat(site): page de confidentialité`.
