// Vérifie v0.36.3 : une mise à jour ne supprime que les anciens caches de Kinetiks. Lancer : node tests/v0363_test.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '..', 'app', 'sw.js'), 'utf8');
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };
const version = src.match(/const VERSION = '([^']+)'/)[1];
const img = src.match(/const IMG = '([^']+)'/)[1];
const foreign = ['en-soi-v0.14.0', 'en-soi-img-v1', 'gamelle-v1', 'autre-kinetiks-v1'];
const names = new Set([version, img, 'kinetiks-v0.4', 'kinetiks-v0.36.2', 'kinetiks-img-v0', ...foreign]);
const handlers = {};
let claimed = false;
const self = { addEventListener: (n, f) => { handlers[n] = f; }, clients: { claim: async () => { claimed = true; } } };
const caches = { keys: async () => [...names], delete: async (k) => names.delete(k) };
vm.runInNewContext(src, { self, caches, importScripts() {}, URL, Request, setTimeout, clearTimeout });
let done;
handlers.activate({ waitUntil: (p) => { done = p; } });
done.then(() => {
  ok(version.startsWith('kinetiks-') && img.startsWith('kinetiks-'), 'les caches de Kinetiks portent son préfixe');
  foreign.forEach((k) => ok(names.has(k), 'cache d\'une autre appli gardé : ' + k));
  ok(names.has(version) && names.has(img), 'caches actuels gardés (code et images)');
  ok(![...names].some((k) => k.startsWith('kinetiks-') && k !== version && k !== img), 'anciens caches de Kinetiks supprimés');
  ok(claimed, 'la nouvelle version prend la main');
  console.log(fails ? fails + ' échec(s)' : 'v0.36.3 : tout est bon');
  process.exit(fails ? 1 : 0);
}).catch((e) => { console.log('ÉCHEC :', e); process.exit(1); });
