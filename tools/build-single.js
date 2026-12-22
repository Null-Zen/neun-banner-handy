// Fügt das Spiel zu einer einzigen HTML-Datei zusammen: CSS, Skripte, Schriften und Symbol werden eingebettet.
// Aufruf: node tools/build-single.js [Zieldatei]   (Standard: dist/NeunBanner.html)
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const out = path.resolve(process.argv[2] || path.join(root, 'dist', 'NeunBanner.html'));
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const dataUri = (f, type) => 'data:' + type + ';base64,' + fs.readFileSync(path.join(root, f)).toString('base64');

function inlineCss(file) {
  const dir = path.dirname(file);
  return read(file).replace(/url\((?!['"]?(?:data:|#|https?:))['"]?([^'")]+)['"]?\)/g, (m, u) => {
    const f = path.join(dir, u), ext = path.extname(f).slice(1);
    const type = { woff2: 'font/woff2', png: 'image/png', webp: 'image/webp', svg: 'image/svg+xml' }[ext];
    if (!type) throw new Error('Unbekannter Dateityp in ' + file + ': ' + u);
    return 'url(' + dataUri(f, type) + ')';
  });
}
// "</" in eingebettetem Code würde den <script>- oder <style>-Block vorzeitig beenden
const safe = (code, tag) => code.replace(new RegExp('</' + tag, 'gi'), '<\\/' + tag);

let html = read('index.html');
const missing = [];
html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, f) => {
  if (!fs.existsSync(path.join(root, f))) { missing.push(f); return m; }
  return '<style>\n' + safe(inlineCss(f), 'style') + '\n</style>';
});
html = html.replace(/<link rel="icon" href="([^"]+)">/g, (m, f) => '<link rel="icon" href="' + dataUri(f, 'image/png') + '">');
html = html.replace(/<script src="([^"]+)"><\/script>/g, (m, f) => {
  if (!fs.existsSync(path.join(root, f))) { missing.push(f); return m; }
  return '<script>\n' + safe(read(f), 'script') + '\n</script>';
});
if (missing.length) { console.error('Fehlende Dateien: ' + missing.join(', ')); process.exit(1); }
const left = html.match(/(?:src|href)="(?!data:|#|https?:)[^"]+"/g);
if (left) { console.error('Nicht eingebettet: ' + left.join(', ')); process.exit(1); }
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html);
console.log(out + ' (' + Math.round(html.length / 1024) + ' KB)');
