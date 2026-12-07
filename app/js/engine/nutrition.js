/* ============================================================================
   Kinetiks — MOTEUR NUTRITION (estimation, pas une prescription médicale)
   Tout part du profil : sexe, âge, taille, poids, % de gras (profil, mesures
   US Navy ou appli Santé), fréquence d'entraînement, pas quotidiens (Santé),
   objectif nutrition (p.nutri) et tendance réelle du poids.

   Sources :
   - Métabolisme de base : Katch-McArdle (370 + 21,6 × masse maigre) si le
     % de gras est connu, sinon Mifflin-St Jeor (1990), ±10 % (Frankenfield 2005).
   - Activité : pas/jour (Tudor-Locke 2004) ou fréquence d'entraînement.
   - 1 kg de graisse ≈ 7 700 kcal (approximation classique ; la perte réelle
     ralentit avec le temps, d'où l'ajustement sur la balance).
   - Protéines : 1,6 g/kg suffit en moyenne (méta-analyse Morton 2018),
     2,0-2,2 g/kg en déficit pour garder le muscle (Helms 2014).
   - Lipides ≥ 0,8 g/kg et ≥ 25 % des calories (hormones).
   - Fibres : 14 g/1000 kcal (IOM) et ≥ 25-30 g (ANSES). Sucres libres
     < 10 % des calories, sel < 5 g (OMS). Eau ≈ 35 ml/kg.
   ============================================================================ */
window.K = window.K || {};

(() => {

const ACTIVITY = { 2: 1.375, 3: 1.45, 4: 1.55, 5: 1.6, 6: 1.7 };
const GOALS = {
  perte: { label: 'Perdre du gras', prot: 2.0, rate: 0.5 },
  recompo: { label: 'Recomposition (gras ↓, muscle ↑)', prot: 2.2, rate: 0 },
  maintien: { label: 'Maintenir mon poids', prot: 1.6, rate: 0 },
  prise: { label: 'Prendre du muscle', prot: 1.8, rate: 0.25 }
};
const AUTO = { hypertrophie: 'prise', powerbuilding: 'prise', heavyduty: 'prise', force: 'maintien', perte_gras: 'perte', calisthenie: 'recompo', athletique: 'maintien', longevite: 'maintien' };
const DIETS = { omni: 'Je mange de tout', pesco: 'Pesco-végétarien (poisson oui, viande non)', vege: 'Végétarien', vegan: 'Végétalien (vegan)' };
const AVOID = { lactose: 'Lactose', gluten: 'Gluten', arachide: 'Arachide', fruits_coque: 'Fruits à coque', oeuf: 'Œuf', poisson: 'Poisson / fruits de mer', porc: 'Porc', soja: 'Soja' };
const MEALS = {
  3: [['Petit-déjeuner', 0.30], ['Déjeuner', 0.40], ['Dîner', 0.30]],
  4: [['Petit-déjeuner', 0.25], ['Déjeuner', 0.35], ['Collation', 0.15], ['Dîner', 0.25]],
  5: [['Petit-déjeuner', 0.20], ['Collation matin', 0.10], ['Déjeuner', 0.30], ['Collation', 0.15], ['Dîner', 0.25]]
};
const KCAL_PER_KG = 7700;
const r10 = (v) => Math.round(v / 10) * 10;
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const addDays = (iso, n) => { const [y, m, d] = iso.split('-').map(Number); const t = new Date(y, m - 1, d + n); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); };
const dayNum = (iso) => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5; };
const today = () => (K.ui && K.ui.today ? K.ui.today() : new Date().toISOString().slice(0, 10));

K.nutrition = {
  GOALS, DIETS, AVOID, MEALS, addDays,

  /* Réglages nutrition du profil, nettoyés. */
  normalize(raw) {
    const r = raw && typeof raw === 'object' ? raw : {};
    const num = (v, a, b) => { const n = Number(String(v == null ? '' : v).replace(',', '.')); return v !== '' && v != null && isFinite(n) && n >= a && n <= b ? n : null; };
    return {
      set: !!r.set,
      goal: r.goal === 'auto' || GOALS[r.goal] ? r.goal : 'auto',
      rate: num(r.rate, 0, 1.2),
      targetWeight: num(r.targetWeight, 35, 250),
      meals: [3, 4, 5].includes(Number(r.meals)) ? Number(r.meals) : 4,
      diet: DIETS[r.diet] ? r.diet : 'omni',
      avoid: Array.isArray(r.avoid) ? r.avoid.filter((a) => AVOID[a]).slice(0, 8) : [],
      adjust: num(r.adjust, -600, 600) || 0,
      adjustAt: ISO.test(r.adjustAt || '') ? r.adjustAt : null
    };
  },
  settings(p) {
    const n = this.normalize(p.nutri);
    n.goalKey = n.goal === 'auto' ? (AUTO[p.style] || 'maintien') : n.goal;
    if (n.rate == null) n.rate = GOALS[n.goalKey].rate;
    if (n.goalKey === 'maintien' || n.goalKey === 'recompo') n.rate = 0;
    return n;
  },

  /* % de gras le plus fiable disponible : saisi au profil, sinon mesure US Navy, sinon Santé (< 90 jours). */
  bodyFat(p) {
    if (p.bf != null) return { v: p.bf, src: 'profil' };
    if (K.body && p.measures && p.measures.length) {
      const s = K.body.bfSeries(p);
      if (s.length) return { v: s[s.length - 1].v, src: 'mensurations' };
    }
    const h = K.health && K.health.latest(p, 'bf', 90);
    if (h) return { v: h.v, src: 'Santé' };
    return null;
  },

  /* Niveau d'activité : pas/jour de l'appli Santé (14 derniers jours) si dispo, sinon fréquence. */
  activity(p) {
    const steps = K.health && K.health.avg(p, 'steps', 14, 7);
    if (steps != null) {
      const base = steps < 5000 ? 1.3 : steps < 7500 ? 1.4 : steps < 10000 ? 1.5 : steps < 12500 ? 1.6 : 1.7;
      return { pal: Math.round((base + p.freq * 0.025) * 1000) / 1000, src: Math.round(steps / 100) * 100 + ' pas/jour (Santé) + ' + p.freq + ' séances' };
    }
    return { pal: ACTIVITY[p.freq] || 1.5, src: p.freq + ' séances/semaine (pas/jour inconnus)' };
  },

  /* Jours d'entraînement du programme : 0 = lundi. */
  isTraining(p, date) {
    if (!p.program || !Array.isArray(p.program.days)) return false;
    const [y, m, d] = date.split('-').map(Number);
    const wd = (new Date(y, m - 1, d).getDay() + 6) % 7;
    return p.program.days.some((x) => x.weekday === wd && x.exercises && x.exercises.length);
  },

  /* Repères du jour. date facultative (jour d'entraînement : +glucides, jours de repos compensés). */
  targets(p, date) {
    const n = this.settings(p);
    const g = GOALS[n.goalKey];
    const bf = this.bodyFat(p);
    const lbm = bf ? p.weight * (1 - bf.v / 100) : null;
    const bmr = lbm ? 370 + 21.6 * lbm : K.profiles.metrics(p).bmr;
    const act = this.activity(p);
    const tdee = bmr * act.pal;
    // Écart calorique visé.
    let delta = 0;
    const notes = [];
    if (n.goalKey === 'perte') {
      let rate = Math.min(n.rate, p.weight * 0.01);
      if (rate < n.rate) notes.push('Rythme limité à 1 % du poids par semaine pour garder le muscle.');
      delta = -rate * KCAL_PER_KG / 7;
      if (-delta > tdee * 0.25) { delta = -tdee * 0.25; notes.push('Déficit plafonné à 25 % de ta dépense.'); }
    } else if (n.goalKey === 'prise') {
      delta = n.rate * KCAL_PER_KG / 7;
      if (delta > tdee * 0.15) { delta = tdee * 0.15; notes.push('Surplus plafonné à 15 % : au-delà, c\'est surtout du gras.'); }
    } else if (n.goalKey === 'recompo') delta = -tdee * 0.05;
    const floor = p.sex === 'F' ? 1200 : 1500;
    let base = tdee + delta + n.adjust;
    if (base < floor) { base = floor; notes.push('Plancher de ' + floor + ' kcal : en dessous, consulte un professionnel.'); }
    // Jour d'entraînement : +150 kcal (glucides) ; jours de repos : compensation pour garder la même moyenne.
    const trainDays = p.program && p.program.days ? p.program.days.filter((d) => d.exercises && d.exercises.length).length : p.freq;
    const training = date ? this.isTraining(p, date) : null;
    let shift = 0;
    if (training === true) shift = 150;
    else if (training === false && trainDays < 7) shift = -150 * trainDays / (7 - trainDays);
    const kcal = r10(Math.max(floor, base + shift));
    // Protéines : sur le poids, ou sur un poids « corrigé » en cas de % de gras élevé.
    const refWeight = bf && bf.v > (p.sex === 'F' ? 32 : 25) ? lbm / (1 - (p.sex === 'F' ? 0.28 : 0.18)) : p.weight;
    const protein = Math.round(refWeight * g.prot);
    const fat = Math.round(Math.max(p.weight * 0.8, kcal * 0.25 / 9));
    const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
    return {
      kcal, protein, fat, carbs,
      fiber: Math.max(25, Math.round(kcal / 1000 * 14)),
      sugarMax: Math.round(kcal * 0.10 / 4),
      salt: 5,
      water: Math.round((p.weight * 35 + (training ? 500 : 0)) / 100) / 10,
      bmr: Math.round(bmr), bmrMethod: lbm ? 'Katch-McArdle (masse maigre ' + Math.round(lbm) + ' kg, gras ' + (Math.round(bf.v * 10) / 10) + ' % via ' + bf.src + ')' : 'Mifflin-St Jeor (âge, taille, poids, sexe)',
      pal: act.pal, palSrc: act.src, tdee: Math.round(tdee),
      delta: Math.round(delta), adjust: n.adjust, training,
      goalKey: n.goalKey, goal: g.label + (n.rate ? ' (' + String(n.rate).replace('.', ',') + ' kg/sem.)' : ''),
      rate: n.rate, meals: n.meals, notes
    };
  },

  /* Répartition par repas. */
  mealTargets(p, date) {
    const t = this.targets(p, date);
    return MEALS[t.meals].map(([name, share]) => ({ name, share, kcal: r10(t.kcal * share), prot: Math.round(t.protein * share) }));
  },

  /* Tendance du poids : pente en kg/semaine sur les 28 derniers jours (régression). */
  trend(p, days) {
    const from = addDays(today(), -(days || 28));
    const pts = (p.weightLog || []).filter((e) => e.date >= from);
    if (pts.length < 4) return null;
    const span = dayNum(pts[pts.length - 1].date) - dayNum(pts[0].date);
    if (span < 14) return null;
    const xs = pts.map((e) => dayNum(e.date)), ys = pts.map((e) => e.kg);
    const mx = xs.reduce((a, b) => a + b) / xs.length, my = ys.reduce((a, b) => a + b) / ys.length;
    let num = 0, den = 0;
    xs.forEach((x, i) => { num += (x - mx) * (ys[i] - my); den += (x - mx) * (x - mx); });
    return { perWeek: Math.round(num / den * 7 * 100) / 100, n: pts.length, span };
  },

  /* Ajustement conseillé d'après la balance (au plus une fois tous les 14 jours). */
  adaptive(p) {
    const n = this.settings(p);
    const tr = this.trend(p);
    if (!tr) return null;
    const expected = n.goalKey === 'perte' ? -n.rate : n.goalKey === 'prise' ? n.rate : 0;
    const gap = tr.perWeek - expected; // > 0 : le poids monte plus que prévu
    const tol = n.goalKey === 'prise' ? 0.15 : 0.2;
    const res = { trend: tr.perWeek, expected, ok: Math.abs(gap) <= tol, suggest: 0 };
    if (!res.ok) res.suggest = Math.max(-250, Math.min(250, -Math.round(gap * KCAL_PER_KG / 7 / 50) * 50));
    if (n.adjustAt && dayNum(today()) - dayNum(n.adjustAt) < 14) res.suggest = 0; // laisser le temps au dernier ajustement
    return res;
  },
  applyAdjust(p, kcal) {
    const n = this.normalize(p.nutri);
    n.adjust = Math.max(-600, Math.min(600, n.adjust + kcal));
    n.adjustAt = today();
    p.nutri = n;
  },

  /* Date estimée pour atteindre le poids visé. */
  eta(p) {
    const n = this.settings(p);
    if (!n.targetWeight) return null;
    const diff = n.targetWeight - p.weight;
    if (Math.abs(diff) < 0.3) return { reached: true };
    const tr = this.trend(p);
    let rate = tr && Math.sign(tr.perWeek) === Math.sign(diff) && Math.abs(tr.perWeek) >= 0.05 ? Math.abs(tr.perWeek) : n.rate;
    const src = rate === n.rate ? 'rythme prévu' : 'tendance réelle';
    if (!rate) return { wrongWay: true, diff };
    if ((diff < 0 && n.goalKey === 'prise') || (diff > 0 && n.goalKey === 'perte')) return { wrongWay: true, diff };
    const weeks = Math.abs(diff) / rate;
    return { weeks: Math.ceil(weeks), date: addDays(today(), Math.ceil(weeks * 7)), src, diff };
  },

  /* ---------- Journée type : aliments de base + quantités ---------- */
  /* Composition de chaque type de repas : pour chaque case, les aliments qui s'y prêtent
     (pas de pâtes au petit-déjeuner ni de flocons d'avoine au dîner). */
  _slots(name) {
    const BRK_C = [32140, 7110, 7007, 7352, 7130], MAIN_C = [9104, 9125, 9811, 9871, 4028, 4102, 9341, 9683, 20587, 20507];
    const BRK_P = (k) => (k[1] === 'D' && k[0] !== 12115) || k[0] === 22000 || k[0] === 28906;
    const MAIN_G = [17270, 13004, 15000, 15005];
    if (/Petit/.test(name)) return [BRK_P, (k) => BRK_C.includes(k[0]), (k) => k[1] === 'F'];
    if (/Collation/.test(name)) return [BRK_P, (k) => k[1] === 'F' || (k[1] === 'G' && !MAIN_G.slice(0, 2).includes(k[0])), (k) => BRK_C.includes(k[0])];
    return [(k) => k[1] === 'P', (k) => MAIN_C.includes(k[0]) && k[1] === 'C', (k) => k[1] === 'V', (k) => MAIN_G.includes(k[0])];
  },
  plan(p, date, seed) {
    const F = K.foods;
    const allowed = F.allowed(p);
    const meals = this.mealTargets(p, date);
    const s0 = (seed == null ? dayNum(date || today()) : seed);
    let pick = 0;
    const used = new Set();
    const ROLE_OF = (fn) => allowed.filter(fn).map((k) => k[1])[0];
    const choose = (fn) => {
      // Aliment adapté au repas et pas encore utilisé ; sinon même rôle ailleurs ; sinon on accepte une répétition.
      const role = ROLE_OF(fn) || null;
      let opts = allowed.filter((k) => fn(k) && !used.has(k[0]));
      if (!opts.length && role) opts = allowed.filter((k) => k[1] === role && !used.has(k[0]) && k[0] !== 32140);
      if (!opts.length) opts = allowed.filter(fn);
      if (!opts.length) return null;
      const k = opts[(s0 * 7 + (pick++) * 13) % opts.length];
      used.add(k[0]);
      return k;
    };
    const COUNT = /œuf|tranche|banane|pomme|orange|kiwi|pot|verre|steak|filet|pavé|escalope|demi-avocat/;
    const round = (k, g) => {
      if (COUNT.test(k[3])) return Math.max(1, Math.round(g / k[4])) * k[4];
      return Math.max(5, Math.round(g / 5) * 5);
    };
    return meals.map((m, mi) => {
      const items = [];
      const slots = this._slots(m.name);
      const picks = slots.map((fn) => choose(fn)).filter(Boolean);
      const per = (k) => F.product(k[0]).per;
      // 1) légumes, fruits, matières grasses : portion standard
      picks.filter((k) => 'VFG'.includes(k[1])).forEach((k) => items.push({ k, g: k[0] === 15000 || k[0] === 15005 ? 15 : k[4] }));
      const sum = (f) => items.reduce((a, it) => a + per(it.k)[f] * it.g / 100, 0);
      // 2) source de protéines : couvrir la part de protéines du repas
      const pk = picks.find((k) => 'PD'.includes(k[1]));
      if (pk) {
        const need = Math.max(0, m.prot - sum('prot'));
        const g = per(pk).prot > 0 ? need / per(pk).prot * 100 : pk[4];
        items.push({ k: pk, g: round(pk, Math.min(pk[4] * (pk[3] === 'œuf' ? 4 : 2), Math.max(pk[4] * 0.5, g))) });
      }
      // 3) féculent : compléter les calories
      const ck = picks.find((k) => k[1] === 'C');
      if (ck) {
        const g = (m.kcal - sum('kcal')) / per(ck).kcal * 100;
        if (g >= 40) items.push({ k: ck, g: round(ck, Math.min(ck[4] * (/morceau|tranche/.test(ck[3]) ? 3 : ck[3] === 'galette' ? 8 : 4), 450, g)) });

      }
      // Gros besoins (ou pas de féculent possible) : on complète avec la matière grasse ou le fruit (≤ 3 portions).
      ['G', 'F'].forEach((role) => {
        const it = items.find((x) => x.k[1] === role);
        const miss = m.kcal - sum('kcal');
        if (it && miss > m.kcal * 0.08) it.g = round(it.k, Math.min(it.k[4] * 3, it.g + miss / per(it.k).kcal * 100));
      });
      const tot = { kcal: 0, prot: 0, carb: 0, fat: 0 };
      const lines = items.map((it) => {
        const v = per(it.k);
        ['kcal', 'prot', 'carb', 'fat'].forEach((f) => { tot[f] += v[f] * it.g / 100; });
        return { code: it.k[0], name: it.k[5], g: it.g, text: F.portionText(it.k[0], it.g), kcal: Math.round(v.kcal * it.g / 100), prot: Math.round(v.prot * it.g / 100) };
      });
      Object.keys(tot).forEach((f) => { tot[f] = Math.round(tot[f]); });
      return { name: m.name, target: m, items: lines, total: tot };
    });
  },

  /* ---------- Conseils du jour à partir du journal ---------- */
  advice(p, date, list) {
    const t = this.targets(p, date);
    const s = K.food.totals(list);
    const out = [];
    if (!list.length) return { t, s, tips: [{ type: 'info', k: 'kcal', text: this.settings(p).set
      ? 'Rien de noté. Objectif du jour : ' + t.kcal + ' kcal dont ' + t.protein + ' g de protéines.'
      : 'Rien de noté. Règle ton objectif (perdre, maintenir, prendre) pour avoir tes repères du jour.' }], filler: null, heavy: [] };
    const remK = t.kcal - s.kcal, remP = t.protein - s.prot;
    const isToday = date === today();
    let filler = null;
    if (remK > 80) {
      out.push({ type: 'info', k: 'kcal', text: 'Il te reste ' + remK + ' kcal' + (remP > 0 ? ' et ' + remP + ' g de protéines' : '') + '.' });
      if (remP >= 15) filler = this.filler(p, remP, remK);
    } else if (s.kcal > t.kcal * 1.1) {
      out.push({ type: 'warn', k: 'kcal', text: 'Objectif dépassé de ' + (s.kcal - t.kcal) + ' kcal. Pas de panique : c\'est la moyenne de la semaine qui compte. ' + (t.goalKey === 'perte' ? 'Tu peux retirer ~' + r10((s.kcal - t.kcal) / 3) + ' kcal sur chacun des 3 prochains jours, sans descendre sous ' + (p.sex === 'F' ? 1200 : 1500) + ' kcal.' : 'Reprends simplement ton objectif demain.') });
    } else out.push({ type: 'ok', k: 'kcal', text: 'Calories dans la cible (' + s.kcal + ' / ' + t.kcal + ').' });
    if (remP > 0 && remK <= 80) out.push({ type: 'warn', k: 'prot', text: 'Protéines un peu courtes (' + s.prot + ' / ' + t.protein + ' g) : demain, ajoute une source de protéines au petit-déjeuner.' });
    else if (remP <= 0) out.push({ type: 'ok', k: 'prot', text: 'Protéines atteintes (' + s.prot + ' g).' });
    const known = list.filter((e) => e.fib != null);
    if (known.length >= list.length * 0.6) {
      if (s.fib < t.fiber * (isToday ? 0.5 : 0.8)) out.push({ type: 'warn', text: 'Fibres : ' + s.fib + ' / ' + t.fiber + ' g. Ajoute légumes, fruits entiers, légumineuses ou pain complet (satiété, transit).' });
      if (s.sug > t.sugarMax) out.push({ type: 'warn', text: 'Sucres : ' + s.sug + ' g (repère OMS < ' + t.sugarMax + ' g de sucres ajoutés ; les fruits entiers et le lait sont comptés ici, donc c\'est un repère large).' });
      if (s.salt > t.salt) out.push({ type: 'warn', text: 'Sel : ' + K.ui.fmtNum(s.salt, 1) + ' g (repère OMS < 5 g). Plats préparés, charcuterie, fromage et pain sont les gros contributeurs.' });
    }
    // Aliments qui pèsent le plus (si dépassement ou sucre/sel élevés).
    const heavy = s.kcal > t.kcal * 1.05 ? list.slice().sort((a, b) => b.kcal - a.kcal).filter((e) => e.kcal >= 150).slice(0, 3) : [];
    return { t, s, tips: out, filler, heavy };
  },

  /* Aliment autorisé qui comble au mieux les protéines manquantes sans dépasser les calories. */
  filler(p, remP, remK) {
    const F = K.foods;
    const best = F.allowed(p).filter((k) => 'PD'.includes(k[1])).map((k) => {
      const v = F.product(k[0]).per;
      let g = Math.min(remP / v.prot * 100, k[4] * 2);
      if (v.kcal * g / 100 > remK) g = remK / v.kcal * 100;
      g = Math.round(g / 5) * 5;
      return { k, g, prot: Math.round(v.prot * g / 100), kcal: Math.round(v.kcal * g / 100), ratio: v.prot / v.kcal };
    }).filter((x) => x.g >= 30).sort((a, b) => b.ratio - a.ratio).slice(0, 3);
    return best.map((x) => ({ code: x.k[0], name: x.k[5], g: x.g, text: F.portionText(x.k[0], x.g), prot: x.prot, kcal: x.kcal }));
  }
};
})();
