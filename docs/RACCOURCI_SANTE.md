# Envoyer les données de l'appli Santé vers Kinetiks

Un site web ne peut pas lire l'appli Santé directement : Apple réserve cet accès aux applis de l'App Store.
Il y a donc deux façons de faire. Dans les deux cas, **rien n'est envoyé sur internet** : tout reste sur le téléphone.

---

## 1. Tout l'historique (à faire une fois, ~5 min)
1. Ouvrir l'appli **Santé**, puis toucher sa **photo de profil** (en haut à droite).
2. Tout en bas : **Exporter toutes les données de santé** → **Exporter**. Ça peut prendre de 1 à 5 minutes.
3. Choisir **Enregistrer dans Fichiers** (par exemple dans *Sur mon iPhone*).
4. Dans Kinetiks : **Exos & Profil → Données Santé → Importer → Choisir export.zip**.
5. Garder l'écran allumé pendant la lecture. Un gros export (plusieurs centaines de Mo) peut prendre 1 à 2 minutes.

Ce qui est récupéré (3 dernières années pour le poids, le % de gras et le tour de taille ; 400 jours pour le reste) :

| Donnée Santé | Utilisation dans Kinetiks |
|---|---|
| Poids | ajouté à l'historique, seulement les jours sans pesée saisie dans l'appli |
| % de graisse corporelle | remplit le % de gras du profil s'il est vide (calcul plus juste du métabolisme) |
| Tour de taille | ajouté aux mensurations |
| Pas, énergie active | niveau d'activité réel pour les calories |
| Sommeil, FC au repos, VFC | « forme du jour » |

Les pas comptés à la fois par l'iPhone et par la montre ne sont **pas additionnés** : on garde la source la plus complète de chaque jour.

---

## 2. Les pas du jour en 1 toucher (v0.18.8, le plus simple)
Le même guide est dans l'appli : toucher l'anneau **Pas** d'Aujourd'hui sans avoir lancé le raccourci.

### Créer le raccourci (une fois, 2 min)
1. Appli **Raccourcis** → **+**, nom « Pas → Kinetiks ».
2. Action **Rechercher des échantillons de santé** : type **Pas**, filtre **Date de début est aujourd'hui**, **Regrouper par : Jour**.
3. Action **Texte** : écrire `pas;aujourd'hui;` puis insérer la variable **Échantillons de santé** (l'unité « pas » et les espaces sont acceptés).
4. Action **Copier dans le presse-papiers**.

### Tout seul chaque jour (facultatif)
Raccourcis → **Automatisation** → **+** → **Heure de la journée** (ex. 20 h) → **Exécuter immédiatement** → « Pas → Kinetiks ».

### L'utiliser
Dans Kinetiks, toucher l'anneau **Pas** → l'iPhone affiche une bulle **Coller** → toucher. Les pas sont importés sans autre fenêtre.

À vérifier sur l'iPhone : le déclencheur « Quand l'app est ouverte » des automatisations accepte peut-être Kinetiks installée sur l'écran d'accueil (pas sûr pour une appli web) ; si oui, les pas seraient copiés à chaque ouverture.

---

## 3. Plusieurs valeurs avec un Raccourci complet (facultatif)
Ce raccourci copie tes dernières valeurs ; tu les colles ensuite dans Kinetiks.
Les noms des actions peuvent varier légèrement selon la version d'iOS.

### Créer le raccourci (une fois)
1. Ouvrir l'appli **Raccourcis**, toucher **+**, puis nommer le raccourci « Santé → Kinetiks ».
2. Ajouter l'action **Rechercher des échantillons de santé** :
   - Type : **Pas** ;
   - filtre : **Date de début** « est dans les derniers » **7 jours** ;
   - **Regrouper par : Jour** (pour avoir un total par jour) ;
   - Trier par **Date de début**.
3. Ajouter **Répéter avec chaque élément**. À l'intérieur, ajouter **Texte** et écrire :
   `pas;` + la variable **Date de début** + `;` + la variable **Valeur**.
   Touche la variable *Date de début* → **Format de date : ISO 8601**.
4. Après **Fin de la répétition**, ajouter **Combiner le texte** → séparateur **Nouvelles lignes**.
5. Recommencer les étapes 2 à 4 pour chaque donnée voulue, avec le bon mot en tête de ligne :

   | Type dans Santé | Mot à écrire | Regrouper par jour ? |
   |---|---|---|
   | Poids | `poids` | non |
   | Graisse corporelle | `gras` | non |
   | Tour de taille | `taille` | non |
   | Pas | `pas` | **oui** |
   | Énergie active | `actif` | **oui** |
   | Fréquence cardiaque au repos | `repos` | non |
   | Variabilité de la fréquence cardiaque | `vfc` | non |

6. Ajouter **Texte** qui rassemble tous les blocs « Texte combiné » (un par ligne), puis **Copier dans le presse-papiers**.
7. (Facultatif) Ajouter **Ouvrir les URL** avec l'adresse de Kinetiks pour l'ouvrir directement.

À la première exécution, iOS demande l'autorisation de lire chaque type de donnée : réponds **Autoriser**.

### L'utiliser
1. Lancer le raccourci (ou l'ajouter à l'écran d'accueil ou à une automatisation quotidienne).
2. Dans Kinetiks : **Exos & Profil → Données Santé → Mettre à jour → 📋 Coller → Importer le texte**.

### Format accepté (si tu veux écrire à la main)
Une ligne par valeur : `type;date;valeur`, par exemple :

```
poids;2026-12-03;80,4
pas;2026-12-02;8450
sommeil;2026-12-03;7,5
repos;2026-12-03;56
```

- Dates acceptées : `2026-12-03`, `03/12/2026`, `3 déc. 2026 à 07:10`.
- Virgule ou point pour les décimales.
- Sommeil en heures.
- % de gras en `18` ou en `0,18`.

Le sommeil est plus simple à récupérer par l'export complet (étape 1) : dans un raccourci, il faut calculer les durées soi-même.

---

## Confidentialité
- Les données Santé restent dans le navigateur du téléphone.
- Elles sont **exclues de la sauvegarde en ligne du Club** et ne sont jamais visibles des amis.
- Le coach IA (Gemini) ne reçoit que des **moyennes** sur 14 jours (pas, sommeil, FC au repos) et la forme du jour.
- **Exos & Profil → Données Santé → Effacer** les supprime (les pesées déjà ajoutées à l'historique restent).
