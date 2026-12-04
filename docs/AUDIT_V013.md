# Audit v0.13.9 (05/12/2026)

**État :** points 1, 2 et 4 à 10 faits en v0.14.0. Point 3 : à faire par Jérémy (guide prêt). Point 11 : non demandé.

Parcours de tous les écrans au format iPhone (390 px, clair et sombre), lecture du code de mise à jour, du Club et des règles Firebase. Rien n'a été testé sur un vrai iPhone.

## Priorité 1 — à faire vite (gain fort, peu de travail)
1. **Mises à jour trop lourdes** : à chaque version, le téléphone retélécharge ~7,6 Mo d'images (photos 4 Mo + dessins « pose 2 » 3,6 Mo). Or la pose 2 n'est plus utilisée depuis v0.13.2. → Mettre en cache la pose 1 (1,9 Mo) et recopier les images de l'ancienne version au lieu de les retélécharger. Résultat : ~100 Ko par mise à jour au lieu de ~8 Mo (forfait mobile, salle en sous-sol).
2. **Tests avant publication** : la publication GitHub ne lance aucun test. Une erreur passe en ligne directement. → Lancer les 7 suites dans `.github/workflows/pages.yml` avant de publier ; si un test échoue, rien n'est publié.
3. **Clé Firebase limitée au site** : dans Google Cloud (Identifiants), restreindre la clé `AIzaSyAn0R…` au site `9arto.github.io`. Empêche quelqu'un d'utiliser le projet depuis un autre site. À faire par Jérémy dans la console (2 min).

## Priorité 2 — interface
4. **Listes déroulantes coupées** dans le profil (« Intermédiaire (1… », « Salle complète (Machines / Poulies / Li… »). → Libellés courts dans la liste + explication en dessous.
5. **Entraînement** : les onglets des jours n'affichent que LUN/MAR/JEU/VEN. Avec les nouveaux noms, afficher « Pecs & dos » sous le jour.
6. **Progrès** : la liste des records est longue (10+ lignes). → 5 premiers + « Voir tout ».
7. **Bandeau « Nouvelle version »** : il cache le bas des pages (semaine, bouton « Ajouter un aliment ») tant qu'il est affiché. → Ajouter de la marge en bas quand il est là.
8. **Nutrition sans objectif** : affiche 3110 kcal par défaut avant réglage, ce qui peut être pris pour une consigne. → Griser les anneaux tant que l'objectif n'est pas réglé.

## Priorité 3 — Club
9. **Lien d'invitation direct** : aujourd'hui l'ami doit recopier un code de 8 caractères. → Lien `…/Kinetiks/?club=CODE` qui pré-remplit le code après création du compte.
10. **Retirer un membre** : le créateur du club ne peut exclure personne (règles Firebase + écran). Utile si un code circule.
11. **Notifications** (« Karim a fini sa séance », rappel de séance) : possible avec Firebase Cloud Messaging sur iPhone (iOS 16.4+, appli installée). Gros morceau ; à décider.

## À vérifier sur l'iPhone (ne peut pas être testé ici)
Écran qui reste allumé, compteur caméra, import Santé, agenda .ics, vibration, minuteur de repos téléphone en veille, image de séance vers Instagram, coach Gemini avec la vraie clé (format des propositions). Liste détaillée : `docs/QUESTIONS.md`.

## Ce qui est sain
- Règles Firebase : chacun ne voit que ses clubs et ne modifie que ses données ; impossible de lister les clubs.
- Stockage persistant demandé au navigateur ; rappel d'export si aucune sauvegarde récente ; sauvegarde en ligne automatique pour les comptes Club.
- Clés IA jamais exportées ni envoyées au Club ; photos jamais envoyées.
