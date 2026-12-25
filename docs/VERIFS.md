# Vérifications avant chaque publication

À faire **à chaque version**, avant de dire « fini » et avant `git push`. Noter le résultat dans `docs/SUIVI.md` (ce qui est testé, ce qui ne l'est pas).

## 1. Données des personnes (règle n° 1)
- Aucune mise à jour ne modifie ni ne supprime profil, programme, exercices, historique, nutrition, photos : on ajoute ou on convertit sans perte.
- Toute conversion de données est testée sur des données existantes (profil de test avec historique) avant publication.
- Sauvegarde datée dans `sauvegardes/` des fichiers modifiés, avant de les modifier.

## 2. Tests automatiques
```bash
for t in tests/*_test.js; do node "$t" > /dev/null || echo "ÉCHEC $t"; done
```
```bash
for f in app/sw.js app/js/*.js app/js/*/*.js; do node --check "$f"; done
```
- Toutes les suites doivent passer (34 en v0.37) (la publication sur GitHub les relance et bloque si l'une échoue).
- Code qui touche la page (`document`, `window`) : protégé par `typeof document === 'undefined'` pour les tests node.

## 3. Audit d'interface (contraste, tailles, débordements)
**Méthode rapide (depuis le 09/12/2026)** : `node tools/audit/run.js` fait les 4 passes en même temps dans un navigateur invisible au moteur de Safari (WebKit, Playwright 1.56.1, marche sur macOS 13), profil démo neuf, contrôle « texte illisible » compris, erreurs JS relevées. ~1 min 30. Rapport et captures des écrans en alerte : `app/_apercu/audit_out/` (`--shots` = tous les écrans, `--only=dark-390` = une passe). Installer l'outil la 1re fois : `cd tools/audit && npm install` (dossier `node_modules` non publié). Captures d'écrans précis : `node tools/audit/shot.js <dossier> light 390x844 "<js>|<nom>"`.

Méthode manuelle (si l'outil ne marche pas) — dans le navigateur (aperçu « kinetiks », port 8775), console de la page :
```js
await new Promise((ok) => { const s = document.createElement('script'); s.src = '/_apercu/audit.js?' + Date.now(); s.onload = ok; document.head.appendChild(s); });
window._R = null; kRunAll().then((r) => (window._R = r));
```
Puis lire `window._R` (environ 1 min 30). À passer **4 fois** : sombre et clair, en 390 × 844 et 375 × 667. Thème : `K.theme.set('dark')` ou `K.theme.set('light')` (anglais ; un autre mot laisse « Auto »), puis vérifier que le fond a bien changé avant de lancer la passe.

**Moteur de séances modifié** (`js/engine/program.js`, `sessions.js`, `cycle.js`, `learn.js`) : lancer aussi `node tools/audit_moteur.js` (17 000 profils, 2 min) et `node tools/audit_progression.js` (12 semaines simulées, 20 s), comparer avec `docs/AUDIT_MOTEUR.md`.
Seuils (tous à 0 problème, sauf exception notée) :
- **Contraste** du texte ≥ 4,5:1 sur son fond (≥ 3:1 si texte ≥ 24 px ou gras ≥ 19 px), dans les **2 thèmes**.
- **Texte** ≥ 11 px.
- **Champs de saisie** ≥ 16 px (sinon l'iPhone zoome quand on touche le champ).
- **Zones à toucher** ≥ 44 × 44 px. Petit bouton : ajouter sa classe à la liste `::after` en fin de `style.css` (zone invisible), sans `overflow:hidden` sur lui.
  Exception acceptée : tirets des exercices de la séance (56 × 36 px).
- **Rien ne dépasse** à droite de l'écran.
- **Boutons à icône seule** : ont un `aria-label`.
- Après un ajout de zone `::after` : vérifier qu'elle ne recouvre pas un bouton voisin (toucher le centre de chaque bouton tombe sur lui).
- Nouvel écran ou nouvelle fenêtre : l'ajouter à la liste de `kRunAll()` dans `app/_apercu/audit.js`.

- **Contrôles du thème** (champ `theme` de l'audit, v0.34) : `shape` bouton/pastille pas en capsule ou hauteur hors 36/40/44/48/56 · `font` bouton à 13,3 px ou < 13 px · `case` case à cocher native visible · `coupé` libellé de bouton ou texte court avec chiffre sur 2 lignes · `centre` texte d'un bouton décentré en hauteur (> 3 px) · `durée` transition de bouton hors .15/.25/.35 s · `déborde` texte plus large que son bouton (v0.34.3) · `chevauche` deux éléments touchables qui se recouvrent, ou deux capsules collées à moins de 4 px (v0.34.1) · `FENÊTRE : défile` pour une fenêtre marquée `data-noscroll`. Sur l'iPhone, vérifier aussi qu'ouvrir/fermer un bloc ne fait pas remonter la page (le navigateur de test ne reproduit pas ce bug). Le contrôle de départ injecte un faux défaut de chaque sorte et échoue s'il n'en voit pas un. Nouvel écran : utiliser les classes du thème (`btn-*`, `chip`, `segmented`, `label.tag`) et il est vérifié d'office.

## 3 bis. Essais de panne (depuis la v0.37)
Les tests et l'audit regardent l'appli quand tout va bien. À refaire dès qu'on touche à l'enregistrement, à l'import, au Club ou à une suppression ; un essai non fait se dit dans le rapport.
- Mémoire pleine : aucun « Enregistré » affiché, message visible, export possible.
- Restaurer sur le même téléphone, puis comparer champ par champ avant/après.
- Fichier importé abîmé ou coupé : refusé, rien de modifié.
- Données du Club mal formées : ignorées ou nettoyées.
- Limites silencieuses : chercher `.slice(-`, `MAX`, `KEEP_DAYS` ; chacune efface-t-elle des données ?
- Chaque écran de l'audit contient bien ce que dit son nom (`must(sélecteur, nombre)`).

## 4. Vérification à l'œil (captures)
- Écrans modifiés, en sombre et en clair, en 390 × 844 et 375 × 667.
- Fenêtres qui doivent tenir **sans défilement** (fiche d'un mouvement, bilan, séance en cours) : `scrollHeight <= clientHeight`.
- Textes alignés et centrés, rien de coupé (ex. onglets du Club à 4 colonnes).
- Pas d'emoji décoratif ; icônes Lucide.

## 5. iPhone (appli installée sur l'écran d'accueil)
- Haut d'écran : toujours `var(--safe-top)`, jamais `env(safe-area-inset-top)` directement (bande floutée d'iOS 26).
- Fenêtres du bas : hauteur max sous la bande (`openSheet(html, { fit: true })` ou `{ tall: true }`).
- Ce que le navigateur de l'ordinateur ne montre pas (flou du haut, vibrations, Club connecté, export Santé) : le dire à Jérémy et lui demander de vérifier sur son iPhone.

## 6. Mise à jour et publication
- Version augmentée à 2 endroits : `VERSION` dans `app/sw.js` et le libellé en bas du profil (`app/js/tabs/profil.js`).
- Nouveau fichier JS ou CSS : ajouté à la liste `FILES` de `app/sw.js`.
- Docs : `docs/SUIVI.md` (daté), `docs/REGLES.md` / `docs/DECISIONS.md` si besoin, une ligne en haut de `docs/VERSIONS.md` (et `docs/TESTS.md` si nouveau test). `CLAUDE.md` reste court : ne pas y ajouter les versions.
- Ne jamais publier `original/`, `import_gymday/`, `app/_apercu/`, `sauvegardes/`, ni de clé API.
- Publier seulement si Jérémy dit « publie ». Après `git push` : attendre que `https://9arto.github.io/Kinetiks/sw.js` affiche la nouvelle version.
- Audit : `kRunAll` coupe lui-même les animations (sinon fausses alertes de contraste dans les fenêtres du bas). Après une retouche CSS : vider le cache hors-ligne **et** recharger 2 fois (le navigateur garde l'ancienne feuille de style).
