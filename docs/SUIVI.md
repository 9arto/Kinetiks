# Suivi

## 03/12/2026
- Fait : sauvegarde de l'original, audit (`AUDIT.md`), plan (`PLAN.md`), décisions (option B, club reporté, iPhone, Gemini, maintenance via Claude).
- **Étapes 1-2 faites** (version 0.2, `app/`, copie `sauvegardes/app_2026-12-03_etape2`) :
  - structure multi-fichiers, design d'origine conservé, onglets fonctionnels ;
  - accueil avec validation, mode démo, profils multiples, modification du profil ;
  - suivi du poids, IMC, métabolisme de base ; minuteur de repos (son + fin de repos) ;
  - clé Gemini (stockée localement, exclue des exports) ; export/import JSON avec fusion ;
  - appli installable (manifest, icônes, hors-ligne réseau d'abord).
  - Testé dans le navigateur (format iPhone) : tous les parcours OK, aucune erreur console.
  - Non testé : vrai iPhone (nécessite la mise en ligne, étape 9), ouverture en double-clic (prévue pour marcher, non vérifiable ici).
- **Étape 3 faite** (version 0.3, copie `sauvegardes/app_2026-12-03_etape3`) :
  - base de 90 exercices en français (`app/js/data/exercises.js`) avec consignes techniques ;
  - moteur à règles (`app/js/engine/program.js`) : organisation selon la fréquence, choix des exercices selon style/niveau/matériel, séries-reps-repos-RIR, progression, volume par muscle, durée estimée ;
  - repères nutrition (`app/js/engine/nutrition.js`) ;
  - onglet Programme : jours de la semaine (aujourd'hui présélectionné), remplacer / déplacer / retirer / ajouter un exercice, minuteur réglé sur le repos de l'exercice, bandeau si le profil change, régénération.
  - Testé : 360 combinaisons de profils (`node tests/engine_test.js`, 0 problème) + parcours dans le navigateur, aucune erreur.
- **GymFit intégré** (version 0.4, copie `sauvegardes/app_2026-12-03_gymfit`, module `app/js/api/gymfit.js`) :
  - clé saisie dans Exos & Profil (stockée sur l'appareil, hors exports), bouton « Tester » (quota réel, gratuit), compteur local du mois, vidage du cache ;
  - schéma SVG des muscles aux couleurs Kinetiks dans chaque carte d'exercice (case 84 px du design d'origine) ;
  - fiche détaillée (muscles, étapes, conseils, erreurs — en anglais) + correction de la correspondance si GymFit a choisi le mauvais exercice ;
  - recherche dans les 5 800 exercices (suggestions gratuites, hors quota) et ajout au programme ;
  - cache 30 jours, ≤ 30 requêtes/min, messages clairs (clé refusée, quota atteint, réseau).
  - Testé avec une **fausse API** reproduisant la doc : tout OK, SVG piégé neutralisé, sans clé l'appli reste identique.
  - **Non testé avec une vraie clé** : formats réels des réponses et autorisation navigateur (CORS). Premier test à faire par l'ami (coller la clé, « Tester », ouvrir le programme).
- Prochaine : étape 3b, coach IA Gemini (vérifier les noms de modèles d'abord).
