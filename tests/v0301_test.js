// Vérifie v0.30.1 : ordre des exercices dans les séances générées (gros mouvements d'abord,
// isolation ensuite, gainage à la fin), sans toucher aux programmes déjà en place.
// Lancer : node tests/v0301_test.js
const K = require('./load.js')(['js/storage.js', 'js/ui.js', 'js/profiles.js', 'js/data/exercises.js', 'js/engine/program.js',
  'js/engine/sessions.js', 'js/engine/tweaks.js', 'js/engine/deload.js', 'js/engine/learn.js', 'js/engine/perso.js']);
const P = K.program;
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };
const ISO = ['chest_iso', 'lat_delt', 'rear_delt', 'biceps', 'triceps', 'knee_ext', 'knee_flexion', 'calves', 'hip_iso'];
const MULTI = ['squat', 'lunge', 'hinge', 'h_push', 'v_push', 'h_pull', 'v_pull'];
const BIG = { triceps: ['h_push', 'v_push'], biceps: ['h_pull', 'v_pull'], lat_delt: ['v_push'], chest_iso: ['h_push'], knee_ext: ['squat', 'lunge'], knee_flexion: ['hinge'] };

// 1. Tous les programmes générés : explosif en tête, gainage à la fin, jamais un petit muscle
//    fatigué avant le gros mouvement qui en a besoin, isolation non prioritaire après les gros mouvements.
let days = 0;
for (const style of ['hypertrophie', 'force', 'heavyduty', 'calisthenie', 'longevite', 'athletique', 'perte_gras', 'powerbuilding'])
  for (const freq of [2, 3, 4, 5, 6])
    for (const level of ['debutant', 'avance'])
      for (const equip of ['salle_complete', 'halteres_banc', 'poids_corps'])
        for (const pri of [[], ['pecs'], ['biceps', 'triceps'], ['fessiers'], ['abdos']]) {
          const p = K.profiles.normalize({ name: 'T', style, freq, level, equip, prefs: { priority: pri } });
          const prog = P.generate(p);
          ok(prog.engine === 4, 'moteur 4');
          prog.days.forEach((d) => {
            const l = d.exercises.map((it) => Object.assign({ it }, K.exById[it.exId]));
            const tag = [style, freq, level, equip, pri, d.template].join('/') + ' ' + l.map((e) => e.p).join('>');
            days++;
            const pi = l.findIndex((e) => e.p === 'power');
            ok(pi <= 0, 'explosif en tête ' + tag);
            const ci = l.findIndex((e) => e.p === 'core');
            ok(ci < 0 || l.slice(ci).every((e) => e.p === 'core'), 'gainage à la fin ' + tag);
            l.forEach((e, i) => { const b = BIG[e.p]; ok(!(b && l.slice(i + 1).some((x) => b.includes(x.p))), 'petit muscle avant le gros ' + tag); });
            l.forEach((e, i) => { if (ISO.includes(e.p) && !e.it.priority) ok(!l.slice(i + 1).some((x) => MULTI.includes(x.p)), 'isolation avant un gros mouvement ' + tag); });
            if (d.template !== 'rappel') ok(P.orderDay(d.exercises.slice()).every((it, i) => it === d.exercises[i]), 'déjà rangé ' + tag);
          });
        }
ok(days > 2000, 'assez de séances vérifiées : ' + days);

// 2. orderDay : rien n'est perdu ni ajouté, ordre stable à rang égal, liste vide ou inconnue tolérée.
const it = (exId, role, priority) => ({ exId, role, sets: 3, priority });
const mixed = [it('crunch', 'A'), it('curl_halteres', 'A'), it('dc_barre', 'M'), it('rowing_barre', 'S'), it('inconnu_xyz', 'A'), it('ecarte_poulie', 'A')].filter((x) => x.exId === 'inconnu_xyz' || K.exById[x.exId]);
const sorted = P.orderDay(mixed.slice());
ok(sorted.length === mixed.length && mixed.every((x) => sorted.includes(x)), 'rien perdu ni ajouté');
ok(K.exById[sorted[0].exId] && K.exById[sorted[0].exId].p === 'h_push', 'principal en premier : ' + sorted.map((x) => x.exId));
ok(K.exById[sorted[sorted.length - 1].exId] && K.exById[sorted[sorted.length - 1].exId].p === 'core', 'gainage en dernier : ' + sorted.map((x) => x.exId));
ok(P.orderDay([]).length === 0 && P.orderDay(undefined) === undefined, 'liste vide');
// Prioritaire d'isolation tôt seulement s'il ne fatigue pas un muscle d'un gros mouvement de la séance.
const calf = K.EXERCISES.find((e) => e.p === 'calves'), tri = K.EXERCISES.find((e) => e.p === 'triceps');
const s2 = P.orderDay([it('squat_barre', 'M'), it('dc_barre', 'S'), it(calf.id, 'A', true), it(tri.id, 'A', true)].filter((x) => K.exById[x.exId]));
ok(s2.map((x) => x.exId).join() === ['squat_barre', calf.id, 'dc_barre', tri.id].join(), 'mollets tôt, triceps après le développé : ' + s2.map((x) => x.exId));

// 3. Programme déjà en place (moteur 3) : pas touché tout seul, carte « Un programme amélioré » avec la phrase sur l'ordre.
const p = K.profiles.normalize({ name: 'Ancien', id: 'old1', sex: 'M', age: 30, style: 'hypertrophie', level: 'intermediaire', freq: 4, equip: 'salle_complete', prefs: { priority: ['biceps'] } });
p.program = P.generate(p);
const day = p.program.days.find((d) => d.exercises.some((x) => K.exById[x.exId].p === 'core') && d.exercises.length > 2);
day.exercises.push(day.exercises.splice(day.exercises.findIndex((x) => K.exById[x.exId].p === 'core'), 1)[0]);
day.exercises.unshift(day.exercises.pop()); // gainage mis en tête, comme dans un ancien programme
p.program.engine = 3;
const before = JSON.stringify(p.program);
const again = K.profiles.normalize(JSON.parse(JSON.stringify(p)));
ok(JSON.stringify(again.program) === before, 'programme existant inchangé au chargement');
const gain = P.upgradeGain(p);
ok(gain.some((x) => /bon ordre/.test(x)), 'carte : phrase sur l\'ordre ' + JSON.stringify(gain));
ok(JSON.stringify(p.program) === before, 'calcul de la carte sans modifier le programme');
p.program.keepEngine = 4; P._up = {};
ok(P.upgradeGain(p).length === 0, 'programme gardé : plus de carte');

console.log(fails ? fails + ' échec(s)' : 'v0.30.1 ordre des exercices : tout est bon');
process.exit(fails ? 1 : 0);
