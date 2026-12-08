// v0.28 : cardio planifié (activités, intensité, calories, jours de cardio). Lancer : node tests/v028_test.js
const fs = require('fs');
const path = require('path');
const load = require('./load');
const K = load(['js/storage.js', 'js/ui.js', 'js/profiles.js', 'js/gym_tools.js', 'js/data/exercises.js', 'js/engine/program.js', 'js/engine/sessions.js', 'js/engine/deload.js', 'js/tabs/stats.js', 'js/body.js', 'js/data/ciqual.js', 'js/engine/nutrition.js', 'js/engine/foods.js', 'js/food.js', 'js/health.js', 'js/engine/perso.js']);
K.db = K.db || {}; K.db.save = () => {};
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };
const src = (f) => fs.readFileSync(path.join(__dirname, '..', 'app', f), 'utf8');
const X = K.perso, P = K.program;
const mk = (o) => { const p = K.profiles.normalize(Object.assign({ name: 'T', style: 'hypertrophie', level: 'intermediaire', freq: 4, equip: 'salle_complete', weight: 80, height: 180, age: 35, sex: 'H' }, o)); p.program = P.generate(p); return p; };

// 1. Réglages : nouveaux champs nettoyés, anciens profils inchangés.
const d0 = P.normalizePrefs({ cardio: '2' });
ok(d0.cardio === '2' && d0.cardioDays.length === 0 && d0.cardioAct === null && d0.cardioMin === 30, 'ancien réglage : valeurs par défaut');
const d1 = P.normalizePrefs({ cardio: '3', cardioDays: [1, 1, 8, 'x', 6, 3], cardioAct: 'escalier', cardioMin: 45 });
ok(d1.cardio === '3' && d1.cardioDays.join() === '1,3,6' && d1.cardioAct === 'escalier' && d1.cardioMin === 45, 'jours, activité, durée gardés');
const d2 = P.normalizePrefs({ cardioAct: 'parapente', cardioMin: 500 });
ok(d2.cardioAct === null && d2.cardioMin === 30, 'valeurs inconnues écartées');
const a = mk({}), b = mk({ prefs: { cardio: '2', cardioDays: [1, 3], cardioAct: 'velo' } });
ok(P.basis(a) === P.basis(b), 'jours de cardio : programme de muscu inchangé');

// 2. Activités : escalier et tapis incliné distincts de la marche (demande de Jérémy).
ok(X.CARDIO_ACTS.escalier && X.CARDIO_ACTS.tapis && X.CARDIO_ACTS.marche, 'escalier, tapis incliné, marche');
ok(X.kcal(a, 'escalier', 'z2', 30) > X.kcal(a, 'marche', 'z2', 30) * 1.7, 'escalier ≈ 2× la marche à plat');
ok(X.kcal(a, 'velo', 'z2', 30) === 160, 'vélo tranquille 30 min, 80 kg : (5-1)×80×0,5 = 160 kcal nettes');
ok(X.kcal(a, 'course', 'soutenu', 30) > X.kcal(a, 'course', 'z2', 30), 'plus intense = plus de calories');
ok(X.kcal(a, 'inconnu', 'zz', 30) === X.kcal(a, 'autre', 'z2', 30), 'activité inconnue = autre, tranquille');
ok(X.kcal(a, 'velo', 'z2', 30) % 10 === 0, 'arrondi à 10 kcal');

// 3. Journal : nouveaux champs gardés, anciennes entrées intactes.
const c = mk({ prefs: { cardio: '2' } });
c.cardioLog = [{ date: '2026-12-01', min: 30 }];
X.logCardio(c, { act: 'escalier', int: 'soutenu', min: 20, km: '2,5' }, '2026-12-02');
X.logCardio(c, 25, '2026-12-03'); // ancien appel
const back = K.profiles.normalize(JSON.parse(JSON.stringify(c)));
ok(back.cardioLog.length === 3, 'journal : 3 séances');
ok(back.cardioLog[0].min === 30 && !back.cardioLog[0].act && !back.cardioLog[0].int, 'ancienne entrée intacte (rien d\'inventé)');
ok(back.cardioLog[1].act === 'escalier' && back.cardioLog[1].int === 'soutenu' && back.cardioLog[1].km === 2.5, 'activité, intensité, distance gardées');
ok(X.label(back.cardioLog[0]) === 'Cardio' && X.label(back.cardioLog[1]) === 'Escalier', 'libellés');
const bad = X.normalizeLog([{ date: '2026-12-01', min: 30, act: 'zz', int: 'yy', km: -3 }]);
ok(!bad[0].act && !bad[0].int && bad[0].km == null, 'champs invalides écartés');

// 4. Calories du jour : cardio noté ajouté à l'objectif de ce jour seulement.
const n = mk({ prefs: { cardio: '2' } });
n.cardioLog = [];
const day = '2026-12-02', other = '2026-12-04';
const t0 = K.nutrition.targets(n, day), o0 = K.nutrition.targets(n, other);
X.logCardio(n, { act: 'velo', int: 'z2', min: 30 }, day);
const t1 = K.nutrition.targets(n, day), o1 = K.nutrition.targets(n, other);
ok(t1.cardio === 160 && t1.kcal - t0.kcal === 160, 'objectif du jour + 160 kcal');
ok(o1.kcal === o0.kcal && !o1.cardio, 'autres jours inchangés');
ok(t1.carbs > t0.carbs && t1.protein === t0.protein, 'surtout des glucides en plus');
ok(K.nutrition.targets(n).cardio === 0, 'sans date : rien d\'ajouté');

// 5. Jours de cardio, objectif de la semaine, veille des jambes.
const w = mk({ prefs: { cardio: '1', cardioDays: [1, 4] } });
ok(X.goal(w) === 2, 'objectif = nombre de jours fixes');
ok(X.goal(mk({ prefs: { cardio: '3' } })) === 3, 'sans jour fixe : nombre choisi');
ok(X.goal(mk({ prefs: { cardio: 'fin', cardioDays: [1] } })) === 0 && !X.isCardioDay(mk({ prefs: { cardio: 'fin', cardioDays: [1] } }), 1), 'fin de séance : pas de jour de cardio');
ok(X.isCardioDay(w, 1) && !X.isCardioDay(w, 2), 'jour de cardio reconnu');
const legs = w.program.days.filter((dd) => X.legsDay(w, dd.weekday)).map((dd) => dd.weekday);
ok(legs.length >= 1, 'au moins un jour de jambes reconnu');
ok(X.beforeLegs(w, [(legs[0] + 6) % 7]).length === 1, 'veille des jambes signalée');
ok(X.plannedAct(mk({ equip: 'poids_corps' })) === 'marche' && X.plannedAct(w) === 'velo', 'activité par défaut selon le matériel');

// 6. Écrans (source).
const ui = src('js/perso_ui.js'), td = src('js/tabs/today.js'), nu = src('js/tabs/nutrition.js'), sw = src('sw.js'), ic = src('js/data/icons.js');
ok(/todayTop\(p\)/.test(ui) && /C\\'est fait/.test(ui) && /Pas aujourd\\'hui/.test(ui), 'carte « jour de cardio »');
ok(/K\.persoUi\.todayTop\(p\)/.test(td) && /wd-cardio/.test(td), 'accueil : carte et cœurs dans Ma semaine');
ok(/Noter du cardio/.test(ui) && /cd_km/.test(ui) && /saveLog\(\)/.test(ui), 'fenêtre Noter du cardio');
ok(/np-cardio/.test(nu), 'Nutrition : pastille cardio');
ok(/toggleCardioDay/.test(ui) && /beforeLegs/.test(ui), 'profil : jours de cardio et alerte veille des jambes');
ok(['bike', 'sailboat', 'waves', 'mountain', 'stairs-arrow-up-right'].every((n) => ic.includes('"' + n + '"')), 'icônes des activités');
ok(/kinetiks-v0\.(2[89]|[3-9]\d)\.\d+/.test(sw) && /version 0\.(2[89]|[3-9]\d)\.\d+/.test(src('js/tabs/profil.js')), 'version 0.28.0 ou plus');

console.log(fails ? fails + ' échec(s)' : 'v0.28 : tout est OK');
process.exit(fails ? 1 : 0);
