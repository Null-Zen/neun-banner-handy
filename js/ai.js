/* Neun Banner – Computergegner (Monte-Carlo-Schätzung je Fahne) */
(function (root) {
  'use strict';
  const NB = root.NB;
  const LEVELS = {
    easy:   { samples: 14, noise: 0.35, tacticCost: 0.25, label: 'Leicht' },
    normal: { samples: 40, noise: 0.05, tacticCost: 0.14, label: 'Normal' },
    hard:   { samples: 90, noise: 0,    tacticCost: 0.10, label: 'Schwer' }
  };
  NB.LEVELS = LEVELS;

  function buildCtx(S, p, n) {
    const unseen = NB.unseenFor(S, p);
    const handT = S.hands[p].filter(NB.isTroop).map(NB.card);
    const oppT = S.hands[1 - p].filter(NB.isTroop).length; // Rückseiten sind öffentlich
    const extra = Math.min(3, Math.ceil(S.troopDeck.length / 5));
    const samples = [];
    for (let i = 0; i < n; i++) {
      const sh = NB.shuffle(unseen.slice());
      samples.push({ opp: NB.poolIndex(sh.slice(0, oppT + extra)), mine: sh.slice(oppT + extra, oppT + 2 * extra) });
    }
    return { S, p, n, handT, samples, cache: new Map(), claimIdx: NB.poolIndex(NB.claimPool(S)), allMine: NB.poolIndex(unseen.concat(handT)) };
  }

  function myIdx(ctx, i, exclude) {
    const key = (exclude || '') + '#' + i;
    let idx = ctx.cache.get(key);
    if (!idx) {
      const cards = ctx.handT.filter(c => c.id !== exclude).concat(ctx.samples[i].mine);
      idx = NB.poolIndex(cards); ctx.cache.set(key, idx);
    }
    return idx;
  }

  // Wahrscheinlichkeit, dass p die Fahne f gewinnt (bei gegebener Belegung)
  function flagProb(ctx, f, me, op, fog, N, exclude) {
    const fl = ctx.S.flags[f];
    if (fl.owner !== null) return fl.owner === ctx.p ? 1 : 0;
    const cm = NB.compose(me), co = NB.compose(op);
    const needA = N - me.length, needB = N - op.length;
    const a0 = needA <= 0 ? NB.best(cm, 0, NB.EMPTY, fog) : null;
    const b0 = needB <= 0 ? NB.best(co, 0, NB.EMPTY, fog) : null;
    if (a0 !== null && b0 !== null) {
      if (a0 !== b0) return a0 > b0 ? 1 : 0;
      return NB.completeSeq(me, N) < NB.completeSeq(op, N) ? 1 : 0;
    }
    if (a0 !== null && a0 >= NB.best(co, needB, ctx.claimIdx, fog)) return 1;
    if (b0 !== null && NB.best(cm, needA, ctx.allMine, fog) <= b0) return 0;
    let w = 0;
    for (let i = 0; i < ctx.n; i++) {
      const a = a0 !== null ? a0 : NB.best(cm, needA, myIdx(ctx, i, exclude), fog);
      const b = b0 !== null ? b0 : NB.best(co, needB, ctx.samples[i].opp, fog);
      if (a < 0 && b < 0) w += 0.5;
      else if (a < 0) { /* verloren */ }
      else if (b < 0 || a > b) w += 1;
      else if (a === b) w += needA < needB ? 1 : needA > needB ? 0 : 0.5;
    }
    return w / ctx.n;
  }

  function weights(S, p, base) {
    return S.flags.map((fl, f) => {
      if (fl.owner !== null) return 0;
      let w = 1;
      for (const g of [f - 1, f + 1]) {
        if (g < 0 || g > 8) continue;
        const o = S.flags[g].owner;
        if (o === p || (o === null && base[g] > 0.7)) w += 0.3;
        if (o === 1 - p || (o === null && base[g] < 0.3)) w += 0.3;
      }
      fl.owner = p; if (NB.checkWin(S, p)) w += 1.5;
      fl.owner = 1 - p; if (NB.checkWin(S, 1 - p)) w += 1.5;
      fl.owner = null;
      return w;
    });
  }

  function analyse(S, p, level) {
    const L = LEVELS[level] || LEVELS.normal;
    const ctx = buildCtx(S, p, L.samples);
    const info = S.flags.map(fl => ({ fog: NB.hasFog(fl), N: NB.req(fl), me: fl.side[p], op: fl.side[1 - p] }));
    const base = info.map((x, f) => flagProb(ctx, f, x.me, x.op, x.fog, x.N, null));
    const w = weights(S, p, base);
    return { L, ctx, info, base, w };
  }

  function evalAction(A, S, p, a) {
    const { ctx, info, base, w, L } = A;
    const prob = (f, me, op, fog, N, ex) => flagProb(ctx, f, me, op, fog, N, ex);
    const nextSeq = S.seq + 1;
    let v = 0;
    switch (a.t) {
      case 'troop': case 'morale': {
        const x = info[a.f];
        const pf = prob(a.f, x.me.concat({ id: a.id, seq: nextSeq }), x.op, x.fog, x.N, a.t === 'troop' ? a.id : null);
        v = w[a.f] * (pf - base[a.f]);
        if (a.t === 'morale') v -= L.tacticCost;
        else v -= NB.card(a.id).v * 0.002; // bei Gleichstand eher niedrige Karten
        break;
      }
      case 'env': {
        const x = info[a.f];
        const isFog = a.id === 'x-fog';
        const pf = prob(a.f, x.me, x.op, isFog ? true : x.fog, isFog ? x.N : 4, null);
        v = w[a.f] * (pf - base[a.f]) - L.tacticCost;
        break;
      }
      case 'deserter': {
        const x = info[a.src.f];
        const pf = prob(a.src.f, x.me, x.op.filter(e => e.id !== a.src.id), x.fog, x.N, null);
        v = w[a.src.f] * (pf - base[a.src.f]) - L.tacticCost;
        break;
      }
      case 'traitor': case 'redeploy': {
        const xs = info[a.src.f];
        const fromOpp = a.t === 'traitor';
        let meS = xs.me, opS = xs.op;
        if (fromOpp) opS = opS.filter(e => e.id !== a.src.id); else meS = meS.filter(e => e.id !== a.src.id);
        if (a.dst === a.src.f) {
          const pf = prob(a.src.f, meS.concat({ id: a.src.id, seq: nextSeq }), opS, xs.fog, xs.N, null);
          v = w[a.src.f] * (pf - base[a.src.f]);
        } else {
          const p1 = prob(a.src.f, meS, opS, xs.fog, xs.N, null);
          v = w[a.src.f] * (p1 - base[a.src.f]);
          if (a.dst >= 0) {
            const xd = info[a.dst];
            const p2 = prob(a.dst, xd.me.concat({ id: a.src.id, seq: nextSeq }), xd.op, xd.fog, xd.N, null);
            v += w[a.dst] * (p2 - base[a.dst]);
          }
        }
        v -= L.tacticCost;
        break;
      }
      case 'scout': {
        const low = S.hands[p].filter(id => NB.isTroop(id) && NB.card(id).v <= 3).length;
        const dead = S.hands[p].filter(id => id.startsWith('x-leader') && S.leaderPlayed[p]).length;
        v = S.troopDeck.length >= 3 ? 0.02 + 0.03 * low + 0.06 * dead - L.tacticCost * 0.5 : -1;
        break;
      }
      case 'pass': v = 0; break;
    }
    return v + (Math.random() - 0.5) * L.noise;
  }

  NB.AI = {
    decide(S, p, level) {
      const acts = NB.legal(S, p);
      if (acts.length <= 1) return acts[0] || { t: 'pass' };
      const A = analyse(S, p, level);
      let best = null, bv = -Infinity;
      // Bei großen Zugmengen (Umstellen) nur die vielversprechendsten Quellen prüfen
      for (const a of acts) {
        const v = evalAction(A, S, p, a);
        if (v > bv) { bv = v; best = a; }
      }
      return best;
    },
    chooseDraw(S, p) {
      if (!S.troopDeck.length) return 'tactic';
      if (!S.tacticDeck.length) return 'troop';
      const hand = S.hands[p];
      const tac = hand.filter(id => !NB.isTroop(id)).length;
      const troops = hand.length - tac;
      if (troops <= 2) return 'troop';
      if (tac === 0 && Math.random() < 0.35) return 'tactic';
      if (tac === 1 && Math.random() < 0.12) return 'tactic';
      return 'troop';
    },
    chooseScoutReturn(S, p, level) {
      const hand = S.hands[p];
      const A = analyse(S, p, level === 'hard' ? 'normal' : 'easy');
      let worst = null, wv = Infinity;
      for (const id of hand) {
        let v;
        const c = NB.card(id);
        if (c.type === 'troop') {
          v = -Infinity;
          for (let f = 0; f < 9; f++) if (NB.canPlace(S, p, f)) {
            const x = A.info[f];
            const pf = flagProb(A.ctx, f, x.me.concat({ id, seq: S.seq + 1 }), x.op, x.fog, x.N, id);
            v = Math.max(v, A.w[f] * (pf - A.base[f]));
          }
          if (v === -Infinity) v = c.v / 100;
        } else if (c.wild === 'leader' && (S.leaderPlayed[p] || hand.filter(h => h.startsWith('x-leader')).length > 1 && id === 'x-leaderB')) {
          v = -1;
        } else v = 0.15;
        if (v < wv) { wv = v; worst = id; }
      }
      return worst;
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
