// Régénère app/js/data/body_shapes.js depuis react-body-highlighter (MIT).
// Usage : npm pack react-body-highlighter@2.0.5 ; tar xzf … ; node tools/build_bodymap.js package/src/assets/index.ts > app/js/data/body_shapes.js
const fs = require('fs');
const src = fs.readFileSync(process.argv[2], 'utf8');
const MAP = { CHEST: 'pecs', OBLIQUES: 'abdos', ABS: 'abdos', BICEPS: 'biceps', TRICEPS: 'triceps', FRONT_DELTOIDS: 'epaules', BACK_DELTOIDS: 'epaules',
  TRAPEZIUS: 'trapezes', UPPER_BACK: 'dos', LOWER_BACK: 'lombaires', FOREARM: 'avant_bras', QUADRICEPS: 'quadriceps', HAMSTRING: 'ischios',
  GLUTEAL: 'fessiers', CALVES: 'mollets', LEFT_SOLEUS: 'mollets', RIGHT_SOLEUS: 'mollets', ABDUCTOR: '', ABDUCTORS: '', HEAD: '', NECK: '', KNEES: '' };
const out = {};
for (const side of ['anterior', 'posterior']) {
  const start = src.indexOf('export const ' + side + 'Data');
  const end = side === 'anterior' ? src.indexOf('export const posteriorData') : src.length;
  const body = src.slice(start, end);
  const re = /muscle: MuscleType\.([A-Z_]+),\s*svgPoints: \[([\s\S]*?)\]/g;
  let m; const list = [];
  while ((m = re.exec(body))) {
    if (!(m[1] in MAP)) throw new Error('inconnu ' + m[1]);
    const polys = [...m[2].matchAll(/'([^']+)'/g)].map((x) => x[1].trim().split(/\s+/).map((n) => +(+n).toFixed(1)).join(' '));
    polys.forEach((pts) => list.push([MAP[m[1]], pts]));
  }
  out[side === 'anterior' ? 'front' : 'back'] = list;
}
const head = `/* ============================================================================
   Kinetiks — DESSIN DU CORPS (face / dos) pour le schéma des muscles
   Formes : react-body-highlighter 2.0.5 (github.com/giavinh79/react-body-highlighter),
   elles-mêmes issues de react-native-body-highlighter (HichamELBSI).
   Licence MIT — Copyright (c) 2020 GV79 :
   Permission is hereby granted, free of charge, to any person obtaining a copy of
   this software and associated documentation files (the "Software"), to deal in the
   Software without restriction, including without limitation the rights to use, copy,
   modify, merge, publish, distribute, sublicense, and/or sell copies of the Software,
   and to permit persons to whom the Software is furnished to do so, subject to the
   following conditions: The above copyright notice and this permission notice shall
   be included in all copies or substantial portions of the Software.
   THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND.
   Format : [muscle Kinetiks ('' = tête, cou, genoux, adducteurs : non coloré), points]
   dans un repère 100 × 200. Régénérer : tools/build_bodymap.js
   ============================================================================ */
window.K = window.K || {};
K.BODY_SHAPES = `;
process.stdout.write(head + JSON.stringify(out).replace(/\],\[/g, '],\n  [').replace('"back"', '\n "back"') + ';\n');
