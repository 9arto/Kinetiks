// v0.22 : médailles perso (et trophées du Club, lot 2). Lancer : node tests/v022_test.js
const K = require('./load.js')(['js/storage.js', 'js/ui.js', 'js/profiles.js', 'js/data/exercises.js', 'js/engine/program.js', 'js/engine/sessions.js', 'js/engine/tweaks.js', 'js/engine/together.js', 'js/engine/goals.js', 'js/engine/medals.js']);
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };
K.db = K.db || {}; K.db.save = () => {};
const M = K.medals;
const mk = (o) => { const p = K.profiles.normalize(Object.assign({ name: 'T', style: 'hypertrophie', level: 'intermediaire', freq: 3, equip: 'salle_complete' }, o)); p.program = K.program.generate(p); return p; };
let n = 0;
const S = (date, kg, extra) => Object.assign({ id: 's' + (++n), date, startedAt: date + 'T18:00:00.000Z', dayName: 'A', items: [{ exId: 'bench', name: 'Développé', unit: 'reps', log: [{ kg: kg || 50, reps: 10, done: true }] }] }, extra || {});
const add = (d, k) => new Date(Date.parse(d + 'T12:00:00Z') + k * 86400000).toISOString().slice(0, 10);
const got = (p, id, today) => { const m = M.earned(p, today).find((x) => x.id === id); return m ? m.got : null; };

// 1. Profil vide : rien, pas de carte « Nouveau ».
const p0 = mk({});
ok(M.earned(p0).length === 0, 'profil vide : aucune médaille');
M.init(p0);
ok(p0.medals.seen.length === 0 && !p0.medals.intro, 'profil vide : rien à annoncer');

// 2. 3 séances/sem. lun-mer-ven pendant 4 semaines dès le lundi 5 janvier 2026.
const W0 = '2026-01-05', ss = [];
for (let w = 0; w < 4; w++) [0, 2, 4].forEach((d) => ss.push(S(add(W0, w * 7 + d))));
const p1 = mk({ sessions: ss });
ok(got(p1, 'sessions_1', '2026-02-02') === W0 && got(p1, 'sessions_10', '2026-02-02') === add(W0, 21), 'paliers de séances datés');
ok(got(p1, 'weeks_4', '2026-02-02') === add(W0, 25), '4 semaines complètes : le vendredi de la 4e semaine');
ok(!got(p1, 'months_1', '2026-02-02'), 'janvier : 12 séances sur 13 prévues, pas complet');
p1.sessions.push(S('2026-01-31'));
ok(got(p1, 'months_1', '2026-02-02') === '2026-01-31', 'janvier complet avec la 13e séance');
// Semaine en cours pas finie : la série tient ; une semaine ratée la remet à zéro (la médaille reste).
ok(M._events(p1, '2026-02-03').run === 5 || M._events(p1, '2026-02-03').run === 4, 'semaine en cours : la série ne casse pas');
const ev = M._events(p1, '2026-02-17');
ok(ev.run === 0 && ev.bestRun === 4 && got(p1, 'weeks_4', '2026-02-17'), 'semaine ratée : série à 0, médaille gardée');
// Profil à 5 séances : même historique, aucune semaine complète.
ok(!got(mk({ freq: 5, sessions: ss }), 'weeks_4', '2026-02-02'), 'semaines complètes selon SES séances prévues');

// 3. Records : la 1re fois sur un exercice n'est pas un record ; même charge non plus.
const p2 = mk({ sessions: [S('2026-03-02', 50), S('2026-03-04', 50), S('2026-03-06', 52.5), S('2026-03-09', 52.5), S('2026-03-11', 55)] });
ok(M.compute(p2, '2026-03-12').find((f) => f.key === 'records').cur === 2 && got(p2, 'records_1', '2026-03-12') === '2026-03-06', 'records comptés comme le bilan');

// 4. Retour après 3 semaines de pause.
const p3 = mk({ sessions: [S('2026-04-01'), S('2026-04-20'), S('2026-05-12')] });
ok(got(p3, 'comeback_1', '2026-05-13') === '2026-05-12' && M.compute(p3, '2026-05-13').find((f) => f.key === 'comeback').cur === 1, 'retour après 22 jours (19 jours ne compte pas)');

// 5. Séance ensemble : champ « with » posé au démarrage d'une séance d'ami et gardé.
const p4 = mk({});
const d4 = p4.program.days.find((d) => d.exercises.length);
K.tweaks.setEdit(p4, d4.id, d4.exercises, 'once', 'ami', { name: d4.name + ' avec Max', with: 'Max' });
const eff = K.tweaks.effective(p4);
const s4 = K.sessions.start(p4, eff.days.findIndex((d) => d.id === d4.id));
ok(s4.with === 'Max', 'séance d\'ami : with = Max');
s4.items[0].log[0].done = true; s4.items[0].log[0].kg = 40;
p4.activeSession = s4; K.sessions.finish(p4);
const p4b = K.profiles.normalize(JSON.parse(JSON.stringify(p4)));
ok(p4b.sessions[0].with === 'Max' && got(p4b, 'together_1'), 'gardé à l\'enregistrement, médaille « Séance à deux »');
const s5 = K.sessions.start(p4, 0);
ok(!s5.with, 'séance normale : pas de with');

// 6. Objectifs atteints.
const p5 = mk({ goals: [{ id: 'g1', kind: 'lift', exId: 'bench', name: 'Développé', kg: 100, reps: 1, doneAt: '2026-06-01', createdAt: '2026-01-01', startDate: '2026-01-01' }] });
ok(got(p5, 'goals_1') === '2026-06-01', 'objectif atteint : médaille datée');

// 7. Première ouverture d'un ancien profil : tout est donné d'un coup, puis seules les nouvelles sont « fraîches ».
const p6 = mk({ sessions: ss.slice(0, 9) });
ok(p6.medals === null, 'ancien profil : médailles pas encore initialisées');
ok(M.fresh(p6).length === 0 && p6.medals.intro === true && p6.medals.seen.includes('sessions_1'), '1re ouverture : déjà méritées données sans fête, carte Nouveau');
p6.sessions.push(S('2026-02-02'));
const fr = M.fresh(p6);
ok(fr.length === 1 && fr[0].id === 'sessions_10', 'nouvelle médaille après une séance : ' + JSON.stringify(fr.map((m) => m.id)));
M.markSeen(p6, ['sessions_10', 'nimporte']);
ok(M.fresh(p6).length === 0 && !p6.medals.seen.includes('nimporte'), 'vue : plus fraîche, id inconnu ignoré');
const saved = K.profiles.normalize(JSON.parse(JSON.stringify(p6)));
ok(saved.medals.seen.length === p6.medals.seen.length && saved.medals.intro === true, 'gardé à la sauvegarde');
ok(K.profiles.normalize({ name: 'x', medals: { seen: ['sessions_1', 3, 'faux'], intro: 'oui' } }).medals.seen.join() === 'sessions_1', 'données abîmées filtrées');
ok(K.profiles.normalize({ name: 'x', medals: 'cassé' }).medals === null, 'données cassées : réinitialisées plus tard');

// 8. Post du Club : rien sur le poids ni les charges.
const post = M.post(M.earned(p1, '2026-02-02').find((m) => m.id === 'weeks_4'));
ok(post.type === 'medal' && /4 semaines complètes/.test(post.text) && !/kg|poids|50/.test(JSON.stringify(post)), 'post de médaille sans poids : ' + post.text);

// 9. Trophées du Club : chiffres du mois.
const ms = M.monthStats(p1, '2026-01', '2026-03-01');
ok(ms.key === '2026-01' && ms.sessions === 13 && ms.planned === 13 && ms.streak >= 4 && !('weight' in ms), 'chiffres de janvier : ' + JSON.stringify(ms));
ok(M.prevMonth('2026-01') === '2025-12' && M.prevMonth('2026-11') === '2026-10', 'mois précédent');
const mem = (uid, st) => ({ uid, pseudo: uid, stats: st });
const mo = (o) => Object.assign({ key: '2026-11', sessions: 0, planned: 13, records: 0, together: 0, streak: 0 }, o);
const tr = M.trophies([
  mem('a', { month: mo({ key: '2026-12' }), prevMonth: mo({ sessions: 13, planned: 13, records: 4, streak: 4 }) }), // 3/sem., plan tenu
  mem('b', { month: mo({ sessions: 21, planned: 21, records: 9, together: 2, streak: 4 }) }),                       // 5/sem., pas rouvert depuis
  mem('c', { month: mo({ key: '2026-12' }), prevMonth: mo({ sessions: 4, planned: 8 }) }),
  mem('d', { month: mo({ key: '2026-10', sessions: 30, records: 50 }) }),                                           // autre mois : ignoré
  mem('e', null), { uid: 'f' }
], '2026-11');
const T = (k) => tr.find((t) => t.key === k);
ok(T('regular').winners.map((w) => w.uid).sort().join() === 'a,b' && T('regular').value === '100 % du plan', 'plus régulier : 13/13 = 21/21 (égalité)');
ok(T('streak').winners.length === 2 && T('records').winners[0].uid === 'b' && T('together').winners[0].uid === 'b', 'série, records, ensemble');
ok(!tr.some((t) => t.winners.some((w) => w.uid === 'd')), 'chiffres d\'un autre mois ignorés');
ok(M.trophies([mem('a', { month: mo({}) })], '2026-11').length === 0, 'personne n\'a fait de séance : pas de trophée');
ok(M.trophies([mem('x', { month: mo({ sessions: 'abc', records: -5, planned: 0 }) })], '2026-11').length === 0, 'chiffres abîmés : ignorés');
const big = M.trophies([mem('a', { month: mo({ sessions: 40, planned: 13 }) }), mem('b', { month: mo({ sessions: 13, planned: 13 }) })], '2026-11');
ok(big.find((t) => t.key === 'regular').winners.length === 2, 'faire plus que son plan ne bat pas 100 %');
ok(K.profiles.normalize({ name: 'x', medals: { seen: [], trophy: '2026-11' } }).medals.trophy === '2026-11', 'trophée vu gardé');

console.log(fails ? fails + ' échec(s)' : 'v0.22 médailles : tout est bon');
process.exitCode = fails ? 1 : 0;
