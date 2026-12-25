// Vérifie v0.27 : Mes séances (créer, enregistrer depuis une séance, lancer à la place ou en plus,
// sécurité, données conservées). Lancer : node tests/v027_test.js
const fs = require('fs'), path = require('path');
const K = require('./load.js')(['js/storage.js', 'js/ui.js', 'js/profiles.js', 'js/gym_tools.js', 'js/data/exercises.js', 'js/engine/program.js', 'js/engine/nutrition.js',
  'js/engine/tweaks.js', 'js/engine/perso.js', 'js/engine/sessions.js', 'js/engine/learn.js', 'js/engine/deload.js', 'js/engine/cycle.js', 'js/engine/mine.js']);
K.tabs = { scanstats: { monday: K.cycle.monday, addDays: K.nutrition.addDays } };
K.db = K.db || {}; K.db.save = () => {};
K.ui.today = () => '2026-12-08';
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };
const M = K.mine;
const mk = (o, prefs) => {
  const p = K.profiles.normalize(Object.assign({ name: 'T', id: 'u' + Math.random().toString(36).slice(2, 6), sex: 'M', age: 30, height: 178, weight: 80, style: 'hypertrophie', level: 'intermediaire', freq: 4, equip: 'salle_complete', sessions: [], weightLog: [] }, o));
  p.prefs = K.program.normalizePrefs(prefs || {});
  p.program = K.program.generate(p);
  K.profiles.active = () => p;
  return p;
};

// 1. Création : réglages du profil, rôles, limites.
const p = mk();
const items = [];
['dc_barre', 'rowing_barre', 'curl_halteres', 'gainage'].forEach((id) => { if (K.exById[id]) { const it = M.itemFor(p, id, items); if (it) items.push(it); } });
if (items.length < 3) K.EXERCISES.filter((x) => ['h_push', 'h_pull', 'biceps'].includes(x.p)).slice(0, 3).forEach((x) => items.push(M.itemFor(p, x.id, items)));
ok(items.length >= 3 && items.every((it) => it.sets >= 1 && it.min <= it.max && it.rest > 0), 'exercices réglés pour le profil');
ok(items.filter((it) => it.role === 'M').length === 1, 'un seul exercice principal');
const t = M.save(p, { name: '  Haut du corps  ', items });
ok(t && t.name === 'Haut du corps' && p.mine.length === 1 && /^[\w-]{1,20}$/.test(t.id), 'séance enregistrée');
ok(!M.save(p, { name: 'Vide', items: [] }), 'séance vide refusée');
ok(M.minutes(t) > 10, 'durée estimée');
const d = M.duplicate(p, t.id);
ok(d && d.id !== t.id && d.name.includes('copie') && p.mine.length === 2, 'dupliquer');
ok(M.remove(p, d.id) && p.mine.length === 1, 'supprimer');
t.name = 'Haut'; M.save(p, t);
ok(p.mine.length === 1 && M.get(p, t.id).name === 'Haut', 'modifier sans dupliquer');

// 2. Données conservées au rechargement (et nettoyées si abîmées).
const again = K.profiles.normalize(JSON.parse(JSON.stringify(p)));
ok(again.mine.length === 1 && again.mine[0].items.length === items.length && again.mine[0].items[0].exId === items[0].exId, 'Mes séances rechargées');
ok(K.profiles.normalize({ name: 'Ancien' }).mine.length === 0, 'ancien profil : liste vide');
const dirty = M.normalize([{ id: 'a1', name: 'X', items: [{ exId: 'dc_barre', sets: 99, min: 12, max: 8 }, { exId: '<script>' }] }, { id: 'a1', name: 'doublon', items: [] }, 'rien']);
ok(dirty.length === 1 && dirty[0].items.length === 1 && dirty[0].items[0].sets === 10 && dirty[0].items[0].max >= dirty[0].items[0].min, 'données abîmées nettoyées');

// 3. Lancer en plus : séance à part, programme intact, rien à apprendre sur le programme.
const before = JSON.stringify(p.program);
let s = K.sessions.start(p, -1, { mine: M.get(p, t.id) });
ok(s.mine === t.id && s.dayId === ('my_' + t.id).slice(0, 20) && s.dayName === 'Haut', 'séance en plus : à part de la semaine');
ok(s.items.length === items.length && s.items.every((it) => it.log.length === it.sets), 'séries prêtes');
ok(!s.plannedIds, 'pas d\'exercices « sautés » comptés pour le programme');
ok(JSON.stringify(p.program) === before, 'programme jamais modifié');
s.items.forEach((it) => it.log.forEach((l) => { l.done = true; l.kg = l.kg || 20; l.reps = l.reps || 8; }));
const saved = K.sessions.finish(p);
ok(saved && p.sessions.length === 1 && p.sessions[0].mine === t.id, 'séance enregistrée dans l\'historique');
ok(K.sessions.normalize(JSON.parse(JSON.stringify(saved)), false).mine === t.id, 'lien avec Mes séances gardé');

// 4. Charges proposées d'après l'historique.
s = K.sessions.start(p, -1, { mine: M.get(p, t.id) });
ok(s.items[0].log[0].kg >= 20, 'charge proposée d\'après la séance précédente');
p.activeSession = null;

// 5. À la place de la séance du jour : compte comme cette séance.
const day = p.program.days[0];
s = K.sessions.start(p, -1, { mine: M.get(p, t.id), replace: day.id });
ok(s.dayId === day.id && s.dayName === 'Haut', 'remplace la séance du jour');
p.activeSession = null;
const legs = { exercises: [{ exId: 'squat_barre', role: 'M' }, { exId: 'sdt_roumain', role: 'S' }].filter((x) => K.exById[x.exId]) };
ok(M.missing(M.get(p, t.id), legs).length >= 1, 'muscles prévus non travaillés signalés');

// 6. Depuis une séance faite : séries validées seulement.
const done = { dayName: 'Push', items: [{ exId: items[0].exId, role: 'M', sets: 4, min: 6, max: 8, rest: 120, rir: '1-2', log: [{ done: true }, { done: true }, { done: false }, { done: false }] }, { exId: items[1].exId, role: 'S', sets: 3, min: 8, max: 12, rest: 90, log: [{ done: false }] }] };
const fr = M.fromSession(done);
ok(fr.name === 'Push' && fr.items.length === 1 && fr.items[0].sets === 2 && fr.items[0].rest === 120, 'enregistrer depuis une séance faite');

// 7. Sécurité : âge et niveau.
const old = mk({ age: 66 });
const jump = K.EXERCISES.find((x) => x.id === 'box_jump') || K.EXERCISES.find((x) => x.id === 'squat_saute');
const tj = M.save(old, { name: 'Sauts', items: [M.itemFor(old, jump.id, []), M.itemFor(old, 'dc_barre', [])].filter(Boolean) });
ok(M.warnings(old, tj).length === 1, 'saut à 60 ans et plus signalé');
s = K.sessions.start(old, -1, { mine: tj });
ok(s.items.some((it) => it.exId === jump.id), 'exercice choisi gardé (pas retiré en douce)');
old.activeSession = null;
const deb = mk({ level: 'debutant' });
const td = M.itemFor(deb, 'dc_barre', []);
ok(td && String(td.rir) !== '0' && !/^0/.test(String(td.rir)), 'débutant : jamais à l\'échec par défaut');
const teen = mk({ age: 15 });
const tt = M.itemFor(teen, 'squat_barre', []);
ok(!tt || tt.min >= 6, 'moins de 18 ans : 6 répétitions au moins');
const blocked = K.program.candidates('power', old, 'A').map((x) => x.id);
ok(!blocked.includes('box_jump') && !blocked.includes('squat_saute'), 'sauts non proposés à 60 ans et plus');

// 8. Interface : branchements.
const src = (f) => fs.readFileSync(path.join(__dirname, '..', 'app', f), 'utf8');
ok(src('index.html').includes('js/engine/mine.js') && src('index.html').includes('js/mine_ui.js'), 'scripts chargés');
ok(src('sw.js').includes("'js/engine/mine.js'") && src('sw.js').includes("'js/mine_ui.js'"), 'fichiers gardés hors-ligne');
ok(/K\.mineUi\.card\(p\)/.test(src('js/tabs/programme.js')) && /K\.mineUi\.swapSection\(p\)/.test(src('js/tabs/today.js')), 'Entraînement et « autre séance » reliés');
ok((src('js/tabs/seance.js').match(/K\.mineUi\.saveFrom/g) || []).length === 2, 'enregistrer depuis le bilan et l\'historique');
['chevron-up', 'chevron-down', 'trash-2', 'copy', 'search'].forEach((n) => ok(src('js/data/icons.js').includes('"' + n + '"'), 'icône ' + n));

// 9. Choisir un exercice par muscle (fenêtre « Ajouter un exercice »).
{
  const vm = require('vm');
  const ctx = vm.createContext({ K, window: { K }, document: { getElementById: () => null } });
  vm.runInContext(src('js/mine_ui.js').replace(/^window\.K = window\.K \|\| \{\};/m, ''), ctx);
  const U = K.mineUi, pp = mk({ equipment: 'salle_complete' });
  K.profiles.active = () => pp;
  K.exImages = { thumb: () => '' }; K.icon = K.icon || (() => '');
  U._ed = { items: [{ exId: 'dc_barre' }] };
  U._rank = {}; let r = 0;
  Object.keys(K.PATTERNS).forEach((pat) => K.program.candidates(pat, pp, 'A').forEach((x) => { U._rank[x.id] = r++; }));
  U._groups = '';
  U._mu = 'pecs';
  const h = U.results('');
  ok(h.includes('Pour toi') && !h.includes("pick('dc_barre')"), 'muscle choisi : exercices adaptés, sans ceux déjà dans la séance');
  const pecIds = (h.split('Travaillent aussi')[0].match(/pick\('([^']+)'\)/g) || []).map((m) => m.slice(6, -2));
  ok(pecIds.length > 5 && pecIds.every((id) => (K.exById[id].m || []).includes('pecs')), 'en tête : les exercices dont c\'est le muscle principal');
  U._mu = 'epaules';
  const ep = (U.results('').match(/pick\('([^']+)'\)/g) || []).map((m) => m.slice(6, -2));
  ok(ep.length && K.exById[ep[0]].m[0] === 'epaules', 'Épaules : un exercice d\'épaules en premier');
  U._mu = 'biceps';
  ok(/Curl marteau/.test(U.results('marteau')) && !/Développé/.test(U.results('marteau')), 'muscle + recherche combinés');
  U._mu = null;
  ok(/Soulevé de terre roumain/.test(U.results('ischios')), 'la recherche trouve aussi par nom de muscle');
  ok(U.musChips().split('class="chip').length - 1 === U.PICK_MUSCLES.length + 1, 'une puce par muscle + Tous');
}

// 10. Glisser pour réorganiser + cartes dépliables.
{
  const vm = require('vm');
  const ctx = vm.createContext({ K, window: { K } });
  vm.runInContext(src('js/drag.js').replace(/^window\.K = window\.K \|\| \{\};/m, ''), ctx);
  const R = (a, f, t) => K.drag.reorder(a.slice(), f, t).join('');
  ok(R(['a', 'b', 'c', 'd'], 0, 2) === 'bcad' && R(['a', 'b', 'c', 'd'], 3, 0) === 'dabc' && R(['a', 'b'], 0, 5) === 'ab', 'réordonner une liste');
  const U = K.mineUi;
  U._ed = { items: [{ exId: 'a' }, { exId: 'b' }, { exId: 'c' }] }; U._open = 0;
  U.render = () => {};
  K.ui.haptic = () => {};
  U.drop(0, 2);
  ok(U._ed.items.map((x) => x.exId).join('') === 'bca' && U._open === 2, 'Mes séances : glisser, l\'exercice ouvert le reste');
  U.dropItem(1);
  ok(U._ed.items.length === 2, 'Mes séances : retirer un exercice');
  const pg = src('js/tabs/programme.js'), mu = src('js/mine_ui.js');
  ok(/data-drag="prog"/.test(pg) && /K\.drag\.handlers\.prog/.test(pg) && !/order-pair/.test(pg), 'Entraînement : glisser la carte à la place des flèches');
  ok(/data-drag-press="1"/.test(pg) && !/K\.drag\.handle\(/.test(pg) && /exf-num/.test(pg) && /exf-num/.test(mu), 'Entraînement : sans poignée ni flèche ; numéro hors du dessin');
  ok(/exo-fold/.test(pg) && /openHow/.test(pg) && !/pro-cue-box"><div class="label-xs" style="color:var\(--accent\);">Technique/.test(pg), 'Entraînement : carte dépliable, technique dans la fiche');
  ok(/data-drag="mine"/.test(mu) && /K\.drag\.handlers\.mine/.test(mu) && !/Monter<\/button>/.test(mu), 'Mes séances : poignée à la place de Monter / Descendre');
  ok(/open\(id, photos, extra\)/.test(src('js/data/exercise_images.js')), 'fiche du mouvement : échauffement et progression');
  ok(src('index.html').indexOf('js/drag.js') < src('index.html').indexOf('js/tabs/programme.js') && src('sw.js').includes("'js/drag.js'"), 'drag.js chargé avant les écrans et gardé hors-ligne');
  ok(src('js/data/icons.js').includes('"grip-vertical"'), 'icône de la poignée');
}

// 11. Historique repliable, eau et compléments seulement dans Nutrition
{
  const se = src('js/tabs/seance.js'), td = src('js/tabs/today.js'), nu = src('js/tabs/nutrition.js');
  // v0.37 : l'historique est devenu un calendrier (détail dans v037_test.js)
  ok(/K\.calUi\.link\(p\)/.test(se) && !/historyCard/.test(se), 'écran Séance : accès au calendrier des séances');
  ok(!/suppUi\.todayCard/.test(td), 'pas de carte eau sur l\'accueil');
  ok(/K\.suppUi\.card\(p, d\)/.test(nu), 'carte eau dans Nutrition');
}

// 12. Animations et intégration
{
  const mo = src('js/motion.js'), dr = src('js/drag.js'), mu = src('js/mine_ui.js'), pr = src('js/tabs/programme.js'), se = src('js/tabs/seance.js'), css = src('css/style.css');
  ok(/expand\(el\)/.test(mo) && /collapse\(el, done\)/.test(mo) && /foldCard\(card/.test(mo) && /glow\(el/.test(mo), 'motion : déplier, replier, carte, reflet');
  ok(/if \(!el \|\| this\.reduced\(\)/.test(mo) && /!el\.animate\) \{ if \(done\) done\(\); return; \}/.test(mo), 'animations coupées si « Réduire les animations »');
  ok(/_settle\(/.test(dr) && /'pressing'/.test(dr) && /scale\(1\.03\)/.test(dr), 'glisser : appui, soulèvement, pose');
  ok(/K\.motion\.foldCard/.test(pr) && /K\.motion\.foldCard/.test(mu), 'cartes déroulées (Entraînement et éditeur)');
  ok(/kinetiks_dragHint/.test(pr) && /Appui long sur un exercice/.test(pr) && /this\.hintDone\(\)/.test(pr), 'astuce du glisser, effacée au 1er déplacement');
  ok(/Ma séance<\/span>/.test(fs.readFileSync(path.join(__dirname, '../app/js/tabs/history_cal.js'), 'utf8')), 'calendrier : pastille Ma séance');
  ok(/Technique et progression/.test(pr) && /'Technique<\/button>'/.test(mu), 'libellés de la fiche harmonisés');
  ok(/prefers-reduced-motion: reduce\) \{ \.exo-fold\.pressing/.test(css), 'CSS : animations coupées si demandé');
}

console.log(fails ? fails + ' échec(s)' : 'v0.27 : tout est OK');
process.exit(fails ? 1 : 0);
