# Vérifications propres à Kinetiks

**La liste commune est dans le skill `appli-iphone`, fichier `verifs.md`** (données, tests, audit, gestes, pannes, captures, iPhone, publication) : la suivre en entier, à chaque version. Ici, seulement ce qui est propre à Kinetiks. Noter le résultat dans `docs/SUIVI.md`.

- Pendant le travail : `bash ~/.claude/skills/appli-iphone/outils/verifs.sh rapide`
- Avant « fini » et avant publication : `bash ~/.claude/skills/appli-iphone/outils/verifs.sh`

## Audit d'interface
- `node tools/audit/run.js` : version propre à Kinetiks (profil démo, contrôles du thème). Résultats : `app/_apercu/audit_out/`. Captures précises : `node tools/audit/shot.js <dossier> light 390x844 "<js>|<nom>"`. Première fois : `cd tools/audit && npm install`.
- Nouvel écran ou nouvelle fenêtre : l'ajouter à la liste de `kRunAll()` dans `app/_apercu/audit.js`.
- Petit bouton : ajouter sa classe à la liste `::after` en fin de `style.css`, sans `overflow:hidden` sur lui.
- Exception acceptée : tirets des exercices de la séance (56 × 36 px).
- **Contrôles du thème** (champ `theme` de l'audit, v0.34) : `shape` bouton/pastille pas en capsule ou hauteur hors 36/40/44/48/56 · `font` bouton à 13,3 px ou < 13 px · `case` case à cocher native visible · `coupé` libellé de bouton ou texte court avec chiffre sur 2 lignes · `centre` texte d'un bouton décentré en hauteur (> 3 px) · `durée` transition de bouton hors .15/.25/.35 s · `déborde` texte plus large que son bouton (v0.34.3) · `chevauche` deux éléments touchables qui se recouvrent, ou deux capsules collées à moins de 4 px (v0.34.1) · `FENÊTRE : défile` pour une fenêtre marquée `data-noscroll`. Sur l'iPhone, vérifier aussi qu'ouvrir/fermer un bloc ne fait pas remonter la page (le navigateur de test ne reproduit pas ce bug). Le contrôle de départ injecte un faux défaut de chaque sorte et échoue s'il n'en voit pas un. Nouvel écran : utiliser les classes du thème (`btn-*`, `chip`, `segmented`, `label.tag`) et il est vérifié d'office.

## Moteur de séances modifié
`js/engine/program.js`, `sessions.js`, `cycle.js`, `learn.js` : lancer aussi `node tools/audit_moteur.js` (17 000 profils, 2 min) et `node tools/audit_progression.js` (12 semaines simulées, 20 s), comparer avec `docs/AUDIT_MOTEUR.md`.

## Essais de panne (depuis la v0.37)
Les tests et l'audit regardent l'appli quand tout va bien. À refaire dès qu'on touche à l'enregistrement, à l'import, au Club ou à une suppression ; un essai non fait se dit dans le rapport.
- Mémoire pleine : aucun « Enregistré » affiché, message visible, export possible.
- Restaurer sur le même téléphone, puis comparer champ par champ avant/après.
- Fichier importé abîmé ou coupé : refusé, rien de modifié.
- Données du Club mal formées : ignorées ou nettoyées.
- Limites silencieuses : chercher `.slice(-`, `MAX`, `KEEP_DAYS` ; chacune efface-t-elle des données ?
- Chaque écran de l'audit contient bien ce que dit son nom (`must(sélecteur, nombre)`).

## À l'œil et sur l'iPhone
- Sans défilement : fiche d'un mouvement, bilan, séance en cours.
- Fenêtres du bas : `openSheet(html, { fit: true })` ou `{ tall: true }`. Icônes Lucide.
- À faire vérifier par Jérémy : flou du haut, vibrations, Club connecté, export Santé.

## Version et publication
- Version à 2 endroits : `VERSION` dans `app/sw.js` et le bas du profil (`app/js/tabs/profil.js`).
- Docs : `docs/SUIVI.md`, une ligne en haut de `docs/VERSIONS.md`, `docs/TESTS.md` si nouveau test. Pas de version dans `CLAUDE.md`.
- Ne jamais publier `original/`, `import_gymday/`, `app/_apercu/`, `sauvegardes/`, ni de clé API. Code qui touche la page : protégé par `typeof document === 'undefined'` pour les tests.
- Seulement sur « publie » ; ensuite `https://9arto.github.io/Kinetiks/sw.js` affiche la nouvelle version.
