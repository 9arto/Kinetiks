/* ============================================================================
   Kinetiks — APPARENCE : Auto (suit le téléphone) · Sombre · Clair
   Chargé dans <head> juste après style.css (pas de flash au démarrage).
   Les couleurs restent dans style.css (@media prefers-color-scheme) : ici on
   active ou désactive ces blocs selon le choix, sans dupliquer de CSS.
   ============================================================================ */
window.K = window.K || {};
(() => {
  const KEY = 'kinetiks_theme';
  let blocks = null; // [{ rule, light, orig }]
  const find = () => {
    if (blocks) return blocks;
    blocks = [];
    for (const sh of Array.from(document.styleSheets)) {
      let rules; try { rules = sh.cssRules; } catch (e) { continue; }
      for (const r of Array.from(rules || [])) {
        const t = r.media && r.media.mediaText;
        if (t && /prefers-color-scheme/.test(t)) blocks.push({ rule: r, light: /light/.test(t), orig: t });
      }
    }
    return blocks;
  };
  K.theme = {
    LABELS: { auto: 'Auto', dark: 'Sombre', light: 'Clair' },
    get() { let v = null; try { v = localStorage.getItem(KEY); } catch (e) {} return v === 'dark' || v === 'light' ? v : 'auto'; },
    set(mode) {
      try { if (mode === 'auto') localStorage.removeItem(KEY); else localStorage.setItem(KEY, mode); } catch (e) {}
      this.apply();
    },
    apply() {
      const mode = this.get();
      find().forEach((b) => { b.rule.media.mediaText = mode === 'auto' ? b.orig : ((mode === 'light') === b.light ? 'all' : 'not all'); });
      document.querySelectorAll('meta[name="theme-color"]').forEach((m) => {
        if (!m.dataset.media) m.dataset.media = m.getAttribute('media') || '';
        const light = /light/.test(m.dataset.media);
        m.setAttribute('media', mode === 'auto' ? m.dataset.media : ((mode === 'light') === light ? 'all' : 'not all'));
      });
      const cs = document.querySelector('meta[name="color-scheme"]');
      if (cs) cs.setAttribute('content', mode === 'auto' ? 'dark light' : mode);
      document.documentElement.dataset.theme = mode;
    }
  };
  K.theme.apply();
})();
