/* ============================================================================
   Kinetiks — EXPORT AGENDA (.ics)
   Crée un fichier calendrier standard : une séance récurrente chaque semaine
   par jour du programme, avec rappel. Ouvert sur iPhone, il propose
   « Ajouter tout » au Calendrier (marche aussi avec Google Agenda, Outlook).
   Rien n'est envoyé sur internet.
   ============================================================================ */
window.K = window.K || {};

K.calendar = {
  BYDAY: ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'],

  esc(s) { return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); },
  /* Lignes de 75 octets max (norme iCalendar). */
  fold(line) {
    const enc = new TextEncoder();
    if (enc.encode(line).length <= 75) return line;
    const out = [];
    let cur = '';
    for (const ch of line) {
      if (enc.encode(cur + ch).length > (out.length ? 74 : 75)) { out.push(cur); cur = ''; }
      cur += ch;
    }
    out.push(cur);
    return out.join('\r\n ');
  },
  /* Prochaine date (à partir d'aujourd'hui) qui tombe ce jour de semaine (0 = lundi). */
  nextDate(weekday, from) {
    const [y, m, d] = (from || K.ui.today()).split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    const diff = (weekday - (dt.getDay() + 6) % 7 + 7) % 7;
    dt.setDate(dt.getDate() + diff);
    return dt;
  },
  build(p, time, remind, from) {
    const prog = p.program;
    const [hh, mm] = time.split(':').map(Number);
    const pad = (n) => String(n).padStart(2, '0');
    const now = new Date();
    const stamp = now.getUTCFullYear() + pad(now.getUTCMonth() + 1) + pad(now.getUTCDate()) + 'T' + pad(now.getUTCHours()) + pad(now.getUTCMinutes()) + '00Z';
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Kinetiks//Programme//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Kinetiks'];
    prog.days.filter((d) => d.exercises && d.exercises.length).forEach((day, i) => {
      const dt = this.nextDate(day.weekday, from);
      const start = dt.getFullYear() + pad(dt.getMonth() + 1) + pad(dt.getDate()) + 'T' + pad(hh) + pad(mm) + '00';
      const desc = (day.focus ? day.focus + '\n' : '') + day.exercises.map((it) => '• ' + K.sessions.info(it).name + ' ' + it.sets + '×' + (it.min === it.max ? it.min : it.min + '-' + it.max) + (it.unit === 's' ? ' s' : '')).join('\n');
      L.push('BEGIN:VEVENT', 'UID:kinetiks-' + p.id + '-' + i + '-' + day.weekday + '@kinetiks', 'DTSTAMP:' + stamp, 'DTSTART:' + start,
        'DURATION:PT' + Math.max(20, K.program.duration(day)) + 'M', 'RRULE:FREQ=WEEKLY;BYDAY=' + this.BYDAY[day.weekday],
        'SUMMARY:' + this.esc('' + day.name), 'DESCRIPTION:' + this.esc(desc));
      if (remind) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + this.esc('Séance ' + day.name), 'TRIGGER:-PT' + remind + 'M', 'END:VALARM');
      L.push('END:VEVENT');
    });
    L.push('END:VCALENDAR');
    return L.map((l) => this.fold(l)).join('\r\n') + '\r\n';
  },
  open() {
    const p = K.profiles.active();
    if (!p.program || !p.program.days.length) { K.ui.toast('Pas encore de programme.'); return; }
    const esc = K.ui.esc;
    K.ui.openSheet('<div class="card-header"><div class="section-title" style="margin:0;">Ajouter à mon agenda</div>'
      + '<button type="button" class="btn-icon-close" aria-label="Fermer" onclick="closeSheet()">' + K.icon('x') + '</button></div>'
      + '<p class="note" style="margin-top:0;">Une séance chaque semaine : ' + esc(p.program.days.filter((d) => d.exercises.length).map((d) => K.program.WEEKDAYS[d.weekday].toLowerCase() + ' (' + d.name + ')').join(', ')) + '.</p>'
      + '<div class="grid-2 form-row"><div><label class="label-xs">Heure</label><input id="icsTime" type="time" value="18:00"></div>'
      + '<div><label class="label-xs">Rappel</label><select id="icsRemind">' + K.ui.options({ 0: 'Aucun', 15: '15 min avant', 30: '30 min avant', 60: '1 h avant', 120: '2 h avant' }, 30) + '</select></div></div>'
      + '<button type="button" class="btn-primary" style="width:100%;" onclick="K.calendar.download()">Télécharger le fichier agenda</button>'
      + '<p class="note">iPhone : ouvre le fichier téléchargé → « Ajouter tout ». Si tu régénères ou modifies le programme, supprime les anciennes séances de ton agenda avant de réimporter.</p>');
  },
  download() {
    const p = K.profiles.active();
    const time = /^\d{2}:\d{2}$/.test(document.getElementById('icsTime').value) ? document.getElementById('icsTime').value : '18:00';
    const remind = Number(document.getElementById('icsRemind').value) || 0;
    const blob = new Blob([this.build(p, time, remind)], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'kinetiks-seances.ics';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    K.ui.toast('Fichier agenda créé.');
  }
};
