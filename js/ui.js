/* Neun Banner – Oberfläche, Ablauf und Bedienung */
(function () {
  'use strict';
  const NB = window.NB, L = NB.L, FX = NB.FX, SND = NB.SND;
  const ME = 0, AI = 1;
  const $ = s => document.querySelector(s);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  // Pause im Ablauf der Schlacht S: läuft erst weiter, wenn keine Tafel und kein Fenster mehr das Feld verdeckt
  const covered = () => !!document.querySelector('#ov.show, #zoom.show, #ref.show, #tip.show');
  async function calm(ms, S) { await wait(ms); while (U.S === S && covered()) await wait(120); }
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const SAVE_KEY = 'neunbanner.handy.v1';
  const DECK_T = L.DECK_T, DECK_X = L.DECK_X;
  const DUR = 430;

  const U = {
    S: null, sel: null, busy: false, aiRunning: null, pos: new Map(), scale: 1,
    opts: { level: 'normal', advanced: false, autoClaim: true, sound: true, tipSize: 'm' },
    match: { me: 0, ai: 0, games: 0, lastWinner: null }
  };
  window.NB_UI = U; // für Tests
  U.test = { aiTurn: () => aiTurn() };
  U.render = () => render();

  /* ---------- Speichern ---------- */
  function snapshot() { return { S: U.S, opts: U.opts, match: U.match }; }
  function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(snapshot())); } catch (e) { /* kein Speicher */ } }
  function loadSaved() { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) { return null; } }

  /* ---------- Skalierung ---------- */
  function fit() {
    const st = $('#stage');
    const v = $('#view'), vw = v.clientWidth, vh = v.clientHeight, s = Math.min(vw / L.W, vh / L.H);
    U.scale = s;
    document.documentElement.style.setProperty('--fit', s);
    st.style.transform = 'translate(' + (vw - L.W * s) / 2 + 'px,' + (vh - L.H * s) / 2 + 'px) scale(' + s + ')';
    FX.resize(s);
  }

  /* ---------- Hilfen ---------- */
  const legalMine = () => (U.S && U.S.phase === 'play' && U.S.current === ME && !U.busy && U.S.winner === null) ? NB.legal(U.S, ME) : [];
  function selActs() {
    if (!U.sel) return [];
    return legalMine().filter(a => a.id === U.sel.id && (!U.sel.src || (a.src && a.src.id === U.sel.src.id)));
  }
  const nameOf = id => NB.cardName(id);
  const slotY = (p, i) => (p === ME ? L.mySlotY : L.oppSlotY)(i);
  const cardPos = (f, p, i) => ({ x: L.colX(f) + L.BW / 2, y: slotY(p, i) + L.BH / 2 });
  const bannerPos = f => ({ x: L.colC(f), y: L.FLAGY - 3 });

  /* ---------- Rendern ---------- */
  function buildStatic() {
    const fl = $('#flags');
    let h = '', w = '<div class="wall" style="top:' + L.WALL[0] + 'px;left:' + (L.COL0 - 4) + 'px;background-position:-' + (L.COL0 - 4) + 'px -330px;width:' + (9 * L.COLW + 4) + 'px;height:' + (L.WALL[1] - L.WALL[0]) + 'px"></div>';
    for (let f = 0; f < 9; f++) {
      const x0 = L.COL0 + f * L.COLW;
      h += '<div class="colhit" data-act="col" data-f="' + f + '" style="left:' + (x0 + 3) + 'px;top:' + L.HIT[0] + 'px;width:' + (L.COLW - 6) + 'px;height:' + L.HIT[1] + 'px"></div>' +
        '<div class="ghost" id="g' + f + '" data-act="col" data-f="' + f + '"></div>';
      w +=
        '<div class="banner" id="b' + f + '" data-act="banner" data-f="' + f + '" style="left:' + (L.colC(f) - L.FLAG[0]) + 'px;top:' + L.FLAG[1] + 'px">' + NB.bannerSVG(f + 1) + '</div>' +
        '<div class="lab ai" id="la' + f + '" style="left:' + L.colC(f) + 'px;top:' + L.LAB[0] + 'px"></div>' +
        '<div class="lab me" id="lm' + f + '" style="left:' + L.colC(f) + 'px;top:' + L.LAB[1] + 'px"></div>';
    }
    fl.innerHTML = h;
    $('#cards').insertAdjacentHTML('afterbegin', w); // Mauer mit Fahnen steht vor den Karten des Pakts
  }

  function cardsLayout() {
    const S = U.S, out = [];
    const acts = selActs(), tg = { bcards: new Set() };
    for (const a of acts) if ((a.t === 'deserter' || ((a.t === 'traitor' || a.t === 'redeploy') && !U.sel.src))) tg.bcards.add(a.src.id);
    const playable = new Set(legalMine().filter(a => a.id).map(a => a.id));
    // eigene Hand
    const hand = S.hands[ME].slice().sort((a, b) => {
      const A = NB.card(a), B = NB.card(b);
      if (A.type !== B.type) return A.type === 'troop' ? -1 : 1;
      return A.type === 'troop' ? (A.c - B.c || A.v - B.v) : a.localeCompare(b);
    });
    const Hd = L.HAND, HS = Hd.s, n = hand.length, sp = Math.min(Hd.sp, Hd.w / Math.max(1, n - 1)), mid = (n - 1) / 2;
    hand.forEach((id, i) => {
      const d = i - mid;
      let cls = 'hand';
      if (U.sel && U.sel.id === id) cls += ' sel';
      if (S.current === ME && S.phase === 'play' && !U.busy) cls += playable.has(id) ? ' playable' : ' dim';
      if (S.current === ME && S.phase === 'scout-return') cls += ' playable ret';
      out.push({ id, x: Hd.x - 48 * HS + d * sp, y: Hd.y, s: HS, z: 300 + i, cls, act: 'hand' });
    });
    // gegnerische Hand (Rückseiten; Truppen/Taktik ist öffentlich erkennbar)
    const oh = S.hands[AI].slice().sort((a, b) => (NB.isTroop(a) ? 0 : 1) - (NB.isTroop(b) ? 0 : 1));
    const Oh = L.OPPHAND, ost = Math.min(Oh.step, (Oh.h - 134 * Oh.s) / Math.max(1, oh.length - 1)); // rechts oben untereinander: erst Truppen, dann Taktik
    oh.forEach((id, i) => out.push({ id, x: Oh.x, y: Oh.y + i * ost, s: Oh.s, z: 200 + i, back: true }));
    // Fahnen
    S.flags.forEach((fl, f) => {
      for (const p of [ME, AI]) fl.side[p].forEach((e, i) => {
        let cls = 'board' + (fl.owner !== null ? ' done' : '') + (NB.hasMud(fl) ? ' mud' : '');
        if (tg.bcards.has(e.id) && ((U.sel && NB.card(U.sel.id).t === 'redeploy') ? p === ME : p === AI)) cls += ' target' + (p === AI ? ' foe' : '');
        if (U.sel && U.sel.src && U.sel.src.id === e.id) cls += ' picked';
        out.push({ id: e.id, x: L.colX(f), y: slotY(p, i), s: L.BS, z: p === ME ? 20 + i : 20 - i, cls, act: 'bcard', f, p });
      });
      fl.env.forEach((e, k) => out.push({ id: e.id, x: L.colC(f) + L.ENV[0] + k * L.ENV[3], y: L.ENV[1], s: L.ENV[2], z: 60 + k, cls: 'env' }));
    });
    // Ablagen (Listtaktiken + Abwurf)
    for (const p of [ME, AI]) S.discards[p].forEach((id, i) => {
      out.push({ id, x: L.DISC.x, y: (p === AI ? L.DISC.ai : L.DISC.me) + i * Math.min(L.DISC.step, (L.DISC.h[p] - 134 * L.DISC.s) / Math.max(1, S.discards[p].length - 1)), s: L.DISC.s, z: 40 + i, cls: 'disc' });
    });
    return out;
  }

  /* ---------- Unterholz: Dornenranken an beiden Seiten des Kartenstapels ---------- */
  function thicketSvg(f) {
    let seed = 7 + f * 131;
    const rnd = (a, b) => { seed = (seed * 9301 + 49297) % 233280; return a + (seed / 233280) * (b - a); };
    const cw = L.BW, ch = L.BH, M = 12;
    const Y0 = L.oppSlotY(3) - 8, Y1 = L.mySlotY(3) + ch + 8, W = cw + 2 * M, H = Y1 - Y0;
    const gap = [L.WALL[0] - Y0, L.WALL[1] - Y0];                     // Bereich der Fahne und ihrer Anzeigen bleibt frei
    let st = '', st2 = '', hl = '', th = '', lf = '', bx = '';
    const xs = [M - 1, M + cw + 1];
    xs.forEach((bx0, side) => {
      const out = side ? 1 : -1, ph = rnd(0, 6);
      for (const [a, b] of [[4, gap[0]], [gap[1], H - 4]]) {
        const X = (y, amp, p) => bx0 + Math.sin(y * 0.045 + p) * amp;
        let d1 = '', d2 = '', d3 = '';
        for (let y = a; y <= b; y += 5) {
          d1 += (y === a ? 'M' : 'L') + X(y, 4.5, ph).toFixed(1) + ' ' + y;
          d2 += (y === a ? 'M' : 'L') + X(y, 6, ph + 3.1).toFixed(1) + ' ' + y;
          d3 += (y === a ? 'M' : 'L') + (X(y, 4.5, ph) - 2).toFixed(1) + ' ' + y;
        }
        st += d1; st2 += d2; hl += d3;
        // Dornen am Hauptstamm (dicht, lang) und am Nebentrieb (kürzer)
        for (const [amp, p0, step, l0, l1, hb] of [[4.5, ph, [7, 10], 7, 10.5, 3.2], [6, ph + 3.1, [11, 15], 5, 7, 2.4]]) {
          for (let y = a + 5, k = 0; y < b - 4; y += rnd(step[0], step[1]), k++) {
            const x = X(y, amp, p0), dir = k % 2 ? 1 : -1, len = rnd(l0, l1);
            th += 'M' + x.toFixed(1) + ' ' + (y - hb).toFixed(1) + 'L' + (x + dir * len).toFixed(1) + ' ' + (y - hb - len * 0.35).toFixed(1) + 'L' + x.toFixed(1) + ' ' + (y + hb).toFixed(1) + 'Z';
          }
        }
        for (let y = a + rnd(14, 30); y < b - 10; y += rnd(38, 60)) {
          const x = X(y, 4.5, ph) + out * 6, r = out * rnd(20, 45);
          lf += '<g transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + r.toFixed(0) + ')"><path class="lf" d="M-7 0L-1-4 7 0z"/><path class="lf2" d="M-7 0L-1 4 7 0z"/></g>';
          if (rnd(0, 1) < 0.35) bx += '<circle class="bx" cx="' + (x + out * 3).toFixed(1) + '" cy="' + (y + 6).toFixed(1) + '" r="2"/>';
        }
      }
    });
    // Ranken quer unter dem vierten Platz: zeigen, wie weit der Stapel reicht
    for (const [y, s] of [[H - 5, -1], [5, 1]]) {
      st += 'M' + xs[0] + ' ' + y + 'Q' + (W / 2) + ' ' + (y + s * 9) + ' ' + xs[1] + ' ' + y;
      st2 += 'M' + xs[0] + ' ' + (y + s * 3) + 'Q' + (W / 2) + ' ' + (y - s * 6) + ' ' + xs[1] + ' ' + (y + s * 3);
      for (let x = xs[0] + 10, k = 0; x < xs[1] - 6; x += 9, k++) {
        const t = (x - xs[0]) / (xs[1] - xs[0]), yy = y + s * 9 * 2 * t * (1 - t), dir = k % 2 ? 1 : -1;
        th += 'M' + (x - 3).toFixed(1) + ' ' + yy.toFixed(1) + 'L' + (x - 6).toFixed(1) + ' ' + (yy + dir * 8.5).toFixed(1) + 'L' + (x + 3).toFixed(1) + ' ' + yy.toFixed(1) + 'Z';
      }
    }
    return { x: L.colX(f) - M, y: Y0, w: W, h: H,
      svg: '<svg viewBox="0 0 ' + W.toFixed(1) + ' ' + H.toFixed(1) + '"><path class="sh" transform="translate(2 3)" d="' + st + '"/><path class="th" d="' + th + '"/><path class="st20" d="' + st2 + '"/><path class="st2" d="' + st2 + '"/><path class="st0" d="' + st + '"/><path class="st" d="' + st + '"/><path class="hl" d="' + hl + '"/>' + lf + bx + '</svg>' };
  }
  function thicket(f, on) {
    let el = $('#th' + f);
    if (!on) { if (el) el.remove(); return; }
    if (el) return;
    const t = thicketSvg(f);
    el = document.createElement('div'); el.id = 'th' + f; el.className = 'thicket' + (FX.reduced ? '' : ' grow');
    el.style.cssText = 'left:' + t.x + 'px;top:' + t.y + 'px;width:' + t.w + 'px;height:' + t.h + 'px';
    el.innerHTML = t.svg; $('#cards').appendChild(el);
    setTimeout(() => el.classList.remove('grow'), 700);
  }

  function placeCards(list) {
    const layer = $('#cards'), old = U.pos, nu = new Map();
    const existing = new Map(Array.from(layer.children).filter(el => el.dataset.id && !el.classList.contains('leaving')).map(el => [el.dataset.id, el]));
    for (const c of list) {
      let el = existing.get(c.id);
      const fk = c.back ? 'B' : 'F';
      if (!el) {
        el = document.createElement('div'); el.dataset.id = c.id;
        el.innerHTML = '<div class="card"></div>'; layer.appendChild(el);
      }
      existing.delete(c.id);
      const inner = el.firstChild;
      if (el.dataset.face !== fk) { inner.innerHTML = c.back ? NB.backFace(!NB.isTroop(c.id)) : NB.cardFace(c.id); el.dataset.face = fk; }
      el.className = 'cw ' + (c.cls || '');
      el.dataset.act = c.act || '';
      if (c.f !== undefined) { el.dataset.f = c.f; el.dataset.p = c.p; }
      const s = c.s || 1, r = c.r || 0;
      el.style.left = c.x + 'px'; el.style.top = c.y + 'px'; el.style.zIndex = c.z;
      el.style.width = (96 * s) + 'px'; el.style.height = ((c.h || 134) * s) + 'px';
      const tf = 'rotate(' + r + 'deg) scale(' + s + ')';
      inner.style.transform = tf;
      let prev = old.get(c.id);
      if (!prev && old.size) prev = NB.isTroop(c.id) ? { x: DECK_T.x, y: DECK_T.y, s: L.DS, r: 0 } : { x: DECK_X.x, y: DECK_X.y, s: L.DS, r: 0 };
      if (prev && (prev.x !== c.x || prev.y !== c.y || prev.s !== s || prev.r !== r) && !FX.reduced) {
        const moving = Math.abs(prev.x - c.x) + Math.abs(prev.y - c.y) > 2;
        if (moving) el.style.zIndex = 900;
        const spot = U.spot && U.spot.id === c.id && moving;
        if (spot) {
          // Hervorgehobene Karte (Listtaktik des Pakts): hebt sich an, fliegt vergrößert und leuchtend, setzt dann auf
          const dx = prev.x - c.x, dy = prev.y - c.y, big = Math.max(prev.s, s) * 1.55, D = 1250;
          el.classList.add('spot');
          const an = el.animate([
            { transform: 'translate(' + dx + 'px,' + dy + 'px)' },
            { transform: 'translate(' + dx + 'px,' + (dy - 30) + 'px)', offset: 0.22 },
            { transform: 'translate(' + (dx * 0.35) + 'px,' + (dy * 0.35 - 50) + 'px)', offset: 0.7 },
            { transform: 'none' }], { duration: D, easing: 'ease-in-out' });
          inner.animate([
            { transform: 'rotate(' + prev.r + 'deg) scale(' + prev.s + ')' },
            { transform: 'rotate(-4deg) scale(' + big + ')', offset: 0.22 },
            { transform: 'rotate(3deg) scale(' + big + ')', offset: 0.7 },
            { transform: tf }], { duration: D, easing: 'ease-in-out' });
          an.onfinish = () => { el.style.zIndex = c.z; el.classList.remove('spot'); };
        } else {
          const an = el.animate([{ transform: 'translate(' + (prev.x - c.x) + 'px,' + (prev.y - c.y) + 'px)' }, { transform: 'none' }], { duration: DUR, easing: 'cubic-bezier(.2,.8,.2,1)' });
          inner.animate([{ transform: 'rotate(' + prev.r + 'deg) scale(' + prev.s + ')' }, { transform: tf }], { duration: DUR, easing: 'cubic-bezier(.2,.8,.2,1)' });
          if (moving) an.onfinish = () => { el.style.zIndex = c.z; };
        }
      }
      nu.set(c.id, { x: c.x, y: c.y, s, r });
    }
    // Karten, die zurück in einen Stapel gehen
    for (const [id, el] of existing) {
      const p = old.get(id) || { x: 0, y: 0, s: 1 }, to = NB.isTroop(id) ? DECK_T : DECK_X;
      el.classList.remove('sel'); el.classList.add('leaving'); el.style.zIndex = 950;
      el.style.left = p.x + 'px'; el.style.top = p.y + 'px'; el.firstChild.style.transform = 'scale(' + p.s + ')'; // auch nach dem Ziehen
      const an = el.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(' + (to.x - p.x) + 'px,' + (to.y - p.y) + 'px)', opacity: 0.2 }], { duration: DUR, easing: 'ease-in' });
      el.firstChild.animate([{ transform: 'scale(' + p.s + ')' }, { transform: 'scale(' + L.DS + ')' }], { duration: DUR, easing: 'ease-in' });
      an.onfinish = () => el.remove();
    }
    U.pos = nu;
  }

  function render() {
    const S = U.S; if (!S) return;
    FX.sync(S);
    placeCards(cardsLayout());
    const acts = selActs();
    const cols = new Set(), banners = new Set();
    let discardBtn = false, scoutBtn = false;
    for (const a of acts) {
      if (a.t === 'troop' || a.t === 'morale') cols.add(a.f);
      else if (a.t === 'env') { banners.add(a.f); cols.add(a.f); }
      else if (a.t === 'scout') { scoutBtn = true; for (let f = 0; f < 9; f++) cols.add(f); }
      else if ((a.t === 'traitor' || a.t === 'redeploy') && U.sel.src) { if (a.dst >= 0) cols.add(a.dst); else discardBtn = true; }
    }
    const claimable = new Set(S.current === ME && !U.busy ? NB.claimable(S, ME) : []);
    const ghostOn = acts.some(a => a.t === 'troop' || a.t === 'morale' || a.t === 'traitor' || a.t === 'redeploy');
    S.flags.forEach((fl, f) => {
      const b = $('#b' + f);
      b.className = 'banner' + (fl.owner === ME ? ' me' : fl.owner === AI ? ' ai' : '') + (claimable.has(f) ? ' claimable' : '') + (banners.has(f) ? ' target' : '') + (NB.hasFog(fl) ? ' fog' : '') + (NB.hasMud(fl) ? ' mud' : '');
      document.querySelector('.colhit[data-f="' + f + '"]').className = 'colhit' + (cols.has(f) ? ' target' : '') + (NB.hasMud(fl) ? ' mud' : '');
      const g = $('#g' + f);
      g.className = 'ghost' + (cols.has(f) && ghostOn ? ' show' : '');
      g.style.left = L.colX(f) + 'px'; g.style.top = slotY(ME, fl.side[ME].length) + 'px'; g.style.width = L.BW + 'px'; g.style.height = L.BH + 'px';
      for (const [p, id] of [[ME, 'lm'], [AI, 'la']]) {
        const d = NB.describe(fl, p), el = $('#' + id + f);
        el.textContent = d.label;
        el.className = 'lab ' + (p === ME ? 'me' : 'ai') + (d.done ? ' done' : ' open') + (fl.owner === p ? ' won' : '') + (fl.owner !== null && fl.owner !== p ? ' lost' : '') + (d.label.length > 13 ? ' long' : '');
      }
    });
    S.flags.forEach((fl, f) => thicket(f, NB.hasMud(fl)));
    // Stapel
    for (const [id, pile, kind] of [['#deckT', S.troopDeck, 'troop'], ['#deckX', S.tacticDeck, 'tactic']]) {
      const el = $(id);
      const can = S.current === ME && !U.busy && (S.phase === 'scout-return' ? !!U.sel && NB.isTroop(U.sel.id) === (kind === 'troop')
        : (S.phase === 'draw' || S.phase === 'scout-draw') && pile.length > 0 && (S.phase === 'scout-draw' || NB.canDraw(S, ME)));
      el.className = 'deck' + (can ? ' can' : '') + (pile.length ? '' : ' empty');
      el.querySelector('.cnt').textContent = pile.length;
      el.dataset.kind = kind;
    }
    showGate(discardBtn ? 'redeploy' : scoutBtn ? 'scout' : null);
    renderPanels();
    FXqueue();
  }

  function renderPanels() {
    const S = U.S;
    // Log
    $('#log').innerHTML = S.log.slice(-14).map(e => '<p class="' + (e.p === ME ? 'me' : 'ai') + '"><b>' + (e.p === ME ? 'Du' : 'Pakt') + '</b> ' + esc(e.text) + '</p>').join('');
    $('#log').scrollTop = 99999;
    // Status & Knöpfe
    let st = '', hint = '';
    const myTurn = S.current === ME && S.winner === null;
    const legal = legalMine();
    const btns = [];
    if (S.winner !== null) { btns.push(['over', 'Weiter']); st = S.winner === ME ? 'Sieg! Die Allianz triumphiert.' : S.winner === AI ? 'Niederlage – der Pakt siegt.' : 'Unentschieden.'; }
    else if (!myTurn || U.busy && S.current === AI) st = 'Der Pakt ist am Zug …';
    else if (S.phase === 'play') {
      if (U.sel) {
        const c = NB.card(U.sel.id);
        const t = c.type === 'troop' ? 'troop' : c.kind === 'morale' ? 'morale' : c.t;
        st = {
          troop: 'Wähle eine Fahne für ' + nameOf(U.sel.id) + '.', morale: 'Wähle eine Fahne für ' + nameOf(U.sel.id) + '.',
          fog: 'Wähle die Fahne, die im Zaubernebel versinken soll.', mud: 'Wähle die Fahne, die im Unterholz verschwinden soll.',
          scout: 'Kundschafter aussenden? Tippe auf das Fernrohr oder ins freie Feld.', deserter: 'Wähle eine gegnerische Karte, die verbannt wird.',
          traitor: U.sel.src ? 'Wähle eine deiner Fahnen für den Überläufer.' : 'Wähle eine gegnerische Truppenkarte.',
          redeploy: U.sel.src ? 'Wähle das Ziel – oder wirf die Karte ab.' : 'Wähle eine deiner Karten an einer offenen Fahne.'
        }[t];
      } else {
        st = 'Dein Zug – spiele eine Karte aus.';
        if (legal.some(a => a.t === 'pass')) { btns.push(['pass', 'Passen']); hint = 'Du kannst keine Truppe mehr legen und darfst passen.'; }
      }
    } else if (S.phase === 'draw') {
      if (NB.canDraw(S, ME)) st = 'Ziehe eine Karte vom Truppen- oder Taktikstapel.';
      else { st = 'Keine Karte zu ziehen.'; if (!U.ending) btns.push(['end', 'Beenden']); }
    } else if (S.phase === 'scout-draw') st = 'Kundschafter: Ziehe noch ' + S.scout.draw + ' Karte(n).';
    else if (S.phase === 'scout-return') st = U.sel ? 'Lege die Karte auf den leuchtenden Stapel.' : 'Kundschafter: Wähle ' + (S.scout.ret > 1 ? 'zwei Handkarten' : 'noch eine Handkarte') + ' zum Zurücklegen.';
    if (myTurn && !U.busy && NB.claimable(S, ME).length && !U.opts.autoClaim) hint = 'Eine Fahne leuchtet: Tippe sie an, um sie zu beanspruchen.';
    const tac = NB.canPlayTactic(S, ME);
    // Gespielte Taktikkarten am Taktikstapel: Pakt oben, Allianz unten
    $('#tacCount').innerHTML = '<b class="ai">' + S.tacticsPlayed[AI] + '</b><b class="me' + (tac ? '' : ' wait') + '">' + S.tacticsPlayed[ME] + '</b>';
    $('#tacCount').title = tac ? 'Gespielte Taktikkarten. Du darfst höchstens eine mehr spielen als der Pakt.' : 'Goldener Rand: Du hast eine Taktikkarte mehr gespielt – warte, bis der Pakt nachzieht.';
    $('#status').textContent = hint || st;
    armIdle();
    // Nur bei Änderung neu setzen, damit das Aufleuchten beim Erscheinen genau einmal läuft
    const bar = $('#actions'), html = btns.map(b => '<button data-act="btn-' + b[0] + '" class="b-' + b[0] + '">' + b[1] + '</button>').join('');
    if (bar.dataset.html !== html) { bar.dataset.html = html; bar.innerHTML = html; }
    $('#hint').textContent = '';
    $('#score').innerHTML = 'Allianz <b>' + U.match.me + '</b> : <b>' + U.match.ai + '</b> Pakt';
  }

  /* ---------- Effekte zu Zügen ---------- */
  let fxPending = [];
  function FXqueue() { const q = fxPending; fxPending = []; for (const [ms, fn] of q) setTimeout(fn, ms); }
  const later = (ms, fn) => fxPending.push([ms, fn]);

  function actionFx(a, p, pre) {
    const S = U.S;
    switch (a.t) {
      case 'troop': case 'morale': {
        const fl = S.flags[a.f], i = fl.side[p].length - 1, pos = cardPos(a.f, p, i);
        SND.play('card');
        later(DUR - 40, () => {
          FX.burst(pos.x, pos.y - 40, { n: 10, colors: ['#e9dcc0', '#bfa77a'], speed: 2, life: 26, size: 2 });
          if (NB.hasMud(fl)) { FX.mudSplash(pos.x, pos.y + 30); SND.play('mud'); }
          if (NB.hasFog(fl)) FX.fogPuff(pos.x, pos.y);
          if (a.t === 'morale') {
            SND.play('tactic');
            const gold = NB.card(a.id).wild === 'leader';
            FX.ring(pos.x, pos.y, gold ? '#ffd76a' : '#9fd4ff', gold ? 110 : 80);
            FX.burst(pos.x, pos.y, { n: gold ? 40 : 22, speed: gold ? 5 : 3.5, colors: gold ? ['#ffd76a', '#fff3c4'] : ['#9fd4ff', '#e8f6ff'] });
          }
        });
        break;
      }
      case 'env': {
        const fog = a.id === 'x-fog', cx = L.colC(a.f);
        SND.play(fog ? 'fog' : 'mud');
        later(DUR - 60, () => {
          if (fog) for (let k = 0; k < 6; k++) setTimeout(() => FX.fogPuff(cx, L.H * 0.22 + k * L.H * 0.11), k * 70);
          else for (let k = 0; k < 6; k++) setTimeout(() => FX.mudSplash(cx + (Math.random() - 0.5) * 60, L.H * 0.24 + k * L.H * 0.105), k * 60);
          FX.ring(cx, L.FLAGY, fog ? '#dfe8ee' : '#8a6a44', 90);
        });
        break;
      }
      case 'scout':
        SND.play('tactic');
        later(200, () => { FX.ring(DECK_T.x + 48 * L.DS, DECK_T.y + 67 * L.DS, '#bfe3ff', 90); FX.ring(DECK_X.x + 48 * L.DS, DECK_X.y + 67 * L.DS, '#bfe3ff', 90); });
        break;
      case 'deserter':
        SND.play('steal');
        later(60, () => { FX.smoke(pre.x, pre.y, 18); FX.burst(pre.x, pre.y, { n: 26, colors: ['#ff9a6a', '#ffd76a'], speed: 4 }); });
        break;
      case 'traitor':
        SND.play('steal');
        later(40, () => FX.burst(pre.x, pre.y, { n: 30, colors: ['#d6a8ff', '#ff8adf', '#fff'], speed: 4 }));
        later(DUR, () => { const d = cardPos(a.dst, p, S.flags[a.dst].side[p].length - 1); FX.ring(d.x, d.y, '#d6a8ff', 80); FX.burst(d.x, d.y, { n: 24, colors: ['#d6a8ff', '#fff'], speed: 3 }); });
        break;
      case 'redeploy':
        SND.play('tactic');
        later(30, () => { FX.ring(pre.x, pre.y, '#7fd8ff', 70); FX.burst(pre.x, pre.y, { n: 24, colors: ['#7fd8ff', '#fff'], speed: 3 }); });
        if (a.dst >= 0) later(DUR, () => { const d = cardPos(a.dst, p, S.flags[a.dst].side[p].length - 1); FX.ring(d.x, d.y, '#7fd8ff', 70); FX.burst(d.x, d.y, { n: 24, colors: ['#7fd8ff', '#fff'], speed: 3 }); });
        break;
    }
  }
  function preFx(a) {
    if (!a.src) return null;
    const side = U.S.flags[a.src.f].side[a.t === 'redeploy' ? U.S.current : 1 - U.S.current];
    return cardPos(a.src.f, a.t === 'redeploy' ? U.S.current : 1 - U.S.current, side.findIndex(e => e.id === a.src.id));
  }

  /* ---------- Listtaktiken des Pakts sichtbar machen ---------- */
  // 1. Die betroffene Karte leuchtet auf (rot: deine Karte, blau: Karte des Pakts).
  // 2. Danach fliegt sie vergrößert an ihren neuen Platz (placeCards, U.spot); am alten Platz bleibt kurz ein Umriss.
  function markTarget(a) {
    SND.play('tactic');
    const t = document.querySelector('#cards .cw[data-id="' + a.src.id + '"]');
    if (t) t.classList.add('marked', a.t === 'redeploy' ? 'own' : 'foe');
    const pos = U.pos.get(a.src.id);
    if (pos) FX.ring(pos.x + L.CW * pos.s / 2, pos.y + L.BH / 2, a.t === 'redeploy' ? '#7fd8ff' : '#ff6a5a', 90);
  }
  function vacant(pre) {
    if (!pre || FX.reduced) return;
    const w = L.BW, h = L.BH, v = document.createElement('div');
    v.className = 'vacant';
    v.style.cssText = 'left:' + (pre.x - w / 2) + 'px;top:' + (pre.y - h / 2) + 'px;width:' + w + 'px;height:' + h + 'px';
    $('#cards').appendChild(v);
    setTimeout(() => v.remove(), 2600);
  }

  /* ---------- Ablauf ---------- */
  async function claimAll(p) {
    const S = U.S;
    for (const f of NB.claimable(S, p)) {
      if (S.winner !== null || U.S !== S) break;
      if (!NB.claim(S, p, f)) continue;
      claimFx(f, p); render(); save();
      await calm(650, S);
    }
  }
  function claimFx(f, p) {
    const b = bannerPos(f);
    SND.play(p === ME ? 'claim' : 'lostflag');
    FX.ring(b.x, b.y, p === ME ? '#9fd0ff' : '#ff7a6a', 100);
    FX.burst(b.x, b.y, { n: 50, speed: 5, colors: p === ME ? ['#9fd0ff', '#ffd76a', '#fff'] : ['#ff6a5a', '#ffb36a', '#400'], up: false });
    if (p === ME) FX.burst(b.x, b.y, { n: 30, type: 'confetti', speed: 6, grav: 0.15, life: 80, size: 4, colors: ['#3d7be0', '#ffd76a', '#f3e7c4'] });
  }

  function doHuman(a, at) {
    const S = U.S, pre = at || preFx(a);
    U.sel = null;
    // Passen ändert nichts am Feld: der Zug endet sofort, ohne weitere Knöpfe
    if (a.t === 'pass' && !NB.canDraw(S, ME)) { NB.apply(S, ME, a); return endMyTurn(); }
    NB.apply(S, ME, a);
    U.ending = autoEnd();
    actionFx(a, ME, pre);
    render(); afterMyPlay();
  }

  // Gibt es nichts zu ziehen, endet der Zug von selbst; „Beenden“ bleibt für alle, die Fahnen von Hand beanspruchen
  const autoEnd = () => U.opts.autoClaim && U.S.phase === 'draw' && !NB.canDraw(U.S, ME);

  async function afterMyPlay() {
    const S = U.S; save();
    if (S.phase !== 'draw') { render(); return; }
    if (U.opts.autoClaim && !S.advanced) {
      U.busy = true; render(); await wait(DUR + 80);
      await claimAll(ME); if (U.S !== S) return;
      U.busy = false;
      if (S.winner !== null) return endGame();
    }
    if (U.ending) { await wait(350); return U.S === S ? endMyTurn() : undefined; }
    render();
  }

  function endMyTurn() {
    const S = U.S; U.ending = false;
    NB.endTurn(S); save(); render();
    if (S.winner !== null) return endGame();
    aiTurn();
  }

  function myDraw(kind) {
    const S = U.S;
    const wasScout = S.phase === 'scout-draw';
    NB.draw(S, ME, kind); SND.play('draw'); save();
    if (!wasScout && S.current === AI) { render(); aiTurn(); } else render();
  }

  // Kundschafter: gewählte Handkarte zurück auf ihren Stapel
  function giveBack() {
    const S = U.S, id = U.sel.id; U.sel = null;
    NB.scoutReturn(S, ME, id); U.ending = autoEnd(); SND.play('draw'); render();
    if (S.phase === 'draw') afterMyPlay(); else save();
  }

  async function startMyTurn() {
    const S = U.S;
    if (S.current !== ME || S.winner !== null) return render();
    if (U.opts.autoClaim && S.phase === 'play' && !S.played) {
      U.busy = true; render();
      await claimAll(ME); if (U.S !== S) return;
      U.busy = false;
      if (S.winner !== null) return endGame();
    }
    save(); render();
  }

  // Der Zug gehört zu genau einer Schlacht: beginnt währenddessen eine neue, bricht er ab
  const GONE = {};
  async function aiTurn() {
    const S = U.S;
    if (U.aiRunning === S) return;
    U.aiRunning = S; U.busy = true; render();
    const rest = async ms => { await calm(ms, S); if (U.S !== S) throw GONE; };
    try {
      await rest(700);
      while (S.current === AI && S.winner === null) {
        if (S.phase === 'play') {
          await claimAll(AI); if (S.winner !== null) break;
          await rest(60);
          const a = NB.AI.decide(S, AI, U.opts.level);
          const pre = preFx(a);
          const loud = a.t === 'deserter' || a.t === 'traitor' || a.t === 'redeploy';
          if (loud && !FX.reduced) { markTarget(a); await rest(1000); }
          if (loud) U.spot = { id: a.src.id };
          NB.apply(S, AI, a); actionFx(a, AI, pre); render(); save();
          if (loud) {
            vacant(pre);
            await rest(FX.reduced ? 300 : 1350);
            U.spot = null;
            document.querySelectorAll('#cards .cw.marked').forEach(el => el.classList.remove('marked', 'foe', 'own'));
          }
          await rest(a.t === 'pass' ? 500 : a.t === 'env' ? 1300 : 950);
        } else if (S.phase === 'scout-draw') {
          NB.draw(S, AI, NB.AI.chooseDraw(S, AI)); SND.play('draw'); render(); await rest(420);
        } else if (S.phase === 'scout-return') {
          NB.scoutReturn(S, AI, NB.AI.chooseScoutReturn(S, AI, U.opts.level)); render(); await rest(420);
        } else if (S.phase === 'draw') {
          if (!S.advanced) { await claimAll(AI); if (S.winner !== null) break; await rest(0); }
          if (NB.canDraw(S, AI)) { NB.draw(S, AI, NB.AI.chooseDraw(S, AI)); SND.play('draw'); } else NB.endTurn(S);
          render(); save(); await rest(480);
        } else break;
      }
    } catch (e) { if (e !== GONE) throw e; } finally {
      if (U.aiRunning === S) U.aiRunning = null;
      if (U.S === S) U.busy = false;
    }
    if (U.S !== S) return;
    save(); render();
    if (S.winner !== null) return endGame();
    startMyTurn();
  }

  /* ---------- Spielende ---------- */
  function endGame() {
    const S = U.S;
    render();
    if (!S.scored) {
      S.scored = true;
      const fl = [ME, AI].map(p => S.flags.filter(f => f.owner === p).length);
      if (S.winner === ME) { U.match.me += 5; U.match.ai += fl[AI]; }
      else if (S.winner === AI) { U.match.ai += 5; U.match.me += fl[ME]; }
      else { U.match.me += fl[ME]; U.match.ai += fl[AI]; }
      U.match.games++; U.match.lastWinner = S.winner;
      save();
      if (S.winner === ME) { SND.play('win'); FX.fireworks(5000); } else if (S.winner === AI) { SND.play('lose'); FX.ash(5000); }
    }
    setTimeout(() => { if (U.S === S) showEnd(); }, 1100);
  }
  function showEnd() {
    const S = U.S, win = S.winner === ME, draw = S.winner === -1;
    const fl = [ME, AI].map(p => S.flags.filter(f => f.owner === p).length);
    const how = S.winType === 'Durchbruch' ? 'Durchbruch – drei benachbarte Fahnen.' : S.winType === 'Umgehung' ? 'Umgehung – fünf beliebige Fahnen.' : 'Beide Heere sind blockiert.';
    overlay('<div class="dlg end ' + (win ? 'won' : draw ? '' : 'lost') + '">' + (draw ? '' : NB.crest[win ? 'ally' : 'horde']) +
      '<h2>' + (win ? 'Sieg!' : draw ? 'Unentschieden' : 'Niederlage') + '</h2>' +
      '<p class="lead">' + (win ? 'Die Allianz hält die Linie. ' : draw ? '' : 'Der Pakt überrennt die Linie. ') + how + '</p>' +
      '<p>Fahnen: Allianz ' + fl[ME] + ' · Pakt ' + fl[AI] + '</p>' +
      '<p class="big">Gesamtstand: Allianz <b>' + U.match.me + '</b> : <b>' + U.match.ai + '</b> Pakt</p>' +
      '<p class="small">Sieger erhalten 5 Punkte, Verlierer einen Punkt je gewonnener Fahne.</p>' +
      '<div class="row"><button data-act="ov-next" class="primary">Nächste Schlacht</button><button data-act="ov-close">Feld ansehen</button><button data-act="ov-title">Hauptmenü</button></div></div>');
  }

  /* ---------- Neues Spiel ---------- */
  function prepareGame() {
    const lw = U.match.lastWinner;
    let starter, text;
    if (lw === ME || lw === AI) {
      starter = lw;
      text = (lw === ME ? 'Du hast die letzte Schlacht gewonnen und beginnst.' : 'Der Pakt hat die letzte Schlacht gewonnen und beginnt.');
      return { starter, html: '<p class="lead">' + text + '</p>' };
    }
    const [a, b] = NB.cut();
    const ca = 't' + Math.floor(Math.random() * 6) + '-' + a, cb = 't' + Math.floor(Math.random() * 6) + '-' + b;
    starter = a > b ? AI : ME; // höherer Schnitt gibt, der andere beginnt
    text = a > b ? 'Du hast höher abgehoben und teilst aus – der Pakt beginnt.' : 'Der Pakt hat höher abgehoben und teilt aus – du beginnst.';
    return {
      starter, html: '<div class="cut"><div><div class="mini"><div class="card">' + NB.cardFace(ca) + '</div></div><span>Du</span></div><b>gegen</b><div><div class="mini"><div class="card">' + NB.cardFace(cb) + '</div></div><span>Pakt</span></div></div><p class="lead">' + text + '</p>'
    };
  }
  function newGame() {
    const prep = prepareGame(), running = U.S && U.S.winner === null;
    overlay('<div class="dlg"><h2>Aufstellung</h2>' + prep.html + '<p>Jede Seite erhält 7 Truppenkarten. Gewinne <b>drei benachbarte</b> oder <b>fünf beliebige</b> Fahnen.</p>' + (running ? '<p class="warn">Die laufende Schlacht geht dabei verloren.</p>' : '') +
      '<div class="row"><button class="primary" data-act="ov-go">Zur Schlacht!</button><button data-act="ov-title">Zurück</button></div></div>');
    U.pendingStarter = prep.starter;
  }
  function startGame(starter) {
    closeOverlay();
    $('#cards').querySelectorAll('.cw, .thicket, .vacant').forEach(el => el.remove()); U.pos = new Map(); U.spot = null;
    U.S = NB.createGame({ starter, advanced: U.opts.advanced });
    U.sel = null; U.ending = false; U.busy = false;
    NB.log(U.S, starter, 'beginnt die Schlacht');
    render(); save();
    // Austeilen sichtbar machen
    if (starter === AI) aiTurn(); else startMyTurn();
  }

  /* ---------- Overlays ---------- */
  function overlay(html) { const o = $('#ov'); o.innerHTML = html; o.classList.add('show'); }
  function closeOverlay() { const o = $('#ov'); o.classList.remove('show'); o.innerHTML = ''; }

  function titleScreen() {
    const sv = loadSaved();
    const canResume = U.S && U.S.winner === null;
    overlay('<div class="dlg title">' +
      '<div class="hero">' + NB.crest.ally + '<div><h1>Neun Banner</h1><p class="sub">Ein Kartenduell an der Grenzmauer</p></div>' + NB.crest.horde + '</div>' +
      '<div class="line9">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => '<span>' + NB.bannerSVG(i) + '</span>').join('') + '</div>' +
      '<p class="lore">Die Allianz und der Pakt ringen um die Grenzlande. Beide werben an, wer für Gold kämpft – Söldner, Plünderer, Assassinen und Zauberinnen – und rollen Ballisten und Triboks an die Front. Neun Banner stehen zwischen den Heeren – wer drei benachbarte oder fünf beliebige erobert, entscheidet den Krieg.</p>' +
      '<div class="row">' + (canResume ? '<button class="primary" data-act="ov-resume">Weiterspielen</button>' : '') +
      '<button class="' + (canResume ? '' : 'primary') + '" data-act="ov-new">Neue Schlacht</button></div>' +
      '<div class="lv"><span>Stärke des Gegners:</span>' + Object.keys(NB.LEVELS).map(k => '<button data-act="ov-level" data-l="' + k + '" class="' + (U.opts.level === k ? 'on' : '') + '">' + NB.LEVELS[k].label + '</button>').join('') + '</div>' +
      '<div class="row small"><button data-act="rules">Regeln</button><button data-act="options">Optionen</button>' + (U.match.games ? '<button data-act="ov-reset">Punktestand zurücksetzen</button>' : '') + '</div>' +
      (U.match.games ? '<p class="small">Gesamtstand nach ' + U.match.games + ' Schlacht(en): Allianz ' + U.match.me + ' : ' + U.match.ai + ' Pakt</p>' : '') +
      '</div>');
    void sv;
  }

  function resetScreen() {
    overlay('<div class="dlg"><h2>Punktestand zurücksetzen?</h2><p class="lead">Der Gesamtstand Allianz <b>' + U.match.me + '</b> : <b>' + U.match.ai + '</b> Pakt geht verloren.</p>' +
      '<div class="row"><button data-act="ov-reset-yes">Zurücksetzen</button><button class="primary" data-act="ov-title">Abbrechen</button></div></div>');
  }

  // „Zurück“ neben der Tafel, damit es nichts verdeckt
  const sideBack = act => '<button class="ovback" data-act="' + act + '">Zurück</button>';
  function rulesScreen() {
    const T = NB.TACTICS;
    const tl = k => '<li><b>' + T[k].name + '</b>: ' + T[k].text.replace('1–10', '1\u2060–\u206010') + '</li>';
    overlay('<div class="dlg rules"><h2>Regeln</h2><div class="cols">' +
      '<section><h3>Ziel</h3><p>Erobere <b>drei benachbarte Fahnen</b> (Durchbruch) oder <b>fünf beliebige</b> (Umgehung).</p>' +
      '<h3>Dein Zug</h3><ol><li>Spiele <b>eine</b> Karte: eine Truppe an eine Fahne (höchstens 3 Karten pro Seite und Fahne) oder eine Taktikkarte.</li>' +
      '<li>Beanspruche Fahnen, deren Kampf du sicher gewonnen hast.</li><li>Ziehe eine Karte vom Truppen- oder Taktikstapel (Hand bis 7).</li></ol>' +
      '<p>Kannst du keine Truppe legen, darfst du passen.</p>' +
      '<h3>Formationen (von stark nach schwach)</h3><ol><li><b>Keil</b>: gleiche Farbe, fortlaufende Werte</li><li><b>Phalanx</b>: drei gleiche Werte</li><li><b>Bataillon</b>: gleiche Farbe</li><li><b>Geplänkel</b>: fortlaufende Werte</li><li><b>Masse</b>: alles andere</li></ol>' +
      '<p>Gleiche Formation: die höhere Summe gewinnt. Bei völligem Gleichstand gewinnt, wer seine Formation <b>zuerst</b> fertig hatte.</p>' +
      '<h3>Fahnen beanspruchen</h3><p>Du brauchst eine vollständige Formation. Ist die Gegenseite unvollständig, muss sicher sein, dass sie dich mit keinen noch verfügbaren Truppen mehr schlagen kann (offen liegende Karten zählen als weg, deine Hand zählt nicht). Unter „Optionen“ kann das automatisch geschehen.</p>' +
      '<h3>Bedienung</h3><p>Handkarte mit dem Finger auf die Fahnenspalte <b>ziehen</b>. Oder antippen und dann die Spalte antippen; noch einmal auf die Karte oder daneben tippen hebt die Auswahl auf. Eine Karte, die du zurück zur Hand ziehst, wird nicht gespielt. Liegt sie einmal an der Fahne, bleibt sie dort.</p>' +
        '<p><b>Stapel an einer Fahne antippen</b> zeigt in deinem Zug alle seine Karten groß, der nächste Tipp schließt sie wieder. Lässt sich eine gewählte Handkarte dort anlegen, wird sie stattdessen gelegt. Mit einer Listtaktik tippst du im Fächer die gewünschte Karte an oder ziehst sie. Gedrückt halten zeigt ihren Text.</p>' +
        '<p><b>Bannspruch:</b> Karte des Pakts wählen, dann auf das Bannsiegel ziehen oder das Siegel antippen. Alles andere legt sie zurück.</p>' +
        '<p><b>Portal:</b> Eigene Karte wählen, dann auf eine andere Fahne oder zum Abwerfen ins magische Tor rechts ziehen. Antippen geht auch.</p>' +
        '<p><b>Kundschafter:</b> Auf das Fernrohr rechts oder irgendwo aufs Feld ziehen. Antippen geht auch. Zum Zurücklegen eine Handkarte antippen, dann ihren leuchtenden Stapel, oder sie gleich dorthin ziehen.</p>' +
        '<p><b>Lange auf eine Karte drücken</b> zeigt sie groß mit ihrer Beschreibung. Langes Drücken auf eine Fahne, einen Stapel oder die Taktikzähler zeigt einen Hinweis. Eine fertige Formation steht mit ihrer Summe an der Fahne: oben der Pakt, unten die Allianz. Abgelegte Karten liegen links offen, oben die des Pakts, unten deine; antippen zeigt alle größer.</p>' +
        '<p>Den Verlauf findest du unter <b>Menü</b>. Solange eine Tafel oder ein Fenster offen ist, wartet der Pakt.</p>' + '</section>' +
      '<section><h3>Taktikkarten</h3><p>Du darfst nie mehr als eine Taktikkarte mehr gespielt haben als der Gegner. Wie viele jede Seite gespielt hat, zeigen die beiden Zähler am Taktikstapel (Pakt darüber, Allianz darunter). Ein goldener Rand um deinen Zähler heißt: Du musst warten, bis der Pakt nachzieht.</p>' +
      '<p>Am Rahmen erkennst du die Wirkung: <b>Goldrahmen</b> – die Karte bleibt auf dem Feld liegen. <b>Silberrahmen, gestrichelt</b> – sie wirkt sofort und kommt dann auf den Ablagestapel. Figuren tragen oben ihren Wert, König und Königin eine <b>Krone</b> für jeden Wert. Der <b>sechsfarbige Stein</b> heißt: zählt als jede Farbe.</p>' +
      '<h4>Moraltaktiken (wie Truppen gelegt)</h4><ul>' + tl('leaderA') + tl('leaderB') + tl('cavalry') + tl('shield') + '</ul>' +
      '<h4>Umgebungstaktiken (auf eine Fahne)</h4><ul>' + tl('fog') + tl('mud') + '</ul>' +
      '<h4>Listtaktiken (einmalig)</h4><ul>' + tl('scout') + tl('redeploy') + tl('deserter') + tl('traitor') + '</ul>' +
      '<h3>Die Farben</h3><p>' + NB.COLORS.map((c, i) => '<span class="chip suit' + i + '">' + NB.symSVG(i) + c.name + '</span>').join('') + '</p></section>' +
      '</div></div>' + sideBack('ov-back'));
  }

  /* ---------- Menü und Verlauf als Tafeln ---------- */
  function phoneMenu() {
    overlay('<div class="dlg pmenu"><h2>Menü</h2><div class="grid">' +
      '<button data-act="ov-log">Verlauf</button>' +
      '<button data-act="rules">Regeln</button><button data-act="options">Optionen</button>' +
      '<button data-act="sound" class="snd">Klang: ' + (U.opts.sound ? 'an' : 'aus') + '</button><button data-act="ov-title">Hauptmenü</button></div>' +
      '<p class="small">Gesamtstand: Allianz ' + U.match.me + ' : ' + U.match.ai + ' Pakt</p>' +
      '<div class="row"><button class="primary" data-act="ov-close">Weiterspielen</button></div></div>');
  }
  function logScreen() {
    overlay('<div class="dlg plog"><h2>Verlauf</h2><div class="list">' + U.S.log.slice(-40).reverse().map(e => '<p class="' + (e.p === ME ? 'me' : 'ai') + '"><b>' + (e.p === ME ? 'Du' : 'Pakt') + '</b> ' + esc(e.text) + '</p>').join('') +
      '</div></div>' + sideBack('ov-close'));
  }
  function optionsScreen() {
    const o = U.opts;
    const ck = (k, label, sub) => '<label class="opt"><input type="checkbox" id="opt-' + k + '" data-opt="' + k + '"' + (o[k] ? ' checked' : '') + '><span><b>' + label + '</b><small>' + sub + '</small></span></label>';
    overlay('<div class="dlg opts"><h2>Optionen</h2>' +
      ck('autoClaim', 'Fahnen automatisch beanspruchen', 'Sobald eine Fahne sicher gewonnen ist, wird sie für dich genommen.') +
      ck('advanced', 'Regel für Fortgeschrittene', 'Fahnen dürfen nur zu Beginn des eigenen Zuges beansprucht werden (gilt ab der nächsten Schlacht).') +
      ck('sound', 'Klang', 'Kartengeräusche, Zauber und Fanfaren.') +
      '<div class="lv"><span>Textgröße der Hinweis-Fenster:</span>' + TIP_SIZES.map(([k, l]) => '<button data-act="ov-tip" data-t="' + k + '" class="' + (o.tipSize === k ? 'on' : '') + '">' + l + '</button>').join('') + '</div>' +
      '<div class="lv"><span>Stärke des Gegners:</span>' + Object.keys(NB.LEVELS).map(k => '<button data-act="ov-level" data-l="' + k + '" class="' + (o.level === k ? 'on' : '') + '">' + NB.LEVELS[k].label + '</button>').join('') + '</div>' +
      '<div class="row"><button class="primary" data-act="ov-back">Fertig</button></div></div>');
  }

  /* ---------- Schnellreferenz: Formationen ---------- */
  function buildRef() {
    const ex = cards => '<span class="ex">' + cards.map(([c, v]) => '<span class="suit' + c + '">' + v + NB.symSVG(c) + '</span>').join('') + '</span>';
    const rows = [
      ['Keil', 'Gleiche Farbe, fortlaufende Werte', [[0, 7], [0, 8], [0, 9]]],
      ['Phalanx', 'Drei gleiche Werte', [[1, 8], [2, 8], [4, 8]]],
      ['Bataillon', 'Gleiche Farbe', [[1, 2], [1, 5], [1, 9]]],
      ['Geplänkel', 'Fortlaufende Werte, Farben gemischt', [[3, 4], [2, 5], [5, 6]]],
      ['Masse', 'Alles andere', [[4, 3], [0, 7], [2, 10]]]
    ];
    $('#refBtn').innerHTML = NB.rang;
    $('#ref').innerHTML = '<h3>Formationen nach Stärke <button data-act="ref" aria-label="Schließen">Schließen</button></h3><ol>' +
      rows.map((r, i) => '<li><i>' + (i + 1) + '</i><span><b>' + r[0] + '</b><small>' + r[1] + '</small></span>' + ex(r[2]) + '</li>').join('') + '</ol>' +
      '<p>Gleiche Formation: <b>höhere Summe</b> gewinnt. Völliger Gleichstand: wer <b>zuerst fertig</b> war.<br>' +
      '<b>Nebel:</b> nur die Summe zählt. <b>Unterholz:</b> 4 Karten je Seite.<br>' +
      'Joker: König/Königin = jede Farbe 1–10 · Ritter = Wert 8 · Knappe = Wert 1–3.</p>';
  }
  function toggleRef(force) {
    const r = $('#ref'), on = force === undefined ? !r.classList.contains('show') : force;
    r.classList.toggle('show', on);
    $('#refBtn').classList.toggle('on', on);
    $('#refBtn').setAttribute('aria-expanded', on ? 'true' : 'false');
  }

  /* ---------- Tooltip ---------- */
  const TIP_SIZES = [['m', 'Normal'], ['l', 'Groß'], ['xl', 'Sehr groß']];
  function applyTipSize() { $('#tip').dataset.size = U.opts.tipSize || 'm'; }
  function tipFor(el) {
    const S = U.S; if (!S) return '';
    if (el.dataset.id && !el.classList.contains('deck')) {
      const id = el.dataset.id;
      if (el.dataset.face === 'B') return '';
      const c = NB.card(id);
      if (c.type === 'troop') return '<b>' + NB.COLORS[c.c].name + ' ' + c.v + '</b> · ' + NB.UNITS[c.v] + '<br><small>Farbe ' + NB.COLORS[c.c].name + ' (' + NB.COLORS[c.c].plain + ')</small>';
      let extra = '';
      if (el.dataset.f !== undefined && c.kind === 'morale') {
        const fl = S.flags[+el.dataset.f], side = fl.side[+el.dataset.p];
        if (side.length >= NB.req(fl)) { const r = NB.resolveWilds(side, NB.hasFog(fl))[id]; if (r) extra = '<br><i>zählt hier als ' + NB.COLORS[r.c].name + ' ' + r.v + '</i>'; }
      }
      return '<b>' + c.name + '</b> <small>· ' + NB.KIND_NAME[c.kind] + '</small><br>' + c.text + extra;
    }
    if (el.dataset.act === 'banner') {
      const f = +el.dataset.f, fl = S.flags[f];
      const env = fl.env.map(e => NB.cardName(e.id)).join(', ');
      const d = [ME, AI].map(p => NB.describe(fl, p));
      let st = fl.owner === ME ? 'Gehört der Allianz.' : fl.owner === AI ? 'Gehört dem Pakt.' : (S.current === ME && NB.canClaim(S, ME, f) ? '<b>Kann jetzt beansprucht werden – antippen!</b>' : 'Noch umkämpft.');
      return '<b>Fahne ' + (f + 1) + '</b>' + (env ? ' · ' + env : '') + '<br>Benötigt ' + NB.req(fl) + ' Karten je Seite' + (NB.hasFog(fl) ? ' – Nebel: nur die Summe zählt' : '') +
        '<br>Allianz: ' + d[0].label + '<br>Pakt: ' + d[1].label + '<br><small>' + st + '</small>';
    }
    if (el.id === 'tacCount' || el.id === 'deckX') { // Stapel und Zähler gehören zusammen und zeigen dasselbe
      const n = S.tacticsPlayed;
      return '<b>Taktikkarten</b> · noch ' + S.tacticDeck.length + ' im Stapel<div class="tacn"><span class="me"><b>' + n[ME] + '</b>Allianz</span><span class="ai"><b>' + n[AI] + '</b>Pakt</span></div>' +
        '<small>Erlaubt: höchstens eine mehr als der Gegner.' + (NB.canPlayTactic(S, ME) ? '' : '<br>Du musst warten, bis der Pakt eine spielt.') + '</small>';
    }
    if (el.classList.contains('deck')) {
      const k = el.dataset.kind;
      return k === 'troop' ? '<b>Truppenkarten</b> · noch ' + S.troopDeck.length + ' im Stapel' : '<b>Taktikstapel</b> · ' + S.tacticDeck.length + ' Karten';
    }
    return '';
  }
  let tipXY = null, tipKind = '';
  const kindOf = el => el.matches('.cw.disc') ? 'disc' : el.id;
  // Ein Tipp, der ein Info-Fenster oder die Formationen schließt, tut sonst nichts. Daneben gelten Handkarten, leuchtende
  // Stapel, Knöpfe und andere Info-Stellen sofort; auf dem Fenster selbst gilt nichts dahinter.
  let shut = '', shutKind = '', finger = null; // finger: echte Stelle, denn der Browser schiebt den Klick gern auf das nächste Ziel
  function noteTap(e) {
    finger = toStage(e);
    const tip = $('#tip').classList.contains('show'), ref = $('#ref').classList.contains('show');
    shut = tip && e.target.closest('#tip') ? 'all' : (tip || ref) && !e.target.closest('#ref') ? 'most' : '';
    shutKind = tip ? tipKind : '';
  }
  function eaten(e) {
    if (shut !== 'most') return shut === 'all';
    const i = e.target.closest('#tacCount, .cw.disc');
    return i ? kindOf(i) === shutKind : !e.target.closest('.cw.hand, .deck.can, button');
  }
  // Abgelegte Karten liegen laut Regel offen: ein Tipp auf eine Ablage zeigt alle, beide Seiten, größer
  function discTip() {
    const col = p => '<section><p>' + (p === ME ? 'Allianz' : 'Pakt') + '</p><div>' +
      (U.S.discards[p].map(id => '<div class="mini"><div class="card">' + NB.cardFace(id) + '</div></div>').join('') || '<small>Nichts abgelegt</small>') + '</div></section>';
    return '<b>Abgelegte Karten</b><div class="tac2">' + col(ME) + col(AI) + '</div>';
  }
  function showTip(el, x, y) {
    const heap = el.matches('.cw.disc'), h = heap ? discTip() : tipFor(el), tip = $('#tip'), r = el.getBoundingClientRect(); if (!h) return false;
    tipKind = kindOf(el);
    // Stapel, Zähler und Ablagen bleiben neben dem Fenster sichtbar
    tipXY = { x: heap ? r.right : el.matches('#tacCount, #deckX') ? $('#deckX').getBoundingClientRect().right : el.matches('#deckT') ? r.left : x, y }; tip.innerHTML = h;
    tip.classList.toggle('big', heap || el.matches('.banner, #tacCount, .deck')); tip.classList.add('show'); placeTip();
    return true;
  }
  function hideTip() { $('#tip').classList.remove('show'); }
  function placeTip() {
    const tip = $('#tip');
    const r = $('#stage').getBoundingClientRect();
    let x = (tipXY.x - r.left) / U.scale + 18, y = (tipXY.y - r.top) / U.scale + 18;
    const tw = tip.offsetWidth, th = tip.offsetHeight;
    if (x + tw > L.W - 8) x -= tw + 36;
    if (y + th > L.H - 8) y -= th + 36;
    x = Math.max(8, x); y = Math.max(8, y);
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  }
  /* ---------- Großansicht (langes Drücken auf eine Karte) ---------- */
  function showZoom(el) {
    const id = el.dataset.id;
    if (!id || el.dataset.face === 'B') return false;
    const c = NB.card(id);
    let info = tipFor(el);
    if (c.type === 'troop') {
      info = '<h3>' + NB.UNITS[c.v] + '</h3><p class="zsub">' + NB.COLORS[c.c].name + ' ' + c.v + ' · Truppenkarte</p>' +
        '<p>Wert <b>' + c.v + '</b>, Farbe <b>' + NB.COLORS[c.c].name + '</b> (' + NB.COLORS[c.c].plain + ') <span class="suit' + c.c + '">' + NB.symSVG(c.c).replace('class="sym"', 'class="sym in"') + '</span></p>' +
        '<p class="zsmall">Truppen bilden an den Fahnen Formationen. Zuerst zählt die Art der Formation, bei Gleichstand die Summe der Werte.</p>';
    } else {
      const where = c.kind === 'morale' ? 'Bleibt liegen: wird wie eine Truppe in eine Formation gelegt.' : c.kind === 'env' ? 'Bleibt liegen: wird an eine Fahne gelegt und verändert den Kampf dort.' : 'Sofort-Effekt: wirkt einmal und kommt danach auf den Ablagestapel.';
      const extra = info.includes('zählt hier als') ? '<p class="zres">' + info.slice(info.indexOf('<i>')) + '</p>' : '';
      info = '<h3>' + c.name + '</h3><p class="zsub">' + NB.KIND_NAME[c.kind] + '</p><p>' + c.text + '</p>' + extra +
        '<p class="zsmall">' + where + '</p>';
    }
    const z = $('#zoom');
    z.innerHTML = '<div class="zbox"><div class="zcard"><div class="card">' + NB.cardFace(id) + '</div></div>' +
      '<div class="zinfo">' + info + '<p class="zclose">Tippen schließt die Ansicht.</p></div></div>';
    z.classList.add('show'); hideTip(); SND.play('click');
    return true;
  }
  /* ---------- Karten mit dem Finger ziehen ---------- */
  // Handkarten lassen sich auf eine Fahnenspalte ziehen, Listtaktiken auf die Zielkarte. Mit gewähltem Portal oder
  // gewählter Bestechung lässt sich auch die leuchtende Karte auf dem Feld selbst verschieben.
  let drag = null;
  const toStage = e => { const r = $('#stage').getBoundingClientRect(); return { x: (e.clientX - r.left) / U.scale, y: (e.clientY - r.top) / U.scale }; };
  // Ziehen darf auch knapp über einer Handkarte beginnen: so hoch, wie ihre obere Leiste ist
  const GRAB = 62;
  function handAbove(e) {
    let best = null, d = Infinity;
    for (const el of document.querySelectorAll('.cw.hand')) {
      const r = el.querySelector('.face').getBoundingClientRect(), dx = Math.abs(e.clientX - (r.left + r.right) / 2);
      if (e.clientY < r.top - GRAB * U.scale || dx > r.width / 2 + 12 * U.scale || dx >= d) continue;
      best = el; d = dx;
    }
    return best;
  }
  function startDrag(el, e, p0, from) { // p0: wo der Finger aufgesetzt hat
    const S = U.S, id = el.dataset.id;
    if (!S || S.winner !== null || (S.phase !== 'play' && S.phase !== 'scout-return') || S.current !== ME || U.busy) return false;
    if (el.classList.contains('hand')) {
      if (S.phase === 'play' && !legalMine().some(a => a.id === id)) { flashHint(id); return false; }
      U.sel = { id, src: null };
    } else {
      const a = selActs().find(x => x.src && x.src.id === id);
      if (!a) return false;
      if (a.t === 'deserter') {
        openBan(a.src.f, id, from); banDown(e);
        const q = from || { x: ban.x0, y: ban.y0 };
        Object.assign(ban.grab, { card: true, moved: true, dx: q.x - p0.x, dy: q.y - p0.y }); banMove(e); return true; // hängt dort am Finger, wo sie gegriffen wurde
      }
      U.sel.src = { f: a.src.f, id };
    }
    SND.play('click'); render();
    drag = { el, id, pid: e.pointerId, from: U.pos.get(id), hand: el.classList.contains('hand'), aim: !U.sel.src && selActs().some(a => a.src), back: S.phase === 'scout-return', over: null };
    $('#stage').classList.toggle('giving', drag.back); // die Karte schwebt über dem Stapel
    drag.lim = drag.hand ? Math.min(L.HAND.y, p0.y - 40) : L.HAND.y; // erst ein Stück über dem Startpunkt wird abgelegt
    el.classList.add('drag'); el.style.zIndex = 900;
    moveDrag(e);
    return true;
  }
  // Ziel unter dem Finger: eine Spalte, eine Karte oder (Kundschafter) das ganze Feld
  function dropTarget(e) {
    const p = toStage(e), acts = selActs(), f = Math.floor((p.x - L.COL0) / L.COLW);
    if (drag.back) {
      const t = NB.isTroop(drag.id), d = t ? DECK_T : DECK_X, w = L.CW * L.DS, h = L.CH * L.DS, m = 36;
      const on = (x, y) => x > d.x - m && x < d.x + w + m && y > d.y - m && y < d.y + h + m;
      return on(p.x, p.y) || on(drag.x + L.CW * drag.s / 2, drag.y + L.CH * drag.s / 2) ? { deck: $(t ? '#deckT' : '#deckX') } : null;
    }
    const out = gateAct(acts);
    if (out && (onGate(p) || onGate({ x: drag.x + L.CW * drag.s / 2, y: drag.y + L.BH / 2 }))) return { a: out, gate: true };
    if (p.y < 0 || p.y > drag.lim || p.x > L.COL0 + 9 * L.COLW) return null;
    const free = acts.find(a => a.t === 'scout');
    if (free) return { a: free };
    if (!drag.hand && p.y < L.WALL[0] && acts.some(a => a.t === 'traitor')) return null; // zurück auf die Seite des Pakts geschoben: nichts passiert
    const col = acts.find(a => ((a.t === 'troop' || a.t === 'morale' || a.t === 'env') && a.f === f) || (U.sel.src && a.dst === f));
    if (col) return { a: col, f };
    if (U.sel.src) return null;
    const hit = document.elementsFromPoint(e.clientX, e.clientY).map(x => x.closest('.cw.board.target')).find(x => x && x !== drag.el);
    const a = hit && acts.find(x => x.src && x.src.id === hit.dataset.id);
    return a ? { a, card: hit } : null;
  }
  function moveDrag(e) {
    // Karte schwebt über dem Finger, damit Zahl und Farbe sichtbar bleiben; beim Zielen auf eine Karte klein und ganz darüber
    const p = toStage(e), D = drag, s = D.s = D.aim ? 0.85 : D.back ? L.DS : L.BS;
    D.x = p.x - L.CW * s / 2; D.y = p.y - (D.aim ? L.CH * s + 34 : D.hand ? 150 : 100);
    D.el.style.translate = (D.x - D.from.x) + 'px ' + (D.y - D.from.y) + 'px';
    D.el.firstChild.style.transform = 'scale(' + s + ')';
    const t = dropTarget(e), key = t && (t.gate ? $('#gate') : t.deck ? t.deck : t.f !== undefined ? document.querySelector('.colhit[data-f="' + t.f + '"]') : t.card);
    if (key !== D.over) {
      document.querySelectorAll('.colhit.over, .cw.over, #gate.over, .deck.over').forEach(x => x.classList.remove('over'));
      if (t && t.card) document.querySelectorAll('.cw.board.target[data-f="' + key.dataset.f + '"][data-p="' + key.dataset.p + '"]').forEach(x => x.classList.add('over')); // die ganze Reihe leuchtet
      else if (key) key.classList.add('over');
      D.over = key;
    }
  }
  function endDrag(e, cancelled) {
    const D = drag, t = cancelled ? null : dropTarget(e), p = toStage(e); drag = null;
    document.querySelectorAll('.colhit.over, .cw.over, #gate.over, .deck.over').forEach(x => x.classList.remove('over'));
    D.el.classList.remove('drag'); D.el.style.translate = ''; $('#stage').classList.remove('giving');
    U.pos.set(D.id, { x: D.x, y: D.y, s: D.s, r: 0 }); // von hier fliegt sie an ihren Platz oder zurück
    if (t && t.card) { render(); touchStack(t.a.src.f, +t.card.dataset.p); return; }
    if (t && t.gate) return throwIn(t.a);
    if (t && t.deck) return giveBack();
    if (t) return doHuman(t.a);
    if (!D.hand) return unpick();
    // Neben die Zielkarte oder den Stapel gelegt: bleibt gewählt, das Ziel lässt sich antippen
    const aim = D.back || selActs().some(a => a.src);
    if (cancelled || !aim || p.y > D.lim) U.sel = null;
    render();
  }

  /* ---------- Stapel antippen: alle Karten der Reihe groß auffächern ---------- */
  // Mit einer Listtaktik wählt Antippen die Karte, Ziehen nimmt sie gleich mit, daneben tippen schließt den Fächer.
  // Sonst dient er nur zum Nachsehen (look): jeder Tipp schließt ihn, auf Handkarten und leuchtenden Stapeln gilt er gleich.
  const FAN = 1.42; // Vergrößerung gegenüber dem Feld
  let fan = null;
  // Stapel antippen: mehrere Karten werden aufgefächert, eine einzelne ist sofort gewählt
  function touchStack(f, p) {
    if (!U.sel || U.sel.src) return false;
    const side = U.S.flags[f].side[p], ok = selActs().filter(a => a.src && side.some(e => e.id === a.src.id));
    if (!ok.length) return false;
    if (side.length > 1) openFan(f, p, side.map(e => e.id), new Set(ok.map(a => a.src.id)));
    else pickCard(f, side[0].id);
    return true;
  }
  // Nachsehen geht nur im eigenen Zug, dann kann der Pakt nichts daran ändern, und nach der Schlacht
  function lookStack(f, p) {
    const S = U.S, ids = S.flags[f].side[p].map(e => e.id);
    if ((S.winner === null && S.current !== ME) || U.busy || U.ending || !ids.length) return;
    openFan(f, p, ids, new Set(ids), true);
  }
  function pickCard(f, id, from) {
    if (NB.card(U.sel.id).t === 'deserter') return openBan(f, id, from);
    U.sel.src = { f, id }; SND.play('click'); render();
  }
  function openFan(f, p, ids, ok, look) {
    const lay = document.createElement('div'), w = L.BW * FAN, gap = 22, total = ids.length * (w + gap) - gap;
    const mid = Math.max(L.COL0 + 12 + total / 2, Math.min(L.COL0 + 9 * L.COLW - 12 - total / 2, L.colC(f))), y = p === ME ? 596 : 184;
    lay.id = 'fan'; if (look) lay.className = 'look';
    const cards = ids.map((id, i) => {
      const q = U.pos.get(id);
      return { id, ok: ok.has(id), x0: q.x + L.BW / 2, y0: q.y + L.BH / 2, x: mid - total / 2 + w / 2 + i * (w + gap), y };
    });
    lay.innerHTML = '<div class="bshade"></div>' + cards.map(c => '<div class="bcard' + (p === ME ? ' own' : '') + (c.ok ? '' : ' no') + '" style="left:' + (c.x0 - L.BW / 2) + 'px;top:' + (c.y0 - L.BH / 2) + 'px;width:' + L.BW + 'px;height:' + L.BH + 'px;z-index:' + Math.round(100 + c.y0 / 10) + '"><div class="card" style="transform:scale(' + L.BS + ')">' + NB.cardFace(c.id) + '</div></div>').join('');
    $('#stage').insertBefore(lay, $('#tip'));
    lay.querySelectorAll('.bcard').forEach((el, i) => { cards[i].el = el; boardEl(cards[i].id).style.visibility = 'hidden'; });
    fan = { f, lay, cards, look, grab: null }; SND.play('click');
    void lay.offsetWidth; lay.classList.add('show');
    for (const c of cards) c.el.style.transform = 'translate(' + (c.x - c.x0) + 'px,' + (c.y - c.y0) + 'px) scale(' + FAN + ')';
  }
  const fanCard = p => fan.cards.find(c => Math.abs(p.x - c.x) < L.BW * FAN / 2 + 10 && Math.abs(p.y - c.y) < L.BH * FAN / 2 + 10);
  // skip: diese Karte übernimmt schon die Bann-Ansicht oder der Finger; now: ohne Rückflug
  function closeFan(skip, now) {
    const D = fan; fan = null;
    D.lay.classList.remove('show'); D.lay.classList.add('out');
    if (now) D.lay.classList.add('spent');
    for (const c of D.cards) { if (now || c.id === skip) c.el.style.display = 'none'; else c.el.style.transform = 'none'; }
    const back = () => { for (const c of D.cards) { const el = boardEl(c.id); if (el && !(ban && ban.id === c.id) && !(fan && fan.cards.some(k => k.id === c.id))) el.style.visibility = ''; } };
    if (now) back(); else setTimeout(() => { back(); D.lay.remove(); }, 230);
  }
  const below = e => document.elementsFromPoint(e.clientX, e.clientY).map(x => x.closest('.cw.hand, .deck.can')).find(x => x);
  function fanDown(e) {
    if (fan.grab) return;
    const p = toStage(e), card = fanCard(p);
    fan.grab = { pid: e.pointerId, p, card, under: fan.look && !card ? below(e) : null };
  }
  function fanMove(e) {
    const g = fan.grab, hand = g && g.under && g.under.matches('.cw.hand') && g.under;
    if (!g || e.pointerId !== g.pid || !(fan.look ? hand : g.card && g.card.ok)) return;
    const p = toStage(e); if (Math.hypot(p.x - g.p.x, p.y - g.p.y) <= 20) return;
    closeFan(null, true); if (hand) startDrag(hand, e, g.p); else startDrag(boardEl(g.card.id), e, g.p, g.card);
  }
  function fanUp(e, cancelled) {
    const g = fan.grab; if (!g || e.pointerId !== g.pid) return;
    fan.grab = null; if (cancelled) return;
    const c = g.card, f = fan.f;
    if (fan.look) {
      closeFan();
      if (g.under && below(e) === g.under) onClick({ target: g.under, clientX: e.clientX, clientY: e.clientY }); else SND.play('click');
      return;
    }
    if (!c) { closeFan(); return SND.play('click'); }
    if (!c.ok || fanCard(toStage(e)) !== c) return;
    closeFan(NB.card(U.sel.id).t === 'deserter' ? c.id : null); pickCard(f, c.id, c);
  }

  /* ---------- Symbol rechts: Portal (Karte abwerfen) und Kundschafter (aussenden) ---------- */
  // Es steht über den Stapeln, die beim Ausspielen nicht gebraucht werden: antippen oder die Karte darauf ziehen.
  const GATE = { x: 1773, y: 370, r: 96 };
  const onGate = p => Math.hypot(p.x - GATE.x, p.y - GATE.y) < GATE.r;
  const GATES = { redeploy: ['redeploy', 'Abwerfen'], scout: ['glas', 'Aussenden'] };
  // Lichtkranz hinter dem Symbol, achtfach gleich: beim Bannsiegel ein Bannstern mit Runen, beim Portal ein Strudel
  const KRANZ = (() => {
    const acht = s => [0, 1, 2, 3, 4, 5, 6, 7].map(i => '<g transform="rotate(' + i * 45 + ')">' + s + '</g>').join(''), svg = s => '<svg class="kranz" viewBox="-100 -100 200 200" aria-hidden="true">' + s + '</svg>';
    return {
      deserter: svg(acht('<path class="str" d="M-13-64L0-99 13-64z"/><path class="lin" d="M0-70L49.500-49.500"/><path class="lin" d="M0-70L70 0"/><path class="run" d="M0-88l3.500 6-3.500 6-3.500-6z M24-66l5 2-2 5"/>')),
      redeploy: svg(acht('<path class="str" d="M0-58C14-70 34-82 60-79 42-76 30-66 22-54z"/><path class="lin" d="M4-34C22-42 44-44 66-30"/><path class="run" d="M31-85l3.500 4-3.500 4-3.500-4z"/>'))
    };
  })();
  // Beim Portal erst, wenn die Feldkarte gewählt ist
  const gateAct = acts => acts.find(a => a.t === 'scout' || (a.dst === -1 && U.sel && U.sel.src));
  function showGate(kind) {
    let g = $('#gate');
    $('#stage').classList.toggle('gating', !!kind);
    if (g && g.dataset.kind === kind) return;
    if (g) g.remove();
    if (!kind) return;
    g = document.createElement('div'); g.id = 'gate'; g.className = 'k-guile t-' + kind; g.dataset.act = 'btn-gate'; g.dataset.kind = kind;
    g.setAttribute('role', 'button'); g.setAttribute('aria-label', GATES[kind][1]);
    g.style.left = GATE.x + 'px'; g.style.top = GATE.y + 'px';
    g.innerHTML = (KRANZ[kind] || '') + NB.tacticIcon(GATES[kind][0]) + '<b>' + GATES[kind][1] + '</b>';
    $('#stage').insertBefore(g, $('#tip'));
  }
  // Karte fliegt ins Symbol und verschwindet darin, danach gilt der Zug
  function throwIn(a) {
    const id = a.src ? a.src.id : a.id, q = U.pos.get(id), w = L.CW * q.s, h = L.CH * q.s, c = document.createElement('div');
    c.className = 'bcard own thrown'; c.style.cssText = 'left:' + q.x + 'px;top:' + q.y + 'px;width:' + w + 'px;height:' + h + 'px';
    const el = document.querySelector('#cards .cw[data-id="' + id + '"]');
    c.innerHTML = '<div class="card" style="transform:scale(' + q.s + ')">' + NB.cardFace(id) + '</div>';
    $('#stage').insertBefore(c, $('#tip')); el.style.visibility = 'hidden'; $('#gate').classList.add('over');
    U.busy = true; SND.play(a.src ? 'steal' : 'tactic');
    void c.offsetWidth; c.classList.add('gone');
    c.style.transform = 'translate(' + (GATE.x - q.x - w / 2) + 'px,' + (GATE.y - q.y - h / 2) + 'px) rotate(50deg) scale(.12)';
    setTimeout(() => { U.busy = false; el.style.visibility = ''; c.remove(); doHuman(a, GATE); }, 380);
  }

  /* ---------- Bannspruch: erst hervorheben, dann bestätigen ---------- */
  // Die gewählte Karte hebt sich vor dem abgedunkelten Feld ab. Verbannt wird sie erst, wenn sie auf das Bannsiegel gezogen
  // oder das Siegel angetippt wird; alles andere legt sie an ihren Platz zurück, der Bannspruch bleibt gewählt.
  const SEAL = { x: 926, y: 600, r: 150 };
  let ban = null;
  const boardEl = id => document.querySelector('#cards .cw[data-id="' + id + '"]');
  function openBan(f, id, from) {
    U.sel.src = { f, id }; SND.play('tactic'); render();
    const q = U.pos.get(id), lay = document.createElement('div'); lay.id = 'ban';
    lay.innerHTML = '<div class="bshade"></div><div class="bseal k-guile t-deserter" style="left:' + SEAL.x + 'px;top:' + SEAL.y + 'px">' + KRANZ.deserter + NB.tacticIcon('deserter') + '<b>Verbannen</b></div>' +
      '<div class="bcard" style="left:' + q.x + 'px;top:' + q.y + 'px;width:' + L.BW + 'px;height:' + L.BH + 'px"><div class="card" style="transform:scale(' + L.BS + ')">' + NB.cardFace(id) + '</div></div>';
    $('#stage').insertBefore(lay, $('#tip'));
    boardEl(id).style.visibility = 'hidden';
    const x0 = q.x + L.BW / 2, y0 = q.y + L.BH / 2;
    ban = { id, lay, card: lay.querySelector('.bcard'), seal: lay.querySelector('.bseal'), x0, y0, hx: x0, hy: Math.max(y0, L.BH * 0.65 + 10), grab: null, over: false, done: false };
    if (from) { ban.card.classList.add('drag'); banPlace(from.x, from.y, 'scale(' + FAN + ')'); }
    void lay.offsetWidth; ban.card.classList.remove('drag'); lay.classList.add('show'); banPlace(ban.hx, ban.hy);
  }
  function banPlace(x, y, tf) { ban.x = x; ban.y = y; ban.card.style.transform = 'translate(' + (x - ban.x0) + 'px,' + (y - ban.y0) + 'px) ' + (tf || 'scale(1.3)'); }
  const onSeal = p => Math.hypot(p.x - SEAL.x, p.y - SEAL.y) < SEAL.r;
  function banDown(e) {
    if (ban.done || ban.grab) return;
    const p = toStage(e);
    ban.grab = { pid: e.pointerId, p, card: Math.abs(p.x - ban.x) < L.BW * 0.65 && Math.abs(p.y - ban.y) < L.BH * 0.65, seal: onSeal(p), moved: false, dx: ban.x - p.x, dy: ban.y - p.y };
  }
  function banMove(e) {
    const g = ban.grab; if (!g || ban.done || e.pointerId !== g.pid) return;
    const p = toStage(e);
    if (!g.moved && Math.hypot(p.x - g.p.x, p.y - g.p.y) <= 20) return;
    g.moved = true; if (!g.card) return;
    ban.card.classList.add('drag'); banPlace(p.x + g.dx, p.y + g.dy);
    ban.over = onSeal(p) || onSeal(ban); ban.seal.classList.toggle('over', ban.over);
  }
  function banUp(e, cancelled) {
    const g = ban.grab; if (!g || ban.done || e.pointerId !== g.pid) return;
    ban.grab = null;
    if (cancelled) { ban.over = false; ban.seal.classList.remove('over'); ban.card.classList.remove('drag'); banPlace(ban.hx, ban.hy); return; }
    closeBan(g.card && g.moved ? ban.over : g.seal && onSeal(toStage(e)));
  }
  function closeBan(yes) {
    const D = ban, a = yes && selActs().find(x => x.t === 'deserter'); D.done = true;
    D.card.classList.remove('drag');
    if (a) { D.seal.classList.add('over'); D.card.classList.add('gone'); banPlace(SEAL.x, SEAL.y, 'rotate(50deg) scale(.12)'); }
    else { D.lay.classList.remove('show'); banPlace(D.x0, D.y0, 'scale(1)'); SND.play('click'); }
    setTimeout(() => {
      ban = null;
      const el = boardEl(D.id); if (el) el.style.visibility = '';
      if (a) { D.lay.classList.remove('show'); D.lay.classList.add('out'); setTimeout(() => D.lay.remove(), 260); return doHuman(a, SEAL); }
      D.lay.remove(); unpick();
    }, a ? 380 : 230);
  }
  // Gewählte Feldkarte zurücklegen; die Taktikkarte bleibt gewählt
  function unpick() { if (U.sel) U.sel.src = null; render(); }

  /* ---------- Langes Drücken: Karte groß zeigen, sonst Hinweis ---------- */
  function initTouch(st) {
    // Nichts darf die Bühne verschieben, auch nicht das Antippen halb verdeckter Karten
    for (const el of [st, $('#view'), document.scrollingElement]) el.addEventListener('scroll', () => { el.scrollTop = 0; el.scrollLeft = 0; });
    addEventListener('orientationchange', () => setTimeout(fit, 250));
    const HOLD = 420; let timer = 0, x0 = 0, y0 = 0, held = false;
    const stop = () => clearTimeout(timer);
    let grab = null;
    st.addEventListener('pointerdown', e => {
      if (drag) return;
      grab = null; hideTip(); stop(); held = false; x0 = e.clientX; y0 = e.clientY;
      if (e.target.closest('#ov, #zoom, #ref, #tip')) return;
      if (ban || fan) {
        held = true; if (ban) banDown(e); else fanDown(e);
        // Halten zeigt auch hier die Karte mit ihrem Text; danach liegt alles wie zuvor
        const v = ban || fan, g = v.grab, el = !g ? null : g.card ? boardEl(ban ? ban.id : g.card.id) : g.under && g.under.matches('.cw.hand') ? g.under : null;
        if (el) timer = setTimeout(() => { if ((ban || fan) === v && v.grab === g && !v.done) { v.grab = null; showZoom(el); } }, HOLD);
        return;
      }
      const el = e.target.closest('.cw, .banner, .deck, #tacCount');
      const g = el && el.matches('.cw.hand, .cw.board.target, .cw.board.picked') ? el : e.target.closest('button, .banner, .deck') ? null : handAbove(e);
      if (g) grab = { el: g, pid: e.pointerId, p: toStage(e) };
      if (!el) return;
      timer = setTimeout(() => {
        held = true;
        if (el.classList.contains('cw') && showZoom(el)) return;
        if (!showTip(el, x0, y0)) held = false;
      }, HOLD);
    });
    st.addEventListener('pointermove', e => {
      if (ban || fan) { if (Math.hypot(e.clientX - x0, e.clientY - y0) > 10) stop(); return ban ? banMove(e) : fanMove(e); }
      if (drag) { if (e.pointerId === drag.pid) moveDrag(e); return; }
      if (Math.hypot(e.clientX - x0, e.clientY - y0) <= 10) return;
      stop();
      if (grab && !held && e.pointerId === grab.pid) { const g = grab; grab = null; held = true; startDrag(g.el, e, g.p); }
    });
    for (const n of ['pointerup', 'pointercancel']) st.addEventListener(n, e => {
      stop();
      document.querySelectorAll('.spent').forEach(x => x.remove());
      if (ban) return banUp(e, n === 'pointercancel');
      if (fan) return fanUp(e, n === 'pointercancel');
      if (drag && e.pointerId === drag.pid) endDrag(e, n === 'pointercancel');
      if (!drag) grab = null;
    });
    // der Klick, der auf ein langes Drücken folgt, soll nichts auslösen
    st.addEventListener('click', e => { if (held || eaten(e)) { held = false; e.stopPropagation(); e.preventDefault(); } }, true);
    st.addEventListener('contextmenu', e => e.preventDefault());
  }
  const hideZoom = () => $('#zoom').classList.remove('show');

  /* ---------- Eingaben ---------- */
  function onClick(e) {
    SND.init();
    const t = e.target.closest('[data-act]'), tk = e.target.closest('#tacCount, .cw.disc');
    if (tk) { showTip(tk, e.clientX, e.clientY); return; }
    if (e.target.id === 'ov') { // neben die Tafel getippt: schließen, außer bei Titel, Aufstellung und Rückfrage
      const c = $('#ov [data-act="ov-back"], #ov [data-act="ov-close"]');
      return c ? menuAct(c.dataset.act, c) : undefined;
    }
    if (!t || t.dataset.act === 'col' || (t.dataset.act === 'banner' && !t.classList.contains('claimable'))) { // Kundschafter: überall im freien Feld
      const a = selActs().find(x => x.t === 'scout'), p = finger || toStage(e);
      if (a && !e.target.closest('#ref') && p.x > L.COL0 && p.x < L.COL0 + 9 * L.COLW && p.y < L.HAND.y) return doHuman(a);
    }
    if (!t) { if (U.sel && !e.target.closest('#ov, #ref')) { U.sel = null; render(); } return; }
    const act = t.dataset.act, S = U.S;
    if (act.startsWith('ov-') || act === 'rules' || act === 'options' || act === 'menu' || act === 'sound' || act === 'ref') return menuAct(act, t);
    if (!S) return;
    if (S.winner !== null) { // nach der Schlacht bleibt nur das Ansehen
      if (act === 'btn-over') showEnd(); else if (act === 'bcard') lookStack(+t.dataset.f, +t.dataset.p);
      return;
    }
    const myTurn = S.current === ME && !U.busy;
    if (act === 'hand') {
      if (!myTurn) return;
      const id = t.dataset.id;
      if (S.phase === 'scout-return' && S.hands[ME].includes(id)) { U.sel = U.sel && U.sel.id === id ? null : { id, src: null }; SND.play('click'); render(); return; }
      if (S.phase !== 'play') return;
      if (U.sel && U.sel.id === id) { U.sel = null; render(); return; }
      const acts = NB.legal(S, ME).filter(a => a.id === id);
      if (!acts.length) { flashHint(id); return; }
      U.sel = { id, src: null }; SND.play('click'); render(); return;
    }
    if (act === 'deck') { if (myTurn && t.classList.contains('can')) { if (S.phase === 'scout-return') giveBack(); else myDraw(t.dataset.kind); } return; }
    if (act === 'btn-pass') { if (myTurn) doHuman({ t: 'pass' }); return; }
    if (act === 'btn-end') { if (myTurn && S.phase === 'draw' && !NB.canDraw(S, ME)) endMyTurn(); return; }
    const acts = selActs();
    if (act === 'btn-gate') { const a = gateAct(acts); if (a) throwIn(a); return; }
    if (act === 'col') {
      const f = +t.dataset.f;
      const a = acts.find(x => ((x.t === 'troop' || x.t === 'morale' || x.t === 'env') && x.f === f) || ((x.t === 'traitor' || x.t === 'redeploy') && U.sel.src && x.dst === f));
      if (a) doHuman(a); else if (touchStack(f, ME)) return; else if (U.sel && U.sel.src && U.sel.src.f === f) unpick(); else if (U.sel) { U.sel = null; render(); }
      return;
    }
    if (act === 'banner') {
      const f = +t.dataset.f;
      const a = acts.find(x => x.t === 'env' && x.f === f);
      if (a) return doHuman(a);
      if (U.sel) { const b = acts.find(x => ((x.t === 'troop' || x.t === 'morale') && x.f === f) || ((x.t === 'traitor' || x.t === 'redeploy') && U.sel.src && x.dst === f)); if (b) return doHuman(b); }
      if (myTurn && NB.claimable(S, ME).includes(f)) { NB.claim(S, ME, f); claimFx(f, ME); save(); render(); if (S.winner !== null) endGame(); }
      return;
    }
    if (act === 'bcard') {
      const id = t.dataset.id;
      if (touchStack(+t.dataset.f, +t.dataset.p)) return;
      const a = acts.find(x => x.src && x.src.id === id);
      if (!a) {
        // Eigener Stapel: eine gewählte Karte wird dort angelegt, wenn das geht; sonst zeigt er wie der des Pakts seine Karten groß
        const f = +t.dataset.f, p = +t.dataset.p;
        if (p === ME && U.sel) {
          const b = acts.find(x => ((x.t === 'troop' || x.t === 'morale' || x.t === 'env') && x.f === f) || ((x.t === 'traitor' || x.t === 'redeploy') && U.sel.src && x.dst === f));
          if (b) return doHuman(b);
          if (U.sel.src && U.sel.src.f === f) return unpick();
        }
        return lookStack(f, p);
      }
      unpick(); // noch einmal auf die gewählte Karte getippt
    }
  }
  // Der Hinweis oben im Feld erscheint erst, wenn der Spieler ein paar Sekunden nichts getan hat
  const IDLE = 4000;
  let idleTimer = 0, hintTimer = 0;
  function armIdle() {
    clearTimeout(idleTimer); $('#status').classList.remove('show');
    idleTimer = setTimeout(() => {
      const S = U.S;
      if (!S || S.winner !== null || S.current !== ME || U.busy) return;
      if (drag || ban || fan || $('#hint').textContent || $('#ov').classList.contains('show') || $('#zoom').classList.contains('show') || $('#ref').classList.contains('show')) return armIdle();
      $('#status').classList.add('show');
    }, IDLE);
  }
  function flashHint(id) {
    const S = U.S, c = NB.card(id);
    let msg = 'Diese Karte kannst du gerade nicht spielen.';
    if (c.type === 'tactic' && !NB.canPlayTactic(S, ME)) msg = 'Du hast schon eine Taktikkarte mehr gespielt als der Pakt – warte, bis er nachzieht.';
    else if (c.wild === 'leader' && S.leaderPlayed[ME]) msg = 'Du hast bereits König oder Königin ausgespielt – die zweite dieser Karten bleibt unspielbar.';
    else if (c.type === 'troop') msg = 'Alle deine Plätze an offenen Fahnen sind belegt.';
    const h = $('#hint'); h.textContent = msg; h.classList.remove('flash'); void h.offsetWidth; h.classList.add('flash');
    clearTimeout(hintTimer); hintTimer = setTimeout(() => { h.textContent = ''; }, 4500);
  }

  function menuAct(act, t) {
    switch (act) {
      case 'menu': if (U.S && U.S.winner === null) phoneMenu(); else titleScreen(); break;
      case 'ov-log': logScreen(); break;
      case 'ov-close': closeOverlay(); break;
      case 'rules': U.back = $('#ov').classList.contains('show') && $('#ov .title') ? 'title' : null; rulesScreen(); break;
      case 'options': U.back = $('#ov').classList.contains('show') && $('#ov .title') ? 'title' : null; optionsScreen(); break;
      case 'ref': toggleRef(); break;
      case 'sound': U.opts.sound = !U.opts.sound; SND.on = U.opts.sound; save(); $('#sndBtn').classList.toggle('off', !U.opts.sound); if (t.classList.contains('snd')) t.textContent = 'Klang: ' + (U.opts.sound ? 'an' : 'aus'); break;
      case 'ov-back': if (U.back === 'title' || !U.S) titleScreen(); else closeOverlay(); U.back = null; break;
      case 'ov-resume': closeOverlay(); render(); if (U.S.current === AI) aiTurn(); else startMyTurn(); break;
      case 'ov-new': newGame(); break;
      case 'ov-next': newGame(); break;
      case 'ov-title': titleScreen(); break;
      case 'ov-go': U.S = null; startGame(U.pendingStarter); break;
      case 'ov-reset': resetScreen(); break;
      case 'ov-reset-yes': U.match = { me: 0, ai: 0, games: 0, lastWinner: null }; save(); titleScreen(); break;
      case 'ov-tip':
        U.opts.tipSize = t.dataset.t; applyTipSize(); save();
        t.parentNode.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === t));
        break;
      case 'ov-level':
        U.opts.level = t.dataset.l; save();
        t.parentNode.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === t));
        if (U.S) render(); break;
    }
  }

  function onChange(e) {
    const k = e.target.dataset.opt; if (!k) return;
    U.opts[k] = e.target.checked;
    if (k === 'sound') { SND.on = U.opts.sound; $('#sndBtn').classList.toggle('off', !U.opts.sound); }
    save(); if (U.S) render();
  }

  /* ---------- Start ---------- */
  function boot(data) {
    const d = (data && data.S !== undefined) ? data : loadSaved();
    if (d) {
      if (d.opts) Object.assign(U.opts, d.opts);
      if (d.match) Object.assign(U.match, d.match);
      if (d.S && d.S.v === 1 && d.S.origin) U.S = d.S;
    }
    SND.on = U.opts.sound;
    applyTipSize();
    buildRef();
    FX.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    FX.init($('#back'), $('#front'));
    buildStatic(); fit();
    addEventListener('resize', fit);
    const st = $('#stage');
    st.addEventListener('click', onClick);
    // Formationen-Tafel schließt sich bei jedem Klick außerhalb, auch neben dem Spielfeld
    document.addEventListener('pointerdown', e => { noteTap(e); if ($('#ref').classList.contains('show') && !e.target.closest('#ref, #refBtn')) toggleRef(false); }, true);
    st.addEventListener('change', onChange);
    initTouch(st);
    document.addEventListener('pointerdown', armIdle, true);
    $('#zoom').addEventListener('click', e => { e.stopPropagation(); hideZoom(); });
    addEventListener('keydown', e => {
      if (e.key === 'Escape' && $('#zoom').classList.contains('show')) { hideZoom(); return; }
      if (fan) { if (e.key === 'Escape') closeFan(); return; }
      if (ban) { if (e.key === 'Escape' && !ban.done) closeBan(false); return; }
      if (e.key === 'Escape' && $('#ref').classList.contains('show')) { toggleRef(false); return; }
      if (e.key === 'Escape') { if ($('#ov').classList.contains('show') && U.S && !$('#ov .title') && !$('#ov .end')) { closeOverlay(); } else if (U.sel) { U.sel = null; render(); } }
    });
    $('#sndBtn').classList.toggle('off', !U.opts.sound);
    if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(snapshot);
    if (U.S) {
      render();
      if (data && data.S && U.S.winner === null) { if (U.S.current === AI) aiTurn(); else startMyTurn(); return; }
    }
    titleScreen();
  }
  const H = window.claude && window.claude.hot;
  const go = () => (H && H.ready) ? H.ready(boot) : boot((H && H.data) || null);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
