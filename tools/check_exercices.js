/* Contrôle de la base d'exercices : node tools/check_exercices.js
   ids et noms uniques, mouvement et muscles valides, consigne, dessin ou 2 photos présents,
   fichiers d'images existants, doublons probables (même mouvement, même matériel, noms proches). */
const fs = require('fs'), path = require('path');
global.window = global; global.self = global;
const app = path.join(__dirname, '..', 'app');
require(path.join(app, 'js/data/exercises.js')); require(path.join(app, 'js/data/exercise_drawings.js')); require(path.join(app, 'js/data/exercise_images.js'));
const E = K.EXERCISES, D = K.DRAWINGS, P = new Set(self.K_EX_IMG);
const pb = [];
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const ids = new Set(), names = new Map();
E.forEach((e) => {
  if (ids.has(e.id)) pb.push('id en double : ' + e.id); ids.add(e.id);
  const n = norm(e.n); if (names.has(n)) pb.push('nom en double : ' + e.n); names.set(n, e.id);
  if (!K.PATTERNS[e.p]) pb.push('mouvement inconnu : ' + e.id);
  if (!['P', 'H', 'M'].includes(e.eq)) pb.push('matériel inconnu : ' + e.id);
  if (!Array.isArray(e.m) || !e.m.length || !e.m.concat(e.m2 || []).every((m) => K.MUSCLES[m])) pb.push('muscles : ' + e.id);
  if (!e.cue || e.cue.length < 25) pb.push('consigne absente ou trop courte : ' + e.id);
  if (![1, 2, 3].includes(e.s)) pb.push('difficulté : ' + e.id);
  if (!D[e.id] && !P.has(e.id)) pb.push('ni dessin ni photo : ' + e.id + ' (' + e.n + ')');
  if (D[e.id] && ![1, 2, 3].every((i) => fs.existsSync(path.join(app, 'img/wg', D[e.id] + '-' + i + '.svg')))) pb.push('dessin manquant : ' + e.id);
  if (P.has(e.id) && ![0, 1].every((i) => fs.existsSync(path.join(app, 'img/ex', e.id + '_' + i + '.jpg')))) pb.push('photo manquante : ' + e.id);
});
Object.keys(D).forEach((id) => { if (!ids.has(id)) pb.push('dessin sans exercice : ' + id); });
P.forEach((id) => { if (!ids.has(id)) pb.push('photo sans exercice : ' + id); });
// Doublons probables : même mouvement, même type de matériel, même muscle principal, noms très proches.
const STOP = new Set(['a', 'la', 'le', 'les', 'au', 'aux', 'de', 'du', 'des', 'en', 'un', 'une', 'sur', 'avec', 'et']);
const words = (s) => new Set(norm(s).split(' ').filter((w) => w.length > 1 && !STOP.has(w)));
const sim = [];
for (let i = 0; i < E.length; i++) for (let j = i + 1; j < E.length; j++) {
  const a = E[i], b = E[j];
  if (a.p !== b.p || a.k !== b.k || a.m[0] !== b.m[0]) continue;
  const A = words(a.n), B = words(b.n), inter = [...A].filter((w) => B.has(w)).length;
  const r = inter / Math.min(A.size, B.size);
  if (r >= 0.75) sim.push(a.n + '  ~  ' + b.n);
}
const noDraw = E.filter((e) => !D[e.id]).length;
console.log(E.length + ' exercices · ' + (E.length - noDraw) + ' avec dessin animé · ' + noDraw + ' avec photos seulement');
if (sim.length) console.log('À relire (noms proches, même mouvement et matériel) :\n  ' + sim.join('\n  '));
console.log(pb.length ? pb.length + ' problème(s) :\n  ' + pb.join('\n  ') : 'Aucun problème.');
process.exit(pb.length ? 1 : 0);
