// Vérifie le moteur de programme sur toutes les combinaisons de profils. Lancer : node tests/engine_test.js
const K = require('./load.js')(['js/storage.js','js/ui.js','js/profiles.js','js/data/exercises.js','js/engine/program.js','js/engine/nutrition.js']);
const styles = Object.keys(K.OPTIONS.style), levels = Object.keys(K.OPTIONS.level), equips = Object.keys(K.OPTIONS.equip);
let n = 0, problems = [];
const stats = {};
for (const style of styles) for (const level of levels) for (const freq of [2,3,4,5,6]) for (const equip of equips) {
  const p = K.profiles.normalize({ name: 'T', sex: 'M', age: 30, height: 178, weight: 80, style, level, freq, equip });
  const prog = K.program.generate(p); n++;
  const prog2 = K.program.generate(p);
  if (JSON.stringify(prog.days) !== JSON.stringify(prog2.days)) problems.push('non déterministe ' + style);
  if (prog.days.length !== freq) problems.push('jours ' + style + freq);
  prog.days.forEach(d => {
    const ids = d.exercises.map(e => e.exId);
    if (new Set(ids).size !== ids.length) problems.push('doublon ' + [style, level, freq, equip, d.name].join('/'));
    if (d.exercises.length < (style === 'heavyduty' ? 3 : 4)) problems.push('séance courte (' + d.exercises.length + ') ' + [style, level, freq, equip, d.name].join('/'));
    const eq = K.program.allowedEq(p);
    d.exercises.forEach(e => { if (!eq.includes(K.exById[e.exId].eq)) problems.push('matériel ' + e.exId + ' ' + equip); });
    const dur = K.program.duration(d); (stats.dur = stats.dur || []).push(dur);
  });
  const t = K.nutrition.targets(p); if (!(t.kcal > 1200 && t.carbs >= 0)) problems.push('nutrition ' + style);
}
const d = stats.dur.sort((a,b)=>a-b);
console.log(n, 'combinaisons ; problèmes :', problems.length); console.log(problems.slice(0, 15).join('\n'));
console.log('durée séance min/médiane/max :', d[0], d[d.length>>1], d[d.length-1]);
// Exemples lisibles
for (const [style, level, freq, equip] of [['hypertrophie','intermediaire',4,'salle_complete'],['force','avance',3,'halteres_banc'],['calisthenie','debutant',3,'poids_corps'],['heavyduty','avance',2,'salle_complete']]) {
  const p = K.profiles.normalize({ name: 'T', sex: 'M', age: 30, height: 178, weight: 80, style, level, freq, equip });
  const prog = K.program.generate(p);
  console.log('\n=== ' + [style, level, freq + 'j', equip].join(' / '));
  prog.days.forEach(dd => console.log(' ' + dd.name + ' (' + K.program.duration(dd) + ' min) : ' + dd.exercises.map(e => K.exById[e.exId].n + ' ' + e.sets + '×' + e.min + (e.max !== e.min ? '-' + e.max : '') + (e.unit === 's' ? 's' : '')).join(' | ')));
  const v = K.program.weeklyVolume(prog); console.log(' volume/sem :', Object.entries(v).map(([m, s]) => m + ' ' + s).join(', '));
  console.log(' nutrition :', JSON.stringify(K.nutrition.targets(p)));
}

// Un problème = échec (bloque la publication sur GitHub).
process.exitCode = problems.length ? 1 : 0;
