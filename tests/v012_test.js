// v0.12 : envies de la semaine, retouches « cette séance seulement », propositions du coach. Lancer : node tests/v012_test.js
const K = require('./load.js')(['js/storage.js', 'js/ui.js', 'js/profiles.js', 'js/data/exercises.js', 'js/engine/program.js', 'js/engine/sessions.js', 'js/engine/tweaks.js']);
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };
K.db = K.db || {}; K.db.save = () => {};
const T = K.tweaks;
const mk = (o) => { const p = K.profiles.normalize(Object.assign({ name: 'T', style: 'hypertrophie', level: 'intermediaire', freq: 4, equip: 'salle_complete' }, o)); p.program = K.program.generate(p); return p; };
const ids = (prog) => prog.days.map((d) => d.exercises.map((e) => e.exId));
const total = (prog, f) => prog.days.reduce((a, d) => a + d.exercises.reduce((b, e) => b + f(e), 0), 0);

// 1. Sans retouche : programme inchangé (même objet).
let p = mk();
ok(T.effective(p) === p.program, 'sans retouche → p.program');
const before = JSON.stringify(p.program);

// 2. Chaque envie, sur tous les profils : programme valide et p.program jamais modifié.
let checked = 0;
for (const style of ['hypertrophie', 'force', 'heavyduty', 'calisthenie', 'longevite', 'athletique'])
  for (const level of ['debutant', 'intermediaire', 'avance'])
    for (const freq of [2, 3, 4, 5, 6])
      for (const equip of ['salle_complete', 'halteres_banc', 'poids_corps']) {
        const q = mk({ style, level, freq, equip, prefs: { pains: level === 'avance' ? ['genou'] : [] } });
        const snap = JSON.stringify(q.program);
        T.wishesFor(q).forEach((w) => {
          T.setWish(q, w.key);
          const e = T.effective(q);
          const tag = [style, level, freq, equip, w.key].join('/');
          ok(e.wish === w.key && e.days.length && e.days.every((d) => d.exercises.length >= 3), 'séances non vides ' + tag);
          const blocked = K.program.blocked(q), eq = K.program.allowedEq(w.key === 'maison' ? Object.assign({}, q, { equip: 'poids_corps' }) : w.key === 'halteres' ? Object.assign({}, q, { equip: 'halteres_banc' }) : q);
          ok(e.days.every((d) => d.exercises.every((x) => K.exById[x.exId] && !blocked.has(x.exId) && eq.includes(K.exById[x.exId].eq))), 'exercices autorisés ' + tag);
          ok(e.days.every((d) => new Set(d.exercises.map((x) => x.exId)).size === d.exercises.length), 'pas de doublon ' + tag);
          checked++;
        });
        T.setWish(q, null);
        ok(JSON.stringify(q.program) === snap && T.effective(q) === q.program, 'programme de fond intact ' + [style, level, freq, equip].join('/'));
      }
console.log(checked + ' semaines avec envie vérifiées');

// 3. Effets attendus.
p = mk();
const before3 = JSON.stringify(p.program);
T.setWish(p, 'bras');
const armBase = p.program.days.reduce((a, d) => a + d.exercises.filter((e) => ['biceps', 'triceps'].includes(K.exById[e.exId].p)).length, 0);
const armWish = T.effective(p).days.reduce((a, d) => a + d.exercises.filter((e) => ['biceps', 'triceps'].includes(K.exById[e.exId].p)).length, 0);
ok(armWish >= armBase + 2, 'plus de bras : ' + armBase + ' → ' + armWish);
T.setWish(p, 'motive'); ok(total(T.effective(p), (e) => e.role === 'M' ? e.sets : 0) > total(p.program, (e) => e.role === 'M' ? e.sets : 0), 'motivée : + séries principales');
T.setWish(p, 'leger'); ok(total(T.effective(p), (e) => e.sets) < total(p.program, (e) => e.sets), 'légère : − séries');
T.setWish(p, 'nouveau');
const nv = T.effective(p);
ok(nv.days.every((d, i) => d.exercises.every((e, j) => e.role !== 'M' || e.exId === p.program.days[i].exercises[j].exId)), 'nouveauté : principaux gardés');
ok(nv.days.some((d, i) => d.exercises.some((e, j) => e.exId !== p.program.days[i].exercises[j].exId)), 'nouveauté : accessoires changés');
T.setWish(p, 'moins'); ok(T.effective(p).days.length === 2, 'moins de jours : 2 séances');
T.setWish(p, 'maison'); ok(T.effective(p).days.every((d) => d.exercises.every((e) => K.exById[e.exId].eq === 'P')), 'maison : poids du corps');
T.setWish(p, 'jambes'); ok(T.activeWish(p) === 'jambes', 'envie active');
// Semaine suivante : l'envie expire.
p.weekWish.monday = '2020-01-06';
ok(T.activeWish(p) === null && T.effective(p) === p.program, 'envie périmée ignorée');
ok(JSON.stringify(p.program) === before3, 'p.program jamais modifié');

// 4. Retouche « cette séance seulement ».
p = mk();
const d0 = p.program.days[0];
const alt = K.program.alternatives(p, d0, 1)[0];
const list = d0.exercises.map((e, i) => (i === 1 ? Object.assign({}, e, { exId: alt.id }) : e));
ok(T.setEdit(p, d0.id, list, 'once', 'user'), 'retouche enregistrée');
ok(T.effective(p).days[0].exercises[1].exId === alt.id && T.effective(p).days[0].edited === 'once', 'retouche visible');
ok(p.program.days[0].exercises[1].exId !== alt.id, 'programme de fond intact');
const s = K.sessions.start(p, 0);
ok(s.items[1].exId === alt.id, 'la séance démarrée suit la retouche');
s.items.forEach((it) => it.log.forEach((l) => { l.done = true; l.reps = 8; }));
K.sessions.finish(p);
ok(!p.dayEdits[d0.id] && T.effective(p) === p.program, 'retouche effacée après la séance');
// Données piégées : nettoyées.
ok(!T.setEdit(p, d0.id, [{ exId: 'inconnu' }], 'once'), 'exercice inconnu refusé');
T.setEdit(p, d0.id, [{ exId: 'dc_barre', role: 'M', sets: 99, min: -3, max: 500, rir: '<b>' }], 'once');
const it = p.dayEdits[d0.id].exercises[0];
ok(it.sets === 8 && it.min === 1 && it.max === 60 && it.rir !== '<b>', 'valeurs bornées ' + JSON.stringify(it));
const norm = K.profiles.normalize(JSON.parse(JSON.stringify(Object.assign({}, p, { weekWish: { key: 'bras', monday: T.monday() }, coachLog: [{ role: 'model', text: 'x', prop: { scope: 'once', changes: [] }, propState: 'zzz' }] }))));
ok(norm.weekWish.key === 'bras' && norm.dayEdits[d0.id] && norm.coachLog[0].propState === 'pending', 'champs conservés par la normalisation');

// Douleur : exercice à risque refusé même si le matériel est là.
{ const q = mk({ prefs: { pains: ['epaule'] } }); const r = T.validate(q, { portee: 'seance', changes: [{ op: 'ajouter', jour: 'd0', ex: 'dm_barre' }] }); ok(!r.ok && /douleur/.test(r.errors[0]), 'douleur refusée ' + JSON.stringify(r.errors)); }

// 5. Propositions du coach.
p = mk();
const dA = p.program.days[0];
const exA = dA.exercises[dA.exercises.length - 1].exId;
const txt = 'Voilà.\n```kinetiks\n{"portee":"seance","resume":"plus d\'épaules","changes":[{"op":"remplacer","jour":"' + dA.id + '","de":"' + exA + '","par":"elev_lat_poulie"},{"op":"series","jour":"' + dA.id + '","ex":"' + dA.exercises[0].exId + '","n":3}]}\n```';
const x = T.extract(txt);
ok(x.text === 'Voilà.' && x.raw && x.raw.changes.length === 2, 'bloc extrait du texte');
let v = T.validate(p, x.raw);
ok(v.ok && v.prop.changes.length === 2 && T.describe(p, v.prop).length === 2, 'proposition valide ' + JSON.stringify(v.errors));
T.applyProposal(p, v.prop);
const e0 = T.effective(p).days[0];
ok(e0.exercises.some((e) => e.exId === 'elev_lat_poulie') && e0.exercises[0].sets === 3 && e0.editedBy === 'coach', 'proposition appliquée');
// Refus : inventé, matériel absent, douleur, séance vidée.
const home = mk({ equip: 'poids_corps', prefs: { pains: ['epaule'] } });
v = T.validate(home, { portee: 'seance', changes: [{ op: 'ajouter', jour: 'd0', ex: 'squat_magique' }, { op: 'ajouter', jour: 'd0', ex: 'presse' }, { op: 'ajouter', jour: 'd0', ex: 'dm_barre' }] });
ok(!v.ok && v.errors.length >= 3 && v.errors.some((e) => /inconnu/.test(e)) && v.errors.filter((e) => /matériel/.test(e)).length === 2, 'inventé / matériel refusés ' + JSON.stringify(v.errors));
v = T.validate(p, { portee: 'seance', changes: p.program.days[1].exercises.map((e) => ({ op: 'retirer', jour: p.program.days[1].id, ex: e.exId })) });
ok(!v.ok && v.errors.includes('une séance se retrouverait vide'), 'séance vide refusée');
v = T.validate(p, { portee: 'semaine', envie: 'bras', changes: [] });
ok(v.ok && v.prop.wish === 'bras', 'envie proposée par le coach');
ok(T.validate(p, null).ok === false && T.validate(p, { changes: [{ op: 'rm -rf' }] }).ok === false, 'données illisibles refusées');
ok(T.extract('pas de bloc').raw === null && T.extract('```kinetiks\n{cassé\n```').raw === null, 'bloc absent ou cassé');
ok(T.coachContext(p).includes('d0 =') && T.coachContext(p).includes('elev_lat_poulie='), 'contexte pour le coach');

// Semaine « Pas ma salle » : le coach ne peut pas proposer de barre, et la liste envoyée suit ce matériel.
{ const q = mk(); T.setWish(q, 'maison'); const d = T.effective(q).days[0];
  const r = T.validate(q, { portee: 'seance', changes: [{ op: 'ajouter', jour: d.id, ex: 'squat_barre' }] });
  ok(!r.ok && /matériel/.test(r.errors.join()), 'semaine maison : barre refusée ' + JSON.stringify(r.errors));
  ok(!T.coachContext(q).includes('squat_barre='), 'semaine maison : liste sans barre'); }

console.log(fails ? fails + ' échec(s)' : 'v0.12 : tout est OK');
process.exitCode = fails ? 1 : 0;
