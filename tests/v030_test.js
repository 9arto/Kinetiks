// Vérifie v0.30 : machines de grande salle ajoutées, « Créer mon exercice » (profil, sans perte,
// jamais choisi tout seul par le programme). Lancer : node tests/v030_test.js
const fs = require('fs'), path = require('path');
const K = require('./load.js')(['js/storage.js', 'js/ui.js', 'js/profiles.js', 'js/gym_tools.js', 'js/data/exercises.js', 'js/data/exercise_drawings.js', 'js/data/exercise_images.js', 'js/engine/program.js', 'js/engine/nutrition.js',
  'js/engine/tweaks.js', 'js/engine/perso.js', 'js/engine/sessions.js', 'js/engine/learn.js', 'js/engine/deload.js', 'js/engine/cycle.js', 'js/engine/mine.js', 'js/myex.js']);
K.tabs = { scanstats: { monday: K.cycle.monday, addDays: K.nutrition.addDays } };
K.db = K.db || {}; K.db.save = () => {};
K.ui.today = () => '2026-12-08';
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };
const app = (f) => fs.readFileSync(path.join(__dirname, '..', 'app', f), 'utf8');
const mk = (o) => {
  const p = K.profiles.normalize(Object.assign({ name: 'T', id: 'u' + Math.random().toString(36).slice(2, 6), sex: 'M', age: 30, height: 178, weight: 80, style: 'hypertrophie', level: 'intermediaire', freq: 4, equip: 'salle_complete', sessions: [], weightLog: [] }, o));
  p.prefs = K.program.normalizePrefs({});
  p.program = K.program.generate(p);
  K.db.data = { profiles: { [p.id]: p }, activeProfileId: p.id };
  K.profiles.active = () => p;
  return p;
};

// 1. Machines ajoutées : champs complets, ids uniques, dessins existants.
const IMG = app('js/data/exercise_images.js').match(/'[a-z0-9_]+'/g).map((x) => x.slice(1, -1));
const NEW = ['dc_incline_machine', 'dc_incline_smith', 'dm_smith', 'dips_machine', 'ext_triceps_machine', 'rowing_tbar_appuye',
  'tirage_haut_machine', 'tirage_vertical_machine', 'shrug_machine', 'presse_horizontale', 'pendulum_squat', 'v_squat', 'hip_thrust_machine',
  'leg_curl_debout', 'crunch_machine',
  'dc_decline_machine', 'dc_serre_smith', 'dc_poulie_debout', 'ecarte_poulie_basse', 'tirage_vertical_supination', 'tirage_vertical_1bras', 'rowing_smith',
  'tirage_menton_poulie', 'rotation_externe_poulie', 'shrug_smith', 'curl_poulie_haute', 'ext_nuque_corde', 'ext_poulie_inverse', 'presse_1jambe',
  'leg_ext_1jambe', 'ghd_raise', 'mollets_smith', 'adduction_poulie', 'kickback_fessiers_poulie', 'flexion_laterale_poulie'];
ok(K.EXERCISES.length === 299, '299 exercices (' + K.EXERCISES.length + ')');
// 3e lot : exercices dont le dessin existait déjà, tous avec un dessin.
const DRAWN = ['suspension_barre', 'pompes_mur', 'pompes_hindoues', 'pompes_touche_epaule', 'tractions_lsit', 'tractions_serviette', 'russian_twist_leste',
  'hollow_rock', 'battements_jambes', 'touches_talons', 'planche_jack', 'marche_ours', 'wall_walk', 'fentes_laterales_pdc', 'fentes_croisees_pdc',
  'pont_fessier_marche', 'pont_fessier_h', 'frog_pump', 'clamshell', 'fire_hydrant', 'donkey_kick', 'abduction_allonge', 'pont_fessier_elastique',
  'kickback_elastique', 'monster_walk', 'abduction_assise_elastique', 'bucheron_elastique', 'pallof_hold_poulie', 'burpee_sans_pompe',
  'pompes_scapulaires', 'ext_allonge_1haltere', 'abduction_debout_elastique', 'fire_hydrant_elastique', 'donkey_kick_elastique', 'clamshell_elastique',
  'frog_pump_elastique', 'dead_bug_elastique', 'avion_hanche', 'leg_curl_sangles'];
DRAWN.forEach((id) => { const e = K.exById[id]; ok(e && K.DRAWINGS[id] && K.PATTERNS[e.p] && e.m.every((m) => K.MUSCLES[m]) && e.cue.length > 20, 'exercice dessiné complet : ' + id); });
ok(K.EXERCISES.filter((e) => !K.DRAWINGS[e.id]).map((e) => e.id).sort().join() === 'lancer_medball,rotation_externe_poulie', 'seulement 2 exercices en photos (aucun dessin juste)');
ok(K.DRAWINGS.pallof === 'banded-pallof-press', 'Pallof press élastique : dessin avec élastique');
// Mobilité : chaque mouvement dessiné pointe vers un dessin présent et mis en cache hors ligne.
const mobWg = [...app('js/recovery.js').matchAll(/wg: '([a-z-]+)'/g)].map((m) => m[1]);
const extra = JSON.parse(app('js/data/exercise_drawings.js').match(/EXTRA_DRAWINGS = (\[[^\]]*\])/)[1]);
ok(mobWg.length >= 18, 'mobilité : mouvements dessinés (' + mobWg.length + ')');
mobWg.forEach((w) => ok(fs.existsSync(path.join(__dirname, '..', 'app', 'img', 'wg', w + '-3.svg')) && (extra.includes(w) || Object.values(K.DRAWINGS).includes(w)), 'mobilité : dessin ' + w));
ok(/EXTRA_DRAWINGS/.test(app('sw.js')), 'dessins de mobilité gardés hors ligne');
ok(K.DRAWINGS.kickback_poulie === 'tricep-kickback', 'kickback triceps poulie : dessin de triceps (plus celui des fessiers)');
ok(K.DRAWINGS.kickback_fessiers_poulie === 'cable-kickback', 'kickback fessiers poulie : dessin des fessiers');
['rowing_assis_machine', 'dc_convergent', 'pullover_machine', 'lombaires_machine', 'rotation_buste_machine', 'tirage_vertical_neutre'].forEach((id) => ok(!K.exById[id], 'doublon ou sans image retiré : ' + id));
// Contrôle complet de la base (doublons, muscles, consignes, dessin ou photos présents).
ok(require('child_process').spawnSync(process.execPath, [path.join(__dirname, '..', 'tools', 'check_exercices.js')]).status === 0, 'tools/check_exercices.js sans problème');
ok(new Set(K.EXERCISES.map((e) => e.id)).size === K.EXERCISES.length, 'ids uniques');
NEW.forEach((id) => {
  const e = K.exById[id];
  ok(e && e.eq === 'M' && (K.DRAWINGS[e.id] || IMG.includes(e.id)) && K.PATTERNS[e.p] && e.m.length && e.m.every((m) => K.MUSCLES[m]) && e.m2.every((m) => K.MUSCLES[m]) && e.cue.length > 20, 'machine complète : ' + id);
});
Object.entries(K.DRAWINGS).forEach(([id, slug]) => ok(K.exById[id] && fs.existsSync(path.join(__dirname, '..', 'app', 'img', 'wg', slug + '-1.svg')), 'dessin présent : ' + id));
// Le moteur peut les choisir en salle complète, jamais à la maison.
let seen = new Set();
['hypertrophie', 'heavyduty', 'perte_gras', 'longevite'].forEach((style) => [3, 4, 5].forEach((freq) => {
  const p = mk({ style, freq, prefs: {} });
  p.program.days.forEach((d) => d.exercises.forEach((it) => { if (NEW.includes(it.exId)) seen.add(it.exId); }));
}));
console.log('  machines vues :', [...seen].join(', ')); ok(seen.size >= 1, 'des machines ajoutées apparaissent dans des programmes (' + [...seen].join(', ') + ')');
const home = mk({ equip: 'halteres_banc' });
ok(!home.program.days.some((d) => d.exercises.some((it) => NEW.includes(it.exId))), 'pas de machine à la maison');

// 2. Créer mon exercice : enregistré, retrouvé partout, jamais choisi tout seul.
const p = mk();
ok(typeof K.myEx.save(p, { n: 'x', mus: ['pecs'] }) === 'string', 'nom trop court refusé');
ok(typeof K.myEx.save(p, { n: 'Presse Hammer', mus: [] }) === 'string', 'sans muscle refusé');
const e = K.myEx.save(p, { n: '  Presse   Hammer  ', mus: ['quadriceps', 'fessiers', 'ischios', 'mollets'], k: 'machine', u: 'reps', cue: 'Siège cran 4' });
ok(e && e.id.startsWith('perso_') && e.n === 'Presse Hammer' && e.m[0] === 'quadriceps' && e.m2.length === 2 && e.p === 'squat' && e.own, 'exercice créé (3 muscles au plus, mouvement déduit)');
ok(typeof K.myEx.save(p, { n: 'presse hammer', mus: ['pecs'] }) === 'string', 'doublon de nom refusé');
ok(K.exById[e.id] === e && (e.id in K.exById), 'retrouvé par K.exById');
ok(!K.EXERCISES.includes(e), 'pas dans la base du moteur');
const regen = K.program.generate(p);
ok(!regen.days.some((d) => d.exercises.some((it) => it.exId === e.id)), 'programme automatique : jamais choisi');
ok(K.program.candidates('squat', p, 'A', true)[0] === e, 'en tête de « Ajouter un exercice »');
ok(!K.program.candidates('squat', p, 'A').includes(e), 'absent du choix automatique');
const day = p.program.days.find((d) => d.exercises.some((it) => (K.exById[it.exId] || {}).p === 'squat'));
if (day) {
  const i = day.exercises.findIndex((it) => K.exById[it.exId].p === 'squat');
  ok(K.program.alternatives(p, day, i, true).includes(e), 'proposé dans « Remplacer »');
  ok(!K.program.alternatives(p, day, i).includes(e), 'pas de remplacement automatique par lui');
}
const homeP = mk({ equip: 'poids_corps' });
const he = K.myEx.save(homeP, { n: 'Barre murale', mus: ['dos'], k: 'machine' });
ok(K.program.eqOk(he, homeP), 'son exercice passe même avec un autre matériel');

// Séance : séries enregistrées et record avec son nom.
K.db.data = { profiles: { [p.id]: p }, activeProfileId: p.id };
const it = K.mine.itemFor(p, e.id, []);
ok(it && it.exId === e.id && it.sets >= 1, 'ajout dans Mes séances');
p.program.days[0].exercises.push(Object.assign({ exId: e.id, role: 'A' }, K.program.scheme(p, 'A', e)));
ok(K.program.weeklyVolume(p.program).quadriceps > 0, 'compté dans les séries par muscle');

// 3. Modifier, retirer, remettre : rien n'est perdu.
const e2 = K.myEx.save(p, { n: 'Presse Hammer Strength', mus: ['quadriceps'], k: 'machine', u: 's' }, e.id);
ok(e2.id === e.id && e2.n === 'Presse Hammer Strength' && e2.u === 's' && p.myEx.length === 1, 'modifié sans doublon');
K.myEx.setHidden(p, e.id, true);
ok(!K.myEx.list(p).length && p.myEx.length === 1 && K.exById[e.id] && K.exById[e.id].n === 'Presse Hammer Strength', 'retiré des listes, toujours connu (historique)');
ok(!K.program.candidates('squat', p, 'A', true).some((x) => x.id === e.id), 'retiré : plus proposé');
K.myEx.setHidden(p, e.id, false);
ok(K.myEx.list(p).length === 1, 'remis');

// 4. Rechargement et anciens profils.
const again = K.profiles.normalize(JSON.parse(JSON.stringify(p)));
ok(again.myEx.length === 1 && again.myEx[0].id === e.id && again.myEx[0].n === 'Presse Hammer Strength' && again.myEx[0].u === 's', 'rechargé à l\'identique');
ok(Array.isArray(K.profiles.normalize({ name: 'Ancien' }).myEx) && K.profiles.normalize({ name: 'Ancien' }).myEx.length === 0, 'ancien profil : liste vide');
const dirty = K.myEx.normalize([{ id: 'perso_a', n: '<b>X</b>'.repeat(30), m: ['inconnu'], k: 'fusée' }, { id: 'perso_a', n: 'doublon' }, { id: 'dc_barre', n: 'pirate' }, 'rien', { id: 'perso_b', n: 'Ok', m: ['dos'], hidden: true }]);
ok(dirty.length === 2 && dirty[0].n.length <= 50 && dirty[0].m[0] === 'pecs' && dirty[0].k === 'machine' && dirty[1].hidden === true, 'données abîmées nettoyées, retirés gardés');
const before = JSON.stringify(Object.assign({}, p, { myEx: undefined }));
const p2 = K.profiles.normalize(JSON.parse(JSON.stringify(p)));
ok(JSON.stringify(Object.assign({}, p2, { myEx: undefined })) === JSON.stringify(Object.assign({}, K.profiles.normalize(JSON.parse(before)), { myEx: undefined })), 'le reste du profil ne change pas');

// 5. Branchements dans l'appli.
ok(/js\/myex\.js/.test(app('index.html')) && /js\/myex\.js/.test(app('sw.js')), 'fichier chargé et gardé hors-ligne');
ok(/candidates\(pat, p, 'A', true\)/.test(app('js/tabs/programme.js')) && /alternatives\(p, day, i, true\)/.test(app('js/tabs/seance.js')), 'listes manuelles avec mes exercices');
ok(/K\.myExUi\.manage\(\)/.test(app('js/tabs/profil.js')), 'Mes exercices dans le profil');
const v = /kinetiks-v(\d+)\.(\d+)/.exec(app('sw.js'));
ok(v && (Number(v[1]) > 0 || Number(v[2]) >= 30), 'version 0.30 ou plus');

console.log(fails ? fails + ' échec(s)' : 'v0.30 : tout est bon');
process.exit(fails ? 1 : 0);
