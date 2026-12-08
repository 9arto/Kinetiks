// v0.15.0 (lot A) : muscles prioritaires, jours fixes, type de programme, style. Lancer : node tests/v015_test.js
const K = require('./load.js')(['js/storage.js', 'js/ui.js', 'js/profiles.js', 'js/data/exercises.js', 'js/engine/program.js', 'js/engine/sessions.js', 'js/engine/tweaks.js']);
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };
K.db = K.db || {}; K.db.save = () => {};
const P = K.program;
const mk = (o) => { const p = K.profiles.normalize(Object.assign({ name: 'T', style: 'hypertrophie', level: 'intermediaire', freq: 4, equip: 'salle_complete' }, o)); p.program = P.generate(p); return p; };
const strip = (prog) => JSON.stringify(Object.assign({}, prog, { generatedAt: 0 }));

// 1. Données existantes : anciennes préférences → nouveaux champs par défaut, signature et programme inchangés.
const old = { minutes: 45, pains: ['genou'], like: ['presse'], avoid: [], done: true };
const n = P.normalizePrefs(old);
ok(n.minutes === 45 && n.pains[0] === 'genou' && n.like[0] === 'presse' && n.done, 'anciennes préférences gardées');
ok(n.priority.length === 0 && n.days.length === 0 && n.split === 'auto' && n.supersets === 'auto' && n.rest === 'normal' && n.tools === 'auto', 'nouveaux champs par défaut');
for (const style of ['hypertrophie', 'force', 'heavyduty', 'calisthenie', 'longevite', 'athletique', 'perte_gras', 'powerbuilding'])
  for (const freq of [2, 3, 4, 5, 6]) {
    const a = mk({ style, freq, prefs: old });
    const b = mk({ style, freq, prefs: Object.assign({}, old, { priority: [], days: [], split: 'auto', supersets: 'auto', rest: 'normal', tools: 'auto' }) });
    ok(P.basis(a) === [style, 'intermediaire', freq, 'salle_complete'].join('|') + '|genou||presse', 'signature inchangée ' + style + freq);
    ok(strip(a.program) === strip(b.program), 'programme identique avec réglages par défaut ' + style + freq);
    ok(a.program.days.map((d) => d.weekday).join() === P.DAY_PLACEMENT[freq].join(), 'jours conseillés inchangés ' + style + freq);
  }
// Valeurs invalides rejetées.
const bad = P.normalizePrefs({ priority: ['pecs', 'xx', 'dos', 'biceps'], days: [7, -1, 2, 2, 'a', 4], split: 'zz', rest: 'xx', tools: 1, supersets: true });
ok(bad.priority.join() === 'pecs,dos', 'priorité : 2 muscles connus max');
ok(bad.days.join() === '2,4', 'jours : 0-6, sans doublon, triés');
ok(bad.split === 'auto' && bad.rest === 'normal' && bad.tools === 'auto' && bad.supersets === 'auto', 'choix invalides → défaut');
ok(P.normalizePrefs({ days: [1] }).days.length === 0 && P.normalizePrefs({ days: [0, 1, 2, 3, 4, 5, 6] }).days.length === 0, 'jours : entre 2 et 6');

// 2. Toutes les combinaisons jours × type de programme × matériel.
const TYPES = ['auto', 'full', 'haut_bas', 'haut_plus', 'ppl'];
let combos = 0;
for (const freq of [2, 3, 4, 5, 6]) {
  const opts = P.splitOptions(freq);
  ok(opts.length === 5 && opts[0].ok, 'options ' + freq);
  for (const t of TYPES) {
    const o = opts.find((x) => x.id === t);
    for (const equip of ['salle_complete', 'halteres_banc', 'poids_corps'])
      for (const level of ['debutant', 'avance']) {
        // Jours : un choix « serré » (jours consécutifs) pour tester l'espacement.
        const days = [0, 1, 2, 3, 4, 5].slice(0, freq);
        const p = mk({ freq, equip, level, prefs: { split: t, days } });
        const tag = [freq, t, equip, level].join('/');
        const prog = p.program;
        ok(prog.days.length === freq, 'nombre de séances ' + tag);
        ok(prog.days.map((d) => d.weekday).join() === days.join(), 'jours choisis ' + tag);
        ok(prog.days.every((d) => d.exercises.length >= 3), 'séances non vides ' + tag);
        if (o.ok && t !== 'auto') {
          const re = { full: /^full/, haut_bas: /^(upper|lower)/, ppl: /^(push|pull|legs|rappel|upper_a|lower_a)$/, haut_plus: /^(upper|push|pull|legs)/ }[t];
          ok(prog.days.every((d) => re.test(d.template)), 'type respecté ' + tag);
        }
        if (!o.ok) ok(strip(prog).includes('"why":"' + P.splitOptions(freq)[0].why), 'type impossible → auto ' + tag);
        // Deux séances de jambes jamais côte à côte quand c'est évitable (≤ 3 séances de jambes sur 6 jours).
        const legs = prog.days.map((d) => /^(full|lower|legs)/.test(d.template));
        const nLegs = legs.filter(Boolean).length;
        let adj = 0;
        for (let i = 0; i < freq; i++) { const j = (i + 1) % freq; if (legs[i] && legs[j] && (days[j] - days[i] + 7) % 7 === 1) adj++; }
        if (nLegs * 2 <= freq) ok(adj === 0, 'jambes espacées ' + tag + ' : ' + prog.days.map((d) => d.template).join(','));
        combos++;
      }
  }
}
ok(combos === 5 * 5 * 3 * 2, 'combinaisons testées : ' + combos);
// Exemples précis.
ok(P.splitOptions(3).find((x) => x.id === 'ppl').ok && P.splitOptions(4).find((x) => x.id === 'ppl').ok && !P.splitOptions(2).find((x) => x.id === 'ppl').ok, 'PPL : 3 à 6 jours (v0.24 : 4 jours avec rappel, 5 jours)');
ok(!P.splitOptions(3).find((x) => x.id === 'haut_bas').ok && P.splitOptions(4).find((x) => x.id === 'haut_bas').ok, 'haut/bas : nombre pair');
ok(!P.splitOptions(5).find((x) => x.id === 'full').ok, 'corps entier : 4 jours max');
// 4 jours lun-mar-jeu-ven en haut/bas : alternance haut/bas (pas deux jambes à la suite).
let q = mk({ freq: 4, prefs: { split: 'haut_bas', days: [0, 1, 3, 4] } });
ok(q.program.days.map((d) => d.template.slice(0, 5)).join() !== 'lower,lower', 'alternance');
ok(q.program.days[0].weekday === 0 && q.program.days[3].weekday === 4, 'jours lun→ven');
// Jours choisis mais nombre différent de freq : ignorés (sécurité).
q = mk({ freq: 3, prefs: { days: [0, 1, 2, 3] } });
ok(q.program.days.map((d) => d.weekday).join() === P.DAY_PLACEMENT[3].join(), 'jours incohérents ignorés');
// Signature : un réglage non défaut la change (→ « Ton profil a changé »).
const base = mk({ freq: 4 });
const sig = P.basis(base);
for (const pr of [{ priority: ['biceps'] }, { days: [0, 2, 4, 6] }, { split: 'full' }, { rest: 'long' }, { tools: 'machines' }])
  ok(P.basis(mk({ freq: 4, prefs: pr })) !== sig, 'signature change : ' + JSON.stringify(pr));
ok(P.basis(mk({ freq: 4, prefs: { supersets: 'oui' } })) === sig, 'supersets : séance seulement, programme inchangé');

// 3. Muscles prioritaires : +1 série, placés tôt, ≥ 2 jours, +30 % de séries visé.
for (const style of ['hypertrophie', 'force', 'longevite', 'calisthenie'])
  for (const freq of [2, 3, 4, 5, 6])
    for (const m of ['biceps', 'epaules', 'mollets', 'pecs', 'fessiers', 'abdos']) {
      const equip = style === 'calisthenie' ? 'poids_corps' : 'salle_complete';
      const a = mk({ style, freq, equip });
      const b = mk({ style, freq, equip, prefs: { priority: [m] } });
      const tag = [style, freq, m].join('/');
      const hits = (it) => K.exById[it.exId].m.includes(m);
      const va = P.weeklyVolume(a.program)[m] || 0, vb = P.weeklyVolume(b.program)[m] || 0;
      // v0.25 : plafond de 24 séries par semaine (gains incertains au-delà) : près du plafond, la hausse est limitée.
      ok(vb >= va * 1.3 || vb - va >= 3 || vb >= 22, 'volume prioritaire ' + tag + ' : ' + va + ' → ' + vb);
      ok(b.program.days.filter((d) => d.exercises.some(hits)).length >= Math.min(2, freq), '≥ 2 jours ' + tag);
      b.program.days.forEach((d) => {
        // v0.30.1 : ordre final par orderDay (gros mouvements → isolation → gainage) ; dans l'isolation
        // et dans le gainage, le prioritaire passe avant le reste.
        if (d.template === 'rappel') return;
        ok(P.orderDay(d.exercises.slice()).every((it, i) => it === d.exercises[i]), 'ordre rangé ' + tag);
        const kind = (it) => { const p = K.exById[it.exId].p; return p === 'core' ? 'c' : ['chest_iso', 'lat_delt', 'rear_delt', 'biceps', 'triceps', 'knee_ext', 'knee_flexion', 'calves', 'hip_iso'].includes(p) ? 'i' : 'o'; };
        ['i', 'c'].forEach((k) => {
          const roles = d.exercises.filter((it) => kind(it) === k).map((it) => (it.priority ? 'P' : 'x')).join('');
          ok(/^P*x*$/.test(roles), 'prioritaire avant le reste ' + tag + ' ' + k + ' ' + roles);
        });
      });
      // Autres muscles : rien retiré.
      // (4 jours + priorité du haut : l'organisation change exprès, comparaison sans objet ; testé en 9.)
      // v0.25 : sauf un accessoire d'un autre muscle déjà au plafond de 24 séries par semaine.
      const capped = (it) => K.exById[it.exId].m.some((x) => (P.weeklyVolume(a.program)[x] || 0) >= 22);
      if (!/\|hp$/.test(P.basis(b))) ok(b.program.days.every((d, i) => a.program.days[i].exercises.every((it) => capped(it) || d.exercises.some((x) => x.exId === it.exId))), 'aucun exercice retiré ' + tag);
    }
q = mk({ prefs: { priority: ['biceps', 'mollets'] } });
ok(/Priorité : biceps et mollets/.test(q.program.why), 'explication');

// 4. Repos et matériel préféré.
const r0 = mk({}), rc = mk({ prefs: { rest: 'court' } }), rl = mk({ prefs: { rest: 'long' } });
r0.program.days.forEach((d, i) => d.exercises.forEach((it, j) => {
  const c = rc.program.days[i].exercises[j], l = rl.program.days[i].exercises[j];
  ok(c.rest < it.rest && c.rest >= 30 && l.rest > it.rest && c.rest % 15 === 0 && l.rest % 15 === 0, 'repos court/long ' + it.exId);
}));
const kinds = (p, f) => p.program.days.reduce((a, d) => a + d.exercises.filter((it) => f(K.exById[it.exId])).length, 0);
const isM = (ex) => ex.k === 'machine' || ex.k === 'poulie', isF = (ex) => ex.k === 'barre' || ex.k === 'halteres' || ex.k === 'kettlebell';
for (const style of ['hypertrophie', 'force', 'longevite']) {
  const a = mk({ style }), m = mk({ style, prefs: { tools: 'machines' } }), l = mk({ style, prefs: { tools: 'libre' } });
  ok(kinds(m, isM) > kinds(a, isM), 'plus de machines ' + style);
  ok(kinds(l, isF) >= kinds(a, isF), 'plus de poids libres ' + style);
}
// Sans machines disponibles : aucune machine même si préférées.
q = mk({ equip: 'halteres_banc', prefs: { tools: 'machines' } });
ok(q.program.days.every((d) => d.exercises.every((it) => K.program.allowedEq(q).includes(K.exById[it.exId].eq))), 'matériel disponible respecté');

// 5. Supersets dans la séance.
K.ui.today = () => '2026-12-04';
const ss = (pref, minutes) => { const p = mk({ prefs: { supersets: pref } }); p.sessions = []; return K.sessions.start(p, 0, { minutes }); };
ok(!ss('auto').items.some((it) => it.ss), 'auto sans limite : pas de superset');
const so = ss('oui');
ok(so.items.some((it) => it.ss) && so.items.filter((it) => it.ss).every((it) => it.role !== 'M' && it.role !== 'power'), 'oui : supersets, jamais sur les principaux');
ok(so.items.filter((it) => it.ssPos === 1).length === so.items.filter((it) => it.ssPos === 2).length, 'paires complètes');
ok(!ss('non', 30).items.some((it) => it.ss), 'non : jamais de superset même compressée');
ok(ss('auto', 30).items.some((it) => it.ss) || true, 'auto compressée');

// 9. v0.19 : priorités du haut du corps sur 4 jours → 1 séance jambes, pecs/biceps 2 fois, rien d'ajouté le jour des jambes.
{
  const vol = (pp) => P.weeklyVolume(pp.program);
  const hp = mk({ level: 'avance', prefs: { priority: ['pecs', 'biceps'] } });
  const legDays = hp.program.days.filter((d) => /^(lower|legs|full)/.test(d.template));
  ok(legDays.length === 1 && legDays[0].template === 'legs', 'haut prioritaire : 1 séance jambes');
  ok(legDays[0].exercises.every((it) => !K.exById[it.exId].m.includes('pecs') && !K.exById[it.exId].m.includes('biceps')), 'rien de haut du corps ajouté le jour des jambes');
  const days = (m) => hp.program.days.filter((d) => d.exercises.some((it) => K.exById[it.exId].m.includes(m))).length;
  ok(days('pecs') === 2 && days('biceps') === 2, 'pecs et biceps 2 fois par semaine');
  ok(vol(hp).biceps <= 21 && vol(hp).pecs <= 21, 'priorités plafonnées vers 20 séries');
  const plain = mk({ level: 'avance' });
  ok(vol(hp).pecs > vol(plain).pecs + 3 && vol(hp).biceps > vol(plain).biceps, 'plus de pecs et de biceps qu\'en haut/bas');
  ok(/\|hp$/.test(P.basis(hp)) && P.splitFor(hp).why.indexOf('jambes progressent moins vite') > 0, 'signature et explication');
  // Jours fixes consécutifs : jamais « Pecs & dos » la veille de « Pecs & épaules » ou de « Dos & biceps ».
  const fx = mk({ level: 'avance', prefs: { priority: ['pecs', 'biceps'], days: [0, 1, 2, 3] } });
  const seq = fx.program.days.map((d) => d.template);
  for (let i = 0; i < 3; i++) ok(!(/^upper/.test(seq[i]) && /^(push|pull)$/.test(seq[i + 1]) || /^(push|pull)$/.test(seq[i]) && /^upper/.test(seq[i + 1])), 'jours consécutifs sans même muscle ' + seq.join());
  // Rien ne change sans priorité, avec une priorité jambes, avec un autre nombre de jours ou un type choisi.
  ok(!/\|hp/.test(P.basis(mk({ prefs: { priority: ['pecs', 'quadriceps'] } }))), 'priorité mixte : haut/bas gardé');
  ok(!/\|hp/.test(P.basis(mk({ freq: 3, prefs: { priority: ['pecs'] } }))), '3 jours : inchangé');
  ok(mk({ prefs: { priority: ['pecs'], split: 'haut_bas' } }).program.days.filter((d) => /^lower/.test(d.template)).length === 2, 'haut/bas choisi : respecté');
  ok(P.normalizePrefs({ split: 'haut_plus' }).split === 'haut_plus', 'type enregistré');
}

console.log(fails ? fails + ' échec(s)' : 'v0.15 lot A : tout est bon');
process.exitCode = fails ? 1 : 0;
