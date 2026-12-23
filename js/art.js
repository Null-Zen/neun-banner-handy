/* Neun Banner – Kartengrafik (SVG, alles selbst gezeichnet). Ein gemeinsamer Kartensatz für beide Seiten.
   Kantiges Relief: massive, kantige Formen aus wenigen Flächen. Das Licht kommt immer von links oben:
   linke Flächen hell, rechte dunkel. Die Farbtöne der Werkstoffe stehen im Stylesheet (.m Metall, .w Holz, .c Kartenfarbe, .g Gold). */
(function (root) {
  'use strict';
  const NB = root.NB;
  const P = (cls, d) => '<path class="' + cls + '" d="' + d + '"/>';
  // Motiv: dunkler Umriss aus denselben Flächen, darüber die Flächen, zuletzt feine Kerben und Glanzkanten
  const Z = (shapes, lines, ground) => '<svg viewBox="0 0 64 64" class="ico" aria-hidden="true">' +
    (ground === false ? '' : '<ellipse class="gs" cx="34" cy="61.5" rx="' + (ground || 22) + '" ry="2.6"/>') +
    '<g class="ol">' + shapes + '</g>' + shapes + (lines || '') + '</svg>';
  const K = d => P('k', d), HL = d => P('hl', d);
  const oct = (cx, cy, r, half) => {
    const pt = []; for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; pt.push((cx + r * Math.cos(a)).toFixed(1) + ' ' + (cy + r * Math.sin(a)).toFixed(1)); }
    // half: nur die rechte untere Schattenhälfte
    return half ? 'M' + pt[6] + 'L' + pt[7] + 'L' + pt[0] + 'L' + pt[1] + 'L' + pt[2] + 'z' : 'M' + pt.join('L') + 'z';
  };
  const dia = (cx, cy, r, w) => 'M' + cx + ' ' + (cy - r) + 'L' + (cx + (w || r)) + ' ' + cy + 'L' + cx + ' ' + (cy + r) + 'L' + (cx - (w || r)) + ' ' + cy + 'z';
  const diaR = (cx, cy, r, w) => 'M' + cx + ' ' + (cy - r) + 'L' + (cx + (w || r)) + ' ' + cy + 'L' + cx + ' ' + (cy + r) + 'z';
  const wheel = (cx, cy, r) => P('w1', oct(cx, cy, r)) + P('w2', oct(cx, cy, r, 1)) + P('m2', oct(cx, cy, r * 0.36));
  const spokes = (cx, cy, r) => K('M' + (cx - r) + ' ' + cy + 'h' + 2 * r + 'M' + cx + ' ' + (cy - r) + 'v' + 2 * r + 'M' + (cx - r * 0.7) + ' ' + (cy - r * 0.7) + 'l' + 1.4 * r + ' ' + 1.4 * r + 'M' + (cx + r * 0.7) + ' ' + (cy - r * 0.7) + 'l-' + 1.4 * r + ' ' + 1.4 * r);

  const UNITS = {
    // Bauer: Mistgabel, dahinter ein kleines Bündel Stroh
    1: Z(
      P('h1', 'M25 45l-6-6 5 .5-1.5-5 5 3.5 1.5-4 3 4v24h-9l3-12z') + P('h2', 'M39 45l6-6-5 .5 1.5-5-5 3.5-1.5-4-3 4v24h9l-3-12z') + P('c1', 'M26.5 47h5.5v4h-6.3z') + P('c2', 'M37.5 47H32v4h6.3z') +
      P('w1', 'M29.5 18h2.5v44h-2.5z') + P('w2', 'M32 18h3v44h-3z') +
      P('m1', 'M17 16l-2.5-8L17-3l1.5 11 2 5h9.3V3L32-3v22H20z') + P('m2', 'M47 16l2.5-8L47-3l-1.5 11-2 5h-9.3V3L32-3v22h12z'),
      K('M27 54l-1.5 7 M37 54l1.5 7') + HL('M16.4 5l.2 5 1.8 5 M31 3v10'), 13),
    // Wilderer: Langbogen mit aufgelegtem Pfeil
    2: Z(
      P('w1', 'M22 1l6 3 9 9 4 13v6h-6v-5l-4-10-8-9z') + P('w2', 'M41 32v6l-4 13-9 9-6 3 1-6 8-9 4-10v-6z') + P('w3', 'M21 0l5 2-4 5z M21 64l5-2-4-5z') +
      P('c1', 'M34 24h7l1 8h-8z') + P('c2', 'M34 32h8l-1 8h-7z') +
      P('w3', 'M9 30.6h41v2.8H9z') + P('m1', 'M47 32v-7l14 7z') + P('m2', 'M47 32v7l14-7z') +
      P('c1', 'M2 25h8l5 7H7z') + P('c2', 'M7 32h8l-5 7H2z'),
      P('n', 'M22.5 4L8 32l14.5 28') + K('M34 28h7.5 M34 36h7.5 M49 32h10') + HL('M25.5 4.5l9 9 4 12'), 15),
    // Plünderer: Morgenstern – kurzer Griff, Kette und schwere Stachelkugel
    3: Z(
      P('w1', 'M9 61L27 12L24.4 11L6.4 60z') + P('w2', 'M9 61L27 12L29.6 13L11.6 62z') + P('g1', 'M8.6 62L10.1 58.1L6.3 56.7L4.9 60.6z') + P('g2', 'M8.6 62L10.1 58.1L13.8 59.4L12.4 63.4z') + P('c1', 'M11.5 54.1L18 36.5L14.9 35.4L8.4 53z') + P('c2', 'M11.5 54.1L18 36.5L21.1 37.6L14.6 55.3z') + P('m1', 'M25.2 16.9L27.7 10L24 8.7L21.4 15.5z') + P('m2', 'M25.2 16.9L27.7 10L31.5 11.4L29 18.3z') +
      P('m2', oct(31, 7.5, 3.6) + oct(37, 8.5, 3.6) + oct(41.5, 13, 3.6) + oct(44, 19, 3.6)) + P('d', oct(31, 7.5, 1.4) + oct(37, 8.5, 1.4) + oct(41.5, 13, 1.4) + oct(44, 19, 1.4)) +
      P('m1', 'M36 37L26 41L36 45zM41.5 31.8L31.6 27.6L35.8 37.5zM49 32L45 22L41 32z') + P('m3', 'M54 45L64 41L54 37zM48.5 50.2L58.4 54.4L54.2 44.5zM41 50L45 60L49 50zM35.8 44.5L31.6 54.4L41.5 50.2zM54.2 37.5L58.4 27.6L48.5 31.8z') +
      P('m2', oct(45, 41, 12)) + P('m3', oct(45, 41, 12, 1)) + P('m1', 'M37 38l4-6 6-2 1 5-5 6-5 1z'),
      K('M10.5 50.5l6 2.2 M12.5 45l6 2.2 M14.5 39.5l6 2.2') + HL('M37.5 36l3-3.8'), 24),
    // Söldner: breites Schwert vor dem Schild
    4: Z(
      P('c1', 'M10 14l22-6v52L16 46l-6-14z') + P('c2', 'M54 14L32 8v52l16-14 6-14z') + P('m3', 'M10 14l22-6 22 6-1 4-21-5.5-21 5.5z') +
      P('m1', 'M27 14h5v50l-5-9z') + P('m2', 'M32 14h5v41l-5 9z') +
      P('g1', 'M17 13l4-3h11v6H20z') + P('g2', 'M47 13l-4-3H32v6h12z') + P('w1', 'M29.5 3H32v8h-2.5z') + P('w2', 'M32 3h2.5v8H32z') + P('g1', 'M32-3v7l-4-3.5z') + P('g2', 'M32-3v7l4-3.5z'),
      K('M32 18v36 M15 23l8 4 M49 23l-8 4 M16 34l7 5 M48 34l-7 5') + HL('M28.2 17v37'), 14),
    // Berserker: Doppelaxt mit gestuften Blättern
    5: Z(
      P('w1', 'M29 5h3v57h-3z') + P('w2', 'M32 5h3v57h-3z') +
      P('m1', 'M29 13l-9-3-7-8-7 8-2 10 2 10 7 8 7-8 9-3z') + P('m2', 'M35 13l9-3 7-8 7 8 2 10-2 10-7 8-7-8-9-3z') +
      P('m2', 'M4 20h9v18l-7-8z M20 20h9v7l-9 3z') + P('m3', 'M60 20h-9v18l7-8z M44 20h-9v7l9 3z') +
      P('g1', 'M26 11h6v18h-6z') + P('g2', 'M32 11h6v18h-6z') + P('m1', 'M32-2v9h-4z') + P('m2', 'M32-2v9h4z') +
      P('c1', 'M28 40h4v12h-4z') + P('c2', 'M32 40h4v12h-4z') + P('g1', 'M27 58h5v5z') + P('g2', 'M37 58h-5v5z'),
      K('M17 9v22 M47 9v22 M32 15l3 5-3 5-3-5z M28 44h8 M28 48h8') + HL('M12.5 5l-5.5 6-1.5 8'), 11),
    // Assassine: zwei gekreuzte Dolche mit breiten Klingen, Griffe in der Kartenfarbe
    6: Z(
      '<g class="ol">' + P('m1', 'M40.5 20.8L36.8 17.5L34.1 21.8L15.1 39.7L11.4 45.8L6.9 59.1z') + P('m2', 'M40.5 20.8L44.3 24.1L40.4 27.3L25 48.5L19.5 52.9L6.9 59.1z') + P('c1', 'M53.7 5.8L51.7 4L45.7 9.4L41.2 16.1L43.2 17.8z') + P('c2', 'M53.7 5.8L55.7 7.5L51.1 14.1L45.1 19.5L43.2 17.8z') + P('g1', 'M43.5 17.4L36.7 11.5L36.1 7.6L32.4 11L33.8 16.3L39.9 21.5z') + P('g2', 'M43.5 17.4L50.2 23.3L54.2 23.4L51.2 27.5L45.9 26.8L39.9 21.5z') + P('g1', 'M58 0.9L53 -0.1L50.7 2.5L52.7 6.9z') + P('g2', 'M58 0.9L59.6 5.7L57.3 8.3L52.7 6.9z') + '</g>' + P('m1', 'M40.5 20.8L36.8 17.5L34.1 21.8L15.1 39.7L11.4 45.8L6.9 59.1z') + P('m2', 'M40.5 20.8L44.3 24.1L40.4 27.3L25 48.5L19.5 52.9L6.9 59.1z') + P('c1', 'M53.7 5.8L51.7 4L45.7 9.4L41.2 16.1L43.2 17.8z') + P('c2', 'M53.7 5.8L55.7 7.5L51.1 14.1L45.1 19.5L43.2 17.8z') + P('g1', 'M43.5 17.4L36.7 11.5L36.1 7.6L32.4 11L33.8 16.3L39.9 21.5z') + P('g2', 'M43.5 17.4L50.2 23.3L54.2 23.4L51.2 27.5L45.9 26.8L39.9 21.5z') + P('g1', 'M58 0.9L53 -0.1L50.7 2.5L52.7 6.9z') + P('g2', 'M58 0.9L59.6 5.7L57.3 8.3L52.7 6.9z') +
      '<g class="ol">' + P('m1', 'M23.5 20.8L27.2 17.5L29.9 21.8L48.9 39.7L52.6 45.8L57.1 59.1z') + P('m2', 'M23.5 20.8L19.7 24.1L23.6 27.3L39 48.5L44.5 52.9L57.1 59.1z') + P('c1', 'M10.3 5.8L12.3 4L18.3 9.4L22.8 16.1L20.8 17.8z') + P('c2', 'M10.3 5.8L8.3 7.5L12.9 14.1L18.9 19.5L20.8 17.8z') + P('g1', 'M20.5 17.4L27.3 11.5L27.9 7.6L31.6 11L30.2 16.3L24.1 21.5z') + P('g2', 'M20.5 17.4L13.8 23.3L9.8 23.4L12.8 27.5L18.1 26.8L24.1 21.5z') + P('g1', 'M6 0.9L11 -0.1L13.3 2.5L11.3 6.9z') + P('g2', 'M6 0.9L4.4 5.7L6.7 8.3L11.3 6.9z') + '</g>' + P('m1', 'M23.5 20.8L27.2 17.5L29.9 21.8L48.9 39.7L52.6 45.8L57.1 59.1z') + P('m2', 'M23.5 20.8L19.7 24.1L23.6 27.3L39 48.5L44.5 52.9L57.1 59.1z') + P('c1', 'M10.3 5.8L12.3 4L18.3 9.4L22.8 16.1L20.8 17.8z') + P('c2', 'M10.3 5.8L8.3 7.5L12.9 14.1L18.9 19.5L20.8 17.8z') + P('g1', 'M20.5 17.4L27.3 11.5L27.9 7.6L31.6 11L30.2 16.3L24.1 21.5z') + P('g2', 'M20.5 17.4L13.8 23.3L9.8 23.4L12.8 27.5L18.1 26.8L24.1 21.5z') + P('g1', 'M6 0.9L11 -0.1L13.3 2.5L11.3 6.9z') + P('g2', 'M6 0.9L4.4 5.7L6.7 8.3L11.3 6.9z'),
      K('M11 11.1L16.5 8.3M13.3 13.8L18.8 10.9M15.6 16.4L21.1 13.6M48.5 7.2L52 12.2M46.2 9.8L49.7 14.9M43.9 12.4L47.4 17.5'), 24),
    // Balliste: Torsionsgeschütz von der Seite auf einem Fahrgestell
    7: Z(
      P('w2', 'M23 28h9v16h-9z') + P('w3', 'M28 28h4v16h-4z') +
      P('w1', 'M3 42h58v4H3z') + P('w3', 'M3 46h58v3H3z') +
      P('w1', 'M4 35L48 9l2.5 4L6.5 39z') + P('w2', 'M6.5 39l44-26 2 3.5-44 26z') +
      P('m1', 'M37 9l5-3 12 20-5 3z') + P('m2', 'M42 6l3-1.8 12 20-3 1.8z') +
      P('w1', 'M41 8L27 0l-2 3.5L39 12z') + P('w2', 'M53 25l-3 15 4 1 4-14z') +
      P('m3', 'M12 30.5L52 7l1.2 2L13 32.5z') + P('m1', 'M52 4l11-3-8 6z') + P('m2', 'M55 7l8-6-5 10z') + P('c1', 'M8 31l6-3.5 1.5 2.5-6 4z') + P('c2', 'M10 34l6-3.5 1.2 2-6 4z') +
      wheel(15, 54, 8.5) + wheel(47, 54, 8.5),
      P('n', 'M26 2L13 32l39 8') + spokes(15, 54, 7) + spokes(47, 54, 7) + HL('M5 35.5L47 10.6 M4 43h55'), 27),
    // Kavallerie: Pferdekopf im Profil, Stirn und Hals gepanzert, Mähne und Zaumzeug in der Kartenfarbe
    8: Z(
      P('c1', 'M38 7l7-7 9 6-1 4 8 6-1 4 6 9-2 4 3 10-9 2-18-26z') + P('c2', 'M53 10l8 6-1 4 6 9-2 4 3 10-9 2-9-22z') +
      P('w3', 'M42 9l4-9 3 11z') +
      P('w1', 'M33 32l12-22 9 12 5 16 1 24H25l5-12z') + P('w2', 'M40 36l5-26 9 12 5 16 1 24H38z') +
      P('m1', 'M43 11l5 2 7 10-13 7-3-8z') + P('m2', 'M42 30l13-7 4 12-16 5z') + P('m2', 'M43 40l16-5 1 13-18 3z') + P('m3', 'M50 20l5 3 5 13 0 12-6 1-2-14z') +
      P('w1', 'M33 7l9 3 3 12-3 12-8 6-10 2-7 6-3 4-7-1-4-6 2-7 13-17z') + P('w2', 'M45 22l-3 12-8 6-10 2-7 6-3 4-7-1 1-3 7-2 9-8 12-6z') +
      P('w1', 'M33 9l2-11 6 7 1 6z') + P('w3', 'M35-2l6 7 1 6-4-2z') +
      P('m1', 'M32 8l10 3-1 9-9 6-13 14-8 3-8 0 2-5 13-17z') + P('m2', 'M42 11l-1 9-9 6-13 14-8 3-4 0 12-10 14-17 6-7z') +
      P('c1', 'M11 29l4-5 9 15-3 3-4-1z') + P('c1', 'M38 20l4-1-3 17-4 3z') + P('c2', 'M21 38l15-5 0 3.5-14 5z') +
      P('g1', 'M33.5 9.5l3.5 3.5-3 4-3.5-3.5z') + P('g1', oct(37, 35, 3)) + P('g1', oct(20, 39.5, 2.6)) +
      P('g1', 'M24 55h37v3H23z') + P('c1', 'M23 58h20v5H21z') + P('c2', 'M43 58h18v5H43z'),
      P('d', 'M28.5 20l5.5-2-1 4-4 1z M7 41l3-1.5 0 2.5-2.5 1.2z') + K('M9 47.5l6-1 M45 22l9-4 M46 33l12-5 M45 46l14-4') + HL('M30.5 9.5L17 24.5 6 38'), 23),
    // Zauberin: Stab mit schwebendem Kristall in der Mondschale
    9: Z(
      P('w1', 'M29.5 34h2.5v28h-2.5z') + P('w2', 'M32 34h2.5v28H32z') +
      P('g1', 'M13 4l3 11 6 8 10 4v9l-9-2-9-8-4-11z') + P('g2', 'M51 4l-3 11-6 8-10 4v9l9-2 9-8 4-11z') +
      P('g1', 'M27 36h5v5h-3z') + P('g2', 'M37 36h-5v5h3z') +
      P('c0', 'M32-2v14h-8z') + P('c1', 'M24 12h8v14z M32-2l8 14h-8z') + P('c2', 'M40 12h-8v14z') +
      P('c1', dia(10, 40, 5, 3.5) + dia(54, 40, 5, 3.5) + dia(18, 53, 3.5, 2.5) + dia(46, 53, 3.5, 2.5)) + P('c2', diaR(10, 40, 5, 3.5) + diaR(54, 40, 5, 3.5) + diaR(18, 53, 3.5, 2.5) + diaR(46, 53, 3.5, 2.5)) +
      P('g1', 'M27 59h5v4h-7z') + P('g2', 'M37 59h-5v4h7z'),
      K('M29.5 46h5 M29.5 52h5') + HL('M14.5 8l3 7.5 5.5 7'), 12),
    // Tribok: A-Gestell mit Wurfarm, Gegengewicht und Stein in der Schlinge
    10: Z(
      P('w2', 'M37 18h5l12 40h-6z') + P('w1', 'M37 18h-5L16 58h6z') + P('w2', 'M37 18l4 0-16 40h-3z') +
      P('w3', 'M25 42h24l1.5 4H23.5z') +
      P('w1', 'M4 57h56v3H4z') + P('w3', 'M4 60h56v3H4z') +
      P('w1', 'M3-1l55 23-1.3 3L2 2z') + P('w2', 'M2 2l54.7 23-1.2 3L3 6z') +
      P('m2', 'M50 28h13l-1 17-3 3h-6l-3-3z') + P('m1', 'M46 28h6v20l-5-3z') + P('m3', 'M46 28h17v3H46z') +
      P('m2', oct(39, 18.5, 4)) + P('m1', oct(12, 25, 6)) + P('m2', oct(12, 25, 6, 1)) +
      P('c1', 'M33 8V-3l-14 4 6 3-5 4z') + P('w3', 'M33-4h1.6v16H33z'),
      P('n', 'M4 4l4 16 M4 4l13 17') + K('M46 35h16 M46 41h16 M28 57l4-8 M49 57l-2-7') + HL('M6 1l50 21 M5 57.7h54'), 27),
  };

  // Taktikmotive: vergoldetes Relief (bleibt liegen) oder versilbertes Relief (Sofort-Effekt)
  const GLAS = P('g1', 'M4 43L6.7 41L4 37.3L1.3 39.3z') + P('g3', 'M4 43L6.7 41L9.4 44.7L6.7 46.7z') + P('g0', 'M6.7 41L22.4 29.4L20.3 26.7L4.7 38.3z') + P('g2', 'M6.7 41L22.4 29.4L24.4 32.1L8.7 43.7z') + P('g1', 'M21.3 30.2L24.5 27.8L21.3 23.5L18.1 25.9z') + P('g3', 'M21.3 30.2L24.5 27.8L27.7 32.1L24.5 34.5z') + P('g0', 'M24.5 27.8L39.6 16.6L36.7 12.7L21.6 23.9z') + P('g2', 'M24.5 27.8L39.6 16.6L42.6 20.5L27.4 31.7z') + P('g1', 'M38.6 17.4L41.8 15L37.6 9.4L34.4 11.8z') + P('g3', 'M38.6 17.4L41.8 15L46 20.6L42.7 23z') + P('g0', 'M41.8 15L56.4 4.2L52 -1.7L38 9.9z') + P('g2', 'M41.8 15L56.4 4.2L60.8 10.1L45.6 20.1z') + P('g1', 'M55.3 5L59.1 2.2L54 -4.7L50.2 -1.9z') + P('g3', 'M55.3 5L59.1 2.2L64.2 9.1L60.4 11.9z');
  const TAC = {
    // König: Zackenkrone, Bart, Pelzkragen und Umhang
    leaderA: Z(
      P('r1', 'M4 63l5-18 12-6h11v24z') + P('r2', 'M60 63l-5-18-12-6H32v24z') +
      P('g0', 'M14 41l9-6 9 9v9L15 49z') + P('g2', 'M50 41l-9-6-9 9v9l17-4z') +
      P('g1', 'M21 17h11v19l-8-3-3-6z') + P('g2', 'M43 17H32v19l8-3 3-6z') +
      P('g2', 'M21 25l5 4h6v20l-7-7-4-9z') + P('g3', 'M43 25l-5 4h-6v20l7-7 4-9z') +
      P('g0', 'M18 18V3l7 7 7-11v19z') + P('g1', 'M46 18V3l-7 7-7-11v19z') + P('g2', 'M18 14h14v4H18z') + P('g3', 'M46 14H32v4h14z') + P('r0', dia(32, 9, 3.5, 2.5)),
      P('d', 'M24.5 22h5v2h-5z M34.5 22h5v2h-5z M29 32h6l-1 1.5h-4z') + K('M32 24v5 M28 35l1 7 M36 35l-1 7 M20 45l-2 5 M27 46v5 M44 45l2 5 M37 46v5 M32 54v9 M12 50l3 13 M52 50l-3 13'), 26),
    // Königin: Stirnreif mit Juwel, langes Haar, Halskette
    leaderB: Z(
      P('g2', 'M18 16l5-5h9v36H16l-3-9 4-10z') + P('g3', 'M46 16l-5-5h-9v36h16l3-9-4-10z') +
      P('r1', 'M7 63l6-15 9-6 10 7v14z') + P('r2', 'M57 63l-6-15-9-6-10 7v14z') +
      P('g0', 'M28 34h4v14l-9-5z') + P('g1', 'M36 34h-4v14l9-5z') +
      P('g0', 'M24 16h8v23l-6-5-2-8z') + P('g1', 'M40 16h-8v23l6-5 2-8z') +
      P('g2', 'M22 16l10-3v5l-9 8z') + P('g3', 'M42 16l-10-3v5l9 8z') +
      P('g0', 'M19 15l-1-8 5 3 3-6 3 5 3-9v15l-6 1z') + P('g1', 'M45 15l1-8-5 3-3-6-3 5-3-9v15l6 1z') + P('r0', dia(32, 10, 3.5, 2.4) + dia(32, 52, 3.5, 2.6)),
      P('d', 'M26.5 24h4v1.8h-4z M33.5 24h4v1.8h-4z M30 32.5h4l-1 1.4h-2z') + K('M18 28l-2 12 M46 28l2 12 M21 26v14 M43 26v14 M23 44l9 5 9-5 M32 56v7 M19 52l3 11 M45 52l-3 11'), 25),
    // Ritter: Oberkörper im Plattenharnisch, der Arm nach außen gestreckt, das Schwert aufrecht in der Faust
    cavalry: Z(
      '<g transform="translate(7.2 6.3) scale(.9)">' + 
      P('r1', 'M24 26L14 40l-3 23h26V26z') + P('r2', 'M50 26l11 13 4 24H37V26z') +
      P('g2', 'M53 38l8-1 2 13-2 13h-9l1-12z') + P('g3', 'M58 37.5l3-.5 2 13-2 13h-4z') +
      P('g0', 'M37 25l-13 3-2 12 4 13-1 10h12z') + P('g2', 'M37 25l13 3 2 12-4 13 1 10H37z') +
      P('r1', 'M37 34l-6 7 6 9z') + P('r2', 'M37 34l6 7-6 9z') + P('g3', 'M25.5 54h23l.5 4H25z') + '</g>' +
      '<g class="ol">' + P('g1', 'M20 36l9 3-3 9-7 6-6-7z') + P('g2', 'M29 39l-3 9-7 6-3-3.5 8-6 2-7z') + P('g0', 'M14 43.5l6 6.5-6 6.5-4-10z') + P('g2', 'M20 50l-6 6.5-1.5-3.5 5.5-5.200z') + '</g>' + P('g1', 'M20 36l9 3-3 9-7 6-6-7z') + P('g2', 'M29 39l-3 9-7 6-3-3.5 8-6 2-7z') + P('g0', 'M14 43.5l6 6.5-6 6.5-4-10z') + P('g2', 'M20 50l-6 6.5-1.5-3.5 5.5-5.200z') +
      P('m1', 'M8-8l-3.5 6v43H8z') + P('m2', 'M8-8l3.5 6v43H8z') +
      P('g1', 'M-1 40.5h9V45H0z') + P('g2', 'M17 40.5H8V45h8z') + P('w2', 'M6.2 45h3.6v15H6.2z') + P('g1', oct(8, 61, 3.2)) +
      '<g class="ol">' + P('g0', 'M3.6 46H12.6V47.7H3.6zM3.6 48.9H13.2V50.6H3.6zM3.6 51.8H13V53.5H3.6zM3.6 54.7H12.2V56.4H3.6z') + P('g1', 'M3.6 47.7H12.6V48.9H3.6zM3.6 50.6H13.2V51.8H3.6zM3.6 53.5H13V54.7H3.6zM3.6 56.4H12.2V57.6H3.6z') + P('g2', 'M11 46L13.6 46.8V48.2L11 48.9zM11.6 48.9L14.2 49.7V51.1L11.6 51.8zM11.4 51.8L14 52.6V54L11.4 54.7zM10.6 54.7L13.2 55.5V56.9L10.6 57.6z') + P('g1', 'M4.5 46L2.6 47.3v9L4.5 57.6z') + '</g>' + P('g0', 'M3.6 46H12.6V47.7H3.6zM3.6 48.9H13.2V50.6H3.6zM3.6 51.8H13V53.5H3.6zM3.6 54.7H12.2V56.4H3.6z') + P('g1', 'M3.6 47.7H12.6V48.9H3.6zM3.6 50.6H13.2V51.8H3.6zM3.6 53.5H13V54.7H3.6zM3.6 56.4H12.2V57.6H3.6z') + P('g2', 'M11 46L13.6 46.8V48.2L11 48.9zM11.6 48.9L14.2 49.7V51.1L11.6 51.8zM11.4 51.8L14 52.6V54L11.4 54.7zM10.6 54.7L13.2 55.5V56.9L10.6 57.6z') + P('g1', 'M4.5 46L2.6 47.3v9L4.5 57.6z') +
      '<g transform="translate(7.2 6.3) scale(.9)">' + 
      P('g0', 'M28 25l-13 2-6 9 4 5 14-3z') + P('g2', 'M9 36l18-3 0 5-14 3z') + P('g2', 'M46 25l13 2 6 9-4 5-14-3z') + P('g3', 'M65 36l-18-3 0 5 14 3z') +
      P('g1', 'M30 22h7v10l-9-4z') + P('g3', 'M44 22h-7v10l9-4z') +
      P('r1', 'M38-7l-9 1-7 6-2 9 6-5 12-4z') + P('r2', 'M38-7l8 3 5 7-5-1-8-2z') +
      P('g0', 'M37-2l-9 3-2 6v13l11 8z') + P('g2', 'M37-2l9 3 2 6v13l-11 8z') + P('g1', 'M35-3h4v30l-2 1.5-2-1.5z') + P('g2', 'M25 7.5h24v2.6H25z') + '</g>',
      '<g transform="translate(7.2 6.3) scale(.9)">' + P('d', 'M27.5 10.1h7.5v2.8h-7.5z M39 10.1h7.5v2.8H39z M29 17h1.8v1.8H29z M32 18.5h1.8v1.8H32z M29 20.5h1.8v1.8H29z M43.2 17H45v1.8h-1.8z M40.2 18.5H42v1.8h-1.8z M43.2 20.5H45v1.8h-1.8z') +
      K('M57 50l5-1 M27 58v5 M47 58v5') + HL('M28 2.5l-.8 4.5 M15.5 28.5l-4.5 7') + '</g>' + K('M8-4v43 M4 48.9H13.4 M4 51.8H13.4 M4 54.7H13.4') + HL('M5.8-1v37'), false),
    // Knappe: junger Schildträger hinter einem großen Wappenschild
    shield: Z(
      P('g3', 'M8 40l10-7h28l10 7-4 16H12z') +
      P('g2', 'M22 12l10-6v24H20z') + P('g3', 'M42 12L32 6v24h12z') +
      P('g0', 'M24 15h8v18l-6-4-2-6z') + P('g1', 'M40 15h-8v18l6-4 2-6z') +
      P('g2', 'M20 20V9l6-6h6v14l-8 1v5z') + P('g3', 'M44 20V9l-6-6h-6v14l8 1v5z') +
      P('g1', 'M12 31l20-3v36L17 53l-5-10z') + P('g2', 'M52 31l-20-3v36l15-11 5-10z') +
      P('r1', 'M15.5 34l16.5-2.5V59L20 51l-4.5-9z') + P('r2', 'M48.5 34L32 31.5V59l12-8 4.5-9z') +
      P('g0', 'M32 35v18l-3-6-7-3 7-3z') + P('g2', 'M32 35v18l3-6 7-3-7-3z'),
      P('d', 'M26 21h3.6v2H26z M34.4 21H38v2h-3.6z') + K('M26 5l-2 9 M38 5l2 9 M32 3v11') + HL('M13.3 32.2L31 29.6'), 24),
    // Nebel: Tannen und ein Wachturm versinken in Nebelbänken, darüber der Mond
    fog: Z(
      P('g0', 'M50-2l-8 3-4 8 3 9 8 4 6-2-6-3-3-7 1-7z') +
      P('g2', 'M25 60V14h-3V6h4v3h3V6h4v3h3V6h4v8h-3v46z') + P('g3', 'M31 60V9h2V6h0v3h3V6h4v8h-3v46z') +
      P('g2', 'M12 14l7 12h-3l5 9h-3l5 10H1l5-10H3l5-9H5z') + P('g3', 'M12 14l7 12h-3l5 9h-3l5 10H12z') +
      P('g2', 'M51 25l6 10h-3l5 8h-3l5 9H41l5-9h-3l5-8h-3z') + P('g3', 'M51 25l6 10h-3l5 8h-3l5 9H51z'), // Nebelbänke ohne Umriss, nach vorn heller
      P('f2', 'M-3 41l9-4 13 2 10-3 14 3 12-3 12 4-9 4-15-1-12 3-14-3-11 2z') + P('d', 'M29.5 20h3v6h-3z') +
      P('f1', 'M-1 50l12-5 11 3 13-4 12 3 9-2 11 4-10 5-12-1-14 3-13-3-9 2z') + P('f0', 'M-4 58l10-5 14 2 12-4 13 4 10-3 12 5-9 5-14-1-11 2-15-2-12 1z'), false),
    // Unterholz: vornüber geneigte Fahne in Dornenranken, das Tuch bleibt frei
    mud: Z(
      '<g transform="translate(-8 0) rotate(15 32 60)">' + P('g1', 'M29 7h3v55h-3z') + P('g3', 'M32 7h3v55h-3z') + P('g0', 'M32-2l4 6-4 5-4-5z') +
      P('r1', 'M35 8h12l12-2-6 10 6 9-12 1H35z') + P('r2', 'M47 8l12-2-6 10 6 9-12 1z') + P('g1', 'M35 23.5h12l9.5-1.6 2.5 3.1-12 1H35z') + '</g>',
P('t2', 'M8.2 56.2L16.7 57.6L11.7 52.3zM10.9 49.6L8.5 41.3L14.3 45.8zM17.1 46.3L25.6 47.7L20.5 42.4zM25.4 40.8L33.9 39.2L29.0 44.6zM28.3 47.4L26.2 55.8L31.9 51.2zM34.8 50.7L43.2 49.0L38.3 54.5zM43.5 55.9L52.0 57.4L47.0 52.1zM46.4 49.1L44.0 40.8L49.8 45.3zM52.8 45.5L61.3 47.0L56.3 41.7z') + P('v0', 'M-1 53L5 58 22 39 40 58 58 38 66 46') + P('v2', 'M-1 53L5 58 22 39 40 58 58 38 66 46') +
      P('t0', 'M-3.6 44.9L-5.0 36.4L0.3 41.5zM0.4 44.6L8.6 47.0L4.2 41.2zM1.1 40.8L-0.3 32.2L5.0 37.3zM7.7 41.7L5.3 50.0L11.2 45.5zM14.2 45.3L22.7 43.8L17.6 49.1zM17.0 52.1L14.7 60.4L20.5 55.9zM25.7 54.5L23.5 46.1L29.2 50.7zM32.1 51.2L40.5 52.9L35.7 47.4zM35.0 44.6L32.9 36.3L38.6 40.8zM43.4 42.3L41.3 50.6L47.0 46.0zM49.6 45.3L58.1 43.6L53.2 49.1zM52.3 51.6L50.1 60.0L55.8 55.4z') + P('v0', 'M-3 46L6 38 24 58 42 39 59 57 66 50') + P('v1', 'M-3 46L6 38 24 58 42 39 59 57 66 50') + P('v3', 'M-3 44.7L6 36.7 24 56.7 42 37.7 59 55.7'), false),
    // Kundschafter: Fernrohr über einer Faltkarte mit Weg und Ziel
    scout: Z(
      P('k1', 'M2 29l19-6v35L2 64z') + P('k3', 'M21 23l21 6v35l-21-6z') + P('k2', 'M42 29l20-6v35l-20 6z'),
      P('kl', 'M6 38l5-6 3 4 3-2 2 4z M26 34l4-4 3 6z') + P('kr', 'M7 55q6-7 12-5t10 2 9 3 6-4 6-7') + P('r0', 'M48.5 36.5l2.3-.7 2.7 3.5 2.7-5 2.3-.7-3.7 6.8 3.7 4.7-2.3.7-2.7-3.5-2.7 5-2.3.7 3.7-6.8z') +
      '<g class="ol">' + GLAS + '</g>' + GLAS + HL('M9 36.2l10.5-7.8 M23 24.6l12-8.9 M41 9l11-8'), false),
    // Fernrohr allein, als Symbol zum Aussenden
    glas: Z('<g transform="translate(-.7 11)">' + GLAS + '</g>', '<g transform="translate(-.7 11)">' + HL('M9 36.2l10.5-7.8 M23 24.6l12-8.9 M41 9l11-8') + '</g>', false),
    // Portal: gemauerter Torbogen, darin Licht und ein Pfeil hinaus
    redeploy: Z(
      P('p1', 'M15 61V28l17-14v47z') + P('p2', 'M49 61V28L32 14v47z') +
      P('g1', 'M4 61V26l8-13 13-8 7-1v11l-9 4-7 11v31z') + P('g3', 'M60 61V26l-8-13-13-8-7-1v11l9 4 7 11v31z') +
      P('g0', 'M27 1h10l-2 16h-6z') + P('g2', 'M32 1h5l-2 16h-3z') + P('g1', 'M1 58h17v5H1z') + P('g3', 'M46 58h17v5H46z') +
      P('g0', 'M20 37h14v-8l12 12H20z') + P('g2', 'M20 41h26L34 53v-8H20z'),
      K('M4 46h12 M4 35h12 M7 23l11 5 M15 11l8 9 M60 46H48 M60 35H48 M57 23l-11 5 M49 11l-8 9') + HL('M5.3 26.5l7.5-12.2 12.5-7.7'), 28),
    // Bannspruch: abwehrende Hand im Bannring
    deserter: Z(
      '<path class="g1" fill-rule="evenodd" d="' + oct(32, 32, 32) + oct(32, 32, 25) + '"/>' + '<path class="g3" d="M44.3 2.4L61.6 19.8V44.2L44.3 61.6 41.6 55.1 55.1 41.6V22.4L41.6 8.9z"/>' +
      P('g0', 'M19 24l4-1 2 9V15l4-1 1 16 2-18h0v40H26l-5-9z') + P('g2', 'M32 12h3l1 18 3-15 3 1-1 17 3-7 3 1-3 14-5 11H32z') + P('r0', dia(33, 40, 5, 4)),
      P('d', dia(32, 3.5, 1.8) + dia(32, 60.5, 1.8) + dia(3.5, 32, 1.8) + dia(60.5, 32, 1.8) + dia(12, 12, 1.6) + dia(52, 12, 1.6) + dia(12, 52, 1.6) + dia(52, 52, 1.6)) +
      K('M29.8 29v5 M36 29v5 M41 32l-1 4 M25 31v4') + HL('M20.2 4L4 20.2v23.6'), false),
    // Bestechung: offene, beschlagene Truhe voller Münzen
    traitor: Z(
      P('g2', 'M7 20L12 5l5-4h30l5 4 5 15z') + P('g3', 'M32 1h15l5 4 5 15H32z') + P('d', 'M11 20l4-11h34l4 11z') +
      P('y1', oct(18, 23, 6.5) + oct(32, 19, 7.5) + oct(46, 23, 6.5) + oct(25, 27, 6.5) + oct(39, 27, 6.5)) + P('y2', oct(18, 23, 6.5, 1) + oct(32, 19, 7.5, 1) + oct(46, 23, 6.5, 1) + oct(25, 27, 6.5, 1) + oct(39, 27, 6.5, 1)) +
      P('g1', 'M5 29h27v29H7z') + P('g2', 'M59 29H32v29h25z') + P('g0', 'M4 28h28v5H4z') + P('g1', 'M60 28H32v5h28z') +
      P('g2', 'M12 33h5v25h-5z') + P('g3', 'M52 33h-5v25h5z') + P('g0', 'M26 30h6v18l-6-4z') + P('g2', 'M38 30h-6v18l6-4z') + P('g3', 'M6 58h10v5H6z M48 58h10v5H48z'),
      P('d', dia(32, 37, 2.8, 2.2) + 'M31 38h2l.6 5h-3.2z') + K('M8 46h16 M40 46h16 M16.5 21v4 M18.8 21v4 M30.7 16.5v5 M33.3 16.5v5 M44.8 21v4 M47 21v4'), 27)
  };

  // Farbsymbole als geschliffene Steine
  const SYM = [
    '<path class="s0" d="M10 1l8 9-8 9-8-9z"/><path class="s1" d="M10 1l8 9-8 9z"/><path class="s2" d="M10 5.5l4 4.5h-8z"/>',
    '<circle class="s0" cx="10" cy="10" r="8.3"/><path class="s1" d="M10 1.7a8.3 8.3 0 010 16.6z"/><circle class="s2" cx="10" cy="10" r="3.6"/>',
    '<path class="s0" d="M10 1.5l9 16H1z"/><path class="s1" d="M10 1.5l9 16h-9z"/><path class="s2" d="M10 8l3.4 6.3H6.6z"/>',
    '<path class="s0" d="M2.5 2.5h15v15h-15z"/><path class="s1" d="M17.5 2.5v15h-15z"/><path class="s2" d="M6.7 6.7h6.6v6.6H6.7z"/>',
    '<path class="s0" d="M10 .5l2.7 6.3 6.8.6-5.2 4.5 1.6 6.7L10 15l-5.9 3.6 1.6-6.7L.5 7.4l6.8-.6z"/><path class="s1" d="M10 .5l2.7 6.3 6.8.6-5.2 4.5 1.6 6.7L10 15z"/>',
    '<path class="s0" d="M6.8 1.5h6.4v5.3h5.3v6.4h-5.3v5.3H6.8v-5.3H1.5V6.8h5.3z"/><path class="s1" d="M10 1.5h3.2v5.3h5.3v6.4h-5.3v5.3H10z"/>'
  ];
  NB.symSVG = c => '<svg viewBox="0 0 20 20" class="sym" aria-hidden="true">' + SYM[c] + '</svg>';

  // Sechs Landschaften, eine je Farbe: Ton in Ton hinter dem Motiv (viewBox 88×72)
  const far = d => P('q1', d), mid = d => P('q2', d), near = d => P('q3', d);
  const LAND = [
    // Feuer: Vulkan mit Rauchfahne
    far('M0 50l14-12 9 5 13-23h6l3 3 5-3 14 26 10-8 14 10v24H0z') + mid('M36 20h6l3 3 5-3-3 14-4-6-3 9-2-8z') + P('q1', 'M40 16l-5-6 7-3-4-7h14l-3 6 5 4-7 4z') + mid('M0 58l20-8 18 7 24-9 26 9v15H0z') + near('M0 66l30-5 28 4 30-6v13H0z'),
    // Frost: Eisgipfel
    far('M0 46l12-18 8 9 14-29 13 26 9-11 14 20 8-8 10 12v25H0z') + mid('M34 8l13 26-7-3-4 7-3-8-6 3z M56 23l14 20-9-4-4 4z M12 28l8 9-7 1-3 5z') + mid('M0 60l18-7 22 6 22-8 26 8v13H0z') + near('M0 67l26-4 30 4 32-6v11H0z'),
    // Wald: Tannen
    far('M0 48l24-10 30 8 34-12v38H0z') + mid('M10 22l7 14h-3l6 12h-3l5 12H-2l5-12H0l6-12H3z M26 34l5 10h-2l5 9h-2l4 8H16l4-8h-2l5-9h-2z M77 18l8 15h-4l6 13h-3l5 14H64l5-14h-3l7-13h-4z M61 36l5 9h-2l4 8h-2l4 8H52l4-8h-2l4-8h-2z') + near('M0 62l30-5 28 5 30-6v16H0z'),
    // Sonne: aufgehende Sonne über Feldern
    P('q1', 'M44 14a26 26 0 0126 26H18a26 26 0 0126-26z') + P('q0', 'M42 0h4l1 10h-6z M18 7l4-2 7 10-4 3z M70 7l-4-2-7 10 4 3z M2 25l2-4 12 5-2 5z M86 25l-2-4-12 5 2 5z') + mid('M0 48l22-8h44l22 8v24H0z') + near('M0 60l40-14h8l40 14v12H0z') + P('q2', 'M8 72l34-25h1L24 72z M64 72L45 47h1l34 25z'),
    // Schatten: Ruinen unter einer Mondsichel
    P('q1', 'M66 3l-9 4-3 9 5 8 9 2-6-6-2-8z') + far('M0 50l16-7 22 5 26-9 24 8v25H0z') + mid('M5 62V26l4-6 4 6v8h5V24l3 0 0 8 5 4v26z M64 62V34l5 3v-9l6-10 6 10v34z M34 62V50q8-12 16 0v12h-4V52q-4-6-8 0v10z') + near('M0 64l28-5 32 5 28-5v13H0z'),
    // Bernstein: Tafelberge und Felsbogen
    far('M0 52V34h4l2-6h16l3 7h4l4 14 12-3 6-22h3l1-5h17l3 6h4l5 18 4 3v26H0z') + mid('M2 62l4-16q0-12 14-12t15 13l3 15H28l-2-11q-6-8-11 0l-2 11z') + mid('M52 64l5-14h18l6 14z') + near('M0 65l34-5 24 4 30-5v13H0z')
  ];
  // Hintergründe der Taktikkarten: Strahlen (bleibt liegen) bzw. Bannkreise (Sofort-Effekt)
  const RAYS = (() => { let d = ''; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 + 0.1, b = a + 0.17; d += 'M44 46L' + (44 + 90 * Math.cos(a)).toFixed(1) + ' ' + (46 + 90 * Math.sin(a)).toFixed(1) + 'L' + (44 + 90 * Math.cos(b)).toFixed(1) + ' ' + (46 + 90 * Math.sin(b)).toFixed(1) + 'z'; } return P('q1', d); })();
  const HILLS = P('q2', 'M0 70l12-9 9 4 13-13 12 11 9-6 14 10 10-7 9 7v31H0z') + P('q3', 'M0 82l24-6 26 5 38-7v24H0z');
  const RINGS = '<path class="q4" d="' + oct(44, 46, 38) + oct(44, 46, 50) + oct(44, 46, 62) + '"/>';
  const scene = (h, inner, cls) => '<svg viewBox="0 0 88 ' + h + '" preserveAspectRatio="xMidYMax slice" class="land ' + (cls || '') + '" aria-hidden="true">' + inner + '</svg>';

  NB.unitIcon = v => UNITS[v];
  NB.tacticIcon = t => TAC[t];

  /* ---------- Fahnen ---------- */
  // Mast in einem Messingfuß, Tuch mit drei Falten; die Zahl steht mittig im Tuch
  NB.bannerSVG = function (n) {
    return '<svg viewBox="0 0 68 46" class="bsvg" aria-hidden="true">' +
      '<path class="pole2" d="M7 5h3v38H7z"/><path class="pole" d="M5 5h3v38H5z"/>' +
      '<path class="knob" d="M7.5-2l4 5-4 5-4-5z"/><path class="foot" d="M2 42h11l2 4H0z"/>' +
      '<path class="cloth" d="M10 6C18 3 25 3 33 6s16 3 31 0l-8 15 8 14c-15 3-23 3-31 0s-15-3-23 0z"/>' +
      '<path class="fold" d="M27 4.3c4 1 8 3.2 13 3.7v29c-5-.4-9-2.6-13-3.6z"/><path class="fold" d="M52 7.7L64 6l-8 15 8 14-12 1.7z"/>' +
      '<path class="edge" d="M10 6C18 3 25 3 33 6s16 3 31 0l-1.3 2.5c-14 2.6-22 2.3-30 -.4S18 5.5 10 8.5z M10 32.6c8-3 15-3 23 0s16 3 29.7 .2L64 35c-15 3-23 3-31 0s-15-3-23 0z"/>' +
      '<text x="32" y="27.6" text-anchor="middle" class="num">' + n + '</text></svg>';
  };

  /* ---------- Wappen der beiden Seiten ---------- */
  const shieldShape = 'M4 6l28-6 28 6v26c0 16-12 26-28 34C16 58 4 48 4 32z';
  NB.crest = {
    // Allianz: Grenzturm unter einem Stern
    ally: '<svg viewBox="0 0 64 66" class="cr ally" aria-hidden="true"><path class="c-r" d="' + shieldShape + '"/><path class="c-a" d="M8 9l24-5v57C18 53 8 45 8 32z"/><path class="c-b" d="M56 9L32 4v57c14-8 24-16 24-29z"/>' +
      '<path class="c-l" d="M20 25h4v4h4v-4h4v26H21V33h-1z"/><path class="c-d" d="M44 25h-4v4h-4v-4h-4v26h11V33h1z"/><path class="c-k" d="M29.5 51v-7l2.5-3 2.5 3v7z M31 33h2v5h-2z"/><path class="c-l" d="M32 8l2 4.5 5 .5-3.7 3.2L36.4 21 32 18.5z"/><path class="c-l" d="M32 8l-2 4.5-5 .5 3.7 3.2L27.6 21l4.4-2.5z"/></svg>',
    // Pakt: gehörnter Widderschädel
    horde: '<svg viewBox="0 0 64 66" class="cr horde" aria-hidden="true"><path class="c-r" d="' + shieldShape + '"/><path class="c-a" d="M8 9l24-5v57C18 53 8 45 8 32z"/><path class="c-b" d="M56 9L32 4v57c14-8 24-16 24-29z"/>' +
      '<path class="c-l" d="M26 19l-9-5-6 5-1 10 4 8 6 2 2-4-4-2-2-5 2-4 4 1 3 4z"/><path class="c-d" d="M38 19l9-5 6 5 1 10-4 8-6 2-2-4 4-2 2-5-2-4-4 1-3 4z"/>' +
      '<path class="c-l" d="M32 17h-6l-3 9 4 10 1 14 4 5z"/><path class="c-d" d="M32 17h6l3 9-4 10-1 14-4 5z"/><path class="c-k" d="M25.5 28l5 3-1 3-4-1z M38.5 28l-5 3 1 3 4-1z M30 48l1-4h2l1 4z"/></svg>'
  };

  // Figurenkarten: Wert oben in der Mitte (Krone = jeder Wert), daneben der Sechsfarb-Stein (= jede Farbe), Name unten
  const CROWN = '<svg viewBox="0 0 24 20" aria-label="Joker"><path d="M2 14.5L.8 4l6 4.5L12 .8l5.2 7.7L23.2 4 22 14.5z M2.2 16.3h19.6v3H2.2z"/><path class="j" d="M12 8l2.3 2.9-2.3 2.9-2.3-2.9z"/></svg>';
  const TVAL = { leader: CROWN, cavalry: '8', shield: '1–3' };
  const GEM = (() => {
    const pt = (i, r) => { const a = (i * 60 - 90) * Math.PI / 180; return (10 + r * Math.cos(a)).toFixed(2) + ' ' + (10 + r * Math.sin(a)).toFixed(2); };
    let h = P('gr', 'M' + [0, 1, 2, 3, 4, 5].map(i => pt(i, 10)).join('L') + 'z');
    // je Kartenfarbe ein Feld; das Licht kommt von links oben, die rechten Felder liegen im Schatten
    for (let i = 0; i < 6; i++) h += '<g class="suit' + i + '">' + P(i > 0 && i < 4 ? 'gd' : 'gl', 'M10 10L' + pt(i, 8.4) + 'L' + pt(i + 1, 8.4) + 'z') + '</g>';
    return '<svg viewBox="0 0 20 20" class="gem" aria-label="jede Farbe">' + h + '</svg>';
  })();
  NB.gem = GEM;
  // Knopf „Formationen“: Sechskantring aus Gold wie der Bannring der Taktikkarten, darin drei Winkel als Rangabzeichen
  NB.rang = (() => {
    const pt = (i, r) => { const a = (i * 60 - 90) * Math.PI / 180; return (32 + r * Math.cos(a)).toFixed(2) + ' ' + (32 + r * Math.sin(a)).toFixed(2); };
    const f = (c, d) => '<path fill="' + c + '" d="M' + d.join('L') + 'z"/>', hex = r => [0, 1, 2, 3, 4, 5].map(i => pt(i, r));
    // Das Licht kommt von links oben
    let h = f('#1a0f08', hex(31.5)) + ['#e8bd5c', '#b8842f', '#8a5f1f', '#94681f', '#c79745', '#ffe9b0'].map((c, i) => f(c, [pt(i, 29), pt(i + 1, 29), pt(i + 1, 22), pt(i, 22)])).join('') + f('#1a0f08', hex(22)) + f('#3a2415', hex(20.5));
    for (const y of [16.5, 25, 33.5]) h += f('#ffe9b0', ['32 ' + y, '32 ' + (y + 6), '20 ' + (y + 12.9), '20 ' + (y + 6.9)]) + f('#c79745', ['32 ' + y, '44 ' + (y + 6.9), '44 ' + (y + 12.9), '32 ' + (y + 6)]);
    return '<svg viewBox="0 0 64 64" class="rang" aria-hidden="true">' + h + '</svg>';
  })();
  const faceCache = new Map();
  NB.cardFace = function (id) {
    if (faceCache.has(id)) return faceCache.get(id);
    const c = NB.card(id);
    let h;
    if (c.type === 'troop') {
      const s = NB.symSVG(c.c);
      h = '<div class="face troop suit' + c.c + '"><div class="band">' + s + '<b>' + c.v + '</b>' + s + '</div>' +
        '<div class="art">' + scene(72, LAND[c.c]) + NB.unitIcon(c.v) + '</div>' +
        '<div class="unit">' + NB.UNITS[c.v] + '</div></div>';
    } else {
      const v = TVAL[c.wild];
      h = '<div class="face tactic k-' + c.kind + ' t-' + c.t + (v ? ' fig' : '') + '"><div class="art">' + scene(98, c.kind === 'guile' ? RINGS : RAYS + HILLS) + NB.tacticIcon(c.t) + '</div>' +
        (v ? '<div class="band">' + GEM + '<b>' + v + '</b>' + GEM + '</div><div class="name">' + c.name + '</div>'
          : '<div class="band"><span>' + c.name + '</span></div><div class="rim"></div>') + '</div>';
    }
    faceCache.set(id, h);
    return h;
  };

  /* ---------- Rückseiten ---------- */
  const corner = (() => { const one = 'M8 8h20l-5 5H13v10l-5 5z M16 16h6l-6 6z'; return '<path class="b1" d="' + one + '"/><path class="b1" transform="translate(96 0) scale(-1 1)" d="' + one + '"/><path class="b1" transform="translate(0 134) scale(1 -1)" d="' + one + '"/><path class="b1" transform="translate(96 134) scale(-1 -1)" d="' + one + '"/>'; })();
  // Oben auf jeder Rückseite ein helles Band mit Zeichen: auch übereinandergelegt sind Truppen und Taktik zu unterscheiden
  const BACK = {
    // Truppen: Grün und Gold, Schild vor gekreuzten Schwertern
    u: (() => {
      const sword = a => '<g transform="translate(48 77) rotate(' + a + ')"><path class="b1" d="M0-45l4 7v46H0z"/><path class="b2" d="M0-45l-4 7v46h4z"/><path class="b2" d="M-11 8h22v5h-22z"/><path class="b1" d="M-2.500 13h5v13h-5z"/><circle class="b2" cy="29" r="4"/></g>';
      return '<path class="b4" d="M5 9l4-4h78l4 4v14.500H5z"/><path class="b2" d="M5 23.500h86v1.800H5z"/><path class="b1" d="M41 8h14v6c0 4-3 6-7 7.500-4-1.500-7-3.500-7-7.500z"/><path class="b2" d="M48 8h7v6c0 4-3 6-7 7.500z"/><path class="b1" d="M13 14.500l5-3h16v6H18z M83 14.500l-5-3H62v6h16z"/>' +
        sword(42) + sword(-42) + '<path class="b0" d="M29 56l19-6 19 6v20c0 11-8 18-19 23-11-5-19-12-19-23z"/><path class="b1" d="M32 58l16-5v43c-10-4.500-16-11-16-20z"/><path class="b2" d="M64 58l-16-5v43c10-4.500 16-11 16-20z"/><path class="b3" d="M39 63l9-3 9 3v12c0 6-3.500 9.500-9 12.500-5.500-3-9-6.500-9-12.500z"/>';
    })(),
    // Taktik: Violett und Silber, Auge im achteckigen Bannring
    t: '<path class="b4" d="M5 9l4-4h78l4 4v14.500H5z"/><path class="b2" d="M5 23.500h86v1.800H5z"/><path class="b1" d="M33 14.500C38 8.500 58 8.500 63 14.500 58 20.500 38 20.500 33 14.500z"/><circle class="b0" cx="48" cy="14.500" r="4.200"/><path class="b1" d="M20 9l4 5.500-4 5.500-4-5.500z M76 9l4 5.500-4 5.500-4-5.500z"/>' +
      '<g transform="translate(0 9)"><path class="b1" fill-rule="evenodd" d="' + oct(48, 67, 37) + oct(48, 67, 31) + '"/><path class="b2" d="M62 33l20 20v28l-20 20-2.300-5.500L76.500 78.700V55.300L59.700 38.500z"/>' +
      '<path class="b1" d="M20 67C32 49 64 49 76 67 64 85 32 85 20 67z"/><path class="b2" d="M76 67C64 85 32 85 20 67z"/><circle class="b3" cx="48" cy="67" r="12"/><path class="b0" d="M48 57l4.500 10-4.500 10-4.500-10z"/></g>'
  };
  NB.backFace = function (tactic) {
    return '<div class="face back ' + (tactic ? 'tback' : 'uback') + '"><svg viewBox="0 0 96 134" aria-hidden="true"><path class="b0" d="M5 9l4-4h78l4 4v116l-4 4H9l-4-4z"/>' + corner + BACK[tactic ? 't' : 'u'] + '</svg></div>';
  };
})(typeof window !== 'undefined' ? window : globalThis);
