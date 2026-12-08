// Vérifie v0.24 : séries par muscle équilibrées, PPL 4 jours avec rappel et PPL 5 jours,
// répétitions et repos choisis, réglage durable d'un exercice, programmes existants intacts.
const load = require('./load');
const K = load(['js/storage.js', 'js/ui.js', 'js/profiles.js', 'js/gym_tools.js', 'js/data/exercises.js', 'js/engine/program.js', 'js/engine/tweaks.js', 'js/engine/sessions.js', 'js/engine/learn.js', 'js/tabs/programme.js']);
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };
K.db.load();
const P = K.program;
const mk = (o) => { const p = K.profiles.create(Object.assign({ name: 'x', sex: 'H', age: 30, height: 180, weight: 80, level: 'intermediaire', freq: 4, style: 'hypertrophie', equip: 'salle_complete' }, o)); if (o && o.prefs) p.prefs = P.normalizePrefs(o.prefs); p.program = P.generate(p); return p; };
const MIN = { debutant: 8, intermediaire: 10, avance: 12 };

// 1. Équilibrage : chaque muscle au minimum en salle complète, pas de doublon, principaux en tête.
let n = 0;
for (const style of ['hypertrophie', 'powerbuilding', 'perte_gras']) for (const level of ['debutant', 'intermediaire', 'avance']) for (const freq of [2, 3, 4, 5, 6]) {
  const p = mk({ style, level, freq });
  const v = P.weeklyVolume(p.program);
  const tag = [style, level, freq].join('/');
  P.BAL_MUSCLES.forEach((m) => ok((v[m] || 0) >= (freq === 2 ? 6 : MIN[level]), 'minimum ' + m + ' ' + tag + ' : ' + (v[m] || 0)));
  ok(p.program.days.every((d) => new Set(d.exercises.map((e) => e.exId)).size === d.exercises.length), 'pas de doublon ' + tag);
  ok(p.program.days.every((d) => d.exercises.length <= 9), 'séances pas trop longues ' + tag);
  ok(p.program.engine >= 2, 'moteur 2 ou plus');
  n++;
}
ok(n === 45, 'profils testés');
// Force / santé : pas d'équilibrage (volume voulu).
const f = mk({ style: 'force', freq: 3 });
ok(!f.program.days.some((d) => d.exercises.some((e) => e.bal)), 'force : rien ajouté');
// Haltères seulement : jamais d'exercice impossible.
const h = mk({ equip: 'halteres_banc', freq: 3 });
ok(h.program.days.every((d) => d.exercises.every((e) => P.eqOk(K.exById[e.exId], h, P.allowedEq(h)))), 'matériel respecté');

// 2. PPL 4 jours : rappel en fin de semaine, non vide ; PPL 5 jours.
const ppl4 = mk({ freq: 4, prefs: { split: 'ppl' } });
const tp = ppl4.program.days.map((d) => d.template);
ok(tp.join() === 'legs,push,pull,rappel', 'PPL 4 jours : ' + tp.join());
const rDay = ppl4.program.days[3];
ok(rDay.weekday === Math.max(...ppl4.program.days.map((d) => d.weekday)), 'rappel en dernier');
ok(rDay.exercises.length >= 4, 'rappel enregistré non vide : ' + rDay.exercises.length);
const fixed = mk({ freq: 4, prefs: { split: 'ppl', days: [0, 2, 4, 5] } });
ok(fixed.program.days.find((d) => d.template === 'rappel').weekday === 5, 'rappel le dernier jour choisi');
const ppl5 = mk({ freq: 5, prefs: { split: 'ppl' } });
ok(ppl5.program.days.map((d) => d.template).sort().join() === 'legs,lower_a,pull,push,upper_a', 'PPL 5 jours');
ok(P.splitOptions(4).find((o) => o.id === 'ppl').ok && P.splitOptions(5).find((o) => o.id === 'ppl').ok, 'PPL possible sur 4 et 5 jours');

// 3. Rappel recomposé : séance manquée d'abord, sinon muscles en retard (priorités en tête).
const days = ppl4.program.days.map((d, i) => Object.assign({}, d, { weekday: [0, 1, 3, 4][i] })); // lun, mar, jeu, ven
const fri = '2026-12-11'; // vendredi
const sess = (dayId, date, exs) => ({ dayId, date, items: exs.map((e) => ({ exId: e.exId, log: [{ done: true }, { done: true }, { done: true }] })) });
let r = P.rappelFor(ppl4, days, days[3], { today: fri, sessions: [sess(days[0].id, '2026-12-07', days[0].exercises), sess(days[2].id, '2026-12-10', days[2].exercises)] });
ok(r.reason === 'missed' && JSON.stringify(r.exercises.map((e) => e.exId)) === JSON.stringify(days[1].exercises.map((e) => e.exId)), 'séance manquée (tirage) reprise : ' + r.reason);
r = P.rappelFor(ppl4, days, days[3], { today: fri, sessions: days.slice(0, 3).map((d, i) => sess(d.id, '2026-12-0' + (7 + i), d.exercises)) });
ok(r.reason === 'lag' && r.exercises.length >= 4 && r.muscles.length === 4, 'muscles en retard : ' + (r.muscles || []).join());
const progIds = new Set(ppl4.program.days.flatMap((d) => d.exercises.map((e) => e.exId)));
ok(r.exercises.filter((e) => progIds.has(e.exId)).length >= 3, 'exercices du programme réutilisés (charges suivies)');
ok(new Set(r.exercises.map((e) => e.exId)).size === r.exercises.length, 'rappel sans doublon');
const old = r.muscles[0];
ppl4.prefs = P.normalizePrefs(Object.assign({}, ppl4.prefs, { priority: ['mollets'] }));
ok(P.rappelFor(ppl4, days, days[3], { today: fri, sessions: [] }).muscles.length === 4, 'rappel sans historique');
ppl4.prefs = P.normalizePrefs(Object.assign({}, ppl4.prefs, { priority: [] }));
ok(!!old, 'muscle en retard trouvé');
// Semaine précédente ignorée ; séance du jour même pas « manquée ».
r = P.rappelFor(ppl4, days, days[3], { today: fri, sessions: [sess(days[0].id, '2026-12-01', days[0].exercises)] });
ok(r.reason === 'missed' && r.from === days[0].name, 'séances de la semaine d\'avant ignorées');
r = P.rappelFor(ppl4, days, days[3], { today: '2026-12-07', sessions: [sess(days[0].id, '2026-11-30', days[0].exercises)] });
ok(r.reason === 'lag', 'lundi : rien de manqué');

// Semaine réelle : effective() recompose, la séance démarre avec ce contenu.
ppl4.sessions = [sess(ppl4.program.days[0].id, K.tweaks.monday(), ppl4.program.days[0].exercises)];
const eff = K.tweaks.effective(ppl4);
const er = eff.days.find((d) => d.template === 'rappel');
ok(!!er.rappel && er.exercises.length > 0, 'rappel recomposé dans la semaine');
ok(ppl4.program.days[3].exercises.length === rDay.exercises.length, 'programme enregistré non modifié');
const s = K.sessions.start(ppl4, 3);
ok(JSON.stringify(s.items.map((it) => it.exId)) === JSON.stringify(er.exercises.map((e) => e.exId)), 'séance du rappel = contenu recomposé');
ok(JSON.stringify(s.plannedIds) === JSON.stringify(er.exercises.map((e) => e.exId)), 'exercices prévus = rappel (pas compté comme sauté)');
ppl4.activeSession = null;

// 4. Répétitions et repos choisis.
const L = mk({ prefs: { reps: 'lourd', restM: 240, restA: 45 } });
const all = L.program.days.flatMap((d) => d.exercises);
ok(all.filter((e) => e.role === 'M' && e.unit === 'reps').every((e) => e.min === 4 && e.max === 6 && e.rest === 240), 'principaux lourds 4-6, repos 4:00');
ok(all.filter((e) => e.role === 'A' && e.unit === 'reps').every((e) => e.min === 8 && e.max === 12 && e.rest === 45), 'accessoires 8-12, repos 0:45');
ok(all.filter((e) => e.role === 'S').every((e) => e.rest === 120 || e.unit === 's'), 'secondaires : repos auto');
const pr = P.normalizePrefs({ reps: 'n_importe', restM: 7, restS: '90', restA: null });
ok(pr.reps === 'auto' && pr.restM === null && pr.restS === 90 && pr.restA === null, 'valeurs invalides ignorées');
// Signature : inchangée pour les profils sans ces réglages (pas de « profil changé » après la mise à jour).
const a = mk({});
ok(!/v24/.test(P.basis(a)), 'signature inchangée en auto');
ok(/v24:lourd,240,,45/.test(P.basis(L)), 'signature avec réglages');

// 5. Programmes existants : rien ne change seul ; carte « mieux équilibré » ; garder le mien.
const o = mk({ freq: 3 });
const oldProg = JSON.parse(JSON.stringify(o.program));
oldProg.engine = 1;
oldProg.days.forEach((d) => { d.exercises = d.exercises.filter((e) => !e.bal); d.exercises.forEach((e) => { if (e.role !== 'M') e.sets = Math.min(e.sets, 3); }); });
o.program = oldProg;
const saved = JSON.stringify(o.program);
const g = P.balanceGain(o);
ok(g.length > 0 && g.every((x) => x.to >= 10 && x.from < 10), 'gain annoncé : ' + g.map((x) => x.m + ' ' + x.from + '→' + x.to).join(', '));
ok(JSON.stringify(o.program) === saved, 'programme existant non modifié par le calcul');
const db = { profiles: [Object.assign({}, o, { program: JSON.parse(saved) })] };
const back = K.profiles.normalize ? K.profiles.normalize(JSON.parse(JSON.stringify(db.profiles[0]))) : db.profiles[0];
ok(JSON.stringify(back.program) === saved, 'programme gardé tel quel au chargement');
K.icon = () => ''; K.ui.toast = () => {}; K.ui.haptic = () => {}; K.ui.openSheet = () => {}; K.ui.closeSheet = () => {}; K.app = { render() {} }; K.state = {};
K.profiles.active = () => o;
K.tabs.programme.keepEngine();
ok(o.program.keepEngine >= 2 && P.balanceGain(o).length === 0 && P.upgradeGain(o).length === 0, 'garder le mien : carte disparue');
ok(K.tabs.programme.gainText(o) === '', 'plus de texte');
const o2 = mk({ style: 'force', freq: 3 }); o2.program.engine = 1;
ok(P.balanceGain(o2).length === 0, 'force : pas de carte');

// 6. Réglage durable d'un exercice du programme.
const t = mk({});
K.profiles.active = () => t;
const it = t.program.days[0].exercises[1];
const before = it.sets;
K.tabs.programme.openTune(0, 1);
K.tabs.programme.tune('sets', 1); K.tabs.programme.tune('reps', '12-20'); K.tabs.programme.tune('rest', 90); K.tabs.programme.tune('rest', 7);
K.tabs.programme.saveTune();
ok(it.sets === Math.min(8, before + 1) && it.min === 12 && it.max === 20 && it.rest === 90 && t.program.customized, 'réglages enregistrés : ' + [it.sets, it.min, it.max, it.rest].join());
const s2 = K.sessions.start(t, 0);
ok(s2.items[1].sets >= it.sets && s2.items[1].min === 12 && s2.items[1].rest === 90, 'la séance suit les réglages');
K.tabs.programme.openTune(0, 1);
for (let k = 0; k < 12; k++) K.tabs.programme.tune('sets', -1);
K.tabs.programme.saveTune();
ok(it.sets === 1, 'au moins 1 série');

console.log(fails ? fails + ' échec(s)' : 'v0.24 programmes équilibrés et personnalisés : tout est bon');
process.exit(fails ? 1 : 0);
