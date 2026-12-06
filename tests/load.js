// Charge les scripts de l'appli dans un contexte isolé pour tester la logique sans navigateur.
const vm = require('vm'), fs = require('fs'), path = require('path');
module.exports = function load(files) {
  const ctx = { console, Math, Date, JSON };
  ctx.window = ctx; ctx.self = ctx; ctx.TextEncoder = TextEncoder; ctx.TextDecoder = TextDecoder; ctx.Blob = Blob; ctx.File = File; ctx.DecompressionStream = DecompressionStream; ctx.CompressionStream = CompressionStream; ctx.confirm = () => true; ctx.Response = Response; ctx.TextDecoderStream = TextDecoderStream; ctx.setTimeout = setTimeout; ctx.btoa = btoa; ctx.atob = atob; ctx.DataView = DataView; ctx.Uint8Array = Uint8Array; ctx.localStorage = { _d: {}, getItem(k){return this._d[k]??null}, setItem(k,v){this._d[k]=String(v)}, removeItem(k){delete this._d[k]} };
  vm.createContext(ctx);
  const base = path.join(__dirname, '..', 'app');
  files.forEach(f => vm.runInContext(fs.readFileSync(path.join(base, f), 'utf8'), ctx, { filename: f }));
  return ctx.K;
};
