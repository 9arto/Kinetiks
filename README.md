# Kinetiks

Appli web de musculation, pensée pour l'iPhone : programme personnalisé, minuteur de repos, suivi du poids, repères nutrition, fiches d'exercices GymFit.

## Utiliser
- **Sur ordinateur** : ouvrir `app/index.html` dans un navigateur.
- **Sur iPhone** : une fois l'appli en ligne (GitHub Pages par exemple), l'ouvrir dans Safari → Partager → « Sur l'écran d'accueil ».
- Les données restent sur l'appareil. Exporter régulièrement une sauvegarde (Exos & Profil → Exporter).
- Clés GymFit / Gemini : à saisir dans l'appli (Exos & Profil). Elles ne sont jamais dans le code ni dans les exports.

## Organisation
- `app/` : l'appli (HTML, CSS, JavaScript sans compilation).
- `docs/` : audit, plan, suivi, décisions, règles techniques.
- `tests/` : `node tests/engine_test.js` vérifie le générateur de programme sur 360 profils.
- `original/` : fichier d'origine reçu (tronqué), conservé pour référence.
