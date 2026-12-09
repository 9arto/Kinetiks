// Vérifie v0.23 : « Régénérer » change vraiment le programme (principaux gardés) ; séance en cours :
// remplacer, temps de repos, supersets (séparer, associer), remettre à zéro, retirer un exercice.
const load = require('./load');
const K = load(['js/storage.js', 'js/ui.js', 'js/profiles.js', 'js/gym_tools.js', 'js/data/exercises.js', 'js/engine/program.js', 'js/engine/sessions.js', 'js/engine/learn.js', 'js/motion.js', 'js/tabs/seance.js']);
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };
K.db.load();
const ids = (prog) => prog.days.map((d) => d.exercises.map((e) => e.exId));

// 1. Régénérer : même résultat sans décalage (rien ne change pour les programmes existants) ;
//    avec décalage, les principaux restent, au moins un secondaire / accessoire change.
let changed = 0, total = 0;
for (const style of ['force', 'hypertrophie', 'mixte', 'remise_forme']) for (const level of ['debutant', 'intermediaire', 'avance']) for (const freq of [2, 3, 4, 5]) for (const equip of ['salle_complete', 'halteres']) {
  const p = K.profiles.create({ name: 'x', sex: 'H', age: 30, height: 180, weight: 80, level, freq, style, equip });
  let a; try { a = K.program.generate(p); } catch (e) { continue; }
  const a0 = K.program.generate(p, { shift: 0 }), b = K.program.generate(p, { shift: 1 });
  total++;
  ok(JSON.stringify(ids(a)) === JSON.stringify(ids(a0)), 'sans décalage : programme identique (' + style + ' ' + level + ' ' + freq + ')');
  ok(!a.shift && b.shift === 1, 'décalage enregistré dans le programme');
  ok(b.days.length === a.days.length, 'même nombre de séances');
  const mainsA = a.days.map((d) => d.exercises.filter((e) => e.role === 'M').map((e) => e.exId).join());
  const mainsB = b.days.map((d) => d.exercises.filter((e) => e.role === 'M').map((e) => e.exId).join());
  ok(JSON.stringify(mainsA) === JSON.stringify(mainsB), 'principaux inchangés (' + style + ' ' + level + ' ' + freq + ' ' + equip + ')');
  ok(b.days.every((d) => new Set(d.exercises.map((e) => e.exId)).size === d.exercises.length), 'pas de doublon dans une séance');
  if (JSON.stringify(ids(a)) !== JSON.stringify(ids(b))) changed++;
}
ok(changed >= total * 0.9, 'régénérer change le programme dans presque tous les cas (' + changed + ' / ' + total + ')');
ok(K.program.generate(K.profiles.create({ name: 'x', sex: 'H', age: 30, height: 180, weight: 80, level: 'intermediaire', freq: 3, style: 'mixte', equip: 'salle_complete' }), { shift: -4 }).shift === undefined, 'décalage négatif ignoré');

// 2. Séance en cours : stubs de l'interface.
const toasts = [];
K.ui.closeSheet = () => {}; K.ui.openSheet = () => {}; K.ui.toast = (m) => toasts.push(m); K.ui.haptic = () => {};
K.app = { render() {} }; K.state = {}; K.exImages = { thumb: () => '', drawing: () => null };
K.tabs.programme = { fmtRest: (r) => Math.floor(r / 60) + ':' + String(r % 60).padStart(2, '0') };
const p = K.profiles.create({ name: 'S', sex: 'H', age: 30, height: 180, weight: 80, level: 'intermediaire', freq: 4, style: 'hypertrophie', equip: 'salle_complete' });
p.program = K.program.generate(p);
K.profiles.active = () => p;
const s = K.sessions.start(p, 0);
const S = K.tabs.seance;
ok(s.items.length >= 4, 'séance de test');

// Remplacer : même muscles, séries gardées, nom à jour, séance seulement.
const i0 = s.items.findIndex((it) => it.role !== 'M');
const before = s.items[i0];
const progIds = JSON.stringify(ids(p.program));
const alt = K.program.alternatives(p, { exercises: s.items.map((x) => ({ exId: x.exId, role: x.role })) }, i0)[0];
ok(alt, 'au moins une alternative');
before.log[0].done = true;
S.replace(i0, alt.id);
const now = s.items[i0];
ok(now.exId === alt.id && now.name === K.exById[alt.id].n, 'exercice remplacé');
ok(now.log.length === before.log.length && now.log.every((l) => !l.done), 'même nombre de séries, à refaire');
ok(JSON.stringify(ids(p.program)) === progIds, 'programme inchangé (cette séance seulement)');
S.replace(i0, 'n_existe_pas');
ok(s.items[i0].exId === alt.id, 'exercice inconnu refusé');

// Temps de repos
S.setRest(0, 150);
ok(s.items[0].rest === 150, 'repos changé');
S.setRest(0, 7);
ok(s.items[0].rest === 150, 'valeur hors liste refusée');

// Supersets : associer, repos commun, séparer, changer de partenaire.
const [a1, b1, c1] = [1, 2, 3];
S.linkSs(a1, c1);
ok(s.items[a1].ss && s.items[a1].ss === s.items[c1].ss && s.items[a1].ssPos === 1 && s.items[c1].ssPos === 2, 'superset créé (ordre de la séance)');
S.setRest(c1, 90);
ok(s.items[a1].rest === 90 && s.items[c1].rest === 90, 'repos commun au superset');
S.linkSs(a1, b1);
ok(s.items[a1].ss === s.items[b1].ss && !s.items[c1].ss, 'changement de partenaire : l\'ancien sort du superset');
ok(s.items.filter((x) => x.ss).length === 2, 'une seule paire');
S.unlinkSs(b1);
ok(!s.items.some((x) => x.ss || x.ssPos), 'superset séparé');

// Remettre à zéro : séries décochées, valeurs gardées.
s.items[0].log.forEach((l) => { l.done = true; l.kg = 42; });
S.resetItem(0);
ok(s.items[0].log.every((l) => !l.done && l.kg === 42), 'remis à zéro, charges gardées');

// Retirer : l'exercice disparaît, le partenaire de superset redevient seul.
S.linkSs(1, 2);
const n = s.items.length, gone = s.items[1].exId;
S.removeItem(1);
ok(s.items.length === n - 1 && !s.items.some((x) => x.exId === gone && x === s.items[1] && x.ss), 'exercice retiré');
ok(!s.items.some((x) => x.ss), 'partenaire du superset retiré redevient seul');
while (s.items.length > 1) S.removeItem(0);
S.removeItem(0);
ok(s.items.length === 1, 'le dernier exercice ne peut pas être retiré');

// v0.30.2 : ajouter un exercice pendant la séance (en fin de séance, programme inchangé, séries prêtes).
const nb = s.items.length, prog2 = JSON.stringify(ids(p.program));
const extra = K.EXERCISES.find((e) => e.p === 'biceps' && !s.items.some((x) => x.exId === e.id));
S.addEx(extra.id);
const added = s.items[s.items.length - 1];
ok(s.items.length === nb + 1 && added.exId === extra.id && added.name === extra.n, 'exercice ajouté en fin de séance');
ok(added.role === 'A' && added.log.length >= 1 && added.log.every((l) => !l.done && l.reps > 0), 'séries prêtes à remplir');
ok(JSON.stringify(ids(p.program)) === prog2, 'programme inchangé après ajout');
S.addEx('n_existe_pas');
ok(s.items.length === nb + 1, 'exercice inconnu refusé (ajout)');
// La séance modifiée s'enregistre normalement.
ok(K.sessions.normalize ? !!K.sessions.normalize(JSON.parse(JSON.stringify(s))) : true, 'séance modifiée valide');

console.log(fails ? fails + ' échec(s)' : 'v0.23 séance en cours et régénérer : tout est bon');
process.exit(fails ? 1 : 0);
