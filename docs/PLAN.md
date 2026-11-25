# Plan : Zou Baluchon

> PRD source : `docs/PRD.md` (validé le 2026-10-06) ; design : `docs/DESIGN.md`.

## Décisions architecturales

Décisions durables qui s'appliquent à toutes les phases :

- **Pile** : Tauri 2 + JavaScript simple + Vite + SQLite, sur le modèle de Paré (`~/Documents/Evacuation/App_V2/appli`). Aucun service en ligne, aucun traceur.
- **Couches** : le **modèle** est pur et regroupe le calcul des quantités, l'inclusion par étiquettes, la génération d'un voyage, la validation, les dates et le format de sauvegarde. Il se teste sans navigateur. La **couche de stockage** est la seule à parler à SQLite et à Tauri ; elle a aussi une variante navigateur pour les tests d'écran. Les **écrans** ne connaissent que le modèle et le stockage.
- **Écrans (adresses internes, une seule page)** :
  - `#/voyages` : accueil ; liste des voyages, ou écran vide du premier lancement.
  - `#/nouveau-voyage` : assistant en étapes (Informations → un groupe d'étiquettes par étape → Aperçu). « Refaire ce voyage » ouvre le même assistant, prérempli.
  - `#/voyage/:id` : liste du voyage.
  - `#/voyage/:id/courses` : écran Courses.
  - `#/bibliotheque` : catégories et objets modèles.
  - `#/etiquettes` : groupes d'étiquettes et leurs étiquettes.
  - `#/reglages` : thème, sauvegarde et restauration.
- **Schéma** (identifiants UUID en texte, `modifie_le` sur chaque ligne, en prévision de la synchronisation future) :
  - Bibliothèque :
    - `groupe_etiquettes` (nom, ordre) ;
    - `etiquette` (groupe, nom, ordre) ;
    - `categorie_modele` (nom, icône, couleur, ordre, toujours_incluse) et ses étiquettes ;
    - `objet_modele` (catégorie, nom, règle de quantité `fixe | par_jour | par_nuit`, valeur, plafond par personne facultatif, par_personne, consommable, toujours_inclus, note) et ses étiquettes.
  - Voyages, **copies indépendantes** de la bibliothèque, qui gardent seulement l'identifiant du modèle d'origine (facultatif, sans contrainte) :
    - `voyage` (nom, destination, départ, retour, femmes, hommes, enfants — trois nombres à la place de « voyageurs » depuis la phase 13) ;
    - `etiquette_du_voyage` (identifiant d'origine, nom copié) ;
    - `categorie_du_voyage` (nom, icône, couleur, ordre copiés) ;
    - `objet_du_voyage` (nom, règle copiée, quantité, quantité_manuelle, dans_le_sac — nombre de pièces dans le sac, de 0 à la quantité, ou au-delà tant que des pièces de trop attendent leur sortie (décision du chef de projet, 2026-10-29) ; l'objet est coché quand il atteint la quantité sans la dépasser —, à_acheter, achetés — nombre de pièces achetées, de 0 à la quantité (décision du chef de projet, 2026-10-29) —, note copiée).
  - Méta : version du schéma, langue de la bibliothèque de départ, bibliothèque de départ installée.
  - Le thème, le filtre « Reste à emballer » de chaque voyage et la date de la dernière sauvegarde sont des réglages de l'appareil, hors base et hors sauvegarde.
- **Modèles clés** : Bibliothèque, GroupeEtiquettes, Etiquette, CategorieModele, ObjetModele, Voyage, CategorieDuVoyage, ObjetDuVoyage, Sauvegarde.
- **Dates** : dates de calendrier locales sans heure (`AAAA-MM-JJ`). Jours = dates du départ au retour inclus ; nuits = jours − 1.
- **Sauvegarde** :
  - Un fichier JSON versionné (`format: "baluchon-sauvegarde"`, `version`), qui contient la bibliothèque et tous les voyages. Nom : `baluchon-AAAA-MM-JJ-HHhMM.json`, déposé dans Téléchargements.
  - La restauration valide tout le fichier avant de toucher la base ; une version plus ancienne du format est acceptée, une version future refusée. Elle écrit d'abord une copie de l'état actuel (`baluchon-avant-restauration-….json`), puis remplace tout en une seule opération.
- **Traduction** : un fichier par langue, le français servant de référence, chargé sans toucher au code. Il contient les textes de l'interface **et** les noms et notes de la bibliothèque de départ, dont la structure (clés, pictos, couleurs, règles, étiquettes) vit dans un fichier neutre du modèle (phase 13). On repasse au français quand une traduction manque ; `pnpm verif` contrôle chaque fichier de langue.
- **Icônes** : Phosphor (Duotone dans les pavés de catégorie, Bold dans l'interface). Seules les icônes utilisées sont embarquées.
- **Tests** : tests du modèle sans navigateur ; tests d'écran Playwright jugés au code de sortie, avec une capture claire et une sombre par écran touché.
- **Contrôles automatiques dès la phase 1** : ESLint et Prettier, taille des fichiers (environ 500 lignes), textes écrits hors des fichiers de traduction, exports inutilisés, frontière entre les couches.

---

## Phase 1 : Squelette qui tourne

**User stories** : US-29, US-35, US-37 (suivre l'appareil)

### Ce qu'on livre

Zou Baluchon s'ouvre sur Debian et sur la tablette Android. Il affiche l'écran Voyages vide, avec la mascotte et l'invitation « Créez votre premier voyage ». Cet écran est lu depuis la base locale, qui ne contient aucun voyage. Le thème clair ou sombre suit l'appareil, les polices sont intégrées et tous les textes viennent du fichier de traduction français. Les contrôles automatiques de qualité tournent, et le premier test d'écran passe.

### Critères d'acceptation

- [x] L'appli démarre sur l'ordinateur Debian et sur la tablette SM-X210, en mode avion.
- [x] Premier lancement : l'écran vide s'affiche avec un bouton « Nouveau voyage ».
- [x] Le thème suit le réglage clair ou sombre de l'appareil.
- [x] Rien ne passe sous les barres système Android.
- [x] Lint, formatage, taille des fichiers, textes hors traduction, exports inutilisés et frontière des couches : tous les contrôles passent et chacun rougit sur un exemple fautif.
- [x] Le test d'écran Playwright de l'écran vide passe, en clair et en sombre.

## Bloquée par

Aucune — démarrable immédiatement.

---

## Phase 2 : Créer un voyage simple

**User stories** : US-9, US-10, US-28

### Ce qu'on livre

Une mini-bibliothèque de départ (quelques catégories et objets « toujours inclus », sans étiquettes) est installée au premier lancement. Le bouton « Nouveau voyage » ouvre l'étape Informations : nom, destination, dates de départ et de retour choisies sur un calendrier unique, voyageurs de 1 à 20. Un retour antérieur au départ ne peut pas être choisi, et l'appli refuse un tel voyage. La création copie dans le voyage les catégories et objets inclus, avec leurs quantités calculées ; un objet dont la quantité vaut 0 est écarté. La liste des voyages montre les voyages en cours, puis à venir, puis passés, et chacun s'ouvre en lecture.

### Critères d'acceptation

- [x] Du 10 au 13 à 2 voyageurs, « Repas : 2 par jour, par personne » vaut 16, et un objet partagé fixe à 1 vaut 1 (critère de succès 2).
- [x] Le plafond s'applique par personne, avant la multiplication par le nombre de voyageurs.
- [x] Sur un aller-retour dans la journée, un objet « par nuit » n'apparaît pas.
- [x] Les dates se choisissent sur un calendrier unique (départ puis retour, durée grisée). Un appui sur un jour antérieur au départ en fait le nouveau départ ; un voyage dont le retour précède le départ est refusé par l'appli. Une durée au-delà d'un an est refusée (jours grisés). (Décision du chef de projet, 2026-10-06.)
- [x] La liste des voyages classe correctement un voyage en cours, deux à venir et deux passés.
- [x] Un voyage créé survit à la fermeture de l'appli.

## Bloquée par

- Phase 1

---

## Phase 3 : Cocher dans le sac

**User stories** : US-15, US-16, US-17, US-22, US-40

### Ce qu'on livre

L'écran du voyage est d'abord conçu **dans sa forme définitive**, fiche de l'objet comprise (phases 3, 8 et 9). Ses maquettes au téléphone, à la tablette en portrait et en paysage et à l'ordinateur, en clair et en sombre, sont validées avant tout code ; la phase 3 en construit sa part, que les phases 8 et 9 complètent sans rien défaire. Sur la tablette en paysage et sur l'ordinateur, l'écran du voyage est en deux panneaux dès cette phase (catégories à gauche, objets de la catégorie choisie à droite) ; quand la catégorie affichée est bouclée, le panneau de droite passe de lui-même, une seconde après le tampon, à la suivante non bouclée (décision du chef de projet, 2026-10-24).

Dans la liste du voyage, chaque appui sur la case d'un objet met une pièce de plus dans le sac ; un objet complet est coché, reste barré environ une seconde puis descend en bas de sa catégorie, et plusieurs coches rapides ne déplacent la liste qu'une fois. Un objet en partie rempli affiche « 6 / 16 » et reste à sa place. Sur un objet coché, la case remet le compte à 0, après confirmation s'il compte plus d'une pièce. Le reste de la ligne ouvre la fiche de l'objet : nombre dans le sac (− / +), « Tout dans le sac », « Vider » et la note en lecture seule ; ⓘ signale une note.

Chaque catégorie et le voyage entier affichent leur progression ; la liste des voyages aussi, pour les voyages en cours et à venir. Une catégorie bouclée reçoit le tampon « Bouclé ! » et se replie ; un appui la rouvre. Le voyage entièrement coché affiche le bandeau « Sac bouclé ! ». Le filtre « Reste à emballer », retenu par voyage sur l'appareil, masque les objets cochés et envoie les catégories bouclées en bas, atténuées. La mini-bibliothèque de départ reçoit quelques notes.

### Critères d'acceptation

- [x] Les maquettes de l'écran du voyage et de la fiche sont validées par le chef de projet avant tout code (2026-10-24).
- [x] Les objets sont classés par ordre alphabétique, les cochés en bas ; les catégories suivent l'ordre de la bibliothèque, et une catégorie bouclée ne bouge que sous le filtre.
- [x] « Repas » à 16 : six appuis sur la case affichent « 6 / 16 », sans déplacement ; seize le cochent.
- [x] Vider un objet coché de plus d'une pièce, par la case ou par « Vider » dans la fiche, demande une confirmation ; une seule pièce se retire directement.
- [x] Trois coches en moins d'une seconde ne provoquent qu'un seul déplacement.
- [x] Les compteurs « cochés / total » comptent les objets complets ; ils sont justes pour chaque catégorie, pour le voyage et dans la liste des voyages.
- [x] Quand l'appareil demande moins d'animations, rien ne glisse, le tampon et le bandeau apparaissent fixes.
- [x] Les coches et les comptes partiels survivent à la fermeture de l'appli ; le filtre aussi, sur le même appareil.
- [x] Chaque commande offre une cible de 44 × 44 px au moins.

## Bloquée par

- Phase 2

---

## Phase 4 : Étiquettes et assistant complet

**User stories** : US-11, US-12, US-13

### Ce qu'on livre

L'assistant est d'abord conçu **dans sa forme définitive** (Informations, étapes d'étiquettes, aperçu, puis « Refaire ce voyage » prérempli en phase 11) : ses maquettes au téléphone, à la tablette en portrait et en paysage et à l'ordinateur, en clair et en sombre, sont validées avant tout code (décision du chef de projet, 2026-10-24).

La mini-bibliothèque reçoit trois groupes d'étiquettes : Activités (Randonnée, Camping, Plage), Climat (Chaud, Froid, Pluie) et Hébergement (Hôtel, Tente, Chez l'habitant). Elle reçoit aussi une catégorie Camping (lampe frontale, sac de couchage, réchaud), liée à Camping et Tente, et des objets liés à des étiquettes : maillot (Plage), doudoune et bonnet (Froid), cape de pluie (Pluie), crème solaire (Plage et Chaud). Les catégories existantes restent « toujours incluses ». Les données d'essai des appareils déjà installés sont effacées à l'installation de cette phase, après que le chef de projet a vu la liste de ce qui sera perdu.

L'assistant ajoute une étape par groupe, où l'on touche des puces. Une rangée d'étapes, en haut, permet de revenir à une étape déjà vue, et de sauter à l'aperçu dès que les informations sont valides ; le retour système ramène à l'étape précédente. On revient en arrière à toute étape sans rien perdre. L'aperçu final montre la liste par catégorie avec ses quantités ; on peut y décocher un objet ou une catégorie entière avant de créer le voyage. Après un changement d'étiquettes, de dates ou de voyageurs, une fenêtre demande que faire des objets écartés. Un aperçu vide explique pourquoi et propose de revenir aux étiquettes. Le voyage garde une copie de ses étiquettes, affichées en puces dans l'en-tête de son écran.

### Critères d'acceptation

- [x] Les maquettes de l'assistant et de l'aperçu sont validées par le chef de projet avant tout code (2026-10-25, `docs/maquettes/assistant/`).
- [x] Un objet entre s'il est « toujours inclus » ou si au moins une de ses étiquettes est cochée, et seulement si sa catégorie entre aussi.
- [x] Un objet désigné par deux étiquettes cochées n'apparaît qu'une fois.
- [x] Un objet décoché dans l'aperçu, ou dont la catégorie est décochée, est absent du voyage créé.
- [x] Revenir de l'aperçu à l'étape Informations puis avancer à nouveau conserve tous les choix.
- [x] Après un changement d'étiquettes, de dates ou de voyageurs, la fenêtre nomme les objets écartés ; « Les garder écartés » et « Les remettre dans la liste » font chacun ce qu'ils disent ; sans changement, elle n'apparaît pas.
- [x] Le retour système ramène à l'étape précédente ; depuis Informations, il demande confirmation si quelque chose a été saisi.
- [x] L'aperçu vide affiche son explication et un moyen de revenir aux étiquettes ; « Créer le voyage » y est grisé.
- [x] Les étiquettes du voyage créé s'affichent dans l'en-tête de son écran et survivent à la fermeture de l'appli.

## Bloquée par

- Phase 2

---

## Phase 5 : Bibliothèque : catégories et objets

**User stories** : US-2, US-3, US-4, US-5

### Ce qu'on livre

Un bouton menu (accueil, Réglages, Bibliothèque) ouvre Mes voyages, Nouveau voyage, Réglages ; l'écran Réglages mène à la Bibliothèque. L'écran Bibliothèque, de même allure que la liste d'un voyage, liste les catégories modèles dans leur ordre, avec leurs objets. On crée ou modifie une catégorie : nom, icône choisie dans le catalogue d'environ 80 pictos avec recherche, une des 8 couleurs, « toujours incluse » ou des étiquettes. On crée ou modifie un objet : nom, règle de quantité, plafond, par personne ou partagé, consommable, toujours inclus ou étiquettes, note. Des flèches monter et descendre, dans un mode « Ranger les catégories », règlent l'ordre des catégories. Conception détaillée : `docs/superpowers/specs/2026-10-25-phase-5-bibliotheque-design.md` ; rien n'y prépare les accès des phases suivantes. Les voyages existants ne changent jamais.

### Critères d'acceptation

- [x] Une catégorie « Alimentation » de 5 objets, liée à Camping, apparaît d'elle-même dans le premier voyage créé avec Camping cochée (critère de succès 1).
- [x] La recherche du catalogue trouve un picto par un mot français (« tente », « soleil »).
- [x] Renommer un objet modèle ne change pas son nom dans un voyage déjà créé.
- [x] L'ordre réglé par les flèches est repris dans l'aperçu et les nouveaux voyages.
- [x] Un objet sans nom ou sans valeur de quantité est refusé avec un message clair.

## Bloquée par

- Phase 4

---

## Phase 6 : Étiquettes modifiables

**User stories** : US-6

### Ce qu'on livre

L'écran Étiquettes permet de créer, renommer, réordonner et supprimer les groupes d'étiquettes et leurs étiquettes. L'assistant suit ces changements : un nouveau groupe devient une nouvelle étape ; quand les étapes ne tiennent plus dans la largeur, leur rangée défile, et un trait gris prolongé jusqu'au bord montre que des étapes sont cachées. Les noms sont uniques (étiquettes entre elles, groupes entre eux). Une suppression demande ici une simple confirmation ; le chiffrage et « Annuler » viennent en phase 7. Les maquettes sont validées avant tout code. Conception détaillée : `docs/superpowers/specs/2026-10-26-phase-6-etiquettes-design.md`. Les voyages existants ne changent jamais.

### Critères d'acceptation

- [x] Un groupe créé apparaît comme une étape de l'assistant, avec ses étiquettes en puces.
- [x] Renommer une étiquette met à jour la bibliothèque, mais pas les voyages existants.
- [x] Un groupe sans étiquette ne crée pas d'étape vide dans l'assistant.

## Bloquée par

- Phase 4

---

## Phase 7 : Suppressions sûres dans la bibliothèque

**User stories** : US-7 (US-8 retirée le 2026-10-26)

### Ce qu'on livre

Supprimer une catégorie, un objet, un groupe ou une étiquette demande une confirmation qui chiffre la conséquence (« 12 objets seront supprimés », « 7 objets perdront cette étiquette »). Une suppression qui laisserait un objet ou une catégorie sans aucune étiquette est refusée : la fenêtre les liste, chacun ouvre sa fiche, on revient à la liste une fois l'élément réglé, et quand elle est vide la suppression est proposée. Un bandeau « Annuler » reste ensuite affiché 10 secondes, même si l'on change d'écran ; une nouvelle suppression le remplace. Les maquettes sont validées avant tout code. Conception détaillée : `docs/superpowers/specs/2026-10-26-phase-7-suppressions-design.md`. Aucune suppression ne touche les voyages existants.

### Critères d'acceptation

- [x] Les chiffres annoncés correspondent exactement à ce qui est supprimé ou modifié.
- [x] « Annuler » dans les 10 secondes rétablit tout à l'identique, liens d'étiquettes compris.
- [x] Supprimer une étiquette ou un groupe qui laisserait un objet ou une catégorie sans aucune étiquette est refusé, et la fenêtre de refus mène à chacun d'eux.
- [x] Un voyage créé avant la suppression est inchangé.
- [x] Le bandeau a une place réservée et ne fait rien bouger à l'écran.

## Bloquée par

- Phase 5
- Phase 6

---

## Phase 8 : Ajuster un voyage

**User stories** : US-18, US-19, US-20, US-21

### Ce qu'on livre

Dans la fiche d'un objet du voyage, les boutons − / + corrigent la quantité prévue, qui devient alors « manuelle » ; si elle descend sous le nombre de pièces déjà dans le sac, une confirmation le demande, puis ce nombre la suit (décision du chef de projet, 2026-10-28). Renommer et retirer passent aussi par la fiche. On ajoute un objet ponctuel, puis l'appli propose « Ajouter aussi à la bibliothèque ? ». On ajoute une catégorie ponctuelle, avec une icône et une couleur. On retire un objet, avec une confirmation et un « Annuler » de 10 s. Les maquettes sont validées avant tout code. Conception détaillée : `docs/superpowers/specs/2026-10-28-phase-8-ajuster-design.md`.

### Critères d'acceptation

- [x] Une quantité corrigée est marquée comme manuelle et le reste après la fermeture de l'appli.
- [x] « Ajouter aussi à la bibliothèque » crée l'objet modèle dans la catégorie correspondante ; « Non » ne touche pas la bibliothèque.
- [x] Une catégorie ponctuelle existe dans ce voyage seulement.
- [x] Retirer un objet ne touche pas la bibliothèque.

## Bloquée par

- Phase 3
- Phase 5

---

## Phase 9 : Courses

**User stories** : US-23, US-24

### Ce qu'on livre

À la création d'un voyage, les objets consommables sont marqués « à acheter » ; la marque se pose ou se retire sur n'importe quel objet, depuis sa fiche. L'écran Courses rassemble ces objets par catégorie, avec leurs quantités. On y note les pièces achetées, comme dans le sac (« 6 / 16 ») ; un objet entièrement acheté quitte l'écran, avec un « Annuler » de 10 s, perd sa marque « à acheter », mais reste à mettre dans le sac (décisions du chef de projet, 2026-10-29). Maquette validée le 2026-10-29 ; conception détaillée : `docs/superpowers/specs/2026-10-29-phase-9-courses-design.md`.

### Critères d'acceptation

- [x] L'écran Courses liste tous les consommables du voyage avec leurs quantités, sans aucune saisie (critère de succès 4).
- [x] La marque « à acheter » est une pastille avec un mot et une icône, jamais une couleur seule.
- [x] Un objet acheté reste non coché dans la liste du voyage.
- [x] Un voyage sans rien à acheter affiche un écran Courses vide explicite.

## Bloquée par

- Phase 3

---

## Phase 10 : Quand les plans changent

**User stories** : US-25, US-26, US-27

### Ce qu'on livre

On modifie les dates ou le nombre de voyageurs d'un voyage, et les quantités calculées se mettent à jour, avec un message demandant que faire pour celles corrigées à la main. Ajouter une étiquette à un voyage ouvre un aperçu des objets de la bibliothèque qui entreraient alors ; on y décoche ce qu'on ne veut pas. Retirer une étiquette ne supprime aucun objet par défaut mais demande à l'utilisateur quoi faire, retirer ou non les objets liés. Une pièce de trop dans le sac se sort sur confirmation, tout de suite ou plus tard, signalée d'ici là par un « ! » (décisions du chef de projet, 2026-10-29). Maquette validée le 2026-10-29 ; conception détaillée : `docs/superpowers/specs/2026-10-29-phase-10-plans-changent-design.md`.

### Critères d'acceptation

- [x] Passer de 2 à 3 voyageurs propose « Repas : 16 → 24 » ; une quantité fixée manuellement est gardée par défaut et ne change que si l'on choisit « Recalculer ».
- [x] L'aperçu d'ajout ne propose aucun objet déjà présent dans le voyage.
- [x] Les objets ajoutés par l'étiquette prennent les quantités calculées pour ce voyage.
- [x] Après le retrait d'une étiquette, sans autre choix, tous les objets et leurs coches restent.
- [x] Une pièce de trop dans le sac est signalée par un « ! » et « N à sortir du sac » tant que sa sortie n'est pas confirmée, et le sac n'est pas « bouclé ».

## Bloquée par

- Phase 4
- Phase 8

---

## Phase 11 : Refaire ce voyage et supprimer un voyage

**User stories** : US-14, US-30

### Ce qu'on livre

Un menu « ⋮ » au bout du titre du voyage regroupe « Modifier ce voyage », « Refaire ce voyage » et « Supprimer ce voyage » ; chaque carte de « Mes voyages » a le sien (« Refaire ce voyage », « Supprimer ce voyage »). « Refaire ce voyage » ouvre l'assistant prérempli avec les étiquettes et le nombre de voyageurs du voyage d'origine. On saisit le nom, la destination et les dates, et la liste est générée depuis la bibliothèque **actuelle** : les objets ajoutés à la main reviennent, les objets écartés reviennent écartés. Chaque voyage retient désormais les objets qu'on y écarte. Supprimer un voyage demande une confirmation chiffrée, suivie d'un « Annuler » de 10 s. Détail : `docs/superpowers/specs/2026-10-30-phase-11-refaire-supprimer-design.md`.

### Critères d'acceptation

- [x] « Refaire ce voyage » s'ouvre depuis le menu du voyage et depuis celui de sa carte ; voyageurs et étiquettes repris ; nom, destination et dates vides.
- [x] Le voyage d'origine reste intact.
- [x] Une étiquette ou un objet du voyage d'origine qui n'existe plus dans la bibliothèque est signalé et ignoré.
- [x] Un objet ajouté à la main revient, marqué ; un objet écarté revient écarté, avec « retiré » ; pour un voyage créé avant cette phase, tout arrive coché.
- [x] Une quantité fixée à la main est gardée par défaut et ne change que si l'on choisit « Recalculer ».
- [x] À l'étape « Changements » de « Modifier ce voyage », un objet déjà écarté de ce voyage arrive refusé, avec « retiré ».
- [x] De « Nouveau voyage » à la liste créée : moins de 2 minutes (critère de succès 3).
- [x] « Annuler » rétablit le voyage supprimé avec ses coches, ses achats et ses quantités.
- [x] Schéma : chaque voyage retient les objets qu'on y a écartés (migration 007).

## Bloquée par

- Phase 4
- Phase 7

---

## Phase 12 : Réglages : sauvegarde, restauration, thème

**User stories** : US-31, US-32, US-33, US-34, US-37 (choix manuel)

### Ce qu'on livre

L'écran Réglages permet de choisir le thème (appareil, clair, sombre), un réglage propre à chaque appareil. Il crée une sauvegarde complète datée dans Téléchargements et affiche la date de la dernière sauvegarde faite depuis l'appareil. Il restaure une sauvegarde après confirmation, en écrivant d'abord une copie automatique de l'état actuel. Un fichier invalide est refusé avec un message clair, et rien n'est modifié. Détail : `docs/superpowers/specs/2026-10-31-phase-12-reglages-sauvegarde-design.md`.

### Critères d'acceptation

- [x] Une sauvegarde créée sur la tablette puis restaurée sur l'ordinateur reproduit à l'identique la bibliothèque et tous les voyages, coches, quantités manuelles, marques et objets écartés compris (critère de succès 5).
- [x] La copie « avant restauration » existe avant tout remplacement, et sa restauration ramène l'état précédent.
- [x] Un fichier tronqué, d'un autre format ou d'une version future est refusé, sans aucune modification de la base.
- [x] Une erreur en pleine restauration laisse la base dans son état d'avant.
- [x] Le thème choisi persiste sur l'appareil, s'applique dès le lancement et ne voyage pas dans la sauvegarde ; à partir d'Android 11, l'heure et la batterie restent lisibles dans les trois choix.
- [x] La date de la dernière sauvegarde s'affiche sous « Sauvegarder » et ne voyage pas.
- [x] Sous Android 7 à 9, la sauvegarde se retrouve sous le raccourci « Téléchargements » du sélecteur de fichiers.

## Bloquée par

- Phase 8
- Phase 9

---

## Phase 13 : Bibliothèque de départ complète et traduisible

**User stories** : US-1, US-38, US-39

### Ce qu'on livre

Une bibliothèque de départ complète remplace la mini-bibliothèque : groupes d'étiquettes (Activités, Destination, Transport, Hébergement), 16 catégories, 171 objets, quantités et notes, relus avec le chef de projet sur une page en ligne. Elle a la même étendue que celle de BagPacker, mais sa rédaction est originale. Sa structure vit dans le modèle, ses textes dans le fichier de traduction ; un contributeur peut traduire l'interface et la bibliothèque sans toucher au code. Le voyage compte ses femmes, ses hommes et ses enfants, et chaque objet dit pour qui il est ; une règle « par semaine » s'ajoute (décisions du chef de projet, 2026-11-01 ; conception `docs/superpowers/specs/2026-11-01-phase-13-bibliotheque-traduisible-design.md`, maquette `docs/maquettes/bibliotheque-depart/`). Au premier lancement, l'appli prend la langue de l'appareil si une traduction existe, sinon le français. La bibliothèque est installée une fois, puis appartient à l'utilisateur. Le menu gagne une entrée « À propos » (décision du chef de projet, 2026-10-25).

### Critères d'acceptation

- [x] Au premier lancement, un voyage se crée sans aucune saisie dans la bibliothèque.
- [x] Aucun texte, aucune image ni aucun code de BagPacker n'est repris.
- [ ] Avec une traduction d'essai ajoutée par le seul fichier de langue, l'interface et la bibliothèque s'affichent dans cette langue sur un appareil réglé ainsi.
- [x] Sur un appareil dans une langue non traduite, tout s'affiche en français.
- [x] Changer la langue de l'appareil après le premier lancement ne modifie pas la bibliothèque déjà installée.
- [x] Pour 2 femmes et 1 enfant, les objets « hommes » ne sont pas proposés et les objets « enfants » le sont ; les voyages créés avant la mise à jour gardent leurs quantités.
- [x] « À propos » s'ouvre depuis le menu et ses deux liens ouvrent le navigateur, sur ordinateur comme sur Android.

## Bloquée par

- Phase 5

---

## Phase 14 : Tous les formats d'écran

**User stories** : US-36

### Ce qu'on livre

La disposition grand écran du voyage et de la Bibliothèque (trois colonnes ou tuiles, décisions du chef de projet du 2026-10-27) est livrée avec la phase 7. On vérifie ici tous les écrans à chaque format.

### Critères d'acceptation

- [x] À 393×873, 800×1280, 1280×800 et sur ordinateur, en clair comme en sombre, aucun écran ne défile de côté, rien ne passe sous les barres système et chaque commande fait au moins 44×44 px (critère de succès 8).
- [x] Tourner la tablette conserve la catégorie choisie et les coches.
- [x] Le contenu ne dépasse pas 1544 px de large sur ordinateur (les trois colonnes).
- [x] Ajouts du chef de projet (conception du 2026-11-01) : téléphone en paysage, téléphone étroit (360×640) et texte agrandi à 130 % en rapport ; rotation pendant une saisie (fiche, assistant, question) au téléphone comme sur tablette ; clavier d'Android vérifié champ par champ sur les vrais appareils (le champ et « Enregistrer » restent visibles). Défauts laissés : conception de la phase, section « Défauts acceptés ».

## Bloquée par

- Phase 3

---

## Phase 15 : Paquets installables et vrai voyage

**User stories** : aucune nouvelle (critères de succès 6 et 7)

### Ce qu'on livre

Un paquet Android signé (tablette et téléphone) et les paquets Debian, rpm, appimage et windows sont construits par des scripts reproductibles. La clé de signature est conservée en lieu sûr. On fait une recette complète en mode avion, puis le couple prépare son prochain voyage réel avec Zou Baluchon. La construction et la diffusion n'ont lieu que sur demande explicite du chef de projet.

### Critères d'acceptation

- [ ] En mode avion, toutes les user stories s'exécutent sans erreur (critère de succès 6).
- [ ] Une mise à jour installée par-dessus une version précédente conserve toutes les données.
- [x] La clé de signature est sauvegardée hors de l'ordinateur de travail, et le chef de projet sait où.
- [/] Le prochain voyage réel est préparé entièrement avec Zou Baluchon, et BagPacker est désinstallé (critère de succès 7).

### À traiter (constaté le 2026-10-31, pendant la phase 12)

- L'ancienne tablette Samsung SM-T550 (Android 7.1) n'accepte que les applis 32 bits, alors que la version d'essai n'est construite qu'en 64 bits : décider des appareils visés et des paquets (un paquet par type d'appareil, ou un paquet commun plus lourd).
- Sur cette tablette, Zou Baluchon (construit aussi en 32 bits pour l'essai) n'ouvre pas sa base au premier lancement : « Vos voyages n'ont pas pu être lus » ; le journal dit que la base n'a jamais été prête. Il faut fermer et relancer l'appli pour atteindre le menu. L'ASUS, lui aussi sous Android 7 mais en 64 bits, n'a pas le défaut.
- Réglé le 2026-11-03 (essai jetable, conception `docs/superpowers/specs/2026-11-03-phase-15-paquets-vrai-voyage-design.md`) : deux paquets Android, un normal en 64 bits (7 Mo) et un de secours pour les anciens appareils en 32 bits (5,5 Mo) ; le défaut de démarrage ne se reproduit pas avec la version finale, mais son erreur sera écrite dans le journal et l'ouverture retentée.

## Bloquée par

- Phase 12
- Phase 13

---

## Phase 16 : Pages web, dons et étude des mises à jour

**User stories** : aucune dans le PRD pour l'instant ; elle y sera ajoutée à la conception de la phase (décision du chef de projet, 2026-11-03).

### Ce qu'on livre

Les deux pages web, présentation (https://zoubaluchon.biovibralyon.fr/) et téléchargement (https://zoubaluchon.biovibralyon.fr/telecharger), avec le lien vers le code source (renvoyées ici depuis la phase 15, décision du chef de projet, 2026-11-03). « À propos » gagne un lien « Faire un don » qui ouvre dans le navigateur la page de dons du chef de projet ; la page web de présentation propose le même don. Le service de paiement (Stripe, PayPal, Liberapay…) se choisit à la conception de la phase. L'appli reste hors ligne et sans traceur : rien ne se connecte tant qu'on n'appuie pas sur le lien. Une future version pour le Play Store, dont les règles interdisent souvent les liens de paiement vers l'extérieur, pourra être livrée sans ce lien : on le décidera au moment de publier là-bas.

### Critères d'acceptation

- [ ] Les liens « Découvrir Zou Baluchon » et « Nouvelles versions » d'« À propos » mènent à ces deux pages, et la page de téléchargement propose les paquets de la phase 15.
- [ ] « Faire un don » ouvre la page de dons dans le navigateur, sur ordinateur comme sur Android.
- [ ] La page web de présentation propose le même don.
- [ ] Le texte du lien vient du fichier de langue et peut être traduit.

## Bloquée par

- Phase 15
