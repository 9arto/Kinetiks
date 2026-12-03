# Règles techniques

- Pas d'outil de compilation : HTML + CSS + JS classiques (`<script src>`), objet global `K`. Raison : s'ouvre en double-clic et reste modifiable via Claude.
- Ordre des scripts dans `app/index.html` : storage → ui → profiles → backup → timer → tabs/* → onboarding → app.
- Un onglet = un fichier `app/js/tabs/<onglet>.js` qui expose `K.tabs.<onglet>.render(profil)` et renvoie du HTML. Tout texte venant de l'utilisateur passe par `K.ui.esc()`.
- Champs décimaux : `type="text" inputmode="decimal"` (pas `type="number"` : Safari en français refuse la virgule). Lecture avec `K.profiles._num()`.
- Données : clé localStorage `kinetiks_data`, `schemaVersion` 1. Changer la forme = augmenter `K.SCHEMA_VERSION` et prévoir la migration dans `K.db.normalize`.
- Export JSON sans la clé Gemini.
- **Mise à jour** : augmenter `VERSION` dans `app/sw.js` et ajouter tout nouveau fichier à `FILES`. Stratégie réseau d'abord (3 s), cache sinon.
- Avant chaque étape : copie `sauvegardes/app_<date>_etape<N>`.
- Tester : serveur local `.claude/launch.json` (« kinetiks », port 8765).
- Scripts internes isolés dans `(() => { ... })();` quand ils déclarent des constantes (évite les collisions de noms entre fichiers).
- Exercices : `id` jamais modifié (stocké dans les programmes). Nouvel exercice = nouvelle ligne dans `exercises.js`.
- Moteur : modifier `DAY_TEMPLATES`, `SPLITS`, `SCHEMES`, `score()` dans `engine/program.js`, puis lancer `node tests/engine_test.js` (doit afficher 0 problème) et augmenter `K.ENGINE_VERSION`.
- GymFit : tout appel passe par `K.gymfit.request()` (cache 30 j, file d'attente 30/min, compteur). SVG affichés uniquement via `<img>` (jamais injectés dans la page). Termes de recherche anglais des exercices locaux : `SEARCH_TERMS` dans `api/gymfit.js` (à compléter pour tout nouvel exercice).
