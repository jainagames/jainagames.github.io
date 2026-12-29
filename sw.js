/* Jaina Games app helper. Pages, scripts and styles always come fresh from the internet, so every change on the site reaches the
   app at once; the saved copy is used only when there is no internet. Pictures and fonts are kept on the phone and renewed quietly.
   Music, Firebase and other websites are never touched. Timeless Orbit has its own helper in orbit/sw.js. */
const CACHE = 'jg-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('jg-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
const keep = (req, r) => { if (r.ok && r.type === 'basic' && !r.redirected) { const c = r.clone(); caches.open(CACHE).then(k => k.put(req, c)).catch(() => {}); } return r; };
self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin || req.headers.has('range') || u.pathname.startsWith('/orbit/') || u.pathname.startsWith('/admin/')) return;
  if (/\.(webp|png|jpg|jpeg|svg|woff2)$/.test(u.pathname)) {
    e.respondWith(caches.match(req).then(hit => { const net = fetch(req).then(r => keep(req, r)); if (hit) { e.waitUntil(net.catch(() => {})); return hit; } return net; }));
  } else if (req.mode === 'navigate' || /\.(html|js|css|webmanifest)$/.test(u.pathname) || u.pathname.endsWith('/')) {
    e.respondWith(fetch(req, req.mode === 'navigate' ? {} : { cache: 'no-cache' }).then(r => keep(req, r)).catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || Response.error())));
  }
});
