// Vérifie la logique des séances : charges proposées, records, enregistrement.
const load = require('./load');
const K = load(['js/storage.js', 'js/ui.js', 'js/profiles.js', 'js/data/exercises.js', 'js/engine/program.js', 'js/engine/sessions.js']);
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };
K.db.load();
const p = K.profiles.create({ name: 'T', sex: 'M', age: 30, height: 180, weight: 80, bf: null, level: 'intermediaire', freq: 4, style: 'hypertrophie', equip: 'salle_complete' });
p.program = K.program.generate(p);
const day = p.program.days[0];
// 1re séance : pas de charge proposée
let s = K.sessions.start(p, 0);
ok(s.items.length === day.exercises.length, 'nb exercices');
ok(s.items[0].log[0].kg === null, 'pas de charge sans historique');
const it0 = s.items[0];
it0.log.forEach((l) => { l.kg = 60; l.reps = it0.max; l.done = true; });
s.items[1].log[0].kg = 20; s.items[1].log[0].reps = 8; s.items[1].log[0].done = true;
const saved = K.sessions.finish(p);
ok(saved && p.sessions.length === 1 && !p.activeSession, 'séance enregistrée');
ok(saved.items.length === 2, 'exercices sans série retirés : ' + saved.items.length);
ok(saved.items[1].log.length === 1, 'séries non faites retirées');
// 2e séance : charge augmentée pour l'exo 0, même charge pour l'exo 1
s = K.sessions.start(p, 0);
const step = K.sessions.info(it0).k === 'halteres' ? 2 : 2.5;
ok(s.items[0].log[0].kg === 60 + step && s.items[0].up, 'charge augmentée : ' + s.items[0].log[0].kg);
ok(s.items[0].log[0].reps === it0.min, 'reps repartent du bas');
ok(s.items[1].log[0].kg === 20 && !s.items[1].up, 'même charge si objectif non atteint');
// Record
s.items[0].log.forEach((l) => { l.reps = it0.max; l.done = true; });
const s2 = K.sessions.finish(p);
const prs = K.sessions.newRecords(p, s2);
ok(prs.length === 1 && prs[0].exId === it0.exId, 'record détecté');
ok(K.sessions.e1rm(100, 5) === 116.7, 'Epley 100x5 = 116,7');
ok(K.sessions.e1rm(100, 15) === 0, 'pas de 1RM au-delà de 12 reps');
// Rechargement / import : les données survivent et sont nettoyées
const back = K.db.normalize(JSON.parse(JSON.stringify(K.db.data)));
ok(back.profiles[p.id].sessions.length === 2, 'séances conservées au rechargement');
const evil = K.sessions.normalize({ items: [{ exId: 'x', name: '<b>', log: [{ kg: 'abc', reps: 9999, done: 1 }] }] });
ok(evil.items[0].log[0].kg === null && evil.items[0].log[0].reps === null, 'valeurs invalides neutralisées');
ok(K.sessions.normalize({ items: [] }) === null, 'séance vide rejetée');
// Séance sans série validée : rien d'enregistré
K.sessions.start(p, 1);
ok(K.sessions.finish(p) === null && p.sessions.length === 2, 'séance vide non enregistrée');
console.log(fails ? fails + ' échec(s)' : 'Séances : tout est OK');
process.exit(fails ? 1 : 0);
