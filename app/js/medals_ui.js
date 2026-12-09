/* ============================================================================
   Kinetiks — ÉCRANS DES MÉDAILLES (v0.22.0). Moteur : js/engine/medals.js.
   - Progrès : carte « Médailles » (gagnées / total, les dernières) → fenêtre complète.
   - Fin de séance : nouvelles médailles (bandeau de victoire + ligne dans le bilan).
   - Aujourd'hui : carte « Nouveau : les médailles » (1re fois) ou médaille gagnée hors séance.
   Partage au Club seulement au toucher, jamais le poids.
   ============================================================================ */
window.K = window.K || {};

K.medalsUi = {
  /* ---------- Dessin des écussons (v0.22.1) ----------
     Couleur = famille ; bord en métal = palier. Bronze : écusson. Argent : + ailettes.
     Or : + ailettes, laurier et gemme. Bandeau : étoiles du palier, ou le chiffre en grand (≥ 70 px). */
  COL: {
    sessions: ['#FFB25C', '#F06A1D', '#A83A0C'], weeks: ['#FF7A7A', '#D62E55', '#8E1236'],
    months: ['#6BBAFF', '#2F64E0', '#1A3A99'], records: ['#C49BFF', '#7845F0', '#4A1FA8'],
    comeback: ['#5BE3C4', '#12A58F', '#086356'], together: ['#FF94D2', '#D93C95', '#8C1A5C'],
    goals: ['#8FE77E', '#2FAA4C', '#17692C'],
    cardio: ['#FF8A8A', '#E5484D', '#9B1C22'], cardioWeeks: ['#FFC46B', '#E08A00', '#8A4F00']
  },
  METAL: { b: ['#FFD2AA', '#D08550', '#7A3F1C'], a: ['#FFFFFF', '#C3CBD4', '#68737F'], o: ['#FFF6BF', '#F4C430', '#9A6408'] },
  _uid: 0,
  _ic(n, x, y, s, col, w) {
    return '<svg x="' + x + '" y="' + y + '" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="' + col + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round">' + (K.ICONS[n] || K.ICONS.medal || '') + '</svg>';
  },
  _lin(id, c, x2, y2) {
    return '<linearGradient id="' + id + '" x1="0" y1="0" x2="' + (x2 == null ? 1 : x2) + '" y2="' + (y2 == null ? 1 : y2) + '">' + c.map((col, i) => '<stop offset="' + (i / (c.length - 1)) + '" stop-color="' + col + '"/>').join('') + '</linearGradient>';
  },
  _hex(r, cx, cy) {
    return [0, 1, 2, 3, 4, 5].map((i) => { const a = (i * 60 - 90) * Math.PI / 180; return (cx + r * Math.cos(a)).toFixed(2) + ',' + (cy + r * Math.sin(a)).toFixed(2); }).join(' ');
  },
  badge(m, s, num) {
    const k = 'kb' + (++this._uid), fam = m.fam || 'sessions', c = this.COL[fam] || this.COL.sessions;
    const t = ['b', 'a', 'o'].includes(m.tier) ? m.tier : 'b', M = this.METAL[t], ico = m.ico || 'medal';
    const H = '<svg class="md-badge" viewBox="0 0 64 64" width="' + s + '" height="' + s + '" aria-hidden="true" focusable="false">';
    if (!m.got) {
      return H + '<polygon points="' + this._hex(21, 32, 29) + '" fill="var(--surface-2)" stroke="var(--surface-3)" stroke-width="3" stroke-linejoin="round"/>'
        + '<polygon points="' + this._hex(16.5, 32, 29) + '" fill="none" stroke="var(--surface-3)" stroke-width="1" stroke-dasharray="2 2"/>'
        + this._ic(ico, 23, 20, 18, 'var(--text-3)', 2) + '</svg>';
    }
    let rays = '';
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      rays += '<path d="M32 29L' + (32 + 30 * Math.cos(a)).toFixed(1) + ' ' + (29 + 30 * Math.sin(a)).toFixed(1) + 'L' + (32 + 30 * Math.cos(a + .18)).toFixed(1) + ' ' + (29 + 30 * Math.sin(a + .18)).toFixed(1) + 'z"/>';
    }
    let leaves = '';
    if (t === 'o') {
      let e = '';
      for (let i = 0; i < 6; i++) {
        const deg = 128 + i * 17, a = deg * Math.PI / 180, x = (32 + 26.5 * Math.cos(a)).toFixed(2), y = (30 + 26.5 * Math.sin(a)).toFixed(2);
        e += '<ellipse cx="' + x + '" cy="' + y + '" rx="4.6" ry="2" transform="rotate(' + (deg + 60) + ' ' + x + ' ' + y + ')"/>';
      }
      const g = '<g fill="url(#' + k + 'm)" stroke="' + M[2] + '" stroke-width=".6">' + e + '</g>';
      leaves = g + '<g transform="translate(64 0) scale(-1 1)">' + g + '</g>';
    }
    const n = { b: 1, a: 2, o: 3 }[t];
    let low = '';
    if (num != null && s >= 70) low = '<text x="32" y="54.3" text-anchor="middle" font-size="8.2" font-weight="900" fill="#fff" font-family="-apple-system,sans-serif">' + K.ui.esc(String(num)) + '</text>';
    else for (let i = 0; i < n; i++) low += '<path transform="translate(' + (32 + (i - (n - 1) / 2) * (s >= 70 ? 7.5 : 9.5)) + ' 51.2) scale(' + (s >= 70 ? .9 : 1.45) + ')" d="M0 -3.4L1 -1.1 3.3 -1 1.5 .5 2.1 2.8 0 1.5 -2.1 2.8 -1.5 .5 -3.3 -1 -1 -1.1z" fill="url(#' + k + 'm)" stroke="' + M[2] + '" stroke-width=".5"/>';
    const wing = (d) => '<path d="' + d + '" fill="url(#' + k + 'r)" stroke="' + M[2] + '" stroke-width=".6" stroke-linejoin="round"/>';
    return H + '<defs>' + this._lin(k + 'm', M) + this._lin(k + 'r', [M[0], M[1], M[2], M[1]], 0, 1)
      + '<radialGradient id="' + k + 'e" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="' + c[0] + '"/><stop offset=".55" stop-color="' + c[1] + '"/><stop offset="1" stop-color="' + c[2] + '"/></radialGradient>'
      + this._lin(k + 'b', [c[1], c[2]], 0, 1)
      + '<clipPath id="' + k + 'c"><polygon points="' + this._hex(17.5, 32, 29) + '"/></clipPath></defs>'
      + leaves
      + (t !== 'b' ? wing('M13 22L4 26.5 9.5 29 4 31.5 13 36z') + wing('M51 22L60 26.5 54.5 29 60 31.5 51 36z') : '')
      + '<polygon points="' + this._hex(22, 32, 30) + '" fill="#000" fill-opacity=".28"/>'
      + '<polygon points="' + this._hex(21.5, 32, 29) + '" fill="url(#' + k + 'r)" stroke="' + M[2] + '" stroke-width=".7" stroke-linejoin="round"/>'
      + '<polygon points="' + this._hex(18.2, 32, 29) + '" fill="' + M[2] + '"/>'
      + '<polygon points="' + this._hex(17.5, 32, 29) + '" fill="url(#' + k + 'e)"/>'
      + '<g clip-path="url(#' + k + 'c)"><g fill="#fff" fill-opacity=".09">' + rays + '</g><path d="M10 8H54V22C44 17 22 17 10 26z" fill="#fff" fill-opacity=".16"/></g>'
      + '<polygon points="' + this._hex(15.2, 32, 29) + '" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width=".8" stroke-dasharray="1.4 1.6"/>'
      + (t === 'o' ? '<path d="M32 2.5L35.5 6.5 32 10.5 28.5 6.5z" fill="' + c[0] + '" stroke="url(#' + k + 'm)" stroke-width="1.4"/><path d="M32 3.8L33.6 6.5 32 7z" fill="#fff" fill-opacity=".7"/>' : '')
      + this._ic(ico, 22.5, 20.5, 19, 'rgba(0,0,0,.35)', 2.6) + this._ic(ico, 22.5, 19.2, 19, '#fff', 2.4)
      + '<path d="M14 46H8.5L11 50 8.5 54.5H16z" fill="' + c[2] + '"/><path d="M50 46H55.5L53 50 55.5 54.5H48z" fill="' + c[2] + '"/>'
      + '<path d="M13 44.5H51V55.5H13z" fill="url(#' + k + 'b)" stroke="url(#' + k + 'm)" stroke-width="1.1"/>'
      + '<path d="M13.5 45.5H50.5" stroke="#fff" stroke-opacity=".3" stroke-width=".8"/>'
      + low + '</svg>';
  },
  /* Ancien nom gardé : pastille = écusson. */
  disc(m, big) { return this.badge(m, big ? 64 : 44); },

  /* Coupe des trophées du Club : plaque à la couleur du trophée, mois gravé. */
  CUP: { regular: ['#FF8A1F', '#D8481A'], streak: ['#5AB0FF', '#2456D6'], records: ['#B98AFF', '#6D3BEB'], together: ['#FF86CC', '#D6338F'] },
  cup(key, ym, s) {
    const k = 'kc' + (++this._uid), M = this.METAL.o, col = this.CUP[key] || this.CUP.regular;
    const lab = ym ? ['JANV.', 'FÉVR.', 'MARS', 'AVR.', 'MAI', 'JUIN', 'JUIL.', 'AOÛT', 'SEPT.', 'OCT.', 'NOV.', 'DÉC.'][Number(ym.slice(5, 7)) - 1] || '' : '';
    return '<svg class="md-cup" viewBox="0 0 60 66" width="' + s + '" height="' + Math.round(s * 1.1) + '" aria-hidden="true" focusable="false"><defs>' + this._lin(k, M) + this._lin(k + 'p', col, 0, 1) + '</defs>'
      + '<path d="M16 8h28v6c0 10-6 18-14 18S16 24 16 14z" fill="url(#' + k + ')"/>'
      + '<path d="M16 12H9c0 8 4 12 10 13M44 12h7c0 8-4 12-10 13" fill="none" stroke="' + M[1] + '" stroke-width="3" stroke-linecap="round"/>'
      + '<path d="M21 11c0 7 2 12 6 15" stroke="#fff" stroke-opacity=".6" stroke-width="2.2" fill="none" stroke-linecap="round"/>'
      + '<rect x="27" y="31" width="6" height="9" fill="' + M[2] + '"/><path d="M20 40h20l3 6H17z" fill="url(#' + k + ')"/>'
      + '<rect x="13" y="46" width="34" height="15" rx="3" fill="url(#' + k + 'p)"/>'
      + '<text x="30" y="57" text-anchor="middle" font-size="9" font-weight="800" fill="#fff" font-family="-apple-system,sans-serif">' + lab + '</text></svg>';
  },
  total() { let n = 0; K.medals.FAMS.forEach((f) => { n += f[3].length; }); return n; },

  /* ---------- Progrès ---------- */
  card(p) {
    if (!K.medals) return '';
    K.medals.init(p);
    const got = K.medals.earned(p), esc = K.ui.esc;
    const last = got.slice(-4).reverse();
    return '<div class="card"><div class="card-header" style="margin-bottom:6px;"><div class="label-xs" style="margin:0;">Médailles</div>'
      + '<span class="mono note" style="margin:0;"><b>' + got.length + '</b> / ' + this.total() + '</span></div>'
      + (last.length
        ? '<div class="md-last">' + last.map((m) => '<div class="md-item">' + this.badge(m, 56) + '<span>' + esc(m.title) + '</span></div>').join('') + '</div>'
        : '<p class="note" style="margin:0 0 8px;">Ta première séance te donne ta première médaille. Ensuite : semaines et mois complets, records, retours, séances avec un ami.</p>')
      + '<button type="button" class="btn-secondary" style="width:100%;" onclick="K.medalsUi.open()">' + K.icon('medal') + 'Voir toutes les médailles</button></div>';
  },

  open() {
    const p = K.profiles.active(), esc = K.ui.esc;
    if (!p) return;
    K.medals.init(p);
    if (p.medals.intro) { p.medals.intro = false; K.db.save(); }
    const fams = K.medals.compute(p);
    const got = fams.reduce((n, f) => n + f.levels.filter((l) => l.got).length, 0);
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">Mes médailles</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + '<p class="note" style="margin:0 0 10px;"><b>' + got + '</b> sur ' + this.total() + '. On les gagne en tenant son propre plan : 3 séances sur 3 valent autant que 5 sur 5.</p>'
      + fams.map((f) => {
        const next = f.levels.find((l) => !l.got);
        const prog = next ? '<span class="mono">' + Math.min(f.cur, next.n) + ' / ' + next.n + '</span>' : '<span>Tout gagné</span>';
        return '<div class="md-fam"><div class="md-fam-top"><b>' + esc(f.label) + '</b><span class="note" style="margin:0;">' + prog + '</span></div>'
          + '<p class="note" style="margin:0 0 6px;">' + esc(f.desc) + '</p>'
          + '<div class="md-row">' + f.levels.map((l) => '<div class="md-lvl' + (l.got ? '' : ' off') + '">' + this.badge(l, 46)
            + '<span class="md-n">' + l.n + '</span>'
            + '<span class="sr-only">' + esc(l.title) + (l.got ? ', gagnée le ' + K.ui.fmtDate(l.got) : ', pas encore') + '</span></div>').join('') + '</div></div>';
      }).join('')
      + '<p class="note" style="margin:8px 0 0;">Les semaines et mois complets comptent tes séances prévues actuelles (' + p.freq + ' par semaine).</p>');
  },

  /* ---------- Fin de séance : nouvelles médailles (montrées une seule fois) ---------- */
  afterSession(p) {
    if (!K.medals) return '';
    const fresh = K.medals.fresh(p);
    if (!fresh.length) return '';
    K.medals.markSeen(p, fresh.map((m) => m.id));
    K.db.save();
    const esc = K.ui.esc, top = fresh[fresh.length - 1];
    if (K.motion) setTimeout(() => K.motion.celebrate('Nouvelle médaille', top.title, K.medals.TIERS[top.tier], this.badge(top, 52)), 900);
    const club = K.monthUi && K.monthUi.canClub(p);
    return '<div class="card"><div class="label-xs" style="color:var(--accent-ink);">Nouvelle' + (fresh.length > 1 ? 's' : '') + ' médaille' + (fresh.length > 1 ? 's' : '') + '</div>'
      + fresh.map((m) => '<div class="md-new">' + this.badge(m, fresh.length > 1 ? 56 : 76, m.n) + '<span style="flex:1;min-width:0;"><b>' + esc(m.title) + '</b><br><span class="note" style="margin:0;">' + K.medals.TIERS[m.tier] + '</span></span>'
        + (club ? '<button type="button" class="link-btn" onclick="K.medalsUi.share(\'' + m.id + '\', this)">Partager au Club</button>' : '') + '</div>').join('') + '</div>';
  },

  /* ---------- Aujourd'hui ---------- */
  nudge(p, add) {
    if (!K.medals) return;
    K.medals.init(p);
    const esc = K.ui.esc;
    if (p.medals.intro) {
      const n = K.medals.earned(p).length;
      add('medals_intro', 'medal', 'Nouveau : les médailles', 'Tu en as déjà <b>' + n + '</b> grâce à tes séances. Les suivantes se gagnent en tenant ton plan, semaine après semaine.',
        [['Voir mes médailles', 'K.medalsUi.open()', 1], ['Plus tard', 'K.medalsUi.introDone()']], true);
      return;
    }
    const fresh = K.medals.fresh(p); // gagnées hors séance (objectif atteint…)
    if (!fresh.length) return;
    const m = fresh[fresh.length - 1];
    add('medal', 'medal', 'Nouvelle médaille : ' + esc(m.title), K.medals.TIERS[m.tier] + '. ' + (fresh.length > 1 ? 'Et ' + (fresh.length - 1) + ' autre' + (fresh.length > 2 ? 's' : '') + '.' : ''),
      [['Super', 'K.medalsUi.seenAll()', 1]].concat(K.monthUi && K.monthUi.canClub(p) ? [['Partager au Club', 'K.medalsUi.share(\'' + m.id + '\')']] : []));
  },
  introDone() { const p = K.profiles.active(); K.medals.init(p); p.medals.intro = false; K.db.save(); K.app.render(); },
  seenAll() { const p = K.profiles.active(); K.medals.markSeen(p, K.medals.fresh(p).map((m) => m.id)); K.db.save(); K.app.render(); },

  async share(id, btn) {
    const p = K.profiles.active(), m = K.medals.find(p, id);
    if (!m || !K.monthUi || !K.monthUi.canClub(p)) return;
    if (btn) btn.disabled = true;
    const ok = await K.monthUi._post(K.medals.post(m), 'Médaille partagée dans le Club.');
    if (ok) { K.medals.markSeen(p, [id]); K.db.save(); if (!btn) K.app.render(); else btn.textContent = 'Partagée'; }
    else if (btn) btn.disabled = false;
  },

  /* ---------- Trophées du Club (mois précédent) ---------- */
  MONTHS: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
  monthName(ym) { return this.MONTHS[Number(ym.slice(5, 7)) - 1]; },
  clubTrophies() {
    if (!K.medals || !K.club || !Array.isArray(K.club.members)) return { ym: '', list: [] };
    const ym = K.medals.prevMonth(K.ui.today().slice(0, 7));
    return { ym, list: K.medals.trophies(K.club.members, ym) };
  },
  /* uid → trophées gagnés (pour l'icône à côté du nom dans le classement). */
  winnersMap() {
    const out = {};
    this.clubTrophies().list.forEach((t) => t.winners.forEach((w) => { (out[w.uid] = out[w.uid] || []).push(t.label); }));
    return out;
  },
  trophiesBlock() {
    const { ym, list } = this.clubTrophies(), esc = K.ui.esc;
    const name = (w) => esc(K.tabs.club.nameOf(w.uid, w.pseudo));
    if (!ym) return '';
    return '<div class="card"><div class="label-xs">Trophées de ' + this.monthName(ym) + '</div>'
      + (list.length
        ? '<div class="tr-cups">' + list.map((t) => '<div class="tr-cup">' + this.cup(t.key, ym, 64) + '<b>' + esc(t.label) + '</b>'
          + '<span>' + t.winners.map(name).join(', ') + '</span><span class="mono">' + esc(t.value) + '</span></div>').join('') + '</div>'
        : '<p class="note" style="margin:0;">Pas encore de trophée : il faut au moins une séance enregistrée le mois dernier.</p>')
      + '<p class="note" style="margin:6px 0 0;">Chacun est comparé à son propre plan : 3 séances sur 3 valent autant que 5 sur 5. Nouveaux trophées le 1er du mois.</p></div>';
  },
  trophyNudge(p, add) {
    if (!K.shown(p, 'club')) return;
    if (!K.club || K.club.status !== 'ready' || !K.cloud || !K.cloud.user || !K.medals) return;
    K.medals.init(p);
    const { ym, list } = this.clubTrophies();
    if (!ym || p.medals.trophy === ym) return;
    const mine = list.filter((t) => t.winners.some((w) => w.uid === K.cloud.user.uid));
    if (!mine.length) return;
    add('trophy', 'trophy', 'Trophée' + (mine.length > 1 ? 's' : '') + ' de ' + this.monthName(ym), 'Tu as gagné : <b>' + mine.map((t) => K.ui.esc(t.label)).join('</b>, <b>') + '</b> dans ton Club. Bravo.',
      [['Super', 'K.medalsUi.trophySeen(\'' + ym + '\')', 1], ['Voir le classement', 'K.medalsUi.trophySeen(\'' + ym + '\', true)']]);
  },
  trophySeen(ym, go) {
    const p = K.profiles.active();
    K.medals.init(p); p.medals.trophy = ym; K.db.save();
    if (go && K.club) { K.club.view = 'classement'; switchTab('club'); } else K.app.render();
  },

  /* Fil du Club */
  feedBody(f) {
    const d = f.data || {}, esc = K.ui.esc;
    const tier = ['b', 'a', 'o'].includes(d.tier) ? d.tier : 'b';
    const fam = typeof d.id === 'string' ? d.id.split('_')[0] : '';
    const def = K.medals.FAMS.find((x) => x[0] === fam);
    const n = typeof d.id === 'string' ? d.id.split('_')[1] : '';
    return '<div class="md-feed">' + this.badge({ got: 1, tier, fam: def ? fam : 'sessions', ico: def ? def[2] : 'medal' }, 76, /^\d{1,3}$/.test(n) ? n : null) + '<span>a gagné la médaille <b>' + esc(String(d.title || '').slice(0, 40)) + '</b>'
      + '<br><span class="note" style="margin:0;">' + K.medals.TIERS[tier] + '</span></span></div>';
  }
};
