# Kinetiks

Appli web de musculation, pensée pour l'iPhone : écran « Aujourd'hui » (séance du jour, repas, pesée, conseil), accueil guidé, programme personnalisé (douleurs, exercices aimés/évités, temps disponible, cycles), bilan de la semaine, mode clair automatique, saisie des séances avec charges proposées, statistiques et records, coach IA (Google Gemini), minuteur de repos, suivi du poids, repères nutrition, fiches d'exercices GymFit, Club entre amis (fil, planning, classement, « en séance »), calcul des disques, échauffement, mensurations, % de gras estimé et photos de progression, photos des mouvements, journal alimentaire avec scan de code-barres, compteur de répétitions par caméra.

## Utiliser
- **Sur ordinateur** : ouvrir `app/index.html` dans un navigateur.
- **Sur iPhone** : une fois l'appli en ligne (GitHub Pages par exemple), l'ouvrir dans Safari → Partager → « Sur l'écran d'accueil ».
- Les données restent sur l'appareil. Exporter régulièrement une sauvegarde (Exos & Profil → Exporter).
- Clés GymFit / Gemini : à saisir dans l'appli (Exos & Profil). Elles ne sont jamais dans le code ni dans les exports.
- **Club** : nécessite un projet Firebase gratuit, à créer une fois → `docs/CLUB_FIREBASE.md`. Les photos ne quittent jamais le téléphone.

## Organisation
- `app/` : l'appli (HTML, CSS, JavaScript sans compilation).
- `docs/` : audit, plan, suivi, décisions, règles techniques.
- `tests/` : `node tests/engine_test.js` (générateur de programme, 360 profils) et `node tests/sessions_test.js` (séances, records), `node tests/extras_test.js`, `node tests/nutrition_test.js`, `node tests/v09_test.js`.
- `firebase/` : règles de sécurité de la base du Club.

## Sources libres utilisées (gratuites, sans clé)
- Photos des mouvements : free-exercise-db (The Unlicense, domaine public), dans `app/img/ex/`.
- Aliments de base : table de composition Ciqual 2025, ANSES (Licence Ouverte Etalab 2.0), intégrée dans `app/js/data/ciqual.js`.
- Produits du commerce : Open Food Facts (base ouverte ODbL).
- Lecteur de code-barres : barcode-detector (MIT), chargé à la demande.
- Détection de posture : MediaPipe Pose Landmarker de Google (Apache 2.0), chargé à la demande ; tout est calculé dans le téléphone.
- `original/` : fichier d'origine reçu (tronqué), conservé pour référence.
