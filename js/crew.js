/* Bodencrew: Figuren, Ausrüstung und Handgriffe. Was sie tun, entscheidet world.js (stepCrew), hier wird nur gezeichnet.
   Maße in Formeneinheiten wie in sprites.js, Ursprung zwischen den Füßen, Blick nach rechts. */
(function (root) {
  'use strict';
  const KK = root.KK, { clamp, mixInk } = KK, Z = 0.7, PI = Math.PI, { sin, cos } = Math, lerp = (a, b, k) => a + (b - a) * k;
  const L = (t, w, ...pts) => ({ t, w, pts }), F = (t, ...pts) => ({ t, pts });
  const ell = (t, x, y, a, b = a) => F(t, ...Array.from({ length: 16 }, (_, i) => [x + cos(i / 8 * PI) * a, y + sin(i / 8 * PI) * b]));
  const cap = (x, y) => F('a', [x - 2, y - 0.4], [x - 1.7, y - 2.2], [x + 0.8, y - 2.6], [x + 1.8, y - 0.8], [x + 3, y - 0.5], [x + 1.8, y - 0.1]);

  // ph: Schrittphase oder null, hands: [hintere, vordere], low: in den Knien, bare: ohne Mütze
  function man({ ph = null, lean = 0, hands = [[-1.6, -5], [2, -5]], low = 0, bare = false } = {}) {
    const run = ph !== null, hy = -5.8 + low - (run ? Math.abs(sin(ph)) * 0.7 : 0), sh = [lean, hy - 4.4], hd = [lean * 1.35 + 0.2, hy - 7], o = [];
    const leg = (a, t) => {
      const ft = run ? [sin(a) * 4, -Math.max(0, cos(a)) * 2.4] : low ? [a ? 2.4 : -3, 0] : [a ? 1.5 : -1.5, 0];
      const kn = low ? [a ? 3 : -0.4, a ? -3.4 : -0.6] : [ft[0] / 2 + (run ? 1.2 : 0.2), (hy + ft[1]) / 2];
      o.push(L(t, 2, [0, hy], kn, ft), F(0, [ft[0] - 1, ft[1] - 1.1], [ft[0] + 1.2, ft[1] - 1.1], [ft[0] + 2, ft[1]], [ft[0] - 1, ft[1]]));
    };
    const arm = (h, t) => o.push(L(t, 1.5, sh, [(sh[0] + h[0]) / 2 - 0.6, (sh[1] + h[1]) / 2 + 0.9], h), ell(3, h[0], h[1], 0.85));
    arm(hands[0], 2); leg(run ? ph + PI : 0, 2); leg(run ? ph : 1, 3);
    o.push(F(4, [sh[0] - 1.9, sh[1] - 0.8], [sh[0] + 1.9, sh[1] - 0.8], [2, hy + 0.7], [-2, hy + 0.7]), L(0, 0.8, [-2, hy - 0.2], [2, hy - 0.2]), ell(3, hd[0], hd[1], 1.8));
    if (!bare) o.push(cap(...hd));
    arm(hands[1], 3);
    return o;
  }
  const CAN = [F(0, [-2.6, -5], [1.5, -5], [2.6, -3.7], [2.6, 0.5], [-2.6, 0.5]), F('a', [-2, -4.4], [1.2, -4.4], [2, -3.4], [2, 0], [-2, 0]), L(0, 0.7, [-1.3, -3.4], [1.3, -0.8]), L(0, 0.7, [1.3, -3.4], [-1.3, -0.8]), L(0, 0.8, [-1.4, -4.6], [-1, -5.8], [0.6, -5.8], [1, -4.6])];
  const HAMMER = [L(2, 0.9, [0, 0], [0, -4.6]), F(0, [-1.8, -6], [1.8, -6], [1.8, -4.2], [-1.8, -4.2])];
  const FUNNEL = [F(0, [-1.8, -1], [1.8, -1], [0.5, 1.4], [-0.5, 1.4])];

  const put = (g, P, s, x, y, a = 0) => { g.save(); g.translate(x, y); g.rotate(a); KK.paint(g, s, P); g.restore(); };
  // Patronengurt entlang einer Bezierkurve; roll schiebt die Patronen weiter
  function belt(g, P, [a, b, c, d], roll = 0) {
    const go = (col, w) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(...a); g.bezierCurveTo(...b, ...c, ...d); g.stroke(); };
    g.lineCap = 'butt'; g.lineJoin = 'round'; go(P.ramp[0], 2.7); g.setLineDash([0.75, 0.65]); g.lineDashOffset = -roll; go(P.glow, 1.9); g.setLineDash([]);
  }
  // Hubwagen mit n Bomben; up hebt die Plattform, h ist die Seite der Deichsel
  function cart(g, P, n, up, h) {
    const top = -4 - up, o = [L(1, 0.9, [-7, -2.6], [7, top + 0.8]), L(1, 0.9, [7, -2.6], [-7, top + 0.8]), F(1, [-10, -3.2], [10, -3.2], [10, -2], [-10, -2]), F(2, [-10.4, top], [10.4, top], [10.4, top + 1.4], [-10.4, top + 1.4])];
    for (const x of [-7, 7]) o.push(ell(0, x, -1.9, 1.9), ell(2, x, -1.9, 0.85));
    o.push(L(0, 1, [h * 10, -2.6], [h * 13.4, -8.4]), L(0, 1.2, [h * 12.4, -8.8], [h * 14.4, -8])); KK.paint(g, o, P);
    [[-5, 0], [5, 0], [-5, 1], [5, 1], [0, 2], [0, 3]].slice(0, n).forEach(([x, r]) => put(g, P, KK.shape('bomb'), x, top - 1.9 - r * 3, -PI / 2));
  }

  /* ---------- Handgriffe am Flugzeug: t Zeit, load was noch fehlt (0–1) ---------- */
  const WORK = {
    bomb(g, P, t) { const x = cos(t * 12) * 1.3, y = -5 + sin(t * 12) * 1.3; KK.paint(g, man({ low: 2.6, lean: 0.8, hands: [[3.6 + x, y], [4 + x, y]] }), P); KK.paint(g, [L(0, 0.8, [5.2, -5], [4 + x, y])], P); },
    mg(g, P, t, load) {
      const pull = sin(t * 14) * 0.7, end = [13.2, -16.4];
      if (load > 0.04) belt(g, P, [[-0.6, -11], [-4, -11], [-4.4, lerp(-9, -1, load)], [-3.4 - load * 4, lerp(-8, -0.8, load)]], -t * 9);
      KK.paint(g, man({ lean: 0.4, hands: [[3 - pull, -11.4], [4.4 + pull, -12.4]] }), P);
      if (load > 0.02) belt(g, P, [[-0.4, -11], [3, -13], [8, -10.4], end], -t * 9);
    },
    fuel(g, P, t, load) {
      const half = (load * 1.99) % 1, x = 6.8, y = -15.6; if (load > 0.45) put(g, P, CAN, -4, 0);      // der zweite Kanister steht noch bereit
      KK.paint(g, man({ lean: 0.5, hands: [[1.4, -16], [3.2, -17.2]] }), P); put(g, P, FUNNEL, x, y);
      g.save(); g.translate(3.4, y - 2.2); g.rotate(1.9 - half * 0.7); g.translate(0, 2.6); KK.paint(g, CAN, P); g.restore();
      g.strokeStyle = P.glow; g.lineWidth = 0.9; g.beginPath(); g.moveTo(x - 0.8, y - 1.8); g.quadraticCurveTo(x, y - 1.6, x + sin(t * 30) * 0.2, y); g.stroke();
    },
    hull(g, P, t) { const a = Math.abs(sin(t * 11)); KK.paint(g, man({ lean: 1, hands: [[4, -8.4], [4.6 - a, -9.6 - a * 3.4]] }), P); put(g, P, HAMMER, 4.6 - a, -9.6 - a * 3.4, 1.5 - a * 1.7); }
  };
  // Unterwegs, mit oder ohne Last
  function walk(g, P, m, t, full) {
    const ph = m.x * 0.42, sw = sin(ph), can = m.role === 'fuel', mg = m.role === 'mg' && full;
    let hands = [[-2.4 - sw * 2, -6.4], [2.6 + sw * 2, -6.8]], lean = 1.4;
    if (m.panic) hands = [[-2.4, -16 + sin(t * 20)], [3, -16 - sin(t * 20)]];
    else if (m.role === 'bomb') { const pull = m.f * m.dir > 0; hands = pull ? [[-2.8, -6.6], [-2, -6.8]] : [[3, -7], [3.4, -7.2]]; lean = 2; }
    else if (mg) { belt(g, P, [[0.6, -11.4], [-5, -12], [-5, -5], [-9 - sw, -5 + sw * 1.4]]); hands = [[-1, -8], [2.4, -8.6]]; }
    else if (can) { hands = [[-3 - sw * 0.6, -5.6], [3 + sw * 0.6, -5.6]]; put(g, P, CAN, hands[0][0], 0.2, sw * 0.12); }
    KK.paint(g, man({ ph, lean, hands }), P);
    if (m.panic) return;
    if (can) put(g, P, CAN, hands[1][0], 0.2, -sw * 0.12);
    if (mg) belt(g, P, [[1, -11.2], [3.6, -8], [1, -5.4], [-1.6, -7]]);
    if (m.role === 'hull') put(g, P, HAMMER, hands[1][0], hands[1][1], 0.5);
  }
  // Jubel: Hüpfen mit erhobenen Armen, zwei werfen dabei die Mütze
  function cheer(g, P, m, i, t) {
    const run = m.st !== 'work', ph = run ? m.x * 0.42 : null, q = t * 1.5 + i * 0.37, k = q % 1, hop = run ? 0 : Math.abs(sin(t * 6.4 + i * 1.9)) * 4.2, toss = !run && i % 2 === 1 && k < 0.72, wave = sin(t * 13 + i * 2);
    g.translate(0, -hop); KK.paint(g, man({ ph, lean: run ? 1 : 0, hands: [[-3.2 + wave * 0.7, -15.6], [3.4 + wave * 0.7, -16]], bare: toss }), P);
    if (toss) put(g, P, [cap(0, 1)], 1 + k * 1.5, hop - 14 - sin(k / 0.72 * PI) * 15, k * 9);
  }

  const shades = new WeakMap();                                    // abgedunkelte Druckfarben für den Schritt aus dem Tor
  function dim(P, k) {
    if (k <= 0) return P;
    if (!shades.has(P)) shades.set(P, []);
    const all = shades.get(P), i = Math.ceil(k * 5), to = c => mixInk(c, P.ramp[0], i / 5 * 0.9);
    return all[i] = all[i] || Object.assign({}, P, { ramp: P.ramp.map(to), ac: to(P.ac), glow: to(P.glow), shade: Object.fromEntries(Object.entries(P.shade).map(([n, c]) => [n, to(c)])) });
  }

  KK.drawCrew = function (g, P0, w) {
    const { p, t, crew } = w, party = w.phase === 'cheer' || w.phase === 'won', floor = w.ground(KK.DOOR) + 1;
    crew.men.forEach((m, i) => {
      if (m.st === 'in') return;
      const step = m.st === 'out' || m.st === 'enter' ? clamp(m.d, 0, 1) : 1, P = dim(P0, 1 - step), size = Z * lerp(0.84, 1, step), y = w.ground(m.x) + lerp(0.6, 1.8, step), work = m.st === 'work';
      g.save();
      // Im Tor verdecken Pfosten und Sturz die Figur, erst davor ist sie ganz zu sehen
      if (step < 1) { g.beginPath(); g.rect(KK.DOOR - 15 * Z, floor - 17 * Z, 30 * Z, 17 * Z + 1); g.clip(); }
      const busy = work && !party && m.load > 0, full = m.st === 'run' || m.st === 'out';
      if (m.role === 'bomb' && !party) {
        const n = Math.min(6, Math.ceil(m.load * 6 - 0.001)), b = busy ? p.bombs * 0.6 % 1 : 0, q = Math.min(1, b * 1.4);
        g.save(); g.translate(m.x - m.f * 12 * size, y); g.scale(size, size); cart(g, P, n, busy ? 1 + b * 2 : 0, m.f);
        if (busy && n) put(g, P, KK.shape('bomb'), lerp(m.f * 5, m.f * 2, q), lerp(-13, -8.4, q) - sin(q * PI) * 2.5, -m.f * PI / 2);
        g.restore();
      }
      g.translate(m.x, y); g.scale(m.dir * size, size);
      if (party) cheer(g, P, m, i, t); else if (busy) WORK[m.role](g, P, t, m.load); else walk(g, P, m, t, full);
      g.restore();
    });
  };
})(window);
