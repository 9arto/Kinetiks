/* ============================================================================
   Kinetiks — MENSURATIONS ET PHOTOS DE PROGRESSION
   - Mensurations : dans le profil (p.measures), incluses dans les sauvegardes.
   - Photos : stockées DANS LE TÉLÉPHONE (IndexedDB), réduites à 1280 px.
     Jamais envoyées nulle part, ni dans l'export, ni au Club, ni au coach IA.
     v0.37 : à la demande, un fichier .zip à part (K.photoZip), enregistré sur le téléphone.
   Plus fiable qu'un « body scan » : même lumière, même pose, même heure,
   comparées à 4-8 semaines d'écart.
   ============================================================================ */
window.K = window.K || {};

K.photos = {
  DB: 'kinetiks_photos', STORE: 'photos',
  POSES: { face: 'Face', profil: 'Profil', dos: 'Dos' },
  _db: null,
  _urls: [],

  open() {
    if (this._db) return Promise.resolve(this._db);
    return new Promise((res, rej) => {
      if (!window.indexedDB) { rej(new Error('Ce navigateur ne permet pas de garder des photos.')); return; }
      const r = indexedDB.open(this.DB, 1);
      r.onupgradeneeded = () => {
        const s = r.result.createObjectStore(this.STORE, { keyPath: 'id' });
        s.createIndex('profile', 'profileId');
      };
      r.onsuccess = () => { this._db = r.result; res(this._db); };
      r.onerror = () => rej(new Error('Stockage des photos indisponible (navigation privée ?).'));
    });
  },
  async _tx(mode, fn) {
    const db = await this.open();
    return new Promise((res, rej) => {
      const t = db.transaction(this.STORE, mode);
      const out = fn(t.objectStore(this.STORE));
      t.oncomplete = () => res(out && out.result !== undefined ? out.result : undefined);
      t.onerror = () => rej(t.error || new Error('Erreur photos.'));
    });
  },
  list(profileId) {
    return this._tx('readonly', (s) => s.index('profile').getAll(profileId))
      .then((l) => (l || []).sort((a, b) => (a.date + a.id).localeCompare(b.date + b.id)));
  },
  remove(id) { return this._tx('readwrite', (s) => s.delete(id)); },
  put(ph) { return this._tx('readwrite', (s) => s.put(ph)); },
  get(id) { return this._tx('readonly', (s) => s.get(id)); },
  async removeProfile(profileId) {
    const l = await this.list(profileId).catch(() => []);
    for (const ph of l) await this.remove(ph.id);
  },

  /* Réduit l'image (photo d'iPhone de 3-5 Mo → ~200 Ko). */
  async shrink(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Image illisible.')); i.src = url; });
      const scale = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * scale);
      c.height = Math.round(img.naturalHeight * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      return await new Promise((res) => c.toBlob((b) => res(b), 'image/jpeg', 0.82));
    } finally { URL.revokeObjectURL(url); }
  },
  async add(profileId, file, pose, date) {
    const blob = await this.shrink(file);
    if (!blob) throw new Error('Impossible de traiter cette photo.');
    const ph = { id: 'ph_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), profileId, pose, date, blob };
    await this.put(ph);
    return ph;
  },
  url(blob) { const u = URL.createObjectURL(blob); this._urls.push(u); return u; },
  freeUrls() { this._urls.forEach((u) => URL.revokeObjectURL(u)); this._urls = []; }
};

K.body = {
  _metric: 'waist',

  /* % de gras estimé, méthode de l'US Navy (Hodgdon & Beckett 1984), en cm.
     Homme : taille (au nombril) + cou. Femme : taille (au plus fin) + hanches + cou.
     Erreur typique ±3-4 points vs DEXA ; la TENDANCE est plus fiable que la valeur. */
  navyBf(sex, height, m) {
    if (!m || !m.waist || !m.neck || !height) return null;
    const lg = Math.log10;
    let v;
    if (sex === 'F') {
      if (!m.hips || m.waist + m.hips - m.neck <= 0) return null;
      v = 495 / (1.29579 - 0.35004 * lg(m.waist + m.hips - m.neck) + 0.22100 * lg(height)) - 450;
    } else {
      if (m.waist - m.neck <= 0) return null;
      v = 495 / (1.0324 - 0.19077 * lg(m.waist - m.neck) + 0.15456 * lg(height)) - 450;
    }
    return isFinite(v) && v >= 3 && v <= 60 ? Math.round(v * 10) / 10 : null;
  },
  /* Série datée des % estimés (mesures complètes uniquement). */
  bfSeries(p) {
    return p.measures.map((m) => ({ date: m.date, v: this.navyBf(p.sex, p.height, m) })).filter((x) => x.v != null);
  },
  useBf(v) {
    const p = K.profiles.active();
    K.profiles.update(p.id, { bf: Math.round(v * 2) / 2 });
    K.ui.toast('% de gras du profil mis à jour : ' + K.ui.fmtNum(Math.round(v * 2) / 2) + ' %.');
    K.app.render();
  },
  bfBlock(p) {
    const ui = K.ui;
    const ser = this.bfSeries(p);
    const need = p.sex === 'F' ? 'tour de taille (au plus fin), hanches et cou' : 'tour de taille (au nombril) et cou';
    if (!ser.length) return '<div class="rationale-box" style="margin-top:10px;"><strong>% de gras estimé :</strong> mesure ton ' + need + ' pour l\'obtenir (méthode US Navy).</div>';
    const last = ser[ser.length - 1];
    const d = ser.length > 1 ? Math.round((last.v - ser[0].v) * 10) / 10 : 0;
    const same = p.bf != null && Math.abs(p.bf - last.v) < 0.5;
    return '<div class="rationale-box" style="margin-top:10px;"><strong>% de gras estimé : ' + ui.fmtNum(last.v, 1) + ' %</strong>'
      + (d ? ' <span class="note" style="margin:0;">(' + (d > 0 ? '+' : '') + ui.fmtNum(d, 1) + ' depuis le ' + ui.fmtDate(ser[0].date) + ')</span>' : '')
      + '<br><span class="note" style="margin:0;">Méthode US Navy, à ±3-4 points près. Fiable pour suivre la tendance, pas comme valeur exacte.</span>'
      + (same ? '' : '<br><button type="button" class="btn-secondary" style="margin-top:8px;" onclick="K.body.useBf(' + last.v + ')">Utiliser dans mon profil</button>')
      + '</div>';
  },

  /* Carte « Mensurations » de l'onglet Stats. */
  measuresCard(p) {
    const ui = K.ui;
    const esc = ui.esc;
    const list = p.measures;
    const last = list[list.length - 1] || {};
    const first = list[0] || {};
    const rows = K.MEASURES_KEYS.filter((k) => last[k] != null).map((k) => {
      const firstV = list.find((m) => m[k] != null)[k];
      const d = Math.round((last[k] - firstV) * 10) / 10;
      return '<div class="list-row"><span>' + esc(K.MEASURES[k]) + '</span><span class="mono"><b>' + ui.fmtNum(last[k]) + ' cm</b>'
        + (d ? ' <span class="note" style="margin:0;">(' + (d > 0 ? '+' : '') + ui.fmtNum(d) + ')</span>' : '') + '</span></div>';
    }).join('');
    const avail = K.MEASURES_KEYS.filter((k) => list.filter((m) => m[k] != null).length >= 2);
    const bfSer = this.bfSeries(p);
    if (bfSer.length >= 2) avail.unshift('bf');
    const metric = avail.includes(this._metric) ? this._metric : avail[0];
    const label = (k) => (k === 'bf' ? '% de gras estimé' : K.MEASURES[k]);
    const pts = metric === 'bf'
      ? bfSer.map((x) => ({ label: ui.fmtDate(x.date).slice(0, 5), v: x.v, tip: ui.fmtDate(x.date) + ' : ' + ui.fmtNum(x.v, 1) + ' %' }))
      : list.filter((m) => m[metric] != null).map((m) => ({ label: ui.fmtDate(m.date).slice(0, 5), v: m[metric], tip: ui.fmtDate(m.date) + ' : ' + ui.fmtNum(m[metric]) + ' cm' }));
    const chart = metric
      ? '<select style="margin:10px 0;" onchange="K.body.pick(this.value)">' + avail.map((k) => '<option value="' + k + '"' + (k === metric ? ' selected' : '') + '>' + esc(label(k)) + '</option>').join('') + '</select>'
        + K.charts.line(pts, { fmt: (v) => ui.fmtNum(v, 1) })
      : '';
    return '<div class="card"><div class="card-header" style="margin-bottom:6px;"><div class="label-xs" style="margin:0;">Mensurations</div>'
      + '<button type="button" class="btn-secondary" onclick="K.body.openForm()">' + K.icon('plus') + 'Mesurer</button></div>'
      + (rows ? rows + (first.date ? '<p class="note">Écart depuis la première mesure (' + ui.fmtDate(first.date) + ').</p>' : '') : '<p class="note">Aucune mesure. Le tour de taille est le repère le plus utile : s\'il baisse pendant que les charges montent, tu perds du gras sans perdre de muscle.</p>')
      + this.bfBlock(p) + chart + '</div>';
  },

  pick(k) { this._metric = k; K.app.render(); },

  openForm() {
    const p = K.profiles.active();
    const last = p.measures[p.measures.length - 1] || {};
    const fields = K.MEASURES_KEYS.map((k) => '<div><label class="label-xs">' + K.ui.esc(K.MEASURES[k]) + '</label>'
      + '<input id="ms_' + k + '" type="text" inputmode="decimal" autocomplete="off" placeholder="' + (last[k] != null ? K.ui.fmtNum(last[k]) : 'cm') + '"></div>').join('');
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">Nouvelles mensurations</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + '<div class="form-row"><label class="label-xs">Date</label><input id="ms_date" type="date" value="' + K.ui.today() + '" max="' + K.ui.today() + '"></div>'
      + '<div class="grid-2 form-row">' + fields + '</div>'
      + '<button type="button" class="btn-primary" style="width:100%;" onclick="K.body.saveForm()">Enregistrer</button>'
      + '<details class="why"><summary>Comment bien mesurer</summary><p>Mètre ruban souple, le matin à jeun, sans serrer. Taille : au niveau du nombril, ventre relâché. Bras : contracté, au plus gros. Cuisse : à mi-hauteur. Toujours au même endroit, toujours le même côté. Remplis seulement ce que tu veux suivre.</p></details>');
  },

  saveForm() {
    const p = K.profiles.active();
    const date = document.getElementById('ms_date').value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > K.ui.today()) { K.ui.toast('Date invalide.'); return; }
    const m = { date };
    let bad = false;
    K.MEASURES_KEYS.forEach((k) => {
      const v = document.getElementById('ms_' + k).value.trim();
      if (!v) return;
      const n = K.profiles._num(v);
      if (!isFinite(n) || n < 10 || n > 250) { bad = true; document.getElementById('ms_' + k).classList.add('field-error'); }
      else m[k] = Math.round(n * 10) / 10;
    });
    if (bad) { K.ui.toast('Valeurs en cm, entre 10 et 250.'); return; }
    if (Object.keys(m).length === 1) { K.ui.toast('Remplis au moins une mesure.'); return; }
    // Même date : on complète la mesure existante.
    const ex = p.measures.find((x) => x.date === date);
    if (ex) Object.assign(ex, m); else p.measures.push(m);
    p.measures.sort((a, b) => a.date.localeCompare(b.date));
    K.db.save();
    K.ui.closeSheet();
    K.ui.toast('Mensurations enregistrées.');
    K.app.render();
  },

  /* ---------- Photos ---------- */
  photosCard() {
    return '<div class="card"><div class="card-header" style="margin-bottom:6px;"><div class="label-xs" style="margin:0;">Photos de progression</div>'
      + '<label class="btn-secondary" style="cursor:pointer;">Ajouter<input type="file" accept="image/*" style="display:none;" onchange="K.body.addPhoto(event)"></label></div>'
      + '<div id="photoGrid" class="photo-grid"><p class="note">Chargement…</p></div>'
      + '<div class="btn-row" style="margin-top:10px;"><button type="button" id="phOut" class="btn-secondary" style="display:none;" onclick="K.body.exportPhotos()">' + K.icon('download') + 'Enregistrer une copie</button>'
      +   '<label class="btn-secondary" style="cursor:pointer;">' + K.icon('upload') + 'Remettre une copie<input type="file" accept=".zip,application/zip" style="display:none;" onchange="K.body.importPhotos(event)"></label></div>'
      + '<p class="note">Les photos restent dans ce téléphone : jamais en ligne, ni au Club, ni dans la sauvegarde. « Enregistrer une copie » crée un fichier à part, à garder où tu veux : c\'est le seul moyen de les retrouver si tu changes de téléphone. Conseil : même endroit, même lumière, toutes les 4 semaines.</p></div>';
  },

  /* Appelé après l'affichage de l'onglet Stats. */
  async mountPhotos(p) {
    const grid = document.getElementById('photoGrid');
    if (!grid) return;
    K.photos.freeUrls();
    let list = [];
    try { list = await K.photos.list(p.id); } catch (e) { grid.innerHTML = '<p class="note">' + K.ui.esc(e.message) + '</p>'; return; }
    if (!document.getElementById('photoGrid')) return;
    this._list = list;
    const out = document.getElementById('phOut'); if (out) out.style.display = list.length ? '' : 'none';
    if (!list.length) { grid.innerHTML = '<p class="note">Aucune photo pour l\'instant.</p>'; return; }
    const html = list.slice().reverse().map((ph) => '<button type="button" class="photo-thumb" onclick="K.body.viewPhoto(\'' + ph.id + '\')">'
      + '<img alt="" src="' + K.photos.url(ph.blob) + '"><span>' + K.ui.fmtDate(ph.date).slice(0, 5) + ' · ' + K.ui.esc(K.photos.POSES[ph.pose] || '') + '</span></button>').join('');
    grid.innerHTML = html + (list.length >= 2 ? '<button type="button" class="btn-ghost photo-compare" onclick="K.body.compare()">Comparer avant / après</button>' : '');
  },

  addPhoto(event) {
    const file = event.target.files && event.target.files[0];
    event.target.value = '';
    if (!file) return;
    if (!/^image\//.test(file.type)) { K.ui.toast('Ce fichier n\'est pas une image.'); return; }
    this._pending = file;
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">Nouvelle photo</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + '<div class="form-row"><label class="label-xs">Pose</label><div class="segmented seg-3" id="phPose">'
      + Object.keys(K.photos.POSES).map((k, i) => '<button type="button" data-pose="' + k + '" class="' + (i === 0 ? 'active' : '') + '" onclick="K.body.pose(this)">' + K.photos.POSES[k] + '</button>').join('')
      + '</div></div>'
      + '<div class="form-row"><label class="label-xs">Date</label><input id="phDate" type="date" value="' + K.ui.today() + '" max="' + K.ui.today() + '"></div>'
      + '<button type="button" id="phSave" class="btn-primary" style="width:100%;" onclick="K.body.savePhoto()">Enregistrer la photo</button>');
  },
  pose(btn) { btn.parentNode.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b === btn)); },

  async savePhoto() {
    const p = K.profiles.active();
    const pose = (document.querySelector('#phPose .active') || {}).dataset.pose || 'face';
    const date = document.getElementById('phDate').value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { K.ui.toast('Date invalide.'); return; }
    const btn = document.getElementById('phSave');
    btn.disabled = true; btn.textContent = 'Enregistrement…';
    try {
      await K.photos.add(p.id, this._pending, pose, date);
      this._pending = null;
      K.ui.closeSheet();
      K.ui.toast('Photo enregistrée sur ce téléphone.');
      K.app.render();
    } catch (e) {
      K.ui.toast(e.message || 'Photo non enregistrée.', 4000);
      btn.disabled = false; btn.textContent = 'Enregistrer la photo';
    }
  },

  viewPhoto(id) {
    const ph = (this._list || []).find((x) => x.id === id);
    if (!ph) return;
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">' + K.ui.fmtDate(ph.date) + ' · ' + K.ui.esc(K.photos.POSES[ph.pose] || '') + '</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + '<img class="photo-full" alt="" src="' + K.photos.url(ph.blob) + '">'
      + '<button type="button" class="btn-danger" style="width:100%;margin-top:10px;" onclick="K.body.delPhoto(\'' + ph.id + '\')">Supprimer cette photo</button>');
  },

  async delPhoto(id) {
    const ph = (this._list || []).find((x) => x.id === id);
    if (!ph || !window.confirm('Supprimer cette photo ?')) return;
    try { await K.photos.remove(id); } catch (e) { K.ui.toast('Photo non supprimée : réessaie.', 4000); return; }
    K.ui.closeSheet();
    K.app.render();
    K.ui.undo('Photo supprimée.', () => { K.photos.put(ph).then(() => K.app.render()).catch(() => K.ui.toast('Impossible de remettre la photo.', 4000)); });
  },

  async exportPhotos() {
    const p = K.profiles.active();
    try {
      const list = await K.photos.list(p.id);
      if (!list.length) { K.ui.toast('Aucune photo à enregistrer.'); return; }
      K.ui.toast('Préparation…');
      const blob = await K.photoZip.make(list);
      const url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = 'kinetiks-photos-' + K.ui.today() + '.zip';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      K.ui.toast(list.length + (list.length > 1 ? ' photos' : ' photo') + ' dans le fichier. Vérifie qu\'il est bien dans Fichiers.', 5000);
    } catch (e) { K.ui.toast('Copie impossible : ' + (e.message || 'erreur') + '.', 4000); }
  },
  async importPhotos(event) {
    const file = event.target.files && event.target.files[0];
    event.target.value = '';
    if (!file) return;
    const p = K.profiles.active();
    try {
      const found = await K.photoZip.read(file);
      if (!found.length) { K.ui.toast('Aucune photo Kinetiks dans ce fichier.', 4000); return; }
      if (!window.confirm('Ajouter ' + found.length + (found.length > 1 ? ' photos' : ' photo') + ' au profil « ' + p.name + ' » ? Celles déjà présentes ne sont pas doublées, rien n\'est remplacé.')) return;
      const n = await K.photoZip.restore(p.id, found);
      K.app.render();
      K.ui.toast(n ? n + (n > 1 ? ' photos ajoutées.' : ' photo ajoutée.') : 'Tout était déjà là.', 4000);
    } catch (e) { K.app.render(); K.ui.toast(e.message || 'Fichier illisible.', 4000); }
  },

  /* Première et dernière photo de la même pose, côte à côte. */
  compare(pose) {
    const list = this._list || [];
    const poses = Object.keys(K.photos.POSES).filter((k) => list.filter((x) => x.pose === k).length >= 2);
    if (!poses.length) { K.ui.toast('Il faut 2 photos de la même pose.'); return; }
    const ps = poses.includes(pose) ? pose : poses[0];
    const same = list.filter((x) => x.pose === ps);
    const a = same[0], b = same[same.length - 1];
    const days = Math.round((new Date(b.date) - new Date(a.date)) / 86400000);
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">Avant / après</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + (poses.length > 1 ? '<div class="segmented seg-3" style="margin-bottom:10px;">' + poses.map((k) => '<button type="button" class="' + (k === ps ? 'active' : '') + '" onclick="K.body.compare(\'' + k + '\')">' + K.photos.POSES[k] + '</button>').join('') + '</div>' : '')
      + '<div class="grid-2"><div><img class="photo-full" alt="" src="' + K.photos.url(a.blob) + '"><div class="note" style="text-align:center;">' + K.ui.fmtDate(a.date) + '</div></div>'
      + '<div><img class="photo-full" alt="" src="' + K.photos.url(b.blob) + '"><div class="note" style="text-align:center;">' + K.ui.fmtDate(b.date) + '</div></div></div>'
      + '<p class="note" style="text-align:center;">' + days + ' jours d\'écart</p>');
  }
};
