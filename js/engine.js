/* Neun Banner – Spielregeln (Engine). Läuft im Browser und in Node. */
(function (root) {
  'use strict';
  const NB = root.NB = root.NB || {};

  NB.COLORS = [
    { name: 'Feuer',     plain: 'Rot',     hex: '#c8372d', dark: '#7f1f18', sym: '◆' },
    { name: 'Frost',     plain: 'Blau',    hex: '#2f6fc4', dark: '#1a3f73', sym: '●' },
    { name: 'Wald',      plain: 'Grün',    hex: '#3f9a4c', dark: '#22582b', sym: '▲' },
    { name: 'Sonne',     plain: 'Gelb',    hex: '#d6a21c', dark: '#7c5c0b', sym: '■' },
    { name: 'Schatten',  plain: 'Violett', hex: '#7e4db8', dark: '#4a2b70', sym: '★' },
    { name: 'Bernstein', plain: 'Orange',  hex: '#e2742a', dark: '#8a420f', sym: '✚' }
  ];
  // Ein gemeinsamer Kartensatz für beide Seiten: Söldner, Kriegsmaschinen und Magie der Grenzlande
  NB.SIDES = [
    { name: 'Allianz', long: 'Die Allianz' },
    { name: 'Pakt', long: 'Der Pakt' }
  ];
  NB.UNITS = ['', 'Bauer', 'Wilderer', 'Plünderer', 'Söldner', 'Berserker',
    'Assassine', 'Balliste', 'Kavallerie', 'Zauberin', 'Tribok'];

  NB.TACTICS = {
    leaderA:  { kind: 'morale', wild: 'leader',  name: 'König', text: 'Joker: zählt als beliebige Farbe und beliebiger Wert (1–10). Jeder Spieler darf nur eine dieser beiden Karten ausspielen: König oder Königin.' },
    leaderB:  { kind: 'morale', wild: 'leader',  name: 'Königin', text: 'Joker: zählt als beliebige Farbe und beliebiger Wert (1–10). Jeder Spieler darf nur eine dieser beiden Karten ausspielen: König oder Königin.' },
    cavalry:  { kind: 'morale', wild: 'cavalry', name: 'Ritter', text: 'Zählt als Wert 8 in beliebiger Farbe.' },
    shield:   { kind: 'morale', wild: 'shield',  name: 'Knappe',  text: 'Zählt als Wert 1, 2 oder 3 in beliebiger Farbe.' },
    fog:      { kind: 'env',   name: 'Nebel',     text: 'Auf eine offene Fahne: Formationen zählen dort nicht mehr – nur die Summe der Werte entscheidet.' },
    mud:      { kind: 'env',   name: 'Unterholz',     text: 'Auf eine offene Fahne: Dort brauchen beide Seiten 4 statt 3 Karten.' },
    scout:    { kind: 'guile', name: 'Kundschafter',  text: 'Ziehe 3 Karten von beliebigen Stapeln und lege danach 2 Handkarten verdeckt auf ihre Stapel zurück.' },
    redeploy: { kind: 'guile', name: 'Portal',        text: 'Versetze eine eigene Karte von einer offenen Fahne an eine andere offene Fahne – oder wirf sie ab.' },
    deserter: { kind: 'guile', name: 'Bannspruch',    text: 'Wirf eine beliebige gegnerische Karte von einer offenen Fahne ab.' },
    traitor:  { kind: 'guile', name: 'Bestechung',    text: 'Nimm eine gegnerische Truppenkarte von einer offenen Fahne und lege sie auf deine Seite einer offenen Fahne.' }
  };
  NB.KIND_NAME = { morale: 'Moraltaktik', env: 'Umgebungstaktik', guile: 'Listtaktik' };
  NB.FORMATIONS = ['Masse', 'Plänklerlinie', 'Bataillon', 'Phalanx', 'Keil'];

  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  NB.shuffle = shuffle;

  const CARDS = {};
  NB.TROOP_IDS = []; NB.TACTIC_IDS = [];
  for (let c = 0; c < 6; c++) for (let v = 1; v <= 10; v++) {
    const id = 't' + c + '-' + v; CARDS[id] = { id, type: 'troop', c, v }; NB.TROOP_IDS.push(id);
  }
  for (const t of Object.keys(NB.TACTICS)) {
    const id = 'x-' + t; CARDS[id] = Object.assign({ id, type: 'tactic', t }, NB.TACTICS[t]); NB.TACTIC_IDS.push(id);
  }
  NB.card = id => CARDS[id];
  NB.isTroop = id => id[0] === 't';
  NB.cardName = id => {
    const c = CARDS[id];
    return c.type === 'troop' ? NB.COLORS[c.c].name + ' ' + c.v : c.name;
  };

  /* ---------- Spielzustand ---------- */
  NB.cut = function () {
    let a, b;
    do { a = 1 + Math.floor(Math.random() * 10); b = 1 + Math.floor(Math.random() * 10); } while (a === b);
    return [a, b];
  };

  NB.createGame = function (opts) {
    const S = {
      v: 1,
      troopDeck: shuffle(NB.TROOP_IDS.slice()),
      tacticDeck: shuffle(NB.TACTIC_IDS.slice()),
      hands: [[], []],
      flags: Array.from({ length: 9 }, () => ({ owner: null, side: [[], []], env: [] })),
      discards: [[], []],
      tacticsPlayed: [0, 0],
      leaderPlayed: [false, false],
      current: opts.starter, phase: 'play', played: false,
      seq: 0, passStreak: 0, scout: null,
      winner: null, winType: null, turn: 1,
      advanced: !!opts.advanced,
      log: [], last: null, origin: {}
    };
    // Der Geber (Nicht-Starter) teilt aus, abwechselnd beginnend beim Starter
    for (let i = 0; i < 7; i++) for (const p of [opts.starter, 1 - opts.starter]) { const id = S.troopDeck.pop(); S.hands[p].push(id); S.origin[id] = p; }
    return S;
  };

  NB.log = function (S, p, text) {
    S.log.push({ p, text, turn: S.turn });
    if (S.log.length > 80) S.log.shift();
  };

  NB.req = fl => fl.env.some(e => e.id === 'x-mud') ? 4 : 3;
  NB.hasFog = fl => fl.env.some(e => e.id === 'x-fog');
  NB.hasMud = fl => fl.env.some(e => e.id === 'x-mud');
  NB.canPlace = (S, p, f) => { const fl = S.flags[f]; return fl.owner === null && fl.side[p].length < NB.req(fl); };
  NB.canPlayTactic = (S, p) => S.tacticsPlayed[p] <= S.tacticsPlayed[1 - p];

  NB.visibleTroops = function (S) {
    const set = new Set();
    for (const fl of S.flags) for (const side of fl.side) for (const e of side) if (NB.isTroop(e.id)) set.add(e.id);
    for (const d of S.discards) for (const id of d) if (NB.isTroop(id)) set.add(id);
    return set;
  };
  // Karten, die für einen Beweis als "noch verfügbar" gelten (alles, was nicht offen liegt)
  NB.claimPool = function (S) {
    const vis = NB.visibleTroops(S);
    return NB.TROOP_IDS.filter(id => !vis.has(id)).map(NB.card);
  };
  // Aus Sicht von Spieler p unbekannte Truppenkarten
  NB.unseenFor = function (S, p) {
    const vis = NB.visibleTroops(S); const mine = new Set(S.hands[p]);
    return NB.TROOP_IDS.filter(id => !vis.has(id) && !mine.has(id)).map(NB.card);
  };

  /* ---------- Formationen bewerten ---------- */
  const WMAX = { leader: 10, cavalry: 8, shield: 3 };
  const wcan = (w, v) => w === 'leader' || (w === 'cavalry' ? v === 8 : v <= 3);
  NB.wildOptions = function (w) {
    const out = [];
    for (let c = 0; c < 6; c++) for (let v = 1; v <= 10; v++) if (wcan(w, v)) out.push({ c, v });
    return out;
  };

  NB.compose = function (entries) {
    const K = [], W = [];
    for (const e of entries) {
      const c = CARDS[typeof e === 'string' ? e : e.id];
      if (c.type === 'troop') K.push(c); else W.push(c.wild);
    }
    return { K, W };
  };

  NB.poolIndex = function (cards) {
    const has = new Uint8Array(66), byVal = new Uint8Array(11), all = [], byCol = [[], [], [], [], [], []];
    for (const x of cards) { has[x.c * 11 + x.v] = 1; byVal[x.v]++; }
    for (let v = 10; v >= 1; v--) for (let c = 0; c < 6; c++) if (has[c * 11 + v]) { all.push(v); byCol[c].push(v); }
    return { has, byVal, all, byCol };
  };
  const EMPTY = NB.EMPTY = NB.poolIndex([]);

  function topSum(arr, k) { let s = 0; for (let i = 0; i < k; i++) s += arr[i]; return s; }
  function assign(missing, i, W, used, k, canPool) {
    if (i === missing.length) return true;
    const v = missing[i];
    if (k > 0 && canPool(v) && assign(missing, i + 1, W, used, k - 1, canPool)) return true;
    for (let j = 0; j < W.length; j++) {
      if (!(used & (1 << j)) && wcan(W[j], v) && assign(missing, i + 1, W, used | (1 << j), k, canPool)) return true;
    }
    return false;
  }

  /**
   * Bester erreichbarer Formationswert.
   * comp: {K: feste Truppen, W: Joker-Typen}, k: noch fehlende Karten aus Pool P.
   * Wert = Rang*100 + Summe (bei Nebel nur Summe). -1 = nicht vervollständigbar.
   */
  NB.best = function (comp, k, P, fog) {
    const K = comp.K, W = comp.W, N = K.length + W.length + k;
    if (k > P.all.length) return -1;
    let ks = 0; for (const x of K) ks += x.v;
    let ws = 0; for (const w of W) ws += WMAX[w];
    if (fog) return ks + ws + topSum(P.all, k);
    const kv = K.map(x => x.v);
    const distinct = new Set(kv).size === kv.length;
    const c0 = K.length ? K[0].c : -1;
    const sameCol = K.every(x => x.c === c0);
    const cols = K.length ? [c0] : [0, 1, 2, 3, 4, 5];
    const runBase = s => N * s + N * (N - 1) / 2;
    // Keil
    if (distinct && sameCol) {
      for (let s = 11 - N; s >= 1; s--) {
        if (!kv.every(v => v >= s && v < s + N)) continue;
        const missing = []; for (let v = s; v < s + N; v++) if (!kv.includes(v)) missing.push(v);
        for (const c of cols) if (assign(missing, 0, W, 0, k, v => P.has[c * 11 + v] === 1)) return 400 + runBase(s);
      }
    }
    // Phalanx
    for (let v = 10; v >= 1; v--) {
      if (!K.every(x => x.v === v) || !W.every(w => wcan(w, v))) continue;
      if (P.byVal[v] >= k) return 300 + N * v;
    }
    // Bataillonsordnung
    if (sameCol) {
      let b = -1;
      for (const c of cols) { const arr = P.byCol[c]; if (arr.length >= k) b = Math.max(b, ks + ws + topSum(arr, k)); }
      if (b >= 0) return 200 + b;
    }
    // Plänklerlinie
    if (distinct) {
      for (let s = 11 - N; s >= 1; s--) {
        if (!kv.every(v => v >= s && v < s + N)) continue;
        const missing = []; for (let v = s; v < s + N; v++) if (!kv.includes(v)) missing.push(v);
        if (assign(missing, 0, W, 0, k, v => P.byVal[v] > 0)) return 100 + runBase(s);
      }
    }
    return ks + ws + topSum(P.all, k);
  };

  NB.scoreText = function (score, fog) {
    if (fog) return { name: 'Nebel', sum: score, label: 'Σ ' + score };
    const r = Math.floor(score / 100), sum = score % 100;
    return { name: NB.FORMATIONS[r], sum, label: NB.FORMATIONS[r] + ' ' + sum, rank: r };
  };

  // Joker für die Anzeige auflösen (nur vollständige Seiten)
  const resolveCache = new Map();
  NB.resolveWilds = function (side, fog) {
    const key = side.map(e => e.id).join(',') + (fog ? 'F' : '');
    if (resolveCache.has(key)) return resolveCache.get(key);
    const fixed = [], wilds = [];
    for (const e of side) { const c = CARDS[e.id]; if (c.type === 'troop') fixed.push(c); else wilds.push(e.id); }
    let bestScore = -1, bestAs = null;
    const opts = wilds.map(id => NB.wildOptions(CARDS[id].wild));
    const cur = [];
    (function rec(i) {
      if (i === wilds.length) {
        const sc = NB.best({ K: fixed.concat(cur), W: [] }, 0, EMPTY, fog);
        if (sc > bestScore) { bestScore = sc; bestAs = cur.slice(); }
        return;
      }
      for (const o of opts[i]) { cur.push(o); rec(i + 1); cur.pop(); }
    })(0);
    const out = {}; wilds.forEach((id, i) => { out[id] = bestAs[i]; });
    if (resolveCache.size > 300) resolveCache.clear();
    resolveCache.set(key, out);
    return out;
  };

  NB.sideScore = function (fl, p) {
    return NB.best(NB.compose(fl.side[p]), 0, EMPTY, NB.hasFog(fl));
  };
  NB.completeSeq = function (side, N) {
    if (side.length < N) return Infinity;
    return side.map(e => e.seq).sort((a, b) => a - b)[N - 1];
  };

  /* ---------- Fahnen beanspruchen ---------- */
  NB.canClaim = function (S, p, f) {
    const fl = S.flags[f];
    if (fl.owner !== null || S.winner !== null) return false;
    const N = NB.req(fl), me = fl.side[p], op = fl.side[1 - p];
    if (me.length < N) return false;
    const fog = NB.hasFog(fl);
    const a = NB.best(NB.compose(me), 0, EMPTY, fog);
    if (op.length >= N) {
      const b = NB.best(NB.compose(op), 0, EMPTY, fog);
      if (a !== b) return a > b;
      return NB.completeSeq(me, N) < NB.completeSeq(op, N);
    }
    const P = NB.poolIndex(NB.claimPool(S));
    const b = NB.best(NB.compose(op), N - op.length, P, fog);
    return a >= b; // Gleichstand gewinnt, wer zuerst fertig war
  };
  NB.claimWindow = function (S, p) {
    if (S.winner !== null || S.current !== p) return false;
    if (S.advanced) return S.phase === 'play' && !S.played;
    return S.phase === 'play' || S.phase === 'draw';
  };
  NB.claimable = function (S, p) {
    if (!NB.claimWindow(S, p)) return [];
    const out = [];
    for (let f = 0; f < 9; f++) if (NB.canClaim(S, p, f)) out.push(f);
    return out;
  };
  NB.checkWin = function (S, p) {
    let run = 0, total = 0;
    for (const fl of S.flags) {
      if (fl.owner === p) { run++; total++; if (run >= 3) return 'Durchbruch'; } else run = 0;
    }
    return total >= 5 ? 'Umgehung' : null;
  };
  NB.claim = function (S, p, f) {
    if (!NB.claimWindow(S, p) || !NB.canClaim(S, p, f)) return false;
    S.flags[f].owner = p;
    NB.log(S, p, 'beansprucht Fahne ' + (f + 1));
    const w = NB.checkWin(S, p);
    if (w) { S.winner = p; S.winType = w; S.phase = 'over'; NB.log(S, p, 'gewinnt durch ' + w + '!'); }
    return true;
  };

  /* ---------- Züge ---------- */
  NB.openSlots = function (S, p) {
    const out = []; for (let f = 0; f < 9; f++) if (NB.canPlace(S, p, f)) out.push(f); return out;
  };
  NB.canPlayTroop = (S, p) => S.hands[p].some(NB.isTroop) && NB.openSlots(S, p).length > 0;

  NB.legal = function (S, p) {
    if (S.phase !== 'play' || S.current !== p || S.winner !== null) return [];
    const acts = [], hand = S.hands[p], tac = NB.canPlayTactic(S, p), open = NB.openSlots(S, p);
    const seen = new Set();
    for (const id of hand) {
      if (seen.has(id)) continue; seen.add(id);
      const c = CARDS[id];
      if (c.type === 'troop') { for (const f of open) acts.push({ t: 'troop', id, f }); continue; }
      if (!tac) continue;
      if (c.kind === 'morale') {
        if (c.wild === 'leader' && S.leaderPlayed[p]) continue;
        for (const f of open) acts.push({ t: 'morale', id, f });
      } else if (c.kind === 'env') {
        for (let f = 0; f < 9; f++) { const fl = S.flags[f]; if (fl.owner === null && !fl.env.some(e => e.id === id)) acts.push({ t: 'env', id, f }); }
      } else if (c.t === 'scout') {
        if (S.troopDeck.length + S.tacticDeck.length > 0) acts.push({ t: 'scout', id });
      } else if (c.t === 'redeploy') {
        S.flags.forEach((fl, f) => {
          if (fl.owner !== null) return;
          for (const e of fl.side[p]) {
            for (const g of open) if (g !== f) acts.push({ t: 'redeploy', id, src: { f, id: e.id }, dst: g });
            acts.push({ t: 'redeploy', id, src: { f, id: e.id }, dst: -1 });
          }
        });
      } else if (c.t === 'deserter') {
        S.flags.forEach((fl, f) => { if (fl.owner === null) for (const e of fl.side[1 - p]) acts.push({ t: 'deserter', id, src: { f, id: e.id } }); });
      } else if (c.t === 'traitor') {
        S.flags.forEach((fl, f) => {
          if (fl.owner !== null) return;
          for (const e of fl.side[1 - p]) if (NB.isTroop(e.id)) for (const g of open) acts.push({ t: 'traitor', id, src: { f, id: e.id }, dst: g });
        });
      }
    }
    if (!NB.canPlayTroop(S, p)) acts.push({ t: 'pass' });
    return acts;
  };

  function takeFromSide(side, id) {
    const i = side.findIndex(e => e.id === id);
    return side.splice(i, 1)[0];
  }

  NB.apply = function (S, p, a) {
    const hand = S.hands[p], name = a.id ? NB.cardName(a.id) : '';
    const cn = NB.cardName;
    const rm = id => hand.splice(hand.indexOf(id), 1);
    const usedTactic = () => { S.tacticsPlayed[p]++; };
    switch (a.t) {
      case 'troop':
        rm(a.id); S.flags[a.f].side[p].push({ id: a.id, seq: ++S.seq });
        NB.log(S, p, 'legt ' + name + ' an Fahne ' + (a.f + 1)); break;
      case 'morale':
        rm(a.id); usedTactic(); if (CARDS[a.id].wild === 'leader') S.leaderPlayed[p] = true;
        S.flags[a.f].side[p].push({ id: a.id, seq: ++S.seq });
        NB.log(S, p, 'spielt ' + name + ' an Fahne ' + (a.f + 1)); break;
      case 'env':
        rm(a.id); usedTactic(); S.flags[a.f].env.push({ id: a.id, by: p });
        NB.log(S, p, 'legt ' + name + ' auf Fahne ' + (a.f + 1)); break;
      case 'scout':
        rm(a.id); usedTactic(); S.discards[p].push(a.id);
        S.phase = 'scout-draw'; S.scout = { draw: 3, ret: 2 };
        NB.log(S, p, 'spielt ' + name + ' (Späher)'); break;
      case 'redeploy': {
        rm(a.id); usedTactic(); S.discards[p].push(a.id);
        const e = takeFromSide(S.flags[a.src.f].side[p], a.src.id);
        if (a.dst < 0) { S.discards[p].push(e.id); NB.log(S, p, name + ': ' + cn(e.id) + ' von Fahne ' + (a.src.f + 1) + ' abgeworfen'); }
        else { S.flags[a.dst].side[p].push({ id: e.id, seq: ++S.seq }); NB.log(S, p, name + ': ' + cn(e.id) + ' von Fahne ' + (a.src.f + 1) + ' nach ' + (a.dst + 1)); }
        break;
      }
      case 'deserter': {
        rm(a.id); usedTactic(); S.discards[p].push(a.id);
        const e = takeFromSide(S.flags[a.src.f].side[1 - p], a.src.id);
        S.discards[1 - p].push(e.id);
        NB.log(S, p, name + ': ' + cn(e.id) + ' an Fahne ' + (a.src.f + 1) + ' flieht vom Feld'); break;
      }
      case 'traitor': {
        rm(a.id); usedTactic(); S.discards[p].push(a.id);
        const e = takeFromSide(S.flags[a.src.f].side[1 - p], a.src.id);
        S.flags[a.dst].side[p].push({ id: e.id, seq: ++S.seq });
        NB.log(S, p, name + ': ' + cn(e.id) + ' läuft über (Fahne ' + (a.src.f + 1) + ' → ' + (a.dst + 1) + ')'); break;
      }
      case 'pass':
        NB.log(S, p, 'passt'); break;
    }
    S.played = true;
    S.passStreak = a.t === 'pass' ? S.passStreak + 1 : 0;
    if (S.phase === 'play') S.phase = 'draw';
    S.last = Object.assign({ p }, a);
  };

  NB.canDraw = (S, p) => S.hands[p].length < 7 && (S.troopDeck.length + S.tacticDeck.length) > 0;

  NB.draw = function (S, p, deck) {
    let pile = deck === 'tactic' ? S.tacticDeck : S.troopDeck;
    if (!pile.length) pile = deck === 'tactic' ? S.troopDeck : S.tacticDeck;
    if (!pile.length) return null;
    const id = pile.pop(); S.hands[p].push(id); S.origin[id] = p;
    if (S.phase === 'scout-draw') {
      S.scout.draw--;
      if (S.scout.draw <= 0 || !(S.troopDeck.length + S.tacticDeck.length)) {
        S.phase = 'scout-return';
        S.scout.ret = Math.min(2, S.hands[p].length);
      }
    } else if (S.phase === 'draw') {
      NB.endTurn(S);
    }
    return id;
  };

  NB.scoutReturn = function (S, p, id) {
    const hand = S.hands[p]; hand.splice(hand.indexOf(id), 1);
    (NB.isTroop(id) ? S.troopDeck : S.tacticDeck).push(id);
    S.scout.ret--;
    if (S.scout.ret <= 0) { S.phase = 'draw'; S.scout = null; NB.log(S, p, 'legt 2 Karten zurück auf die Stapel'); }
  };

  NB.endTurn = function (S) {
    if (S.winner !== null) return;
    if (S.passStreak >= 2) {
      // Beide Seiten blockiert: Wer mehr Fahnen hat, gewinnt
      const a = S.flags.filter(f => f.owner === 0).length, b = S.flags.filter(f => f.owner === 1).length;
      S.phase = 'over'; S.winType = 'Patt';
      S.winner = a === b ? -1 : (a > b ? 0 : 1);
      NB.log(S, S.current, 'Beide Seiten blockiert – Spielende');
      return;
    }
    S.current = 1 - S.current; S.phase = 'play'; S.played = false; S.turn++;
  };

  NB.describe = function (fl, p) {
    const N = NB.req(fl), side = fl.side[p];
    if (side.length < N) return { done: false, label: side.length + '/' + N };
    const st = NB.scoreText(NB.sideScore(fl, p), NB.hasFog(fl));
    return Object.assign({ done: true }, st);
  };

  NB.clone = S => JSON.parse(JSON.stringify(S));
})(typeof window !== 'undefined' ? window : globalThis);
