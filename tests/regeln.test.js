// Spielregeln: Formationen, Fahnen und viele ganze Schlachten in der Simulation
const test = require('node:test'), assert = require('node:assert/strict');
require('../js/engine.js'); require('../js/ai.js');
const NB = globalThis.NB, EMPTY = NB.EMPTY;
const wert = (ids, nebel) => NB.best(NB.compose(ids), 0, EMPTY, !!nebel);

test('Rangfolge: Keil, Phalanx, Bataillon, Geplänkel, Masse', () => {
  const reihe = [['t0-1', 't0-2', 't0-3'], ['t0-10', 't1-10', 't2-10'], ['t0-10', 't0-9', 't0-7'], ['t0-10', 't1-9', 't0-8'], ['t0-10', 't1-10', 't2-9']];
  // Die kleinste Formation eines Rangs schlägt die größte des nächsten
  const klein = [['t0-1', 't0-2', 't0-3'], ['t0-1', 't1-1', 't2-1'], ['t0-1', 't0-2', 't0-4'], ['t0-1', 't1-2', 't0-3']];
  klein.forEach((k, i) => assert.ok(wert(k) > wert(reihe[i + 1]), NB.FORMATIONS[4 - i]));
  assert.equal(wert(reihe[0], true), 6, 'Im Nebel zählt nur die Summe');
  assert.deepEqual(reihe.map(r => NB.scoreText(wert(r)).name), ['Keil', 'Phalanx', 'Bataillon', 'Geplänkel', 'Masse']);
});

test('Joker werden bestmöglich eingesetzt, in 2.000 zufälligen Formationen', () => {
  const joker = ['x-leaderA', 'x-leaderB', 'x-cavalry', 'x-shield'];
  for (let i = 0; i < 2000; i++) {
    const n = 3 + i % 2, w = NB.shuffle(joker.slice()).slice(0, 1 + i % 2), k = NB.shuffle(NB.TROOP_IDS.slice()).slice(0, n - w.length), nebel = i % 5 === 0;
    const seite = k.concat(w).map(id => ({ id })), als = NB.resolveWilds(seite, nebel);
    const fest = { K: k.map(NB.card).concat(w.map(id => als[id])), W: [] };
    assert.equal(wert(seite, nebel), NB.best(fest, 0, EMPTY, nebel), k.concat(w).join());
  }
});

test('Fahne: bei Gleichstand gewinnt, wer zuerst fertig war; sonst zählt der Beweis', () => {
  const S = NB.createGame({ starter: 0 }), fl = S.flags[4], lege = (p, ids) => { fl.side[p] = ids.map(id => ({ id, seq: ++S.seq })); };
  lege(1, ['t0-5', 't1-5', 't2-5']); lege(0, ['t3-5', 't4-5', 't5-5']); assert.equal(NB.canClaim(S, 0, 4), false); assert.equal(NB.canClaim(S, 1, 4), true);
  lege(1, ['t0-7', 't1-7', 't2-7']); lege(0, ['t3-9', 't3-8', 't3-5']); assert.equal(NB.canClaim(S, 0, 4), false, 'Bataillon schlägt keine Phalanx');
  lege(0, ['t0-8', 't0-9', 't0-10']); fl.side[1] = []; assert.equal(NB.canClaim(S, 0, 4), true, 'höchster Keil ist nicht zu schlagen');
  lege(0, ['t0-1', 't1-3', 't2-6']); assert.equal(NB.canClaim(S, 0, 4), false, 'schwache Masse ist noch zu schlagen');
});

test('Sieg: drei benachbarte oder fünf beliebige Fahnen', () => {
  const S = NB.createGame({ starter: 0 }), setze = l => S.flags.forEach((f, i) => { f.owner = l.includes(i) ? 0 : null; });
  setze([2, 3, 4]); assert.equal(NB.checkWin(S, 0), 'Durchbruch'); setze([0, 1, 3, 4, 6]); assert.equal(NB.checkWin(S, 0), 'Umgehung'); setze([0, 1, 3, 4]); assert.equal(NB.checkWin(S, 0), null);
});

function pruefen(S) {
  const alle = [...S.troopDeck, ...S.tacticDeck, ...S.hands[0], ...S.hands[1], ...S.discards[0], ...S.discards[1], ...S.flags.flatMap(f => [...f.side[0], ...f.side[1], ...f.env].map(e => e.id))];
  assert.equal(alle.length, 70); assert.equal(new Set(alle).size, 70, 'jede Karte gibt es genau einmal');
  for (const f of S.flags) for (const s of f.side) assert.ok(s.length <= NB.req(f));
  assert.ok(Math.abs(S.tacticsPlayed[0] - S.tacticsPlayed[1]) <= 1); assert.ok(S.hands.every(h => h.length <= 9));
}
// Eine beanspruchte Fahne darf der Gegner nicht mehr gewinnen können: seine Seite wird mit nicht offen liegenden Karten aufgefüllt
function zuRecht(S, p, f) {
  const fl = S.flags[f], nebel = NB.hasFog(fl), n = NB.req(fl), ich = wert(fl.side[p], nebel), er = fl.side[1 - p].map(e => e.id), offen = NB.claimPool(S).map(c => c.id);
  for (let i = 0; i < (er.length < n ? 40 : 1); i++) assert.ok(ich >= wert(er.concat(NB.shuffle(offen.slice()).slice(0, n - er.length)), nebel), 'zu Unrecht beansprucht');
}
// Spielt eine Schlacht. zug(S, p) liefert den Zug
// Bei klug = p zieht Seite p nach und legt zurück wie der Computergegner im Spiel
function schlacht(zug, starter, gesehen, klug = -1) {
  let S = NB.createGame({ starter }); const besitz = Array(9).fill(null); let schritte = 0;
  while (S.winner === null) {
    assert.ok(++schritte < 1500, 'Schlacht endet nicht'); const p = S.current;
    if (S.phase === 'play' || S.phase === 'draw') for (const f of NB.claimable(S, p)) { if (S.winner === null) { zuRecht(S, p, f); NB.claim(S, p, f); } }
    if (S.winner !== null) break;
    if (S.phase === 'play') { const a = zug(S, p); assert.ok(NB.legal(S, p).some(l => JSON.stringify(l) === JSON.stringify(a)), 'erlaubter Zug'); gesehen.add(a.t); NB.apply(S, p, a); }
    else if (S.phase === 'scout-draw') NB.draw(S, p, NB.AI.chooseDraw(S, p));
    else if (S.phase === 'scout-return') NB.scoutReturn(S, p, p === klug ? NB.AI.chooseScoutReturn(S, p, 'easy') : S.hands[p][0]);
    else if (NB.canDraw(S, p)) NB.draw(S, p, p === klug ? NB.AI.chooseDraw(S, p) : schritte % 4 ? 'troop' : 'tactic'); else NB.endTurn(S);
    pruefen(S); S.flags.forEach((f, i) => { if (besitz[i] !== null) assert.equal(f.owner, besitz[i], 'eine Fahne wechselt nie den Besitzer'); besitz[i] = f.owner; });
    if (schritte % 25 === 0) S = JSON.parse(JSON.stringify(S));   // wie Speichern und Laden
  }
  if (S.winner >= 0 && S.winType !== 'Patt') assert.ok(NB.checkWin(S, S.winner)); return S;
}

test('400 Schlachten mit zufälligen Zügen: jede Zugart kommt vor, alles bleibt gültig', () => {
  const gesehen = new Set();
  for (let i = 0; i < 400; i++) schlacht((S, p) => { const l = NB.legal(S, p), arten = [...new Set(l.map(a => a.t))], art = arten[Math.floor(Math.random() * arten.length)], m = l.filter(a => a.t === art); return m[Math.floor(Math.random() * m.length)]; }, i % 2, gesehen);
  assert.deepEqual([...gesehen].sort(), ['deserter', 'env', 'morale', 'pass', 'redeploy', 'scout', 'traitor', 'troop']);
});

test('Computergegner: spielt 24 Schlachten zu Ende und schlägt Zufallszüge', () => {
  let siege = 0;
  for (let i = 0; i < 24; i++) { const S = schlacht((S, p) => { if (p === 1) return NB.AI.decide(S, 1, 'easy'); const l = NB.legal(S, p); return l[Math.floor(Math.random() * l.length)]; }, i % 2, new Set(), 1); if (S.winner === 1) siege++; }
  assert.ok(siege >= 20, 'Siege: ' + siege);
});
