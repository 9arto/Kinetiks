# Plan v0.22 — Médailles et trophées (option B validée le 07/12/2026)

**Fait le 07/12/2026 : les 2 lots publiés ensemble en v0.22.0.** Records : paliers relevés à 1, 25, 100, 250, 500.

Principe : on gagne en **tenant son propre plan** (3 séances sur 3 = 5 sur 5), jamais au volume brut ni au poids du corps.

## Lot 1 — Médailles perso (v0.22.0)
- Calculées sur le téléphone à partir de l'historique (rien n'est modifié) : `js/engine/medals.js` (`K.medals`).
- Familles et paliers (bronze / argent / or) :
  - Séances faites : 1, 10, 25, 50, 100, 250, 500.
  - Semaines complètes d'affilée (séances de la semaine ≥ séances prévues par semaine) : 4, 8, 12, 26, 52.
  - Mois complets (séances du mois ≥ séances par semaine × jours du mois / 7, arrondi bas) : 1, 3, 6, 12.
  - Records battus (meilleure série d'un exercice déjà fait) : 1, 25, 100, 250, 500 (une meilleure série compte, même +1 répétition : c'est fréquent).
  - Retour après une pause de 3 semaines ou plus : 1, 3.
  - Séances faites avec un ami (v0.21, nouveau champ `s.with`) : 1, 5, 10.
  - Objectifs atteints (v0.17.2) : 1, 3, 5.
- Limite assumée : le nombre de séances prévues est celui du profil actuel (l'appli ne garde pas l'historique des changements).
- `p.medals = { seen: [ids], intro }` (liste blanche de `profiles.normalize`). Première ouverture : les médailles déjà méritées sont données d'un coup (carte « Nouveau : médailles » dans Aujourd'hui), sans animation par médaille.
- Fin de séance : nouvelle médaille → bandeau de victoire + ligne dans le bilan + « Partager au Club » (post `type: 'medal'`, au toucher seulement).
- Progrès : carte « Médailles » (gagnées / total, les dernières) → fenêtre avec toutes les familles, paliers à venir grisés avec la progression (ex. 37 / 50).

## Lot 2 — Trophées du Club au mois (v0.22.1)
- Chaque téléphone ajoute à sa fiche membre (déjà modifiable par soi, **aucune règle Firebase à changer**) : `month: { key: 'AAAA-MM', sessions, planned, records, together, streak }` du mois en cours et `prevMonth` du mois d'avant.
- Trophées du mois précédent, calculés pareil sur tous les téléphones : Le plus régulier (% du plan, plafonné à 100 %), La plus longue série (semaines complètes), Le plus de records, Le plus de séances ensemble. Égalité = plusieurs gagnants. Il faut au moins 1 séance (et 1 record / 1 séance ensemble pour ces trophées).
- Affichage : Club → Classement, bloc « Trophées de novembre » ; icône trophée à côté du nom des gagnants dans le classement ; carte « Tu as gagné le trophée … » une fois dans Aujourd'hui.
- Un membre qui n'a pas ouvert l'appli depuis le début du mois compte avec les chiffres envoyés la dernière fois (son mois en cours d'alors).

## Tests
`tests/v022_test.js` : paliers, dates de gain, semaines/mois complets, records, retour, séances ensemble, première ouverture, données abîmées, trophées (égalités, membres absents, mois).
