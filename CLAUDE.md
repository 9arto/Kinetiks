# Kinetiks

Appli web de musculation (coach + séances + stats + club entre amis) d'un ami. Objectif : réparer/reconstruire puis améliorer, utilisable sur téléphone.

## Règles
- **Ne jamais modifier ni perdre les données des personnes qui utilisent l'appli** (profil, programme, exercices, historique, nutrition, photos…). Une mise à jour ne fait qu'ajouter ou convertir sans perte ; toute conversion est testée sur des données existantes avant publication.
- Ne jamais modifier `original/` (copie exacte du fichier reçu). Copie datée dans `sauvegardes/` avant chaque étape.
- Code découpé en plusieurs fichiers (la version d'origine en un seul fichier a été tronquée).
- Avant de dire « fini » et avant chaque publication : **toutes les vérifications de `docs/VERIFS.md`** (données, tests, audit contraste/tailles en sombre et clair sur 2 tailles d'écran, captures, iPhone, version).

## Index
- `app/` : l'appli (ouvrir `app/index.html`). Onglets Aujourd'hui · Entraînement · Nutrition · Progrès · Club. Version actuelle : `VERSION` dans `app/sw.js`. Maquettes : `app/_apercu/`. Dépôt GitHub public `9arto/Kinetiks` (main, sans `original/`). **En ligne : https://9arto.github.io/Kinetiks/** (publié automatiquement à chaque envoi de `app/` sur main, `.github/workflows/pages.yml`).
- `docs/VERSIONS.md` : ce que chaque version a apporté, avec les fichiers concernés. **Y chercher un mot, ne pas tout lire.** Les nouveautés se notent là, jamais ici.
- `tests/` : tests automatiques (`node tests/<nom>_test.js`) ; rôle de chacun dans `docs/TESTS.md`.
- `docs/VERIFS.md` : liste des vérifications à faire avant chaque publication.
- `docs/REGLES.md` : conventions techniques (structure, mises à jour, champs décimaux).
- `docs/AUDIT_V013.md` : audit du 05/12/2026 (priorités interface, mises à jour, Club).
- `docs/AUDIT.md` : diagnostic du fichier reçu (tronqué à 10-15 %), ce qui est récupérable, risques.
- `docs/PLAN.md` : options A/B/C, étapes, modèles, points de décision.
- `docs/CLUB_FIREBASE.md` : guide pas à pas pour créer le serveur Firebase du Club. `firebase/firestore.rules` : règles de sécurité à coller.
- `docs/RACCOURCI_SANTE.md` : récupérer les données de l'appli Santé (export zip, Raccourci iOS).
- `tools/gestes/` : contrôle des gestes, animations et verre (`config.js` = réglages). Jamais publié.
- `tools/gymday_to_kinetiks.py` : convertit un export GymDay (zip) en séances à ajouter (Importer). Fichiers produits dans `import_gymday/` (non publié, données perso).
- `tools/build_ciqual.py` : régénère la table Ciqual de l'appli. `tools/build_gamelle.js` : régénère les plats Gamelle (lit le dossier voisin de Gamelle, sans le modifier). `tools/build_icons.js` : régénère les icônes (`app/js/data/icons.js`, Lucide, ISC). `tools/build_bodymap.js` : régénère le schéma des muscles (`app/js/data/body_shapes.js`, MuscleMap, MIT). `tools/build_drawings.js` : régénère les dessins (`app/img/wg/`, Workout Guide, CC BY-SA 4.0). `tools/v011_selection.js` + `v011_cues.js` : liste source des exercices v0.11.
- `docs/EXERCICES_V011.md` : liste des 225 exercices validée.
- `docs/SUIVI.md` : avancement daté, le plus récent en haut. Lire les 30 premières lignes suffit pour reprendre. Avant la v0.34 : `docs/archives/` (chercher un mot).
- `docs/DECISIONS.md` : décisions prises (long : chercher un mot).
- `docs/QUESTIONS.md` : questions ouvertes.
- `docs/IDEES.md` : fonctions mises de côté (coach IA, GymFit, compteur caméra) et comment les réactiver.
