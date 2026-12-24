// Eine ganze Schlacht mit dem Finger, vom Titel bis zum Ergebnis
const test = require('node:test'), assert = require('node:assert/strict');
const { starten } = require('./browser');

test('Ganze Schlacht: ziehen, antippen, nachziehen, neu laden, Ergebnis', { timeout: 400000 }, async t => {
  const s = await starten({ schnell: 12 }), { p, tippen, ziehen, lesen } = s;
  // Was ist zu tun? Nur gemeldet, wenn der Spieler dran ist und alles steht
  const lage = () => lesen(() => {
    const U = NB_UI, S = U.S; if (!S) return { art: 'warten' };
    if (document.querySelector('#ov .end')) return { art: 'ende' };
    if (S.winner !== null || S.current !== 0 || U.busy || U.ending) return { art: 'warten' };
    if (S.phase === 'draw') return { art: 'ziehen', stapel: S.troopDeck.length ? (S.turn % 5 === 0 && S.tacticDeck.length ? 'X' : 'T') : 'X', kann: NB.canDraw(S, 0), n: S.hands[0].length };
    if (S.phase !== 'play') return { art: 'warten' };
    const l = NB.legal(S, 0).filter(a => ['troop', 'morale', 'env'].includes(a.t)), taktik = l.filter(a => a.t !== 'troop'), a = (taktik.length ? taktik : l)[Math.floor(Math.random() * (taktik.length || l.length))];
    return a ? { art: 'legen', a, zug: S.turn } : { art: 'passen' };
  });
  // Wartet, bis die Karte liegt: keine Bewegung läuft mehr und sechs gezeichnete Bilder lang bleibt sie am Platz.
  // Nach Uhrzeit zu messen reicht nicht, ein langsamer Rechner zeichnet dazwischen womöglich gar kein Bild
  const mitte = id => lesen(id => new Promise((fertig, fehler) => {
    let alt = '', ruhig = 0; const start = performance.now();
    requestAnimationFrame(function schau() {
      const e = document.querySelector('.cw.hand[data-id="' + id + '"]'); if (performance.now() - start > 15000) return fehler(new Error('Karte ' + id + ' kommt nicht zur Ruhe'));
      if (e) {
        const r = e.querySelector('.face').getBoundingClientRect(), neu = [Math.round(r.left), Math.round(r.top)].join(), laeuft = e.getAnimations({ subtree: true }).some(a => a instanceof CSSTransition && a.playState !== 'finished');
        ruhig = neu === alt && !laeuft ? ruhig + 1 : 0; alt = neu; if (ruhig >= 6) return fertig([Math.round(r.left + 12), Math.round(Math.min(r.top + 25, innerHeight - 8))]);
      }
      requestAnimationFrame(schau);
    });
  }), id);
  try {
    await tippen('[data-act="ov-level"][data-l="easy"]'); await tippen('[data-act="ov-new"]'); await tippen('[data-act="ov-go"]');
    let gelegt = 0, getippt = 0, gezogen = 0, geladen = false; const start = Date.now();
    for (;;) {
      assert.ok(Date.now() - start < 360000, 'Schlacht endet nicht'); const l = await lage();
      if (l.art === 'ende') break;
      if (l.art === 'warten') { await p.waitForTimeout(40); continue; }
      if (l.art === 'legen') {
        if (gelegt + getippt === 6 && !geladen) {
          geladen = true; const vor = await lesen(() => JSON.stringify([NB_UI.S.hands, NB_UI.S.flags, NB_UI.S.turn])); await p.reload(); await tippen('[data-act="ov-resume"]');
          assert.equal(await lesen(() => JSON.stringify([NB_UI.S.hands, NB_UI.S.flags, NB_UI.S.turn])), vor, 'nach dem Neuladen geht es genau dort weiter'); continue;
        }
        const [x, y] = await mitte(l.a.id), z = await lesen(f => { const r = document.querySelector('.colhit[data-f="' + f + '"]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.62]; }, l.a.f);
        const da = () => p.waitForFunction(([id, f]) => { const S = NB_UI.S; return !S.hands[0].includes(id) && (S.flags[f].side[0].some(e => e.id === id) || S.flags[f].env.some(e => e.id === id) || S.flags[f].side[1].some(e => e.id === id)); }, [l.a.id, l.a.f], { timeout: 5000 }).catch(async e => { throw new Error(e.message + ' ' + JSON.stringify(l) + await lesen(() => JSON.stringify([NB_UI.S.phase, NB_UI.busy, NB_UI.sel, [...document.querySelectorAll('.show')].map(x => x.id)])) + ' träge ' + s.traege() + ' Start ' + [x,y,z] + '\nHAND ' + await lesen(() => JSON.stringify([...document.querySelectorAll('.cw.hand')].map(c => { const r = c.querySelector('.face').getBoundingClientRect(); return [c.dataset.id, c.className, r.left|0, r.top|0]; })) + '\n' + document.querySelector('#hint').textContent + '\n' + EV.slice(-26).join('\n'))); });
        if (gelegt <= getippt) { await ziehen(x, y, z[0], z[1]); await da(); gelegt++; }
        else { await p.touchscreen.tap(x, y); await p.waitForFunction(id => NB_UI.sel && NB_UI.sel.id === id, l.a.id, { timeout: 5000 }); await p.locator('.banner[data-f="' + l.a.f + '"]').tap(); await da(); getippt++; }
      } else if (l.art === 'ziehen' && l.kann) { await tippen('#deck' + l.stapel); await p.waitForFunction(() => NB_UI.S.current !== 0 || NB_UI.S.phase !== 'draw', null, { timeout: 5000 }); gezogen++; }
      else if (l.art === 'passen') { await tippen('[data-act="btn-pass"]'); await p.waitForTimeout(100); }
      else await p.waitForTimeout(40);
    }
    assert.ok(gelegt >= 4 && getippt >= 4 && gezogen >= 6 && geladen, [gelegt, getippt, gezogen, geladen].join());
    assert.match(await p.textContent('#ov .end h2'), /Sieg!|Niederlage|Unentschieden/); assert.equal(await lesen(() => NB_UI.match.games), 1);
    await tippen('[data-act="ov-next"]'); await tippen('[data-act="ov-go"]'); assert.equal(await lesen(() => NB_UI.S.winner), null);
    t.diagnostic('Aufsetzen bis erste Bewegung: höchstens ' + s.traege() + ' ms, ganze Schlacht ' + Math.round((Date.now() - start) / 1000) + ' s');
    assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});
