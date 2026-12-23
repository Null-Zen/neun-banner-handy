// Malt die Bilder des Spiels (Schlachtfeld und Werkstoffe) und legt sie als WebP in img/ ab.
// Aufruf: node tools/bake-images.js   (braucht Playwright mit Chromium; nur nötig, wenn sich hier etwas ändert)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const out = path.join(__dirname, '..', 'img');

let seed = 1; const srand = s => { seed = s; };
const R = (a, b) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };
const f1 = n => n.toFixed(1);
const poly = (fill, pts, o) => '<path fill="' + fill + '"' + (o ? ' ' + o : '') + ' d="M' + pts.map(p => f1(p[0]) + ' ' + f1(p[1])).join('L') + 'z"/>';
const X0 = 252, X1 = 1360;

/* ---------- Bausteine ---------- */
// Kantiger Berg: helle Flanke links, dunkle rechts, gezackter Grat, einzelne Risse
function peak(x, y, w, base, l, m, d) {
  const lx = x - w * R(.5, .62), rx = x + w * R(.45, .6), h = base - y, g = []; let gx = x;
  for (let k = 0; k <= 5; k++) { g.push([gx, y + h * k / 5]); gx += (k % 2 ? 1 : -1) * w * R(.03, .1) + w * .02; }
  const kl = [x - w * .2, y + h * R(.36, .46)], kr = [x + w * .2, y + h * R(.38, .5)];
  let s = poly(l, [[x, y], kl, [kl[0] - w * .1, kl[1] + h * .1], [lx, base], [rx, base], [kr[0] + w * .07, kr[1] + h * .12], kr]);
  s += poly(d, [...g, [rx, base], [kr[0] + w * .07, kr[1] + h * .12], kr]);
  s += poly(m, [[x - w * .06, y + h * .2], [x - w * .12, y + h * .55], [x - w * .22, y + h * .75], [x - w * .1, base], [x - w * .02, y + h * .7]]);
  s += poly(m, [kr, [x + w * .12, y + h * .7], [x + w * .22, base], [rx, base], [kr[0] + w * .07, kr[1] + h * .12]], 'opacity=".5"');
  return s;
}
function fir(x, y, h, l, d) {
  const w = h * .42, a = [], b = []; let s = '<path fill="' + d + '" d="M' + f1(x - h * .03) + ' ' + f1(y - 2) + 'h' + f1(h * .06) + 'v' + f1(h * .1) + 'h-' + f1(h * .06) + 'z"/>';
  for (let k = 0; k < 4; k++) { const t = (k + 1) / 4, yy = y - h + h * t, ww = w * (.32 + .68 * t) / 2; a.push([x - ww, yy], [x - ww * .55, yy - h * .02]); b.push([x + ww, yy], [x + ww * .55, yy - h * .02]); }
  a[a.length - 1] = [x, y - 2]; b[b.length - 1] = [x, y - 2];
  return s + poly(l, [[x, y - h], ...a]) + poly(d, [[x, y - h], ...b]);
}
function tent0(x, y, w, l, m, d, flag) { // Heerlagerzelt mit Wimpel
  const h = w * .74;
  return poly('rgba(4,8,18,.5)', [[x - w * .5, y], [x + w * .8, y], [x + w * 1.05, y + h * .14], [x - w * .3, y + h * .12]]) +
    poly(l, [[x, y - h], [x - w * .2, y - h * .45], [x - w * .56, y], [x + w * .1, y]]) + poly(m, [[x, y - h], [x + w * .1, y], [x + w * .62, y - h * .04], [x + w * .24, y - h * .46]]) +
    poly(d, [[x - w * .06, y - h * .52], [x - w * .24, y], [x + w * .04, y]]) +
    '<path stroke="#0d1426" stroke-width="2" d="M' + x + ' ' + f1(y - h + 2) + 'v-' + f1(w * .28) + '"/>' + poly(flag, [[x, y - h - w * .26], [x + w * .26, y - h - w * .2], [x, y - h - w * .1]]);
}
function tower(x, y, w, h, l, d, win, crown) { // Turm der Zitadelle, Zinnen oder Spitze
  let s = poly(l, [[x - w / 2, y], [x - w / 2, y - h], [x + w * .05, y - h], [x + w * .05, y]]) + poly(d, [[x + w * .05, y], [x + w * .05, y - h], [x + w / 2, y - h], [x + w / 2, y]]);
  if (crown) s += poly(l, [[x - w * .68, y - h], [x, y - h - w * 1.7], [x + w * .05, y - h]]) + poly(d, [[x, y - h - w * 1.7], [x + w * .68, y - h], [x + w * .05, y - h]]);
  else s += poly(l, [[x - w * .64, y - h - w * .1], [x - w * .64, y - h - w * .7], [x - w * .3, y - h - w * .7], [x - w * .3, y - h - w * .4], [x - w * .08, y - h - w * .4], [x - w * .08, y - h - w * .7], [x + w * .05, y - h - w * .7], [x + w * .05, y - h]]) +
    poly(d, [[x + w * .05, y - h], [x + w * .05, y - h - w * .7], [x + w * .2, y - h - w * .7], [x + w * .2, y - h - w * .4], [x + w * .38, y - h - w * .4], [x + w * .38, y - h - w * .7], [x + w * .64, y - h - w * .7], [x + w * .64, y - h - w * .1]]);
  for (const [dx, dy] of win) s += '<path fill="#ff9b45" d="M' + f1(x + dx - 1.6) + ' ' + f1(y - dy) + 'v-6l1.600-2.500 1.600 2.500v6z"/>';
  return s;
}

/* ---------- Schlachtfeld ---------- */
// Für das breite Handy-Feld wird die Landschaft gestreckt; Sonne, Zitadelle, Bäume und Zelte behalten über keep() ihre Form
let KX = 1;
const keep = (x, y, svg) => KX === 1 ? svg : '<g transform="translate(' + x + ' ' + y + ') scale(' + (1 / KX).toFixed(4) + ' 1) translate(' + -x + ' ' + -y + ')">' + svg + '</g>';
function field() {
  let s = '';
  // Himmel
  s += '<rect x="0" y="0" width="1600" height="420" fill="url(#sky)"/><ellipse cx="560" cy="285" rx="470" ry="190" fill="url(#sun)"/>';
  s += keep(560, 236, '<circle cx="560" cy="236" r="52" fill="#e07a42" opacity=".5"/><circle cx="560" cy="236" r="44" fill="#f0a060" opacity=".4"/>');
  // Aschewolken: lange, kantige Bänder
  srand(41);
  for (let i = 0; i < 17; i++) {
    const x = R(200, 1330), y = 58 + i * 11 + R(-7, 7), w = R(120, 330), h = R(5, 13), o = R(.16, .4);
    s += poly(i % 3 ? '#1c0b12' : '#c2583a', [[x, y], [x + w * .12, y - h], [x + w * .4, y - h * .7], [x + w * .5, y - h * 1.3], [x + w * .8, y - h * .6], [x + w, y + 1], [x + w * .7, y + h * .5], [x + w * .3, y + h * .4]], 'opacity="' + f1(i % 3 ? o : o * .55) + '"');
  }
  // Drei Bergketten, nach vorn dunkler
  srand(7);
  for (let i = 0; i < 11; i++) s += peak(230 + i * 118 + R(-30, 30), R(168, 232), R(190, 260), 372, '#74352f', '#692f2c', '#582629');
  s += '<rect x="240" y="260" width="1130" height="140" fill="url(#haze)"/>';
  srand(23);
  for (const [x, y, w] of [[300, 176, 260], [430, 238, 220], [690, 246, 230], [835, 214, 240], [960, 250, 220], [1330, 190, 260], [1160, 150, 330]]) s += peak(x, y, w, 392, '#4d2429', '#432026', '#33181f');
  // Zitadelle des Pakts auf dem höchsten Berg
  s += '<ellipse cx="1165" cy="150" rx="130" ry="70" fill="url(#ember)"/>';
  let z = tower(1120, 186, 20, 56, '#2f171e', '#1f0f16', [[-3, 30]], 0) + tower(1206, 190, 22, 48, '#2f171e', '#1f0f16', [[-3, 26]], 0) + tower(1142, 180, 18, 78, '#36191f', '#231118', [[-2, 44], [-2, 22]], 1) + tower(1188, 180, 18, 70, '#36191f', '#231118', [[-2, 40]], 1) + tower(1165, 182, 26, 96, '#3d1c22', '#261219', [[-4, 66], [-4, 40], [4, 24]], 1);
  z += poly('#2f171e', [[1104, 196], [1112, 172], [1222, 172], [1230, 198], [1196, 214], [1130, 212]]) + poly('#1f0f16', [[1168, 172], [1222, 172], [1230, 198], [1196, 214], [1172, 213]]) + '<path fill="#ff9b45" d="M1160 212v-18l7-8 7 8v18z"/><path fill="#8c2f1c" d="M1167 186l7 8v18h-7z"/>'; s += keep(1165, 186, z);
  // Raben
  for (const [x, y, k] of [[980, 92, 1], [1010, 104, .7], [955, 112, .6], [400, 96, .8], [428, 84, .6]]) s += '<path fill="#14080d" d="M' + x + ' ' + y + 'l' + -13 * k + ' ' + -6 * k + 'l' + 8 * k + ' ' + 9 * k + 'l' + 5 * k + ' ' + 3 * k + 'l' + 5 * k + ' ' + -3 * k + 'l' + 9 * k + ' ' + -8 * k + 'z"/>';
  // Ebene: warm unter dem Pakt, zur Allianz hin mondblau
  s += '<rect x="0" y="352" width="1600" height="548" fill="url(#plain)"/>';
  srand(77);
  const pcol = [['#3a2224', '#2c1a1e'], ['#33222a', '#281a22'], ['#27303f', '#1c2433'], ['#223044', '#182336'], ['#1d2b40', '#141e31'], ['#172438', '#0f1828']];
  [[362, 26], [386, 22], [520, 34], [604, 40], [700, 44], [792, 46]].forEach(([y, h], i) => {
    const top = []; for (let x = 200; x <= 1400; x += R(60, 130)) top.push([x, y + R(-h / 2, h / 2)]);
    s += poly(pcol[i][0], [[200, y + 160], ...top, [1400, y + 160]]);
    for (let k = 0; k < top.length - 1; k++) if (R(0, 1) < .62) { const a = top[k], b = top[k + 1]; s += poly(pcol[i][1], [a, b, [b[0] + R(10, 60), b[1] + R(26, 60)], [a[0] + R(20, 60), a[1] + R(20, 44)]]); }
  });
  // Fluss, der den Mond spiegelt
  const L = [], RR = [], G = [];
  for (let k = 0; k <= 14; k++) { const t = k / 14, y = 496 + 420 * t, w = 7 + 74 * t * t, x = 1010 - 150 * t + Math.sin(t * 9.5) * (60 + 60 * t); L.push([x - w + R(-6, 6) * t, y]); RR.unshift([x + w + R(-6, 6) * t, y]); G.push([x - w * .2 + R(-8, 8) * t, y, w]); }
  s += poly('#0b1426', [...L.map(p => [p[0] - 7, p[1] + 2]), ...RR.map(p => [p[0] + 7, p[1] + 2])], 'opacity=".55"') + poly('#2d466f', [...L, ...RR]);
  for (let k = 1; k < 14; k++) { const [x, y, w] = G[k]; s += poly(k % 2 ? '#54769f' : '#6d92c0', [[x - w * .5, y], [x + w * .1, y - 2 - w * .05], [x + w * .6, y + 1], [x, y + 3 + w * .05]], 'opacity=".6"'); }
  // Heerlager der Allianz in den beiden unteren Ecken
  srand(12);
  for (const [x, y, h] of [[268, 772, 104], [300, 752, 78], [1342, 780, 118], [1310, 760, 84], [1362, 740, 96], [336, 742, 58], [1276, 748, 60]]) s += keep(x, y, fir(x, y, h, '#2b4d55', '#17303c'));
  s += '<ellipse cx="368" cy="842" rx="120" ry="56" fill="url(#fire)"/><ellipse cx="1236" cy="846" rx="120" ry="56" fill="url(#fire)"/>';
  const tent = (x, y, ...a) => keep(x, y, tent0(x, y, ...a));
  s += tent(322, 818, 74, '#4a6698', '#2c4270', '#0e1830', '#d8b45c') + tent(446, 812, 58, '#415c8c', '#283c68', '#0e1830', '#5f95e0') + tent(300, 876, 92, '#5a78ac', '#34507f', '#0e1830', '#5f95e0');
  s += tent(1300, 822, 74, '#4a6698', '#2c4270', '#0e1830', '#5f95e0') + tent(1184, 812, 56, '#415c8c', '#283c68', '#0e1830', '#d8b45c') + tent(1322, 882, 92, '#5a78ac', '#34507f', '#0e1830', '#d8b45c');
  for (const x of [368, 1236]) s += poly('#2a1a10', [[x - 15, 852], [x + 14, 846], [x + 15, 851], [x - 13, 857]]) + poly('#3a2414', [[x - 14, 846], [x + 15, 853], [x + 13, 857], [x - 15, 851]]) + poly('#ef7d2c', [[x - 9, 850], [x - 11, 838], [x - 5, 842], [x - 1, 824], [x + 5, 838], [x + 9, 833], [x + 10, 846], [x + 6, 851]]) + poly('#ffd873', [[x - 4, 850], [x - 4, 842], [x, 834], [x + 4, 842], [x + 4, 850]]);
  for (const [x, y, h] of [[256, 900, 130], [1356, 904, 134]]) s += keep(x, y, fir(x, y, h, '#1e3a44', '#0f222e'));
  return s;
}
const oak = (x, y, w, h, n, horiz) => { // Eichenbohlen
  let s = ''; const L = horiz ? h : w, step = L / n;
  for (let i = 0; i < n; i++) { const t = [0, 5, -4, 3, -2][i % 5], c = 'rgb(' + (58 + t) + ',' + (39 + t) + ',' + (26 + t) + ')';
    s += horiz ? '<rect x="' + x + '" y="' + f1(y + i * step) + '" width="' + w + '" height="' + f1(step - 1.2) + '" fill="' + c + '"/>' : '<rect x="' + f1(x + i * step) + '" y="' + y + '" width="' + f1(step - 1.4) + '" height="' + h + '" fill="' + c + '"/>'; }
  return s;
};
const stud = (x, y, r) => '<circle cx="' + (x + 1) + '" cy="' + (y + 1.5) + '" r="' + r + '" fill="#000" opacity=".55"/><circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="url(#stud)"/>';
const cornerIron = (x, y, sx, sy) => '<g transform="translate(' + x + ' ' + y + ') scale(' + sx + ' ' + sy + ')"><path fill="#000" opacity=".45" d="M0 0h88L32 36 4 92H0z"/><path fill="#9a7230" d="M0 0h80L64 13H30L13 30v34L0 80z"/><path fill="#d8ab52" d="M0 0h80l-4 3.500H3.500V76L0 80z"/><path fill="#5d421a" d="M64 13H30L13 30v34l-3 3V28L28 10h39z"/></g>';

const defs = '<defs>' +
  '<linearGradient id="sky" x1="0" y1="46" x2="0" y2="372" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#1b0c14"/><stop offset=".35" stop-color="#3a151b"/><stop offset=".72" stop-color="#75301f"/><stop offset="1" stop-color="#a5532f"/></linearGradient>' +
  '<radialGradient id="sun"><stop offset="0" stop-color="#f3a35c" stop-opacity=".62"/><stop offset=".45" stop-color="#c55a32" stop-opacity=".28"/><stop offset="1" stop-color="#c55a32" stop-opacity="0"/></radialGradient>' +
  '<radialGradient id="ember"><stop offset="0" stop-color="#ff8a3c" stop-opacity=".38"/><stop offset="1" stop-color="#ff8a3c" stop-opacity="0"/></radialGradient>' +
  '<radialGradient id="fire"><stop offset="0" stop-color="#ffab4f" stop-opacity=".55"/><stop offset="1" stop-color="#ff8a3c" stop-opacity="0"/></radialGradient>' +
  '<linearGradient id="haze" x1="0" y1="260" x2="0" y2="400" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#b0593a" stop-opacity="0"/><stop offset="1" stop-color="#b0593a" stop-opacity=".5"/></linearGradient>' +
  '<linearGradient id="plain" x1="0" y1="352" x2="0" y2="900" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#40262a"/><stop offset=".2" stop-color="#2d2230"/><stop offset=".45" stop-color="#1f2b46"/><stop offset="1" stop-color="#0c1528"/></linearGradient>' +
  '<radialGradient id="stud" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffe6a8"/><stop offset=".45" stop-color="#b98838"/><stop offset="1" stop-color="#4d3410"/></radialGradient>' +
  '<radialGradient id="vig" gradientUnits="userSpaceOnUse" cx="806" cy="448" r="760"><stop offset=".45" stop-color="#05060c" stop-opacity="0"/><stop offset="1" stop-color="#05060c" stop-opacity=".62"/></radialGradient>' +
  // Werkstoffe: Körnung mit Licht von links oben
  '<filter color-interpolation-filters="sRGB" id="grain" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="3" seed="3"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  .9 0 0 0 -.28"/><feComposite in2="SourceGraphic" operator="in"/><feBlend in2="SourceGraphic" mode="soft-light"/></filter>' +
  '<filter color-interpolation-filters="sRGB" id="brush" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".014 .04" numOctaves="4" seed="8" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="9" xChannelSelector="R" yChannelSelector="G" result="p"/><feColorMatrix in="n" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  .75 0 0 0 -.37" result="d"/><feComposite in="d" in2="p" operator="in" result="dd"/><feMerge><feMergeNode in="p"/><feMergeNode in="dd"/></feMerge></filter>' +
  '<filter color-interpolation-filters="sRGB" id="stone" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".05 .07" numOctaves="5" seed="14" result="n"/><feDiffuseLighting in="n" surfaceScale="1.250" diffuseConstant="1.200" lighting-color="#fff4e0" result="l"><feDistantLight azimuth="225" elevation="52"/></feDiffuseLighting><feBlend in="l" in2="SourceGraphic" mode="multiply" result="x"/><feComposite in="x" in2="SourceGraphic" operator="in"/></filter>' +
  '<filter color-interpolation-filters="sRGB" id="woodV" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".09 .0045" numOctaves="4" seed="21" result="n"/><feDiffuseLighting in="n" surfaceScale="1.700" diffuseConstant="1.250" lighting-color="#ffe9cc" result="l"><feDistantLight azimuth="200" elevation="50"/></feDiffuseLighting><feBlend in="l" in2="SourceGraphic" mode="multiply" result="x"/><feComposite in="x" in2="SourceGraphic" operator="in"/></filter>' +
  '<filter color-interpolation-filters="sRGB" id="woodH" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".0045 .09" numOctaves="4" seed="31" result="n"/><feDiffuseLighting in="n" surfaceScale="1.700" diffuseConstant="1.250" lighting-color="#ffe9cc" result="l"><feDistantLight azimuth="250" elevation="50"/></feDiffuseLighting><feBlend in="l" in2="SourceGraphic" mode="multiply" result="x"/><feComposite in="x" in2="SourceGraphic" operator="in"/></filter>' +
  '<filter color-interpolation-filters="sRGB" id="soft"><feGaussianBlur stdDeviation="7"/></filter></defs>';

// Mauer im Malstil der Landschaft: kantige, flächige Quader, oben im Abendrot des Pakts, unten im Mondlicht der Allianz
const mix = (a, b, t) => 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',') + ')';
function wall(x0, x1, y0, y1, seed) {
  const warm = [112, 62, 54], cool = [58, 76, 108], dark = [20, 14, 24], H = y1 - y0, rows = [[0, 34], [34, 76], [76, H]];
  srand(seed);
  let s = '<rect x="' + x0 + '" y="' + y0 + '" width="' + (x1 - x0) + '" height="' + H + '" fill="#17111c"/>';
  rows.forEach(([a, b], r) => {
    for (let x = x0 - R(0, 70); x < x1;) {
      const w = R(70, 150) * (r === 1 ? 1.25 : 1), t = [.12, .5, .88][r], k = R(.18, .4), l = x + 1.5, e = x + w - 1.5, u = y0 + a + 1.5, d = y0 + b - 1.5, m = R(.3, .7);
      const base = warm.map((v, i) => v + (cool[i] - v) * t), hi = r === 2 ? [96, 124, 164] : [186, 104, 76];
      const A = [l + R(0, 5), u + R(0, 2)], B = [e - R(0, 5), u + R(0, 2)], C = [e - R(0, 3), d - R(0, 2)], D = [l + R(0, 3), d - R(0, 2)], P = [l + w * m, u + (d - u) * R(.4, .7)];
      s += poly(mix(base, dark, k), [A, B, C, D]) + poly(mix(base, dark, k + .2), [D, P, C]) + poly(mix(base, dark, k + .1), [B, C, P]) + poly(mix(base, hi, r === 1 ? .04 : .16), [A, B, [B[0] - 5, B[1] + 4.5], [A[0] + 6, A[1] + 5]], 'opacity=".75"');
      x += w;
    }
  });
  return s + '<path fill="#e08a5a" opacity=".42" d="M' + x0 + ' ' + y0 + 'H' + x1 + 'v2.500H' + x0 + 'z"/><path fill="#0a0a14" opacity=".6" d="M' + x0 + ' ' + (y1 - 4) + 'H' + x1 + 'v5H' + x0 + 'z"/>';
}

// Eichenbohlen einer Leiste, flächig gemalt: oben wärmer, unten kühler
function bohlen(a, b, H, n, sd) {
  srand(sd); const w = (b - a) / n; let s = '<rect x="' + a + '" y="0" width="' + (b - a) + '" height="' + H + '" fill="#120b08"/>';
  for (let i = 0; i < n; i++) {
    const l = a + i * w + 1.2, e = l + w - 2.4, k = R(-6, 7), c = d => 'rgb(' + [82 + k + d * 1.3, 54 + k * .8 + d, 37 + k * .6 + d * .75].map(v => Math.round(Math.max(0, v))).join(',') + ')';
    s += '<path fill="' + c(0) + '" d="M' + f1(l) + ' 0H' + f1(e) + 'V' + H + 'H' + f1(l) + 'z"/>';
    for (let y = -R(0, 120); y < H;) { const h = R(120, 300), m = l + w * R(.25, .7); s += poly(c(R(5, 11)), [[l, y], [m, y + R(10, 40)], [m - R(-6, 8), y + h * .8], [l, y + h]]) + poly(c(-R(6, 13)), [[e, y + h * .2], [m + R(2, 8), y + h * .45], [e - R(1, 5), y + h * 1.05], [e, y + h]]); y += h; }
    for (let q = 0; q < 7; q++) { const x = R(l + 5, e - 5), y = R(0, H), h = R(50, 170); s += poly('#1d110b', [[x, y], [x + R(1.2, 2.4), y + h * .5], [x + R(-1, 1), y + h]], 'opacity="' + f1(R(.3, .7)) + '"'); }
    s += '<path fill="#a87a52" opacity=".22" d="M' + f1(l) + ' 0h1.600V' + H + 'h-1.600z"/>';
  }
  return s;
}
// Kriegsbanner: schwerer Stoff in Falten, Goldsaum; oben hängt es mit Schwalbenschwanz, unten hängt es an einer Stange
function banner(x0, x1, y0, y1, col, schwanz, sd) {
  srand(sd); const m = (x0 + x1) / 2, z = schwanz ? 24 : 0, id = 'bn' + x0 + y0, form = d => 'M' + (x0 + d) + ' ' + y0 + 'H' + (x1 - d) + 'V' + (y1 - d * (z ? 1.7 : 0)) + (z ? 'L' + m + ' ' + (y1 - z - d) : '') + 'L' + (x0 + d) + ' ' + (y1 - d * (z ? 1.7 : 0)) + 'z';
  let s = '<path fill="#000" opacity=".6" filter="url(#soft)" transform="translate(3 7)" d="' + form(0) + '"/><clipPath id="' + id + '"><path d="' + form(0) + '"/></clipPath><g clip-path="url(#' + id + ')"><rect x="' + x0 + '" y="' + y0 + '" width="' + (x1 - x0) + '" height="' + (y1 - y0) + '" fill="' + col[1] + '"/>';
  for (let x = x0 - R(0, 10), i = 0; x < x1; i++) { const w = R(15, 30), a = R(-5, 5), b = R(-6, 6); s += poly(col[i % 3 === 0 ? 0 : i % 3 === 1 ? 2 : 1], [[x, y0], [x + w, y0], [x + w * .8 + a, (y0 + y1) / 2], [x + w + b, y1], [x + b * .6, y1], [x + a, (y0 + y1) / 2]], 'opacity=".85"'); x += w; }
  s += '<path fill="#000" opacity=".3" d="M' + x0 + ' ' + y0 + 'H' + x1 + 'v9H' + x0 + 'z"/></g>';
  const saum = (d, w, c, o) => '<path fill="none" stroke="' + c + '" stroke-width="' + w + '" opacity="' + o + '" stroke-linejoin="miter" d="' + form(d) + '"/>';
  return s + saum(0, 2, '#170b08', .8) + saum(3.4, 4, '#8f6424', 1) + saum(3, 1.800, '#e6bb63', 1) + saum(8.500, 1, '#e6bb63', .5);
}
// Wappentier und Turm aus dem Spiel, als Goldstickerei ohne Schild
const stickerei = wp => { require('../js/engine.js'); require('../js/art.js'); return [...globalThis.NB.crest[wp].matchAll(/<path class="c-([ldk])" d="([^"]+)"\/>/g)].map(m => '<path fill="' + { l: '#e6bb63', d: '#a87628', k: '#2a120c' }[m[1]] + '" d="' + m[2] + '"/>').join(''); };
// Stange mit Knäufen
const stange = (x0, x1, y) => '<path fill="#000" opacity=".5" d="M' + x0 + ' ' + (y + 3) + 'H' + x1 + 'v7H' + x0 + 'z"/><path fill="#7d5519" d="M' + x0 + ' ' + (y - 4) + 'H' + x1 + 'v8H' + x0 + 'z"/><path fill="#e6bb63" d="M' + x0 + ' ' + (y - 3) + 'H' + x1 + 'v2.500H' + x0 + 'z"/>' + [x0, x1].map(x => poly('#e6bb63', [[x, y - 8], [x - 6, y], [x, y + 8]]) + poly('#9a6c26', [[x, y - 8], [x + 6, y], [x, y + 8]])).join('');
// Eingelassene Mulde mit Messingrand, Ecken gebrochen
const mulde = (x, y, w, h, c, fill = '#0f0a0c') => { const p = d => 'M' + (x + c) + ' ' + (y + d) + 'H' + (x + w - c) + 'L' + (x + w - d) + ' ' + (y + c) + 'V' + (y + h - c) + 'L' + (x + w - c) + ' ' + (y + h - d) + 'H' + (x + c) + 'L' + (x + d) + ' ' + (y + h - c) + 'V' + (y + c) + 'z';
  return '<path fill="' + fill + '" stroke="#120a07" stroke-width="8" d="' + p(0) + '"/><path fill="none" stroke="#7d5519" stroke-width="5" d="' + p(0) + '"/><path fill="none" stroke="#e6bb63" stroke-width="1.800" d="' + p(-1.2) + '"/><path fill="none" stroke="#000" stroke-width="6" opacity=".45" d="' + p(5) + '"/>'; };
const ring = (x, y, r) => '<circle cx="' + x + '" cy="' + y + '" r="' + (r + 5) + '" fill="#0f0a0c" stroke="#120a07" stroke-width="8"/><circle cx="' + x + '" cy="' + y + '" r="' + (r + 4) + '" fill="none" stroke="#7d5519" stroke-width="5"/><circle cx="' + x + '" cy="' + y + '" r="' + (r + 5) + '" fill="none" stroke="#e6bb63" stroke-width="1.800"/>';

// Handy quer (1852 × 856): Feld über die ganze Breite, an beiden Seiten je ein Streifen für Stapel, Ablagen und Knöpfe
function stage() {
  const W = 1852, H = 856, XR = W, w0 = 330, w1 = 440; KX = XR / (X1 - X0);
  const f = field(), top = w0 / (404 - 46), bot = (H - w1) / (900 - 490); KX = 1;
  let s = defs + '<clipPath id="ct"><rect x="0" y="0" width="' + XR + '" height="' + (w0 + 6) + '"/></clipPath><clipPath id="cb"><rect x="0" y="' + (w1 - 6) + '" width="' + XR + '" height="' + (H - w1 + 6) + '"/></clipPath>';
  const T0 = 202, T1 = 1698; // Trennlinien: nur dazwischen steht die Mauer
  s += '<clipPath id="mitte"><rect x="' + T0 + '" y="0" width="' + (T1 - T0) + '" height="' + H + '"/></clipPath><clipPath id="cm"><rect x="0" y="' + (w0 - 1) + '" width="' + XR + '" height="' + (w1 - w0 + 2) + '"/></clipPath>';
  const kx = (XR / (X1 - X0)).toFixed(4);
  s += '<rect width="' + W + '" height="' + H + '" fill="#140f1c"/><g filter="url(#brush)" transform="translate(' + -14 + ' 0) scale(1.0174 1.02)"><g clip-path="url(#ct)"><g transform="scale(' + kx + ' ' + top.toFixed(4) + ') translate(' + -X0 + ' -46)">' + f + '</g></g>';
  // Übergang vom Abendrot zum Mondblau: in der Mitte steht davor die Mauer, an den Seiten bleibt er sichtbar
  s += '<g clip-path="url(#cm)"><g transform="translate(0 ' + w0 + ') scale(' + kx + ' ' + ((w1 - w0) / 86).toFixed(4) + ') translate(' + -X0 + ' -404)">' + f + '</g></g>';
  s += '<g clip-path="url(#cb)"><g transform="translate(0 ' + w1 + ') scale(' + kx + ' ' + bot.toFixed(4) + ') translate(' + -X0 + ' -490)">' + f + '</g></g></g>';
  for (let c = 0; c < 9; c++) { const x = 204 + c * 166 + 3.8; for (const [y, col] of [[160, '255,196,150'], [443, '170,200,255']]) s += '<rect x="' + x + '" y="' + y + '" width="158.400" height="221" rx="12" fill="#05060c" opacity=".2"/><rect x="' + (x + 5) + '" y="' + (y + 5) + '" width="148.400" height="211" rx="9" fill="none" stroke="rgba(' + col + ',.15)" stroke-width="1.5"/>'; }
  s += '<g clip-path="url(#mitte)"><rect x="' + T0 + '" y="' + (w0 - 8) + '" width="' + (T1 - T0) + '" height="' + (w1 - w0 + 18) + '" fill="#000" opacity=".55" filter="url(#soft)"/>';
  s += '<g filter="url(#brush)">' + wall(T0, T1, w0, w1, 5) + '</g></g>';
  // Zwei Leisten: oben das rote Banner des Pakts, unten das blaue der Allianz, dazwischen in Mulden die gemeinsamen Stapel
  const rot = ['#7a2721', '#631c1a', '#491316'], blau = ['#264674', '#1c3860', '#142a4b'];
  s += '<g filter="url(#brush)">' + bohlen(-2, T0, H, 4, 11) + bohlen(T1, W + 2, H, 3, 17) + '</g>';
  s += '<path fill="#8a2a1c" opacity=".12" d="M0 0H' + T0 + 'V' + w0 + 'H0zM' + T1 + ' 0H' + W + 'V' + w0 + 'H' + T1 + 'z"/><path fill="#1d4a86" opacity=".14" d="M0 ' + w1 + 'H' + T0 + 'V' + H + 'H0zM' + T1 + ' ' + w1 + 'H' + W + 'V' + H + 'H' + T1 + 'z"/>';
  s += '<g filter="url(#brush)">' + banner(68, 194, -6, 252, rot, 1, 3) + banner(1708, 1840, -6, 292, rot, 1, 5) + banner(68, 194, 544, H + 10, blau, 0, 7) + banner(1708, 1840, 500, H + 10, blau, 0, 9) + '</g>' + stange(67, 195, 544) + stange(1706, 1842, 500);
  // Mit Goldfaden gestickte Plätze für die Ablagen
  for (const [y, wp] of [[14, 'horde'], [562, 'ally']])
    s += '<rect x="81" y="' + (y + 2) + '" width="101.500" height="143.500" rx="8" fill="#000" fill-opacity=".18" stroke="#e6bb63" stroke-opacity=".55" stroke-width="1.600" stroke-dasharray="7 4"/><g transform="translate(' + (131.5 - 32 * 1.4) + ' ' + (y + 73.5 - 33 * 1.4) + ') scale(1.4)" opacity=".62">' + stickerei(wp) + '</g>';
  s += mulde(68, 299, 127, 173, 12) + mulde(1710, 299, 127, 173, 12) + ring(131.5, 265, 26) + ring(131.5, 506, 26);
  // Messingleisten zum Feld hin
  for (const x of [T0, T1]) {
    const l = (w, c, o, dx = 0) => '<path fill="none" stroke="' + c + '" stroke-width="' + w + '" opacity="' + o + '" d="M' + (x + dx) + ' -5V' + (H + 5) + '"/>';
    s += '<g filter="url(#soft)">' + l(26, '#000', .6) + '</g>' + l(12, '#0f0908', 1) + l(8, '#7d5519', 1) + l(5, '#c8953f', 1, -.8) + l(1.8, '#ffe2a0', 1, -1.8);
  }
  return svg(W, H, s);
}
const svg = (w, h, inner) => '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' + inner + '</svg>';
const tex = (w, h, base, freq, scale, seedN, az, light, extra) => svg(w, h, '<defs><filter color-interpolation-filters="sRGB" id="t" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="' + freq + '" numOctaves="4" seed="' + seedN + '" stitchTiles="stitch" result="n"/><feDiffuseLighting in="n" surfaceScale="' + scale + '" diffuseConstant="1.150" lighting-color="' + light + '"><feDistantLight azimuth="' + az + '" elevation="55"/></feDiffuseLighting><feBlend in2="SourceGraphic" mode="multiply"/></filter></defs><rect width="' + w + '" height="' + h + '" fill="' + base + '" filter="url(#t)"/>' + (extra || ''));

const jobs = {
  feld: [1852, 856, 1.5, .8, stage],
  leder: [256, 128, 1.5, .8, () => tex(256, 128, '#6b432a', '.14', 2.2, 4, 235, '#fff0dc')],
  pergament: [256, 256, 1.5, .8, () => tex(256, 256, '#e8d5a8', '.05', .7, 9, 225, '#fffaf0')],
  stoff: [128, 128, 2, .8, () => { let g = ''; for (let i = 0; i < 128; i += 2) g += '<path stroke="#fff" stroke-opacity=".08" stroke-width="1" d="M' + (i + .5) + ' 0v128"/><path stroke="#000" stroke-opacity=".16" stroke-width="1" d="M0 ' + (i + .5) + 'h128"/>'; return tex(128, 128, '#8a8a8a', '.05', 1.6, 6, 225, '#ffffff', g); }]
};

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const only = process.argv.slice(2), b = await chromium.launch();
  await Promise.all(Object.entries(jobs).filter(([k]) => !only.length || only.includes(k)).map(async ([name, [w, h, dpr, q, fn]]) => {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
    await p.setContent('<style>*{margin:0}svg{display:block}</style>' + fn());
    const png = (await p.screenshot({ type: 'png' })).toString('base64');
    const webp = await p.evaluate(async ([src, q]) => { const i = new Image(); i.src = 'data:image/png;base64,' + src; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', q).split(',')[1]; }, [png, q]);
    const f = path.join(out, name + '.webp'); fs.writeFileSync(f, Buffer.from(webp, 'base64')); console.log(name, Math.round(fs.statSync(f).size / 1024) + ' KB'); await p.close();
  }));
  await b.close();
})();
