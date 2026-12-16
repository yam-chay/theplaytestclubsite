/* מועדון הפלייטסט · הזירה: הפינה הפתוחה (ספארינג) ושורת המפתח.
   מוקאפ. לפי כלי הבדיקות (תחום "משחקים פתוחים"):
   דמה = משחקים מדומים בכל המצבים, לחיצות שעובדות בדפדפן בלבד.
   מה שפורסם = ספארינג אמיתי: מקומות ומצב מ־Supabase, והבילד והטופס רק דרך הקוד האישי (8.12).
   נקי = אין משחקים פתוחים.
   שורת המפתח מופיעה רק למי שהגיש משחק. אין בחירת תפקיד: מי שאין לו משחק לא רואה אותה.
   קישורי בילד לעולם לא עוברים בנתונים הציבוריים (site_snapshot). בבנייה: רק דרך הקוד האישי. */
(function () {
  var DAY = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];
  function inDays(n) { var d = new Date(); d.setHours(23, 59, 0, 0); d.setDate(d.getDate() + n); return d; }
  function fmt(d) { return 'יום ' + DAY[d.getDay()] + ' ' + d.getDate() + '.' + (d.getMonth() + 1); }
  function left(d) { var h = Math.round((d - Date.now()) / 36e5); return h < 48 ? 'עוד ' + h + ' שעות' : 'עוד ' + Math.round(h / 24) + ' ימים'; }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // st: none | pending | approved | sent | rated | full
  var DEMO = [
    { id: 'ashfall', game: 'ASHFALL', dev: 'מאיה ר.', tags: 'אקשן · PC · כ־20 דקות', closes: inDays(4), rateBy: inDays(9), cap: 8, taken: 5, st: 'approved', build: 'itch' },
    { id: 'hello', inv: true, game: 'HELL O', dev: 'שירה ה.', tags: 'רוגלייט · PC · כ־30 דקות', closes: inDays(6), rateBy: inDays(11), cap: 6, taken: 3, st: 'none' },
    { id: 'space', inv: true, game: 'SPACE ACTIONS', dev: 'גל נ.', tags: 'יריות · PC + שלט · כ־15 דקות', closes: inDays(5), rateBy: inDays(10), cap: 6, taken: 4, st: 'pending' },
    { id: 'cubes', game: 'קוביות בחושך', dev: 'עומר ג.', tags: 'פאזל · PC · כ־25 דקות', closes: inDays(1), rateBy: inDays(4), cap: 6, taken: 6, st: 'sent' },
    { id: 'soloris', game: 'SOLORIS', dev: 'איתי ס.', tags: 'הרפתקאות · PC · כ־40 דקות', closes: inDays(-3), rateBy: inDays(2), cap: 8, taken: 8, st: 'rated', pts: 13 },
    { id: 'giga', game: 'GIGAMASK', dev: 'גל נ.', tags: 'קו־אופ · PC · כ־30 דקות', closes: inDays(3), rateBy: inDays(8), cap: 4, taken: 4, st: 'full' }
  ];
  var ORDER = { approved: 0, none: 1, pending: 2, sent: 3, rated: 4, full: 5 };
  // המשחק שלי כמפתח (בדמה נבחר בכלי הבדיקות): none | pending | sched | open
  var devSt = 'none';
  var MY = { game: 'קופסת שעון', fight: "ג'אב וורס #2", fightAt: inDays(2), cap: 6, taken: 6, forms: 5, rated: 2, rateBy: inDays(4), warns: 0 };

  function mode() { return window.PTCT ? PTCT.mode('open') : 'demo'; }

  // הכפתור לבילד לפי סוג הקישור: חנות = לשחק, קובץ = להוריד
  function buildBtn(kind) {
    var L = { itch: 'לשחק ב־itch ↗', steam: 'לשחק ב־Steam ↗', file: 'להוריד את הבילד ⬇' };
    return '<a class="btn lime sm" href="#" data-demo-link>' + (L[kind] || L.file) + '</a>';
  }
  function row(g) {
    var st = g.st, mine = st === 'approved' || st === 'sent' || st === 'rated', done = st === 'rated' || st === 'full';
    if (st === 'none' && !g.inv) st = 'approved';
    var k = (g.inv ? 'בהזמנה · ' : '') + (st === 'rated' ? 'נסגר ' + fmt(g.closes) : 'פתוח עד ' + fmt(g.closes) + ' · ' + left(g.closes));
    var act = {
      none: '<button class="btn lime sm" data-req="' + g.id + '">לבקש מקום</button>',
      pending: '<span class="og-stamp" style="color:#d7ff3a">ביקשת מקום</span><button class="btn gh sm" data-cancel="' + g.id + '">לבטל</button>',
      approved: '<a class="btn lime sm" href="#" data-send="' + g.id + '">לטופס</a><a class="btn gh sm" href="V3Fights.html#open">לבילד בלוח הקרבות</a>',
      sent: '<span class="og-stamp" style="color:#d7ff3a">שלחת ✓</span><span class="m">מדרגים עד ' + fmt(g.rateBy) + '</span>',
      rated: '<span class="og-pts" dir="ltr">+' + g.pts + '</span>',
      full: '<span class="og-stamp" style="color:rgba(239,230,212,.6)">מלא</span>'
    }[st];
    return '<div class="orow' + (mine && !done ? ' mine' : '') + (done ? ' done' : '') + '"><div><div class="k">' + k + '</div><div class="n">' + esc(g.game) + '</div><div class="m">' + esc(g.dev) + ' · ' + esc(g.tags) + '</div></div>' +
      '<div class="seat">' + (st === 'rated' ? 'השתתפת' : st === 'full' ? 'נסגר' : g.cap - g.taken ? '<b>' + (g.cap - g.taken) + '</b> מקומות נשארו' : 'אין מקומות') + '</div><div class="og-act">' + act + '</div></div>';
  }

  // שורת המפתח: מה היא נותנת בכל שלב
  function devRow() {
    if (devSt === 'none') return '';
    var head = '<div class="dv-k">המשחק שלך</div><div class="dv-n">' + esc(MY.game) + '</div>', body = '', go = '';
    if (devSt === 'pending') {
      body = '<div class="dv-s">הוגש. השופט עובר על ההגשות ומשבץ לקרב או לספארינג. בינתיים: בילד עם עצירה ושמירה, ומסמך מקשים.</div>';
      go = '<a class="btn gold sm" href="V3Submit.html">ההגשה שלך</a>';
    } else if (devSt === 'sched') {
      body = '<div class="dv-s">משובץ ל־' + MY.fight + ' · ' + fmt(MY.fightAt) + ' 20:00 · ' + left(MY.fightAt) + '.</div>' +
        '<div class="dv-nums"><span>✓ בילד</span><span style="opacity:.6">○ מסמך מקשים</span><span style="opacity:.6">○ עצירה ושמירה</span></div>';
      go = '<button class="btn gold sm" data-guide="dev">איך זה עובד למפתח</button><a class="og-lnk" href="V3Submit.html">לעדכן בילד</a>';
    } else {
      var wait = MY.forms - MY.rated;
      body = '<div class="dv-s">בספארינג עד ' + fmt(MY.rateBy) + '. איחור משמעותי בדירוג = אזהרה. שתי אזהרות = פסילה.</div>' +
        '<div class="dv-nums"><span><b>' + MY.taken + '/' + MY.cap + '</b>שחקנים</span><span><b>' + MY.forms + '</b>טפסים</span><span class="' + (wait ? 'hot' : '') + '"><b>' + wait + '</b>מחכים לדירוג</span><span><b>' + MY.warns + '/2</b>אזהרות</span></div>';
      go = '<a class="btn lime sm" href="#" data-demo-link>לדרג טפסים</a>';
    }
    return '<div class="dv"><div>' + head + body + '</div><div class="dv-go">' + go + '</div></div>';
  }

  // אמיתי (8.12): ספארינג פתוח שבוע מיום הפתיחה. המצב והמקומות מ־Supabase, הלינקים רק דרך הקוד האישי
  // 16.12: השלב מ־ptc-store, אותו חישוב כמו השרת ולוח הקרבות. גיבוי רק אם הקובץ הישן בזיכרון המטמון
  function phase(e) { if ((e.type || 'jab') !== 'open') return ''; if (PTC.sparPhase) return PTC.sparPhase(e); var d = new Date(e.date + 'T00:00:00'), t = new Date(); t.setHours(0, 0, 0, 0); return d > t ? 'soon' : t - d < 7 * 864e5 ? 'open' : 'closed'; }
  function sparOpen(e) { return phase(e) === 'open'; }
  // ספארינג שנסגר בשלושת השבועות האחרונים: מופיע רק למי שהיה לו מקום בו ("שלחת", "השתתפת +N")
  function sparRecent(e) { var p = phase(e); if (p !== 'closed' && p !== 'done') return false; var d = new Date(e.date + 'T12:00:00'); return Date.now() - d < 28 * 864e5; }
  function closeOf(e) { var d = new Date(e.date + 'T23:59:00'); d.setDate(d.getDate() + 6); return d; }
  function realRows() {
    if (!window.PTC || !PTC.events()) return '';
    var forms = PTC.formsFor().filter(function (f) { return f.type === 'open'; }), h = '';
    PTC.events().filter(function (e) { return sparOpen(e) || sparRecent(e); }).forEach(function (e) {
      var sp = PTC.spar(e.id), cl = closeOf(e), isOpen = sparOpen(e);
      (e.games || []).forEach(function (gm, gi) {
        var cap = (e.caps || [])[gi] || ''; if (!/^https:\/\//.test(cap)) cap = '';
        var g = sp && sp.games.find(function (x) { return x.game === gm; }), f = forms.find(function (x) { return x.event === e.name && (!x.game || x.game === gm); });
        if (!isOpen && !(g && (g.status === 'taken' || g.status === 'approved'))) return;
        var k = isOpen ? (g && g.access === 'invite' ? 'בהזמנה · ' : '') + 'פתוח עד ' + fmt(cl) + ' · ' + left(cl) : 'נסגר ' + fmt(cl), act, seat = '', mine = false, done = !isOpen;
        var a = ' data-e="' + esc(e.id) + '" data-g="' + esc(gm) + '"';
        var own = (PTC.myDevEvents ? PTC.myDevEvents() : []).some(function (x) { return x.id === e.id; });
        if (own) act = '<span class="og-stamp" style="color:#b9a2ff">המשחק שלך</span><span class="m">מפתחים לא בודקים את עצמם</span>';
        else if (!g) act = '<span class="m">השופט עוד פותח את המשחק הזה</span>';
        else {
          var st = g.status, ok = st === 'taken' || st === 'approved', full = g.taken >= g.cap;
          mine = ok;
          if (ok && f && f.dlv) { act = '<span class="og-pts" dir="ltr">+' + f.pts + '</span>'; done = true; seat = 'השתתפת'; }
          else if (ok && f && f.sent) act = '<span class="og-stamp" style="color:#d7ff3a">שלחת ✓</span><span class="m">המפתח מדרג</span>';
          else if (ok && g.formOpen) act = '<button class="btn lime sm" data-sp="form"' + a + '>לטופס</button><button class="btn gh sm" data-sp="build"' + a + '>לבילד</button><span class="m">הטופס פתוח עד ' + fmt(new Date(g.formUntil)) + '</span>';
          else if (ok && !isOpen) { act = '<span class="og-stamp" style="color:rgba(239,230,212,.6)">נסגר</span><span class="m">' + (g.mine && g.mine.opened_at ? 'לא נשלח טופס' : 'לא שיחקת בשבוע הזה') + '</span>'; seat = 'היה לך מקום'; }
          else if (ok && g.mine && g.mine.opened_at) act = '<span class="m">48 השעות לטופס עברו</span><button class="btn gh sm" data-sp="build"' + a + '>לבילד</button>';
          else if (ok) act = '<button class="btn lime sm" data-sp="build"' + a + '>לשחק</button><span class="m">הטופס נפתח לך ל־48 שעות מהרגע הזה</span>';
          else if (st === 'requested') act = '<span class="og-stamp" style="color:#d7ff3a">ביקשת מקום</span><button class="btn gh sm" data-sp="cancel"' + a + '>לבטל</button>';
          else if (st === 'declined') { act = '<span class="og-stamp" style="color:rgba(239,230,212,.6)">לא הפעם</span>'; done = true; }
          else if (full) { act = '<span class="og-stamp" style="color:rgba(239,230,212,.6)">מלא</span>'; done = true; seat = 'נסגר'; }
          else if (g.access === 'invite') act = '<button class="btn lime sm" data-sp="req"' + a + '>לבקש מקום</button>';
          else act = '<button class="btn lime sm" data-sp="take"' + a + '>לקחת מקום ולשחק</button>';
          if (!seat) seat = g.cap - g.taken > 0 ? '<b>' + (g.cap - g.taken) + '</b> מקומות נשארו' : 'אין מקומות';
        }
        h += '<div class="orow' + (mine && !done ? ' mine' : '') + (done ? ' done' : '') + (isOpen ? ' live' : '') + '"><div class="og-id">' + (cap ? '<img class="og-cap" src="' + esc(cap) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : '') + '<div><div class="k">' + k + '</div><div class="n">' + esc(gm) + '</div><div class="m">' + esc(e.name) + '</div></div></div><div class="seat">' + seat + '</div><div class="og-act">' + act + '</div></div>';
      });
    });
    return h;
  }
  // שורת המפתח האמיתית: רק למי שהמשחק שלו בספארינג פתוח. האזהרות שלו בלבד, מהשרת
  var myW = null;
  function realDevRow() {
    if (!window.PTC || !PTC.myDevEvents) return '';
    var e = PTC.myDevEvents().find(function (x) { return sparOpen(x) || phase(x) === 'closed'; }); if (!e) return '';
    if (myW === null) { myW = {}; PTC.myWarnings().then(function (w) { myW = w || {}; render(); }); }
    var sp = PTC.spar(e.id), cap = sp ? sp.cap : 0, taken = sp ? sp.taken : 0;
    var dF = (PTC.devForms ? PTC.devForms() : []).filter(function (f) { return f.e === e.id; }), nF = dF.length, wait = dF.filter(function (f) { return !f.r; }).length;
    return '<div class="dv"><div><div class="dv-k">המשחק שלך</div><div class="dv-n">' + esc((e.games || []).join(' · ')) + '</div>' +
      '<div class="dv-s">' + (sparOpen(e) ? 'בספארינג עד ' : 'הספארינג נסגר ב־') + fmt(closeOf(e)) + '. כל טופס צריך דירוג. איחור משמעותי בדירוג = אזהרה. שתי אזהרות = פסילה.</div>' +
      '<div class="dv-nums"><span><b>' + taken + '/' + cap + '</b>שחקנים</span><span><b>' + nF + '</b>טפסים</span><span class="' + (wait ? 'hot' : '') + '"><b>' + wait + '</b>מחכים לדירוג</span><span class="' + (myW && myW.warns ? 'hot' : '') + '"><b>' + ((myW && myW.warns) || 0) + '/2</b>אזהרות</span></div></div>' +
      '<div class="dv-go">' + (nF ? '<a class="btn lime sm" href="V3Profile.html#rate">' + (wait ? 'לדרג טפסים' : 'לטפסים שדירגת') + '</a>' : '<span class="m">הטפסים יופיעו כאן כשבודקים ישלחו</span>') + '</div></div>';
  }
  function render() {
    var list = document.getElementById('ogList'); if (!list) return;
    var m = mode(), empty = '<div class="og-empty">אין כרגע משחקים פתוחים. כשהשופט פותח ספארינג, הם מופיעים כאן.</div>';
    if (m === 'empty') list.innerHTML = empty;
    else if (m === 'real') list.innerHTML = realRows() || empty;
    else list.innerHTML = DEMO.slice().sort(function (a, b) { return ORDER[a.st] - ORDER[b.st]; }).map(row).join('');
    document.getElementById('ogFoot').innerHTML = 'הבילד נמצא בפוסטר שבלוח הקרבות. חוק 3 חל גם כאן.' + (devSt === 'none' ? ' · יש לך משחק בפיתוח? <a href="V3Submit.html">להגיש לבדיקה</a>' : '');
    document.getElementById('ogDev').innerHTML = m === 'demo' ? devRow() : m === 'real' ? realDevRow() : '';
    var n = m === 'demo' ? DEMO.filter(function (g) { return g.st !== 'rated' && g.st !== 'full'; }).length : m === 'real' ? document.querySelectorAll('#ogList .orow.live').length : 0;
    var on = document.getElementById('opN'); if (on) on.textContent = n;
    // אין משחקים פתוחים: הקטע מתקפל לבד. אחרי שהחבר פתח או סגר בעצמו, לא נוגעים
    var tg = document.getElementById('opTgl');
    if (tg && !userFold && m !== 'demo') { var o = !!document.querySelector('#ogList .orow'); tg.setAttribute('aria-expanded', o); document.getElementById('opFold').classList.toggle('open', o); document.getElementById('opLbl').textContent = o ? 'לסגור' : 'לפתוח את הספארינג'; }
  }
  var userFold = false;

  document.addEventListener('click', function (e) {
    var sb = e.target.closest('[data-sp]');
    if (sb && window.PTC && mode() === 'real') {
      e.preventDefault(); var ev = sb.getAttribute('data-e'), g = sb.getAttribute('data-g'), a = sb.getAttribute('data-sp'), done = function (d) { if (d && d.error) alert({ full: 'המקומות נגמרו רגע לפניך.', closed: 'הספארינג כבר נסגר.', own_game: 'זה המשחק שלך.', not_member: 'פתחו פעם אחת את הקישור האישי מהמועדון.' }[d.error] || 'משהו השתבש. נסו שוב.'); render(); };
      if (a === 'take') PTC.sparTake(ev, g).then(done);
      else if (a === 'req') PTC.sparClaim(ev, g).then(done);
      else if (a === 'cancel') PTC.sparCancel(ev, g).then(done);
      else PTC.sparGo(ev, g, a === 'form' ? 'form' : 'build').then(done);
      return;
    }
    var gd = e.target.closest('[data-guide]'); if (gd && window.openGuide) { openGuide(gd.getAttribute('data-guide')); return; }
    var t = e.target.closest('[data-req],[data-cancel],[data-send],[data-demo-link]'); if (!t || mode() !== 'demo') return;
    e.preventDefault();
    var id = t.getAttribute('data-req') || t.getAttribute('data-cancel') || t.getAttribute('data-send');
    var g = DEMO.find(function (x) { return x.id === id; });
    if (g && t.hasAttribute('data-req')) g.st = 'pending';
    else if (g && t.hasAttribute('data-cancel')) g.st = 'none';
    else if (g && t.hasAttribute('data-send')) g.st = 'sent';
    else { t.animate([{ transform: 'scale(1)' }, { transform: 'scale(.95)' }, { transform: 'scale(1)' }], 200); return; }
    render();
  });
  document.addEventListener('DOMContentLoaded', function () {
    var tg = document.getElementById('opTgl');
    if (tg) tg.onclick = function () { userFold = true; var o = tg.getAttribute('aria-expanded') !== 'true'; tg.setAttribute('aria-expanded', o); document.getElementById('opFold').classList.toggle('open', o); document.getElementById('opLbl').textContent = o ? 'לסגור' : 'לפתוח את הספארינג'; };
    var sd = document.getElementById('segD');
    if (sd) sd.onclick = function (e) { var b = e.target.closest('button'); if (!b) return; devSt = b.getAttribute('data-d'); sd.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); render(); };
    render();
  });
  window.addEventListener('ptc-store', render);
})();
