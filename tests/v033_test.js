// Vérifie v0.33 : pas et sommeil masqués par défaut sur Aujourd'hui, réaffichables, données Santé gardées. Lancer : node tests/v033_test.js
const K = require('./load.js')(['js/storage.js', 'js/ui.js', 'js/profiles.js']);
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };
const health = { series: { steps: { '2026-12-08': 8000 }, sleep: { '2026-12-08': 7.2 } } };
const old = K.profiles.normalize({ name: 'Ancien', health: JSON.parse(JSON.stringify(health)) });
ok(old.show.dayHealth === false && !K.shown(old, 'dayHealth'), 'ancien profil : pas et sommeil masqués');
ok(K.shown(old, 'nutrition') && K.shown(old, 'club'), 'les onglets restent affichés');
ok(JSON.stringify(old.health.series) === JSON.stringify(health.series), 'données Santé gardées');
old.show.dayHealth = true;
const again = K.profiles.normalize(JSON.parse(JSON.stringify(old)));
ok(again.show.dayHealth === true && K.shown(again, 'dayHealth'), 'réaffiché : conservé au rechargement');
ok(!K.shown(null, 'dayHealth'), 'sans profil : masqué');
ok(K.profiles.normalize({ name: 'X' }).suppFold === false, 'compléments dépliés par défaut');
ok(K.profiles.normalize({ name: 'X', suppFold: true }).suppFold === true, 'compléments repliés : gardé au rechargement');
console.log(fails ? fails + ' échec(s)' : 'v0.33 : tout est bon');
process.exit(fails ? 1 : 0);
