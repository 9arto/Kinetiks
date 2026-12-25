/* ============================================================================
   Kinetiks — ÉCRANS « OBJECTIFS » (v0.17.2)
   Carte « Mes objectifs » dans Progrès, fiche d'un objectif (courbe + ligne
   d'objectif + estimation), fenêtre « Nouvel objectif », félicitations dans
   Aujourd'hui. Moteur : js/engine/goals.js (K.goals). Données : p.goals.
   ============================================================================ */
window.K = window.K || {};

K.goalsUi = {
  _kind: 'lift',

  /* Phrase d'état (sans HTML). */
  text(p, g, s) {
    const G = K.goals, f = K.ui.fmtNum;
    if (s.state === 'done' || s.state === 'reached') return 'Atteint' + (g.doneAt ? ' le ' + G.fmtDay(g.doneAt) : '') + '. Bravo !';
    let t;
    if (s.state === 'early') t = 'Pas encore d\'estimation : il faut 4 semaines de ' + (g.kind === 'lift' ? 'séances avec cet exercice' : 'pesées') + '.';
    else if (s.state === 'flat') t = 'Au rythme actuel, tu ne t\'en rapproches pas.';
    else if (s.state === 'far') t = 'Au rythme actuel : plus d\'un an.';
    else t = 'Au rythme actuel : atteint vers le ' + G.fmtDay(s.eta) + '.';
    if (g.due && s.state !== 'early') t += s.late || s.state === 'flat' || s.state === 'far' ? ' Ta date (' + G.fmtDay(g.due) + ') sera difficile à tenir.' : ' Dans les temps pour le ' + G.fmtDay(g.due) + '.';
    else if (g.due) t += ' Date visée : ' + G.fmtDay(g.due) + '.';
    if (s.stalled) t += ' Pas de progrès depuis 4 semaines : change de fourchette de répétitions (par ex. 4 à 6) ou fais une semaine allégée.';
    if (g.kind === 'weight' && s.perWeek != null && Math.abs(s.perWeek) > 1) t += ' Rythme rapide (' + f(s.perWeek) + ' kg/sem.) : vise plutôt 0,5 à 1 kg par semaine.';
    return t;
  },
  _val(g, v) { return v == null ? '—' : K.ui.fmtNum(v) + ' kg'; },

  /* Carte de l'onglet Progrès. */
  card(p) {
    const G = K.goals, esc = K.ui.esc;
    if (G.check(p).length) K.db.save();
    const act = G.active(p), done = G.list(p).filter((g) => g.doneAt).slice(-3).reverse();
    let h = '<div class="card"><div class="card-header"><div class="label-xs" style="margin:0;">' + K.icon('target') + ' Mes objectifs</div>'
      + (act.length && act.length < G.MAX_ACTIVE ? '<button type="button" class="link-btn" onclick="K.goalsUi.openNew()">Ajouter</button>' : '') + '</div>';
    if (!act.length) h += '<p class="note" style="margin:0 0 10px;">Un chiffre et une date : « 100 kg au développé couché », « 75 kg sur la balance ». L\'appli estime quand tu y seras.</p>'
      + '<button type="button" class="btn-secondary" style="width:100%;" onclick="K.goalsUi.openNew()">' + K.icon('plus') + 'Fixer un objectif</button>';
    h += act.map((g) => {
      const s = G.status(p, g);
      return '<button type="button" class="goal-row" onclick="K.goalsUi.open(\'' + g.id + '\')">'
        + '<span class="goal-top"><b>' + esc(G.label(g)) + '</b><span class="mono">' + this._val(g, s.cur) + ' / ' + K.ui.fmtNum(g.target) + ' kg</span></span>'
        + '<span class="goal-track" role="img" aria-label="' + s.pct + ' % du chemin"><span class="goal-fill" style="width:' + s.pct + '%"></span></span>'
        + '<span class="note goal-note">' + esc(this.text(p, g, s)) + '</span></button>';
    }).join('');
    if (done.length) h += '<div class="label-xs" style="margin-top:12px;">Atteints</div>' + done.map((g) => '<div class="list-row"><span>' + K.icon('trophy') + ' ' + esc(G.label(g)) + '</span><span class="note" style="margin:0;">' + esc(G.fmtDay(g.doneAt)) + '</span></div>').join('');
    return h + '</div>';
  },

  /* Fiche d'un objectif : courbe avec la ligne d'objectif. */
  open(id) {
    const p = K.profiles.active(), G = K.goals, g = G.find(p, id), esc = K.ui.esc, ui = K.ui;
    if (!g) return;
    const s = G.status(p, g);
    const from = g.kind === 'lift' ? G._addDays(K.ui.today(), -120) : G._addDays(K.ui.today(), -90);
    const pts = G.series(p, g).filter((x) => x.date >= from).map((x) => ({ label: ui.fmtDate(x.date).slice(0, 5), v: x.v, tip: ui.fmtDate(x.date) + ' : ' + ui.fmtNum(x.v) + ' kg' + (g.kind === 'lift' ? ' (1RM estimé)' : '') }));
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">' + esc(G.label(g)) + '</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + '<div class="kpi-grid" style="margin-bottom:10px;"><div class="kpi-box"><div class="label-xs" style="margin:0;">' + (g.kind === 'lift' ? 'Record estimé' : 'Poids (moy. 7 j)') + '</div><div class="kpi-val">' + this._val(g, s.cur) + '</div><div class="note" style="margin:0;">départ ' + ui.fmtNum(g.start) + ' kg</div></div>'
      + '<div class="kpi-box"><div class="label-xs" style="margin:0;">Objectif</div><div class="kpi-val">' + ui.fmtNum(g.target) + ' kg</div><div class="note" style="margin:0;">' + (g.due ? 'pour le ' + esc(G.fmtDay(g.due)) : 'sans date') + '</div></div></div>'
      + K.charts.line(pts, { goal: g.target, fmt: (v) => ui.fmtNum(v) })
      + '<p class="note"><span class="goal-key"></span> Ligne verte : ton objectif. ' + esc(this.text(p, g, s)) + '</p>'
      + (g.kind === 'lift' ? '<p class="note">' + ui.fmtNum(g.kg) + ' kg × ' + g.reps + ' correspond à un 1RM estimé de ' + ui.fmtNum(g.target) + ' kg (formule d\'Epley), comparé à ta meilleure série.</p>' : '')
      + '<button type="button" class="btn-ghost" style="width:100%;margin-top:8px;color:var(--red);" onclick="K.goalsUi.remove(\'' + g.id + '\')">Retirer cet objectif</button>');
  },

  /* ---------- Nouvel objectif ---------- */
  openNew(kind) {
    const p = K.profiles.active(), G = K.goals, esc = K.ui.esc, ui = K.ui;
    if (G.active(p).length >= G.MAX_ACTIVE) { ui.toast(G.MAX_ACTIVE + ' objectifs en cours au maximum.'); return; }
    this._kind = kind || this._kind || 'lift';
    const recs = K.sessions.records(p);
    const ex = Object.keys(recs).map((id) => ({ id, name: recs[id].name, e: G.est(recs[id].kg, recs[id].reps) || recs[id].e1rm })).sort((a, b) => b.e - a.e);
    const due = G._addDays(K.ui.today(), 84);
    const chip = (k, l) => '<button type="button" class="chip' + (this._kind === k ? ' active' : '') + '" aria-pressed="' + (this._kind === k) + '" onclick="K.goalsUi.openNew(\'' + k + '\')">' + l + '</button>';
    let h = '<div class="card-header"><div class="section-title" style="margin:0;">Nouvel objectif</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + '<div class="chip-row" style="margin-bottom:12px;">' + chip('lift', 'Un exercice') + chip('weight', 'Mon poids') + '</div>';
    if (this._kind === 'lift') {
      if (!ex.length) h += '<p class="note">Fais d\'abord une séance : l\'objectif se compare à ton record sur l\'exercice.</p>';
      else h += '<div class="form-row"><label class="label-xs" for="gl_ex">Exercice</label><select id="gl_ex" onchange="K.goalsUi.hint()">' + ex.map((x) => '<option value="' + esc(x.id) + '">' + esc(x.name) + '</option>').join('') + '</select></div>'
        + '<p id="gl_hint" class="note" style="margin:-4px 0 10px;"></p>'
        + '<div class="grid-2 form-row"><div><label class="label-xs" for="gl_kg">Charge visée (kg)</label><input id="gl_kg" type="text" inputmode="decimal" autocomplete="off"></div>'
        + '<div><label class="label-xs" for="gl_reps">Répétitions</label><input id="gl_reps" type="text" inputmode="numeric" autocomplete="off" value="1"></div></div>';
    } else {
      h += '<div class="form-row"><label class="label-xs" for="gl_target">Poids visé (kg)</label><input id="gl_target" type="text" inputmode="decimal" autocomplete="off" placeholder="Actuel : ' + ui.fmtNum(p.weight) + ' kg"></div>'
        + '<p class="note" style="margin:-4px 0 10px;">Repère sain : 0,5 à 1 kg par semaine pour perdre, 0,25 à 0,5 kg pour prendre du muscle.</p>';
    }
    if (this._kind === 'weight' || ex.length) h += '<div class="form-row"><label class="label-xs" for="gl_due">Pour quand (facultatif)</label><input id="gl_due" type="date" min="' + G._addDays(K.ui.today(), 1) + '" value="' + due + '"></div>'
      + '<button type="button" class="btn-primary" style="width:100%;margin-top:6px;" onclick="K.goalsUi.save()">Enregistrer l\'objectif</button>'
      + '<p class="note">Une estimation de date apparaît après 4 semaines de données.</p>';
    K.ui.openSheet(h);
    this.hint();
  },
  hint() {
    const el = document.getElementById('gl_hint'), sel = document.getElementById('gl_ex');
    if (!el || !sel) return;
    const r = K.sessions.records(K.profiles.active())[sel.value];
    el.textContent = r ? 'Ton record : ' + K.ui.fmtNum(r.kg) + ' kg × ' + r.reps + ' (1RM estimé ≈ ' + K.ui.fmtNum(K.goals.est(r.kg, r.reps)) + ' kg).' : '';
    const kg = document.getElementById('gl_kg');
    if (kg && r && !kg.value) kg.placeholder = 'Ex. ' + K.ui.fmtNum(Math.ceil(K.goals.est(r.kg, r.reps) * 1.1 / 2.5) * 2.5);
  },
  save() {
    const p = K.profiles.active(), G = K.goals, v = (id) => { const el = document.getElementById(id); return el ? el.value.trim() : ''; };
    const due = /^\d{4}-\d{2}-\d{2}$/.test(v('gl_due')) ? v('gl_due') : null;
    let r;
    if (this._kind === 'lift') {
      const exId = v('gl_ex'), rec = K.sessions.records(p)[exId];
      r = G.add(p, { kind: 'lift', exId, name: (K.exById && K.exById[exId] && K.exById[exId].n) || (rec ? rec.name : exId), kg: K.profiles._num(v('gl_kg')), reps: K.profiles._num(v('gl_reps') || '1'), due });
    } else r = G.add(p, { kind: 'weight', target: K.profiles._num(v('gl_target')), due });
    if (typeof r === 'string') { K.ui.toast(r); return; }
    K.db.save();
    K.ui.closeSheet();
    K.app.render();
    K.ui.toast('Objectif enregistré.');
  },
  remove(id) {
    const p = K.profiles.active(), i = K.goals.list(p).findIndex((g) => g.id === id), old = K.goals.list(p)[i];
    if (!old) return;
    K.goals.remove(p, id);
    K.db.save();
    K.ui.closeSheet();
    K.app.render();
    K.ui.undo('Objectif retiré.', () => K.ui.putBack(K.goals.list(p), old, i));
  },
  seen(id) {
    const g = K.goals.find(K.profiles.active(), id);
    if (g) g.seen = true;
    K.db.save();
    K.app.render();
  },
  /* Félicitations (conseil d'Aujourd'hui) : { id, title, text } ou null. */
  congrats(p) {
    const G = K.goals;
    if (G.check(p).length) K.db.save();
    const g = G.unseen(p)[0];
    if (!g) return null;
    return { id: g.id, title: 'Objectif atteint !', text: G.label(g) + ' : ' + ((g.createdAt || g.startDate) && (g.createdAt || g.startDate) !== g.doneAt ? 'fixé le ' + G.fmtDay(g.createdAt || g.startDate) + ', ' : '') + 'atteint le ' + G.fmtDay(g.doneAt) + '.' };
  }
};
