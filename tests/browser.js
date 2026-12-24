// Startet das gebaute Spiel in einem Handy-Browser im Querformat und bedient es mit dem Finger.
// BROWSER=webkit prüft in der Technik von Safari (läuft in GitHub Actions).
const fs = require('fs'), http = require('http'), os = require('os'), path = require('path'), playwright = require('playwright'), { execFileSync } = require('child_process');
const ART = process.env.BROWSER || 'chromium', IPHONE = { width: 926, height: 428 };
const bauen = ziel => execFileSync('node', [path.join(__dirname, '../tools/build-app.js'), ziel]);
const TYP = { html: 'text/html', js: 'text/javascript', webmanifest: 'application/manifest+json', png: 'image/png' };
// Liefert einen Ordner als Webseite aus, wie im echten Betrieb
const ausliefern = (ordner, port = 0) => new Promise(r => {
  const s = http.createServer((q, a) => { const d = path.join(ordner, q.url.split('?')[0].replace(/\/$/, '/index.html')); if (!fs.existsSync(d)) { a.writeHead(404); return a.end(); } a.writeHead(200, { 'content-type': TYP[path.extname(d).slice(1)] || 'text/plain' }); a.end(fs.readFileSync(d)); });
  s.listen(port, () => r({ port: s.address().port, aus: () => new Promise(z => { s.close(z); s.closeAllConnections(); }) }));
});
async function starten({ groesse = IPHONE, url, schnell = 1 } = {}) {
  const ziel = fs.mkdtempSync(path.join(os.tmpdir(), 'neunbanner-')); let server = null;
  // 127.0.0.1 statt localhost: so bleibt der Offline-Speicher aus, den prüft offline.test.js
  if (!url) { bauen(ziel); server = await ausliefern(ziel); url = `http://127.0.0.1:${server.port}/`; }
  const b = await playwright[ART].launch(), c = await b.newContext({ viewport: groesse, deviceScaleFactor: 1, hasTouch: true, isMobile: true, locale: 'de-DE' });
  const p = await c.newPage(), fehler = [];
  p.on('pageerror', e => fehler.push(e.message)); p.on('console', m => { if (m.type() === 'error') fehler.push(m.text()); });
  // Pausen im Ablauf verkürzen. 420 ms ist das lange Drücken: Auf langsamen Rechnern vergeht zwischen zwei
  // Fingerbewegungen mehr Zeit, darum gilt es dort erst nach 6 s. Wie es wirkt, prüft tafeln.test.js in echter Zeit.
  if (schnell > 1) await p.addInitScript(n => { const alt = window.setTimeout; window.setTimeout = (f, ms, ...r) => alt(f, ms === 420 ? 6000 : (ms || 0) / n, ...r); }, schnell);
  await p.addInitScript(() => { window.EV = []; for (const n of ['pointerdown','pointermove','pointerup','pointercancel','dragstart','click','selectstart']) document.addEventListener(n, e => { const c = e.target.closest && e.target.closest('.cw'); EV.push([Math.round(performance.now()), n, e.pointerType||'', e.clientX|0, e.clientY|0, c ? c.dataset.id + '/' + c.className : (e.target.id || e.target.className), window.NB_UI && NB_UI.sel && NB_UI.sel.id, window.NB_UI && NB_UI.busy].join(' ')); if (EV.length > 60) EV.shift(); }, true); });
  await p.goto(url); await p.waitForSelector('#ov.show .title');
  const cdp = ART === 'chromium' ? await c.newCDPSession(p) : null;
  // In Chromium echte Berührung, sonst Zeigerereignisse über die Maus
  const zug = async (art, x, y) => {
    if (cdp) return cdp.send('Input.dispatchTouchEvent', { type: { runter: 'touchStart', zu: 'touchMove', hoch: 'touchEnd' }[art], touchPoints: art === 'hoch' ? [] : [{ x, y }] });
    if (art === 'hoch') return p.mouse.up(); await p.mouse.move(x, y); if (art === 'runter') await p.mouse.down();
  };
  // Wie ein echter Finger: hält vor dem Loslassen kurz an. Nach einem Schnipser verschluckt Chromium den nächsten Tipp
  let traege = 0; // längste Zeit vom Aufsetzen bis zur ersten Bewegung
  const ziehen = async (x1, y1, x2, y2) => { const los = Date.now(); await zug('runter', x1, y1); for (let i = 1; i <= 8; i++) { await zug('zu', x1 + (x2 - x1) * i / 8, y1 + (y2 - y1) * i / 8); await p.waitForTimeout(12); if (i === 1) traege = Math.max(traege, Date.now() - los); } await p.waitForTimeout(100); await zug('hoch'); };
  const tippen = s => p.locator(s).first().tap();
  return { p, c, fehler, zug, ziehen, tippen, traege: () => traege, lesen: (f, a) => p.evaluate(f, a), ende: async () => { await b.close(); if (server) await server.aus(); fs.rmSync(ziel, { recursive: true, force: true }); } };
}
module.exports = { starten, bauen, ausliefern, ART, IPHONE };
