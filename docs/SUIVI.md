# Suivi

Le plus récent en haut. Avant la v0.34 : `docs/archives/SUIVI_jusqu_a_v0.33.md`.

## 29/12/2026 — v0.38.1 : barre du bas et contrôle des gestes (en ligne le 31/12/2026)
- Pastille de la barre immobile avec « Réduire les animations » (elle bougeait encore) et plus fluide.
- Outils : `tools/gestes/` ajouté ; l'audit mesure aussi les écrans qui entrent en fondu ; `docs/VERIFS.md` réduit au propre à Kinetiks.
- Vérifié : 35 suites, audit 4 passes à 0 alerte, gestes à 0 défaut, 16 faux défauts tous vus. Pas testé : vrai iPhone. Copie d'avant : `sauvegardes/2026-12-29-avant-controles/`.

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
