/* ============================================================================
   Kinetiks — ÉCRAN D'ACCUEIL (création de profil + mode démo)
   ============================================================================ */
window.K = window.K || {};

const OB_FIELDS = ['name', 'sex', 'age', 'height', 'weight', 'bf', 'level', 'freq', 'style', 'equip'];
const OB_DEFAULTS = { name: '', sex: 'M', age: '28', height: '178', weight: '80', bf: '', level: 'intermediaire', freq: '4', style: 'hypertrophie', equip: 'salle_complete' };
const obEl = (k) => document.getElementById('ob' + k.charAt(0).toUpperCase() + k.slice(1));

/* canCancel : vrai quand on ajoute un profil alors qu'il en existe déjà un. */
window.openOnboarding = (canCancel) => {
  OB_FIELDS.forEach((k) => { obEl(k).value = OB_DEFAULTS[k]; obEl(k).classList.remove('field-error'); });
  document.getElementById('obErrors').style.display = 'none';
  document.getElementById('obCancelWrap').style.display = canCancel ? 'block' : 'none';
  document.getElementById('onboarding').classList.add('open');
  document.getElementById('onboarding').scrollTop = 0;
};

window.closeOnboarding = (force) => {
  if (!force && !K.profiles.active()) return; // impossible de fermer sans aucun profil
  document.getElementById('onboarding').classList.remove('open');
};

window.completeOnboarding = () => {
  const form = {};
  OB_FIELDS.forEach((k) => { form[k] = obEl(k).value; });
  const res = K.profiles.validate(form);
  OB_FIELDS.forEach((k) => obEl(k).classList.toggle('field-error', res.errors.some((e) => e.field === k)));
  const box = document.getElementById('obErrors');
  if (!res.ok) {
    box.innerHTML = res.errors.map((e) => K.ui.esc(e.msg)).join('<br>');
    box.style.display = 'block';
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }
  const p = K.profiles.create(res.values);
  window.closeOnboarding(true);
  K.state.tab = 'programme';
  K.state.selectedDay = null;
  K.app.render();
  K.ui.toast('Profil créé. Bienvenue ' + p.name + ' !');
};

/* Mode démo : un profil d'exemple avec 8 semaines de pesées. */
window.startQuickDemo = () => {
  const existing = K.profiles.list().find((p) => p.isDemo);
  if (existing) {
    K.profiles.setActive(existing.id);
  } else {
    const log = [];
    const start = new Date();
    for (let w = 8; w >= 0; w--) {
      const d = new Date(start.getTime() - w * 7 * 86400000);
      const pad = (n) => String(n).padStart(2, '0');
      // perte douce et réaliste : ~0,3 kg/semaine avec de petites variations
      const kg = 82.4 - (8 - w) * 0.3 + (w % 3 === 0 ? 0.2 : -0.1);
      log.push({ date: d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()), kg: Math.round(kg * 10) / 10 });
    }
    K.profiles.create({
      name: 'Démo', sex: 'M', age: 28, height: 178, weight: log[log.length - 1].kg, bf: 18,
      level: 'intermediaire', freq: 4, style: 'powerbuilding', equip: 'salle_complete'
    }, { isDemo: true, weightLog: log });
    const demo = K.profiles.active();
    demo.program = K.program.generate(demo);
    K.sessions.demoHistory(demo, 6);
  }
  window.closeOnboarding(true);
  K.state.tab = 'programme';
  K.state.selectedDay = null;
  K.app.render();
  K.ui.toast('Mode démo : profil d\'exemple chargé.');
};
