// Vérifie : disques, échauffement, semaine allégée.
const load = require('./load');
const K = load(['js/storage.js', 'js/ui.js', 'js/profiles.js', 'js/gym_tools.js', 'js/data/exercises.js', 'js/engine/program.js', 'js/engine/sessions.js', 'js/engine/deload.js', 'js/tabs/stats.js', 'js/body.js', 'js/repcam.js', 'js/data/ciqual.js', 'js/engine/nutrition.js', 'js/engine/foods.js', 'js/food.js', 'js/health.js', 'js/calendar.js']);
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };
// Disques
let r = K.tools.plates(100, 20);
ok(r.plates.join(',') === '25,15' && r.rest === 0, '100 kg barre 20 → 25+15 : ' + r.plates);
r = K.tools.plates(61, 20);
ok(r.plates.join(',') === '20' && r.rest === 1, '61 kg → reste 1 kg : ' + JSON.stringify(r));
ok(K.tools.plates(20, 20).plates.length === 0, 'barre seule');
r = K.tools.plates(142.5, 20);
ok(r.plates.join(',') === '25,25,10,1.25' && r.rest === 0, '142,5 kg : ' + r.plates);
// Échauffement
const w = K.tools.warmup({ role: 'M', k: 'barre', unit: 'reps' }, 100);
ok(w && w[0].kg === 20 && w[w.length - 1].kg === 85 && w.every((s, i) => !i || s.kg > w[i - 1].kg), 'échauffement barre 100 kg : ' + JSON.stringify(w));
ok(K.tools.warmup({ role: 'A', k: 'barre', unit: 'reps' }, 100) === null, 'pas d\'échauffement pour un accessoire');
ok(K.tools.warmup({ role: 'M', k: 'barre', unit: 'reps' }, 25) === null, 'pas d\'échauffement si charge ≈ barre');
// Semaine allégée
K.db.load();
const p = K.profiles.create({ name: 'T', sex: 'M', age: 30, height: 180, weight: 80, bf: null, level: 'intermediaire', freq: 3, style: 'force', equip: 'salle_complete' });
p.program = K.program.generate(p);
const today = new Date();
const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
for (let wk = 7; wk >= 1; wk--) {
  const s = K.sessions.start(p, 0);
  s.date = iso(new Date(today.getFullYear(), today.getMonth(), today.getDate() - wk * 7));
  s.items.forEach((it) => it.log.forEach((l) => { l.kg = 100; l.reps = 3; l.done = true; })); // stagne (3 reps < 5)
  K.sessions.finish(p);
}
ok(K.deload.weeksInRow(p) >= 6, 'semaines d\'affilée : ' + K.deload.weeksInRow(p));
ok(K.deload.stalled(p).length >= 2, 'stagnation détectée : ' + K.deload.stalled(p));
ok(!!K.deload.advice(p), 'conseil affiché');
K.deload.start(p);
ok(K.deload.active(p) && !K.deload.advice(p), 'semaine allégée active');
const s = K.sessions.start(p, 0);
const it = p.program.days[0].exercises[0];
ok(s.deload && s.items[0].sets === Math.ceil(it.sets / 2) && s.items[0].log.length === s.items[0].sets, 'séries divisées par 2');
ok(s.items[0].log[0].kg === 100 && !s.items[0].up, 'même charge, pas de hausse');
s.items.forEach((x) => x.log.forEach((l) => { l.reps = 8; l.done = true; }));
K.sessions.finish(p);
const next = K.sessions.suggest(p, it);
ok(next.last && !next.last.target.deload && next.last.sets.length === it.sets, 'la séance allégée ne sert pas de référence');
K.deload.stop(p);
ok(K.deload.weeksInRow(p) === 0 || !K.deload.advice(p), 'compteur remis à zéro après semaine allégée');
// Mensurations nettoyées
const n = K.profiles.normalize({ name: 'X', measures: [{ date: '2026-11-01', waist: '85,5', arm: 'abc', neck: 900 }, { date: 'bad' }] });
ok(n.measures.length === 1 && n.measures[0].waist === 85.5 && n.measures[0].arm === undefined && n.measures[0].neck === undefined, 'mensurations nettoyées : ' + JSON.stringify(n.measures));
// % de gras US Navy (valeurs calculées à la main)
const bm = K.body.navyBf('M', 180, { waist: 85, neck: 38 });
ok(Math.abs(bm - 16.1) < 0.2, 'Navy homme ≈ 16,1 : ' + bm);
const bw = K.body.navyBf('F', 165, { waist: 70, hips: 95, neck: 32 });
ok(Math.abs(bw - 24.9) < 0.2, 'Navy femme ≈ 24,9 : ' + bw);
ok(K.body.navyBf('F', 165, { waist: 70, neck: 32 }) === null && K.body.navyBf('M', 180, { waist: 85 }) === null, 'Navy : mesure manquante → rien');
ok(K.body.navyBf('M', 180, { waist: 30, neck: 40 }) === null, 'Navy : valeurs absurdes → rien');
// Compteur caméra : angles simulés (images successives)
const rc = K.repcam;
const run = (moveName, seq) => { const st = rc.newCounter(rc.MOVES[moveName]); seq.forEach((a) => rc.feed(st, a)); return st; };
const ramp = (a, b, n) => Array.from({ length: n }, (_, k) => a + (b - a) * k / (n - 1));
const rep = (top, bottom) => ramp(top, bottom, 12).concat(ramp(bottom, top, 12));
let seq = [];
for (let k = 0; k < 5; k++) seq = seq.concat(rep(170, 80));
seq = seq.concat(rep(170, 120)); // descente insuffisante
let st = run('squat', seq);
ok(st.reps === 5 && st.partial === 1, 'squat : 5 reps + 1 incomplète : ' + st.reps + '/' + st.partial);
seq = []; for (let k = 0; k < 8; k++) seq = seq.concat(rep(165, 40));
st = run('curl', seq); ok(st.reps === 8, 'curl : 8 reps : ' + st.reps);
seq = ramp(80, 80, 6); for (let k = 0; k < 4; k++) seq = seq.concat(ramp(80, 170, 12), ramp(170, 80, 12));
st = run('developpe', seq); ok(st.reps === 4, 'développé : 4 reps : ' + st.reps);
st = run('squat', ramp(170, 168, 40).concat([null, null])); ok(st.reps === 0, 'immobile : 0 rep');
ok(Math.round(rc.angle({ x: 0, y: 1 }, { x: 0, y: 0 }, { x: 1, y: 0 })) === 90, 'angle droit = 90°');
const lm = []; for (let k = 0; k < 33; k++) lm.push({ x: 0, y: 0, visibility: 0.9 });
lm[24] = { x: 0, y: 0, visibility: 0.9 }; lm[26] = { x: 0, y: 1, visibility: 0.9 }; lm[28] = { x: 1, y: 1, visibility: 0.9 };
lm[23].visibility = 0.1;
ok(Math.round(rc.measure(lm, rc.MOVES.squat)) === 90, 'côté le mieux vu utilisé');
ok(rc.supports('squat_barre') && !rc.supports('presse'), 'exercices pris en charge');
// Journal alimentaire
const fp = K.profiles.create({ name: 'F', sex: 'M', age: 30, height: 180, weight: 80, bf: null, level: 'intermediaire', freq: 3, style: 'force', equip: 'salle_complete' });
const prod = { code: '3017620422003', name: 'Nutella', brand: 'Ferrero', per: { kcal: 539, prot: 6.3, carb: 57.5, fat: 30.9 }, serving: 15 };
K.food.add(fp, prod, 15);
K.food.add(fp, { name: 'Riz', per: { kcal: 130, prot: 2.7, carb: 28, fat: 0.3 } }, 200);
const tt = K.food.totals(K.food.entries(fp, K.ui.today()));
ok(tt.kcal === 341 && tt.prot === 6, 'totaux du jour : ' + JSON.stringify(tt));
ok(fp.food.recent.length === 2 && fp.food.recent[0].name === 'Riz', 'récents');
const fn = K.food.normalize({ days: { '2026-12-01': [{ name: 'X', g: 100, kcal: 'abc', prot: 5 }], bad: [] }, recent: [{ name: 'Y', code: '<script>', per: { kcal: 2000 } }] });
ok(fn.days['2026-12-01'][0].kcal === 0 && !fn.days.bad && fn.recent[0].code === '' && fn.recent[0].per.kcal === 0, 'journal nettoyé : ' + JSON.stringify(fn));
ok(JSON.stringify(K.food._fromOff('1', { product_name: 'Z', brands: ['xx:Yoplait'], nutriments: { energy_100g: 418.4, proteins_100g: 10 } }).per.kcal) === '100', 'kcal depuis kJ');
console.log(fails ? fails + ' échec(s)' : 'Extras : tout est OK');
process.exit(fails ? 1 : 0);
