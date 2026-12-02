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
      if (r[0] && r[0].counts) { var had = (spots.sent || []).join() + '/' + JSON.stringify(spots.dlv || []); spots = r[0]; if ((spots.sent || []).join() + '/' + JSON.stringify(spots.dlv || []) !== had) fire(); dlvToast(); } if (r[1] && typeof r[1] === 'object') fits = r[1]; fire(); });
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
  // שם הבודק נכנס לטופס מראש (במקום מייל), כדי שהבקרה תדע של מי הטופס. בלי שם ציבורי: גם #ארבע אחרונות של המזהה
  function testerName() { var m = club.members.find(function (x) { return x.p === myId; }); if (!m) return ''; return m.n === 'חבר המועדון' ? m.n + ' #' + String(myId).slice(-4) : m.n; }
  function withCode(u) { var n = u && myId ? testerName() : ''; return n ? String(u).replace(/(entry\.\d+=)(NAME|%D7%A9%D7%9D|שם)(?=&|#|$)/i, '$1' + encodeURIComponent(n)) : u; }
  // הודעה חד־פעמית כשדוח הגיע למפתח
  function dlvToast() {
    if (judgeView()) return; if (!document.body || document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', dlvToast, { once: true }); return; } if (document.getElementById('ptc-dlv-toast')) return; var seen = {}; try { seen = JSON.parse(lsGet('ptc_dlv_seen') || '{}'); } catch (e) {}
    var fresh = (spots.dlv || []).filter(function (d) { return !seen[d.f]; }); if (!fresh.length) return;
    var byEv = {}, pts = 0, names = [];
    fresh.forEach(function (d) { seen[d.f] = 1; var f = club.forms.find(function (x) { return x.id === d.f; }); var k = f ? f.e : d.f; if (byEv[k] == null) { byEv[k] = d.pts || 0; pts += d.pts || 0; var e = f && ev(f.e); var g = f && /·\s*(.+)$/.exec(f.label || ''); names.push(g ? g[1] : e ? e.name : 'הקרב'); } });
    lsSet('ptc_dlv_seen', JSON.stringify(seen));
    var t = document.createElement('div'); t.id = 'ptc-dlv-toast'; t.setAttribute('role', 'status');
    t.style.cssText = 'position:fixed;z-index:150;bottom:24px;inset-inline-start:24px;max-width:min(420px,calc(100vw - 48px));padding:16px 20px;background:#1a1712;border:2px solid #9bd27a;box-shadow:6px 7px 0 rgba(0,0,0,.5);color:#efe6d4;direction:rtl;font:500 16px/1.45 "Frank Ruhl Libre",serif;transform:rotate(-1deg);cursor:pointer';
    t.innerHTML = '<div style="font:400 22px \'Rubik Dirt\',sans-serif;color:#9bd27a">הדוח שלך הגיע למפתח</div><div style="margin-top:4px"></div>' + (pts ? '<div style="margin-top:6px;font:400 26px \'Rubik Dirt\',sans-serif;color:#d9a93f"><bdi dir="ltr">+' + pts + '</bdi> נקודות</div>' : '');
    t.children[1].textContent = names.join(', ') + '. מה שכתבת עבר אליו, בלי השם שלך.';
    t.onclick = function () { t.remove(); }; document.body.appendChild(t); setTimeout(function () { if (t.parentNode) t.remove(); }, 9000);
  }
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
        var e = ev(f.e) || {}; var s = (spots.sent || []).indexOf(f.id) >= 0; // רק מה שהגיע בפועל לגיליון התשובות
        var dl = (spots.dlv || []).find(function (x) { return x.f === f.id; });
        var closed = !!(f.closes && f.closes < now);
        return { id: f.id, when: f.when || 'after', url: withCode(f.url), label: f.label, event: e.name, game: (e.games || []).join(', '), type: e.open ? 'open' : 'fight',
          date: e.open && !closed ? 'עכשיו' : short(e.date), closes: f.closes ? DAY[new Date(f.closes).getDay()] + ' ' + short(f.closes) + ' · ' + f.closes.slice(11, 16) : '',
          sent: !!s || !!dl, dlv: !!dl, pts: dl ? dl.pts : 0, closed: closed, sortKey: (s ? '1' : '0') + (f.closes || '9999') };
      }).sort(function (a, b) { return a.sortKey < b.sortKey ? -1 : 1; });
    },
    tasksFor: function () {
      return PTC.formsFor().filter(function (f) { return !f.sent && !f.closed; }).map(function (f, i) {
        return { k: 'טופס', t: f.event + (f.game ? ' · ' + f.game : ''), s: f.label + (f.closes ? ' · נסגר ' + f.closes : ''), href: 'V3Profile.html#forms', hot: i === 0 && !!f.closes };
      });
    },
    // "שלחתי" נשמר רק בדפדפן של החבר. מי שלח באמת, כלי הבקרה יודע מגיליון התשובות.
    markSent: function (formId, _m, on) { if (on) sent[formId] = nowIso(); else delete sent[formId]; lsSet(LS.sent, JSON.stringify(sent)); fire(); },
    logout: function () { lsSet(LS.tok, null); lsSet(LS.mid, null); ssSet('ptc_as', null); try { localStorage.removeItem('ptc_tools'); } catch (x) {} myId = null; gate(true, 'out'); },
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
        + '<div class="err" aria-live="polite"></div><div class="hint">הקישור האישי הגיע מהשופט אחרי ההרשמה. פותחים אותו פעם אחת בכל מכשיר. בקרוב: כניסה עם Google.</div></form>'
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
  if (!judgeView() && !urlTok && !lsGet(LS.tok)) gate(true);
  function decide() {
    if (judgeView() || club.demo) return gate(false);
    if (myId) return gate(false);
    gate(true, lsGet(LS.tok) ? 'bad' : '');
  }
  resolveMe().then(fire); load().then(decide).then(loadSpots);
  // מספר הנרשמים מתעדכן לבד: כל 30 שניות כשהדף פתוח, ומיד כשחוזרים אליו
  setInterval(function () { if (!document.hidden) loadSpots(); }, 30000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) loadSpots(); });
})();
