// PWA icons: serve the red logo as true square PNGs from this origin:
// 192/512 for Android Chrome, 180 for iPhone apple-touch-icon.
// The source logo is 569x426 (not square), which made Chrome refuse
// installation when declared as square in the manifest.
export default async function handler(req, res) {
  const allowed = ['180', '192', '512'];
  const size = allowed.includes(req.query.size) ? Number(req.query.size) : 512;
  const src = 'https://images.weserv.nl/?url=zeev-sport.vercel.app/logo-red.jpg'
    + '&w=' + size + '&h=' + size + '&fit=contain&bg=ffffff&output=png';
  try {
    const r = await fetch(src);
    if (!r.ok) throw new Error('icon upstream ' + r.status);
    const buf = Buffer.from(await r.arrayBuffer());
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.status(200).send(buf);
  } catch (e) {
    res.status(502).send('icon unavailable');
  }
}
