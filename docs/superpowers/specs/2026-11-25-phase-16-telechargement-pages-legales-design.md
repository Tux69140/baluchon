# Phase 16 : page de téléchargement et pages légales du site — conception

> Sources : `docs/PLAN.md` (phase 16), `docs/PRD.md` (changement de nom), étude de la phase 16 avec le
> chef de projet (2026-11-04 au 2026-11-06), puis session « pages web » du 2026-11-25 sur la branche
> `phase-16`, où ce qui suit a été décidé. La version anglaise du site est mise de côté par le chef de
> projet : elle se décidera plus tard (voir « Hors de cette conception »).

## Intention

Le site `https://zoubaluchon.biovibralyon.fr/` n'existe pas encore : l'accueil a une maquette acceptée
(gardée hors dépôt dans `memory/maquette-site-phase-16/`, à reprendre sur la branche), et l'appli
renvoie déjà vers `/` (« Découvrir Zou Baluchon ») et `/telecharger` (« Nouvelles versions »,
`src/ecrans/a-propos.js`). Il manque la page où l'on télécharge l'appli et les pages légales qu'un site
public doit porter.

Visiteur visé (chef de projet, 2026-11-05) : un voyageur heureux de partir, en vacances ou en
déplacement pro, qui cherche une appli de bagages et veut l'installer. Réussite : il trouve tout de
suite le fichier de son appareil, l'installe en suivant les étapes, et lit en clair que ses listes
restent chez lui.

## Objectifs

1. **Page de téléchargement** à `/telecharger` : l'appareil du visiteur reconnu et mis en avant, le bon
   fichier, la version, la date et la taille toujours justes sans retoucher la page.
2. **Page « Notes de version »** : ce qui change d'une version à l'autre.
3. **Trois pages légales** : mentions légales, confidentialité, conditions d'utilisation.

## Non-objectifs

- Pas de guide d'installation en images ni de PDF d'installation (façon Lumosphère) : écarté par le chef
  de projet au profit des étapes en texte.
- Pas de conditions générales de vente : rien n'est vendu.
- Pas de démo web, pas de version iPhone, iPad ou Mac.
- Pas de version anglaise dans cette conception.

## Anti-objectifs

- Rien de chargé chez un tiers (polices, scripts, images, PayPal) : le site est autonome, sous la CSP
  stricte déjà posée sur le serveur.
- Jamais de lien mort ni de bouton vers un fichier absent.
- Jamais « organiser » ou « planifier » un voyage dans les textes : on parle de bagages et de listes
  (marque « Cartable et Baluchon », classe 39).

## Contraintes

- **Même famille que Paré, avec sa propre personnalité** (chef de projet, 2026-11-05) : polices et
  couleurs de Zou Baluchon (`docs/DESIGN.md`), Baluchon mascotte mis en scène (le site est dispensé de
  la règle « mascotte réservée aux écrans vides et aux réussites »). Pied de site commun
  `pied-de-site.js/.css` recopié tel quel de Paré, avec ses couleurs.
- **Pas de rangs d'oignons** : deux sections voisines ne s'alignent jamais (gauche, droite, espace entre
  colonnes).
- **Serveur o2switch** : `.htaccess` de sécurité déjà posé sur `~/zoubaluchon.biovibralyon.fr` (HTTPS
  forcé, CSP « tout du site, aucun formulaire », `.php` refusé). Il est à verser dans le dépôt avec le
  site. o2switch renvoie 429 aux navigateurs automatiques : vérifications en ligne par `curl` du code
  HTTP seulement, le reste sur copie locale.
- **Paquets** (phase 15, `docs/PAQUETS.md`) : `zou-baluchon-V.apk` (64 bits),
  `zou-baluchon-V-anciens-appareils.apk` (32 bits), `-amd64.deb`, `.x86_64.rpm`, `-x86_64.AppImage`,
  `-x64-setup.exe`. Le chef de projet fabriquera le paquet Windows (2026-11-25), pas encore fait.

## Approches envisagées

Pour la page de téléchargement :

1. **Comme Paré** : appareil reconnu, étapes en texte, fichiers et version écrits à la main. Simple, mais
   à retoucher à chaque version.
2. **L'allure de Paré avec le meilleur de Lumosphère, sans images** : la page lit la fiche de version
   (`versions.json`) que la recherche de mises à jour de l'appli lira aussi ; version, date et taille
   affichées ; paquet 32 bits en lien discret ; page « Notes de version ». Étapes en texte.
3. **Comme Lumosphère en entier** : en plus, guide d'installation en images à l'ouverture du
   téléchargement et PDF d'installation par appareil. Le plus rassurant, mais captures à faire sur de
   vrais appareils et à refaire quand Android change ses écrans.

**Choix du chef de projet : 2** (2026-11-25). Une seule fiche à déposer à chaque version, et la page et
l'appli ne peuvent pas se contredire.

Pour les pages légales, une seule approche sensée : partir de celles d'Attablés (appli gratuite, libre,
sans compte, même éditeur), plus proches que celles de Paré (compte, achat, synchronisation). Validé par
le chef de projet le 2026-11-25.

## Page de téléchargement (`/telecharger`)

```
  [Baluchon mascotte]      Télécharger Zou Baluchon
  Gratuit, sans compte, fonctionne sans connexion.

  ┌─ Android ─── bouton + « Fichier APK · 9 Mo · Version 0.2.0 · 3 décembre 2026 »,
  │              lien discret « anciens appareils », étapes en texte,
  │              ▸ si l'installation est bloquée (Play Protect)
  ┌─ Linux ───── .deb · .rpm · AppImage, conseil « quel fichier choisir »
  ┌─ Windows ─── bouton + étapes (« Exécuter quand même »)
  │              tant que le paquet manque : « Bientôt disponible pour Windows. »
  ┌─ iPhone, iPad, Mac ── « Zou Baluchon n'existe pas pour ces appareils. »

  Notes de version · Code source (GitHub) · Empreintes des fichiers
  [pied de site commun]
```

Décidé par le chef de projet :

- **Base : la page de Paré** (`~/Documents/Evacuation/web/telechargements.html`,
  `src/telechargements-donnees.js`, `src/telechargements.js`) : appareil reconnu et mis en avant, une
  carte par appareil, étapes en texte, encadré « Si l'installation est bloquée », conseil Linux. Avec les
  Baluchons mascottes intégrés.
- **Fiche de version lue par la page** (modèle Lumosphère, `src/features/telechargements/` et
  `e2e/telechargements.spec.ts` dans `~/Documents/Lulu/lumosphere`) : le nom du fichier, la version, la
  date de publication et la taille viennent de `/telechargements/versions.json`. Fiche absente ou
  illisible : « Téléchargements momentanément indisponibles. » à la place des boutons, étapes toujours
  lisibles.
- **Paquet des anciens appareils en lien discret** sous le bouton Android, avec sa condition (« Si
  Android refuse d'installer l'application… »).
- **Appareil sans fichier : message franc à la place du bouton**, les autres appareils restant listés
  dessous. iPhone, iPad, Mac : « n'existe pas ». Windows : message d'attente tant que la fiche ne
  l'annonce pas ; le bouton apparaît le jour où le paquet est déposé, sans retoucher la page.
- **Linux et Windows proposés** (le chef de projet ignorait que Linux était prêt ; il fabriquera
  Windows).

Mes choix, acceptés avec la page :

- **Adresse `/telecharger`**, celle que vise déjà l'appli.
- **Code source et empreintes en bas de page**, discrets. Le lien vers le code source répond à la
  licence GPL. Les empreintes (SHA-256 de chaque fichier) permettent de vérifier un téléchargement.

## Page « Notes de version »

Une entrée par version, la plus récente en tête : numéro, date, phrases courtes sur ce que voit
l'utilisateur, appareil précisé quand un changement n'en concerne qu'un (modèle `notesVersion.ts` de
Lumosphère). Textes validés par le chef de projet avant chaque publication. Le lien « Notes de version »
de la page de téléchargement y mène.

## Pages légales

Trois pages, liées depuis le pied de site commun, sur le modèle d'Attablés
(`~/Documents/applis/attables/site/`). Même ton, même plan, date de dernière mise à jour en bas, adresse
e-mail écrite « stephane [at] biovibralyon.fr ».

1. **Mentions légales** : identiques à Paré et Attablés (éditeur et directeur de la publication,
   hébergeur o2switch, propriété intellectuelle, contact).
2. **Confidentialité** :
   - voyages, listes et bibliothèque restent sur l'appareil ; ni compte, ni publicité, ni mesure
     d'audience, ni autorisation sensible ;
   - la sauvegarde est un fichier lisible déposé dans Téléchargements, à garder en lieu sûr ;
   - la recherche de mises à jour ne contacte le site qu'avec l'accord de l'utilisateur ou à l'appui sur
     le bouton ; le site voit alors l'adresse de l'appareil, comme pour toute visite ;
   - « Faire un don » ouvre PayPal, qui applique ses propres règles ; le site ne contient aucun code
     PayPal ;
   - visite du site : aucun cookie, journaux habituels de l'hébergeur ;
   - contact par e-mail, droits, CNIL : repris d'Attablés.
3. **Conditions d'utilisation** :
   - ce que fait Zou Baluchon : des listes de bagages tirées d'une bibliothèque qu'on adapte ;
   - ce qu'il n'est pas : une garantie de ne rien oublier ; on vérifie soi-même son baluchon ;
   - gratuit, sans compte, libre : GPL-3.0-or-later, lien vers le code source ;
   - le don est libre et sans contrepartie ;
   - aucune garantie, comme le prévoit la GPL ; droit français.

**Ordre** : la page Confidentialité se rédige après la construction du don et de la recherche de mises
à jour, pour décrire ce qu'ils font vraiment.

## Laissé au constructeur

- **Emplacement du site dans le dépôt** : proposé `site/` (pages HTML, JavaScript simple, Vite,
  construit dans `dist-site/`), comme Attablés. Il se pose avec l'accueil ; si l'accueil n'est pas
  encore construit, cette partie commence par le squelette commun (en-tête, pied, polices, couleurs).
- **Servir `/telecharger`** : dossier `telecharger/index.html` ou réécriture dans le `.htaccess`.
- **Format exact de `versions.json`** : fixé par la conception de la recherche de mises à jour (même
  phase) ; la page n'en lit que les fichiers, tailles, version, date et empreintes. Proposé : le format
  de Lumosphère (`version`, `publie_le`, `fichiers`, `tailles`), clés `android`, `android32`, `deb`,
  `rpm`, `appimage`, `windows`, plus les empreintes.
- **Source des notes de version** : un fichier de données du site, avec un test qui refuse une version
  de `package.json` sans sa note (comme Lumosphère).
- **Reconnaissance de l'appareil** : reprise de Paré.
- Tests d'écran de chaque page aux formats téléphone, tablette et ordinateur, fiche de version simulée
  (jamais de fichier réellement publié dans les tests).

## Hors de cette conception

- **Version anglaise du site** : mise de côté par le chef de projet le 2026-11-25. Question en attente :
  tout le site en anglais avec un lien « English », langue choisie automatiquement, ou seulement
  l'accueil et le téléchargement. Les liens de l'appli vers les pages anglaises attendront la
  traduction de l'appli (phase 13).
- **Accueil** : maquette acceptée, conception à part.
- **Don et recherche de mises à jour** : décidés pendant l'étude, conception à part.
- **Vérification des développeurs Android** (mondiale en 2027) : pourra changer les étapes
  d'installation hors magasin ; à surveiller.
