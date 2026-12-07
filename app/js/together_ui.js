/* ============================================================================
   Kinetiks — SÉANCE ENSEMBLE : écrans (v0.21). Le calcul est dans engine/together.js.
   - Inviter : séance, jour, heure (facultative), qui, petit mot → message du fil.
   - Recevoir : carte dans Aujourd'hui et dans le fil (J'y vais / Pas dispo / Voir).
   ============================================================================ */
window.K = window.K || {};

(() => {

const T = () => K.together;

K.togetherUi = {
  st: null,

  ready(p) { return K.club && K.club.status === 'ready' && K.club.linked(p) && K.cloud.user; },

  /* ---------- Inviter ---------- */
  open(dayId) {
    const p = K.profiles.active();
    if (!this.ready(p)) {
      K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">Faire une séance avec un ami</div>'
        + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
        + '<p class="note">Il faut être dans un Club avec tes amis (onglet Club) et que ce profil soit celui relié au Club.</p>'
        + '<button type="button" class="btn-primary btn-big" onclick="closeSheet();switchTab(\'club\')">' + K.icon('users') + 'Ouvrir le Club</button>');
      return;
    }
    const prog = K.tweaks.effective(p);
    const days = prog.days.filter((d) => d.exercises && d.exercises.length);
    const t = K.ui.today(), wd = T().weekday(t);
    const def = days.find((d) => d.id === dayId) || days.find((d) => d.weekday === wd) || days[0];
    if (!def) { K.ui.toast('Aucune séance dans ton programme.'); return; }
    const others = K.club.members.filter((m) => m.uid !== K.cloud.user.uid);
    this.st = { dayId: def.id, date: t, time: '', note: '', to: others.length === 1 ? [others[0].uid] : [] };
    this.render();
  },
  render() {
    const p = K.profiles.active(), esc = K.ui.esc, st = this.st;
    const prog = K.tweaks.effective(p);
    const days = prog.days.filter((d) => d.exercises && d.exercises.length);
    const day = days.find((d) => d.id === st.dayId) || days[0];
    const chip = (on, label, js, aria) => '<button type="button" class="chip' + (on ? ' active' : '') + '"' + (aria ? ' aria-label="' + aria + '"' : '') + ' onclick="' + js + '">' + label + '</button>';
    const dates = [];
    for (let i = 0; i < 7; i++) dates.push(T().addDays(K.ui.today(), i));
    // Semaine sur une ligne : jour en haut, date en dessous (« Auj. » pour aujourd'hui).
    const lab = (iso, i) => '<span class="tg-d1">' + (i === 0 ? 'Auj.' : T().DAYS[T().weekday(iso)].slice(0, 3) + '.') + '</span><span class="tg-d2">' + Number(iso.slice(8)) + '</span>';
    const dlab = (iso, i) => (i === 0 ? 'Aujourd\'hui' : i === 1 ? 'Demain' : T().dateLabel(iso));
    const others = K.club.members.filter((m) => m.uid !== K.cloud.user.uid);
    const who = others.length
      ? chip(!st.to.length, 'Tout le club', 'K.togetherUi.set(\'to\',\'\')') + others.map((m) => chip(st.to.includes(m.uid), esc(K.tabs.club.nameOf(m.uid, m.pseudo)), 'K.togetherUi.set(\'to\',\'' + esc(m.uid) + '\')')).join('')
      : '<p class="note" style="margin:0;">Personne d\'autre dans le club pour l\'instant : invite tes amis depuis l\'onglet Club.</p>';
    const moveNote = day.weekday !== T().weekday(st.date) && T().monday(st.date) === K.tweaks.monday()
      ? '<span class="tg-move">ta séance passe aussi ce jour-là</span>' : '';
    K.ui.openSheet('<div class="tg-sheet"><div class="card-header"><div class="section-title" style="margin:0;">Séance avec un ami</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + '<div class="label-xs">Séance</div><div class="chip-row">' + days.map((d) => chip(d.id === day.id, esc(d.name), 'K.togetherUi.set(\'dayId\',\'' + esc(d.id) + '\')')).join('') + '</div>'
      + '<div class="label-xs tg-when-lab" style="margin-top:4px;"><span>Quand</span>' + moveNote + '</div><div class="chip-row day-row tg-days">' + dates.map((d, i) => chip(d === st.date, lab(d, i), 'K.togetherUi.set(\'date\',\'' + d + '\')', esc(dlab(d, i)))).join('') + '</div>'
      + '<div class="form-row tg-when"><div><label class="label-xs" for="tg_time">Heure</label><input id="tg_time" type="time" value="' + esc(st.time) + '" oninput="K.togetherUi.st.time=this.value"></div>'
      + '<div><label class="label-xs" for="tg_note">Un mot (facultatif)</label><input id="tg_note" type="text" maxlength="120" autocomplete="off" placeholder="Salle habituelle ?" value="' + esc(st.note) + '" oninput="K.togetherUi.st.note=this.value"></div></div>'
      + '<div class="label-xs" style="margin-top:10px;">Avec qui</div><div class="chip-row">' + who + '</div>'
      // Exercices repliés : la fenêtre tient sur un écran ; dépliés, ils défilent dans leur cadre.
      // Exercices dans un 2e écran (bouton) : la fenêtre tient sur un écran sans défiler.
      + '<button type="button" class="tg-ex" onclick="K.togetherUi.exList()"><span>Voir les ' + day.exercises.length + ' exercices</span>' + K.icon('chevron-right') + '</button>'
      + '<button type="button" class="btn-primary btn-big" onclick="K.togetherUi.send()"' + (others.length ? '' : ' disabled') + '>' + K.icon('users') + 'Envoyer l\'invitation</button></div>', { keepScroll: true });
  },
  // Liste des exercices partagés, avec retour au formulaire (rien n'est perdu : tout est dans st).
  exList() {
    const p = K.profiles.active(), esc = K.ui.esc, st = this.st;
    if (!st) return;
    const day = K.tweaks.effective(p).days.find((d) => d.id === st.dayId);
    if (!day) return;
    const list = day.exercises.map((it) => '<div class="today-ex"><span>' + esc(K.sessions.info(it).name) + '</span><span class="num note" style="margin:0;">' + it.sets + '×' + (it.min === it.max ? it.min : it.min + '-' + it.max) + (it.unit === 's' ? ' s' : '') + '</span></div>').join('');
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">' + esc(day.name) + '</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + '<div class="card" style="padding:4px 14px;margin-bottom:8px;">' + list + '</div>'
      + '<p class="note" style="margin:0 0 10px;">Chacun avec ses propres charges. Ton poids et tes charges ne sont pas partagés.</p>'
      + '<button type="button" class="btn-secondary" style="width:100%;" onclick="K.togetherUi.render()">' + K.icon('chevron-left') + 'Retour à l\'invitation</button>');
  },
  set(k, v) {
    const st = this.st;
    if (!st) return;
    if (k === 'to') st.to = !v ? [] : st.to.includes(v) ? st.to.filter((x) => x !== v) : st.to.concat(v);
    else st[k] = v;
    K.ui.haptic && K.ui.haptic();
    this.render();
  },
  async send() {
    const p = K.profiles.active(), st = this.st;
    const pl = T().payload(p, st.dayId, st.date, st.time, st.to, st.note);
    if (!pl) { K.ui.toast('Invitation impossible : choisis une séance et un jour à venir.'); return; }
    try { await K.club.sendInvite(pl); }
    catch (e) { K.ui.toast(e.message || 'Envoi impossible (connexion ?).', 4000); return; }
    // Pour l'expéditeur aussi, la séance passe au jour choisi (cette semaine seulement).
    const prog = K.tweaks.effective(p), day = prog.days.find((d) => d.id === st.dayId);
    let extra = '';
    if (day && T().monday(st.date) === K.tweaks.monday() && day.weekday !== T().weekday(st.date)) {
      const r = K.tweaks.moveToday(p, day.id, T().weekday(st.date));
      if (r && r.displaced) extra = ' ' + r.displaced.name + ' passe ' + T().DAYS[r.to] + '.';
    }
    this.st = null;
    K.ui.closeSheet();
    K.app.render();
    K.ui.toast('Invitation envoyée : ' + pl.data.dayName + ', ' + T().when(pl.data) + '.' + extra, 4500);
  },

  /* ---------- Recevoir ---------- */
  find(id) { const f = (K.club.invites || []).find((x) => x.id === id) || (K.club.feed || []).find((x) => x.id === id); return T().read(f); },
  name(inv) { return K.tabs.club.nameOf(inv.uid, inv.pseudo); },
  view(id) {
    const p = K.profiles.active(), esc = K.ui.esc, inv = this.find(id);
    if (!inv) { K.ui.toast('Invitation introuvable (supprimée ?).'); return; }
    const blocked = K.program.blocked(p);
    const list = inv.items.map((it) => '<div class="today-ex"><span>' + esc(K.sessions.info(it).name) + (blocked.has(it.exId) ? ' <span class="tag">remplacé pour toi</span>' : '') + '</span><span class="num note" style="margin:0;">' + it.sets + '×' + (it.min === it.max ? it.min : it.min + '-' + it.max) + '</span></div>').join('');
    const mine = (p.together || []).find((t) => t.id === inv.id);
    const uid = K.cloud.user && K.cloud.user.uid;
    const canAnswer = T().open(inv) && T().forMe(inv, uid);
    K.ui.openSheet('<div class="card-header"><div><div class="section-title" style="margin:0;">' + esc(inv.dayName) + '</div>'
      + '<div class="note" style="margin:2px 0 0;">Avec ' + esc(this.name(inv)) + ', ' + esc(T().when(inv)) + '</div></div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + (inv.note ? '<p style="margin:0 0 10px;">« ' + esc(inv.note) + ' »</p>' : '')
      + '<div class="card" style="padding:4px 14px;margin-bottom:8px;">' + list + '</div>'
      + '<p class="note" style="margin:0 0 10px;">Si tu y vas, cette séance remplace celle prévue ' + esc(T().dateLabel(inv.date)) + ', pour cette fois seulement, avec tes propres charges. Le reste de ton programme ne change pas.</p>'
      + this.repliesLine(inv)
      + (canAnswer ? '<div class="adj-grid" style="margin-top:10px;"><button type="button" class="btn-primary" onclick="K.togetherUi.reply(\'' + esc(inv.id) + '\',1)">' + K.icon('check') + 'J\'y vais</button>'
        + '<button type="button" class="btn-secondary" onclick="K.togetherUi.reply(\'' + esc(inv.id) + '\',0)">Pas dispo</button></div>'
        + (mine ? '<p class="note" style="margin:8px 0 0;">Ta réponse : ' + (mine.answer === 'oui' ? 'j\'y vais' : 'pas dispo') + ' (tu peux changer).</p>' : '') : ''));
  },
  repliesLine(inv) {
    const esc = K.ui.esc;
    const r = Object.entries(inv.replies || {}).filter(([, v]) => v === 'oui' || v === 'non');
    if (!r.length) return '';
    const nm = (uid) => { const m = (K.club.members || []).find((x) => x.uid === uid); return K.tabs.club.nameOf(uid, m && m.pseudo); };
    const yes = r.filter(([, v]) => v === 'oui').map(([u]) => nm(u)), no = r.filter(([, v]) => v === 'non').map(([u]) => nm(u));
    return '<p class="note" style="margin:0;">' + (yes.length ? K.icon('check', 'ico-accent') + ' ' + esc(yes.join(', ')) + (yes.length > 1 ? ' viennent' : ' vient') : '') + (yes.length && no.length ? ' · ' : '') + (no.length ? esc(no.join(', ')) + ' pas dispo' : '') + '</p>';
  },
  async reply(id, yes) {
    const p = K.profiles.active(), inv = this.find(id);
    if (!inv) return;
    const r = await K.club.replyInvite(p, inv, !!yes);
    K.ui.closeSheet();
    K.app.render();
    if (!yes) { K.ui.toast('Réponse envoyée : pas dispo.'); return; }
    const a = r.applied;
    let msg = 'C\'est noté : ' + inv.dayName + ' avec ' + this.name(inv) + ', ' + T().when(inv) + '.';
    if (a && a.swapped.length) msg += ' Remplacé pour toi : ' + a.swapped.map((x) => x[0] + ' → ' + x[1]).join(', ') + '.';
    else if (!a) msg += ' La séance se mettra en place le lundi de cette semaine-là.';
    K.ui.toast(msg, 5000);
  },

  /* Carte du fil (onglet Club). */
  feedBody(f) {
    const esc = K.ui.esc, inv = T().read(f);
    if (!inv) return '<div style="white-space:pre-wrap;">' + esc(f.text) + '</div>';
    const uid = K.cloud.user && K.cloud.user.uid;
    const who = !inv.to.length ? 'le club' : inv.to.map((u) => { const m = (K.club.members || []).find((x) => x.uid === u); return u === uid ? 'toi' : K.tabs.club.nameOf(u, m && m.pseudo); }).join(', ');
    const open = T().open(inv);
    const forMe = T().forMe(inv, uid), mineAns = inv.replies[uid];
    return '<div>' + K.icon('users', 'ico-accent') + ' invite ' + esc(who) + ' : <b>' + esc(inv.dayName) + '</b>, ' + esc(T().when(inv)) + '</div>'
      + (inv.note ? '<div class="note" style="margin:3px 0 0;">« ' + esc(inv.note) + ' »</div>' : '')
      + '<div class="note mono" style="margin:3px 0 6px;">' + inv.items.length + ' exercices' + (open ? '' : ' · passée') + '</div>'
      + this.repliesLine(inv)
      + '<div class="react-row">'
      + (open && forMe ? '<button type="button" class="react-btn' + (mineAns === 'oui' ? ' on' : '') + '" onclick="K.togetherUi.reply(\'' + esc(inv.id) + '\',1)">J\'y vais</button>'
        + '<button type="button" class="react-btn' + (mineAns === 'non' ? ' on' : '') + '" onclick="K.togetherUi.reply(\'' + esc(inv.id) + '\',0)">Pas dispo</button>' : '')
      + '<button type="button" class="react-btn" onclick="K.togetherUi.view(\'' + esc(inv.id) + '\')">Voir la séance</button></div>';
  }
};
})();
