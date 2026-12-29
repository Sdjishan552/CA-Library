// Deletes old caches, loads fresh files when online, keeps a copy for offline
const CACHE = 'ca-v54=57';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(
  caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())
));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  const mine = u.origin === location.origin;
  if (e.request.method !== 'GET' || !(mine || /gstatic\.com|jsdelivr\.net|fonts\.googleapis/.test(u.host))) return;
  e.respondWith(
    fetch(e.request, mine ? { cache: 'no-store' } : {})
      .then(r => {
        if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
        return r;
      })
      .catch(() => caches.match(e.request))
  );
});
