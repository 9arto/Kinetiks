// Vérifie v0.26 : onglets Nutrition et Club masquables (rien n'est effacé). Lancer : node tests/v026_test.js
const fs = require('fs'), path = require('path');
const K = require('./load.js')(['js/storage.js', 'js/ui.js', 'js/profiles.js', 'js/data/exercises.js', 'js/engine/program.js', 'js/engine/nutrition.js',
  'js/engine/sessions.js', 'js/engine/deload.js', 'js/engine/cycle.js', 'js/engine/review.js', 'js/setup.js']);
K.tabs = { scanstats: { monday: K.cycle.monday, addDays: K.nutrition.addDays } };
K.db = K.db || {}; K.db.save = () => {};
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };

// 1. Profils existants (sans le champ) : tout reste affiché.
const old = K.profiles.normalize({ name: 'Ancien', food: { days: { '2026-12-07': [{ name: 'Riz', kcal: 300, prot: 6 }] } } });
ok(old.show && old.show.nutrition === true && old.show.club === true, 'ancien profil : onglets affichés');
ok(K.shown(old, 'nutrition') && K.shown(old, 'club') && K.shown(null, 'club'), 'K.shown par défaut');

// 2. Masqué : conservé au rechargement, et les données restent.
old.show = { nutrition: false, club: true };
const again = K.profiles.normalize(JSON.parse(JSON.stringify(old)));
ok(again.show.nutrition === false && again.show.club === true, 'choix conservé au rechargement');
ok(!K.shown(again, 'nutrition') && K.shown(again, 'club'), 'K.shown suit le choix');
ok(again.food.days['2026-12-07'] && again.food.days['2026-12-07'].length === 1, 'journal alimentaire gardé quand la nutrition est masquée');
const back = K.profiles.normalize(Object.assign(JSON.parse(JSON.stringify(again)), { show: { nutrition: true, club: true } }));
ok(back.show.nutrition && back.food.days['2026-12-07'].length === 1, 'réaffiché : journal intact');
ok(K.profiles.normalize({ name: 'X', show: { club: false } }).show.nutrition === true, 'valeur absente = affiché');
ok(K.profiles.normalize({ name: 'X', show: 'n\'importe quoi' }).show.club === true, 'valeur invalide = affiché');

// 3. Bilan de la semaine sans nutrition : ni kcal ni conseil de repas.
const mk = (show) => {
  const p = K.profiles.normalize({ name: 'B', sex: 'M', age: 30, height: 178, weight: 80, style: 'perte_gras', freq: 3, show });
  p.nutri = K.nutrition.normalize({ set: true, goal: 'perte' });
  p.weightLog = [];
  for (let i = 13; i >= 0; i--) p.weightLog.push({ date: K.nutrition.addDays(K.ui.today(), -i), kg: 80 - i * 0.1 });
  const d = K.review.weekFor();
  p.food = K.food ? p.food : { days: { [d]: [{ name: 'Pâtes', kcal: 900, prot: 20 }] }, recent: [] };
  return p;
};
const on = K.review.build(mk({ nutrition: true, club: true }), K.review.weekFor());
const off = K.review.build(mk({ nutrition: false, club: true }), K.review.weekFor());
ok(off.nutri === null, 'bilan sans nutrition : pas de bloc repas');
ok(!off.actions.some((a) => /kcal|repas|Protéines/.test(a)), 'bilan sans nutrition : aucun conseil en kcal ou repas');
ok(on.actions.some((a) => /kcal|repas|Protéines/.test(a)), 'bilan avec nutrition : conseils de repas gardés');

// 4. « Complète ton profil » : l'étape nutrition ne s'affiche plus si l'onglet est masqué.
const st = K.setup.STEPS.find((s) => s.key === 'nutri');
const pN = K.profiles.normalize({ name: 'S', show: { nutrition: false } });
const pY = K.profiles.normalize({ name: 'S' });
ok(K.setup.isDone(pN, st) && !K.setup.isDone(pY, st), 'étape nutrition passée si masquée');
ok(K.setup.state(pN).total === K.setup.state(pY).total - 1 && K.setup.state(pY).total === K.setup.STEPS.length - 1, /* v0.30.3 : étape régime réservée aux nouveaux profils */ 'étape masquée non comptée (x sur 6)');

// 5. Code de l'interface : chaque entrée vers Nutrition/Club vérifie le choix.
const src = (f) => fs.readFileSync(path.join(__dirname, '..', 'app', f), 'utf8');
const app = src('js/app.js'), today = src('js/tabs/today.js');
ok(/navList\(p\)[^\n]*K\.shown\(p, id\)/.test(app), 'barre d\'onglets filtrée');
ok(/K\.state\.tab === 'nutrition' && p && !K\.shown\(p, 'nutrition'\)/.test(app), 'onglet masqué ouvert → Aujourd\'hui');
ok(!/K\.suppUi\.todayCard/.test(today) && /rc && K\.shown\(p, 'nutrition'\)/.test(today) && /if \(K\.shown\(p, 'nutrition'\)\) \{/.test(today), 'Aujourd\'hui : eau (jamais, v0.27), recalcul, protéines masqués');
ok(/K\.shown\(p, 'club'\) \? K\.club\.pendingInvites/.test(today) && /K\.shown\(p, 'club'\) \? '<button[^\n]*Avec un ami/.test(today), 'Aujourd\'hui : invitations et « Avec un ami » masqués');
ok(/canClub\(p\) \{ return !!\(K\.shown\(p, 'club'\)/.test(src('js/month_ui.js')), 'aucun partage au Club si masqué');
ok(/trophyNudge\(p, add\) \{\n    if \(!K\.shown\(p, 'club'\)\) return;/.test(src('js/medals_ui.js')), 'trophées masqués');
ok(/!K\.shown\(pa, 'club'\)\) \{ pa\.show = /.test(src('js/club/club.js')), 'lien d\'invitation réaffiche le Club');
ok(/p\.show = \{ nutrition: v\.nutri !== false, club: v\.club !== false \}/.test(src('js/onboarding.js')), 'accueil guidé : choix enregistré');

console.log(fails ? fails + ' échec(s)' : 'v0.26 : tout est OK');
process.exit(fails ? 1 : 0);
