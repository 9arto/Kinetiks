# Questions ouvertes

- **Nutrition gardée 60 jours seulement** (25/12/2026) : le journal alimentaire (`food.js`) et les compléments (`engine/supp.js`) effacent au-delà (`KEEP_DAYS`). Contraire à « ne jamais perdre les données ». Proposition : garder le détail 60 jours et les totaux de chaque jour sans limite (peu de place). À décider par Jérémy.
- v0.37 : à essayer dans le Club sur iPhone avec les règles publiées le 25/12/2026 (partager une séance, réagir, défi) ; suppression du compte à essayer avec un compte d'essai.

- Nombre d'utilisateurs et nom définitif de l'appli : à confirmer avant mise en ligne (étape 9).
- GymFit : CORS non confirmé (pré-vérification OK pour X-API-Key, mais aucun en-tête Access-Control-Allow-Origin vu sans clé). À tester avec une vraie clé ; si bloqué → petit relais gratuit (Cloudflare Worker).
- Gemini : vrai test avec la clé de l'ami (bouton « Tester » dans Exos & Profil). Si Google refuse l'appel depuis le navigateur → même solution de relais que GymFit.
- Club : projet Firebase à créer par Jérémy ou l'ami (`docs/CLUB_FIREBASE.md`), puis donner la configuration Web (non secrète). Règles `firebase/firestore.rules` pas encore vérifiées sur un vrai projet.
- Écran allumé (Wake Lock) : à vérifier sur iPhone (iOS 16.4+ ; peut ne pas marcher dans l'appli installée sur certaines versions).
- Compteur caméra et scanner : à essayer sur iPhone (autorisation caméra, vitesse du détecteur, fiabilité réelle). Seuils d'angle à ajuster après essai si les reps sont mal comptées.
- Import Santé : à essayer avec un vrai export d'iPhone (taille, temps de lecture, formats). Le Raccourci (`docs/RACCOURCI_SANTE.md`) n'a pas pu être créé ni testé ici : noms d'actions à confirmer.
- Alternatives Open Food Facts (meilleur Nutri-Score) : serveur indisponible le jour du test, à revérifier.
- Agenda `.ics` : à vérifier sur iPhone (téléchargement puis « Ajouter tout »).
- Vibration iPhone : astuce de l'interrupteur (iOS 18+), à confirmer sur un vrai iPhone ; sans effet sur les versions plus anciennes.
- Listes d'exercices à risque par douleur : choix prudents faits par Claude, à faire relire si l'ami connaît un kiné.
- Défis du Club et nouvelles règles `challenges` : à tester sur le vrai projet Firebase (règles publiées le 25/12/2026).
- Image de séance : partage direct vers Instagram selon la version d'iOS ; sinon « Enregistrer dans Photos ». À essayer.
- Notification push « nouvelle version » (même appli fermée) : possible plus tard via Firebase Cloud Messaging une fois le projet Firebase du Club créé. À décider.
- Bandeau de mise à jour : à vérifier sur iPhone à la prochaine publication.
- Unités d'aliments : poids moyens à confirmer à l'usage (ex. œuf 50 g, banane 120 g, pot 125 g). Faut-il un choix de taille (petit/moyen/gros) ?
- Douleurs / problèmes de santé : listes à faire relire par un kiné ; autres cas à ajouter ? (grossesse, prothèse de hanche/genou, asthme…)
- Coach IA v0.12 : vérifier avec la vraie clé que Gemini respecte le format des propositions (carte Appliquer/Refuser). S'il invente souvent des exercices, l'appli les ignore, mais il faudra peut-être resserrer la consigne.
