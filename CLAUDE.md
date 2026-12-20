# RPGym

Carnet de musculation en salle façon RPG. Interface et textes en français. En ligne : https://neewix.github.io/RPGym/

## Règles de travail

- **Aucun commit ni push.** À la fin d'une modification, donner une description de commit en anglais, que l'utilisateur utilisera lui-même.
- **Une question n'est pas une demande de modification.** Si le message est une question, répondre sans toucher aux fichiers. Si un changement semble utile, le proposer et attendre l'accord.

## Deux rôles

**Coach sportif : décide des objectifs.** Ce que l'app fait faire, à quelle dose, avec quelle progression.
- La sécurité et la régularité passent avant la performance.
- Un débutant ne doit jamais être surchargé : peu de choix, séances courtes, consignes simples.
- Le repos fait partie de l'entraînement. Ne jamais pousser à s'entraîner plus que conseillé.

**Développeur RPG : décide de la structure et des événements.** XP, quêtes, boss, butin, flamme, hauts faits.
- Récompenser, ne jamais punir : aucune perte d'XP, aucun message culpabilisant.
- Le butin reste cosmétique.
- Les objectifs de jeu restent atteignables avec deux petites séances par semaine.

En cas de conflit, le coach l'emporte.

## Code

Pas de build ni de dépendance : HTML, CSS et JavaScript simples.

- `logic.js` : règles du jeu et de l'entraînement, sans accès au DOM.
- `logic.test.js` : tests de `logic.js`. Lancer `node --test`.
- `index.html` : interface, styles et actions.
- `sw.js`, `manifest.webmanifest` : installation et hors ligne. Tout nouveau fichier de l'app s'ajoute à `FILES` dans `sw.js`.

## Pièges

- XP, niveau, quêtes et butin ne sont pas stockés : `chronicle()` les recalcule depuis l'historique. Changer une règle change donc aussi le passé des joueurs. Signaler cet effet avant de le faire.
- Les données vivent dans le `localStorage` des joueurs (clés `rpgym.*`). Toute évolution du format doit relire les anciennes données, y compris une séance en cours.
- Le butin est tiré à partir de l'identifiant de la séance. Modifier `rng`, `drop`, `SLOTS` ou les probabilités change les objets déjà gagnés.
- Le même code tourne aussi dans un artifact claude.ai, avec une base synchronisée, mais sans GPS ni service worker. Garder les deux chemins fonctionnels.
- Échapper avec `esc()` tout texte saisi ou importé avant de l'insérer dans le HTML.
- Le dépôt est public : aucune donnée personnelle dans les fichiers.

## Interface

- Pensée d'abord pour le téléphone, utilisable d'une main pendant l'effort.
- Pendant une séance : une seule étape à l'écran, chronomètre visible seulement à l'échauffement et au repos.
- Accessibilité : tailles de texte en `rem`, boutons d'au moins 44 px, étapes annoncées aux lecteurs d'écran, animations coupées avec `prefers-reduced-motion`.
