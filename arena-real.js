// הזירה האמיתית (8.12): מחבר את V3Arena ל־LiveKit ולפסיקות ב־Supabase.
// נדלק רק כשיש קרב אמיתי בחלון הזמן (מ־60 דקות לפני ועד הבוקר שאחרי), לחבר עם קישור אישי, בלי מצב דמה.
// ?e=<id> בוחר קרב מסוים (לחזרה גנרלית). בלי זה, נשאר המוקאפ עם כלי הבדיקה.
// התפקיד מגיע מהשרת לפי השיבוץ: השופט = מנחה, מגיש המשחק = מפתח, משובץ = בודק, כל חבר אחר = צופה.
(function () {
  'use strict';
  var qs = new URLSearchParams(location.search);
  var R = { on: false, ev: null, role: null, me: null, room: null, L: null, testers: [], focusId: null, phase: null, mode: 'all', round: '', feed: [], ear: false, hand: false, share: false };
  window.ARENA_REAL = R;
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var ROLE_HE = { tester: 'בודק', dev: 'מפתח', host: 'מנחה', viewer: 'צופה', remote: 'שלט בטלפון' };
  var TNM = { jab: "ג'אב וורס", pis: 'פיספול מוד', tag: 'טאג טים', open: 'ספארינג' };
  var ERR = { not_member: 'כדי להיכנס לזירה צריך לפתוח פעם אחת את הקישור האישי מהמועדון.', no_event: 'הקרב הזה כבר לא בלוח. רעננו את הדף.', network: 'אין חיבור לשרת. בדקו את הרשת ונסו שוב.', missing_env: 'הזירה עוד לא מוגדרת בשרת. תעדכנו את השופט.', connect_timeout: 'החיבור לזירה לא הצליח תוך 15 שניות. נסו רשת אחרת או רעננו.' };

  // ---------- איזה קרב ----------
  function startOf(e) { return new Date(e.date + 'T' + (e.time || '20:00') + ':00'); }
  function pickEvent() {
    if (!window.PTC || !PTC.events) return null;
    var L = (PTC.events() || []).filter(function (e) { return (e.type || 'jab') !== 'open'; });
    var want = qs.get('e'); if (want) return L.find(function (e) { return e.id === want; }) || null;
    var now = Date.now();
    return L.find(function (e) { var t = startOf(e).getTime(); return now >= t - 60 * 60000 && now <= t + 14 * 3600000; }) || null;
  }
  // מצב הקרב (20.12): מה שהמנחה שמר בשרת קובע. בלי מצב שמור: לפני השעה חדר המתנה, אחריה לייב.
  // השעה אף פעם לא סוגרת קרב לבד. רק המנחה סוגר, עם אישור
  function phaseNow() { var st = window.PTC && PTC.arenaState && PTC.arenaState(R.ev.id); if (st && st.phase) return st.phase; return Date.now() < startOf(R.ev).getTime() ? 'lobby' : 'live'; }
  // בטלפון אין שיתוף מסך. בודק שנכנס משם הוא השלט של המחשב שלו
  function isPhone() { var md = navigator.mediaDevices; return qs.get('rc') === '1' || (!(md && md.getDisplayMedia) && window.matchMedia && matchMedia('(pointer:coarse)').matches); }

  function tryStart() {
    if (R.on || !window.PTC) return;
    if (!window.ARENA_FAKE && ((PTC.isDemo && PTC.isDemo()) || (PTC.isGen && PTC.isGen()) || (PTC.isDraft && PTC.isDraft()))) return;
    var e = pickEvent(); if (!e) return;
    R.on = true; R.ev = e;
    if (window.LivekitClient || window.ARENA_FAKE) return start();
    // ספריית LiveKit נטענת רק כשיש קרב אמיתי
    var sc = document.createElement('script'); sc.src = 'https://cdn.jsdelivr.net/npm/livekit-client@2/dist/livekit-client.umd.js';
    sc.onload = start; sc.onerror = function () { banner('לא הצלחתי לטעון את הזירה. בדקו את החיבור ורעננו.', false); };
    document.head.appendChild(sc);
  }
  window.addEventListener('ptc-store', function () { if (R.room) later(); else tryStart(); });
  document.addEventListener('DOMContentLoaded', function () { setTimeout(tryStart, 400); });

  // ---------- כניסה ----------
  function banner(msg, retry) {
    var b = $('#arenaReal'); if (!b) { b = document.createElement('div'); b.id = 'arenaReal'; b.className = 'box'; b.style.cssText = 'margin:0 0 18px;border-color:#d7ff3a'; $('main.am').prepend(b); }
    b.innerHTML = '<div class="dirt" style="font-size:var(--fs-xl)">' + esc(msg) + '</div>' + (retry ? '<button class="btn lime sm" style="margin-top:10px" id="arenaRetry">לנסות שוב</button>' : '');
    b.hidden = !msg; if (retry) $('#arenaRetry').onclick = function () { b.hidden = true; connect(); };
  }
  function start() {
    document.querySelectorAll('[data-tool]').forEach(function (el) { el.hidden = true; });
    var nm = R.ev.name, ty = TNM[R.ev.type || 'jab'] || '';
    var lob = document.querySelector('section[data-s="lobby"] .live'); if (lob) lob.innerHTML = '<i style="background:#d7ff3a" class="pulse"></i>הזירה פתוחה · ' + esc(nm);
    var liv = document.querySelector('section[data-s="live"] .head .live'); if (liv) liv.innerHTML = '<i class="pulse"></i>לייב · ' + esc(nm);
    var aft = document.querySelector('section[data-s="after"] .poster .live'); if (aft) aft.textContent = 'הקרב נגמר · ' + nm;
    var lh = $('#lobHint'); if (lh) lh.textContent = 'מתחילים ב־' + (R.ev.time || '20:00') + '. ' + ty + ' · ' + (R.ev.games || []).join(' · ');
    document.querySelectorAll('section[data-s="live"] .meta, #afterClock').forEach(function (el) { el.hidden = true; });
    BOARD_LIVE.t = nm; BOARD_LIVE.type = R.ev.type || 'jab'; BOARD_LIVE.games = [];
    connect();
  }
  async function connect() {
    banner('מתחבר לזירה…');
    try {
      var rc = isPhone(), j = window.ARENA_FAKE ? await window.ARENA_FAKE.ticket(R.ev.id, rc) : await PTC.arenaTicket(R.ev.id, rc);
      if (!j || j.error) throw new Error((j && j.error) || 'network');
      R.role = j.role; R.me = { p: j.p, name: j.name };
      R.L = window.LivekitClient || window.ARENA_FAKE.L;
      var E = R.L.RoomEvent;
      R.room = window.ARENA_FAKE ? window.ARENA_FAKE.room(j) : new R.L.Room({ adaptiveStream: true, dynacast: true });
      [E.TrackPublished, E.TrackUnpublished, E.ActiveSpeakersChanged, E.ParticipantConnected, E.ParticipantDisconnected, E.TrackSubscribed, E.TrackUnsubscribed, E.TrackMuted, E.TrackUnmuted, E.LocalTrackPublished, E.LocalTrackUnpublished, E.ParticipantMetadataChanged]
        .forEach(function (ev) { R.room.on(ev, later); });
      R.room.on(E.DataReceived, onData);
      R.room.on(E.Disconnected, function () { banner('התנתקת מהזירה.', true); });
      if (!window.ARENA_FAKE) await within(R.room.connect(j.url, j.token, { autoSubscribe: R.role !== 'tester' }), 15000, 'connect_timeout');
      if (R.role !== 'viewer' && R.role !== 'remote') { try { await within(R.room.localParticipant.setMicrophoneEnabled(true), 10000, 'mic'); R.micOn = true; } catch (e) { R.micOn = false; note('אין גישה למיקרופון. אפשר להמשיך, אבל לא ישמעו אותך.'); } }
      try { await R.room.startAudio(); } catch (e) {}
      banner('');
      try { await within(PTC.refreshLive(), 5000, 'state'); } catch (e) {}
      S.r = R.role === 'remote' ? 'viewer' : R.role; R.phase = phaseNow(); S.s = R.phase;
      // המנחה חוזר לזירה: השעון של הקטע ממשיך מאיפה שנשמר, בלי פעמון חוזר
      var st0 = PTC.arenaState && PTC.arenaState(R.ev.id); if (R.role === 'host' && R.phase === 'live' && st0 && st0.clk && segs()[st0.clk.i]) { R.clk = st0.clk; R.bellAt = st0.clk.i; R.round = segs()[st0.clk.i].label; }
      pushMd();
      wire(); feed(R.role === 'remote' ? '📱 נכנסת כשלט של המחשב שלך.' : '🥊 נכנסת לזירה כ' + ROLE_HE[R.role] + '.');
      loadBuilds();
      window.sync(); render();
      if (window.PTC) PTC.refreshLive().then(function () { renderBoard(); });
    } catch (e) {
      var c = (e && e.message) || 'network';
      banner(ERR[c] || 'לא הצלחתי להתחבר (' + c + ').', true);
    }
  }
  function within(pr, ms, code) { return Promise.race([pr, new Promise(function (_, rej) { setTimeout(function () { rej(new Error(code)); }, ms); })]); }

  // ---------- מצב משותף: מה שהמנחה בוחר עובר לכולם דרך המטא־דאטה שלו ----------
  function md(p) { try { return JSON.parse(p.metadata || '{}'); } catch (e) { return {}; } }
  function all() { return R.room ? [R.room.localParticipant].concat(Array.from(R.room.remoteParticipants.values())) : []; }
  function host() { return all().find(function (p) { return md(p).role === 'host'; }); }
  function pidOf(p) { return String(p.identity).replace(/^[a-z]+-/, ''); }
  // מספר הפינה לפי השיבוץ בכלי הבקרה. מי שלא שובץ לפינה מקבל את המקום שלו בתור
  function cn(p) { return (window.PTC && PTC.cornerOf && PTC.cornerOf(R.ev.id, pidOf(p))) || (R.testers.indexOf(p) + 1) || '?'; } // 20.12: היה רקורסיה אינסופית לבודק בלי פינה בשיבוץ
  function pushMd() {
    if (!R.room) return; var m = { role: R.role, hand: R.hand };
    if (R.role === 'tester') m.mic = !!R.micOn;
    if (R.role === 'host') { m.phase = R.phase; m.mode = S.m; m.stage = S.m === 'all' ? null : (R.testers[S.focus] || {}).identity || null; m.round = R.round; m.clk = R.clk || null; }
    if (R.role === 'dev') m.focus = S.peek != null ? (R.testers[S.peek] || {}).identity || null : null;
    R.room.localParticipant.setMetadata(JSON.stringify(m)).catch(function () {});
  }
  var tmr = null; function later() { clearTimeout(tmr); tmr = setTimeout(render, 120); }
  function track(p, src) { var pub = p.getTrackPublication(src); return pub && pub.track && !pub.isMuted ? pub.track : null; }
  var SRC = { mic: 'microphone', screen: 'screen_share', screenAudio: 'screen_share_audio' };

  function render() {
    if (!R.room) return;
    var A = all(), lp = R.room.localParticipant, h = host(), hm = h ? md(h) : {};
    // הבודקים, לפי סדר הכניסה. הם הפינות בדף
    var cOf = function (p) { return (PTC.cornerOf && PTC.cornerOf(R.ev.id, pidOf(p))) || 999; };
    R.testers = A.filter(function (p) { return md(p).role === 'tester'; }).sort(function (a, b) { return cOf(a) - cOf(b) || (a.joinedAt || 0) - (b.joinedAt || 0) || String(a.identity).localeCompare(b.identity); });
    var games = R.ev.games || [];
    C.length = 0;
    R.testers.forEach(function (p, i) { C.push({ n: p === lp ? (p.name || 'אתה') : p.name, g: games.length === 1 ? games[0] : '', h: 1000 + i, hand: !!md(p).hand, lock: false, id: p.identity, c: (PTC.cornerOf && PTC.cornerOf(R.ev.id, pidOf(p))) || 0 }); });
    // שלב הערב: לפי המנחה אם הוא בפנים, אחרת לפי השעה
    var ph = R.role === 'host' ? R.phase : (hm.phase || phaseNow());
    if (ph !== S.s) { S.s = ph; R.phase = ph; window.sync(); }
    if (R.role !== 'host' && h) { S.m = hm.mode || 'all'; var si = R.testers.findIndex(function (p) { return p.identity === hm.stage; }); if (si >= 0) S.focus = si; }
    if (S.s === 'live' && C.length) stage(); else if (S.s === 'live') { $('#prog').innerHTML = '<div class="og-empty" style="margin:20px">עוד אין בודקים בזירה. פינה תופיע כאן ברגע שבודק ייכנס.</div>'; $('#corners').innerHTML = ''; }
    if (S.s === 'lobby') renderLobby(A);
    renderMine(A); renderRemote(A); renderDev(A); renderHost(A); renderCons(A); route(A); renderBoard();
    if (S.s === 'after') afterView();
  }
  // אחרי הקרב: הסיכום, הרקורד והטקסטים מהנתונים האמיתיים (לא מהמוקאפ)
  function afterView() {
    var sec = document.querySelector('section[data-s="after"]'); if (!sec) return;
    var rows = PTC.liveFor(R.ev.id), j = 0, k = 0; rows.forEach(function (r) { j += r.jab; k += r.ko; });
    var big = sec.querySelector('.poster .big'); if (big) big.textContent = j + (j === 1 ? " ג'אב. " : " ג'אבים. ") + (k ? (k === 1 ? 'נוקאאוט אחד.' : k + ' נוקאאוטים.') : 'בלי נוקאאוט.');
    var hint = $('#afterHint'); if (hint) hint.textContent = R.role === 'tester' ? "הג'אבים והנוקאאוטים כבר בטבלה. הטופס מוסיף כוח פגיעה ואפרקאט, עד 48 שעות." : R.role === 'dev' ? "הג'אבים והנוקאאוטים כבר בטבלה. הטפסים של הבודקים יגיעו אליך לדירוג בפרופיל, אחרי שהשופט יקלוט אותם." : R.role === 'host' ? 'הפסיקות כבר בכלי הבקרה, בשלב "אחרי". שם בוחרים את הופעת הערב.' : 'התוצאות והרקורד של הקרב. הקרב הבא כבר בלוח.';
    // 20.12: הכפתור והשעון אחרי הקרב מהנתונים האמיתיים (לא המוקאפ "47:59" ו"6 טפסים")
    var cta = $('#afterCta'), ck = $('#afterClock');
    if (cta && R.role === 'dev') { var nf = (PTC.devForms ? PTC.devForms() : []).filter(function (f) { return f.e === R.ev.id && !f.r; }).length;
      var DF = (PTC.devForms ? PTC.devForms() : []).filter(function (f) { return f.e === R.ev.id; }), nr = DF.filter(function (f) { return f.r; }).length;
      var nt = Math.max(rows.filter(function (r) { return r.show; }).length || R.testers.length, DF.length), na = DF.length, wait = na - nr;
      // 20.12: שני נתונים למפתח, כל אחד עם סימון משלו: נקודה לכל בודק (הגיע הטופס), ונקודה לכל טופס שהגיע (דירגת)
      var dots = function (n, on, cls) { var h = ''; for (var q = 0; q < n; q++) h += '<i class="' + (q < on ? cls : '') + '"></i>'; return '<span class="af-dots">' + h + '</span>'; };
      var tile = function (v, of, lbl, vis, hot, off) { return '<div class="af-t' + (hot ? ' hot' : '') + (off ? ' off' : '') + '"><div class="af-n dirt">' + v + '<small>/' + of + '</small></div>' + vis + '<div class="af-l">' + lbl + '</div></div>'; };
      var act = wait ? '<a class="btn lime af-go" href="V3Profile.html#rate">' + (wait === 1 ? 'לדרג טופס אחד' : 'לדרג ' + wait + ' טפסים') + ' ←</a><span class="af-s">כל דירוג מוסיף לבודק כוח פגיעה, ולפעמים אפרקאט.</span>'
        : na && na >= nt ? '<span class="af-done dirt">✓ הכל מדורג</span><span class="af-s">הנקודות הסופיות בלוח התוצאות.</span>'
        : '<span class="af-wait dirt">' + (na ? 'מחכים לעוד ' + (nt - na === 1 ? 'טופס אחד' : (nt - na) + ' טפסים') : 'מחכים לטפסים') + '</span><span class="af-s">' + (na ? 'מה שהגיע כבר דורג. ' : '') + 'טופס מופיע כאן אחרי שהבודק שלח והשופט קלט.</span>';
      cta.innerHTML = '<div class="af-dev"><div class="af-h">הטפסים על המשחק שלך</div><div class="af-row">' +
        tile(na, nt, 'טפסים הגיעו', dots(nt, na, 'on'), false) + (na ? tile(nr, na, 'דירגת', dots(na, nr, 'ok'), wait > 0) : '<div class="af-t off"><div class="af-n dirt">—</div><span class="af-dots"></span><div class="af-l">דירגת</div></div>') +
        '<div class="af-act">' + act + '</div></div></div>'; }
    // 20.12: הבודק רואה כאן את מצב הטופס והניקוד, בלי לחזור לפרופיל
    var myF = null;
    if (cta && R.role === 'tester') {
      myF = (PTC.formsFor ? PTC.formsFor() : []).filter(function (f) { return f.e === R.ev.id && f.when !== 'before'; })[0] || null;
      var lv = rows.find(function (r) { return r.pid === R.me.p; }), ls = lv ? lv.s : 0, fp = PTC.formPart ? PTC.formPart(R.ev.id, R.me.p) : null, rated = !!(fp && fp.w != null), fs = rated ? (+fp.s || 0) : 0;
      var tl = function (v, lbl, cls, small) { return '<div class="af-t' + (cls ? ' ' + cls : '') + '"><div class="af-n dirt' + (small ? ' af-sm' : '') + '">' + v + '</div><div class="af-l">' + lbl + '</div></div>'; };
      var st = !myF ? ['', 'אין טופס לקרב הזה.'] : rated ? ['done', ''] : myF.dlv ? ['dlv', 'הגיע למפתח. מחכה לדירוג שלו, ואז הנקודות מהטופס נכנסות.'] : myF.sent ? ['sent', 'הטופס הגיע. השופט מעביר אותו למפתח לדירוג.'] : myF.closed ? ['closed', 'הטופס נסגר.'] : ['open', ''];
      var mid = rated ? tl('+' + fs, 'מהטופס', 'ok') : st[0] === 'dlv' ? tl('הגיע', 'למפתח · מחכה לדירוג', 'wait', true) : st[0] === 'sent' ? tl('✓ נשלח', 'הטופס', 'wait', true) : st[0] === 'closed' ? tl('—', 'הטופס נסגר', 'off') : tl('לא נשלח', 'הטופס', 'hot', true);
      var act = st[0] === 'open' ? '<a class="btn lime af-go" href="' + esc(myF.url) + '" target="_blank" rel="noopener" data-form="' + esc(myF.id) + '">' + (myF.opened ? 'לפתוח שוב את הטופס ↗' : 'למלא את הטופס ↗') + '</a><span class="af-s">' + (myF.opened ? 'פתחת כבר. שלחת? זה יתעדכן כאן לבד.' : 'כוח פגיעה ואפרקאט מגיעים רק מהטופס.') + '</span>'
        : rated ? '<span class="af-done dirt">✓ דורג</span><span class="af-s">' + ls + ' בזירה + ' + fs + ' מהטופס = ' + (ls + fs) + ' נקודות בקרב הזה.</span>'
        : '<span class="af-wait dirt">' + (st[0] === 'dlv' ? 'מחכה לדירוג' : st[0] === 'sent' ? 'בדרך למפתח' : 'נסגר') + '</span><span class="af-s">' + st[1] + '</span>';
      cta.innerHTML = '<div class="af-dev"><div class="af-h">הנקודות שלך בקרב</div><div class="af-row af-3">' + tl(ls, 'בזירה', '') + mid + tl(rated ? ls + fs : '?', 'סופי', rated ? 'ok' : 'off') + '<div class="af-act">' + act + '</div></div></div>';
      var fl = cta.querySelector('[data-form]'); if (fl) fl.addEventListener('click', function () { if (PTC.markSent) PTC.markSent(fl.dataset.form, null, true); });
    }
    if (ck) { var left = startOf(R.ev).getTime() + 48 * 3600000 - Date.now(); ck.hidden = R.role !== 'tester' || left <= 0 || !!(myF && (myF.sent || myF.closed));
      if (!ck.hidden) { var cs = ck.querySelector('.dirt'), cl = ck.querySelector('small'); if (cl) cl.textContent = 'הטופס נסגר בעוד'; if (cs) cs.textContent = Math.floor(left / 3600000) + ':' + String(Math.floor(left / 60000) % 60).padStart(2, '0'); } }
    var yt = sec.querySelector('.ytbox'); if (yt) { yt.hidden = true; var ph = yt.previousElementSibling; if (ph && ph.classList.contains('panel')) ph.hidden = true; }
    var rec = sec.querySelector('.rec'); if (rec && !rec._busy) { rec._busy = 1; PTC.rulings(R.ev.id).then(function (L) { rec._busy = 0;
      var t0 = R.ev.time || '20:00', out = ['<div><b>' + esc(t0) + '</b>נפתח · ' + esc(R.ev.name) + '</div>'];
      L.filter(function (x) { return !x.void && x.kind !== 'show'; }).forEach(function (x) { var d = new Date(x.at), hm = isNaN(d) ? '' : String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); out.push('<div><b>' + hm + '</b>' + (x.kind === 'ko' ? '💥 נוקאאוט · ' : '🥊 ג\'אב · ') + esc(PTC.memberName(x.pid) || '') + '</div>'); });
      rec.innerHTML = out.join(''); }); }
  }

  // ---------- וידאו במקום הקנבס של המוקאפ ----------
  var origDraw = window.draw;
  window.draw = function (c, hue, label) {
    if (!R.on || !R.room) return origDraw(c, hue, label);
    var p = c.dataset.feed ? R.room.localParticipant : R.testers[hue - 1000];
    var t = p && track(p, SRC.screen);
    var v = document.createElement('video'); v.autoplay = true; v.muted = true; v.playsInline = true; v.style.cssText = 'width:100%;height:100%;object-fit:contain;background:#0d100c;display:block';
    if (t) t.attach(v);
    else { v = document.createElement('div'); v.style.cssText = 'width:100%;height:100%;display:grid;place-items:center;background:#0d100c;color:#efe6d4;font-size:var(--fs-sm);aspect-ratio:16/9;text-align:center;padding:8px'; if (c.dataset.feed) v.innerHTML = '<button type="button" class="btn lime" data-ar="share">⧉ לשתף מסך עם המשחק</button>'; else v.textContent = label ? 'מחכה לשיתוף מסך' : '⧉'; }
    if (c.dataset.feed) { v.dataset.feed = c.dataset.feed; }
    c.replaceWith(v);
  };

  // ---------- חדר ההמתנה ----------
  // הבילד בחדר ההמתנה (8.12): לבודק משובץ, למפתח ולמנחה. לא בפוסטר
  function loadBuilds() {
    if (R.role === 'viewer' || !PTC.arenaBuilds || window.ARENA_FAKE && !window.ARENA_FAKE.builds) return;
    var p = window.ARENA_FAKE ? Promise.resolve(window.ARENA_FAKE.builds) : PTC.arenaBuilds(R.ev.id);
    p.then(function (d) { R.builds = d; renderBuild(); if (d && d.error === 'too_early') setTimeout(loadBuilds, 60000); });
  }
  function renderBuild() {
    var host = document.querySelector('section[data-s="lobby"]'); if (!host || !R.builds) return;
    var el = $('#arBuild'); if (!el) { el = document.createElement('div'); el.id = 'arBuild'; el.className = 'box'; el.style.cssText = 'margin:0 0 18px;border-color:#d7ff3a'; var h = host.querySelector('.head'); if (h) h.after(el); else host.prepend(el); }
    var d = R.builds;
    if (d.error) { el.innerHTML = '<div class="note">' + (d.error === 'too_early' ? 'הבילד נפתח כאן שעה לפני הקרב.' : 'הבילד לא זמין כרגע. השופט יעזור בחדר ההמתנה.') + '</div>'; return; }
    var L = d.builds || [];
    el.innerHTML = '<div class="dirt" style="font-size:var(--fs-xl)">' + (R.role === 'tester' ? 'הבילד שלך' : 'הבילד לבודקים') + '</div>' + (L.length ? L.map(function (b) {
      var k = String(b.keys || ''), kl = /^https:\/\//.test(k);
      return '<div class="row" style="margin-top:10px;align-items:center;gap:10px;flex-wrap:wrap"><a class="btn lime sm" href="' + esc(b.build) + '" target="_blank" rel="noopener">לפתוח את ' + esc(b.game) + ' ↗</a>' + (k ? (kl ? '<a class="btn gh sm" href="' + esc(k) + '" target="_blank" rel="noopener">מקשים והדרכה ↗</a>' : '<span class="note" style="white-space:pre-line">' + esc(k) + '</span>') : '') + '</div>'; }).join('') + '<p class="note" style="margin-top:10px">פותחים, מגיעים למסך הפתיחה של המשחק ועוצרים שם. משתפים מסך עם סאונד, ומחכים לשופט. נתקעתם? מרימים יד, עוד לא בשידור.</p>'
      : '<div class="note">השופט עוד לא הוסיף לינק לבילד.</div>');
  }
  function renderLobby(A) {
    var el = document.querySelector('section[data-s="lobby"] .lobby'); if (!el) return;
    var rows = R.testers.map(function (p, i) { var sv = !!track(p, SRC.screen), sa = !!track(p, SRC.screenAudio);
      return '<div' + (sv && sa ? ' class="ok"' : '') + '><b>פינה ' + cn(p) + ' · ' + esc(p === R.room.localParticipant ? 'אתה' : p.name) + '</b><div class="note">' + (sv ? '✓' : '✗') + ' מסך ' + (sa ? '✓' : '✗') + ' סאונד המשחק</div></div>'; });
    A.filter(function (p) { return md(p).role === 'dev'; }).forEach(function (p) { rows.push('<div class="ok"><b>מפתח · ' + esc(p.name) + '</b><div class="note">' + (track(p, SRC.mic) ? '✓' : '✗') + ' מיקרופון</div></div>'); });
    var h = host(); rows.push(h ? '<div class="ok"><b>המנחה · ' + esc(h.name) + '</b><div class="note">בפנים</div></div>' : '<div><b>המנחה</b><div class="note">עוד לא הגיע</div></div>');
    el.innerHTML = rows.join('');
    var v = A.filter(function (p) { return md(p).role === 'viewer'; }).length, vc = document.querySelector('section[data-s="lobby"] aside .dirt'); if (vc) vc.textContent = v;
    var vn = document.querySelector('section[data-s="lobby"] aside .note'); if (vn) vn.textContent = 'חברי מועדון בחדר.';
    var ck = document.querySelector('section[data-s="lobby"] .clock .dirt'); if (ck) { var ms = startOf(R.ev) - Date.now(); ck.textContent = ms > 0 ? Math.floor(ms / 60000) + ':' + String(Math.floor(ms / 1000) % 60).padStart(2, '0') : 'עכשיו'; }
  }
  // ---------- סיבובים (14.12): לפי התוכנית מכלי הבקרה (events[].pl). המנחה מתחיל כל קטע, כולם רואים את אותו שעון ----------
  function segs() { var r = (R.ev && R.ev.pl && R.ev.pl.r) || [{ t: 'r', m: 10 }, { t: 'b', m: 3 }, { t: 'r', m: 10 }]; var n = 0;
    return r.map(function (x) { if (x.t !== 'b') n++; return { t: x.t === 'b' ? 'b' : 'r', m: Math.max(1, +x.m || 1), label: x.t === 'b' ? 'הפסקה' : 'סיבוב ' + n }; }); }
  function clkNow() { var h = host(); return R.role === 'host' ? R.clk : (h && md(h).clk) || null; }
  function clkCtl() { var L = segs(), c = R.clk, i = c ? c.i : -1, nx = L[i + 1];
    return (nx ? '<button class="btn lime sm" data-ar="seg" data-i="' + (i + 1) + '">▶ ' + esc(nx.label) + ' · ' + nx.m + '׳</button>' : '') +
      '<button class="btn gh sm" data-ar="bell">🔔 פעמון</button>' + (R.askEnd ? '' : '<button class="btn sm" data-ar="askEnd" data-v="1">■ סיום הקרב</button>') +
      (R.askEnd ? '<div class="box" style="flex-basis:100%;margin:6px 0 0;border-color:#ff4436"><b>לסגור את הערב?</b><div class="note">כולם עוברים לסיכום ולטפסים, והערב נשאר סגור גם אחרי רענון.</div><div class="row" style="margin-top:8px;gap:6px"><button class="btn sm" style="background:#ff4436;color:#110f0f" data-ar="phase" data-v="after">כן, לסגור את הערב</button><button class="btn gh sm" data-ar="askEnd" data-v="0">ביטול</button></div></div>' : '') +
      '<div class="note" style="flex-basis:100%">' + L.map(function (x, k) { return (k === i ? '<b>' : '') + esc(x.label) + ' ' + x.m + '׳' + (k === i ? '</b>' : ''); }).join(' · ') + '</div>'; }
  function segGo(i) { var L = segs(); if (!L[i]) return; R.clk = { i: i, at: Date.now() }; R.bellAt = -1; R.round = L[i].label; var rn = $('#roundName'); if (rn) rn.textContent = R.round;
    pushMd(); send({ type: 'round', v: R.round }); send({ type: 'bell' }); bell(); feed('🔔 ' + R.round); render();
    PTC.setArenaState(R.ev.id, 'live', R.clk).then(function (r) { if (!r || r.error) note('השעון לא נשמר בשרת (' + ((r && r.error) || 'network') + '). הוא עובד, אבל לא ישרוד רענון.'); }); }
  // פעמון: צליל קצר מהדפדפן, בלי קובץ
  function bell() { try { var A = window.AudioContext || window.webkitAudioContext; if (!A) return; var ac = R.ac || (R.ac = new A()); if (ac.state === 'suspended') ac.resume();
    [0, 0.35, 0.7].forEach(function (d) { var o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = 880; g.gain.setValueAtTime(0.0001, ac.currentTime + d);
      g.gain.exponentialRampToValueAtTime(0.35, ac.currentTime + d + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + d + 0.6); o.connect(g); g.connect(ac.destination); o.start(ac.currentTime + d); o.stop(ac.currentTime + d + 0.65); }); } catch (e) {} }
  setInterval(function () { if (!R.on || S.s !== 'live') return; var l = $('#clockL'), c = document.querySelector('section[data-s="live"] .head .clock .dirt'); if (!c) return;
    var k = clkNow(), L = segs(), sg = k && L[k.i];
    if (!sg) { if (l) l.textContent = 'מאז הפתיחה'; var m = Math.max(0, Math.floor((Date.now() - startOf(R.ev)) / 60000)); c.textContent = Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); c.style.color = ''; return; }
    var left = Math.round((sg.m * 60000 - (Date.now() - k.at)) / 1000), a = Math.abs(left);
    if (l) l.textContent = left >= 0 ? (sg.t === 'b' ? 'עד סוף ההפסקה' : 'עד סוף ה' + sg.label) : 'הזמן נגמר · ' + sg.label;
    c.textContent = (left < 0 ? '+' : '') + Math.floor(a / 60) + ':' + String(a % 60).padStart(2, '0'); c.style.color = left < 0 ? '#d9a93f' : '';
    var rn = $('#roundName'); if (rn && rn.textContent !== sg.label) rn.textContent = sg.label;
    // הזמן נגמר: המנחה מצלצל פעם אחת לכולם. את הקטע הבא הוא מתחיל בעצמו
    if (R.role === 'host' && left <= 0 && R.bellAt !== k.i) { R.bellAt = k.i; send({ type: 'bell' }); bell(); feed('🔔 נגמר: ' + sg.label); render(); }
  }, 1000);
  setInterval(function () { if (R.on && S.s === 'lobby') { var ck = document.querySelector('section[data-s="lobby"] .clock .dirt'); if (ck) { var ms = startOf(R.ev) - Date.now(); ck.textContent = ms > 0 ? Math.floor(ms / 60000) + ':' + String(Math.floor(ms / 1000) % 60).padStart(2, '0') : 'עכשיו'; } } }, 1000);

  // ---------- הבודק ----------
  async function toggleShare() {
    var lp = R.room.localParticipant, on = lp.isScreenShareEnabled;
    try { await lp.setScreenShareEnabled(!on, { audio: true, systemAudio: 'include', selfBrowserSurface: 'exclude', surfaceSwitching: 'exclude' });
      if (!on && !lp.getTrackPublication(SRC.screenAudio)) note('המסך משותף, אבל בלי סאונד. עצרו, שתפו שוב וסמנו "שיתוף אודיו של המערכת".');
    } catch (e) { note('השיתוף לא התחיל. נסו שוב, ובחרו "כל המסך".'); }
    render();
  }
  function renderMine(A) {
    if (R.role !== 'tester') return; var lp = R.room.localParticipant, n = R.testers.indexOf(lp) + 1;
    var me = document.querySelector('[data-only="tester"] .me'); if (!me) return;
    var slot = me.querySelector('[data-feed]'), vt = track(lp, SRC.screen);
    if (!slot || slot._t !== vt) { var c = document.createElement('canvas'); c.dataset.feed = '1'; if (slot) slot.replaceWith(c); else me.prepend(c); window.draw(c, 0, 'המשחק שלך'); var s2 = me.querySelector('[data-feed]'); if (s2) s2._t = vt; }
    me.querySelector('.tag').textContent = 'פינה ' + (n || '') + ' · אתה';
    var dev = A.find(function (p) { return md(p).role === 'dev' && md(p).focus === lp.identity; });
    var rg = me.querySelector('.ring'); rg.hidden = !dev; if (dev) rg.textContent = 'ברינג עם ' + dev.name;
    var dock = document.querySelector('[data-only="tester"] .dock');
    if (dock) dock.innerHTML = '<button type="button" class="' + (vt ? 'on' : '') + '" data-ar="share" title="' + (vt ? 'להפסיק לשתף' : 'לשתף מסך עם המשחק') + '" style="all:unset;cursor:pointer;padding:6px 10px' + (vt ? '' : ';color:#ff4436') + '">⧉</button><button type="button" class="' + (R.micOn ? 'on' : '') + '" data-ar="mic" title="' + (R.micOn ? 'להשתיק' : 'לפתוח מיקרופון') + '" style="all:unset;cursor:pointer;padding:6px 10px' + (R.micOn ? '' : ';opacity:.45') + '">' + (R.micOn ? '🎙' : '🔇') + '</button>';
    var hb = document.querySelector('[data-only="tester"] .row > .btn:not(.lime)'); if (hb) { hb.dataset.ar = 'hand'; hb.textContent = R.hand ? '✋ היד למעלה · להוריד' : '✋ להרים יד לקורנר'; }
    var lb = document.querySelector('section[data-s="lobby"] [data-only="tester"] .btn.lime'); if (lb) { lb.dataset.ar = 'share'; lb.textContent = vt ? (track(lp, SRC.screenAudio) ? '✓ משותף עם סאונד · להפסיק' : '⚠ משותף בלי סאונד · לשתף שוב') : 'לשתף מסך עם המשחק'; }
    var h = host(), hm = h ? md(h) : {}, st = R.testers.find(function (p) { return p.identity === hm.stage; });
    var mini = document.querySelector('#sbTester .lockc .dirt'); if (mini) mini.textContent = st ? 'פינה ' + cn(st) + ' · ' + (st === lp ? 'אתה' : st.name) : 'כל הפינות';
    var a = airOf(lp.identity), rcp = myRemote(); airChanged(a, !!R.micOn);
    var mb = $('#arMic'); if (!mb) { mb = document.createElement('div'); mb.id = 'arMic'; mb.style.marginTop = '12px'; var row = document.querySelector('[data-only="tester"] .me + .row'); if (row) row.after(mb); }
    mb.innerHTML = micBox(a, !!R.micOn, !!rcp);
    var eb = $('#earBtn'); if (eb) eb.hidden = !!rcp;
  }


  // ---------- מצב הקרב: נשמר בשרת לפני שהוא משתנה אצל כולם ----------
  async function setPhase(v, btn) {
    if (R.role !== 'host' || R.busyPhase) return; R.busyPhase = true; if (btn) btn.disabled = true;
    var res = await PTC.setArenaState(R.ev.id, v, v === 'live' ? (R.clk || null) : null); R.busyPhase = false;
    if (!res || res.error) { if (btn) btn.disabled = false; note('השינוי לא נשמר בשרת (' + ((res && res.error) || 'network') + '). הערב לא השתנה. נסו שוב.'); return; }
    R.askEnd = false; R.phase = v; S.s = v; pushMd(); send({ type: 'phase', v: v }); window.sync(); render();
  }

  // ---------- המיקרופון של הבודק (20.12) ----------
  // מי שומע בודק: המפתח כשהוא בפינה שלו, וכל הזירה כשהמנחה מעלה אותו לבמה. בשאר הזמן אף אחד
  function airOf(id) {
    var h = host(), hm = h ? md(h) : {}, out = [];
    if (all().some(function (p) { return md(p).role === 'dev' && md(p).focus === id; })) out.push('ring');
    if (hm.mode && hm.mode !== 'all' && hm.stage === id) out.push('stage');
    return out;
  }
  function airText(a) { return a.indexOf('stage') >= 0 ? 'אתה על הבמה. המנחה והצופים שומעים אותך' + (a.indexOf('ring') >= 0 ? ', והמפתח ברינג איתך' : '') : a.length ? 'המפתח נכנס לפינה שלך ושומע אותך' : ''; }
  async function toggleMic() {
    if (R.role !== 'tester' || R.busyMic) return; R.busyMic = true;
    try { await R.room.localParticipant.setMicrophoneEnabled(!R.micOn); R.micOn = !R.micOn; }
    catch (e) { note('לא הצלחתי ' + (R.micOn ? 'להשתיק' : 'לפתוח את המיקרופון') + '. בדקו הרשאת מיקרופון בדפדפן.'); }
    R.busyMic = false; pushMd(); render();
  }
  function ding(hi) { try { var A = window.AudioContext || window.webkitAudioContext; if (!A) return; var ac = R.ac || (R.ac = new A()); if (ac.state === 'suspended') ac.resume();
    var o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = hi ? 1320 : 660; g.gain.setValueAtTime(0.0001, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.25, ac.currentTime + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.35); o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.4); } catch (e) {} }
  // הודעה כשנכנסים לשידור או יוצאים ממנו. במחשב ובשלט
  function airChanged(a, mic) {
    var k = a.join(','); if (R.airKey === undefined) { R.airKey = k; if (!a.length) return; } else if (R.airKey === k) return; R.airKey = k;
    if (a.length) { ding(true); note('🔴 ' + airText(a) + (mic ? '.' : '. המיקרופון שלך מושתק: פתחו אותו כדי לדבר.')); try { navigator.vibrate && navigator.vibrate([120, 60, 120]); } catch (e) {} }
    else { ding(false); note('יצאת מהשידור. כבר לא שומעים אותך.'); }
  }
  function micBox(a, mic, rcOn) {
    var air = a.length > 0, st = air && mic ? ['#ff4436', '🔴 שומעים אותך', airText(a)] : air ? ['#d9a93f', '🔇 אתה מושתק', airText(a) + ', אבל המיקרופון שלך סגור'] : mic ? ['rgba(239,230,212,.35)', '🎙 המיקרופון פתוח', 'כרגע אף אחד לא שומע אותך'] : ['rgba(239,230,212,.35)', '🔇 המיקרופון מושתק', 'כרגע אף אחד לא שומע אותך'];
    return '<div class="box" style="border-color:' + st[0] + (air ? ';box-shadow:0 0 0 1px ' + st[0] : '') + '"><div class="row" style="justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><div><div class="dirt" style="font-size:var(--fs-xl);color:' + (air ? st[0] : 'inherit') + '">' + st[1] + '</div><div class="note" style="margin:2px 0 0">' + esc(st[2]) + '.</div></div>' +
      '<button type="button" class="btn ' + (mic ? 'gh' : 'lime') + ' sm" data-ar="' + (R.role === 'remote' ? 'rc" data-v="mic' : 'mic') + '">' + (mic ? '🔇 להשתיק' : '🎙 לפתוח מיקרופון') + '</button></div>' +
      '<p class="note" style="margin:8px 0 0">שומעים אותך רק כשהמפתח נכנס לפינה שלך או כשהמנחה מעלה אותך לבמה. כשזה קורה תקבל הודעה.</p>' +
      (R.role === 'tester' ? '<p class="note" style="margin:6px 0 0">' + (rcOn ? '📱 השלט בטלפון מחובר. הקולות של הזירה עוברים לטלפון.' : '📱 משחק במסך מלא? פתחו את הקישור האישי בטלפון ונכנסו לזירה. הטלפון יהיה השלט: יד, מיקרופון והבמה.') + '</p>' : '') + '</div>';
  }
  function myRemote() { if (R.role !== 'tester') return null; var id = 'remote-' + R.me.p; return all().find(function (p) { return p.identity === id; }) || null; }

  // ---------- השלט בטלפון (20.12): הבודק משחק במחשב, והטלפון שולט ומראה את הבמה ----------
  function myPc() { var id = 'tester-' + R.me.p; return all().find(function (p) { return p.identity === id; }) || null; }
  function rcSend(act) { var pc = myPc(); if (!pc) { note('המחשב שלך לא בזירה.'); return; }
    try { R.room.localParticipant.publishData(new TextEncoder().encode(JSON.stringify({ type: 'rc', act: act })), { reliable: true, destinationIdentities: [pc.identity] }); } catch (e) {} }
  function renderRemote(A) {
    if (R.role !== 'remote') return;
    var vb = $('#sbViewer'); if (vb) vb.hidden = true; var rh = $('#roleHint'); if (rh) rh.textContent = 'השלט של הפינה שלך. המשחק נשאר במחשב, הבמה כאן.';
    var box = $('#arRemote'); if (!box) { box = document.createElement('div'); box.id = 'arRemote'; box.style.cssText = 'display:flex;flex-direction:column;gap:12px;margin:0 0 18px'; var mn = $('main.am'), bn = $('#arenaReal'); if (bn) bn.after(box); else if (mn) mn.prepend(box); }
    box.hidden = S.s === 'after'; if (box.hidden) return;
    var pc = myPc();
    if (!pc) { R.airKey = undefined; box.innerHTML = '<div class="box" style="border-color:#d9a93f"><div class="dirt" style="font-size:var(--fs-xl)">📱 השלט שלך</div><p class="note" style="margin:6px 0 0">המחשב שלך עוד לא בזירה. נכנסים מהמחשב עם הקישור האישי ומשתפים משם את המשחק. השלט יתחבר אליו לבד.</p></div>'; return; }
    var u = md(pc), a = airOf(pc.identity), dev = A.find(function (p) { return md(p).role === 'dev' && md(p).focus === pc.identity; });
    airChanged(a, !!u.mic);
    var sv = !!track(pc, SRC.screen), sa = !!track(pc, SRC.screenAudio);
    box.innerHTML = '<div class="box" style="border-color:#d7ff3a"><div class="row" style="justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><div><div class="dirt" style="font-size:var(--fs-xl)">📱 השלט · פינה ' + cn(pc) + '</div><div class="note" style="margin:2px 0 0">' + (sv ? '✓' : '✗') + ' המשחק משותף ' + (sa ? '✓' : '✗') + ' סאונד' + (dev ? ' · ברינג עם ' + esc(dev.name) : '') + '</div></div>' +
      '<button type="button" class="btn ' + (u.hand ? 'lime' : 'gh') + '" data-ar="rc" data-v="hand">' + (u.hand ? '✋ היד למעלה · להוריד' : '✋ להרים יד לקורנר') + '</button></div></div>' +
      micBox(a, !!u.mic, true) +
      '<div class="row" style="gap:8px;flex-wrap:wrap"><button type="button" class="btn ' + (R.ear ? 'lime' : 'gh') + ' sm" data-ar="rcEar">' + (R.ear ? '🔊 שומע את הבמה · להשתיק' : '🔇 הבמה מושתקת · לשמוע') + '</button><span class="note">את המנחה, ואת המפתח כשהוא ברינג איתך, שומעים תמיד.</span></div>';
  }

  // ---------- המפתח והמנחה: פסיקות ----------
  function ringTarget() {
    if (R.role === 'dev') return S.peek != null ? R.testers[S.peek] : null;
    if (R.role === 'host') return S.m !== 'all' ? R.testers[S.focus] : null;
    return null;
  }
  function ruleBox(t) {
    if (!t) return '<div class="note">' + (R.role === 'dev' ? 'לחיצה על פינה מכניסה את הבודק לרינג איתך. שם פוסקים.' : 'מעלים פינה לבמה, ואז אפשר לפסוק עליה.') + '</div>';
    var i = R.testers.indexOf(t);
    return '<div class="dirt" style="font-size:var(--fs-xl)">' + (R.role === 'dev' ? 'ברינג עם' : 'על הבמה:') + ' פינה ' + cn(t) + ' · ' + esc(t.name) + '</div><div class="row" style="margin-top:10px"><button class="btn lime sm" data-ar="rule" data-k="jab">✔ ג\'אב</button><button class="btn sm" data-ar="rule" data-k="ko">💥 נוקאאוט</button><button class="btn gh sm" data-ar="design">חלק מהמשחק</button></div><p class="note">נוקאאוט: אחרי שהבודק שחזר מולך. פסיקה נשמרת מיד, ואפשר לבטל אותה ברשימה למטה.</p>';
  }
  function myRulings() { return '<div id="arMine" class="hands" style="margin-top:10px"></div>'; }
  function renderDev(A) {
    if (R.role !== 'dev') return; var box = document.querySelector('#sbDev'); if (!box) return;
    var hands = R.testers.filter(function (p) { return md(p).hand; }).map(function (p) { return '<div><span>✋ פינה ' + cn(p) + ' · ' + esc(p.name) + '</span></div>'; }).join('') || '<div><span class="mut">אין ידיים למעלה</span></div>';
    var hd = box.querySelector('.hands'); if (hd) hd.innerHTML = hands;
    var bx = box.querySelector('.box'); if (bx) bx.innerHTML = ruleBox(ringTarget()) + myRulings();
    var askBtn = box.querySelector(':scope > .btn.gh'); if (askBtn) askBtn.hidden = true;
    listMine();
  }
  function renderHost(A) {
    if (R.role !== 'host') return; var box = document.querySelector('#sbHost .ctrl'); if (!box) return;
    var rows = box.querySelectorAll(':scope > .row');
    if (rows[0]) rows[0].innerHTML = R.phase === 'lobby' ? '<button class="btn lime sm" data-ar="phase" data-v="live">▶ פותחים את הקרב</button>' : R.phase === 'live' ? clkCtl() : '<button class="btn gh sm" data-ar="phase" data-v="live">↩ חזרה ללייב</button>';
    if (rows[1]) rows[1].hidden = true; if (rows[2]) rows[2].hidden = true;
    var hd = box.querySelector('.hands'); if (hd) hd.outerHTML = '<div class="hands" style="margin-top:4px">' + (R.testers.filter(function (p) { return md(p).hand; }).map(function (p) { return '<div><span>✋ פינה ' + cn(p) + ' · ' + esc(p.name) + '</span></div>'; }).join('') || '') + '</div>';
    var rb = box.querySelector('#arHostRule'); if (!rb) { rb = document.createElement('div'); rb.id = 'arHostRule'; rb.className = 'box'; rb.style.marginTop = '10px'; box.appendChild(rb); }
    rb.innerHTML = ruleBox(ringTarget()) + myRulings();
    listMine();
  }
  function listMine() {
    var el = document.getElementById('arMine'); if (!el || !window.PTC) return;
    PTC.rulings(R.ev.id).then(function (rows) {
      var L = rows.filter(function (x) { return x.kind !== 'show' && (R.role === 'host' || x.by_pid === R.me.p); }).slice(-6).reverse();
      el.innerHTML = L.map(function (x) { return '<div style="' + (x.void ? 'opacity:.5' : '') + '"><span>' + (x.kind === 'ko' ? '💥 נוקאאוט' : '🥊 ג\'אב') + ' · ' + esc(PTC.memberName(x.pid) || '') + (x.void ? ' · בוטל' : '') + '</span>' + (x.void ? '' : '<button class="btn gh sm" data-ar="undo" data-id="' + x.id + '">ביטול</button>') + '</div>'; }).join('');
    });
  }
  async function rule(kind) {
    var t = ringTarget(); if (!t) return;
    var res = await PTC.rule(R.ev.id, pidOf(t), kind);
    if (!res || res.error) { note(res && res.error === 'not_live' ? 'אפשר לפסוק רק ביום הקרב.' : 'הפסיקה לא נשמרה (' + ((res && res.error) || 'network') + '). נסו שוב.'); return; }
    var d = { type: 'rule', to: t.identity, kind: kind, by: R.me.name };
    send(d); onRule(d);
  }
  function onRule(d) {
    var who = d.to === R.room.localParticipant.identity ? 'לך' : 'ל' + (nameOf(d.to));
    if (d.kind === 'design') feed('🎮 חלק מהמשחק: ' + nameOf(d.to) + ' · ' + d.by);
    else feed((d.kind === 'ko' ? '💥 נוקאאוט ' : '🥊 ג\'אב ') + who + ' · ' + d.by);
    verdict(d);
    if (d.to === R.room.localParticipant.identity) { R.hand = false; pushMd(); note(d.kind === 'jab' ? 'ג\'אב! המפתח אישר שזה באג.' : d.kind === 'ko' ? 'נוקאאוט! הפלת את המשחק.' : 'המפתח: זה חלק מהמשחק.'); }
    PTC.refreshLive().then(function () { renderBoard(); listMine(); });
  }
  function verdict(d) {
    var o = document.createElement('div'); o.style.cssText = 'position:fixed;inset:0;display:grid;place-items:center;pointer-events:none;z-index:90';
    o.innerHTML = '<div style="padding:18px 34px;background:' + (d.kind === 'ko' ? '#ff4436' : d.kind === 'jab' ? '#d7ff3a' : '#efe6d4') + ';color:#110f0f;transform:rotate(-4deg);box-shadow:8px 8px 0 rgba(0,0,0,.5);text-align:center"><div class="dirt" style="font-size:var(--fs-5xl,64px);line-height:1">' + (d.kind === 'ko' ? 'נוקאאוט!' : d.kind === 'jab' ? 'ג\'אב!' : 'חלק מהמשחק') + '</div><div style="font-weight:700">' + esc(nameOf(d.to)) + ' · ' + esc(d.by) + '</div></div>';
    document.body.appendChild(o); setTimeout(function () { o.remove(); }, 2600);
  }
  function nameOf(id) { var p = all().find(function (q) { return q.identity === id; }); return p ? (p === R.room.localParticipant ? 'אתה' : p.name) : 'מישהו'; }

  // ---------- לוח הערב: מנקודות הלייב ----------
  function renderBoard() {
    if (!R.on || !window.PTC) return;
    var rows = PTC.liveFor(R.ev.id), seen = {};
    // [שם, ג'אבים, נוקאאוטים, אפרקאטים, בזירה, סופי]. סופי רק אחרי שהמפתח דירג את הטופס (20.12)
    var fin = function (pid, live) { var f = PTC.formPart ? PTC.formPart(R.ev.id, pid) : null, ok = !!(f && f.w != null && R.ev.lv);
      return [ok ? (f.g || 0) : '—', ok ? live + (+f.s || 0) : null]; };
    var ps = rows.map(function (r) { seen[r.pid] = 1; var x = fin(r.pid, r.s); return [PTC.memberName(r.pid) || '?', r.jab, r.ko, x[0], r.s, x[1]]; });
    R.testers.forEach(function (p) { var id = pidOf(p); if (!seen[id]) ps.push([p.name, 0, 0, '—', 0, null]); });
    BOARD_LIVE.games = [{ g: (R.ev.games || []).join(' · ') || R.ev.name, ps: ps }];
    if (R.role === 'tester' && R.me) BOARD_LIVE.meName = R.me.name;
    boards();
  }
  // הלוח של הבודק מסמן אותו לפי השם האמיתי, לא לפי שם המוקאפ
  var origBoards = window.boards;
  window.boards = function () {
    if (!R.on || R.role !== 'tester' || !R.me) return origBoards();
    // המוקאפ מחפש בודק בשם קבוע. כאן מציירים את הלוח המלא, מסמנים את השורה שלי, ומקפלים לשורה אחת אם צריך
    var want = miniOpen; miniOpen = true; origBoards(); miniOpen = want;
    var allp = BOARD_LIVE.games.flatMap(function (g) { return g.ps; }).sort(function (a, b) { return b[4] - a[4]; });
    var i = allp.findIndex(function (p) { return p[0] === R.me.name; }), me = allp[i];
    document.querySelectorAll('.chalkb[data-board="live"]').forEach(function (el) {
      el.querySelectorAll('.cb-row').forEach(function (r) { var b = r.querySelector('b'); if (b && b.textContent === R.me.name) r.classList.add('cb-me'); });
      if (!want) el.innerHTML = '<div class="cb-in"><h3 class="cb-h">לוח הערב</h3><div class="cb-mini"><span>' + (me ? 'אתה: ' + me[1] + ' ג׳אבים · ' + me[4] + ' נקודות · מקום ' + (i + 1) + ' מתוך ' + allp.length : 'עוד אין לך פסיקות') + '</span><button type="button" data-mini>הלוח המלא ▾</button></div></div>';
    });
  };

  // ---------- קונסולת המנחה: מי שומע את מי ----------
  function renderCons(A) {
    if (R.role !== 'host') return; var tb = $('#consRows'); if (!tb) return;
    tb.innerHTML = A.map(function (p) { var u = md(p), r = u.role, mic = !!track(p, SRC.mic), ga = !!track(p, SRC.screenAudio);
      var hears = r === 'tester' ? 'מנחה' + (A.some(function (d) { return md(d).role === 'dev' && md(d).focus === p.identity; }) ? ', מפתח (רינג)' : '') : r === 'dev' ? 'מנחה' + (u.focus ? ', ' + nameOf(u.focus) + ' (רינג)' : '') : r === 'host' ? 'מפתחים, הבמה' : 'מנחה, הבמה';
      var st = []; if (u.hand) st.push('✋ יד'); if (r === 'tester' && p.identity === (md(host() || p).stage)) st.push('על הבמה'); if (r === 'dev' && u.focus) st.push('ברינג');
      return '<tr><td>' + esc(p.name) + ' · ' + ROLE_HE[r] + '</td><td class="' + (mic ? 'on' : 'off') + '">' + (mic ? 'פתוח' : 'סגור') + '</td><td>—</td><td>' + (ga ? '<span class="mtr"><i></i></span>' : '—') + '</td><td>' + hears + '</td><td>' + st.join(' · ') + '</td></tr>'; }).join('');
  }

  // ---------- ניתוב סאונד (כמו בניסוי הטכני) ----------
  var audioEls = {};
  function play(p, src, allow) {
    var key = p.identity + '|' + src, t = allow ? track(p, src) : null, cur = audioEls[key];
    if (cur && cur.track !== t) { cur.track.detach(cur.el); cur.el.remove(); delete audioEls[key]; }
    if (t && !audioEls[key]) { var el = t.attach(); document.body.appendChild(el); audioEls[key] = { el: el, track: t }; }
  }
  function route(A) {
    var lp = R.room.localParticipant, h = host(), hm = h ? md(h) : {}, stageId = hm.mode && hm.mode !== 'all' ? hm.stage : null;
    var peekId = S.peek != null && R.testers[S.peek] ? R.testers[S.peek].identity : null;
    // השלט מחובר: המחשב לא מנגן קולות של הזירה (הם בטלפון), כך שהם גם לא נכנסים לשיתוף סאונד המערכת
    var rcOn = R.role === 'tester' && !!myRemote(), meId = R.role === 'remote' ? 'tester-' + R.me.p : lp.identity;
    if (R.role === 'tester') { R.room.remoteParticipants.forEach(function (p) { p.trackPublications.forEach(function (pub) { var want = pub.kind === 'audio'; if (pub.isSubscribed !== want && pub.setSubscribed) pub.setSubscribed(want); }); }); }
    A.forEach(function (p) {
      if (p === lp) return; var u = md(p), voice, game;
      if (R.role === 'tester') { voice = !rcOn && (u.role === 'host' || (u.role === 'dev' && u.focus === lp.identity) || (R.ear && u.role === 'tester' && p.identity === stageId)); game = !rcOn && R.ear && p.identity === stageId; }
      else if (R.role === 'remote') { voice = u.role === 'host' || (u.role === 'dev' && u.focus === meId) || (R.ear && u.role === 'tester' && p.identity === stageId && p.identity !== meId); game = R.ear && p.identity === stageId && p.identity !== meId; }
      else if (R.role === 'dev') { voice = u.role === 'host' || (u.role === 'tester' && p.identity === peekId); game = p.identity === peekId; }
      else if (R.role === 'host') { voice = u.role === 'dev' || (u.role === 'tester' && p.identity === stageId); game = p.identity === stageId; }
      else { var f = peekId || stageId; voice = u.role === 'host' || (u.role === 'dev' && hm.mode === 'dev') || (u.role === 'tester' && p.identity === f); game = p.identity === f; }
      play(p, SRC.mic, voice); play(p, SRC.screenAudio, game);
    });
    Object.keys(audioEls).forEach(function (k) { if (!A.some(function (p) { return k.indexOf(p.identity + '|') === 0; })) { var a = audioEls[k]; a.track.detach(a.el); a.el.remove(); delete audioEls[k]; } });
  }

  // ---------- השופט (פיד) ----------
  function feed(text) {
    var d = new Date(), t = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    R.feed.unshift([t, text]); R.feed = R.feed.slice(0, 8);
    var el = $('#sbFeed'); if (el) el.innerHTML = (el.querySelector('.mv') ? el.querySelector('.mv').outerHTML : '') + '<h2>השופט</h2>' + R.feed.map(function (x) { return '<div><b>' + x[0] + '</b>' + esc(x[1]) + '</div>'; }).join('');
  }
  function note(t) { feed(t); var o = document.createElement('div'); o.className = 'box'; o.style.cssText = 'position:fixed;bottom:22px;inset-inline-start:22px;z-index:95;max-width:420px;background:#1a1712'; o.textContent = t; document.body.appendChild(o); setTimeout(function () { o.remove(); }, 6000); }
  function send(obj) { try { R.room.localParticipant.publishData(new TextEncoder().encode(JSON.stringify(obj)), { reliable: true }); } catch (e) {} }
  function onData(payload, from) {
    var d = {}; try { d = JSON.parse(new TextDecoder().decode(payload)); } catch (e) {}
    // פקודה מהשלט: רק מהטלפון של אותו חבר
    if (d.type === 'rc') { if (R.role === 'tester' && from && from.identity === 'remote-' + R.me.p) {
      if (d.act === 'hand') { R.hand = !R.hand; pushMd(); if (R.hand) send({ type: 'hand', name: R.me.name }); render(); }
      if (d.act === 'mic') toggleMic(); } return; }
    if (d.type === 'rule') onRule(d);
    if (d.type === 'hand') { feed('✋ ' + d.name + ' מרים יד'); if (R.role === 'dev' || R.role === 'host') note('✋ ' + d.name + ' מרים יד'); }
    if (d.type === 'phase') feed(d.v === 'live' ? '🔔 הקרב התחיל' : d.v === 'after' ? '🏁 הקרב נגמר' : '↩ חזרה ללייב');
    if (d.type === 'round') feed('🔔 ' + d.v);
    if (d.type === 'bell') bell();
    later();
  }

  // ---------- כפתורים ----------
  function wire() {
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-ar]'); if (!b || !R.room) return; e.preventDefault(); e.stopPropagation();
      var a = b.dataset.ar;
      if (a === 'share') toggleShare();
      if (a === 'hand') { R.hand = !R.hand; pushMd(); if (R.hand) send({ type: 'hand', name: R.me.name }); render(); }
      if (a === 'rule') rule(b.dataset.k);
      if (a === 'design') { var t = ringTarget(); if (t) { var d = { type: 'rule', to: t.identity, kind: 'design', by: R.me.name }; send(d); onRule(d); } }
      if (a === 'undo') PTC.unrule(+b.dataset.id).then(function (r) { if (r && r.ok) { feed('↩ פסיקה בוטלה'); send({ type: 'rule-undo' }); renderBoard(); listMine(); } else note('הביטול לא נשמר.'); });
      if (a === 'phase') setPhase(b.dataset.v, b);
      if (a === 'askEnd') { R.askEnd = b.dataset.v === '1'; render(); }
      if (a === 'mic') toggleMic();
      if (a === 'rc') rcSend(b.dataset.v);
      if (a === 'rcEar') { R.ear = !R.ear; route(all()); render(); }
      if (a === 'seg') segGo(+b.dataset.i);
      if (a === 'bell') { send({ type: 'bell' }); bell(); feed('🔔 פעמון'); }
      if (a === 'round') { var v = ($('#arRound') || {}).value || ''; R.round = v; var rn = $('#roundName'); if (rn) rn.textContent = v || 'הקרב'; pushMd(); send({ type: 'round', v: v }); feed('🔔 ' + v); }
    }, true);
    var eb = $('#earBtn'); if (eb) eb.addEventListener('click', function () { R.ear = !R.ear; route(all()); });
    // המנחה בוחר מה על הבמה: כל לחיצה בקורנרים או במתג המצב עוברת לכולם
    var origSync = window.sync;
    window.sync = function () { origSync(); if (R.on && R.room && R.role === 'host') pushMd(); if (R.on && S.s === 'after') afterView(); };
    document.getElementById('corners').addEventListener('click', function () { setTimeout(function () { if (R.role === 'host' || R.role === 'dev') pushMd(); route(all()); render(); }, 0); });
    document.getElementById('backBtn').addEventListener('click', function () { setTimeout(function () { if (R.role === 'dev') pushMd(); route(all()); render(); }, 0); });
    var rn = $('#roundName'); if (rn) rn.textContent = 'הקרב';
    if (R.role === 'host') { var sm = $('#segM'), cx = document.querySelector('#sbHost .ctrl'); if (sm && cx) { sm.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin:8px 0'; cx.insertBefore(sm, cx.firstChild); } }
    var ah = document.getElementById('afterCta'); if (ah && R.role === 'host') ah.innerHTML = '<span class="note">הפסיקות כבר בכלי הבקרה. בוחרים שם את הופעת הערב.</span>';
    setInterval(function () { if (R.on) PTC.refreshLive().then(renderBoard); }, 15000);
  }
})();
