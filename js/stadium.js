/* Stadien der Stadionreise: als Körper im Schrägbild auf der Karte (drawStadium) und als Querschnitt im Level (Arena).
   Der Querschnitt wird vorgezeichnet, im Flug kommen nur Fahnen und Konfetti dazu. */
(function (root) {
  'use strict';
  const KK = root.KK, { mixInk: mix, clamp } = KK, PI = Math.PI, TAU = PI * 2, { sin, cos, abs, pow } = Math;

  /* Stadien nach id; gefüllt von den Etappen in js/etappen.
     Maße in Metern: a, b halbe Länge und Breite, n Rundung (2 Ellipse, 8 fast Rechteck), h Höhe, uo Dachkante (0 am Rasen, 1 an der Außenwand; auch als Funktion des Winkels).
     cw: Farben der Außenwand, wall: ihre Bänder von unten nach oben als Nummern in cw oder (i, k) => Farbe mit floors Bändern; i zählt die SEG Teile des Umlaufs
     seat: Vereinsfarben, seatAt: (i, j) => Farbe eines Blocks, wenn das übliche Muster nicht passt (j Reihe von unten, 0 bis 8). roof: Dachfarbe, at: Länge und Breite auf der Karte
     rim: (Winkel) => Faktor auf h, für geschwungene Dächer und höhere Tribünen. bulge: Wölbung der Außenwand nach außen
     map: { back, over, front }: zeichnet Wahrzeichen hinter dem Stadion, über dem Dach und davor, je (T) => … mit dem Werkzeug T aus drawStadium
     Arena: eigene Unterklasse von KK.Arena für den Querschnitt im Level */
  const STADIA = KK.STADIA = {};

  /* ---------- Karte: Körper im Schrägbild ---------- */
  const lerp = (p, q, k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
  const oval = (t, a, b, n) => { const c = cos(t), s = sin(t), r = pow(pow(abs(c) / a, n) + pow(abs(s) / b, n), -1 / n); return [c * r, s * r]; };
  // Echte Farben auf die fünf Druckfarben der Karte übertragen: kräftige werden Akzent, graue je nach Helligkeit Papier bis Dunkel
  const inked = P => c => {
    const v = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255), l = v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11;
    if (Math.max(...v) - Math.min(...v) > 0.42) return l > 0.6 ? mix(P.ac, P.l, 0.42) : P.ac;
    return l > 0.75 ? mix(P.p, '#ffffff', (l - 0.75) * 1.6) : l > 0.45 ? mix(P.l, P.p, (l - 0.45) / 0.3) : mix(P.d, P.l, l / 0.45);
  };
  const TILT = 0.66, YAW = -0.42, UP = 1.35, SEG = 96;             // Neigung, Drehung, Überhöhung, Teile je Umlauf

  // x, y: Mitte des Rasens, s: Bildpunkte je Meter
  function drawStadium(g, S, x, y, s, P) {
    const st = sin(TILT), ct = cos(TILT) * UP, ca = cos(YAW), sa = sin(YAW), col = inked(P), at = i => i / SEG * TAU;
    const depth = (X, Y) => X * sa + Y * ca, pr = (X, Y, Z) => [x + (X * ca - Y * sa) * s, y + (depth(X, Y) * st - Z * ct) * s];
    const pit = t => oval(t, 60, 42, 7), outer = t => oval(t, S.a, S.b, S.n), between = (t, u) => lerp(pit(t), outer(t), u), H = t => S.h * (S.rim ? S.rim(t) : 1), uo = t => typeof S.uo === 'function' ? S.uo(t) : S.uo;
    const path = pts => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); };
    const poly = (pts, c, w) => { path(pts); g.closePath(); g.fillStyle = c; g.fill(); if (w) { g.strokeStyle = c; g.lineWidth = w; g.stroke(); } };
    const line = (pts, c, w, min = 0.5) => { path(pts); g.strokeStyle = c; g.lineWidth = Math.max(min, w * s); g.stroke(); };
    const lit = (X, Y) => { const d = Math.hypot(X, Y) || 1; return (-(X * ca - Y * sa) * 0.85 + depth(X, Y) * 0.25) / d; };   // Licht von links
    const shade = (c, k) => k > 0 ? mix(c, '#ffffff', k * 0.22) : mix(c, '#1c1a20', -k * 0.5);
    const ring = Array.from({ length: SEG }, (_, i) => at(i + 0.5)), corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]], own = S.map || {};
    // Punkte einer Seite von hinten nach vorn; side -1 steht hinter dem Stadion, 1 davor
    const each = (list, side, fn) => { for (const p of list.filter(p => (depth(...p) >= 0 ? 1 : -1) === side).sort((p, q) => depth(...p) - depth(...q))) fn(...p); };
    const T = { g, S, P, x, y, s, st, ct, SEG, at, pr, depth, col, shade, lit, line, poly, pit, outer, between, H, uo, corners, each };
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
    const drop = S.h * 0.75; poly(ring.map(t => { const p = pr(...outer(t), 0); return [p[0] + drop * s, p[1] + drop * s * 0.35 * st]; }), 'rgba(43,42,34,.3)');
    if (own.back) own.back(T);
    // Ränge und Rasen, begrenzt durch die Dachkante
    g.save(); path(ring.map(t => pr(...between(t, uo(t)), H(t)))); g.clip();
    g.fillStyle = col('#4a4644'); g.fillRect(x - 200 * s, y - 260 * s, 400 * s, 460 * s);
    const ROWS = 9, quads = [], rise = (u, t) => 2 + H(t) * 0.86 * pow(u, 1.2);
    for (let i = 0; i < SEG; i++) for (let j = 0; j < ROWS; j++) {
      const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => pr(...between(at(a), b / ROWS), rise(b / ROWS, at(a))));
      if ((q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (q[1][1] - q[0][1]) <= 0) quads.push([depth(...outer(at(i + 0.5))), q, i, j]);
    }
    for (const [, q, i, j] of quads.sort((a, b) => a[0] - b[0])) {
      const c = j === 3 || j === 6 ? mix(S.seat[0], '#20201f', 0.55) : S.seatAt ? S.seatAt(i, j) : S.seat[Math.floor(i / 9) % 4 === 1 ? 1 : 0];
      poly(q, shade(col(i % 8 ? c : mix(c, '#e8e4da', 0.4)), -lit(...outer(at(i + 0.5))) * 0.55), 0.5);
    }
    const G = [mix(P.m, '#6f8a3c', 0.55), mix(P.l, '#7f9a48', 0.6)], W = '#f6f3e6', rect = (a, b, c, d) => [pr(a, b, 0), pr(c, b, 0), pr(c, d, 0), pr(a, d, 0)], box = (...a) => { const p = rect(...a); line([...p, p[0]], W, 0.9); };
    poly(rect(-60, -42, 60, 42), G[0]); for (let i = 0; i < 10; i++) poly(rect(-52.5 + i * 10.5, -34, -42 + i * 10.5, 34), G[i % 2]);
    box(-52.5, -34, 52.5, 34); line([pr(0, -34, 0), pr(0, 34, 0)], W, 0.9); line(Array.from({ length: 25 }, (_, i) => pr(cos(i / 24 * TAU) * 9.2, sin(i / 24 * TAU) * 9.2, 0)), W, 0.9); box(-52.5, -20, -36, 20); box(36, -20, 52.5, 20);
    for (const e of [-1, 1]) line([[-5, 0], [-5, 5], [5, 5], [5, 0]].map(([Y, Z]) => pr(e * 52.5, Y, Z)), '#ffffff', 1.4);
    g.restore();
    // Außenwand, nur die sichtbare Seite
    const free = typeof S.wall === 'function', bands = free ? Array.from({ length: S.floors }, (_, k) => k) : S.wall, K = bands.length, faces = [], out = (t, z) => { const f = 1 + (S.bulge || 0) * sin(z * PI), [X, Y] = outer(t); return pr(X * f, Y * f, H(t) * z); };
    for (let i = 0; i < SEG; i++) { const A = outer(at(i + 0.49)), B = outer(at(i + 0.51)), n = [B[1] - A[1], A[0] - B[0]]; if (depth(...n) > 0) faces.push([depth(...outer(at(i + 0.5))), i, lit(...n)]); }
    for (const [, i, L] of faces.sort((a, b) => a[0] - b[0])) bands.forEach((w, k) => {
      const p = (a, z) => out(at(a), z / K); poly([p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k + 1)], shade(col(free ? S.wall(i, k) : !w && i % 7 === 0 ? '#63686c' : S.cw[w]), L), 0.6);
    });
    // Dach
    const roof = Array.from({ length: SEG }, (_, i) => [depth(...outer(at(i + 0.5))), i]).sort((a, b) => a[0] - b[0]), top = (i, u) => pr(...between(at(i), u), H(at(i))), rim = u => Array.from({ length: SEG + 1 }, (_, i) => top(i, u(at(i))));
    for (const [, i] of roof) poly([top(i, uo(at(i))), top(i + 1, uo(at(i + 1))), top(i + 1, 1), top(i, 1)], shade(col(i % 5 ? S.roof : mix(S.roof, '#6d7276', 0.3)), lit(...outer(at(i + 0.5))) * 0.45), 0.6);
    line(rim(uo), col('#3a3836'), 1.4, 0.6); line(rim(() => 1), shade(col(S.cw[0]), 0.5), 1.2);
    if (own.over) own.over(T);
    if (own.front) own.front(T);
    g.restore();
  }

  /* ---------- Level: Querschnitt ---------- */
  const SH = 104, RH = 34, TOP = 222, PAD = 52, ROWS = 17, STEP = 4.4;   // Tribünen- und Dachhöhe, Bildhöhe, Rand, Reihen und Platzbreite
  const SKIN = ['#e0b48c', '#b67b52', '#7d4f36'], BANDEN = ['SPITTING DROMEDARY', 'KARAWANE FM', 'KAMELWIESE AIR', 'LAMA & SÖHNE'];
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };

  // Welche Plätze die Figur der Choreografie zeigen: zwei mal zwei Karten je Platz
  function mosaic(name, cols, rows) {
    const g = canvas(cols, rows).getContext('2d', { willReadFrequently: true }), s = KK.shape(name); let b = [1e9, 1e9, -1e9, -1e9];
    for (const z of s) for (const [x, y] of z.pts) b = [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)];
    const k = Math.min(rows * 0.94 / (b[3] - b[1]), cols * 0.6 / (b[2] - b[0])); g.translate(cols / 2 - (b[0] + b[2]) / 2 * k, rows * 0.97 - b[3] * k); g.scale(k, k); KK.paint(g, s, null, ['#000', '#000', '#000']);
    const d = g.getImageData(0, 0, cols, rows).data; return (c, r) => d[(r * cols + c) * 4 + 3] > 90;
  }

  /* Unterklassen für eigene Stadien überschreiben einzelne Teile. Reihenfolge im Bild: behind, stand, boards, roofing, je Seite flank, front, dann Tore und Flutlicht;
     live kommt in jedem Bild dazu, alles andere ist vorgezeichnet. TOP und PAD begrenzen das vorgezeichnete Bild nach oben und zur Seite */
  class Arena {
    // q: level.stadion, G: Höhe des Bodens, P: Druckfarben des Levels
    constructor(q, G, P) {
      const S = STADIA[q.id], N = P.N; Object.assign(this, { q, G, P, S, TOP, PAD, pics: [], top: G - SH - RH });   // top: Oberkante der Dächer
      this.conc = N ? mix(S.cw[0], P.d, 0.55) : S.cw[0]; this.concD = mix(this.conc, P.d, 0.4); this.dark = N ? mix(P.d, P.m, 0.3) : mix(P.m, P.d, 0.45);
      this.roof = N ? mix(S.roof, P.d, 0.5) : S.roof; this.roofD = mix(this.roof, P.d, 0.38); this.grass = N ? ['#3f8a4c', '#4c9c58'] : ['#4f9440', '#62a64f'];
      this.f0 = q.x0 + 26; this.f1 = q.x1 - 26; this.iL = q.x0 + q.sw; this.iR = q.rasen ? q.x1 - 34 : q.x1 - q.sw;   // Gegentribüne und Rasen
      this.sides = q.rasen ? [1] : [1, -1];
    }
    // zwei Bilder mit verschiedenen hüpfenden Fans; k: Bildpunkte je Welteinheit
    warm(k) {
      if (this.k === k) return; this.k = k; const { q, G, TOP, PAD } = this;
      this.pics = [0, 1].map(f => { const c = canvas((q.x1 - q.x0 + PAD * 2) * k, (TOP + 4) * k), g = c.getContext('2d'); g.setTransform(k, 0, 0, k, (PAD - q.x0) * k, (TOP - G) * k); this.section(g, f); return c; });
    }
    seen(x0, x1) { return x1 > this.q.x0 - this.PAD && x0 < this.q.x1 + this.PAD; }
    // joy: 0 ruhig bis 1 Torjubel
    draw(g, t, joy, still) {
      const { q, G, P, f0, f1 } = this, pic = this.pics[still ? 0 : Math.floor(t * (joy > 0 ? 6 : 1.7)) % 2]; if (pic) g.drawImage(pic, q.x0 - this.PAD, G - this.TOP, pic.width / this.k, pic.height / this.k);
      const [A, B] = this.S.seat, poly = (c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.fill(); }, amp = joy > 0 ? 3 : 1.6, tt = still ? 0 : t * (joy > 0 ? 9 : 4);
      for (let i = 0; i < 9; i++) {                                // Fahnen, im Choreo-Block bleiben die mittleren unten
        if (q.fans === 'choreo' && i > 1 && i < 7) continue;
        const x = f0 + 60 + i * (f1 - f0 - 120) / 8, y = G - 34 - i * 37 % 50 - (joy > 0 && !still ? abs(sin(t * 5 + i)) * 4 : 0), wv = sin(tt + i) * amp, [a, b] = i % 2 ? [A, B] : [B, A];
        g.fillStyle = P.d; g.fillRect(x - 0.4, y - 9, 0.8, 21);
        poly(a, [x, y - 9], [x + 9, y - 8 + wv], [x + 18, y - 9], [x + 18, y + 1], [x + 9, y + 2 + wv], [x, y + 1]); poly(b, [x, y - 5.6], [x + 9, y - 4.6 + wv], [x + 18, y - 5.6], [x + 18, y - 2.4], [x + 9, y - 1.4 + wv], [x, y - 2.4]);
      }
      this.live(g, t, joy, still);
    }
    confetti(g, t, joy) {
      if (joy <= 0) return; const { f0, f1, G, P, S } = this, n = Math.round(140 * Math.min(1, joy));
      for (let i = 0; i < n; i++) { g.save(); g.translate(f0 + (i * 97 + sin(t + i) * 6) % (f1 - f0), G - 132 + (i * 53 + t * 26) % 124); g.rotate(i + t * 2); g.fillStyle = [S.seat[0], P.p, P.glow, S.seat[1]][i % 4]; g.fillRect(-1.4, -0.8, 2.8, 1.6); g.restore(); }
    }
    pitch(g) {
      const { q, G, P, iL, iR, grass } = this, a = iL - 6, b = iR + 6, w = (b - a) / 10;
      for (let i = 0; i < 10; i++) { g.fillStyle = grass[i % 2]; g.fillRect(a + w * i, G - 0.6, w + 0.4, 8.6); }
      g.fillStyle = '#f7f3e4'; for (const e of [0.17, 0.5, 0.83]) g.fillRect(a + (b - a) * e - 1, G - 0.6, 2, 8.6);
      g.fillStyle = mix(grass[0], P.d, 0.5); g.fillRect(a, G + 8, b - a, 1.6); g.fillStyle = P.edge; g.fillRect(q.x0 - 14, G - 0.4, a - q.x0 + 14, 3); g.fillRect(b, G - 0.4, q.x1 - b + 14, 3);
    }

    poly(g, c, ...p) { g.fillStyle = c; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); }
    line(g, c, w, ...p) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }
    from(e) { const { x0, x1 } = this.q; return u => e > 0 ? x0 + u : x1 - u; }   // e 1 misst vom linken Rand nach innen, -1 vom rechten; negative u liegen draußen

    behind(g) { }                                                  // hinter der Gegentribüne
    front(g) { }                                                   // vor den Tribünen
    live(g, t, joy, still) { }                                     // Bewegtes; still: ruhige Darstellung gewünscht
    shirt(c, r, h) { const { S: { seat }, P } = this; return h < 0.55 ? seat[0] : h < 0.82 ? seat[1] : h < 0.92 ? P.l : P.d; }   // Farbe eines Fans auf Platz c in Reihe r, h streut von 0 bis 1

    section(g, frame) {
      const { q, G, P, S, conc, iL, iR } = this;
      this.behind(g); this.stand(g, frame); this.boards(g); this.roofing(g);
      for (const e of this.sides) this.flank(g, e, frame);
      this.front(g);
      if (q.rasen) { const x = KK.DOOR, s = 0.7; g.fillStyle = conc; g.fillRect(x - 19 * s, G - 21 * s, 38 * s, 21 * s + 2); g.fillStyle = P.shade[0]; g.fillRect(x - 15 * s, G - 17 * s, 30 * s, 17 * s + 2); g.fillStyle = S.seat[0]; g.fillRect(x - 19 * s, G - 23 * s, 38 * s, 2.2); }   // Spielertunnel statt Häuschen
      else for (const [x, f] of [[iL + 36, 1], [iR - 36, -1]]) this.goal(g, x, f);
      if (P.N) this.lights(g);
    }
    // Gegentribüne mit Publikum oder Choreografie
    stand(g, frame) {
      const { q, G, P, S, conc, concD, dark, f0, f1, top } = this, [A, B] = S.seat, rowH = (SH - 20) / ROWS, cols = Math.floor((f1 - f0) / STEP), choreo = q.fans === 'choreo', card = choreo && mosaic(q.bild, cols * 2, ROWS * 2);
      const fan = (x, y, c, skin, r) => { g.fillStyle = c; g.fillRect(x - r * 1.15, y, r * 2.3, r * 2.3); g.fillStyle = skin; g.beginPath(); g.arc(x, y - r * 0.9, r, 0, 7); g.fill(); };
      this.poly(g, dark, [f0, G], [f0, G - SH - 14], [f1, G - SH - 14], [f1, G]);
      for (let r = 0; r < ROWS; r++) {
        const y = G - 12 - r * rowH;
        if (!choreo && (r === 5 || r === 11)) { g.fillStyle = conc; g.fillRect(f0, y - rowH * 0.8, f1 - f0, rowH * 0.72); continue; }
        g.fillStyle = mix(dark, conc, 0.22); g.fillRect(f0, y - 0.6, f1 - f0, 1);
        for (let c = 0; c < cols; c++) {
          if (choreo) {
            for (const a of [0, 1]) for (const b of [0, 1]) { g.fillStyle = card(c * 2 + a, (ROWS - 1 - r) * 2 + b) ? B : mix(A, P.d, ((c >> 3) % 2 ? 0 : 0.16) + ((c * 7 + r * 13 + a) % 11 === frame ? 0.07 : 0)); g.fillRect(f0 + c * STEP + a * 2.2, y - 5 + b * 2.55, 2.3, 2.65); }
            continue;
          }
          if (c % 23 === 11) continue;                             // Treppe
          const h = (c * 73 + r * 151 + c * r * 7) % 97 / 97, up = (c * 5 + r * 3 + c * r) % 4 === frame ? 1.2 : 0;
          fan(f0 + c * STEP + 2 + r % 2 * 0.9, y - 2.9 - up, this.shirt(c, r, h), SKIN[h < 0.5 ? 0 : h < 0.8 ? 1 : 2], 1.25);
        }
      }
      g.globalAlpha = choreo ? 0.1 : 0.34; g.fillStyle = dark; g.fillRect(f0, G - SH - 14, f1 - f0, SH + 14); g.globalAlpha = 1;   // tritt zurück, damit das Flugzeug vorn bleibt
      if (q.rasen) this.poly(g, concD, [f1 - 5, G + 2], [f1 - 5, top + 12], [f1, top + 12], [f1, G + 2]);
    }
    // Werbebande
    boards(g) { const { G, P, iL, iR } = this; g.fillStyle = P.d; g.fillRect(iL - 6, G - 11, iR - iL + 12, 11); g.fillStyle = P.p; g.font = '400 7.6px "League Gothic", Impact, sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'center'; BANDEN.forEach((s, i) => g.fillText(s, iL + (iR - iL) * (i + 0.5) / 4, G - 5.2)); }
    // Dach der Gegentribüne
    roofing(g) {
      const { roof, roofD, f0, f1, top } = this;
      this.poly(g, roofD, [f0 - 4, top + 14], [f1 + 4, top + 14], [f1 - 10, top + 26], [f0 + 10, top + 26]); this.poly(g, roof, [f0 - 8, top + 8], [f1 + 8, top + 8], [f1 + 4, top + 15], [f0 - 4, top + 15]);
      for (let x = f0 + 8; x < f1 - 24; x += 17) this.line(g, roof, 0.7, [x, top + 15], [x + 8.5, top + 25], [x + 17, top + 15]);
    }
    // Seitentribüne im Schnitt samt Dach
    flank(g, e, frame) {
      const { q: { sw }, G, P, S, conc, concD, dark, top } = this, [A, B] = S.seat, X = this.from(e), D = 13, run = (sw - 14) / D, drop = (SH - 9) / D, step = i => G - SH + drop * i, box = (u, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.min(X(u), X(u + w)), y, w, h); };
      const outline = [[X(0), G + 2], [X(0), G - SH]]; for (let i = 0; i < D; i++) outline.push([X(8 + run * i), step(i)], [X(8 + run * (i + 1)), step(i)]); outline.push([X(sw - 6), G + 2]);
      this.poly(g, concD, ...outline); box(0, G - SH, 8, SH + 2, conc);
      for (let i = 1; i < 4; i++) this.poly(g, conc, [X(i * 23), G + 2], [X(i * 23 + 4), G + 2], [X(i * 23 + 4), step((i * 23 - 4) / run) + 9], [X(i * 23), step((i * 23 - 8) / run) + 9]);
      for (let i = 0; i < 3; i++) for (let k = 0; k < 3 - i; k++) { box(12 + i * 23, G - 20 - k * 27, 14, i === 2 ? 10 : 13.6, dark); box(14 + i * 23, G - 18 - k * 27, 10, 3, P.glow); }
      for (let i = 0; i < D; i++) {
        const x = X(8 + run * (i + 0.5)), y = step(i) - (i % 3 === frame ? 1.4 : 0), skin = SKIN[i % 3]; g.fillStyle = i % 3 ? A : B; g.fillRect(x - 2, y - 7, 4, 7 + step(i) - y); g.fillStyle = skin; g.beginPath(); g.arc(x, y - 9, 2, 0, 7); g.fill();
        if (i % 4 === 1) for (const d of [-1, 1]) this.line(g, skin, 1, [x + d * 2, y - 6], [x + d * 4, y - 12]);
      }
      this.canopy(g, X, e);
    }
    canopy(g, X, e) {                                              // Dach der Seitentribüne
      const { q: { sw }, G, conc, roof, roofD, top } = this;
      this.poly(g, roof, [X(-6), top + 2], [X(sw + 4), top + 15], [X(sw + 4), top + 19], [X(-6), top + 13]); this.poly(g, roofD, [X(-6), top + 11], [X(sw + 4), top + 18], [X(sw + 4), top + 19.6], [X(-6), top + 14]); this.poly(g, conc, [X(0), G - SH], [X(5), G - SH], [X(5), top + 10], [X(0), top + 10]);
    }
    // Flutlicht unter dem Dach
    lights(g) {
      const { q: { x0, x1 }, G, P, iL, iR, top } = this;
      for (const x of [iL + 2, iR - 2]) {
        const y = top + 18, L = G - y; g.fillStyle = P.glow; g.globalAlpha = 0.13;
        for (const a of [0.55, 1.05]) { const dx = Math.tan(x < (iL + iR) / 2 ? a : -a) * L, a0 = clamp(x + dx - 36, x0, x1), a1 = clamp(x + dx + 36, x0, x1); g.beginPath(); g.moveTo(x - 2, y); g.lineTo(x + 2, y); g.lineTo(a1, G); g.lineTo(a0, G); g.fill(); }
        g.globalAlpha = 1; g.fillRect(x - 7, y - 2, 14, 3.4);
      }
    }
    // Leuchtender Gitterturm; k dunkelt die hinteren ab
    tower(g, x, h, w, k) {
      const { P, G } = this, lit = '#f6e8bd', y = G - h, n = Math.round(h / w * 0.8);
      if (P.N) { g.fillStyle = P.glow; for (const [a, r, u] of [[0.1, 1.9, 1], [0.12, 1.2, 0.5]]) { g.globalAlpha = a; g.fillRect(x - w * r, y - w * u, w * r * 2, h + w * u); } g.globalAlpha = 1; }
      g.fillStyle = mix(lit, P.d, k); g.fillRect(x - w / 2, y, w, h + 2); g.fillStyle = mix(lit, P.d, k + 0.24); g.fillRect(x + w * 0.16, y, w * 0.34, h + 2);
      g.strokeStyle = mix(P.m, P.d, 0.35); g.lineWidth = 0.9; g.beginPath(); for (let i = 0; i <= n; i++) { const a = y + h * i / n; g.moveTo(x + w / 2, a); g.lineTo(x - w / 2, a); if (i < n) g.lineTo(x + w / 2, a + h / n); } g.stroke();
      g.fillStyle = P.d; g.fillRect(x - w * 0.7, y - 2.4, w * 1.4, 3);
    }
    // Dachbogen als Fachwerk
    arch(g, a, b, up, k) {
      const { P, G } = this, c = mix('#f4f6f6', P.d, k), d = mix(c, P.d, 0.35), y0 = G - SH - 14, at = (i, r) => [a + (b - a) * i / 40, y0 - r * pow(sin(i / 40 * PI), 0.8)];
      const curve = (r, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (let i = 0; i <= 40; i++) g.lineTo(...at(i, r)); g.stroke(); };
      g.strokeStyle = d; g.lineWidth = 0.9; g.beginPath(); for (let i = 1; i < 40; i++) { g.moveTo(...at(i, up)); g.lineTo(...at(i + (i % 2 ? 1 : -1), up - 8)); } g.stroke(); curve(up - 8, d, 1.8); curve(up, c, 3);
    }
    goal(g, x, f) {
      const { P, G } = this, W = 26, H = 30, end = (u, v) => [x - f * W * u, G - H * v];
      const line = (c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); p.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.stroke(); };
      g.globalAlpha = 0.75; for (let i = 0; i <= 6; i++) { line('#fbf7ea', 0.5, end(i / 6, 0), end(i / 6 * 0.55, 1)); line('#fbf7ea', 0.5, end(0, i / 6), end(1 - 0.45 * i / 6, i / 6)); } g.globalAlpha = 1;
      line(P.d, 2.6, end(-0.03, 0), end(-0.03, 1.02), end(0.55, 1.02)); line('#fffaf0', 1.8, end(0, 0), end(0, 1), end(0.55, 1), end(1, 0));
    }
  }
  Object.assign(KK, { drawStadium, Arena });
})(typeof globalThis !== 'undefined' ? globalThis : window);
