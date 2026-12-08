/* Construit app/img/wg/ (dessins animés des exercices, 3 poses) à partir des SVG de Workout Guide.
   Source : github.com/bryllim/workout-guide, packages/workout-guide/assets/<nom>/frame-N.svg
   (Bryl Lim, d'après Everkinetic — CC BY-SA 4.0).

   Usage : node tools/build_drawings.js <dossier des SVG téléchargés, nommés <nom>-<1|2|3>.svg>

   Ce script ne fait que lire du texte : il ne garde que le tracé (attribut d), vérifie qu'il ne contient
   que des chiffres et des commandes de dessin, l'arrondit (fichiers ~3× plus légers, sans dérive car
   les positions arrondies sont calculées en absolu) et réécrit un SVG propre. */
const fs = require('fs');
const path = require('path');

const src = process.argv[2];
if (!src) { console.log('Usage : node tools/build_drawings.js <dossier>'); process.exit(1); }
const root = path.join(__dirname, '..');
const out = path.join(root, 'app', 'img', 'wg');
global.self = {};
require(path.join(root, 'app', 'js', 'data', 'exercise_drawings.js'));
const slugs = [...new Set(Object.values(self.K.DRAWINGS).concat(self.K.EXTRA_DRAWINGS || []))];

const N = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };

function tokenize(d) {
  if (!/^[MmLlHhVvCcSsQqTtAaZz0-9eE.,\s+-]+$/.test(d)) throw new Error('caractère inattendu dans le tracé');
  const out = []; // { c, args }
  const re = /([MmLlHhVvCcSsQqTtAaZz])|([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)/g;
  let cur = null, m, flagMode = false;
  // Les drapeaux d'arc (0/1) peuvent être collés : on les lit caractère par caractère.
  let i = 0;
  const s = d;
  while (i < s.length) {
    const ch = s[i];
    if (/[\s,]/.test(ch)) { i++; continue; }
    if (/[A-Za-z]/.test(ch)) { cur = { c: ch, args: [] }; out.push(cur); i++; continue; }
    if (!cur) throw new Error('nombre avant commande');
    const up = cur.c.toUpperCase();
    if (up === 'A') {
      const pos = cur.args.length % 7;
      if (pos === 3 || pos === 4) { if (ch !== '0' && ch !== '1') throw new Error('drapeau d\'arc'); cur.args.push(+ch); i++; continue; }
    }
    re.lastIndex = i;
    m = re.exec(s);
    if (!m || m.index !== i || !m[2]) throw new Error('nombre illisible à ' + i);
    cur.args.push(parseFloat(m[2]));
    i = re.lastIndex;
  }
  return out;
}

function simplify(d, dec) {
  const f = Math.pow(10, dec);
  const r = (x) => Math.round(x * f) / f;
  const fmt = (x) => { let t = String(r(x)); if (t === '-0') t = '0'; return t.replace(/^0\./, '.').replace(/^-0\./, '-.'); };
  let x = 0, y = 0, sx = 0, sy = 0;      // position exacte
  let rx0 = 0, ry0 = 0, rsx = 0, rsy = 0; // position arrondie
  let res = '';
  const join = (nums) => nums.map(fmt).join(' ').replace(/ -/g, '-');
  tokenize(d).forEach(({ c, args }) => {
    const up = c.toUpperCase(), rel = c !== up, n = N[up];
    if (up === 'Z') { res += 'z'; x = sx; y = sy; rx0 = rsx; ry0 = rsy; return; }
    if (args.length % n) throw new Error('nombre d\'arguments ' + c);
    for (let k = 0; k < args.length; k += n) {
      const a = args.slice(k, k + n);
      const cmd = (up === 'M' && k > 0) ? 'l' : up.toLowerCase();
      let nums = [];
      if (up === 'H') { const nx = rel ? x + a[0] : a[0]; const rnx = r(nx); nums = [rnx - rx0]; x = nx; rx0 = rnx; }
      else if (up === 'V') { const ny = rel ? y + a[0] : a[0]; const rny = r(ny); nums = [rny - ry0]; y = ny; ry0 = rny; }
      else if (up === 'A') {
        const nx = rel ? x + a[5] : a[5], ny = rel ? y + a[6] : a[6];
        const rnx = r(nx), rny = r(ny);
        nums = [a[0], a[1], a[2]];
        res += cmd + join(nums) + ' ' + a[3] + ' ' + a[4] + ' ' + join([rnx - rx0, rny - ry0]);
        x = nx; y = ny; rx0 = rnx; ry0 = rny; continue;
      } else {
        for (let j = 0; j < n; j += 2) {
          const px = rel ? x + a[j] : a[j], py = rel ? y + a[j + 1] : a[j + 1];
          nums.push(r(px) - rx0, r(py) - ry0);
        }
        x = rel ? x + a[n - 2] : a[n - 2]; y = rel ? y + a[n - 1] : a[n - 1];
        rx0 = r(x); ry0 = r(y);
      }
      if (up === 'M' && k === 0) { sx = x; sy = y; rsx = rx0; rsy = ry0; }
      res += cmd + join(nums);
    }
  });
  return res;
}

fs.mkdirSync(out, { recursive: true });
let before = 0, after = 0, missing = 0;
slugs.forEach((slug) => [1, 2, 3].forEach((i) => {
  const file = path.join(src, slug + '-' + i + '.svg');
  if (!fs.existsSync(file)) { missing++; console.log('manquant : ' + slug + '-' + i); return; }
  const txt = fs.readFileSync(file, 'utf8');
  before += txt.length;
  const ds = [...txt.matchAll(/<path\b[^>]*\sd="([^"]+)"/g)].map((m) => m[1]);
  if (!ds.length) throw new Error('aucun tracé dans ' + file);
  const d = ds.map((p) => simplify(p, 0)).join('');
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><path fill="#fff" fill-rule="evenodd" d="' + d + '"/></svg>';
  after += svg.length;
  fs.writeFileSync(path.join(out, slug + '-' + i + '.svg'), svg);
}));
fs.writeFileSync(path.join(out, 'LICENCE.txt'), 'Dessins : Workout Guide de Bryl Lim (github.com/bryllim/workout-guide), d\'après Everkinetic.\n'
  + 'Licence CC BY-SA 4.0 (creativecommons.org/licenses/by-sa/4.0/deed.fr).\n'
  + 'Modifications : tracés simplifiés (coordonnées arrondies) par tools/build_drawings.js. Ces fichiers modifiés restent sous CC BY-SA 4.0.\n');
console.log(slugs.length + ' exercices, ' + (slugs.length * 3 - missing) + ' fichiers, ' + Math.round(before / 1024) + ' Ko → ' + Math.round(after / 1024) + ' Ko' + (missing ? ', ' + missing + ' manquants' : ''));
