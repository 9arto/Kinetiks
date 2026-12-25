# Suivi

## 25/12/2026 — v0.38.0 : totaux de nutrition gardés sans limite (en ligne)
- Demande de Jérémy : ne plus effacer la nutrition après 60 jours. Le détail des aliments reste 60 jours, puis le total du jour est gardé (`p.food.hist`). Eau et compléments ne sont plus effacés.
- Ajouté sans demande : « Calories par jour, moyenne du mois » en bas de Nutrition, dès 2 mois notés.
- Les jours déjà effacés par les versions précédentes ne reviennent pas.
- Vérifié : 35 suites (données v0.37 de 100 jours, import, annulation, mémoire pleine), audit 4 passes x 147 écrans, captures sombre et clair. Pas testé : vrai iPhone.
- En ligne le 25/12/2026 : fichiers en ligne identiques au projet, version v0.38.0 installée dans WebKit. Le navigateur intégré de Claude refuse d'enregistrer `sw.js` alors que WebKit l'accepte.
- Copie d'avant : `sauvegardes/2026-12-25_avant_v0.38/`.

## 25/12/2026 — Règles Firestore de la v0.37 publiées
- `firebase/firestore.rules` mis en ligne dans la console Firebase, à la demande de Jérémy. Relu après rechargement : identique au fichier du projet.
- Simulateur Firebase avant publication : mise à jour de sa propre fiche membre autorisée. **Pas testé en vrai** : partage de séance, réaction, défi, création de club, refus d'une écriture anormale.
- Règles d'avant : `sauvegardes/2026-12-25_avant_v0.37/firestore_en_ligne.rules` (et historique de la console). Retour en arrière : `docs/CLUB_FIREBASE.md`, partie 4.

## 25/12/2026 — v0.37.0 : calendrier, fiabilité, suppressions annulables (en ligne)
- Demande de Jérémy : audit complet, améliorations partout, calendrier des séances à la place de l'historique (mois et année). Les 4 lots proposés sont codés.
- **Fiabilité** : mémoire du téléphone pleine = message qui reste à l'écran avec « Exporter » (avant, une séance pouvait être annoncée enregistrée sans l'être) ; restaurer garde la santé et les réglages du téléphone ; copie de secours vérifiée avant de remplacer ; fichier importé et données du Club contrôlés.
- **Calendrier** (`js/tabs/history_cal.js`) : mois et année, détail d'un jour, séance oubliée, correction d'une séance.
- **Organisation** : Progrès en 3 parties (Force, Corps, Cardio). **Confort** : « Annuler » après une suppression, copie des photos en zip, suppression du compte Club.
- Limites d'historique relevées : cardio 300 → 3000, mobilité 200 → 3000, séances cardio perso 30 → 300.
- Vérifié : 34 suites, audit d'interface 4 passes x 145 écrans, `audit_moteur.js` (17 232 profils, aucun chiffre pire qu'en v0.25) et `audit_progression.js` (912 profils, 0 problème), captures regardées.
- **Pas testé** : vrai iPhone, vrai serveur Firebase (suppression du compte). Copie d'avant : `sauvegardes/2026-12-25_avant_v0.37/`.

## 25/12/2026 — v0.36.3 : ne plus effacer le hors-ligne des autres applis (en ligne)
- Kinetiks et En soi partagent le site 9arto.github.io, donc la même liste de caches. À chaque mise à jour, Kinetiks supprimait aussi la copie hors-ligne d'En soi (pas ses données). `app/sw.js` ne supprime plus que les caches `kinetiks-…`.
- Vérifié : 33 suites (nouvelle : `v0363`, qui échoue bien sur l'ancien code), activation réelle dans WebKit (cache `en-soi-v0.14.0` gardé avec son contenu, `kinetiks-v0.36.2` supprimé, images gardées), audit 4 passes x 130 écrans à 0 alerte. Pas testé sur l'iPhone. Copie d'avant : `sauvegardes/v0362_avant_v0363/`.

## 18/12/2026 — v0.36.2 : barre aux proportions de Gamelle & Panier (en ligne)
- Demande de Jérémy : mêmes proportions que Gamelle. Déployée : toute la largeur moins 32 px, 52 px de haut (au lieu de 64), onglets 46 px, icônes 23 px. Réduite : 75 % de l'écran (300 px au plus), centrée, 48 px, onglets 44 px, icônes 22 px. Pastille Repos/Séance à 10 px au-dessus.
- Mesuré (WebKit) : 390 px → 358×52 puis 293×48 ; 375 px → 343×52 puis 281×48 ; capsule alignée sur l'onglet actif. 32 suites OK. Sauvegarde : `sauvegardes/v0361_avant_v0362/`.

## 18/12/2026 — v0.36.1 : barre qui rétrécit sans se replier (en ligne)
- Choix de Jérémy : en descendant, la barre garde ses 5 onglets et rétrécit (64 → 52 px de haut, 28 px de moins de chaque côté, icônes 20 px) ; la capsule de l'onglet suit (`--i`, `--n`). Plus de rond. La pastille Repos / Séance reste au-dessus et descend un peu.
- Trouvé en vérifiant (existait en v0.36.0, dépendait du jour) : l'idée de collation après 21 h 30 dépassait parfois 300 kcal (50 tirages sur 200, jusqu'à 343) et faisait échouer `v029` → autres tirages essayés (0 sur 200, max 314) ; « 3×10-15 » coupé sur 2 lignes dans Ajuster en 375 px → `.today-ex > .num` sans retour à la ligne.
- Vérifié : 32 suites, audit 4 passes x 130 écrans à 0 alerte, vrais défilements WebKit. Copie d'avant : `sauvegardes/v0360_avant_v0361/`.

## 17/12/2026 — v0.36.0 : barre du bas qui se réduit (en ligne)
- En descendant (24 px), la barre devient un rond de 56 px avec l'icône de l'onglet ouvert ; elle se rouvre en remontant (16 px), en haut de page ou en touchant le rond (la page ne bouge pas). `js/navbar.js`, classe `body.nav-min`.
- Repos / séance en cours : la pastille descend à droite du rond. Profil ouvert : la barre reste entière (aucun onglet choisi).
- Vérifié : 32 suites de tests, audit 4 passes x 130 écrans à 0 alerte, vrais défilements dans WebKit (clair 390, sombre 375). **À voir sur l'iPhone : fluidité et flou.** Copie d'avant : `sauvegardes/v0351_avant_v0360/`.

## 17/12/2026 — v0.35.1 : retour depuis « Toute la séance » (en ligne)
- Flèche de retour vers l'exercice dans le bandeau du haut, visible même en défilant. Remplace « Un par un » (peu clair, disparaissait) et « Réduire » (quittait la séance : reste dans la vue exercice).

## 17/12/2026 — v0.35.0 : séance réorganisable, « Séance en cours » (en ligne)
- Réorganiser les exercices en séance : menu « … » > Réorganiser (aussi dans « Toute la séance »), on glisse la poignée. Cette séance seulement ; séries, charges et coches gardées ; superset renuméroté selon l'ordre (`K.tabs.seance.openOrder/dropItem`).
- Séance réduite : la pastille du bas dit « Séance en cours » (temps écoulé, nom de la séance ou repos restant) sur tous les onglets ; la toucher ramène dans la séance (`K.timer.pill/away/openPill`). « Passer » le repos se fait dans la séance. Minuteur libre inchangé.
- Coupure en bas après le clavier (iOS 26) : l'ancien contournement étirait l'écran sous la fenêtre, là où iOS ne dessine rien. Maintenant tout reste dans la fenêtre (`html.vp-fix`, marge du bas réduite). Panne simulée (793 pour 852) : bas du bouton 844 avant, 785 après. **À confirmer sur l'iPhone.**
- Trouvé en passant (visible sur une capture de Jérémy) : en sortant de la séance, titre et page remontaient sous la bande floutée (titre mesuré alors qu'il était masqué). Corrigé dans `K.app._render`.
- Publication : GitHub cherchait le paquet trop tôt (2 échecs) ; attente de 30 s ajoutée dans `pages.yml`.
- Vérifié : 31 suites de tests, audit 4 passes à 0 alerte (4 écrans ajoutés), glisser réel dans WebKit. Copie d'avant : `sauvegardes/v0343_avant_v0350/`.
- Essai séparé : coque iPhone native en vrai Liquid Glass, dépôt public `9arto/kinetiks-ios`, dossier voisin `Kinetiks-iOS` (voir DECISIONS).

## 10/12/2026 — v0.34.3 : Club (en ligne)
- Onglets du Club à la largeur de leur nom (« Classement » dépassait).
- Classement de la semaine redessiné : rang en pastille (1er en orange), couleur du membre, barre des séances faites / prévues, « 4 sem. d'affilée · 7,6 t », score « 2/4 » à droite ; « Pas encore de séance » au lieu de « 0 sem. d'affilée · 0 t ».
- Planning : une ligne par jour, 3 capsules Matin / Midi / Soir (avant : 7 colonnes de 34 px, texte 10 px).
- Effet de bord de v0.34.1 corrigé (la 1re colonne des lignes de liste s'étirait) ; bouton « Démarrer » des séances perso/cardio jamais plus étroit que son texte.
- Audit : faux club de 5 membres (les vrais écrans du Club n'étaient jamais contrôlés) et contrôle « déborde » (texte plus large que son bouton), vérifiés sur l'ancien code.

## 09/12/2026 — v0.34.2 : barre du haut fluide (en ligne)
- Saccade du titre en défilant : la variable de défilement était posée sur toute la page (tout recalculé à chaque image) et la barre changeait de hauteur. Maintenant la barre glisse (transformation seule) ; sur iOS 26, Safari l'anime lui-même d'après le défilement (`animation-timeline: scroll()`), sinon `--tk` posé sur la barre seule.
- Fondu sous la barre invisible tout en haut de la page (il apparaît en défilant).
- Pas vérifiable hors iPhone : l'outil de capture n'affiche pas les animations liées au défilement (positions mesurées OK).

## 09/12/2026 — v0.34.1 : retouches vues sur l'iPhone (en ligne)
- Page qui remontait en haut quand on ouvrait/fermait un bloc : `js/viewport.js` ne remet en haut que l'écran de séance.
- Haut d'écran : fondu sous la barre du titre (plus de coupure nette), ombre du rond de profil plus coupée.
- Entraînement : Partager et Régénérer côte à côte, Ajouter à mon agenda dessous (`.btn-stack`, `.btn-pair`).
- « Conseils et repères » retirés de l'appli (`K.food.TIPS_OFF`, code gardé). Le fondu du haut passe derrière le rond du profil (ombre plus coupée).
- Lignes de liste : le texte de gauche prend toute la place (idée de collation qui se tassait).
- Audit : contrôle « chevauche » (boutons qui se recouvrent ou capsules collées à moins de 4 px), vérifié sur l'ancien code ; test `tests/v0341_test.js`.

## 09/12/2026 — v0.34.0 : harmonisation « Liquid Glass » (en ligne, avec v0.33.0)
- Choix A de Jérémy (capsules) : tout ce qu'on touche en capsule (boutons, pastilles, sélecteurs), boutons à icône ronds, lignes touchables 18 px, champs et menus en rectangle 14 px.
- 3 hauteurs : 56 (action principale), 48 (boutons, champs, menus), 40 (pastilles) ; texte des boutons 16 px (17 pour l'action principale) ; liens à 44 px de haut.
- Sélecteur : choix actif en orange (essayé en gris, refusé par Jérémy).
- Choix multiples (allergènes…) en pastilles qui passent en orange, sans case ; autres cases à cocher rondes et orange (accueil).
- Mouvement : séance en cours, l'exercice suivant glisse depuis la droite (précédent depuis la gauche), la série suivante monte (`K.motion.vt`, View Transitions, coupé si une fenêtre recouvre l'écran) ; fenêtres du bas : nouvel écran en fondu glissé et hauteur qui suit (`K.ui.openSheet`) ; repas, compléments, « Tout déplier » et tous les `<details>` se déroulent et se replient en douceur (`K.motion.fold`, `initDetails`, contenu dans `.fold-body`).
- Partout : boutons sans taille propre à 15 px (au lieu de 13,3), détail d'une séance une série par ligne alignée à droite, grands choix de l'accueil plus lisibles.
- Menu « … » de la séance : grille d'actions sur un écran (sans défilement, `data-noscroll`), « Voir le mouvement » retiré (toucher le nom suffit), « Terminer la séance » et « Abandonner » côte à côte.
- Audit : contrôles du thème (formes, tailles de texte, cases, retours à la ligne, centrage, durées, fenêtres sans défilement) ; défauts trouvés et corrigés (boutons quantité 48 px, « Semaine préc. », choix « Cette séance / Pour toujours » en sélecteur, tuiles du cardio conseillé). Test `tests/v034_test.js` (ajouté à la publication).
- Retouches après captures : allergènes centrés en hauteur, « Modifier la séance » (dessin 64 px, − séries + et Changer sur une ligne), records de fin de séance alignés à droite avec « avant x » dessous.
- Mouvement : un seul appui (97 %, 0,15 s), 3 durées (.15/.25/.35 s), une courbe ; les boutons en verre gardent leur rebond. Bloc en fin de `css/style.css` (variables `--h*`, `--d*`, `--ease`).
- Audit 4 passes : 0 alerte (bouton « Finir » du chrono guidé corrigé).

## 09/12/2026 — v0.33.0 : onglets sans nom, pas et sommeil masqués, nutrition allégée (en ligne)
- Barre d'onglets : icônes seules (le nom est en grand en haut de chaque onglet) ; le nom reste lu par VoiceOver (`aria-label`).
- Pas et sommeil retirés des chiffres du jour (import Santé rarement fait chaque jour) ; interrupteur « Pas et sommeil » dans Profil > Affichage (`p.show.dayHealth`, masqué par défaut). Rien n'est effacé ; vue Classique : les ronds restants prennent toute la largeur.
- Test `tests/v033_test.js` (ajouté à la publication).
- Titre d'onglet : la barre du haut est fixe et le grand titre se réduit en suivant le doigt (`--tk` de 0 à 1 sur 50 px, `--tb-full`), plus d'à-coup ni de saut de la page.
- Nutrition : repas repliés par défaut (`K.food.isOpen`), « Ajouter un aliment » juste sous les cercles.
- Menus déroulants dessinés par l'appli (44 px, flèche grise) : même rendu partout.
- Audit rapide `tools/audit/run.js` (WebKit, 4 passes en parallèle, ~1 min 30) et `tools/audit/shot.js` (captures) ; 4 passes à 0 alerte.
- Onglet Aujourd'hui : icône maison (choisie par Jérémy sur la maquette `app/_apercu/v033/icons.html`).
- Nutrition : textes d'explication (conseils, « Ce qui pèse le plus », moyenne 7 jours, note Ciqual) regroupés dans un panneau replié « Conseils et repères » sous le jour, avec le nombre de conseils.
- Compléments repliables (« x / y pris », `p.suppFold`, retenu) ; l'eau reste toujours visible pour l'ajouter en 1 toucher.
- Ordre de l'onglet Nutrition : jour et repas, eau et compléments, « Mon plan et ma journée type », « Mon objectif », puis « Calories sur 7 jours » en bas dans sa propre carte (pas lié au jour affiché, `K.food.weekHtml`) ; « Rien de noté ces 7 derniers jours » au lieu d'un graphique vide.
- Audit : 3 états ajoutés (conseils ouverts, compléments repliés/ouverts), 121 écrans par passe, 0 alerte.
- Harmonisation : maquette `app/_apercu/v033/harmonisation.html`, A choisi (fait en v0.34.0).

## 09/12/2026 — v0.32.1 : la séance tient sur un écran pendant le repos (en ligne)
- Retour iPhone : avec le chrono dans la séance, la page dépassait l'écran (bouton « Série faite » coupé).
- La carte de repos prend seulement la place libre (celle du dessin) et choisit sa taille selon cette place (requêtes de conteneur `@container rest`) : grande carte si la place suffit, carte moyenne (sans « Repos », chiffre 48 px), sinon carte compacte sur une ligne. Remplace le réglage fixe « écran de moins de 700 px ».
- Mesuré sans défilement à 390×844, 393×740 (hauteur utile d'un iPhone installé), 375×667 et 375×600, aussi pendant les 3 dernières secondes et sur « Go ! ».
- Audit : nouveau contrôle « la séance en cours défile en hauteur » (vue exercice) ; fond assombri du repos nommé « Réduire le repos ».

## 09/12/2026 — v0.32.0 : grands titres, repos dans la séance (en ligne)
- Grand titre d'onglet comme sur la maquette (« Aujourd'hui » avec la date au-dessus, « Entraînement »…), réduit en petit quand on fait défiler (`K.app.header`).
- Repos dans la séance : sur l'exercice dont une série est faite, le chrono prend la place du dessin : carte comme Charge / Répétitions, temps en grand, barre qui se vide, −15 · +15 · Passer (à droite). Ailleurs (autre exercice, autre onglet) : la pastille en bas comme avant (`K.timer._slot/_card`, `#restSlot`).
- 3 dernières secondes : « Prépare-toi », série suivante affichée, la carte bat une fois par seconde (bord et halo orange), 3 notes qui montent (si, ré, mi, `K.timer._tick`) avant le son final.
- Fin : la carte devient orange « Go ! » avec la série suivante, boutons +15 et « C'est parti » (`K.timer._go/closeGo`).
- Petit iPhone (≤ 700 px de haut) : carte compacte sur une ligne.
- Icônes d'onglets : on garde les actuelles (propositions refusées, maquettes `app/_apercu/v032/`).
- Vérifié : 27 suites de tests, audit 4 passes (111 écrans dont repos, 3 dernières secondes et Go). Sauvegarde `sauvegardes/2026-12-09_v0312/`.

## 09/12/2026 — v0.31.1 : retouches après essai sur iPhone (en ligne)
- Entraînement : la durée et le nombre d'exercices passent sous le titre (« ~59 min · 7 exercices »), ils étaient serrés à droite sur 4 lignes.
- Nutrition : conseil « Il te manque… » retiré de la carte du jour (Jérémy).
- Repos réduit : la pastille n'affiche plus le temps de séance (il reste dans la feuille ouverte).
- Séance : dès qu'une série de l'exercice est faite, plus de dessin (trop petit) ; la place reste vide, le mouvement s'ouvre toujours en touchant le nom.
- Vérifié : 27 suites de tests, audit 4 passes (thème forcé par `K.theme.set` et fond contrôlé) : 105 écrans, 0 alerte. Sauvegarde `sauvegardes/2026-12-09_v0311/`.

## 09/12/2026 — v0.31.0 : glow-up « Liquid Glass » (en ligne)
- Maquette C validée par Jérémy (`app/_apercu/glowup/c.html`), codée dans l'appli. Contenu à plat (plus d'ombre sur les cartes), verre seulement sur ce qui flotte ; fond sombre plus profond (#0D0E11), cartes #1A1B1F.
- Barre d'onglets : capsule de verre flottante ; l'onglet choisi est dans une capsule neutre qui contient tout le mot et glisse avec un petit rebond (`K.app.lens`, `.nav-lens`) ; icône orange. Tient à 375 px (« Entraînement » 72 px dans 89).
- Rond du profil et boutons ronds du haut de la séance en verre (liseré clair, appui = léger grossissement). « Réduire la transparence » → verre opaque ; « Réduire les animations » → aucun mouvement.
- Orange sur les infos utiles : muscles en pastilles (Aujourd'hui, Entraînement, séance), séries « 4 × 3-6 » en pastille, « Principal » cerclé, jour choisi en orange plein, série en cours en orange plein.
- Séance : Charge et Répétitions en 2 grandes cartes (chiffre 56 px, − / + 52 px) ; petit indicateur seulement quand ça change par rapport à la dernière fois (« ^ 2,5 kg de plus », « v 1 rép. de moins », `K.sessions.cmp`). Dessin recadré sur le personnage à 88 % de la place (cadres dans `js/data/wg_box.js`, calculés une fois ; les fichiers des dessins ne changent pas, donc pas de nouveau téléchargement). Précédent / Suivant en ronds de chaque côté du bouton « Série faite » (place gagnée pour le dessin : 146 px au lieu de 84 avec le repos en cours sur 390 × 844). Petit écran (≤ 700 px) : muscles masqués, dessin ≥ 100 px.
- Repos : démarre en petit (pastille en verre : anneau, « Repos · séance 12:58 », temps, « Passer » à 10 px du bord) ; toucher la pastille ouvre la grande feuille (chevron pour réduire, anneau « 2:44 sur 3:00 », −15 s / +15 s, Ensuite, « Passer le repos »), feuille presque opaque à 10 px des bords. Même pastille pour le minuteur libre (Entraînement).
- Bandeau « Nouvelle version » : en séance, en haut de l'écran (il cachait le bouton « Série faite »), caché quand la feuille de repos est ouverte.
- Vérifié : 27 suites de tests (nouvelle `tests/v031_test.js` : indicateur, cadres des 257 dessins, versions, fichiers), `node --check` ; audit 4 passes (sombre/clair × 390 × 844 / 375 × 667) après contrôle de l'outil : 105 écrans, 0 alerte ; captures `app/_apercu/glowup/V031_*`. Aucune donnée modifiée (affichage seulement).
- **Non testé** : rendu du verre sur iPhone (flou réel de Safari, iOS 26), sensation du rebond de la capsule, réglages d'accessibilité de l'iPhone.

## 09/12/2026 — v0.30.3 : découvrir l'appli (publiée avec la v0.31.0)
- Jérémy : le tuto suffit-il ? Constat : le remplissage était étalé (accueil + carte « Complète ton profil »), mais rien ne présentait les onglets ni les fonctions. Choix C validé.
- Accueil en 8 écrans : écran 5 « Ce qui t'intéresse » (suivre ce que je mange oui/non, m'entraîner avec des amis oui/non → onglet masqué, rien d'effacé) ; la case Club de l'écran 7 retirée ; écran 8 « Ton appli » (les onglets affichés, une ligne chacun, + le rond du profil) puis « C'est parti ».
- Régime, aliments évités, repas par jour sortis de l'accueil → nouvelle étape « Tes habitudes alimentaires » de « Complète ton profil » (seulement les nouveaux profils qui suivent leurs repas, `p.setup.askDiet`).
- Astuces au premier usage (`js/tips.js`, `p.tips`) : une bulle la 1re fois qu'on ouvre Aujourd'hui, Entraînement, Nutrition, Progrès, Club, le profil et la séance en cours (en haut, sous l'en-tête) ; attend qu'aucune fenêtre ne soit ouverte ; « OK » ou « Ne plus afficher » ; « Revoir les astuces » dans le profil (Onglets affichés). Les profils existants les reçoivent aussi.
- Club (capture iPhone) : champ « Un message pour le club » à la hauteur de « Publier » (48 px tous les deux).
- Cardio réglé dans « Mes préférences » (Jérémy : plus logique) : même réglage qu'avant (non / fin de séance / séances, jours, activité, durée), la fenêtre « Matériel, sport et cardio » devient « Matériel et sport » ; le résumé du profil affiche le cardio sous les préférences. « Modifier » du cardio conseillé ouvre les préférences sur le cardio (`K.prefs.openCardio`).
- Mode clair : un seul orange, celui du mode sombre (#F0A30A), sur les boutons, anneaux, pastilles et l'onglet actif, avec un texte foncé dessus (8:1). Le texte qui était orange passe en noir (`--accent-ink`) : l'orange sur fond clair ne fait que 2:1, illisible. Dessins des exercices en graphite en clair. Audit clair 390×844 et 375×667 : 114 écrans sans alerte.
- Tests `tests/v0303_test.js` (+ v018/v026 adaptés au nombre d'étapes), audit avec les nouveaux écrans, captures `app/_apercu/captures_v0303/`.

## 08/12/2026 — v0.30.2 : son de fin de chrono, ajouter un exercice en séance, bandeaux de séance (en ligne)
- Bandeau de repos : « Stop » aligné avec −15 s / +15 s (même style de bouton).
- Écran de séance tassé avec une bande vide en bas (capture iPhone de Jérémy) : bug connu d'iOS 26 en appli installée, la fenêtre reste plus courte que l'écran après la fermeture du clavier (WebKit 297779, forums Apple 799216/800125). Contournement `js/viewport.js` : sans clavier ouvert, si la fenêtre est plus courte que l'écran de 20 à 400 px, l'écran de séance, le grand repos, le bandeau de repos et la barre d'onglets reprennent la vraie hauteur. Calcul vérifié en simulation (784 → 852 px) ; **pas vérifié sur l'iPhone**.
- Temps de séance affiché pendant le repos (Jérémy) : « Séance 32:10 » sous « Repos » sur le grand écran, et sur une 3e ligne du bandeau (sur une seule ligne il débordait à 375 px dès 1 h). `K.tabs.seance.elapsedText`.
- Ajouter un exercice pendant la séance (Jérémy) : bouton en bas de la vue liste + menu « … » d'un exercice ; même choix que « Mes séances » (par muscle, recherche, exercices créés), ajouté en fin de séance avec charges proposées ; cette séance seulement, programme inchangé (`K.tabs.seance.openAddEx/addEx`, `K.mineUi.openPick(target)`).
- Bandeaux qui « volent » (capture iPhone de Jérémy) : en vue liste, « En cours » collait 56 px sous le haut (place d'un en-tête absent en séance) et le contenu défilait au-dessus ; il colle maintenant sous la bande d'iOS, sur un fond plein. La pastille Repos repose aussi sur une bande pleine jusqu'en bas.
- Audit d'interface : l'outil de résumé que j'utilisais pour la v0.30.1 lisait de mauvais champs (aucun défaut n'aurait été remonté) ; refait correctement ici (contrôle : un texte illisible ajouté exprès est bien détecté) : 4 passes, 102 écrans, aucun défaut. Pas vérifié sur l'iPhone.
- Jérémy : « le son de fin de chrono est horrible ». Avant : 3 bips en onde carrée au volume maximum (v0.23). 12 sons proposés à l'écoute (`app/_apercu/sons/`) ; choisi : **« Élan punch »** (montée rapide mi–sol–si–mi en mineur, timbre synthé doux, coup sourd grave sous la dernière note, surtout audible aux écouteurs). Volume normal voulu (« pas au max ») : crête 0,65 au lieu de 0,9 en onde carrée. Même son pour la fin du repos, la mobilité guidée et les changements de phase du cardio ; décompte 3-2-1 du cardio : une note du même timbre. Extrait au volume de l'appli : `app/_apercu/sons/fin_repos_v0302.wav`. Pas écouté sur l'iPhone.

## 08/12/2026 — v0.30.1 : ordre des exercices dans les séances (en ligne)
- Demande de Jérémy (« gros muscles d'abord ? ») : mesure sur 5 760 séances générées : 21 % avaient un petit muscle travaillé avant le gros mouvement qui en a besoin (ex. triceps avant développé), 9 % des abdos pas à la fin. Cause : exercices prioritaires placés juste après le principal, et ajouts de l'équilibrage mis en fin de liste.
- Rangement final de chaque séance générée (`K.program.orderDay`) : explosif → gros mouvements (principal d'abord) → isolation (prioritaire d'abord) → gainage à la fin. Un exercice prioritaire d'isolation reste tôt seulement s'il ne fatigue aucun muscle d'un gros mouvement de la séance (mollets avant le développé oui, triceps non). Après : petit avant gros 0, gainage pas à la fin 0. Audits moteur identiques à la v0.30.0.
- Programmes déjà en place : pas changés tout seuls (la personne a pu déplacer ses exercices). Moteur 4 → carte « Un programme amélioré » avec « Exercices dans le bon ordre… » ; « Garder le mien » la fait disparaître. Mes séances et exercices ajoutés à la main : jamais rangés.
- Temps limité : quand la séance déborde, les abdos (en fin de liste) partent en premier, comme avant pour la plupart des séances.
- Tests : `tests/v0301_test.js` (2 400 séances, carte, programme existant inchangé) ; `v015` adapté à la nouvelle règle ; `v030` et `v0301` ajoutés aux tests lancés avant publication (v030 n'y était pas). Audit d'interface 4 passes : 111 écrans propres. Captures `app/_apercu/captures_v0301/`. Pas vérifié sur l'iPhone.

## 08/12/2026 — v0.30.0 : machines de grande salle + « Créer mon exercice » (en ligne)
- Mobilité : 18 mouvements sur 23 ont un dessin (cercles de bras, chat-vache, pompes scapulaires, Y-T-W, pectoraux à la porte, balanciers, mollet au mur, jumping jacks, world's greatest stretch, chenille, posture de l'enfant, fléchisseurs de hanche, ischios assis), « Papillon (adducteurs) » ajouté à la récupération (reste à 10 min, plafond des routines). Dessins gardés hors ligne (`K.EXTRA_DRAWINGS`, `sw.js`).
- Vérifs avant publication : 24 suites de tests, `node --check`, contrôle des exercices, audits moteur et progression, audit d'interface 4 passes (sombre/clair × 390 et 375) : 111 écrans propres (1 alerte d'animation remesurée propre). Pas vérifié sur l'iPhone.
- 2e lot (demande de Jérémy : 20 machines de plus, pas de doublon, muscles, conseils et images vérifiés) : **260 exercices**. Ajoutés : développé décliné à la machine, développé prise serrée à la Smith, développé debout à la poulie, écarté poulie basse, tirage vertical prise inversée et un bras, rowing à la Smith, rowing menton à la poulie, rotation externe à la poulie, shrugs à la Smith, curl allongé à la poulie haute, extension triceps à la corde au-dessus de la tête et prise inversée, presse une jambe, leg extension une jambe, glute-ham raise, mollets à la Smith, adduction et kickback fessiers à la poulie, flexion latérale à la poulie. Retirés du 1er lot (jamais publiés) : rowing assis à la machine et développé convergent (doublons de « Rowing poitrine appuyée » et « Chest press »), pullover, lombaires et rotation du buste à la machine (aucune image fiable) ; « prise neutre (triangle) » écarté (= prise serrée existante).
- Images : chaque exercice a un dessin animé ou 2 photos (232 dessins, 28 photos ; 26 photos ajoutées depuis free-exercise-db, domaine public, dont le saut en longueur qui n'avait rien). Toutes relues à l'œil ; noms et consignes ajustés à la photo (curl allongé, corde dos à la poulie basse). Dessins proches gardés quand le geste est le même (pendulum et V-squat = hack squat, hip thrust machine = hip thrust, flexion latérale = haltère). Dans les listes, un exercice à photos montre le schéma des muscles (comme avant) ; la photo est dans la fiche.
- Nouveau contrôle `node tools/check_exercices.js` (ids, noms, muscles, consignes, dessin ou photos, fichiers, doublons probables) lancé par `tests/v030_test.js`.
- 3e lot (Jérémy : « option 1, et ajoute des exercices qui ont déjà le dessin ») : **289 exercices, 277 dessinés, 12 en photos**. 16 exercices à photos passés au dessin (même geste ; approchant pour développé incliné/militaire machine, high row, tirages verticaux, GHD = nordic). 29 exercices ajoutés depuis des dessins Workout Guide inutilisés (suspension, pompes mur/hindoues/touche d'épaule, tractions L-sit/serviette, abdos : hollow rock, battements, touches de talons, planche jack, marche de l'ours, russian twist lesté, bûcheron élastique, Pallof hold ; fessiers : clamshell, fire hydrant, donkey kick, abduction allongé/assise élastique, monster walk, kickback élastique, ponts fessiers haltère/élastique/en marche, frog pump ; fentes latérales et croisées poids du corps, wall walk, burpees sans pompe). Suspension et tractions L-sit/serviette demandent une barre de traction (`perso.js`). Restent en photos (aucun dessin juste) : pullover, saut sur box, saut en longueur, médecine-ball, dips/extension triceps/crunch/leg curl debout à la machine, développé debout et écarté bas à la poulie, rotation externe, curl allongé.
- 4e lot (Jérémy : « si un dessin peut convenir à quelques détails près, on peut le mettre ») : **299 exercices, 297 dessinés**. Dessins approchants pour pullover (tirage bras tendus), saut sur box et en longueur (squat sauté), dips et extension triceps à la machine (dips, extension poulie), crunch machine (crunch lesté), leg curl debout (leg curl allongé), développé debout et écarté bas à la poulie (écarté poulie), curl allongé (curl poulie). Restent en photos : lancer de médecine-ball et rotation externe (aucun dessin du geste). 10 ajouts : pompes scapulaires, extension triceps allongé un haltère, abduction debout / fire hydrant / donkey kick / clamshell / frog pump / dead bug à l'élastique, avion de hanche, leg curl aux sangles (sangles demandées, `perso.js` `straps`). Pallof press élastique : dessin avec élastique (avant : poulie). Ischios < quadriceps dans l'audit moteur : 53 → 45.
- Dessins Workout Guide encore inutilisés (44) : 14 étirements, 12 activités cardio, 7 échauffements (jumping jacks, montées de genoux…), 11 doublons ou quasi-doublons d’exercices existants.
- Erreurs corrigées (déjà en ligne) : « Kickback triceps à la poulie » montrait un kickback fessiers (→ dessin triceps) ; « Pont fessier unilatéral » doublonnait « Pont fessier sur une jambe » et ne collait pas au dessin → devient « Pont fessier » (2 jambes, même id, rien de perdu).
- Moteur comparé à la version en ligne : semaines > 24 séries 111 → 83, dos < pecs 6 → 4, ischios < quadriceps 52 → 53. Tests 24/24, contrôle sans problème, audit liste + fiches sombre/clair 390 et 375 propre.
- Demande : ajouter des machines de Fitness Park. Choix de Jérémy : liste courante (option 2) + bouton pour créer son exercice (option 3).
- 20 machines ajoutées (245 exercices) : développé incliné / convergent à la machine, développé incliné et militaire à la Smith, dips assis et extension triceps à la machine, rowing assis, rowing T-bar poitrine appuyée, tirage haut (high row), tirage vertical à la machine, pullover, shrugs, presse horizontale, pendulum squat, V-squat, hip thrust à la machine, lombaires à la machine, leg curl debout, crunch et rotation du buste à la machine. Placées en fin de liste : à score égal le moteur garde les exercices connus ; pendulum, V-squat, pullover, rotation = « rare ». Dessins repris d'exercices proches quand le geste est le même, sinon schéma des muscles.
- « Créer mon exercice » : nom, 1 à 3 muscles (le 1er = principal), matériel, répétitions ou secondes, consigne. Bouton en haut de chaque « Ajouter un exercice » (Entraînement, Mes séances, modifier cette séance) → créé et ajouté d'un coup ; « Mes exercices » dans le profil (modifier, retirer en 2 appuis, remettre). Rangé dans le profil (`p.myEx`, `js/myex.js`), id `perso_…`, jamais effacé : retiré = caché des listes, l'historique garde son nom. Le programme automatique ne le choisit jamais ; il est en tête des listes « Ajouter » et « Remplacer ». Non transmis à un ami (séance ensemble, programme partagé) : il est simplement omis chez lui.
- Vérifié : 24 suites (nouvelle `tests/v030_test.js`), node --check, audits moteur (aucune nouvelle alerte, séries > 24 : 111 → 107), aperçu 390 (créer → ajouté à la séance, rechargement, Mes exercices, bibliothèque), audit d'interface 4 passes (111 écrans dont 6 nouveaux, aucun problème ; 1 alerte d'animation revérifiée propre), captures `app/_apercu/captures_v0300/`, données de l'aperçu remises. Pas vérifié sur l'iPhone.

## 08/12/2026 — v0.29.1 : retours de Jérémy sur l'iPhone
- Raccourcis de repas (Petit-déjeuner habituel, comme hier…) : glissent seulement de gauche à droite, plus de bord coupé.
- Accueil : « (au lieu de ~80) » retiré ; forme du jour en 1 ligne (« Forme moyenne : séance adaptée », le détail reste dans Ajuster).
- Partout : plus de mot seul sur la dernière ligne d'un texte (`text-wrap: pretty`, titres équilibrés) ; règle notée.
- Nutrition : « Pour compléter, au choix » (toujours cabillaud, dinde, crevettes) remplacé par une **idée pour le prochain repas**, repliable, à partir de 14 h : collation l'après-midi, dîner le soir, petite collation après 21 h 30 ; quantités calculées sur ce qui reste (kcal, protéines) en gardant de la place pour le repas suivant ; aliments mangés ces 30 derniers jours en priorité, pas ceux d'aujourd'hui ; « Une autre idée » et « Ajouter » (`K.nutrition.idea`, `K.food.ideaHtml`).
- Nutrition : repas du jour repliables (ouverts s'ils contiennent des aliments, « Tout replier / Tout déplier ») ; « Gérer mes repas » enregistrés (renommer, repas où il s'ajoute, retirer un aliment, supprimer avec confirmation), aussi depuis « Ajouter un aliment ».

## 08/12/2026 — v0.29.0 : cardio complet
- 08/12/2026 : publiée (commit f0351a5, tests GitHub OK, sw.js en ligne = kinetiks-v0.29.0). Pas encore vue sur l'iPhone.
- Records cardio dans Progrès (plus long, plus loin, meilleure allure par activité) ; message « Nouveau record » quand un record est battu. Une vitesse impossible (faute de frappe) est ignorée.
- Médailles : séances de cardio (1, 10, 25, 50, 100) et semaines à 150 min (1, 4, 12, 26). Les profils existants ne reçoivent pas de fête pour l'ancien cardio (`p.medals.c29`).
- Trophée du Club « Le plus de cardio » (minutes du mois).
- Accueil : carte « Cardio conseillé » selon objectif, niveau, âge, douleurs/tension, matériel, sport/métier (Mettre en place / Modifier / Non merci).
- Mes séances cardio : blocs échauffement, fractionné n × vite/lent, continu, retour au calme ; modèles Zone 2, 4 × 4 min, 10 × 1 min, 30-30 (`js/engine/cardioplan.js`, `js/cardio_ui.js`, `p.cardioMine`).
- Chrono guidé G3 : barre des blocs, fond et anneau orange « VITE », gris « LENT », anneau qui se vide à chaque phase, bips, écran allumé, reprise si l'appli est fermée. Le temps passé avec « Passer » ne compte ni dans la durée ni dans les kcal.
- Vérifié : 23 suites de tests, aperçu 390 sombre (éditeur, chrono vite/lent, fin, enregistrement, records, médaille, carte Entraînement), audit 4 passes. Pas vérifié : bips et écran allumé sur l'iPhone.

## 08/12/2026 — v0.28.0 : cardio planifié
- 08/12/2026 : publiée (commit 6b7d382, tests GitHub OK, sw.js en ligne = kinetiks-v0.28.0). Pas encore vue sur l'iPhone.
- Comprend la v0.27.1 : dessins des exercices de 52 à 68 px dans Entraînement et dans l'éditeur de Mes séances.
- Profil → Cardio : Non / 10 min en fin de séance / Séances de cardio (1, 2 ou 3 par semaine, ou jours choisis), activité prévue, durée prévue. Avertissement si un jour de cardio tombe la veille d'une séance de jambes.
- 10 activités : vélo, course, rameur, marche, tapis incliné, escalier, elliptique, natation, corde à sauter, autre. L'escalier et le tapis incliné sont séparés de la marche à plat (environ 2 fois plus d'énergie).
- Accueil : carte « Jour de cardio » (zone de fréquence cardiaque, kcal, C'est fait / Autre activité / Pas aujourd'hui), cœur sous les jours de cardio dans Ma semaine, carte « Cardio cette semaine » (minutes sur 150 conseillées).
- Noter du cardio : activité, durée, intensité (tranquille / soutenu / fractionné), distance facultative, aujourd'hui ou hier.
- Nutrition : la dépense du cardio s'ajoute à l'objectif de ce jour-là seulement (pastille « Cardio · +X kcal »). Calcul MET (Compendium 2024).
- Anciennes entrées de cardio gardées telles quelles (sans activité = « Cardio »).
- Boutons − / + de la charge (séance en mode liste) passés de 30 à 44 px.
- Vérifié : 22 suites (nouvelle `tests/v028_test.js`), node --check, aperçu (4 écrans cardio + Nutrition, pas d'erreur), audit d'interface 4 passes (85 écrans, aucun problème ; écrans cardio audités en plus), captures `app/_apercu/captures_v0280/`, données de l'aperçu remises. Pas vérifié sur l'iPhone.

## 08/12/2026 — v0.27.0 : Mes séances
- 08/12/2026 : publiée (commit 18c2bca, tests GitHub OK, sw.js en ligne = kinetiks-v0.27.0). Pas encore vue sur l'iPhone (à vérifier : appui long pour déplacer, fluidité des animations).
- Entraînement → carte « Mes séances » : créer une séance à son goût (nom, exercices, séries / répétitions / repos, ordre), la modifier, dupliquer, supprimer (30 séances, 20 exercices max). Réglages par défaut selon le profil (âge, niveau), modifiables d'un toucher. Rangé dans `p.mine` (`js/engine/mine.js`, `js/mine_ui.js`).
- Choisir un exercice : une puce par muscle (Pectoraux, Dos, Épaules…) → liste avec dessins, exercices dont c'est le muscle n° 1 en tête, puis « Travaillent aussi ce muscle », puis « Autre matériel ou déconseillé ». Recherche par nom ou par muscle, combinable avec la puce (demande de Jérémy pendant le travail).
- Lancer : « À la place de « X » » (compte comme la séance du jour, liste des muscles prévus non travaillés), « En plus de ma séance du jour », ou « Démarrer » un jour de repos ; aussi depuis « Faire une autre séance » de l'accueil. Le programme n'est jamais modifié.
- Fin de séance et historique : « Enregistrer comme ma séance » (séries faites seulement) ou « Mettre à jour ma séance ».
- Sécurité : exercice déconseillé (douleur, évité, âge) gardé si choisi, avec avertissement ; pas de cycle sur une séance perso (la semaine allégée s'applique) ; pas d'apprentissage faussé (pas de séance « prévue »).
- Entraînement plus court (demandes de Jérémy) : chaque exercice est une carte repliée (dessin, nom, séries × répétitions, repos) qui s'ouvre d'un toucher (réglages, Repos, Changer, Retirer). Technique, échauffement et « Comment progresser » sont passés dans la fiche du mouvement (« Mouvement, technique, progression »). Une carte ouverte à la fois.
- Réordonner en glissant (`js/drag.js`) : dans Entraînement, appui long puis glisser, sans poignée ni flèche ; dans l'éditeur de Mes séances, poignée à droite (réglages de l'exercice dans la carte dépliée). Flèches Monter/Descendre retirées.
- Numéro de l'exercice en petite pastille au coin du dessin, à moitié dehors : le dessin reste visible.
- Historique des séances replié par défaut (nombre et date de la dernière séance), ouvert d'un toucher. « 1 série » au singulier.
- Carte « Eau et compléments » retirée de l'accueil : seulement dans Nutrition.
- Finitions (lot A + B validés par Jérémy) : cartes et historique qui se déroulent / se replient (0,2 s), carte qui s'enfonce pendant l'appui long puis se soulève et se pose en douceur au lâcher, exercice ajouté avec reflet orange et retiré en se repliant, liste des exercices en fondu au changement de muscle, séance enregistrée mise en évidence (`K.motion.expand/collapse/foldCard/details/glow`, tout coupé si « Réduire les animations »). Astuce « Appui long sur un exercice pour le déplacer » jusqu'au 1er déplacement ou « Compris » (clé locale `kinetiks_dragHint`, rien dans le profil). Pastille « Ma séance » dans l'historique. Bouton de la fiche : « Technique et progression » (Entraînement) / « Technique » (éditeur).
- Vérifié : 21 suites (nouvelle `tests/v027_test.js`), node --check, audits moteur (mêmes ~230 cas qu’en v0.25, progression sans problème), audit d’interface 4 passes (85 écrans, aucun problème, refait après les animations), animations vérifiées dans l’aperçu (carte 0 → 190 px en 0,2 s), glisser testé à la souris et au doigt simulé dans l'aperçu (pas sur un vrai iPhone), aperçu (créer, chercher, enregistrer, démarrer, terminer, mettre à jour, à la place / en plus, données remises), captures `app/_apercu/captures_v0270/`. Pas vérifié sur l'iPhone.

## 08/12/2026 — v0.26.0 : onglets Nutrition et Club masquables
- 08/12/2026 : publiée (commit e7a35a4, tests GitHub OK, sw.js en ligne = kinetiks-v0.26.0). Pas encore vue sur l'iPhone.
- Profil → carte « Onglets affichés » (2 interrupteurs) ; accueil guidé : « Suivre mes repas dans l'appli » (écran 5) et « Je m'entraîne avec des amis » (écran 7). Choix par profil (`p.show`, `K.shown(p, k)`), absent = affiché : les profils existants ne changent pas.
- Nutrition masquée : onglet, anneau Protéines (les 3 autres chiffres restent, Sommeil en pleine largeur), carte Eau et compléments, carte « calories recalculées », étape nutrition de « Complète ton profil » (x sur 6) et conseils en kcal / repas du bilan de la semaine. La pesée et les objectifs de poids restent. Rien n'est effacé.
- Club masqué : onglet, invitations à une séance, bouton « Avec un ami », partages au Club, trophées. La sauvegarde en ligne reste accessible (bouton « Créer mon compte de sauvegarde » dans le profil). Un lien d'invitation au Club réaffiche l'onglet.
- Vérifié : 20 suites (nouvelle `tests/v026_test.js`), node --check, audit d'interface 4 passes (75 écrans dont 4 nouveaux, seul « Moins »), aperçu (barre à 4 et 3 onglets, accueil, nouveau profil créé sans Nutrition ni Club, données remises), captures `app/_apercu/captures_v0260/`. Pas vérifié sur l'iPhone.

## 07/12/2026 — v0.25.0 : moteur de séances « carré » (audit `docs/AUDIT_MOTEUR.md`)
- 08/12/2026 : publiée (commit 1fedeea, tests GitHub OK, sw.js en ligne = kinetiks-v0.25.0). Pas encore vue sur l'iPhone.
- Moteur 3 : âge pris en compte (60 ans et + : pas de sauts ; moins de 18 ans : 6 répétitions au moins ; RIR minimum), débutant jamais à l'échec (Heavy Duty compris), plafonds (12 séries d'un muscle par séance, 14 si prioritaire, 28 par séance, 24 par semaine), rapports dos/pecs et ischios/cuisses, gainage chaque semaine, 4 séries minimum par muscle pour force/athlétique/longévité, minimum 6 pour un muscle travaillé 1 seule fois par semaine.
- Placement : jamais le même exercice principal la veille ou le lendemain ; sport « jambes » sans jours fixes = meilleure semaine possible ; PPL 4 jours = Jambes, Poussée, Tirage, Rappel ; rappel sans jambes s'il touche la séance jambes, et il favorise les muscles vus une seule fois et le dos / les ischios en retard.
- Limite de temps : séries retirées avant les exercices, principaux à 3 séries avant tout retrait, chaque muscle du jour garde un exercice (sauf dépassement de plus de 5 min).
- Séances d'un programme ancien : règles d'âge et de niveau appliquées au démarrage (`K.sessions.safe`, note dans la séance), programme enregistré intact. Cycles (phase intensité) et nouvelle fourchette proposée après un blocage : jamais sous 6 répétitions avant 18 ans. Blocage au poids du corps détecté (total de répétitions).
- Programmes existants : carte « Un programme amélioré » (Aujourd'hui + Entraînement) qui liste ce qui change ; « Garder le mien » la retire.
- Vérifié : 19 suites (nouvelle `tests/v025_test.js`, `v015`/`v024` adaptées), `node tools/audit_moteur.js` (17 232 profils : ~38 000 cas avant, ~230 après, tous expliqués), `node tools/audit_progression.js` (912 profils × 12 semaines : aucun problème), audit d'interface 4 passes (71 écrans, seul « Moins »), aperçu (carte, séance ajustée, « Passer au nouveau »). Pas vérifié sur l'iPhone.
- Non fait, volontairement : programmes différents selon le sexe (les méta-analyses montrent des progrès relatifs comparables, Roberts 2020) ; nouveau bloc de progression (les cycles de 4 à 6 semaines existent déjà depuis la v0.9 et ont été vérifiés par la simulation).

## 07/12/2026 — v0.24.0 : programmes équilibrés et plus personnalisés (plan `docs/PLAN_V024.md`)
- Moteur 2 : séries par muscle équilibrées (8/10/12 selon le niveau, 6 avec 2 séances ; plafond 20, 22 avancé) pour volume, force + muscle, perte de gras, poids du corps. Équilibrage avant les priorités.
- Programmes existants inchangés : carte « Un programme mieux équilibré » (Aujourd'hui + Entraînement) avec les muscles qui gagnent ; « Garder le mien » = `program.keepEngine`.
- PPL 4 jours (Poussée, Tirage, Jambes, Rappel en fin de semaine) et PPL 5 jours (+ Haut, Bas). Rappel recomposé chaque semaine (`K.program.rappelFor`, `K.tweaks.effective`) : séance manquée, sinon 4 muscles en retard (fait + encore prévu), exercices du programme réutilisés.
- Préférences : répétitions (selon l'objectif, lourd, moyen, léger, mélange), repos par type d'exercice. Entraînement : toucher « 4 × 6-10 · repos » → séries, répétitions, repos gardés dans le programme.
- Vérifié : 18 suites (nouvelle `tests/v024_test.js`, `v015` mise à jour pour le PPL 4-5 jours), audit 4 passes (71 écrans, seul « Moins »), aperçu (carte, réglage, préférences, rappel). Limite : avec un temps max par séance, les exercices ajoutés peuvent être retirés le jour même.

## 07/12/2026 — v0.23.1
- Boutons « Musique (Spotify) » retirés de la séance (menu et liste), à la demande. Fonction `openSpotify` gardée dans `app.js`, plus appelée.
- Petit écran (iPhone SE) avec la pastille de repos : le dessin du mouvement est masqué (il devenait minuscule). Audit 4 passes : seul « Moins ».

## 07/12/2026 — v0.23.0 : séance en cours plus souple, Régénérer réparé
- Menu « … » de la séance : remplacer par un équivalent (mêmes muscles, ton matériel), temps de repos (0:30 à 5:00), superset séparer / changer de partenaire / créer, remettre l'exercice à zéro (charges gardées), retirer l'exercice. Tout vaut pour cette séance seulement ; le programme n'est pas touché.
- Repos : « Voir les exercices (le repos continue) » et carte « Ensuite » touchable réduisent le chrono en pastille ; toucher la pastille le rouvre. Le chrono n'est jamais arrêté.
- Pastilles de série : résultat affiché (« 70 × 9 ») une fois la série faite.
- Bip de fin de repos plus fort (3 bips carrés). Le bouton silencieux de l'iPhone coupe toujours le son d'une appli web.
- Écran de séance : dessin limité en taille ; correctif du vide en bas sur iPhone installé après fermeture du clavier (bug iOS 26) : retour en haut à la fermeture du clavier. Pas vérifié sur l'iPhone.
- Régénérer : le programme était recalculé à l'identique. Maintenant `program.shift` décale les exercices secondaires et accessoires ; les principaux restent (suivi des progrès).
- Vérifié : 17 suites (nouvelle `tests/v023_test.js`), audit 4 passes (68 écrans, seul « Moins »), parcours dans l'aperçu, captures `app/_apercu/captures_v0230/`.

## 07/12/2026 — v0.22.1 : écussons dessinés, coupes du Club, réactions au toucher
- Médailles en écussons (choix de Jérémy sur maquettes `app/_apercu/maquette_ecussons.html`) : couleur par famille (séances orange, semaines rouge, mois bleu, records violet, retours turquoise, ami rose, objectifs vert), bord en métal du palier ; bronze = écusson, argent = + ailettes, or = + laurier et gemme ; bandeau avec étoiles, ou le chiffre en grand. Dessinés en SVG dans `K.medalsUi.badge` (aucune image à télécharger). Aussi dans le bandeau de victoire (`K.motion.celebrate`, 4e paramètre).
- Trophées du Club : coupes dorées, plaque à la couleur du trophée et mois gravé (`K.medalsUi.cup`).
- Fil du Club : réactions cachées ; on voit seulement celles déjà données ; un toucher sur le message ouvre la barre 👊 🔥 💪, un 2e la referme, choisir referme (`K.tabs.club.tapPost/togglePost`, `K.club.openPost`). Rien ne change dans les données.
- Vérifié : 16 suites, audit 4 passes (63 écrans dont « Club fil, réactions ouvertes », seul « Moins »), aperçu (fenêtre médailles, fin de séance, Progrès, classement, fil ouvert/fermé en sombre et clair), captures `app/_apercu/captures_v0221/`. Pas testé sur iPhone ni sur un vrai Firebase.

## 07/12/2026 — v0.22.0 : médailles et trophées du Club (option B)
- Médailles perso (`js/engine/medals.js`, `js/medals_ui.js`) : séances (1→500), semaines complètes d'affilée (4→52), mois complets (1→12), records (1→500), retours après 3 semaines (1, 3), séances avec un ami (1→10), objectifs atteints (1→5). Bronze / argent / or. Calculées sur l'historique, rien n'est modifié.
- 1re ouverture : les médailles déjà méritées sont données d'un coup (carte « Nouveau : les médailles »). Ensuite : bandeau de victoire + bloc dans le bilan de fin de séance, carte dans Aujourd'hui si gagnée hors séance (objectif). Progrès : carte Médailles + fenêtre complète. Partage au Club au toucher (post `medal`).
- Trophées du Club du mois précédent (Classement + icône à côté du nom + carte « Trophées de novembre » chez le gagnant) : le plus régulier (% de son plan, plafonné à 100 %), la plus longue série, le plus de records, le plus de séances ensemble. Égalité = plusieurs gagnants. Fiche membre : `stats.month` / `stats.prevMonth`, aucune règle Firebase changée.
- Séance d'un ami : `s.with` enregistré (médailles « ensemble », à partir d'aujourd'hui seulement).
- Paliers de records relevés après test : le profil test avait 166 records en 37 séances (+1 répétition compte).
- Vérifié : 16 suites (nouvelle `tests/v022_test.js`, ajoutée à la publication), audit 4 passes (62 écrans, seul « Moins »), parcours dans l'aperçu (carte Nouveau, fenêtre, fin de séance, partage au fil, trophées avec un faux Club), captures `app/_apercu/captures_v0220/`. Pas testé sur un vrai Firebase ni sur iPhone.

## 07/12/2026 — v0.21.4 : bandeau de mise à jour caché pendant les fenêtres
- Choix de Jérémy (option 3) : le bandeau « Nouvelle version » reste jusqu'à Installer ou la croix, mais se cache tant qu'une fenêtre du bas ou l'accueil est ouvert (il en masquait les boutons) et revient à la fermeture. CSS `body:has(...)` (iOS 15.4+).
- Vérifié : bandeau visible → caché fenêtre ouverte → revenu à la fermeture ; 15 suites ; audit 4 passes (60 écrans, seul « Moins »).

## 07/12/2026 — v0.21.3 : plats Gamelle & Panier plus justes
- Les 443 plats de « Ajouter un aliment » sont recalculés depuis Gamelle v83 : valeurs Ciqual 2025 (ANSES) et poids réels (partie mangée, feuilles de brick, camembert, nouilles fraîches…). Écart moyen avec les valeurs Jow : 11 % sur les calories (14 % avant).
- Vérifié : 15 suites de tests OK. Pas d'audit d'écran (aucun changement visuel).

## 07/12/2026 — v0.21.2 : invitation sur un seul écran
- Remarque de Jérémy : heure plus petite que le mot, tout sur 1 écran sans défiler, exercices dans un menu.
- Jours sur 1 ligne (7 cases : jour + date), heure en colonne étroite (104 px), titre court « Séance avec un ami », marges resserrées, « ta séance passe aussi ce jour-là » à côté de « Quand ». Exercices et mention de confidentialité derrière « Voir les N exercices » (2e écran avec Retour, le formulaire est gardé).
- Pastilles des membres plus foncées (contraste des initiales ≥ 5 pour toutes les couleurs ; avant, certaines teintes jaune-vert à 3,2).
- Vérifié : tient sans défiler en 375×667 avec 5 amis et 3 séances (600/600 px) et en 390×844 ; 15 suites ; audit 4 passes (60 écrans, seul « Moins »). Capture `app/_apercu/captures_v0212/`.

## 07/12/2026 — v0.21.1 : champs Heure et Un mot alignés sur iPhone
- Sur iPhone, le champ heure (et date) gardait sa taille native, plus haute et plus large que sa colonne : « Un mot » paraissait décalé. Champs heure/date ramenés à la taille des autres (40 px, pleine largeur de colonne). Aussi utile pour l'agenda (.ics).
- Vérifié : 15 suites, audit 4 passes (59 écrans, seul « Moins »), mesure dans l'aperçu (même hauteur, même ligne). À revoir sur l'iPhone.

## 07/12/2026 — v0.21.0 : séance ensemble
- Inviter un ou plusieurs membres du Club (ou tout le club) à faire une séance ensemble : Aujourd'hui → Ajuster → « Avec un ami », ou Club → « Faire une séance avec un ami ». On choisit la séance, le jour (7 jours), l'heure et un mot.
- Envoyé : exercices, séries, reps, repos. Jamais les charges, le poids du corps ni la santé.
- Celui qui reçoit : carte dans Aujourd'hui (J'y vais / Voir la séance / Pas dispo) et dans le fil. « J'y vais » remplace sa séance de ce jour-là pour cette fois seulement (ou y déplace une séance pas encore faite si c'est un jour de repos), avec ses propres charges ; exercices évités ou à risque pour ses douleurs remplacés. Nom « X avec Max ». Invitation pour la semaine suivante : mise en place le lundi.
- Celui qui invite : sa séance est déplacée au jour choisi (cette semaine). Le fil montre qui vient.
- Vérifié : 15 suites (nouvelle `tests/v021_test.js`), audit 4 passes (59 écrans, seul « Moins » ; corrigés : réactions et interrupteurs à 44 px, nom des interrupteurs, sous-titre des membres 11 px), parcours complet avec un faux Club (Max invite, Léa accepte), captures `app/_apercu/captures_v0210/`. Pas testé sur un vrai Firebase ni sur iPhone.

## 07/12/2026 — v0.20.1 : calcul simple si peu de données, recommandations selon le niveau
- Remarque de Jérémy : kcal « bancales », à adapter au niveau, modèle plus simple si peu d'infos.
- Moins de 2 données mesurées (% de gras, pas Santé, ≥ 4 séances sur 28 jours, pesées régulières) → calcul simple : Mifflin (ou Katch si % de gras) × facteur d'activité classique selon les séances prévues (+0,15 métier physique). Le détail dit quoi ajouter pour l'affiner.
- Selon le niveau : protéines (prise 1,6 / 1,8 / 2,0 g/kg ; sèche 2,0 / 2,2 / 2,4), surplus max 15 / 12 / 10 %, rythme de prise 0,4 / 0,3 / 0,2 % du poids.
- Exemple 80 kg, 30 ans, prise, peu de données : débutant 3 090, intermédiaire 3 030 (avant 3 240), avancé 2 920 (avant 3 130).
- Profils déjà passés en v0.20 : un total ajusté reste identique ; sinon carte « recalculé » (une carte pas encore vue part du total d'origine).
- Vérifié : 14 suites (section 6 de `v020_test.js`), audit 4 passes (56 écrans, seul « Moins »), détail affiché dans l'aperçu.

## 07/12/2026 — v0.20.0 : calories calculées plus finement (lots 1 à 4 du rapport)
- Formule selon le profil : Ten Haaf & Weijs (2014) pour les pratiquants intermédiaires/avancés (par masse maigre si le % de gras est connu et pas élevé), Katch-McArdle si % de gras connu sinon, Mifflin pour les débutants.
- Dépense détaillée poste par poste : métabolisme et vie courante (×1,35) + marche (pas Santé, sans paliers) + séances réellement faites sur 28 jours (sinon prévues) + métier physique.
- Objectif : rythme en % du poids (prise 0,4/0,3/0,2 % selon le niveau, perte 0,5-0,8 % selon le gras) ; en Auto, hypertrophie avec gras élevé → perte d'abord, moyen → recomposition (sur le % de gras ou le tour de taille). Surplus plafonné à 10 % pour les avancés.
- Garde-fous : jamais sous le métabolisme de base ; énergie disponible ≥ 30 (F) / 25 (H) kcal par kg de masse maigre + séances ; protéines sur la masse maigre en sèche quand on est sec ; remarque si glucides < 3 g/kg.
- Profils existants : conversion une seule fois (`p.nutri.engine = 2`). Ajustement déjà accepté → même total qu'avant. Sinon, si historique et écart ≥ 50 kcal : carte « Tes calories ont été recalculées » (avant → après, Voir le détail / Compris), et pas de nouvelle correction de balance pendant 14 jours (les pesées d'avant suivaient l'ancien total).
- Vérifié : 14 suites (nouvelle `tests/v020_test.js`, ajoutée à la publication), conversion sur le profil test (2 820 → 3 150 kcal, enregistrée), audit 4 passes (56 écrans, seul « Moins »), captures `app/_apercu/captures_v0200/`.

## 07/12/2026 — v0.19.0 : « Haut du corps en priorité » (4 jours)
- Remarque de l'ami : 4 séances, hypertrophie, priorités pecs + biceps → l'appli proposait 2 séances jambes (Haut/Bas × 2). Les priorités n'ajoutaient que des séries.
- Nouveau type de programme « Haut du corps en priorité » (4 jours) : Pecs & dos · Jambes complètes · Pecs & épaules · Dos & biceps. Pecs, dos, épaules et bras 2 fois par semaine, jambes 1 fois. Auto le choisit quand toutes les priorités sont en haut du corps (pecs, dos, épaules, biceps, triceps, trapèzes, avant-bras).
- Dans ce type : +1 série sur les exercices des muscles prioritaires, plafond 20 séries/semaine, aucun exercice ajouté (avant : un écarté le jour des jambes, biceps à 28 séries). Exemple avancé salle : pecs 11 → 17 séries, biceps 15 → 20, quadriceps 14 → 7.
- Jours fixes : « Pecs & dos » jamais la veille de « Pecs & épaules » ou « Dos & biceps ».
- Profils existants : rien ne change tout seul. Carte dans Aujourd'hui « Un programme mieux adapté à tes priorités » : Passer au nouveau programme / Garder 2 séances jambes (fixe Haut/bas).
- Vérifié : 13 suites (section 9 de `v015_test.js`), audit 4 passes (56 écrans, seul « Moins »), parcours proposition → nouveau programme → garder, captures `app/_apercu/captures_v0190/`.

## 07/12/2026 — v0.18.9 : semaine au-dessus des chiffres du jour
- Aujourd'hui : séance du jour → Ma semaine → chiffres du jour (poids, protéines, pas, sommeil). Vérifié : 13 suites, audit 4 passes (56 écrans, seul l'ancien « Moins »), capture `app/_apercu/captures_v0189/`.

## 07/12/2026 — v0.18.8 : chiffres du jour refaits, pas en 1 toucher
- Aujourd'hui : 2 vues au choix (Profil → Apparence → « Chiffres du jour ») : **Détaillée** (par défaut, 4 cases 2×2 : poids + courbe 13 jours + évolution sur ~7 j, protéines, pas, sommeil avec anneau de couleur) ou **Classique** (une ligne, chiffre dans l'anneau). Champ `p.ringView` ('classic' ou null).
- Pas : seulement ceux du jour ; sinon la case affiche « Mettre à jour » (hier en rappel). Un toucher lit le presse-papiers rempli par le raccourci « Pas → Kinetiks » (`pas;aujourd'hui;N`), sinon ouvre l'aide pour créer le raccourci (`K.health.quickUpdate/openQuick`, `docs/RACCOURCI_SANTE.md` §2). Heure de mise à jour affichée.
- L'écran Aujourd'hui se redessine quand on revient dans l'appli.
- Limite assumée : une appli web ne peut pas lire Santé toute seule à chaque ouverture (réservé aux applis de l'App Store) et iOS demande un toucher pour coller.
- Vérifié : 13 suites (+ `aujourd'hui/hier` dans `nutrition_test.js`, `ringView` dans `v018_test.js`), audit 4 passes (56 écrans dont vue classique et aide Pas, seul l'ancien « Moins »), poids à 3 chiffres sur 375 px, captures `app/_apercu/captures_v0188/`. Pas testé sur l'iPhone : le raccourci et le collage.

## 07/12/2026 — v0.18.7 : petites animations
- Module `js/motion.js`. Deux familles seulement : réponse à un geste, et moments de victoire (rares). Tout coupé par « Réduire les animations ».
- Gestes : boutons qui s'enfoncent ; série cochée = coche qui se dessine et puce qui rebondit (seulement celle qu'on vient de cocher) ; chiffres qui défilent jusqu'à leur nouvelle valeur (pesée, protéines, eau) avec l'anneau qui suit ; changement d'onglet en fondu court (plus de cartes une par une).
- Repos : anneau qui se vide en continu, 3 dernières secondes qui battent en orange, éclair orange + vibration (si l'iPhone l'accepte) à la fin.
- Victoires : bandeau « Nouveau record » dès la série validée (1RM estimé meilleur que toutes les séances d'avant et que les séries du jour, jamais la 1re fois sur un exercice), « Objectif atteint » (une fois), fin de séance qui se construit (chiffres qui montent l'un après l'autre, records qui apparaissent), « Ma semaine · Complète » (pastilles une à une la 1re fois).
- « Déjà fêté » gardé dans une petite clé locale du téléphone, rien dans le profil.
- Vérifié : 13 suites (+ record en direct dans `v018_test.js`), audit 4 passes (54 écrans, seul l'ancien bouton « Moins »), séance simulée (record, repos, fin), captures (`app/_apercu/captures_v0187/`). Pas testé sur l'iPhone (vibration, fluidité).

## 07/12/2026 — v0.18.6 : carte Nutrition « A+ »
- Les 4 anneaux de Nutrition remplacés par une carte : grand anneau « kcal restantes » découpé par repas (rouge si dépassé), 3 barres protéines / glucides / lipides avec repère à 80 % et coche quand c'est atteint, ligne des repas, 1 seul conseil (ampoule). Chip « Jour d'entraînement · +150 kcal » les jours de séance.
- Couleurs des macros : bleu (protéines), violet (glucides), vert (lipides), réglées séparément en sombre et en clair (`--m-prot/--m-carb/--m-fat`).
- Animation courte (anneau, barres, chiffre qui compte) seulement quand les calories changent ; coupée si l'iPhone demande « réduire les animations ».
- Toucher l'anneau : détail par repas (kcal / repère du repas, macros).
- Sans objectif réglé : totaux du jour + bouton « Régler mon objectif ».
- Conseils calories/protéines rangés dans la carte (balise `k` dans `K.nutrition.advice`), plus de doublon dans le journal.
- Vérifié : 13 suites, audit 4 passes (54 écrans, seul l'ancien bouton « Moins »), cas 5 repas et objectif dépassé, captures (`app/_apercu/captures_v0186/`). Pas testé sur l'iPhone.

## 07/12/2026 — v0.18.5 : « Complète ton profil »
- Carte sur Aujourd'hui (`js/setup.js`), une étape à la fois avec barre d'avancement (« 2 sur 7 ») : jours et temps, objectif nutrition, matériel et records, mensurations, objectif chiffré, sauvegarde en ligne, appli Santé. Toucher l'étape ouvre le bon réglage ; « Passer cette étape » ; × = masquée 7 jours. Disparaît quand tout est fait. Aussi pour les profils déjà créés (une étape déjà remplie compte comme faite). Remplace l'ancien rappel « Complète ton profil (1 min) ».
- Données : `p.setup = { done, hideUntil }` (ajouté à `profiles.normalize`).
- Correction v0.18.2 : une séance d'un autre jour démarrée puis abandonnée remet la semaine comme avant.
- Le premier accueil (7 écrans) reste tel quel : il remplit déjà l'essentiel ; la carte prend le relais pour le reste.
- Vérifié : 13 suites (tests dans `v018_test.js`), audit 4 passes (53 écrans, seul l'ancien bouton « Moins »), capture. Pas testé sur l'iPhone.

## 07/12/2026 — v0.18.4 : réglages plus pratiques
- Profil : « Mes préférences d'entraînement » en premier (résumé + gros bouton « Modifier mes préférences »).
- Mes préférences : changer une valeur ne fait plus remonter la fenêtre en haut (`K.ui.openSheet(html, { keepScroll })`).
- Exercices aimés / à éviter dans un menu repliable (« 2 aimés, 1 évité »), qui reste ouvert quand on change une valeur.
- Vérifié : 13 suites, audit 4 passes (53 écrans, seul l'ancien bouton « Moins »). Pas testé sur l'iPhone.

## 07/12/2026 — v0.18.3 : repas enregistrés
- Journal (Nutrition) : « Enregistrer ce repas » sous chaque repas noté → on lui donne un nom (« Petit-déjeuner habituel » par défaut), avec les mêmes aliments et quantités.
- Ensuite : raccourci en haut de Nutrition (à côté des favoris et « comme hier »), et section « Mes repas enregistrés » dans Ajouter un aliment (avec retrait). Ajout en 1 toucher dans le bon repas, annulable. 12 repas au maximum.
- Données : `p.food.meals = [{ id, name, meal, items: [{ prod, g }] }]`, vérifiées à l'enregistrement (`K.food.normalize`), comprises dans la sauvegarde en ligne. Anciennes données sans repas enregistrés inchangées.
- Vérifié : 13 suites (tests dans `v018_test.js`), audit 4 passes (52 écrans, seul l'ancien bouton « Moins »). Pas testé sur l'iPhone.

## 07/12/2026 — v0.18.2 : faire la séance d'un autre jour
- Aujourd'hui : « Faire une autre séance » sous Démarrer (et « Faire une séance quand même » un jour de repos) ouvre la liste des séances de la semaine. La séance choisie passe à aujourd'hui ; celle prévue aujourd'hui prend sa place (ou le 1er jour libre après aujourd'hui si la séance choisie était en retard). Une séance déjà faite ne bouge pas.
- Démarrer depuis l'onglet Entraînement une séance d'un autre jour fait la même chose. Entraînement, Aujourd'hui et « Ma semaine » suivent les jours déplacés ; « Remettre la semaine prévue » annule. Lundi, tout revient au programme normal.
- Données : `p.weekMove = { monday, set: { idSéance: jour } }` (`js/engine/tweaks.js` : `moveToday`, `clearMoves`), le programme n'est jamais modifié.
- Vérifié : 13 suites (tests ajoutés dans `v018_test.js`), audit 4 passes (51 écrans, seul l'ancien bouton « Moins »), capture. Pas testé sur l'iPhone.

## 07/12/2026 — v0.18.1 : coach IA, GymFit et compteur caméra retirés + marge de temps (en ligne le 07/12)
- Retirés de l'appli, code gardé pour plus tard (`js/features.js` : `K.FEATURES`, idées dans `docs/IDEES.md`) : coach IA (Ajuster, conseil du jour, fin de séance, menu nutrition, carte du profil), exercices GymFit (carte du profil), compteur de répétitions à la caméra.
- Clé Gemini effacée du profil et de la mémoire du téléphone ; clé GymFit et images GymFit en cache effacées. Historique des échanges et séances modifiées par le coach gardés.
- Temps choisi plus souple : séries et repos visent le temps choisi, mais un exercice n'est retiré que si la séance dépasse de plus de 10 % (au moins 3 min).

## 07/12/2026 — v0.18.0 : durée respectée + échauffement automatique (en ligne le 07/12)
- Cause du « 60 min → 85 min » : l'onglet Entraînement affichait la durée de la séance complète, sans le temps choisi (la séance démarrée était, elle, raccourcie). Il affiche maintenant la durée réelle, avec « raccourcie pour tenir en X min ».
- Le temps choisi est un plafond, échauffement (8 min) et cardio de fin compris : repos raccourcis (≥ 90 s principaux, ≥ 60 s autres) avant de retirer des exercices ; jusqu'à 2 exercices en 30 min. 3000 séances simulées : aucun dépassement.
- Échauffement (`js/warmup.js`) ouvert tout seul au démarrage : cardio léger 2 min + 4 mouvements selon les muscles (dessins animés) + séries montantes ; on coche, ou « Minuteur guidé ». Réglage « Échauffement au démarrage » dans Mes préférences (`prefs.warm`).
- Tests : `tests/v018_test.js` (ajouté à la publication).

## 07/12/2026 — v0.17.3 : bilan du mois et partages au Club (en ligne le 07/12)
- Bilan du mois (`js/engine/month.js`, `js/month_ui.js`) : séances, semaines actives, temps, tonnage, records battus dans le mois (pas les 1res fois), objectifs atteints ; mois précédent/suivant ; bouton dans Progrès.
- Proposé sur Aujourd'hui du 1er au 7 du mois (« Voir mon bilan » / « Pas maintenant »), une seule fois par mois (`monthSeen`).
- Image 1080 × 1920 à partager (même style que l'image de séance, `K.story.shareBlob`).
- Club : « Publier au Club » (bilan) et « Partager au Club » sur la félicitation d'objectif ; nouveaux messages « objectif atteint » et « bilan du mois » dans le fil. Jamais le poids de corps (objectif de poids = « a atteint son objectif de poids »), envoi seulement sur un toucher.
- Correction : nom de l'exercice dans un nouvel objectif (nom officiel de la bibliothèque).
- Vérifié : 12 suites, audit 4 passes (49 écrans, seul l'ancien bouton « Moins » de la liste en séance), captures `app/_apercu/captures_v0173/`. Pas testé : vrai Firebase, feuille de partage de l'iPhone.

## 07/12/2026 — v0.17.2 : objectifs chiffrés (en ligne le 07/12)
- Progrès : carte **Mes objectifs** (3 en cours max) : sur un exercice (« 100 kg × 1 au développé couché », comparé au 1RM estimé ; une série de 1 compte pour sa charge réelle) ou sur le poids de corps (moyenne des pesées des 7 derniers jours), avec une date facultative.
- Barre de progression, et « Au rythme actuel : atteint vers le … » (droite des 8 dernières semaines) ; **aucune date avant 4 semaines de données** ; « dans les temps » / « difficile à tenir » par rapport à la date choisie ; « plus d'un an » ; alerte douce si l'exercice stagne 4 semaines ; rythme de perte > 1 kg/sem signalé.
- Fiche d'un objectif : courbe + ligne verte en pointillés de l'objectif. Objectif atteint : conseil « Objectif atteint ! » dans Aujourd'hui, liste « Atteints » dans Progrès.
- Données : ajout seulement (`p.goals`, 20 gardés). Code : `js/engine/goals.js`, `js/goals_ui.js` ; `K.charts.line` accepte une ligne d'objectif.
- 12 suites OK (`tests/v017_test.js` : projection, date cohérente avec la pente, pas de date avant 4 semaines, stagnation, atteint, poids, 3 max, nettoyage) ; parcours testé dans le navigateur. Captures : `app/_apercu/captures_v0172/`.
- Serveur de test passé sur le port 8775 (le 8765 est aussi pris par une autre appli).
- **Non testé** : iPhone.

## 06/12/2026 — v0.17.1 : Mes plats (en ligne le 06/12)
- « Ajouter un aliment » : section **Mes plats** + « Créer un plat » : nom, nombre de portions (1 à 20), ingrédients pris dans la recherche habituelle (Ciqual, Open Food Facts, scan, plats Gamelle, saisie manuelle), en grammes. Total du plat et valeurs d'une portion en direct.
- Ajout au journal en portions (½ à 2), comme les plats Gamelle ; « Modifier ce plat » / « Supprimer ce plat ». Modifier ou supprimer un plat ne change pas ce qui est déjà dans le journal.
- Recherche : mes plats d'abord, puis « Plats Gamelle & Panier » (renommé pour ne pas confondre), puis Ciqual. Récents : plats affichés en kcal/portion.
- Données : ajout seulement (`p.food.dishes`, 30 plats, 30 ingrédients), seulement si la personne crée un plat ; inclus dans la sauvegarde. Code : `js/mydishes.js`.
- 12 suites OK (`tests/v017_test.js` complété) ; parcours testé dans le navigateur (créer, 4 ingrédients, ajouter 1 portion, chercher, modifier, supprimer) ; audit 4 passes (44 écrans) : seul reste l'ancien bouton − de la vue liste. Captures : `app/_apercu/captures_v0171/`.
- **Non testé** : iPhone.

## 06/12/2026 — v0.17.0 : sauvegarde en ligne vraiment automatique (en ligne le 06/12)
- Sauvegarde en ligne (compte Club) aussi **quand on quitte l'appli** si quelque chose a changé (au plus 1 fois par heure, nouvel essai 10 min après un échec), en plus de la fin de séance.
- Données **compressées** (gzip) : ~6 à 25 fois plus petites (300 séances : 267 Ko → 10 Ko) ; la limite de 900 Ko de Firebase n'est plus un risque. Les anciennes sauvegardes non compressées restent lisibles (test).
- Profil : « Sauvegarde en ligne il y a … » ; si échec ou plus de 7 jours, alerte + bouton « Sauvegarder en ligne maintenant » ; carte dans Aujourd'hui dans ces deux cas.
- Restaurer garde une **copie de secours** 7 jours : lien « Revenir aux données d'avant la restauration ».
- Accueil d'un nouveau téléphone : « J'ai déjà un compte : récupérer ma sauvegarde en ligne » → connexion → données revenues, Club relié.
- Au passage : rouge du mode clair plus foncé (#B3261E) pour les messages d'erreur (contraste 4,1 → conforme).
- 12 suites OK (nouvelle : `tests/v017_test.js`) ; testé dans le navigateur avec le faux serveur (sauvegarde, relecture, restauration + retour, échec + alerte, accueil « nouveau téléphone ») ; audit 4 passes : seul reste l'ancien bouton − de la vue liste. Captures : `app/_apercu/captures_v0170/`.
- **Non testé** : vrai Firebase, iPhone (sauvegarde à la fermeture de l'appli : iOS peut couper l'appli avant la fin de l'envoi ; la fin de séance reste le filet principal).

## 06/12/2026 — v0.16.2 : 51 nouveaux plats Gamelle (en ligne le 06/12)
- `node tools/build_gamelle.js` relancé après la v80 de Gamelle (lot 4 de 51 recettes) : 443 plats (+51), aucun exclu.
- 11 suites OK ; recherche vérifiée (« teriyaki » → « Bowl poulet teriyaki, semoule & courgette », 47 g prot.). Interface inchangée : audit non relancé.

## 06/12/2026 — v0.16.1 : plats Gamelle & Panier dans la nutrition (en ligne le 06/12)
- `tools/build_gamelle.js` lit (sans les modifier) `recipes.js`, `nutrition.js`, `groceries.js` de Gamelle et produit `app/js/data/gamelle.js` : 392 plats, valeurs par portion = même calcul que la fiche nutrition de Gamelle. À relancer quand Gamelle ajoute des recettes.
- « Ajouter un aliment » : section « Mes plats Gamelle & Panier » (3 premiers + « Voir les N plats »), protéines et kcal par portion ; fenêtre en portions (½, 1, 1,5, 2), « Protéines : X % de ton objectif du jour » (aussi pour les autres aliments).
- Limite : seules les recettes du catalogue de Gamelle sont incluses ; les recettes ajoutées à la main dans Gamelle (sur le téléphone) ne le sont pas.
- 11 suites OK ; audit 4 passes : seul reste l'ancien bouton − de la vue liste. Captures : `app/_apercu/captures_v0160/`.
- **Non testé** : iPhone.

## 06/12/2026 — v0.16.0 : eau et compléments (en ligne le 06/12)
- Nutrition : carte « Eau et compléments » (barre d'eau, + 25 cl / + 50 cl / −, une ligne par complément choisi, conseils). Aujourd'hui : même carte, seulement si la personne s'en sert déjà.
- « Mes compléments » : whey, caséine, gainer, créatine, caféine/pré-workout, vitamine D, oméga-3, magnésium, électrolytes ; valeurs de l'étiquette modifiables (dose, protéines, kcal, glucides, lipides, mg de caféine).
- Whey/caséine/gainer vont dans le journal du jour (comptent dans protéines et calories) ; − retire la dernière prise et l'entrée du journal. Créatine : 1 fois par jour, rappel « 1 à 2 kg d'eau le 1er mois », rappel de régularité si moins de 5 jours sur 7 (après 7 jours). Caféine : alerte au-delà de 400 mg ou après 16 h. Pas de bonus d'eau pour la créatine (non démontré).
- Données : ajout seulement (`p.supp`, 60 jours gardés) ; ancien profil chargé sans perte (test).
- Au passage : boutons Favori / Alternatives du journal et lignes de recherche d'aliments portés à 44 px.
- 11 suites OK (nouvelle : `tests/v016_test.js`) ; audit 4 passes : seul reste l'ancien bouton − de la vue liste. Captures : `app/_apercu/captures_v0160/`.
- **Non testé** : iPhone.

## 06/12/2026 — v0.15.6 : onglets de séance sur toute la largeur (en ligne le 06/12)
- Maquette A choisie (`app/_apercu/maquettes_onglets/`) : 1 ligne jusqu'à 4 séances (largeur partagée), puis 3+2, 3+3, 4+3 ; hauteur 64 px partout (`K.tabs.programme.pillRows`, classes `.day-rows` / `.day-row`).
- Vérifié à 375 px : 3 séances 108 px, 5 séances 108/166 px, 7 séances 79/108 px ; appui sur un onglet = change de séance.
- **Non testé** : iPhone.

## 06/12/2026 — v0.15.5 : onglets de séance centrés et de même taille (en ligne le 06/12, remplacé par v0.15.6)
- Entraînement : onglets de séance tous de la même taille (un tiers de largeur, 64 px de haut), centrés, 3 par ligne ; au-delà de 3 séances, 2e ligne centrée au lieu du défilement (classe `.day-grid`).
- Vérifié avec 2, 3, 4 et 5 séances (375 px) : 108 × 64 px partout. Capture : `app/_apercu/captures_v0153/v0155_onglets_seance.jpg`.
- **Non testé** : iPhone.

## 06/12/2026 — v0.15.4 : bandeau de mise à jour épuré, jours datés dans Entraînement (en ligne le 06/12)
- Bandeau « Nouvelle version » : plus de « Un geste, quelques secondes » (reste « Ta séance en cours est gardée » pendant une séance).
- Point vert « Séance en cours » / « En cours » (et membres en séance dans le Club) : pulse doucement (1,6 s), coupé si « Réduire les animations ».
- Onglets de séance (Entraînement) : « Lun. 7 » = jour + date de la prochaine fois (aujourd'hui compris), en 14 px.
- 10 suites OK ; audit 4 passes : seul reste l'ancien bouton − de la vue liste. Capture : `app/_apercu/captures_v0153/v0154_entrainement_bandeau.jpg`.
- **Non testé** : iPhone.

## 06/12/2026 — v0.15.3 : accueil plus propre un jour de repos + dates dans « Ma semaine » (en ligne le 06/12)
- Jour de repos (maquette A choisie, `app/_apercu/maquettes_accueil/`) : « Récupère : marche, dors bien. », bloc « Prochaine séance » (nom, nb d'exercices, durée, « Demain » ou le jour + la date), bouton « Mobilité guidée 9 min » pleine largeur, « Faire une séance quand même » en lien discret.
- « Ma semaine » : période (« 30 nov. au 6 déc. ») et numéro du jour sous chaque lettre, jour actuel en orange.
- « Ma semaine » remontée juste sous les anneaux, au-dessus du conseil : visible sans défiler (390×844).
- Piège évité : la classe `.rest-actions` existait déjà (écran de repos du minuteur) → nouvelle classe `.rest-go`.
- Test `v010` corrigé : échouait le dimanche (fenêtre de dates du défi trop courte, sans lien avec l'appli).
- 10 suites OK ; audit 4 passes : seul reste l'ancien bouton − de la vue liste (30 px). Captures : `app/_apercu/captures_v0153/`.
- **Non testé** : iPhone.

## 05/12/2026 — v0.15.2 : matériel maison, charges de départ, sport, cardio, lot C (en ligne le 05/12)
- Nouveaux fichiers : `app/js/engine/perso.js` (`K.perso`, moteur) et `app/js/perso_ui.js` (`K.persoUi`, fenêtre « Matériel, sport et cardio », ouverte depuis le profil et depuis « Mes préférences »).
- **Matériel à la maison** (si l'équipement n'est pas « Salle complète ») : haltères jusqu'à X kg, kettlebell, barre et disques, support à barre, banc, barre de traction, barres à dips, élastiques. Chaque exercice a ses besoins (`K.perso.needs`), vérifiés partout (programme, remplacer, ajouter, coach IA) via `K.program.eqOk`. Haltères/kettlebell au maximum : +1 rép. jusqu'au haut de la fourchette + 4, puis une série en plus et « descente lente (3 s) ».
- **Records connus** (squat, développé couché, soulevé de terre, développé militaire, rowing barre) → charge de départ = 1RM estimé ramené aux reps visées + 2 en réserve, −10 %, arrondi à 2,5 kg en dessous, pour le même exercice et 1-2 variantes proches à la barre. Section cachée si pas de barre à la maison. Sinon, exercice chargé jamais fait = « série d'essai » (texte guidé).
- **Sport à côté** (jours + type) : pas de séance de jambes la veille d'un sport « jambes / tout le corps / endurance » si possible ; sinon séance allégée automatiquement (−1 série et +1 rép. en réserve sur les exercices de jambes, étiquette « Allégé, sport demain », bouton « Séance normale »). Sport « surtout le haut » : aucun effet.
- **Métier physique** : semaine allégée conseillée après 5 semaines au lieu de 6, pas de série d'accessoire en plus pour les avancés.
- **Cardio** : Non / 10 min en fin de séance (case dans la séance et le bilan) / 1-2 séances par semaine (carte « Cardio cette semaine » dans Aujourd'hui, saisie en 1 geste, `p.cardioLog`). Zone 2 tirée des zones FC existantes. Jamais dans les records ni le volume. Proposé d'office (10 min) aux nouveaux profils perte de gras / longévité.
- Données : réglages vides par défaut ; **1 440 profils comparés à la sauvegarde v0.15.1 : programmes et séances identiques** (script de comparaison). Nouveaux champs ajoutés aux listes blanches (profil, séance, exercice de séance) : gardés au rechargement (testé).
- Tests : `tests/v0152_test.js` ajouté (10 suites OK, ajoutée à la publication).
- Navigateur : profil test « maison » (haltères 20 kg, banc, barre de traction, sport le dimanche, métier physique, cardio 2×) → programme sans exercice impossible, séance du samedi allégée puis « Séance normale » qui remet les séries, cardio de fin coché et gardé dans le bilan, carte cardio de l'accueil.
- Audit 4 passes (sombre/clair × 390×844/375×667) : 0 problème de contraste, texte, champ ou débordement. Corrigé au passage : zone de toucher de la barre d'avancement de la séance et de la coche de série (44 px), titres de la vue liste 10 → 12 px. **Reste (d'avant)** : boutons − / + de la vue liste de secours (30 px de large, pas la place sans refaire la ligne). Captures : `app/_apercu/captures_v0152/`.
- **Non testé** : sur iPhone ; plafond des haltères et charges de départ vus seulement en tests automatiques (pas d'historique réel).

## 04/12/2026 — v0.15.1 : l'appli apprend des séances, lot B (en ligne le 04/12, publié avec v0.15.0 et v0.14.7, tests GitHub OK)
- Nouveau module `app/js/engine/learn.js` (`K.learn`). Tout est **proposé** dans Aujourd'hui (bouton d'action, « Non », flèche « suivant »), rien n'est appliqué seul.
- **Note de fin de séance** (Facile / Correcte / Dure, dans « Séance enregistrée », `s.rating`) : 3 « dure » de suite → 1 série de moins sur secondaires et accessoires **cette semaine** (retouches de semaine `dayEdits`, programme de fond intact) ; 3 « facile » → 1 série de plus sur les accessoires.
- **Stagnation par exercice** (1RM estimé qui ne monte plus sur 3 séances, hors séances allégées/adaptées ; pas affiché si semaine allégée ou cycle) → autre fourchette (8-12 → 5-8 ou l'inverse) ou variante.
- **Exercices sautés ou remplacés** (`s.skipped`, noté à la fin de séance ; pas pendant une envie de la semaine, ni pour les exercices retirés pour tenir dans le temps) : 3 fois sur les 5 dernières séances du même jour → remplacer pour de bon (par celui choisi dans « Modifier cette séance » s'il y en a un, `p.learn.swaps`) ou retirer.
- **Séances trop longues** (`s.planned` vs durée réelle, 4 de suite à +15 % et +10 min, séances > 4 h ignorées) → temps par séance réglé + rythme réel (`p.learn.pace`) utilisé pour compresser.
- Données : anciennes séances relues à l'identique (aucun champ ajouté) ; rien n'est proposé à partir de l'historique d'avant (il manque les nouvelles infos), sauf la stagnation qui utilise les charges déjà notées. 720 profils : programme toujours identique à l'ancien moteur.
- Tests : `tests/learn_test.js` ajouté (9 suites OK, ajoutée à la publication). Navigateur : séance faite → durée prévue et exercice non fait notés, note « Dure » enregistrée, carte « 3 séances dures » → semaine allégée (24 séries en moins, principaux intacts).
- Audit 4 passes : 0 problème hors exception connue. Corrigé : étiquette verte « Charge en hausse » en clair (4,3 → 6,5). Audit : fenêtre « fin de séance » ajoutée. Profil Démo du navigateur remis comme avant le test.
- **Non testé** : sur iPhone ; propositions « stagnation », « sautés », « trop longues » vues seulement en tests automatiques (pas assez d'historique dans la démo).

## 04/12/2026 — v0.15.0 : programme sur mesure, lot A (en ligne)
- **Mes jours** (préférences + accueil écran 6) : 2 à 6 jours de la semaine ; leur nombre donne les séances/semaine. Les séances de jambes sont espacées au maximum (`placeDays`).
- **Type de programme** : auto, corps entier (2-4 j), haut/bas (2, 4, 6 j), poussée/tirage/jambes (3 ou 6 j). Choix impossible grisé, raison écrite (`splitOptions`).
- **Muscles prioritaires** (2 max) : +1 série sur leurs secondaires/accessoires, placés juste après les principaux, accessoire ajouté si < 2 jours/semaine ou < +30 % de séries (2 max par muscle).
- **Style** : supersets (si je manque de temps / toujours / jamais, appliqué à la séance), repos courts −25 % / longs +25 %, matériel préféré (bonus de choix).
- Profil : changer « séances/semaine » retire les jours fixes (message pour les rechoisir).
- Données : nouveaux réglages à « auto » par défaut. **720 profils comparés ancien/nouveau moteur : 0 différence** de programme ni de signature → aucun programme existant ne bouge, pas de carte « profil a changé » sans raison.
- Tests : `tests/v015_test.js` (120 combinaisons jours × type × matériel × niveau, priorités, repos, matériel, supersets), ajouté à la publication automatique. 8 suites OK.
- Audit 4 passes (sombre/clair, 390×844 et 375×667) : 0 problème hors exception connue. Corrigé au passage : texte gris d'une option choisie de l'accueil en clair (4,2 → OK), pastilles de séries 38 → 44 px sur petit écran (séance toujours sans défilement). Outil d'audit : attente 800 ms (mesures faussées pendant l'animation), zone `::after` des étiquettes à case, écran 6 de l'accueil ajouté.
- **Non testé** : sur iPhone (appli installée) ; création complète d'un profil par l'accueil (testé : écran 6 et enregistrement des préférences).

## 04/12/2026 — v0.14.7 : le rond du profil ouvre et ferme le profil (en ligne)
- 2e appui sur le rond en haut à droite : referme le profil et revient à l'onglet d'avant (Aujourd'hui par défaut). Libellé lu par VoiceOver : « Fermer mon profil » quand il est ouvert.
- Testé : 7 suites node OK ; navigateur 390×844, vrais appuis (Progrès → profil → Progrès), depuis Nutrition, depuis Club, sans onglet mémorisé. Rien de modifié dans les données.

## 04/12/2026 — v0.14.6 : audit contraste et tailles de boutons (en ligne)
- Audit automatique (`app/_apercu/audit.js`, non publié) sur 6 onglets, la séance en cours, le repos et 23 fenêtres, en sombre et en clair (390×844 et 375×667).
- Avant : mode clair, ~70 textes sous 4,5:1 (gris des notes à 3,3:1) ; sombre, 4 ; ~200 zones à toucher sous 44 px ; 4 textes en 10 px.
- Corrigé : gris, orange et vert du mode clair plus foncés ; rouge du sombre plus clair ; anneaux nutrition « non réglés » (le texte n'est plus pâli) ; chiffres des zones cardio ; libellés 11 px minimum ; zone à toucher invisible de 44 × 44 px sur les petits boutons ; menus déroulants 44 px ; séance en cours (Réduire, options, Précédent/Suivant, tirets des exercices).
- Club : « Classement » centré dans son onglet (débordait à droite).
- Après : 0 contraste insuffisant, 0 texte < 11 px, 0 débordement ; restent les tirets d'exercice de la séance à 56 × 36 px (voulu, pour garder l'écran sans défilement).

## 04/12/2026 — v0.14.5 : fiche exercice et bilan sur un seul écran, haut net partout (en ligne)
- Retiré « Le repos démarre tout seul » de la séance en cours.
- Fiche d'un mouvement (dessin ou photos + muscles + technique) sur un seul écran, sans défiler ; lien « Voir en photos / Voir le dessin ».
- Bilan de la semaine compact : 2 ou 3 records selon la taille d'écran, seulement les mesures notées, actions resserrées.
- Haut d'écran : variable `--safe-top` appliquée à tous les écrans et fenêtres (bande floutée d'iOS 26).
- Firebase (04/12) : règles Firestore en ligne vérifiées identiques à `firebase/firestore.rules` ; clé « Browser key » limitée aux sites 9arto.github.io, kinetiks-b7c8d.firebaseapp.com, localhost:8765 (avant : aucune limite de site ; restrictions d'API inchangées, 25 API).
- Testé : 7 suites node OK ; navigateur 390×844 sombre et 375×667 clair : fiche et bilan sans défilement, phrase absente. **À confirmer sur l'iPhone** : plus aucun flou en haut.

## 04/12/2026 — v0.14.4 : nom d'exercice touchable, schéma des muscles plus contrasté
- Toucher le nom d'un exercice ouvre sa fiche (comme la miniature) : Entraînement, séance en cours (un par un et liste).
- Schéma des muscles : en sombre, silhouette et muscles non travaillés éclaircis (ils avaient presque la couleur de la carte). Les muscles « en soutien » étaient quasi invisibles dans les deux modes (deux transparences cumulées, ~18 %) : maintenant 62 % en sombre, 40 % en clair. Variables `--bm-n`, `--bm-o`, `--bm-s-op`. Sauvegarde `sauvegardes/v0143_avant_noms_muscles/`.

## 04/12/2026 — v0.14.3 : textes plus lisibles en mode sombre, récap du profil propre
- Entraînement : les étiquettes du profil (qui passaient sur plusieurs lignes) sont remplacées par un récap sur 2 lignes fixes (style, puis « 4×/sem · Intermédiaire · Salle »), touchable pour ouvrir le profil. Précautions et « modifié par toi » en petit dessous, seulement s'il y en a. Étiquette « Démo » retirée ici (visible dans le profil). Vérifié sans coupure pour les 72 combinaisons style × niveau × matériel à 390 px. Sauvegardes `sauvegardes/*_2026-12-04_avant_recap.*`.
- Retour de Jérémy (capture Progrès) : gris trop pâles. Gris secondaire #A3A6AD → #C2C5CB (contraste 6,2 → 8,8 sur carte), gris des notes #6D7078 → #9A9DA4 (3,1 → 5,6, au-dessus du minimum 4,5). Mode clair inchangé. Sauvegarde `sauvegardes/style_2026-12-04_avant_contraste.css`.

## 04/12/2026 — v0.14.2 : haut d'écran, import GymDay
- Flou en haut de l'écran (capture iPhone de Jérémy, tous thèmes) : effet d'iOS 26 dans les applis installées sur l'écran d'accueil (bande floutée sous l'heure, non désactivable ; bug WebKit 301994). Contournement : dans l'appli installée seulement, le titre, l'écran de séance et le repos descendent sous cette bande. **À confirmer sur l'iPhone.**
- Règle ajoutée (CLAUDE.md, DECISIONS) : les données des utilisateurs ne sont jamais modifiées ni perdues par une mise à jour. Cette version n'y touche pas (thème = réglage à part, import = ajout volontaire).
- Import GymDay : `tools/gymday_to_kinetiks.py` convertit l'export zip en fichier de séances ; Profil → Sauvegarde → Importer **ajoute** ces séances au profil ouvert (rien remplacé, pas de doublon si on réimporte). Export du 04/12 : 51 séances, 794 séries validées (21/07 → 03/12), 38 exercices reliés à Kinetiks, 10 gardés avec leur nom GymDay, cardio et gainage ignorés. Fichier : `import_gymday/` (non publié).
- Sauvegarde `sauvegardes/v0141_avant_gymday/`. Testé : 7 suites node, import dans le navigateur (profil démo : 21 → 72 séances, programme et nutrition intacts, 2e import = 0, records et écrans OK).

## 05/12/2026 — v0.14.1 : thème au choix, fenêtres à glisser
- Profil → Apparence : Auto (suit le téléphone) · Sombre · Clair. Gardé sur le téléphone (`kinetiks_theme`), appliqué avant l'affichage (`js/theme.js`, chargé juste après le CSS).
- Fenêtres du bas (Ajuster, aliments…) : glisser vers le bas pour fermer, depuis la barre du haut ou n'importe où si la fenêtre est en haut de son défilement. Petit glissement = la fenêtre revient.
- Sauvegarde `sauvegardes/v0140_avant_theme_glisser/`. Testé : 7 suites node, navigateur 390 px (3 modes avec téléphone clair et sombre, glissements simulés). À confirmer au doigt sur l'iPhone.

## 05/12/2026 — v0.14.0 : suite de l'audit (points 1 à 10, sauf notifications)
- Mises à jour légères : photos des mouvements et dessins (pose 1) rangés dans un cache d'images séparé (`kinetiks-img-v1`) qui survit aux versions. Plus de 7,6 Mo retéléchargés à chaque version, seulement ~100 Ko de code. La première mise à jour vers 0.14 télécharge encore les images une fois.
- Publication : la mise en ligne GitHub lance d'abord les 7 suites de tests + vérification de syntaxe ; si un test échoue, rien n'est publié.
- Clé Firebase : guide pour la limiter au site (`docs/CLUB_FIREBASE.md` §7). **À faire par Jérémy** dans Google Cloud.
- Profil : listes courtes (« Intermédiaire », « Salle complète ») + précision en dessous (« 1-3 ans »).
- Entraînement : nom de la séance sous le jour (« LUN · Pecs & dos »), sur 2 lignes si besoin.
- Progrès : 5 records puis « Voir tout (N) ».
- Bandeau « Nouvelle version » : marge en bas, il ne cache plus les boutons.
- Nutrition sans objectif : anneaux grisés, pas de cible, pas de cible par repas.
- Club : lien d'invitation `…/Kinetiks/#club=CODE` (message de partage). Le code est gardé pendant la création du profil et du compte, puis carte « Rejoindre ». Sur iPhone, un lien s'ouvre dans Safari, pas dans l'appli installée : le code reste dans le message.
- Club : le créateur peut retirer un membre (Réglages du Club → Membres → Retirer). Le membre retiré ne peut plus revenir avec le code (`banned`). **Règles Firebase à recoller** (`firebase/firestore.rules`).
- Sauvegarde `sauvegardes/v0139_avant_audit/`. Testé : 7 suites node, navigateur 390 px clair/sombre, Club avec le faux serveur (invitation, retrait, retour refusé). Pas testé : vrai Firebase, vrai iPhone.

## 05/12/2026 — v0.13.9 : réglages du Club repliés
- « Mes réglages du Club » (pseudo, partage, sauvegarde, profil, autres clubs, déconnexion) replié par défaut, s'ouvre d'un geste et reste ouvert quand le fil se met à jour. Sauvegarde `sauvegardes/club_tab_2026-12-05_avant_reglages.js`.

## 05/12/2026 — v0.13.8 : numéro des miniatures d'exercice
- La pastille du numéro (1, 2…) sur les miniatures était presque noire : maintenant pastille ronde orange (couleur d'accent) avec le chiffre contrasté, en clair comme en sombre. Sauvegarde `sauvegardes/style_2026-12-05_avant_badge.css`.

## 05/12/2026 — v0.13.7 : coach qui réfléchit, séances du coach, noms de séance par muscles
- Coach IA : pendant l'attente, icône qui pulse + 3 points animés + étapes qui défilent (« Je relis tes dernières séances… »). Animation coupée si « réduire les animations » est activé.
- Séances modifiées par le coach : pastille « Coach IA » sur la séance du jour, point orange dans « Ma semaine », mention dans Entraînement → Séance, et repère « coach » dans l'historique et la séance en cours (`session.byCoach`, désormais conservé au chargement).
- Noms de séance par muscles (choix de Jérémy) : Pecs & dos, Dos & épaules, Quadriceps, Fessiers & ischios, Cuisses & pecs, Fessiers & dos, Jambes & épaules, Pecs & épaules, Dos & biceps, Jambes complètes. Programmes et historiques existants convertis au chargement (`K.program.migrateNames`), y compris les anciens programmes sans type de séance.
- Bouton crayon pour renommer une séance (Entraînement) ; le nom choisi survit à la mise à jour du programme (`p.dayNames`, par type de séance). Nom vide = nom proposé.
- Pastilles de la semaine : 2 lettres tirées du nom (« PD », « FI »).
- Sauvegardes `*_2026-12-05_avant_coachmark.*`, `*_avant_noms.*`, `icons_2026-12-05_avant_pencil.js`. Testé : suites node, faux coach (attente), renommage et conversion dans le navigateur (390 px).

## 05/12/2026 — v0.13.6 : pastilles des membres du Club (retour de Jérémy : « ? » à la place de l'image)
- Cause du « ? » : à l'inscription, le Club lisait le profil avant que le pseudo soit enregistré → pseudo vide envoyé au club. Corrigé (`K.cloud._pendingPseudo`).
- Pastilles rondes avec initiales (2 lettres) sur une couleur par membre (ordre d'arrivée dans le club, 10 couleurs). Sans pseudo : icône personne. Le fil affiche le pseudo actuel du membre (suit les changements).
- Nouveau : Réglages du Club → « Mon pseudo · changer ».
- Pas de photo de profil : Firebase Storage exige désormais la formule payante (Blaze) ; à rediscuter si besoin.
- Sauvegardes `*_2026-12-05_avant_avatars.*`. Testé en local avec un faux club (clair, 390 px).
- **Coach Gemini** (retour : la clé gratuite d'un ami ne marche pas) : l'appli prenait le Flash le plus récent de la liste sans vérifier qu'il est gratuit. En offre gratuite certains modèles ont un quota de 0 ou de 20/jour. Désormais `K.gemini.run` essaie les modèles dans l'ordre (6 max) et garde le premier qui répond ; bascule seul si le quota du jour est épuisé. « Tester » pose une vraie mini-question. Messages d'erreur précis (API non activée, pays, quota du jour, par minute). Sauvegarde `sauvegardes/gemini_2026-12-05_avant_modeles.js`. Testé avec un faux Google (7 cas), pas avec la vraie clé.

## 05/12/2026 — v0.13.5 : Club bloqué sur « Connexion au Club… » sur iPhone
- Cause probable (non reproductible sur ordinateur, où le site en ligne marche) : `getAuth()` de Firebase charge une fenêtre cachée de connexion Google qui peut figer l'appli installée sur iPhone. Remplacé par `initializeAuth` sans cette fenêtre (on n'utilise que email + mot de passe).
- Délai maximum de 20 s, puis message clair et bouton « Réessayer ». « Réessayer » restait bloqué (défaut ancien) : corrigé.
- Sauvegardes : `sauvegardes/firebase_2026-12-05_avant_ios.js`, `sauvegardes/club_2026-12-05_avant_ios.js`. À confirmer sur l'iPhone.

## 05/12/2026 — v0.13.4 : Club branché sur Firebase (projet `kinetiks-b7c8d`)
- `app/js/club/config.js` rempli avec la configuration Web (non secrète). Sauvegarde : `sauvegardes/config_2026-12-05_avant_firebase.js`.
- Testé en local : l'onglet Club affiche « Créer un compte », le SDK Firebase s'initialise sans erreur. Aucun compte de test créé.
- Reste à faire dans la console Firebase (Jérémy) : vérifier Email/Mot de passe activé (étape 3), base Firestore + règles `firebase/firestore.rules` publiées (étape 4), domaine `9arto.github.io` autorisé (étape 5). Puis créer le 1er compte sur le site en ligne.

## 05/12/2026 — v0.13.3 : clé Gemini refusée (retour de Jérémy)
- « Cette clé ne ressemble pas à une clé Gemini » : la vérification refusait tout espace, retour à la ligne, guillemet, tiret typographique de l'iPhone ou point. La clé collée est maintenant nettoyée (et extraite si elle commence par AIza), points acceptés ; message d'aide si elle reste incomplète. Même nettoyage pour GymFit.
- Testé : 7 cas de collage abîmé avec une fausse clé (node + appli locale). Non testé avec la vraie clé (je ne la tape jamais) : à vérifier avec « Tester ».

## 05/12/2026 — v0.13.2 : dessins et haut d'écran (retour de Jérémy)
- Dessins animés : seulement le début et la fin du mouvement (pose du milieu retirée partout : son trait était plus épais). Images fixes (accueil, miniatures) : 1re pose.
- Séance : l'en-tête opaque reste affiché sous l'heure (c'est lui qui supprime le flou d'iOS sur les autres écrans) ; chrono centré.
- Testé navigateur (390×844) ; 7 suites node OK. **Flou à confirmer sur iPhone** (impossible à reproduire hors iPhone). Sauvegardes : `sauvegardes/*_2026-12-05_avant_poses.*`.

## 05/12/2026 — v0.13.1 : séance plein écran sur iPhone (retour de Jérémy)
- Corrigé : en séance, la page glissait et le haut de l'écran (sous l'heure) était flou. La vue « un par un » occupe maintenant exactement l'écran, sans défilement (le dessin s'agrandit ou se réduit selon la taille du téléphone) ; bande opaque sous l'heure. La vue « liste » défile toujours.
- Testé navigateur : iPhone SE (375×667) et grand iPhone (430×932), tout visible ; 7 suites node OK. Sauvegardes : `sauvegardes/*_2026-12-05_avant_pleinecran.*`.

## 04/12/2026 — v0.13 : refonte de l'ergonomie (style « Fonte » sombre) — local, non publié
- Sauvegarde avant : `sauvegardes/app_2026-12-04_avant_refonte/` (+ `style_…css`, `icons_…js`). Maquettes de référence : `app/_apercu/index.html`, copie privée https://claude.ai/artifact/LyXus5mwVQtf27AuQxAQDN.
- **Fondations** : couleurs Fonte (fond #1B1C1F, orange #F0A30A gardé), mode clair auto recoloré « Craie », une seule police, chiffres alignés, cartes sans bordure, symboles ▶ ✕ ＋ ★ remplacés par des icônes Lucide (72), messages en bas.
- **Onglets** : Aujourd'hui · Entraînement (programme + historique + minuteur libre) · Nutrition (nouvel onglet, `js/tabs/nutrition.js`) · Progrès · Club. Profil, changement de profil, sauvegarde, clés : rond avec l'initiale en haut à droite. Titre de l'écran en haut (date sur Aujourd'hui).
- **Aujourd'hui** : grande carte séance (dessin du 1er exercice, Démarrer / Ajuster) ; feuille **Ajuster** = temps dispo, forme du jour, version adaptée ou normale, liste des exercices, modifier, échauffement, coach IA, muscles, envie de la semaine, cycle / semaine allégée en cours ; **4 anneaux** pesée (feuille avec + / − maintenus), protéines, pas, sommeil ; **un seul conseil à la fois** (sommeil, profil changé, forme, préférences, bilan, sauvegarde, cycle, semaine allégée, conseil du jour), « Plus tard » ou › pour passer au suivant ; semaine.
- **Séance en cours plein écran** (sans en-tête ni onglets) : un exercice à la fois, barre d'avancement cliquable, séries en pastilles, dessin animé en grand (touche = fiche), gros + / − charge et reps (chiffres saisissables au clavier), bouton « Série X faite », passage auto à l'exercice suivant (supersets alternés). **Repos plein écran** : anneau, −15 s / +30 s / Passer, carte « Ensuite ». Menu « … » : vue liste (ancienne vue, de secours), mouvement, compteur caméra, disques, ± série, repos, Spotify, notes, terminer, abandonner. « Réduire » revient à Aujourd'hui (le repos devient un bandeau).
- Testé : 7 suites node OK. Navigateur format iPhone, sombre et clair : les 6 écrans sans erreur, Démarrer → série validée → repos plein écran → Passer → série 2, menu, vue liste, réduire avec repos en cours, feuille Ajuster (forme « moyen » → version adaptée), anneaux, conseils.
- **Non testé** : Safari/iPhone réel (hauteur d'écran, clavier sur les gros chiffres), écran de repos téléphone en veille, Club réel.

## 04/12/2026 — v0.12 (envie de la semaine, modifier une séance, propositions du coach IA) — local, non publié
- **Envie de la semaine** (écran Aujourd'hui) : plus de bras, focus fessiers/jambes, plus de haut, semaine motivée, semaine légère, nouveauté, pas ma salle (poids du corps / haltères), moins de jours. Valable jusqu'au dimanche, puis le programme habituel revient seul. Bouton « Revenir au normal ».
- **Modifier cette séance** (Aujourd'hui) : changer, retirer, ajouter un exercice, ± séries. Vaut pour cette séance seulement, effacé une fois la séance faite. « Rétablir la séance prévue ». Dans Programme, « Changer » demande : *Cette séance seulement* (par défaut) ou *Pour toujours*.
- **Coach IA** : quand on lui demande un changement, il ajoute une proposition vérifiée par l'appli (exercices connus, matériel, douleurs, séance jamais vide) → carte **Appliquer / Refuser**, puis **Annuler** possible. Nouveau raccourci « Modifier ma semaine ». Le coach voit la semaine réellement suivie et la liste des exercices autorisés.
- Moteur : `app/js/engine/tweaks.js` ; écrans : `app/js/tweaks_ui.js`. Le programme de fond (`p.program`) n'est jamais modifié par ces retouches.
- Testé : 7 suites node OK (`tests/v012_test.js` : 2 061 semaines avec envie, tous profils, aucune séance vide ni exercice interdit). Navigateur format iPhone clair + sombre : envie, modification de séance, choix de portée dans Programme, coach avec réponse simulée (proposition valide, partielle, invalide ; appliquer, annuler).
- **Non testé** : vraie réponse de Gemini (pas de clé de mon côté) → à essayer avec la clé de l'ami : « Modifier ma semaine », puis vérifier que la carte Appliquer/Refuser apparaît.
- Sauvegarde : `sauvegardes/app_2026-12-04_avant_envies_coach/`.

## 04/12/2026 — v0.11.1 (retours iPhone) — local, non publié
- Icône : K orange sur fond sombre (l'ancienne, K noir sur orange, devenait noir sur noir avec les icônes sombres d'iOS 26). Source : `tools/icon.svg`. Il faut supprimer et rajouter l'appli sur l'écran d'accueil pour voir la nouvelle icône.
- Haut de l'écran flou : l'en-tête ne restait pas collé (overflow-x: hidden sur html/body) → le contenu passait sous l'heure, flouté par iOS. Corrigé (overflow-x: clip) + en-tête opaque. Vérifié dans le navigateur ; à confirmer sur iPhone.
- Sauvegardes : `sauvegardes/icons_2026-12-04_avant_icone_sombre/`, `sauvegardes/style_2026-12-04_avant_entete.css`.

## 04/12/2026 — v0.10.2 + v0.11 en ligne, testées sur iPhone par Jérémy : fonctionnent.

## 03/12/2026 — v0.11 (225 exercices, dessins animés, nouveau schéma des muscles)
- **225 exercices** (90 + 135, liste validée : `docs/EXERCICES_V011.md`) : Smith, kettlebell, landmine, belt squat, machines d'abduction/adduction, chaise romaine, élastiques. Muscle **adducteurs** et groupe **isolation hanche** ajoutés (1 emplacement en « Bas du corps B »).
- Moteur : kettlebell (pas de 4 kg), matériel peu courant (`rare`) proposé en dernier, débutant = jamais d'exercice de difficulté 3, leg curl swiss ball réservé à la salle. Douleurs/problèmes de santé : nouveaux exercices à risque ajoutés à chaque liste.
- **Dessins animés** (Workout Guide, CC BY-SA 4.0) : 221 exercices, 3 poses (1-2-3-2), silhouette orange, fond clair/sombre selon le thème ; 4 sans dessin → mini schéma des muscles. Photos réelles repliées sous « Voir en photos ». Dessins simplifiés : 18 → 8 Mo (`tools/build_drawings.js`), miniatures gardées hors-ligne, autres poses au fil des fiches.
- **Schéma des muscles MuscleMap** (MIT) remplace l'ancien (`tools/build_bodymap.js`). Crédits dans Exos & Profil.
- Testé : 6 suites node OK (360 programmes « problèmes : 0 », 5 040 avec douleurs). Navigateur format iPhone clair + sombre : liste (221 dessins + 4 schémas), fiche animée, schéma face/dos, séance du jour, bandeau de mise à jour ; aucune erreur.
- **Non testé** : consignes des 135 nouveaux exercices et listes « à risque » rédigées par Claude (à relire par un coach/kiné).

## 03/12/2026 — v0.10.2 (aliments à l'unité, douleurs et problèmes de santé)
- Aliments comptés à l'unité : boutons − / + et ½ 1 2 3 4 (« 2 œufs »), lien « peser en grammes » si besoin. 455 aliments Ciqual ont une unité (règles `UNITS` dans `js/engine/foods.js`), produits du commerce = « portion » de l'étiquette. Le journal affiche « 2 œufs » au lieu de « 100 g ».
- Portions corrigées : œuf 55 → 50 g (calibre M sans coquille), orange 150 → 130 g, kiwi 75 → 70 g, galette de riz 10 → 8 g, carré de chocolat 10 → 5 g.
- Douleurs : + cou/nuque, hanche, cheville/Achille. Nouveau groupe « Problèmes de santé » : scoliose, hernie discale/sciatique, hernie abdominale/inguinale, tension élevée, ostéoporose (exercices écartés + conseil). Accueil et Préférences rangés en 2 groupes.
- Vérifié : 6 suites node OK (dont programme scoliose + hernie sans exercice à risque) ; navigateur taille iPhone : saisie 2 œufs, mode grammes, journal, écran des préférences.
- Non vérifié : poids moyens des unités (estimations courantes, pas une source unique) ; listes d'exercices par problème de santé = précautions choisies par Claude, à faire relire par un kiné.

## 03/12/2026 — v0.10.1 (bandeau de mise à jour)
- Nouvelle version publiée → le téléphone la télécharge en arrière-plan, puis un bandeau « Nouvelle version · Installer » s'affiche au-dessus du menu (`K.update` dans `js/app.js`). Toucher « Installer » = activation + rechargement ; ✕ = plus tard (revient au prochain retour dans l'appli).
- Vérification d'une nouvelle version à chaque retour dans l'appli et toutes les 30 min. La séance en cours est gardée.
- Vérifié dans le navigateur (taille iPhone, sombre et clair) : 1re installation sans bandeau, bandeau à la nouvelle version, « Installer » recharge et supprime l'ancien cache, ✕ ferme. 6 suites node OK.
- Non testé en vrai : sur iPhone (appli ajoutée à l'écran d'accueil).

## 03/12/2026 — v0.10 (récupération + Club)
- Icônes Lucide (ISC) fines et monochromes : accueil, Club, bandeaux, écrans vides, bilan de séance (`js/data/icons.js`, `K.icon()`).
- Mobilité guidée (`js/recovery.js`, `K.mobility`) : 4 routines 5-8 min, minuteur, transitions 5 s, vibration, photo si dispo. « S'échauffer » sur la séance du jour (haut/bas/complet selon les muscles), « Mobilité récupération » les jours de repos.
- Sommeil (`K.sleep`) : conseil si ≥ 3 nuits de suite < 7 h (données Santé), masquable pour la journée.
- Cardio (`K.cardio`, Scan & Stats) : zones FC (Tanaka, Karvonen si FC repos importée), objectif de pas réglable (7 000 par défaut), ligne « pas/jour » sur Aujourd'hui si des pas sont importés.
- Image de fin de séance 1080×1920 (`js/share.js`, `K.story`) : partage iPhone, sinon image à enregistrer. Sans aucune donnée corporelle.
- Programme partagé par lien (`K.progShare`) : contenu dans le « # » du lien (jamais envoyé au serveur), aperçu puis import, données vérifiées (exercices connus, nombres bornés, pas de HTML).
- Défis du Club (`js/club/challenges.js`, onglet Club → Défis) : séances du mois / de la semaine (chacun) ou volume cumulé (collectif). Progression calculée sur chaque téléphone. Règles Firebase ajoutées (`challenges`).
- Vérifié : 6 suites node OK ; navigateur iPhone sombre/clair : mobilité complète, sommeil, cardio, image, lien de programme, défis (faux serveur).
- Non testé en vrai : partage d'image vers Instagram (iPhone), défis sur un vrai Firebase.

## 03/12/2026 — v0.9.1 (aperçu des exercices)
- Miniature photo sur chaque carte (programme, séance, bibliothèque, choix d'un remplaçant). Toucher = fiche avec photos animées + schéma des muscles.
- Schéma du corps face/dos (`js/bodymap.js`) : principaux en orange, soutien en orange pâle. Aussi dans la fiche bibliothèque et « Muscles travaillés » de la séance du jour. Exercices sans photo (11) : vignette du schéma recadrée.
- Emojis décoratifs retirés partout (forme du jour = pastille de couleur, Club = rang 1-2-3, favoris = ★, préférences = « Aimé / Éviter »). Gardés : réactions du Club.
- Vérifié : 5 suites node OK, navigateur taille iPhone en sombre et clair.

## 03/12/2026
- Fait : sauvegarde de l'original, audit (`AUDIT.md`), plan (`PLAN.md`), décisions (option B, club reporté, iPhone, Gemini, maintenance via Claude).
- **Étapes 1-2 faites** (version 0.2, `app/`, copie `sauvegardes/app_2026-12-03_etape2`) :
  - structure multi-fichiers, design d'origine conservé, onglets fonctionnels ;
  - accueil avec validation, mode démo, profils multiples, modification du profil ;
  - suivi du poids, IMC, métabolisme de base ; minuteur de repos (son + fin de repos) ;
  - clé Gemini (stockée localement, exclue des exports) ; export/import JSON avec fusion ;
  - appli installable (manifest, icônes, hors-ligne réseau d'abord).
  - Testé dans le navigateur (format iPhone) : tous les parcours OK, aucune erreur console.
  - Non testé : vrai iPhone (nécessite la mise en ligne, étape 9), ouverture en double-clic (prévue pour marcher, non vérifiable ici).
- **Étape 3 faite** (version 0.3, copie `sauvegardes/app_2026-12-03_etape3`) :
  - base de 90 exercices en français (`app/js/data/exercises.js`) avec consignes techniques ;
  - moteur à règles (`app/js/engine/program.js`) : organisation selon la fréquence, choix des exercices selon style/niveau/matériel, séries-reps-repos-RIR, progression, volume par muscle, durée estimée ;
  - repères nutrition (`app/js/engine/nutrition.js`) ;
  - onglet Programme : jours de la semaine (aujourd'hui présélectionné), remplacer / déplacer / retirer / ajouter un exercice, minuteur réglé sur le repos de l'exercice, bandeau si le profil change, régénération.
  - Testé : 360 combinaisons de profils (`node tests/engine_test.js`, 0 problème) + parcours dans le navigateur, aucune erreur.
- **GymFit intégré** (version 0.4, copie `sauvegardes/app_2026-12-03_gymfit`, module `app/js/api/gymfit.js`) :
  - clé saisie dans Exos & Profil (stockée sur l'appareil, hors exports), bouton « Tester » (quota réel, gratuit), compteur local du mois, vidage du cache ;
  - schéma SVG des muscles aux couleurs Kinetiks dans chaque carte d'exercice (case 84 px du design d'origine) ;
  - fiche détaillée (muscles, étapes, conseils, erreurs — en anglais) + correction de la correspondance si GymFit a choisi le mauvais exercice ;
  - recherche dans les 5 800 exercices (suggestions gratuites, hors quota) et ajout au programme ;
  - cache 30 jours, ≤ 30 requêtes/min, messages clairs (clé refusée, quota atteint, réseau).
  - Testé avec une **fausse API** reproduisant la doc : tout OK, SVG piégé neutralisé, sans clé l'appli reste identique.
  - **Non testé avec une vraie clé** : formats réels des réponses et autorisation navigateur (CORS). Premier test à faire par l'ami (coller la clé, « Tester », ouvrir le programme).
- **Version 0.5** (copie `sauvegardes/app_2026-12-03_v0.5`, avant : `app_2026-12-03_avant-etape4`) :
  - **Étape 4 Séance** : démarrer depuis Programme ou Séance, une ligne par série (charge −/+, reps, ✓), minuteur lancé à chaque série validée, chrono et progression, charge recopiée sur les séries suivantes, charges proposées (double progression, ↑), notes, bilan de fin (durée, séries, tonnage, records), historique avec détail et suppression. Séance en cours conservée si l'appli se ferme.
  - **Étape 5 Stats** : séances de la semaine, régularité (semaines d'affilée), volume hebdo (graphique 8 semaines), séries par muscle sur 7 jours vs zone 10-20, courbe de 1RM estimé par exercice, records, tendance et courbe de poids.
  - **Étape 3b Coach IA Gemini** : bouton dans Programme et dans le bilan de séance, 4 questions rapides, discussion libre, bouton « Tester » la clé (affiche le modèle retenu).
  - **Étape 6 (partielle)** : bibliothèque des 90 exercices (recherche, filtre muscle, fiche + record perso). Pas d'animations (GymFit v2 n'en fournit pas).
  - Mode démo : 6 semaines de séances simulées pour voir les stats.
  - Correctif : le mode hors-ligne pouvait resservir d'anciens fichiers après une mise à jour.
  - Testé : `node tests/sessions_test.js` (OK), `node tests/engine_test.js` (0 problème), parcours complets dans le navigateur au format iPhone, aucune erreur console. Coach IA testé avec une **fausse API Google** (choix du modèle, prénom non envoyé, réponse piégée neutralisée, erreurs).
  - **Non testé** : vraie clé Gemini, vraie clé GymFit, vrai iPhone.
- **Version 0.6** (copie `sauvegardes/app_2026-12-03_v0.6`, avant : `app_2026-12-03_avant-club`) :
  - **Club (étape 8)** : comptes email, créer/rejoindre un club par code, inviter (partage ou code affiché), fil d'activité automatique (séance, records) avec réactions, planning de la semaine, classement (séances, séries, tonnage, régularité), « en séance » en direct, sauvegarde/restauration en ligne. Règles de sécurité `firebase/firestore.rules`, guide `docs/CLUB_FIREBASE.md`.
  - **Extras** : écran allumé pendant la séance, calcul des disques (barre 20/15/10), séries d'échauffement, mensurations + courbe, photos de progression (sur le téléphone, comparaison avant/après), semaine allégée conseillée, rappel de sauvegarde.
  - Correctif : 1,25 kg s'affichait 1,3.
  - Testé : 3 tests node OK ; parcours complets au format iPhone avec un **faux serveur** Club, aucune erreur console.
  - **Non testé** : vrai Firebase et règles, écran allumé, vrai iPhone, vraies clés Gemini/GymFit.
- **Version 0.7** (copie `sauvegardes/app_2026-12-03_v0.7`, avant : `app_2026-12-03_avant-v0.7`) :
  - % de gras estimé (US Navy) dans Mensurations, courbe, bouton « Utiliser dans mon profil ».
  - Photos des mouvements (79 exercices sur 90) dans la bibliothèque, le programme (« ▶ Voir le mouvement ») et la séance.
  - Journal alimentaire (Programme → « Mon assiette aujourd'hui ») : scan de code-barres, recherche, récents, saisie manuelle, total vs repères, 7 jours.
  - Compteur de reps par caméra (« 📹 Compter mes reps » en séance) : compte, signale les reps incomplètes, annonce à voix haute, remplit et valide la série.
  - Testé : tests node OK (dont compteur simulé et journal) ; vrai Open Food Facts (Nutella par code, recherche « skyr ») ; lecture d'un code-barres dessiné par le lecteur iPhone ; détection de posture réelle sur les photos d'exercices (Chromium sans écran) ; écran caméra complet avec caméra simulée.
  - **Non testé** : vraie caméra (iPhone), vraie personne devant la caméra, WebKit/Safari.
- **GitHub** : dépôt public `9arto/Kinetiks`, branche main, **sans** `original/` (retiré de l'historique). GitHub Pages activé : https://9arto.github.io/Kinetiks/
- **Version 0.8 : nutrition reliée à tout le profil + Santé iPhone** (copie `sauvegardes/app_2026-12-03_v0.8`, avant : `app_2026-12-03_avant-v0.8`) :
  - Objectifs nutrition dans le profil : perdre, recomposition, maintenir, prendre (ou automatique d'après le programme), rythme, poids visé, 3 à 5 prises par jour, régime (omni, pesco, végé, vegan), aliments évités (8 allergènes).
  - Moteur (`engine/nutrition.js`) : Katch-McArdle si le % de gras est connu (profil, mensurations ou Santé), sinon Mifflin. Activité d'après les pas réels (Santé) ou la fréquence. Déficit ≤ 25 % et ≤ 1 %/sem., surplus ≤ 15 %, planchers 1 200/1 500 kcal. Protéines par objectif. Fibres, sucres, sel, eau. +150 kcal les jours d'entraînement (moyenne de la semaine conservée). Ajustement d'après la tendance réelle du poids (régression sur 28 jours, ≥ 4 pesées sur ≥ 14 jours, ±250 kcal max, au plus tous les 14 jours). Date estimée pour le poids visé.
  - Table Ciqual 2025 (ANSES) intégrée : 3 337 aliments, hors-ligne, 85 Ko compressé. Recherche instantanée sans accents ; Open Food Facts en second pour les produits du commerce.
  - Journal par repas, « il te reste X kcal / Y g de protéines » avec des grammes concrets, alertes fibres/sucres/sel, aliments qui pèsent le plus, alternatives (conseils + Ciqual plus léger + Open Food Facts mieux noté au Nutri-Score).
  - « Mon plan » : chiffres expliqués pas à pas, journée type avec quantités (aliments adaptés à chaque repas, régime et allergies respectés), bouton « Menu par le coach ».
  - Import Santé (`health.js`) : export.zip lu en flux sur le téléphone (zip64 compris), ou texte d'un Raccourci (`docs/RACCOURCI_SANTE.md`). Pas dédoublonnés iPhone/montre.
  - Forme du jour (Programme) : sommeil, FC au repos et VFC comparés à la moyenne des 30 jours, ou ressenti en 3 touches. Conseil adapté (RIR +1, séance allégée).
  - Export agenda `.ics` : séances récurrentes chaque semaine avec rappel.
  - Coach IA : reçoit objectifs, repères, moyenne du journal, tendance du poids, moyennes Santé, forme du jour.
  - Testé : 4 suites node OK, dont `nutrition_test.js` (journée type sur 36 cas, faux export Santé zip, import texte, forme du jour, agenda). Navigateur au format iPhone : objectifs, plan, recherche Ciqual, ajout, journal, alternatives, import texte, forme du jour, profil, agenda ; aucune erreur.
  - **Non testé** : vrai export Santé d'un iPhone (taille, formats réels), Raccourci réel, Safari/iPhone, téléchargement `.ics` sur iPhone. Open Food Facts « meilleur Nutri-Score » : serveur en panne le jour du test (erreur gérée, message affiché).
- **Version 0.9 : fluidité + personnalisation** (copie `sauvegardes/app_2026-12-03_v0.9`, avant : `app_2026-12-03_avant-v0.9`) :
  - Écran **Aujourd'hui** (1er onglet, remplace Programme) : forme du jour, séance du jour avec « J'ai 30/45/60/75/90 min » et durée recalculée, version adaptée à la forme, repas (reste à manger, favoris, « comme hier », annuler), pesée en 1 touche (+/− maintenus), semaine en un coup d'œil, conseil du jour, bilan. Le programme détaillé s'ouvre depuis cet écran (« ← Aujourd'hui » pour revenir).
  - **Accueil guidé en 7 écrans** (prénom, objectif + niveau, corps, poids visé, alimentation, matériel/jours/temps, douleurs + Santé) ; carte « Complète ton profil » pour les profils existants ; « Mes préférences » dans Exos & Profil.
  - **Douleurs** (épaule, coude, poignet, bas du dos, genou) : exercices à risque écartés, séance complétée par des exercices sans risque si elle se vide trop. **Exercices aimés 👍 / évités 🚫** (aussi depuis « Changer » dans le programme).
  - **J'ai X minutes** : 1 série de moins sur les secondaires → supersets (repos après le 2e) → retrait d'accessoires → en dernier recours 1 série de moins sur les principaux (jamais retirés).
  - **Forme du jour** : bouton « version adaptée » (forme moyenne : RIR +1 et 1 série de moins sur les secondaires ; forme basse : séance allégée). Le ressenti seul suffit désormais.
  - **Cycles de 5 semaines** proposés (1 bouton) : volume, intensité, allégée ; au cycle suivant, variante proposée pour les principaux qui stagnent.
  - **Bilan de la semaine** (dimanche/lundi) : séances, records, poids moyen, tour de taille, nutrition, 3 actions.
  - Finitions : vibration de confirmation (Android ; iPhone iOS 18+), transitions douces (désactivées si « Réduire les animations »), **mode clair automatique** selon le réglage du téléphone.
  - Correctifs : durée des séances démo (affichait des milliers de minutes), RIR « 3+ » mal augmenté en semaine allégée.
  - Testé : 5 suites node OK, dont `v09_test.js` (2 160 programmes avec douleurs, 864 séances compressées, cycles, bilan). Navigateur au format iPhone, clair et sombre : accueil 7 écrans, Aujourd'hui, 30 min + forme moyenne, superset (15 s puis repos), préférences + régénération, « ne plus proposer », favoris, comme hier, journée type notée, bilan ; aucune erreur.
  - **Non testé** : vibration sur un vrai iPhone, rendu Safari/iPhone, mode clair sur iPhone.
- Prochaine : créer le projet Firebase (guide), test iPhone sur https://9arto.github.io/Kinetiks/ + Club réel + vrai export Santé.
