# Décisions

- **25/12/2026 — Nutrition : détail des aliments 60 jours, puis total de chaque jour gardé sans limite (accord de Jérémy).** Raison : ne jamais perdre les données ; le détail complet pendant des années prendrait trop de place, les totaux de 10 ans font environ 330 Ko. Eau et compléments : gardés sans limite.
- **25/12/2026 — La barre du bas reste transparente (décision de Jérémy).** Elle fait partie du design Liquid Glass : ne plus proposer de la rendre opaque.
- **25/12/2026 — Calendrier à la place de l'historique, en mois et en année (décision de Jérémy).**
- **25/12/2026 — « Annuler » après une suppression plutôt qu'une question avant.** Raison : on confirme sans lire ; revenir en arrière protège mieux. Le compte Club, lui, demande le mot de passe car rien ne peut le ramener.
- **25/12/2026 — Les photos se copient à part (zip), jamais dans la sauvegarde en ligne.** Raison : elles ne quittent le téléphone que si la personne enregistre elle-même la copie.

- **18/12/2026 — Barre du bas : elle rétrécit, elle ne se replie pas en rond.** Choix de Jérémy : garder tous les onglets visibles en défilant (v0.36.1). Le rond façon Apple (v0.36.0) est abandonné.
- **18/12/2026 — Coque native mise de côté (décision de Jérémy).** Essai réussi (9 tests sur 9) mais gain visuel modeste face au coût (99 $/an, fabrication sur les Mac de GitHub, pas d'Xcode 26 sur le Mac de Jérémy, 2 choses à maintenir). On continue sur l'appli web seule. L'essai (`9arto/kinetiks-ios`, dossier `Kinetiks-iOS`) reste prêt à reprendre : nouveau Mac, App Store, ou si Safari apprend à déformer l'arrière-plan.
- **17/12/2026 — Essai d'une coque iPhone native (Liquid Glass d'Apple).** Safari ne sait pas déformer l'arrière-plan : le vrai verre demande du natif. Essai gratuit demandé par Jérémy : onglets, rond du profil et bandeau en composants Apple, contenu = le site en ligne, inchangé. Fabriqué par GitHub (le Mac de Jérémy ne peut pas lancer Xcode 26). Compte Apple (99 $/an) seulement si l'essai convainc ; la version web reste la base commune.
- **09/12/2026 — Glow-up v0.31 « Liquid Glass » (maquette C choisie par Jérémy).** Verre seulement sur ce qui flotte (onglets, boutons ronds, repos), contenu à plat : le verre partout brouille la lecture. Pas de verre teinté ni de dégradé orange (Jérémy). L'orange reste sur les infos utiles (muscles, séries, jour, série en cours). Indicateur de charge seulement quand ça change (pas de « comme d'habitude »). Le repos démarre en pastille et s'ouvre en grand au toucher. Dessin recadré par un cadre calculé (CSS) plutôt qu'en retouchant les 811 fichiers : sinon il fallait vider le cache des images (~8 Mo à retélécharger par chaque personne). Précédent / Suivant passés en ronds à côté de « Série faite » pour laisser la place au dessin.
- **09/12/2026 — Mode clair : un seul orange (#F0A30A), texte noir, dessins graphite.** Jérémy trouvait le marron (#8F5300), puis l'orange brûlé, moches : 2 oranges = pas uniforme. L'orange vif reste sur les surfaces (boutons, anneaux, pastilles, onglet actif) avec un texte foncé dessus (8:1) ; le texte « en couleur » passe par `--accent-ink`, noir (#1C1D20) en clair, car l'orange sur fond clair n'atteint que 2:1. Dessins des exercices en graphite (#2B2C30) en clair : en orange ils se voyaient mal. Cardio réglé dans « Mes préférences ».
- **09/12/2026 — Découverte de l'appli : écran final « Ton appli » + astuces au premier usage** (option C), plutôt qu'une visite guidée d'affilée. Raison : une info à la fois, au moment où elle sert ; une visite d'affilée se passe sans lire. Une astuce vue n'est plus jamais reproposée. Onglets Nutrition et Club choisis oui/non dès l'accueil (masqués sans rien effacer). Régime/aliments évités/repas déplacés dans « Complète ton profil » pour alléger l'accueil.
- **03/12/2026 — Option B : reconstruire la logique sur le squelette existant.** Raison : la version complète est perdue (confirmé par l'ami). On garde le design CSS/HTML, on réécrit le JS en plusieurs fichiers.
- **03/12/2026 — Club reporté** en fin de projet (pas de serveur au départ). Raison : seule fonction qui exige serveur + comptes ; on livre d'abord l'appli perso.
- **03/12/2026 — iPhone en priorité** (Safari, appli installée sur l'écran d'accueil). Android doit marcher mais n'est pas la cible de test.
- **03/12/2026 — IA Gemini dès le début**, avec la clé de l'ami saisie dans l'appli. Le coach reste à base de règles ; l'IA ajoute conseils/ajustements. Noms de modèles à vérifier sur la doc Google avant de coder.
- **03/12/2026 — Maintenance via Claude** (personne ne code) : code simple, commenté en français, fichiers courts, pas d'outil de compilation.
- **03/12/2026 — Base d'exercices locale en français** (90 exercices) plutôt que free-exercise-db chargée en ligne. Raison : fonctionne hors-ligne, en français, contrôle des consignes. Les images/animations (étape 6) pourront venir de free-exercise-db.
- **03/12/2026 — Programme modifiable mais pas écrasé** : un changement de profil affiche un bandeau ; la régénération demande confirmation si le programme a été modifié.
- **03/12/2026 — GymFit API intégrée** (demande de l'ami, plan gratuit). Doc vérifiée : `https://api.gymfit-api.com/v2`, en-tête `X-API-Key`, 1 000 req/mois, 30/min, usage non commercial. Pas de photos/GIF en v2 : uniquement schémas SVG des muscles (couleurs réglables) + fiches détaillées (consignes, erreurs, alternatives, 5 800 exos). Choix : hybride — la base locale garde la génération du programme (hors-ligne, sans quota), GymFit enrichit. Clé saisie dans l'appli, stockée sur le téléphone, exclue des exports. Si un jour usage commercial → plan Starter 9 $/mois.
- **03/12/2026 — Avant mise en ligne : appli complète d'abord** (demande de Jérémy). Le dépôt GitHub `9arto/Kinetiks` est relié mais rien n'est envoyé ; envoi seulement après accord explicite.
- **03/12/2026 — Coach IA : conseiller, jamais auteur.** Gemini répond aux questions (analyse de séance, stagnation, adaptation, nutrition) mais ne modifie jamais le programme lui-même. Raison : le moteur à règles reste fiable et testé ; une IA peut se tromper.
- **03/12/2026 — Modèle Gemini choisi automatiquement** (liste des modèles de la clé → « Flash » le plus récent, revu tous les 7 jours ou si le modèle disparaît). Raison : Google renomme souvent ses modèles (3.5 → 3.6 → 3.8 en 2026) ; un nom écrit en dur casserait l'appli.
- **03/12/2026 — Données envoyées au coach** : profil sportif sans prénom, programme, 6 dernières séances. Clé dans l'en-tête, pas dans l'adresse. Avertissement affiché : en gratuit, Google peut relire les échanges.
- **03/12/2026 — Charges proposées par double progression** (toutes les séries au haut de la fourchette → +2,5 kg barre/machine, +2 kg haltères ; sinon même charge, +1 rep). Record = 1RM estimé (Epley), seulement jusqu'à 12 reps.
- **03/12/2026 — Club sur Firebase** (gratuit, formule Spark) plutôt que Supabase. Raison : Supabase met en pause un projet gratuit inactif 7 jours ; Firebase non, et gère le temps réel (« en séance ») sans code serveur. Connexion par **email + mot de passe**. Le code d'invitation (8 caractères) est l'identifiant du club ; un club ne peut pas être listé, seulement ouvert avec son code.
- **03/12/2026 — Club : fil d'activité, planning de la semaine (matin/midi/soir), classement de la semaine, « en séance » en direct.** Publication automatique en fin de séance (désactivable). Partage d'un seul profil de l'appareil.
- **03/12/2026 — Photos de progression uniquement sur le téléphone** (ni export, ni Club, ni coach). Raison : données intimes ; un serveur gratuit n'est pas l'endroit.
- **03/12/2026 — Semaine allégée : suggestion, jamais imposée** (6 semaines d'affilée ou ≥ 2 exercices principaux qui stagnent ; séries ÷ 2, même charge, RIR +2). Raison : preuves limitées sur le moment idéal.
- **03/12/2026 — Rappel de sauvegarde** si aucun export ni sauvegarde en ligne depuis 14 jours (dès 3 séances). Raison : les données ne vivent que dans le navigateur ; Safari peut les effacer.
- **03/12/2026 — Pas de « body scan » par photo** : non fiable. À la place, % de gras estimé par la méthode US Navy (mensurations, ±3-4 points), proposé pour le profil sans l'imposer.
- **03/12/2026 — Ajouts gratuits sans clé** (aucune clé dans le code, dépôt public) : photos free-exercise-db **intégrées à l'appli** (choix de Jérémy : hors-ligne, ~4 Mo) ; journal alimentaire Open Food Facts (journal du jour, 60 jours) ; compteur de reps MediaPipe sur 5 familles de mouvements (squat, fente, pompe, curl, développé), tout calculé dans le téléphone.
- **03/12/2026 — GitHub : dépôt public sur main, sans `original/`** (fichier de l'ami retiré de l'historique et ignoré). Pas de publication (Pages) sans accord.
- **03/12/2026 — Nutrition reliée à tout le profil** (demande de Jérémy) : objectifs explicites dans `p.nutri` ; repères calculés depuis sexe, âge, taille, poids, % de gras, entraînement, pas réels et tendance du poids. Estimations prudentes, affichées avec leur explication ; pas d'avis médical.
- **03/12/2026 — Ciqual (ANSES, Licence Ouverte) intégré à l'appli** plutôt qu'en ligne : hors-ligne, en français, valeurs de référence fiables. Open Food Facts reste pour les produits emballés (code-barres). Site Ciqual en maintenance : fichiers du 03/11/2025 récupérés via un miroir GitHub, à régénérer avec `tools/build_ciqual.py` à la prochaine version.
- **03/12/2026 — Santé iPhone : export zip + Raccourci**, pas d'appli native. Raison : un site ne peut pas lire HealthKit ; une appli App Store coûte 99 $/an et beaucoup de maintenance. Données Santé jamais envoyées (ni Club, ni sauvegarde en ligne), coach = moyennes seulement. Saisies manuelles prioritaires sur les données importées.
- **03/12/2026 — Ajustement des calories : proposé, jamais automatique** (bouton « Appliquer »), au plus tous les 14 jours. Raison : une semaine de rétention d'eau ne doit pas changer l'objectif.
- **03/12/2026 — Forme du jour : indicative** (VFC/FC repos/sommeil vs 30 jours, ou ressenti). Preuves modérées pour l'entraînement guidé par la VFC : simple conseil, le programme n'est pas modifié.
- **03/12/2026 — « Aujourd'hui » remplace l'onglet Programme** (choix de Jérémy) : 5 onglets gardés ; le programme de la semaine s'ouvre depuis Aujourd'hui.
- **03/12/2026 — Cycles proposés avec 1 bouton, jamais imposés** (choix de Jérémy) : 5 semaines (2 volume, 2 intensité, 1 allégée). Raison : périodisation légèrement meilleure pour la force (méta-analyses), sans modèle clairement supérieur.
- **03/12/2026 — Mode clair qui suit le réglage de l'iPhone** (choix de Jérémy), pas de bouton dans l'appli.
- **03/12/2026 — Douleurs : exercices écartés par précaution, pas de diagnostic.** Listes fixes par zone dans `engine/program.js` (`PAINS`) ; message « médecin ou kiné si > 2 semaines ».
- **03/12/2026 — Pas de notifications push** : il faudrait un serveur payant (Firebase Blaze) ; les rappels de l'agenda `.ics` les remplacent.
- **03/12/2026 — Préférences hors de la signature du programme quand elles sont vides** : les programmes existants ne sont pas marqués « à mettre à jour » après la mise à jour de l'appli.
- **03/12/2026 — Mise en ligne sur GitHub Pages** (accord de Jérémy) : https://9arto.github.io/Kinetiks/. GitHub Actions publie seulement le dossier `app/` à chaque envoi sur main. Site public (n'importe qui avec le lien peut l'ouvrir) mais les données restent sur chaque appareil. Raison : gratuit, HTTPS (nécessaire pour la caméra, l'installation et le Club), déjà relié au dépôt.
- **03/12/2026 — Schéma des muscles : formes de react-body-highlighter 2.0.5 (MIT)**, avec l'accord de Jérémy. Raison : plus précis qu'un dessin maison, gratuit, hors ligne, sans clé. ExerciseDB/MuscleWiki écartés (clé payante ou droits flous).
- **03/12/2026 — Interface sans emojis décoratifs** (demande de Jérémy : « faire premium »). Icônes remplacées par des pastilles, du texte ou des symboles typographiques (★ ✓ ✕ →). Exception : réactions du Club.
- **03/12/2026 — Icônes Lucide (licence ISC)**, accord de Jérémy : traits fins monochromes, ~12 Ko, hors ligne.
- **03/12/2026 — Programme partagé par lien sans serveur** : tout le programme est dans le « # » du lien (non envoyé au serveur), vérifié à l'import. Raison : marche sans Firebase, par SMS/WhatsApp.
- **03/12/2026 — Défis : progression calculée sur chaque téléphone**, seul un nombre (séances ou kg) est partagé. Pas de poids, nutrition ni Santé.
- **03/12/2026 — Cardio sans lecture en direct du cœur** : une appli web n'a pas accès à l'Apple Watch ; zones calculées (Tanaka 208 − 0,7 × âge ; Karvonen avec la FC repos importée) comme repères pour la montre.
- **03/12/2026 — Repères santé** : sommeil ≥ 7 h (AASM/SRS 2015) ; pas ~7 000/jour (Ding et al., Lancet Public Health 2025, 57 études) ; cardio OMS 150-300 min modéré/sem.
- **03/12/2026 — Mises à jour : bandeau dans l'appli, pas de notification push** (demande de Jérémy). Raison : une vraie notification exige Firebase Cloud Messaging, une autorisation de l'utilisateur et l'appli ajoutée à l'écran d'accueil (iOS 16.4+) ; le bandeau marche tout de suite pour tous, sans serveur. La nouvelle version n'est plus activée d'office : elle attend « Installer ».
- **03/12/2026 — Aliments à l'unité par défaut** quand une unité existe (demande de Jérémy : plus simple et rapide). Le poids reste stocké en grammes ; l'unité ne sert qu'à la saisie et à l'affichage. Repasse en grammes si la dernière saisie de cet aliment était pesée.
- **03/12/2026 — Problèmes de santé = précautions, pas des interdits médicaux** : quelques exercices écartés + conseil, avec rappel de consulter. Scoliose : le renforcement est conseillé ; on écarte seulement la charge lourde sur barre qui comprime la colonne (choix prudent, preuves faibles chez l'adulte).
- **03/12/2026 — v0.11 : ~220 exercices** (validé par Jérémy), matériel de salle classique en plus (kettlebell, élastiques, Smith, machines/câbles), **pas de TRX**. Miniatures et schéma des muscles : choix sur une page de comparaison (étape 0) avant de lancer le reste.
- **03/12/2026 — v0.11, mise en œuvre** : nouveaux exercices ajoutés en fin de liste (à score égal, les anciens restent prioritaires → programmes existants peu changés). Débutants : aucun exercice de difficulté 3 (on se rabat sur un mouvement proche). Matériel rare (trap bar, landmine, belt squat…) : malus de score. Abducteurs du schéma comptés avec les fessiers. Dessins : coordonnées arrondies (sans dérive) pour diviser le poids par 2,3 ; seule la pose 2 (miniature) est préchargée hors-ligne.
- **03/12/2026 — Schéma des muscles : MuscleMap (MIT)**, choix de Jérémy sur la page de comparaison (silhouette réaliste, muscles séparés). Tracés copiés dans l'appli (pas de dépendance en ligne). Miniatures : Jérémy veut d'autres icônes que les photos → recherche de jeux d'icônes libres en cours.
- **03/12/2026 — Miniatures : dessins Workout Guide (Bryl Lim, d'après Everkinetic, CC BY-SA 4.0)**, silhouette **orange** ; thème clair = fond de carte sobre (W1), thème sombre = fond sombre dégradé (W2). Animation des 3 poses dans la fiche. Crédit obligatoire dans l'appli. Exercice sans dessin → schéma des muscles C.
- **04/12/2026 — v0.12 : option C** (choix de Jérémy) : « envie de la semaine » et modification de séance sans IA, **et** propositions du coach IA. Portée par défaut d'une modification = **cette séance seulement** (choix de Jérémy).
- **04/12/2026 — Les retouches ne touchent jamais le programme de fond** : elles sont rangées à part (`weekWish`, `dayEdits`) et expirent seules (lundi suivant, ou après la séance). Raison : pas de programme abîmé par un essai, retour au normal sans rien faire. Le changement durable reste dans l'onglet Programme (« Pour toujours »).
- **04/12/2026 — Le coach IA propose, l'utilisateur décide** : réponse en bloc de données lu sans jamais être exécuté, revérifié par l'appli (exercice connu, matériel de la semaine, douleurs, séance non vide) au moment de la réponse et au moment d'appliquer. Le coach ne peut pas faire de changement définitif.
- **04/12/2026 — Refonte de l'ergonomie (v0.13), validée par Jérémy** : fondations visuelles (A) + nouvelle organisation (B) + séance en cours plein écran (C), **maquettes d'abord** (2 directions × 3 écrans) puis code. Onglets : Aujourd'hui · Entraînement · Nutrition · Progrès · Club, profil derrière l'initiale en haut à droite. **On garde l'orange.** Aucune fonction supprimée sans accord. **Publication : v0.11.1 + v0.12 + refonte en une seule fois**, à la fin.
- **04/12/2026 — Style retenu : Fonte (sombre)**, choix de Jérémy. Le mode clair automatique existant est gardé (aucune fonction retirée), recoloré avec les teintes « Craie » des maquettes.
- **04/12/2026 — v0.13, choix faits pendant la réalisation** : Nutrition devient un onglet à part (le journal quitte Aujourd'hui, qui ne garde que l'anneau protéines). L'ancienne liste de séries reste disponible (« Vue liste ») en secours. La forme moyenne/basse lance d'office la version adaptée ; « Séance normale » se choisit dans Ajuster. Le cycle et la semaine allégée en cours s'affichent dans Ajuster (étiquette sur la carte séance), plus en bandeau.
- **05/12/2026 — Dessins : pose du milieu retirée** (demande de Jérémy) : trait plus épais que les poses 1 et 3. Animation début ↔ fin.

## 05/12/2026 — Noms de séance par muscles
Décision : nommer les séances par les muscles travaillés (« Pecs & dos ») au lieu de « Haut du corps B », avec possibilité de renommer. Raison : plus parlant dans la semaine ; les noms à thème étaient plus fun mais moins clairs, le nom + exercice phare trop long sur téléphone.

- **04/12/2026 — Les données des utilisateurs sont intouchables** (demande de Jérémy). Une mise à jour ne supprime ni ne remplace rien : profils, programmes, exercices, historique, nutrition, photos restent tels quels. Les changements de format passent par une conversion au chargement (`normalize`) qui garde tout, testée avant publication. Les imports ajoutent sans écraser (ex. import GymDay).

## 04/12/2026 — Personnalisation v0.15 (plan `docs/PLAN_V015.md` validé)
- Ce que l'appli apprend des séances est **proposé** (carte dans Aujourd'hui, 1 appui), jamais appliqué seul. Raison : comme le coach IA, la personne garde la main.
- Veille de match ou de sport « jambes » : allègement **automatique et visible**, avec un bouton « séance normale ».
- Cardio : finisher de 10 min ou 1-2 séances simples (durée + fait), sans suivi détaillé.
- Publication un lot à la fois (A : réglages du programme, B : apprentissage, C : matériel, charges de départ, sport, cardio), test sur iPhone entre chaque lot.

## 04/12/2026 — v0.15.0, choix faits pendant le lot A
- Types de programme possibles : corps entier 2-4 jours, haut/bas 2-4-6, poussée/tirage/jambes 3 ou 6. 5 jours = auto (haut/bas + PPL). Raison : au-delà, récupération insuffisante ou semaine déséquilibrée ; 2 j haut/bas et 3 j PPL autorisés mais signalés (1 fois/semaine par muscle).
- Muscles prioritaires : objectif +30 % de séries/semaine (ou +3 séries), au plus 2 accessoires ajoutés par muscle. Raison : effet net sans allonger trop les séances (la compression `fit` reste là).
- Supersets « Toujours » appliqués à la séance, pas au programme. Raison : le programme et sa signature ne changent pas, réglage réversible à tout moment.
- Jours fixes enregistrés dès l'accueil pour les nouveaux profils (défaut lun-mar-jeu-ven). Les profils existants gardent les jours conseillés tant qu'ils n'en choisissent pas.

## 04/12/2026 — v0.15.1, choix faits pendant le lot B
- « 3 séances dures » allège la **semaine en cours** seulement (retouches de semaine) : le programme de fond ne change pas. Raison : une fatigue passagère ne doit pas réduire le plan pour toujours.
- Exercice « sauté » = prévu au programme mais aucune série validée, y compris remplacé via « Modifier cette séance ». Pas compté pendant une envie de la semaine, une séance retouchée par le coach, ou s'il a été retiré pour tenir dans le temps.
- Séances trop longues : on retient le rythme réel (durée réelle / estimée, au plus ×1,6) pour la compression, au lieu de changer l'estimation affichée partout.
- Le lot A n'est pas publié : Jérémy a demandé d'enchaîner le lot B. Publication groupée possible (v0.14.7 + v0.15.0 + v0.15.1) quand il dit « publie ».

## 05/12/2026 — v0.15.2, choix faits pendant le lot C
- Le matériel maison n'est pris en compte que si la personne le précise (« Je précise ») et que l'équipement n'est pas « Salle complète » : sans ça, rien ne change. Quand il est précisé, il fait foi (même si l'équipement de départ était « Poids du corps »). Calisthénie : poids du corps seulement.
- Roue abdominale et matériel rare non listés (landmine, trap bar, swiss ball) : écartés quand le matériel est précisé. Raison : liste courte et compréhensible plutôt qu'exhaustive.
- Records : seulement 5 mouvements à la barre, 1 à 12 répétitions (au-delà, l'estimation n'est pas fiable), −10 % puis arrondi vers le bas. L'historique réel prime toujours.
- Allègement veille de sport : seulement les exercices dont un muscle principal est une jambe (quadriceps, ischios, fessiers, mollets, adducteurs) ; pas cumulé avec une semaine allégée ou une forme « facile ».
- Métier physique : effet volontairement modéré (5 semaines au lieu de 6, pas de série d'accessoire en plus) : les preuves sur ce sujet sont faibles.
- Cardio : pas de changement de programme (signature inchangée) ; minimum 5 min par saisie.

## 06/12/2026 — Accueil jour de repos
- Maquette A retenue (tout dans une carte) plutôt que B (carte séparée avec schéma des muscles) : page plus courte, schéma peu parlant sur une séance mixte.
- Mobilité = action principale un jour de repos ; la séance reste possible via un lien discret.

## 06/12/2026 — Onglets de séance
- Toute la largeur, 1 ligne jusqu'à 4 séances, 2 lignes au-delà (option A choisie par Jérémy ; B à 3 max par ligne et C bande de 7 jours écartées).

## 06/12/2026 — Nutrition : compléments, eau, plats Gamelle
- La nutrition reste dans Kinetiks (pas déplacée dans Gamelle) : liée au profil, au poids, à l'entraînement, et c'est l'appli de son ami avec d'autres utilisateurs.
- **Gamelle n'est pas modifié.** Ses recettes (macros par portion) sont recopiées dans Kinetiks par un outil (lot 2) ; la part de l'objectif s'affiche dans Kinetiks.
- Compléments : whey/caséine/gainer comptent dans les macros ; créatine sans calories (régularité + rappel « +1-2 kg d'eau le 1er mois ») ; **pas de bonus d'eau automatique pour la créatine** (pas démontré : prise de position ISSN 2017, pas de déshydratation) ; caféine reliée au sommeil (EFSA 400 mg/j).
- Eau : boutons 25 cl / 50 cl, anneau par rapport à l'objectif existant (35 ml/kg, +0,5 L jour d'entraînement).

## 06/12/2026 — v0.17.0 sauvegarde
- Sauvegarde en ligne compressée (gzip + base64 dans le même document Firebase) plutôt que découpée en plusieurs documents : aucune règle Firebase à recoller, 10 à 25 fois plus petit.
- Pas plus d'une sauvegarde automatique par heure (quota gratuit Firebase, batterie) ; rien n'est envoyé si les données n'ont pas changé.
- Toute restauration garde une copie locale 7 jours (retour en arrière possible).

## 07/12/2026 — v0.17.3 bilan du mois / Club
- Le poids de corps n'est jamais envoyé au Club, même pour un objectif de poids atteint (message sans chiffre). Rien n'est publié sans un toucher sur le bouton.
- Un exercice fait pour la 1re fois dans le mois ne compte pas comme record du mois.
- Bilan proposé du 1er au 7 seulement, puis disponible à tout moment depuis Progrès.

## 07/12/2026 — Plats Gamelle
- Quand Gamelle reçoit de nouveaux plats : régénérer `js/data/gamelle.js` (`tools/build_gamelle.js`) et publier directement dans Kinetiks, sans redemander (après les vérifications habituelles).

## 07/12/2026 — v0.18
- Temps par séance : échauffement compris ; marge de 10 % (au moins 3 min) avant de retirer un exercice.
- Échauffement ouvert automatiquement au démarrage (désactivable dans Mes préférences).
- Coach IA, GymFit et compteur caméra retirés de l'appli mais gardés dans le code (`K.FEATURES`) pour plus tard.
- Séance d'un autre jour (v0.18.2) : déplacement pour la semaine en cours seulement ; la séance prévue ce jour-là est reportée, jamais supprimée ; le programme de base reste intact.
- Tuto (v0.18.5) : pas de bulles d'aide superposées (lourd, fragile sur iPhone) ; une seule carte « Complète ton profil » sur Aujourd'hui, une étape à la fois, jamais bloquante.

## 07/12/2026 — Pas depuis Santé (v0.18.8)
- Pas d'import automatique à l'ouverture : une appli web ne peut pas lire HealthKit et iOS exige un toucher pour lire le presse-papiers. Solution retenue : raccourci « Pas → Kinetiks » (lancé à la main ou par automatisation) + 1 toucher sur la case Pas. Pour vraiment automatique, il faudrait une appli native (App Store, compte développeur 99 €/an).
- Vue « Détaillée » par défaut, « Classique » dans Profil → Apparence.

## 07/12/2026 — Priorités du haut du corps sur 4 jours (v0.19.0)
- Auto + priorités toutes en haut du corps + 4 jours → « Haut du corps en priorité » (1 séance jambes). Raison : à volume égal, 1 ou 2 séances par muscle donnent des résultats proches (méta-analyses Schoenfeld 2019, Pelland 2024) ; on met le temps sur les muscles choisis. Contrepartie dite à l'utilisateur : jambes qui progressent moins vite.
- Jamais imposé à un programme existant : proposition dans Aujourd'hui, avec « Garder 2 séances jambes ».

## 07/12/2026 — Calcul des calories (v0.20.0)
- Ten Haaf pour les pratiquants (Mifflin sous-estime d'environ 10 % les gens musclés), Mifflin pour les débutants, Katch si gras élevé. Estimation à ±10 % quoi qu'il arrive : la balance reste juge (ajustement toutes les 2 semaines).
- Pas de passage silencieux : un total déjà ajusté reste identique ; sinon une carte explique le changement.
- Lot 5 (calibrer sur le journal alimentaire) pas fait : à décider plus tard.

## 07/12/2026 — Style des médailles (v0.22.1)
- Écussons émaillés détaillés retenus (parmi ruban / écusson / jeton). Couleur = famille, métal = palier, détails qui s'ajoutent avec le palier.
- Réactions du Club cachées derrière un toucher sur le message (demande de Jérémy) ; les réactions déjà données restent visibles en petit.

## 07/12/2026 — Programmes équilibrés (v0.24.0)
- Équilibrage seulement pour les objectifs « muscle » ; force, haute intensité, athlétique et santé gardent leur volume voulu.
- Jamais appliqué en douce : un programme existant change seulement avec « Passer au nouveau », Régénérer ou un changement de réglage.
- 2 séances par semaine : minimum 6 séries par muscle (10 × 8 muscles en 2 séances = près de 2 h).
- Rappel : séance manquée d'abord (demande de Jérémy, choix par défaut accepté), sinon muscles en retard avec les exercices du programme (charges suivies).
- PPL 5 jours = mêmes séances que « Auto » sur 5 jours, mais choisi explicitement.

## 07/12/2026 — Séance en cours modifiable (v0.23.0)
- Remplacer, repos, superset, retirer : cette séance seulement (le programme reste celui choisi ; pour changer durablement, passer par Entraînement).
- Régénérer garde les exercices principaux : sinon la progression et les records repartent de zéro à chaque clic.
- Remettre à zéro garde les charges saisies (on décoche seulement), pour ne pas tout retaper.

## 07/12/2026 — Médailles et trophées (v0.22.0, option B)
- On gagne en tenant SON plan (semaines/mois complets, % du plan), jamais au volume brut ni au poids : sinon les mêmes gagnent toujours et les débutants décrochent. Faire plus que son plan ne bat pas 100 %.
- Trophées au mois (pas à la semaine) : plus de valeur, une semaine ratée ne gâche pas tout. Calculés pareil sur chaque téléphone à partir des fiches membres : pas de serveur.
- Pas de niveaux / points d'expérience (option C écartée pour l'instant : pousse à faire du nombre).
- Limite : semaines/mois complets comptés avec les séances prévues actuelles du profil.

## 07/12/2026 — Séance ensemble (v0.21.0)
- Invitation = post du fil de type 'invite', réponse = réaction 'oui'/'non' : aucune règle Firebase à changer. Écoute séparée des invitations (sans orderBy, pas d'index).
- Pas de notification push (il faudrait un serveur payant et la permission iOS) : la carte apparaît à l'ouverture. Les invitations sont visibles par tout le club (le fil est commun).
- La séance reçue remplace celle du jour une seule fois, avec les charges de chacun ; le programme de base ne change pas. Pas de séance « en direct » synchronisée (écartée au plan).

## 07/12/2026 — Calcul simple quand les données manquent (v0.20.1)
- Sans mesures, un calcul détaillé n'est pas plus juste, il empile des hypothèses : on reste sur Mifflin × facteur classique, et on bascule sur le calcul détaillé dès 2 données mesurées. Le niveau déclaré règle protéines, surplus et rythme.

## 07/12/2026 — Moteur « carré » (v0.25.0, demandé : « lot 1 et 2 d'un coup »)
- Règles d'âge : 60 ans et + = puissance sans impact (lancer de médecine-ball, swing gardés), pas de sauts ; moins de 18 ans = 6 répétitions au moins (NSCA). Appliquées aussi au démarrage des séances des programmes déjà créés, sans toucher au programme enregistré.
- Plafonds 12 séries / muscle / séance (14 si prioritaire), 28 / séance, 24 / semaine : au-delà, gains incertains (Pelland 2024). Rapports dos ≥ 0,9 × pecs et ischios ≥ 0,6 × cuisses : usage de coach, preuves faibles, gardés car sans risque.
- Pas de programme différent selon le sexe : progrès relatifs comparables (méta-analyse Roberts 2020), rien de solide pour changer séries ou repos. Revenir dessus seulement avec une preuve nouvelle.
- Pas de nouveau « bloc de progression » : les cycles (Volume, Intensité, semaine allégée) existent et sont proposés après 4 séances ; la simulation sur 12 semaines n'a trouvé aucune incohérence.
- Programmes existants : jamais modifiés d'office ; carte « Un programme amélioré » avec la liste des changements, « Garder le mien » = `program.keepEngine = 3`.
- Restes acceptés (audit) : 2 priorités du haut du corps sur 6 jours (épaules jusqu'à ~25 séries), poids du corps seul ou douleurs (peu d'exercices ischios ou dos possibles), PPL 3-4 jours (un muscle 1 fois par semaine, choix de l'organisation).
- **08/12/2026 — Onglets Nutrition et Club masquables, par profil, sans rien effacer** (demande de Jérémy). Un seul interrupteur par onglet : l'eau et les compléments suivent la nutrition ; pas de mode « protéines seulement » (3e mode à maintenir pour peu de gain). Club masqué : on reste membre et la sauvegarde en ligne continue ; un lien d'invitation réaffiche l'onglet.
- **08/12/2026 — Entraînement en cartes repliables, glisser pour réordonner** (v0.27, demande de Jérémy, maquette B choisie). Les infos restent mais rangées : réglages dans la carte ouverte, technique/échauffement/progression dans la fiche du mouvement. Ordre au glisser plutôt que des flèches ; dans Entraînement sans poignée ni chevron (appui long, gain de place), dans l'éditeur avec poignée. Historique replié par défaut. Eau et compléments uniquement dans Nutrition (plus sur l'accueil).
- **08/12/2026 — Animations courtes en réponse aux gestes seulement** (v0.27, lot A + B). 0,15 à 0,25 s, rien à l'apparition des écrans, coupées si « Réduire les animations ». Sans poignée dans Entraînement, une astuce affichée jusqu'au 1er déplacement remplace le signe visuel.
- **08/12/2026 — Mes séances, sans jour fixe dans le programme** (v0.27, demande de Jérémy). Une séance perso se lance quand on veut (à la place ou en plus) ; la mettre à un jour fixe du programme est déconseillé (le moteur équilibre la semaine, une séance figée casserait l'équilibre et les cycles). Réglages par défaut = règles du moteur (âge, niveau) ; un exercice déconseillé choisi est gardé avec avertissement, jamais retiré en douce. Pas de cycle sur une séance perso. Choix d'exercice par puces de muscles (plus rapide que la recherche seule), muscle n° 1 en tête.
- **08/12/2026 — Cardio planifié (v0.28, direction B avec A).** Jours ou nombre par semaine dans le profil, carte « Jour de cardio » sur l'accueil. Dépense = (MET − 1) × poids × heures (Compendium 2024), ajoutée à l'objectif calorique du jour concerné seulement : c'est une estimation (± 20 à 30 %). Escalier et tapis incliné séparés de la marche à plat (environ 2 fois plus d'énergie). Énergie active de l'appli Santé importée mais pas encore utilisée par la nutrition (risque de compter deux fois).
- **08/12/2026 — Cardio v0.29 : conseil sans tenir compte du sexe** (demande de Jérémy, « fais toutes tes recommandations »). Aucune différence prouvée sur le type ou la dose de cardio à conseiller ; le sexe ne sert qu'au calcul des kcal. Conseil selon objectif, niveau, âge, douleurs/tension, matériel, sport/métier ; jamais la veille d'une séance de jambes. Fractionné non proposé d'office aux débutants, 60 ans et plus, ou en cas de tension.
- **08/12/2026 — Chrono guidé G3** (choix de Jérémy : base G2 + orange pendant les phases rapides + anneau qui se vide à chaque phase). Temps sauté non compté (durée, kcal). Moins de 5 min = rien noté.
- **08/12/2026 — Records cardio : une vitesse impossible ignore la distance** (allure et plus loin), pour qu'une faute de frappe ne devienne pas un record. Pas de message de record pour le tout premier.
- **08/12/2026 — Pas de mot seul sur une ligne** (demande de Jérémy, valable partout). Textes courts réécrits pour tenir sur 1 ligne quand c'est un repère (forme du jour) ; sinon `text-wrap: pretty` (iOS 26) ; choix en grille régulière plutôt qu'une puce seule sur une 2e ligne.
- **08/12/2026 — Repas du jour repliables, état non gardé** (v0.29.1). Ouvert par défaut s'il contient des aliments ; le choix reste le temps de la visite (pas d'option de plus dans le profil). Suppression d'un repas enregistré en 2 appuis ; le journal ne change jamais.
- **08/12/2026 — Idée de repas à partir de 14 h** (demande de Jérémy). Avant 14 h le reste du jour est trop incertain ; la part d'un repas est plafonnée à 1,3 fois sa part habituelle (le reste va au repas suivant ou à la moyenne de la semaine) ; fruits et matières grasses limités à 2 portions pour éviter des quantités absurdes. Rien n'est ajouté sans appui.
- **08/12/2026 — Machines de grande salle : liste courante + exercice créé soi-même** (choix de Jérémy, options 2 + 3). L'équipement varie d'un club Fitness Park à l'autre : les 20 machines ajoutées sont proposées sans être imposées (fin de liste, les plus rares notées « rare ») ; un exercice créé n'est jamais choisi par le programme automatique (il ne connaît ni sa difficulté ni sa place), seulement ajouté ou proposé en remplacement à la main. Retirer un exercice créé le cache sans l'effacer (historique intact).
- **08/12/2026 — Un exercice ajouté doit avoir un dessin ou 2 photos fiables** (demande de Jérémy, « pareil que le reste »). Sinon il n'est pas ajouté (pullover, lombaires et rotation du buste à la machine écartés). Pas de variante quasi identique d'un exercice existant (rowing assis machine, développé convergent, tirage prise neutre écartés). Photos : free-exercise-db (domaine public).
- **08/12/2026 — Dessin en priorité, photos seulement s'il n'existe aucun dessin du même geste** (option 1 choisie par Jérémy). Un dessin approchant est accepté quand le geste est le même (barre au lieu de machine) ; sinon on garde 2 photos plutôt qu'un dessin faux. Pas de dessin fait maison (style différent).
- **08/12/2026 — Ordre des exercices : gros mouvements d'abord, isolation, gainage à la fin** (Jérémy : « Oui, corrige »). Sources : ACSM 2009 (poly-articulaires avant mono-articulaires), Simão 2012 (l'exercice fait en premier progresse le plus → priorités tôt), Nunes 2021 (ordre important pour la force, peu pour l'hypertrophie). Exception : un prioritaire d'isolation passe tôt s'il ne fatigue pas un muscle d'un gros mouvement de la séance. Programmes existants changés seulement via la carte « Un programme amélioré » (accepter ou garder le sien).
- **08/12/2026 — Son de fin de repos : « Élan punch », volume normal** (choix de Jérémy parmi 12 sons : « entre marimba et victoire », « plus dark type sport », « pas au max, que ça s'entende normal surtout aux écouteurs »). Plus d'onde carrée ; le volume maximum de la v0.23 est abandonné.
- **09/12/2026 — Icônes d'onglets : on garde les Lucide actuelles** (Jérémy, « pas satisfait » des 2 jeux dessinés sur mesure).
- **09/12/2026 — Repos : barre dans une carte de la séance, plus d'anneau** (Jérémy : « le rond ne se fond pas bien »). Carte à la place du dessin sur l'exercice dont une série est faite ; pastille ailleurs. Boutons −15 · +15 · Passer (Passer à droite). Les 3 dernières secondes : battement (bord et halo orange) + décompte sonore « montée » (si, ré, mi) ; à 0, carte orange « Go ! » (choix parmi 3 visuels et 3 sons).
- **09/12/2026 — Onglets en icônes seules, pas et sommeil masqués** : le nom est déjà en grand en haut. Pas et sommeil masqués par défaut sur Aujourd'hui (personne n'importe Santé chaque jour), réaffichables dans le profil, données gardées.
- **09/12/2026 — Maison pour Aujourd'hui, textes de nutrition repliés, compléments repliables** : maison choisie par Jérémy parmi 6 icônes. Les explications prenaient de la place et beaucoup ne les lisent pas : un seul panneau « Conseils et repères » replié. Compléments repliables mais l'eau reste à 1 toucher (geste fréquent).
- **09/12/2026 — Harmonisation « Liquid Glass » (A, capsules)** : Jérémy veut toute l'appli harmonisée dans le style des onglets en verre. Capsules pour tout ce qu'on touche, 3 hauteurs, un seul effet d'appui, 3 durées. Raison : 7 hauteurs, 12 arrondis et 4 effets d'appui différents donnaient une appli disparate.
