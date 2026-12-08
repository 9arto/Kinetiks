/* ============================================================================
   Kinetiks — ÉCRANS « BILAN DU MOIS » ET PARTAGE AU CLUB (v0.17.3)
   - Fenêtre du bilan d'un mois (mois précédent / suivant), image à partager
     (1080 × 1920, même style que l'image de séance), bouton « Publier au Club ».
   - « Partager au Club » pour un objectif atteint.
   Rien n'est envoyé sans un toucher sur le bouton. Moteur : js/engine/month.js.
   ============================================================================ */
window.K = window.K || {};

K.monthUi = {
  _ym: null,

  canClub(p) { return !!(K.shown(p, 'club') && K.club && K.cloud && K.club.status === 'ready' && K.club.club && K.club.linked(p)); },
  async _post(post, okMsg) {
    try {
      await K.cloud.post(K.club.club.id, Object.assign({ pseudo: K.club.me.pseudo }, post));
      K.ui.toast(okMsg || 'Publié dans le Club.');
      return true;
    } catch (e) { K.ui.toast('Pas publié : ' + (e && e.message ? e.message : 'erreur réseau') + '.'); return false; }
  },

  /* ---------- Objectif atteint ---------- */
  async shareGoal(id) {
    const p = K.profiles.active(), g = K.goals.find(p, id);
    if (!g || !this.canClub(p)) return;
    if (await this._post(K.month.goalPost(g), 'Objectif partagé dans le Club.')) K.goalsUi.seen(id);
  },

  /* ---------- Bilan du mois ---------- */
  dismiss(ym) { const p = K.profiles.active(); K.month.markSeen(p, ym); K.db.save(); K.app.render(); },
  open(ym) {
    const p = K.profiles.active(), M = K.month, ui = K.ui, esc = ui.esc;
    ym = ym || M.prev(ui.today());
    this._ym = ym;
    if (ym < ui.today().slice(0, 7)) { M.markSeen(p, ym); K.db.save(); }
    const s = M.summary(p, ym);
    const cur = ui.today().slice(0, 7);
    const next = (() => { let y = Number(ym.slice(0, 4)), m = Number(ym.slice(5, 7)) + 1; if (m === 13) { m = 1; y++; } return y + '-' + String(m).padStart(2, '0'); })();
    const kpi = (l, v, sub) => '<div class="kpi-box"><div class="label-xs" style="margin:0;">' + l + '</div><div class="kpi-val">' + v + '</div><div class="note" style="margin:0;">' + sub + '</div></div>';
    let h = '<div class="card-header"><div class="section-title" style="margin:0;">Bilan de ' + esc(M.label(ym)) + '</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + '<div class="btn-row month-nav"><button type="button" class="btn-secondary" aria-label="Mois précédent" onclick="K.monthUi.open(\'' + M.prev(ym + '-15') + '\')">' + K.icon('chevron-left') + M.NAMES[Number(M.prev(ym + '-15').slice(5, 7)) - 1] + '</button>'
      + (next <= cur ? '<button type="button" class="btn-secondary" aria-label="Mois suivant" onclick="K.monthUi.open(\'' + next + '\')">' + M.NAMES[Number(next.slice(5, 7)) - 1] + K.icon('chevron-right') + '</button>' : '') + '</div>';
    if (!s.sessions) {
      K.ui.openSheet(h + '<p class="note">Aucune séance en ' + esc(M.label(ym)) + '.</p>');
      return;
    }
    h += '<div class="kpi-grid">'
      + kpi('Séances', String(s.sessions), s.weeks + ' semaine' + (s.weeks > 1 ? 's' : '') + ' active' + (s.weeks > 1 ? 's' : ''))
      + kpi('Temps', Math.floor(s.minutes / 60) + ' h ' + String(s.minutes % 60).padStart(2, '0'), 'd\'entraînement')
      + kpi('Tonnage', ui.fmtNum(s.volume / 1000, 1) + ' t', s.sets + ' séries')
      + kpi('Records', String(s.prs.length), s.goals.length ? s.goals.length + ' objectif' + (s.goals.length > 1 ? 's' : '') + ' atteint' + (s.goals.length > 1 ? 's' : '') : 'battus ce mois')
      + '</div>';
    if (s.prs.length) h += '<div class="label-xs" style="margin-top:12px;">Records du mois (1RM estimé)</div>'
      + s.prs.slice(0, 5).map((r) => '<div class="list-row"><span style="min-width:0;">' + esc(r.name) + '</span><span class="mono" style="white-space:nowrap;"><b>' + ui.fmtNum(r.kg) + ' × ' + r.reps + '</b> <span class="note" style="margin:0;">≈ ' + ui.fmtNum(r.e1rm) + ' kg</span></span></div>').join('');
    if (s.goals.length) h += '<div class="label-xs" style="margin-top:12px;">Objectifs atteints</div>'
      + s.goals.map((g) => '<div class="list-row"><span>' + K.icon('trophy') + ' ' + esc(K.goals.label(g)) + '</span></div>').join('');
    h += '<button type="button" class="btn-primary" style="width:100%;margin-top:14px;" onclick="K.monthUi.shareImage()">' + K.icon('share') + 'Partager l\'image</button>'
      + (this.canClub(p) ? '<button type="button" class="btn-secondary" style="width:100%;margin-top:8px;" onclick="K.monthUi.postMonth()">' + K.icon('users') + 'Publier au Club</button>'
        + '<p class="note">Au Club : séances, temps, tonnage, 3 records. Jamais ton poids.</p>' : '');
    K.ui.openSheet(h);
  },
  async postMonth() {
    const s = K.month.summary(K.profiles.active(), this._ym);
    await this._post(K.month.monthPost(s), 'Bilan publié dans le Club.');
  },
  async shareImage() {
    const s = K.month.summary(K.profiles.active(), this._ym);
    K.ui.toast('Préparation de l\'image…', 1500);
    const blob = await this.build(s);
    await K.story.shareBlob(blob, 'kinetiks-bilan-' + s.ym + '.png', 'Bilan de ' + K.month.label(s.ym), 'Image du bilan', 'Bilan de ' + K.month.label(s.ym));
  },

  /* Image 1080 × 1920 (aucune donnée corporelle). */
  async build(s) {
    const S = K.story, W = S.W, H = S.H, X = 96;
    const cs = getComputedStyle(document.documentElement);
    const accent = (cs.getPropertyValue('--accent') || '#E5A00D').trim() || '#E5A00D';
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    const font = (w, px) => w + ' ' + px + 'px -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
    const mono = (w, px) => w + ' ' + px + 'px ui-monospace, SFMono-Regular, Menlo, monospace';
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#15181F'); bg.addColorStop(1, '#07080A');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    const glow = g.createRadialGradient(W * 0.85, 260, 0, W * 0.85, 260, 700);
    glow.addColorStop(0, 'rgba(229,160,13,0.22)'); glow.addColorStop(1, 'rgba(229,160,13,0)');
    g.fillStyle = glow; g.fillRect(0, 0, W, H);
    g.fillStyle = accent; S._round(g, X, 150, 84, 84, 20); g.fill();
    g.fillStyle = '#090A0C'; g.font = font(900, 54); g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText('K', X + 42, 194);
    g.textAlign = 'left'; g.fillStyle = '#F4F5F7'; g.font = font(800, 44); g.fillText('KINETIKS', X + 112, 194);
    g.textBaseline = 'alphabetic';
    g.fillStyle = '#98A0AE'; g.font = font(600, 36); g.fillText('Bilan du mois', X, 360);
    const title = K.month.label(s.ym).replace(/^./, (x) => x.toUpperCase());
    g.fillStyle = '#F4F5F7'; g.font = font(900, 104); g.fillText(S._fit(g, title, W - 2 * X), X, 480);
    let y = 520;
    g.fillStyle = accent; g.fillRect(X, y, 120, 8);
    y += 150;
    const stats = [[String(s.sessions), 'séances'], [String(s.weeks), 'semaines actives'], [Math.floor(s.minutes / 60) + ' h', 'd\'entraînement'], [K.ui.fmtNum(s.volume / 1000, 1), 'tonnes']];
    const colW = (W - 2 * X) / 2;
    stats.forEach(([v, l], i) => {
      const x = X + (i % 2) * colW, yy = y + Math.floor(i / 2) * 230;
      g.fillStyle = '#F4F5F7'; g.font = mono(800, 112); g.fillText(v, x, yy + 40);
      g.fillStyle = '#98A0AE'; g.font = font(600, 34); g.fillText(l, x, yy + 100);
    });
    y += 460 + 40;
    if (s.prs.length) {
      g.fillStyle = accent; g.font = font(800, 34); g.fillText('RECORDS DU MOIS', X, y); y += 30;
      s.prs.slice(0, 4).forEach((r) => {
        y += 26;
        g.fillStyle = 'rgba(229,160,13,0.10)'; S._round(g, X, y, W - 2 * X, 110, 24); g.fill();
        g.fillStyle = '#F4F5F7'; g.font = font(700, 40); g.fillText(S._fit(g, r.name, W - 2 * X - 360), X + 36, y + 70);
        g.fillStyle = accent; g.font = mono(800, 44); g.textAlign = 'right'; g.fillText(K.ui.fmtNum(r.kg) + ' × ' + r.reps, W - X - 36, y + 72); g.textAlign = 'left';
        y += 110;
      });
      y += 60;
    }
    const lifts = s.goals.filter((x) => x.kind === 'lift');
    if (s.goals.length && y < H - 400) {
      g.fillStyle = '#98A0AE'; g.font = font(800, 34); g.fillText('OBJECTIFS ATTEINTS', X, y); y += 20;
      lifts.slice(0, 3).forEach((x) => { y += 70; g.fillStyle = '#F4F5F7'; g.font = font(600, 40); g.fillText(S._fit(g, K.ui.fmtNum(x.kg) + ' kg × ' + x.reps + ' · ' + x.name, W - 2 * X), X, y); });
      if (s.goals.length > lifts.length) { y += 70; g.fillStyle = '#F4F5F7'; g.font = font(600, 40); g.fillText('Objectif de poids', X, y); }
    }
    g.fillStyle = '#5E6675'; g.font = font(600, 30); g.fillText('Programme et suivi : Kinetiks', X, H - 120);
    return new Promise((res) => c.toBlob((b) => res(b), 'image/png'));
  }
};
