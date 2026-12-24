/* Teaser-Poster: ein Planet mit allen zehn Zeitaltern, darüber der Doppeldecker mit dem Dromedar am MG.
   Hintergrund und Flugzeug liegen auf getrennten Canvas, damit nur das Flugzeug laufend neu gezeichnet wird. */
(function (root) {
  'use strict';
  const KK = root.KK, { LEVELS, THEMES, palette, mixInk: mix, paint, shape } = KK;
  const { plane, form, smooth, poly, line, disc, P, CREAM } = KK.hero, TAU = Math.PI * 2;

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
