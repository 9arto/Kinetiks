# Idées gardées pour plus tard

## Coach IA (Google Gemini) — mis de côté le 07/12/2026 (v0.18.1)
- Pourquoi retiré : clé gratuite Gemini pas assez stable (modèles qui changent, quotas, refus), réponses inégales.
- Ce qui existe déjà (code gardé, masqué) : `js/coach.js` (discussion, propositions de séance à appliquer/refuser), `js/api/gemini.js` (essaie plusieurs modèles), `js/engine/tweaks.js` (propositions), menu nutrition par le coach.
- Pour réactiver : `K.FEATURES.coachIA = true` dans `js/features.js`, puis vérifier la carte « Coach IA » du profil, le bouton dans Ajuster et le conseil du jour.
- Piste : passer par un petit serveur (clé côté serveur) au lieu d'une clé collée par chaque personne.

## Exercices GymFit — mis de côté le 07/12/2026 (v0.18.1)
- Pourquoi retiré : clé API à coller, quota mensuel, pas indispensable depuis les 225 exercices et dessins de la v0.11.
- Code gardé : `js/api/gymfit.js`, recherche dans « Ajouter un exercice », schémas de muscles GymFit.
- Pour réactiver : `K.FEATURES.gymfit = true` dans `js/features.js`.

## Compteur de répétitions à la caméra — mis de côté le 07/12/2026 (v0.18.1)
- Pourquoi retiré : jugé gadget par Jérémy.
- Code gardé : `js/repcam.js` (testé dans `tests/extras_test.js`). Pour réactiver : `K.FEATURES.repcam = true`.

## Coque iPhone native (vrai Liquid Glass d'Apple) — mise de côté le 18/12/2026
- Prête dans `../Kinetiks-iOS` (dépôt `9arto/kinetiks-ios`) : onglets, rond du profil et bandeau natifs, contenu = le site en ligne. Testée sur les Mac de GitHub (`essai.yml`).
- Pour reprendre : compte développeur Apple (99 $/an) et un Mac capable de faire tourner Xcode 26, ou continuer avec les Mac de GitHub. Raison de la pause : voir `DECISIONS.md` (18/12/2026).
