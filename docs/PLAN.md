# Plan de reprise Kinetiks — option B, ajusté le 03/12/2026 (à valider)

## Objectif
Obtenir une appli de musculation **qui marche sur téléphone**, installable sur l'écran d'accueil, puis l'enrichir par étapes, sans jamais repartir d'un fichier cassé.

## Trois options de départ
| Option | Principe | + | − |
|---|---|---|---|
| **A. Récupérer la version complète** auprès de l'ami (fichier entier ou conversation IA d'origine) | on répare/termine l'existant | rapide si elle existe ; respecte son travail | peut ne pas exister ; code IA monolithique, qualité inconnue |
| **B. Reconstruire le JS** sur le squelette existant (CSS + HTML gardés) | même look, logique réécrite proprement | garde l'identité visuelle ; contrôle total | ~2-4 sessions ; on réinvente ce qui manque |
| **C. Refaire de zéro** en appli moderne multi-fichiers | architecture propre | le plus solide à long terme | le plus long ; on jette le design existant |

**Recommandation : A si possible (5 min de message à l'ami), sinon B.** B garde le design (qui est la partie réussie) et découpe le code en fichiers pour que ça ne casse plus jamais. C n'apporte pas assez de plus que B pour justifier de jeter le design.

## Étapes (option B, ou A en cas de récupération partielle)
| # | Étape | Livrable | Modèle |
|---|---|---|---|
| 0 | Sauvegarde + audit | `original/`, `sauvegardes/`, `docs/AUDIT.md` | ✅ fait |
| 1 | Structure du projet : découper en `index.html` + `css/` + `js/` (un fichier par onglet), PWA (icône, hors-ligne) | appli vide qui s'ouvre, onglets cliquables | ✅ 03/12 |
| 2 | Socle : onboarding, profils, sauvegarde locale, import/export JSON, mode démo | on crée un profil et il reste après fermeture | ✅ 03/12 |
| 3 | **Moteur de programme déterministe** (règles par style × niveau × fréquence × équipement, base d'exercices gratuite free-exercise-db) | programme de la semaine généré | ✅ 03/12 |
| 3b | IA Gemini (décision du 03/12) : conseils et ajustements du programme, clé saisie dans le profil, noms de modèles vérifiés | bouton « demander au coach » | ✅ 03/12 |
| 4 | Onglet Séance : saisie des séries, minuteur de repos, historique, progression de charge | une séance complète enregistrée | ✅ 03/12 |
| 5 | Stats : volume, records, courbe de poids, graphiques | onglet Stats rempli | ✅ 03/12 |
| 6 | Planche anatomique SVG (muscles ciblés surlignés) + fiches exercices animées | visuels dans les cartes | ◐ bibliothèque faite ; schémas muscles via GymFit |
| 8 | Club entre potes : serveur gratuit **Firebase** + comptes email | fil, planning, classement, en séance | ✅ 03/12 (code + faux serveur) ; reste : vrai projet Firebase |
| 8b | Extras : disques, échauffement, écran allumé, mensurations/photos, semaine allégée, rappel de sauvegarde | — | ✅ 03/12 |
| 8c | % de gras (US Navy), photos des mouvements, journal alimentaire + scan, compteur de reps caméra | — | ✅ 03/12 (v0.7) |
| 8d | Nutrition reliée au profil (objectifs, Ciqual, conseils, journée type), import Santé iPhone, forme du jour, agenda .ics | — | ✅ 03/12 (v0.8) |
| 8e | Écran Aujourd'hui, accueil guidé 7 écrans, repas en 1 geste, J'ai X minutes, douleurs, exercices aimés/évités, forme → séance adaptée, cycles, bilan du dimanche, mode clair | — | ✅ 03/12 (v0.9) |
| 9 | Tests sur iPhone en priorité (Safari, installé sur l'écran d'accueil), mise en ligne (GitHub Pages ou Netlify, gratuit) | lien à envoyer à l'ami | Sonnet |

Chaque étape se termine par : test dans le navigateur, copie datée dans `sauvegardes/`, mise à jour de `docs/SUIVI.md`.

## Risques et points de décision
- **Le Club** est la seule fonction qui nécessite un serveur, des comptes et de la maintenance. Décision à prendre avant l'étape 8 (on peut lancer tout le reste sans).
- **Body scan** : si l'idée est d'estimer le % de gras par photo, c'est peu fiable scientifiquement ; un suivi mensurations + photos de progression est plus honnête.
- **Conseils santé/nutrition** : rester sur des recommandations générales ; éviter de présenter l'IA comme un coach médical.
- **Qui maintient ?** L'ami pourra-t-il modifier l'appli lui-même ? Ça change le choix techno (rester en HTML/JS simple = plus accessible).
- **Coût** : tout le plan est gratuit sauf l'IA (clé Gemini : niveau gratuit limité) et GymFit (à éviter).
