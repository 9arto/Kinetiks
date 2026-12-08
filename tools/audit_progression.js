// Audit de la progression : simule 12 semaines de séances pour des centaines de profils et vérifie
// les charges proposées, les répétitions, la semaine allégée, les cycles et ce que l'appli apprend.
// Lancer : node tools/audit_progression.js   (rien n'est enregistré, aucune donnée réelle touchée)
const load = require('../tests/load');
const K = load(['js/storage.js', 'js/ui.js', 'js/profiles.js', 'js/gym_tools.js', 'js/data/exercises.js', 'js/engine/program.js', 'js/engine/tweaks.js', 'js/engine/perso.js', 'js/engine/sessions.js', 'js/engine/learn.js', 'js/engine/deload.js', 'js/engine/cycle.js']);
K.db.load();
K.db.save = () => {};
let TODAY = '2027-01-04';
K.ui.today = () => TODAY;
const pad = (n) => String(n).padStart(2, '0');
const add = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const monday = (iso) => { const d = new Date(iso + 'T12:00:00Z'); return add(iso, -((d.getUTCDay() + 6) % 7)); };
K.tabs = { scanstats: { monday, addDays: add } };
const P = K.program;
const IMPACT = ['squat_saute', 'box_jump', 'broad_jump', 'pompes_explosives', 'bonds_patineur', 'burpee'];
const START = { barre: 40, halteres: 12, kettlebell: 12, machine: 30, poulie: 20 };
const issues = {};
const note = (key, ex) => { (issues[key] = issues[key] || { n: 0, ex: [] }).n++; if (issues[key].ex.length < 3) issues[key].ex.push(ex); };
let runs = 0, sessionsDone = 0;

/* scenario : 'progresse' (réussit tout), 'bloque' (toujours le bas de la fourchette), 'irregulier' (1 semaine sur 3 sautée). */
function run(o, prefs, scenario, cycleWeeks) {
  const p = K.profiles.normalize(Object.assign({ name: 'x', height: 178, weight: 80, id: 'p' + runs, sex: 'M', age: 30, weightLog: [], sessions: [] }, o));
  p.prefs = P.normalizePrefs(prefs || {});
  p.program = P.generate(p);
  K.profiles.active = () => p;
  runs++;
  const tag = [o.style, o.level, o.freq + 'j', o.equip, o.age + 'a', scenario].join('/') + (cycleWeeks ? ' cycle' + cycleWeeks : '') + (prefs && Object.keys(prefs).length ? ' ' + JSON.stringify(prefs) : '');
  TODAY = '2027-01-04';
  const prevKg = {};
  let deloadSeen = 0, stallSeen = 0;
  for (let w = 0; w < 12; w++) {
    if (scenario === 'irregulier' && w % 3 === 2) continue;
    if (cycleWeeks && w === 0) K.cycle.start(p, cycleWeeks);
    const mon = add('2027-01-04', w * 7);
    if (!cycleWeeks && K.deload.advice(p) && !K.deload.active(p)) { TODAY = mon; K.deload.start(p); deloadSeen++; }
    p.program.days.forEach((d, di) => {
      TODAY = add(mon, d.weekday || 0);
      const s = K.sessions.start(p, di, { minutes: p.prefs.minutes || undefined });
      s.startedAt = TODAY + 'T10:00:00.000Z';
      s.items.forEach((it) => {
        const ex = K.exById[it.exId];
        if (!ex) return;
        if (P.senior(p) && IMPACT.includes(it.exId)) note('60 ans et + : saut proposé en séance', tag + ' ' + ex.n);
        if (P.teen(p) && it.unit !== 's' && it.role !== 'power' && it.min < 6) note('moins de 18 ans : moins de 6 répétitions en séance', tag + ' ' + ex.n + ' ' + it.min + '-' + it.max);
        if (p.level === 'debutant' && String(it.rir) === '0') note('débutant à l\'échec en séance', tag + ' ' + ex.n);
        it.log.forEach((l) => {
          if (l.reps != null && it.unit !== 's' && !it.capped && (l.reps < it.min || l.reps > it.max)) note('répétitions proposées hors fourchette', tag + ' ' + ex.n + ' ' + l.reps + ' pour ' + it.min + '-' + it.max);
          if (l.kg == null && START[ex.k] && it.unit !== 's') l.kg = START[ex.k]; // série d'essai : charge choisie par la personne
          if (scenario === 'bloque') l.reps = it.min;
          else l.reps = l.reps == null ? it.min : l.reps;
          l.done = true;
        });
        const kg = Math.max(0, ...it.log.map((l) => l.kg || 0));
        const prev = prevKg[it.exId];
        if (prev && kg > 0 && !s.deload) {
          const jump = kg - prev;
          const pct = jump / prev;
          if (jump > 5 && pct > 0.15) note('charge qui saute de plus de 15 % d\'une séance à l\'autre', tag + ' ' + ex.n + ' ' + prev + ' → ' + kg + ' kg');
          if (jump < 0 && scenario === 'progresse' && !s.phase && !s.adapted) note('charge qui baisse alors que tout est réussi', tag + ' ' + ex.n + ' ' + prev + ' → ' + kg + ' kg');
        }
        if (kg > 0 && !s.deload) prevKg[it.exId] = kg;
        if (kg < 0 || kg > 400) note('charge impossible', tag + ' ' + ex.n + ' ' + kg);
      });
      s.endedAt = new Date(Date.parse(s.startedAt) + 60 * 60000).toISOString();
      K.sessions.finish(p);
      sessionsDone++;
    });
    if (K.deload.active(p) && !cycleWeeks) p.deload = null;
    const st = K.learn.stalls(p);
    if (st.length) {
      stallSeen++;
      st.forEach((x) => {
        const r = K.learn.newRange(x.it, p);
        if (P.teen(p) && r.min < 6) note('moins de 18 ans : nouvelle fourchette sous 6 répétitions', tag + ' ' + x.name + ' ' + r.min + '-' + r.max);
        if (r.min > r.max || r.min < 3) note('nouvelle fourchette incohérente', tag + ' ' + x.name + ' ' + r.min + '-' + r.max);
      });
    }
  }
  // Attendus du scénario.
  if (scenario === 'progresse') {
    const main = p.program.days.flatMap((d) => d.exercises).find((it) => it.role === 'M' && it.unit !== 's' && START[(K.exById[it.exId] || {}).k]);
    if (main) {
      const hist = p.sessions.filter((s) => !s.deload).map((s) => s.items.find((x) => x.exId === main.exId)).filter(Boolean).map((x) => Math.max(...x.log.map((l) => l.kg || 0)));
      if (hist.length >= 4 && hist[hist.length - 1] <= hist[0]) note('aucune progression de charge en 12 semaines alors que tout est réussi', tag + ' ' + K.exById[main.exId].n);
    }
  }
  if (scenario === 'bloque' && !cycleWeeks && !deloadSeen) note('blocage de 12 semaines sans semaine allégée proposée', tag);
  if (scenario === 'bloque' && !cycleWeeks && !stallSeen) note('blocage de 12 semaines sans proposition de l\'appli', tag);
}

for (const style of Object.keys(K.OPTIONS.style)) for (const level of Object.keys(K.OPTIONS.level)) for (const equip of Object.keys(K.OPTIONS.equip)) for (const age of [16, 30, 66]) {
  const o = { style, level, freq: 3, equip, age };
  ['progresse', 'bloque', 'irregulier'].forEach((sc) => run(o, {}, sc));
  if (age === 30) {
    run(o, {}, 'progresse', 5);
    run(o, { minutes: 45 }, 'progresse');
    if (equip !== 'salle_complete') run(o, { gear: { db: 16, kb: 0, bench: true, pullup: true } }, 'progresse');
  }
  if (age === 16) run(o, {}, 'bloque', 4);
}

const rows = Object.entries(issues).sort((a, b) => b[1].n - a[1].n);
console.log('Profils simulés : ' + runs + ', séances simulées : ' + sessionsDone + ' (12 semaines chacun)\n');
if (!rows.length) console.log('Aucun problème trouvé.');
rows.forEach(([k, v]) => { console.log(String(v.n).padStart(6) + '  ' + k); v.ex.forEach((e) => console.log('          ex. ' + e)); });
