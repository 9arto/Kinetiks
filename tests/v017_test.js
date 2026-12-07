// Vérifie : sauvegarde en ligne v0.17.0 (compression, état, retour en arrière après restauration).
const load = require('./load');
const K = load(['js/storage.js', 'js/ui.js', 'js/profiles.js', 'js/gym_tools.js', 'js/data/exercises.js', 'js/engine/program.js', 'js/engine/sessions.js', 'js/engine/deload.js', 'js/tabs/stats.js', 'js/body.js', 'js/data/ciqual.js', 'js/engine/nutrition.js', 'js/engine/foods.js', 'js/food.js', 'js/health.js', 'js/engine/supp.js', 'js/backup.js', 'js/mydishes.js', 'js/data/gamelle.js', 'js/engine/goals.js', 'js/engine/month.js']);
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };
K.ui.toast = () => {};

(async () => {
  K.db.load();
  const p = K.profiles.create({ name: 'Sauvé', sex: 'F', age: 35, height: 168, weight: 62, bf: null, level: 'debutant', freq: 3, style: 'hypertrophie', equip: 'salle_complete' });
  p.program = K.program.generate(p);
  // Historique réaliste : 300 séances (≈ 2 ans) de 5 exercices × 4 séries.
  const d0 = new Date('2025-01-01T12:00:00');
  for (let i = 0; i < 300; i++) {
    const day = p.program.days[i % p.program.days.length];
    const date = new Date(d0.getTime() + i * 2.4 * 86400000).toISOString().slice(0, 10);
    p.sessions.push({ id: 's' + i, date, startedAt: date + 'T18:00:00.000Z', endedAt: date + 'T19:05:00.000Z', dayName: day.name,
      items: day.exercises.slice(0, 5).map((it) => ({ exId: it.exId, name: it.exId, sets: [1, 2, 3, 4].map((n) => ({ kg: 40 + (i % 20), reps: 8 + (n % 3), done: true })) })) });
  }
  K.db.data.profiles[p.id] = p; K.db.data.activeProfileId = p.id;
  K.db.data = K.db.normalize(JSON.parse(JSON.stringify(K.db.data))); K.db.save(); // comme après un rechargement
  const json = JSON.stringify(K.db.data);

  // 1. Compression : aller-retour exact, et nettement plus petit.
  ok(K.backup.canPack(), 'compression disponible');
  const gz = await K.backup.pack(json);
  const back = await K.backup.unpack(gz);
  ok(back === json, 'aller-retour identique');
  ok(gz.length < json.length / 4, 'au moins 4 fois plus petit : ' + json.length + ' → ' + gz.length);
  ok(json.length > 900000 || gz.length < 900000, 'taille OK');
  console.log('  300 séances : ' + Math.round(json.length / 1024) + ' Ko → ' + Math.round(gz.length / 1024) + ' Ko compressé');
  // Gros texte (accents, emojis) : aller-retour sans casse.
  const weird = 'Crème brûlée « œuf » 🏋️ ' + 'é'.repeat(70000);
  ok(await K.backup.unpack(await K.backup.pack(weird)) === weird, 'accents et caractères spéciaux gardés');

  // 2. Restauration : copie d'avant gardée, retour en arrière possible.
  const before = JSON.stringify(K.db.data);
  const other = JSON.parse(json);
  other.profiles[p.id].name = 'Version cloud';
  other.profiles[p.id].sessions = other.profiles[p.id].sessions.slice(0, 10);
  ok(K.backup.importText(JSON.stringify(other)) === 1 && K.db.data.profiles[p.id].name === 'Version cloud', 'restauration appliquée');
  const info = K.backup.snapshotInfo();
  ok(info && info.n === 1, 'copie d\'avant gardée : ' + JSON.stringify(info));
  ok(K.backup.undoRestore() && JSON.stringify(K.db.data.profiles[p.id]) === JSON.stringify(JSON.parse(before).profiles[p.id]), 'retour en arrière : données d\'avant identiques');
  ok(!K.backup.snapshotInfo(), 'copie effacée après le retour');

  // 3. Ancienne sauvegarde (texte non compressé) toujours lisible.
  ok(K.backup.importText(json) === 1 && K.db.data.profiles[p.id].sessions.length === JSON.parse(json).profiles[p.id].sessions.length, 'ancienne sauvegarde lisible');

  // ---------- v0.17.1 : Mes plats ----------
  const M = K.myDishes, today = K.ui.today();
  const q = K.profiles.create({ name: 'Cuisinier', sex: 'M', age: 30, height: 180, weight: 80, bf: null, level: 'intermediaire', freq: 4, style: 'hypertrophie', equip: 'salle_complete' });
  ok(!('dishes' in K.profiles.normalize(JSON.parse(JSON.stringify(q))).food), 'profil sans plat : rien d\'ajouté aux données');
  ok(typeof M.save(q, { name: '', n: 4, items: [{ name: 'x', g: 1 }] }) === 'string' && typeof M.save(q, { name: 'Bolo', n: 4, items: [] }) === 'string' && typeof M.save(q, { name: 'Bolo', n: 0, items: [{ name: 'x', g: 1 }] }) === 'string', 'plat incomplet refusé');
  const pates = K.foods.search('pates', 1)[0], boeuf = K.foods.search('boeuf hache', 1)[0];
  const it = (prod, g) => Object.assign({ name: prod.name, g }, K.food.portion(prod.per, g));
  const d = M.save(q, { name: 'Bolognaise <b>maison</b>', n: 4, items: [it(pates, 400), it(boeuf, 500), { name: 'Huile', g: 20, kcal: 180, prot: 0, carb: 0, fat: 20 }] });
  ok(typeof d === 'object' && d.name === 'Bolognaise bmaison/b' && d.items.length === 3, 'plat enregistré et nom nettoyé : ' + (d && d.name));
  const tot = M.totals(d), v = M.portion(d);
  ok(Math.abs(v.kcal - tot.kcal / 4) <= 1 && Math.abs(v.prot - tot.prot / 4) <= 0.1, '1 portion = total / 4');
  const prod = M.product(d);
  ok(K.foods.isDish(prod) && prod.mine === d.id, 'Mon plat compté en portions');
  const e1 = K.food.add(q, prod, prod.serving * 1.5, today);
  ok(Math.abs(e1.kcal - v.kcal * 1.5) <= 1 && Math.abs(e1.prot - v.prot * 1.5) <= 0.3 && K.food.qtyLabel(e1) === '1,5 portions', '1,5 portion au journal : ' + JSON.stringify(e1) + ' ' + K.food.qtyLabel(e1));
  ok(M.search(q, 'bolo').length === 1 && M.search(q, 'BOLOGNAISE maison').length === 1 && M.search(q, 'chili').length === 0, 'recherche dans mes plats');
  // Modifier le plat ne change pas le journal.
  const kcalBefore = e1.kcal;
  const d2 = M.save(q, Object.assign({}, d, { n: 2 }));
  ok(d2.id === d.id && M.list(q).length === 1 && Math.abs(M.portion(d2).kcal - tot.kcal / 2) <= 1, 'plat modifié (2 portions)');
  ok(K.food.entries(q, today)[0].kcal === kcalBefore, 'journal inchangé après modification du plat');
  // Rechargement : plats gardés à l'identique ; données piégées nettoyées.
  const back2 = K.profiles.normalize(JSON.parse(JSON.stringify(q)));
  ok(JSON.stringify(back2.food.dishes) === JSON.stringify(q.food.dishes) && JSON.stringify(back2.food.days) === JSON.stringify(q.food.days), 'plats gardés au rechargement');
  const evil = M.normalize([{ id: '<x>', name: '<script>', n: 999, items: [{ name: 'a', g: -5, kcal: 'abc' }, null, { g: 3 }] }, { name: '' }, 'x', { id: 'd_a', name: 'A', n: 2 }, { id: 'd_a', name: 'B', n: 2 }]);
  ok(evil.length === 3 && evil[0].name === 'script' && evil[0].n === 1 && evil[0].items.length === 1 && evil[0].items[0].g === 0 && evil[1].id !== evil[2].id, 'données piégées nettoyées : ' + JSON.stringify(evil));
  for (let i = 0; i < 40; i++) M.save(q, { name: 'Plat ' + i, n: 1, items: [{ name: 'x', g: 1, kcal: 1 }] });
  ok(M.list(q).length === 30 && typeof M.save(q, { name: 'Un de trop', n: 1, items: [{ name: 'x', g: 1 }] }) === 'string', '30 plats maximum');
  ok(M.remove(q, d.id) && !M.find(q, d.id) && K.food.entries(q, today).length === 1, 'plat supprimé, journal gardé');
  // Plats inclus dans la sauvegarde.
  K.db.data.profiles[q.id] = q; K.db.save();
  const j2 = JSON.stringify(K.db.data);
  ok(JSON.parse(j2).profiles[q.id].food.dishes.length === 29, 'plats dans la sauvegarde');

  // ---------- v0.17.2 : objectifs chiffrés ----------
  const G = K.goals;
  const add = (d, n) => G._addDays(d, n);
  const r = K.profiles.create({ name: 'Objectif', sex: 'M', age: 30, height: 180, weight: 90, bf: null, level: 'intermediaire', freq: 3, style: 'force', equip: 'salle_complete' });
  ok(Array.isArray(K.profiles.normalize(JSON.parse(JSON.stringify(r))).goals) && K.profiles.normalize(JSON.parse(JSON.stringify(r))).goals.length === 0, 'profil sans objectif : liste vide');
  ok(typeof G.add(r, { kind: 'lift', exId: 'dc_barre', name: 'Développé couché', kg: 100, reps: 1 }, today) === 'string', 'objectif refusé sans séance sur l\'exercice');
  // Développé couché : 80 kg × 5 il y a 6 semaines, +1,25 kg par semaine (2 séances / semaine).
  const sess = (date, kg, reps) => ({ id: 'b' + date, date, startedAt: date + 'T18:00:00.000Z', endedAt: date + 'T19:00:00.000Z', dayName: 'Haut',
    items: [{ exId: 'dc_barre', name: 'Développé couché', log: [{ kg, reps, done: true }, { kg: kg - 10, reps: 8, done: true }] }] });
  r.sessions = [];
  for (let w = 6; w >= 1; w--) { r.sessions.push(sess(add(today, -w * 7), 80 + (6 - w) * 1.25, 5)); r.sessions.push(sess(add(today, -w * 7 + 3), 80 + (6 - w) * 1.25, 5)); }
  ok(G.est(100, 1) === 100 && G.est(80, 5) === K.sessions.e1rm(80, 5), '1RM estimé : 1 rep = charge réelle');
  const g1 = G.add(r, { kind: 'lift', exId: 'dc_barre', name: 'Développé couché', kg: 110, reps: 1, due: add(today, 120) }, today);
  ok(typeof g1 === 'object' && g1.target === 110 && Math.abs(g1.start - G.est(86.25, 5)) < 0.2, 'objectif 110 × 1 enregistré, départ = record : ' + JSON.stringify(g1));
  let st = G.status(r, g1, today);
  ok(st.state === 'ontrack' && st.eta > today && st.eta < add(today, 200) && st.perWeek > 1 && st.perWeek < 2, 'projection : date estimée ' + JSON.stringify(st));
  // Vérif. de la droite : ~1,46 kg/sem de 1RM estimé (1,25 × 1,167) → (100 − record) / pente.
  const expDays = Math.ceil((110 - g1.start) / (1.25 * (1 + 5 / 30) / 7));
  ok(Math.abs(G._days(today, st.eta) - expDays) <= 10, 'date cohérente avec la pente : ' + G._days(today, st.eta) + ' j vs ' + expDays);
  ok(!st.late, 'dans les temps pour la date choisie');
  const tight = G.normalize([Object.assign({}, g1, { due: add(today, 20) })])[0];
  ok(G.status(r, tight, today).late, 'date trop proche : signalée');
  // Moins de 4 semaines de données : pas de date.
  const young = JSON.parse(JSON.stringify(r)); young.sessions = young.sessions.slice(-5);
  ok(G.status(young, g1, today).state === 'early' && !G.status(young, g1, today).eta, 'moins de 4 semaines : pas de date');
  // Stagnation : 4 semaines au même niveau.
  const flat = JSON.parse(JSON.stringify(r));
  flat.sessions = [sess(add(today, -50), 85, 5), sess(add(today, -40), 86, 5), sess(add(today, -20), 85, 5), sess(add(today, -12), 85, 5), sess(add(today, -4), 84, 5)];
  const sf = G.status(flat, g1, today);
  ok(sf.stalled && (sf.state === 'flat' || sf.state === 'far'), 'stagnation détectée : ' + JSON.stringify(sf));
  // Objectif atteint.
  ok(G.check(r, today).length === 0, 'pas encore atteint');
  r.sessions.push(sess(today, 110, 1));
  const fresh = G.check(r, today);
  ok(fresh.length === 1 && fresh[0].doneAt === today && G.unseen(r).length === 1 && G.status(r, g1, today).state === 'done', 'objectif atteint détecté');
  // 3 objectifs en cours max ; poids de corps.
  r.weightLog = [];
  for (let i = 42; i >= 0; i -= 3) r.weightLog.push({ date: add(today, -i), kg: Math.round((90 - (42 - i) * 0.07) * 10) / 10 }); // −0,5 kg/sem
  const gw = G.add(r, { kind: 'weight', target: 85 }, today);
  ok(typeof gw === 'object' && G.down(gw) && gw.start < 87.5 && gw.start > 86.5, 'objectif de poids : départ = moyenne 7 j : ' + gw.start);
  const sw = G.status(r, gw, today);
  ok(sw.state === 'ontrack' && Math.abs(sw.perWeek + 0.49) < 0.1, 'poids : ~−0,5 kg/sem ' + JSON.stringify(sw));
  ok(typeof G.add(r, { kind: 'weight', target: 89 }, today) === 'object' && typeof G.add(r, { kind: 'weight', target: 80 }, today) === 'object', '2e et 3e objectifs');
  ok(typeof G.add(r, { kind: 'weight', target: 70 }, today) === 'string', '4e objectif en cours refusé');
  ok(typeof G.add(r, { kind: 'weight', target: 86 }, today) === 'string' || G.active(r).length === 3, 'toujours 3 en cours');
  // Rechargement + données piégées.
  const rb = K.profiles.normalize(JSON.parse(JSON.stringify(r)));
  ok(JSON.stringify(rb.goals) === JSON.stringify(r.goals), 'objectifs gardés au rechargement');
  const ev = G.normalize([{ kind: 'lift', exId: '<x>', kg: 100 }, { kind: 'weight', target: 9999 }, { kind: 'hack' }, { kind: 'lift', exId: 'sq', kg: 120, reps: 99, name: '<b>Squat</b>' }, null]);
  ok(ev.length === 1 && ev[0].reps === 1 && ev[0].name === 'bSquat/b' && ev[0].target === 120, 'objectifs piégés nettoyés : ' + JSON.stringify(ev));
  ok(G.remove(r, gw.id) && G.active(r).length === 2, 'objectif retiré');

  // ---------- Bilan du mois + messages du Club (v0.17.3) ----------
  const Mo = K.month;
  ok(Mo.prev('2026-01-03') === '2025-12' && Mo.prev('2026-12-07') === '2026-11' && Mo.label('2026-11') === 'novembre 2026', 'mois précédent et nom');
  const m = K.profiles.create({ name: 'Mois', sex: 'H', age: 30, height: 180, weight: 82, bf: null, level: 'intermediaire', freq: 3, style: 'hypertrophie', equip: 'salle_complete' });
  const ms = (id, date, items) => ({ id, date, startedAt: date + 'T18:00:00.000Z', endedAt: date + 'T19:00:00.000Z', dayName: 'X', items });
  const mit = (exId, name, kg, reps) => ({ exId, name, log: [{ kg, reps, done: true }, { kg, reps, done: false }] });
  m.sessions = [ms('o1', '2026-10-20', [mit('dc_barre', 'Développé couché', 80, 5), mit('sq', 'Squat', 100, 5)]),
    ms('n1', '2026-11-03', [mit('dc_barre', 'Développé couché', 85, 5), mit('sq', 'Squat', 95, 5)]),
    ms('n2', '2026-11-05', [mit('dc_barre', 'Développé couché', 82.5, 5), mit('row', 'Rowing', 60, 10)]),
    ms('n3', '2026-11-18', [mit('sq', 'Squat', 100, 5)]),
    ms('d1', '2026-12-02', [mit('dc_barre', 'Développé couché', 90, 5)])];
  m.goals = [{ id: 'g_a', kind: 'lift', exId: 'dc_barre', name: 'Développé couché', kg: 85, reps: 5, target: 99, start: 93, doneAt: '2026-11-03', seen: true },
    { id: 'g_b', kind: 'weight', target: 80, start: 82, doneAt: '2026-10-01' }];
  const su = Mo.summary(m, '2026-11');
  ok(su.sessions === 3 && su.weeks === 2 && su.minutes === 180 && su.sets === 5 && su.volume === Math.round(85 * 5 + 95 * 5 + 82.5 * 5 + 60 * 10 + 100 * 5), 'chiffres du mois : ' + JSON.stringify(su));
  ok(su.prs.length === 1 && su.prs[0].name === 'Développé couché barre' && su.prs[0].kg === 85, 'records : battus seulement (squat égalé et rowing nouveau exclus) ' + JSON.stringify(su.prs));
  ok(su.goals.length === 1 && su.goals[0].id === 'g_a', 'objectifs atteints dans le mois');
  ok(Mo.due(m, '2026-12-01') === '2026-11' && Mo.due(m, '2026-12-07') === '2026-11' && Mo.due(m, '2026-12-08') === null, 'bilan proposé du 1er au 7');
  ok(Mo.due(m, '2026-10-03') === null, 'pas de bilan si aucune séance le mois d\'avant');
  Mo.markSeen(m, '2026-11');
  ok(Mo.due(m, '2026-12-02') === null && Mo.due(m, '2027-01-02') === '2026-12', 'bilan vu : plus proposé, le suivant oui');
  const mr = K.profiles.normalize(JSON.parse(JSON.stringify(m)));
  ok(mr.monthSeen === '2026-11' && K.profiles.normalize(JSON.parse(JSON.stringify(Object.assign({}, m, { monthSeen: '<x>' })))).monthSeen === null, 'mois vu gardé au rechargement, valeur piégée refusée');
  const mp = Mo.monthPost(su), mpj = JSON.stringify(mp);
  ok(mp.type === 'month' && mp.data.sessions === 3 && mp.data.prs.length === 1 && mp.data.goals === 1, 'message bilan du Club');
  ok(!/weight|poids|82|bf/.test(mpj.replace(/"weeks"/, '')), 'bilan du Club sans poids de corps : ' + mpj);
  const gw2 = Mo.goalPost(m.goals[1]), gl2 = Mo.goalPost(m.goals[0]);
  ok(JSON.stringify(gw2) === JSON.stringify({ type: 'goal', data: { kind: 'weight' } }), 'objectif de poids partagé sans aucun chiffre');
  ok(gl2.data.kind === 'lift' && gl2.data.kg === 85 && gl2.data.reps === 5 && gl2.data.name === 'Développé couché', 'objectif exercice partagé');

  console.log(fails ? fails + ' échec(s)' : 'v017 : tout est OK');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('ÉCHEC :', e); process.exit(1); });
