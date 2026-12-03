# Kinetiks

Appli web de musculation (coach + séances + stats + club entre amis) d'un ami. Objectif : réparer/reconstruire puis améliorer, utilisable sur téléphone.

## Règles
- Ne jamais modifier `original/` (copie exacte du fichier reçu). Copie datée dans `sauvegardes/` avant chaque étape.
- Code découpé en plusieurs fichiers (la version d'origine en un seul fichier a été tronquée).
- Tester dans le navigateur avant de dire « fini ».

## Index
- `app/` : l'appli (ouvrir `app/index.html`). Version 0.4 = étapes 1-3 + GymFit.
- `tests/` : vérification automatique du moteur (`node tests/engine_test.js`).
- `docs/REGLES.md` : conventions techniques (structure, mises à jour, champs décimaux).
- `docs/AUDIT.md` : diagnostic du fichier reçu (tronqué à 10-15 %), ce qui est récupérable, risques.
- `docs/PLAN.md` : options A/B/C, étapes, modèles, points de décision.
- `docs/SUIVI.md` : avancement daté.
- `docs/DECISIONS.md` : décisions prises.
- `docs/QUESTIONS.md` : questions ouvertes.
