// Vérifie : sauvegarde en ligne v0.17.0 (compression, état, retour en arrière après restauration).
const load = require('./load');
const K = load(['js/storage.js', 'js/ui.js', 'js/profiles.js', 'js/gym_tools.js', 'js/data/exercises.js', 'js/engine/program.js', 'js/engine/sessions.js', 'js/engine/deload.js', 'js/tabs/stats.js', 'js/body.js', 'js/data/ciqual.js', 'js/engine/nutrition.js', 'js/engine/foods.js', 'js/food.js', 'js/health.js', 'js/engine/supp.js', 'js/backup.js']);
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

  console.log(fails ? fails + ' échec(s)' : 'v017 : tout est OK');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('ÉCHEC :', e); process.exit(1); });
