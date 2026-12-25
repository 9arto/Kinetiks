/* ============================================================================
   Kinetiks — SÉANCES (logique, sans affichage)
   - Une séance en cours est gardée dans le profil (p.activeSession) : on ne
     perd rien si l'appli se ferme ou si le téléphone se verrouille.
   - Charge proposée : « double progression ». Si la dernière fois toutes les
     séries prévues ont atteint le haut de la fourchette, on monte la charge,
     sinon on garde la même et on cherche à faire plus de répétitions.
   - Record estimé (1RM) : formule d'Epley, kg × (1 + reps / 30), fiable
     jusqu'à ~12 répétitions. C'est une estimation, pas un vrai maximum.
   ============================================================================ */
window.K = window.K || {};

(() => {

const STEP = { barre: 2.5, halteres: 1, machine: 2.5, poulie: 2.5, pdc: 2.5, elastique: 0, kettlebell: 2 };
const UP = { barre: 2.5, halteres: 2, machine: 2.5, poulie: 2.5, pdc: 0, elastique: 0, kettlebell: 4 };

const num = (v, min, max) => {
  const n = K.profiles._num(v);
  return isFinite(n) && n >= min && n <= max ? Math.round(n * 100) / 100 : null;
};
const str = (v, max) => String(v == null ? '' : v).slice(0, max);
const isDate = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

K.sessions = {
  STEP,

  /* Infos d'un exercice (base locale ou exercice ajouté depuis GymFit). */
  info(item) {
    const ex = K.exById[item.exId];
    return {
      name: ex ? ex.n : (item.gf && item.gf.name) || item.name || 'Exercice',
      k: ex ? ex.k : (item.k || ''),
      muscles: ex ? ex.m.slice() : []
    };
  },
  step(item) {
    const k = this.info(item).k;
    return Object.prototype.hasOwnProperty.call(STEP, k) ? STEP[k] || 1 : 2.5;
  },

  /* Séries réussies la dernière fois pour cet exercice (ou null). */
  last(p, exId, beforeId) {
    for (let i = p.sessions.length - 1; i >= 0; i--) {
      const s = p.sessions[i];
      if (beforeId && s.id === beforeId) continue;
      if (s.deload) continue; // les séances allégées ne servent pas de référence
      const it = s.items.find((x) => x.exId === exId);
      if (!it) continue;
      const done = it.log.filter((l) => l.done && l.reps != null);
      if (done.length) return { date: s.date, sets: done, target: it };
    }
    return null;
  },

  /* v0.31 : écart avec la dernière fois pour la série j (charge ou répétitions), seulement s'il y en a un.
     Rend { up, n, txt } (ex. up=true, n='2,5 kg', txt='de plus') ou null quand c'est pareil ou inconnu. */
  cmp(last, j, field, val, timed) {
    if (!last || !last.sets || !last.sets.length || val == null) return null;
    const ref = last.sets[Math.min(j, last.sets.length - 1)];
    const r = ref ? ref[field] : null;
    if (r == null) return null;
    const d = Math.round((val - r) * 100) / 100;
    if (!d) return null;
    const unit = field === 'kg' ? ' kg' : timed ? ' s' : ' rép.';
    return { up: d > 0, n: String(Math.abs(d)).replace('.', ',') + unit, txt: d > 0 ? 'de plus' : 'de moins' };
  },

  /* Charge et répétitions proposées pour la prochaine fois. */
  suggest(p, item) {
    const last = this.last(p, item.exId);
    const k = this.info(item).k;
    // v0.15.2 : charge max du matériel à la maison (haltères, kettlebell), ou null.
    const cap = K.perso && item.unit !== 's' ? K.perso.cap(p, k) : null;
    if (!last) {
      // Jamais fait : charge de départ prudente tirée d'un record connu, sinon série d'essai guidée.
      const st = K.perso ? K.perso.startLoad(p, item) : null;
      if (st) return { kg: cap ? Math.min(cap, st.kg) : st.kg, reps: item.min, up: false, last: null, start: st.from };
      const loaded = item.unit !== 's' && ['barre', 'halteres', 'kettlebell', 'machine', 'poulie'].includes(k);
      return { kg: null, reps: item.min, up: false, last: null, trial: loaded || undefined };
    }
    const kgs = last.sets.map((l) => l.kg || 0);
    const topKg = Math.max(...kgs);
    const atTop = last.sets.filter((l) => (l.kg || 0) >= topKg);
    const allDone = last.sets.length >= last.target.sets;
    const reachedMax = atTop.every((l) => l.reps >= item.max);
    const up = Object.prototype.hasOwnProperty.call(UP, k) ? UP[k] : 2.5;
    if (cap && topKg >= cap) {
      // Au maximum du matériel : on progresse par les répétitions (jusqu'à 4 de plus que le haut),
      // puis une série en plus et une descente lente (3 s).
      const minR = Math.min(...atTop.map((l) => l.reps));
      const top = item.max + 4;
      if (allDone && minR >= top) return { kg: cap, reps: top, up: false, last, capped: true };
      return { kg: cap, reps: Math.min(top, Math.max(item.min, minR + (allDone ? 1 : 0))), up: false, last };
    }
    if (item.unit !== 's' && allDone && reachedMax && topKg > 0 && up > 0) {
      if (cap && topKg + up > cap) return { kg: cap, reps: item.min, up: cap > topKg, last };
      return { kg: topKg + up, reps: item.min, up: true, last };
    }
    // Sinon : même charge, viser une répétition de plus que la dernière fois (sans dépasser le haut).
    const minReps = Math.min(...atTop.map((l) => l.reps));
    return { kg: topKg > 0 ? topKg : null, reps: Math.min(item.max, Math.max(item.min, minReps + (allDone ? 1 : 0))), up: false, last };
  },

  /* Prépare une séance à partir d'un jour du programme.
     opts.minutes : temps disponible (séance compressée si besoin).
     opts.adapt : 'moderate' ou 'easy' (forme du jour). */
  /* opts.mine : séance de « Mes séances » (v0.27) ; opts.replace : id de la séance du jour qu'elle remplace. */
  start(p, dayIndex, opts) {
    opts = opts || {};
    const mine = opts.mine && K.mine ? opts.mine : null;
    const day = mine ? K.mine.dayOf(mine, opts.replace) : (K.tweaks ? K.tweaks.effective(p) : p.program).days[dayIndex]; // retouches de la semaine comprises
    const s = {
      id: 's_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      date: K.ui.today(),
      startedAt: new Date().toISOString(),
      endedAt: null,
      dayId: day.id,
      dayName: day.name,
      byCoach: day.editedBy === 'coach' || undefined, // séance modifiée par le coach IA
      with: day.editedBy === 'ami' && day.with ? String(day.with).slice(0, 40) : undefined, // v0.22 : séance faite avec un ami (médailles)
      note: '',
      items: day.exercises.map((it) => {
        const inf = this.info(it);
        const base = {
          exId: it.exId, name: inf.name, k: inf.k, role: it.role, unit: it.unit === 's' ? 's' : 'reps',
          sets: it.sets, min: it.min, max: it.max, rest: it.rest, rir: it.rir
        };
        const sug = this.suggest(p, base);
        base.log = [];
        for (let i = 0; i < it.sets; i++) base.log.push({ kg: sug.kg, reps: sug.reps, done: false });
        base.up = sug.up;
        // v0.15.2 : série d'essai, charge de départ estimée, plafond du matériel atteint (+1 série).
        if (sug.trial) base.trial = true;
        if (sug.start) base.start = sug.start;
        if (sug.capped) {
          base.capped = true;
          if (base.sets < 6) { base.sets++; base.log.push({ kg: sug.kg, reps: sug.reps, done: false }); }
        }
        return base;
      })
    };
    if (mine) s.mine = mine.id;
    if (K.cycle && !mine) K.cycle.apply(p, s); // séance perso : les répétitions choisies restent
    if (K.deload && K.deload.active(p)) K.deload.apply(s);
    else if (opts.adapt) this.adapt(s, opts.adapt);
    this.safe(p, s, !!mine);
    const ssPref = K.program && K.program.prefs ? K.program.prefs(p).supersets : 'auto';
    // v0.15.2 : sport « jambes » demain → jambes allégées (visible, bouton « Séance normale »).
    if (K.perso && !s.deload && s.adapted !== 'easy' && K.perso.sportTomorrow(p, s.date)) K.perso.lightenForSport(s);
    if (K.perso && K.perso.cardioPref(p) === 'fin') s.cardio = { min: 10, done: false };
    if (opts.minutes) this.fit(s, opts.minutes, ssPref === 'non', K.learn ? K.learn.pace(p) : 1);
    if (ssPref === 'oui') this.pairSupersets(s);
    // v0.15.1 : durée prévue (à son rythme) et exercices prévus, pour apprendre des séances.
    s.planned = Math.round(K.program.duration(s, true) * (K.learn ? K.learn.pace(p) : 1));
    const plan = !mine && !(K.tweaks && K.tweaks.activeWish(p)) && day.editedBy !== 'coach' && p.program && p.program.days[dayIndex];
    if (mine) { /* séance perso : rien à apprendre sur les exercices sautés du programme */ }
    else if (day.rappel) s.plannedIds = day.exercises.map((it) => it.exId); // v0.24 : rappel recomposé = ce qui est prévu
    else if (plan && plan.id === day.id) s.plannedIds = plan.exercises.map((it) => it.exId);
    p.activeSession = s;
    K.db.save();
    return s;
  },

  /* v0.25 : règles de sécurité appliquées à toute séance, même d'un programme créé avant
     (âge, débutant) : répétitions et RIR minimum, pas de sauts à 60 ans et plus. */
  safe(p, s, chosen) {
    if (!K.program || !K.program.safeItem) return;
    let n = 0;
    if (K.program.senior(p) && !chosen) { // séance perso : un exercice choisi reste (signalé à la création)
      const no = K.program.blocked(p);
      const keep = s.items.filter((it) => !no.has(it.exId) || it.log.some((l) => l.done));
      if (keep.length < s.items.length && keep.length >= 2) { n += s.items.length - keep.length; s.items = keep; }
    }
    s.items.forEach((it) => {
      if (K.program.safeItem(p, it)) { n++; it.log.forEach((l) => { if (l.reps != null && !l.done) l.reps = Math.min(it.max, Math.max(it.min, l.reps)); }); }
    });
    if (n) s.safety = true;
  },

  /* RIR + n : « 1-2 » → « 2-3 », « 0 » → « 1 » ; « 3+ » reste « 3+ ». */
  bumpRir(rir, n) {
    const r = String(rir == null ? '' : rir);
    if (!/^\d+(-\d+)?$/.test(r)) return r;
    return r.split('-').map((x) => Number(x) + n).join('-');
  },

  /* Forme du jour : 'moderate' = 1 répétition de plus en réserve et 1 série de
     moins sur les exercices secondaires ; 'easy' = séance allégée. */
  adapt(s, level) {
    if (level === 'easy' && K.deload) { K.deload.apply(s); s.adapted = 'easy'; return; }
    if (level !== 'moderate') return;
    s.adapted = 'moderate';
    s.items.forEach((it) => {
      it.rir = this.bumpRir(it.rir, 1);
      if (it.role !== 'M' && it.sets > 2) { it.sets--; it.log = it.log.slice(0, it.sets); }
    });
  },

  /* Séance compressée pour tenir en « minutes » : d'abord 1 série de moins sur
     les secondaires/accessoires, puis supersets (2 exercices enchaînés, repos
     après le 2e), puis on retire des accessoires en partant de la fin, et en
     dernier recours 1 série de moins sur les principaux. Les principaux restent. */
  /* Supersets : exercices non principaux voisins, deux par deux (repos après le 2e).
     stop() : arrête dès que la séance tient dans le temps. */
  pairSupersets(s, stop) {
    let n = s.items.filter((it) => it.ss).length / 2;
    for (let i = 0; i < s.items.length - 1; i++) {
      const a = s.items[i], b = s.items[i + 1];
      if (a.ss || b.ss || a.role === 'M' || b.role === 'M' || a.role === 'power' || b.role === 'power') continue;
      const tag = String.fromCharCode(65 + n++);
      a.ss = b.ss = tag; a.ssPos = 1; b.ssPos = 2;
      a.rest = b.rest = Math.max(a.rest, b.rest);
      i++;
      if (stop && stop()) break;
    }
  },

  FIT_MARGIN: 0.1,
  fit(s, minutes, noSupersets, pace) {
    // Le cardio de fin (s.cardio.min) compte dans le temps disponible.
    const est = () => K.program.duration(s, true) * (pace > 1 ? pace : 1) + (s.cardio && s.cardio.min ? s.cardio.min : 0);
    const before = est();
    if (before <= minutes) return;
    // Marge (v0.18.1) : séries et repos visent le temps choisi, mais on ne retire un exercice
    // que si la séance dépasse de plus de 10 % (au moins 3 min) : 2 min de plus valent mieux qu'un exercice en moins.
    const limit = minutes + Math.max(3, Math.round(minutes * this.FIT_MARGIN));
    const removed = [], removedIds = [];
    const secondary = () => s.items.filter((it) => it.role !== 'M' && it.role !== 'power');
    const trim = (it, min) => { if (it.sets > min) { it.sets--; it.log = it.log.slice(0, it.sets); return true; } return false; };
    // 1. Séries en moins sur les secondaires/accessoires (en partant de la fin), jusqu'à 2 chacun.
    for (let k = 0; k < 4 && est() > minutes; k++) for (const it of secondary().reverse()) { if (est() <= minutes) break; trim(it, 2); }
    // 2. Supersets : exercices non principaux voisins, deux par deux.
    if (est() > minutes && !noSupersets) this.pairSupersets(s, () => est() <= minutes);
    // 3. Repos raccourcis (pas moins de 90 s sur les principaux, 60 s sur les autres), par paliers de 15 s.
    for (let k = 0; k < 12 && est() > minutes; k++) {
      let moved = false;
      s.items.forEach((it) => { const lo = it.role === 'M' || it.role === 'power' ? 90 : 60; if (est() > minutes && it.rest > lo) { it.rest = Math.max(lo, it.rest - 15); moved = true; } });
      if (!moved) break;
    }
    // 3 bis (v0.25). Principaux à 3 séries avant de retirer un exercice.
    for (let k = 0; k < 3 && est() > limit; k++) s.items.filter((it) => it.role === 'M').forEach((it) => { if (est() > limit) trim(it, 3); });
    // 4. On retire des accessoires (puis secondaires) depuis la fin, en gardant au moins 2 exercices.
    // v0.25 : d'abord ceux dont les muscles sont aussi travaillés par un autre exercice de la séance
    // (le muscle du jour ne disparaît pas), puis les autres seulement si la séance déborde encore de 5 min.
    const mus = (it) => { const ex = K.exById && K.exById[it.exId]; return ex ? ex.m.filter((m) => !['abdos', 'lombaires', 'avant_bras', 'mollets'].includes(m)) : []; };
    const covered = (it) => mus(it).every((m) => s.items.some((x) => x !== it && mus(x).includes(m)));
    for (const [role, any] of [['A', false], ['S', false], ['A', true], ['S', true]]) {
      for (let i = s.items.length - 1; i >= 0 && est() > (any ? limit + 5 : limit) && s.items.length > 2; i--) {
        const it = s.items[i];
        if (it.role !== role || (!any && !covered(it))) continue;
        removed.push(it.name);
        removedIds.push(it.exId);
        const partner = it.ss ? s.items.find((x) => x !== it && x.ss === it.ss) : null;
        if (partner) { delete partner.ss; delete partner.ssPos; }
        s.items.splice(i, 1);
      }
    }
    // 5. Dernier recours : une série de moins sur les principaux (minimum 2), puis cardio de fin raccourci.
    for (let k = 0; k < 4 && est() > limit; k++) s.items.filter((it) => it.role === 'M' || it.role === 'power').forEach((it) => { if (est() > limit) trim(it, 2); });
    if (s.cardio && est() > limit) s.cardio.min = Math.max(5, s.cardio.min - Math.ceil(est() - limit));
    s.fit = { minutes, before: Math.round(before), after: Math.round(est()), removed, removedIds };
  },

  /* Résumé d'une séance : séries faites, volume (kg × reps), durée. */
  summary(s) {
    let sets = 0, volume = 0, reps = 0;
    s.items.forEach((it) => it.log.forEach((l) => {
      if (!l.done) return;
      sets++;
      if (it.unit !== 's') { reps += l.reps || 0; volume += (l.kg || 0) * (l.reps || 0); }
    }));
    const end = s.endedAt ? new Date(s.endedAt) : new Date();
    let min = Math.max(0, Math.round((end - new Date(s.startedAt)) / 60000));
    if (!s.endedAt && min > 720) min = 0; // v0.37 : séance importée sans heure de fin → durée inconnue, pas « depuis »
    return { sets, volume: Math.round(volume), reps, minutes: min };
  },

  e1rm(kg, reps) {
    if (!kg || !reps || reps > 12) return 0;
    return Math.round(kg * (1 + reps / 30) * 10) / 10;
  },

  /* Meilleure série de chaque exercice : { exId: { e1rm, kg, reps, date, name } }. */
  records(p, skipId) {
    const best = {};
    p.sessions.forEach((s) => {
      if (s.id === skipId) return;
      s.items.forEach((it) => {
        if (it.unit === 's') return;
        it.log.forEach((l) => {
          if (!l.done) return;
          const e = this.e1rm(l.kg, l.reps);
          if (!e) return;
          if (!best[it.exId] || e > best[it.exId].e1rm) best[it.exId] = { e1rm: e, kg: l.kg, reps: l.reps, date: s.date, name: it.name };
        });
      });
    });
    return best;
  },

  /* Records battus dans la séance s (par rapport à toutes les séances d'avant). */
  newRecords(p, s) {
    const before = this.records(p, s.id);
    const now = this.records({ sessions: [s] });
    return Object.keys(now).filter((id) => before[id] && now[id].e1rm > before[id].e1rm)
      .map((id) => Object.assign({ exId: id, prev: before[id].e1rm }, now[id]));
  },

  /* Termine la séance en cours : enregistrée seulement si au moins une série est faite. */
  finish(p) {
    const s = p.activeSession;
    if (!s) return null;
    s.endedAt = new Date().toISOString();
    if (Array.isArray(s.plannedIds) && K.learn) s.skipped = K.learn.skippedOf(s, s.plannedIds);
    delete s.plannedIds;
    s.items.forEach((it) => { it.log = it.log.filter((l) => l.done); delete it.up; });
    s.items = s.items.filter((it) => it.log.length);
    s.items.forEach((it) => { delete it.cut; });
    p.activeSession = null;
    if (!s.items.length) { K.db.save(); return null; }
    if (K.tweaks) K.tweaks.consume(p, s.dayId); // « cette séance seulement » : retouche utilisée
    p.sessions.push(s);
    p.sessions.sort((a, b) => (a.date + a.startedAt).localeCompare(b.date + b.startedAt));
    K.db.save();
    return s;
  },

  /* Mode démo : simule quelques semaines de séances réalistes (progression lente). */
  demoHistory(p, weeks) {
    const BASE = { barre: 50, halteres: 16, machine: 40, poulie: 20, pdc: 0, elastique: 0, kettlebell: 16 };
    const today = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    for (let w = weeks; w >= 1; w--) {
      p.program.days.forEach((day, di) => {
        const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 7 * w + (day.weekday - (today.getDay() + 6) % 7));
        if (d >= today) return;
        if ((w + di) % 7 === 3) return; // une séance ratée de temps en temps
        const s = this.start(p, di);
        s.date = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
        s.startedAt = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 18, 30).toISOString();
        s.endedAt = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 19, 35 + (w % 4) * 5).toISOString();
        s.items.forEach((it, i) => {
          const base = BASE[it.k] != null ? BASE[it.k] : 20;
          it.log.forEach((l, j) => {
            if (l.kg == null && base) l.kg = Math.round(base * (it.role === 'M' ? 1.4 : 1) / 2.5) * 2.5;
            const r = l.reps == null ? it.min : l.reps;
            l.reps = Math.max(1, Math.min(it.max, r + ((w + i) % 2)) - (j > 1 && (w + j) % 3 === 0 ? 1 : 0));
            l.done = true;
          });
        });
        const end = s.endedAt;
        const saved = this.finish(p);
        if (saved) saved.endedAt = end; // finish() met l'heure actuelle : on garde l'heure simulée
      });
    }
  },

  remove(p, id) {
    p.sessions = p.sessions.filter((s) => s.id !== id);
    K.db.save();
  },

  /* ---------- v0.37 : séance oubliée ou à corriger ----------
     Le brouillon vit en mémoire : rien ne change dans le profil avant upsert(). */
  _hm(iso) { const d = new Date(iso); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); },
  _draftItem(p, it) {
    const inf = this.info(it);
    const o = { exId: it.exId, name: inf.name, k: inf.k, role: it.role, unit: it.unit === 's' ? 's' : 'reps', sets: it.sets, min: it.min, max: it.max, rest: it.rest, rir: it.rir };
    const sug = this.suggest(p, o);
    o.log = [];
    for (let i = 0; i < o.sets; i++) o.log.push({ kg: sug.kg, reps: sug.reps, done: true });
    return o;
  },
  /* from : { day } (jour du programme), { mine } (Ma séance) ou rien (vide). */
  draftNew(p, date, from) {
    from = from || {};
    const src = from.mine ? K.mine.dayOf(from.mine) : from.day || { id: '', name: 'Séance', exercises: [] };
    const items = src.exercises.map((it) => this._draftItem(p, it));
    return { id: null, date, time: '18:00', minutes: items.length ? Math.round(K.program.duration({ exercises: items, items }, true)) || 60 : 60, dayName: src.name, dayId: from.day ? src.id : '', mine: from.mine ? from.mine.id : undefined, items };
  },
  draftFrom(s) {
    return { id: s.id, date: s.date, time: this._hm(s.startedAt), minutes: this.summary(s).minutes, dayName: s.dayName, items: JSON.parse(JSON.stringify(s.items)) };
  },
  /* Enregistre le brouillon. Rend { s } ou { error }. Tout ce qui n'est pas modifiable à l'écran
     (note, ressenti, cardio, coach…) est repris de la séance d'origine. */
  upsert(p, d) {
    const old = d.id ? p.sessions.find((x) => x.id === d.id) : null;
    if (d.id && !old) return { error: 'Cette séance n\'existe plus.' };
    if (!isDate(d.date) || isNaN(Date.parse(d.date + 'T12:00:00'))) return { error: 'Choisis une date.' };
    if (d.date > K.ui.today()) return { error: 'La date est dans le futur.' };
    if (!/^\d{2}:\d{2}$/.test(d.time || '')) return { error: 'Choisis une heure.' };
    const was = old ? this.draftFrom(old) : null;
    const minutes = num(d.minutes, old && was.minutes === 0 ? 0 : 1, 600);
    if (minutes == null) return { error: 'Durée : entre 1 et 600 minutes.' };
    const empty = (v) => v == null || String(v).trim() === '';
    for (const it of d.items) for (const l of it.log) {
      if (!empty(l.kg) && num(l.kg, 0, 600) == null) return { error: it.name + ' : charge à vérifier (0 à 600 kg).' };
      if (!empty(l.reps) && num(l.reps, 0, 999) == null) return { error: it.name + ' : ' + (it.unit === 's' ? 'secondes' : 'répétitions') + ' à vérifier.' };
    }
    const items = d.items.map((it) => Object.assign({}, it, { log: it.log.filter((l) => !empty(l.reps) && num(l.reps, 0, 999) > 0).map((l) => ({ kg: num(l.kg, 0, 600), reps: num(l.reps, 0, 999), done: l.done !== false })) })).filter((it) => it.log.length);
    if (!items.length) return { error: 'Note au moins une série avec ses répétitions.' };
    let startedAt, endedAt;
    if (old && d.date === old.date && d.time === was.time && minutes === was.minutes) { startedAt = old.startedAt; endedAt = old.endedAt; }
    else {
      const a = new Date(d.date + 'T' + d.time + ':00');
      startedAt = a.toISOString(); endedAt = minutes ? new Date(a.getTime() + minutes * 60000).toISOString() : null;
    }
    const base = old || { id: 's_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), dayId: d.dayId, mine: d.mine, note: '' };
    const s = this.normalize(Object.assign({}, base, { date: d.date, startedAt, endedAt, dayName: String(d.dayName || '').trim() || 'Séance', items }));
    if (!s) return { error: 'Séance impossible à enregistrer.' };
    if (old) p.sessions[p.sessions.indexOf(old)] = s; else p.sessions.push(s);
    this.sort(p);
    K.db.save();
    return { s };
  },
  sort(p) { p.sessions.sort((a, b) => (a.date + a.startedAt).localeCompare(b.date + b.startedAt)); },
  /* Remet une séance supprimée (bouton « Annuler »). */
  putBack(p, s) {
    if (!s || p.sessions.some((x) => x.id === s.id)) return false;
    p.sessions.push(s); this.sort(p); K.db.save();
    return true;
  },

  /* Remet une séance en forme (chargement, import d'un fichier). */
  normalize(raw, active) {
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.items)) return null;
    const items = raw.items.filter((it) => it && typeof it.exId === 'string').slice(0, 30).map((it) => ({
      exId: str(it.exId, 80),
      name: str(it.name, 80) || 'Exercice',
      k: str(it.k, 20),
      role: str(it.role, 10),
      unit: it.unit === 's' ? 's' : 'reps',
      sets: num(it.sets, 1, 20) || 3,
      min: num(it.min, 1, 600) || 8,
      max: num(it.max, 1, 600) || 12,
      rest: num(it.rest, 0, 900) || 90,
      rir: str(it.rir, 10),
      up: !!it.up,
      ss: /^[A-H]$/.test(it.ss || '') ? it.ss : undefined,
      ssPos: it.ssPos === 1 || it.ssPos === 2 ? it.ssPos : undefined,
      // v0.15.2 : série d'essai, charge de départ, plafond atteint, série retirée la veille d'un sport.
      trial: it.trial ? true : undefined,
      start: it.start ? str(it.start, 60) : undefined,
      capped: it.capped ? true : undefined,
      cut: it.cut && it.cut.set ? { set: { kg: num(it.cut.set.kg, 0, 600), reps: num(it.cut.set.reps, 0, 999), done: false }, rir: str(it.cut.rir, 10), up: !!it.cut.up } : undefined,
      log: (Array.isArray(it.log) ? it.log : []).slice(0, 20).map((l) => ({
        kg: num(l && l.kg, 0, 600),
        reps: num(l && l.reps, 0, 999),
        done: !!(l && l.done)
      }))
    }));
    if (!active && !items.length) return null;
    const date = isDate(raw.date) ? raw.date : K.ui.today();
    return {
      id: typeof raw.id === 'string' && /^[\w-]{1,40}$/.test(raw.id) ? raw.id : 's_' + Math.random().toString(36).slice(2, 10),
      date,
      startedAt: typeof raw.startedAt === 'string' && !isNaN(Date.parse(raw.startedAt)) ? raw.startedAt : date + 'T12:00:00.000Z',
      endedAt: typeof raw.endedAt === 'string' && !isNaN(Date.parse(raw.endedAt)) ? raw.endedAt : null,
      dayId: str(raw.dayId, 20),
      dayName: str(raw.dayName, 60) || 'Séance',
      mine: raw.mine && /^[\w-]{1,20}$/.test(raw.mine) ? raw.mine : undefined, // v0.27 : faite depuis « Mes séances »
      byCoach: raw.byCoach ? true : undefined,
      with: raw.with ? str(raw.with, 40) : undefined,
      note: str(raw.note, 500),
      deload: !!raw.deload,
      adapted: raw.adapted === 'moderate' || raw.adapted === 'easy' ? raw.adapted : undefined,
      safety: raw.safety === true || undefined, // v0.25 : règles d'âge / de niveau appliquées
      phase: /^[VID]$/.test(raw.phase || '') ? raw.phase : undefined,
      fit: raw.fit && isFinite(raw.fit.minutes) ? { minutes: num(raw.fit.minutes, 10, 200), before: num(raw.fit.before, 0, 600), after: num(raw.fit.after, 0, 600), removed: (Array.isArray(raw.fit.removed) ? raw.fit.removed : []).slice(0, 10).map((x) => str(x, 80)),
        removedIds: (Array.isArray(raw.fit.removedIds) ? raw.fit.removedIds : []).filter((x) => typeof x === 'string').slice(0, 10).map((x) => str(x, 80)) } : undefined,
      // v0.15.1 : note de fin, exercices prévus non faits, durée prévue.
      rating: ['facile', 'correct', 'dur'].includes(raw.rating) ? raw.rating : undefined,
      skipped: Array.isArray(raw.skipped) ? raw.skipped.filter((x) => typeof x === 'string').slice(0, 30).map((x) => str(x, 80)) : undefined,
      planned: num(raw.planned, 5, 300) || undefined,
      sportLight: raw.sportLight ? true : undefined,
      cardio: raw.cardio && typeof raw.cardio === 'object' ? { min: num(raw.cardio.min, 5, 60) || 10, done: !!raw.cardio.done } : undefined,
      plannedIds: active && Array.isArray(raw.plannedIds) ? raw.plannedIds.filter((x) => typeof x === 'string').slice(0, 30).map((x) => str(x, 80)) : undefined,
      items
    };
  }
};
})();
