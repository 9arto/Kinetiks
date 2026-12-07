// Vérifie : aliments Ciqual, moteur nutrition, conseils, journée type, import Santé, forme du jour, agenda.
const load = require('./load');
const zlib = require('zlib');
const K = load(['js/storage.js', 'js/ui.js', 'js/profiles.js', 'js/gym_tools.js', 'js/data/exercises.js', 'js/engine/program.js', 'js/engine/sessions.js', 'js/engine/deload.js', 'js/tabs/stats.js', 'js/body.js', 'js/data/ciqual.js', 'js/engine/nutrition.js', 'js/engine/foods.js', 'js/food.js', 'js/health.js', 'js/calendar.js']);
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };
const N = K.nutrition, F = K.foods, H = K.health;
const today = K.ui.today();
const ago = (n) => N.addDays(today, -n);
K.db.load();
const mk = (o) => { const p = K.profiles.create(Object.assign({ name: 'T', sex: 'M', age: 30, height: 180, weight: 80, bf: null, level: 'intermediaire', freq: 4, style: 'hypertrophie', equip: 'salle_complete' }, o)); p.program = K.program.generate(p); return p; };

// --- Aliments de référence
F.KEY.forEach((k) => ok(F.product(k[0]) && F.product(k[0]).per.kcal > 0 || k[0] === 25604 || k[0] === 18430, 'code Ciqual absent : ' + k[0] + ' ' + k[5]));
F.SWAPS.forEach((s) => s.alt.forEach((c) => ok(F.ciqual(c), 'alternative absente : ' + c)));
ok(F.search('poulet')[0].name === 'Blanc de poulet grillé', 'recherche poulet → aliment de base en 1er : ' + F.search('poulet')[0].name);
ok(F.search('pates completes').some((x) => /complètes/.test(x.name)), 'recherche sans accents');
ok(F.search('xqzw').length === 0 && F.search('a').length === 0, 'recherche vide');
const sw = F.swapsFor({ name: 'Pâte à tartiner noisettes', grp: '0702', per: { kcal: 540, prot: 6 } }, mk({}));
ok(sw.why && sw.items.length >= 1, 'alternatives pâte à tartiner');

// --- Repères
// v0.20 : débutant → Mifflin ; intermédiaire/avancé → Ten Haaf (sportifs).
// Calcul complet forcé (F) : le calcul simple (peu de données, v0.20.1) est testé dans v020_test.js.
const FULL = { full: true };
const mif = 10 * 80 + 6.25 * 180 - 5 * 30 + 5;
const tenH = 11.936 * 80 + 587.728 * 1.8 - 8.129 * 30 + 191.027 + 29.279;
let p = mk({ style: 'longevite', level: 'debutant' });
let t = N.targets(p, null, FULL);
ok(t.bmr === Math.round(mif) && /Mifflin/.test(t.bmrMethod) && t.goalKey === 'maintien' && t.delta === 0, 'débutant : Mifflin : ' + t.bmr);
// Dépense = base × 1,35 + marche (5 500 pas supposés) + 4 séances de 60 min (4 kcal/kg/h nets).
const walk0 = 3000 * (180 * 0.415 / 100) / 1000 * 0.55 * 80, train0 = 4 * 4 * 80 / 7;
ok(Math.abs(t.tdee - (mif * 1.35 + walk0 + train0)) <= 2, 'dépense poste par poste : ' + t.tdee);
p = mk({ style: 'longevite' });
t = N.targets(p, null, FULL);
ok(t.bmr === Math.round(tenH) && /Ten Haaf/.test(t.bmrMethod), 'intermédiaire : Ten Haaf : ' + t.bmr);
ok(Math.abs(t.kcal - (tenH * 1.35 + walk0 + train0)) <= 10, 'kcal maintien : ' + t.kcal);
ok(t.protein === 128 && t.fat >= 64 && t.carbs > 0 && t.fiber >= 25, 'macros maintien : ' + JSON.stringify([t.protein, t.fat, t.carbs, t.fiber]));
ok(Math.abs(t.protein * 4 + t.fat * 9 + t.carbs * 4 - t.kcal) <= 6, 'macros = calories');
p.bf = 15;
t = N.targets(p, null, FULL);
ok(t.bmr === Math.round(22.771 * 68 + 484.264) && /Ten Haaf/.test(t.bmrMethod), 'Ten Haaf masse maigre avec % de gras : ' + t.bmr);
ok(N.bmrInfo(Object.assign({}, p, { level: 'debutant' })).method.indexOf('Katch') === 0, 'débutant avec % de gras : Katch-McArdle');
ok(N.bmrInfo(Object.assign({}, p, { bf: 30 })).method.indexOf('Katch') === 0, 'gras élevé : Katch-McArdle (pas de formule sportifs)');
p.nutri = { set: true, goal: 'perte', rate: 1 };
t = N.targets(p, null, FULL);
ok(Math.abs(t.delta - Math.max(-0.8 * 7700 / 7, -t.tdee * 0.25)) <= 2 && t.notes.length, 'perte plafonnée (1 %/sem et 25 % de la dépense) : ' + t.delta);
ok(t.protein === Math.round(2.4 * 68) && /masse maigre/.test(t.protTxt), 'sèche (15 %) : 2,4 g/kg de masse maigre : ' + t.protein);
const small = mk({ sex: 'F', age: 60, height: 150, weight: 45, freq: 2, style: 'longevite' });
small.nutri = { goal: 'perte', rate: 1 };
ok(N.targets(small).kcal >= 1200, 'plancher 1200 kcal : ' + N.targets(small).kcal);
p.nutri = { goal: 'prise', rate: 0.25 };
t = N.targets(p);
ok(t.delta === 275 && t.goalKey === 'prise', 'surplus prise : ' + t.delta);
// Jours d'entraînement / repos : même moyenne sur la semaine
let sum = 0;
for (let i = 0; i < 7; i++) sum += N.targets(p, N.addDays('2026-11-30', i)).kcal;
ok(Math.abs(sum / 7 - t.kcal) <= 10, 'moyenne semaine conservée : ' + Math.round(sum / 7) + ' vs ' + t.kcal);
ok(N.targets(p, '2026-11-30').training === N.isTraining(p, '2026-11-30'), 'jour d\'entraînement détecté');
ok(N.settings(mk({ style: 'perte_gras' })).goalKey === 'perte' && N.settings(mk({ style: 'force' })).goalKey === 'maintien', 'objectif automatique');
const nn = N.normalize({ goal: 'x', rate: 'abc', meals: 9, diet: 'carnivore', avoid: ['gluten', 'bidon'], adjust: 9999 });
ok(nn.goal === 'auto' && nn.rate === null && nn.meals === 4 && nn.diet === 'omni' && nn.avoid.join() === 'gluten' && nn.adjust === 0, 'normalisation : ' + JSON.stringify(nn));

// --- Tendance, ajustement, date estimée
p = mk({ style: 'perte_gras', weight: 90 });
p.nutri = { set: true, goal: 'perte', rate: 0.5, targetWeight: 85 };
p.weightLog = [];
for (let i = 21; i >= 0; i -= 3) p.weightLog.push({ date: ago(i), kg: 90 }); // ne bouge pas
K.profiles._sortLog(p);
const tr = N.trend(p);
ok(tr && Math.abs(tr.perWeek) < 0.01, 'tendance plate : ' + JSON.stringify(tr));
let ad = N.adaptive(p);
ok(ad && !ad.ok && ad.suggest === -250, 'ajustement conseillé −250 : ' + JSON.stringify(ad));
const before = N.targets(p).kcal;
N.applyAdjust(p, ad.suggest);
ok(N.targets(p).kcal === before - 250 && N.adaptive(p).suggest === 0, 'ajustement appliqué puis gelé 14 jours');
let eta = N.eta(p);
ok(eta && eta.weeks === 10 && eta.src === 'rythme prévu', 'date estimée 10 semaines : ' + JSON.stringify(eta));
p.nutri.targetWeight = 95;
ok(N.eta(p).wrongWay, 'poids visé dans le mauvais sens');

// --- Journée type
const checkPlan = (pp, label) => {
  const tt = N.targets(pp, '2026-12-01');
  for (let seed = 0; seed < 12; seed++) {
    const pl = N.plan(pp, '2026-12-01', seed);
    const k = pl.reduce((a, m) => a + m.total.kcal, 0), pr = pl.reduce((a, m) => a + m.total.prot, 0);
    ok(Math.abs(k - tt.kcal) / tt.kcal < 0.15, label + ' kcal ' + k + ' vs ' + tt.kcal + ' (graine ' + seed + ')');
    ok(pr >= tt.protein * 0.8, label + ' protéines ' + pr + ' vs ' + tt.protein + ' (graine ' + seed + ')');
    ok(pl.every((m) => m.items.length >= 2), label + ' repas vides');
    pl.forEach((m) => m.items.forEach((it) => ok(F.allowed(pp).some((k) => k[0] === it.code), label + ' aliment interdit : ' + it.name)));
  }
};
p = mk({});
p.nutri = { meals: 4 };
checkPlan(p, 'omni 4 repas');
const vg = mk({ sex: 'F', weight: 60, height: 165 });
vg.nutri = { diet: 'vegan', meals: 3, avoid: ['gluten'] };
ok(F.allowed(vg).every((k) => !/\b(m|po|f|e|l|g)\b/.test(k[2])), 'vegan sans gluten : filtres');
checkPlan(vg, 'vegan 3 repas');
const big = mk({ weight: 110, height: 190, freq: 6 });
big.nutri = { meals: 5, goal: 'prise' };
checkPlan(big, 'grand gabarit 5 repas');

// --- Journal et conseils
p = mk({ style: 'longevite' });
const chicken = F.product(36018), rice = F.product(9104), nut = { code: '3017620422003', name: 'Pâte à tartiner', grp: '', cat: 'en:cocoa-and-hazelnuts-spreads', per: { kcal: 539, prot: 6.3, carb: 57.5, fat: 30.9, fib: null, sug: 56.3, salt: 0.107 } };
K.food.add(p, chicken, 150, today, 1);
let e = K.food.entries(p, today)[0];
ok(e.meal === 1 && e.code === 'c36018' && e.fib != null && e.grp, 'entrée Ciqual complète : ' + JSON.stringify(e));
let a = N.advice(p, today, K.food.entries(p, today));
ok(a.tips[0].type === 'info' && /Il te reste/.test(a.tips[0].text) && a.filler && a.filler.length, 'il te reste + suggestion : ' + a.tips[0].text);
ok(a.filler.every((f) => f.kcal <= N.targets(p, today).kcal), 'suggestion sous le reste');
for (let i = 0; i < 6; i++) K.food.add(p, nut, 100, today, 2);
a = N.advice(p, today, K.food.entries(p, today));
ok(a.tips.some((x) => x.type === 'warn' && /dépassé/.test(x.text)) && a.heavy.length && a.heavy[0].name === 'Pâte à tartiner', 'dépassement + aliment lourd');
ok(F.swapsFor(a.heavy[0], p).why, 'alternative au dépassement');
const norm = K.food.normalize(p.food);
ok(norm.days[today].length === 7 && norm.days[today][1].cat === 'en:cocoa-and-hazelnuts-spreads' && norm.days[today][0].fib != null, 'normalisation conserve les champs');
ok(K.food.portion({ kcal: 100, prot: 10, carb: 0, fat: 0 }, 50).fib === null && K.food.portion({ kcal: 100 }, 50).prot === 0, 'portion : inconnu ≠ zéro');
const off = K.food._fromOff('1', { product_name: 'Z', categories_tags: ['en:foods', 'en:yogurts'], nutriscore_grade: 'a', nutriments: { 'energy-kcal_100g': 60, proteins_100g: 10, fiber_100g: 0, salt_100g: 0.1 } });
ok(off.cat === 'en:yogurts' && off.ns === 'a' && off.per.fib === 0 && off.per.salt === 0.1, 'Open Food Facts : catégorie, Nutri-Score, fibres');

// --- Santé : texte du Raccourci
let r = H.parseText('poids;2026-11-01;80,4\nPas;05/11/2026;8 450\nsommeil;5 nov. 2026 à 07:10;7,5\ngras;2026-11-01;0,18\nfoo;2026-11-01;3\nn\'importe quoi');
ok(r.lines === 4 && r.bad === 2, 'lignes lues : ' + JSON.stringify([r.lines, r.bad]));
ok(r.series.weight['2026-11-01'] === 80.4 && r.series.steps['2026-11-05'] === 8450 && r.series.sleep['2026-11-05'] === 7.5 && r.series.bf['2026-11-01'] === 18, 'valeurs du raccourci : ' + JSON.stringify(r.series));
ok(H.parseDate('1 août 2026') === '2026-08-01' && H.parseDate('12 déc. 2025') === '2025-12-12' && H.parseDate('3 févr. 2026') === '2026-02-03', 'dates françaises');

// --- Santé : export.zip (fabriqué ici, dates relatives à aujourd'hui)
const pad = (x) => String(x).padStart(2, '0');
const ad8 = (n, h) => ago(n) + ' ' + pad(h) + ':00:00 +0100';
const rec = (type, src, unit, s, e2, v, extra) => ' <Record type="' + type + '" sourceName="' + src + '"' + (unit ? ' unit="' + unit + '"' : '') + ' creationDate="' + s + '" startDate="' + s + '" endDate="' + e2 + '" value="' + v + '"' + (extra ? '>\n  <MetadataEntry key="HKTimeZone" value="Europe/Paris"/>\n </Record>' : '/>');
const X = ['<?xml version="1.0" encoding="UTF-8"?>', '<HealthData locale="fr_FR">'];
for (let n = 1; n <= 30; n++) {
  X.push(rec('HKQuantityTypeIdentifierStepCount', 'iPhone', 'count', ad8(n, 8), ad8(n, 9), 4000));
  X.push(rec('HKQuantityTypeIdentifierStepCount', 'iPhone', 'count', ad8(n, 12), ad8(n, 13), 4000));
  X.push(rec('HKQuantityTypeIdentifierStepCount', 'Apple Watch', 'count', ad8(n, 8), ad8(n, 9), 7000));
  X.push(rec('HKQuantityTypeIdentifierRestingHeartRate', 'Apple Watch', 'count/min', ad8(n, 8), ad8(n, 8), 55));
  X.push(rec('HKQuantityTypeIdentifierHeartRateVariabilitySDNN', 'Apple Watch', 'ms', ad8(n, 8), ad8(n, 8), 60));
  X.push(rec('HKCategoryTypeIdentifierSleepAnalysis', 'Apple Watch', '', ad8(n + 1, 23), ad8(n, 6), 'HKCategoryValueSleepAnalysisAsleepCore', true));
  X.push(rec('HKCategoryTypeIdentifierSleepAnalysis', 'Apple Watch', '', ad8(n + 1, 22), ad8(n, 7), 'HKCategoryValueSleepAnalysisInBed'));
}
// Aujourd'hui : mauvaise nuit, cœur rapide.
X.push(rec('HKCategoryTypeIdentifierSleepAnalysis', 'Apple Watch', '', ad8(1, 23), ago(0) + ' 03:30:00 +0100', 'HKCategoryValueSleepAnalysisAsleepCore'));
X.push(rec('HKQuantityTypeIdentifierRestingHeartRate', 'Apple Watch', 'count/min', ad8(0, 8), ad8(0, 8), 64));
X.push(rec('HKQuantityTypeIdentifierHeartRateVariabilitySDNN', 'Apple Watch', 'ms', ad8(0, 8), ad8(0, 8), 40));
[2, 9, 16, 23].forEach((n) => X.push(rec('HKQuantityTypeIdentifierBodyMass', 'Balance', 'lb', ad8(n, 7), ad8(n, 7), ((80 + n * 0.02) / 0.45359237).toFixed(2))));
X.push(rec('HKQuantityTypeIdentifierBodyFatPercentage', 'Balance', '%', ad8(2, 7), ad8(2, 7), 0.18));
X.push(rec('HKQuantityTypeIdentifierWaistCircumference', 'Santé', 'cm', ad8(3, 7), ad8(3, 7), 86));
X.push(rec('HKQuantityTypeIdentifierHeartRate', 'Apple Watch', 'count/min', ad8(3, 7), ad8(3, 7), 120));
X.push(rec('HKQuantityTypeIdentifierStepCount', 'iPhone', 'count', '2015-01-01 08:00:00 +0100', '2015-01-01 08:00:00 +0100', 999));
X.push('</HealthData>');
const xml = Buffer.from(X.join('\n') + '\n');
function zip(entries) { // zip minimal (sans CRC : l'appli ne le vérifie pas)
  const parts = [], cd = [];
  let off = 0;
  entries.forEach(([name, data]) => {
    const comp = zlib.deflateRawSync(data), nb = Buffer.from(name);
    const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(8, 8); lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(nb.length, 26);
    parts.push(lh, nb, comp);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(8, 10); c.writeUInt32LE(comp.length, 20); c.writeUInt32LE(data.length, 24); c.writeUInt16LE(nb.length, 28); c.writeUInt32LE(off, 42);
    cd.push(c, nb);
    off += 30 + nb.length + comp.length;
  });
  const cdb = Buffer.concat(cd), e = Buffer.alloc(22);
  e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(entries.length, 8); e.writeUInt16LE(entries.length, 10); e.writeUInt32LE(cdb.length, 12); e.writeUInt32LE(off, 16);
  return Buffer.concat(parts.concat([cdb, e]));
}
const zfile = new File([zip([['apple_health_export/export_cda.xml', Buffer.from('<x/>')], ['apple_health_export/export.xml', xml]])], 'export.zip', { type: 'application/zip' });

(async () => {
  const hp = mk({ style: 'longevite', weight: 81 });
  hp.weightLog = [{ date: ago(9), kg: 79 }]; // pesée saisie : prioritaire
  K.profiles._sortLog(hp);
  const res = await H.readFile(zfile);
  const s = res.series;
  ok(s.steps && s.steps[ago(5)] === 8000, 'pas : la source la plus complète (8000), pas la somme (15000) : ' + (s.steps && s.steps[ago(5)]));
  ok(!s.steps['2015-01-01'], 'données trop anciennes ignorées');
  ok(s.sleep[ago(5)] === 7 && s.rhr[ago(5)] === 55 && s.hrv[ago(5)] === 60, 'sommeil (au lit exclu), FC repos, VFC : ' + [s.sleep[ago(5)], s.rhr[ago(5)], s.hrv[ago(5)]]);
  ok(Math.abs(s.weight[ago(2)] - 80.04) < 0.05 && s.bf[ago(2)] === 18 && s.waist[ago(3)] === 86, 'poids en livres converti, % de gras, tour de taille : ' + [s.weight[ago(2)], s.bf[ago(2)], s.waist[ago(3)]]);
  ok(!s.hr, 'fréquence cardiaque instantanée ignorée');
  const m = H.merge(hp, s);
  ok(m.weightAdded === 3 && hp.weightLog.find((x) => x.date === ago(9)).kg === 79, 'pesées ajoutées sans écraser la saisie : ' + m.weightAdded);
  ok(hp.weight === hp.weightLog[hp.weightLog.length - 1].kg, 'poids du profil = dernière pesée');
  ok(m.waistAdded === 1 && hp.measures.find((x) => x.date === ago(3)).waist === 86, 'tour de taille → mensurations');
  ok(m.bfSet === 18 && hp.bf === 18, '% de gras rempli');
  const act = N.activity(hp);
  ok(/Santé/.test(act.src) && act.parts.walk > 0 && act.pal > 1.4 && act.pal < 1.8, 'activité d\'après les pas : ' + JSON.stringify(act));
  ok(/Ten Haaf/.test(N.targets(hp).bmrMethod), 'masse maigre après import');
  const rd = H.readiness(hp, today);
  ok(rd && rd.level === 'easy' && rd.reasons.length === 3, 'forme du jour : récupération : ' + JSON.stringify(rd));
  ok(H.readiness(hp, ago(5)).level === 'go', 'forme normale un jour ordinaire');
  ok(/pas\/jour/.test(H.summary(hp)), 'résumé coach : ' + H.summary(hp));
  // Fichier export.xml non compressé
  const r2 = await H.readFile(new File([xml], 'export.xml', { type: 'text/xml' }));
  ok(r2.series.steps[ago(5)] === 8000, 'export.xml direct');
  // Zip sans export.xml
  let err = null;
  try { await H.readFile(new File([zip([['autre.txt', Buffer.from('x')]])], 'x.zip')); } catch (x) { err = x.message; }
  ok(/export\.xml/.test(err || ''), 'zip sans export.xml : message clair');
  // Normalisation (valeurs absurdes retirées)
  const hn = H.normalize({ series: { steps: { '2026-01-01': 5000, bad: 3, '2026-01-02': -5 }, foo: { '2026-01-01': 1 } }, feel: { '2026-01-01': 7, '2026-01-02': 2 } });
  ok(Object.keys(hn.series).join() === 'steps' && Object.keys(hn.series.steps).length === 1 && Object.keys(hn.feel).join() === '2026-01-02', 'normalisation Santé : ' + JSON.stringify(hn));
  const pn = K.profiles.normalize({ name: 'Z', health: { series: { rhr: { [today]: 50 } } }, nutri: { goal: 'perte' } });
  ok(pn.health.series.rhr[today] === 50 && pn.nutri.goal === 'perte', 'profil : santé et objectifs conservés');
  // Ressenti seul
  const fp = mk({});
  fp.health = H.normalize({ feel: { [today]: 2 } });
  ok(H.readiness(fp, today).level === 'moderate' || H.readiness(fp, today).level === 'go', 'ressenti seul');

  // --- Agenda
  const cp = mk({ freq: 3 });
  const ics = K.calendar.build(cp, '18:30', 30, '2026-12-03');
  const lines = ics.split('\r\n');
  ok((ics.match(/BEGIN:VEVENT/g) || []).length === 3 && /RRULE:FREQ=WEEKLY;BYDAY=(MO|TU|WE|TH|FR|SA|SU)/.test(ics) && /TRIGGER:-PT30M/.test(ics), 'agenda : 3 séances hebdo avec rappel');
  ok(lines.every((l) => Buffer.byteLength(l) <= 75), 'agenda : lignes ≤ 75 octets');
  ok(/DTSTART:202612\d\dT183000/.test(ics), 'agenda : heure choisie');
  const d0 = K.calendar.nextDate(0, '2026-12-03');
  ok(d0.getDay() === 1 && d0.getDate() === 7, 'prochain lundi après le jeudi 3/12');

  // v0.18.8 : raccourci simplifié « pas;aujourd'hui;8 432 pas » (valeur avec unité et espaces insécables).
  {
    const td = K.ui.today(), hier = K.nutrition.addDays(td, -1);
    const q = H.parseText('pas;aujourd\'hui;8\u202f432 pas\nPas;Aujourd’hui;100\npas;hier;6 001');
    ok(q.lines === 3 && q.series.steps && q.series.steps[td] === 8532 && q.series.steps[hier] === 6001, 'aujourd\'hui / hier compris, unité ignorée (' + JSON.stringify(q.series.steps) + ')');
    ok(H.parseText('du texte quelconque').lines === 0 && H.parseText('').lines === 0, 'presse-papiers sans valeurs Santé : rien importé');
  }
  console.log(fails ? fails + ' échec(s)' : 'Nutrition & Santé : tout est OK');
  process.exitCode = fails ? 1 : 0;
})();
