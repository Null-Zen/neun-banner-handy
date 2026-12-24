// Baut die Web-App für den Home-Bildschirm: Spiel als eine Datei, Symbole, Manifest und Offline-Speicher.
// Aufruf: node tools/build-app.js [Zielordner]   (Standard: dist/seite)
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { execFileSync } = require('child_process');
const root = path.join(__dirname, '..'), out = path.resolve(process.argv[2] || path.join(root, 'dist', 'seite'));
fs.mkdirSync(out, { recursive: true });
execFileSync('node', [path.join(__dirname, 'build-single.js'), path.join(out, 'index.html')], { stdio: 'inherit' });
const icons = ['app-180.png', 'app-192.png', 'app-512.png'];
for (const f of icons) fs.copyFileSync(path.join(root, 'icons', f), path.join(out, f));

let html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
html = html.replace('</title>', '</title>\n<meta name="robots" content="noindex">\n<link rel="apple-touch-icon" href="app-180.png">\n<link rel="manifest" href="manifest.webmanifest">');
html = html.replace(/<\/body>\s*<\/html>\s*$/, "<script>if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js');</script>\n</body>\n</html>\n");
fs.writeFileSync(path.join(out, 'index.html'), html);

fs.writeFileSync(path.join(out, 'manifest.webmanifest'), JSON.stringify({
  name: 'Neun Banner', short_name: 'Neun Banner', lang: 'de', start_url: './', scope: './',
  display: 'fullscreen', orientation: 'landscape', background_color: '#0b0706', theme_color: '#0b0706',
  icons: [{ src: 'app-192.png', sizes: '192x192', type: 'image/png' }, { src: 'app-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }]
}, null, 2) + '\n');

// Speichername aus dem Inhalt: jede neue Fassung ersetzt die alte beim nächsten Start
const files = ['./', 'manifest.webmanifest', ...icons];
const ver = crypto.createHash('sha256').update(html).update(fs.readFileSync(path.join(out, 'manifest.webmanifest'))).update(Buffer.concat(icons.map(f => fs.readFileSync(path.join(out, f))))).digest('hex').slice(0, 10);
fs.writeFileSync(path.join(out, 'sw.js'), `// Hält das Spiel offline bereit. Wird von tools/build-app.js erzeugt.
const CACHE = 'neunbanner-handy-${ver}', FILES = ${JSON.stringify(files)};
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
`);
fs.writeFileSync(path.join(out, '.nojekyll'), '');
console.log(out + ' fertig, Fassung ' + ver);
