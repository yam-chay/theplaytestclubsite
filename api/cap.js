// Vercel serverless function: מגיש קפסולה שהשופט העלה מכלי הבקרה. GET /api/cap?k=<key>
// התמונה שמורה ב־Supabase (טבלה cap_blobs, קריאה ציבורית) כ־base64 של WebP. מפתח חדש לכל העלאה, אז אפשר לשמור במטמון לתמיד.
const SB = 'https://aohjdtrrwshvlsnvevtz.supabase.co/rest/v1/cap_blobs';
const SB_KEY = 'sb_publishable_bL9cdNrqbsicHggkfDEoeg_FDGOYQ0j'; // ציבורי, כמו באתר

module.exports = async (req, res) => {
  const k = String((req.query && req.query.k) || '');
  if (!/^[a-z0-9]{6,40}$/.test(k)) return res.status(400).send('bad key');
  try {
    const r = await fetch(SB + '?select=data&key=eq.' + k, { headers: { apikey: SB_KEY } });
    const rows = r.ok ? await r.json() : null;
    if (!rows || !rows[0] || !rows[0].data) return res.status(404).send('not found');
    const buf = Buffer.from(rows[0].data, 'base64');
    res.setHeader('Content-Type', 'image/webp');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    return res.status(200).send(buf);
  } catch (e) { return res.status(502).send('upstream'); }
};
