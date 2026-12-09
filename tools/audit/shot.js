/* Captures rapides d'écrans précis (outil local). Ex. : node tools/audit/shot.js <dossier> <thème> <largeur>x<hauteur> "<js à exécuter>|<nom>" ...
   Chaque étape exécute le JS dans la page (profil démo neuf), attend, puis prend une capture <nom>.png. */
const http = require('http'), fs = require('fs'), path = require('path');
const { webkit } = require('./node_modules/playwright');
const ROOT = path.resolve(__dirname, '../../app');
const [dir, theme, size, ...steps] = process.argv.slice(2);
const [W, H] = size.split('x').map(Number);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
(async () => {
  const srv = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(res); }).listen(0, '127.0.0.1');
  await new Promise((r) => srv.on('listening', r));
  const b = await webkit.launch();
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, colorScheme: theme, serviceWorkers: 'block', locale: 'fr-FR' });
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => console.log('erreur JS :', String(e).slice(0, 200)));
  await pg.goto('http://127.0.0.1:' + srv.address().port + '/index.html');
  await pg.waitForFunction(() => window.K && K.app && window.startQuickDemo);
  await pg.evaluate((t) => { startQuickDemo(); K.theme.set(t); const p = K.profiles.active(); p.tips = { seen: {}, off: true }; }, theme);
  fs.mkdirSync(dir, { recursive: true });
  for (const s of steps) { const i = s.lastIndexOf('|'); const js = s.slice(0, i), name = s.slice(i + 1);
    const r = await pg.evaluate('(async () => { ' + js + ' })()'); if (r !== undefined) console.log(name, ':', JSON.stringify(r));
    await pg.waitForTimeout(700); await pg.screenshot({ path: path.join(dir, name + '.png') }); }
  await b.close(); srv.close();
})();
