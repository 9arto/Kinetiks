/* ============================================================================
   Kinetiks — DONNÉES DE L'APPLI SANTÉ (iPhone) + FORME DU JOUR
   Un site web ne peut pas lire Santé directement (Apple le réserve aux applis
   installées depuis l'App Store). Deux chemins :
   1. Export complet : Santé → photo de profil → « Exporter toutes les données
      de santé » → fichier export.zip → l'ouvrir ici. Lu en flux, sur le
      téléphone (rien n'est envoyé), même s'il fait plusieurs centaines de Mo.
   2. Raccourci iOS (mise à jour régulière) : il copie des lignes
      « type;date;valeur » qu'on colle ici (guide : docs/RACCOURCI_SANTE.md).
   Ce qui est gardé : poids, % de gras, tour de taille, pas, énergie active,
   fréquence cardiaque au repos, VFC, sommeil. Données sensibles : elles
   restent sur le téléphone, ne vont jamais au Club ni dans la sauvegarde en
   ligne ; le coach IA n'en reçoit que des moyennes.
   ============================================================================ */
window.K = window.K || {};

(() => {

const KEYS = {
  weight: { label: 'Poids', unit: 'kg', keep: 1100 },
  bf: { label: '% de gras', unit: '%', keep: 1100 },
  waist: { label: 'Tour de taille', unit: 'cm', keep: 1100 },
  steps: { label: 'Pas', unit: '/jour', keep: 400 },
  active: { label: 'Énergie active', unit: 'kcal', keep: 400 },
  rhr: { label: 'FC au repos', unit: 'bpm', keep: 400 },
  hrv: { label: 'VFC', unit: 'ms', keep: 400 },
  sleep: { label: 'Sommeil', unit: 'h', keep: 400 }
};
const HK = {
  HKQuantityTypeIdentifierBodyMass: 'weight',
  HKQuantityTypeIdentifierBodyFatPercentage: 'bf',
  HKQuantityTypeIdentifierWaistCircumference: 'waist',
  HKQuantityTypeIdentifierStepCount: 'steps',
  HKQuantityTypeIdentifierActiveEnergyBurned: 'active',
  HKQuantityTypeIdentifierRestingHeartRate: 'rhr',
  HKQuantityTypeIdentifierHeartRateVariabilitySDNN: 'hrv',
  HKCategoryTypeIdentifierSleepAnalysis: 'sleep'
};
/* Noms acceptés dans le texte du Raccourci. */
const ALIAS = {
  poids: 'weight', weight: 'weight', masse: 'weight',
  gras: 'bf', bf: 'bf', 'graisse': 'bf', 'masse grasse': 'bf',
  taille: 'waist', waist: 'waist', 'tour de taille': 'waist',
  pas: 'steps', steps: 'steps',
  actif: 'active', active: 'active', 'energie active': 'active', energie: 'active',
  repos: 'rhr', rhr: 'rhr', fc: 'rhr', 'fc repos': 'rhr', 'frequence cardiaque au repos': 'rhr',
  vfc: 'hrv', hrv: 'hrv',
  sommeil: 'sleep', sleep: 'sleep'
};
const RANGE = { weight: [30, 300], bf: [3, 70], waist: [40, 200], steps: [0, 100000], active: [0, 8000], rhr: [25, 140], hrv: [3, 300], sleep: [0, 16] };
const MONTHS = { janv: 1, jan: 1, fevr: 2, fev: 2, feb: 2, mars: 3, mar: 3, avr: 4, apr: 4, mai: 5, may: 5, juin: 6, jun: 6, juil: 7, jul: 7, aout: 8, aug: 8, sept: 9, sep: 9, oct: 10, nov: 11, dec: 12 };
const pad = (n) => String(n).padStart(2, '0');
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
const addDays = (iso, n) => K.nutrition.addDays(iso, n);
const today = () => K.ui.today();

/* « 2024-01-05 », « 05/01/2024 », « 5 janv. 2024 à 08:12 » → « 2024-01-05 ». */
function parseDate(s) {
  s = norm(s);
  // v0.18.8 : le raccourci simplifié écrit « aujourd'hui » ou « hier ».
  if (/^aujourd.?hui$|^today$/.test(s)) return today();
  if (/^hier$|^yesterday$/.test(s)) return addDays(today(), -1);
  let m = /(\d{4})-(\d{2})-(\d{2})/.exec(s);
  if (m) return m[1] + '-' + m[2] + '-' + m[3];
  m = /(\d{1,2})[/.](\d{1,2})[/.](\d{4})/.exec(s);
  if (m) return m[3] + '-' + pad(m[2]) + '-' + pad(m[1]);
  m = /(\d{1,2})\s+([a-z]+)\.?\s+(\d{4})/.exec(s);
  if (m && MONTHS[m[2].slice(0, 4)] || m && MONTHS[m[2].slice(0, 3)]) return m[3] + '-' + pad(MONTHS[m[2].slice(0, 4)] || MONTHS[m[2].slice(0, 3)]) + '-' + pad(m[1]);
  return null;
}
/* Date Apple « 2024-01-05 08:12:00 +0100 » → millisecondes. */
function appleMs(s) {
  const m = /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2}) ([+-]\d{2})(\d{2})/.exec(s || '');
  return m ? Date.parse(m[1] + 'T' + m[2] + m[3] + ':' + m[4]) : NaN;
}
function convert(key, v, unit) {
  unit = String(unit || '');
  if (key === 'weight') return unit === 'lb' ? v * 0.45359237 : unit === 'g' ? v / 1000 : v;
  if (key === 'bf') return v <= 1 ? v * 100 : v;
  if (key === 'waist') return unit === 'in' ? v * 2.54 : unit === 'm' ? v * 100 : unit === 'mm' ? v / 10 : v;
  if (key === 'active') return unit === 'kJ' ? v / 4.184 : v;
  return v;
}

/* Accumulateur : moyenne, dernière valeur, ou somme par source (pas, énergie, sommeil :
   l'iPhone ET la montre comptent les mêmes pas, on garde la source la plus complète). */
function newAcc() { return { last: {}, avg: {}, bySrc: {} }; }
function accAdd(acc, key, date, v, src, time) {
  if (!date) return;
  const r = RANGE[key];
  if (key === 'steps' || key === 'active' || key === 'sleep') {
    const d = (acc.bySrc[key] = acc.bySrc[key] || {});
    const s = (d[date] = d[date] || {});
    s[src || '?'] = (s[src || '?'] || 0) + v;
    return;
  }
  if (!(v >= r[0] && v <= r[1])) return;
  if (key === 'rhr' || key === 'hrv') {
    const d = (acc.avg[key] = acc.avg[key] || {});
    const a = (d[date] = d[date] || [0, 0]);
    a[0] += v; a[1]++;
    return;
  }
  const d = (acc.last[key] = acc.last[key] || {});
  if (!d[date] || (time || 0) >= d[date][1]) d[date] = [v, time || 0];
}
function accResult(acc) {
  const out = {};
  const round = (k, v) => (k === 'steps' || k === 'active' || k === 'rhr' ? Math.round(v) : Math.round(v * 10) / 10);
  Object.keys(acc.last).forEach((k) => { out[k] = {}; Object.keys(acc.last[k]).forEach((d) => { out[k][d] = round(k, acc.last[k][d][0]); }); });
  Object.keys(acc.avg).forEach((k) => { out[k] = {}; Object.keys(acc.avg[k]).forEach((d) => { const a = acc.avg[k][d]; out[k][d] = round(k, a[0] / a[1]); }); });
  Object.keys(acc.bySrc).forEach((k) => {
    out[k] = out[k] || {};
    Object.keys(acc.bySrc[k]).forEach((d) => {
      const v = Math.max.apply(null, Object.values(acc.bySrc[k][d]));
      if (v >= RANGE[k][0] && v <= RANGE[k][1] && (k !== 'sleep' || v >= 1)) out[k][d] = round(k, v);
    });
  });
  return out;
}

/* Une ligne d'export.xml → accumulateur. */
const RE_ATTR = /(\w+)="([^"]*)"/g;
function parseRecordLine(line, acc, minDate) {
  const i = line.indexOf('<Record type="');
  if (i < 0) return;
  const t = line.slice(i + 14, line.indexOf('"', i + 14));
  const key = HK[t];
  if (!key) return;
  const a = {};
  let m;
  RE_ATTR.lastIndex = i;
  while ((m = RE_ATTR.exec(line))) { a[m[1]] = m[2]; if (m.index > i + 2000) break; }
  if (key === 'sleep') {
    if (!/Asleep/.test(a.value || '')) return; // « au lit » ou « éveillé » ne comptent pas
    const h = (appleMs(a.endDate) - appleMs(a.startDate)) / 36e5;
    const d = (a.endDate || '').slice(0, 10);
    if (h > 0 && h < 16 && d >= minDate) accAdd(acc, 'sleep', d, h, a.sourceName);
    return;
  }
  const d = (a.startDate || '').slice(0, 10);
  if (d < minDate) return;
  const v = convert(key, Number(a.value), a.unit);
  if (isFinite(v)) accAdd(acc, key, d, v, a.sourceName, appleMs(a.startDate));
}

K.health = {
  KEYS,
  parseDate, appleMs,

  normalize(raw) {
    const r = raw && typeof raw === 'object' ? raw : {};
    const out = { series: {}, feel: {}, importedAt: /^\d{4}-\d{2}-\d{2}/.test(r.importedAt || '') ? String(r.importedAt).slice(0, 25) : null };
    Object.keys(KEYS).forEach((k) => {
      const src = r.series && r.series[k];
      if (!src || typeof src !== 'object') return;
      const d = {};
      Object.keys(src).filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x)).forEach((x) => { const v = Number(src[x]); if (isFinite(v) && v >= RANGE[k][0] && v <= RANGE[k][1]) d[x] = v; });
      if (Object.keys(d).length) out.series[k] = d;
    });
    Object.keys(r.feel || {}).filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x) && [1, 2, 3].includes(r.feel[x])).forEach((x) => { out.feel[x] = r.feel[x]; });
    return out;
  },
  data(p) { if (!p.health) p.health = this.normalize(null); return p.health; },
  has(p) { return !!(p.health && Object.keys(p.health.series).length); },

  /* Série triée [{date, v}] sur les N derniers jours. */
  series(p, key, days) {
    const d = p.health && p.health.series[key];
    if (!d) return [];
    const from = days ? addDays(today(), -days) : '';
    return Object.keys(d).filter((x) => x >= from).sort().map((x) => ({ date: x, v: d[x] }));
  },
  latest(p, key, maxDays) {
    const s = this.series(p, key, maxDays);
    return s.length ? s[s.length - 1] : null;
  },
  /* Moyenne sur N jours (hors aujourd'hui, journée incomplète), null si moins de minCount valeurs. */
  avg(p, key, days, minCount, exclude) {
    const t = exclude || today();
    const s = this.series(p, key, days + 1).filter((x) => x.date < t);
    if (s.length < (minCount || 1)) return null;
    return s.reduce((a, x) => a + x.v, 0) / s.length;
  },

  /* ---------- Lecture du texte du Raccourci ---------- */
  parseText(text) {
    const acc = newAcc();
    let ok = 0, bad = 0;
    String(text || '').split(/\r?\n/).forEach((line) => {
      if (!line.trim()) return;
      const parts = line.split(/[;\t|]/).map((x) => x.trim());
      if (parts.length < 3) { bad++; return; }
      const key = ALIAS[norm(parts[0])];
      const date = parseDate(parts[1]);
      const v = Number(parts[2].replace(/\s/g, '').replace(',', '.').replace(/[^\d.-]/g, ''));
      if (!key || !date || !isFinite(v)) { bad++; return; }
      // Le Raccourci donne déjà des totaux par jour (pas, énergie) ou des valeurs ponctuelles.
      accAdd(acc, key, date, key === 'bf' && v <= 1 ? v * 100 : v, 'raccourci', ok);
      ok++;
    });
    return { series: accResult(acc), lines: ok, bad };
  },

  /* ---------- Lecture du fichier d'export (zip ou export.xml) ---------- */
  async readFile(file, onProgress) {
    if (!file) throw new Error('Aucun fichier.');
    const isZip = /\.zip$/i.test(file.name) || file.type === 'application/zip';
    let stream, total;
    if (isZip) {
      if (typeof DecompressionStream === 'undefined') throw new Error('Ce navigateur ne sait pas ouvrir les .zip (iOS 16.4 minimum). Mets à jour l\'iPhone, ou décompresse le fichier et choisis export.xml.');
      const e = await this._zipEntry(file);
      total = e.size || e.csize * 8;
      const raw = file.slice(e.start, e.start + e.csize).stream();
      stream = e.method === 0 ? raw : raw.pipeThrough(new DecompressionStream('deflate-raw'));
    } else {
      stream = file.stream();
      total = file.size;
    }
    const acc = newAcc();
    const minDate = addDays(today(), -1100);
    const reader = stream.pipeThrough(new TextDecoderStream()).getReader();
    let buf = '', done = 0, lines = 0, lastTick = 0;
    for (;;) {
      const r = await reader.read();
      if (r.done) break;
      done += r.value.length;
      buf += r.value;
      let nl;
      let start = 0;
      while ((nl = buf.indexOf('\n', start)) >= 0) {
        const line = buf.slice(start, nl);
        parseRecordLine(line, acc, minDate);
        start = nl + 1;
        lines++;
      }
      buf = buf.slice(start);
      if (onProgress && done - lastTick > 4e6) { lastTick = done; onProgress(Math.min(0.99, done / total), lines); await new Promise((res) => setTimeout(res, 0)); }
    }
    if (buf) parseRecordLine(buf, acc, minDate);
    return { series: accResult(acc), lines };
  },

  /* Trouve export.xml dans le zip (répertoire central, zip64 compris). */
  async _zipEntry(file) {
    const tailLen = Math.min(file.size, 65557 + 20);
    const tail = new DataView(await file.slice(file.size - tailLen).arrayBuffer());
    let eocd = -1;
    for (let i = tailLen - 22; i >= 0; i--) if (tail.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) throw new Error('Fichier zip illisible (abîmé ou incomplet).');
    let cdOff = tail.getUint32(eocd + 16, true), cdSize = tail.getUint32(eocd + 12, true);
    const u64 = (dv, o) => dv.getUint32(o, true) + dv.getUint32(o + 4, true) * 4294967296;
    if (cdOff === 0xFFFFFFFF || cdSize === 0xFFFFFFFF) {
      const loc = eocd - 20;
      if (loc < 0 || tail.getUint32(loc, true) !== 0x07064b50) throw new Error('Zip64 illisible.');
      const z64off = u64(tail, loc + 8);
      const z = new DataView(await file.slice(z64off, z64off + 56).arrayBuffer());
      cdSize = u64(z, 40); cdOff = u64(z, 48);
    }
    const cd = new DataView(await file.slice(cdOff, cdOff + cdSize).arrayBuffer());
    const dec = new TextDecoder();
    let o = 0, found = null;
    while (o + 46 <= cd.byteLength && cd.getUint32(o, true) === 0x02014b50) {
      const method = cd.getUint16(o + 10, true);
      let csize = cd.getUint32(o + 20, true), size = cd.getUint32(o + 24, true);
      const nl = cd.getUint16(o + 28, true), el = cd.getUint16(o + 30, true), cl = cd.getUint16(o + 32, true);
      let off = cd.getUint32(o + 42, true);
      const name = dec.decode(new Uint8Array(cd.buffer, o + 46, nl));
      // Champ zip64 : tailles / position réelles si > 4 Go.
      let e = o + 46 + nl;
      const eEnd = e + el;
      while (e + 4 <= eEnd) {
        const id = cd.getUint16(e, true), len = cd.getUint16(e + 2, true);
        if (id === 1) {
          let q = e + 4;
          if (size === 0xFFFFFFFF) { size = u64(cd, q); q += 8; }
          if (csize === 0xFFFFFFFF) { csize = u64(cd, q); q += 8; }
          if (off === 0xFFFFFFFF) { off = u64(cd, q); }
        }
        e += 4 + len;
      }
      if (/(^|\/)export\.xml$/.test(name)) { found = { method, csize, size, off }; break; }
      o = eEnd + cl;
    }
    if (!found) throw new Error('Pas de fichier export.xml dans ce zip : est-ce bien l\'export de l\'appli Santé ?');
    if (found.method !== 0 && found.method !== 8) throw new Error('Compression du zip non prise en charge.');
    const lh = new DataView(await file.slice(found.off, found.off + 30).arrayBuffer());
    if (lh.getUint32(0, true) !== 0x04034b50) throw new Error('Zip abîmé.');
    found.start = found.off + 30 + lh.getUint16(26, true) + lh.getUint16(28, true);
    return found;
  },

  /* ---------- Fusion dans le profil ---------- */
  merge(p, series) {
    const h = this.data(p);
    const res = { added: {}, weightAdded: 0, waistAdded: 0, bfSet: null };
    Object.keys(series).forEach((k) => {
      if (!KEYS[k]) return;
      const d = (h.series[k] = h.series[k] || {});
      Object.keys(series[k]).forEach((x) => { if (d[x] !== series[k][x]) res.added[k] = (res.added[k] || 0) + 1; d[x] = series[k][x]; });
      // On ne garde que la période utile.
      const min = addDays(today(), -KEYS[k].keep);
      Object.keys(d).forEach((x) => { if (x < min) delete d[x]; });
    });
    // Pesées : ajoutées aux jours sans pesée saisie dans l'appli (la saisie manuelle reste prioritaire).
    const w = series.weight || {};
    const have = new Set(p.weightLog.map((e) => e.date));
    Object.keys(w).forEach((x) => { if (!have.has(x) && w[x] >= K.LIMITS.weight[0] && w[x] <= K.LIMITS.weight[1]) { p.weightLog.push({ date: x, kg: Math.round(w[x] * 10) / 10 }); res.weightAdded++; } });
    if (res.weightAdded) K.profiles._sortLog(p);
    // Tour de taille → mensurations (sans écraser une mesure saisie).
    const wa = series.waist || {};
    Object.keys(wa).forEach((x) => {
      let m = p.measures.find((e) => e.date === x);
      if (m && m.waist != null) return;
      if (!m) { m = { date: x }; p.measures.push(m); }
      m.waist = Math.round(wa[x] * 10) / 10;
      res.waistAdded++;
    });
    if (res.waistAdded) p.measures.sort((a, b) => a.date.localeCompare(b.date));
    // % de gras : rempli seulement si le profil n'en a pas.
    const lb = this.latest(p, 'bf', 90);
    if (p.bf == null && lb) { p.bf = Math.round(lb.v * 2) / 2; res.bfSet = p.bf; }
    h.importedAt = new Date().toISOString();
    return res;
  },
  clear(p) { p.health = this.normalize(null); },

  /* ---------- Forme du jour ---------- */
  readiness(p, date) {
    date = date || today();
    const h = p.health || { series: {}, feel: {} };
    const reasons = [];
    let score = 0, signals = 0;
    const sleep = h.series.sleep && h.series.sleep[date];
    if (sleep != null) {
      signals++;
      if (sleep < 5) { score += 2; reasons.push('nuit courte (' + K.ui.fmtNum(sleep, 1) + ' h)'); }
      else if (sleep < 6) { score += 1; reasons.push('sommeil un peu court (' + K.ui.fmtNum(sleep, 1) + ' h)'); }
      else reasons.push('sommeil ' + K.ui.fmtNum(sleep, 1) + ' h');
    }
    const cmp = (key) => {
      const v = h.series[key] && h.series[key][date];
      const base = this.avg(p, key, 30, 7, date);
      return v != null && base ? { v, base } : null;
    };
    const rhr = cmp('rhr');
    if (rhr) {
      signals++;
      const d = rhr.v - rhr.base;
      if (d >= 7) { score += 2; reasons.push('FC au repos +' + Math.round(d) + ' bpm'); }
      else if (d >= 4) { score += 1; reasons.push('FC au repos +' + Math.round(d) + ' bpm'); }
      else reasons.push('FC au repos normale');
    }
    const hrv = cmp('hrv');
    if (hrv) {
      signals++;
      const r = hrv.v / hrv.base;
      if (r <= 0.75) { score += 2; reasons.push('VFC basse (−' + Math.round((1 - r) * 100) + ' %)'); }
      else if (r <= 0.88) { score += 1; reasons.push('VFC un peu basse (−' + Math.round((1 - r) * 100) + ' %)'); }
      else reasons.push('VFC normale');
    }
    const feel = h.feel && h.feel[date];
    if (feel) {
      signals++;
      if (feel === 3) { score += 2; reasons.push('tu te sens fatigué'); }
      else if (feel === 2) { score += 1; reasons.push('ressenti : moyen'); }
      else reasons.push('tu te sens bien');
    }
    if (!signals) return null;
    let level = score <= 1 ? 'go' : score <= 3 ? 'moderate' : 'easy';
    // Seul le ressenti est connu : on le suit tel quel (« moyen » = séance adaptée).
    if (signals === 1 && feel) level = feel === 1 ? 'go' : feel === 2 ? 'moderate' : 'easy';
    return { level, score, reasons, feel: feel || null, auto: signals - (feel ? 1 : 0) };
  },
  setFeel(v) {
    const p = K.profiles.active();
    const h = this.data(p);
    h.feel[today()] = v;
    const min = addDays(today(), -60);
    Object.keys(h.feel).forEach((x) => { if (x < min) delete h.feel[x]; });
    K.db.save();
    K.app.render();
  },
  readinessCard(p) {
    const r = this.readiness(p);
    const training = K.nutrition.isTraining(p, today());
    if (!r) {
      if (!training) return '';
      return '<div class="card" style="padding:12px 14px;"><div class="label-xs">Forme du jour</div>'
        + '<div class="btn-row"><button type="button" class="btn-secondary" onclick="K.health.setFeel(1)">En forme</button>'
        + '<button type="button" class="btn-secondary" onclick="K.health.setFeel(2)">Moyen</button>'
        + '<button type="button" class="btn-secondary" onclick="K.health.setFeel(3)">Fatigué</button></div></div>';
    }
    const txt = {
      go: ['<i class="lvl-dot lvl-go"></i>', 'Feu vert', 'Séance normale : vise tes charges et tes répétitions.'],
      moderate: ['<i class="lvl-dot lvl-mid"></i>', 'Forme moyenne', 'Fais la séance, mais garde 1 répétition de plus en réserve (RIR +1). Si l\'échauffement te paraît lourd, retire 1 série par exercice.'],
      easy: ['<i class="lvl-dot lvl-low"></i>', 'Récupération à privilégier', 'Séance allégée (moitié des séries, charges habituelles) ou 30 min de marche et mobilité. Le muscle se construit pendant la récupération.']
    }[r.level];
    return '<div class="rationale-box"><strong>' + txt[0] + ' Forme du jour : ' + txt[1] + '</strong>'
      + '<br><span class="note" style="margin:0;">' + K.ui.esc(r.reasons.join(' · ')) + '</span>'
      + '<br>' + (training ? txt[2] : 'Jour de repos : marche, sommeil, protéines.')
      + (r.auto ? '<br><span class="note" style="margin:0;">D\'après Santé, comparé à ta moyenne des 30 derniers jours. Indicatif : ton ressenti compte autant.</span>' : '')
      + (r.feel ? '' : '<div class="btn-row" style="margin-top:8px;"><button type="button" class="btn-ghost" onclick="K.health.setFeel(1)">En forme</button><button type="button" class="btn-ghost" onclick="K.health.setFeel(2)">Moyen</button><button type="button" class="btn-ghost" onclick="K.health.setFeel(3)">Fatigué</button></div>')
      + '</div>';
  },

  /* ---------- Écrans ---------- */
  card(p) {
    const h = p.health;
    const has = this.has(p);
    const esc = K.ui.esc;
    const counts = has ? Object.keys(h.series).map((k) => esc(KEYS[k].label) + ' : ' + Object.keys(h.series[k]).length + ' j').join(' · ') : '';
    return '<div class="card"><div class="card-header"><div class="label-xs" style="margin:0;">Données Santé (iPhone)</div>'
      + (has ? '<span class="quota-badge">importées</span>' : '<span class="tag">aucune</span>') + '</div>'
      + (has ? '<p class="note" style="margin-top:0;">Dernier import : ' + K.ui.fmtDate((h.importedAt || '').slice(0, 10)) + '<br>' + counts + '</p>' : '<p class="note" style="margin-top:0;">Récupère ton historique (poids, % de gras, tour de taille, pas, sommeil, cœur) pour des repères plus justes et la « forme du jour ».</p>')
      + '<div class="btn-row"><button type="button" class="btn-secondary" onclick="K.health.openImport()">' + (has ? 'Mettre à jour' : 'Importer') + '</button>'
      + (has ? '<button type="button" class="btn-danger" onclick="K.health.askClear()">Effacer</button>' : '') + '</div>'
      + '<p class="note">Restent sur ce téléphone : jamais envoyées au Club ni à la sauvegarde en ligne.</p></div>';
  },
  askClear() {
    if (!window.confirm('Effacer les données Santé importées ? (Les pesées et mensurations déjà ajoutées restent dans ton historique.)')) return;
    this.clear(K.profiles.active());
    K.db.save();
    K.app.render();
    K.ui.toast('Données Santé effacées.');
  },
  openImport() {
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">Importer depuis Santé</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + '<div class="label-xs">1. Tout l\'historique (une fois)</div>'
      + '<ol class="note" style="margin-top:0;padding-left:18px;"><li>Appli <b>Santé</b> → ta photo en haut à droite.</li><li>Tout en bas : <b>Exporter toutes les données de santé</b> → Exporter (1 à 5 min).</li><li><b>Enregistrer dans Fichiers</b>.</li><li>Ici : choisis le fichier <b>export.zip</b>.</li></ol>'
      + '<label class="btn-primary" style="display:block;text-align:center;cursor:pointer;">Choisir export.zip<input type="file" accept=".zip,.xml,application/zip,text/xml" style="display:none;" onchange="K.health.importFile(this)"></label>'
      + '<div id="hkProgress" class="note"></div>'
      + '<div class="label-xs" style="margin-top:16px;">2. Mises à jour rapides (Raccourci)</div>'
      + '<p class="note" style="margin-top:0;">Un raccourci iOS copie tes dernières valeurs ; colle-les ci-dessous. Format d\'une ligne : <span class="mono">poids;2026-12-03;80,4</span> (types : poids, gras, taille, pas, actif, repos, vfc, sommeil). Guide pas à pas dans docs/RACCOURCI_SANTE.md.</p>'
      + '<textarea id="hkText" rows="4" style="width:100%;" placeholder="poids;2026-12-03;80,4&#10;pas;2026-12-03;8450"></textarea>'
      + '<div class="btn-row" style="margin-top:8px;"><button type="button" class="btn-secondary" onclick="K.health.pasteClip()">Coller</button>'
      + '<button type="button" class="btn-primary" onclick="K.health.importText()">Importer le texte</button></div>'
      + '<p class="note">Le fichier est lu sur le téléphone : rien n\'est envoyé sur internet.</p>');
  },
  /* v0.18.8 : « Mettre à jour » en 1 toucher (anneaux Pas / Sommeil d'Aujourd'hui).
     Le raccourci « Pas → Kinetiks » a copié ses lignes ; on les lit et on les importe sans fenêtre.
     Presse-papiers refusé, vide ou sans ligne reconnue : petite fenêtre qui explique quoi faire. */
  async quickUpdate() {
    let t = '';
    try { t = await navigator.clipboard.readText(); } catch (e) { t = ''; }
    const r = this.parseText(t);
    if (!r.lines) { this.openQuick(!!String(t).trim()); return; }
    const p = K.profiles.active();
    this.merge(p, r.series);
    K.db.save();
    K.app.render();
    const st = r.series.steps, d = K.ui.today();
    const v = st && (st[d] != null ? st[d] : st[Object.keys(st).sort().pop()]);
    K.ui.toast(v != null ? 'Pas mis à jour : ' + Math.round(v).toLocaleString('fr-FR') + (st[d] != null ? ' aujourd\'hui.' : '.') : r.lines + ' valeur' + (r.lines > 1 ? 's' : '') + ' Santé importée' + (r.lines > 1 ? 's' : '') + '.', 3000);
  },
  openQuick(hadText) {
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">Pas depuis Santé</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + (hadText ? '<div class="error-box">Le presse-papiers ne contient pas de valeurs Santé. Lance d\'abord le raccourci « Pas → Kinetiks ».</div>' : '')
      + '<p class="note" style="margin-top:0;">L\'iPhone ne laisse pas une appli web lire Santé toute seule. Un raccourci copie tes pas, puis un toucher ici les importe.</p>'
      + '<div class="label-xs" style="margin-top:14px;">Créer le raccourci (une fois, 2 min)</div>'
      + '<ol class="note" style="margin-top:0;padding-left:18px;">'
      + '<li>Appli <b>Raccourcis</b> → <b>+</b>, nom « Pas → Kinetiks ».</li>'
      + '<li>Action <b>Rechercher des échantillons de santé</b> : type <b>Pas</b>, Date de début <b>est aujourd\'hui</b>, Regrouper par <b>Jour</b>.</li>'
      + '<li>Action <b>Texte</b> : écris <span class="mono">pas;aujourd\'hui;</span> puis ajoute la variable <b>Échantillons de santé</b>.</li>'
      + '<li>Action <b>Copier dans le presse-papiers</b>.</li></ol>'
      + '<div class="label-xs" style="margin-top:14px;">Chaque jour, tout seul (facultatif)</div>'
      + '<p class="note" style="margin-top:0;">Raccourcis → <b>Automatisation</b> → <b>+</b> → <b>Heure de la journée</b> (ex. 20 h), <b>Exécuter immédiatement</b>, puis choisis « Pas → Kinetiks ». Il suffit ensuite de toucher la case Pas dans Aujourd\'hui, puis <b>Coller</b>.</p>'
      + '<button type="button" class="btn-primary" style="width:100%;" onclick="closeSheet();K.health.quickUpdate()">J\'ai lancé le raccourci, importer</button>'
      + '<button type="button" class="btn-link" style="width:100%;margin-top:4px;" onclick="K.health.openImport()">Importer tout l\'historique (export.zip)</button>'
      + '<p class="note">Rien n\'est envoyé sur internet : tout reste sur ce téléphone.</p>');
  },
  async pasteClip() {
    try { document.getElementById('hkText').value = await navigator.clipboard.readText(); }
    catch (e) { K.ui.toast('Accès au presse-papiers refusé : appuie longuement dans la zone puis « Coller ».', 4000); }
  },
  importText() {
    const t = document.getElementById('hkText').value;
    const r = this.parseText(t);
    if (!r.lines) { K.ui.toast('Aucune ligne reconnue. Format : poids;2026-12-03;80,4', 4000); return; }
    this._done(r.series, r.lines + ' ligne' + (r.lines > 1 ? 's' : '') + ' lue' + (r.lines > 1 ? 's' : '') + (r.bad ? ', ' + r.bad + ' ignorée' + (r.bad > 1 ? 's' : '') : ''));
  },
  async importFile(input) {
    const file = input.files && input.files[0];
    if (!file) return;
    const box = document.getElementById('hkProgress');
    const t0 = Date.now();
    box.textContent = 'Lecture de ' + Math.round(file.size / 1e6) + ' Mo… garde l\'écran allumé.';
    try {
      const r = await this.readFile(file, (f) => { box.textContent = 'Lecture… ' + Math.round(f * 100) + ' %'; });
      if (!Object.keys(r.series).length) { box.innerHTML = '<div class="error-box">Aucune donnée utile trouvée (poids, pas, sommeil…) dans ce fichier.</div>'; return; }
      this._done(r.series, 'Fichier lu en ' + Math.round((Date.now() - t0) / 1000) + ' s');
    } catch (e) { box.innerHTML = '<div class="error-box">' + K.ui.esc(e.message || 'Lecture impossible.') + '</div>'; }
  },
  _done(series, head) {
    const p = K.profiles.active();
    const res = this.merge(p, series);
    K.db.save();
    const esc = K.ui.esc;
    const parts = Object.keys(series).map((k) => esc(KEYS[k].label) + ' : ' + Object.keys(series[k]).length + ' jour' + (Object.keys(series[k]).length > 1 ? 's' : ''));
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">Import terminé</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + '<p class="note">' + esc(head) + '.</p><div class="rationale-box">' + parts.join('<br>') + '</div>'
      + '<p class="note">' + res.weightAdded + ' pesée(s) ajoutée(s) à ton historique, ' + res.waistAdded + ' tour(s) de taille ajouté(s) aux mensurations'
      + (res.bfSet != null ? ', % de gras du profil réglé sur ' + K.ui.fmtNum(res.bfSet) + ' %' : '') + '. Les saisies faites dans l\'appli restent prioritaires.</p>'
      + '<p class="note">Tes repères nutrition utilisent maintenant ' + (this.avg(p, 'steps', 14, 7) != null ? 'tes pas réels' : 'ta fréquence d\'entraînement (pas sur moins de 7 jours récents)') + ' et ton % de gras s\'il est connu.</p>'
      + '<button type="button" class="btn-primary" style="width:100%;" onclick="closeSheet();K.app.render()">OK</button>');
    K.app.render();
  },

  /* Résumé pour le coach IA : moyennes seulement. */
  summary(p) {
    if (!this.has(p)) return '';
    const parts = [];
    const a = (k, d, f) => { const v = this.avg(p, k, d, 3); if (v != null) parts.push(f(v)); };
    a('steps', 14, (v) => Math.round(v / 100) * 100 + ' pas/jour');
    a('sleep', 14, (v) => K.ui.fmtNum(v, 1) + ' h de sommeil');
    a('rhr', 14, (v) => 'FC repos ' + Math.round(v) + ' bpm');
    a('active', 14, (v) => Math.round(v) + ' kcal actives/jour');
    return parts.length ? 'SANTÉ (moyennes 14 jours) : ' + parts.join(', ') + '.' : '';
  }
};
})();
