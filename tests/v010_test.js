// v0.10 : mobilité, sommeil, cardio, partage de programme, défis. Lancer : node tests/v010_test.js
const K = require('./load.js')(['js/storage.js', 'js/ui.js', 'js/profiles.js', 'js/data/exercises.js', 'js/data/ciqual.js', 'js/engine/foods.js', 'js/data/exercise_images.js', 'js/data/icons.js',
  'js/engine/program.js', 'js/engine/nutrition.js', 'js/engine/sessions.js', 'js/health.js', 'js/recovery.js', 'js/share.js', 'js/club/challenges.js']);
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };
const monday = (d) => { const x = new Date(d + 'T12:00:00Z'); const wd = (x.getUTCDay() + 6) % 7; return K.nutrition.addDays(d, -wd); };
K.tabs = { scanstats: { monday } };

// Icônes
ok(K.icon('dumbbell').startsWith('<svg class="ico"') && K.icon('inconnue') === '', 'K.icon');
ok(Object.keys(K.ICONS).length >= 60, 'icônes chargées : ' + Object.keys(K.ICONS).length);

// 1. Mobilité
Object.keys(K.mobility.ROUTINES).forEach((k) => {
  const st = K.mobility.steps(k);
  const r = K.mobility.ROUTINES[k];
  ok(st.length === r.moves.length + r.moves.filter((m) => m.side).length, 'côtés dédoublés ' + k);
  const min = K.mobility.minutes(k);
  ok(min >= 4 && min <= 10, 'durée ' + k + ' = ' + min + ' min');
  r.moves.forEach((m) => ok(!m.ex || K.exImages.has(m.ex), 'photo existante ' + m.ex));
});
const day = (ids) => ({ exercises: ids.map((exId) => ({ exId })) });
ok(K.mobility.forDay(day(['squat_barre', 'sdt_roumain', 'presse'])) === 'bas', 'jambes → bas');
ok(K.mobility.forDay(day(['dc_barre', 'rowing_barre', 'shoulder_press'])) === 'haut', 'haut → haut');
ok(K.mobility.forDay(day(['squat_barre', 'dc_barre'])) === 'complet', 'mixte → complet');

// 2. Sommeil
const today = K.ui.today();
const p = K.profiles.normalize({ name: 'S', age: 40, sex: 'M', height: 180, weight: 80 });
p.health = K.health.normalize(null); p.health.series.sleep = {};
const night = (i, h) => { p.health.series.sleep[K.nutrition.addDays(today, -i)] = h; };
night(0, 6.2); night(1, 5.8); night(2, 6.5); night(3, 7.5);
let st = K.sleep.shortStreak(p);
ok(st && st.n === 3 && Math.abs(st.avg - 6.17) < 0.02, 'série de 3 nuits courtes ' + JSON.stringify(st));
ok(K.sleep.advice(p), 'conseil affiché');
p.sleepTipSeen = today; ok(!K.sleep.advice(p), 'conseil masqué après « Compris »'); p.sleepTipSeen = null;
night(1, 7.2); ok(!K.sleep.advice(p), 'pas de conseil si une nuit correcte casse la série');
delete p.health.series.sleep[today]; night(1, 6); night(2, 6); night(3, 6.9);
ok(K.sleep.shortStreak(p).n === 3, 'série se terminant hier comptée');

// 3. Cardio
ok(K.cardio.hrMax(p) === 180, 'Tanaka 40 ans = 180');
let z = K.cardio.zones(p);
ok(z.rhr === null && z.list[1].from === 108 && z.list[1].to === 126, 'zone 2 sans FC repos ' + JSON.stringify(z.list[1]));
p.health.series.rhr = {};
for (let i = 1; i <= 10; i++) p.health.series.rhr[K.nutrition.addDays(today, -i)] = 60;
z = K.cardio.zones(p);
ok(z.rhr === 60 && z.list[1].from === 132 && z.list[1].to === 144, 'zone 2 Karvonen ' + JSON.stringify(z.list[1]));
p.health.series.steps = {}; [8000, 6000, 9000].forEach((v, i) => { p.health.series.steps[K.nutrition.addDays(today, -i)] = v; });
const sp = K.cardio.steps(p);
ok(sp.avg === 7667 && sp.hit === 2, 'pas moyens ' + JSON.stringify(sp));
ok(K.cardio.card(p).includes('Z5') && K.cardio.todayLine(p).includes('7'), 'cartes cardio');

// 4. Partage de programme
const P = K.profiles.normalize({ name: 'Léa', style: 'hypertrophie', level: 'intermediaire', freq: 4, equip: 'salle_complete' });
P.program = K.program.generate(P);
let code = null;
try { code = K.progShare.encode(P); } catch (e) { console.log('(encode hors navigateur : ' + e.message + ')'); }
if (code) {
  ok(/^[A-Za-z0-9_-]+$/.test(code) && code.length < 4000, 'lien compact (' + code.length + ' car.)');
  const back = K.progShare.decode(code);
  ok(back && back.from === 'Léa' && back.days.length === P.program.days.length, 'programme relu');
  ok(back.days.every((d, i) => d.exercises.length === P.program.days[i].exercises.length && d.exercises.every((e, j) => e.exId === P.program.days[i].exercises[j].exId && e.sets === P.program.days[i].exercises[j].sets)), 'exercices identiques');
  const evil = btoa(unescape(encodeURIComponent(JSON.stringify({ v: 1, n: '<img src=x onerror=alert(1)>', d: [['<b>x</b>', '', 99, [['inconnu', 'M', 3, 8, 12, 90, '2', ''], ['dc_barre', 'Z', 999, -5, 9999, 99999, '<x>', 's']]]] })))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const ev = K.progShare.decode(evil);
  ok(ev && !/[<>]/.test(ev.from + ev.days[0].name + ev.days[0].exercises[0].rir) && ev.days[0].exercises.length === 1 && ev.days[0].weekday === 6
    && ev.days[0].exercises[0].sets === 10 && ev.days[0].exercises[0].rest === 600 && ev.days[0].exercises[0].role === 'S', 'lien piégé nettoyé ' + JSON.stringify(ev));
  ok(K.progShare.decode('nimportequoi') === null && K.progShare.decode('') === null, 'lien invalide refusé');
}

// 5. Défis
const per = K.challenges.period('month', '2026-12-03');
ok(per.start === '2026-12-01' && per.end === '2026-12-31' && per.label === 'en décembre', 'période mois');
const pw = K.challenges.period('week', '2026-12-03');
ok(pw.start === '2026-11-30' && pw.end === '2026-12-06', 'période semaine');
ok(K.challenges.period('month', '2027-02-10').end === '2027-02-28', 'février');
const Q = K.profiles.normalize({ name: 'Q', style: 'force', level: 'avance', freq: 3, equip: 'halteres_banc' });
Q.program = K.program.generate(Q);
K.sessions.demoHistory(Q, 3);
const ch = K.challenges.normalize({ id: 'c1', title: 'test', metric: 'sessions', mode: 'each', target: 4, start: K.nutrition.addDays(today, -21), end: K.nutrition.addDays(today, 5) }); // 3 semaines : le test passait mal le dimanche avec -10
const v = K.challenges.value(Q, ch);
ok(v === Q.sessions.filter((s) => s.date >= ch.start && s.date <= ch.end).length && v > 0, 'valeur séances = ' + v);
const vol = K.challenges.value(Q, Object.assign({}, ch, { metric: 'volume' }));
ok(vol > 1000, 'volume cumulé = ' + vol);
const stn = K.challenges.standings(ch, [{ uid: 'a', pseudo: 'A', challenges: { c1: 5 } }, { uid: 'b', pseudo: 'B', challenges: { c1: 'x' } }, { uid: 'me', pseudo: 'Moi', challenges: { c1: 0 } }], 'me', 2);
ok(stn.rows[0].uid === 'a' && stn.rows[0].done && stn.rows[1].uid === 'me' && stn.rows[1].v === 2 && stn.rows[2].v === 0, 'classement ' + JSON.stringify(stn.rows));
const team = K.challenges.standings(Object.assign({}, ch, { mode: 'team', target: 6 }), [{ uid: 'a', challenges: { c1: 5 } }], 'me', 2);
ok(team.total === 7 && team.teamDone, 'défi collectif');
ok(K.challenges.normalize({ metric: 'volume', target: -1, start: '2026-12-01', end: '2026-12-31' }) === null
  && K.challenges.normalize({ metric: 'pompes', target: 5, start: '2026-12-01', end: '2026-12-31' }) === null
  && K.challenges.normalize({ metric: 'sessions', target: 5, start: '2026-12-31', end: '2026-12-01' }) === null, 'défis invalides refusés');
const list = [ch, Object.assign({}, ch, { id: 'old', end: K.nutrition.addDays(today, -3), start: K.nutrition.addDays(today, -20) }), Object.assign({}, ch, { id: 'vieux', end: K.nutrition.addDays(today, -30), start: K.nutrition.addDays(today, -40) })];
ok(K.challenges.active(list).length === 1 && K.challenges.ended(list).length === 2 && K.challenges.tracked(list).map((c) => c.id).join() === 'c1,old', 'tri des défis');
ok(K.challenges.templates(Q, '2026-12-03')[0].target === 12, 'modèle 12 séances en décembre (3/sem)');

// 6. Nouveaux champs du profil conservés
const R = K.profiles.normalize({ name: 'R', mobilityLog: [{ date: today, key: 'haut' }, { date: 'x', key: 'y' }], sleepTipSeen: today, stepGoal: 8000 });
ok(R.mobilityLog.length === 1 && R.sleepTipSeen === today && R.stepGoal === 8000, 'champs récupération normalisés');
ok(K.profiles.normalize({ name: 'R', stepGoal: 123 }).stepGoal === null, 'objectif de pas invalide ignoré');

// 7. Aliments à l'unité (v0.10.2)
const egg = K.foods.product(22010);
ok(egg.unit === 'œuf' && egg.serving === 50, 'œuf dur à l\'unité ' + JSON.stringify([egg.unit, egg.serving]));
ok(K.foods.count(100, 50, 'œuf') === '2 œufs' && K.foods.count(25, 50, 'œuf') === '½ œuf' && K.foods.count(73, 50, 'œuf') === null, 'comptage œufs');
ok(K.foods.product(13005).unit === 'banane' && K.foods.product(19594).unit === 'pot', 'banane / yaourt');
ok(K.foods.plural('c. à soupe', 2) === 'c. à soupe' && K.foods.plural('quart de baguette', 2) === 'quarts de baguette', 'pluriels');
ok(K.foods.product(9104).unit === 'assiette' && !K.foods.product(20587 + 999999), 'riz en assiette');
const steak = K.foods.search('steak hache 5', 3)[0];
ok(steak && steak.unit === 'steak', 'steak haché à l\'unité');
// 8. Douleurs et problèmes de santé
['scoliose', 'hernie', 'hernie_abdo', 'tension', 'osteoporose', 'nuque', 'hanche', 'cheville'].forEach((k) => ok(K.program.PAINS[k] && K.program.PAINS[k].risky.every((id) => K.exById[id]), 'douleur ' + k + ' : exercices connus'));
ok(Object.keys(K.program.PAINS).every((k) => ['zone', 'cond'].includes(K.program.PAINS[k].group)), 'groupes de douleurs');
const S = K.profiles.normalize({ name: 'Sc', style: 'hypertrophie', level: 'intermediaire', freq: 4, equip: 'salle_complete', prefs: { pains: ['scoliose', 'hernie'] } });
S.program = K.program.generate(S);
const used = S.program.days.flatMap((d) => d.exercises.map((e) => e.exId));
ok(!used.some((id) => K.program.PAINS.hernie.risky.includes(id) || K.program.PAINS.scoliose.risky.includes(id)) && S.program.days.every((d) => d.exercises.length >= 4), 'programme scoliose + hernie sans exercice à risque');

console.log(fails ? fails + ' échec(s)' : 'v0.10 : tout est OK');
process.exitCode = fails ? 1 : 0;
