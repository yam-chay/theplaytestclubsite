/* מועדון הפלייטסט · כלי בדיקות (מוקאפ).
   כפתור "בדיקות" בכל דף: אקראי, ניקוי וחזרה לדמה, לדף הזה או לכל האתר.
   משפיע רק על הדפדפן הזה (localStorage). לא נוגע ב־club.json, בכלי הבקרה או ב־Supabase.
   תחומים: fights (ערבים וקרבות), board (טבלה), chat (צ'אט), me (הפרופיל שלי: נקודות, טפסים, בקשות, רקורד), open (פינת המשחקים הפתוחים בזירה).
   בתבנית: data-demo="board" מוסתר כשהתחום נוקה; data-empty="board" מוצג רק אז. */
(function () {
  var KEY = 'ptc_empty', ALL = ['fights', 'board', 'chat', 'me', 'open'];
  var PAGES = {
    'V3Hub.html': { name: 'הבית', doms: ALL, rnd: 'randomizeMe', rndLbl: 'פרופיל אקראי' },
    'V3Fights.html': { name: 'הקרבות', doms: ['fights'] },
    'V3Table.html': { name: 'הטבלה', doms: ['board'], rnd: 'shuffle', rndLbl: 'טבלה אקראית' },
    'V3Chat.html': { name: "הצ'אט", doms: ['chat'], rnd: 'shuffle', rndLbl: "צ'אט אקראי" },
    'V3Profile.html': { name: 'הפרופיל', doms: ['me'], rnd: 'randomizeMe', rndLbl: 'פרופיל אקראי' },
    'V3Settings.html': { name: 'ההגדרות', doms: ['me'], rnd: 'randomizeMe', rndLbl: 'פרופיל אקראי' },
    'V3Submit.html': { name: 'הגשת משחק', doms: [], form: true },
    'V3Arena.html': { name: 'הזירה', doms: ['open'] }
  };
  var page = (location.pathname.split('/').pop() || 'V3Hub.html');
  var P = PAGES[page] || PAGES['V3Hub.html'];
  function rd(k) { try { return JSON.parse(localStorage.getItem(k) || '[]') || []; } catch (e) { return []; } }
  function wr(k, a) { try { if (a.length) localStorage.setItem(k, JSON.stringify(a)); else localStorage.removeItem(k); } catch (e) {} }
  function get() { return rd(KEY); }
  function put(a) { wr(KEY, a); }
  // דמה בכוח: גם כשיש נתונים שפורסמו מכלי הבקרה, להציג את נתוני הדמה
  function getD() { return window.PTC && PTC.isGen && PTC.isGen() ? [] : rd('ptc_demo'); }
  // תחומים שכבר מחוברים לנתונים שפורסמו (שאר התחומים עדיין דמה)
  var LIVE = ['fights', 'chat', 'board', 'open'];
  function hasReal() { return !!(window.PTC && !PTC.isDemo()); }
  function mode(d) {
    if (get().indexOf(d) >= 0) return 'empty';
    // הפינה הפתוחה עוד מוקאפ: בדמה (גם בדמה המלא של האתר) מציגים את המוקאפ, לא את השבוע הפתוח המדומה
    if (d === 'open' && window.PTC && PTC.isGen && PTC.isGen()) return 'demo';
    // הפרופיל שלי: אמיתי כשיש חבר מזוהה (קישור אישי או תצוגת שופט), אחרת דמה
    if (d === 'me' && hasReal() && PTC.me() && getD().indexOf('me') < 0) return 'real';
    if (LIVE.indexOf(d) >= 0 && hasReal() && getD().indexOf(d) < 0) { if (d === 'fights' && !PTC.events().length) return 'empty'; if (d === 'board' && !(PTC.board() || []).length) return 'empty'; if (d === 'open' && !PTC.events().some(function (e) { var t = new Date(); t.setHours(0, 0, 0, 0); var x = new Date(e.date + 'T00:00:00'); return (e.open || (e.type || 'jab') === 'open') && x <= t && t - x < 7 * 864e5; })) return 'empty'; return 'real'; }
    return 'demo';
  }
  var ZERO = { name: 'נועה ב.', rank: 0, pts: 0, t: [1, 1, 1, 1], ap: 0, jb: 0, pw: '0', up: 0 };
  function apply() { var h = document.documentElement; ALL.forEach(function (d) { var m = mode(d); h.classList.toggle('ptc-x-' + d, m === 'empty'); h.classList.toggle('ptc-r-' + d, m === 'real'); }); }
  // on: true = ניקוי, 'demo' = דמה בכוח, false = רגיל (הנתונים שפורסמו, ואם אין, דמה)
  function setDoms(doms, on) {
    put(get().filter(function (d) { return doms.indexOf(d) < 0; }).concat(on === true ? doms : []));
    wr('ptc_demo', getD().filter(function (d) { return doms.indexOf(d) < 0; }).concat(on === 'demo' ? doms : []));
    if (doms.indexOf('chat') >= 0) { try { localStorage.removeItem('ptc_chat'); } catch (e) {} }
    if (doms.indexOf('me') >= 0) { try { if (on === true) localStorage.setItem('ptc_me', JSON.stringify(Object.assign({}, ZERO, { name: myName() }))); else localStorage.removeItem('ptc_me'); } catch (e) {} }
  }
  function myName() { try { var m = JSON.parse(localStorage.getItem('ptc_me') || 'null'); return (m && m.name) || ZERO.name; } catch (e) { return ZERO.name; } }
  // כלי הבדיקות (הכפתור הזה וכל כפתורי "בדיקות:" בדפים) רק לשופט: ?tools=1 מדליק בדפדפן הזה, ?tools=0 מכבה.
  var TOOLS = false;
  try { var tq = new URL(location.href).searchParams.get('tools'); if (tq === '1') localStorage.setItem('ptc_tools', '1'); if (tq === '0') localStorage.removeItem('ptc_tools');
    // תצוגת "הפרופיל שלו באתר" (?as=) מראה בדיוק מה שהחבר רואה, בלי כלי בדיקות. כלי הבדיקות רק עם ?tools=1
    TOOLS = localStorage.getItem('ptc_tools') === '1'; } catch (e) {}
  if (!TOOLS) { try { localStorage.removeItem(KEY); localStorage.removeItem('ptc_demo'); localStorage.removeItem('ptc_draft'); } catch (e) {} }
  var DRAFT = false; try { DRAFT = TOOLS && localStorage.getItem('ptc_draft') === '1'; } catch (e) {}
  function setDraft(on) { try { if (on) localStorage.setItem('ptc_draft', '1'); else localStorage.removeItem('ptc_draft'); } catch (e) {} if (on) setDoms(ALL, false); location.reload(); }
  // פס קבוע בטיוטה, כדי שלא יתבלבל עם האתר החי
  function draftBar() { if (!DRAFT || document.getElementById('ptc-draft-bar')) return; var b = document.createElement('div'); b.id = 'ptc-draft-bar';
    b.style.cssText = 'position:fixed;right:14px;bottom:14px;z-index:96;display:flex;gap:10px;align-items:center;padding:7px 12px;background:#e9b949;color:#1a1408;font:700 14px "Frank Ruhl Libre",serif;box-shadow:3px 3px 0 rgba(0,0,0,.5);direction:rtl';
    b.innerHTML = '<span>טיוטה · לא באוויר</span>'; var x = document.createElement('button'); x.type = 'button'; x.textContent = 'לאתר החי'; x.style.cssText = 'background:none;border:2px solid #1a1408;color:#1a1408;font:inherit;padding:2px 8px;cursor:pointer'; x.onclick = function () { setDraft(false); }; b.appendChild(x); document.body.appendChild(b); }
  if (document.body) draftBar(); else document.addEventListener('DOMContentLoaded', draftBar);
  document.documentElement.classList.toggle('ptc-tools', TOOLS);
  // כותרת הלשונית: "מועדון הפלייטסט - הטבלה", ובסוגריים כשזה לא מה שחבר רגיל רואה
  try { var tg = [], qs = new URLSearchParams(location.search);
    if (sessionStorage.getItem('ptc_as') || qs.get('as')) tg.push('תצוגת שופט'); else if (TOOLS) tg.push('כלי בדיקות');
    if (qs.get('debug') === '1') tg.push('דיבאג'); if (qs.get('demo') === '1') tg.push('הדגמה');
    if (tg.length) document.title = document.title.replace(/ \(.*\)$/, '') + ' (' + tg.join(', ') + ')'; } catch (e) {}
  window.PTCT = { empty: function (d) { return mode(d) === 'empty'; }, real: function (d) { return mode(d) === 'real'; }, mode: mode, doms: function () { return get(); } };
  apply();
  // נתונים מכלי הבקרה מגיעים אחרי הטעינה: לעדכן מחלקות ולצייר מחדש
  function refresh() { apply(); if (window.DCPage) window.DCPage.setState({ ptcT: Date.now() }); }
  window.addEventListener('ptc-store', refresh);
  document.addEventListener('DOMContentLoaded', apply);

  var css = 'html:not(.ptc-tools) [data-tool]{display:none!important}' +
    ALL.map(function (d) { return 'html.ptc-r-' + d + ' [data-demo~="' + d + '"]{display:none!important}html:not(.ptc-r-' + d + ') [data-real~="' + d + '"]{display:none!important}html.ptc-x-' + d + ' [data-demo~="' + d + '"]{display:none!important}html:not(.ptc-x-' + d + ') [data-empty~="' + d + '"]{display:none!important}'; }).join('') +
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

  var DOM_LBL = { fights: 'קרבות', board: 'טבלה', chat: "צ'אט", me: 'פרופיל', open: 'משחקים פתוחים' };
  function state() {
    if (!P.doms.length) return 'בדף הזה אין נתונים לניקוי';
    var L = { empty: 'נקי', real: DRAFT ? 'מהטיוטה' : 'מכלי הבקרה', demo: 'דמה' };
    return P.doms.map(function (d) { return DOM_LBL[d] + ': ' + L[mode(d)]; }).join(' · ');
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
        if (P.doms.length) { setDoms(P.doms.filter(function (d) { return d !== 'me' || P.rnd === 'randomizeMe'; }), 'demo'); apply(); }
        var f = vals()[P.rnd]; if (f) f(); draw();
      }, '', !rf, rf ? '' : 'אין אקראי בדף הזה'));
      if (P.form) r1.appendChild(btn('ניקוי הטופס', function () { document.querySelectorAll('main form').forEach(function (f) { f.reset(); }); document.querySelectorAll('main input:not([type=checkbox]):not([type=radio]), main textarea').forEach(function (i) { i.value = ''; }); }));
      else r1.appendChild(btn('ניקוי הדף', function () { setDoms(P.doms, true); location.reload(); }, 'red', !P.doms.length));
      r1.appendChild(btn('דמה', function () { setDoms(P.doms, 'demo'); location.reload(); }, '', !P.doms.length));
      if (hasReal() && P.doms.some(function (d) { return LIVE.indexOf(d) >= 0; })) r1.appendChild(btn(DRAFT ? 'מהטיוטה' : 'מהאתר החי', function () { setDoms(P.doms, false); location.reload(); }, '', false, DRAFT ? 'מה ששמרת בטיוטה' : 'מה שפרסמת לאתר החי'));
      p.appendChild(r1);
      p.appendChild(document.createElement('hr'));
      var h2 = document.createElement('div'); h2.className = 'st'; h2.textContent = 'כל האתר' + (hasReal() ? ' · יש נתונים מכלי הבקרה (קרבות, טבלה, צ׳אט וספארינג)' : ' · עוד לא פורסם כלום מכלי הבקרה'); p.appendChild(h2);
      var r2 = document.createElement('div'); r2.className = 'row';
      r2.appendChild(btn('לנקות הכל', function () { setDoms(ALL, true); location.reload(); }, 'red'));
      r2.appendChild(btn('דמה בכל האתר', function () { setDoms(ALL, 'demo'); location.reload(); }));
      if (hasReal()) r2.appendChild(btn(DRAFT ? 'מהטיוטה' : 'מהאתר החי', function () { setDoms(ALL, false); location.reload(); }));
      p.appendChild(r2);
      p.appendChild(document.createElement('hr'));
      var h3 = document.createElement('div'); h3.className = 'st'; h3.textContent = 'מקור הנתונים · ' + (DRAFT ? 'טיוטה מכלי הבקרה. פעולות לא נשלחות לשרת' : 'האתר החי'); p.appendChild(h3);
      var r3 = document.createElement('div'); r3.className = 'row';
      var b1 = btn('האתר החי', function () { setDraft(false); }, '', !DRAFT); b1.setAttribute('aria-pressed', !DRAFT); r3.appendChild(b1);
      var b2 = btn('טיוטה', function () { setDraft(true); }, '', DRAFT, 'מה ששמרת ב"טיוטה" בכלי הבקרה. האתר החי לא משתנה'); b2.setAttribute('aria-pressed', DRAFT); r3.appendChild(b2);
      p.appendChild(r3);
      var sm = document.createElement('small'); sm.textContent = 'רק בדפדפן הזה. לא מוחק כלום בכלי הבקרה או ב־Supabase. "מהאתר החי" / "מהטיוטה" = הנתונים שלך, לפי מקור הנתונים למטה.'; p.appendChild(sm);
    }
    t.onclick = function () { var o = p.hidden; p.hidden = !o; t.setAttribute('aria-expanded', o ? 'true' : 'false'); if (o) draw(); };
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !p.hidden) { p.hidden = true; t.setAttribute('aria-expanded', 'false'); } });
    document.addEventListener('pointerdown', function (e) { if (!p.hidden && !w.contains(e.target)) { p.hidden = true; t.setAttribute('aria-expanded', 'false'); } });
    w.appendChild(p); w.appendChild(t); document.body.appendChild(w);
  }
  if (TOOLS) { if (document.body) build(); else document.addEventListener('DOMContentLoaded', build); }
})();
