/* Teaser-Poster: ein Planet mit allen zehn Zeitaltern, darüber der Doppeldecker mit dem Dromedar am MG.
   Hintergrund und Flugzeug liegen auf getrennten Canvas, damit nur das Flugzeug laufend neu gezeichnet wird. */
(function (root) {
  'use strict';
  const KK = root.KK, { LEVELS, THEMES, palette, mixInk: mix, paint, shape } = KK;
  const P = palette(THEMES.weltkrieg), CREAM = '#fff6e0', FUR = ['#cf9c5c', '#a3713c', '#e9c68c'], HIDE = ['#5c3f2b', '#3d291d'], TAU = Math.PI * 2;
  const smooth = (p, n = 8) => { const o = [], L = p.length; for (let i = 0; i < L; i++) { const a = p[(i - 1 + L) % L], b = p[i], c = p[(i + 1) % L], d = p[(i + 2) % L]; for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; o.push([0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3))); } } return o; };
  const trace = (g, pts, ox = 0, oy = 0) => { pts.forEach(([x, y], i) => i ? g.lineTo(x + ox, y + oy) : g.moveTo(x + ox, y + oy)); g.closePath(); };
  const poly = (g, c, pts) => { g.fillStyle = c; g.beginPath(); trace(g, pts); g.fill(); };
  const disc = (g, c, x, y, r, ry = r) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, TAU); g.fill(); };
  const line = (g, c, w, ...pts) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
  // Fläche mit harter Schattenkante rechts unten, wie bei den Figuren im Spiel; more zeichnet innerhalb der Fläche weiter
  function form(g, [base, shade], pts, dx = 10, dy = 10, more) {
    poly(g, base, pts); g.save(); g.beginPath(); trace(g, pts); g.clip(); if (more) more();
    g.beginPath(); g.rect(-4000, -4000, 8000, 8000); trace(g, pts, -dx, -dy); g.fillStyle = shade; g.globalAlpha = more ? 0.55 : 1; g.fill('evenodd'); g.restore();
  }

  /* ---------- Flugzeug mit Pilot: gezeichnet in einem Feld von etwa 1000 × 660, Blick nach rechts ---------- */
  const BODY = smooth([[66, 378], [200, 346], [330, 318], [430, 300], [560, 288], [660, 290], [712, 298], [716, 400], [708, 488], [600, 494], [420, 474], [200, 428], [70, 400]]);
  const NECK = smooth([[416, 330], [398, 262], [396, 190], [414, 120], [452, 84], [512, 120], [496, 170], [490, 215], [500, 262], [522, 330]]);
  const HEAD = smooth([[428, 112], [430, 66], [462, 38], [508, 32], [550, 40], [596, 56], [640, 54], [682, 60], [710, 82], [716, 112], [706, 138], [688, 142], [676, 126], [630, 128], [580, 140], [540, 156], [498, 164], [450, 148]]);
  const JAW = smooth([[470, 140], [540, 140], [610, 126], [650, 124], [684, 132], [688, 150], [664, 168], [604, 172], [540, 174], [480, 164]]);
  const CAP = smooth([[422, 122], [420, 66], [452, 30], [500, 22], [536, 38], [532, 78], [512, 124], [492, 160], [456, 166], [432, 152]]);
  const HUMP = smooth([[272, 336], [300, 262], [340, 222], [378, 246], [404, 336]]);

  function ribbon(g, cols, x, y, len, wide, t, ph, lift) {          // flatterndes Schalende nach links
    const up = [], low = [];
    for (let i = 0; i <= 22; i++) { const k = i / 22, X = x - len * k, Y = y - lift * k + Math.sin(k * 6 - t * 7 + ph) * 20 * k, w = wide * (0.55 + k * 0.6); up.push([X, Y - w / 2]); low.unshift([X + (i === 22 ? 16 : 0), Y + w / 2]); }
    form(g, cols, [...up, ...low], 3, 9);
  }
  function plane(g, t, reach = 1240) {                             // t = null: Standbild; reach: wie weit die Leuchtspur reicht
    const RED = [P.ac, mix(P.ac, P.d, 0.4)], SKIN = [P.p, mix(P.l, P.p, 0.25)], SCARF = [CREAM, mix(P.l, P.p, 0.4)], still = t === null; t = t || 0;
    // Räder und Streben hinten
    disc(g, mix(P.d, '#000000', 0.25), 640, 596, 44); line(g, P.d, 9, [652, 480], [640, 596]);
    // Leitwerk
    form(g, RED, smooth([[92, 384], [48, 300], [58, 240], [106, 232], [150, 270], [236, 356]]), 14, 4);
    // Höcker, Schal, Hals und Kopf
    form(g, FUR, HUMP, 16, 6); for (const [x, y] of [[326, 236], [340, 226], [354, 230]]) line(g, FUR[2], 4, [x, y], [x - 7, y - 11]);
    ribbon(g, [mix(P.p, P.l, 0.45), P.l], 420, 240, 250, 34, t, 1.4, 66);
    form(g, FUR, NECK, 20, 4);
    for (const y of [176, 194, 212]) poly(g, FUR[1], [[482, y], [508, y + 20], [484, y + 22]]);
    poly(g, FUR[1], smooth([[440, 44], [404, 14], [402, -8], [428, -4], [462, 32]]));
    form(g, FUR, JAW, 0, 10);
    form(g, FUR, HEAD, 6, 14); line(g, '#3a1d18', 5, [692, 142], [676, 128], [630, 130], [590, 140], [570, 134]);
    poly(g, FUR[2], smooth([[566, 52], [604, 62], [648, 60], [686, 72], [700, 92], [660, 82], [600, 80]]));
    line(g, '#3a1d18', 8, [662, 92], [676, 84], [690, 90]); line(g, FUR[1], 4, [710, 108], [698, 118], [700, 138]); for (const [x, y] of [[640, 112], [654, 116], [628, 118]]) disc(g, FUR[1], x, y, 2.6);
    // Haube, Riemen, Brille
    for (const [x, y] of [[528, 14], [544, 22], [552, 34]]) poly(g, FUR[1], [[x - 22, 36], [x, y], [x - 4, 48]]);
    form(g, HIDE, CAP, 12, 8); line(g, HIDE[1], 3, [470, 28], [462, 70], [470, 160]); line(g, HIDE[0], 9, [488, 158], [512, 182], [540, 178]);
    line(g, P.d, 14, [424, 92], [470, 84], [520, 78]);
    disc(g, P.d, 552, 80, 37, 34); disc(g, P.l, 552, 80, 30, 27); disc(g, '#f4ecd0', 554, 82, 25, 22);
    g.save(); g.beginPath(); g.ellipse(554, 82, 25, 22, 0, 0, TAU); g.clip(); disc(g, P.d, 564, 85, 10, 12); disc(g, CREAM, 568, 80, 3.4); poly(g, FUR[1], [[520, 50], [590, 50], [590, 78], [520, 68]]); g.restore();
    line(g, P.d, 5, [532, 68], [580, 77]); for (const x of [574, 582, 589]) line(g, P.d, 3.5, [x - 4, 76], [x + 7, 68]);
    form(g, SCARF, smooth([[388, 232], [440, 250], [508, 236], [516, 262], [500, 286], [440, 294], [392, 276]]), 4, 12); line(g, P.l, 4, [400, 258], [450, 270], [506, 256]);
    ribbon(g, SCARF, 416, 254, 340, 40, t, 0, 128);
    // Verspannung hinter dem Rumpf
    line(g, P.d, 7, [606, 292], [618, 206]); line(g, P.d, 7, [700, 296], [712, 204]);
    // Rumpf mit Binde und Wappen
    form(g, SKIN, BODY, 0, 42, () => {
      poly(g, P.ac, [[226, 300], [286, 300], [300, 520], [240, 520]]);
      for (const x of [150, 190, 330, 370]) line(g, mix(P.l, P.p, 0.45), 2.5, [x, 300], [x + 10, 520]);
      line(g, mix(P.l, P.p, 0.45), 2.5, [70, 388], [540, 376]);
    });
    line(g, P.d, 13, [400, 312], [460, 302], [540, 294]);
    disc(g, P.d, 470, 396, 47); disc(g, CREAM, 470, 396, 41); g.save(); g.translate(474, 420); g.scale(2.15, 2.15); g.scale(-1, 1); paint(g, shape('dromedar', 0), P, [P.ac, P.ac, P.ac]); g.restore();
    // Motorhaube und MG
    for (const y of [264, 278]) { line(g, P.d, 10, [600, y], [742, y - 4]); line(g, P.m, 3, [622, y - 2], [724, y - 5]); }
    form(g, [P.m, P.d], [[648, 286], [720, 288], ...smooth([[720, 288], [772, 304], [798, 344], [803, 394], [797, 446], [768, 486], [716, 498], [716, 400]]).slice(4, 46), [716, 498], [648, 496]], 12, 34);
    line(g, P.l, 6, [668, 292], [668, 490]); line(g, mix(P.m, P.l, 0.5), 12, [724, 312], [764, 326], [776, 352]); for (const y of [366, 394, 422]) line(g, P.d, 8, [700, y], [742, y]);
    // Fahrwerk vorn
    line(g, P.d, 10, [650, 488], [694, 600]); line(g, P.d, 10, [752, 482], [694, 600]);
    disc(g, P.d, 694, 604, 52); disc(g, P.m, 694, 604, 32); disc(g, P.l, 690, 600, 26); disc(g, P.d, 694, 604, 8);
    // Tragflächen mit Oberseite und Vorderkante, dazwischen Stiele und Spanndrähte
    line(g, P.d, 3, [600, 212], [786, 448]); line(g, P.d, 3, [780, 206], [596, 452]);
    const wing = (x, y, s) => { form(g, [CREAM, P.p], [[x + 10, y + 38], [x + 56, y], [x + 284 * s, y - 8], [x + 262 * s, y + 28]], 0, 9, () => { poly(g, P.ac, [[x + 196 * s, y - 30], [x + 240 * s, y - 30], [x + 214 * s, y + 60], [x + 170 * s, y + 60]]); }); poly(g, P.m, [[x + 10, y + 37], [x + 262 * s, y + 27], [x + 284 * s, y - 9], [x + 286 * s, y + 6], [x + 264 * s, y + 46], [x + 16, y + 56]]); };
    line(g, P.d, 11, [604, 214], [596, 450]); line(g, P.d, 11, [782, 206], [788, 442]);
    wing(538, 168, 1); wing(524, 440, 1.06);
    line(g, P.l, 9, [64, 392], [150, 384], [214, 376]); line(g, P.d, 4, [66, 398], [214, 383]); line(g, P.d, 8, [94, 402], [74, 432]);
    // Propeller
    const n = still ? 190 : [190, 118, 160, 66][Math.floor(t * 22) % 4];
    g.globalAlpha = 0.2; disc(g, P.d, 812, 392, 15, 194); g.globalAlpha = 1;
    form(g, [P.d, '#000'], smooth([[806, 392], [802, 392 - n * 0.6], [810, 392 - n], [820, 392 - n * 0.7], [816, 392], [822, 392 + n * 0.6], [814, 392 + n], [804, 392 + n * 0.7]]), 4, 0); disc(g, P.ac, 812, 392, 17, 21);
    // MG-Feuer durch den Propellerkreis: kurze Feuerstöße mit Pausen
    const burst = still ? 0.56 : t % 2.6;
    for (let i = 0; i < 14; i++) {                                 // Leuchtspur, abwechselnd aus beiden Läufen
      const x = 850 + (burst - i * 0.11) * 720; if (x < 850 || x > reach - 12) continue;
      const y = i % 2 ? 274 : 260, n = Math.min(38, reach - x); line(g, P.d, 11, [x, y], [x + n, y]); line(g, P.glow, 5, [x, y], [x + n, y]);
    }
    if (burst < 1.54) { const r = [40, 31][Math.floor(burst * 9) % 2], fire = (k, c) => poly(g, c, Array.from({ length: 16 }, (_, i) => { const a = i / 16 * TAU, q = r * k * (i % 2 ? 0.55 : 1); return [836 + Math.cos(a) * q * 1.25, 267 + Math.sin(a) * q]; })); fire(1.2, P.d); fire(0.98, P.ac); fire(0.6, P.glow); }
  }

  /* ---------- Hintergrund ---------- */
  const SIGHTS = ['trex', 'elephant', 'castle', 'loco', 'rhomb', 'panzer', 'radome', 'quad', 'crab', 'chrono'];
  const AIR = [null, ['icarus', 180, 0.9], ['dragon', 118, 0.95, -0.3], ['airship', 455, 1], ['crow', 128, 0.8], null, null, ['drone', 215, 1, 0.3], ['ringer', 260, 0.9], ['cube', 210, 0.9]];
  const box = name => { const b = [1e9, 1e9, -1e9, -1e9]; for (const z of shape(name, 0)) for (const [x, y] of z.pts) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); } return b; };
  // Lage des Planeten: breit und flach im Querformat, als kleine Kugel im Hochformat
  function layout(w, h) {
    const tall = w / h < 0.9, top = h * (tall ? 0.5 : 0.655), R = tall ? w * 0.72 : Math.max(w * 0.76, h * 1.05), half = (tall ? 0.8 : Math.asin(Math.min(1, w * 0.5 / R))) * 0.95;
    const s = tall ? w / 1010 : Math.min(w / 2150, h / 1130);
    return { tall, cx: w / 2, cy: top + R, top, R, half, sun: tall ? [w * 0.5, h * 0.055 + w * 0.37, w * 0.35] : [w * 0.655, h * 0.29, h * 0.265], plane: { s, x: tall ? w * 0.05 : w * 0.655 - 540 * s, y: tall ? h * 0.055 : h * 0.055, tilt: -0.1 } };
  }
  function scene(g, w, h) {
    const L = layout(w, h), { cx, cy, R, half } = L, far = Math.hypot(w, h) * 1.4 + R, step = half * 2 / 10, u = R * step / 157;
    const wedge = (i, r0, r1) => { const a0 = i === 0 ? -Math.PI / 2 - 1.8 : -Math.PI / 2 - half + i * step, a1 = i === 9 ? -Math.PI / 2 + 1.8 : -Math.PI / 2 - half + (i + 1) * step + 0.002; g.beginPath(); g.arc(cx, cy, r1, a0, a1); g.arc(cx, cy, r0, a1, a0, true); g.closePath(); };
    const pals = LEVELS.map(l => palette(THEMES[l.scenery]));
    pals.forEach((Q, i) => {                                       // Himmel: je Zeitalter ein Strahl, nach oben in Stufen dunkler
      const top = Math.hypot(w / 2, cy) - R, rings = [1.5, 0.74, 0.5, 0.3, 0.14];
      rings.forEach((r, k) => { wedge(i, k < 4 ? R + top * rings[k + 1] - 1 : R - 4, k ? R + top * r : far); g.fillStyle = Q.sky[k]; g.fill(); });
    });
    disc(g, P.ac, ...L.sun);
    pals.forEach((Q, i) => {
      g.save(); wedge(i, 0, far); g.clip(); g.translate(cx, cy); g.rotate(-half + (i + 0.5) * step); g.translate(0, -R);
      const T = THEMES[LEVELS[i].scenery], b = box(T.far), s = 172 * u / (b[2] - b[0]);
      if (i === 5) for (const a of [-0.42, 0.3]) { g.save(); g.rotate(a); g.globalAlpha = 0.3; poly(g, Q.p, [[-3, 0], [3, 0], [44 * u, -620 * u], [-44 * u, -620 * u]]); g.restore(); }
      g.save(); g.scale(s, s); g.translate(-(b[0] + b[2]) / 2, 2); paint(g, shape(i === 0 ? 'b_volcano' : T.far, 0), Q, [Q.far, Q.farLight, Q.ac]); g.restore();
      g.restore();
      const a = AIR[i]; if (a) { g.save(); g.translate(cx, cy); g.rotate(-half + (i + 0.5 + (a[3] || 0)) * step); g.translate(0, -R - a[1] * u); g.scale(a[2] * 1.9 * u, a[2] * 1.9 * u); paint(g, shape(a[0], 0), Q); g.restore(); }
    });
    pals.forEach((Q, i) => { for (const [r, c] of [[0, Q.edge], [7, Q.ground]]) { wedge(i, 0, R - r * u); g.fillStyle = c; g.fill(); } });
    pals.forEach((Q, i) => {
      const name = SIGHTS[i], b = box(name), s = Math.min(128 * u / (b[2] - b[0]), 104 * u / (b[3] - b[1]));
      g.save(); g.translate(cx, cy); g.rotate(-half + (i + 0.5) * step); g.translate(0, -R + 1.5 * u); g.scale(s, s); g.translate(-(b[0] + b[2]) / 2, 0); paint(g, shape(name, 0), Q); g.restore();
    });
    g.fillStyle = P.d; g.beginPath(); for (let a = -1.9; a <= 1.9; a += 0.004) { const r = R - (25 + Math.sin(a * 46) * 5 + Math.sin(a * 17) * 4) * u; g.lineTo(cx + Math.sin(a) * r, cy - Math.cos(a) * r); } g.closePath(); g.fill();
    return L;
  }
  KK.poster = { scene, layout, plane, form, smooth, poly, line, disc, P, CREAM };
})(window);
