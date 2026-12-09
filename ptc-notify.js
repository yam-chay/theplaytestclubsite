/* מועדון הפלייטסט · התראות על הפרופיל בניווט: משימות פתוחות + חדשות שעוד לא נראו */
(function () {
  function TASKS_NOW() { return (window.PTC && PTC.tasksFor) ? PTC.tasksFor() : []; }
  function NEWS_NOW() { return (window.PTC && PTC.news) ? PTC.news() : []; }
  function COUNT() { return TASKS_NOW().length + NEWS_NOW().filter(function (n) { return n.unseen; }).length; }
  var TASKS = [];
  var css = '' +
    '.ptc-bell{position:absolute;top:-6px;left:-8px;z-index:3;min-width:22px;height:22px;padding:0 5px;box-sizing:border-box;border-radius:11px;border:2px solid #14110f;background:#e8553e;color:#14110f;font:700 13px/18px "Frank Ruhl Libre",serif;text-align:center;cursor:pointer;animation:ptcBell 2.4s ease-in-out infinite}' +
    '.ptc-bell:focus-visible{outline:2px solid #efe6d4;outline-offset:2px}' +
    '@keyframes ptcBell{0%,86%,100%{transform:none}90%{transform:rotate(-14deg) scale(1.12)}95%{transform:rotate(10deg) scale(1.08)}}' +
    '.ptc-nav-me{position:relative}' +
    '.ptc-inbox{position:fixed;z-index:80;width:min(340px,calc(100vw - 24px));box-sizing:border-box;padding:16px 16px 10px;background:#15120f;color:#efe6d4;border:2px solid rgba(239,230,212,.7);box-shadow:7px 9px 0 rgba(0,0,0,.55);transform-origin:0 0;animation:ptcInbox .28s cubic-bezier(.2,.9,.3,1.25) both;' +
    'background-image:repeating-linear-gradient(0deg,transparent 0 31px,rgba(239,230,212,.06) 31px 32px);font-family:"Frank Ruhl Libre",serif}' +
    '@keyframes ptcInbox{from{opacity:0;transform:translateY(-8px) rotate(-2deg) scale(.96)}}' +
    '.ptc-inbox::before{content:"";position:absolute;top:-12px;right:55%;width:56px;height:16px;background:rgba(232,85,62,.5);transform:rotate(-4deg)}' +
    '.ptc-inbox h3{margin:0 0 6px;font:400 22px "Rubik Dirt",sans-serif;display:flex;justify-content:space-between;align-items:center}' +
    '.ptc-inbox h3 small{font:700 13px "Frank Ruhl Libre",serif;color:rgba(239,230,212,.6)}' +
    '.ptc-inbox a{display:grid;grid-template-columns:auto 1fr;gap:2px 12px;padding:10px 4px;border-top:1px dashed rgba(239,230,212,.2);color:inherit;text-decoration:none}' +
    '.ptc-inbox a:hover{background:rgba(239,230,212,.05)}' +
    '.ptc-inbox i{grid-row:span 2;align-self:start;margin-top:2px;padding:1px 8px;border:1.5px solid rgba(239,230,212,.5);font:700 12px "Frank Ruhl Libre",serif;font-style:normal;transform:rotate(-3deg)}' +
    '.ptc-inbox a.hot i{background:#e8553e;border-color:#e8553e;color:#14110f}' +
    '.ptc-inbox h4{margin:10px 4px 2px;font:700 12px "Frank Ruhl Libre",serif;color:rgba(239,230,212,.55)}' +
    '.ptc-inbox a.new{background:rgba(217,169,63,.1)}.ptc-inbox a.new i{border-color:#d9a93f;color:#d9a93f}.ptc-inbox a.new b::before{content:"";display:inline-block;width:8px;height:8px;margin-inline-end:6px;border-radius:50%;background:#d9a93f;vertical-align:middle}' +
    '.ptc-inbox b{font-size:15px}.ptc-inbox span{font-size:13px;color:rgba(239,230,212,.65)}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var box = null;
  function close() { if (box) { box.remove(); box = null; } }
  function open(bell) {
    close(); TASKS = TASKS_NOW(); var NEWS = NEWS_NOW(), nNew = NEWS.filter(function (n) { return n.unseen; }).length;
    box = document.createElement('div'); box.className = 'ptc-inbox'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'מה חדש ומשימות');
    var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    var row = function (x, cls) { return '<a href="' + esc(x.href) + '"' + (cls ? ' class="' + cls + '"' : '') + '><i>' + esc(x.k) + '</i><b>' + esc(x.t) + '</b><span>' + esc(x.s) + '</span></a>'; };
    var h = '<h3>' + (nNew ? 'חדש אצלך' : 'מה חדש') + ' <small>' + (nNew ? nNew + ' חדשים · ' : '') + TASKS.length + ' משימות</small></h3>';
    if (TASKS.length) { h += '<h4>משימות פתוחות</h4>'; TASKS.forEach(function (x) { h += row(x, x.hot ? 'hot' : ''); }); }
    var shown = NEWS.filter(function (n) { return n.unseen; }).concat(NEWS.filter(function (n) { return !n.unseen; })).slice(0, 6);
    if (shown.length) { h += '<h4>' + (nNew ? 'עוד לא ראית' : 'עדכונים אחרונים') + '</h4>'; shown.forEach(function (x) { h += row(x, x.unseen ? 'new' : ''); }); }
    if (!TASKS.length && !shown.length) h += '<p style="margin:8px 4px 10px;color:rgba(239,230,212,.65)">אין כרגע משימות או עדכונים.</p>';
    box.innerHTML = h; document.body.appendChild(box);
    if (nNew && window.PTC && PTC.markNewsSeen) setTimeout(function () { PTC.markNewsSeen(); }, 600);
    var r = bell.getBoundingClientRect();
    box.style.top = (r.bottom + 12) + 'px';
    box.style.left = Math.max(12, Math.min(r.left - 8, innerWidth - box.offsetWidth - 12)) + 'px';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.ptc-bell');
    if (b) { e.preventDefault(); e.stopPropagation(); if (box) close(); else open(b); return; }
    if (box && !box.contains(e.target)) close();
  }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  addEventListener('scroll', close, { passive: true }); addEventListener('resize', close);
  function ensure() {
    var N = COUNT();
    document.querySelectorAll('.ptc-nav-me').forEach(function (me) {
      var b = me.querySelector('.ptc-bell');
      if (!N) { if (b) b.remove(); return; }
      if (!b) {
        b = document.createElement('span'); b.className = 'ptc-bell'; b.setAttribute('role', 'button'); b.tabIndex = 0;
        b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (box) close(); else open(b); } });
        me.appendChild(b);
      }
      if (b.textContent !== String(N)) { b.textContent = N; b.setAttribute('aria-label', N + ' דברים חדשים ומשימות פתוחות'); }
    });
  }
  // עדכון נחשב "נראה" גם כשנכנסים לדף שהוא מוביל אליו (למשל טופס שהגיע למפתח, כשנכנסים לפרופיל). לא רק דרך התיבה
  var here = (location.pathname.split('/').pop() || 'V3Hub.html'), seenT = null;
  function seenHere() { clearTimeout(seenT); seenT = setTimeout(function () {
    if (!window.PTC || !PTC.markNewsSeen || document.hidden) return;
    PTC.markNewsSeen(function (n) { return String(n.href || '').split('#')[0] === here; }); }, 2500); }
  window.addEventListener('ptc-store', function () { ensure(); seenHere(); });
  document.addEventListener('visibilitychange', seenHere);
  setInterval(ensure, 400); document.addEventListener('DOMContentLoaded', ensure);
})();
