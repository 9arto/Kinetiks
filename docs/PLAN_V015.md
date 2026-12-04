# Plan v0.15 — personnalisation des séances et du programme (proposé le 04/12/2026, à valider)

## Objectif
Adapter le programme à chaque personne : ses muscles prioritaires, son planning réel, son matériel, son sport ou son métier, ses préférences ; et faire apprendre l'appli de l'historique des séances.

## Contraintes
- Données des personnes intactes : les nouveaux réglages s'ajoutent avec une valeur « auto » par défaut. Un programme existant n'est **jamais** régénéré tout seul : comme aujourd'hui, l'appli affiche « Ton profil a changé » et la personne choisit.
- Ce que l'appli « apprend » est **proposé** (carte dans Aujourd'hui, 1 appui pour appliquer, « Plus tard », « Non »), jamais imposé. Exception : les allègements automatiques visibles (veille de match), avec un bouton « séance normale ».
- Les réglages fins vont dans la fenêtre « Mes préférences ». L'accueil garde le même nombre d'écrans.
- Chaque lot suit `docs/VERIFS.md` avant publication.

## État actuel (vérifié dans le code)
- Le type de programme vient seulement du nombre de séances (`SPLITS[p.freq]`, program.js), tout comme les jours (`DAY_PLACEMENT`).
- Préférences existantes : durée, douleurs, exercices aimés ou évités (`normalizePrefs`).
- Progression double par exercice (`sessions.suggest`). La stagnation n'est détectée que pour proposer une semaine allégée (≥ 2 exercices principaux, deload.js).
- Les remplacements et les exercices sautés ne sont pas enregistrés. Aucune note de séance (seulement un texte libre).
- Matériel : 3 niveaux (salle, haltères + banc, poids du corps). Pas de charge maximale pour les haltères.
- Pas de sport, pas de cardio enregistré, pas de charge de départ (première séance : charge à choisir soi-même).

## Lots et étapes

### Lot A — v0.15.0 : réglages qui changent le programme
1. **Muscles prioritaires** (`prefs.priority`, 2 au maximum) : +1 série sur leurs exercices secondaires et accessoires. S'ils sont travaillés moins de 2 fois par semaine, un accessoire est ajouté un autre jour. Ils sont placés en début de séance, juste après l'exercice principal. Objectif : +30 % de séries par semaine pour ce muscle.
2. **Jours fixes et type de programme** :
   - `prefs.days` (jours de la semaine) : le nombre de jours choisis donne le nombre de séances par semaine.
   - `prefs.split` : auto, corps entier, haut/bas ou poussée/tirage/jambes. Table des combinaisons valides (ex. poussée/tirage/jambes à partir de 3 jours) ; un choix impossible est grisé, avec la raison.
   - Les séances de jambes sont espacées au maximum.
   - Dans l'accueil, l'écran « séances par semaine » devient « mes jours ».
3. **Préférences de style** :
   - supersets (auto, oui, non) ;
   - repos (court ×0,75, normal, long ×1,25) ;
   - matériel préféré (poids libres, mixte, machines) : bonus de score à la sélection des exercices.

### Lot B — v0.15.1 : l'appli apprend des séances
4. **Note de fin de séance** : facile, correct ou dur, en 1 appui dans le résumé (`s.rating`, ajoutée à `normalize`).
   - 3 « dur » d'affilée → proposition : −1 série sur les secondaires et accessoires pour la semaine.
   - 3 « facile » → +1 série sur les accessoires.
5. **Stagnation par exercice** : même charge et mêmes répétitions (ou 1RM estimé qui ne monte plus) sur 3 séances → proposition :
   - changer la fourchette de répétitions (ex. 8-12 → 5-8) ;
   - ou passer à une variante (`alternatives`).
   - Ne s'affiche pas si la semaine allégée est déjà proposée.
6. **Exercices sautés ou remplacés** :
   - enregistrés à la fin de la séance (`s.skipped`) ;
   - remplacements via « modifier cette séance » (`p.learn`).
   - Si c'est 3 fois sur les 5 dernières → proposition de le retirer ou de le remplacer pour de bon.
7. **Séances trop longues** : les 4 dernières dépassent la durée prévue de plus de 15 % (et de 10 minutes) → proposition de régler « temps par séance » sur la durée réelle. Le raccourcissement automatique existe déjà (`fit`).

### Lot C — v0.15.2 : matériel, charges de départ, sport, cardio
8. **Matériel à la maison** (si l'équipement n'est pas « salle complète ») :
   - haltères jusqu'à X kg, barre de traction, élastiques, banc, kettlebell ;
   - chaque exercice reçoit ses besoins (liste générée par script puis vérifiée à la main) ;
   - charges plafonnées : une fois au maximum, la progression passe par les répétitions, puis une série de plus ou un tempo plus lent.
9. **Charges de départ** : saisir ses records connus (« 60 kg × 8 ») pour 5 mouvements de base → charge de départ calculée pour le même exercice et ses variantes proches (même mouvement, même matériel). Sinon, la première séance d'un exercice propose une « série d'essai » guidée.
10. **Sport ou métier physique** :
    - jours de sport et type (jambes, haut du corps, complet, endurance) ;
    - pas de séance de jambes la veille ; allègement automatique visible des jambes si un match tombe le lendemain ;
    - métier physique → semaine allégée suggérée toutes les 5 semaines au lieu de 6, sans série en plus pour les avancés. Effet modéré volontairement : les preuves scientifiques sont faibles.
11. **Cardio** (non, 10 minutes en fin de séance, ou 1-2 séances dédiées) :
    - exercices cardio (vélo, rameur, tapis incliné, corde) en minutes, zone 2 selon les zones cardio existantes ;
    - séances cardio enregistrées simplement (durée + fait) ;
    - exclues des records et du volume ;
    - proposé par défaut si l'objectif est la perte de poids ou la longévité.

## Risques
- **Régénérer un programme efface ses retouches** (comportement actuel). C'est la personne qui décide, et c'est rappelé dans la carte.
- **Combinaisons jours × type de programme** : il faut une table testée (2 à 6 jours × 4 types) et un test qui génère toutes les combinaisons.
- **Statistiques et records avec du cardio** : le code suppose des kg et des répétitions. À isoler, et tester les écrans Progrès.
- **Besoins en matériel des 225 exercices** : erreurs possibles. Liste générée puis relue, avec un test « aucun exercice proposé sans son matériel ».
- **Charges de départ estimées** : prudence (−10 %, arrondi vers le bas). Seulement pour le même mouvement, pas d'un exercice à l'autre.
- **Plus de réglages = plus complexe** : tout est sur « auto » par défaut, et regroupé dans « Mes préférences ».

## Points de décision (Jérémy)
- Valider le plan et l'ordre des lots.
- Publication par lot (3 versions) ou tout ensemble.
- Questions ouvertes : voir le message du 04/12 ; les réponses seront notées dans `docs/DECISIONS.md`.

## Modèles prévus
- Conception du moteur, arbitrages, relecture : modèle principal (Opus).
- Tests de chaque lot et liste des besoins en matériel des exercices : sous-agent Sonnet (travail borné), relu par le modèle principal.
- Audit d'interface : script `app/_apercu/audit.js` (aucun modèle).
