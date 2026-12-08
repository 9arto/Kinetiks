// Audit du moteur de programme : génère des milliers de profils et cherche les incohérences.
// Lancer : node tools/audit_moteur.js   (rien n'est enregistré, aucune donnée réelle touchée)
const load = require('../tests/load');
const K = load(['js/storage.js', 'js/ui.js', 'js/profiles.js', 'js/gym_tools.js', 'js/data/exercises.js', 'js/engine/program.js', 'js/engine/tweaks.js', 'js/engine/perso.js', 'js/engine/sessions.js', 'js/engine/learn.js']);
K.db.load();
K.db.save = () => {}; // rien n'est enregistré
let seq = 0;
const IMPACT = ['squat_saute', 'box_jump', 'broad_jump', 'pompes_explosives', 'bonds_patineur', 'burpee'];
const P = K.program;
const MAIN = P.BAL_MUSCLES;
const issues = {};
const note = (key, ex) => { (issues[key] = issues[key] || { n: 0, ex: [] }).n++; if (issues[key].ex.length < 3) issues[key].ex.push(ex); };
let profiles = 0, sessions = 0;
const pains = Object.keys(P.PAINS);
const isMain = (it) => it.role === 'M' || it.role === 'power';
const exOf = (it) => K.exById[it.exId];

function check(p, tag) {
  let prog;
  try { prog = P.generate(p); } catch (e) { note('ERREUR generate', tag + ' ' + e.message); return; }
  profiles++;
  p.program = prog;
  const pr = P.prefs(p);
  const eq = P.allowedEq(p), blocked = P.blocked(p);
  if (prog.days.length !== Number(p.freq)) note('nombre de séances ≠ fréquence', tag);
  const vol = P.weeklyVolume(prog);
  prog.days.forEach((d, di) => {
    const t = tag + ' j' + di + ' ' + d.name;
    if (d.exercises.length < 3) note('séance de moins de 3 exercices', t + ' (' + d.exercises.length + ')');
    if (d.exercises.length > 9) note('séance de plus de 9 exercices', t + ' (' + d.exercises.length + ')');
    if (new Set(d.exercises.map((e) => e.exId)).size !== d.exercises.length) note('exercice en double dans une séance', t);
    let seenNonMain = false;
    const perMuscle = {};
    let sets = 0;
    d.exercises.forEach((it) => {
      const ex = exOf(it);
      if (!ex) { note('exercice inconnu', t); return; }
      if (!P.eqOk(ex, p, eq)) note('matériel non disponible', t + ' ' + ex.n);
      if (blocked.has(ex.id)) note('exercice à risque (douleur) ou évité proposé', t + ' ' + ex.n);
      if (p.level === 'debutant' && ex.s >= 3) note('exercice très technique pour un débutant', t + ' ' + ex.n);
      if (isMain(it) && seenNonMain) note('principal placé après un accessoire', t + ' ' + ex.n);
      if (!isMain(it)) seenNonMain = true;
      if (it.min > it.max || it.sets < 1 || it.rest < 30 || it.rest > 300) note('séries / reps / repos hors limites', t + ' ' + ex.n);
      if (p.level === 'debutant' && String(it.rir) === '0') note('débutant poussé à l\'échec (RIR 0)', tag);
      if (p.age >= 60 && IMPACT.includes(ex.id)) note('60 ans et + : saut ou réception', t + ' ' + ex.n);
      if (p.age <= 17 && it.role !== 'power' && it.unit !== 's' && it.max <= 5) note('moins de 18 ans : charges très lourdes (≤ 5 reps)', t + ' ' + ex.n);
      sets += it.sets;
      ex.m.forEach((m) => { perMuscle[m] = (perMuscle[m] || 0) + it.sets; });
    });
    Object.keys(perMuscle).forEach((m) => { if (perMuscle[m] > (pr.priority.includes(m) ? 14 : 12)) note('plus de 12 séries d\'un muscle dans une séance', t + ' ' + m + ' ' + perMuscle[m]); });
    if (sets > 30) note('plus de 30 séries dans une séance', t + ' ' + sets);
    const dur = P.duration(d, true);
    if (!pr.minutes && dur > 100) note('séance de plus de 100 min (sans limite de temps)', t + ' ' + dur + ' min');
    // Séance réelle avec la limite de temps.
    if (pr.minutes) {
      const s = K.sessions.start(p, di, { minutes: pr.minutes });
      sessions++;
      const after = P.duration(s, true);
      if (after > pr.minutes * 1.15 + 3) note('séance trop longue malgré la limite de temps', t + ' ' + after + '/' + pr.minutes + ' min');
      if (d.exercises.filter(isMain).some((m) => !s.items.some((x) => x.exId === m.exId))) note('principal retiré par la limite de temps', t);
      // Muscles du jour qui disparaissent complètement à cause de la limite.
      const before = new Set(d.exercises.flatMap((it) => (exOf(it) ? exOf(it).m : [])).filter((m) => MAIN.includes(m)));
      const kept = new Set(s.items.flatMap((it) => (exOf(it) ? exOf(it).m : [])));
      const lost = [...before].filter((m) => !kept.has(m));
      if (lost.length) note('muscle du jour supprimé par la limite de temps', t + ' ' + lost.join(',') + ' (' + pr.minutes + ' min)');
      p.activeSession = null;
    }
  });
  // Semaine.
  const bal = ['hypertrophie', 'powerbuilding', 'perte_gras', 'calisthenie'].includes(p.style);
  MAIN.forEach((m) => {
    const v = vol[m] || 0;
    if (v === 0) note('muscle jamais travaillé de la semaine', tag + ' ' + m);
    else if (!bal && v < 4 && p.style !== 'heavyduty') note('muscle presque pas travaillé (< 4 séries, objectif non « muscle »)', tag + ' ' + m + ' ' + v);
    if (bal && v < P.volMin(p, prog.days, m) && !blocked.size) note('objectif muscle : sous le minimum de séries', tag + ' ' + m + ' ' + v);
    if (v > 24) note('plus de 24 séries par semaine pour un muscle', tag + ' ' + m + ' ' + v);
    const days = prog.days.filter((d) => d.exercises.some((it) => exOf(it) && (exOf(it).m.includes(m) || exOf(it).m2.includes(m)))).length; // travail indirect compris (tirages → biceps)
    if (Number(p.freq) >= 3 && days < 2 && !(P.splitFor(p).days.join() === 'upper_a,legs,push,pull' && ['quadriceps', 'ischios', 'fessiers', 'mollets'].includes(m)) && !(pr.split === 'ppl' && [3, 4].includes(Number(p.freq))) && p.style !== 'heavyduty') note('muscle travaillé 1 seul jour malgré ≥ 3 séances', tag + ' ' + m);
  });
  const ratio = (a, b) => (vol[b] ? (vol[a] || 0) / vol[b] : 9);
  if (ratio('dos', 'pecs') < (pr.priority.includes('pecs') && !pr.priority.includes('dos') ? 0.65 : 0.8)) note('déséquilibre : moins de dos que de pecs (posture)', tag + ' dos ' + vol.dos + ' / pecs ' + vol.pecs);
  if (ratio('ischios', 'quadriceps') < (pr.priority.includes('quadriceps') ? 0.45 : 0.55)) note('déséquilibre : ischios < moitié des quadriceps (genoux)', tag + ' ' + vol.ischios + ' / ' + vol.quadriceps);
  if ((vol.abdos || 0) + (vol.lombaires || 0) === 0) note('aucun gainage de la semaine', tag);
  // Jambes 2 jours de suite, même principal 2 jours de suite.
  const sorted = prog.days.slice().sort((a, b) => a.weekday - b.weekday);
  const legs = (d) => d.exercises.filter((it) => exOf(it) && exOf(it).m.some((m) => ['quadriceps', 'ischios', 'fessiers'].includes(m)) && it.sets >= 3).length >= 2;
  sorted.forEach((d, i) => {
    const n = sorted[(i + 1) % sorted.length];
    if (n === d || ((n.weekday - d.weekday + 7) % 7) !== 1) return;
    if (legs(d) && legs(n) && !prog.days.every((x) => /^full/.test(x.template))) note('grosse séance jambes 2 jours de suite', tag + ' ' + d.name + ' → ' + n.name);
    const md = d.exercises.filter((x) => x.role === 'M').map((x) => x.exId);
    if (n.exercises.some((x) => x.role === 'M' && md.includes(x.exId))) note('même exercice principal 2 jours de suite', tag + ' ' + d.name + ' → ' + n.name);
  });
  // Sport « jambes » le lendemain d'une séance jambes.
  if (pr.sport && pr.sport.days.length) sorted.forEach((d) => { if (legs(d) && pr.sport.days.includes((d.weekday + 1) % 7)) note('séance jambes la veille du sport', tag + ' ' + d.name); });
}

const base = { name: 'x', height: 178, weight: 80 };
for (const style of Object.keys(K.OPTIONS.style)) for (const level of Object.keys(K.OPTIONS.level)) for (const freq of [2, 3, 4, 5, 6]) for (const equip of Object.keys(K.OPTIONS.equip)) for (const sex of ['M', 'F']) for (const age of [16, 30, 66]) {
  const tag = [style, level, freq + 'j', equip, sex, age + 'a'].join('/');
  const mk = (prefs) => { const p = K.profiles.normalize(Object.assign({}, base, { id: 'a' + (seq++), sex, age, level, freq, style, equip, weightLog: [], sessions: [] })); p.prefs = P.normalizePrefs(prefs || {}); return p; };
  check(mk(), tag);
  // Variantes de préférences (une à la fois, puis quelques mélanges).
  P.splitOptions(freq).filter((o) => o.ok && o.id !== 'auto').forEach((o) => check(mk({ split: o.id }), tag + ' type=' + o.id));
  if (sex === 'M' && age === 30) {
    [30, 45, 60].forEach((m) => check(mk({ minutes: m }), tag + ' ' + m + 'min'));
    pains.forEach((k) => check(mk({ pains: [k] }), tag + ' douleur=' + k));
    [['pecs', 'biceps'], ['fessiers'], ['epaules', 'dos'], ['mollets', 'abdos']].forEach((pr) => check(mk({ priority: pr }), tag + ' priorité=' + pr.join('+')));
    ['lourd', 'leger', 'mixte'].forEach((r) => check(mk({ reps: r }), tag + ' reps=' + r));
    ['libre', 'machines'].forEach((t) => check(mk({ tools: t }), tag + ' matériel=' + t));
    check(mk({ job: 'physique' }), tag + ' métier physique');
    check(mk({ sport: { days: [5], type: 'jambes' } }), tag + ' sport samedi');
    check(mk({ pains: ['genou', 'dos'], minutes: 45, priority: ['pecs'] }), tag + ' mix genou+dos+45min');
    if (equip !== 'salle_complete') check(mk({ gear: { db: 20, kb: 0, bench: true, pullup: true } }), tag + ' maison 20kg');
  }
}

const rows = Object.entries(issues).sort((a, b) => b[1].n - a[1].n);
console.log('Profils testés : ' + profiles + ', séances simulées avec limite de temps : ' + sessions + '\n');
rows.forEach(([k, v]) => { console.log(String(v.n).padStart(6) + '  ' + k); v.ex.forEach((e) => console.log('          ex. ' + e)); });
