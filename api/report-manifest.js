// Per-trainee PWA manifest: installed app opens straight to the
// trainee's own report page, with valid square PNG icons.
export default function handler(req, res) {
  const slug = String(req.query.slug || '').replace(/[^a-zA-Z0-9_-]/g, '');
  const start = slug ? '/report/' + slug : '/';
  res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
  res.status(200).json({
    name: 'הדיווח שלי - ZEEV NISSIM personal trainer',
    short_name: 'הדיווח שלי',
    id: start,
    lang: 'he',
    dir: 'rtl',
    start_url: start,
    scope: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#dc2626',
    icons: [
      { src: '/icon-192.png?v=20261227', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png?v=20261227', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-maskable-512.png?v=20261227', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
    ]
  });
}
