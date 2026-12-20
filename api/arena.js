// Vercel serverless function: gives a member a short-lived ticket (LiveKit access token) into the test arena room.
// Environment variables in Vercel (Settings > Environment Variables):
//   LIVEKIT_URL         - wss://<project>.livekit.cloud
//   LIVEKIT_API_KEY     - LiveKit API key
//   LIVEKIT_API_SECRET  - LiveKit API secret (Secret type; never in code, never in the browser)
//   ARENA_TEST_KEY      - shared test passphrase; the arena link carries it as ?k=...
//   ARENA_HOST_KEY      - separate passphrase for the host and broadcast roles (typed on the join screen, never in the shared link)
// GET /api/arena?k=<ARENA_TEST_KEY>&name=<display name>&role=tester|dev|host|broadcast&onair=1   (ניסוי טכני, arena-live.html)
// POST /api/arena {tok, e}: כניסה אמיתית. הקוד האישי נבדק ב־Supabase (arena_role), והתפקיד נגזר מהשיבוץ:
//   השופט = host, מגיש המשחק = dev, משובץ = tester, כל חבר אחר = viewer. בודק שנכנס מקבל הופעה (arena_show).
//   {tok, e, rc:1}: בודק מהטלפון = remote (שלט): זהות remote-<pid>, בלי שידור ובלי הופעה.
// LiveKit creates the room automatically when the first person joins.

const crypto = require('crypto');

const ROOM = 'arena-test';
const ROLES = ['tester', 'dev', 'host', 'broadcast'];
const SB = 'https://aohjdtrrwshvlsnvevtz.supabase.co/rest/v1/rpc/';
const SB_KEY = 'sb_publishable_bL9cdNrqbsicHggkfDEoeg_FDGOYQ0j'; // ציבורי, כמו באתר
const rpc = (fn, body) => fetch(SB + fn, { method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then((r) => r.ok ? r.json() : null).catch(() => null);
const SOURCES = {
  tester: ['microphone', 'screen_share', 'screen_share_audio'],
  host: ['microphone', 'screen_share', 'screen_share_audio'],
  dev: ['microphone'],
  broadcast: [],
  viewer: [],
  remote: [], // השלט בטלפון של בודק (20.12): לא משדר כלום, רק שולח פקודות למחשב שלו
};

// השוואה בזמן קבוע, כדי שאי אפשר לנחש מילת סיסמה לפי זמן התגובה
function same(a, b) { const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || '')); return x.length === y.length && crypto.timingSafeEqual(x, y); }
const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
function sign(payload, secret) {
  const head = b64({ alg: 'HS256', typ: 'JWT' });
  const body = b64(payload);
  const sig = crypto.createHmac('sha256', secret).update(head + '.' + body).digest('base64url');
  return head + '.' + body + '.' + sig;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const { LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET, ARENA_TEST_KEY } = process.env;
  const missing = ['LIVEKIT_URL', 'LIVEKIT_API_KEY', 'LIVEKIT_API_SECRET', 'ARENA_TEST_KEY'].filter((n) => !process.env[n]);
  if (missing.length) return res.status(500).json({ error: 'missing_env', missing }); // names only, never values
  const now = Math.floor(Date.now() / 1000);
  const ticket = (identity, name, role, room, meta) => sign({
    iss: LIVEKIT_API_KEY, sub: identity, name, nbf: now - 10, exp: now + 4 * 3600,
    metadata: JSON.stringify(Object.assign({ role, onAir: false, hand: false, gameAir: false }, meta || {})),
    video: { room, roomJoin: true, roomAdmin: role === 'host', canSubscribe: true, canPublish: SOURCES[role].length > 0,
      canPublishSources: SOURCES[role], canPublishData: true, canUpdateOwnMetadata: true },
  }, LIVEKIT_API_SECRET);

  // כניסה אמיתית: קוד אישי ואירוע. אף שדה בבקשה לא קובע תפקיד.
  if (req.method === 'POST') {
    let b = req.body || {};
    if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = {}; } }
    const tok = String(b.tok || ''), ev = String(b.e || '');
    if (!tok || !ev) return res.status(400).json({ error: 'missing' });
    const me = await rpc('arena_role', { p_tok: tok, p_event: ev });
    if (!me) return res.status(502).json({ error: 'network' });
    if (me.error) return res.status(403).json({ error: me.error });
    // בודק שנכנס מהטלפון (rc) מקבל זהות נפרדת, כדי לא להעיף את המחשב שמשתף את המשחק. הופעה רק מהמחשב
    const role = me.role === 'tester' && b.rc ? 'remote' : me.role;
    let show = null;
    if (role === 'tester') show = await rpc('arena_show', { p_tok: tok, p_event: ev });
    const identity = role + '-' + me.p; // קבוע לכל חבר, כדי שפסיקה תגיע לחבר הנכון
    return res.status(200).json({ url: LIVEKIT_URL, token: ticket(identity, me.n, role, 'arena-' + ev, { p: me.p }), role, p: me.p, name: me.n, show });
  }

  const q = req.query || {};
  if (!same(q.k, ARENA_TEST_KEY)) return res.status(403).json({ error: 'bad_key' });

  const name = String(q.name || '').trim().slice(0, 32);
  if (!name) return res.status(400).json({ error: 'missing_name' });
  const role = ROLES.includes(q.role) ? q.role : 'tester';
  // מנחה ותצוגת שידור מקבלים שליטה או רואים את כל הפינות: צריך מילת סיסמה נפרדת
  if (role === 'host' || role === 'broadcast') {
    if (!process.env.ARENA_HOST_KEY) return res.status(403).json({ error: 'host_key_missing' });
    if (!same(q.hk, process.env.ARENA_HOST_KEY)) return res.status(403).json({ error: 'bad_host_key' });
  }
  const onAir = role === 'tester' && q.onair === '1';

  const identity = role + '-' + crypto.randomBytes(4).toString('hex');
  const token = sign({
    iss: LIVEKIT_API_KEY,
    sub: identity,
    name,
    nbf: now - 10,
    exp: now + 4 * 3600, // ticket valid for 4 hours
    metadata: JSON.stringify({ role, onAir, hand: false, gameAir: false }),
    video: {
      room: ROOM,
      roomJoin: true,
      roomAdmin: role === 'host',
      canSubscribe: true,
      canPublish: role !== 'broadcast',
      canPublishSources: SOURCES[role],
      canPublishData: true,
      canUpdateOwnMetadata: true,
    },
  }, LIVEKIT_API_SECRET);

  return res.status(200).json({ url: LIVEKIT_URL, token, role });
};
