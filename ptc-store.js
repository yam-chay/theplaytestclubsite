/* מועדון הפלייטסט · מאגר נתונים משותף לסימולציה (localStorage, בלי שרת).
   כל העמודים וגם עמוד האדמין קוראים וכותבים דרך PTC. בבנייה האמיתית מחליפים את load/save ב־Supabase. */
(function () {
  var KEY = 'ptc_store_v1';
  var DEMO_URL = 'https://docs.google.com/forms/';
  function seed() {
    return {
      members: [
        { id: 'm1', name: 'נועה ב.', status: 'approved' },
        { id: 'm2', name: 'רז מ.', status: 'approved' },
        { id: 'm3', name: 'שקד ה.', status: 'approved' },
        { id: 'm4', name: 'איתי ל.', status: 'approved' },
        { id: 'm5', name: 'מאיה ש.', status: 'pending' }
      ],
      events: [
        { id: 'e1', type: 'jab', name: "ג'אב וורס #2", date: '2026-12-05', time: '20:30', game: 'שני משחקים' },
        { id: 'e2', type: 'jab', name: "ג'אב וורס #3", date: '2026-12-12', time: '20:30', game: 'Night Shift' },
        { id: 'e3', type: 'open', name: 'שבוע פתוח', date: '2026-12-08', time: '', game: 'Ashfall' }
      ],
      parts: [
        { eventId: 'e1', memberId: 'm1', as: 'tester', status: 'played' },
        { eventId: 'e2', memberId: 'm1', as: 'tester', status: 'selected' },
        { eventId: 'e2', memberId: 'm2', as: 'tester', status: 'selected' },
        { eventId: 'e2', memberId: 'm3', as: 'tester', status: 'requested' },
        { eventId: 'e2', memberId: 'm4', as: 'dev', status: 'selected' },
        { eventId: 'e3', memberId: 'm1', as: 'tester', status: 'played' }
      ],
      forms: [
        { id: 'f1', eventId: 'e2', label: 'טופס אחרי הקרב · בודקים', url: DEMO_URL, for: 'testers', closes: '2026-12-12T22:30' },
        { id: 'f2', eventId: 'e2', label: 'דירוג הפידבק · מפתח', url: DEMO_URL, for: 'devs', closes: '2026-12-13T20:00' },
        { id: 'f3', eventId: 'e3', label: 'טופס שבוע פתוח', url: DEMO_URL, for: 'testers', closes: '' },
        { id: 'f4', eventId: 'e1', label: 'טופס אחרי הקרב · בודקים', url: DEMO_URL, for: 'testers', closes: '2026-12-05T22:30' }
      ],
      sent: { 'f4|m1': '2026-12-05T22:10' },
      log: [],
      viewAs: 'm1'
    };
  }
  function load() {
    try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.members) return s; } catch (e) {}
    var d = seed(); save(d, true); return d;
  }
  function save(d, quiet) {
    try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {}
    if (!quiet) try { window.dispatchEvent(new CustomEvent('ptc-store')); } catch (e) {}
  }
  function uid(p) { return p + Math.random().toString(36).slice(2, 8); }
  function nowIso() { var d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); }
  function logIt(d, who, text) { d.log.unshift({ t: nowIso(), who: who, text: text }); d.log = d.log.slice(0, 200); }
  function name(d, id) { var m = d.members.find(function (x) { return x.id === id; }); return m ? m.name : '?'; }
  function ev(d, id) { return d.events.find(function (x) { return x.id === id; }); }
  var DAY = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];
  function short(iso) { if (!iso) return ''; var p = iso.slice(0, 10).split('-'); return (+p[2]) + '.' + (+p[1]); }

  var PTC = {
    DEMO_URL: DEMO_URL,
    get: load,
    reset: function () { var d = seed(); logIt(d, 'מערכת', 'נתוני הדמה אופסו'); save(d); },
    me: function () { var d = load(); return d.members.find(function (m) { return m.id === d.viewAs; }) || d.members[0]; },
    setViewAs: function (id) {
      var d = load(); d.viewAs = id; save(d);
      try { var me = JSON.parse(localStorage.getItem('ptc_me') || 'null'); if (me) { me.name = name(d, id); localStorage.setItem('ptc_me', JSON.stringify(me)); } } catch (e) {}
    },
    short: short,
    eventName: function (id) { var e = ev(load(), id); return e ? e.name : '?'; },
    /* --- חברים --- */
    addMember: function (n) { var d = load(); var m = { id: uid('m'), name: n, status: 'pending' }; d.members.push(m); logIt(d, 'שופט', 'חבר חדש: ' + n); save(d); return m; },
    setMember: function (id, patch) { var d = load(); var m = d.members.find(function (x) { return x.id === id; }); if (!m) return; Object.assign(m, patch); logIt(d, 'שופט', m.name + ': ' + (patch.status === 'approved' ? 'אושר/ה' : JSON.stringify(patch))); save(d); },
    /* --- אירועים --- */
    addEvent: function (e) { var d = load(); e.id = uid('e'); d.events.push(e); logIt(d, 'שופט', 'אירוע חדש: ' + e.name + ' · ' + short(e.date)); save(d); return e; },
    removeEvent: function (id) { var d = load(); var e = ev(d, id); d.events = d.events.filter(function (x) { return x.id !== id; }); d.parts = d.parts.filter(function (p) { return p.eventId !== id; }); d.forms = d.forms.filter(function (f) { return f.eventId !== id; }); logIt(d, 'שופט', 'אירוע נמחק: ' + (e ? e.name : id)); save(d); },
    /* --- משתתפים --- */
    setPart: function (eventId, memberId, as, status) {
      var d = load(); var p = d.parts.find(function (x) { return x.eventId === eventId && x.memberId === memberId; });
      if (!p) { p = { eventId: eventId, memberId: memberId, as: as || 'tester', status: status || 'selected' }; d.parts.push(p); }
      else { if (as) p.as = as; if (status) p.status = status; }
      logIt(d, 'שופט', name(d, memberId) + ' · ' + ev(d, eventId).name + ' · ' + ({ requested: 'ביקש/ה מקום', selected: 'נבחר/ה', played: 'השתתף/ה', declined: 'לא הפעם' })[p.status] + (p.as === 'dev' ? ' (מפתח)' : ''));
      save(d);
    },
    removePart: function (eventId, memberId) { var d = load(); d.parts = d.parts.filter(function (x) { return !(x.eventId === eventId && x.memberId === memberId); }); logIt(d, 'שופט', name(d, memberId) + ' הוסר/ה מ' + ev(d, eventId).name); save(d); },
    /* --- טפסים --- */
    addForm: function (f) { var d = load(); f.id = uid('f'); d.forms.push(f); logIt(d, 'שופט', 'טופס חובר ל' + ev(d, f.eventId).name + ': ' + f.label); save(d); return f; },
    removeForm: function (id) { var d = load(); d.forms = d.forms.filter(function (x) { return x.id !== id; }); save(d); },
    markSent: function (formId, memberId, on) {
      var d = load(); var k = formId + '|' + memberId; var f = d.forms.find(function (x) { return x.id === formId; });
      if (on) d.sent[k] = nowIso(); else delete d.sent[k];
      logIt(d, name(d, memberId), (on ? 'סימן/ה ששלח/ה: ' : 'ביטל/ה סימון: ') + (f ? f.label + ' · ' + ev(d, f.eventId).name : formId));
      save(d);
    },
    /* מי זכאי לטופס: מי שנבחר או השתתף באירוע, בתפקיד שהטופס מיועד לו */
    audience: function (d, f) {
      return d.parts.filter(function (p) { return p.eventId === f.eventId && (p.status === 'selected' || p.status === 'played') && (f.for === 'all' || (f.for === 'devs') === (p.as === 'dev')); }).map(function (p) { return p.memberId; });
    },
    formsFor: function (memberId) {
      var d = load(); memberId = memberId || d.viewAs; var now = nowIso();
      return d.forms.filter(function (f) { return PTC.audience(d, f).indexOf(memberId) >= 0; }).map(function (f) {
        var e = ev(d, f.eventId) || {}; var sentAt = d.sent[f.id + '|' + memberId];
        var closed = !!(f.closes && f.closes < now);
        return { id: f.id, url: f.url, label: f.label, event: e.name, game: e.game, type: e.type, date: e.type === 'open' && !closed ? 'עכשיו' : short(e.date),
          closes: f.closes ? DAY[new Date(f.closes).getDay()] + ' ' + short(f.closes) + ' · ' + f.closes.slice(11, 16) : '', sent: !!sentAt, closed: closed, sortKey: (sentAt ? '1' : '0') + (f.closes || '9999') };
      }).sort(function (a, b) { return a.sortKey < b.sortKey ? -1 : 1; });
    },
    tasksFor: function (memberId) {
      return PTC.formsFor(memberId).filter(function (f) { return !f.sent && !f.closed; }).map(function (f, i) {
        return { k: 'טופס', t: f.event + (f.game ? ' · ' + f.game : ''), s: f.label + (f.closes ? ' · נסגר ' + f.closes : ''), href: 'V3Profile.html#forms', hot: i === 0 && !!f.closes };
      });
    }
  };
  window.PTC = PTC;
  window.addEventListener('storage', function (e) { if (e.key === KEY) window.dispatchEvent(new CustomEvent('ptc-store')); });
})();
