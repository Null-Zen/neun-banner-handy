// Die Seite für den Home-Bildschirm: startet ohne Internet und holt neue Fassungen
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), os = require('os'), path = require('path');
const { starten, bauen, ausliefern, ART } = require('./browser');
test('Offline starten, danach aktualisieren, Schlacht bleibt', { skip: ART !== 'chromium' && 'nur in Chromium', timeout: 60000 }, async () => {
  const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'neunbanner-')); bauen(ordner); let server, port = 0;
  const an = async () => { server = await ausliefern(ordner, port); port = server.port; }, aus = () => server.aus();
  await an(); const s = await starten({ url: `http://localhost:${port}/` }), { p, tippen, lesen } = s;
  try {
    await p.waitForFunction(() => navigator.serviceWorker.controller); await tippen('[data-act="ov-new"]'); await tippen('[data-act="ov-go"]'); await p.waitForFunction(() => NB_UI.S);
    await aus(); await p.reload(); await p.waitForSelector('[data-act="ov-resume"]');
    const f = path.join(ordner, 'index.html'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('<title>', '<meta name="probe" content="neu">\n<title>')); await an();
    await p.reload(); await p.waitForSelector('[data-act="ov-resume"]'); assert.equal(await p.locator('meta[name=probe]').count(), 1, 'mit Internet die neue Fassung');
    await p.waitForTimeout(300); await aus(); await p.reload(); await p.waitForSelector('[data-act="ov-resume"]'); assert.equal(await p.locator('meta[name=probe]').count(), 1, 'danach auch offline');
    assert.ok(await lesen(() => NB_UI.S.origin));
  } finally { await s.ende(); await server.aus().catch(() => {}); fs.rmSync(ordner, { recursive: true, force: true }); }
});
