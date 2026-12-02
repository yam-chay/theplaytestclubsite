/* מועדון הפלייטסט · נתונים משותפים לאתר.
   המקור: Supabase (טבלת site_snapshot) שכלי הבקרה מפרסם אליה; גיבוי: club.json הישן (ערבים, טפסים, משתתפים לפי שם תצוגה ומזהה אקראי, בלי פרטים אישיים).
   מי אני: הקישור האישי מכלי הבקרה (?m=…). הקוד נשמר בדפדפן ומושווה לטביעה (SHA-256) שבקובץ.
   כל עוד אין club.json, האתר מציג נתוני דמה. בבנייה האמיתית מחליפים את זה ב־Supabase וכניסה עם גוגל. */
(function () {
  var LS = { club: 'ptc_club_cache', tok: 'ptc_tok', mid: 'ptc_mid', sent: 'ptc_sent' };
  var DEMO_URL = 'https://docs.google.com/forms/';
  var DEMO = {
    v: 1, demo: true,
    events: [
      { id: 'e1', name: "ג'אב וורס #2", date: '2026-12-05', time: '20:30', games: ['שני משחקים'] },
      { id: 'e2', name: "ג'אב וורס #3", date: '2026-12-12', time: '20:30', games: ['Night Shift'] },
      { id: 'e3', name: 'שבוע פתוח', date: '2026-12-08', time: '', games: ['Ashfall'], open: true }
    ],
    members: [{ p: 'm1', n: 'נועה ב.' }, { p: 'm4', n: 'איתי ל.' }],
    parts: [
      { e: 'e1', m: 'm1', as: 'tester', st: 'played' }, { e: 'e2', m: 'm1', as: 'tester', st: 'selected' },
      { e: 'e3', m: 'm1', as: 'tester', st: 'played' }, { e: 'e2', m: 'm4', as: 'dev', st: 'selected' }
    ],
    forms: [
      { id: 'f1', e: 'e2', label: 'טופס אחרי הקרב', url: DEMO_URL, for: 'testers', closes: '2026-12-12T22:30' },
      { id: 'f2', e: 'e2', label: 'דירוג הפידבק', url: DEMO_URL, for: 'devs', closes: '2026-12-13T20:00' },
      { id: 'f3', e: 'e3', label: 'טופס שבוע פתוח', url: DEMO_URL, for: 'testers', closes: '' },
      { id: 'f4', e: 'e1', label: 'טופס אחרי הקרב', url: DEMO_URL, for: 'testers', closes: '2026-12-05T22:30' }
    ]
  };
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  function ssGet(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function ssSet(k, v) { try { if (v == null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) {} }
  function fire() { try { window.dispatchEvent(new CustomEvent('ptc-store')); } catch (e) {} }
  var club = null; try { club = JSON.parse(lsGet(LS.club) || 'null'); } catch (e) {}
  if (!club || club.v !== 1) club = DEMO;
  var myId = club.demo ? 'm1' : (ssGet('ptc_as') ? null : lsGet(LS.mid));
  var sent = {}; try { sent = JSON.parse(lsGet(LS.sent) || '{}') || {}; } catch (e) {}

  async function sha(t) { var b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return Array.from(new Uint8Array(b)).map(function (x) { return x.toString(16).padStart(2, '0'); }).join(''); }
  async function resolveMe() {
    if (club.demo) { myId = 'm1'; return; }
    var tok = ssGet('ptc_as') || lsGet(LS.tok); if (!tok) { myId = null; lsSet(LS.mid, null); return; }
    try { var h = await sha(tok); var m = club.members.find(function (x) { return x.h === h; }); myId = m ? m.p : null; lsSet(LS.mid, myId); } catch (e) {}
  }
  // קישור אישי: ?m=קוד. נשמר ונמחק מהכתובת כדי שלא יישאר בהיסטוריה או בצילומי מסך
  try {
    var u = new URL(location.href), t = u.searchParams.get('m'), as = u.searchParams.get('as');
    if (t && /^[A-Za-z0-9_-]{12,64}$/.test(t)) { lsSet(LS.tok, t); u.searchParams.delete('m'); }
    // ?as= : תצוגה של השופט כמו חבר, רק בלשונית הזו, בלי לגעת בזהות השמורה
    if (as && /^[A-Za-z0-9_-]{12,64}$/.test(as)) { ssSet('ptc_as', as); u.searchParams.delete('as'); }
    if (t || as) history.replaceState(null, '', u.pathname + (u.search || '') + u.hash);
  } catch (e) {}
  // מקור הנתונים: Supabase (כלי הבקרה כותב לשם ב"פרסום לאתר"). אם אין שם עדיין כלום, club.json הישן.
  var SB = 'https://aohjdtrrwshvlsnvevtz.supabase.co/rest/v1/site_snapshot?id=eq.1&select=data';
  var SB_KEY = 'sb_publishable_bL9cdNrqbsicHggkfDEoeg_FDGOYQ0j'; // מפתח ציבורי: קורא רק מה שהמסד מתיר לכולם
  function fromSupabase() {
    return fetch(SB, { cache: 'no-store', headers: { apikey: SB_KEY } }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (rows) { return rows && rows[0] && rows[0].data; }).catch(function () { return null; });
  }
  // בקשות מקום: החבר מזוהה לפי הקוד מהקישור האישי. השרת בודק אותו מול הטביעה שפורסמה.
  function rpc(fn, body) {
    return fetch(SB.split('/rest/')[0] + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }
  var spots = { counts: {}, mine: {} };
  function myTok() { return ssGet('ptc_as') || lsGet(LS.tok); }
  var fits = {};
  function loadSpots() {
    var tok = myTok();
    return Promise.all([rpc('spot_status', { p_tok: tok }), tok ? rpc('my_fit', { p_tok: tok }) : Promise.resolve(null)]).then(function (r) {
      if (r[0] && r[0].counts) spots = r[0]; if (r[1] && typeof r[1] === 'object') fits = r[1]; fire(); });
  }
  function fromFile() { return fetch('club.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }
  function load() {
    return fromSupabase().then(function (d) { return d || fromFile(); }).then(function (d) {
      if (d && d.v === 1 && Array.isArray(d.events)) { club = d; lsSet(LS.club, JSON.stringify(d));
        // פרסום חדש מכלי הבקרה מבטל מצבי בדיקה ("נקי"/"דמה") שנשארו בדפדפן, כדי שתראו מיד את מה שפרסמתם
        var stamp = d.updated || JSON.stringify(d).length + ''; if (lsGet('ptc_seen_pub') !== stamp) { lsSet('ptc_seen_pub', stamp); lsSet('ptc_demo', null); lsSet('ptc_empty', null); } }
      return resolveMe();
    }).catch(function () { return resolveMe(); }).then(fire);
  }

  var DAY = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];
  function short(iso) { if (!iso) return ''; var p = iso.slice(0, 10).split('-'); return (+p[2]) + '.' + (+p[1]); }
  function nowIso() { var d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); }
  function ev(id) { return club.events.find(function (x) { return x.id === id; }); }
  function audience(f) {
    return club.parts.filter(function (p) { return p.e === f.e && (p.st === 'selected' || p.st === 'played') && (f.for === 'all' || (f.for === 'devs') === (p.as === 'dev')); }).map(function (p) { return p.m; });
  }
  var PTC = {
    isDemo: function () { return !!club.demo; },
    events: function () { return club.demo ? null : club.events.slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; }); },
    board: function () { return club.demo || !club.board ? null : (club.board.players || []); },
    members: function () { return club.demo ? null : club.members.map(function (m) { return m.n; }); },
    updated: function () { return club.updated || ''; },
    me: function () { var m = club.members.find(function (x) { return x.p === myId; }); return m ? { id: m.p, name: m.n } : null; },
    hasToken: function () { return !!lsGet(LS.tok); },
    short: short,
    formsFor: function () {
      if (!myId || (window.PTCT && PTCT.empty('me'))) return [];
      var now = nowIso();
      var today = now.slice(0, 10);
      return club.forms.filter(function (f) { var e = ev(f.e); if (audience(f).indexOf(myId) < 0) return false; if (club.demo || !e) return true; return f.when === 'before' ? e.date >= today : e.date <= today; }).map(function (f) {
        var e = ev(f.e) || {}; var s = sent[f.id]; var closed = !!(f.closes && f.closes < now);
        return { id: f.id, when: f.when || 'after', url: f.url, label: f.label, event: e.name, game: (e.games || []).join(', '), type: e.open ? 'open' : 'fight',
          date: e.open && !closed ? 'עכשיו' : short(e.date), closes: f.closes ? DAY[new Date(f.closes).getDay()] + ' ' + short(f.closes) + ' · ' + f.closes.slice(11, 16) : '',
          sent: !!s, closed: closed, sortKey: (s ? '1' : '0') + (f.closes || '9999') };
      }).sort(function (a, b) { return a.sortKey < b.sortKey ? -1 : 1; });
    },
    tasksFor: function () {
      return PTC.formsFor().filter(function (f) { return !f.sent && !f.closed; }).map(function (f, i) {
        return { k: 'טופס', t: f.event + (f.game ? ' · ' + f.game : ''), s: f.label + (f.closes ? ' · נסגר ' + f.closes : ''), href: 'V3Profile.html#forms', hot: i === 0 && !!f.closes };
      });
    },
    // "שלחתי" נשמר רק בדפדפן של החבר. מי שלח באמת, כלי הבקרה יודע מגיליון התשובות.
    markSent: function (formId, _m, on) { if (on) sent[formId] = nowIso(); else delete sent[formId]; lsSet(LS.sent, JSON.stringify(sent)); fire(); },
    forget: function () { lsSet(LS.tok, null); lsSet(LS.mid, null); myId = club.demo ? 'm1' : null; fire(); },
    spots: function () { return spots; },
    // ההתאמה שלי לערב: {fit, g, p, x, inc} או null (אורח, או שהשופט עוד לא פרסם)
    fit: function (id) { return fits[id] || null; },
    // on=true: לבקש מקום, false: לבטל. מחזיר {ok} או {ok:false, err: not_member | closed | no_event | network}
    requestSpot: function (eventId, on) {
      var tok = myTok(); if (!tok) return Promise.resolve({ ok: false, err: 'not_member' });
      return rpc('request_spot', { p_event: eventId, p_tok: tok, p_on: on !== false }).then(function (d) { if (!d) return { ok: false, err: 'network' }; return loadSpots().then(function () { return d; }); });
    },
    reload: load
  };
  function banner() {
    if (!ssGet('ptc_as') || !document.body) return;
    var me = PTC.me(), b = document.getElementById('ptc-as');
    if (!b) { b = document.createElement('div'); b.id = 'ptc-as'; b.setAttribute('role', 'status');
      b.style.cssText = 'position:fixed;bottom:14px;left:50%;transform:translateX(-50%);z-index:90;display:flex;gap:12px;align-items:center;padding:8px 14px;background:#d9a93f;color:#14110f;font:700 15px "Frank Ruhl Libre",serif;box-shadow:4px 4px 0 rgba(0,0,0,.5)';
      document.body.appendChild(b); }
    b.innerHTML = '';
    var t = document.createElement('span'); t.textContent = me ? 'צופים באתר כמו ' + me.name : 'החבר עוד לא באתר. צריך "פרסום לאתר" בכלי הבקרה';
    var x = document.createElement('button'); x.type = 'button'; x.textContent = 'יציאה'; x.style.cssText = 'border:2px solid #14110f;background:none;font:inherit;padding:2px 10px;cursor:pointer';
    x.onclick = function () { ssSet('ptc_as', null); b.remove(); resolveMe().then(fire); };
    b.appendChild(t); b.appendChild(x);
  }
  window.addEventListener('ptc-store', banner);
  window.PTC = PTC;
  window.addEventListener('storage', function (e) { if (e.key === LS.sent) { try { sent = JSON.parse(e.newValue || '{}'); } catch (x) {} fire(); } });
  resolveMe().then(fire); load().then(loadSpots);
  // מספר הנרשמים מתעדכן לבד: כל 30 שניות כשהדף פתוח, ומיד כשחוזרים אליו
  setInterval(function () { if (!document.hidden) loadSpots(); }, 30000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) loadSpots(); });
})();
