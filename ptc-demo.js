/* מועדון הפלייטסט · מצב הדגמה.
   מייצר מועדון מדומה שלם (חברים, ערבים, תוצאות, טבלה, בקשות, כתרים, צ'אט) באותה צורה בדיוק שכלי הבקרה מפרסם.
   כך כל דף מצייר את העיצוב האמיתי שלו, והנתונים עקביים בין הדפים: מה שבטבלה הוא מה שבפרופיל, בצ'אט ובקרבות.
   נדלק עם ?demo=1 (בלשונית הזו), נכבה עם ?demo=0. לא פונה לשרת, לא שומר כלום מחוץ לדפדפן. */
(function () {
  function iso(n) { var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); }
  function at(daysAgo, h, m) { var d = new Date(); d.setDate(d.getDate() - daysAgo); d.setHours(h, m || 0, 0, 0); return d.toISOString(); }

  window.PTC_DEMO = function () {
    var ME = 'g03';
    var NAMES = ['רומי ב.', 'מני ב.', 'שאול מ.', 'יורי מ.', 'אילי מ.', 'נועה ב.', 'דנה ק.', 'תום א.', 'ליה ש.', 'עומר ג.', 'מאיה ר.', 'איתי ס.', 'גל נ.', 'שירה ה.', 'נדי ק.', 'בן צ.'];
    var members = NAMES.map(function (n, i) { return { p: 'g' + String(i + 1).padStart(2, '0'), n: n, h: 'demo' + i }; });
    var nm = {}; members.forEach(function (m) { nm[m.p] = m.n; });
    // ערבים: עברו (עם תוצאות), ספארינג שרץ עכשיו, וקרבות קדימה בכל המצבים
    var events = [
      { id: 'gw1', type: 'jab', name: 'JAB WARS #1', date: iso(-26), time: '20:00', cap: 0, games: ['HELL O'], caps: [''] },
      { id: 'gp1', type: 'pis', name: 'PEACEFUL MODE #1', date: iso(-19), time: '20:00', cap: 0, games: ['SOLORIS'], caps: [''] },
      { id: 'gt1', type: 'tag', name: 'TAG TEAM #1', date: iso(-12), time: '20:00', cap: 5, games: ['GIGAMASK'], caps: [''] },
      { id: 'go1', type: 'open', name: 'NIGHT SHIFT', date: iso(-3), time: '', cap: 0, games: ['ASHFALL'], caps: [''], open: true, seats: 8, n: 3 },
      { id: 'go2', type: 'open', name: 'SPARRING #2', date: iso(4), time: '', cap: 0, games: ['HELL O'], caps: [''], open: true, access: 'invite', seats: 6, n: 2 },
      { id: 'gw2', type: 'jab', name: 'JAB WARS #2', date: iso(2), time: '20:00', cap: 0, games: ['SPACE ACTIONS'], caps: [''] },
      { id: 'gt2', type: 'tag', name: 'TAG TEAM #2', date: iso(9), time: '20:00', cap: 0, games: ['GIGAMASK'], caps: [''] },
      { id: 'gp2', type: 'pis', name: 'PEACEFUL MODE #2', date: iso(16), time: '20:00', cap: 0, games: ['SOLORIS'], caps: [''] },
      { id: 'gw3', type: 'jab', name: 'JAB WARS #3', date: iso(23), time: '20:00', cap: 0, games: [], caps: [] }
    ];
    // מי שיחק בכל ערב שעבר, ומה המפתח נתן (ג'אבים, אפרקאט, נוקאאוט, כוח פגיעה)
    var played = {
      gw1: [['g01', 4, 1, 0, 4], ['g02', 3, 0, 1, 3.5], ['g04', 1, 0, 0, 2], ['g05', 0, 0, 0, 1.5]],
      gp1: [['g03', 2, 1, 0, 4.5], ['g01', 3, 0, 0, 3], ['g06', 1, 0, 0, 3], ['g07', 2, 0, 0, 2.5]],
      gt1: [['g03', 3, 1, 1, 4], ['g02', 2, 1, 0, 4.5], ['g08', 1, 0, 0, 2], ['g09', 0, 0, 0, 1]]
    };
    var DEVS = { gw1: 'g15', gp1: 'g12', gt1: 'g13', go1: 'g11', go2: 'g14', gw2: 'g15', gt2: 'g13', gp2: 'g12' };
    var crownOf = { gw1: 'g01', gt1: 'g03' };
    var hist = {}, parts = [], forms = [];
    Object.keys(played).forEach(function (eid) {
      var e = events.find(function (x) { return x.id === eid; }), rows = [];
      played[eid].forEach(function (r) {
        var b = r[1], g = r[2], k = r[3], w = r[4], s = 5 + 2 * b + (g ? 10 : Math.max(1, Math.min(4, Math.round(w)))) + (k ? 10 : 0);
        var o = { s: s }; if (b) o.b = b; if (g) o.g = g; if (k) o.k = k; o.w = w;
        (hist[r[0]] = hist[r[0]] || {})[eid] = o; rows.push(Object.assign({ p: r[0], n: nm[r[0]] }, o));
        parts.push({ e: eid, m: r[0], as: 'tester', st: 'played' });
      });
      rows.sort(function (a, b) { return b.s - a.s; });
      e.res = true; e.ppl = rows.length; e.top = rows.slice(0, 5); if (crownOf[eid]) e.cw = crownOf[eid];
      forms.push({ id: eid + '-f', e: eid, label: 'טופס אחרי הקרב · ' + e.games[0], url: 'https://docs.google.com/forms/', for: 'testers', closes: e.date + 'T22:00' });
    });
    // ספארינג: אני ועוד שניים בפנים, הטופס פתוח
    ['g03', 'g06', 'g10'].forEach(function (m) { parts.push({ e: 'go1', m: m, as: 'tester', st: 'selected' }); });
    forms.push({ id: 'go1-f', e: 'go1', label: 'טופס ספארינג · ASHFALL', url: 'https://docs.google.com/forms/', for: 'testers', closes: '' });
    // ספארינג שני: אני לא בפנים (רואים את "לבקש מקום")
    ['g01', 'g07'].forEach(function (m) { parts.push({ e: 'go2', m: m, as: 'tester', st: 'selected' }); });
    forms.push({ id: 'go2-f', e: 'go2', label: 'טופס ספארינג · HELL O', url: 'https://docs.google.com/forms/', for: 'testers', closes: '' });
    // קרבות קדימה: משובצים, ואני שובצתי ידנית לג'אב וורס #3
    ['g01', 'g02', 'g04', 'g07'].forEach(function (m) { parts.push({ e: 'gw2', m: m, as: 'tester', st: 'selected' }); });
    parts.push({ e: 'gw3', m: ME, as: 'tester', st: 'selected' });
    Object.keys(DEVS).forEach(function (eid) { parts.push({ e: eid, m: DEVS[eid], as: 'dev', st: played[eid] ? 'played' : 'selected' }); });
    // הטבלה: סכום ההיסטוריה, בדיוק מה שהפרופיל מראה
    var players = members.map(function (m) {
      var H = hist[m.p] || {}, o = { n: m.n, p: m.p, s: 0, e: 0, b: 0, k: 0, g: 0 }, ws = [];
      Object.keys(H).forEach(function (eid) { var x = H[eid]; o.s += x.s; o.e++; o.b += x.b || 0; o.k += x.k || 0; o.g += x.g || 0; if (x.w) ws.push(x.w); });
      if (ws.length) o.w = Math.round(ws.reduce(function (a, b) { return a + b; }, 0) / ws.length * 10) / 10;
      return o;
    }).filter(function (o) { return o.e; }).sort(function (a, b) { return b.s - a.s; });
    // כתרים: מי שקיבל ולא השתמש חובש אותו בטבלה
    Object.keys(crownOf).forEach(function (eid) { var r = players.find(function (x) { return x.p === crownOf[eid]; }); if (r) r.cr = 1; });
    var club = {
      v: 1, gen: true, updated: iso(0) + 'T10:00', season: { n: 1, open: false, min: 20, start: '', end: '' },
      events: events, members: members, parts: parts, forms: forms, hist: hist,
      crowns: Object.keys(crownOf).map(function (eid) { return { p: crownOf[eid], e: eid }; }),
      board: { v: 1, players: players, last: null, totals: { members: members.length } }
    };
    var spots = {
      counts: { gw2: 9, gt2: 6, gp2: 4, gw3: 5 }, mine: { gw2: 'declined', gp2: 'pending' }, prio: [], card: true,
      crowns: 1, crownFree: true, crowned: [], sent: ['gp1-f', 'gt1-f'],
      dlv: [{ f: 'gp1-f', pts: hist[ME].gp1.s, at: at(17, 21) }, { f: 'gt1-f', pts: hist[ME].gt1.s, at: at(10, 19) }]
    };
    var fits = {
      gt2: { fit: 82, g: 100, p: 100, x: 40, inc: false, d: { g: [['אקשן', 1], ['פלטפורמר', 1]], p: [['PC', 1]], ap: 3 }, prio: true },
      gp2: { fit: 64, g: 50, p: 100, x: 40, inc: false, d: { g: [['הרפתקאות', 1], ['אסטרטגיה', 0]], p: [['PC', 1]], ap: 3 }, prio: true },
      gw2: { fit: 71, g: 50, p: 100, x: 60, inc: false, d: { g: [['אקשן', 1], ['יריות', 0]], p: [['PC', 1]], ap: 3 }, prio: true },
      gw3: { fit: 55, g: 0, p: 100, x: 60, inc: true, d: { g: [], p: [], ap: 3 }, prio: true }
    };
    var prefs = { ok: true, name: nm[ME], genres: ['אקשן', 'פלטפורמר', 'הרפתקאות'], platforms: ['PC'], hide_board: false, broadcast_ok: true, genres_next: null };
    var subs = [{ id: 7, title: 'קוביות בחושך', fight: 'jab', status: 'pending', at: at(5, 14) }];
    // הצ'אט: ערוצים והודעות לאורך כמה ימים, מאותם חברים
    var chId = 0, msgs = [], mId = 0;
    var channels = [
      { id: 1, name: 'הכרזות', topic: '', type: 'ann', locked: false, archived: false, life: 'forever', expires_at: null, readable: true, kicked: [], allowed: [] },
      { id: 2, name: 'הלובי', topic: '', type: 'open', locked: false, archived: false, life: '7d', expires_at: null, readable: true, kicked: [], allowed: [] },
      { id: 3, name: 'TAG-TEAM-#1', topic: 'הקרב נגמר. הערוץ נעול', type: 'fight', locked: true, archived: false, life: 'season', expires_at: null, readable: true, kicked: [], allowed: [] },
      { id: 4, name: 'JAB-WARS-#2', topic: 'מחרתיים ב־20:00', type: 'fight', locked: false, archived: false, life: '72h', expires_at: null, readable: true, kicked: [], allowed: [] }
    ];
    function msg(ch, p, text, d, h, m, extra) { msgs.push(Object.assign({ id: ++mId, ch: ch, p: p, k: 'm', tone: '', at: at(d, h, m), del: null, dismissed: false, to: null, rc: 0, text: text }, extra || {})); }
    function sys(ch, text, d, h, m, tone, to) { msgs.push({ id: ++mId, ch: ch, p: null, k: 's', tone: tone || '', at: at(d, h, m), del: null, dismissed: false, to: to || null, rc: 0, text: text }); }
    sys(1, 'הוכרז: JAB WARS #2 · ההרשמה נסגרת 72 שעות לפני', 6, 18, 2);
    sys(1, 'התוצאות של TAG TEAM #1 בטבלה. הופעת הערב: שאול מ.', 8, 20, 30, 'gold');
    msg(2, 'g02', 'מישהו כבר ניסה את ASHFALL? הסאונד שם מטורף', 3, 22, 14);
    msg(2, 'g06', 'כן! נפלתי דרך הרצפה ליד המעלית, דיווחתי', 3, 22, 20);
    msg(2, 'g03', 'גם לי. נראה לי שזה רק כשקופצים מהארגז', 3, 22, 31);
    msg(2, 'g10', 'מי בא לג׳אב וורס ביום רביעי?', 1, 19, 5);
    msg(2, 'g01', 'אני שם. מביא אוזניות הפעם 😅', 1, 19, 12);
    msg(2, 'g07', 'קיבלתי "לא הפעם" אבל יש לי כרטיס לקרב הבא', 0, 9, 40);
    msg(2, 'g02', 'הכרטיס שווה, הבקשה שלך מגיעה ראשונה', 0, 9, 47);
    msg(3, 'g13', 'תודה לכולם, קיבלתי חומר לשבועיים', 12, 22, 5);
    msg(3, 'g03', 'הנוקאאוט בשלב 3 היה הכי מספק שיש', 12, 22, 9);
    sys(4, 'נפתח ערוץ הקרב. הוא יימחק 72 שעות אחרי הקרב', 2, 10, 0);
    msg(4, 'g15', 'הבילד יעלה מחר בבוקר. מסמך המקשים בהודעה הבאה', 0, 11, 2);
    var feedMe = { p: ME, n: nm[ME], role: 'member', banned: false, warns: 0, muted: false, muted_until: null };
    function feed() {
      return { ok: true, me: feedMe, users: members.map(function (m, i) { return { p: m.p, n: m.n, role: m.p === 'g15' ? 'assist' : 'member', online: i % 3 === 0 || m.p === ME, banned: false, warns: null, muted_until: null }; }),
        channels: channels, msgs: msgs, log: null, mine_reported: [] };
    }
    function startOf(e) { return new Date(e.date + 'T' + (e.time || '20:00')).getTime(); }
    // ערוץ אישי בדמה: הזמנה לקרב והודעה מהשופט
    var dms = {};
    var inbox = [
      { id: 1, k: 'note', text: 'ברוך הבא למועדון. כאן יגיעו אליך הודעות אישיות מהשופט: הזמנות, שיבוצים ותזכורות. רק אתה רואה את הערוץ הזה.', e: null, at: new Date(Date.now() - 3 * 864e5).toISOString(), read: true },
      { id: 2, k: 'invite', text: 'שובצת לקרב ✓\nאתה בפינה 3. ביום הקרב נכנסים לזירה מהאתר, עם הקישור האישי שלך. כדאי להגיע 10 דקות לפני לבדיקת מסך וסאונד.', e: null, at: new Date(Date.now() - 2 * 36e5).toISOString(), read: false }
    ];
    function rpc(fn, b) {
      b = b || {};
      if (fn === 'spot_status') return spots;
      if (fn === 'my_fit') return fits;
      if (fn === 'my_prefs') return prefs;
      if (fn === 'set_my_prefs') { var np = b.p || {}; if (np.genres && JSON.stringify(np.genres) !== JSON.stringify(prefs.genres)) prefs.genres_next = new Date(Date.now() + 7 * 864e5).toISOString(); Object.assign(prefs, np); return { ok: true }; }
      if (fn === 'my_submissions') return subs;
      if (fn === 'submit_game') { subs.unshift({ id: subs.length + 8, title: (b.p && b.p.title) || 'משחק', fight: (b.p && b.p.fight) || 'jab', status: 'pending', at: new Date().toISOString() }); return { ok: true }; }
      if (fn === 'request_spot') {
        var e = events.find(function (x) { return x.id === b.p_event; }); if (!e) return { ok: false, err: 'no_event' };
        if (Date.now() > startOf(e) - 72 * 36e5) return { ok: false, err: 'closed' };
        if (!b.p_on) { if (spots.mine[e.id] === 'pending') { delete spots.mine[e.id]; spots.prio = spots.prio.filter(function (x) { return x !== e.id; }); spots.counts[e.id] = Math.max(0, (spots.counts[e.id] || 1) - 1); } return { ok: true }; }
        if (!spots.mine[e.id]) { spots.mine[e.id] = 'pending'; spots.counts[e.id] = (spots.counts[e.id] || 0) + 1; }
        if (b.p_prio && spots.prio.indexOf(e.id) < 0) spots.prio.push(e.id);
        return { ok: true };
      }
      if (fn === 'crown_set') {
        if (!b.p_on) { spots.crowned = spots.crowned.filter(function (x) { return x !== b.p_event; }); spots.crownFree = spots.crowns > 0; return { ok: true }; }
        if (spots.crowned.indexOf(b.p_event) >= 0) return { ok: true };
        if (!spots.crownFree) return { ok: false, err: 'crown_used' };
        spots.crowned.push(b.p_event); spots.crownFree = false; return { ok: true };
      }
      if (fn === 'inbox_mine') return { ok: true, unread: inbox.filter(function (m) { return !m.read; }).length, msgs: inbox };
      if (fn === 'inbox_seen') { inbox.forEach(function (m) { if (m.id <= b.p_upto) m.read = true; }); return { ok: true }; }
      if (fn === 'inbox_send') { dms[b.p_pid] = dms[b.p_pid] || []; dms[b.p_pid].push({ id: 100 + Object.keys(dms).length * 50 + dms[b.p_pid].length, k: 'note', text: b.p_text, at: new Date().toISOString(), read: false }); return { ok: true }; }
      if (fn === 'inbox_thread') return { ok: true, msgs: dms[b.p_pid] || [] };
      if (fn === 'chat_feed') return feed();
      if (fn === 'chat_post') { msgs.push({ id: ++mId, ch: b.p_ch, p: ME, k: 'm', tone: '', at: new Date().toISOString(), del: null, dismissed: false, to: null, rc: 0, text: b.p_text }); return { ok: true }; }
      if (fn === 'chat_invite' || fn === 'chat_act' || fn === 'chat_set_life') return { ok: true };
      return null;
    }
    return { club: club, me: ME, spots: spots, fits: fits, rpc: rpc };
  };
})();
