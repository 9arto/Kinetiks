// v0.20 : calcul des calories affiné (formule selon le profil, activité poste par poste,
// objectif selon le gras, garde-fous) et passage des profils existants sans rien perdre.
// Lancer : node tests/v020_test.js
const load = require('./load');
const K = load(['js/storage.js', 'js/ui.js', 'js/profiles.js', 'js/gym_tools.js', 'js/data/exercises.js', 'js/engine/program.js', 'js/engine/sessions.js', 'js/engine/deload.js', 'js/tabs/stats.js', 'js/body.js', 'js/data/ciqual.js', 'js/engine/nutrition.js', 'js/engine/foods.js', 'js/food.js', 'js/health.js', 'js/engine/perso.js']);
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };
const N = K.nutrition;
const today = K.ui.today();
const ago = (n) => N.addDays(today, -n);
K.db.load();
const mk = (o) => { const p = K.profiles.create(Object.assign({ name: 'T', sex: 'M', age: 30, height: 180, weight: 80, bf: null, level: 'intermediaire', freq: 4, style: 'hypertrophie', equip: 'salle_complete' }, o)); p.program = K.program.generate(p); p.nutri = Object.assign({}, p.nutri, { engine: N.ENGINE }); return p; };
const steps = (p, n) => { p.health = p.health || {}; p.health.series = { steps: {} }; for (let i = 1; i <= 14; i++) p.health.series.steps[ago(i)] = n; };

// 1. Pas : plus de marche d'escalier entre deux paliers.
let a = mk({}), b = mk({});
steps(a, 4990); steps(b, 5010);
ok(Math.abs(N.activity(b).tdee - N.activity(a).tdee) < 10, 'pas continus : ' + (N.activity(b).tdee - N.activity(a).tdee));
steps(b, 12000);
ok(N.activity(b).parts.walk > N.activity(a).parts.walk + 200, 'plus de pas = plus de dépense');

// 2. Métier physique compté, séances réellement faites prises en compte.
const job = mk({ prefs: { job: 'physique' } });
ok(N.activity(job).parts.job > 200 && N.activity(job).tdee > N.activity(mk({})).tdee + 300, 'métier physique : ' + JSON.stringify(N.activity(job).parts));
const real = mk({});
real.sessions = [];
for (let i = 0; i < 8; i++) {
  const d = ago(1 + i * 3), st = new Date(d + 'T18:00:00').toISOString(), en = new Date(Date.parse(st) + 75 * 60000).toISOString();
  real.sessions.push({ date: d, startedAt: st, endedAt: en, items: [] });
}
real.sessions.sort((x, y) => x.date.localeCompare(y.date));
const tr = N.training(real);
ok(tr.real && tr.min === 75 && tr.perWeek >= 2 && tr.perWeek <= 3.5, 'séances faites : ' + JSON.stringify(tr));
ok(!N.training(mk({})).real && N.training(mk({})).perWeek === 4, 'sans historique : séances prévues');

// 3. Objectif auto selon le gras ; rythme en % du poids selon le niveau.
ok(N.settings(mk({ bf: 12 })).goalKey === 'prise', 'hypertrophie sec : prise');
ok(N.settings(mk({ bf: 22 })).goalKey === 'recompo', 'hypertrophie 22 % : recomposition');
const fat = mk({ bf: 28 });
ok(N.settings(fat).goalKey === 'perte' && /perdre du gras d'abord/.test(N.targets(fat).notes.join()), 'hypertrophie 28 % : perte, expliquée');
const waist = mk({});
waist.measures = [{ date: ago(3), waist: 101 }];
ok(N.settings(waist).goalKey === 'perte', 'sans % de gras : tour de taille ≥ 0,55 × taille');
ok(N.settings(mk({ bf: 28, nutri: { goal: 'prise' } })).goalKey === 'prise', 'objectif choisi à la main : respecté');
ok(N.settings(mk({ level: 'debutant', bf: 12 })).rate === 0.3 && N.settings(mk({ level: 'avance', bf: 12 })).rate === 0.15, 'prise : 0,4 % débutant, 0,2 % avancé');
ok(N.settings(mk({ bf: 12, nutri: { goal: 'prise', rate: 0.5 } })).rate === 0.5, 'rythme choisi : respecté');
ok(N.settings(mk({ bf: 12, nutri: { goal: 'perte' } })).rate === 0.4 && N.settings(mk({ bf: 30, nutri: { goal: 'perte' } })).rate === 0.65, 'perte : 0,5 % sec, 0,8 % gras élevé');
const adv = mk({ level: 'avance', bf: 12, nutri: { goal: 'prise', rate: 1 } });
const ta = N.targets(adv);
ok(Math.abs(ta.delta - ta.tdee * 0.10) <= 1, 'avancé : surplus plafonné à 10 % : ' + ta.delta);

// 4. Garde-fous : jamais sous le métabolisme de base ; énergie disponible.
const tiny = mk({ sex: 'F', age: 25, height: 160, weight: 52, bf: 20, freq: 6, style: 'perte_gras', nutri: { goal: 'perte', rate: 1 } });
tiny.sessions = [];
const tt = N.targets(tiny), lbm = 52 * 0.8;
ok(tt.kcal >= tt.bmr - 10, 'jamais sous le métabolisme de base');
ok(tt.kcal >= 30 * lbm + N.activity(tiny).train - 10, 'énergie disponible ≥ 30 kcal/kg de masse maigre : ' + tt.kcal);
ok(Math.abs(tt.protein * 4 + tt.fat * 9 + tt.carbs * 4 - tt.kcal) <= 6, 'macros = calories');

// 5. Migration : une fois, sans rien perdre.
const old = mk({});
old.nutri = { set: true, goal: 'prise', rate: 0.25, meals: 4, diet: 'omni', avoid: [], adjust: -200, adjustAt: ago(30) };
old.weightLog = [{ date: ago(20), kg: 80 }, { date: ago(10), kg: 80.2 }];
const oldKcal = N._legacyKcal(old);
const snap = JSON.stringify(Object.assign({}, old, { nutri: null }));
ok(N.migrate(old) && old.nutri.engine === N.ENGINE, 'migration faite');
ok(Math.abs(N.targets(old).kcal - oldKcal) <= 10 && !old.nutri.recalc, 'ajustement déjà accepté : même total qu\'avant (' + oldKcal + ' → ' + N.targets(old).kcal + ')');
ok(JSON.stringify(Object.assign({}, old, { nutri: null })) === snap, 'rien d\'autre ne change dans le profil');
ok(old.nutri.goal === 'prise' && old.nutri.rate === 0.25 && old.nutri.set && old.nutri.adjustAt === ago(30), 'réglages nutrition gardés');
ok(!N.migrate(old), 'migration une seule fois');
const hist = mk({ bf: 14 });
steps(hist, 11000); // 2 données mesurées : calcul complet
hist.nutri = { set: true, goal: 'maintien' };
hist.sessions = [{ date: ago(2), items: [] }];
N.migrate(hist);
ok(hist.nutri.recalc && hist.nutri.recalc.from === N._legacyKcal(Object.assign({}, hist, { nutri: { set: true, goal: 'maintien' } })) && Math.abs(hist.nutri.recalc.to - N.targets(hist).kcal) <= 10, 'carte « recalculé » : ' + JSON.stringify(hist.nutri.recalc));
hist.weightLog = [0, 7, 14, 21].map((d, i) => ({ date: ago(25 - d), kg: 80 - i * 0.4 }));
ok(hist.nutri.adjustAt === today && N.adaptive(hist).suggest === 0, 'pas de correction proposée sur les pesées de l\'ancien total');
ok(N.normalize(hist.nutri).recalc.to === hist.nutri.recalc.to && N.normalize(hist.nutri).engine === N.ENGINE, 'champs gardés à la sauvegarde');
ok(N.ackRecalc(hist) && !hist.nutri.recalc, 'carte vue');
const fresh = K.profiles.create({ name: 'Nouveau', sex: 'F', age: 28, height: 165, weight: 60, level: 'debutant', freq: 3, style: 'longevite', equip: 'salle_complete' });
N.migrate(fresh);
ok(fresh.nutri.engine === N.ENGINE && !fresh.nutri.recalc, 'nouveau profil : pas de carte');
// Par le chargement des données (comme dans l'appli).
const raw = { activeProfileId: 'x', profiles: { x: Object.assign(JSON.parse(JSON.stringify(old)), { id: 'x', nutri: { set: true, goal: 'maintien', adjust: 100 } }) } };
const db = K.db.normalize(raw);
ok(db.profiles.x.nutri.engine === N.ENGINE && K.db._migrated, 'migration au chargement');
ok(db.profiles.x.sessions.length === old.sessions.length && db.profiles.x.weightLog.length === 2, 'historique intact');

// 6. v0.20.1 : peu de données → calcul simple ; recommandations selon le niveau.
const bare = mk({});
const tb = N.targets(bare);
ok(tb.simple && /Mifflin/.test(tb.bmrMethod) && /facteur d'activité classique/.test(tb.palSrc), 'peu de données : calcul simple (Mifflin × facteur) : ' + tb.bmrMethod);
ok(Math.abs(tb.tdee - (10 * 80 + 6.25 * 180 - 5 * 30 + 5) * 1.55) <= 2, 'simple : 4 séances = ×1,55 : ' + tb.tdee);
ok(tb.miss.length >= 3, 'simple : on dit quoi ajouter : ' + tb.miss.join());
const rich = mk({ bf: 15 }); steps(rich, 9000);
ok(!N.targets(rich).simple && /Ten Haaf/.test(N.targets(rich).bmrMethod), '2 données mesurées : calcul complet');
const lv = (level, goal) => N.targets(mk({ level, bf: 12, nutri: { goal } })).protein;
ok(lv('debutant', 'prise') === 128 && lv('intermediaire', 'prise') === 144 && lv('avance', 'prise') === 160, 'protéines en prise : 1,6 / 1,8 / 2,0 g/kg selon le niveau');
ok(lv('debutant', 'perte') < lv('avance', 'perte'), 'protéines en sèche plus hautes pour un avancé');
const cap = (level) => { const t = N.targets(mk({ level, bf: 12, nutri: { goal: 'prise', rate: 1.2 } })); return Math.round(t.delta / t.tdee * 100); };
ok(cap('debutant') === 15 && cap('intermediaire') === 12 && cap('avance') === 10, 'surplus max 15 / 12 / 10 % selon le niveau : ' + [cap('debutant'), cap('intermediaire'), cap('avance')]);
// Profil déjà passé en v0.20 : même total s'il avait un ajustement.
const v2 = mk({}); v2.sessions = [{ date: ago(3), items: [] }];
v2.nutri = { set: true, goal: 'auto', adjust: 120, engine: 2 };
const before = N.targets(Object.assign({}, v2, { nutri: N.normalize(v2.nutri) }), null, { full: true }).kcal;
ok(N.migrate(v2) && v2.nutri.engine === N.ENGINE && Math.abs(N.targets(v2).kcal - before) <= 10, 'v0.20 → v0.20.1 avec ajustement : même total (' + before + ' → ' + N.targets(v2).kcal + ')');
const v2b = mk({}); v2b.sessions = [{ date: ago(3), items: [] }];
v2b.nutri = { set: true, goal: 'auto', engine: 2, recalc: { from: 2820, to: 3150, at: ago(1) } };
N.migrate(v2b);
ok(v2b.nutri.recalc && v2b.nutri.recalc.from === 2820 && v2b.nutri.recalc.to === N.targets(v2b).kcal, 'carte pas encore vue : partir du total d\'origine : ' + JSON.stringify(v2b.nutri.recalc));

console.log(fails ? fails + ' échec(s)' : 'v0.20 calories : tout est bon');
process.exitCode = fails ? 1 : 0;
