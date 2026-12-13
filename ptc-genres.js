/* ז'אנרים (12.12): רשימה מלאה עם חיפוש. כל ז'אנר משויך בשקט לקטגוריות האב (13 הז'אנרים של טופס ההרשמה),
   כדי שחבר שסימן בהרשמה "פלטפורמר" עדיין יתאים למשחק שסומן "מטרואידווניה". השיוך לא מוצג לאף אחד.
   עותק של אותו שיוך יושב בכלי הבקרה (G2P). שינוי כאן = שינוי גם שם. */
(function () {
  var A = 'אקשן', H = 'הרפתקאות', C = 'קלפים', M = 'מולטיפלייר', SP = 'ספורט ומרוצים', SI = 'סימולציה', HO = 'אימה', PL = 'פלטפורמר', PZ = 'פאזל', ST = 'אסטרטגיה', RL = 'רוגלייק', IN = 'אינקרימנטל', CZ = "קז'ואל (Cozy)";
  var PARENTS = [A, H, C, M, SP, SI, HO, PL, PZ, ST, RL, IN, CZ];
  // [שם, מילות חיפוש באנגלית, קטגוריות אב]
  var RAW = [
    [A, 'action', [A]], [H, 'adventure', [H]], [C, 'cards card', [C]], [M, 'multiplayer online', [M]], [SP, 'sports racing', [SP]], [SI, 'simulation sim', [SI]],
    [HO, 'horror', [HO]], [PL, 'platformer', [PL]], [PZ, 'puzzle', [PZ]], [ST, 'strategy', [ST]], [RL, 'roguelike', [RL]], [IN, 'incremental', [IN]], [CZ, 'casual cozy', [CZ]],
    ['יריות גוף ראשון', 'fps first person shooter', [A]], ['יריות גוף שלישי', 'tps third person shooter', [A]], ['האק אנד סלאש', 'hack and slash', [A]],
    ['ביט אם אפ', "beat em up brawler", [A]], ['פייטינג', 'fighting game', [A, M]], ['סולסלייק', 'soulslike souls-like', [A, H]], ['שוט אם אפ', 'shmup shoot em up', [A]],
    ['בולט הל', 'bullet hell danmaku', [A]], ['טווין סטיק', 'twin stick shooter', [A]], ['סטלת\'', 'stealth', [A, H]], ['באטל רויאל', 'battle royale', [A, M]],
    ['אקסטרקשן שוטר', 'extraction shooter', [A, M]], ['ארקייד', 'arcade', [A, CZ]], ['ריתם', 'rhythm music', [A, CZ]], ['סרווייבורס־לייק', 'survivors-like bullet heaven vampire survivors', [A, RL]],
    ['אקשן RPG', 'action rpg arpg', [A, H]], ['אימרסיב סים', 'immersive sim', [A, H]],
    ['RPG', 'rpg role playing', [H]], ['JRPG', 'jrpg', [H]], ['CRPG', 'crpg isometric rpg', [H, ST]], ['עולם פתוח', 'open world', [H]], ['פוינט אנד קליק', 'point and click', [H, PZ]],
    ['נובלה ויזואלית', 'visual novel vn', [H]], ['סיפורי', 'narrative story driven', [H]], ['ווקינג סים', 'walking simulator', [H]], ['סיפור אינטראקטיבי', 'interactive fiction text adventure', [H]],
    ['הישרדות', 'survival crafting', [H, SI]], ['בלשי ומסתורין', 'detective mystery investigation', [H, PZ]], ['חקירה', 'exploration', [H]], ['אספני יצורים', 'monster tamer creature collector', [H, CZ]],
    ['מטרואידווניה', 'metroidvania', [PL, H]], ['פלטפורמר דו־ממדי', '2d platformer', [PL]], ['פלטפורמר תלת־ממדי', '3d platformer', [PL, H]], ['פלטפורמר מדויק', 'precision platformer', [PL]],
    ['פאזל פלטפורמר', 'puzzle platformer', [PL, PZ]], ['ראנר', 'endless runner', [PL, CZ]],
    ['דקבילדר', 'deckbuilder deck building', [C, ST]], ['קרבות קלפים', 'card battler', [C, ST]], ['משחק קלפים אספני', 'ccg tcg collectible card', [C, M]], ['סוליטר', 'solitaire', [C, CZ]],
    ['משחק לוח', 'board game tabletop', [C, ST]], ['פוקר־לייק', 'poker-like balatro-like', [C, RL]],
    ['רוגלייט', 'roguelite', [RL]], ['דקבילדר רוגלייק', 'roguelike deckbuilder', [RL, C]], ['דאנג\'ן קראולר', 'dungeon crawler', [RL, H]],
    ['אסטרטגיה בזמן אמת', 'rts real time strategy', [ST]], ['אסטרטגיה בתורות', 'turn based strategy tbs', [ST]], ['טקטיקה', 'tactics tactical', [ST]], ['4X', '4x', [ST]],
    ['גרנד סטרטג\'י', 'grand strategy', [ST]], ['טאואר דיפנס', 'tower defense td', [ST, CZ]], ['אוטו באטלר', 'auto battler autobattler', [ST]], ['MOBA', 'moba', [ST, M]],
    ['בניית עיר', 'city builder', [ST, SI]], ['סימולציית מושבה', 'colony sim', [SI, ST]], ['אוטומציה', 'automation factory', [SI, ST]], ['ניהול', 'management tycoon', [SI, ST]],
    ['סימולציית חווה', 'farming sim', [SI, CZ]], ['סימולציית חיים', 'life sim', [SI, CZ]], ['סימולציית רכבים', 'vehicle flight driving sim', [SI, SP]], ['ארגז חול', 'sandbox', [SI]],
    ['סימולציית עבודה', 'job sim', [SI, CZ]], ['דייטינג סים', 'dating sim', [SI, H]],
    ['אימת הישרדות', 'survival horror', [HO, A]], ['אימה פסיכולוגית', 'psychological horror', [HO, H]], ['אימה בקו־אופ', 'co-op horror', [HO, M]],
    ['היגיון', 'logic', [PZ]], ['פאזל פיזיקה', 'physics puzzle', [PZ]], ['מאץ\' 3', 'match 3 match-3', [PZ, CZ]], ['חדר בריחה', 'escape room', [PZ, H]],
    ['חפצים נסתרים', 'hidden object', [PZ, CZ]], ['משחק מילים', 'word game', [PZ, CZ]], ['פאזל תכנות', 'programming zachlike', [PZ]],
    ['מרוצים', 'racing', [SP]], ['מרוצי קארטינג', 'kart racing', [SP, CZ]], ['ספורט', 'sports', [SP]], ['כדורגל', 'football soccer', [SP]], ['ספורט אקסטרים', 'extreme skate', [SP]],
    ['קו־אופ', 'co-op coop cooperative', [M]], ['מסך מפוצל', 'couch co-op local split screen', [M, CZ]], ['פארטי', 'party game', [M, CZ]], ['PvP', 'pvp competitive', [M]],
    ['MMO', 'mmo mmorpg', [M, H]], ['דדוקציה חברתית', 'social deduction', [M, ST]], ['א־סימטרי', 'asymmetric', [M]],
    ['איידל', 'idle', [IN]], ['קליקר', 'clicker', [IN, CZ]],
    ['קוזי', 'cozy wholesome', [CZ]], ['היפר־קז\'ואל', 'hyper casual', [CZ]], ['חינוכי', 'educational', [CZ]]
  ];
  var LIST = RAW.map(function (r) { return { t: r[0], k: r[1], p: r[2] }; });
  var BY = {}; LIST.forEach(function (x) { BY[x.t] = x; });
  // חיפוש מתחילת מילה, כדי ש"דק" ימצא "דקבילדר" ולא "פוינט אנד קליק"
  var nz = function (s) { return ' ' + String(s || '').toLowerCase().replace(/['׳"״`’]/g, '').replace(/[\-־]/g, ' ').replace(/\s+/g, ' ').trim(); };
  function parentsOf(g) { var x = BY[g]; return x ? x.p : [g]; }
  // בלי חיפוש מוצגים 10 הז'אנרים הנפוצים באינדי. עם חיפוש: קודם מה שמתחיל באותיות האלה, אחר כך מילה בפנים, ואז באנגלית
  var TOP = [PL, RL, 'מטרואידווניה', PZ, H, A, 'קוזי', ST, HO, 'דקבילדר'];
  function search(q) { q = nz(q); if (!q.trim()) return TOP.map(function (t) { return BY[t]; });
    var rank = function (x) { var t = nz(x.t); if (t.indexOf(q) === 0 || t.replace(/ /g, '').indexOf(' ' + q.replace(/ /g, '')) === 0) return 0; if (t.indexOf(q) >= 0) return 1; if (nz(x.k).indexOf(q) >= 0) return 2; return 9; };
    return LIST.map(function (x) { return [rank(x), x]; }).filter(function (a) { return a[0] < 9; }).sort(function (a, b) { return a[0] - b[0]; }).map(function (a) { return a[1]; }); }
  // ציון לז'אנר של משחק מול הז'אנרים של חבר: זהה 1, קטגוריית אב משותפת 0.6, אחרת 0
  function hit(g, mine) { if (mine.indexOf(g) >= 0) return 1; var p = parentsOf(g); for (var i = 0; i < mine.length; i++) { var q = parentsOf(mine[i]); for (var j = 0; j < q.length; j++) if (p.indexOf(q[j]) >= 0) return .6; } return 0; }
  var PLATS = ['PC', 'Playstation', 'Xbox', 'Nintendo Switch/Switch 2'];
  window.PTC_GENRES = { list: LIST, parents: PARENTS, plats: PLATS, parentsOf: parentsOf, search: search, hit: hit };

  // בוחר ז'אנרים עם חיפוש: <ptc-genres max="3" color="#ff8a3d">. ה־DOM שלו בתוך shadow root, כדי שרענון של הדף לא ימחק אותו
  if (!window.customElements || customElements.get('ptc-genres')) return;
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var CSS = ':host{display:block;--c:#ff8a3d}.sel{display:flex;flex-wrap:wrap;gap:8px;min-height:0}.chip{display:inline-flex;align-items:center;gap:6px;padding:6px 6px 6px 12px;background:var(--c);color:#1d1b22;font:700 var(--fs-base,16px) "Frank Ruhl Libre",serif;border:0;cursor:pointer;min-height:40px}.chip span{font:700 18px/1 Cousine,monospace;padding:0 6px}' +
    '.q{display:block;width:100%;box-sizing:border-box;margin-top:10px;min-height:48px;padding:10px 14px;font:500 var(--fs-md,17px) "Frank Ruhl Libre",serif;color:#efe6d4;background:#141416;border:2px solid rgba(239,230,212,.3);outline:0}.q:focus{border-color:var(--c)}' +
    '.res{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;padding:2px}.opt.more{min-width:48px;justify-content:center;border-style:dashed;letter-spacing:.1em}.opt{display:inline-flex;align-items:baseline;gap:6px;min-height:40px;padding:6px 12px;background:none;color:#efe6d4;border:2px solid rgba(239,230,212,.25);font:600 var(--fs-base,16px) "Frank Ruhl Libre",serif;cursor:pointer}.opt small{font:400 12px Cousine,monospace;opacity:.55;direction:ltr}.opt:hover:not(:disabled){border-color:var(--c)}.opt[aria-pressed=true]{border-color:var(--c);color:var(--c)}.opt:disabled{opacity:.35;cursor:not-allowed}.opt:focus-visible,.chip:focus-visible{outline:3px solid var(--c);outline-offset:2px}' +
    '.meta{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 12px;min-height:1.6em;margin-top:8px;font:500 var(--fs-sm,15px)/1.6 "Frank Ruhl Libre",serif;opacity:.75}.cnt{font:700 var(--fs-sm,15px)/1.6 Cousine,monospace}.hint:empty{display:none}.none{font:500 var(--fs-base,16px) "Frank Ruhl Libre",serif;opacity:.7;padding:6px 0}' +
    '@media (prefers-reduced-motion:reduce){*{transition:none!important}}';
  customElements.define('ptc-genres', class extends HTMLElement {
    static get observedAttributes() { return ['value', 'locked', 'max', 'color']; }
    _off() { return this.getAttribute('locked') === '1'; }
    constructor() { super(); this._v = []; this._q = ''; this._dirty = false; var r = this.attachShadow({ mode: 'open' });
      r.innerHTML = '<style>' + CSS + '</style><div class="sel" aria-live="polite"></div><input class="q" type="search" autocomplete="off" placeholder="חיפוש ז׳אנר, גם באנגלית" aria-label="חיפוש ז׳אנר"><div class="res" role="group" aria-label="ז׳אנרים"></div><div class="meta"><span class="cnt"></span><span class="hint"></span></div>';
      var self = this; r.querySelector('.q').addEventListener('input', function (e) { self._q = e.target.value; self._draw(true); });
      r.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b || b.disabled || self._off()) return; if (b.dataset.more) { r.querySelector('.q').focus(); return; } self._toggle(b.dataset.g); }); }
    get max() { return +this.getAttribute('max') || 3; }
    get value() { return this._v.slice(); }
    set value(v) { this._v = Array.isArray(v) ? v.slice(0, 50) : []; this._draw(); }
    attributeChangedCallback(n, o, v) { if (n === 'value' && !this._dirty) { try { this._v = JSON.parse(v || '[]') || []; } catch (e) { this._v = []; } } if (n === 'color' && v) this.style.setProperty('--c', v); this._draw(); }
    connectedCallback() { this._draw(); }
    reset(v) { this._dirty = false; this._q = ''; var q = this.shadowRoot.querySelector('.q'); if (q) q.value = ''; this.value = v || []; }
    _toggle(g) { var i = this._v.indexOf(g); if (i >= 0) this._v.splice(i, 1); else if (this._v.length < this.max) this._v.push(g); else return; this._dirty = true; this._draw(true); this.dispatchEvent(new Event('change', { bubbles: true })); }
    _draw(keep) { var r = this.shadowRoot; if (!r) return; var v = this._v, full = v.length >= this.max, off = this._off();
      r.querySelector('.sel').innerHTML = v.map(function (g) { return '<button type="button" class="chip" data-g="' + esc(g) + '" aria-label="הסרת ' + esc(g) + '"' + (off ? ' disabled' : '') + '>' + esc(g) + '<span aria-hidden="true">×</span></button>'; }).join('');
      var q = r.querySelector('.q'); q.disabled = off;
      var L = search(this._q).filter(function (x) { return v.indexOf(x.t) < 0; }), more = this._q.trim() ? L.length > 10 : true;
      r.querySelector('.res').innerHTML = L.slice(0, 10).map(function (x) { return '<button type="button" class="opt" data-g="' + esc(x.t) + '" aria-pressed="false"' + (full || off ? ' disabled' : '') + '>' + esc(x.t) + '</button>'; }).join('') + (L.length && more ? '<button type="button" class="opt more" data-more="1" aria-label="עוד ז׳אנרים: חיפוש">…</button>' : '') || '<div class="none">אין ז׳אנר כזה. נסה מילה אחרת, או באנגלית.</div>';
      r.querySelector('.cnt').textContent = v.length + '/' + this.max;
      r.querySelector('.hint').textContent = full && !off ? 'הגעת למקסימום. אפשר להסיר ולבחור אחר.' : ''; }
  });
  // ספירה לאחור עד שהז'אנרים נפתחים: <ptc-countdown until="ISO" color="#d9a93f">. מתעדכן כל שנייה בתוך shadow root, ומודיע לחלון כשהגיע לאפס
  if (!customElements.get('ptc-countdown')) customElements.define('ptc-countdown', class extends HTMLElement {
    static get observedAttributes() { return ['until', 'color']; }
    constructor() { super(); var r = this.attachShadow({ mode: 'open' });
      r.innerHTML = '<style>:host{display:inline-block;--c:#d9a93f}.t{font:400 var(--fs-xl,22px)/1 "Rubik Dirt",system-ui;color:var(--c);white-space:nowrap}.t bdi{display:inline-block}</style><span class="t" role="timer" aria-live="off"></span>'; }
    connectedCallback() { var self = this; this._tick(); clearInterval(this._iv); this._iv = setInterval(function () { self._tick(); }, 1000); }
    disconnectedCallback() { clearInterval(this._iv); }
    attributeChangedCallback(n, o, v) { if (n === 'color' && v) this.style.setProperty('--c', v); this._done = false; this._tick(); }
    _tick() { var el = this.shadowRoot && this.shadowRoot.querySelector('.t'); if (!el) return;
      var u = Date.parse(this.getAttribute('until') || ''); if (isNaN(u)) { el.textContent = ''; return; }
      var ms = Math.max(0, u - Date.now()), t = Math.floor(ms / 1000), d = Math.floor(t / 86400), p = function (x) { return (x < 10 ? '0' : '') + x; };
      var hms = p(Math.floor(t % 86400 / 3600)) + ':' + p(Math.floor(t % 3600 / 60)) + ':' + p(t % 60);
      var days = d === 0 ? '' : d === 1 ? 'יום · ' : d === 2 ? 'יומיים · ' : d + ' ימים · ';
      el.innerHTML = esc(days) + '<bdi dir="ltr">' + hms + '</bdi>';
      el.setAttribute('aria-label', (days ? days.replace(' · ', ' ו־') : '') + hms);
      if (ms === 0 && !this._done) { this._done = true; clearInterval(this._iv); window.dispatchEvent(new Event('ptc-genres-open')); } }
  });
})();
