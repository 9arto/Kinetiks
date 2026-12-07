// Vérifie v0.18 : durée plafonnée par le temps choisi (échauffement et cardio compris), échauffement de début de séance.
const fs = require('fs'), path = require('path');
const load = require('./load');
const K = load(['js/storage.js', 'js/ui.js', 'js/profiles.js', 'js/gym_tools.js', 'js/data/exercises.js', 'js/engine/program.js', 'js/engine/sessions.js', 'js/engine/learn.js', 'js/engine/perso.js', 'js/recovery.js', 'js/warmup.js']);
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };
K.db.load();

// 1. Temps disponible : la séance raccourcie ne dépasse jamais le temps choisi dès 45 min.
let worst = {}, n = 0;
for (const style of ['force', 'hypertrophie', 'mixte', 'endurance', 'remise_forme']) for (const level of ['debutant', 'intermediaire', 'avance']) for (const freq of [2, 3, 4, 5, 6]) {
  const p = K.profiles.create({ name: 'x', sex: 'H', age: 30, height: 180, weight: 80, level, freq, style, equip: 'salle_complete' });
  let prog; try { prog = K.program.generate(p); } catch (e) { continue; }
  for (const min of [30, 45, 60, 75, 90]) for (const cardio of [0, 10]) prog.days.forEach((day) => {
    const s = { items: day.exercises.map((it) => ({ exId: it.exId, name: it.exId, role: it.role, unit: it.unit, sets: it.sets, min: it.min, max: it.max, rest: it.rest, rir: it.rir, log: new Array(it.sets).fill(0).map(() => ({ kg: 0, reps: 0, done: false })) })) };
    if (cardio) s.cardio = { min: cardio };
    K.sessions.fit(s, min, false, 1);
    const after = K.program.duration(s, true) + (s.cardio ? s.cardio.min : 0);
    n++;
    if (after > min) { const k = min + ''; worst[k] = Math.max(worst[k] || 0, after); }
    ok(s.items.length >= 2 && s.items.every((it) => it.log.length === it.sets && it.sets >= 2), 'au moins 2 exercices de 2 séries, journal cohérent');
    ok(s.items.every((it) => it.rest >= ((it.role === 'M' || it.role === 'power') ? Math.min(90, day.exercises.find((x) => x.exId === it.exId).rest) : Math.min(60, day.exercises.find((x) => x.exId === it.exId).rest))), 'repos jamais sous 90 s / 60 s');
  });
}
ok(!worst['45'] && !worst['60'] && !worst['75'] && !worst['90'], 'temps respecté de 45 à 90 min : ' + JSON.stringify(worst));
ok(!worst['30'] || worst['30'] <= 33, '30 min : au pire 33 min ' + JSON.stringify(worst));
console.log('  ' + n + ' séances simulées, dépassements : ' + JSON.stringify(worst));

// 2. Échauffement : liste selon les muscles, dessins présents, durée courte.
const P = K.profiles.create({ name: 'W', sex: 'F', age: 30, height: 165, weight: 60, level: 'intermediaire', freq: 4, style: 'hypertrophie', equip: 'salle_complete' });
const pg = K.program.generate(P);
pg.days.forEach((day) => {
  const w = K.warmup.list(day);
  ok(w.moves[0].id === 'cardio' && w.moves.length === 6 && w.moves[5].id === 'ramp', 'cardio + 4 mouvements + séries montantes (' + day.name + ')');
  w.moves.filter((m) => m.wg).forEach((m) => [1, 3].forEach((i) => ok(fs.existsSync(path.join(__dirname, '..', 'app', 'img', 'wg', m.wg + '-' + i + '.svg')), 'dessin ' + m.wg + '-' + i)));
  const mn = K.warmup.minutes(day);
  ok(mn >= 4 && mn <= 7, 'échauffement guidé de 4 à 7 min (+ séries montantes) : ' + mn);
});
ok(K.warmup.list({ exercises: [{ exId: 'squat_barre' }, { exId: 'presse_cuisses' }] }).kind === 'bas', 'séance jambes → échauffement bas du corps');
ok(K.warmup.list({ items: [{ exId: 'squat_barre', name: 'Squat' }] }).moves.length === 6, 'marche aussi avec une séance en cours (items)');
ok(K.warmup.dose({ reps: 6, side: true }) === '6 par côté' && K.warmup.dose({ s: 120 }) === '2 min', 'dosages lisibles');
// Réglage gardé, valeur inconnue → auto.
ok(K.program.normalizePrefs({ warm: 'off' }).warm === 'off' && K.program.normalizePrefs({ warm: 'x' }).warm === 'auto' && K.program.normalizePrefs({}).warm === 'auto', 'réglage échauffement');
const before = K.program.basis(P); P.prefs = K.program.normalizePrefs({ warm: 'off' });
ok(K.program.basis(P) === before, 'changer l\'échauffement ne demande pas de refaire le programme');

console.log(fails ? fails + ' échec(s)' : 'v0.18 : tout est OK');
process.exit(fails ? 1 : 0);
