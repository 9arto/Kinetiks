// Vérifie v0.25 : moteur « carré » (âge, débutant, plafonds, rapports entre muscles, gainage, placement,
// limite de temps, rappel, carte « programme amélioré », cycles et apprentissage). Lancer : node tests/v025_test.js
const K = require('./load.js')(['js/storage.js', 'js/ui.js', 'js/profiles.js', 'js/gym_tools.js', 'js/data/exercises.js', 'js/engine/program.js', 'js/engine/tweaks.js', 'js/engine/perso.js', 'js/engine/sessions.js', 'js/engine/learn.js', 'js/engine/cycle.js']);
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };
K.db = K.db || {}; K.db.save = () => {};
K.ui.today = () => '2026-12-07';
const P = K.program;
const IMPACT = ['squat_saute', 'box_jump', 'broad_jump', 'pompes_explosives', 'bonds_patineur', 'burpee'];
let seq = 0;
const mk = (o, prefs) => {
  const p = K.profiles.normalize(Object.assign({ name: 'T', id: 't' + (seq++), sex: 'M', age: 30, height: 178, weight: 80, style: 'hypertrophie', level: 'intermediaire', freq: 4, equip: 'salle_complete', sessions: [], weightLog: [] }, o));
  p.prefs = P.normalizePrefs(prefs || {});
  p.program = P.generate(p);
  K.profiles.active = () => p;
  return p;
};
const exOf = (it) => K.exById[it.exId];

// 1. Outils.
ok(P.rirAtLeast('0', 1) === '1' && P.rirAtLeast('0-1', 1) === '1' && P.rirAtLeast('1-2', 2) === '2' && P.rirAtLeast('2-3', 1) === '2-3' && P.rirAtLeast('3+', 2) === '3+', 'RIR minimum');
ok(P.teen({ age: 16 }) && !P.teen({ age: 18 }) && P.senior({ age: 60 }) && !P.senior({ age: 59 }), 'tranches d\'âge');
ok(P.repFloor({ age: 15 }) === 6 && P.repFloor({ age: 30 }) === 3, 'répétitions minimum');

// 2. Programmes : règles strictes sur un large échantillon.
let n = 0;
for (const style of Object.keys(K.OPTIONS.style)) for (const level of Object.keys(K.OPTIONS.level)) for (const freq of [2, 3, 4, 5, 6]) for (const equip of Object.keys(K.OPTIONS.equip)) for (const age of [16, 30, 66]) {
  for (const prefs of age === 30 ? [{}, { priority: ['fessiers'] }, { priority: ['pecs', 'biceps'] }, { split: 'ppl' }] : [{}]) {
    if (prefs.split && !P.splitOptions(freq).find((o) => o.id === prefs.split).ok) continue;
    const p = mk({ style, level, freq, equip, age }, prefs);
    n++;
    const tag = [style, level, freq, equip, age, JSON.stringify(prefs)].join('/');
    const pri = P.prefs(p).priority;
    p.program.days.forEach((d) => {
      d.exercises.forEach((it) => {
        if (age >= 60 && IMPACT.includes(it.exId)) ok(false, 'saut à 60 ans et plus ' + tag + ' ' + it.exId);
        if (age < 18 && it.unit !== 's' && it.role !== 'power' && it.min < 6) ok(false, 'moins de 6 reps avant 18 ans ' + tag + ' ' + it.exId);
        if (level === 'debutant' && String(it.rir) === '0') ok(false, 'débutant à l\'échec ' + tag);
      });
      if (d.template === 'rappel') return;
      ['pecs', 'dos', 'epaules', 'biceps', 'triceps', 'quadriceps', 'ischios', 'fessiers'].forEach((m) => {
        if (P.dayMuscle(d, m) > (pri.includes(m) ? 14 : 12)) ok(false, 'plus de 12 séries d\'un muscle dans une séance ' + tag + ' ' + d.name + ' ' + m);
      });
      if (P.daySets(d) > 30) ok(false, 'plus de 30 séries dans une séance ' + tag + ' ' + d.name);
      if (d.exercises.length > 9) ok(false, 'plus de 9 exercices ' + tag);
    });
    // Même exercice principal la veille ou le lendemain : jamais.
    const ds = p.program.days;
    ds.forEach((d) => ds.forEach((x) => {
      if (x !== d && (x.weekday - d.weekday + 7) % 7 === 1 && x.exercises.some((a) => a.role === 'M' && d.exercises.some((b) => b.role === 'M' && b.exId === a.exId))) ok(false, 'même principal 2 jours de suite ' + tag);
    }));
    const v = P.weeklyVolume(p.program);
    if ((v.abdos || 0) + (v.lombaires || 0) === 0) ok(false, 'aucun gainage ' + tag);
  }
}
ok(n > 1500, 'échantillon : ' + n + ' programmes');

// 3. Rapports entre muscles (salle complète, sans priorité) : dos ≥ 0,8 × pecs, ischios ≥ 0,55 × quadriceps.
for (const style of ['hypertrophie', 'force', 'powerbuilding', 'perte_gras', 'longevite']) for (const freq of [2, 3, 4, 5, 6]) {
  const v = P.weeklyVolume(mk({ style, freq }).program);
  ok((v.dos || 0) >= 0.8 * (v.pecs || 0), 'dos / pecs ' + style + '/' + freq + ' : ' + v.dos + ' / ' + v.pecs);
  ok((v.ischios || 0) >= 0.55 * (v.quadriceps || 0), 'ischios / quadriceps ' + style + '/' + freq + ' : ' + v.ischios + ' / ' + v.quadriceps);
}

// 4. Séance d'un programme créé avant (moteur 2) : règles appliquées au démarrage, programme intact.
const teen = mk({ age: 16, style: 'force', level: 'intermediaire', freq: 3 });
const ti = teen.program.days[0].exercises.find((it) => it.role === 'M');
ti.min = 5; ti.max = 5; ti.rir = '0'; teen.program.engine = 2;
const before = JSON.stringify(teen.program);
let s = K.sessions.start(teen, 0, {});
const si = s.items.find((it) => it.exId === ti.exId);
ok(si.min >= 6 && si.max >= si.min && si.rir === '2' && s.safety, 'ado : séance à 6 reps minimum, RIR 2 : ' + si.min + '-' + si.max + ' RIR ' + si.rir);
ok(si.log.every((l) => l.reps == null || (l.reps >= si.min && l.reps <= si.max)), 'ado : répétitions proposées dans la fourchette');
ok(JSON.stringify(teen.program) === before, 'programme enregistré inchangé par la séance');
teen.activeSession = null;
const old = mk({ age: 66, style: 'athletique', freq: 3 });
old.program.days[0].exercises.unshift({ exId: 'box_jump', role: 'power', sets: 3, min: 3, max: 5, rest: 120, rir: '3+', unit: 'reps' });
old.program.engine = 2;
s = K.sessions.start(old, 0, {});
ok(!s.items.some((it) => IMPACT.includes(it.exId)), '66 ans : saut retiré de la séance');
old.activeSession = null;
const beg = mk({ level: 'debutant', style: 'heavyduty', freq: 3 });
ok(beg.program.days.every((d) => d.exercises.every((it) => String(it.rir) !== '0')), 'débutant heavy duty : jamais RIR 0');

// 5. Carte « programme amélioré » : visible pour un ancien programme, rien n'est modifié tant qu'on n'accepte pas.
const before2 = JSON.stringify(old.program);
const g = P.upgradeGain(old);
ok(g.length >= 1 && g.some((x) => /sauts/.test(x)), 'carte : ' + g.join(' | '));
ok(JSON.stringify(old.program) === before2, 'carte : programme intact');
old.program.keepEngine = K.ENGINE_VERSION;
ok(P.upgradeGain(old).length === 0, 'garder le mien : plus de carte');
ok(P.upgradeGain(mk({})).length === 0, 'programme récent : pas de carte');

// 6. Cycle (phase intensité) et apprentissage : jamais sous 6 répétitions avant 18 ans.
const ct = mk({ age: 16, style: 'hypertrophie', level: 'intermediaire', freq: 3 });
ct.cycle = { start: '2026-11-23', weeks: 4, n: 1 }; // semaine 3 = intensité
ok(K.cycle.phase(ct) === 'I', 'phase intensité');
s = K.sessions.start(ct, 0, {});
ok(s.items.every((it) => it.unit === 's' || it.role === 'power' || it.min >= 6), 'cycle intensité : 6 reps minimum avant 18 ans');
ct.activeSession = null;
ok(K.learn.newRange({ min: 6, max: 10 }, ct).min >= 6, 'nouvelle fourchette ado ≥ 6');
ok(K.learn.newRange({ min: 6, max: 10 }, mk({})).min === 3, 'nouvelle fourchette adulte inchangée (3-6)');

// 7. Placement : sport « jambes » le samedi, pas de jambes la veille si possible ; PPL 4 jours : jambes d'abord.
const sp = mk({ freq: 3 }, { sport: { days: [5], type: 'jambes' } });
ok(!sp.program.days.some((d) => d.weekday === 4 && /^(full|lower|legs)/.test(d.template)), 'pas de jambes la veille du sport : ' + sp.program.days.map((d) => d.weekday + d.template).join());
const p4 = mk({ freq: 4 }, { split: 'ppl' });
ok(p4.program.days.map((d) => d.template).join() === 'legs,push,pull,rappel', 'PPL 4 : jambes en début de semaine');

// 8. Limite de temps : chaque muscle principal du jour garde un exercice (45 min).
let lost = 0, tot = 0;
for (const style of ['hypertrophie', 'perte_gras', 'force']) for (const freq of [2, 3, 4]) for (const equip of Object.keys(K.OPTIONS.equip)) {
  const p = mk({ style, freq, equip }, { minutes: 45 });
  p.program.days.forEach((d, di) => {
    const want = new Set(d.exercises.flatMap((it) => exOf(it).m).filter((m) => P.BAL_MUSCLES.includes(m)));
    const ss = K.sessions.start(p, di, { minutes: 45 });
    const kept = new Set(ss.items.flatMap((it) => exOf(it).m));
    tot++;
    if ([...want].some((m) => !kept.has(m))) lost++;
    p.activeSession = null;
  });
}
ok(lost === 0, 'limite 45 min : muscle du jour perdu dans ' + lost + ' / ' + tot + ' séances');

// 9. Poids du corps : blocage détecté sur le total de répétitions.
const bw = mk({ equip: 'poids_corps', freq: 3 });
const d0 = bw.program.days[0];
const ex0 = d0.exercises.find((it) => it.unit !== 's' && it.role !== 'power');
for (let i = 0; i < 3; i++) bw.sessions.push({ id: 'b' + i, date: '2026-11-0' + (2 + i * 2), dayId: d0.id, items: [{ exId: ex0.exId, role: ex0.role, unit: 'reps', log: [{ kg: null, reps: 8, done: true }, { kg: null, reps: 8, done: true }] }] });
ok(K.learn.stalls(bw).some((x) => x.exId === ex0.exId), 'poids du corps : blocage détecté');

console.log(fails ? fails + ' échec(s)' : 'v0.25 moteur carré : tout est bon');
process.exitCode = fails ? 1 : 0;
