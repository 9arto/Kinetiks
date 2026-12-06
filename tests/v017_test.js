// Vérifie : sauvegarde en ligne v0.17.0 (compression, état, retour en arrière après restauration).
const load = require('./load');
const K = load(['js/storage.js', 'js/ui.js', 'js/profiles.js', 'js/gym_tools.js', 'js/data/exercises.js', 'js/engine/program.js', 'js/engine/sessions.js', 'js/engine/deload.js', 'js/tabs/stats.js', 'js/body.js', 'js/data/ciqual.js', 'js/engine/nutrition.js', 'js/engine/foods.js', 'js/food.js', 'js/health.js', 'js/engine/supp.js', 'js/backup.js', 'js/mydishes.js', 'js/data/gamelle.js']);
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

  console.log(fails ? fails + ' échec(s)' : 'v017 : tout est OK');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('ÉCHEC :', e); process.exit(1); });
