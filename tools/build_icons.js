// Régénère app/js/data/icons.js : icônes Lucide (licence ISC) utilisées par l'appli.
// Usage : npm pack lucide-static ; tar xzf lucide-static-*.tgz ; node tools/build_icons.js package/icons > app/js/data/icons.js
// Ajouter une icône : ajouter son nom (voir lucide.dev/icons) dans NAMES puis relancer.
const fs = require('fs');
const dir = process.argv[2];
const NAMES = ['dumbbell', 'weight', 'biceps-flexed', 'flame', 'zap', 'person-standing', 'footprints', 'leaf', 'building-2', 'house', 'trees',
  'trending-down', 'trending-up', 'refresh-cw', 'scale', 'sparkles', 'globe', 'triangle-alert', 'users', 'megaphone', 'key-round', 'chart-line',
  'chart-column', 'save', 'repeat', 'battery-medium', 'sliders-horizontal', 'timer', 'calendar', 'video', 'share', 'heart', 'heart-pulse', 'target',
  'play', 'pause', 'skip-forward', 'skip-back', 'moon', 'trophy', 'image', 'link', 'flag', 'check', 'x', 'info', 'lightbulb', 'utensils', 'star',
  'thumbs-up', 'ban', 'clock', 'activity', 'rotate-ccw', 'medal', 'camera', 'download', 'upload', 'circle-check', 'bed', 'accessibility', 'stretch-horizontal',
  'plus', 'minus', 'chevron-right', 'chevron-left', 'sun', 'list', 'music', 'arrow-left', 'user', 'ellipsis', 'pencil', 'droplet', 'pill', 'coffee',
  'chevron-up', 'chevron-down', 'trash-2', 'copy', 'search', 'grip-vertical',
  'bike', 'sailboat', 'waves', 'mountain', 'stairs-arrow-up-right'];
const out = {};
for (const n of NAMES) {
  const s = fs.readFileSync(dir + '/' + n + '.svg', 'utf8');
  out[n] = s.slice(s.indexOf('>', s.indexOf('<svg')) + 1, s.lastIndexOf('</svg>')).replace(/\s*\n\s*/g, '').replace(/ \/>/g, '/>').trim();
}
process.stdout.write(`/* ============================================================================
   Kinetiks — ICÔNES (Lucide, lucide.dev, licence ISC)
   ISC License — Copyright (c) Lucide Icons and Contributors.
   Permission to use, copy, modify, and/or distribute this software for any purpose
   with or without fee is hereby granted, provided that the above copyright notice
   and this permission notice appear in all copies.
   THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES.
   Usage : K.icon('dumbbell') → <svg> au trait fin, couleur du texte.
   Régénérer : tools/build_icons.js
   ============================================================================ */
window.K = window.K || {};
K.ICONS = ${JSON.stringify(out, null, 0).replace(/","/g, '",\n  "')};
K.icon = function (name, cls) {
  const d = K.ICONS[name];
  return d ? '<svg class="ico' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>' : '';
};
`);
