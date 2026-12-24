// Tafeln, Einstellungen und Darstellung
const test = require('node:test'), assert = require('node:assert/strict');
const { starten, IPHONE } = require('./browser');

test('Alle Tafeln öffnen und schließen, Einstellungen bleiben gespeichert', { timeout: 60000 }, async () => {
  const s = await starten({ schnell: 12 }), { p, tippen, lesen } = s;
  const passt = name => lesen(n => [...document.querySelectorAll('#ov button')].filter(b => { const r = b.getBoundingClientRect(); return r.width && (r.left < -1 || r.right > innerWidth + 1); }).map(b => n + ': ' + b.textContent), name).then(l => assert.deepEqual(l, []));
  try {
    await passt('Titel'); await tippen('[data-act="rules"]'); await passt('Regeln'); assert.match(await p.textContent('#ov'), /Phalanx/); await tippen('[data-act="ov-back"]');
    await tippen('[data-act="options"]'); await passt('Optionen'); await tippen('[data-act="ov-level"][data-l="hard"]'); await tippen('[data-act="ov-back"]');
    await tippen('[data-act="ov-new"]'); await passt('Aufstellung'); await tippen('[data-act="ov-go"]'); await p.waitForFunction(() => NB_UI.S);
    await tippen('[data-act="menu"]'); await passt('Menü'); await tippen('[data-act="ov-log"]'); await passt('Verlauf'); await tippen('#ov [data-act="ov-close"], #ov [data-act="ov-back"]');
    await tippen('#refBtn'); await p.waitForSelector('#ref.show'); await tippen('#ref [data-act="ref"]');
    await p.reload(); await p.waitForSelector('#ov.show .title'); assert.equal(await lesen(() => NB_UI.opts.level), 'hard'); assert.equal(await p.locator('[data-act="ov-resume"]').count(), 1);
    assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});

test('Unlesbarer Spielstand: Das Spiel startet trotzdem', async () => {
  const s = await starten();
  try { await s.lesen(() => localStorage.setItem('neunbanner.handy.v1', '{kaputt')); await s.p.reload(); await s.p.waitForSelector('#ov.show .title'); assert.equal(await s.p.locator('[data-act="ov-resume"]').count(), 0); assert.deepEqual(s.fehler, []); } finally { await s.ende(); }
});

test('Quer füllt das Feld den Bildschirm, hochkant kommt der Hinweis', async () => {
  const s = await starten();
  try {
    assert.equal(await s.p.locator('#turnPhone').isVisible(), false); const r = await s.p.locator('#stage').boundingBox(); assert.ok(r.width <= IPHONE.width + 1 && r.height <= IPHONE.height + 1 && r.width > IPHONE.width * 0.8, JSON.stringify(r));
    await s.p.setViewportSize({ width: 428, height: 926 }); await s.p.waitForTimeout(300); assert.equal(await s.p.locator('#turnPhone').isVisible(), true);
  } finally { await s.ende(); }
});

test('Langes Drücken zeigt eine Handkarte groß, ein Tipp schließt sie', async () => {
  const s = await starten(), { p, tippen, lesen, zug } = s;
  try {
    await tippen('[data-act="ov-new"]'); await lesen(() => { NB_UI.pendingStarter = 0; }); await tippen('[data-act="ov-go"]'); await p.waitForSelector('.cw.hand.playable'); await p.waitForTimeout(900);
    const [x, y] = await lesen(() => { const r = document.querySelector('.cw.hand.playable .face').getBoundingClientRect(); return [r.left + 15, r.top + 25]; });
    await zug('runter', x, y); await p.waitForSelector('#zoom.show'); await zug('hoch'); assert.equal(await lesen(() => NB_UI.S.hands[0].length), 7);
    await tippen('#zoom'); await p.waitForFunction(() => !document.querySelector('#zoom.show')); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});
