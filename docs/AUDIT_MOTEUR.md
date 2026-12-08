# Audit du moteur de séances (07/12/2026, v0.24.0)

Outil : `node tools/audit_moteur.js` (1 min 30). 17 232 profils générés (8 objectifs × 3 niveaux × 2 à 6 jours × 3 matériels × 2 sexes × 16/30/66 ans × types de programme, plus douleurs, priorités, temps max, répétitions, matériel préféré, métier physique, sport). 5 760 séances simulées avec limite de temps. Les chiffres comptent des occurrences (exercice, séance ou muscle), pas des profils.

## Aucun problème trouvé
Nombre de séances, matériel respecté, exercices bloqués (douleurs, évités), doublons, exercice technique pour débutant, ordre principal → accessoire, valeurs hors limites, séance > 100 min.

## Problèmes trouvés (par gravité)
| Gravité | Problème | Occurrences |
|---|---|---|
| Haute | 66 ans : exercices explosifs (sauts, lancers) — l'âge n'est pas utilisé | 594 |
| Haute | 16 ans : séries à 5 répétitions ou moins (objectif force) | 2 106 |
| Haute | Débutant à l'échec (RIR 0), style Heavy Duty | 12 191 |
| Haute | Temps max : un muscle du jour disparaît / ajout d'équilibrage retiré | 345 / 92 |
| Moyenne | Muscle prioritaire > 24 séries/semaine | 4 064 |
| Moyenne | > 12 séries d'un muscle dans une séance (PPL jambes : fessiers 16) | 2 331 |
| Moyenne | > 30 séries dans une séance (priorités) | 401 |
| Moyenne | Ischios < moitié des quadriceps / dos < pecs | 1 286 / 1 164 |
| Moyenne | Jambes 2 jours de suite (PPL 4 j : jambes puis rappel) | 600 |
| Moyenne | Même exercice principal 2 jours de suite (full body 4 j) | 432 |
| Moyenne | Jambes la veille du sport | 48 |
| Basse | Muscle travaillé 1 seul jour malgré ≥ 3 séances (surtout bras) | 7 496 |
| Basse | Hernie + poids du corps : ischios à 0 | 14 |
| Basse | Aucun gainage de la semaine | 27 |
| Basse | Séance à 10 exercices | 2 |

## Non vérifié par cet audit
Progression des charges semaine après semaine, ce que l'appli apprend des séances (`learn.js`), séance adaptée à la forme du jour, cycles.

## Après corrections (v0.25.0, même jour)
Même audit (seuils ajustés seulement là où le contrôle était faux : puissance sans charge pour les ados, travail indirect des bras par les tirages, PPL 3-4 jours et « Haut du corps en priorité » où un muscle n'a qu'une séance par choix, priorités à 14 séries par séance) :

| Problème | Avant | Après |
|---|---|---|
| Sauts à 60 ans et + | 594 | 0 |
| ≤ 5 répétitions avant 18 ans | 2 106 | 0 |
| Débutant à l'échec | 12 191 | 0 |
| Muscle du jour perdu (temps max) | 345 | 6 (débord > 5 min, 30 min) |
| > 12 séries d'un muscle / séance | 2 331 | 0 |
| > 30 séries / séance | 401 | 0 |
| > 24 séries / semaine | 4 064 | 111 (2 priorités du haut sur 6 jours, max ~25) |
| Dos < pecs / ischios < moitié des cuisses | 1 164 / 1 286 | 6 / 52 (douleurs, poids du corps seul) |
| Jambes 2 jours de suite (hors corps entier 4 j) | 600 | 0 |
| Même principal 2 jours de suite | 432 | 0 |
| Jambes la veille du sport | 48 | 0 |
| Aucun gainage | 27 | 0 |
| Muscle 1 seul jour malgré ≥ 3 séances | 7 496 | 6 (hernie + poids du corps) |
| Sous le minimum (objectif muscle) | 74 | 49 (1 série sous le minimum, séances à 28 séries) |

Progression (`node tools/audit_progression.js`) : 912 profils × 12 semaines (réussite, blocage, semaines sautées, cycle, temps max, matériel maison) : aucun saut de charge > 15 %, aucune baisse injustifiée, progression présente, semaine allégée et proposition de l'appli en cas de blocage (poids du corps compris depuis la v0.25).
