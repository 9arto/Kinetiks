// Vérifie : compléments (whey dans le journal, créatine, caféine) et eau (v0.16.0).
const load = require('./load');
const K = load(['js/storage.js', 'js/ui.js', 'js/profiles.js', 'js/gym_tools.js', 'js/data/exercises.js', 'js/engine/program.js', 'js/engine/sessions.js', 'js/engine/deload.js', 'js/tabs/stats.js', 'js/body.js', 'js/data/ciqual.js', 'js/engine/nutrition.js', 'js/engine/foods.js', 'js/food.js', 'js/health.js', 'js/engine/supp.js', 'js/data/gamelle.js']);
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };
const S = K.supp, N = K.nutrition;
const today = K.ui.today();
const ago = (n) => N.addDays(today, -n);
K.db.load();
const mk = () => { const p = K.profiles.create({ name: 'T', sex: 'M', age: 30, height: 180, weight: 80, bf: null, level: 'intermediaire', freq: 4, style: 'hypertrophie', equip: 'salle_complete' }); p.program = K.program.generate(p); return p; };

// 1. Profil sans compléments : rien ne change, données vides et propres.
let p = mk();
ok(JSON.stringify(K.profiles.normalize(JSON.parse(JSON.stringify(p))).supp) === JSON.stringify({ on: [], cfg: {}, log: {}, water: {} }), 'profil neuf : supp vide');
const old = JSON.parse(JSON.stringify(p)); delete old.supp; // ancien profil (avant v0.16)
const back = K.profiles.normalize(old);
ok(back.supp && back.supp.on.length === 0 && JSON.stringify(back.food) === JSON.stringify(p.food), 'ancien profil chargé sans perte');

// 2. Whey : entre dans le journal, compte dans les protéines.
S.setActive(p, ['creatine', 'whey', 'inconnu']);
ok(JSON.stringify(S.active(p)) === '["whey","creatine"]', 'ordre et inconnus filtrés : ' + JSON.stringify(S.active(p)));
const e = S.take(p, 'whey', today, '10:00');
let tot = K.food.totals(K.food.entries(p, today));
ok(e && e.g === 30 && tot.prot === 24 && tot.kcal === 120, 'whey 30 g = 24 g prot, 120 kcal : ' + JSON.stringify(tot));
S.setCfg(p, 'whey', { dose: 25, prot: 20, kcal: 100, carb: 2, fat: 1 });
S.take(p, 'whey', today, '18:00');
tot = K.food.totals(K.food.entries(p, today));
ok(tot.prot === 44 && tot.kcal === 220 && S.count(p, 'whey', today) === 2, 'whey réglée par la personne : ' + JSON.stringify(tot));
ok(S.untake(p, 'whey', today) && K.food.totals(K.food.entries(p, today)).prot === 24 && S.count(p, 'whey', today) === 1, 'annuler la dernière whey');

// 3. Créatine : 1 par jour, 0 kcal, régularité, rappel du poids.
ok(!S.take(p, 'creatine', today) && S.count(p, 'creatine', today) === 1, 'créatine notée');
S.take(p, 'creatine', today);
ok(S.count(p, 'creatine', today) === 1, 'créatine : une seule fois par jour');
ok(K.food.totals(K.food.entries(p, today)).kcal === 120, 'créatine sans calories');
let tips = S.tips(p, today).map((t) => t.text).join(' | ');
ok(/1 à 2 kg/.test(tips), 'rappel prise de poids d\'eau : ' + tips);
ok(!/sur 7/.test(tips), 'pas de reproche le 1er jour : ' + tips);
S.take(p, 'creatine', ago(6), '09:00'); // série commencée il y a 7 jours, 2 prises
tips = S.tips(p, today).map((t) => t.text).join(' | ');
ok(/2 jours sur 7/.test(tips), 'régularité 2/7 : ' + tips);
[1, 2, 3, 4, 5].forEach((i) => S.take(p, 'creatine', ago(i), '09:00'));
tips = S.tips(p, today).map((t) => t.text).join(' | ');
ok(!/sur 7/.test(tips) && S.creatineWeek(p, today) === 7, 'régularité bonne : plus de rappel');
ok(S.creatineStart(p, today) === ago(6), 'début de la série : ' + S.creatineStart(p, today));
S.take(p, 'creatine', ago(20), '09:00'); // trou de 15 jours : nouvelle série
ok(S.creatineStart(p, today) === ago(6), 'trou > 7 jours = nouvelle série');

// 4. Caféine : total, alertes.
S.setActive(p, ['creatine', 'cafeine']);
S.take(p, 'cafeine', today, '08:00');
ok(S.caffeine(p, today) === 200 && !S.tips(p, today).some((t) => /Caféine/.test(t.text)), 'caféine 200 mg le matin : pas d\'alerte');
S.take(p, 'cafeine', today, '17:30');
ok(S.tips(p, today).some((t) => /après 16 h/.test(t.text)), 'caféine tardive');
S.take(p, 'cafeine', today, '09:00');
ok(S.caffeine(p, today) === 600 && S.tips(p, today)[0].text.indexOf('600 mg') > 0, 'caféine > 400 mg : ' + S.tips(p, today)[0].text);
S.setCfg(p, 'cafeine', { mg: 80 });
ok(S.caffeine(p, today) === 240, 'café 80 mg réglé');

// 5. Eau.
ok(S.water(p, today) === 0, 'eau vide');
S.addWater(p, 250, today); S.addWater(p, 500, today);
ok(S.water(p, today) === 750, 'eau 75 cl');
S.addWater(p, -1000, today);
ok(S.water(p, today) === 0 && !(today in p.supp.water), 'eau jamais négative, jour vidé');
ok(S.waterTarget(p, today) >= 2500 && S.waterTarget(p, today) <= 3500, 'objectif eau 80 kg : ' + S.waterTarget(p, today));

// 6. Nettoyage : données piégées et anciennes.
const evil = S.normalize({ on: ['whey', '<x>', 'whey'], cfg: { whey: { dose: 'abc', prot: 9999, kcal: 100 }, hack: { dose: 1 } }, log: { '2026-13-99x': { whey: ['10:00'] }, [today]: { whey: ['10:00', '<b>', 5], nope: ['10:00'] } }, water: { [today]: 99999, [ago(1)]: 500 } });
ok(JSON.stringify(evil.on) === '["whey"]' && JSON.stringify(evil.cfg) === '{"whey":{"kcal":100}}', 'réglages piégés nettoyés : ' + JSON.stringify(evil.cfg));
ok(JSON.stringify(evil.log) === JSON.stringify({ [today]: { whey: ['10:00'] } }) && JSON.stringify(evil.water) === JSON.stringify({ [ago(1)]: 500 }), 'journal piégé nettoyé');
S.addWater(p, 300, ago(90)); S.addWater(p, 250, today); S.addWater(p, -250, today);
ok(p.supp.water[ago(90)] === 300, 'eau de plus de 60 jours gardée (v0.38)');

// 7. Rechargement : tout est gardé.
const again = K.profiles.normalize(JSON.parse(JSON.stringify(p)));
ok(JSON.stringify(again.supp) === JSON.stringify(p.supp), 'compléments gardés au rechargement');
ok(JSON.stringify(again.food.days[today]) === JSON.stringify(p.food.days[today]), 'journal gardé au rechargement');

// 8. Plats Gamelle & Panier (v0.16.1).
const G = K.foods;
ok(K.gamelleData.length > 300 && K.gamelleData.every((r) => typeof r[0] === 'string' && r[0].length <= 60 && r.slice(1).every((v) => Number.isFinite(v) && v >= 0)), 'catalogue Gamelle complet et propre');
const hits = G.dishes('poulet curry');
ok(hits.length > 0 && hits.every((h) => /poulet/i.test(h.name) && /curry/i.test(h.name)), 'recherche « poulet curry » : ' + hits.map((h) => h.name).join(' | '));
ok(G.dishes('POULET').length > 0 && G.dishes('boeuf').length > 0 && G.dishes('bœuf').length === G.dishes('boeuf').length, 'recherche sans accents ni majuscules');
ok(G.dishes('x').length === 0 && G.dishes('zzzz').length === 0, 'recherche vide');
const dish = hits[0], row = K.gamelleData.find((r) => r[0] === dish.name);
ok(G.isDish(dish) && !G.isDish(G.product(K.foods.KEY[0][0])), 'plat reconnu, aliment Ciqual non');
let q = mk();
const e1 = K.food.add(q, dish, dish.serving, today);
ok(Math.abs(e1.kcal - row[1]) <= 1 && Math.abs(e1.prot - row[2]) <= 0.5 && Math.abs(e1.carb - row[3]) <= 0.5 && Math.abs(e1.fat - row[4]) <= 0.5, '1 portion = valeurs de Gamelle : ' + JSON.stringify(e1) + ' / ' + JSON.stringify(row));
const e2 = K.food.add(q, dish, dish.serving * 1.5, today);
ok(Math.abs(e2.prot - row[2] * 1.5) <= 0.5, '1,5 portion');
ok(K.food.qtyLabel(e1) === '1 portion' && K.food.qtyLabel(e2) === '1,5 portions', 'journal en portions : ' + K.food.qtyLabel(e1) + ' / ' + K.food.qtyLabel(e2));
const qq = K.profiles.normalize(JSON.parse(JSON.stringify(q)));
ok(G.isDish(qq.food.recent[0]) && JSON.stringify(qq.food.days[today]) === JSON.stringify(q.food.days[today]), 'plat gardé dans les récents et le journal au rechargement');

console.log(fails ? fails + ' échec(s)' : 'v016 : tout est OK');
process.exit(fails ? 1 : 0);
