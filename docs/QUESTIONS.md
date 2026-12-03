# Questions ouvertes

- Nombre d'utilisateurs et nom définitif de l'appli : à confirmer avant mise en ligne (étape 9).
- Hébergement : GitHub Pages ou Netlify (gratuit) — à décider à l'étape 9.
- GymFit : CORS non confirmé (pré-vérification OK pour X-API-Key, mais aucun en-tête Access-Control-Allow-Origin vu sans clé). À tester avec une vraie clé ; si bloqué → petit relais gratuit (Cloudflare Worker).
- Gemini : vrai test avec la clé de l'ami (bouton « Tester » dans Exos & Profil). Si Google refuse l'appel depuis le navigateur → même solution de relais que GymFit.
- Animations d'exercices : GymFit v2 n'en a pas. Option gratuite : images de free-exercise-db (anglais, licence libre) — à décider.
- Club : projet Firebase à créer par Jérémy ou l'ami (`docs/CLUB_FIREBASE.md`), puis donner la configuration Web (non secrète). Règles `firebase/firestore.rules` pas encore vérifiées sur un vrai projet.
- Écran allumé (Wake Lock) : à vérifier sur iPhone (iOS 16.4+ ; peut ne pas marcher dans l'appli installée sur certaines versions).
- Compteur caméra et scanner : à essayer sur iPhone (autorisation caméra, vitesse du détecteur, fiabilité réelle). Seuils d'angle à ajuster après essai si les reps sont mal comptées.
- Import Santé : à essayer avec un vrai export d'iPhone (taille, temps de lecture, formats). Le Raccourci (`docs/RACCOURCI_SANTE.md`) n'a pas pu être créé ni testé ici : noms d'actions à confirmer.
- Alternatives Open Food Facts (meilleur Nutri-Score) : serveur indisponible le jour du test, à revérifier.
- Agenda `.ics` : à vérifier sur iPhone (téléchargement puis « Ajouter tout »).
- Vibration iPhone : astuce de l'interrupteur (iOS 18+), à confirmer sur un vrai iPhone ; sans effet sur les versions plus anciennes.
- Listes d'exercices à risque par douleur : choix prudents faits par Claude, à faire relire si l'ami connaît un kiné.
