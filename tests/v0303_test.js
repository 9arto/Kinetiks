// Vérifie v0.30.3 : astuces au premier usage, régime déplacé dans « Complète ton profil ». Lancer : node tests/v0303_test.js
const K = require('./load.js')(['js/storage.js', 'js/ui.js', 'js/profiles.js', 'js/data/exercises.js', 'js/engine/program.js', 'js/engine/nutrition.js',
  'js/engine/sessions.js', 'js/setup.js', 'js/tips.js']);
K.db = K.db || {}; K.db.save = () => {};
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };

// 1. Profil existant sans astuces : aucune vue, rien d'autre ne change.
const old = K.profiles.normalize({ name: 'Ancien', sex: 'M', age: 30, height: 178, weight: 80, setup: { done: { prefs: 1 } } });
ok(old.tips && JSON.stringify(old.tips.seen) === '{}' && !old.tips.off, 'ancien profil : astuces toutes à voir');
ok(old.setup.done.prefs === 1 && !old.setup.askDiet, 'ancien profil : carte du profil inchangée');

// 2. Astuces vues et « ne plus afficher » gardées au rechargement ; clés inconnues ignorées.
old.tips = { seen: { today: 1, live: 1, bidon: 1 }, off: true };
const again = K.profiles.normalize(JSON.parse(JSON.stringify(old)));
ok(again.tips.seen.today === 1 && again.tips.seen.live === 1 && !again.tips.seen.bidon && again.tips.off === true, 'astuces conservées');
ok(K.profiles.normalize({ name: 'X', tips: 'n\'importe quoi' }).tips.seen, 'valeur invalide = remise à zéro propre');

// 3. Toutes les astuces sont courtes (une bulle, pas un mode d'emploi).
Object.entries(K.tips.LIST).forEach(([k, [ico, t]]) => {
  ok(t.length <= 170, 'astuce ' + k + ' trop longue (' + t.length + ')');
  ok(typeof ico === 'string' && ico, 'astuce ' + k + ' sans icône');
});

// 4. Étape « habitudes alimentaires » : seulement pour les nouveaux profils qui suivent leurs repas.
const mk = (setup, show) => { const p = K.profiles.normalize({ name: 'N', sex: 'M', age: 30, height: 178, weight: 80, setup, show }); p.prefs = K.program.normalizePrefs({ done: true }); return p; };
const diet = (p) => K.setup.state(p).left.some((s) => s.key === 'diet');
ok(diet(mk({ askDiet: 1 })), 'nouveau profil : étape régime proposée');
ok(!diet(mk(null)), 'ancien profil : pas d\'étape régime');
ok(!diet(mk({ askDiet: 1 }, { nutrition: false })), 'nutrition masquée : pas d\'étape régime');
ok(!diet(mk({ askDiet: 1, done: { diet: 1 } })), 'étape régime faite : plus proposée');
ok(K.profiles.normalize(JSON.parse(JSON.stringify(mk({ askDiet: 1 })))).setup.askDiet === 1, 'askDiet conservé au rechargement');

console.log(fails ? fails + ' échec(s)' : 'v0.30.3 : tout est bon');
process.exit(fails ? 1 : 0);
