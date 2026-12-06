# Plan v0.17 — Sauvegarde, mes plats, objectifs, Club (06/12/2026)

Choix de Jérémy : 1 A (sauvegarde), 2 C (mes plats), 3 E (objectifs chiffrés), 4 G + H (fil du Club, bilan du mois).

## Déjà en place (vérifié dans le code)
- Sauvegarde en ligne : copie dans Firebase (`users/{uid}/private/backup`) **après chaque séance**, si un compte Club est connecté ; bouton « Restaurer » dans le Club. Santé, clé Gemini et journal du coach exclus. Photos : jamais (restent dans le téléphone).
- Fil du Club : séances terminées + records, réactions. Les règles Firebase acceptent déjà de nouveaux types de messages (aucune règle à recoller).
- Calories ajustées selon le poids : déjà dans le moteur (`adjust`, propositions espacées de 14 jours).

## Lot A — v0.17.0 : sauvegarde vraiment automatique
Trous actuels : (1) rien n'est sauvegardé entre deux séances (nutrition, pesées, compléments) ; (2) limite de 900 Ko par document : vers 150 séances/an (~2,5 Ko chacune) + 60 jours de journal, la limite tombe en 1 à 2 ans, et l'échec est **silencieux** ; (3) sur un nouveau téléphone, l'accueil ne propose que l'import de fichier.
- Sauvegarde aussi à la fermeture de l'appli si quelque chose a changé (au plus 1 fois par heure), en plus de la fin de séance.
- Données compressées (gzip, iOS 16.4+) : ~5 à 10 fois plus petites ; lecture des anciennes sauvegardes non compressées gardée.
- Profil : « Sauvegarde en ligne : il y a 2 h » ; alerte visible si la dernière a échoué ou date de plus de 7 jours.
- Accueil d'un nouveau téléphone : « J'ai déjà un compte » → connexion → restauration.
- Tests : compression aller-retour, ancienne sauvegarde relue, rien de perdu.

## Lot C — v0.17.1 : mes plats
- « Créer un plat » : nom, aliments (recherche existante : Ciqual, Open Food Facts, Gamelle), nombre de portions.
- Ajout en portions (½ à 2) comme les plats Gamelle ; modifier / supprimer un plat ; 30 plats max.
- Données : ajout seulement (`p.food.dishes`), inclus dans la sauvegarde.

## Lot E — v0.17.2 : objectifs chiffrés
- Objectif sur un exercice (« 100 kg × 1 au développé couché », comparé au max estimé) ou sur le poids de corps, avec une date.
- Progrès : courbe + ligne d'objectif, « au rythme actuel : atteint vers le 12 avril » ; alerte douce si ça stagne 4 semaines (lien avec ce que l'appli apprend déjà, `learn.js`).
- 3 objectifs actifs max ; objectif atteint = félicitations.

## Lot G + H — v0.17.3 : Club et bilan du mois
- Fil du Club : nouveaux messages « objectif atteint », « bilan du mois » (proposés avec un bouton, jamais envoyés tout seuls ; le poids de corps n'est jamais partagé).
- Bilan du mois : image (séances, régularité, tonnage, records, objectifs) proposée le 1er du mois, à partager ou enregistrer (même outil que l'image de séance).

## Modèles
A : modèle principal (données des personnes, sécurité). C et H : Sonnet (bien cadrés). E : modèle principal pour le calcul de projection, Sonnet pour l'écran. Vérifications de `docs/VERIFS.md` à chaque lot, publication sur « Publie ».

## Risques
- A : une restauration qui écrase de bonnes données → toujours demander confirmation et garder une copie locale avant.
- E : projection trompeuse avec peu de séances → pas de date affichée avant 4 semaines de données.
- Rien n'est testable sur iPhone de mon côté (Firebase réel, partage d'image).
