/* v0.34 : thème harmonisé (contrôles statiques ; l'audit tools/audit/run.js vérifie le rendu réel). */
const fs = require('fs'), path = require('path');
const A = path.join(__dirname, '../app');
const css = fs.readFileSync(path.join(A, 'css/style.css'), 'utf8');
const js = (f) => fs.readFileSync(path.join(A, 'js', f), 'utf8');
let ok = 0, ko = 0;
const t = (name, cond) => { if (cond) ok++; else { ko++; console.error('ÉCHEC : ' + name); } };
// Jetons du thème
['--h-big: 56px', '--h: 48px', '--h-sm: 40px', '--d1: .15s', '--d2: .25s', '--d3: .35s', '--ease:'].forEach((x) => t('jeton ' + x, css.includes(x)));
t('boutons sans taille propre à 15 px', /\nbutton \{ font-size: 15px; \}/.test(css));
t('cases à cocher dessinées (appearance none)', /input\[type="checkbox"\] \{ -webkit-appearance: none; appearance: none;/.test(css));
t('choix multiples orange', css.includes('label.tag:has(input:checked) { background: var(--accent)'));
t('sélecteur actif orange', /\.segmented button\.active \{ background: var\(--accent\); color: var\(--on-accent\)/.test(css));
t('glissements coupés si « Réduire les animations »', css.includes('::view-transition-old(*), ::view-transition-new(*) { animation: none !important; }'));
// Toute case à cocher de l'appli est dans une pastille (label.tag) ou un grand choix (ob-check)
const all = fs.readdirSync(path.join(A, 'js'), { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => js(f)).join('\n');
const boxes = all.match(/<label class="[^"]*"[^>]*><input type="checkbox"/g) || [];
const naked = (all.match(/<input type="checkbox"/g) || []).length;
t('chaque case à cocher a son label (pastille ou grand choix)', boxes.length === naked && boxes.every((b) => /class="(tag|ob-check)/.test(b)));
// Menu « … » de la séance
const se = js('tabs/seance.js');
const menu = se.slice(se.indexOf('  openMenu(i) {'), se.indexOf('  _sheetHead('));
t('menu de séance sur un écran (data-noscroll)', menu.includes('data-noscroll'));
t('menu sans « Voir le mouvement »', !/(tile|row)\('[a-z-]+', 'Voir le mouvement/.test(menu));
t('menu en grille', menu.includes('menu-grid'));
// Mouvement
const mo = js('motion.js');
t('K.motion.vt sans glissement sous une fenêtre', mo.includes("#sheetBackdrop.open") && mo.includes('startViewTransition'));
t('déroulé commun (fold, details)', mo.includes('  fold(headSel, wasOpen, redraw)') && mo.includes('initDetails()'));
console.log('v034 : ' + ok + ' ok, ' + ko + ' échec(s)');
process.exit(ko ? 1 : 0);
