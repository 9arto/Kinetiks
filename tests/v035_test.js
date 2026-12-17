// Vérifie v0.35 : réorganiser la séance en cours (séries gardées, programme inchangé), pastille « Séance en cours », bas d'écran iOS. Lancer : node tests/v035_test.js
const fs = require('fs'), path = require('path');
const A = (f) => fs.readFileSync(path.join(__dirname, '..', 'app', f), 'utf8');
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };
global.window = global;
const K = global.K = { state: {}, icon: () => '', ui: { esc: String, haptic() {}, openSheet() {}, closeSheet() {} }, app: { render() {} }, db: { save() { K.saved = true; } }, exById: {}, exImages: { thumb: () => '' } };
new Function('window', 'K', A('js/drag.js'))(global, K);
new Function('window', 'K', A('js/tabs/seance.js'))(global, K);
const mk = (n, done, tot, ss, pos) => ({ exId: n, name: n, ss, ssPos: pos, log: Array.from({ length: tot }, (_, i) => ({ kg: 50 + i, reps: 8, done: i < done })) });
const set = (items) => { const p = { activeSession: { items }, program: { days: [{ exercises: [{ exId: 'a' }, { exId: 'b' }, { exId: 'c' }] }] } }; K.profiles = { active: () => p }; K.state = {}; return p; };
const ids = (p) => p.activeSession.items.map((x) => x.exId).join('');

let p = set([mk('a', 0, 3), mk('b', 0, 3), mk('c', 0, 3)]);
const prog = JSON.stringify(p.program);
K.drag.handlers.live(undefined, 2, 0);
ok(ids(p) === 'cab', 'ordre changé');
ok(JSON.stringify(p.program) === prog, 'programme inchangé');
ok(K.saved, 'enregistré');
ok(K.tabs.seance.focusIdx(p.activeSession) === 0, 'rien de commencé : on affiche le nouveau premier');

p = set([mk('a', 3, 3), mk('b', 1, 3), mk('c', 0, 3)]);
const before = JSON.stringify(p.activeSession.items.slice().sort((x, y) => x.exId < y.exId ? -1 : 1));
K.tabs.seance.dropItem(2, 0);
ok(ids(p) === 'cab' && K.state.liveIdx === 2, 'exercice commencé : on reste dessus');
ok(JSON.stringify(p.activeSession.items.slice().sort((x, y) => x.exId < y.exId ? -1 : 1)) === before, 'séries, charges et coches gardées');

p = set([mk('a', 0, 3, 'A', 1), mk('b', 0, 3, 'A', 2), mk('c', 0, 3)]);
K.tabs.seance.dropItem(1, 0);
ok(ids(p) === 'bac' && p.activeSession.items[0].ssPos === 1 && p.activeSession.items[1].ssPos === 2, 'superset : 1er et 2e suivent le nouvel ordre');

const css = A('css/style.css'), t = A('js/timer.js');
ok(/openPill\(\) \{ if \(this\.away\(\)\) window\.switchTab\('seance'\)/.test(t) && /Séance en cours/.test(t), 'pastille : ramène dans la séance');
ok(!/--app-h/.test(css + A('js/viewport.js')), 'plus rien n\'est étiré sous la fenêtre d\'iOS');
const app = A('js/app.js');
ok(app.indexOf("classList.toggle('live',") < app.indexOf('    this.header(p);') && /if \(tt\.offsetHeight\)/.test(app), 'sortie de séance : titre mesuré une fois visible');
const sc = A('js/tabs/seance.js');
const head = sc.slice(sc.indexOf('card live-head'), sc.indexOf('vol-track'));
ok(/lh-back/.test(head) && head.includes('K.tabs.seance.setView(false)') && !sc.includes('>Un par un<'), 'toute la séance : flèche de retour dans le bandeau collé en haut');
console.log(fails ? fails + ' échec(s)' : 'v0.35 : tout est bon');
process.exit(fails ? 1 : 0);
