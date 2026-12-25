/* ============================================================================
   Kinetiks — SÉANCE ENSEMBLE (v0.21)
   Un membre du Club invite un ou plusieurs membres à faire une de ses séances
   un jour donné. L'invitation est un message du fil du Club (type « invite »),
   la réponse est la « réaction » du membre (oui / non) : rien à changer côté serveur.
   Partagé : nom de la séance, exercices, séries, répétitions, repos. Jamais le poids
   du corps, la santé ni les charges.
   Chez celui qui accepte : p.together garde l'invitation ; la séance remplace
   celle prévue ce jour-là, POUR CETTE FOIS SEULEMENT (retouche « once »), avec ses
   propres charges (calculées par l'appli comme d'habitude). Un exercice qu'il évite
   ou qui touche une de ses douleurs est remplacé par un équivalent.
   ============================================================================ */
window.K = window.K || {};

(() => {

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const today = () => K.ui.today();
const dayNum = (iso) => { const [y, m, d] = iso.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 86400000); };
const addDays = (iso, n) => { const [y, m, d] = iso.split('-').map(Number); const t = new Date(Date.UTC(y, m - 1, d + n)); return t.toISOString().slice(0, 10); };
const str = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
const MAX = 12;

K.together = {
  DAYS: ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'],
  MONTHS: ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'],
  weekday(iso) { const [y, m, d] = iso.split('-').map(Number); return (new Date(y, m - 1, d).getDay() + 6) % 7; },
  monday(iso) { return addDays(iso, -this.weekday(iso)); },
  addDays,
  /* « aujourd'hui », « demain », sinon « jeudi 10 déc. ». */
  dateLabel(iso) {
    if (!ISO.test(iso || '')) return '';
    const t = today();
    if (iso === t) return 'aujourd\'hui';
    if (iso === addDays(t, 1)) return 'demain';
    const [, m, d] = iso.split('-').map(Number);
    return this.DAYS[this.weekday(iso)] + ' ' + d + ' ' + this.MONTHS[m - 1];
  },
  timeLabel(t) { const m = /^(\d{2}):(\d{2})$/.exec(t || ''); return m ? Number(m[1]) + ' h' + (m[2] !== '00' ? ' ' + m[2] : '') : ''; },
  when(d) { return this.dateLabel(d.date) + (d.time ? ' à ' + this.timeLabel(d.time) : ''); },

  /* ---------- Exercices partagés ---------- */
  cleanItems(items) {
    const n = (v, lo, hi, d) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, Math.round(+v))) : d);
    return (Array.isArray(items) ? items : []).slice(0, 14).map((it) => {
      if (!it || typeof it.exId !== 'string' || !K.exById[it.exId]) return null;
      const min = n(it.min, 1, 60, 8);
      return { exId: it.exId, role: ['M', 'S', 'A', 'power'].includes(it.role) ? it.role : 'A', sets: n(it.sets, 1, 8, 3), min, max: Math.max(min, n(it.max, 1, 60, min)), rest: n(it.rest, 15, 600, 90), rir: /^[0-9]([+-][0-9]?)?$|^\d-\d$/.test(String(it.rir || '')) ? String(it.rir) : undefined };
    }).filter(Boolean);
  },
  itemsOf(day) {
    return this.cleanItems((day && day.exercises || []).map((e) => ({ exId: e.exId, role: e.role, sets: e.sets, min: e.min, max: e.max, rest: e.rest, rir: e.rir })));
  },

  /* ---------- Invitation (message du fil) ---------- */
  /* to : liste d'identifiants Club (vide = tout le club). */
  payload(p, dayId, date, time, to, note) {
    const prog = K.tweaks ? K.tweaks.effective(p) : p.program;
    const day = prog && prog.days.find((d) => d.id === dayId);
    if (!day || !ISO.test(date || '') || date < today()) return null;
    const items = this.itemsOf(day);
    if (!items.length) return null;
    const data = {
      // Séance déjà reçue d'un ami : on repart de son nom d'origine (pas « … avec Max avec Léa »).
      dayName: str(day.with ? (p.program.days.find((d) => d.id === day.id) || day).name : day.name, 60), date, time: /^\d{2}:\d{2}$/.test(time || '') ? time : '',
      to: (Array.isArray(to) ? to : []).filter((x) => typeof x === 'string' && x).slice(0, 49),
      note: str(note, 120), items
    };
    return { type: 'invite', data, text: 'Invitation à une séance : ' + data.dayName + ', ' + this.when(data) + (data.note ? ' · ' + data.note : '') };
  },
  /* Invitation lisible (ou null) depuis un message du fil. */
  read(post) {
    const d = post && post.type === 'invite' && post.data;
    if (!d || !ISO.test(d.date || '')) return null;
    const items = this.cleanItems(d.items);
    if (!items.length) return null;
    return {
      id: String(post.id || ''), uid: String(post.uid || ''), pseudo: str(post.pseudo, 40),
      dayName: str(d.dayName, 60) || 'Séance', date: d.date, time: /^\d{2}:\d{2}$/.test(d.time || '') ? d.time : '',
      to: Array.isArray(d.to) ? d.to.filter((x) => typeof x === 'string') : [], note: str(d.note, 120), items,
      replies: post.reactions && typeof post.reactions === 'object' ? post.reactions : {}
    };
  },
  forMe(inv, uid) { return !!inv && inv.uid !== uid && (!inv.to.length || inv.to.includes(uid)); },
  open(inv) { return !!inv && inv.date >= today(); },
  /* Invitations à venir qui me concernent et auxquelles je n'ai pas encore répondu. */
  pending(p, posts, uid) {
    const seen = new Set((p.together || []).map((t) => t.id));
    return (posts || []).map((x) => this.read(x)).filter((inv) => inv && this.open(inv) && this.forMe(inv, uid) && !seen.has(inv.id) && !inv.replies[uid])
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  },

  /* ---------- Réponses gardées sur le téléphone ---------- */
  normalize(list) {
    return (Array.isArray(list) ? list : []).filter((t) => t && typeof t.id === 'string' && /^[\w-]{1,60}$/.test(t.id.slice(0, 60)) && ISO.test(t.date || '')).slice(-MAX).map((t) => ({
      id: t.id.slice(0, 60), date: t.date, time: /^\d{2}:\d{2}$/.test(t.time || '') ? t.time : '',
      answer: t.answer === 'non' ? 'non' : 'oui', from: str(t.from, 60), fromName: str(t.fromName, 40),
      dayName: str(t.dayName, 60), items: this.cleanItems(t.items), applied: ISO.test(t.applied || '') ? t.applied : null,
      dayId: typeof t.dayId === 'string' ? t.dayId.slice(0, 40) : null
    }));
  },
  answer(p, inv, yes) {
    const list = this.normalize(p.together).filter((t) => t.id !== inv.id && t.date >= addDays(today(), -14));
    const t = { id: inv.id, date: inv.date, time: inv.time, answer: yes ? 'oui' : 'non', from: inv.uid, fromName: inv.pseudo, dayName: inv.dayName, items: yes ? inv.items : [], applied: null, dayId: null };
    list.push(t);
    p.together = list.slice(-MAX);
    const r = yes ? this.sync(p) : [];
    K.db.save();
    return { entry: p.together.find((x) => x.id === inv.id), applied: r.find((x) => x.id === inv.id) || null };
  },

  /* Met en place les séances acceptées dont la semaine est arrivée. Renvoie celles appliquées maintenant. */
  sync(p) {
    if (!Array.isArray(p.together) || !p.together.length || !p.program || !Array.isArray(p.program.days)) return [];
    const t0 = today(), mon = this.monday(t0), done = [];
    p.together.forEach((t) => {
      if (t.answer !== 'oui' || t.applied || t.date < t0 || this.monday(t.date) !== mon || !t.items.length) return;
      const r = this.apply(p, t);
      if (r) { t.applied = t0; t.dayId = r.dayId; done.push(Object.assign({ id: t.id }, r)); }
    });
    if (done.length) K.db.save();
    return done;
  },
  /* La séance de l'ami remplace celle prévue ce jour-là (sinon une séance pas encore faite y est déplacée). */
  apply(p, t) {
    const wd = this.weekday(t.date);
    let eff = K.tweaks.effective(p);
    const withEx = eff.days.filter((d) => d.exercises && d.exercises.length);
    if (!withEx.length) return null;
    let target = withEx.find((d) => d.weekday === wd);
    let moved = null;
    if (!target) {
      const mon = this.monday(today());
      const doneIds = new Set((p.sessions || []).filter((s) => s.date >= mon).map((s) => s.dayId));
      const free = withEx.filter((d) => !doneIds.has(d.id));
      const pick = (free.length ? free : withEx).slice().sort((a, b) => Math.abs(a.weekday - wd) - Math.abs(b.weekday - wd) || b.weekday - a.weekday)[0];
      moved = K.tweaks.moveToday(p, pick.id, wd);
      target = pick;
    }
    // Exercices que ce profil évite (ou à risque pour ses douleurs) : remplacés par un équivalent.
    const blocked = K.program.blocked(p);
    const items = t.items.map((it) => Object.assign({}, it));
    const swapped = [];
    items.forEach((it, i) => {
      if (!blocked.has(it.exId)) return;
      const alt = K.program.alternatives(p, { exercises: items }, i).find((e) => !blocked.has(e.id));
      if (alt) { swapped.push([K.exById[it.exId].n, alt.n]); it.exId = alt.id; }
    });
    const ok = K.tweaks.setEdit(p, target.id, items, 'once', 'ami', { name: t.dayName + ' avec ' + (t.fromName || 'un ami'), with: t.fromName || 'un ami' });
    return ok ? { dayId: target.id, moved, swapped } : null;
  },
  /* Invitations acceptées à venir (pour les rappeler). */
  upcoming(p) { return (p.together || []).filter((t) => t.answer === 'oui' && t.date >= today()).sort((a, b) => a.date.localeCompare(b.date)); }
};
})();
