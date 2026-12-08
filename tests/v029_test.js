// v0.29 : cardio complet (records, médailles, trophée, conseil, séances cardio guidées). Lancer : node tests/v029_test.js
const fs = require('fs');
const path = require('path');
const load = require('./load');
const K = load(['js/storage.js', 'js/ui.js', 'js/profiles.js', 'js/gym_tools.js', 'js/data/exercises.js', 'js/engine/program.js', 'js/engine/sessions.js', 'js/engine/deload.js', 'js/tabs/stats.js', 'js/body.js', 'js/data/ciqual.js', 'js/engine/nutrition.js', 'js/engine/foods.js', 'js/food.js', 'js/health.js', 'js/engine/perso.js', 'js/engine/medals.js', 'js/engine/cardioplan.js']);
K.db = K.db || {}; K.db.save = () => {};
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };
const src = (f) => fs.readFileSync(path.join(__dirname, '..', 'app', f), 'utf8');
const C = K.cardioPlan, P = K.program, M = K.medals;
const mk = (o) => { const p = K.profiles.normalize(Object.assign({ name: 'T', style: 'hypertrophie', level: 'intermediaire', freq: 4, equip: 'salle_complete', weight: 80, height: 180, age: 35, sex: 'H' }, o)); p.program = P.generate(p); return p; };

// 1. Records : plus long, plus loin, meilleure allure ; allure seulement avec la distance ; fautes de frappe écartées.
const r = mk({});
r.cardioLog = [
  { date: '2026-11-01', min: 30, act: 'course', km: 5 },
  { date: '2026-11-05', min: 40, act: 'course', km: 6 },
  { date: '2026-11-08', min: 20, act: 'course', km: 60 }, // 180 km/h : faute
  { date: '2026-11-10', min: 60, act: 'velo' },
  { date: '2026-11-11', min: 30 } // ancienne entrée sans activité : ignorée
];
const rec = C.records(r), get = (a, k) => rec.find((x) => x.act === a && x.kind === k);
ok(get('course', 'long').v === 40, 'course : plus long 40 min');
ok(get('course', 'pace').v === 10 && get('course', 'far').v === 6, 'course : allure 10 km/h et plus loin 6 km (faute de frappe ignorée)');
ok(get('course', 'pace').text === '6:00 /km', 'allure affichée en min/km');
ok(get('velo', 'long').text === '60 min' && !get('velo', 'pace'), 'vélo sans distance : pas d\'allure');
ok(!rec.some((x) => x.act === 'autre' || !x.act), 'entrée sans activité ignorée');
ok(C.fmt('pace', 'velo', 24.5) === '24,5 km/h' && C.fmt('pace', 'rameur', 15) === '2:00 /500 m', 'unités vélo et rameur');
const before = r.cardioLog.slice();
K.perso.logCardio(r, { act: 'course', min: 50, km: 8 }, '2026-11-20');
const bt = C.beaten(before, r.cardioLog);
ok(bt.some((x) => x.kind === 'long' && x.text === '50 min' && x.old === '40 min'), 'record battu : plus long');
ok(bt.some((x) => x.kind === 'far'), 'record battu : plus loin');
ok(!C.beaten([], [{ date: '2026-11-01', min: 30, act: 'rameur' }]).length, 'première fois : pas de « record battu »');

// 2. Médailles cardio et semaines à 150 min ; anciens profils sans fête.
const m = mk({});
m.cardioLog = [];
for (let i = 0; i < 10; i++) m.cardioLog.push({ date: '2026-11-' + String(2 + i).padStart(2, '0'), min: 40, act: 'velo' });
const fam = (k) => M.compute(m, '2026-12-08').find((f) => f.key === k);
ok(fam('cardio').cur === 10 && fam('cardio').levels.find((l) => l.n === 10).got === '2026-11-11', '10 cardios → médaille au 10e');
ok(fam('cardioWeeks').cur === 1, 'semaines à 150 min : 1 (280 min la 1re semaine, 120 la 2e)');
const old = mk({ medals: { seen: [], intro: false } });
old.cardioLog = m.cardioLog.slice();
ok(!M.fresh(old).some((x) => x.fam === 'cardio' || x.fam === 'cardioWeeks'), 'profil existant : cardio déjà noté donné sans fête');
old.cardioLog.push({ date: '2026-12-05', min: 30, act: 'velo' });
K.perso.logCardio(old, { act: 'velo', min: 30 }, '2026-12-06');
ok(old.medals.c29 === true && K.profiles.normalize(JSON.parse(JSON.stringify(old))).medals.c29 === true, 'marque de conversion gardée');

// 3. Trophée du Club : minutes de cardio du mois, jamais le poids.
const st = M.monthStats(m, '2026-11', '2026-12-08');
ok(st.cardio === 400, 'minutes de cardio du mois : 400');
ok(!('weight' in st) && !JSON.stringify(st).includes('kg'), 'pas de poids dans les chiffres du Club');
const tr = M.trophies([{ uid: 'a', pseudo: 'A', stats: { month: st } }, { uid: 'b', pseudo: 'B', stats: { month: { key: '2026-11', sessions: 1, planned: 4, records: 0, together: 0, streak: 0 } } }], '2026-11');
ok(tr.some((t) => t.key === 'cardio' && t.winners[0].uid === 'a' && t.value === '400 min de cardio'), 'trophée « Le plus de cardio »');

// 4. Cardio conseillé selon le profil.
const sp = C.suggest(mk({ nutri: { set: true, goal: 'perte' }, level: 'intermediaire' }));
ok(sp.n === 3 && sp.min === 40 && sp.int === 'z2', 'perte de gras : 3 × 40 min tranquille');
const sk = C.suggest(mk({ nutri: { set: true, goal: 'perte' }, level: 'debutant', prefs: { pains: ['genou'] } }));
ok(sk.n === 2 && sk.min === 20, 'débutant : 2 × 20 min');
ok(!['course', 'corde'].includes(sk.act) && !['course', 'corde'].includes(sk.alt), 'genou : sans impact');
const s60 = C.suggest(mk({ age: 65, nutri: { set: true, goal: 'perte' } }));
ok(s60.min <= 30 && !['course', 'corde'].includes(s60.act), '60 ans et + : 30 min max, sans impact');
const sh = C.suggest(mk({ equip: 'poids_corps', nutri: { set: true, goal: 'maintien' } }));
ok(sh.act === 'marche', 'à la maison : marche en premier');
const sx = C.suggest(mk({ sex: 'F' })), sy = C.suggest(mk({ sex: 'H' }));
ok(sx.n === sy.n && sx.min === sy.min && sx.act === sy.act, 'le sexe ne change pas le conseil');
const sd = mk({ nutri: { set: true, goal: 'perte' } }), sug = C.suggest(sd);
ok(sug.days.length === sug.n && sug.days.every((d) => !K.perso.legsDay(sd, (d + 1) % 7)), 'jours conseillés : jamais la veille des jambes');
ok(C.suggest(mk({ prefs: { pains: ['tension'] } })).why.some((w) => /Tension/.test(w.html)), 'tension : pas de fractionné conseillé');
ok(C.showSuggest(sd), 'conseil montré une première fois');
C.apply(sd);
ok(K.perso.goal(sd) === sug.n && P.prefs(sd).cardioMin === sug.min && P.prefs(sd).cardioAct === sug.act, 'mettre en place : réglages appliqués');
ok(!C.showSuggest(sd), 'puis plus montré');
const dm = mk({}); C.dismiss(dm);
ok(!C.showSuggest(dm) && K.profiles.normalize(JSON.parse(JSON.stringify(dm))).cardioSugg === dm.cardioSugg, 'non merci : gardé');
const ba = P.basis(mk({}));
ok(P.basis(sd) === ba || P.basis(sd) === P.basis(Object.assign(mk({ nutri: { set: true, goal: 'perte' } }))), 'programme de muscu inchangé');

// 5. Séances cardio perso : nettoyage, déroulé, calories, sauvegarde.
const t = C.normOne({ name: '  Fractionné vélo  ', act: 'velo', blocks: [{ k: 'warm', min: 5 }, { k: 'int', n: 8, on: 30, off: 90 }, { k: 'cool', min: 5 }, { k: 'zz' }] });
ok(t.name === 'Fractionné vélo' && t.blocks.length === 3, 'nom nettoyé, bloc inconnu écarté');
const ph = C.phases(t);
ok(ph.filter((x) => x.k === 'fast').length === 8 && ph.filter((x) => x.k === 'slow').length === 8, '8 vite + 8 lent');
ok(C.total(t) === 300 + 8 * 120 + 300, 'durée 26 min');
ok(C.fastSec(t) === 240, '4 min vite');
ok(C.intOf(t) === 'fraction' && C.intOf(C.fromModel('z2')) === 'z2', 'intensité notée');
const kc = C.kcal(mk({}), t);
ok(kc > K.perso.kcal(mk({}), 'velo', 'z2', 26) && kc < K.perso.kcal(mk({}), 'velo', 'fraction', 26), 'calories entre tranquille et fractionné');
const lim = C.normBlock({ k: 'int', n: 99, on: 2, off: 9999 });
ok(lim.n === 8 && lim.on === 30 && lim.off === 90, 'valeurs hors limites → par défaut');
const sv = mk({});
const x1 = C.save(sv, t);
C.save(sv, Object.assign({}, x1, { name: 'Renommée' }));
ok(C.mine(sv).length === 1 && C.mine(sv)[0].name === 'Renommée', 'enregistrer puis modifier : 1 seule séance');
const svb = K.profiles.normalize(JSON.parse(JSON.stringify(sv)));
ok(svb.cardioMine.length === 1 && svb.cardioMine[0].blocks.length === 3, 'séances cardio gardées après rechargement');
C.remove(sv, x1.id);
ok(!C.mine(sv).length, 'supprimer');
const oldP = K.profiles.normalize({ name: 'Ancien', cardioLog: [{ date: '2026-10-01', min: 30 }] });
ok(Array.isArray(oldP.cardioMine) && !oldP.cardioMine.length && oldP.cardioSugg === null && oldP.cardioLog.length === 1, 'ancien profil : rien de perdu, champs vides');
const ln = K.perso.normalizeLog([{ date: '2026-12-01', min: 26, act: 'velo', int: 'fraction', name: 'Fractionné vélo' }]);
ok(ln[0].name === 'Fractionné vélo', 'nom de la séance guidée gardé dans le journal');

// 6. Source : branchements, chrono, version.
const ui = src('js/cardio_ui.js');
ok(/wakeLock/.test(ui) && /_beep\(\)/.test(ui) && /kinetiks_cardioLive_/.test(ui), 'chrono : écran allumé, bips, reprise');
ok(/classList\.toggle\('fast'/.test(ui) && /cgArc/.test(ui) && /cgSegs/.test(ui), 'G3 : fond orange, anneau par phase, barre des blocs');
ok(/recordsCard/.test(src('js/tabs/stats.js')) && /suggestCard/.test(src('js/tabs/today.js')) && /trainCard/.test(src('js/tabs/programme.js')), 'cartes branchées');
ok(/L\.sk = \(L\.sk \|\| \[\]\)\.concat/.test(ui) && /el - this\._skipped\(\)/.test(ui), 'temps sauté hors durée et kcal');
ok(/cardioplan\.js/.test(src('index.html')) && /cardio_ui\.js/.test(src('index.html')) && /cardioplan\.js/.test(src('sw.js')), 'fichiers chargés et en cache');
ok(/kinetiks-v0\.29\.0/.test(src('sw.js')) && /version 0\.29\.0/.test(src('js/tabs/profil.js')), 'version 0.29.0');

console.log(fails ? fails + ' échec(s)' : 'v0.29 : tout est bon');
process.exit(fails ? 1 : 0);
