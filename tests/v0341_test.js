// Vérifie v0.34.1 : conseils masqués par défaut et gardés, conseils lus gardés, page qui ne remonte plus en haut, boutons empilés. Lancer : node tests/v0341_test.js
const fs = require('fs'), path = require('path');
const K = require('./load.js')(['js/storage.js', 'js/ui.js', 'js/profiles.js']);
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };
const A = (f) => fs.readFileSync(path.join(__dirname, '..', 'app', f), 'utf8');
// Conseils et repères : masqués par défaut, réaffichables, réglage gardé au rechargement
const p = K.profiles.normalize({ name: 'X' });
ok(!K.shown(p, 'nutriTips'), 'conseils masqués par défaut');
p.show.nutriTips = true;
const p2 = K.profiles.normalize(JSON.parse(JSON.stringify(p)));
ok(K.shown(p2, 'nutriTips'), 'conseils réaffichés : gardé au rechargement');
ok(p2.show.dayHealth === false && p2.show.nutrition && p2.show.club, 'autres réglages d\'affichage inchangés');
// Conseils lus : gardés, nettoyés, 60 au plus
const p3 = K.profiles.normalize({ name: 'Y', tipsRead: { list: ['a', 'b', 3, null] } });
ok(JSON.stringify(p3.tipsRead.list) === '["a","b"]', 'conseils lus gardés');
ok(K.profiles.normalize({ name: 'Z', tipsRead: { list: Array.from({ length: 90 }, (_, i) => 't' + i) } }).tipsRead.list.length === 60, '60 conseils lus au plus');
ok(K.profiles.normalize({ name: 'W' }).tipsRead === null, 'ancien profil : rien à convertir');
// Page qui remontait en haut : seulement pendant la séance
const vp = A('js/viewport.js');
ok(/scrollTo\(0, 0\)/.test(vp) && /classList\.contains\('live'\)\) window\.scrollTo/.test(vp), 'remise en haut réservée à l\'écran de séance');
// Boutons à la suite : pile pleine largeur, plus de boutons sur une même ligne qui se touchent
ok(/class="btn-stack"><div class="btn-pair">/.test(A('js/tabs/programme.js')) && /\.btn-pair \{[^}]*1fr 1fr/.test(A('css/style.css')) && /\.btn-stack \{[^}]*gap: 8px/.test(A('css/style.css')), 'Partager et Régénérer côte à côte, Agenda dessous, avec un écart');
// Haut d'écran : fondu sous la barre, plus de coupure
ok(/\.topbar::after \{[^}]*linear-gradient/.test(A('css/style.css')), 'fondu sous la barre du haut');
// Lignes de liste : le texte de gauche prend la place libre
ok(/\.list-row > span\[style\*="min-width:0"\] \{ flex: 1 1 auto; \}/.test(A('css/style.css')), 'texte des lignes de liste pleine largeur');
// Pastille des conseils : seulement les non lus
ok(/TIPS_OFF: true/.test(A('js/food.js')) && !/row\('nutriTips'/.test(A('js/tabs/profil.js')), 'Conseils et repères retirés de l\'appli');
ok(/tipsToggle\(el\)/.test(A('js/food.js')) && /seen\.indexOf\(k\) < 0\)\.length/.test(A('js/food.js')), 'pastille = conseils non lus');
// v0.34.2 : barre du haut fluide (plus de recalcul de toute la page à chaque image), fondu invisible tout en haut
const css = A('css/style.css'), app = A('js/app.js');
ok(!/documentElement\.style\.setProperty\('--tk'/.test(app), 'la variable de défilement n\'est plus posée sur toute la page');
ok(/animation-timeline: scroll\(root block\)/.test(css) && /@keyframes kTbBar/.test(css), 'barre animée par Safari selon le défilement');
ok(/\.topbar::after \{ opacity: var\(--tk, 0\); \}/.test(css), 'fondu invisible tout en haut');
ok(/\.topbar \{ height: calc\(var\(--safe-top\) \+ var\(--tb-full, 76px\)\); padding-bottom: 10px; will-change: transform;/.test(css), 'la barre ne change plus de hauteur');
// v0.34.3 : Club (onglets à la largeur du texte, classement redessiné, planning en lignes), lignes de liste sans rang étiré
const club = A('js/tabs/club.js');
ok(/\.segmented\.seg-4 \{ grid-template-columns: repeat\(4, auto\); \}/.test(css), 'onglets du Club à la largeur de leur nom');
ok(/class="rk-list"/.test(club) && /rk-bar/.test(club) && /Pas encore de séance/.test(club), 'classement : barre des séances, pas de « 0 sem. d\'affilée »');
ok(/class="cp-grid"/.test(club) && /chip cp-slot/.test(club), 'planning : une ligne par jour, capsules à la taille du doigt');
ok(!/\.list-row > span:first-child:not\(:only-child\) \{ flex/.test(css), 'plus de 1re colonne étirée dans les lignes de liste');
console.log(fails ? fails + ' échec(s)' : 'v0.34.1 : tout est bon');
process.exit(fails ? 1 : 0);
