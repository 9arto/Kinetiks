// v0.15.1 (lot B) : l'appli apprend des séances (note, stagnation, sautés, durée). Lancer : node tests/learn_test.js
const K = require('./load.js')(['js/storage.js', 'js/ui.js', 'js/profiles.js', 'js/data/exercises.js', 'js/engine/program.js', 'js/engine/sessions.js', 'js/engine/tweaks.js', 'js/engine/learn.js']);
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };
K.db = K.db || {}; K.db.save = () => {};
let TODAY = '2026-12-04';
K.ui.today = () => TODAY;
const L = K.learn;
const mk = (o) => { const p = K.profiles.normalize(Object.assign({ name: 'T', style: 'hypertrophie', level: 'intermediaire', freq: 4, equip: 'salle_complete' }, o)); p.program = K.program.generate(p); return p; };
let seq = 0;
const day = (n) => { const d = new Date(Date.UTC(2026, 9, 1 + n)); return d.toISOString().slice(0, 10); };
/* Séance faite d'un jour du programme. f(it) → {kg, reps} ; skip : exId non faits. */
const session = (p, di, n, f, extra) => {
  const d = p.program.days[di];
  const date = day(n);
  const items = d.exercises.filter((e) => !(extra && extra.skip && extra.skip.includes(e.exId))).map((e) => {
    const r = f ? f(e) : { kg: 50, reps: 8 };
    return { exId: e.exId, name: K.exById[e.exId].n, k: K.exById[e.exId].k, role: e.role, unit: e.unit, sets: e.sets, min: e.min, max: e.max, rest: e.rest, rir: e.rir, log: Array.from({ length: e.sets }, () => ({ kg: r.kg, reps: r.reps, done: true })) };
  });
  const minutes = (extra && extra.real) || 60;
  const s = Object.assign({ id: 's_t' + (++seq), date, startedAt: date + 'T10:00:00.000Z', endedAt: new Date(Date.parse(date + 'T10:00:00.000Z') + minutes * 60000).toISOString(), dayId: d.id, dayName: d.name, note: '', items }, extra && extra.fields);
  p.sessions.push(K.sessions.normalize(JSON.parse(JSON.stringify(s)), false));
  return p.sessions[p.sessions.length - 1];
};

// 1. Données existantes : séances et profil d'avant v0.15.1 intacts.
let p = mk();
const oldS = session(p, 0, 0);
ok(oldS.rating === undefined && oldS.skipped === undefined && oldS.planned === undefined, 'ancienne séance : aucun champ ajouté');
const json = JSON.stringify(oldS);
ok(JSON.stringify(K.sessions.normalize(JSON.parse(json), false)) === json, 'ancienne séance relue à l\'identique');
const old = K.profiles.normalize(JSON.parse(JSON.stringify(Object.assign({}, p, { learn: undefined }))));
ok(old.learn && old.learn.pace === 1 && !Object.keys(old.learn.no).length, 'profil sans learn → valeurs par défaut');
ok(old.sessions.length === 1 && JSON.stringify(old.sessions[0]) === json, 'historique gardé');
// Nouveaux champs gardés au rechargement, valeurs invalides rejetées.
const s2 = K.sessions.normalize(Object.assign(JSON.parse(json), { rating: 'dur', skipped: ['a', 3, 'b'], planned: 55, plannedIds: ['x'] }), false);
ok(s2.rating === 'dur' && s2.skipped.join() === 'a,b' && s2.planned === 55 && s2.plannedIds === undefined, 'nouveaux champs gardés (plannedIds seulement pour la séance en cours)');
ok(K.sessions.normalize(Object.assign(JSON.parse(json), { rating: 'xx' }), false).rating === undefined, 'note invalide rejetée');
const lr = L.normalize({ no: { a: '2026-12-01', 'b c': '2026-12-01', d: 'x' }, swaps: { a: 'b', c: 5 }, pace: 9 });
ok(Object.keys(lr.no).join() === 'a' && lr.swaps.a === 'b' && !lr.swaps.c && lr.pace === 1, 'learn : valeurs invalides rejetées');

// 2. Note de fin : 3 « dur » → semaine allégée (proposée), programme de fond intact.
p = mk(); p.sessions = [];
for (let i = 0; i < 3; i++) session(p, i % 4, i, null, { fields: { rating: 'dur' } });
let tr = L.ratingTrend(p);
ok(tr && tr.v === 'dur', '3 dur → tendance');
let sug = L.suggestions(p);
ok(sug.some((x) => x.key === tr.key), 'proposition affichée');
const base = JSON.stringify(p.program);
const before = K.tweaks.effective(p).days.reduce((a, d) => a + d.exercises.filter((e) => e.role !== 'M').reduce((b, e) => b + e.sets, 0), 0);
ok(/série/.test(L.applyTo(p, tr.key)), 'appliquée');
const after = K.tweaks.effective(p).days.reduce((a, d) => a + d.exercises.filter((e) => e.role !== 'M').reduce((b, e) => b + e.sets, 0), 0);
ok(after < before, 'moins de séries secondaires/accessoires : ' + before + ' → ' + after);
ok(K.tweaks.effective(p).days.every((d, i) => d.exercises.filter((e) => e.role === 'M').every((e) => e.sets === p.program.days[i].exercises.find((x) => x.exId === e.exId).sets)), 'principaux inchangés');
ok(JSON.stringify(p.program) === base, 'programme de fond intact');
L.dismiss(p, tr.key);
ok(!L.suggestions(p).some((x) => x.key === tr.key), 'plus proposé après application');
// Notes mélangées : rien.
p = mk(); p.sessions = [];
['dur', 'correct', 'dur'].forEach((r, i) => session(p, 0, i, null, { fields: { rating: r } }));
ok(!L.ratingTrend(p), 'notes mélangées : rien');
// 3 faciles → +1 série sur les accessoires.
p = mk(); p.sessions = [];
for (let i = 0; i < 3; i++) session(p, i, i, null, { fields: { rating: 'facile' } });
tr = L.ratingTrend(p);
ok(tr && tr.v === 'facile' && /en plus/.test(L.applyTo(p, tr.key)), '3 faciles → +1 série');
ok(K.tweaks.effective(p).days[0].exercises.filter((e) => e.role === 'A').every((e, i) => e.sets === p.program.days[0].exercises.filter((x) => x.role === 'A')[i].sets + 1), 'accessoires +1');
// rate() bascule.
const rs = p.sessions[0];
L.rate(p, rs.id, 'correct'); ok(rs.rating === 'correct', 'note');
L.rate(p, rs.id, 'correct'); ok(rs.rating === undefined, 'second appui = retirer');
ok(!L.rate(p, rs.id, 'zz'), 'note invalide');

// 3. Stagnation par exercice.
p = mk(); p.sessions = [];
const m0 = p.program.days[0].exercises[0];
for (let i = 0; i < 3; i++) session(p, 0, i * 7, () => ({ kg: 80, reps: 8 }));
let st = L.stalls(p);
ok(st.length && st[0].exId === m0.exId, 'stagnation détectée (principal d\'abord)');
const r = L.newRange(m0);
ok(r.min < m0.min || r.min >= m0.max, 'nouvelle fourchette différente : ' + m0.min + '-' + m0.max + ' → ' + r.min + '-' + r.max);
ok(/répétitions/.test(L.applyTo(p, st[0].key, 'range')), 'fourchette appliquée');
ok(p.program.days.every((d) => d.exercises.filter((e) => e.exId === m0.exId).every((e) => e.min === r.min && e.max === r.max)), 'partout dans le programme');
ok(p.program.customized === true, 'programme marqué modifié');
// Variante.
p = mk(); p.sessions = [];
for (let i = 0; i < 3; i++) session(p, 0, i * 7, () => ({ kg: 80, reps: 8 }));
st = L.stalls(p);
const exBefore = st[0].exId;
ok(/→/.test(L.applyTo(p, st[0].key, 'swap')), 'variante appliquée');
ok(!p.program.days.some((d) => d.exercises.some((e) => e.exId === exBefore)), 'ancien exercice remplacé partout');
ok(p.program.days.every((d) => new Set(d.exercises.map((e) => e.exId)).size === d.exercises.length), 'pas de doublon dans une séance');
// Progrès → rien.
p = mk(); p.sessions = [];
for (let i = 0; i < 3; i++) session(p, 0, i * 7, () => ({ kg: 80 + i * 2.5, reps: 8 }));
ok(!L.stalls(p).some((x) => x.exId === m0.exId), 'progression : pas de stagnation');
// Séances allégées / adaptées ignorées.
p = mk(); p.sessions = [];
for (let i = 0; i < 3; i++) session(p, 0, i * 7, () => ({ kg: 80, reps: 8 }), { fields: { deload: i === 2 } });
ok(!L.stalls(p).some((x) => x.exId === m0.exId), 'semaine allégée pas comptée');

// 4. Exercices sautés ou remplacés : 3 fois sur les 5 dernières.
p = mk(); p.sessions = [];
const d0 = p.program.days[0];
const acc = d0.exercises[d0.exercises.length - 1].exId;
for (let i = 0; i < 5; i++) session(p, 0, i * 7, null, { fields: { skipped: i % 2 === 0 ? [acc] : [] } });
let sk = L.skips(p);
ok(sk.length === 1 && sk[0].exId === acc && sk[0].n === 3, 'sauté 3/5 → proposé');
ok(sk[0].alt && sk[0].alt !== acc, 'remplaçant proposé');
// Remplacement choisi par la personne prioritaire.
const chosen = K.program.alternatives(p, d0, d0.exercises.length - 1)[2];
L.noteSwap(p, acc, chosen.id);
sk = L.skips(p);
ok(sk[0].alt === chosen.id && sk[0].chosen, 'remplaçant = celui choisi');
ok(/remplacé par/.test(L.applyTo(p, sk[0].key, 'swap')) && d0.exercises.some((e) => e.exId === chosen.id) && !d0.exercises.some((e) => e.exId === acc), 'remplacé pour de bon');
// Retirer.
p = mk(); p.sessions = [];
const d1 = p.program.days[1], acc1 = d1.exercises[d1.exercises.length - 1].exId, n1 = d1.exercises.length;
for (let i = 0; i < 3; i++) session(p, 1, i * 7, null, { fields: { skipped: [acc1] } });
sk = L.skips(p);
ok(/retiré/.test(L.applyTo(p, sk[0].key, 'remove')) && p.program.days[1].exercises.length === n1 - 1, 'retiré');
// 2 fois seulement → rien.
p = mk(); p.sessions = [];
for (let i = 0; i < 5; i++) session(p, 0, i * 7, null, { fields: { skipped: i < 2 ? [acc] : [] } });
ok(!L.skips(p).length, '2/5 : rien');
// Anciennes séances sans « skipped » : rien.
p = mk(); p.sessions = [];
for (let i = 0; i < 5; i++) session(p, 0, i * 7, null, { skip: [acc] });
ok(!L.skips(p).length, 'historique sans info : rien');

// 5. Séance réelle : start → finish enregistre la durée prévue et les exercices non faits.
p = mk(); p.sessions = [];
let s = K.sessions.start(p, 0, {});
ok(s.planned >= 20 && Array.isArray(s.plannedIds) && s.plannedIds.length === p.program.days[0].exercises.length, 'durée et exercices prévus');
const skipId = s.items[s.items.length - 1].exId;
s.items.forEach((it) => { if (it.exId !== skipId) it.log.forEach((l) => { l.kg = 40; l.reps = 10; l.done = true; }); });
// Rechargement de l'appli en pleine séance : plannedIds gardé.
p.activeSession = K.sessions.normalize(JSON.parse(JSON.stringify(p.activeSession)), true);
ok(p.activeSession.plannedIds && p.activeSession.plannedIds.length, 'séance en cours rechargée : prévu gardé');
let saved = K.sessions.finish(p);
ok(saved.skipped.join() === skipId && saved.plannedIds === undefined, 'exercice non fait noté : ' + saved.skipped);
// Exercice retiré pour tenir en 30 min : pas compté comme sauté.
s = K.sessions.start(p, 1, { minutes: 30 });
ok(s.fit && s.fit.removedIds.length === s.fit.removed.length, 'retirés par le temps : identifiants notés');
s.items.forEach((it) => it.log.forEach((l) => { l.kg = 40; l.reps = 10; l.done = true; }));
saved = K.sessions.finish(p);
ok(saved.skipped.length === 0, 'retirés par le temps non comptés : ' + saved.skipped);
// Envie de la semaine : pas d'enregistrement.
K.tweaks.setWish(p, 'maison');
s = K.sessions.start(p, 0, {});
ok(s.plannedIds === undefined, 'envie de la semaine : rien noté');
p.activeSession = null; K.tweaks.setWish(p, null);

// 6. Séances trop longues : 4 de suite → raccourcir, à son rythme.
p = mk(); p.sessions = [];
for (let i = 0; i < 4; i++) session(p, i, i * 2, null, { real: 80, fields: { planned: 60 } });
let lg = L.tooLong(p);
ok(lg && lg.real === 80 && lg.planned === 60 && lg.pace === 1.33, 'trop longues détectées');
const sl = L.suggestions(p).find((x) => x.key === lg.key);
ok(sl && sl.target === 60, 'objectif 60 min');
ok(/60 min/.test(L.applyTo(p, lg.key)) && K.program.prefs(p).minutes === 60 && L.pace(p) === 1.33, 'temps et rythme enregistrés');
s = K.sessions.start(p, 0, { minutes: 60 });
ok(s.fit && s.fit.after <= 60 && s.planned <= 62, 'séance compressée à son rythme : ' + (s.fit && s.fit.after) + ' / prévu ' + s.planned);
p.activeSession = null;
// 3 seulement, ou écart faible → rien.
p = mk(); p.sessions = [];
for (let i = 0; i < 4; i++) session(p, i, i * 2, null, { real: i ? 80 : 65, fields: { planned: 60 } });
ok(!L.tooLong(p), 'une séance dans les temps : rien');
p = mk(); p.sessions = [];
for (let i = 0; i < 4; i++) session(p, i, i * 2, null, { real: 300, fields: { planned: 60 } });
ok(!L.tooLong(p), 'séance oubliée ouverte : ignorée');
// Refus.
p = mk(); p.sessions = [];
for (let i = 0; i < 4; i++) session(p, i, i * 2, null, { real: 80, fields: { planned: 60 } });
lg = L.tooLong(p); L.dismiss(p, lg.key);
ok(!L.tooLong(p) && !L.suggestions(p).length, '« Non » : plus proposé');

console.log(fails ? fails + ' échec(s)' : 'v0.15.1 lot B : tout est bon');
process.exitCode = fails ? 1 : 0;
