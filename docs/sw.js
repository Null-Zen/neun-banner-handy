// Hält das Spiel offline bereit. Wird von tools/build-app.js erzeugt.
const CACHE = 'neunbanner-handy-1c229054f1', FILES = ["./","manifest.webmanifest","app-180.png","app-192.png","app-512.png"];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('neunbanner-handy-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  if (e.request.mode === 'navigate') {
    // Mit Internet sofort die neueste Fassung; ohne oder bei langsamer Verbindung die gespeicherte
    e.respondWith((async () => {
      const c = await caches.open(CACHE), old = await c.match('./');
      const net = fetch('./', { cache: 'no-cache' }).then(r => { if (!r.ok) throw 0; c.put('./', r.clone()); return r; });
      if (!old) return net;
      net.catch(() => {});
      return Promise.race([net.catch(() => old), new Promise(r => setTimeout(() => r(old), 3000))]);
    })());
    return;
  }
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request))));
});
