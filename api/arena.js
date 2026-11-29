// Vercel serverless function: gives a member a short-lived ticket into the test arena room.
// Needs two environment variables in Vercel (Settings > Environment Variables):
//   DAILY_API_KEY   - the Daily API key (never in code, never in the browser)
//   ARENA_TEST_KEY  - a shared test passphrase; the arena link carries it as ?k=...
// GET /api/arena?k=<ARENA_TEST_KEY>&name=<display name>&role=tester|dev|host|broadcast

const API = 'https://api.daily.co/v1';
const ROOM = 'arena-test';
const ROLES = ['tester', 'dev', 'host', 'broadcast'];

async function daily(path, method, body) {
  const r = await fetch(API + path, {
    method,
    headers: {
      Authorization: 'Bearer ' + process.env.DAILY_API_KEY,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, data };
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!process.env.DAILY_API_KEY || !process.env.ARENA_TEST_KEY) {
    return res.status(500).json({ error: 'missing_env' });
  }
  const q = req.query || {};
  if (q.k !== process.env.ARENA_TEST_KEY) {
    return res.status(403).json({ error: 'bad_key' });
  }
  const name = String(q.name || '').trim().slice(0, 32);
  const role = ROLES.includes(q.role) ? q.role : 'tester';
  if (!name) return res.status(400).json({ error: 'missing_name' });

  // Make sure the private test room exists.
  let room = await daily('/rooms/' + ROOM, 'GET');
  if (room.status === 404) {
    room = await daily('/rooms', 'POST', {
      name: ROOM,
      privacy: 'private',
      properties: { enable_screenshare: true, start_video_off: true, max_participants: 20 },
    });
  }
  if (!room.ok) return res.status(502).json({ error: 'room_failed', detail: room.data });

  // Ticket valid for 4 hours. Only the host gets owner rights.
  const tok = await daily('/meeting-tokens', 'POST', {
    properties: {
      room_name: ROOM,
      user_name: name,
      is_owner: role === 'host',
      enable_screenshare: role === 'tester' || role === 'host',
      exp: Math.floor(Date.now() / 1000) + 4 * 3600,
    },
  });
  if (!tok.ok) return res.status(502).json({ error: 'token_failed', detail: tok.data });

  return res.status(200).json({ url: room.data.url, token: tok.data.token, role });
};
