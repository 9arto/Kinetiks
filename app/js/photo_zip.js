/* ============================================================================
   Kinetiks — COPIE DES PHOTOS (v0.37)
   Un .zip simple, sans compression (les JPEG le sont déjà), lisible partout :
   2026-12-25_face_<id>.jpg. Fabriqué et relu dans le téléphone, jamais envoyé.
   ============================================================================ */
window.K = window.K || {};

(() => {
const TABLE = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const NAME = /(?:^|\/)(\d{4}-\d{2}-\d{2})_(face|profil|dos)_([\w-]{1,80})\.jpg$/;

K.photoZip = {
  crc(u8) { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = TABLE[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; },

  async make(list) {
    const enc = new TextEncoder(), parts = [], dir = [];
    let at = 0;
    for (const ph of list) {
      const data = new Uint8Array(await ph.blob.arrayBuffer());
      const name = enc.encode(ph.date + '_' + ph.pose + '_' + ph.id + '.jpg');
      const [y, m, d] = ph.date.split('-').map(Number);
      const day = (Math.max(0, y - 1980) << 9) | (m << 5) | d;
      // Champs communs à l'en-tête du fichier et au répertoire final.
      const common = (v, o) => { v.setUint16(o, 20, true); v.setUint16(o + 2, 0x800, true); v.setUint16(o + 4, 0, true); v.setUint16(o + 6, 0, true); v.setUint16(o + 8, day, true);
        v.setUint32(o + 10, crc, true); v.setUint32(o + 14, data.length, true); v.setUint32(o + 18, data.length, true); v.setUint16(o + 22, name.length, true); };
      const crc = this.crc(data);
      const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); common(h, 4);
      const c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); common(c, 6); c.setUint32(42, at, true);
      parts.push(new Uint8Array(h.buffer), name, new Blob([data]));
      dir.push(new Uint8Array(c.buffer), name);
      at += 30 + name.length + data.length;
    }
    const size = dir.reduce((a, x) => a + x.length, 0);
    const e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true);
    e.setUint16(8, list.length, true); e.setUint16(10, list.length, true); e.setUint32(12, size, true); e.setUint32(16, at, true);
    return new Blob(parts.concat(dir, [new Uint8Array(e.buffer)]), { type: 'application/zip' });
  },

  /* Lit une copie (aussi si le fichier a été recompressé par l'appli Fichiers).
     Une photo abîmée arrête tout : on ne remet jamais une copie à moitié sans le dire. */
  async read(file) {
    const tail = Math.min(file.size, 65557), v = new DataView(await file.slice(file.size - tail).arrayBuffer());
    let p = -1;
    for (let i = v.byteLength - 22; i >= 0; i--) if (v.getUint32(i, true) === 0x06054b50) { p = i; break; }
    if (p < 0) throw new Error('Fichier illisible (abîmé ou incomplet).');
    const n = v.getUint16(p + 10, true), size = v.getUint32(p + 12, true), off = v.getUint32(p + 16, true);
    if (off + size > file.size) throw new Error('Fichier incomplet.');
    const d = new DataView(await file.slice(off, off + size).arrayBuffer()), dec = new TextDecoder(), out = [];
    for (let i = 0, o = 0; i < n && o + 46 <= d.byteLength; i++) {
      if (d.getUint32(o, true) !== 0x02014b50) throw new Error('Fichier abîmé.');
      const how = d.getUint16(o + 10, true), crc = d.getUint32(o + 16, true), len = d.getUint32(o + 20, true), real = d.getUint32(o + 24, true);
      const nl = d.getUint16(o + 28, true), xl = d.getUint16(o + 30, true), cl = d.getUint16(o + 32, true), at = d.getUint32(o + 42, true);
      const m = NAME.exec(dec.decode(new Uint8Array(d.buffer, o + 46, nl)));
      o += 46 + nl + xl + cl;
      if (!m || real > 20e6 || isNaN(Date.parse(m[1])) || !(how === 0 || how === 8)) continue;
      const h = new DataView(await file.slice(at, at + 30).arrayBuffer());
      const start = at + 30 + h.getUint16(26, true) + h.getUint16(28, true);
      let raw = file.slice(start, start + len);
      if (how === 8) raw = await new Response(raw.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob();
      const u8 = new Uint8Array(await raw.arrayBuffer());
      if (u8.length !== real || this.crc(u8) !== crc) throw new Error('Une photo du fichier est abîmée : rien n\'a été ajouté.');
      if (u8[0] !== 0xFF || u8[1] !== 0xD8) continue; // pas un JPEG
      out.push({ id: m[3], date: m[1], pose: m[2], blob: new Blob([u8], { type: 'image/jpeg' }) });
    }
    return out;
  },

  /* Ajoute seulement : une photo déjà présente est laissée ; si son identifiant sert
     à un AUTRE profil de ce téléphone, elle reçoit un identifiant dérivé (l'autre photo n'est pas écrasée). */
  async restore(profileId, found) {
    let n = 0;
    for (const f of found) {
      let id = f.id, cur = await K.photos.get(id);
      if (cur && cur.profileId !== profileId) { id = (f.id + '-' + String(profileId).replace(/[^\w-]/g, '')).slice(0, 80); cur = await K.photos.get(id); }
      if (cur) continue;
      await K.photos.put({ id, profileId, pose: f.pose, date: f.date, blob: f.blob });
      n++;
    }
    return n;
  }
};
})();
