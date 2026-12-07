/* ============================================================================
   Kinetiks — ÉCRANS DES MÉDAILLES (v0.22.0). Moteur : js/engine/medals.js.
   - Progrès : carte « Médailles » (gagnées / total, les dernières) → fenêtre complète.
   - Fin de séance : nouvelles médailles (bandeau de victoire + ligne dans le bilan).
   - Aujourd'hui : carte « Nouveau : les médailles » (1re fois) ou médaille gagnée hors séance.
   Partage au Club seulement au toucher, jamais le poids.
   ============================================================================ */
window.K = window.K || {};

K.medalsUi = {
  /* Pastille d'une médaille : couleur du palier, icône foncée (lisible en clair comme en sombre). */
  disc(m, big) {
    return '<span class="md-disc md-' + (m.got ? m.tier : 'off') + (big ? ' md-big' : '') + '" aria-hidden="true">' + K.icon(m.ico) + '</span>';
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
        ? '<div class="md-last">' + last.map((m) => '<div class="md-item">' + this.disc(m) + '<span>' + esc(m.title) + '</span></div>').join('') + '</div>'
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
          + '<div class="md-row">' + f.levels.map((l) => '<div class="md-lvl' + (l.got ? '' : ' off') + '">' + this.disc(l)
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
    if (K.motion) setTimeout(() => K.motion.celebrate('Nouvelle médaille', top.title, K.medals.TIERS[top.tier]), 900);
    const club = K.monthUi && K.monthUi.canClub(p);
    return '<div class="card"><div class="label-xs" style="color:var(--accent);">Nouvelle' + (fresh.length > 1 ? 's' : '') + ' médaille' + (fresh.length > 1 ? 's' : '') + '</div>'
      + fresh.map((m) => '<div class="md-new">' + this.disc(m) + '<span style="flex:1;min-width:0;"><b>' + esc(m.title) + '</b><br><span class="note" style="margin:0;">' + K.medals.TIERS[m.tier] + '</span></span>'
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
        ? list.map((t) => '<div class="tr-row"><span class="md-disc md-o" aria-hidden="true">' + K.icon(t.ico) + '</span><span style="flex:1;min-width:0;"><b>' + esc(t.label) + '</b><br>'
          + '<span class="note" style="margin:0;">' + t.winners.map(name).join(', ') + ' · ' + esc(t.value) + '</span></span></div>').join('')
        : '<p class="note" style="margin:0;">Pas encore de trophée : il faut au moins une séance enregistrée le mois dernier.</p>')
      + '<p class="note" style="margin:6px 0 0;">Chacun est comparé à son propre plan : 3 séances sur 3 valent autant que 5 sur 5. Nouveaux trophées le 1er du mois.</p></div>';
  },
  trophyNudge(p, add) {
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
    return '<div class="md-feed">' + this.disc({ got: 1, tier, ico: def ? def[2] : 'medal' }) + '<span>a gagné la médaille <b>' + esc(String(d.title || '').slice(0, 40)) + '</b>'
      + '<br><span class="note" style="margin:0;">' + K.medals.TIERS[tier] + '</span></span></div>';
  }
};
