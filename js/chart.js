/* Levelauswahl als Flugkarte: Papier, Route und Figuren auf Canvas, Stationen und Texte als echte Knöpfe darüber. */
(function (root) {
  'use strict';
  const KK = root.KK, { LEVELS, THEMES, palette, mixInk: mix, paint, shape, clamp } = KK;
  const P = palette(THEMES.weltkrieg), PAPER = P.p;                 // die Karte selbst ist in den Farben von 1917 gedruckt
  const MARKS = ['trex', 'elephant', 'castle', 'loco', 'hangar', 'panzer', 'radome', 'quad', 'crab', 'chrono'];
  // Kartenpunkte im Querformat, bezogen auf 1440 × 900
  const WIDE = { home: [92, 800], duel: [630, 296], tour: [555, 492], at: [[258, 716], [470, 778], [690, 716], [912, 778], [1150, 716], [1300, 470], [1070, 372], [800, 470], [880, 196], [1236, 196]] };

  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  const trace = (g, pts) => pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
  const disc = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const boxes = new Map();
  function box(name) {
    let b = boxes.get(name); if (b) return b;
    b = [1e9, 1e9, -1e9, -1e9];
    for (const z of shape(name, 0)) for (const [x, y] of z.pts) { const q = (z.w || 0) / 2; b = [Math.min(b[0], x - q), Math.min(b[1], y - q), Math.max(b[2], x + q), Math.max(b[3], y + q)]; }
    boxes.set(name, b); return b;
  }
  function figure(g, name, x, y, s, pal, flat) { g.save(); g.translate(x, y); g.scale(s, s); paint(g, shape(name, 0), pal, flat ? [flat, flat, flat] : null); g.restore(); }
  // Figur mittig einpassen, Füße auf y
  function fit(g, name, cx, y, w, h, pal, flat) { const b = box(name), s = Math.min(w / (b[2] - b[0]), h / (b[3] - b[1])); figure(g, name, cx - (b[0] + b[2]) / 2 * s, y - Math.min(b[3], 2) * s, s, pal, flat); }
  function ridge(g, x0, x1, y, amp, len, ph, c, bottom) {
    g.fillStyle = c; g.beginPath(); g.moveTo(x0, bottom);
    for (let x = x0; x <= x1 + 2; x += 2) g.lineTo(x, y - amp * (0.5 + 0.32 * Math.sin(x / len + ph) + 0.18 * Math.sin(x / len * 2.6 + ph * 2)));
    g.lineTo(x1, bottom); g.fill();
  }
  // Blick in ein Zeitalter durch ein rundes Fenster
  function porthole(g, i, x, y, R, ring) {
    const T = THEMES[LEVELS[i].scenery], Q = palette(T), u = R / 120, x0 = x - R, y0 = y - R, gy = y0 + R * 1.6, sx = x0 + R * 1.4, sy = y0 + R * 0.6;
    g.save(); g.beginPath(); g.arc(x, y, R, 0, 7); g.clip();
    g.fillStyle = Q.sky[0]; g.fillRect(x0, y0, R * 2, R * 2); [250, 185, 125, 72].forEach((r, k) => disc(g, sx, sy, r * u * 1.25, Q.sky[k + 1]));
    disc(g, sx, sy, 36 * u, Q.N ? Q.p : Q.ac); if (T.hole) disc(g, sx, sy, 32 * u, Q.d);
    ridge(g, x0, x + R, gy - R * 0.1, R * 0.24, 95 * u, i * 1.7 + 1, Q.farHill, y + R); ridge(g, x0, x + R, gy, R * 0.16, 62 * u, i * 2.3, Q.mid, y + R);
    fit(g, MARKS[i], x, gy + 1, R * 1.35, R * 0.84, Q);
    g.fillStyle = Q.edge; g.fillRect(x0, gy, R * 2, R); ridge(g, x0, x + R, gy + 12 * u, 6 * u, 40 * u, i, Q.ground, y + R); ridge(g, x0, x + R, gy + 34 * u, 9 * u, 70 * u, i * 3, Q.d, y + R);
    g.restore(); g.lineWidth = Math.max(2.5, R * 0.05); g.strokeStyle = ring; g.beginPath(); g.arc(x, y, R, 0, 7); g.stroke();
  }

  // Poststempel mit Flugzeug für das Telegramm
  function stamp(cv) {
    cv.width = cv.height = 244; const g = cv.getContext('2d'); g.scale(2, 2); g.globalAlpha = 0.85; g.strokeStyle = P.ac;
    for (const [r, w] of [[58, 3], [48, 1.6]]) { g.lineWidth = w; g.beginPath(); g.arc(61, 61, r, 0, 7); g.stroke(); }
    figure(g, 'plane', 59, 60, 1.7, P, P.ac);
  }

  function rose(g, x, y, q) {
    g.save(); g.translate(x, y); g.scale(q, q);
    for (let i = 0; i < 8; i++) { const long = i % 2 === 0 ? 42 : 24; g.save(); g.rotate(i * Math.PI / 4); for (const d of [1, -1]) { g.fillStyle = long > 30 ? (d > 0 ? P.d : P.m) : P.l; g.beginPath(); g.moveTo(0, -long); g.lineTo(7 * d, -7); g.lineTo(0, 0); g.fill(); } g.restore(); }
    g.restore();
  }
  function folds(g, { W, H, tall }) {
    const cols = tall ? 3 : 6, rows = tall ? 4 : 2;
    for (let i = 0; i < cols; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.12)' : 'rgba(43,42,34,.05)'; g.fillRect(W * i / cols, 0, W / cols, H); g.fillStyle = 'rgba(43,42,34,.13)'; if (i) g.fillRect(W * i / cols, 0, 1.5, H); }
    for (let i = 1; i < rows; i++) g.fillRect(0, H * i / rows, W, 1.5);
  }
  // unter der Schrift setzen die Linien aus, wie auf echten Karten
  function clearLabels(g, box) {
    const o = box.getBoundingClientRect(); g.fillStyle = PAPER;
    for (const s of box.querySelectorAll('.label > *')) { const r = s.getBoundingClientRect(); if (!r.width) continue; g.beginPath(); g.roundRect(r.left - o.left - 6, r.top - o.top - 1, r.width + 12, r.height + 2, 6); g.fill(); }
  }
  // Route: geflogen rot, der Rest gestrichelt
  function track(g, u, flown, open) {
    g.lineJoin = 'round'; g.strokeStyle = P.m; g.lineWidth = Math.max(2, 3 * u); g.setLineDash([g.lineWidth, g.lineWidth * 3.3]); g.beginPath(); trace(g, open); g.stroke(); g.setLineDash([]);
    g.strokeStyle = P.ac; g.lineWidth = Math.max(2.5, 4.5 * u); g.beginPath(); trace(g, flown); g.stroke();
  }

  /* Eine Karte: levels, first ihr erstes Level in der Reise, layout(c) setzt home, at, H, r und big, box(c, i) die Fläche des Knopfs um die Station (Breite, darüber, darunter),
     hover(c, x) den Abstand des Flugzeugs zum Punkt x der Route, paint(c, g) malt das Bild. duel: hier steht der Dogfight */
  const ERAS = {
    levels: LEVELS, duel: true,
    layout(c) {
      const { W, V } = c;
      if (c.tall) {                                                // Hochformat: Route läuft im Zickzack nach unten, die Karte wird gescrollt
        const u = c.u = Math.min(1.7, W / 390), row = 90 * u, extra = (c.ui.duel ? 76 * u : 0) + (c.ui.tour ? 76 * u : 0), top = 236 * u + extra;   // Dogfight und Stadionreise stehen zwischen Menü und Route
        c.home = [40 * u, 200 * u + extra]; c.at = LEVELS.map((l, i) => [W * (i % 2 ? 0.74 : 0.35), top + i * row]);
        c.H = Math.max(V, top + 9 * row + 100 * u); c.r = 40 * u; c.big = 50 * u;
      } else {
        const u = c.u = Math.min(W / 1440, V / 900), low = V < 480, f = ([x, y]) => [x / 1440 * W, (y - (low ? 42 : 0)) / 900 * V];   // flache Handys: kleinere Fenster, Karte etwas höher
        c.home = f(WIDE.home); c.at = WIDE.at.map(f); c.H = V; c.r = (low ? 46 : 58) * u; c.big = (low ? 60 : 80) * u;
      }
    },
    box(c, i) { const R = c.radius(i), on = i < c.open; return on ? [R * 2, R * 1.62, R * 0.38 + 5] : [R * 2, Math.max(44, 84 * c.u), 11]; },
    hover: c => [-c.big * 0.62, -c.big * 1.5],
    paint(c, g) {
      const { W, H, u, at, open } = c;
      // Höhenlinien und Fluss
      const hills = c.tall ? [[0.85, 0.2, 5, 1.1], [0.1, 0.42, 6, 1.1], [0.95, 0.6, 6, 1.1], [0.2, 0.86, 6, 1.3]] : [[0.43, 0.37, 6, 1.5], [0.82, 0.47, 7, 1.2], [0.17, 0.71, 6, 1.5], [0.63, 0.94, 5, 1.9], [0.92, 0.1, 5, 1.4]];
      g.lineWidth = Math.max(1, 1.3 * u); g.strokeStyle = mix(PAPER, P.l, 0.5);
      hills.forEach(([fx, fy, n, sx], j) => { for (let q = 1; q <= n; q++) { g.beginPath(); for (let a = 0; a < 6.28; a += 0.07) { const R = q * 24 * u * (1 + 0.2 * Math.sin(a * 3 + j * 2) + 0.1 * Math.sin(a * 5 + q * 0.4)); g.lineTo(fx * W + Math.cos(a) * R * sx, fy * H + Math.sin(a) * R * 0.8); } g.closePath(); g.stroke(); } });
      g.strokeStyle = mix(PAPER, P.l, 0.72); g.lineWidth = 15 * u; g.lineCap = 'round'; g.beginPath();
      if (c.tall) { g.moveTo(W + 20, H * 0.3); g.bezierCurveTo(W * 0.6, H * 0.36, W * 0.75, H * 0.47, W * 0.45, H * 0.5); g.bezierCurveTo(W * 0.2, H * 0.53, W * 0.3, H * 0.62, -20, H * 0.66); }
      else { const f = (...a) => a.map((v, i) => i % 2 ? v / 900 * H : v / 1440 * W); g.moveTo(...f(1470, 580)); g.bezierCurveTo(...f(1240, 640, 1120, 580, 980, 626)); g.bezierCurveTo(...f(800, 690, 660, 590, 470, 600)); g.bezierCurveTo(...f(300, 610, 180, 520, -30, 560)); }
      g.stroke();
      track(g, u, c.line.slice(0, open * c.N + 1), c.line.slice(open * c.N)); clearLabels(g, c.ui.chart);
      figure(g, 'home', c.home[0], c.home[1] + 4 * u, c.tall ? 0.8 * u : Math.max(0.62, 1.15 * u), P);
      at.forEach(([x, y], i) => {
        if (i < open) { if (i !== c.sel) porthole(g, i, x, y - c.r * 0.62, c.r, P.d); return; }
        disc(g, x, y, Math.max(5, 8 * u), PAPER); g.lineWidth = Math.max(2, 2.5 * u); g.strokeStyle = P.m; g.beginPath(); g.arc(x, y, Math.max(4.5, 7 * u), 0, 7); g.stroke();
        const s = c.tall ? 0.78 : 1; fit(g, MARKS[i], x, y - Math.max(9, 14 * u), 104 * u * s, 66 * u * s, P, mix(P.l, P.m, 0.25));
      });
      porthole(g, c.sel, at[c.sel][0], at[c.sel][1] - c.big * 0.62, c.big, P.ac);
      c.tall ? rose(g, W - 44 * u, 176 * u, 0.62 * u) : rose(g, 1360 / 1440 * W, 806 / 900 * H, u);
    }
  };

  class Chart {
    // ui: { title, chart, art, plane, levels, name, brief, best, go, flag, duel, badge, tour, tourBadge }, onStart(i) startet Level i der Reise. Ohne duel und tour fehlen deren Bilder auf der Karte
    constructor(ui, onStart) {
      Object.assign(this, { ui, onStart, map: ERAS, sel: 0, open: 1, first: 0, pos: 0, W: 0, H: 0, t: 0, drawn: 0, calm: matchMedia('(prefers-reduced-motion: reduce)') });
      ui.levels.addEventListener('click', e => { const b = e.target.closest('[data-level]'); if (!b) return; const i = +b.dataset.level; if (i === this.sel) onStart(this.pick); else this.select(i); });
      ui.go.addEventListener('click', () => onStart(this.pick));
      if (document.fonts) document.fonts.ready.then(() => { if (this.W) this.draw(); });   // Schriftmaße stehen erst jetzt fest
    }

    get pick() { return this.first + this.sel; }                   // gewähltes Level in der Zählung der ganzen Reise
    // save: { open, best, medals } der Reise, sel: Level der Reise. map zeigt ab ihrem Level first; sel, open und at der Karte zählen ab dort
    show(save, sel, map = ERAS) {
      const levels = map.levels, n = this.first = map.first || 0; this.map = map; this.save = save; this.open = clamp(save.open - n, 1, levels.length); this.sel = clamp(sel - n, 0, this.open - 1); this.pos = this.sel;
      this.ui.levels.replaceChildren(...levels.map((l, i) => {
        const li = el('li'), b = el('button'), done = save.medals[n + i] > 0; b.type = 'button'; b.dataset.level = i; b.disabled = i >= this.open;
        const label = el('span', 'label'); label.append(el('b', '', l.name), el('span', '', l.year)); if (done) label.append(el('span', 'pts', `${save.best[n + i].toLocaleString('de-DE')} Punkte`));
        b.append(label); b.setAttribute('aria-label', `Level ${n + i + 1}, ${l.name}, ${l.year}${b.disabled ? ', noch gesperrt' : done ? `, ${save.best[n + i].toLocaleString('de-DE')} Punkte` : ''}`);
        li.append(b); return li;
      }));
      this.W = 0; this.resize(); this.select(this.sel, true);
    }

    select(i, now) {
      if (i < 0 || i >= this.open) return;
      const l = this.map.levels[i], n = this.first + i, m = this.save.medals[n] || 0, ui = this.ui; this.sel = i;
      ui.name.replaceChildren(`${l.name}, `, el('span', '', l.year)); ui.brief.textContent = l.brief;
      ui.best.textContent = m ? `Dein Bestwert: ${this.save.best[n].toLocaleString('de-DE')} Punkte, ${m} von 3 Schrauben` : ''; ui.best.hidden = !m;
      if (now || this.calm.matches) this.pos = i;
      this.place(); this.draw(); this.fly();
      if (this.tall) { const y = this.at[i][1] - ui.title.clientHeight * 0.4; ui.title.scrollTo({ top: y, behavior: now || this.calm.matches ? 'auto' : 'smooth' }); }
    }

    resize() {
      const box = this.ui.title, W = box.clientWidth, V = box.clientHeight; if (!W || !V || !this.save) return;
      if (W === this.W && V === this.V) return;
      this.W = W; this.V = V; this.tall = W / V < 1.15;
      this.map.layout(this);
      box.classList.toggle('tall', this.tall); box.classList.toggle('low', !this.tall && V < 480); this.ui.chart.style.height = this.H + 'px'; this.ui.chart.style.setProperty('--u', this.u);
      box.style.setProperty('--u', this.u);
      const h = this.tall ? 48 : Math.max(46, 62 * this.u), b = this.flag = this.tall ? { h, s: 1.2, band: 120, w: 176 } : { h, s: h / 27, band: h * 3.5, w: h * 5.4 };   // Losfliegen-Banner
      for (const [n, v] of [['gh', b.h], ['gb', b.band], ['gw', b.w]]) box.style.setProperty('--' + n, v + 'px');
      this.spot(); this.route(); this.place(); this.draw(); this.fly(); this.wave();
    }

    // Dogfight und Stadionreise: eigene Stationen neben der Route, so groß wie ein Levelbild
    spot() {
      const { duel, badge, tour, tourBadge } = this.ui; for (const n of [duel, tour]) if (n) n.hidden = !this.map.duel; if (!duel || !this.map.duel) return;
      const { u, tall } = this, low = this.V < 480, r = this.duelR = tall ? 32 * u : this.r, k = Math.min(2, root.devicePixelRatio || 1), spot = ([x, y], row) => tall ? [16 * u, (136 + 76 * row) * u] : [(x + (low ? 20 : 0)) / 1440 * this.W, (y + (low ? 16 : 0)) / 900 * this.V - r];
      for (const [n, cv, at, row] of [[duel, badge, WIDE.duel, 0], [tour, tourBadge, WIDE.tour, 1]]) if (n) {
        const [x, y] = spot(at, row); cv.style.width = cv.style.height = r * 2 + 'px'; cv.width = cv.height = Math.round(r * 2 * k); n.style.left = x + 'px'; n.style.top = y + 'px';
      }
      this.duelists(); if (tour) { const g = tourBadge.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); KK.tourBadge(g, r); }
    }
    duelists() { const cv = this.ui.badge, g = cv.getContext('2d'), k = cv.width / (this.duelR * 2); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, cv.width, cv.height); KK.duelBadge(g, this.duelR, this.calm.matches ? null : this.t); }

    // weiche Kurve durch alle Stationen, abgetastet in 24 Schritten je Abschnitt
    route() {
      const p = [this.home, ...this.at], N = 24, out = [];
      for (let i = 0; i < p.length - 1; i++) {
        const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
        for (let k = 0; k < N; k++) {                              // Hermite: Richtung an jeder Station zeigt vom Vorgänger zum Nachfolger
          const t = k / N, t2 = t * t, t3 = t2 * t;
          out.push([0, 1].map(j => (2 * t3 - 3 * t2 + 1) * b[j] + (t3 - 2 * t2 + t) * 0.45 * (c[j] - a[j]) + (3 * t2 - 2 * t3) * c[j] + (t3 - t2) * 0.45 * (d[j] - b[j])));
        }
      }
      out.push(p[p.length - 1]); this.line = out; this.N = N;
    }
    point(s) { const q = clamp((s + 1) * this.N, 0, this.line.length - 1), i = Math.min(this.line.length - 2, Math.floor(q)), k = q - i, [a, b] = [this.line[i], this.line[i + 1]]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }

    radius(i) { return i === this.sel ? this.big : this.r; }
    place() {                                                      // Knöpfe über die Stationen legen
      if (!this.W) return;
      [...this.ui.levels.children].forEach((li, i) => {
        const b = li.firstChild, [x, y] = this.at[i], [w, up, down] = this.map.box(this, i);
        b.classList.toggle('sel', i === this.sel); b.setAttribute('aria-pressed', i === this.sel);
        b.style.left = x + 'px'; b.style.top = y - up + 'px'; b.style.minWidth = w + 'px'; b.style.paddingTop = up + down + 'px';
      });
    }

    draw() {
      const { W, H } = this; if (!W) return;
      const cv = this.ui.art, k = Math.min(2, root.devicePixelRatio || 1), g = cv.getContext('2d', { alpha: false });
      cv.width = Math.round(W * k); cv.height = Math.round(H * k); g.setTransform(k, 0, 0, k, 0, 0);
      g.fillStyle = PAPER; g.fillRect(0, 0, W, H); this.map.paint(this, g); folds(g, this);
    }

    // Flugzeug: eigenes kleines Canvas, damit die Karte beim Fliegen nicht neu gezeichnet wird
    fly() {
      if (!this.W) return;
      const cv = this.ui.plane, k = Math.min(2, root.devicePixelRatio || 1), s = Math.max(1.15, 2.3 * this.u) * (this.tall ? 0.72 : 1), w = 56 * s, h = 44 * s;
      const cw = Math.round(w * k), ch = Math.round(h * k); if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; cv.style.width = w + 'px'; cv.style.height = h + 'px'; }
      const [x, y] = this.point(this.pos), going = this.sel - this.pos, [nx, ny] = this.point(this.pos + (going ? Math.sign(going) * 0.05 : 0)), g = cv.getContext('2d');
      if (Math.abs(nx - x) > 0.5) this.face = nx < x ? -1 : 1; else if (!going) this.face = 1;
      const tilt = going ? clamp((ny - y) / Math.max(4, Math.abs(nx - x)), -0.5, 0.5) : -0.12;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cw, ch); g.setTransform(k * s, 0, 0, k * s, cw / 2, ch / 2); g.scale(this.face, 1); g.rotate(tilt);
      paint(g, shape('plane', 0), P);
      const n = this.calm.matches ? 9 : [9, 5, 8, 3][Math.floor(this.t * 24) % 4]; g.strokeStyle = P.d; g.lineWidth = 1; g.beginPath(); g.moveTo(14.5, -n); g.lineTo(14.5, n); g.stroke();
      const [dx, dy] = this.map.hover(this, x), bob = going || this.calm.matches ? 0 : Math.sin(this.t * 2) * 2 * this.u;
      cv.style.transform = `translate(${x + dx - w / 2}px, ${y + dy - h / 2 + bob}px)`;
    }
    // Losfliegen-Knopf: Flugzeug zieht ein wehendes Banner
    wave() {
      if (!this.W) return;
      const { h, s, band, w } = this.flag, cv = this.ui.flag, k = Math.min(2, root.devicePixelRatio || 1), cw = Math.round(w * k), ch = Math.round(h * k), g = cv.getContext('2d');
      if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
      const q = h / 60, t = this.calm.matches ? 0 : this.t, top = 4 * q, bot = h - 4 * q, mid = h / 2, px = w - 19 * s, off = x => Math.sin(x / (46 * q) + t * 3) * 3 * q * (1 - x / band);
      g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h);
      g.strokeStyle = P.d; g.lineWidth = Math.max(1, 1.4 * q); g.beginPath(); trace(g, [[band, top + 3], [px - 15 * s, mid], [band, bot - 3]]); g.stroke();
      const up = [], down = []; for (let i = 0; i <= 40; i++) { const x = band * i / 40; up.push([x, top + off(x)]); down.unshift([x, bot + off(x)]); }
      g.fillStyle = P.ac; g.beginPath(); trace(g, [...up, ...down, [14 * q, mid + off(14 * q)]]); g.fill();
      g.fillStyle = mix(P.ac, P.d, 0.4); g.fillRect(band - 5 * q, top, 5 * q, bot - top);
      figure(g, 'plane', px, mid, s, P);
      const n = this.calm.matches ? 9 : [9, 5, 8, 3][Math.floor(this.t * 24) % 4]; g.lineWidth = s; g.beginPath(); g.moveTo(px + 14.5 * s, mid - n * s); g.lineTo(px + 14.5 * s, mid + n * s); g.stroke();
    }
    tick(dt) {
      this.t += dt; const d = this.sel - this.pos;
      if (d) { const v = Math.max(1.6, Math.abs(d) * 2.4) * dt; this.pos = Math.abs(d) <= v ? this.sel : this.pos + Math.sign(d) * v; }
      if (d || !this.calm.matches) this.fly();
      if (!this.calm.matches) this.wave();
      if (!this.calm.matches && this.ui.duel && this.map.duel && this.W && this.t - this.drawn > 0.05) { this.drawn = this.t; this.duelists(); }
    }
  }
  Object.assign(KK, { Chart, stamp, chartKit: { P, trace, disc, rose, track, clearLabels } });
})(window);
