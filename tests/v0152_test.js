// v0.15.2 (lot C) : matériel à la maison, charges de départ, sport/métier physique, cardio. Lancer : node tests/v0152_test.js
const BASE = ['js/storage.js', 'js/ui.js', 'js/profiles.js', 'js/data/exercises.js', 'js/engine/program.js', 'js/engine/sessions.js', 'js/engine/tweaks.js', 'js/engine/deload.js', 'js/engine/learn.js'];
const load = require('./load.js');
const K = load(BASE.concat('js/engine/perso.js'));
const K0 = load(BASE); // même appli sans le lot C : sert de référence « rien ne change par défaut »
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };
[K, K0].forEach((k) => { k.db = k.db || {}; k.db.save = () => {}; });
const P = K.program, S = K.sessions, X = K.perso;
const mk = (o, k) => { k = k || K; const p = k.profiles.normalize(Object.assign({ name: 'T', style: 'hypertrophie', level: 'intermediaire', freq: 4, equip: 'salle_complete' }, o)); p.program = k.program.generate(p); return p; };
const strip = (prog) => JSON.stringify(Object.assign({}, prog, { generatedAt: 0, engine: 0 }));
const STYLES = ['hypertrophie', 'force', 'heavyduty', 'calisthenie', 'longevite', 'athletique', 'perte_gras', 'powerbuilding'];

// 1. Sans réglage : signature et programme identiques à l'appli sans le lot C (toutes combinaisons).
const old = { minutes: 45, pains: ['genou'], like: ['presse'], days: [], split: 'auto', done: true };
let n = 0;
for (const style of STYLES) for (const freq of [2, 3, 4, 5, 6]) for (const equip of ['salle_complete', 'halteres_banc', 'poids_corps']) for (const level of ['debutant', 'intermediaire', 'avance']) {
  const a = mk({ style, freq, equip, level, prefs: old }), b = mk({ style, freq, equip, level, prefs: old }, K0);
  ok(P.basis(a) === K0.program.basis(b), 'signature inchangée ' + [style, freq, equip, level]);
  ok(strip(a.program) === strip(b.program), 'programme inchangé ' + [style, freq, equip, level]);
  n++;
}
ok(n === 360, 'combinaisons testées');
const d = P.normalizePrefs({});
ok(d.gear === null && !Object.keys(d.records).length && !d.sport.days.length && d.job === 'non' && d.cardio === 'non', 'valeurs par défaut vides');
// Données existantes : anciens réglages gardés après nettoyage.
const kept = P.normalizePrefs(Object.assign({}, old, { priority: ['pecs'], rest: 'long' }));
ok(kept.minutes === 45 && kept.pains[0] === 'genou' && kept.priority[0] === 'pecs' && kept.rest === 'long' && kept.done, 'réglages existants gardés');

// 2. Valeurs invalides rejetées.
const bad = P.normalizePrefs({ gear: { db: 13, kb: 16, bench: 1, x: true }, records: { squat: { kg: '100,5', reps: 5 }, bench: { kg: 80, reps: 20 }, ohp: { kg: -3, reps: 5 }, zz: { kg: 50, reps: 5 } },
  sport: { days: [5, 5, 9, 'a', 6], type: 'zz' }, job: 'oui', cardio: 7 });
ok(bad.gear.db === 0 && bad.gear.kb === 16 && bad.gear.bench === true && bad.gear.x === undefined && bad.gear.rack === false, 'matériel nettoyé');
ok(bad.records.squat.kg === 100.5 && !bad.records.bench && !bad.records.ohp && !bad.records.zz, 'records : kg 1-500, 1-12 répétitions, virgule acceptée');
ok(bad.sport.days.join() === '5,6' && bad.sport.type === 'jambes' && bad.job === 'non' && bad.cardio === 'non', 'sport, métier, cardio nettoyés');
ok(P.normalizePrefs({ cardio: '2' }).cardio === '2' && P.normalizePrefs({ cardio: 2 }).cardio === '2', 'cardio 2 séances');

// 3. Matériel maison : aucun exercice sans son matériel, plafond des haltères.
const GEARS = [
  { db: 0, kb: 0 }, // rien : poids du corps sans barre de traction
  { db: 20, kb: 0, bench: true },
  { db: 0, kb: 16, pullup: true, bands: true },
  { db: 30, kb: 0, barbell: true, rack: true, bench: true, pullup: true, dips: true },
  { db: 12.5 === 12.5 ? 12 : 0, kb: 0, bands: true }
];
for (const g of GEARS) for (const style of STYLES) for (const freq of [2, 3, 4, 5]) for (const equip of ['halteres_banc', 'poids_corps']) {
  const p = mk({ style, freq, equip, prefs: { gear: g } });
  const pr = P.prefs(p);
  ok(X.hasGear(p), 'matériel actif');
  p.program.days.forEach((dd) => dd.exercises.forEach((e) => {
    const ex = K.exById[e.exId];
    ok(X.gearOk(ex, p), 'matériel manquant pour ' + ex.id + ' ' + JSON.stringify(g) + ' ' + style);
    if (style === 'calisthenie') ok(ex.eq === 'P', 'calisthénie : poids du corps seulement');
  }));
  ok(p.program.days.every((dd) => dd.exercises.length >= 3), 'séances assez remplies ' + JSON.stringify(g) + style + freq);
  ok(P.basis(p).includes('|c:g:'), 'signature : matériel');
}
// Salle complète : le matériel maison est ignoré.
const gym = mk({ prefs: { gear: { db: 10 } } });
ok(!X.hasGear(gym) && !P.basis(gym).includes('|c:'), 'salle complète : matériel ignoré');
// Besoins.
ok(X.needs(K.exById.dc_halteres).join() === 'db,bench' && X.needs(K.exById.tractions).join() === 'pullup', 'besoins des exercices');
const noBar = mk({ equip: 'poids_corps', prefs: { gear: { db: 0 } } });
ok(!P.candidates('v_pull', noBar, 'M').some((e) => /^tractions|^chin_up|^suspension/.test(e.id)), 'sans barre de traction : pas de tractions');
ok(X.needs(K.exById.leg_curl_sangles).includes('straps') && !P.candidates('knee_flexion', noBar, 'M').some((e) => e.id === 'leg_curl_sangles'), 'sans sangles de suspension : pas de leg curl aux sangles');
ok(X.needs(K.exById.ext_allonge_1haltere).includes('bench'), 'extension allongé : banc demandé');
ok(!X.gearOk(K.exById.ab_wheel, noBar), 'roue abdominale écartée');
// Kettlebell disponible seulement si coché.
const kb = mk({ equip: 'halteres_banc', style: 'perte_gras', prefs: { gear: { kb: 16 } } });
ok(P.eqOk(K.exById.swing_kb, kb) && !P.eqOk(K.exById.swing_kb, mk({ equip: 'halteres_banc', prefs: { gear: { db: 10 } } })), 'kettlebell si coché');
// Programme alternatif et ajouts : mêmes règles.
const alts = P.alternatives(noBar, { exercises: [{ exId: 'pompes', role: 'M' }] }, 0);
ok(alts.length > 0, 'alternatives trouvées');
ok(alts.every((e) => X.gearOk(e, noBar)), 'alternatives : matériel respecté');

// 4. Plafond des haltères : progression par répétitions, puis +1 série.
const capP = mk({ equip: 'halteres_banc', prefs: { gear: { db: 20, bench: true } } });
const item = { exId: 'dc_halteres', unit: 'reps', sets: 3, min: 8, max: 12, k: 'halteres' };
const hist = (kg, reps) => ({ id: 's' + Math.random(), date: '2026-12-01', items: [{ exId: 'dc_halteres', sets: 3, log: [0, 1, 2].map(() => ({ kg, reps, done: true })) }] });
capP.sessions = [hist(18, 12)];
let sg = S.suggest(capP, item);
ok(sg.kg === 20 && sg.up, 'montée bloquée au plafond (18 → 20 kg, pas 22)');
capP.sessions = [hist(20, 12)];
sg = S.suggest(capP, item);
ok(sg.kg === 20 && sg.reps === 13 && !sg.capped, 'au plafond : une répétition de plus (13)');
capP.sessions = [hist(20, 16)];
sg = S.suggest(capP, item);
ok(sg.kg === 20 && sg.reps === 16 && sg.capped, 'au plafond et 16 répétitions : série en plus');
// Sans plafond (salle) : progression habituelle.
const free = mk({}); free.sessions = [hist(20, 12)];
ok(S.suggest(free, item).kg === 22, 'salle : +2 kg habituels');

// 5. Charges de départ : record connu → charge prudente, sinon série d'essai.
const rec = mk({ style: 'force', prefs: { records: { squat: { kg: 100, reps: 5 }, bench: { kg: 80, reps: 8 } } } });
const it = (exId, min) => ({ exId, unit: 'reps', sets: 3, min, max: min + 2, k: K.exById[exId].k });
const sq = S.suggest(rec, it('squat_barre', 5));
// 1RM ≈ 116,7 ; charge pour 7 reps ≈ 94,6 ; −10 % ≈ 85,1 → 85 kg.
ok(sq.kg === 85 && sq.start === 'Squat barre' && !sq.trial, 'squat : 85 kg (record 100 × 5, 5 reps visées)');
const bn = S.suggest(rec, it('dc_barre', 8)), inc = S.suggest(rec, it('dc_incline_barre', 8));
ok(bn.kg > inc.kg && inc.kg % 2.5 === 0, 'variante inclinée plus légère, arrondie à 2,5 kg');
ok(bn.kg <= 80 * 0.9, 'jamais plus que le record −10 %');
const dh = S.suggest(rec, it('dc_halteres', 8));
ok(dh.kg === null && dh.trial && !dh.start, 'haltères (autre matériel) : série d\'essai');
ok(!S.suggest(rec, it('pompes', 8)).trial, 'poids du corps : pas de série d\'essai');
// Déjà fait : l'historique prime.
rec.sessions = [{ id: 'x', date: '2026-12-01', items: [{ exId: 'squat_barre', sets: 3, log: [{ kg: 60, reps: 5, done: true }] }] }];
ok(S.suggest(rec, it('squat_barre', 5)).kg === 60, 'historique prioritaire sur le record');

// 6. Sport : pas de jambes la veille, sinon séance allégée.
const sp = mk({ style: 'hypertrophie', freq: 4, prefs: { sport: { days: [5], type: 'jambes' } } }); // match le samedi
ok(P.basis(sp).includes('|c:s:5:jambes'), 'signature : sport');
const legBefore = sp.program.days.filter((dd) => /^(full|lower|legs)/.test(dd.template) && dd.weekday === 4);
ok(!legBefore.length, 'pas de séance de jambes le vendredi : ' + sp.program.days.map((dd) => dd.template + '@' + dd.weekday).join(' '));
ok(!sp.program.days.some((dd) => dd.weekday === 5), 'pas de séance le jour du match');
// Sport « haut » : aucun effet sur le programme.
const up = mk({ prefs: { sport: { days: [5], type: 'haut' } } }), ref = mk({});
ok(strip(up.program) === strip(ref.program) && P.basis(up) === P.basis(ref), 'sport du haut : programme inchangé');
// Jours fixes + sport.
for (const freq of [2, 3, 4]) {
  const days = [[1, 4], [0, 2, 4], [0, 1, 3, 4]][freq - 2];
  const q = mk({ freq, split: 'auto', prefs: { days, sport: { days: [5], type: 'complet' } } });
  ok(q.program.days.map((dd) => dd.weekday).join() === days.join(), 'jours fixes respectés ' + freq);
}
// Allègement automatique la veille du sport (date simulée : vendredi 04/12/2026, sport samedi).
K.ui.today = () => '2026-12-04';
const fb = mk({ style: 'hypertrophie', freq: 3, split: 'full', prefs: { split: 'full', sport: { days: [5], type: 'jambes' } } });
fb.sessions = [];
const s1 = S.start(fb, 0);
const legs = s1.items.filter((x) => X.isLegDay(x));
ok(s1.sportLight && legs.length && legs.every((x) => x.cut && x.log.length === x.sets), 'veille de sport : jambes allégées (−1 série)');
const before = legs.map((x) => x.sets);
X.undoSportLight(s1);
ok(!s1.sportLight && legs.every((x, i) => x.sets === before[i] + 1 && !x.cut), '« Séance normale » remet les séries');
// Survit à un rechargement (séance en cours).
const s2 = S.start(fb, 0);
const back = S.normalize(JSON.parse(JSON.stringify(s2)), true);
ok(back.sportLight && back.items.some((x) => x.cut && x.cut.set), 'allègement gardé au rechargement');
K.ui.today = () => '2026-12-02'; // mercredi : pas de sport le lendemain
ok(!S.start(fb, 0).sportLight, 'pas d\'allègement hors veille de sport');

// 7. Métier physique : semaine allégée après 5 semaines, pas de série d'accessoire en plus.
const job = mk({ level: 'avance', prefs: { job: 'physique' } }), nojob = mk({ level: 'avance' });
ok(X.deloadWeeks(job) === 5 && X.deloadWeeks(nojob) === 6, 'semaine allégée : 5 au lieu de 6');
const accSets = (p) => p.program.days.reduce((a, dd) => a + dd.exercises.filter((e) => e.role === 'A').reduce((b, e) => b + e.sets, 0), 0);
ok(accSets(job) < accSets(nojob), 'avancé + métier physique : moins de séries d\'accessoires');
ok(P.basis(job).endsWith('|c:j'), 'signature : métier physique');

// 8. Cardio : fin de séance, journal, jamais dans les records.
const c = mk({ style: 'perte_gras', prefs: { cardio: 'fin' } });
c.sessions = [];
ok(P.basis(c) === P.basis(mk({ style: 'perte_gras' })), 'cardio : pas de changement de programme');
const cs = S.start(c, 0);
ok(cs.cardio && cs.cardio.min === 10 && !cs.cardio.done, 'cardio de fin de séance proposé');
cs.cardio.done = true;
const csn = S.normalize(JSON.parse(JSON.stringify(cs)), false);
ok(csn.cardio.done && csn.cardio.min === 10, 'cardio fait : gardé');
ok(!S.start(mk({}), 0).cardio, 'pas de cardio par défaut');
const c2 = mk({ prefs: { cardio: '2' } });
X.logCardio(c2, 30, '2026-11-30'); X.logCardio(c2, 25, '2026-12-02'); X.logCardio(c2, 3, '2026-12-02');
const back2 = K.profiles.normalize(JSON.parse(JSON.stringify(c2)));
ok(back2.cardioLog.length === 2 && back2.cardioLog[1].min === 25, 'journal cardio : gardé au rechargement (5 min minimum)');
ok(K.profiles.normalize({ name: 'Old' }).cardioLog.length === 0, 'ancien profil : journal vide');

console.log(fails ? fails + ' échec(s)' : 'v0.15.2 lot C : tout est bon');
process.exit(fails ? 1 : 0);
