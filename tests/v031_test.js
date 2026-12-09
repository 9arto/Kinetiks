// Vérifie v0.31 : indicateur d'écart avec la dernière fois, cadre des dessins, fichiers publiés. Lancer : node tests/v031_test.js
const fs = require('fs');
const path = require('path');
const K = require('./load.js')(['js/storage.js', 'js/ui.js', 'js/profiles.js', 'js/data/exercises.js', 'js/data/exercise_drawings.js', 'js/data/wg_box.js', 'js/engine/sessions.js']);
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };

// 1. Écart avec la dernière fois : seulement quand ça change.
const last = { sets: [{ kg: 80, reps: 6 }, { kg: 80, reps: 5 }] };
ok(K.sessions.cmp(last, 0, 'kg', 80, false) === null, 'même charge : rien');
let c = K.sessions.cmp(last, 0, 'kg', 82.5, false);
ok(c && c.up && c.n === '2,5 kg' && c.txt === 'de plus', 'charge en hausse : « 2,5 kg de plus »');
c = K.sessions.cmp(last, 1, 'reps', 4, false);
ok(c && !c.up && c.n === '1 rép.' && c.txt === 'de moins', 'répétitions en baisse : « 1 rép. de moins »');
c = K.sessions.cmp(last, 3, 'reps', 7, false);
ok(c && c.up && c.n === '2 rép.', 'série en plus : comparée à la dernière série faite');
c = K.sessions.cmp({ sets: [{ kg: null, reps: 30 }] }, 0, 'reps', 35, true);
ok(c && c.n === '5 s', 'exercice en secondes');
ok(K.sessions.cmp(null, 0, 'kg', 80) === null, 'pas de dernière fois : rien');
ok(K.sessions.cmp(last, 0, 'kg', null) === null, 'champ vide : rien');
ok(K.sessions.cmp({ sets: [{ kg: null, reps: 8 }] }, 0, 'kg', 10) === null, 'poids du corps la dernière fois : pas de comparaison de lest');

// 2. Chaque dessin a un cadre valide (dans 512 × 512, non vide).
const slugs = [...new Set(Object.values(K.DRAWINGS))];
const miss = slugs.filter((s) => !K.WG_BOX[s]);
ok(!miss.length, 'cadre manquant pour : ' + miss.join(', '));
Object.entries(K.WG_BOX).forEach(([s, b]) => {
  ok(Array.isArray(b) && b.length === 4 && b[0] >= 0 && b[1] >= 0 && b[2] <= 512 && b[3] <= 512 && b[2] - b[0] > 40 && b[3] - b[1] > 40, 'cadre invalide : ' + s);
});

// 3. Fichiers : chargés par la page et mis en cache hors-ligne ; versions alignées.
const app = (f) => fs.readFileSync(path.join(__dirname, '..', 'app', f), 'utf8');
const sw = app('sw.js'), html = app('index.html');
ok(/'js\/data\/wg_box\.js'/.test(sw), 'wg_box.js dans le cache hors-ligne');
ok(/<script src="js\/data\/wg_box\.js"><\/script>/.test(html), 'wg_box.js chargé par la page');
const v = (sw.match(/kinetiks-v([\d.]+)'/) || [])[1];
ok(v && app('js/tabs/profil.js').includes('version ' + v), 'même version dans sw.js et le profil (' + v + ')');
ok(/id="timerPill" class="timer-pill glass"/.test(html) && /K\.timer\.skip\(\)/.test(html), 'pastille de repos : verre + Passer');

console.log(fails ? fails + ' échec(s)' : 'v0.31 : tout est bon');
process.exit(fails ? 1 : 0);
