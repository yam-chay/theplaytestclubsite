/* מועדון הפלייטסט · הזירה: הפינה הפתוחה (ספארינג) ושורת המפתח.
   מוקאפ. לפי כלי הבדיקות (תחום "משחקים פתוחים"):
   דמה = משחקים מדומים בכל המצבים, לחיצות שעובדות בדפדפן בלבד.
   מה שפורסם = רק מה שכלי הבקרה כבר מפרסם (ספארינג, הטופס שלי). בלי קישורי בילד.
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

  function realRows() {
    if (!window.PTC || !PTC.events()) return '';
    var forms = PTC.formsFor().filter(function (f) { return f.type === 'open'; }), h = '';
    PTC.events().filter(function (e) { return e.open && !PTC.hasRes(e); }).forEach(function (e) {
      (e.games || []).forEach(function (gm) {
        var f = forms.find(function (x) { return x.event === e.name; }), act;
        if (f && f.dlv) act = '<span class="og-pts" dir="ltr">+' + f.pts + '</span>';
        else if (f && f.sent) act = '<span class="og-stamp" style="color:#d7ff3a">שלחת ✓</span>';
        else if (f) act = '<a class="btn lime sm" href="' + esc(f.url) + '" target="_blank" rel="noopener">לטופס</a>';
        else act = '<span class="m">בקשת מקום נפתחת בקרוב</span>';
        h += '<div class="orow' + (f ? ' mine' : '') + '"><div><div class="k">' + esc(e.name) + '</div><div class="n">' + esc(gm) + '</div></div><div></div><div class="og-act">' + act + '</div></div>';
      });
    });
    return h;
  }

  function render() {
    var list = document.getElementById('ogList'); if (!list) return;
    var m = mode(), empty = '<div class="og-empty">אין כרגע משחקים פתוחים. כשהשופט פותח ספארינג, הם מופיעים כאן.</div>';
    if (m === 'empty') list.innerHTML = empty;
    else if (m === 'real') list.innerHTML = realRows() || empty;
    else list.innerHTML = DEMO.slice().sort(function (a, b) { return ORDER[a.st] - ORDER[b.st]; }).map(row).join('');
    document.getElementById('ogFoot').innerHTML = 'הבילד נמצא בפוסטר שבלוח הקרבות. חוק 3 חל גם כאן.' + (devSt === 'none' ? ' · יש לך משחק בפיתוח? <a href="V3Submit.html">להגיש לבדיקה</a>' : '');
    document.getElementById('ogDev').innerHTML = m === 'demo' ? devRow() : '';
    var n = m === 'demo' ? DEMO.filter(function (g) { return g.st !== 'rated' && g.st !== 'full'; }).length : m === 'real' ? document.querySelectorAll('#ogList .orow').length : 0;
    var on = document.getElementById('opN'); if (on) on.textContent = n;
  }

  document.addEventListener('click', function (e) {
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
    if (tg) tg.onclick = function () { var o = tg.getAttribute('aria-expanded') !== 'true'; tg.setAttribute('aria-expanded', o); document.getElementById('opFold').classList.toggle('open', o); document.getElementById('opLbl').textContent = o ? 'לסגור' : 'לפתוח את הספארינג'; };
    var sd = document.getElementById('segD');
    if (sd) sd.onclick = function (e) { var b = e.target.closest('button'); if (!b) return; devSt = b.getAttribute('data-d'); sd.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); render(); };
    render();
  });
  window.addEventListener('ptc-store', render);
})();
