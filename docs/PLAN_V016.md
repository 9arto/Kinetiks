# Plan v0.16 — Nutrition : compléments, eau, plats Gamelle (06/12/2026)

## Objectif
Plus de précision dans les apports : compléments (whey…) et eau notés en un geste ; plats de Gamelle & Panier retrouvables dans la recherche d'aliments. Gamelle n'est pas modifié.

## Lot 1 — Compléments et eau (v0.16.0)
- « Mes compléments » (Nutrition) : whey, caséine, créatine, gainer, caféine/pré-workout, vitamine D, oméga-3, magnésium, électrolytes ; valeurs modifiables (dose, protéines, kcal…).
- Boutons rapides (Aujourd'hui + Nutrition) : un par complément choisi, eau + 25 cl / + 50 cl ; anneau « Eau ».
- Whey/caséine/gainer comptent dans le journal du jour (protéines, kcal…). Créatine : régularité + rappel prise de poids d'eau (1er mois). Caféine : total du jour, alerte > 400 mg ou prise tardive (lien sommeil).
- Données : ajout seulement (eau du jour, compléments choisis, prises).

## Lot 2 — Plats Gamelle (v0.16.1)
- `tools/build_gamelle.js` : lit `recipes.js` + `nutrition.js` de Gamelle (dossier voisin), produit `app/js/data/gamelle.js` (nom, kcal, prot, gluc, lip par portion ; recettes non chiffrables exclues).
- Recherche d'aliments : plats Gamelle, part 0,5 / 1 / 1,5 / 2 portions, « X g de protéines, Y % de ton objectif ».

## Modèles
Lot 1 : modèle principal (conception + données). Lot 2 : Sonnet (outil et recherche, bien cadrés).
