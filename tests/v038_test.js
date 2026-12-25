// Vérifie v0.38 : totaux de nutrition gardés sans limite, eau et compléments plus effacés. Lancer : node tests/v038_test.js
const load = require('./load.js');
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };
const K = load(['js/storage.js', 'js/ui.js', 'js/profiles.js', 'js/gym_tools.js', 'js/data/exercises.js', 'js/engine/program.js', 'js/engine/sessions.js', 'js/engine/deload.js', 'js/engine/cycle.js', 'js/tabs/stats.js', 'js/body.js', 'js/data/ciqual.js', 'js/engine/nutrition.js', 'js/engine/foods.js', 'js/food.js', 'js/health.js', 'js/engine/supp.js', 'js/backup.js', 'js/mydishes.js', 'js/data/gamelle.js', 'js/engine/goals.js', 'js/engine/month.js', 'js/engine/review.js', 'js/charts.js', 'js/tabs/nutrition.js']);
K.icon = () => ''; K.app = { render() {} }; K.state = { tab: 'nutrition' }; K.ui.toast = () => {}; K.ui.haptic = () => {}; K.ui.closeSheet = () => {};
let sheet = ''; K.ui.openSheet = (h) => { sheet = h; };
const F = K.food, S = K.supp, N = K.nutrition, today = K.ui.today(), ago = (n) => N.addDays(today, -n);
const item = (kcal, prot, more) => Object.assign({ name: 'Riz', g: 100, meal: 1, kcal, prot, carb: 20, fat: 5, fib: null, sug: 1, salt: 0.4 }, more);
const prod = { code: '', name: 'Skyr', brand: '', grp: '', cat: '', ns: '', serving: null, unit: null, per: { kcal: 60, prot: 10, carb: 4, fat: 0, fib: null, sug: 4, salt: 0.1 } };

/* 1. Données de la v0.37 : 100 jours, rien ne bouge au chargement, puis les jours anciens deviennent des totaux. */
const days = {}, water = {}, log = {};
for (let i = 0; i < 100; i++) { days[ago(i)] = [item(1000 + i, 50), item(900, 60)]; water[ago(i)] = 2000; log[ago(i)] = { creatine: ['08:00'] }; }
const raw = { app: 'kinetiks', schemaVersion: 1, activeProfileId: 'p1', profiles: { p1: { id: 'p1', name: 'Test', food: { days, recent: [], fav: [] }, supp: { on: ['creatine', 'whey'], log, water } } } };
K.db.data = K.db.normalize(JSON.parse(JSON.stringify(raw)));
let p = K.profiles.active();
ok(Object.keys(p.food.days).length === 100 && !p.food.hist, 'chargement : aucun jour touché, champ absent tant qu\'il ne sert pas');
const before = {}; Object.keys(days).forEach((d) => { before[d] = F.dayTotals(p, d); });
F.add(p, prod, 100, today, 0);
ok(Object.keys(p.food.days).length === 61 && Object.keys(p.food.hist).length === 39, 'détail 60 jours, 39 jours en totaux');
ok(Object.keys(days).filter((d) => d !== today).every((d) => JSON.stringify(F.dayTotals(p, d)) === JSON.stringify(before[d])), 'les 99 jours passés ont exactement le même total');
ok(p.food.days[ago(60)] && p.food.hist[ago(61)] && !p.food.hist[ago(60)], 'limite au bon jour, jamais dans les deux');
const h1 = JSON.stringify(p.food.hist);
F.prune(p); F.prune(p);
ok(JSON.stringify(p.food.hist) === h1, 'relancer le tri ne compte rien deux fois');
ok(Object.keys(p.supp.water).length === 100 && Object.keys(p.supp.log).length === 100, 'eau et compléments : 100 jours gardés');

/* 2. Rechargement, export puis import */
{ const a = K.profiles.normalize(JSON.parse(JSON.stringify(p))).food;
  ['days', 'hist', 'fav', 'meals'].forEach((k) => ok(JSON.stringify(a[k]) === JSON.stringify(p.food[k]), 'gardé au rechargement : ' + k)); }
// Mêmes valeurs, quel que soit l'ordre des rubriques.
const canon = (v) => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.keys(x).sort().reduce((o, n) => { o[n] = x[n]; return o; }, {}) : x));
const food = canon(p.food), supp = JSON.stringify(p.supp);
ok(K.backup.importText(JSON.stringify(K.db.data)) === 1, 'sauvegarde importée');
p = K.profiles.active();
ok(canon(p.food) === food && JSON.stringify(p.supp) === supp, 'export puis import : identique');

/* 3. Modifier un jour ancien */
const old = ago(80), t0 = F.dayTotals(p, old);
F._day = old;
const e = F.add(p, prod, 200, old, 0);
ok(F.dayTotals(p, old).kcal === t0.kcal + 120 && F.entries(p, old).length === 1, 'ajout sur un jour ancien : additionné, encore modifiable');
F.remove(e.id);
ok(JSON.stringify(F.dayTotals(p, old)) === JSON.stringify(t0) && !p.food.days[old], 'retiré : total d\'avant');
F.add(p, prod, 200, old, 0); F.add(p, prod, 100, today, 0);
ok(!p.food.days[old] && F.dayTotals(p, old).kcal === t0.kcal + 120 && p.food.hist[old].n === 3, 'puis rangé dans le total, sans écraser');
const t1 = F.dayTotals(p, old);
F._addMany([{ prod, g: 100, meal: 0 }, { prod, g: 100, meal: 0 }], 'x', old);
F.add(p, prod, 100, today, 0);
F.undo();
ok(JSON.stringify(F.dayTotals(p, old)) === JSON.stringify(t1), '« Annuler » marche encore sur un jour ancien');
S.take(p, 'whey', old, '10:00'); F.add(p, prod, 100, today, 0);
ok(F.dayTotals(p, old).prot === t1.prot + 24, 'whey notée un jour ancien');
S.untake(p, 'whey', old);
ok(JSON.stringify(F.dayTotals(p, old)) === JSON.stringify(t1), 'whey retirée : total d\'avant');
const never = ago(400);
F.add(p, prod, 100, never, 0); F.add(p, prod, 100, today, 0);
ok(p.food.hist[never] && p.food.hist[never].kcal === 60, 'jour très ancien jamais noté : gardé');

/* 4. Affichage et bilan */
F._day = old;
let html = K.tabs.nutrition.render(p);
ok(/Le détail des repas est gardé 60 jours/.test(html) && !/Tout déplier/.test(html) && !/undefined|NaN/.test(html), 'jour ancien : total et explication');
K.tabs.nutrition.openDetail();
ok(/Total du jour/.test(sheet) && !/undefined|NaN/.test(sheet), 'détail d\'un jour ancien');
F._day = null;
html = K.tabs.nutrition.render(p);
ok(/Moyenne|moyenne du mois/.test(html) && /Tout déplier/.test(html) && !/undefined|NaN/.test(html), 'aujourd\'hui : inchangé, moyennes par mois en bas');
const m = F.months(p), all = Object.keys(Object.assign({}, p.food.days, p.food.hist)).filter((d) => d < today);
ok(m.reduce((a, x) => a + x.days, 0) === all.length, 'chaque jour compté une fois, sans aujourd\'hui');
const mk = m[m.length - 2].month, l = all.filter((d) => d.startsWith(mk));
ok(m[m.length - 2].kcal === Math.round(l.reduce((a, d) => a + F.dayTotals(p, d).kcal, 0) / l.length), 'moyenne du mois juste');
const fresh = K.profiles.normalize({ name: 'Neuf' });
ok(F.monthsHtml(fresh) === '' && F.months(fresh).length === 0, 'personne sans historique : rien d\'ajouté');
const rv = K.review.build(p, N.addDays(old, -((new Date(old + 'T12:00:00').getDay() + 6) % 7)));
ok(rv.nutri && rv.nutri.days === 7 && rv.nutri.kcal > 1900, 'bilan d\'une semaine ancienne : 7 jours notés');

/* 5. Champ abîmé */
const bad = F.normalize({ days: {}, hist: { '2025-13-40': { n: 1, kcal: 5 }, '<b>': { n: 1, kcal: 5 }, '2025-01-01': null, '2025-01-02': { n: 'x', kcal: '<img>' }, '2025-01-03': { n: 2, kcal: -5, prot: 1e12 }, '2025-01-04': { kcal: 1800, evil: '<b>' } } });
ok(Object.keys(bad.hist).join() === '2025-01-03,2025-01-04' && bad.hist['2025-01-03'].kcal === 0 && bad.hist['2025-01-03'].prot === 9999 && !('evil' in bad.hist['2025-01-04']), 'totaux abîmés nettoyés : ' + JSON.stringify(bad.hist));
ok(!F.normalize({ days: {}, hist: 'x' }).hist && !F.normalize({ days: {}, hist: [] }).hist, 'mauvais type ignoré');

/* Mémoire pleine pendant le rangement : ce qui est enregistré reste entier, ni détail ni total perdu. */
{ const keepData = K.db.data;
  K.db.data = K.db.normalize(JSON.parse(JSON.stringify(raw)));
  K.db.save();
  const S0 = K.SafeStorage, set0 = S0.setItem, q = K.profiles.active();
  const read = () => K.db.normalize(JSON.parse(S0.getItem(K.STORAGE_KEY))).profiles.p1.food;
  const saved = JSON.stringify(read().days);
  S0.setItem = () => false; F.add(q, prod, 100, today, 0); K.db.save(); S0.setItem = set0;
  ok(JSON.stringify(read().days) === saved && Object.keys(read().days).length === 100, 'mémoire pleine : les 100 jours enregistrés sont intacts');
  K.db.save();
  const r = read();
  ok(Object.keys(r.days).length === 61 && Object.keys(r.hist).length === 39, 'place retrouvée : rangement enregistré en entier');
  K.db.data = keepData; }

/* 6. Place prise après 10 ans */
const ten = {}; for (let i = 61; i < 3650; i++) ten[ago(i)] = { kcal: 2450, prot: 165, carb: 260, fat: 80, fib: 28, sug: 70, salt: 6.4, n: 12 };
const kb = Math.round(JSON.stringify(F.normalize({ days: {}, hist: ten }).hist).length / 1024);
ok(Object.keys(F.normalize({ days: {}, hist: ten }).hist).length === 3589 && kb < 400, '10 ans gardés');
console.log(fails ? fails + ' échec(s)' : 'OK v0.38 (10 ans de totaux = ' + kb + ' Ko)');
process.exit(fails ? 1 : 0);
