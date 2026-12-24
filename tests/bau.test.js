// Der Build ergibt eine vollständige Seite ohne fremde Quellen
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const ziel = fs.mkdtempSync(path.join(os.tmpdir(), 'neunbanner-')); test.after(() => fs.rmSync(ziel, { recursive: true, force: true }));
const bauen = () => execFileSync('node', [path.join(__dirname, '../tools/build-app.js'), ziel]);
test('Seite ist vollständig und lädt nichts von außen', () => {
  bauen(); assert.deepEqual(fs.readdirSync(ziel).sort(), ['.nojekyll', 'app-180.png', 'app-192.png', 'app-512.png', 'index.html', 'manifest.webmanifest', 'sw.js']);
  const h = fs.readFileSync(path.join(ziel, 'index.html'), 'utf8');
  assert.equal((h.match(/font\/woff2;base64/g) || []).length, fs.readdirSync(path.join(__dirname, '../fonts')).filter(f => f.endsWith('.woff2')).length);
  assert.deepEqual((h.match(/https?:\/\/[^\s"'<>)]+/g) || []).filter(u => !u.startsWith('http://www.w3.org/')), []); assert.ok(h.includes("register('sw.js')"));
});
test('Gleicher Inhalt ergibt dieselbe Fassung', () => { bauen(); const a = fs.readFileSync(path.join(ziel, 'sw.js'), 'utf8'); bauen(); assert.equal(fs.readFileSync(path.join(ziel, 'sw.js'), 'utf8'), a); });
