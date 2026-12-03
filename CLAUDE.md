# Kinetiks

Appli web de musculation (coach + séances + stats + club entre amis) d'un ami. Objectif : réparer/reconstruire puis améliorer, utilisable sur téléphone.

## Règles
- Ne jamais modifier `original/` (copie exacte du fichier reçu). Copie datée dans `sauvegardes/` avant chaque étape.
- Code découpé en plusieurs fichiers (la version d'origine en un seul fichier a été tronquée).
- Tester dans le navigateur avant de dire « fini ».

## Index
- `app/` : l'appli (ouvrir `app/index.html`). Version 0.7 = étapes 1-6 + GymFit + Club (Firebase, à activer) + extras (disques, échauffement, écran allumé, mensurations/photos, semaine allégée, rappel de sauvegarde) + % de gras estimé, photos des mouvements, journal alimentaire (Open Food Facts), compteur de reps par caméra.
- `tests/` : `node tests/engine_test.js` (moteur) et `node tests/sessions_test.js` (séances), `node tests/extras_test.js` (disques, échauffement, semaine allégée, mensurations, % de gras, compteur caméra, journal alimentaire). `tests/cloud_fake.js` = faux serveur Club pour tester sans Firebase.
- `docs/REGLES.md` : conventions techniques (structure, mises à jour, champs décimaux).
- `docs/AUDIT.md` : diagnostic du fichier reçu (tronqué à 10-15 %), ce qui est récupérable, risques.
- `docs/PLAN.md` : options A/B/C, étapes, modèles, points de décision.
- `docs/CLUB_FIREBASE.md` : guide pas à pas pour créer le serveur Firebase du Club. `firebase/firestore.rules` : règles de sécurité à coller.
- `docs/SUIVI.md` : avancement daté.
- `docs/DECISIONS.md` : décisions prises.
- `docs/QUESTIONS.md` : questions ouvertes.
