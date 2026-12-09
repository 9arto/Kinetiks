// Vérifie v0.18 : durée plafonnée par le temps choisi (échauffement et cardio compris), échauffement de début de séance.
const fs = require('fs'), path = require('path');
const load = require('./load');
const K = load(['js/storage.js', 'js/ui.js', 'js/profiles.js', 'js/gym_tools.js', 'js/data/exercises.js', 'js/engine/program.js', 'js/engine/sessions.js', 'js/engine/learn.js', 'js/engine/perso.js', 'js/recovery.js', 'js/warmup.js']);
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };
K.db.load();

// 1. Temps disponible : la séance raccourcie ne dépasse jamais le temps choisi dès 45 min.
let worst = {}, n = 0;
for (const style of ['force', 'hypertrophie', 'mixte', 'endurance', 'remise_forme']) for (const level of ['debutant', 'intermediaire', 'avance']) for (const freq of [2, 3, 4, 5, 6]) {
  const p = K.profiles.create({ name: 'x', sex: 'H', age: 30, height: 180, weight: 80, level, freq, style, equip: 'salle_complete' });
  let prog; try { prog = K.program.generate(p); } catch (e) { continue; }
  for (const min of [30, 45, 60, 75, 90]) for (const cardio of [0, 10]) prog.days.forEach((day) => {
    const s = { items: day.exercises.map((it) => ({ exId: it.exId, name: it.exId, role: it.role, unit: it.unit, sets: it.sets, min: it.min, max: it.max, rest: it.rest, rir: it.rir, log: new Array(it.sets).fill(0).map(() => ({ kg: 0, reps: 0, done: false })) })) };
    if (cardio) s.cardio = { min: cardio };
    K.sessions.fit(s, min, false, 1);
    const after = K.program.duration(s, true) + (s.cardio ? s.cardio.min : 0);
    n++;
    if (after > min + Math.max(3, Math.round(min * 0.1))) { const k = min + ''; worst[k] = Math.max(worst[k] || 0, after); }
    ok(s.items.length >= 2 && s.items.every((it) => it.log.length === it.sets && it.sets >= 2), 'au moins 2 exercices de 2 séries, journal cohérent');
    ok(s.items.every((it) => it.rest >= ((it.role === 'M' || it.role === 'power') ? Math.min(90, day.exercises.find((x) => x.exId === it.exId).rest) : Math.min(60, day.exercises.find((x) => x.exId === it.exId).rest))), 'repos jamais sous 90 s / 60 s');
  });
}
ok(!Object.keys(worst).length, 'temps respecté (marge de 10 %, au moins 3 min) de 30 à 90 min : ' + JSON.stringify(worst));
// Marge : une séance qui dépasse de 2 min garde tous ses exercices.
const mk = (n, rest) => ({ items: new Array(n).fill(0).map((x, i) => ({ exId: 'e' + i, name: 'E' + i, role: i < 2 ? 'M' : 'A', sets: 3, rest, log: [{}, {}, {}] })) });
const s62 = mk(5, 90); const full = K.program.duration(s62, true);
K.sessions.fit(s62, full - 2, false, 1);
ok(s62.items.length === 5, '2 min de trop : aucun exercice retiré (' + full + ' min pour ' + (full - 2) + ')');
const s80 = mk(10, 180); K.sessions.fit(s80, 30, true, 1);
ok(s80.items.length < 10 && K.program.duration(s80, true) <= 33, 'beaucoup trop long : exercices retirés jusqu\'à la marge');
console.log('  ' + n + ' séances simulées, dépassements : ' + JSON.stringify(worst));

// 2. Échauffement : liste selon les muscles, dessins présents, durée courte.
const P = K.profiles.create({ name: 'W', sex: 'F', age: 30, height: 165, weight: 60, level: 'intermediaire', freq: 4, style: 'hypertrophie', equip: 'salle_complete' });
const pg = K.program.generate(P);
pg.days.forEach((day) => {
  const w = K.warmup.list(day);
  ok(w.moves[0].id === 'cardio' && w.moves.length === 6 && w.moves[5].id === 'ramp', 'cardio + 4 mouvements + séries montantes (' + day.name + ')');
  w.moves.filter((m) => m.wg).forEach((m) => [1, 3].forEach((i) => ok(fs.existsSync(path.join(__dirname, '..', 'app', 'img', 'wg', m.wg + '-' + i + '.svg')), 'dessin ' + m.wg + '-' + i)));
  const mn = K.warmup.minutes(day);
  ok(mn >= 4 && mn <= 7, 'échauffement guidé de 4 à 7 min (+ séries montantes) : ' + mn);
});
ok(K.warmup.list({ exercises: [{ exId: 'squat_barre' }, { exId: 'presse_cuisses' }] }).kind === 'bas', 'séance jambes → échauffement bas du corps');
ok(K.warmup.list({ items: [{ exId: 'squat_barre', name: 'Squat' }] }).moves.length === 6, 'marche aussi avec une séance en cours (items)');
ok(K.warmup.dose({ reps: 6, side: true }) === '6 par côté' && K.warmup.dose({ s: 120 }) === '2 min', 'dosages lisibles');
// Réglage gardé, valeur inconnue → auto.
ok(K.program.normalizePrefs({ warm: 'off' }).warm === 'off' && K.program.normalizePrefs({ warm: 'x' }).warm === 'auto' && K.program.normalizePrefs({}).warm === 'auto', 'réglage échauffement');
const before = K.program.basis(P); P.prefs = K.program.normalizePrefs({ warm: 'off' });
ok(K.program.basis(P) === before, 'changer l\'échauffement ne demande pas de refaire le programme');

// 3. v0.18.1 : coach IA et GymFit mis de côté : clés effacées, le reste des données gardé.
const K2 = load(['js/features.js', 'js/storage.js', 'js/ui.js', 'js/profiles.js', 'js/gym_tools.js', 'js/data/exercises.js', 'js/engine/program.js', 'js/engine/sessions.js']);
K2.SafeStorage.setItem('kinetiks_gymfit_key', 'abc');
const K3 = load(['js/features.js', 'js/storage.js', 'js/ui.js', 'js/profiles.js', 'js/api/gymfit.js', 'js/api/gemini.js']);
ok(K2.FEATURES.coachIA === false && K2.FEATURES.gymfit === false, 'coach IA et GymFit désactivés');
ok(!K3.gymfit.enabled() && !K3.gemini.enabled(), 'aucun appel possible');
const old = { name: 'Ancien', sex: 'H', age: 30, height: 180, weight: 80, level: 'debutant', freq: 3, style: 'hypertrophie', equip: 'salle_complete', geminiKey: 'AIzaSECRET', coachLog: [{ role: 'user', text: 'salut', at: 1 }], sessions: [] };
const nk = K2.profiles.normalize(JSON.parse(JSON.stringify(old)));
ok(nk.geminiKey === '' && nk.name === 'Ancien' && Array.isArray(nk.coachLog) && nk.coachLog.length === 1, 'clé Gemini effacée, historique et profil gardés : ' + JSON.stringify(nk.coachLog));

const K4 = load(['js/features.js', 'js/storage.js', 'js/ui.js', 'js/profiles.js']);
K4.SafeStorage.setItem(K4.STORAGE_KEY, JSON.stringify({ profiles: { a: Object.assign({ id: 'a' }, old) }, activeProfileId: 'a' }));
K4.db.load();
const rawAfter = K4.SafeStorage.getItem(K4.STORAGE_KEY);
ok(!/AIzaSECRET/.test(rawAfter) && /Ancien/.test(rawAfter) && /salut/.test(rawAfter), 'clé effacée de la mémoire du téléphone, données gardées');

// 4. v0.18.2 : faire la séance d'un autre jour → la semaine est réorganisée, données gardées.
const KM = load(['js/storage.js', 'js/ui.js', 'js/profiles.js', 'js/gym_tools.js', 'js/data/exercises.js', 'js/engine/program.js', 'js/engine/sessions.js', 'js/engine/tweaks.js']);
KM.db.load();
const mkP = () => { const q = KM.profiles.create({ name: 'M', sex: 'H', age: 30, height: 180, weight: 80, level: 'intermediaire', freq: 3, style: 'hypertrophie', equip: 'salle_complete' }); q.program = KM.program.generate(q); q.sessions = []; return q; };
const wdOf = (q, id) => KM.tweaks.effective(q).days.find((d) => d.id === id).weekday;
let M = mkP();
const ds = M.program.days.filter((d) => d.exercises.length).sort((a, b) => a.weekday - b.weekday);
const [d0, d1, d2] = ds;
// Séance du 2e jour faite le jour du 1er : échange simple.
let r = KM.tweaks.moveToday(M, d1.id, d0.weekday);
ok(r && wdOf(M, d1.id) === d0.weekday && wdOf(M, d0.id) === d1.weekday, 'échange : la séance prévue aujourd\'hui prend la place de l\'autre');
ok(M.program.days.find((d) => d.id === d1.id).weekday === d1.weekday, 'le programme de base n\'est pas modifié');
ok(KM.tweaks.effective(M).days.find((d) => d.id === d1.id).movedFrom === d1.weekday, 'séance marquée « déplacée »');
// Revenir en arrière en refaisant l'inverse : plus rien n'est « déplacé ».
{ const Q = mkP(); KM.tweaks.moveToday(Q, d1.id, d0.weekday); KM.tweaks.moveToday(Q, d0.id, d0.weekday); ok(Q.weekMove === null && KM.tweaks.moves(Q) === null, 'semaine revenue au programme : plus de déplacement enregistré'); }
// Un jour de repos : la séance vient sans en déplacer d'autre.
M = mkP();
const rest = [0, 1, 2, 3, 4, 5, 6].find((w) => !M.program.days.some((d) => d.weekday === w && d.exercises.length) && w < d2.weekday);
if (rest != null) { r = KM.tweaks.moveToday(M, d2.id, rest); ok(r && !r.displaced && wdOf(M, d2.id) === rest, 'jour de repos : rien d\'autre ne bouge'); }
// Séance en retard (jour passé) faite plus tard : celle du jour va au prochain jour libre.
M = mkP();
r = KM.tweaks.moveToday(M, d0.id, d1.weekday);
const busy = new Set(KM.tweaks.effective(M).days.filter((d) => d.exercises.length).map((d) => d.weekday));
ok(r && r.displaced && r.displaced.id === d1.id && (r.to > d1.weekday || r.to === d0.weekday), 'séance du jour reportée plus tard : ' + JSON.stringify(r && { to: r.to }));
ok(busy.size === ds.length, 'jamais deux séances le même jour');
// Déjà faite aujourd'hui : elle reste.
M = mkP(); M.sessions.push({ date: KM.ui.today(), dayId: d0.id, items: [] });
r = KM.tweaks.moveToday(M, d1.id, d0.weekday);
ok(r && !r.displaced && wdOf(M, d0.id) === d0.weekday, 'séance déjà faite : pas déplacée');
// Annuler, semaine suivante, sauvegarde.
KM.tweaks.clearMoves(M); ok(wdOf(M, d1.id) === d1.weekday, 'annuler remet la semaine prévue');
M.weekMove = { monday: '2020-01-06', set: { [d1.id]: 0 } }; ok(wdOf(M, d1.id) === d1.weekday, 'la semaine d\'après, tout revient au programme normal');
const nm = KM.profiles.normalize(JSON.parse(JSON.stringify(Object.assign({}, M, { weekMove: { monday: KM.tweaks.monday(), set: { [d1.id]: 2, bad: 9, 'x y': 1 } } }))));
ok(nm.weekMove && nm.weekMove.set[d1.id] === 2 && !('bad' in nm.weekMove.set) && Object.keys(nm.weekMove.set).length === 1, 'déplacements gardés et vérifiés à l\'enregistrement');
ok(KM.profiles.normalize({ name: 'a', weekMove: 'n' }).weekMove === null, 'ancienne donnée sans déplacement : rien');

// 5. v0.18.3 : repas enregistrés (petit-déj habituel en 1 toucher).
const KF = load(['js/storage.js', 'js/ui.js', 'js/profiles.js', 'js/gym_tools.js', 'js/data/exercises.js', 'js/engine/program.js', 'js/engine/sessions.js', 'js/data/ciqual.js', 'js/engine/nutrition.js', 'js/engine/foods.js', 'js/food.js', 'js/mydishes.js']);
KF.db.load();
const FP = KF.profiles.create({ name: 'F', sex: 'H', age: 30, height: 180, weight: 80, level: 'debutant', freq: 3, style: 'hypertrophie', equip: 'salle_complete' });
KF.db.data.profiles[FP.id] = FP; KF.db.data.activeProfileId = FP.id;
KF.icon = () => ''; KF.ui.openSheet = () => {}; KF.ui.closeSheet = () => {}; KF.ui.toast = () => {}; KF.ui.haptic = () => {}; KF.app = { render() {} };
const today = KF.ui.today();
KF.food.add(FP, { name: 'Flocons d\'avoine', per: { kcal: 370, prot: 13, carb: 60, fat: 7 } }, 80, today, 0);
KF.food.add(FP, { name: 'Whey', per: { kcal: 380, prot: 78, carb: 6, fat: 5 } }, 30, today, 0);
KF.food.add(FP, { name: 'Beurre de cacahuète', per: { kcal: 600, prot: 25, carb: 15, fat: 50 } }, 20, today, 0);
KF.food.add(FP, { name: 'Poulet', per: { kcal: 120, prot: 23, carb: 0, fat: 2 } }, 150, today, 1);
KF.food._saveMeal = null; KF.food.openSaveMeal(0);
ok(KF.food._saveMeal && KF.food._saveMeal.list.length === 3, 'seuls les aliments du petit-déjeuner sont pris');
KF.food.saveMeal('Petit-déj <b>habituel</b>');
const sm = KF.food.savedMeals(FP);
ok(sm.length === 1 && sm[0].meal === 0 && sm[0].items.length === 3 && sm[0].items[1].g === 30, 'repas enregistré avec les quantités : ' + JSON.stringify(sm[0] && sm[0].items.map((x) => x.g)));
ok(!/[<>]/.test(sm[0].name), 'nom nettoyé');
const before0 = KF.food.entries(FP, today).length;
KF.food.addSaved(sm[0].id);
const after = KF.food.entries(FP, today);
ok(after.length === before0 + 3 && after.slice(-3).every((e) => e.meal === 0), 'ajouté en 1 toucher dans le petit-déjeuner');
ok(Math.round(after.slice(-3).reduce((a, e) => a + e.kcal, 0)) === Math.round(370 * 0.8 + 380 * 0.3 + 600 * 0.2), 'mêmes calories');
KF.food.undo(); ok(KF.food.entries(FP, today).length === before0, 'annulable');
// Enregistrement : gardé, vérifié, anciennes données sans repas intactes.
const nf = KF.food.normalize(JSON.parse(JSON.stringify(FP.food)));
ok(nf.meals && nf.meals.length === 1 && nf.meals[0].items[0].prod.per.kcal === 370, 'repas enregistrés gardés à l\'enregistrement');
const oldF = { days: { [today]: [{ name: 'Pain', g: 50, kcal: 130, prot: 4, carb: 25, fat: 1, meal: 0 }] }, recent: [], fav: [] };
const no = KF.food.normalize(oldF);
ok(!no.meals && no.days[today].length === 1, 'ancienne sauvegarde sans repas enregistrés : inchangée');
const bad = KF.food.normalize({ meals: [{ name: 'x', items: [{ prod: { name: 'a', per: { kcal: 99999 } }, g: -5 }] }, { name: 'vide', items: [] }, 'n'] });
ok(bad.meals.length === 1 && bad.meals[0].items[0].prod.per.kcal === 0 && bad.meals[0].items[0].g === 100, 'valeurs aberrantes corrigées, repas vides ignorés');
KF.food.removeSaved(sm[0].id);
ok(!KF.food.savedMeals(FP).length && KF.food.entries(FP, today).length === before0, 'repas enregistré retiré, journal inchangé');

// 6. v0.18.5 : « Complète ton profil » (une étape à la fois, jamais bloquant).
const KS = load(['js/storage.js', 'js/ui.js', 'js/gym_tools.js', 'js/data/exercises.js', 'js/engine/program.js', 'js/engine/perso.js', 'js/engine/nutrition.js', 'js/setup.js', 'js/profiles.js']);
KS.db.load();
const SP = KS.profiles.create({ name: 'S', sex: 'H', age: 30, height: 180, weight: 80, level: 'debutant', freq: 3, style: 'hypertrophie', equip: 'salle_complete' });
KS.db.data.profiles[SP.id] = SP; KS.db.data.activeProfileId = SP.id;
KS.icon = () => ''; KS.app = { render() {} }; KS.ui.toast = () => {};
let st = KS.setup.state(SP);
ok(st.total === 7 && st.left.length === 7 && st.left[0].key === 'prefs', 'nouveau profil : 7 étapes, préférences en premier');
ok(KS.setup.visible(SP) && /Complète ton profil/.test(KS.setup.card(SP)) && /0 sur 7/.test(KS.setup.card(SP)), 'carte affichée');
KS.setup.skip('prefs'); st = KS.setup.state(SP);
ok(st.done === 1 && st.left[0].key === 'nutri', 'passer une étape → la suivante');
SP.goals = [{ id: 'g_1', kind: 'weight', target: 75 }];
ok(KS.setup.state(SP).done === 2, 'étape faite ailleurs (objectif créé) comptée');
KS.setup.later(); ok(!KS.setup.visible(SP) && KS.setup.card(SP) === '', 'masquée 7 jours');
ok(KS.setup.visible(SP, KS.nutrition.addDays(KS.ui.today(), 8)), 'revient après 7 jours');
SP.setup.hideUntil = null; KS.setup.STEPS.forEach((x) => KS.setup.skip(x.key));
ok(!KS.setup.visible(SP), 'tout fait : la carte disparaît');
const ns = KS.profiles.normalize(JSON.parse(JSON.stringify(SP)));
ok(Object.keys(ns.setup.done).length === KS.setup.STEPS.length && ns.setup.hideUntil === null, 'avancement gardé à l\'enregistrement');
const legacy = KS.profiles.normalize({ name: 'Ancien', sex: 'H', age: 30, height: 180, weight: 80, level: 'debutant', freq: 3, style: 'hypertrophie', equip: 'salle_complete', sessions: [] });
ok(legacy.name === 'Ancien' && legacy.setup && !Object.keys(legacy.setup.done).length, 'profil existant sans guide : guide proposé, profil intact');
ok(!KS.setup.visible(Object.assign({}, legacy, { isDemo: true })), 'pas de guide en démo');
ok(Object.keys(KS.setup.normalize({ done: { prefs: 1, pirate: 1 }, hideUntil: '<x>' }).done).join() === 'prefs', 'valeurs inconnues ignorées');

// 7. v0.18.7 : record battu pendant la séance (bandeau) et chiffres animés.
const KR = load(['js/storage.js', 'js/ui.js', 'js/profiles.js', 'js/gym_tools.js', 'js/data/exercises.js', 'js/engine/program.js', 'js/engine/sessions.js', 'js/motion.js', 'js/tabs/seance.js']);
const RP = { sessions: [{ id: 's1', date: '2026-12-01', items: [{ exId: 'dc', name: 'Développé couché', log: [{ kg: 80, reps: 5, done: true }] }] }] };
const RS = { items: [{ exId: 'dc', name: 'Développé couché', log: [{ kg: 80, reps: 5, done: true }, { kg: 82.5, reps: 5, done: true }, { kg: 82.5, reps: 5, done: false }] }, { exId: 'neuf', name: 'Nouveau', log: [{ kg: 40, reps: 8, done: true }] }] };
const LR = (it, l) => KR.tabs.seance.liveRecord(RP, RS, it, l);
ok(!LR(RS.items[0], RS.items[0].log[0]), 'même charge qu\'avant : pas de record');
const r1 = LR(RS.items[0], RS.items[0].log[1]);
ok(r1 && r1.prev === KR.sessions.e1rm(80, 5) && r1.e1rm === KR.sessions.e1rm(82.5, 5), 'charge plus lourde : record (avant / après)');
RS.items[0].log[2].done = true;
ok(!LR(RS.items[0], RS.items[0].log[2]), 'même record une 2e fois dans la séance : pas de 2e bandeau');
ok(!LR(RS.items[1], RS.items[1].log[0]), '1re fois sur un exercice : pas de record');
ok(!KR.tabs.seance.liveRecord(RP, RS, { exId: 'dc', unit: 's', log: [] }, { kg: 200, reps: 5 }), 'exercice en secondes ignoré');
ok(KR.motion.fmt(82.46, 1, ' kg') === '82,5 kg' && KR.motion.fmt(12.6, 0, ' g') === '13 g', 'format des chiffres animés');
ok(/data-count="a\|b" data-v="3" data-dec="1" data-suf=" g"/.test(KR.motion.attrs('a|b', 3, 1, ' g')), 'attributs des chiffres animés');

// 8. v0.18.8 : vue des chiffres du jour gardée (classique / détaillée), profils existants intacts.
const base8 = { name: 'R', sex: 'H', age: 30, height: 180, weight: 80, level: 'debutant', freq: 3, style: 'hypertrophie', equip: 'salle_complete', sessions: [] };
ok(KR.profiles.normalize(Object.assign({ ringView: 'classic' }, base8)).ringView === 'classic', 'vue classique gardée');
ok(KR.profiles.normalize(Object.assign({ ringView: '<x>' }, base8)).ringView === null && KR.profiles.normalize(base8).ringView === null, 'valeur inconnue ou absente = vue détaillée');

console.log(fails ? fails + ' échec(s)' : 'v0.18 : tout est OK');
process.exit(fails ? 1 : 0);
