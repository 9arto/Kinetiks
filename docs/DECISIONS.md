# Décisions

- **03/12/2026 — Option B : reconstruire la logique sur le squelette existant.** Raison : la version complète est perdue (confirmé par l'ami). On garde le design CSS/HTML, on réécrit le JS en plusieurs fichiers.
- **03/12/2026 — Club reporté** en fin de projet (pas de serveur au départ). Raison : seule fonction qui exige serveur + comptes ; on livre d'abord l'appli perso.
- **03/12/2026 — iPhone en priorité** (Safari, appli installée sur l'écran d'accueil). Android doit marcher mais n'est pas la cible de test.
- **03/12/2026 — IA Gemini dès le début**, avec la clé de l'ami saisie dans l'appli. Le coach reste à base de règles ; l'IA ajoute conseils/ajustements. Noms de modèles à vérifier sur la doc Google avant de coder.
- **03/12/2026 — Maintenance via Claude** (personne ne code) : code simple, commenté en français, fichiers courts, pas d'outil de compilation.
- **03/12/2026 — Base d'exercices locale en français** (90 exercices) plutôt que free-exercise-db chargée en ligne. Raison : fonctionne hors-ligne, en français, contrôle des consignes. Les images/animations (étape 6) pourront venir de free-exercise-db.
- **03/12/2026 — Programme modifiable mais pas écrasé** : un changement de profil affiche un bandeau ; la régénération demande confirmation si le programme a été modifié.
- **03/12/2026 — GymFit API intégrée** (demande de l'ami, plan gratuit). Doc vérifiée : `https://api.gymfit-api.com/v2`, en-tête `X-API-Key`, 1 000 req/mois, 30/min, usage non commercial. Pas de photos/GIF en v2 : uniquement schémas SVG des muscles (couleurs réglables) + fiches détaillées (consignes, erreurs, alternatives, 5 800 exos). Choix : hybride — la base locale garde la génération du programme (hors-ligne, sans quota), GymFit enrichit. Clé saisie dans l'appli, stockée sur le téléphone, exclue des exports. Si un jour usage commercial → plan Starter 9 $/mois.
