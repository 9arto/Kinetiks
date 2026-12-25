// Vérifie v0.37 : pannes (mémoire pleine, restauration), données étrangères piégées. Lancer : node tests/v037_test.js
const fs = require('fs'), path = require('path'), os = require('os');
const A = (f) => fs.readFileSync(path.join(__dirname, '..', 'app', f), 'utf8');
const load = require('./load.js');
const scripts = [...A('index.html').matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };

/* 1. Mémoire pleine, copie de secours et restauration */
const K = load(['js/storage.js', 'js/ui.js', 'js/profiles.js', 'js/gym_tools.js', 'js/data/exercises.js', 'js/engine/program.js', 'js/engine/sessions.js', 'js/engine/deload.js', 'js/tabs/stats.js', 'js/body.js', 'js/data/ciqual.js', 'js/engine/nutrition.js', 'js/engine/foods.js', 'js/food.js', 'js/health.js', 'js/engine/supp.js', 'js/backup.js', 'js/mydishes.js', 'js/data/gamelle.js', 'js/engine/goals.js', 'js/engine/month.js']);
const ctx = K.db.constructor.constructor('return window')();
K.icon = () => '';
const S = K.SafeStorage;
const base = { app: 'kinetiks', schemaVersion: 1, activeProfileId: 'p1', profiles: { p1: { id: 'p1', name: 'Test', health: { series: { steps: { '2026-12-01': 5000 } } }, coachLog: [{ role: 'user', text: 'salut', at: '2026-12-01T10:00:00Z' }], sessions: [{ id: 's1', date: '2026-12-01', dayName: 'Push', items: [{ exId: 'bench', name: 'Développé', log: [{ kg: 60, reps: 8, done: true }] }] }] } } };
K.db.data = K.db.normalize(JSON.parse(JSON.stringify(base)));
ok(K.db.save() === true && K.db.full === false, 'enregistrement normal');
const real = S.setItem.bind(S);
let alerts = [];
K.storageAlert = { set: (f) => alerts.push(f) };
let msgs = [];
ctx.confirm = (m) => { msgs.push(m); return true; };

const cloud = JSON.parse(JSON.stringify(base)); delete cloud.profiles.p1.health; delete cloud.profiles.p1.coachLog; cloud.profiles.p1.name = 'En ligne';
ok(K.backup.importText(JSON.stringify(cloud)) === 1, 'restauration acceptée');
let me = K.db.data.profiles.p1;
ok(me.name === 'En ligne' && JSON.stringify(me.health) === JSON.stringify(K.db.normalize(JSON.parse(JSON.stringify(base))).profiles.p1.health) && me.coachLog.length === 1, 'Santé et bilans du coach gardés après restauration en ligne');
ok(/1 séance/.test(msgs[0]) && /Sur ce téléphone/.test(msgs[0]), 'la confirmation compare les deux côtés');

S.setItem = () => false; // le téléphone refuse d'écrire
ok(K.db.save() === false && K.db.full === true && alerts[alerts.length - 1] === true, 'mémoire pleine : signalée');
ok(K.backup.snapshot() === false, 'copie de secours : échec avoué');
const before = JSON.stringify(K.db.data);
cloud.profiles.p1.name = 'Ne doit pas passer'; msgs = [];
let err = null; try { K.backup.importText(JSON.stringify(cloud)); } catch (e) { err = e; }
ok(err && /pleine/.test(err.message) && JSON.stringify(K.db.data) === before, 'restauration impossible : données inchangées et message clair');
ok(msgs.length === 2, 'sans copie de secours, on redemande');
S.setItem = real;
ok(K.db.save() && K.db.full === false && alerts[alerts.length - 1] === false, 'la place revient : alerte retirée');

/* 2. Identifiants d'une sauvegarde importée */
const evil = "x');alert(1);//";
const c = K.backup.cleanIds({ days: [{ id: evil, name: "Jour d'épaules" }], edits: { [evil]: { dayId: evil } }, order: [evil, "Blanc d'œuf"] });
ok(!/'/.test(c.days[0].id) && c.edits[c.days[0].id].dayId === c.days[0].id && c.order[0] === c.days[0].id, 'identifiant nettoyé partout pareil');
ok(c.days[0].name === "Jour d'épaules" && c.order[1] === "Blanc d'œuf", 'les noms ne changent pas');
const clean = JSON.parse(JSON.stringify(base));
ok(K.backup.cleanIds(clean) === clean, 'sauvegarde normale : intacte');

/* 3. Données d'un membre malveillant */
const K2 = load(['js/club/safe.js']);
const C = K2.clubSafe;
const bad = "a');alert(1);//";
ok(C.id(bad) === null || !C.id(bad), 'identifiant piégé refusé');
ok(C.members([{ uid: bad, pseudo: 'x' }, { uid: 'u1', pseudo: 'Max', live: '<img>' }]).length === 1, 'fiche piégée écartée, les autres restent');
const m = C.members([{ uid: 'u1', pseudo: 'y'.repeat(900), live: '<img>' }])[0];
ok(m.pseudo.length <= 40 && m.live === null, 'pseudo raccourci, valeurs non numériques retirées');
ok(C.posts([{ id: bad, uid: 'u1', type: 'text', text: 'x' }, { id: 'ok1', uid: 'u1', type: 'text', text: 'salut', at: 1 }]).length === 1, 'message piégé écarté');
ok(C.members(null).length === 0 && C.posts(undefined).length === 0 && C.challenges('x').length === 0, 'réponses vides ou bizarres : pas de plantage');

/* 4. Tout fichier chargé est disponible hors-ligne */
const sw = A('sw.js');
scripts.forEach((f) => ok(sw.includes("'" + f + "'"), 'hors-ligne : ' + f));

/* 5. Calendrier : grille, prévu, séance oubliée, correction, annulation */
{
  const K = load(scripts.filter((f) => !/(app|theme)\.js$|firebase|gstatic/.test(f)));
  const p = K.profiles.create ? K.db.normalize({ app: 'kinetiks', schemaVersion: 1, activeProfileId: 'p1', profiles: { p1: { id: 'p1', name: 'T', sessions: [] } } }) : null;
  K.db.data = p; const me = K.profiles.active(), today = K.ui.today(), ago = (n) => K.nutrition.addDays(today, -n);
  const cal = K.calUi; K.state = {};
  ok(cal.addMonth('2026-12', 1) === '2027-01' && cal.addMonth('2026-01', -1) === '2025-12', 'mois suivant et précédent, changement d\'année');
  const c = cal.cells('2026-02'); ok(c.filter(Boolean).length === 28 && c.indexOf('2026-02-01') === 6, 'février 2026 : 28 jours, commence un dimanche');
  ok(cal.cells('2028-02').filter(Boolean).length === 29, 'année bissextile');
  const ex = K.exById.bench ? 'bench' : Object.keys(K.exById)[0];
  me.program = K.db.normalize({ activeProfileId: 'p1', profiles: { p1: { id: 'p1', name: 'T', program: K.program.generate ? K.program.generate(me) : null } } }).profiles.p1.program || K.program.generate(me);
  ok(me.program && me.program.days.length > 0, 'programme de test');
  let seen = 0, past = 0;
  for (let i = -20; i <= 20; i++) { const d = K.nutrition.addDays(today, i); if (cal.planned(me, d)) { if (i < 0) past++; else seen++; } }
  ok(past === 0 && seen > 0, 'prévu : seulement aujourd\'hui et à venir');
  // séance oubliée
  const d = K.sessions.draftNew(me, ago(10), { day: me.program.days.find((x) => x.exercises.length) });
  ok(d.items.length && d.minutes > 0 && d.date === ago(10), 'brouillon depuis le programme');
  d.items.forEach((it) => it.log.forEach((l) => { l.kg = '42,5'; l.reps = '10'; }));
  const old = JSON.stringify(me.sessions);
  ok(K.sessions.upsert(me, Object.assign({}, d, { date: K.nutrition.addDays(today, 1) })).error && K.sessions.upsert(me, Object.assign({}, d, { minutes: 'abc' })).error && JSON.stringify(me.sessions) === old, 'date future ou durée illisible : refus, rien ne change');
  const r = K.sessions.upsert(me, d);
  ok(r.s && me.sessions.length === 1 && r.s.items[0].log[0].kg === 42.5, 'séance oubliée ajoutée, virgule acceptée');
  const d2 = K.sessions.draftNew(me, ago(20), null); d2.items = JSON.parse(JSON.stringify(d.items)); K.sessions.upsert(me, d2);
  ok(me.sessions[0].date === ago(20), 'séances remises dans l\'ordre des dates');
  // correction : ce qui n'est pas à l'écran est gardé
  const s = me.sessions[1]; s.note = 'dur'; s.rating = 'hard';
  const same = JSON.stringify(s), f0 = K.sessions.upsert(me, K.sessions.draftFrom(s));
  ok(JSON.stringify(f0.s) === JSON.stringify(K.sessions.normalize(JSON.parse(same))), 'corriger sans rien changer : séance identique');
  const f1 = K.sessions.draftFrom(me.sessions[1]); f1.items[0].log[0].kg = '50'; f1.minutes = '75';
  const g = K.sessions.upsert(me, f1).s;
  ok(g.id === s.id && g.note === 'dur' && g.items[0].log[0].kg === 50 && K.sessions.summary(g).minutes === 75, 'correction : charge et durée changées, note gardée');
  ok(g.rating === K.sessions.normalize(JSON.parse(same)).rating, 'ressenti gardé');
  // suppression puis annulation
  const all = JSON.stringify(me.sessions); K.sessions.remove(me, g.id);
  ok(me.sessions.length === 1 && K.sessions.putBack(me, g) && JSON.stringify(me.sessions) === all && !K.sessions.putBack(me, g), 'annuler une suppression : tout revient, une seule fois');
  ok(/cal-g/.test(cal.month(me)) && (cal.year(me).match(/class="cal-m[ "]/g) || []).length === 12, 'vues mois et année');
}

// 6. Lot 4 : annulations, copie des photos, suppression du compte
(async () => {
{
  const K = load(scripts.filter((f) => !/(app|theme)\.js$|firebase|gstatic/.test(f)));
  K.db.data = K.db.normalize({ app: 'kinetiks', schemaVersion: 1, activeProfileId: 'p1', profiles: { p1: { id: 'p1', name: 'T', sessions: [] } } });
  const p = K.profiles.active(); K.state = {}; K.app = { render() {} }; K.ui.toast = () => {}; K.ui.closeSheet = () => {}; K.ui.openSheet = () => {}; K.food.openAdd = () => {};
  let back = null; K.ui.undo = (m, fn) => { back = fn; };
  p.program = K.program.generate(p);
  const round = (name, get, del) => {
    const a = JSON.stringify(get()); back = null; del();
    ok(back && JSON.stringify(get()) !== a, name + ' : supprimé, annulation proposée');
    if (back) { back(); ok(JSON.stringify(get()) === a, name + ' : annuler remet tout à l\'identique'); back(); ok(JSON.stringify(get()) === a, name + ' : annuler deux fois ne double rien'); }
  };
  const di = p.program.days.findIndex((d) => d.exercises.length > 2);
  const exs = () => p.program.days[di].exercises, a = JSON.stringify(exs());
  K.tabs.programme.remove(di, 1); ok(JSON.stringify(exs()) !== a, 'exercice retiré'); back(); ok(JSON.stringify(exs()) === a, 'exercice remis à sa place');
  K.tabs.programme.remove(di, 1); p.program = K.program.generate(p); const g = JSON.stringify(p.program); back(); ok(JSON.stringify(p.program) === g, 'programme changé entre-temps : on n\'y touche pas');
  p.weightLog = [{ date: '2026-01-01', kg: 80 }, { date: '2026-02-01', kg: 79.5 }, { date: '2026-03-01', kg: 79 }];
  K.profiles._sortLog(p);
  round('pesée', () => [p.weightLog, p.weight], () => K.tabs.scanstats.removeWeight('2026-03-01'));
  p.goals = [{ id: 'g1', kind: 'weight', target: 70 }, { id: 'g2', kind: 'weight', target: 72 }];
  round('objectif', () => p.goals, () => K.goalsUi.remove('g1'));
  p.mine = [{ id: 'm1', name: 'A', items: [] }, { id: 'm2', name: 'B', items: [] }];
  round('séance perso', () => p.mine, () => K.mineUi.del('m1'));
  p.cardioMine = K.cardioPlan.normalizeMine([{ id: 'c1', name: 'A', blocks: K.cardioPlan.fromModel('z2').blocks }, { id: 'c2', name: 'B', blocks: K.cardioPlan.fromModel('z2').blocks }]);
  K.cardioUi._e = JSON.parse(JSON.stringify(p.cardioMine[0]));
  round('séance cardio', () => p.cardioMine, () => { K.cardioUi._e = K.cardioUi._e || {}; K.cardioUi.removeEdit(); });
  const mk = (n) => K.myDishes.save(p, { name: n, n: 2, items: [{ name: 'Riz', grams: 100, per100: { kcal: 350, prot: 7, carb: 78, fat: 1 } }] });
  const d1 = mk('Riz A'); mk('Riz B'); ok(d1 && d1.id, 'plats de test');
  K.db.constructor.constructor('return window')().document = { getElementById: () => null, querySelector: () => null };
  round('plat', () => K.myDishes.list(p), () => { K.myDishes._d = d1; K.myDishes.del(); });

  // Copie des photos : aller-retour, sans rien écraser
  const store = {}; K.photos.get = async (id) => store[id]; K.photos.put = async (ph) => { store[ph.id] = ph; };
  const jpg = (n) => { const u = new Uint8Array(500 + n); u[0] = 0xFF; u[1] = 0xD8; for (let i = 2; i < u.length; i++) u[i] = (i * n) & 255; return new Blob([u], { type: 'image/jpeg' }); };
  const list = [{ id: 'ph_a1', profileId: 'p1', pose: 'face', date: '2026-01-05', blob: jpg(3) }, { id: 'ph_b2', profileId: 'p1', pose: 'dos', date: '2026-02-05', blob: jpg(7) }];
  const zip = await K.photoZip.make(list);
  const f = path.join(os.tmpdir(), 'kx-' + process.pid + '.zip'); fs.writeFileSync(f, Buffer.from(await zip.arrayBuffer()));
  let sys = ''; try { sys = require('child_process').execFileSync('unzip', ['-t', f]).toString(); } catch (e) { sys = String(e.stdout || e.message); } fs.unlinkSync(f);
  ok(/No errors detected/.test(sys), 'le .zip est lu sans erreur par le système');
  const got = await K.photoZip.read(zip);
  ok(got.length === 2 && got[1].date === '2026-02-05' && got[1].pose === 'dos' && Buffer.from(await got[1].blob.arrayBuffer()).equals(Buffer.from(await list[1].blob.arrayBuffer())), 'photos relues à l\'identique');
  ok(await K.photoZip.restore('p1', got) === 2 && await K.photoZip.restore('p1', got) === 0, 'remettre deux fois : pas de doublon');
  ok(await K.photoZip.restore('p2', got) === 2 && await K.photoZip.restore('p2', got) === 0 && store.ph_a1.profileId === 'p1' && Object.keys(store).length === 4, 'autre profil : ses photos à lui, celles du premier intactes');
  const again = await K.photoZip.read(await K.photoZip.make(Object.values(store).filter((x) => x.profileId === 'p2')));
  ok(again.length === 2, 'une photo remise peut être recopiée');
  const bytes = new Uint8Array(await zip.arrayBuffer()); bytes[200] ^= 1;
  let err = ''; try { await K.photoZip.read(new Blob([bytes])); } catch (e) { err = e.message; } ok(/abîmée/.test(err), 'photo abîmée : refusée');
  err = ''; try { await K.photoZip.read(zip.slice(0, 700)); } catch (e) { err = e.message; } ok(err, 'fichier coupé : refusé');
  ok((await K.photoZip.read(await K.photoZip.make([{ id: "x');alert(1)//", pose: 'face', date: '2026-01-05', blob: jpg(3) }]))).length === 0, 'identifiant piégé : ignoré');
}
{
  // Suppression du compte (faux serveur)
  const K = load(scripts.filter((f) => !/(app|theme)\.js$|gstatic/.test(f)).concat('../tests/cloud_fake.js'));
  K.db.data = K.db.normalize({ app: 'kinetiks', schemaVersion: 1, activeProfileId: 'p1', profiles: { p1: { id: 'p1', name: 'T', sessions: [] } } });
  K.state = {}; K.app = { render() {} }; K.ui.toast = () => {};
  const C = K.cloud, W = (n) => new Promise((r) => setTimeout(r, n || 60));
  C.onAuth((u) => K.club.onUser(u));
  await C.signUp('b@x.fr', 'secret2', 'Léa'); await W(); const id = await C.createClub('Salle'); const lea = C.user.uid;
  await C.post(id, { type: 'text', text: 'salut' }); await C.signOut();
  await C.signUp('a@x.fr', 'secret1', 'Max'); await W(); const max = C.user.uid; await C.joinClub(id); K.club.me = await C.me(); await K.club.open(id); await W();
  await C.post(id, { type: 'text', text: 'de Max' }); await C.setMember(id, { pseudo: 'Max' }); await C.createChallenge(id, { title: 'X', metric: 'sessions', mode: 'each', target: 3, start: '2026-01-01', end: '2026-01-31' });
  await W(); await C.react(id, K.club.feed.find((x) => x.text === 'salut').id, 'ok');
  await K.club.backupNow(true); const phone = JSON.stringify(K.db.data.profiles);
  let err = ''; try { await K.club.deleteAccount('faux'); } catch (e) { err = e.message; } await W(120);
  ok(/Mot de passe/.test(err) && C.user && K.club.status === 'ready' && (await C.backupLoad()), 'mauvais mot de passe : rien d\'effacé, le Club revient');
  const run = K.club.deleteAccount('secret1'); err = ''; try { await K.club.backupNow(true); } catch (e) { err = e.message; } await run; await W();
  ok(err, 'pas de sauvegarde pendant la suppression');
  ok(!C.user && K.club.status === 'signedOut' && !K.db.data.lastCloudBackupAt && !K.club.settings().used, 'compte supprimé, Club déconnecté');
  ok(JSON.stringify(K.db.data.profiles) === phone, 'données du téléphone inchangées');
  await C.signIn('b@x.fr', 'secret2'); await W(120);
  const club = await C.getClub(id);
  ok(club.members.join() === lea && !K.club.members.some((m) => m.uid === max) && K.club.challenges.length === 0 && K.club.feed.length === 1 && !(max in K.club.feed[0].reactions), 'plus aucune trace chez les autres ; leurs messages restent');
  err = ''; try { await C.signIn('a@x.fr', 'secret1'); } catch (e) { err = e.message; } ok(err, 'ancien compte inutilisable');
}
/* Limites silencieuses : la 201e mobilité et la 31e séance cardio n'effacent plus la plus ancienne */
{
  const K3 = load(scripts.filter((f) => /storage|\/ui\.js|profiles|data\/exercises\.js|engine\//.test(f)));
  const raw = { id: 'p1', name: 'T', mobilityLog: Array.from({ length: 900 }, (_, i) => ({ date: '2026-01-0' + (1 + i % 9), key: 'k' + i })) };
  ok(K3.profiles.normalize(raw).mobilityLog.length === 900, '900 mobilités gardées');
  const p = { cardioMine: [] };
  for (let i = 0; i < 45; i++) K3.cardioPlan.save(p, Object.assign(K3.cardioPlan.fromModel('z2'), { id: 'c' + i, name: 'S' + i }));
  ok(p.cardioMine.length === 45 && p.cardioMine[0].name === 'S0' && K3.cardioPlan.normalizeMine(p.cardioMine).length === 45, '45 séances cardio perso gardées');
}
console.log(fails ? fails + ' échec(s)' : 'v0.37 : tout est bon');
process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
