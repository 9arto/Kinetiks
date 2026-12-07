// v0.21 : séance ensemble (invitation d'un membre du Club). Lancer : node tests/v021_test.js
const K = require('./load.js')(['js/storage.js', 'js/ui.js', 'js/profiles.js', 'js/data/exercises.js', 'js/engine/program.js', 'js/engine/sessions.js', 'js/engine/tweaks.js', 'js/engine/together.js']);
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };
K.db = K.db || {}; K.db.save = () => {};
const T = K.together;
const realToday = K.ui.today;
const mk = (o) => { const p = K.profiles.normalize(Object.assign({ name: 'T', style: 'hypertrophie', level: 'intermediaire', freq: 4, equip: 'salle_complete' }, o)); p.program = K.program.generate(p); return p; };
// On se place un lundi pour que toute la semaine soit « à venir ».
const MON = T.monday(realToday());
K.ui.today = () => MON;
const day = (n) => T.addDays(MON, n);

// 1. L'invitation : exercices, séries, reps ; jamais de charges ni de poids.
const me = mk({ weight: 92, sessions: [] });
const dA = me.program.days.find((d) => d.exercises.length);
const pl = T.payload(me, dA.id, day(3), '18:30', ['u2'], 'Salle habituelle');
ok(pl && pl.type === 'invite' && pl.data.items.length === dA.exercises.length && pl.data.dayName === dA.name, 'invitation : séance complète');
ok(!/92|kg|weight/.test(JSON.stringify(pl)), 'rien sur le poids ni les charges : ' + JSON.stringify(pl).slice(0, 80));
ok(/jeudi|vendredi|mercredi|samedi|dimanche|mardi|lundi/.test(pl.text) && /18\s?h\s?30/u.test(pl.text), 'texte lisible par les anciennes versions : ' + pl.text);
ok(!T.payload(me, dA.id, T.addDays(MON, -1)), 'pas d\'invitation dans le passé');

// 2. Lecture côté ami : pour qui, à venir, déjà répondu.
const post = Object.assign({ id: 'f1', uid: 'u1', pseudo: 'Max', reactions: {} }, pl);
const inv = T.read(post);
ok(inv && T.forMe(inv, 'u2') && !T.forMe(inv, 'u3') && !T.forMe(inv, 'u1'), 'destinataires respectés');
ok(T.forMe(T.read(Object.assign({}, post, { data: Object.assign({}, pl.data, { to: [] }) })), 'u3'), 'vide = tout le club');
const friend = mk({ name: 'Ami', level: 'debutant', freq: 3 });
ok(T.pending(friend, [post], 'u2').length === 1, 'invitation en attente');
ok(T.pending(friend, [Object.assign({}, post, { reactions: { u2: 'non' } })], 'u2').length === 0, 'déjà répondu (autre téléphone) : plus de carte');
ok(T.read({ type: 'invite', data: { date: day(2), items: [{ exId: 'inconnu' }] } }) === null, 'exercices inconnus refusés');

// 3. « J'y vais » un jour où l'ami a déjà une séance : elle est remplacée pour cette fois.
const fDay = friend.program.days.find((d) => d.exercises.length && d.weekday >= 1);
const inv2 = T.read(Object.assign({}, post, { id: 'f2', data: Object.assign({}, pl.data, { date: day(fDay.weekday) }) }));
const progBefore = JSON.stringify(friend.program);
const r = T.answer(friend, inv2, true);
let eff = K.tweaks.effective(friend);
let fd = eff.days.find((d) => d.id === r.applied.dayId);
ok(r.applied && fd.weekday === fDay.weekday && fd.exercises.map((e) => e.exId).join() === inv2.items.map((e) => e.exId).join(), 'séance de l\'ami ce jour-là');
ok(fd.name === inv2.dayName + ' avec Max' && fd.editedBy === 'ami' && fd.edited === 'once', 'nom « … avec Max », cette fois seulement : ' + fd.name);
ok(JSON.stringify(friend.program) === progBefore, 'programme de base intact');
// Charges : celles de l'ami (calculées par l'appli), pas celles de l'expéditeur.
const s = K.sessions.start(friend, eff.days.indexOf(fd));
ok(s.dayName === fd.name && s.items.length === inv2.items.length, 'la séance démarre avec ses exercices');
// Enregistrement : tout est gardé (profil normalisé).
const saved = K.profiles.normalize(JSON.parse(JSON.stringify(friend)));
ok(saved.together.length === 1 && saved.together[0].applied === MON && saved.dayEdits[fDay.id].name === fd.name && saved.dayEdits[fDay.id].source === 'ami', 'gardé à la sauvegarde');
ok(K.tweaks.effective(saved).days.find((d) => d.id === fDay.id).name === fd.name, 'toujours là après rechargement');
// Séance faite : la retouche disparaît, le programme normal revient.
K.tweaks.consume(friend, fDay.id);
ok(K.tweaks.effective(friend).days.find((d) => d.id === fDay.id).name === fDay.name, 'après la séance : programme normal');
ok(T.sync(friend).length === 0, 'pas remise une 2e fois');

// (après la séance faite, la retouche a disparu ; on la remet pour vérifier le nom repris)
K.tweaks.setEdit(friend, fDay.id, inv2.items, 'once', 'ami', { name: 'X avec Max', with: 'Max' });
ok(T.payload(friend, fDay.id, day(fDay.weekday), '', [], '').data.dayName === fDay.name, 'réinviter : nom d\'origine, pas « … avec Max »');
// 4. Jour de repos : une séance pas encore faite y est déplacée.
const f2 = mk({ name: 'Repos', freq: 3 });
const rest = [0, 1, 2, 3, 4, 5, 6].find((w) => !f2.program.days.some((d) => d.weekday === w && d.exercises.length));
const inv3 = T.read(Object.assign({}, post, { id: 'f3', data: Object.assign({}, pl.data, { date: day(rest) }) }));
const r3 = T.answer(f2, inv3, true);
eff = K.tweaks.effective(f2);
ok(r3.applied && eff.days.find((d) => d.id === r3.applied.dayId).weekday === rest && eff.days.filter((d) => d.exercises.length).length === 3, 'jour de repos : une séance y passe, toujours 3 séances');

// 5. Exercice évité par l'ami : remplacé par un équivalent.
const ex0 = inv3.items[0].exId;
const f3 = mk({ name: 'Évite', prefs: { avoid: [ex0], done: true } });
const inv4 = T.read(Object.assign({}, post, { id: 'f4', data: Object.assign({}, pl.data, { date: day(f3.program.days.find((d) => d.exercises.length).weekday) }) }));
const r4 = T.answer(f3, inv4, true);
const d4 = K.tweaks.effective(f3).days.find((d) => d.id === r4.applied.dayId);
ok(r4.applied.swapped.length >= 1 && !d4.exercises.some((e) => e.exId === ex0), 'exercice évité remplacé : ' + JSON.stringify(r4.applied.swapped));

// 6. Semaine suivante : rien tout de suite, mis en place le lundi venu.
const f4 = mk({ name: 'Plus tard' });
const inv5 = T.read(Object.assign({}, post, { id: 'f5', data: Object.assign({}, pl.data, { date: day(9) }) }));
const r5 = T.answer(f4, inv5, true);
ok(!r5.applied && !Object.keys(f4.dayEdits || {}).length, 'semaine prochaine : rien ne change cette semaine');
K.ui.today = () => day(7);
const done5 = T.sync(f4);
ok(done5.length === 1 && K.tweaks.effective(f4).days.find((d) => d.id === done5[0].dayId).weekday === T.weekday(day(9)), 'le lundi venu : séance en place');
K.ui.today = () => MON;

// 7. « Pas dispo » : gardé, rien ne change ; invitation passée ignorée ; anciennes réponses nettoyées.
const f5 = mk({ name: 'Non' });
T.answer(f5, inv2, false);
ok(f5.together[0].answer === 'non' && !Object.keys(f5.dayEdits || {}).length && T.pending(f5, [post, Object.assign({}, post, { id: 'f2' })], 'u2').length === 1, 'pas dispo : rien ne change, plus de carte pour celle-là');
K.ui.today = () => day(30);
ok(T.pending(f5, [post], 'u2').length === 0, 'invitation passée : plus proposée');
T.answer(f5, T.read(Object.assign({}, post, { id: 'f9', data: Object.assign({}, pl.data, { date: day(31) }) })), false);
ok(!f5.together.some((t) => t.id === 'f2'), 'réponses de plus de 14 jours nettoyées');
K.ui.today = realToday;
ok(K.profiles.normalize({ name: 'x', together: [{ id: 'a', date: 'bad' }, { id: 'b', date: '2026-12-10', answer: 'oui', items: [{ exId: 'nope' }] }] }).together.length === 1, 'données abîmées filtrées');

console.log(fails ? fails + ' échec(s)' : 'v0.21 séance ensemble : tout est bon');
process.exitCode = fails ? 1 : 0;
