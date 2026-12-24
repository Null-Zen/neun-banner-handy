// Klang: Jeder Ton, den das Spiel aufruft, ist auch zu hören
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { starten } = require('./browser');
// Alle Namen aus SND.play(...) im Quelltext, auch aus SND.play(x ? 'a' : 'b')
const namen = [...new Set(['fx', 'ui'].flatMap(f => [...fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8').matchAll(/SND\.play\(([^;]*)\)/g)].flatMap(m => [...m[1].matchAll(/'([a-z]+)'/g)].map(x => x[1]))))].sort();

test('Jeder Ton klingt, Antippen und Ablegen bleiben leise', { timeout: 120000 }, async t => {
  assert.ok(namen.length >= 15, 'Töne im Quelltext: ' + namen.join()); const s = await starten();
  try {
    // Rechnet jeden Ton fünfmal aus, statt ihn abzuspielen (manche enthalten Zufall): Spitze und lauteste 0,4 Sekunden
    const mass = await s.lesen(async namen => {
      const SR = 44100, r = {}, SND = NB.SND; SND.on = true;
      for (const n of namen) for (let k = 0; k < 5; k++) {
        const c = new OfflineAudioContext(1, SR * 6, SR); Object.defineProperty(c, 'state', { get: () => 'running' }); SND.ctx = c; SND.play(n);
        const d = (await c.startRendering()).getChannelData(0), F = SR * 0.4; let spitze = 0, summe = 0, laut = 0;
        for (let i = 0; i < d.length; i++) { spitze = Math.max(spitze, Math.abs(d[i])); summe += d[i] * d[i] - (i >= F ? d[i - F] * d[i - F] : 0); laut = Math.max(laut, summe); }
        const m = r[n] = r[n] || { leise: 9, spitze: 0, laut: -120, kaputt: false }; m.kaputt = m.kaputt || d.some(Number.isNaN); m.leise = Math.min(m.leise, spitze); m.spitze = Math.max(m.spitze, spitze); m.laut = Math.max(m.laut, 10 * Math.log10(laut / F + 1e-12));
      }
      SND.ctx = null; return r;
    }, [...namen, 'gibtsnicht']);
    assert.ok(mass.gibtsnicht.spitze < 1e-6, 'ein unbekannter Name bleibt still, die Messung unterscheidet also'); delete mass.gibtsnicht;
    t.diagnostic(namen.map(n => n + ' ' + mass[n].laut.toFixed(0) + ' dB').join(', '));
    assert.deepEqual(namen.filter(n => mass[n].kaputt || mass[n].leise < 1e-3), [], 'stumme Töne');
    assert.deepEqual(namen.filter(n => mass[n].spitze >= 1), [], 'übersteuerte Töne');
    const fahne = Math.min(mass.claim.laut, mass.lostflag.laut);
    for (const n of ['click', 'card', 'draw', 'twig', 'throw']) assert.ok(mass[n].laut < fahne - 3, n + ' muss deutlich leiser sein als die Fahnentöne');
    assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});
