/* Neun Banner – Effekte: Nebel, Unterholz, Partikel und Klang */
(function (root) {
  'use strict';
  const NB = root.NB;

  /* ---------- Layout: Handy quer, 1852×856 Einheiten = 2 je Bildpunkt eines iPhone 13 Pro Max ---------- */
  // Karten sind immer ganz gezeichnet: eigene verschwinden unten unter der Hand, die des Pakts hinter der Mauer.
  // Abstand und Lage der Karten sind immer gleich, auch im Unterholz (vier Karten); dafür sitzt die Mauer etwas unter der Mitte.
  const BS = 1.65; // Kartengröße auf dem Spielbrett
  const L = NB.L = {
    W: 1852, H: 856, DX: 0, KAM: 54, COL0: 204, COLW: 166, BS, FLAGY: 386, MY0: 443, OPP0: 160, STEP: 52,
    WALL: [330, 440], LAB: [331, 410], FLAG: [36, 361], HIT: [443, 317], ENV: [40, 358, 0.42, 14],
    HAND: { x: 951, y: 760, s: 2, sp: 206, w: 1290 }, OPPHAND: { x: 1729, y: 36, s: 0.92, step: 20.5, h: 246 },
    DECK_T: { x: 1716, y: 305 }, DECK_X: { x: 74, y: 305 }, DS: 1.2, // Stapel neben dem Feld auf Höhe der Mauer: Taktik links, Truppen rechts beim Daumen
    DISC: { x: 79, me: 562, ai: 38, s: 1.1, step: 35, h: [256, 194] }, // offene Ablagen links auf den Bannern, über und unter dem Taktikstapel
    CW: 96, CH: 134, BW: 96 * BS, BH: 134 * BS,
    colX: f => L.COL0 + f * L.COLW + (L.COLW - L.CW * L.BS) / 2,
    colC: f => L.COL0 + f * L.COLW + L.COLW / 2,
    mySlotY: i => L.MY0 + L.STEP * i,
    oppSlotY: i => L.OPP0 - L.STEP * i
  };

  const FX = NB.FX = {};
  let bctx, fctx, bcv, fcv, scale = 1;
  const parts = [], rings = [];
  const fog = [], mud = [];
  let fogSprite, smokeSprite;
  const rnd = (a, b) => a + Math.random() * (b - a);

  function sprite(color, size) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gr.addColorStop(0, color + '1)'); gr.addColorStop(0.45, color + '0.55)'); gr.addColorStop(1, color + '0)');
    g.fillStyle = gr; g.fillRect(0, 0, size, size);
    return c;
  }

  // Nebel: langsam treibende Wolken über dem ganzen Kartenstapel beider Seiten, über den Kopfzeilen etwas dünner,
  // damit die Werte lesbar bleiben. Je Fahne eine eigene kleine Leinwand in der Kartenebene: unter der Hand.
  const FK = L.BS / 1.15, FOG_W = Math.round(150 * FK), FOG_Y0 = 0, FOG_H = L.H;
  const GY0 = L.oppSlotY(3) - 8, GY1 = L.mySlotY(3) + L.BH + 2; // Waldboden im Unterholz
  let clouds = [];
  FX.init = function (back, front) {
    bcv = back; fcv = front; bctx = back.getContext('2d'); fctx = front.getContext('2d');
    fogSprite = sprite('rgba(226,232,236,', 256);
    clouds = Array.from({ length: 5 }, cloudSprite);
    smokeSprite = sprite('rgba(120,116,110,', 128);
    for (let f = 0; f < 9; f++) {
      fog.push({ a: 0, target: 0, n: [1, 1], puffs: [0, 1].map(() => Array.from({ length: 12 }, (_, k) => ({ x: (k % 2 ? 1 : -1) * rnd(16, 32), s: rnd(0.9, 1.15), sp: rnd(0.09, 0.17), ph: rnd(0, 6.28), c: k % 5 }))) });
      mud.push({ a: 0, target: 0, n: [0, 0], blots: Array.from({ length: 26 }, () => ({ x: rnd(4, L.COLW - 8), y: rnd(GY0, GY1 - 10), rx: rnd(6, 22), ry: rnd(3, 9), dark: Math.random() < 0.6 })), bubbles: [] });
    }
    wake();
  };
  FX.resize = function (s) {
    scale = s;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    for (const [cv, ctx] of [[bcv, bctx], [fcv, fctx]]) {
      cv.width = Math.round(L.W * s * dpr); cv.height = Math.round(L.H * s * dpr);
      ctx.setTransform(s * dpr, 0, 0, s * dpr, 0, 0);
    }
    mudDirty = true; wake();
  };
  FX.sync = function (S) {
    S.flags.forEach((fl, f) => {
      // Ist die Fahne ausgespielt (beansprucht oder beide Seiten voll), bleibt nur ein Hauch
      fog[f].target = !NB.hasFog(fl) ? 0 : fl.owner !== null || [0, 1].every(p => NB.describe(fl, p).done) ? 0.45 : 1;
      mud[f].target = NB.hasMud(fl) ? 1 : 0;
      mud[f].n = [fl.side[0].length, fl.side[1].length];
    });
    wake();
  };
  FX.reduced = false;

  /* ---------- Partikel ---------- */
  FX.burst = function (x, y, o) {
    o = o || {};
    const n = o.n || 24, cols = o.colors || ['#ffd76a', '#fff3c4', '#f0a030'];
    for (let i = 0; i < n; i++) {
      const ang = o.up ? rnd(-Math.PI * 0.9, -Math.PI * 0.1) : rnd(0, Math.PI * 2);
      const sp = rnd(0.3, 1) * (o.speed || 4);
      parts.push({
        x: x + rnd(-(o.spread || 4), o.spread || 4), y: y + rnd(-(o.spread || 4), o.spread || 4),
        vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, life: 0, max: (o.life || 50) * rnd(0.7, 1.2),
        size: (o.size || 3) * rnd(0.6, 1.3), color: cols[i % cols.length], type: o.type || 'spark',
        grav: o.grav !== undefined ? o.grav : 0.08, rot: rnd(0, 6), vr: rnd(-0.2, 0.2), drag: o.drag || 0.985
      });
    }
    wake();
  };
  FX.ring = function (x, y, color, max) { rings.push({ x, y, r: 4, max: max || 70, color: color || '#ffd76a', life: 0 }); wake(); };
  FX.smoke = function (x, y, n) { FX.burst(x, y, { n: n || 14, type: 'smoke', speed: 1.4, life: 70, size: 26, grav: -0.02, spread: 20, colors: ['#888'] }); };
  FX.mudSplash = function (x, y) { FX.burst(x, y, { n: 18, type: 'drop', up: true, speed: 4, life: 60, size: 3.5, grav: 0.08, colors: ['#3f5a2a', '#56702f', '#6b4a24', '#2c3d1d'] }); };
  FX.fogPuff = function (x, y) { FX.burst(x, y, { n: 10, type: 'fog', speed: 1.2, life: 90, size: 60, grav: -0.01, spread: 30, colors: ['#fff'] }); };
  FX.fireworks = function (ms) {
    const end = performance.now() + (ms || 4000);
    const pal = [['#ffd76a', '#fff3c4'], ['#6fb2ff', '#d6ebff'], ['#ff7a6a', '#ffd2c8'], ['#b98cff', '#efe3ff'], ['#7be08a', '#e0ffe4']];
    (function shot() {
      if (performance.now() > end) return;
      const x = rnd(300, 1300), y = rnd(140, 460);
      FX.burst(x, y, { n: 60, speed: 6, life: 70, size: 2.6, grav: 0.06, colors: pal[Math.floor(Math.random() * pal.length)] });
      FX.ring(x, y, '#fff', 90);
      NB.SND.play('pop');
      setTimeout(shot, rnd(260, 520));
    })();
  };
  FX.ash = function (ms) {
    const end = performance.now() + (ms || 4000);
    (function fall() {
      if (performance.now() > end) return;
      for (let i = 0; i < 4; i++) parts.push({ x: rnd(0, L.W), y: -10, vx: rnd(-0.4, 0.4), vy: rnd(0.6, 1.4), life: 0, max: 600, size: rnd(1.5, 3.5), color: Math.random() < 0.3 ? '#e0703a' : '#777', type: 'ash', grav: 0, rot: 0, vr: 0, drag: 1 });
      wake(); setTimeout(fall, 60);
    })();
  };

  /* ---------- Zeichnen ---------- */
  // Unterholz: dunkler Waldboden in der Spalte, dornige Büschel neben den Fahnenanzeigen, gestrichelte Plätze für vier Karten.
  // Die Ranken an den Karten selbst sind ein festes SVG über dem Kartenstapel (ui.js), damit nichts flackert.
  let mudDirty = false;
  function drawMud() {
    const moving = mud.some(m => m.a !== m.target);
    if (!moving && !mudDirty) return false;
    mudDirty = false; bctx.clearRect(0, 0, L.W, L.H);
    for (let f = 0; f < 9; f++) {
      const m = mud[f];
      m.a = Math.abs(m.target - m.a) < 0.01 ? m.target : m.a + (m.target - m.a) * 0.05;
      if (m.a < 0.01) continue;
      const x0 = L.COL0 + f * L.COLW + 2, w = L.COLW - 4;
      bctx.save();
      bctx.globalAlpha = m.a;
      const g = bctx.createLinearGradient(0, GY0, 0, GY1);
      g.addColorStop(0, 'rgba(22,30,18,0)'); g.addColorStop(0.08, 'rgba(26,34,20,0.85)');
      g.addColorStop(0.5, 'rgba(20,27,16,0.9)'); g.addColorStop(0.92, 'rgba(26,34,20,0.85)'); g.addColorStop(1, 'rgba(22,30,18,0)');
      bctx.beginPath(); bctx.rect(x0, GY0, w, L.WALL[0] - GY0); bctx.rect(x0, L.MY0, w, GY1 - L.MY0); bctx.clip(); // die Mauer mit Fahne und Plaketten bleibt frei
      bctx.fillStyle = g; bctx.fillRect(x0, GY0, w, GY1 - GY0);
      for (const b of m.blots) {
        bctx.fillStyle = b.dark ? 'rgba(8,12,6,0.45)' : 'rgba(70,86,48,0.22)';
        bctx.beginPath(); bctx.ellipse(x0 + b.x, b.y, b.rx, b.ry, 0, 0, 7); bctx.fill();
      }
      const cw = L.BW, ch = L.BH, sx = L.colX(f);
      bctx.setLineDash([7, 5]); bctx.lineWidth = 2; bctx.strokeStyle = 'rgba(150,170,110,0.55)';
      bctx.beginPath(); bctx.roundRect(sx - 4, L.mySlotY(0) - 4, cw + 8, L.mySlotY(3) - L.mySlotY(0) + ch + 8, 12); bctx.stroke();
      bctx.beginPath(); bctx.roundRect(sx - 4, L.oppSlotY(3) - 4, cw + 8, L.oppSlotY(0) - L.oppSlotY(3) + ch + 8, 12); bctx.stroke();
      bctx.setLineDash([]);
      bctx.restore();
    }
    return moving;
  }

  // Eine Wolke aus runden Ballen: flacher Boden, oben hell, unten blaugrau
  function cloudSprite() { // flacher Nebelstreif: lang ausgezogen, an den Enden dünn
    const W = 300, H = 70, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    for (let k = 0; k < 9; k++) {
      const u = (k + 0.5) / 9 * 2 - 1, hump = 1 - u * u, rx = 46 + hump * rnd(20, 46), ry = 6 + hump * rnd(5, 13);
      g.save(); g.translate(W / 2 + u * 84, H / 2 + rnd(-9, 9) * hump); g.scale(rx, ry);
      const q = g.createRadialGradient(0, -0.15, 0, 0, 0, 1);
      q.addColorStop(0, 'rgba(206,220,232,0.5)'); q.addColorStop(0.5, 'rgba(180,198,214,0.26)'); q.addColorStop(1, 'rgba(160,180,198,0)');
      g.fillStyle = q; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore();
    }
    return c;
  }
  // Der Nebel treibt langsam: 30 Bilder in der Sekunde und eine einfache Auflösung genügen
  let fogT = 0;
  function drawFog(t) {
    if (!fog.some(F => F.target || F.cv)) return false;
    if (t - fogT < 30) return true;
    fogT = t;
    for (let f = 0; f < 9; f++) {
      const F = fog[f];
      F.a += (F.target - F.a) * 0.06;
      if (F.a < 0.01) { if (F.cv) { F.cv.remove(); F.cv = null; } continue; }
      if (!F.cv) {
        F.cv = document.createElement('canvas'); F.cv.className = 'mist'; F.cv.width = FOG_W; F.cv.height = FOG_H;
        F.cv.style.cssText = 'left:' + (L.colC(f) - FOG_W / 2) + 'px;top:' + FOG_Y0 + 'px;width:' + FOG_W + 'px;height:' + FOG_H + 'px';
        document.getElementById('cards').appendChild(F.cv);
      }
      const g = F.cv.getContext('2d'), T = FX.reduced ? 0 : t / 1000;
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
      g.clearRect(0, 0, FOG_W, FOG_H);
      for (const p of [0, 1]) {
        F.n[p] += (Math.max(1, mud[f].n[p]) - F.n[p]) * 0.12;
        const y0 = (p === 0 ? L.mySlotY(0) : L.oppSlotY(F.n[1] - 1)) - FOG_Y0, y1 = (p === 0 ? L.mySlotY(F.n[0] - 1) + L.BH - 4 : L.WALL[0] - 2) - FOG_Y0;
        const h = y1 - y0;
        g.save(); g.beginPath(); g.rect(0, p ? 0 : y0 - 4, FOG_W, p ? y1 : FOG_H); g.clip(); // die Mauer bleibt frei
        const hz = g.createLinearGradient(0, y0 - 16, 0, y1 + 16); // feiner Dunst, oben und unten weich auslaufend
        hz.addColorStop(0, 'rgba(172,192,210,0)'); hz.addColorStop(0.16, 'rgba(172,192,210,0.13)'); hz.addColorStop(0.86, 'rgba(172,192,210,0.2)'); hz.addColorStop(1, 'rgba(172,192,210,0)');
        g.fillStyle = hz; g.fillRect(0, y0 - 16, FOG_W, h + 32);
        const rows = Math.max(3, Math.round(h / 36 / FK));
        for (let k = 0; k < Math.min(rows, F.puffs[p].length); k++) {
          const w = F.puffs[p][k], z = w.s * 0.86 * FK, x = FOG_W / 2 + (w.x + Math.sin(T * w.sp + w.ph) * 22) * FK;
          const y = y0 + 12 + k * (h - 20) / (rows - 1) + Math.sin(T * w.sp * 1.7 + w.ph) * 4;
          g.globalAlpha = 0.85;
          g.drawImage(clouds[w.c], x - 150 * z, y - 35 * z * 1.25, 300 * z, 70 * z * 1.25);
        }
        // Zahl und Farbsymbole jeder Karte bleiben klar
        g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 1;
        for (let k = 0; k < Math.min(Math.round(F.n[p]), mud[f].n[p]); k++) { // nur wo Karten liegen
          const y = (p === 0 ? L.mySlotY(k) : L.oppSlotY(k)) + 19 * FK - FOG_Y0;
          g.save(); g.translate(FOG_W / 2, y); g.scale(1.3 * FK, 0.42 * FK);
          const q = g.createRadialGradient(0, 0, 0, 0, 0, 50);
          q.addColorStop(0, 'rgba(0,0,0,0.8)'); q.addColorStop(0.6, 'rgba(0,0,0,0.55)'); q.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = q; g.fillRect(-50, -50, 100, 100); g.restore();
        }
        g.globalCompositeOperation = 'source-over';
        g.restore();
      }
      const s = g.createLinearGradient(0, 0, FOG_W, 0); // seitlich weich über den Kartenrand hinaus
      s.addColorStop(0, 'rgba(0,0,0,0)'); s.addColorStop(0.16, '#000'); s.addColorStop(0.84, '#000'); s.addColorStop(1, 'rgba(0,0,0,0)');
      g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.fillStyle = s; g.fillRect(0, 0, FOG_W, FOG_H);
      F.cv.style.opacity = F.a.toFixed(3);
    }
    return true;
  }

  let partsShown = false;
  function drawParts() {
    const any = parts.length + rings.length > 0;
    if (any || partsShown) fctx.clearRect(0, 0, L.W, L.H);
    partsShown = any;
    if (!any) return false;
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i]; r.life++; r.r += (r.max - r.r) * 0.12;
      const a = 1 - r.life / 32;
      if (a <= 0) { rings.splice(i, 1); continue; }
      fctx.strokeStyle = r.color; fctx.globalAlpha = a; fctx.lineWidth = 3;
      fctx.beginPath(); fctx.arc(r.x, r.y, r.r, 0, 7); fctx.stroke();
    }
    fctx.globalAlpha = 1;
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life++; p.vx *= p.drag; p.vy = p.vy * p.drag + p.grav; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      if (p.life > p.max || p.y > L.H + 20) { parts.splice(i, 1); continue; }
      const k = 1 - p.life / p.max;
      if (p.type === 'spark') {
        fctx.globalCompositeOperation = 'lighter'; fctx.globalAlpha = k; fctx.fillStyle = p.color;
        fctx.beginPath(); fctx.arc(p.x, p.y, p.size * (0.5 + k * 0.5), 0, 7); fctx.fill();
        fctx.globalCompositeOperation = 'source-over';
      } else if (p.type === 'smoke' || p.type === 'fog') {
        const s = p.size * (1 + (1 - k) * 1.5);
        fctx.globalAlpha = k * (p.type === 'fog' ? 0.5 : 0.6);
        fctx.drawImage(p.type === 'fog' ? fogSprite : smokeSprite, p.x - s, p.y - s, s * 2, s * 2);
      } else if (p.type === 'confetti') {
        fctx.save(); fctx.translate(p.x, p.y); fctx.rotate(p.rot); fctx.globalAlpha = Math.min(1, k * 2);
        fctx.fillStyle = p.color; fctx.fillRect(-p.size, -p.size / 2, p.size * 2, p.size); fctx.restore();
      } else {
        fctx.globalAlpha = p.type === 'ash' ? 0.8 : k; fctx.fillStyle = p.color;
        fctx.beginPath(); fctx.arc(p.x, p.y, p.size, 0, 7); fctx.fill();
      }
    }
    fctx.globalAlpha = 1;
    return true;
  }

  // Die Bildschleife läuft nur, solange sich etwas bewegt; sonst ruht sie und spart Strom.
  // Schnellere Bildschirme als 60 Hz werden gebremst, damit die Effekte überall gleich schnell ablaufen.
  let running = false, lastT = 0;
  function wake() { if (!running) { running = true; requestAnimationFrame(loop); } }
  function loop(t) {
    if (t - lastT >= 12) {
      lastT = t;
      const a = drawMud(), b = drawFog(t), c = drawParts();
      if (!a && !b && !c) { running = false; return; }
    }
    requestAnimationFrame(loop);
  }

  /* ---------- Klang (WebAudio-Synthese) ---------- */
  const SND = NB.SND = { on: true, ctx: null };
  // iOS hält den Ton an, sobald das Spiel in den Hintergrund geht, das Handy gesperrt wird oder ein Anruf kommt, und gibt ihn
  // nur bei einer Berührung wieder frei. Deshalb wird bei jeder nachgesehen. Läuft er danach nicht, wird er neu angelegt.
  let fresh = false, woke = 0;
  SND.wake = function () {
    if (!SND.on || (fresh && SND.ctx && SND.ctx.state === 'running')) return;
    try {
      const c = SND.ctx = SND.ctx || new (window.AudioContext || window.webkitAudioContext)(), t = c.currentTime;
      if (c.state !== 'running') c.resume().catch(() => {});
      fresh = true; woke = performance.now();
      setTimeout(() => {
        if (SND.ctx !== c || document.hidden || (c.state === 'running' && c.currentTime > t)) return;
        SND.ctx = null; c.close().catch(() => {});
      }, 700);
    } catch (e) { SND.ctx = null; }
  };
  SND.listen = function () {
    for (const n of ['pointerup', 'touchend', 'click']) document.addEventListener(n, SND.wake, true);
    document.addEventListener('visibilitychange', () => {
      fresh = false; if (!SND.ctx) return;
      if (document.hidden) SND.ctx.suspend().catch(() => {}); else if (SND.on) SND.ctx.resume().catch(() => {});
    });
  };
  function tone(freq, start, dur, type, vol, slideTo) {
    const c = SND.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type || 'triangle'; o.frequency.setValueAtTime(freq, start);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
    g.gain.setValueAtTime(0.0001, start); g.gain.exponentialRampToValueAtTime(vol || 0.15, start + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g).connect(c.destination); o.start(start); o.stop(start + dur + 0.05);
  }
  function noise(start, dur, filt, f0, f1, vol) {
    const c = SND.ctx, len = Math.ceil(c.sampleRate * dur), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(); s.buffer = buf;
    const fl = c.createBiquadFilter(); fl.type = filt; fl.frequency.setValueAtTime(f0, start);
    if (f1) fl.frequency.exponentialRampToValueAtTime(f1, start + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(vol, start + Math.min(0.02, dur / 3) + (filt === 'lowpass' && dur > 0.5 ? dur * 0.4 : 0));
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    s.connect(fl).connect(g).connect(c.destination); s.start(start); s.stop(start + dur + 0.05);
  }
  // Horn oder Trompete: zwei leicht verstimmte Stimmen, deren Klang sich beim Anblasen öffnet. hell: höchste Klangfarbe in Hz
  function horn(freq, start, dur, vol, hell, soft) {
    const c = SND.ctx, a = c.createOscillator(), b = c.createOscillator(), l = c.createBiquadFilter(), g = c.createGain(), end = start + dur;
    a.type = b.type = 'sawtooth'; b.frequency.value = freq * 1.006;
    a.frequency.setValueAtTime(freq * (soft ? 0.94 : 0.985), start); a.frequency.linearRampToValueAtTime(freq, start + (soft ? 0.07 : 0.03));
    l.type = 'lowpass'; l.Q.value = 1.2; l.frequency.setValueAtTime(hell / 3.8, start);
    l.frequency.linearRampToValueAtTime(hell, start + (soft ? 0.12 : 0.05)); l.frequency.linearRampToValueAtTime(hell / 2.7, end);
    g.gain.setValueAtTime(0.0001, start); g.gain.linearRampToValueAtTime(vol, start + (soft ? 0.05 : 0.02));
    g.gain.setValueAtTime(vol, start + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, end);
    a.connect(l); b.connect(l); l.connect(g).connect(c.destination);
    for (const o of [a, b]) { o.start(start); o.stop(end + 0.05); }
  }
  // Trommelschlag: fallender Grundton mit kurzem Fellgeräusch
  function drum(start, vol) {
    const c = SND.ctx, o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(170, start); o.frequency.exponentialRampToValueAtTime(55, start + 0.16);
    g.gain.setValueAtTime(vol, start); g.gain.exponentialRampToValueAtTime(0.0001, start + 0.3);
    o.connect(g).connect(c.destination); o.start(start); o.stop(start + 0.35);
    const n = Math.ceil(c.sampleRate * 0.12), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    const s = c.createBufferSource(), l = c.createBiquadFilter(), h = c.createGain();
    s.buffer = buf; l.type = 'lowpass'; l.frequency.value = 1400; h.gain.value = vol * 0.9;
    s.connect(l).connect(h).connect(c.destination); s.start(start);
  }
  // Glockenschlag mit unreinen Obertönen, wie aus einem fernen Turm
  const toll = (freq, start, vol) => [[0.5, 0.5, 2.6], [1, 1, 2.2], [1.19, 0.6, 1.7], [1.5, 0.4, 1.4], [2, 0.6, 1.2], [2.74, 0.35, 0.8], [3.76, 0.2, 0.5]].forEach(([k, v, d]) => tone(freq * k, start, d, 'sine', vol * v));
  // Ast, der bricht: ganz kurzes, trockenes Knacken
  const crack = (start, freq, vol) => noise(start, 0.035, 'bandpass', freq, freq * 0.6, vol);
  SND.play = function (name) {
    if (!SND.on || !SND.ctx) return;
    if (SND.ctx.state !== 'running' && performance.now() - woke > 500) return; // sonst käme alles auf einmal, wenn der Ton zurück ist
    const t = SND.ctx.currentTime;
    try {
      switch (name) {
        case 'card': noise(t, 0.09, 'bandpass', 2400, 900, 0.35); break;
        case 'draw': noise(t, 0.07, 'highpass', 3000, 0, 0.2); break;
        // Antippen und Ablegen bleiben leise: Holz, Karton, ein raschelnder Zweig im Unterholz
        case 'click': noise(t, 0.03, 'bandpass', 900, 500, 0.14); tone(520, t, 0.06, 'sine', 0.034, 330); break;
        case 'twig': noise(t, 0.16, 'bandpass', 2600, 1500, 0.1); crack(t + 0.05, 1500, 0.2); crack(t + 0.11, 1100, 0.14); break;
        case 'throw': noise(t, 0.34, 'bandpass', 500, 1900, 0.2); break;
        case 'mark': toll(330, t, 0.024); break;
        // Taktikkarten, jede mit eigenem Klang, alle leiser als eine eroberte Fahne
        case 'king': drum(t, 0.06); [[392, 0.015], [523, 0.016], [659, 0.018]].forEach(([f, v]) => horn(f, t, 0.62, v, 2600, true)); tone(1319, t + 0.1, 0.7, 'sine', 0.016); tone(1568, t + 0.2, 0.8, 'sine', 0.016); break;
        case 'knight': noise(t, 0.16, 'bandpass', 2600, 6200, 0.15); [[1870, 0.036, 0.55], [2790, 0.026, 0.42], [3620, 0.017, 0.3], [4710, 0.01, 0.2]].forEach(([f, v, l]) => tone(f, t + 0.05, l, 'sine', v)); break;
        case 'scout': horn(294, t, 0.24, 0.026, 1900, true); horn(440, t + 0.24, 0.62, 0.029, 1900, true); noise(t, 1, 'lowpass', 500, 900, 0.05); break;
        case 'portal': noise(t, 0.6, 'bandpass', 350, 2400, 0.18); tone(294, t, 0.7, 'sine', 0.045, 880); tone(299, t, 0.7, 'triangle', 0.035, 897); [1319, 1760, 2217, 2637].forEach((f, i) => tone(f, t + 0.34 + i * 0.07, 0.5, 'sine', 0.02)); break;
        case 'ban': drum(t, 0.11); noise(t, 0.7, 'lowpass', 2600, 300, 0.17); toll(220, t + 0.02, 0.026); tone(587, t, 0.7, 'triangle', 0.036, 110); break;
        case 'bribe': [0, 0.07, 0.12, 0.21, 0.27, 0.38, 0.45].forEach((s, i) => { const f = [2637, 3136, 2794, 3520, 2960, 3322, 2489][i]; tone(f, t + s, 0.2, 'sine', 0.03); tone(f * 1.51, t + s, 0.12, 'sine', 0.016); noise(t + s, 0.02, 'highpass', 5000, 0, 0.07); }); break;
        case 'wood': noise(t, 0.75, 'bandpass', 2400, 1200, 0.12); [[0.04, 1300, 0.3], [0.15, 900, 0.36], [0.21, 1700, 0.22], [0.36, 1000, 0.32], [0.5, 1400, 0.2]].forEach(c => crack(t + c[0], c[1], c[2])); horn(78, t + 0.05, 0.6, 0.024, 700, true); break;
        // Fahne erobert. Allianz: Trompetenfanfare mit Pauke, darüber ein Glockenspiel. Pakt: dumpfe Trommeln und ein fallendes
        // Kriegshorn. Beide sind so laut wie die Siegesfanfare eingemessen, also nicht lauter als der lauteste übrige Klang
        case 'claim':
          drum(t, 0.08); horn(392, t, 0.15, 0.04, 3000); horn(523, t + 0.16, 0.15, 0.04, 3000); drum(t + 0.32, 0.13);
          [[784, 0.029], [659, 0.022], [523, 0.022], [262, 0.024]].forEach(([f, v]) => horn(f, t + 0.32, 1.15, v, 3200));
          [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, t + 0.42 + i * 0.08, 0.8, 'sine', 0.02)); break;
        case 'lostflag': drum(t, 0.16); horn(233, t + 0.05, 0.42, 0.056, 1900, true); drum(t + 0.42, 0.13); horn(175, t + 0.46, 0.95, 0.061, 1900, true); break;
        case 'fog': noise(t, 1.6, 'lowpass', 300, 1400, 0.25); break;
        case 'pop': noise(t, 0.12, 'bandpass', 1200, 300, 0.25); break;
        // Ende der Schlacht: schließt an den Ton der letzten Fahne an und führt ihn weiter. Sieg: große Fanfare mit Paukenwirbel und
        // Glockenspiel. Niederlage: Turmglocke und ein Kriegshorn, das Schritt für Schritt hinabsteigt
        case 'win': {
          const u = t + 0.6, akkord = (at, dur, ...n) => n.forEach(([f, v]) => horn(f, at, dur, v, 3200));
          for (const i of [0, 1, 2]) { horn(523, u + i * 0.14, 0.13, 0.036, 3000); horn(392, u + i * 0.14, 0.13, 0.022, 2600); drum(u + i * 0.14, 0.06); }
          drum(u + 0.42, 0.12); akkord(u + 0.42, 0.56, [784, 0.029], [659, 0.02], [523, 0.02], [262, 0.024]);
          akkord(u + 1, 0.32, [880, 0.027], [698, 0.02], [523, 0.018], [175, 0.026]);
          akkord(u + 1.33, 0.32, [988, 0.027], [784, 0.02], [587, 0.018], [196, 0.026]);
          for (let i = 0; i < 9; i++) drum(u + 1.02 + i * 0.07, 0.015 + i * 0.006);
          drum(u + 1.67, 0.15); akkord(u + 1.67, 2.1, [1047, 0.023], [784, 0.02], [659, 0.02], [523, 0.018], [262, 0.02], [131, 0.022]);
          [1047, 1319, 1568, 2093, 2637, 3136].forEach((f, i) => { tone(f, u + 1.78 + i * 0.09, 1.1, 'sine', 0.018); tone(f, u + 2.62 + i * 0.09, 1, 'sine', 0.012); }); break;
        }
        case 'lose': {
          const u = t + 0.7;
          toll(233, u, 0.035); [233, 208, 185, 175].forEach((f, i) => { drum(u + i * 0.45, 0.12); horn(f, u + 0.03 + i * 0.45, i < 3 ? 0.42 : 0.66, 0.056, 1900, true); });
          toll(175, u + 2.05, 0.045); drum(u + 2.05, 0.14); [[117, 0.034], [175, 0.026], [277, 0.025]].forEach(([f, v]) => horn(f, u + 2.07, 2, v, 1500, true)); break;
        }
      }
    } catch (e) { /* Audio nicht verfügbar */ }
  };
})(typeof window !== 'undefined' ? window : globalThis);
