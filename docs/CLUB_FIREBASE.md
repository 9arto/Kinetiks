# Activer le Club : créer le serveur Firebase (une seule fois, ~15 min)

À faire **une seule fois**, par une seule personne (celle qui « possède » le Club).
Ensuite, chaque ami crée simplement son compte dans l'onglet Club de l'appli.

Coût : **gratuit** (formule « Spark », sans carte bancaire). Pour un groupe d'amis,
on reste très loin des limites gratuites (50 000 lectures et 20 000 écritures par jour).

---

## 1. Créer le projet
1. Aller sur **https://console.firebase.google.com** et se connecter avec un compte Google.
2. **Créer un projet** → nom : `kinetiks` (ou autre) → Continuer.
3. Google Analytics : **désactiver** (inutile ici) → Créer le projet.

## 2. Ajouter l'appli Web et récupérer la configuration
1. Sur la page du projet, cliquer sur l'icône **`</>`** (Web).
2. Surnom : `Kinetiks` → **ne pas** cocher « Firebase Hosting » → Enregistrer.
3. Firebase affiche un bloc `const firebaseConfig = { apiKey: …, authDomain: …, projectId: …, … }`.
4. **Copier ce bloc** (ou le retrouver plus tard : roue dentée → Paramètres du projet → Vos applications).
5. L'envoyer à Claude, ou le coller soi-même dans `app/js/club/config.js` à la place de `K.CLOUD_CONFIG = null;` :
   ```js
   K.CLOUD_CONFIG = {
     apiKey: '…',
     authDomain: '…firebaseapp.com',
     projectId: '…',
     appId: '…'
   };
   ```
   > Ces valeurs **ne sont pas secrètes** (elles sont visibles par tout visiteur de l'appli, c'est normal chez Firebase).
   > La protection, ce sont les **règles** de l'étape 4.

## 3. Activer la connexion par email
1. Menu de gauche : **Créer → Authentication** → Commencer.
2. Onglet **Mode de connexion** → **Adresse e-mail/Mot de passe** → Activer (la 1ʳᵉ ligne seulement) → Enregistrer.

## 4. Créer la base de données et coller les règles
1. Menu : **Créer → Firestore Database** → Créer une base de données.
2. Emplacement : **`eur3 (Europe)`** ou `europe-west9 (Paris)` — ce choix est **définitif**.
3. Mode : **production** → Créer.
4. Onglet **Règles** → tout effacer → coller **tout le contenu** du fichier `firebase/firestore.rules` → **Publier**.

### Mettre à jour les règles (nécessaire avec la v0.37)
1. Même onglet **Règles**. **Avant d'effacer**, copier l'ancien texte dans une note : c'est le retour en arrière.
2. Tout effacer → coller le nouveau contenu de `firebase/firestore.rules` → **Publier**.
   Si Firebase affiche une erreur en rouge, ne pas publier : envoyer une capture à Claude.
3. Vérifier dans l'appli : ouvrir le fil du Club, mettre une réaction, partager une séance.
4. Si « Accès refusé » apparaît : recoller l'ancien texte et publier.

## 5. Autoriser l'adresse où l'appli est en ligne
Le Club **ne marche pas** en ouvrant le fichier `index.html` directement (adresse `file://`).
Il faut une vraie adresse web, par exemple GitHub Pages (`https://9arto.github.io`).
1. **Authentication → Paramètres → Domaines autorisés** → Ajouter un domaine.
2. Mettre le domaine **sans** `https://` ni chemin : `9arto.github.io`.
   (`localhost` est déjà autorisé pour les essais sur ordinateur.)

## 6. Vérifier
1. Ouvrir l'appli en ligne → onglet **Club** → Créer un compte.
2. **Créer un club** → **Inviter** : le code à 8 caractères s'affiche ; l'envoyer aux amis.
3. Chaque ami : Club → Créer un compte → **Rejoindre** avec le code.

## 7. (Conseillé) Limiter la clé au site de l'appli — 2 minutes
La clé de `config.js` n'est pas secrète, mais sans limite n'importe quel site peut s'en servir pour parler à votre projet. On la réserve à l'adresse de l'appli.
1. Aller sur **https://console.cloud.google.com/apis/credentials** (même compte Google que Firebase).
2. En haut, choisir le projet **kinetiks-b7c8d**.
3. Dans « Clés API », cliquer sur la clé nommée **Browser key (auto created by Firebase)** (celle qui commence par `AIzaSyAn0R…`).
4. **Restrictions relatives aux applications** → cocher **Sites Web**.
5. **Ajouter** ces 3 adresses, une par une :
   - `https://9arto.github.io/*`
   - `https://kinetiks-b7c8d.firebaseapp.com/*`
   - `http://localhost:8775/*` (pour les essais de Claude sur l'ordinateur)
6. Ne rien changer dans « Restrictions relatives aux API ». **Enregistrer**.
7. Attendre ~5 minutes, puis ouvrir l'onglet Club de l'appli : il doit marcher comme avant.
   - S'il affiche une erreur « API key… referer blocked » : une adresse est mal tapée (vérifier le `/*` à la fin).
   - Pour annuler : revenir sur la clé et cocher **Aucune**.

---

## En cas de problème
| Message | Cause probable | Solution |
|---|---|---|
| « Domaine non autorisé » | étape 5 oubliée | ajouter le domaine |
| « Accès refusé » / permission | règles non publiées | refaire l'étape 4, point 4 |
| « Connexion par e-mail désactivée » | étape 3 oubliée | activer Email/Mot de passe |
| L'onglet Club dit « pas encore configuré » | `config.js` vide ou ancienne version en cache | vérifier `config.js`, puis recharger 2 fois l'appli |

## Ce qui est stocké sur le serveur (et rien d'autre)
- Le compte (email, pseudo), géré par Google.
- Pour chaque club : la liste des membres, leurs stats de la semaine, le planning, le fil (séances, records, réactions).
- La **sauvegarde en ligne** (si activée) : profils et séances, **sans** la clé IA, **sans** l'historique du coach, **sans** les photos.
- Les **photos ne quittent jamais le téléphone**.

**Supprimer son compte** (v0.37) : Club → réglages → Supprimer mon compte, avec son mot de passe. Efface le compte, la sauvegarde en ligne, la fiche, les messages, les réactions et les défis. Reste sur le serveur : le nom du club. Se déconnecter d'abord sur ses autres appareils, sinon l'un d'eux peut renvoyer une sauvegarde pendant 1 h au plus.
