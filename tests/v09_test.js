// v0.9 : douleurs, préférences, « J'ai X minutes », forme du jour, cycles, bilan. Lancer : node tests/v09_test.js
const K = require('./load.js')(['js/storage.js', 'js/ui.js', 'js/profiles.js', 'js/data/exercises.js', 'js/engine/program.js', 'js/engine/nutrition.js',
  'js/engine/sessions.js', 'js/engine/deload.js', 'js/engine/cycle.js', 'js/engine/review.js']);
K.tabs = { scanstats: { monday: K.cycle.monday, addDays: K.nutrition.addDays } }; // utilisé par K.deload (normalement dans tabs/stats.js)
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; if (fails < 30) console.log('ÉCHEC :', m); } };
const styles = Object.keys(K.OPTIONS.style), levels = Object.keys(K.OPTIONS.level), equips = Object.keys(K.OPTIONS.equip);
const pains = Object.keys(K.program.PAINS);

// 1. Douleurs : aucun exercice à risque, séances assez fournies, sur toutes les combinaisons.
let n = 0, minEx = 99, minWhere = '';
for (const style of styles) for (const level of levels) for (const freq of [2, 3, 4, 5, 6]) for (const equip of equips) {
  for (const set of pains.map((x) => [x]).concat([pains])) {
    const p = K.profiles.normalize({ name: 'T', style, level, freq, equip, prefs: { pains: set } });
    const prog = K.program.generate(p); n++;
    const risky = new Set(set.flatMap((k) => K.program.PAINS[k].risky));
    prog.days.forEach((d) => {
      d.exercises.forEach((e) => ok(!risky.has(e.exId), 'exercice à risque ' + e.exId + ' pour ' + set + ' ' + [style, level, freq, equip].join('/')));
      if (d.exercises.length < minEx) { minEx = d.exercises.length; minWhere = [set.join('+'), style, level, freq, equip, d.name].join('/'); }
      if (set.length === 1) ok(d.exercises.length >= (style === 'heavyduty' ? 3 : 3), 'séance trop courte (' + d.exercises.length + ') ' + set + ' ' + [style, level, freq, equip, d.name].join('/'));
    });
  }
}
console.log(n, 'programmes avec douleurs ; minimum', minEx, 'exercices (' + minWhere + ')');

// 2. La signature du programme ne change pas pour les profils sans préférence (pas de bandeau intempestif).
const base = K.profiles.normalize({ name: 'T', style: 'force', level: 'avance', freq: 3, equip: 'halteres_banc' });
ok(K.program.basis(base) === 'force|avance|3|halteres_banc', 'basis inchangée sans préférence : ' + K.program.basis(base));
base.prefs = K.program.normalizePrefs({ pains: ['genou'] });
ok(K.program.basis(base) !== 'force|avance|3|halteres_banc', 'basis change avec une douleur');

// 3. Exercices évités / aimés.
const pa = K.profiles.normalize({ name: 'T', style: 'hypertrophie', level: 'intermediaire', freq: 4, equip: 'salle_complete' });
const prog0 = K.program.generate(pa);
const first = prog0.days[0].exercises[0].exId;
pa.prefs = K.program.normalizePrefs({ avoid: [first] });
ok(!K.program.generate(pa).days.some((d) => d.exercises.some((e) => e.exId === first)), 'exercice évité absent');
pa.prefs = K.program.normalizePrefs({ like: ['dc_halteres'] });
ok(K.program.generate(pa).days.some((d) => d.exercises.some((e) => e.exId === 'dc_halteres')), 'exercice aimé présent');
const pr = K.program.normalizePrefs({ minutes: 47, pains: ['genou', 'genou', 'pied'], like: ['a', 'b'], avoid: ['b', '<x>'] });
ok(pr.minutes === null && pr.pains.length === 1 && pr.avoid.length === 0 && pr.like.length === 2, 'préférences nettoyées ' + JSON.stringify(pr));

// 4. RIR.
ok(K.sessions.bumpRir('1-2', 1) === '2-3' && K.sessions.bumpRir('0', 2) === '2' && K.sessions.bumpRir('3+', 1) === '3+', 'bumpRir');

// 5. « J'ai X minutes » sur toutes les combinaisons.
K.db.load();
let fitN = 0, over = 0;
for (const style of styles) for (const freq of [2, 4, 6]) for (const equip of equips) for (const minutes of [30, 45, 60]) {
  const p = K.profiles.create({ name: 'F', sex: 'M', age: 30, height: 180, weight: 80, bf: null, level: 'intermediaire', freq, style, equip });
  p.program = K.program.generate(p);
  p.program.days.forEach((day, di) => {
    const s = K.sessions.start(p, di, { minutes });
    fitN++;
    const mains = day.exercises.filter((e) => e.role === 'M').map((e) => e.exId);
    mains.forEach((id) => ok(s.items.some((it) => it.exId === id), 'principal gardé ' + id));
    ok(s.items.length >= Math.min(minutes >= 45 ? 3 : 2, day.exercises.length), 'au moins 3 exercices (2 en 30 min) : ' + minutes + ' min, ' + s.items.length);
    s.items.filter((it) => it.ss).forEach((it) => ok(s.items.filter((x) => x.ss === it.ss).length === 2, 'superset par paire'));
    s.items.forEach((it) => ok(it.log.length === it.sets, 'séries = lignes ' + it.name));
    if (K.program.duration(s, true) > minutes + 5) over++;
    p.activeSession = null;
  });
  K.profiles.remove(p.id);
}
console.log(fitN, 'séances compressées ; dépassent le temps de plus de 5 min :', over, '(seulement s\'il ne reste que les principaux)');

// 6. Forme du jour.
const p = K.profiles.create({ name: 'A', sex: 'F', age: 35, height: 165, weight: 62, bf: null, level: 'intermediaire', freq: 4, style: 'hypertrophie', equip: 'salle_complete' });
p.program = K.program.generate(p);
const ref = K.sessions.start(p, 0); p.activeSession = null;
const mod = K.sessions.start(p, 0, { adapt: 'moderate' }); p.activeSession = null;
ok(mod.adapted === 'moderate' && mod.items[0].rir !== ref.items[0].rir, 'RIR +1 en forme moyenne');
ok(mod.items.reduce((a, it) => a + it.sets, 0) < ref.items.reduce((a, it) => a + it.sets, 0), 'moins de séries en forme moyenne');
ok(mod.items[0].sets === ref.items[0].sets, 'principal : mêmes séries');
const easy = K.sessions.start(p, 0, { adapt: 'easy' }); p.activeSession = null;
ok(easy.deload && easy.items[0].sets === Math.ceil(ref.items[0].sets / 2), 'forme basse = séance allégée');
const back = K.sessions.normalize(JSON.parse(JSON.stringify(K.sessions.start(p, 0, { minutes: 30, adapt: 'moderate' }))), true);
p.activeSession = null;
ok(back.fit && back.fit.minutes === 30 && back.adapted === 'moderate', 'infos gardées au rechargement');

// 7. Cycles.
ok(!K.cycle.advice(p), 'pas de cycle proposé sans séances');
K.sessions.demoHistory(p, 2);
ok(K.cycle.advice(p) && K.cycle.advice(p).kind === 'first', 'cycle proposé après quelques séances');
K.cycle.start(p, 5);
const mon = K.cycle.monday(K.ui.today());
const at = (w) => { p.cycle.start = K.nutrition.addDays(mon, -7 * w); };
at(0); ok(K.cycle.phase(p) === 'V', 'semaine 1 = volume');
let s = K.sessions.start(p, 0); p.activeSession = null;
const refS = ref.items.find((it) => it.role !== 'M');
ok(s.phase === 'V' && s.items.find((it) => it.exId === refS.exId).sets === refS.sets + 1, 'volume : +1 série secondaire');
at(2); ok(K.cycle.phase(p) === 'I', 'semaine 3 = intensité');
s = K.sessions.start(p, 0); p.activeSession = null;
const m0 = ref.items.find((it) => it.role === 'M' && it.unit !== 's');
const mI = s.items.find((it) => it.exId === m0.exId);
ok(mI.max === Math.max(mI.min, m0.max - 2) && mI.rest === m0.rest + 30, 'intensité : reps −2, repos +30 s');
at(4); ok(K.cycle.phase(p) === 'D' && K.deload.active(p), 'semaine 5 = allégée');
s = K.sessions.start(p, 0); p.activeSession = null;
ok(s.deload, 'séance allégée en semaine 5');
ok(!K.deload.advice(p), 'pas de 2e conseil de semaine allégée pendant un cycle');
at(5); ok(!K.cycle.current(p) && K.cycle.finished(p) && K.cycle.advice(p).kind === 'next', 'cycle fini → suivant proposé');
const sw = K.cycle.swaps(p, [K.exById[m0.exId].n]);
ok(sw.length >= 1 && sw.every((x) => x.to !== x.from), 'variante proposée pour un principal qui stagne');
K.cycle.applySwaps(p, sw);
ok(!p.program.days.some((d) => d.exercises.some((e) => e.exId === m0.exId && e.role === 'M')), 'variante appliquée');
ok(K.cycle.normalize({ start: '2026-12-02', weeks: 9 }) === null && K.cycle.normalize({ start: '2026-12-02', weeks: 4 }).start === '2026-11-30', 'cycle nettoyé');

// 8. Bilan de la semaine.
p.weightLog = [];
for (let i = 13; i >= 0; i--) p.weightLog.push({ date: K.nutrition.addDays(K.ui.today(), -i), kg: 62 + i * 0.05 });
const r = K.review.build(p, K.review.weekFor());
ok(r.actions.length >= 1 && r.actions.length <= 3, 'bilan : 1 à 3 actions');
ok(r.weight && r.weight.delta != null, 'bilan : évolution du poids');
const r0 = K.review.build(K.profiles.normalize({ name: 'Z' }), K.review.weekFor());
ok(r0.sessions === 0 && r0.actions.length === 3, 'bilan vide sans erreur');

// 9. Profil : nouveaux champs conservés au rechargement.
p.prefs = K.program.normalizePrefs({ minutes: 45, pains: ['dos'], done: true });
const again = K.db.normalize(JSON.parse(JSON.stringify(K.db.data))).profiles[p.id];
ok(again.prefs.minutes === 45 && again.prefs.pains[0] === 'dos' && again.prefs.done && again.cycle && again.cycle.weeks === 5, 'préférences et cycle rechargés');

console.log(fails ? fails + ' échec(s)' : 'v0.9 : tout est OK');
process.exitCode = fails ? 1 : 0;
