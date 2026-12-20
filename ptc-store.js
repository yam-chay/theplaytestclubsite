/* מועדון הפלייטסט · נתונים משותפים לאתר.
   המקור: Supabase (טבלת site_snapshot) שכלי הבקרה מפרסם אליה; גיבוי: club.json הישן (ערבים, טפסים, משתתפים לפי שם תצוגה ומזהה אקראי, בלי פרטים אישיים).
   מי אני: הקישור האישי מכלי הבקרה (?m=…). הקוד נשמר בדפדפן ומושווה לטביעה (SHA-256) שבקובץ.
   כל עוד אין club.json, האתר מציג נתוני דמה. בבנייה האמיתית מחליפים את זה ב־Supabase וכניסה עם גוגל. */
(function () {
  var LS = { club: 'ptc_club_cache', tok: 'ptc_tok', mid: 'ptc_mid', sent: 'ptc_sent' };
  // טיוטה (8.12): רק עם כלי הבדיקות. קורא את site_draft במקום האתר החי, ולא שולח שום פעולה לשרת
  var DRAFT = false; try { DRAFT = localStorage.getItem('ptc_tools') === '1' && localStorage.getItem('ptc_draft') === '1'; } catch (e) {}
  if (DRAFT) LS.club = 'ptc_club_draft';
  var DEMO_URL = 'https://docs.google.com/forms/';
  var DEMO = {
    v: 1, demo: true,
    events: [
      { id: 'e1', name: "ג'אב וורס #2", date: '2026-12-05', time: '20:30', games: ['שני משחקים'] },
      { id: 'e2', name: "ג'אב וורס #3", date: '2026-12-12', time: '20:30', games: ['Night Shift'] },
      { id: 'e3', name: 'ספארינג', date: '2026-12-08', time: '', games: ['Ashfall'], open: true }
    ],
    members: [{ p: 'm1', n: 'נועה ב.' }, { p: 'm4', n: 'איתי ל.' }],
    parts: [
      { e: 'e1', m: 'm1', as: 'tester', st: 'played' }, { e: 'e2', m: 'm1', as: 'tester', st: 'selected' },
      { e: 'e3', m: 'm1', as: 'tester', st: 'played' }, { e: 'e2', m: 'm4', as: 'dev', st: 'selected' }
    ],
    forms: [
      { id: 'f1', e: 'e2', label: 'טופס אחרי הקרב', url: DEMO_URL, for: 'testers', closes: '2026-12-12T22:30' },
      { id: 'f2', e: 'e2', label: 'דירוג הפידבק', url: DEMO_URL, for: 'devs', closes: '2026-12-13T20:00' },
      { id: 'f3', e: 'e3', label: 'טופס ספארינג', url: DEMO_URL, for: 'testers', closes: '' },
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
  // מצב הדגמה (?demo=1, או "דמה" בכלי הבדיקות): מועדון מדומה שלם מ־ptc-demo.js, דרך אותם מסלולים של נתונים אמיתיים
  var GEN = null;
  try { var dq = new URLSearchParams(location.search).get('demo'); if (dq === '1') ssSet('ptc_gen', '1'); if (dq === '0') ssSet('ptc_gen', null);
    if (window.PTC_DEMO && (ssGet('ptc_gen') === '1' || (JSON.parse(lsGet('ptc_demo') || '[]') || []).length)) GEN = window.PTC_DEMO(); } catch (e) {}
  if (GEN) { club = GEN.club; DRAFT = false; }
  var myId = GEN ? GEN.me : club.demo ? 'm1' : (ssGet('ptc_as') ? null : lsGet(LS.mid));
  var sent = {}; try { sent = JSON.parse(lsGet(LS.sent) || '{}') || {}; } catch (e) {}

  async function sha(t) { var b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return Array.from(new Uint8Array(b)).map(function (x) { return x.toString(16).padStart(2, '0'); }).join(''); }
  async function resolveMe() {
    if (GEN) { myId = GEN.me; return; }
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
  var SB = 'https://aohjdtrrwshvlsnvevtz.supabase.co/rest/v1/' + (DRAFT ? 'site_draft' : 'site_snapshot') + '?id=eq.1&select=data';
  var WRITES = ['arena_rule', 'arena_unrule', 'arena_set_state', 'chat_act', 'chat_post', 'chat_invite', 'crown_set', 'request_spot', 'set_my_prefs', 'sparring_cancel', 'sparring_claim', 'sparring_open', 'submit_game', 'dev_rate', 'inbox_seen', 'inbox_send'];
  function draftBlocked() {
    try { var n = document.getElementById('ptc-draft-msg'); if (!n) { n = document.createElement('div'); n.id = 'ptc-draft-msg'; n.setAttribute('role', 'status'); n.style.cssText = 'position:fixed;left:50%;bottom:64px;transform:translateX(-50%);z-index:120;max-width:min(420px,calc(100vw - 28px));padding:10px 14px;background:#e9b949;color:#1a1408;font:700 15px/1.4 "Frank Ruhl Libre",serif;box-shadow:4px 5px 0 rgba(0,0,0,.5);direction:rtl;text-align:center'; document.body.appendChild(n); }
      n.textContent = 'בטיוטה פעולות לא נשלחות לשרת. בודקים אותן באתר החי.'; n.hidden = false; clearTimeout(n._t); n._t = setTimeout(function () { n.hidden = true; }, 3500); } catch (e) {}
  }
  var SB_KEY = 'sb_publishable_bL9cdNrqbsicHggkfDEoeg_FDGOYQ0j'; // מפתח ציבורי: קורא רק מה שהמסד מתיר לכולם
  function fromSupabase() {
    return fetch(SB, { cache: 'no-store', headers: { apikey: SB_KEY } }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (rows) { return rows && rows[0] && rows[0].data; }).catch(function () { return null; });
  }
  // בקשות מקום: החבר מזוהה לפי הקוד מהקישור האישי. השרת בודק אותו מול הטביעה שפורסמה.
  function rpc(fn, body) {
    if (DRAFT && WRITES.indexOf(fn) >= 0) { draftBlocked(); return Promise.resolve({ error: 'draft' }); }
    if (GEN) return Promise.resolve(GEN.rpc(fn, body)).then(function (d) { return d == null ? null : JSON.parse(JSON.stringify(d)); });
    return fetch(SB.split('/rest/')[0] + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }
  var spots = { counts: {}, mine: {} };
  function myTok() { return GEN ? 'demo_token_0000' : ssGet('ptc_as') || lsGet(LS.tok); }
  var fits = {};
  if (GEN) { spots = JSON.parse(JSON.stringify(GEN.spots)); fits = GEN.fits; }
  function loadSpots() {
    var tok = myTok();
    return Promise.all([rpc('spot_status', { p_tok: tok }), tok ? rpc('my_fit', { p_tok: tok }) : Promise.resolve(null)]).then(function (r) {
      if (r[0] && r[0].counts) { var had = (spots.sent || []).join() + '/' + JSON.stringify(spots.dlv || []); spots = r[0]; if ((spots.sent || []).join() + '/' + JSON.stringify(spots.dlv || []) !== had) fire(); dlvToast(); } if (r[1] && typeof r[1] === 'object') fits = r[1]; fire(); });
  }
  // נקודות לייב מהזירה (8.12): נשמרות ב־Supabase ברגע הפסיקה, וכלי הבקרה לא מפרסם אותן.
  // האתר מוסיף אותן על מה שפורסם: לטבלה, לעונה, לרקורד של החבר ולתוצאות הקרב.
  var pub = null, liveRows = [];
  function applyLive(base, rows) {
    var d = JSON.parse(JSON.stringify(base)); if (!rows || !rows.length) return d;
    var today = new Date().toISOString().slice(0, 10), S = d.season || {};
    var inSeason = function (e) { return !!(S.open && S.start && e && e.date >= S.start && (!S.end || e.date <= S.end)); };
    var nameOf = function (p) { var m = (d.members || []).find(function (x) { return x.p === p; }); return m ? m.n : null; };
    var addTo = function (L, r) { if (!L) return; var x = L.find(function (y) { return y.p === r.pid; });
      if (!x) { var n = nameOf(r.pid); if (!n) return; x = { n: n, p: r.pid, s: 0, e: 0, b: 0, k: 0, g: 0 }; L.push(x); }
      x.s = (x.s || 0) + r.s; if (r.show) x.e = (x.e || 0) + 1; x.b = (x.b || 0) + r.jab; x.k = (x.k || 0) + r.ko; };
    d.hist = d.hist || {};
    rows.forEach(function (r) {
      var e = (d.events || []).find(function (x) { return x.id === r.event_id; }); if (!e) return;
      if (d.board) { addTo(d.board.players = d.board.players || [], r); if (inSeason(e) && d.board.season) addTo(d.board.season, r); }
      // הגנה (20.12): בקרב חי ההופעה מגיעה רק מהזירה. פרסום ישן של כלי הבקרה (בלי lv) כבר נתן הופעה למשובץ, אז מורידים אותה פעם אחת
      if (r.show && !e.lv && (e.type || 'jab') !== 'open') {
        var h0 = (d.hist[r.pid] || {})[r.event_id], hs = h0 == null ? null : typeof h0 === 'number' ? h0 : h0.s;
        if (hs != null && hs >= 5) { if (typeof h0 === 'number') d.hist[r.pid][r.event_id] = { s: h0 - 5 }; else h0.s = hs - 5;
          var fix = function (L) { var x = (L || []).find(function (y) { return y.p === r.pid; }); if (x) { x.s = (x.s || 0) - 5; if (x.e) x.e--; } };
          if (d.board) { fix(d.board.players); if (inSeason(e)) fix(d.board.season); }
          var t0 = (e.top || []).find(function (z) { return z.p === r.pid; }); if (t0) t0.s = (t0.s || 0) - 5; }
      }
      var h = (d.hist[r.pid] = d.hist[r.pid] || {}), o = h[r.event_id] = h[r.event_id] || { s: 0 };
      o.s = (o.s || 0) + r.s; if (r.jab) o.b = (o.b || 0) + r.jab; if (r.ko) o.k = (o.k || 0) + r.ko;
      // תוצאות הקרב: מהרגע שיש נקודות לייב, גם לפני שהטפסים נכנסים
      var t = e.top = e.top || [], y = t.find(function (z) { return z.p === r.pid; });
      if (!y) { var nm = nameOf(r.pid); if (!nm) return; y = { n: nm, p: r.pid, s: 0 }; t.push(y); }
      y.s = (y.s || 0) + r.s; if (r.jab) y.b = (y.b || 0) + r.jab; if (r.ko) y.k = (y.k || 0) + r.ko;
      if (e.date <= today) { e.res = true; e.ppl = Math.max(e.ppl || 0, t.length); }
    });
    (d.events || []).forEach(function (e) { if (e.top) e.top.sort(function (a, b) { return (b.s || 0) - (a.s || 0); }); });
    return d;
  }
  // ספארינג (8.12): מקומות ומצב אישי מ־Supabase. הלינקים עצמם רק דרך sparring_open, למי שלקח מקום.
  var spar = { board: [], mine: [], k: '' };
  function loadSpar() {
    if (GEN) return Promise.resolve(); var tok = myTok();
    return Promise.all([rpc('sparring_board', {}), tok ? rpc('sparring_mine', { p_tok: tok }) : Promise.resolve([])]).then(function (r) {
      var k = JSON.stringify(r); if (k === spar.k) return; spar.k = k;
      spar.board = Array.isArray(r[0]) ? r[0] : []; spar.mine = Array.isArray(r[1]) ? r[1] : []; fire();
    });
  }
  setInterval(function () { if (!document.hidden) loadSpar(); }, 60000);
  // דירוג המפתח (10.12): הטפסים על המשחק שלי, בלי שם הבודק. כלי הבקרה מכניס לשם טפסים ולוקח משם דירוגים
  var devF = { list: null, k: '' };
  function loadDevF() {
    var tok = myTok(); if (GEN || !tok) return Promise.resolve();
    return rpc('dev_forms_mine', { p_tok: tok }).then(function (d) {
      if (!Array.isArray(d)) return; var k = JSON.stringify(d); if (k === devF.k) return; devF.k = k; devF.list = d; fire();
    });
  }
  setInterval(function () { if (!document.hidden) loadDevF(); }, 60000);
  // ערוץ אישי (14.12): הודעות מהשופט לחבר הזה בלבד. חד־כיווני. נקרא לפי הקוד האישי (inbox_mine)
  var inbox = { on: false, msgs: [], unread: 0, k: '' };
  function loadInbox() {
    var tok = myTok(); if (!tok || club.demo) return Promise.resolve();
    return rpc('inbox_mine', { p_tok: tok }).then(function (d) {
      if (!d || !d.ok) return; var k = JSON.stringify(d); if (k === inbox.k) return;
      inbox.k = k; inbox.on = true; inbox.msgs = d.msgs || []; inbox.unread = d.unread || 0;
      // תצוגה דרך כלי הבקרה: מה שנפתח כאן מסומן כנקרא רק בלשונית הזו, לא בשרת (החבר עצמו עוד לא קרא)
      if (asView()) { var ls = +(ssGet('ptc_inbox_as') || 0); if (ls) { inbox.msgs.forEach(function (m) { if (m.id <= ls) m.read = true; }); inbox.unread = inbox.msgs.filter(function (m) { return !m.read; }).length; } }
      fire();
    });
  }
  setInterval(function () { if (!document.hidden) loadInbox(); }, 45000);
  // פסילה (8.12): מי שהקוד האישי שלו נחסם רואה מסך חסימה במקום האתר
  function checkBan() {
    var tok = myTok(); if (GEN || !tok || tok === 'demo_token_0000') return Promise.resolve();
    return rpc('am_i_banned', { p_tok: tok }).then(function (b) {
      if (b !== true) return; window.PTC_BANNED = true;
      var show = function () { if (document.getElementById('ptc-banned')) return; var d = document.createElement('div'); d.id = 'ptc-banned';
        d.style.cssText = 'position:fixed;inset:0;z-index:9999;display:grid;place-items:center;background:#110f0f;color:#efe6d4;padding:24px;text-align:center';
        d.innerHTML = '<div style="max-width:520px"><div style="display:inline-block;padding:14px 26px;background:#ff4436;color:#110f0f;transform:rotate(-3deg);font-family:\'Rubik Dirt\',sans-serif;font-size:clamp(34px,7vw,56px);line-height:1">פסילה</div><p style="font-family:\'Frank Ruhl Libre\',serif;font-size:20px;margin-top:22px">הגישה שלך למועדון נחסמה.</p><p style="font-family:\'Frank Ruhl Libre\',serif;font-size:16px;opacity:.75">חושב שזו טעות? אפשר לפנות לשופט.</p></div>';
        document.body.appendChild(d); };
      if (document.body) show(); else document.addEventListener('DOMContentLoaded', show);
    });
  }
  function loadLive() {
    if (GEN || !pub) return Promise.resolve();
    return Promise.all([rpc('arena_live', {}), rpc('arena_states', {})]).then(function (r) {
      var rows = r[0], st = r[1];
      // מצב הקרב (20.12): נשמר בשרת כשהמנחה פותח או סוגר. הזירה ודף הקרבות קוראים אותו לפני השעה
      if (Array.isArray(st)) { var ks = JSON.stringify(st); if (ks !== arenaSt.k) { arenaSt.k = ks; arenaSt.m = {}; st.forEach(function (x) { arenaSt.m[x.event_id] = x; }); if (!Array.isArray(rows) || JSON.stringify(rows) === JSON.stringify(liveRows)) fire(); } }
      if (!Array.isArray(rows)) return; var k = JSON.stringify(rows); if (k === JSON.stringify(liveRows)) return;
      liveRows = rows; club = applyLive(pub, rows); fire();
    });
  }
  var arenaSt = { k: '', m: {} };
  // בזמן קרב הטבלה מתעדכנת לבד: בדיקה כל 20 שניות כשהדף פתוח
  setInterval(function () { if (!document.hidden) loadLive(); }, 20000);
  function fromFile() { return fetch('club.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }
  function load() {
    if (GEN) return Promise.resolve().then(fire);
    return fromSupabase().then(function (d) { return d || fromFile(); }).then(function (d) {
      if (d && d.v === 1 && Array.isArray(d.events)) { pub = d; club = applyLive(d, liveRows); lsSet(LS.club, JSON.stringify(d));
        // פרסום חדש מכלי הבקרה מבטל מצבי בדיקה ("נקי"/"דמה") שנשארו בדפדפן, כדי שתראו מיד את מה שפרסמתם
        var stamp = d.updated || JSON.stringify(d).length + ''; if (lsGet('ptc_seen_pub') !== stamp) { lsSet('ptc_seen_pub', stamp); lsSet('ptc_demo', null); lsSet('ptc_empty', null); } }
      return resolveMe();
    }).catch(function () { return resolveMe(); }).then(fire).then(loadLive).then(loadSpar).then(checkBan);
  }

  var DAY = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];
  // שם הבודק נכנס לטופס מראש (במקום מייל), כדי שהבקרה תדע של מי הטופס. בלי שם ציבורי: גם #ארבע אחרונות של המזהה
  function testerName() { var m = club.members.find(function (x) { return x.p === myId; }); if (!m) return ''; return m.n === 'חבר המועדון' ? m.n + ' #' + String(myId).slice(-4) : m.n; }
  function withCode(u) { var n = u && myId ? testerName() : ''; return n ? String(u).replace(/(entry\.\d+=)(NAME|%D7%A9%D7%9D|שם)(?=&|#|$)/i, '$1' + encodeURIComponent(n)) : u; }
  // הודעות קופצות (נערמות בפינה, נעלמות לבד)
  function toastBox() {
    var c = document.getElementById('ptc-toasts'); if (c) return c;
    c = document.createElement('div'); c.id = 'ptc-toasts'; c.setAttribute('role', 'status'); c.setAttribute('aria-live', 'polite');
    c.style.cssText = 'position:fixed;z-index:150;bottom:24px;inset-inline-start:24px;display:flex;flex-direction:column-reverse;gap:14px;max-width:min(420px,calc(100vw - 48px));direction:rtl';
    var st = document.createElement('style');
    st.textContent = '#ptc-toasts .tt{padding:16px 20px;background:#1a1712;border:2px solid var(--c,#9bd27a);box-shadow:6px 7px 0 rgba(0,0,0,.5);color:#efe6d4;font:500 16px/1.45 "Frank Ruhl Libre",serif;transform:rotate(-1deg);cursor:pointer;animation:ptcT .5s cubic-bezier(.2,.9,.3,1.2) both}'
      + '#ptc-toasts .tt h4{margin:0;font:400 22px "Rubik Dirt",sans-serif;color:var(--c,#9bd27a)}#ptc-toasts .tt .n{margin-top:6px;font:400 26px "Rubik Dirt",sans-serif;color:#d9a93f}'
      + '#ptc-toasts .tt a{display:inline-block;margin-top:12px;padding:8px 16px;background:#d9a93f;color:#14110f;font:400 18px "Rubik Dirt",sans-serif;text-decoration:none;box-shadow:3px 3px 0 #14110f}#ptc-toasts .tt a:hover{transform:translate(-2px,-2px);box-shadow:5px 5px 0 #14110f}'
      + '@keyframes ptcT{from{opacity:0;transform:translateY(24px) rotate(-1deg)}to{opacity:1;transform:rotate(-1deg)}}@media (prefers-reduced-motion:reduce){#ptc-toasts .tt{animation:none}}';
    document.head.appendChild(st); document.body.appendChild(c); return c;
  }
  function toast(c, title, body, pts, link, ms) {
    var t = document.createElement('div'); t.className = 'tt'; t.style.setProperty('--c', c);
    var h = document.createElement('h4'); h.textContent = title; t.appendChild(h);
    if (body) { var p = document.createElement('div'); p.style.marginTop = '4px'; p.textContent = body; t.appendChild(p); }
    if (pts) { var n = document.createElement('div'); n.className = 'n'; n.innerHTML = '<bdi dir="ltr">+' + (+pts) + '</bdi> נקודות'; t.appendChild(n); }
    if (link) { var a = document.createElement('a'); a.href = link[1]; a.textContent = link[0]; a.onclick = function (e) { e.stopPropagation(); }; t.appendChild(a); }
    t.onclick = function () { t.remove(); }; toastBox().appendChild(t); setTimeout(function () { if (t.parentNode) t.remove(); }, ms || 9000);
  }
  function domReady(fn) { if (!document.body || document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn, { once: true }); else fn(); }
  function formName(fid) { var f = club.forms.find(function (x) { return x.id === fid; }); var g = f && /·\s*(.+)$/.exec(f.label || ''); var e = f && ev(f.e); return g ? g[1] : e ? e.name : 'הקרב'; }
  // דוח הגיע למפתח, או שהמפתח דירג אותו (הנקודות עלו). כל שינוי מוצג פעם אחת
  function dlvToast() {
    if (judgeView()) return; domReady(function () {
      var seen = {}; try { seen = JSON.parse(lsGet('ptc_dlv_seen') || '{}'); } catch (e) {}
      var arrived = [], rated = [], done = {};
      (spots.dlv || []).forEach(function (d) {
        var was = seen[d.f], pts = d.pts || 0; seen[d.f] = pts; var nm = formName(d.f); if (done[nm]) return;
        if (was === 1) return; if (was == null) { done[nm] = 1; arrived.push([nm, pts]); }
        else if (pts > was) { done[nm] = 1; rated.push([nm, pts - was]); }
      });
      lsSet('ptc_dlv_seen', JSON.stringify(seen));
      if (arrived.length) toast('#9bd27a', 'הדוח שלך הגיע למפתח', arrived.map(function (x) { return x[0]; }).join(', ') + '. מה שכתבת עבר אליו, בלי השם שלך.', arrived.reduce(function (a, x) { return a + x[1]; }, 0));
      if (rated.length) toast('#d9a93f', 'המפתח דירג את מה שכתבת', rated.map(function (x) { return x[0]; }).join(', ') + '. מה שמצאת שווה לו יותר.', rated.reduce(function (a, x) { return a + x[1]; }, 0));
    });
  }
  // הנקודות בטבלה עלו מאז הביקור הקודם: הבר והמספר עולים בהדרגה, ואם עלית מקום בטבלה, אומרים
  // השורה שלי בטבלה: לפי המזהה (פרסום חדש), ואם הטבלה פורסמה לפני שהיה מזהה, לפי השם
  function myRow() {
    var me = club.members.find(function (x) { return x.p === myId; }); if (!me || !club.board || !club.board.players) return null;
    var L = club.board.players, byId = L.some(function (x) { return x.p; });
    return (byId ? L.find(function (x) { return x.p === myId; }) : L.find(function (x) { return x.n === me.n; })) || null;
  }
  function myScore() {
    var row = myRow(); if (!row) return null;
    var list = club.board.players.slice().sort(function (a, b) { return (b.s || 0) - (a.s || 0); });
    return { p: row.s || 0, pl: list.indexOf(row) + 1 };
  }
  // המצב שלי מול ערב אחד. מקור אחד לכל הדפים (בית, קרבות, פרופיל), כדי שלא יסתרו זה את זה.
  // k: open-week | dev | live | played | selected | pending | declined | past | closed | open
  var CLOSE_H = 72;
  function startOf(e) { return new Date((e.date || '2999-01-01') + 'T' + (e.time || '20:00')).getTime(); }
  function localToday() { return nowIso().slice(0, 10); }
  var LBL = { 'open-week': 'ספארינג', dev: 'המשחק שלך בקרב', live: 'עכשיו בזירה', played: 'הופעת', selected: 'שובצת', pending: 'ביקשת מקום', declined: 'לא הפעם', past: 'הסתיים', closed: 'ההרשמה נסגרה', open: 'פתוח להרשמה' };
  // תוצאות מוצגות רק אחרי שהקרב התחיל. בתצוגת שופט (?as / ?tools) גם לפני, כדי לבדוק
  function hasRes(e) { return !!(e && e.res) && (Date.now() >= startOf(e) || judgeView()); }
  // ספארינג (16.12): שלב אחד לכל האתר, באותו חישוב כמו השרת (sparring_is_open): פתוח מיום הפתיחה ועד לפני יום 7, לפי שעון ירושלים
  function jlmToday() { try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); } catch (x) { return localToday(); } }
  function addDays(iso, n) { var d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  // soon: עוד לא נפתח · open: השבוע שלו · closed: נגמר ומחכה לדירוג המפתח · done: יש תוצאות
  function sparPhase(e) { if (!e || !e.date) return 'soon'; var t = jlmToday(); if (t < e.date) return 'soon'; if (t < addDays(e.date, 7)) return 'open'; return hasRes(e) ? 'done' : 'closed'; }
  function myEvent(eid) {
    var e = ev(eid); if (!e) return null;
    var now = Date.now(), st = startOf(e), closeAt = st - CLOSE_H * 36e5, today = localToday();
    var ps = myId ? club.parts.filter(function (p) { return p.e === eid && p.m === myId; }) : [];
    var dev = ps.some(function (p) { return p.as === 'dev'; }), t = ps.find(function (p) { return p.as !== 'dev'; });
    // ערב שהשופט הזין לו תוצאות נחשב ערב שהיה, גם אם התאריך עוד לא עבר
    var R = hasRes(e), req = (spots.mine || {})[eid] || null, past = e.date < today || R, started = now >= st || R;
    var k;
    if (e.open) k = 'open-week';
    else if (dev) k = 'dev';
    else if (t || req === 'approved') k = past || (t && t.st === 'played') ? 'played' : started ? 'live' : 'selected';
    else if (req === 'pending') k = past || started ? 'past' : 'pending';
    else if (req === 'declined') k = 'declined';
    else if (past || started) k = 'past';
    else if (now >= closeAt) k = 'closed';
    else k = 'open';
    return { k: k, label: LBL[k], prio: (spots.prio || []).indexOf(eid) >= 0, req: req, as: dev ? 'dev' : t || req === 'approved' ? 'tester' : null, start: st, closeAt: closeAt, canRequest: k === 'open', canCancel: k === 'pending' && now < closeAt };
  }
  function gainSeen() { try { return JSON.parse(lsGet('ptc_pts_seen') || 'null'); } catch (e) { return null; } }
  var gainDone = false;
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function runGain() {
    if (gainDone || judgeView() || club.demo || GEN || !myId) return; var cur = myScore(); if (!cur) return; gainDone = true;
    var was = gainSeen(); gainFrom(); lsSet('ptc_pts_seen', JSON.stringify(cur));
    if (!was || cur.p <= was.p) return;
    domReady(function () { setTimeout(function () {
      var root = document.documentElement; root.classList.add('ptc-gain'); var D = 1800;
      document.querySelectorAll('[data-gain-from]').forEach(function (el) {
        var prop = el.getAttribute('data-gain-prop') || 'width', to = el.style.getPropertyValue(prop), from = el.getAttribute('data-gain-from'); if (!to || from === to) return;
        el.style.transition = 'none'; el.style.setProperty(prop, from); void el.offsetWidth;
        el.style.transition = (prop.indexOf('--') === 0 ? 'width' : prop) + ' ' + D + 'ms cubic-bezier(.65,0,.35,1)'; el.style.setProperty(prop, to);
      });
      var nums = document.querySelectorAll('[data-gain-num]'), t0 = performance.now();
      (function tick(now) { var k = Math.min(1, (now - t0) / D), v = Math.round(was.p + (cur.p - was.p) * ease(k)); nums.forEach(function (n) { n.textContent = v; }); if (k < 1) requestAnimationFrame(tick); })(t0);
      var up = was.pl && cur.pl < was.pl, tbl = /V3Table/.test(location.pathname) ? null : ['לטבלה ←', 'V3Table.html'];
      if (up) toast('#ff4f8b', 'עלית למקום ' + cur.pl + ' בטבלה', 'עקפת ' + (was.pl - cur.pl === 1 ? 'שחקן אחד' : (was.pl - cur.pl) + ' שחקנים') + ' מאז הביקור הקודם.', cur.p - was.p, tbl, 11000);
      else toast('#d9a93f', 'עלית בנקודות', null, cur.p - was.p);
    }, 700); });
  }
  var gainMemo; function gainFrom() { if (gainMemo !== undefined) return gainMemo; var c = myScore(); if (!c) return null; var w = gainSeen(); gainMemo = w && c.p > w.p && !judgeView() && !club.demo ? w.p : null; return gainMemo; }
  function short(iso) { if (!iso) return ''; var p = iso.slice(0, 10).split('-'); return (+p[2]) + '.' + (+p[1]); }
  function nowIso() { var d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); }
  function ev(id) { return club.events.find(function (x) { return x.id === id; }); }
  function audience(f) {
    return club.parts.filter(function (p) { return p.e === f.e && (p.st === 'selected' || p.st === 'played') && (f.for === 'all' || (f.for === 'devs') === (p.as === 'dev')); }).map(function (p) { return p.m; });
  }
  var PTC = {
    gainFrom: function () { return gainFrom(); },
    isDemo: function () { return !!club.demo; },
    events: function () { return club.demo ? null : club.events.slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; }); },
    board: function () { return club.demo || !club.board ? null : (club.board.players || []); },
    // טבלת העונה: נפרדת, רק ערבים מתאריך הפתיחה. הדרגה וההתקדמות נשארות לפי כל הזמנים
    seasonBoard: function () { return club.demo || !club.board || !PTC.seasonOpen() ? null : (club.board.season || []); },
    members: function () { return club.demo ? null : club.members.map(function (m) { return m.n; }); },
    updated: function () { return club.updated || ''; },
    me: function () { var m = club.members.find(function (x) { return x.p === myId; }); return m ? { id: m.p, name: m.n } : null; },
    hasToken: function () { return !!GEN || !!lsGet(LS.tok); },
    isGen: function () { return !!GEN; },
    isDraft: function () { return DRAFT; },
    // הזירה החיה: כרטיס כניסה לפי הקוד האישי, פסיקות, ונקודות הלייב של קרב אחד
    arenaTicket: function (e, rc) { var tok = myTok(); if (DRAFT) { draftBlocked(); return Promise.resolve({ error: 'draft' }); } if (!tok || GEN) return Promise.resolve({ error: 'not_member' });
      return fetch('/api/arena', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(rc ? { tok: tok, e: e, rc: 1 } : { tok: tok, e: e }) })
        .then(function (r) { return r.json().catch(function () { return { error: 'network' }; }); }).catch(function () { return { error: 'network' }; }); },
    arenaBuilds: function (e) { var tok = myTok(); return tok && !GEN ? rpc('arena_builds', { p_tok: tok, p_event: e }).then(function (d) { return d || { error: 'network' }; }) : Promise.resolve({ error: 'not_member' }); },
    rule: function (e, pid, kind) { var tok = myTok(); return tok ? rpc('arena_rule', { p_tok: tok, p_event: e, p_pid: pid, p_kind: kind }).then(function (d) { loadLive(); return d || { error: 'network' }; }) : Promise.resolve({ error: 'not_member' }); },
    unrule: function (id) { var tok = myTok(); return tok ? rpc('arena_unrule', { p_tok: tok, p_id: id }).then(function (d) { loadLive(); return d || { error: 'network' }; }) : Promise.resolve({ error: 'not_member' }); },
    rulings: function (e) { return fetch(SB.split('/rest/')[0] + '/rest/v1/arena_rulings?select=id,pid,kind,by_pid,at,void&order=id&event_id=eq.' + encodeURIComponent(e), { cache: 'no-store', headers: { apikey: SB_KEY } })
        .then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; }); },
    // ספארינג: מצב לכל משחק (מכסה, נתפסו, גישה) והמצב שלי. null אם השופט עוד לא הגדיר
    spar: function (e) { var G = spar.board.filter(function (r) { return r.event_id === e; }); if (!G.length) return null;
      var games = G.map(function (r) { var m = spar.mine.find(function (x) { return x.event_id === e && x.game === r.game; }) || null;
        var fo = !!(m && m.opened_at && Date.now() < new Date(m.form_until).getTime());
        return { game: r.game, access: r.access, cap: r.cap, taken: r.taken, requested: r.requested, mine: m, status: m ? m.status : '', formOpen: fo, formUntil: m && m.form_until }; });
      return { games: games, cap: games.reduce(function (a, g) { return a + g.cap; }, 0), taken: games.reduce(function (a, g) { return a + g.taken; }, 0),
        access: games.every(function (g) { return g.access === 'invite'; }) ? 'invite' : games.every(function (g) { return g.access === 'open'; }) ? 'open' : 'mixed' }; },
    sparClaim: function (e, g) { var tok = myTok(); if (!tok) return Promise.resolve({ error: 'not_member' });
      return rpc('sparring_claim', { p_tok: tok, p_event: e, p_game: g }).then(function (d) { spar.k = ''; return loadSpar().then(function () { return d || { error: 'network' }; }); }); },
    sparCancel: function (e, g) { var tok = myTok(); if (!tok) return Promise.resolve({ error: 'not_member' });
      return rpc('sparring_cancel', { p_tok: tok, p_event: e, p_game: g }).then(function (d) { spar.k = ''; return loadSpar().then(function () { return d || { error: 'network' }; }); }); },
    // פותח את הבילד או את הטופס בלשונית חדשה. החלון נפתח מיד, כדי שהדפדפן לא יחסום אותו
    // לקחת מקום ולפתוח את הבילד באותה לחיצה. בהזמנה: נשאר בבקשה
    sparTake: function (e, g) { var w = null; try { w = window.open('', '_blank'); } catch (x) {}
      return PTC.sparClaim(e, g).then(function (d) { if (d && d.ok && d.status === 'taken') return PTC.sparGo(e, g, 'build', w); if (w) w.close(); return d; }); },
    sparGo: function (e, g, what, pre) { var tok = myTok(); if (!tok) return Promise.resolve({ error: 'not_member' });
      var w = pre || null; if (!w) try { w = window.open('', '_blank'); } catch (x) {}
      return rpc('sparring_open', { p_tok: tok, p_event: e, p_game: g }).then(function (d) {
        var u = d && d.ok ? (what === 'form' ? d.form : d.build) : null;
        if (u && what === 'form' && d.name) u = String(u).replace(/(entry\.\d+=)(NAME|%D7%A9%D7%9D|שם)(?=&|#|$)/i, '$1' + encodeURIComponent(d.name));
        if (u) { if (w) w.location.href = u; else location.href = u; } else if (w) w.close();
        spar.k = ''; loadSpar(); return d || { error: 'network' }; }); },
    myDevEvents: function () { if (club.demo || !myId) return []; return (club.parts || []).filter(function (x) { return x.m === myId && x.as === 'dev'; }).map(function (x) { return club.events.find(function (e) { return e.id === x.e; }); }).filter(Boolean); },
    // חדשות (10.12): דברים שקרו לי ועוד לא ראיתי. "נראה" נשמר בדפדפן, לכל חבר בנפרד, ומתאפס רק כשנפתחת תיבת המשימות או רשימת "מה חדש"
    news: function () {
      if (!myId) return [];
      var seen = {}; try { (JSON.parse(lsGet('ptc_seen_' + myId) || '[]') || []).forEach(function (k) { seen[k] = 1; }); } catch (e) {}
      var out = [], add = function (key, k, t, sub, href) { out.push({ key: key, k: k, t: t, s: sub, href: href, unseen: !seen[key] }); };
      PTC.formsFor().forEach(function (f) {
        if (f.dlv) add('dlv|' + f.id + '|' + f.pts, 'דוח', 'הדוח שלך הגיע למפתח' + (f.pts ? ' · +' + f.pts + ' נק׳' : ''), f.event + (f.game ? ' · ' + f.game : ''), 'V3Profile.html#forms');
        else if (f.sent) add('sent|' + f.id, 'טופס', 'הטופס שלך התקבל', f.event + (f.game ? ' · ' + f.game : '') + ' · המפתח מדרג', 'V3Profile.html#forms');
      });
      (PTC.myUpcoming ? PTC.myUpcoming() : []).forEach(function (x) { var k = x.s.k, e = x.e;
        if (k === 'selected') add('req|' + e.id + '|selected', 'שיבוץ', 'שובצת לקרב', e.name, 'V3Fights.html#ev-' + e.id);
        else if (k === 'live') add('req|' + e.id + '|live', 'זירה', 'הקרב שלך התחיל', e.name, 'V3Arena.html');
        else if (k === 'declined') add('req|' + e.id + '|declined', 'בקשה', 'לא הפעם · קיבלת כרטיס עדיפות', e.name, 'V3Fights.html#ev-' + e.id);
        else if (k === 'dev') add('req|' + e.id + '|dev', 'משחק', 'המשחק שלך בלוח הקרבות', e.name + (e.games && e.games.length ? ' · ' + e.games.join(', ') : ''), 'V3Fights.html#ev-' + e.id); });
      (spar.mine || []).forEach(function (c) { var e = club.events.find(function (x) { return x.id === c.event_id; }) || {};
        if (c.status === 'approved') add('spar|' + c.event_id + '|' + c.game + '|approved', 'ספארינג', 'קיבלת מקום ב־' + c.game, e.name || 'ספארינג', 'V3Fights.html#ev-' + c.event_id);
        else if (c.status === 'declined') add('spar|' + c.event_id + '|' + c.game + '|declined', 'ספארינג', 'הפעם לא נמצא מקום ב־' + c.game, e.name || 'ספארינג', 'V3Fights.html#ev-' + c.event_id); });
      if (inbox.unread) out.push({ key: 'inbox|' + inbox.msgs.reduce(function (a, m) { return Math.max(a, m.id); }, 0), k: 'שופט', t: inbox.unread === 1 ? 'הודעה חדשה מהשופט' : inbox.unread + ' הודעות חדשות מהשופט', s: 'בערוץ האישי שלך בצ׳אט', href: 'V3Chat.html#me', unseen: true });
      // טפסים שמחכים לדירוג שלי מופיעים כמשימה (tasksFor), לא כחדשה, כדי לא להופיע פעמיים
      return out.reverse();
    },
    inbox: function () { return inbox; },
    // מסמן כנקרא כשהחבר פותח את הערוץ. בתצוגה דרך כלי הבקרה (?as=) לא מסמנים, כדי שהשופט לא "יקרא" במקום החבר
    inboxSeen: function () {
      var tok = myTok(); if (!tok || !inbox.unread) return Promise.resolve();
      var top = inbox.msgs.reduce(function (a, m) { return Math.max(a, m.id); }, 0);
      inbox.msgs.forEach(function (m) { m.read = true; }); inbox.unread = 0; fire();
      if (asView()) { ssSet('ptc_inbox_as', String(top)); return Promise.resolve(); }
      return rpc('inbox_seen', { p_tok: tok, p_upto: top });
    },
    inboxAsView: function () { return asView(); },
    // פנקס השופט (14.12): השופט שולח הודעה אישית לחבר וקורא מה נשלח לו. השרת בודק שהשולח שופט
    inboxSend: function (pid, text) { var tok = myTok(); return tok ? rpc('inbox_send', { p_tok: tok, p_pid: pid, p_text: text }).then(function (d) { return d || { ok: false, err: 'network' }; }) : Promise.resolve({ ok: false, err: 'not_member' }); },
    inboxThread: function (pid) { var tok = myTok(); return tok ? rpc('inbox_thread', { p_tok: tok, p_pid: pid }).then(function (d) { return d || { ok: false, err: 'network' }; }) : Promise.resolve({ ok: false, err: 'not_member' }); },
    newsUnseen: function () { return PTC.news().filter(function (n) { return n.unseen; }).length; },
    markNewsSeen: function (only) { if (!myId) return; var ks = PTC.news().filter(function (n) { return n.unseen && (!only || only(n)); }).map(function (n) { return n.key; }); if (!ks.length) return; var old = []; try { old = JSON.parse(lsGet('ptc_seen_' + myId) || '[]') || []; } catch (e) {}
      var all = old.concat(ks.filter(function (k) { return old.indexOf(k) < 0; })).slice(-400); lsSet('ptc_seen_' + myId, JSON.stringify(all)); fire(); },
    devForms: function () { return devF.list || []; },
    devWaiting: function () { return (devF.list || []).filter(function (f) { return !f.r; }).length; },
    devRate: function (id, h1, h2) { var tok = myTok(); if (!tok || GEN) return Promise.resolve({ error: 'not_member' });
      return rpc('dev_rate', { p_tok: tok, p_id: id, p_help: h1, p_help2: h2 }).then(function (d) { devF.k = ''; return loadDevF().then(function () { return d || { error: 'network' }; }); }); },
    myWarnings: function () { var tok = myTok(); return tok && !GEN ? rpc('my_warnings', { p_tok: tok }) : Promise.resolve(null); },
    liveFor: function (e) { return liveRows.filter(function (r) { return r.event_id === e; }); },
    refreshLive: function () { return loadLive(); },
    // החלק של הטופס בקרב חי (20.12): מה שכלי הבקרה פרסם לחבר בקרב הזה, לפני שהאתר מוסיף את נקודות הזירה. w = המפתח דירג
    formPart: function (e, pid) { var h = pub && pub.hist && pub.hist[pid], v = h ? h[e] : null; return v == null ? null : typeof v === 'number' ? { s: v } : v; },
    // מצב הקרב השמור: {phase, clk, updated_at} או null אם המנחה עוד לא פתח
    arenaState: function (e) { return arenaSt.m[e] || null; },
    setArenaState: function (e, phase, clk) { var tok = myTok(); if (!tok) return Promise.resolve({ error: 'not_member' });
      return rpc('arena_set_state', { p_tok: tok, p_event: e, p_phase: phase, p_clk: clk || null }).then(function (d) { if (d && d.ok) { arenaSt.m[e] = { event_id: e, phase: d.phase, clk: d.clk, updated_at: d.at }; arenaSt.k = ''; } return d || { error: 'network' }; }); },
    // הפינות בקרב: רק מי ששובץ. שם רק למי שמופיע בטבלה הציבורית, אחרת "חבר המועדון"
    lineup: function (eid) { if (club.demo) return []; var pub = {}; ((club.board && club.board.players) || []).forEach(function (x) { if (x.p) pub[x.p] = x.n; });
      return (club.parts || []).filter(function (p) { return p.e === eid && (p.st === 'selected' || p.st === 'played'); }).map(function (p) { return { as: p.as, n: pub[p.m] || 'חבר המועדון', c: +p.c || 0 }; }); },
    // מספר הפינה מהשיבוץ בכלי הבקרה (14.12). 0 = אין
    cornerOf: function (eid, pid) { var x = (club.parts || []).find(function (q) { return q.e === eid && q.m === pid && q.as === 'tester'; }); return (x && +x.c) || 0; },
    memberName: function (p) { var m = club.members.find(function (x) { return x.p === p; }); return m ? m.n : null; },
    demoFeed: function () { return GEN ? GEN.rpc('chat_feed') : null; },
    short: short,
    formsFor: function () {
      if (!myId || (window.PTCT && PTCT.empty('me'))) return [];
      var now = nowIso();
      var today = now.slice(0, 10);
      var isSp = function (e) { return !!e && (!!e.open || (e.type || 'jab') === 'open'); };
      return club.forms.filter(function (f) { var e = ev(f.e); if (!club.demo && !GEN && isSp(e)) return spar.mine.some(function (m) { return m.event_id === f.e && (m.status === 'taken' || m.status === 'approved'); }); if (audience(f).indexOf(myId) < 0) return false; if (club.demo || !e) return true; return f.when === 'before' ? e.date >= today : e.date <= today; }).map(function (f) {
        var e = ev(f.e) || {}; var s = (spots.sent || []).indexOf(f.id) >= 0; // רק מה שהגיע בפועל לגיליון התשובות
        var dl = (spots.dlv || []).find(function (x) { return x.f === f.id; });
        var closed = !!(f.closes && f.closes < now);
        var gOne = (e.games || []).length === 1 ? e.games[0] : (f.label.split(' · ')[1] || ''), opened = !s && !dl && !!sent[f.id];
        return { id: f.id, e: f.e, g: gOne, opened: opened, openedAt: opened ? sent[f.id] : '', when: f.when || 'after', url: f.url ? withCode(f.url) : 'V3Arena.html#open', label: f.label, event: e.name, game: (e.games || []).join(', '), type: isSp(e) ? 'open' : 'fight',
          date: isSp(e) && !closed ? 'עכשיו' : short(e.date), closes: f.closes ? DAY[new Date(f.closes).getDay()] + ' ' + short(f.closes) + ' · ' + f.closes.slice(11, 16) : '',
          sent: !!s || !!dl, dlv: !!dl, pts: dl ? dl.pts : 0, closed: closed, sortKey: (s ? '1' : '0') + (f.closes || '9999') };
      }).sort(function (a, b) { return a.sortKey < b.sortKey ? -1 : 1; });
    },
    tasksFor: function () {
      var w = PTC.devWaiting(), dv = w ? [{ k: 'דירוג', t: w === 1 ? 'טופס אחד מחכה לדירוג שלך' : w + ' טפסים מחכים לדירוג שלך', s: 'על המשחק שלך · עד 48 שעות', href: 'V3Profile.html#rate', hot: true }] : [];
      return dv.concat(PTC.formsFor().filter(function (f) { return !f.sent && !f.closed; }).map(function (f, i) {
        return { k: 'טופס', t: f.event + (f.game ? ' · ' + f.game : ''), s: f.label + (f.closes ? ' · נסגר ' + f.closes : ''), href: 'V3Profile.html#forms', hot: !w && i === 0 && !!f.closes };
      }));
    },
    // "שלחתי" נשמר רק בדפדפן של החבר. מי שלח באמת, כלי הבקרה יודע מגיליון התשובות.
    markSent: function (formId, _m, on) { if (on) sent[formId] = nowIso(); else delete sent[formId]; lsSet(LS.sent, JSON.stringify(sent)); fire(); },
    logout: function () { lsSet(LS.tok, null); lsSet(LS.mid, null); ssSet('ptc_as', null); try { localStorage.removeItem('ptc_tools'); } catch (x) {} myId = null; gate(true, 'out'); },
    forget: function () { lsSet(LS.tok, null); lsSet(LS.mid, null); myId = club.demo ? 'm1' : null; fire(); },
    spots: function () { return spots; },
    myRow: function () { return myRow(); },
    myHist: function () { return myId && !club.demo ? (club.hist || {})[myId] || null : null; },
    // יש כרטיס, והוא לא תפוס בבקשה פתוחה אחרת
    cardFree: function () { return !!spots.card && !(spots.prio || []).some(function (id) { return (spots.mine || {})[id] === 'pending'; }); },
    myEvent: myEvent,
    // כמה קרבות עוד בלוח (לא ספארינג, לא כאלה שכבר יש להם תוצאות). null בדמה
    fightsLeft: function () { if (club.demo) return null; var t = localToday(); return club.events.filter(function (e) { return (e.type || 'jab') !== 'open' && e.date >= t && !hasRes(e); }).length; },
    // עונה 1 נפתחת כשיש מספיק חברים (ים, 6.12: 20). עד אז רק טבלת כל הזמנים. בעתיד הדגל יגיע מכלי הבקרה (club.season)
    seasonOpen: function () { return !!(club.season && club.season.open); },
    seasonGoal: function () { return (club.season && club.season.min) || 20; },
    memberCount: function () { return (club.members || []).length; },
    seasonToGo: function () { return Math.max(0, PTC.seasonGoal() - PTC.memberCount()); },
    seasonLeft: function () { if (!PTC.seasonOpen()) { var k = PTC.seasonToGo(); return k === 0 ? 'נפתחת בקרוב' : k === 1 ? 'עוד חבר אחד לפתיחה' : 'עוד ' + k + ' חברים לפתיחה'; } var n = PTC.fightsLeft(), en = club.season && club.season.end ? ' · עד ' + club.season.end.split('-').slice(1).reverse().map(Number).join('.') : ''; return (n == null ? 'נשארו 3 קרבות' : n === 0 ? 'אין כרגע קרבות בלוח' : n === 1 ? 'עוד קרב אחד בלוח' : 'עוד ' + n + ' קרבות בלוח') + en; },
    hasRes: function (e) { return hasRes(e); },
    sparPhase: function (e) { return sparPhase(e); }, sparToday: function () { return jlmToday(); }, sparCloseDay: function (e) { return e && e.date ? addDays(e.date, 6) : ''; },
    // כרטיס עדיפות: "לא הפעם" בקרב, ואחריו לא שובצתי לאף קרב מאוחר יותר. אותו רעיון כמו בכלי הבקרה (שם לפי זמן ההחלטה)
    hasPriority: function () {
      if (!myId || club.demo) return false;
      if (typeof spots.card === 'boolean') return spots.card; // מהשרת: יש כרטיס שעוד לא נוצל
      var S = club.events.map(function (e) { return { e: e, s: myEvent(e.id) }; });
      return S.some(function (d) { return d.s && d.s.k === 'declined' && !S.some(function (a) { return a.s && ['selected', 'live', 'played'].indexOf(a.s.k) >= 0 && a.e.date > d.e.date; }); });
    },
    // הערבים שלי שעוד לפניי (בקשה, שיבוץ, משחק שלי). מה שעבר נמצא ברקורד
    myUpcoming: function () {
      if (!myId || club.demo) return [];
      return club.events.map(function (e) { return { e: e, s: myEvent(e.id) }; })
        .filter(function (x) { return x.s && ['pending', 'selected', 'declined', 'dev', 'live'].indexOf(x.s.k) >= 0; })
        .sort(function (a, b) { return a.s.start - b.s.start; });
    },
    // הרקורד: ערבים שבהם הופעתי (כבודק או כמפתח), מהחדש לישן. הנקודות לכל ערב מגיעות מכלי הבקרה (אותו חישוב כמו בטבלה)
    myRecord: function () {
      if (!myId || club.demo) return [];
      var dl = spots.dlv || [];
      return club.events.map(function (e) { return { e: e, s: myEvent(e.id) }; })
        .filter(function (x) { return x.s && (x.s.k === 'played' || (x.s.k === 'dev' && x.e.date < localToday()) || (x.s.k === 'open-week' && x.s.as)); })
        .sort(function (a, b) { return b.s.start - a.s.start; })
        .map(function (x) {
          var rated = dl.some(function (d) { return String(d.f).indexOf(x.e.id + '-') === 0; });
          var H = (club.hist || {})[myId], v = H ? H[x.e.id] : undefined, o = v == null ? {} : typeof v === 'number' ? { s: v } : v;
          var pts = H ? (v == null ? null : o.s != null ? o.s : 0) : null; // אין שורה לערב הזה = עוד לא דורג // בלי hist = פורסם בגרסה ישנה של כלי הבקרה
          var top = x.e.top || [], pl = top.findIndex(function (t) { return t.p === myId; });
          return { id: x.e.id, date: x.e.date, name: x.e.name, type: x.e.type || 'jab', games: x.e.games || [], as: x.s.as, pts: pts, rated: rated || hasRes(x.e), cw: !!x.e.cw && x.e.cw === myId, b: o.b || 0, g: o.g || 0, k: o.k || 0, w: o.w || 0, a: o.a || 0, place: pl >= 0 ? pl + 1 : 0 };
        }).concat((function () { var H = (club.hist || {})[myId]; return H && H.adj ? [{ id: 'adj', isAdj: true, date: '', name: 'תיקון ניקוד של השופט', type: '', games: [], as: 'tester', pts: H.adj, rated: true, b: 0, g: 0, k: 0, w: 0, a: 0, place: 0 }] : []; })());
    },
    // ההתאמה שלי לערב: {fit, g, p, x, inc} או null (אורח, או שהשופט עוד לא פרסם)
    fit: function (id) { return fits[id] || null; },
    reqCount: function (eid) { return +((spots.counts || {})[eid] || 0); },
    // on=true: לבקש מקום, false: לבטל. מחזיר {ok} או {ok:false, err: not_member | closed | no_event | network}
    // הכתר: השופט נותן אותו על הופעת הערב. החבר בוחר לפני קרב להשתמש בו, ונקודות הטופס שלו בקרב הזה מוכפלות. פעם אחת בעונה
    crowns: function () { return +spots.crowns || 0; },
    crownFree: function () { return !!spots.crownFree; },
    crownOn: function (eid) { return (spots.crowned || []).indexOf(eid) >= 0; },
    setCrown: function (eventId, on) {
      var tok = myTok(); if (!tok) return Promise.resolve({ ok: false, err: 'not_member' });
      return rpc('crown_set', { p_event: eventId, p_tok: tok, p_on: on !== false }).then(function (d) { if (!d) return { ok: false, err: 'network' }; return loadSpots().then(function () { return d; }); });
    },
    requestSpot: function (eventId, on, prio) {
      var tok = myTok(); if (!tok) return Promise.resolve({ ok: false, err: 'not_member' });
      return rpc('request_spot', { p_event: eventId, p_tok: tok, p_on: on !== false, p_prio: !!prio }).then(function (d) { if (!d) return { ok: false, err: 'network' }; return loadSpots().then(function () { return d; }); });
    },
    reload: load,
    // ההגדרות של החבר (שם, ז'אנרים, פלטפורמות, טבלה, שידור): נשמרות בשרת, וכלי הבקרה מחיל אותן
    myPrefs: function () { var tok = myTok(); return tok ? rpc('my_prefs', { p_tok: tok }).then(function (d) { return d || { ok: false, err: 'network' }; }) : Promise.resolve({ ok: false, err: 'not_member' }); },
    setPrefs: function (p) { var tok = myTok(); return tok ? rpc('set_my_prefs', { p_tok: tok, p: p }).then(function (d) { return d || { ok: false, err: 'network' }; }) : Promise.resolve({ ok: false, err: 'not_member' }); },
    // הגשת משחק: נשמרת בשרת ומגיעה לכלי הבקרה. רק חבר מזוהה
    submitGame: function (p) { var tok = myTok(); if (!tok) return Promise.resolve({ ok: false, err: 'not_member' }); return rpc('submit_game', { p_tok: tok, p: p }).then(function (d) { return d || { ok: false, err: 'network' }; }); },
    // קפסולה לפוסטר: חותכים ל־460:215 במרכז (כמו המסגרת בפוסטר), מקטינים ל־WebP, ומעלים עם כרטיס חד־פעמי מהשרת
    uploadCap: function (file) { var tok = myTok(); if (!tok) return Promise.resolve({ ok: false, err: 'not_member' });
      if (!file || !/^image\/(png|jpe?g|webp)$/i.test(file.type)) return Promise.resolve({ ok: false, err: 'cap_type' });
      return new Promise(function (ok) { var u = URL.createObjectURL(file), im = new Image(); im.onerror = function () { ok({ ok: false, err: 'cap_type' }); };
        im.onload = function () { var W = 920, H = 430, r = W / H, sw = im.naturalWidth, sh = im.naturalHeight, cw = sw, ch = sw / r; if (ch > sh) { ch = sh; cw = sh * r; }
          var c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(im, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, W, H); URL.revokeObjectURL(u);
          c.toBlob(function (b) { if (!b) return ok({ ok: false, err: 'cap_type' });
            rpc('cap_ticket', { p_tok: tok }).then(function (t) { if (!t || !t.ok) return ok({ ok: false, err: (t && t.err) || 'network' });
              fetch(SB.split('/rest/')[0] + '/storage/v1/object/caps/' + t.path, { method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': 'image/webp' }, body: b })
                .then(function (r) { var th = document.createElement('canvas'); th.width = 460; th.height = 215; th.getContext('2d').drawImage(c, 0, 0, 460, 215); ok(r.ok ? { ok: true, path: t.path, preview: c.toDataURL('image/webp', .85), thumb: th.toDataURL('image/webp', .7), small: sw < 460 } : { ok: false, err: 'network' }); }).catch(function () { ok({ ok: false, err: 'network' }); }); }); }, 'image/webp', .86); };
        im.src = u; }); },
    mySubmissions: function () { var tok = myTok(); return tok ? rpc('my_submissions', { p_tok: tok }).then(function (d) { return Array.isArray(d) ? d : []; }) : Promise.resolve([]); },
    // הצ'אט על השרת: החבר מזוהה לפי הקוד מהקישור האישי. השרת בודק כל פעולה
    chat: {
      on: function () { return !club.demo && !!myId && !!myTok(); },
      feed: function () { var tok = myTok(); return tok ? rpc('chat_feed', { p_tok: tok }) : Promise.resolve(null); },
      post: function (ch, text) { return rpc('chat_post', { p_tok: myTok(), p_ch: ch, p_text: text }).then(function (d) { return d || { ok: false, err: 'network' }; }); },
      invite: function (ch, pids) { return rpc('chat_invite', { p_tok: myTok(), p_ch: ch, p_pids: pids }).then(function (d) { return d || { ok: false, err: 'network' }; }); },
      act: function (a, p) { return rpc('chat_act', { p_tok: myTok(), p_act: a, p: p || {} }).then(function (d) { return d || { ok: false, err: 'network' }; }); }
    }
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
  if (GEN) domReady(function () {
    var b = document.createElement('div'); b.id = 'ptc-gen'; b.setAttribute('role', 'status');
    b.style.cssText = 'position:relative;z-index:90;display:flex;gap:12px;align-items:center;justify-content:center;flex-wrap:wrap;padding:5px 12px;background:#d7ff3a;color:#0d100c;font:700 13px "Frank Ruhl Libre",serif;direction:rtl;text-align:center';
    b.innerHTML = '<span>הדגמה · נתונים מדומים, אתה ' + (club.members.find(function (m) { return m.p === myId; }) || {}).n + '</span><a href="?demo=0" style="color:#0d100c;border:2px solid #0d100c;padding:1px 10px;text-decoration:none">יציאה</a>';
    document.body.insertBefore(b, document.body.firstChild);
  });
  window.PTC = PTC;
  window.addEventListener('storage', function (e) { if (e.key === LS.sent) { try { sent = JSON.parse(e.newValue || '{}'); } catch (x) {} fire(); } });

  // שער המועדון: מי שאין לו קישור אישי תקף לא נכנס (המועדון פרטי). השופט עובר עם ?tools=1 או תצוגת ?as=.
  function judgeView() { try { return localStorage.getItem('ptc_tools') === '1' || !!ssGet('ptc_as') || /[?&](as|tools)=1?/.test(location.search); } catch (e) { return false; } }
  function gate(show, why) {
    var g = document.getElementById('ptc-gate');
    if (!show) { if (g) { g.remove(); document.documentElement.style.overflow = ''; } return; }
    if (!document.body) { document.addEventListener('DOMContentLoaded', function () { gate(show, why); }); return; }
    document.documentElement.style.overflow = 'hidden';
    if (!g) {
      g = document.createElement('div'); g.id = 'ptc-gate'; g.setAttribute('role', 'dialog'); g.setAttribute('aria-modal', 'true'); g.setAttribute('aria-label', 'המועדון פרטי');
      g.innerHTML = '<style>#ptc-gate{position:fixed;inset:0;z-index:200;display:grid;place-items:center;padding:24px;background:rgba(12,11,9,.95);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);color:#efe6d4;direction:rtl;overflow:auto}'
        + '#ptc-gate .in{width:min(1040px,100%);text-align:center}#ptc-gate .k{font:700 clamp(14px,1.4vw,18px) "Frank Ruhl Libre",serif;color:#e8553e;letter-spacing:.04em}'
        + '#ptc-gate h1{margin:10px 0 0;font:400 clamp(44px,7.4vw,104px)/.95 "Rubik Dirt",sans-serif;color:#efe6d4;transform:rotate(-1.5deg)}'
        + '#ptc-gate .sub{margin:22px auto 0;max-width:34em;font:500 clamp(16px,1.6vw,20px)/1.5 "Frank Ruhl Libre",serif;color:rgba(239,230,212,.78)}'
        + '#ptc-gate form{margin:34px auto 0;max-width:560px;padding:22px 22px 18px;border:2px dashed rgba(239,230,212,.35);text-align:right}'
        + '#ptc-gate label{display:block;font:400 clamp(20px,2vw,26px) "Rubik Dirt",sans-serif;margin-bottom:10px}'
        + '#ptc-gate .row{display:flex;gap:10px;flex-wrap:wrap}#ptc-gate input{flex:1 1 240px;min-width:0;padding:13px 14px;background:#15120f;color:#efe6d4;border:2px solid rgba(239,230,212,.45);font:500 16px "Frank Ruhl Libre",serif;direction:ltr;text-align:left}'
        + '#ptc-gate button{padding:13px 22px;background:#d9a93f;color:#14110f;border:0;font:400 20px "Rubik Dirt",sans-serif;cursor:pointer}'
        + '#ptc-gate .err{min-height:1.4em;margin-top:8px;font:500 15px "Frank Ruhl Libre",serif;color:#ff8f7a}#ptc-gate .hint{margin-top:4px;font:500 14px/1.5 "Frank Ruhl Libre",serif;color:rgba(239,230,212,.6)}'
        + '#ptc-gate .out{margin-top:26px;font:500 16px "Frank Ruhl Libre",serif;color:rgba(239,230,212,.75)}#ptc-gate .out a{display:inline-block;margin-inline-start:10px;padding:8px 18px;border:2px solid rgba(239,230,212,.5);color:#efe6d4;font:400 18px "Rubik Dirt",sans-serif;text-decoration:none;transition:border-color .15s,color .15s}#ptc-gate .out a:hover{border-color:#d9a93f;color:#d9a93f}</style>'
        + '<div class="in"><div class="k">חוק 3</div><h1>מה שקורה בפלייטסט, נשאר בפלייטסט.</h1>'
        + '<p class="sub">המועדון פרטי. המשחקים כאן עוד לא יצאו, ורק חברים שנרשמו נכנסים.</p>'
        + '<form novalidate><label for="ptc-gate-in">כבר במועדון?</label><div class="row"><input id="ptc-gate-in" autocomplete="off" spellcheck="false" placeholder="הדביקו את הקישור האישי שקיבלתם"><button type="submit">כניסה</button></div>'
        + '<div class="err" aria-live="polite"></div><div class="hint">נרשמתם ועוד אין קישור? השופט מאשר כל הרשמה בעצמו, תוך 24 שעות. הקישור יגיע במייל או בוואטסאפ. פותחים אותו פעם אחת בכל מכשיר.</div></form>'
        + '<p class="out">עוד לא במועדון? <a href="https://theplaytestclub.vercel.app/">להרשמה</a></p></div>';
      document.body.appendChild(g);
      g.querySelector('form').addEventListener('submit', function (ev) {
        ev.preventDefault(); var v = g.querySelector('input').value.trim(), err = g.querySelector('.err');
        var m = /[?&](?:m|as)=([A-Za-z0-9_-]{12,64})/.exec(v), tok = m ? m[1] : (/^[A-Za-z0-9_-]{12,64}$/.test(v) ? v : '');
        if (!tok) { err.textContent = 'זה לא נראה כמו קישור אישי. העתיקו את כל הקישור מההודעה.'; return; }
        sha(tok).then(function (h) {
          if (!club.members.some(function (x) { return x.h === h; })) { err.textContent = 'הקישור הזה לא מוכר. אם נרשמתם עכשיו, השופט עוד לא אישר. דברו איתו.'; return; }
          lsSet(LS.tok, tok); location.reload();
        });
      });
    }
    var e = g.querySelector('.err'); e.textContent = why === 'bad' ? 'הקישור שנפתח כאן כבר לא פעיל. בקשו מהשופט קישור חדש.' : why === 'out' ? 'יצאת מהמועדון במכשיר הזה. כדי לחזור, הדביקו שוב את הקישור האישי.' : '';
    if (why === 'out') { e.style.color = '#d9a93f'; g.querySelector('input').value = ''; } else e.style.color = '';
  }
  // לפני שיש תשובה מהשרת: אם אין שום קוד בדפדפן, מסתירים מיד (בלי הבזק של נתוני הדמה)
  var urlTok = /[?&]m=/.test(location.search);
  // השער: רק תצוגת "הפרופיל שלו באתר" (?as) עוקפת אותו. מצב כלי בדיקות (?tools=1) לא, כדי שקישור שבוטל יראה תמיד את מסך "הקישור כבר לא פעיל"
  function asView() { return !!ssGet('ptc_as') || /[?&]as=/.test(location.search); }
  if (!GEN && !asView() && !urlTok && !lsGet(LS.tok)) gate(true);
  function decide() {
    if (GEN || asView() || club.demo) return gate(false);
    if (myId) return gate(false);
    gate(true, lsGet(LS.tok) ? 'bad' : '');
  }
  resolveMe().then(fire); load().then(decide).then(loadSpots).then(runGain).then(loadDevF).then(loadInbox);
  // מספר הנרשמים מתעדכן לבד: כל 30 שניות כשהדף פתוח, ומיד כשחוזרים אליו
  setInterval(function () { if (!document.hidden) loadSpots(); }, 15000);
  // חוזרים ללשונית (למשל אחרי שליחת טופס בלשונית אחרת): מרעננים הכל מיד, בלי לחכות לסבב הבא
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { loadSpots(); loadSpar(); loadDevF(); loadInbox(); } });
})();
