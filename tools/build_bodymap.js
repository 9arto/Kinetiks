/* Régénère app/js/data/body_shapes.js (schéma des muscles, face et dos) depuis MuscleMap (MIT).
   Source : github.com/Jsplice/MuscleMap — fichiers male-front.ts et male-back.ts.
   Usage : node tools/build_bodymap.js <dossier contenant male-front.ts et male-back.ts>
   Le script lit ces fichiers comme du texte (aucune exécution) et ne garde que les tracés valides. */
const fs = require('fs');
const path = require('path');
const dir = process.argv[2];
if (!dir) { console.log('Usage : node tools/build_bodymap.js <dossier>'); process.exit(1); }
const PATH = /^[MmLlHhVvCcSsQqTtAaZz0-9 .,\-e]+$/;
// Groupes MuscleMap → muscles de l'appli (K.MUSCLES).
const MAP = { CHEST: 'pecs', CORE: 'abdos', OBLIQUES: 'abdos', BICEPS: 'biceps', TRICEPS: 'triceps', SHOULDERS_FRONT: 'epaules',
  SHOULDERS_SIDE: 'epaules', SHOULDERS_REAR: 'epaules', QUADS: 'quadriceps', CALVES: 'mollets', FOREARMS: 'avant_bras',
  TRAPEZIUS: 'trapezes', LATS: 'dos', RHOMBOIDS: 'dos', BACK_LOWER: 'lombaires', GLUTES: 'fessiers', HAMSTRINGS: 'ischios',
  ADDUCTORS: 'adducteurs', ABDUCTORS: 'fessiers' }; // abducteurs = moyen fessier / tenseur, comptés avec les fessiers
const out = {};
for (const v of ['front', 'back']) {
  const t = fs.readFileSync(path.join(dir, 'male-' + v + '.ts'), 'utf8');
  const outline = [...t.matchAll(/\{ id: "(\w+)", side: "(\w+)", d: "([^"]+)"/g)].map((x) => x[3]).filter((p) => PATH.test(p));
  const muscles = [...t.matchAll(/\{ group: "(\w+)", side: "(\w+)",(?: id: "\w+",)? d: "([^"]+)"/g)].filter((x) => PATH.test(x[3])).map((x) => {
    if (!(x[1] in MAP)) throw new Error('groupe inconnu ' + x[1]);
    return [MAP[x[1]], x[3]];
  });
  if (!outline.length || !muscles.length) throw new Error('rien trouvé pour ' + v);
  out[v] = { outline, muscles };
}
const head = '/* Schéma des muscles (face et dos), repère 1024 × 1536.\n'
  + '   Source : MuscleMap — Copyright (c) 2026 Jsplice / MuscleMap contributors, licence MIT\n'
  + '   (github.com/Jsplice/MuscleMap). Régénérer : node tools/build_bodymap.js <dossier> */\n';
fs.writeFileSync(path.join(__dirname, '..', 'app', 'js', 'data', 'body_shapes.js'), head + 'window.K = window.K || {};\nK.BODY_MM = ' + JSON.stringify(out) + ';\n');
console.log('face', out.front.muscles.length, 'muscles ; dos', out.back.muscles.length, 'muscles');
