/* ============================================================================
   Kinetiks — PARTAGE
   - K.story   : image de fin de séance (1080 × 1920, format story) à partager.
                 Aucune donnée corporelle (poids, % de gras, Santé) n'y figure.
   - K.progShare : partager un programme par lien. Le programme est contenu dans
                 la partie « # » du lien : elle n'est jamais envoyée à un serveur.
   ============================================================================ */
window.K = window.K || {};

K.story = {
  W: 1080, H: 1920,

  async build(s) {
    const p = K.profiles.active();
    const sm = K.sessions.summary(s);
    const prs = K.sessions.newRecords(p, s).slice(0, 3);
    const cs = getComputedStyle(document.documentElement);
    const accent = (cs.getPropertyValue('--accent') || '#E5A00D').trim() || '#E5A00D';
    const c = document.createElement('canvas');
    c.width = this.W; c.height = this.H;
    const g = c.getContext('2d');
    const font = (w, px) => w + ' ' + px + 'px -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
    const mono = (w, px) => w + ' ' + px + 'px ui-monospace, SFMono-Regular, Menlo, monospace';
    // Fond
    const bg = g.createLinearGradient(0, 0, 0, this.H);
    bg.addColorStop(0, '#15181F'); bg.addColorStop(1, '#07080A');
    g.fillStyle = bg; g.fillRect(0, 0, this.W, this.H);
    const glow = g.createRadialGradient(this.W * 0.85, 260, 0, this.W * 0.85, 260, 700);
    glow.addColorStop(0, 'rgba(229,160,13,0.22)'); glow.addColorStop(1, 'rgba(229,160,13,0)');
    g.fillStyle = glow; g.fillRect(0, 0, this.W, this.H);
    const X = 96;
    // En-tête
    g.fillStyle = accent; this._round(g, X, 150, 84, 84, 20); g.fill();
    g.fillStyle = '#090A0C'; g.font = font(900, 54); g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText('K', X + 42, 194);
    g.textAlign = 'left'; g.fillStyle = '#F4F5F7'; g.font = font(800, 44); g.fillText('KINETIKS', X + 112, 194);
    g.textBaseline = 'alphabetic';
    g.fillStyle = '#98A0AE'; g.font = font(600, 36);
    g.fillText(this._date(s.date), X, 360);
    // Titre
    g.fillStyle = '#F4F5F7'; g.font = font(900, 96);
    const lines = this._wrap(g, s.dayName || 'Séance', this.W - 2 * X).slice(0, 2);
    lines.forEach((l, i) => g.fillText(l, X, 480 + i * 108));
    let y = 480 + lines.length * 108 + 40;
    g.fillStyle = accent; g.fillRect(X, y, 120, 8);
    y += 110;
    // Chiffres clés
    const stats = [[sm.minutes + '', 'min'], [sm.sets + '', 'séries'], [K.ui.fmtNum(sm.volume / 1000, 1), 'tonnes']];
    const colW = (this.W - 2 * X) / 3;
    stats.forEach(([v, l], i) => {
      const x = X + i * colW;
      g.fillStyle = '#F4F5F7'; g.font = mono(800, 104); g.fillText(v, x, y + 40);
      g.fillStyle = '#98A0AE'; g.font = font(600, 34); g.fillText(l, x, y + 100);
    });
    y += 220;
    // Records
    if (prs.length) {
      g.fillStyle = accent; g.font = font(800, 34); g.fillText('NOUVEAUX RECORDS', X, y); y += 30;
      prs.forEach((r) => {
        y += 26;
        g.fillStyle = 'rgba(229,160,13,0.10)'; this._round(g, X, y, this.W - 2 * X, 110, 24); g.fill();
        g.fillStyle = '#F4F5F7'; g.font = font(700, 40); g.fillText(this._fit(g, r.name, this.W - 2 * X - 330), X + 36, y + 70);
        g.fillStyle = accent; g.font = mono(800, 44); g.textAlign = 'right'; g.fillText(K.ui.fmtNum(r.e1rm) + ' kg', this.W - X - 36, y + 72); g.textAlign = 'left';
        y += 110;
      });
      y += 70;
    }
    // Exercices (meilleure série)
    g.fillStyle = '#98A0AE'; g.font = font(800, 34); g.fillText('AU PROGRAMME', X, y); y += 24;
    const items = s.items.filter((it) => it.log.some((l) => l.done));
    const maxRows = Math.max(2, Math.floor((this.H - 260 - y) / 84));
    items.slice(0, maxRows).forEach((it) => {
      y += 84;
      const done = it.log.filter((l) => l.done);
      const best = done.reduce((b, l) => (!b || (l.kg || 0) * (l.reps || 0) > (b.kg || 0) * (b.reps || 0) ? l : b), null);
      g.fillStyle = '#F4F5F7'; g.font = font(600, 38); g.fillText(this._fit(g, it.name, this.W - 2 * X - 300), X, y);
      g.fillStyle = '#98A0AE'; g.font = mono(600, 34); g.textAlign = 'right';
      g.fillText(done.length + ' × ' + (best ? (best.kg ? K.ui.fmtNum(best.kg) + ' kg × ' : '') + (best.reps || 0) + (it.unit === 's' ? ' s' : '') : ''), this.W - X, y);
      g.textAlign = 'left';
      g.fillStyle = 'rgba(255,255,255,0.07)'; g.fillRect(X, y + 30, this.W - 2 * X, 2);
    });
    if (items.length > maxRows) { y += 70; g.fillStyle = '#5E6675'; g.font = font(600, 32); g.fillText('+ ' + (items.length - maxRows) + ' autre(s)', X, y); }
    // Pied
    g.fillStyle = '#5E6675'; g.font = font(600, 30); g.fillText('Programme et suivi : Kinetiks', X, this.H - 120);
    return new Promise((res) => c.toBlob((b) => res(b), 'image/png'));
  },
  _round(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); },
  _wrap(g, text, w) {
    const out = []; let line = '';
    String(text).split(' ').forEach((word) => { const t = line ? line + ' ' + word : word; if (g.measureText(t).width > w && line) { out.push(line); line = word; } else line = t; });
    if (line) out.push(line);
    return out;
  },
  _fit(g, text, w) { let t = String(text); while (t.length > 4 && g.measureText(t).width > w) t = t.slice(0, -2); return t === String(text) ? t : t.trim() + '…'; },
  _date(iso) {
    const d = new Date((iso || K.ui.today()) + 'T12:00:00');
    try { return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, (x) => x.toUpperCase()); } catch (e) { return K.ui.fmtDate(iso); }
  },

  /* Bouton « Partager » du bilan de séance. */
  async share(id) {
    const p = K.profiles.active();
    const s = p.sessions.find((x) => x.id === id);
    if (!s) return;
    K.ui.toast('Préparation de l\'image…', 1500);
    const blob = await this.build(s);
    await this.shareBlob(blob, 'kinetiks-seance-' + s.date + '.png', s.dayName, 'Image de la séance', 'Résumé de la séance');
  },

  /* Partage d'une image : feuille de partage du téléphone, sinon image + téléchargement. */
  async shareBlob(blob, name, title, head, alt) {
    if (!blob) { K.ui.toast('Image impossible à créer sur cet appareil.'); return; }
    const file = new File([blob], name, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title }); return; }
      catch (e) { if (e && e.name === 'AbortError') return; }
    }
    // Repli : afficher l'image (appui long → Enregistrer dans Photos) + téléchargement.
    const url = URL.createObjectURL(blob), esc = K.ui.esc;
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">' + K.icon('image', 'ico-accent') + esc(head || title) + '</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + '<img src="' + url + '" alt="' + esc(alt || title) + '" style="width:100%;border-radius:14px;display:block;">'
      + '<p class="note">Sur iPhone : appui long sur l\'image → « Enregistrer dans Photos », puis publie-la en story.</p>'
      + '<a class="btn-primary" style="display:block;text-align:center;text-decoration:none;" href="' + url + '" download="' + name + '">' + K.icon('download') + 'Télécharger</a>');
  }
};

/* ---------------------------------------------------------------------------
   PARTAGER UN PROGRAMME PAR LIEN
   Format compact : { v, n (prénom), st (style), lv (niveau), d: [[nom, focus, jour, [[exId, rôle, séries, min, max, repos, rir, unité]…]]…] }
   --------------------------------------------------------------------------- */
K.progShare = {
  KEY: 'kinetiks_pending_prog',

  encode(p) {
    const prog = p.program;
    const data = { v: 1, n: String(p.name || '').slice(0, 30), st: p.style, lv: p.level, eq: p.equip,
      d: prog.days.map((d) => [d.name, d.focus || '', d.weekday, d.exercises.map((e) => [e.exId, e.role, e.sets, e.min, e.max, e.rest, e.rir, e.unit === 's' ? 's' : ''])]) };
    const bytes = new TextEncoder().encode(JSON.stringify(data));
    let bin = ''; bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  },
  /* Décode et VÉRIFIE (le lien vient de l'extérieur) : exercices connus, nombres bornés, textes courts. */
  decode(code) {
    try {
      const b64 = String(code).replace(/-/g, '+').replace(/_/g, '/');
      const bin = atob(b64 + '==='.slice((b64.length + 3) % 4));
      const raw = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (ch) => ch.charCodeAt(0))));
      if (!raw || raw.v !== 1 || !Array.isArray(raw.d) || !raw.d.length || raw.d.length > 7) return null;
      const num = (v, a, b, def) => { v = Math.round(Number(v)); return isFinite(v) ? Math.min(b, Math.max(a, v)) : def; };
      const txt = (v, n) => String(v == null ? '' : v).replace(/[<>]/g, '').slice(0, n);
      const days = raw.d.map((d, i) => {
        if (!Array.isArray(d) || !Array.isArray(d[3])) return null;
        const exercises = d[3].filter((e) => Array.isArray(e) && K.exById[e[0]]).slice(0, 15).map((e) => {
          const min = num(e[3], 1, 300, 8);
          return { exId: e[0], role: ['M', 'S', 'A', 'power'].includes(e[1]) ? e[1] : 'S', sets: num(e[2], 1, 10, 3), min, max: Math.max(min, num(e[4], 1, 300, 12)),
            rest: num(e[5], 15, 600, 90), rir: txt(e[6] || '1-2', 5), unit: e[7] === 's' ? 's' : 'reps' };
        });
        return exercises.length ? { id: 'd' + i, name: txt(d[0], 40) || 'Séance ' + (i + 1), focus: txt(d[1], 80), weekday: num(d[2], 0, 6, i), exercises } : null;
      }).filter(Boolean);
      if (!days.length) return null;
      return { from: txt(raw.n, 30), style: K.OPTIONS.style[raw.st] ? raw.st : null, level: K.OPTIONS.level[raw.lv] ? raw.lv : null, days };
    } catch (e) { return null; }
  },
  link(p) { return location.origin + location.pathname + '#prog=' + this.encode(p); },

  async share() {
    const p = K.profiles.active();
    if (!p || !p.program) return;
    const url = this.link(p);
    const text = 'Mon programme Kinetiks (' + p.program.days.length + ' séances) : ouvre le lien pour le voir et l\'importer.';
    if (navigator.share) {
      try { await navigator.share({ title: 'Programme Kinetiks', text, url }); return; }
      catch (e) { if (e && e.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(url); K.ui.toast('Lien copié : colle-le dans un message.'); }
    catch (e) { window.prompt('Copie ce lien :', url); }
  },

  /* Au démarrage : un lien « #prog=… » ouvert → aperçu (ou mis de côté le temps de créer un profil). */
  check() {
    const m = /^#prog=([A-Za-z0-9_-]+)$/.exec(location.hash || '');
    if (m) {
      K.SafeStorage.setItem(this.KEY, m[1]);
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    }
    const code = K.SafeStorage.getItem(this.KEY);
    if (!code || !K.profiles.active()) return;
    const prog = this.decode(code);
    if (!prog) { K.SafeStorage.removeItem(this.KEY); K.ui.toast('Lien de programme invalide ou abîmé.'); return; }
    this.preview(prog);
  },
  preview(prog) {
    const esc = K.ui.esc;
    this._pending = prog;
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">' + K.icon('link', 'ico-accent') + 'Programme reçu</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="K.progShare.ignore()">' + K.icon('x') + '</button></div>'
      + '<p class="note" style="margin:0 0 10px;">' + (prog.from ? 'Programme de <b>' + esc(prog.from) + '</b>' : 'Programme partagé') + ' · ' + prog.days.length + ' séances / semaine'
      + (prog.style ? ' · ' + esc(K.OPTIONS.style[prog.style].split(' (')[0]) : '') + '</p>'
      + prog.days.map((d) => '<div class="card" style="padding:10px 14px;"><b>' + esc(K.program.WEEKDAYS[d.weekday]) + ' · ' + esc(d.name) + '</b>'
        + d.exercises.map((e) => '<div class="list-row" style="padding:6px 0;">' + K.exImages.thumb(e.exId, 36, false) + '<span style="flex:1;min-width:0;">' + esc(K.exById[e.exId].n) + '</span><span class="mono note" style="margin:0;">' + e.sets + '×' + (e.min === e.max ? e.min : e.min + '-' + e.max) + '</span></div>').join('') + '</div>').join('')
      + '<p class="note">Il remplacera ton programme actuel (ton historique et tes records sont gardés). Les charges partiront de tes propres séances.</p>'
      + '<button type="button" class="btn-primary" style="width:100%;margin-bottom:8px;" onclick="K.progShare.accept()">Importer ce programme</button>'
      + '<button type="button" class="btn-ghost" style="width:100%;" onclick="K.progShare.ignore()">Ne pas importer</button>');
  },
  accept() {
    const p = K.profiles.active();
    const prog = this._pending;
    if (!p || !prog) return;
    if (p.activeSession) { K.ui.toast('Termine d\'abord ta séance en cours.'); return; }
    const old = p.program;
    p.freq = Math.min(6, Math.max(2, prog.days.length));
    p.program = { engine: old && old.engine, basis: K.program.basis(p), generatedAt: new Date().toISOString(), customized: true,
      why: 'Programme importé' + (prog.from ? ' (partagé par ' + prog.from + ')' : '') + '.', sharedFrom: prog.from || '', days: prog.days };
    K.db.save();
    K.SafeStorage.removeItem(this.KEY);
    this._pending = null;
    K.ui.closeSheet();
    K.app.render();
    K.ui.toast('Programme importé.');
  },
  ignore() { K.SafeStorage.removeItem(this.KEY); this._pending = null; K.ui.closeSheet(); }
};
