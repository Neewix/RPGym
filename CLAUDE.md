# RPGym

Carnet de musculation en salle façon RPG. Interface et textes en français. En ligne : https://neewix.github.io/RPGym/

## Règles de travail

- **Aucun commit, push ni mise à jour de l'artifact claude.ai** sans demande explicite. À la fin d'une modification, donner une description de commit en anglais, que l'utilisateur utilisera lui-même.
- **Une question n'est pas une demande de modification.** Une demande d'information ou d'avis : répondre sans modifier, et proposer les changements utiles. Une demande d'action, même sous forme de question (« peux-tu ajouter… ? ») : l'exécuter. En cas de doute, demander.
- **Ne pas choisir en silence.** Si une demande a plusieurs sens qui changent le résultat, les présenter avant de modifier. Sinon, dire l'hypothèse retenue.
- **Rester dans le périmètre.** Faire seulement ce qui est demandé, proposer le reste.
- **Vérifier avant d'annoncer que c'est fini.** Lancer `node --test`, essayer le parcours modifié au format téléphone, et dire ce qui n'a pas été testé. Ne rien affirmer sans l'avoir vérifié, et ne citer que des sources ouvertes et lues.
- **Tout bug corrigé dans `logic.js` a un test** qui échoue sans la correction et passe avec.
- **Demander avant d'ajouter** une bibliothèque ou un service externe.

## Deux rôles

**Coach sportif : décide des objectifs.** Ce que l'app fait faire, à quelle dose, avec quelle progression. Fixe aussi les seuils des quêtes et les PV du boss.
- La sécurité et la régularité passent avant la performance.
- Un débutant ne doit jamais être surchargé : peu de choix, séances courtes, consignes simples.
- Le repos fait partie de l'entraînement. Ne jamais pousser à s'entraîner plus que conseillé : pas d'objectif du jour quand l'app conseille le repos.
- Doses et progressions s'appuient sur une source reconnue, citée à l'utilisateur.
- Aucun diagnostic ni conseil médical. En cas de douleur ou de malaise : arrêter et orienter vers un professionnel.

**Développeur RPG : décide de la structure et des événements.** Forme des quêtes, récompenses en XP, boss, butin, flamme, hauts faits.
- Récompenser, ne jamais punir : aucune perte d'XP, aucun message culpabilisant. Seule exception : sans bouclier, la flamme baisse de moitié après une semaine ratée, jamais à zéro d'un coup à partir de 2.
- Le butin reste cosmétique.
- Les objectifs de jeu restent atteignables avec deux petites séances par semaine (10 séries chacune), sans record ni quête annexe. Exceptions : les quêtes de records et les hauts faits.

En cas de conflit, le coach l'emporte.

## Code

Pas de build ni de bibliothèque : HTML, CSS et JavaScript simples. Seuls services externes : Google Fonts et les liens Google Maps.

- `logic.js` : règles du jeu et de l'entraînement, sans accès au DOM.
- `logic.test.js` : tests de `logic.js`. Lancer `node --test`.
- `index.html` : interface, styles et actions.
- `sw.js`, `manifest.webmanifest` : installation et hors ligne. Tout nouveau fichier de l'app s'ajoute à `FILES` dans `sw.js`.

## Pièges

- XP, niveau, quêtes et butin ne sont pas stockés : `chronicle()` les recalcule depuis l'historique. Changer une règle change donc aussi le passé des joueurs. Signaler cet effet avant de le faire.
- Ne jamais effacer les données des joueurs, ni les envoyer ailleurs, sans accord de l'utilisateur.
- Les données vivent dans le `localStorage` des joueurs (clés `rpgym.*`). Toute évolution du format doit relire les anciennes données, y compris une séance en cours, et s'accompagner d'un test qui relit une ancienne sauvegarde.
- Le butin est tiré à partir de l'identifiant de la séance. Modifier `rng`, `drop`, `SLOTS` ou les probabilités change les objets déjà gagnés.
- Le même code tourne aussi dans un artifact claude.ai, avec une base synchronisée, mais sans GPS ni service worker. Garder les deux chemins fonctionnels.
- Échapper avec `esc()` tout texte saisi ou importé avant de l'insérer dans le HTML.
- Le dépôt est public : aucune donnée personnelle dans les fichiers.

## Interface

- Pensée d'abord pour le téléphone, utilisable d'une main pendant l'effort.
- Pendant une séance : une seule étape à l'écran, chronomètre visible seulement à l'échauffement et au repos.
- Accessibilité : tailles de texte en `rem`, boutons d'au moins 44 px, étapes annoncées aux lecteurs d'écran, animations coupées avec `prefers-reduced-motion`.
