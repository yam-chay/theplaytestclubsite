/* מועדון הפלייטסט · כלי בדיקות (מוקאפ).
   כפתור "בדיקות" בכל דף: אקראי, ניקוי וחזרה לדמה, לדף הזה או לכל האתר.
   משפיע רק על הדפדפן הזה (localStorage). לא נוגע ב־club.json, בכלי הבקרה או ב־Supabase.
   תחומים: fights (ערבים וקרבות), board (טבלה), chat (צ'אט), me (הפרופיל שלי: נקודות, טפסים, בקשות, רקורד).
   בתבנית: data-demo="board" מוסתר כשהתחום נוקה; data-empty="board" מוצג רק אז. */
(function () {
  var KEY = 'ptc_empty', ALL = ['fights', 'board', 'chat', 'me'];
  var PAGES = {
    'V3Hub.html': { name: 'הבית', doms: ALL, rnd: 'randomizeMe', rndLbl: 'פרופיל אקראי' },
    'V3Fights.html': { name: 'הקרבות', doms: ['fights'] },
    'V3Table.html': { name: 'הטבלה', doms: ['board'], rnd: 'shuffle', rndLbl: 'טבלה אקראית' },
    'V3Chat.html': { name: "הצ'אט", doms: ['chat'], rnd: 'shuffle', rndLbl: "צ'אט אקראי" },
    'V3Profile.html': { name: 'הפרופיל', doms: ['me'], rnd: 'randomizeMe', rndLbl: 'פרופיל אקראי' },
    'V3Settings.html': { name: 'ההגדרות', doms: ['me'], rnd: 'randomizeMe', rndLbl: 'פרופיל אקראי' },
    'V3Submit.html': { name: 'הגשת משחק', doms: [], form: true },
    'V3Arena.html': { name: 'הזירה', doms: [], rnd: 'nextRound', rndLbl: 'לסיבוב הבא' }
  };
  var page = (location.pathname.split('/').pop() || 'V3Hub.html');
  var P = PAGES[page] || PAGES['V3Hub.html'];
  function get() { try { return JSON.parse(localStorage.getItem(KEY) || '[]') || []; } catch (e) { return []; } }
  function put(a) { try { if (a.length) localStorage.setItem(KEY, JSON.stringify(a)); else localStorage.removeItem(KEY); } catch (e) {} }
  var ZERO = { name: 'נועה ב.', rank: 0, pts: 0, t: [1, 1, 1, 1], ap: 0, jb: 0, pw: '0', up: 0 };
  function apply() { var a = get(); ALL.forEach(function (d) { document.documentElement.classList.toggle('ptc-x-' + d, a.indexOf(d) >= 0); }); }
  function setDoms(doms, on) {
    var a = get().filter(function (d) { return doms.indexOf(d) < 0; });
    if (on) a = a.concat(doms);
    put(a);
    if (doms.indexOf('me') >= 0) { try { if (on) localStorage.setItem('ptc_me', JSON.stringify(Object.assign({}, ZERO, { name: myName() }))); else localStorage.removeItem('ptc_me'); } catch (e) {} }
  }
  function myName() { try { var m = JSON.parse(localStorage.getItem('ptc_me') || 'null'); return (m && m.name) || ZERO.name; } catch (e) { return ZERO.name; } }
  window.PTCT = { empty: function (d) { return get().indexOf(d) >= 0; }, doms: function () { return get(); } };
  apply();

  var css = '' +
    '[data-empty]{display:none!important}' +
    ALL.map(function (d) { return 'html.ptc-x-' + d + ' [data-demo~="' + d + '"]{display:none!important}html.ptc-x-' + d + ' [data-empty~="' + d + '"]{display:block!important}'; }).join('') +
    '.ptc-empty{box-sizing:border-box;padding:22px 24px;border:2px dashed rgba(239,230,212,.35);font-family:"Frank Ruhl Libre",serif;font-size:var(--fs-md,18px);font-weight:500;line-height:1.45}' +
    '.ptc-empty b{display:block;margin-bottom:6px;font:400 var(--fs-2xl,26px)/1.1 "Rubik Dirt",sans-serif}' +
    '.ptc-tb{position:fixed;left:14px;bottom:14px;z-index:95;font-family:"Frank Ruhl Libre",serif;direction:rtl}' +
    '.ptc-tb>button{padding:6px 12px;background:#15120f;color:#efe6d4;border:2px dashed rgba(239,230,212,.55);font:700 14px "Frank Ruhl Libre",serif;cursor:pointer;box-shadow:3px 3px 0 rgba(0,0,0,.5)}' +
    '.ptc-tb>button[aria-expanded=true]{border-style:solid}' +
    '.ptc-tb .pnl{position:absolute;left:0;bottom:calc(100% + 8px);width:min(300px,calc(100vw - 28px));box-sizing:border-box;padding:14px 14px 12px;background:#15120f;color:#efe6d4;border:2px solid rgba(239,230,212,.7);box-shadow:6px 8px 0 rgba(0,0,0,.55)}' +
    '.ptc-tb h4{margin:0 0 2px;font:400 20px "Rubik Dirt",sans-serif}' +
    '.ptc-tb .st{font-size:13px;color:rgba(239,230,212,.65);margin-bottom:8px}' +
    '.ptc-tb .row{display:flex;flex-wrap:wrap;gap:6px}' +
    '.ptc-tb .row button{flex:1 1 auto;padding:7px 10px;background:none;color:inherit;border:2px solid rgba(239,230,212,.45);font:700 14px "Frank Ruhl Libre",serif;cursor:pointer}' +
    '.ptc-tb .row button:hover:not(:disabled){border-color:#efe6d4;background:rgba(239,230,212,.06)}' +
    '.ptc-tb .row button.red{border-color:#e8553e;color:#ffb3a5}' +
    '.ptc-tb .row button:disabled{opacity:.35;cursor:not-allowed}' +
    '.ptc-tb hr{border:0;border-top:1px dashed rgba(239,230,212,.25);margin:12px 0 10px}' +
    '.ptc-tb small{display:block;margin-top:10px;font-size:12px;color:rgba(239,230,212,.55);line-height:1.4}' +
    '@media print{.ptc-tb{display:none}}';
  var s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);

  var DOM_LBL = { fights: 'קרבות', board: 'טבלה', chat: "צ'אט", me: 'פרופיל' };
  function state() {
    if (!P.doms.length) return 'בדף הזה אין נתונים לניקוי';
    var a = get(), e = P.doms.filter(function (d) { return a.indexOf(d) >= 0; });
    if (!e.length) return 'מצב: נתוני דמה';
    if (e.length === P.doms.length) return 'מצב: נקי';
    return 'נקי: ' + e.map(function (d) { return DOM_LBL[d]; }).join(', ');
  }
  function vals() { return window.DCVals || {}; }
  function build() {
    var w = document.createElement('div'); w.className = 'ptc-tb';
    var t = document.createElement('button'); t.type = 'button'; t.textContent = 'בדיקות'; t.setAttribute('aria-expanded', 'false');
    var p = document.createElement('div'); p.className = 'pnl'; p.hidden = true; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'כלי בדיקות');
    function btn(lbl, fn, cls, off, tip) { var b = document.createElement('button'); b.type = 'button'; b.textContent = lbl; if (cls) b.className = cls; if (off) b.disabled = true; if (tip) b.title = tip; b.onclick = fn; return b; }
    function draw() {
      p.innerHTML = '';
      var h = document.createElement('h4'); h.textContent = P.name; p.appendChild(h);
      var st = document.createElement('div'); st.className = 'st'; st.textContent = state(); p.appendChild(st);
      var r1 = document.createElement('div'); r1.className = 'row';
      var rf = P.rnd && vals()[P.rnd];
      r1.appendChild(btn(P.rndLbl || 'אקראי', function () {
        if (P.doms.length) { setDoms(P.doms.filter(function (d) { return d !== 'me' || P.rnd === 'randomizeMe'; }), false); apply(); }
        var f = vals()[P.rnd]; if (f) f(); draw();
      }, '', !rf, rf ? '' : 'אין אקראי בדף הזה'));
      if (P.form) r1.appendChild(btn('ניקוי הטופס', function () { document.querySelectorAll('main form').forEach(function (f) { f.reset(); }); document.querySelectorAll('main input:not([type=checkbox]):not([type=radio]), main textarea').forEach(function (i) { i.value = ''; }); }));
      else r1.appendChild(btn('ניקוי הדף', function () { setDoms(P.doms, true); location.reload(); }, 'red', !P.doms.length));
      r1.appendChild(btn('דמה', function () { setDoms(P.doms, false); location.reload(); }, '', !P.doms.length));
      p.appendChild(r1);
      p.appendChild(document.createElement('hr'));
      var h2 = document.createElement('div'); h2.className = 'st'; h2.textContent = 'כל האתר' + (get().length ? ' · נקי: ' + get().map(function (d) { return DOM_LBL[d]; }).join(', ') : ''); p.appendChild(h2);
      var r2 = document.createElement('div'); r2.className = 'row';
      r2.appendChild(btn('לנקות הכל', function () { setDoms(ALL, true); location.reload(); }, 'red'));
      r2.appendChild(btn('דמה בכל האתר', function () { setDoms(ALL, false); location.reload(); }));
      p.appendChild(r2);
      var sm = document.createElement('small'); sm.textContent = 'רק בדפדפן הזה. לא מוחק כלום בכלי הבקרה, בקובץ האתר או ב־Supabase.'; p.appendChild(sm);
    }
    t.onclick = function () { var o = p.hidden; p.hidden = !o; t.setAttribute('aria-expanded', o ? 'true' : 'false'); if (o) draw(); };
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !p.hidden) { p.hidden = true; t.setAttribute('aria-expanded', 'false'); } });
    document.addEventListener('pointerdown', function (e) { if (!p.hidden && !w.contains(e.target)) { p.hidden = true; t.setAttribute('aria-expanded', 'false'); } });
    w.appendChild(p); w.appendChild(t); document.body.appendChild(w);
  }
  if (document.body) build(); else document.addEventListener('DOMContentLoaded', build);
})();
