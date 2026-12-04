# Kinetiks

Appli web de musculation (coach + séances + stats + club entre amis) d'un ami. Objectif : réparer/reconstruire puis améliorer, utilisable sur téléphone.

## Règles
- Ne jamais modifier `original/` (copie exacte du fichier reçu). Copie datée dans `sauvegardes/` avant chaque étape.
- Code découpé en plusieurs fichiers (la version d'origine en un seul fichier a été tronquée).
- Tester dans le navigateur avant de dire « fini ».

## Index
- `app/` : l'appli (ouvrir `app/index.html`). Version 0.9 = étapes 1-6 + GymFit + Club (Firebase, à activer) + extras + % de gras, photos des mouvements, compteur de reps caméra + **nutrition reliée au profil** (objectifs, Ciqual hors-ligne, journal par repas, conseils, journée type) + **import Santé iPhone** + forme du jour + agenda .ics. **v0.9** : écran Aujourd'hui (1er onglet), accueil guidé 7 écrans, repas en 1 geste, J'ai X minutes, douleurs, exercices aimés/évités, séance adaptée à la forme, cycles, bilan du dimanche, mode clair auto. **v0.9.1** : miniatures photo + schéma des muscles (face/dos) sur les exercices et la séance du jour, interface sans emojis décoratifs. **v0.10** : icônes Lucide, mobilité/échauffement guidés, conseil sommeil, zones FC + objectif de pas, image de séance à partager, programme partagé par lien, défis du Club. **v0.10.1** : bandeau « Nouvelle version · Installer » quand une mise à jour est publiée. **v0.10.2** : aliments comptés à l'unité (œufs, fruits, pots…), douleurs + problèmes de santé (scoliose, hernies, tension, ostéoporose). **v0.11** (en ligne) : 225 exercices (Smith, kettlebell, landmine, machines), dessins animés 3 poses (Workout Guide, CC BY-SA, `app/img/wg/`), schéma des muscles MuscleMap. **v0.11.1** (local) : icône K orange sur fond sombre, en-tête iPhone net. **v0.12** (local) : envie de la semaine, « modifier cette séance » (cette séance seulement par défaut), propositions du coach IA à appliquer/refuser (`js/engine/tweaks.js`, `js/tweaks_ui.js`). **v0.13.4** : Club relié au projet Firebase `kinetiks-b7c8d`. **v0.13** (local) : refonte « Fonte » sombre, onglets Aujourd'hui · Entraînement · Nutrition (`js/tabs/nutrition.js`) · Progrès · Club, profil en haut à droite, accueil (carte séance + Ajuster, anneaux, 1 conseil à la fois), séance en cours plein écran + repos plein écran. Maquettes : `app/_apercu/`. Dépôt GitHub public `9arto/Kinetiks` (main, sans `original/`). **En ligne : https://9arto.github.io/Kinetiks/** (publié automatiquement à chaque envoi de `app/` sur main, `.github/workflows/pages.yml`).
- `tests/` : `node tests/engine_test.js` (moteur) et `node tests/sessions_test.js` (séances), `node tests/extras_test.js` (disques, échauffement, semaine allégée, mensurations, % de gras, compteur caméra, journal alimentaire), `node tests/nutrition_test.js` (nutrition, Ciqual, import Santé, forme du jour, agenda), `node tests/v09_test.js` (douleurs, temps limité, forme, cycles, bilan), `node tests/v010_test.js` (mobilité, sommeil, cardio, partage, défis), `node tests/v012_test.js` (envies, retouches, propositions du coach). `tests/cloud_fake.js` = faux serveur Club pour tester sans Firebase.
- `docs/REGLES.md` : conventions techniques (structure, mises à jour, champs décimaux).
- `docs/AUDIT.md` : diagnostic du fichier reçu (tronqué à 10-15 %), ce qui est récupérable, risques.
- `docs/PLAN.md` : options A/B/C, étapes, modèles, points de décision.
- `docs/CLUB_FIREBASE.md` : guide pas à pas pour créer le serveur Firebase du Club. `firebase/firestore.rules` : règles de sécurité à coller.
- `docs/RACCOURCI_SANTE.md` : récupérer les données de l'appli Santé (export zip, Raccourci iOS).
- `tools/build_ciqual.py` : régénère la table Ciqual de l'appli. `tools/build_icons.js` : régénère les icônes (`app/js/data/icons.js`, Lucide, ISC). `tools/build_bodymap.js` : régénère le schéma des muscles (`app/js/data/body_shapes.js`, MuscleMap, MIT). `tools/build_drawings.js` : régénère les dessins (`app/img/wg/`, Workout Guide, CC BY-SA 4.0). `tools/v011_selection.js` + `v011_cues.js` : liste source des exercices v0.11.
- `docs/EXERCICES_V011.md` : liste des 225 exercices validée.
- `docs/SUIVI.md` : avancement daté.
- `docs/DECISIONS.md` : décisions prises.
- `docs/QUESTIONS.md` : questions ouvertes.
