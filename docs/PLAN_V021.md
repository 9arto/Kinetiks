# Plan v0.21.0 — Séance ensemble (validé le 07/12/2026, sans le direct)

**Fait le 07/12/2026 (v0.21.0).** Voir `docs/SUIVI.md`.

## Invitation = post du fil (aucune règle Firebase à changer)
- `K.cloud.post(club, { pseudo, type: 'invite', text: 'Invitation : séance X jeudi 10 déc. à 18 h', data: { dayName, date, time, to: [uids] (vide = tout le club), items: [{exId, role, sets, min, max, rest, rir}] } })`.
- `text` rempli pour que les anciennes versions affichent quelque chose.
- Réponse : `K.cloud.react(club, postId, 'oui' | 'non')` (les règles n'autorisent que sa propre réaction).
- Le fil est limité aux 30 derniers posts : ajouter dans `K.cloud.watch` (`js/club/firebase.js`) une 5e écoute `where('type','==','invite')` + limit 20, sans orderBy (pas d'index à créer). Ajouter la même chose à `tests/cloud_fake.js`.
- Partagé : exercices et séries seulement, jamais le poids du corps ni la santé.

## Chez celui qui reçoit
- Nouveau champ `p.together = [{ id, date, from, fromName, dayName, items, applied }]` (max 10, dates passées supprimées). À ajouter à la liste blanche de `profiles.normalize`.
- « J'y vais » : si la date tombe cette semaine, application tout de suite ; sinon au début de la semaine concernée (`sync(p)` au rendu d'Aujourd'hui).
- Application : jour du programme prévu ce jour-là. S'il n'y en a pas, prendre une séance pas encore faite et la déplacer avec `K.tweaks.moveToday(p, dayId, wd)`. Puis `K.tweaks.setEdit(p, dayId, items, 'once', 'ami')` avec un nom « X (avec Max) ».
- Il faut étendre `setEdit`, `effective` et `profiles.normalize` (dayEdits) pour accepter `source: 'ami'`, `name` et `with`.
- Les charges sont calculées par `K.sessions.suggest`, donc ce sont les siennes. Les exercices évités ou touchés par une douleur sont signalés dans l'aperçu.

## Écrans
- Envoyer : bouton « Faire avec un ami » (carte séance d'Aujourd'hui et jours d'Entraînement). Fenêtre : membres (ou tout le club), jour, heure facultative, mot, aperçu des exercices.
  - Si la date tombe cette semaine, la séance passe aussi à ce jour pour l'expéditeur (`moveToday`).
  - Sans club : renvoyer vers l'onglet Club.
- Recevoir : carte dans Aujourd'hui (Voir la séance / J'y vais / Pas dispo) et carte « invite » dans le fil (`feedView`, `js/tabs/club.js`), avec les réponses (« Max vient »).
- `K.club.refresh` : redessiner aussi Aujourd'hui quand les invitations changent, si aucune fenêtre n'est ouverte.

## Tests
- `tests/v021_test.js` avec le faux serveur : invitation, réponse, application cette semaine et semaine suivante, jour de repos, données intactes, invitation passée ignorée, membre parti.
- Ajouter v021 à `.github/workflows/pages.yml`.
- Puis tout `docs/VERIFS.md`.
