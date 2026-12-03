# Audit Kinetiks — 03/12/2026

Fichier audité : `original/kinetiks_original.html` (copie exacte de celui reçu, 27 995 octets, 604 lignes).

## Verdict
**L'appli n'est pas « cassée » : elle est incomplète.** Le fichier s'arrête net au milieu du code, à la ligne 604, sur `/* ===== 3.` (début de la section 3 du programme). Il manque environ 85-90 % du code JavaScript : toute la logique de l'appli.

Cause la plus probable : le fichier a été généré par une IA (Gemini / ChatGPT / Claude) et la réponse a été **coupée par la limite de longueur** de l'IA, ou mal copiée. Indices : numérotation des sections « 1. 2. 3. » typique d'une génération IA, coupure en plein commentaire, pas de balise de fin `</script></body></html>`.

## Ce qu'on voit à l'écran
- Barre du haut (logo K, bouton Spotify, bouton Profil) et barre d'onglets du bas : affichées (c'est du HTML/CSS pur).
- Zone centrale : **noire, vide**.
- **Aucun bouton ne marche** : tous appellent des fonctions qui n'existent pas.
- L'écran d'accueil (onboarding) ne s'ouvre jamais.

## Pourquoi, techniquement
1. **Commentaire jamais fermé** (`/* ...` sans `*/`) → erreur de syntaxe → le navigateur rejette **tout** le bloc de script, y compris les 60 lignes correctes du début.
2. **Balises de fin absentes** : `</script>`, `</body>`, `</html>`.
3. **9 fonctions appelées par les boutons, 0 définies** : `switchTab`, `startQuickDemo`, `completeOnboarding`, `importBackupJSON`, `openProfileSwitcher`, `openSpotify`, `adjustTimer`, `stopTimer`, `closeSheet`. Seules 3 petites fonctions de stockage de clés existent.
4. Rien n'affiche le contenu de `#app` (rendu des onglets absent).

## Ce qui est récupérable (≈ 10-15 % du projet)
| Partie | État | Qualité |
|---|---|---|
| CSS / charte visuelle (sombre, accent ambre #E5A00D, mobile-first) | complet | bon, propre, cohérent |
| Squelette HTML (en-tête, 5 onglets, minuteur, panneau, onboarding) | complet | bon |
| Formulaire d'onboarding (sexe, âge, taille, poids, % gras, niveau, fréquence, 8 styles, 3 équipements) | complet | bon |
| `SafeStorage` (sauvegarde locale avec secours mémoire) | complet | bon |
| Config des services externes | complet | à vérifier (voir plus bas) |
| Logique : programme, séance, club, stats, scan, IA, anatomie | **absente** | — |

## Fonctions prévues (déduites du CSS et du HTML)
- **Programme** : jours de la semaine, cartes d'exercices avec planche anatomique SVG (muscles ciblés), tags, ordre modifiable, schéma séries×reps, explication du coach, « conseil pro », trajectoire de progression, propositions de l'IA à valider, macros nutrition.
- **Séance** : séries en direct, réglage charge +/-, cases validées, minuteur de repos flottant (±15 s).
- **Club** : amis « en ligne », planning hebdo partagé, fil d'actu avec photos.
- **Scan & Stats** : indicateurs (KPI), « body scan », graphiques.
- **Exos & Profil** : fiche exercice avec animation (GIF / images / vidéo), quota d'API, clés API, profils multiples, import/export JSON.
- Bouton Spotify, météo (Open-Meteo).

## Points faibles et risques du projet tel que conçu
1. **Contradiction « Club entre potes » / « Données 100 % privées sur cet appareil »** : un fichier HTML seul stocke tout dans le téléphone. Il ne peut **pas** partager un planning ou un fil d'actu entre plusieurs personnes. Le Club exige un serveur (ex. Supabase ou Firebase, gratuits à petite échelle) ou doit être abandonné/simplifié.
2. **Modèle IA `gemini-3.8-flash`** : nom non vérifié, probablement inventé par l'IA génératrice. Les deux autres noms (`gemini-flash-latest`, `gemini-flash-lite-latest`) sont des alias plausibles. À vérifier sur la doc Google.
3. **GymFit API (`api.gymfit-api.com`)** : service payant/à quota (1 000 appels/mois), non vérifié. Les autres sources sont gratuites et connues : ExerciseDB open-source, free-exercise-db (GitHub), Open-Meteo.
4. **Clé Gemini stockée dans le navigateur** : acceptable pour un usage perso, **pas** pour une appli distribuée (n'importe qui peut la lire).
5. **Un seul fichier HTML géant** : c'est justement ce qui a provoqué la coupure. Un projet de cette taille (~4 000-6 000 lignes estimées) doit être découpé en plusieurs fichiers.
6. **`user-scalable=no`** : empêche de zoomer, mauvais pour l'accessibilité (mineur).
7. **Données locales uniquement** : si le cache Safari est vidé, ou après ~7 jours sans ouvrir sur iPhone (règle Safari pour les sites non installés), tout peut disparaître. Il faut l'export JSON + installation en « appli écran d'accueil » (PWA).
8. Promesse « 90 % déterministe + 10 % IA » : bonne idée (moins cher, plus fiable), mais **tout le moteur déterministe est dans la partie manquante**.
