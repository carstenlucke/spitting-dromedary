/* Darstellung im Plakatdruck: flache Formen in fünf Druckfarben je Zeitalter, harte Schattenkanten.
   Figuren werden einmal in Bildschirmauflösung vorgezeichnet und danach nur noch kopiert. */
(function (root) {
  'use strict';
  const KK = root.KK;
  const { TYPES, FLYERS, clamp, rng } = KK;
  const Z = 0.7;                        // Maßstab der Formen in Welteinheiten
  const VIEW = 560;                     // sichtbare Breite in Welteinheiten
  const FAR = [0, 1.4], BALL = 0.95;    // Versatz und Größe der Silhouette am Horizont, Größe des Fußballs
  const CLOSE = 235;                    // dasselbe, wenn die Kamera an die Bodencrew heranfährt

  // Kulissen; die der Stadionreise kommen aus js/etappen dazu.
  // inks: dunkel, mittel, hell, Papier, Akzent. sun: x, y (Bildanteil), Radius. far: Silhouette, farAt: Versatz und Größe, farInk: eigene Farbe dafür
  const THEMES = {
    farn:        { inks: ['#20302c', '#56664f', '#9c9b6e', '#ddd2a8', '#b5502f'], sun: [0.2, 0.42, 36], far: 'b_ferns', deco: ['fern', 'fern', 'fern'] },
    antike:      { inks: ['#33291f', '#7a6242', '#b8995f', '#e8d8ae', '#a53f2a'], sun: [0.76, 0.36, 31], far: 'b_aqua', deco: ['cypress', 'cypress', 'cypress'] },
    mittelalter: { inks: ['#1f2a33', '#506269', '#93a097', '#d9d6be', '#a8402f'], sun: [0.24, 0.32, 29], far: 'b_castle', deco: ['oak', 'oak', 'oak'] },
    dampf:       { inks: ['#2a201e', '#6b4c3d', '#b08055', '#e6cd9d', '#a83d23'], sun: [0.62, 0.46, 33], far: 'b_works', deco: ['oak', 'stump', 'oak'] },
    weltkrieg:   { inks: ['#2b2a22', '#646044', '#a59765', '#e4d6ab', '#b7472a'], sun: [0.7, 0.46, 36], far: 'b_church', deco: ['stump', 'stump', 'stump'] },
    nacht:       { inks: ['#0f1a24', '#2b4150', '#5b7680', '#d8d4b4', '#b5492f'], sun: [0.8, 0.24, 22], far: 'b_city', deco: ['pine', 'pine', 'pine'], night: true },
    kalt:        { inks: ['#1e2b31', '#566c70', '#9aaba4', '#e3e2d0', '#b34a2c'], sun: [0.24, 0.32, 26], far: 'b_peaks', deco: ['pine', 'pine', 'pine'] },
    morgen:      { inks: ['#232a2f', '#5c6b6c', '#a89c84', '#ead9b8', '#bd5a2c'], sun: [0.55, 0.38, 29], far: 'b_arc', deco: ['turbine', 'turbine', 'cypress'] },
    sterne:      { inks: ['#1f1a28', '#574a5b', '#a07e78', '#e6cbae', '#b84e33'], sun: [0.2, 0.36, 52], moon: [0.44, 0.2, 11], far: 'b_domes', deco: ['moonrock', 'moonrock', 'moonrock'] },
    ende:        { inks: ['#12131b', '#34364a', '#74717f', '#dcd3c0', '#b0532f'], sun: [0.5, 0.34, 36], hole: true, far: 'b_shards', deco: ['shard', 'shard', 'shard'], night: true }
  };
  // Drehende Teile auf Figuren am Wegrand: Figur, Höhe der Nabe, Tempo
  const SPIN = { turbine: ['rotor', 58, 0.8] };

  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const trace = (g, pts, close, ox = 0, oy = 0) => { pts.forEach(([x, y], i) => i ? g.lineTo(x + ox, y + oy) : g.moveTo(x + ox, y + oy)); if (close) g.closePath(); };
  const bounds = (pts, pad = 0) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of pts) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return [a - pad, b - pad, c + pad, d + pad]; };

  function palette(T) {
    const [d, m, l, p, ac] = T.inks, N = !!T.night;
    const sky = N ? [mix(d, m, 0.25), mix(d, m, 0.5), mix(d, m, 0.75), m, mix(m, l, 0.35)] : [l, mix(l, p, 0.25), mix(l, p, 0.5), mix(l, p, 0.75), p];
    const far = T.farInk || (N ? mix(m, l, 0.12) : mix(l, m, 0.35));
    return {
      d, m, l, p, ac, N, sky, far, farHill: mix(N ? mix(m, l, 0.12) : far, sky[4], 0.3), farLight: mix(far, sky[4], 0.45), mid: N ? mix(d, m, 0.38) : mix(mix(m, l, 0.25), far, 0.62),
      ground: mix(d, m, 0.3), edge: mix(m, l, N ? 0.2 : 0.5), cloud: N ? mix(m, l, 0.25) : mix(p, '#ffffff', 0.25), smoke: mix(d, m, 0.62),
      ramp: N ? [mix(d, m, 0.15), mix(d, l, 0.42), mix(m, l, 0.7), mix(l, p, 0.45), p] : [d, mix(d, m, 0.62), mix(m, l, 0.35), mix(l, p, 0.35), p], glow: mix(p, '#ffe6a0', 0.5),
      shade: { 0: mix(d, '#000000', 0.3), 1: N ? mix(d, m, 0.4) : d, 2: N ? m : mix(d, m, 0.75), 3: mix(m, l, 0.7), 4: l, a: mix(ac, d, 0.45) }
    };
  }

  // eine Formenliste zeichnen; flat: Umriss in einer Farbe
  function paint(g, shape, P, flat) {
    g.lineCap = 'butt'; g.lineJoin = 'round';
    for (const z of shape) {
      const c = flat ? (z.t === 3 ? flat[1] : z.t === 'g' ? flat[2] : flat[0]) : z.t === 'a' ? P.ac : z.t === 'g' ? P.glow : P.ramp[z.t];
      g.beginPath(); trace(g, z.pts, !z.w);
      if (z.w) { g.strokeStyle = c; g.lineWidth = Math.max(0.8, z.w); g.stroke(); continue; }
      g.fillStyle = c; g.fill();
      if (flat || z.t === 'g') continue;
      const b = bounds(z.pts), w = b[2] - b[0], h = b[3] - b[1];
      if (w * h < 18) continue;                                     // Schattenkante rechts unten
      g.save(); g.clip(); g.beginPath(); g.rect(-500, -500, 1000, 1000); trace(g, z.pts, true, -Math.min(5, w * 0.2), -Math.min(4, h * 0.24));
      g.fillStyle = P.shade[z.t]; g.fill('evenodd'); g.restore();
    }
  }

  class Renderer {
    constructor(cv) { this.cv = cv; this.x = cv.getContext('2d', { alpha: false }); this.fx = []; this.shake = 0; this.cam = { x: 0, y: 0 }; this.calm = matchMedia('(prefers-reduced-motion: reduce)'); this.W = VIEW; this.H = 280; this.k = 1; this.full = { W: VIEW, H: 280, k: 1 }; this.wide = { x: 0, y: 0 }; this.near = 0; this.bmp = new Map(); }

    resize() {
      const r = this.cv.parentElement.getBoundingClientRect(), a = Math.max(0.3, r.width / Math.max(1, r.height));
      let w = VIEW, h = w / a;
      if (h > 400) { h = 400; w = Math.max(340, h * a); h = w / a; }
      if (h < 232) { h = 232; w = Math.min(820, h * a); h = w / a; }
      const px = Math.min(2560, Math.round(r.width * Math.min(2, root.devicePixelRatio || 1))), k = px / w;
      const W = px, Hh = Math.round(h * k);
      if (this.cv.width === W && this.cv.height === Hh && this.full.k === k && this.full.H === h) return;   // die Leinwand kann inzwischen eine andere Ansicht angepasst haben
      this.cv.width = W; this.cv.height = Hh; this.W = w; this.H = h; this.k = k; this.full = { W: w, H: h, k };
      this.bmp.clear(); if (this.w) { this.paintSky(); this.warm(); this.follow(1); }
    }

    load(world) {
      this.w = world; this.fx = []; this.shake = 0; this.near = 0; Object.assign(this, this.full); this.theme = THEMES[world.level.scenery]; this.P = palette(this.theme); this.bmp.clear();
      const r = rng(world.level.seed + 99), n = world.width, q = world.level.stadion; this.joy = 0; this.arena = q ? new (KK.STADIA[q.id].Arena || KK.Arena)(q, world.ground((q.x0 + q.x1) / 2), this.P) : null;
      this.deco = [];
      for (let x = world.runway ? 500 : 40; x < n - 20; x += 60 + r() * 130) {
        const t = this.theme.deco[Math.floor(r() * 3)];
        if (Math.abs(world.ground(x + 8) - world.ground(x - 8)) < 8 && !world.level.items.some(([k, ix]) => TYPES[k].flat && Math.abs(ix - x) < 26 + TYPES[k].w / 2) && !(q && x > q.x0 - 60 && x < q.x1 + 60)) this.deco.push({ t, x: Math.round(x), s: 0.8 + r() * 0.35 });
      }
      const hills = (len, amp, seed) => { const q = rng(seed), f = [q() * 6, q() * 6]; return x => amp * (0.5 + 0.32 * Math.sin(x / len + f[0]) + 0.18 * Math.sin(x / len * 2.6 + f[1])); };
      this.farH = hills(74, 38, world.level.seed + 5); this.midH = hills(48, 30, world.level.seed + 6);
      this.paintSky(); this.warm(); this.follow(1);
    }

    /* ---------- Vorgezeichnete Bilder ---------- */
    sprite(name, w = 0, mode = 0, s = Z) {                         // mode 0: Farbe, 1: Treffer, 2: fern
      const K = this.near > 0 ? this.full.k * this.zoom : this.full.k;   // herangefahren schärfer zeichnen
      const key = `${name}|${w}|${mode}|${s}|${K}`; let b = this.bmp.get(key); if (b) return b;
      const shape = KK.shape(name, w), P = this.P; let box = [1e9, 1e9, -1e9, -1e9];
      for (const z of shape) { const q = bounds(z.pts, (z.w || 0) / 2 + 0.8); box = [Math.min(box[0], q[0]), Math.min(box[1], q[1]), Math.max(box[2], q[2]), Math.max(box[3], q[3])]; }
      const k = K * s, c = canvas((box[2] - box[0]) * k, (box[3] - box[1]) * k), g = c.getContext('2d');
      g.setTransform(k, 0, 0, k, -box[0] * k, -box[1] * k);
      paint(g, shape, P, mode === 1 ? [P.p, P.p, P.p] : mode === 2 ? [P.far, P.farLight, P.ac] : null);
      b = { c, x: box[0] * s, y: box[1] * s, w: c.width / K, h: c.height / K }; this.bmp.set(key, b); return b;
    }
    warm() {                                                       // alles vorab zeichnen, damit im Flug nichts ruckelt
      for (const t of new Set(this.w.level.items.map(i => i[0]))) { this.sprite(t); if (!TYPES[t].flat && TYPES[t].kind !== 'balloon') { this.sprite(t, 1); this.sprite(t, -1); } }
      for (const t of this.w.level.planes.types || []) this.sprite(t);
      for (const t of ['plane', 'home', 'bomb']) this.sprite(t);
      if (this.arena) this.halo('plane');
      for (const d of this.deco) this.sprite(d.t);
      if (KK.hasShape(this.theme.far)) this.sprite(this.theme.far, 0, 2, (this.theme.farAt || FAR)[1]);
      if (this.arena) { this.sprite('ball', 0, 0, BALL); this.arena.warm(clamp(this.full.k * 1.5, 2, 5)); }
    }
    // Heller Umriss: hebt die eigene Maschine vom Publikum ab
    halo(name, R = 1.5) {
      const b = this.sprite(name), k = b.c.width / b.w, key = `${name}|halo|${k}`; let h = this.bmp.get(key); if (h) return h;
      const c = canvas(b.c.width + 2 * R * k, b.c.height + 2 * R * k), g = c.getContext('2d');
      for (let i = 0; i < 16; i++) g.drawImage(b.c, R * k * (1 + Math.cos(i * Math.PI / 8)), R * k * (1 + Math.sin(i * Math.PI / 8)));
      g.globalCompositeOperation = 'source-in'; g.fillStyle = this.P.p; g.fillRect(0, 0, c.width, c.height);
      h = { c, x: b.x - R, y: b.y - R, w: c.width / k, h: c.height / k }; this.bmp.set(key, h); return h;
    }
    // Bild zeichnen: x, y Ursprung; f = -1 spiegelt; a dreht; sy staucht (Rolle)
    put(name, x, y, { w = 0, mode = 0, f = 1, a = 0, s = Z, sy = 1, q = 1 } = {}) {
      const b = this.sprite(name, w, mode, s), g = this.x;
      if (f === 1 && !a && sy === 1 && q === 1) { g.drawImage(b.c, x + b.x, y + b.y, b.w, b.h); return; }
      g.save(); g.translate(x, y); if (a) g.rotate(a); g.scale(f * q, sy * q); g.drawImage(b.c, b.x, b.y, b.w, b.h); g.restore();
    }

    paintSky() {
      const { W, H, k } = this.full, { P } = this, T = this.theme, c = this.sky = canvas(this.cv.width, this.cv.height), g = c.getContext('2d'), u = Math.max(W, H * 1.6) / 400;
      g.setTransform(k, 0, 0, k, 0, 0); g.fillStyle = P.sky[0]; g.fillRect(0, 0, W, H);
      const sx = T.sun[0] * W, sy = T.sun[1] * H, disc = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
      [250, 185, 125, 72].forEach((r, i) => disc(sx, sy, r * u, P.sky[i + 1]));
      if (P.N) { const r = rng(4); g.fillStyle = P.l; for (let i = 0; i < 60; i++) g.fillRect(r() * W, r() * H * 0.7, 0.9, 0.9); }
      const R = T.sun[2] * Math.min(1, W / VIEW + 0.15);
      if (T.hole) { disc(sx, sy, R, P.p); disc(sx, sy, R - 2.6, P.d); } else disc(sx, sy, R, P.N ? P.p : P.ac);
      if (T.moon) disc(T.moon[0] * W, T.moon[1] * H, T.moon[2], P.l);
    }

    get zoom() { return clamp(this.full.W / CLOSE, 2, 2.4); }

    follow(k) {
      const p = this.w.p, { W, H } = this.full, face = Math.cos(p.a) >= 0 ? 1 : -1, c = this.wide;
      const ahead = face * W * (p.ground ? 0.12 : 0.2);
      const tx = clamp(p.x + ahead - W / 2, 0, this.w.width - W);
      // so tief wie möglich blicken, damit der Boden mit den Zielen im Bild bleibt
      const ty = clamp(clamp(this.w.ground(p.x) + 34 - H, p.y - H * 0.88, p.y - H * 0.17), Math.min(-10, KK.WORLD_H + 10 - H), Math.max(-10, KK.WORLD_H + 10 - H));
      c.x += (tx - c.x) * k; c.y += (ty - c.y) * Math.min(1, k * 2.5);
      this.frame();
    }
    // Ausschnitt zwischen Flugbild (near 0) und Nahaufnahme der Bodencrew (near 1)
    frame() {
      const { W, H, k } = this.full, p = this.w.p, n = this.near * this.near * (3 - 2 * this.near), z = Math.pow(this.zoom, n);
      this.W = W / z; this.H = H / z; this.k = k * z; this.cam.x = this.wide.x; this.cam.y = this.wide.y;
      if (!n) return;
      const w1 = W / this.zoom, h1 = H / this.zoom, q = (W - this.W) / (W - w1);
      const hut = KK.DOOR - 28, fit = clamp((hut + w1 + 6 - p.x) / 40, 0, 1), mid = p.x - w1 * 0.62;      // passt das Häuschen mit aufs Bild, kommt es mit aufs Bild
      const x1 = clamp(mid + (Math.min(hut, mid) - mid) * fit, 0, this.w.width - w1), y1 = this.w.ground(p.x) + Math.min(30, h1 * 0.22) - h1;
      this.cam.x += (x1 - this.wide.x) * q; this.cam.y += (y1 - this.wide.y) * q;
    }

    /* ---------- Effekte ---------- */
    events(list) {
      const P = this.P, add = o => this.fx.push(Object.assign({ vx: 0, vy: 0, g: 0, t: 0 }, o));
      const burst = (x, y, n, sp, cols, life, g = 60, size = 2) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = sp * (0.3 + Math.random() * 0.7); add({ k: 'dot', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * 0.3, g, life: life * (0.5 + Math.random() * 0.5), c: cols[i % cols.length], s: size }); } };
      for (const e of list) {
        if (e.t === 'boom') { add({ k: 'boom', x: e.x, y: e.y, life: 0.5, s: e.size, r: Math.random() * 6 }); burst(e.x, e.y, 6 + e.size / 3 | 0, 90, [P.ac, P.d, P.p], 0.9, 90, 2.2); for (let i = 0; i < e.size / 8; i++) add({ k: 'smoke', x: e.x + (Math.random() - 0.5) * e.size, y: e.y, vy: -14 - Math.random() * 16, life: 1.5, s: 4 + Math.random() * 4 }); this.shake = Math.max(this.shake, e.size / 10); }
        else if (e.t === 'poof') { for (let i = 0; i < 6; i++) add({ k: 'dust', x: e.x + (Math.random() - 0.5) * e.size, y: e.y + (Math.random() - 0.4) * e.size * 0.5, vx: (Math.random() - 0.5) * 30, vy: -8 - Math.random() * 14, life: 0.7 + Math.random() * 0.4, s: 4 + e.size * 0.12 }); }
        else if (e.t === 'bounce') { add({ k: 'ball', x: e.x, y: e.y - 3, vx: (Math.random() - 0.5) * 90, vy: -70 - Math.random() * 40, g: 190, life: 1.5 }); add({ k: 'dust', x: e.x, y: e.y, vy: -8, life: 0.5, s: 5 }); }
        else if (e.t === 'goal') { this.joy = 3.2; burst(e.x, e.y, 30, 100, [P.ac, P.p, P.glow, P.l], 1.5, 70, 2.4); add({ k: 'num', x: e.x, y: e.y - 26, vy: -14, life: 1.6, n: /pokal$/.test(e.who) ? 'POKAL!' : 'TOR!', c: P.N ? P.p : P.d, s: 22 }); }
        else if (e.t === 'spark') burst(e.x, e.y, 3, 60, [P.p, P.ac], 0.25, 60, 1.3);
        else if (e.t === 'shield') { add({ k: 'ring', x: e.x, y: e.y, life: 0.3, s: 12 }); }
        else if (e.t === 'dust') burst(e.x, e.y, 2, 30, [P.edge, P.ground], 0.35, 60, 1.4);
        else if (e.t === 'puff') add({ k: 'puff', x: e.x, y: e.y, life: 0.7, s: 6 });
        else if (e.t === 'helmet') { add({ k: 'helmet', x: e.x, y: e.y, vx: 20, vy: -95, g: 190, life: 1 }); add({ k: 'dust', x: e.x, y: e.y + 4, life: 0.4, s: 4 }); }
        else if (e.t === 'animal') burst(e.x, e.y - 4, 12, 40, [P.p, P.p, P.l], 0.8, 20);
        else if (e.t === 'bird') burst(e.x, e.y, 8, 40, [P.p, P.l], 0.9, 25);
        else if (e.t === 'points') add({ k: 'num', x: e.x, y: e.y, vy: -18, life: 1.2, n: (e.n > 0 ? '+' : '') + e.n, c: e.n > 0 ? (P.N ? P.p : P.d) : P.ac });
      }
    }

    tick(dt) {
      const w = this.w, p = w.p, close = w.crew.busy || w.phase === 'won';
      this.near = this.calm.matches ? +close : clamp(this.near + (close ? dt / 1.1 : -dt / 0.8), 0, 1);   // wer wenig Bewegung wünscht, bekommt einen Schnitt statt der Fahrt
      this.follow(1 - Math.pow(0.02, dt));
      this.shake = Math.max(0, this.shake - dt * 9); this.joy = w.phase === 'cheer' || w.phase === 'won' ? 1 : Math.max(0, this.joy - dt);
      for (const f of this.fx) { f.t += dt; f.vy += f.g * dt; f.x += f.vx * dt; f.y += f.vy * dt; const lift = f.k === 'ball' ? 3 : 0; if ((lift || f.k === 'dot') && f.y > w.ground(f.x) - lift) { f.y = w.ground(f.x) - lift; f.vy *= lift ? -0.6 : -0.3; f.vx *= lift ? 0.8 : 0.5; } }
      const puff = (x, y, s, life = 1.1) => this.fx.push({ k: 'smoke', x, y, vx: w.wind * 0.4, vy: -16, g: 0, t: 0, life, s });
      if (!p.dead && (p.falling || (p.hull < 45 && Math.random() < 0.2))) puff(p.x, p.y, p.falling ? 5 : 3);
      for (const e of w.ents) {
        if (e.boil > 0 && Math.random() < 0.6) puff(e.x, e.y - e.h, 5);
        else if (e.type === 'loco' && Math.random() < 0.12) puff(e.x + e.dir * 11, e.y - 22, 3, 1.2);
        else if (e.type === 'mill' && Math.random() < 0.05) puff(e.x + 17, e.y - 37, 3.4, 1.8);
      }
      if (w.level.volcano && Math.random() < 0.05) puff(w.level.volcano.x + (Math.random() - 0.5) * 20, w.ground(w.level.volcano.x) - 106, 6, 2.4);
      for (const r of w.rockets) if (Math.random() < 0.3) puff(r.x - Math.cos(r.a) * 9, r.y - Math.sin(r.a) * 9, 1.8, 0.6);
      this.fx = this.fx.filter(f => f.t < f.life); if (this.fx.length > 400) this.fx.splice(0, this.fx.length - 400);
    }

    /* ---------- Grundformen ---------- */
    disc(x, y, r, c) { if (r <= 0) return; const g = this.x; g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    line(x, y, a, len, c, w) { const g = this.x; g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'butt'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke(); }
    cloudlet(x, y, r, c) { const g = this.x; if (r <= 0) return; g.fillStyle = c; g.beginPath(); for (const [a, b, q] of [[0, 0, 1], [0.9, -0.4, 0.7], [-0.8, -0.3, 0.65], [0.2, -0.9, 0.6]]) { g.moveTo(x + a * r + q * r, y + b * r); g.arc(x + a * r, y + b * r, q * r, 0, 7); } g.fill(); }

    // Wolken gehören zum Himmel: Sie bleiben im Maßstab des Flugbilds, auch wenn die Kamera heranfährt. dy: Wackeln
    clouds(dy) {
      const g = this.x, { w, P, wide } = this, { W, k } = this.full, span = W + 200;
      g.setTransform(k, 0, 0, k, 0, 0); g.fillStyle = P.cloud;
      for (let i = 0; i < 6; i++) { const n = 60 + (i * 23) % 60, x = (((i * 173 - wide.x * 0.12 + w.t * (2 + w.wind * 0.08)) % span) + span) % span - 120, y = 26 + (i * 47) % 96 - (wide.y + dy) * 0.12; g.beginPath(); g.roundRect(x, y, n, 5, 2.5); g.roundRect(x + 12, y - 4.6, n * 0.55, 7, 3.5); g.fill(); }
    }

    /* ---------- Bild ---------- */
    draw() {
      const g = this.x, { w, P, W, H, k } = this, T = this.theme, t = w.t;
      const sh = this.calm.matches ? 0 : this.shake, cx = this.cam.x + (Math.random() - 0.5) * sh, cy = this.cam.y + (Math.random() - 0.5) * sh;
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(this.sky, 0, 0);
      this.clouds(cy - this.cam.y); g.setTransform(k, 0, 0, k, 0, 0);
      // Hügelketten: bewegen sich langsamer als der Boden, seitlich wie in der Höhe
      const low = 410 - H, base = H - 34;
      const hill = (fn, col, f, lift, vp) => { const o = this.cam.x * f, y0 = base - lift + (low - cy) * vp; g.fillStyle = col; g.beginPath(); g.moveTo(-4, H + 4); for (let x = -4; x <= W + 6; x += 5) g.lineTo(x, y0 - fn(x + o)); g.lineTo(W + 6, H + 4); g.fill(); return y0; };
      const y0 = hill(this.farH, P.farHill, 0.18, 14, 0.5);
      if (KK.hasShape(T.far)) for (let i = 0; i < 4; i++) { const [dx, s] = T.farAt || FAR, x = 300 + i * 620 + dx - this.cam.x * 0.18; if (x > -230 && x < W + 230) this.put(T.far, x, y0 + 5, { mode: 2, s }); }
      hill(this.midH, P.mid, 0.36, 2, 0.7);

      g.translate(-cx, -cy);
      const vis = (x, m = 70) => x > cx - m && x < cx + W + m;
      if (w.level.volcano && vis(w.level.volcano.x, 150)) this.put('b_volcano', w.level.volcano.x, w.ground(w.level.volcano.x) + 8, { mode: 2, s: 1.36 });
      const arena = this.arena && this.arena.seen(cx, cx + W) ? this.arena : null; if (arena) arena.draw(g, t, this.joy, this.calm.matches);
      if (w.level.rails) for (const [a, b] of w.level.rails) if (b > cx && a < cx + W) { const y = w.ground((a + b) / 2); g.fillStyle = P.d; g.fillRect(a, y - 1.4, b - a, 1.4); }
      for (const d of this.deco) if (vis(d.x)) { const y = w.ground(d.x) + 1.5; this.put(d.t, d.x, y, { q: d.s }); const spin = SPIN[d.t]; if (spin) this.put(spin[0], d.x, y - spin[1] * Z * d.s, { a: t * spin[2] + d.x, q: d.s }); }
      for (const e of w.ents) if (e.kind === 'light') this.beam(e, vis);
      if (w.runway && vis(74) && !(arena && arena.q.rasen)) this.put('home', 74, w.ground(74) + 1);
      for (const r of w.ruins) if (vis(r.x)) this.ruin(r);
      for (const e of w.ents) if (vis(e.x, 110)) this.ent(e, t);
      this.groundLayer(cx, cy); if (arena) arena.pitch(g);
      this.runway(t, vis);

      for (const e of w.ents) if (e.T.shield && vis(e.x, 160)) { g.strokeStyle = P.ac; g.lineWidth = 1.2; g.setLineDash([7, 5]); g.lineDashOffset = -t * 9; g.beginPath(); g.arc(e.x, e.y, e.T.shield, Math.PI, 0); g.stroke(); g.setLineDash([]); g.globalAlpha = 0.13; g.fillStyle = P.p; g.fill(); g.globalAlpha = 1; }
      for (const f of w.flocks) if (vis(f.x, 400)) for (const b of f.birds) { const up = Math.sin(b.ph) * 2.6, x = f.x + b.dx, y = f.y + b.dy; g.strokeStyle = P.N ? P.p : P.d; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x - 4.5, y - up); g.quadraticCurveTo(x - 2, y - 1.4, x, y); g.quadraticCurveTo(x + 2, y - 1.4, x + 4.5, y - up); g.stroke(); }
      for (const c of w.crows) if (vis(c.x)) this.flyer(c, t);
      for (const r of w.rocks) { this.disc(r.x, r.y, 4.2, P.d); this.disc(r.x - 0.8, r.y - 0.8, 2.4, P.ac); }
      for (const b of w.bombs) if (w.balls) this.put('ball', b.x, b.y, { a: b.x * 0.05, s: BALL }); else this.put('bomb', b.x, b.y, { a: Math.atan2(b.vy, b.vx) - Math.PI / 2 });
      for (const r of w.rockets) { this.line(r.x - Math.cos(r.a) * 6, r.y - Math.sin(r.a) * 6, r.a, 12, P.N ? P.p : P.d, 2.8); this.line(r.x + Math.cos(r.a) * 4, r.y + Math.sin(r.a) * 4, r.a, 3, P.ac, 2.8); this.disc(r.x - Math.cos(r.a) * 7, r.y - Math.sin(r.a) * 7, 1.5 + Math.random(), P.glow); }
      const p = w.p;
      this.planes(t);
      KK.drawCrew(g, P, w);
      for (const s of w.shots) this.shot(s);
      if (arena && !this.calm.matches) arena.confetti(g, t, this.joy);
      this.effects();

      // Pfeil zum nächsten Ziel oder nach Hause
      if (w.runway && !p.dead && !p.ground) {
        const list = w.phase !== 'fight' ? [{ x: 250 }] : w.ents.filter(e => e.T.obj);
        if (list.length && !list.some(e => e.x > cx && e.x < cx + W)) {
          const n = list.reduce((a, b) => Math.abs(b.x - p.x) < Math.abs(a.x - p.x) ? b : a), d = n.x > p.x ? 1 : -1;
          g.setTransform(k, 0, 0, k, 0, 0); const x = (d > 0 ? W - 14 : 14) + d * Math.sin(t * 6) * 2, y = H / 2;
          g.fillStyle = w.phase === 'return' ? (P.N ? P.p : P.d) : P.ac; g.beginPath(); g.moveTo(x + d * 8, y); g.lineTo(x - d * 5, y - 9); g.lineTo(x - d * 1.5, y); g.lineTo(x - d * 5, y + 9); g.fill();
        }
      }
    }

    planes(t) { this.plane(this.w.p, 'plane', t); }
    plane(p, name, t) {
      if (p.dead) return;
      const g = this.x;
      if (p.spotted > 0) { g.globalAlpha = 0.4; this.disc(p.x, p.y, 20, this.P.glow); g.globalAlpha = 1; }
      const r = Math.abs(p.roll) < 0.25 ? 0.25 : Math.abs(p.roll), sy = p.roll < 0 ? -r : r;
      const q = this.arena && this.arena.q, near = q ? clamp(Math.min(p.x - q.x0, q.x1 - p.x) / 30 + 1, 0, 1) : 0;
      if (near) { const h = this.halo(name); g.save(); g.globalAlpha = 0.9 * near; g.translate(p.x, p.y); g.rotate(p.a); g.scale(1, sy); g.drawImage(h.c, h.x, h.y, h.w, h.h); g.restore(); }
      this.put(name, p.x, p.y, { a: p.a, sy }); this.prop(p.x, p.y, p.a, 10.5, p.ground && p.thr < 0.02 ? 0 : t);
    }

    groundLayer(cx, cy) {
      const g = this.x, { w, P, W, H } = this, x0 = Math.floor(cx / 4) * 4 - 4, x1 = cx + W + 8, bottom = cy + H + 8;
      const top = (off, wave) => { for (let x = x0; x <= x1; x += 4) g.lineTo(x, w.ground(x) + off + (wave ? Math.sin(x / wave[0]) * wave[1] : 0)); };
      for (const [col, off, wave] of [[P.edge, 0, null], [P.ground, 5, [13, 1.6]], [P.d, 21, [32, 4]]]) { g.fillStyle = col; g.beginPath(); g.moveTo(x0, bottom); top(off, wave); g.lineTo(x1, bottom); g.fill(); }
    }

    runway(t, vis) {
      if (!this.w.runway || !vis(250, 260)) return;
      const g = this.x, { w, P } = this, y = w.ground(250), late = w.phase !== 'fight' && w.phase !== 'lost';
      if (late || P.N) for (let i = 0; i < 11; i++) this.disc(100 + i * 30, y - 1.4, 1.5, Math.floor(t * 6) % 11 === i ? P.glow : P.ac);
      if (this.arena && this.arena.q.rasen) return;                // dort ist der Rasen die Bahn
      g.fillStyle = P.l; g.fillRect(100, y, 300, 3.4); g.fillStyle = P.d; for (let i = 0; i < 10; i++) g.fillRect(110 + i * 30, y + 1.2, 13, 1);
      g.fillStyle = P.d; g.fillRect(400, y - 27, 1.2, 28);
      const len = 14 + Math.abs(w.wind) * 0.2, d = w.wind < 0 ? -1 : 1, sag = w.level.wind ? Math.sin(t * 5) : 6;       // Windsack
      for (let i = 0; i < 4; i++) { const a = i / 4, b = (i + 1) / 4; g.fillStyle = i % 2 ? (P.N ? P.p : P.d) : P.ac; g.beginPath(); g.moveTo(400.6 + d * len * a, y - 27 + sag * a); g.lineTo(400.6 + d * len * b, y - 27 + sag * b); g.lineTo(400.6 + d * len * b, y - 20.5 + sag * b - b * 2); g.lineTo(400.6 + d * len * a, y - 20.5 + sag * a - a * 2); g.fill(); }
    }

    ruin(r) {
      const g = this.x, P = this.P, n = r.w;
      g.fillStyle = P.d; g.beginPath(); g.moveTo(r.x - n / 2 - 2, r.y + 2);
      for (let i = 0; i <= 8; i++) g.lineTo(r.x - n / 2 + n * i / 8, r.y - 2 - ((i * 37 + Math.round(r.x)) % 7));
      g.lineTo(r.x + n / 2 + 2, r.y + 2); g.fill();
      g.fillStyle = P.smoke; g.fillRect(r.x - n * 0.2, r.y - 3, n * 0.24, 3); g.fillRect(r.x + n * 0.16, r.y - 2.4, n * 0.12, 2.4);
    }

    beam(e, vis) {
      if (!vis(e.x, 540)) return;
      const g = this.x, x = e.x, y = e.y - 9; g.globalAlpha = 0.34; g.fillStyle = this.P.p;
      g.beginPath(); g.moveTo(x + Math.cos(e.beam + 1.5) * 3, y + Math.sin(e.beam + 1.5) * 3); g.lineTo(x + Math.cos(e.beam + 0.12) * 520, y + Math.sin(e.beam + 0.12) * 520); g.lineTo(x + Math.cos(e.beam - 0.12) * 520, y + Math.sin(e.beam - 0.12) * 520); g.lineTo(x + Math.cos(e.beam - 1.5) * 3, y + Math.sin(e.beam - 1.5) * 3); g.fill(); g.globalAlpha = 1;
    }

    prop(x, y, a, off, t, len = 7) {
      const g = this.x, P = this.P, c = Math.cos(a), s = Math.sin(a); x += c * off; y += s * off;
      const n = t ? len * [1, 0.6, 0.85, 0.3][Math.floor(t * 40) % 4] : len;
      g.strokeStyle = P.N ? P.l : P.p; g.lineWidth = 1; g.beginPath(); g.moveTo(x - s * n, y + c * n); g.lineTo(x + s * n, y - c * n); g.stroke();
    }

    flyer(c, t) {
      const F = c.F, flap = F.soft && c.type !== 'kamera' ? 0.72 + 0.28 * Math.sin(c.ph * (c.type === 'icarus' ? 9 : 7)) : 1;
      if (F.mode === 'dog') {                                       // Formen blicken nach links: erst spiegeln, dann in Flugrichtung drehen
        this.put(c.type, c.x, c.y, { a: c.a, f: -1, sy: c.flip * flap });
        if (c.type === 'crow' || c.type === 'mono') this.prop(c.x, c.y, c.a, c.type === 'crow' ? 9.6 : 13, t, 6.5);
      } else {
        this.put(c.type, c.x, c.y, { a: c.a, f: -c.dir, sy: flap });
      }
      if (c.max > 6 && c.hp < c.max) this.health(c.x, c.y - 18, 18, c.hp / c.max);
    }

    health(x, y, n, v) { const g = this.x, P = this.P; g.fillStyle = P.d; g.fillRect(x - n / 2 - 1, y - 1, n + 2, 4); g.fillStyle = P.l; g.fillRect(x - n / 2, y, n, 2); g.fillStyle = P.ac; g.fillRect(x - n / 2, y, n * Math.max(0, v), 2); }

    ent(e, t) {
      const g = this.x, P = this.P, T = e.T, f = T.flat && e.kind !== 'flak' && e.kind !== 'sam' ? 1 : e.kind === 'tank' && e.type !== 'elephant' ? -(e.gun || e.dir) : -e.dir;
      const jit = e.boil > 0 ? Math.sin(t * 60) : 0, x = e.x + jit, y = e.y + 1, mode = e.flash > 0 || (e.boil > 0 && Math.sin(t * 24) > 0.3) ? 1 : 0;
      const step = T.w > 30 ? 9 : 4, w = T.flat || e.aim ? (e.aim ? 1 : 0) : [0, 1, 0, -1][Math.floor(e.x / step) & 3];
      if (e.kind === 'balloon') {
        const gx = e.home, gy = this.w.ground(gx); g.strokeStyle = P.d; g.lineWidth = 0.7; g.beginPath(); g.moveTo(e.x, e.y + 12); g.lineTo(gx, gy + 1); g.stroke();
        this.put(e.type, e.x, e.y + (e.type === 'kite' ? 18 : 16), { mode });
      } else {
        if (T.barrel) { const d = e.gunA === undefined ? -1.2 : e.gunA; this.line(e.x, e.y - T.muz[1] - (e.type === 'laser' ? 1 : 0), d, T.barrel + 2, P.d, 2.2); if (e.type === 'laser') this.disc(e.x + Math.cos(d) * (T.barrel + 2), e.y - T.muz[1] - 1 + Math.sin(d) * (T.barrel + 2), 1.4, P.glow); }
        if (e.type === 'roller') this.put('rollerring', x, y - 19 * Z, { a: e.x / (18 * Z), mode });
        this.put(e.type, x, y, { w, mode, f });
        if (e.kind === 'light') this.put('searchhead', e.x, e.y - 9, { a: e.beam, mode });
        if (e.warn && Math.sin(t * 30) > 0) { if (e.kind === 'boss') { this.disc(e.x + e.dir * 35, e.y - 50, 4, P.ac); this.disc(e.x + 3 * e.dir, e.y - 31, 6, P.ac); } else if (e.kind !== 'brute') this.disc(e.x, e.y - e.h + 2, 3.4, P.ac); }
      }
      if (e.hp < e.max && !e.boil && e.max > 3) this.health(e.x, (e.kind === 'balloon' ? e.y - e.h / 2 : e.y - e.h) - 8, e.kind === 'boss' ? 60 : 18, e.hp / e.max);
    }

    shot(s) {
      const P = this.P, g = this.x, a = Math.atan2(s.vy, s.vx), dark = P.N ? P.p : P.d;
      if (s.mine) { this.line(s.x, s.y, a, 6, P.N ? P.p : P.ac, 1.3); return; }
      switch (s.kind) {
        case 'arrow': this.line(s.x - Math.cos(a) * 4, s.y - Math.sin(a) * 4, a, 8, dark, 0.9); this.line(s.x + Math.cos(a) * 3, s.y + Math.sin(a) * 3, a, 2, P.ac, 1.8); break;
        case 'laser': this.line(s.x - Math.cos(a) * 5, s.y - Math.sin(a) * 5, a, 10, P.ac, 1.8); this.line(s.x - Math.cos(a) * 3, s.y - Math.sin(a) * 3, a, 6, P.glow, 0.7); break;
        case 'fire': { const r = 2 + (0.6 - s.life) * 9; this.disc(s.x, s.y, r, P.ac); this.disc(s.x, s.y, r * 0.55, P.glow); break; }
        case 'plasma': this.disc(s.x, s.y, 3.6, P.ac); this.disc(s.x, s.y, 2, P.glow); break;
        case 'spit': this.disc(s.x, s.y, 2.6, P.ac); this.disc(s.x - Math.cos(a) * 4, s.y - Math.sin(a) * 4, 1.4, P.ac); break;
        case 'stone': this.disc(s.x, s.y, 3.2, dark); this.disc(s.x - 0.8, s.y - 0.8, 1.7, P.l); break;
        case 'ball': this.put('ball', s.x, s.y, { a: s.x * 0.05, s: BALL }); break;
        case 'bullet': this.disc(s.x, s.y, 1.7, dark); break;
        default: this.disc(s.x, s.y, 2.7, dark); this.disc(s.x, s.y, 1.4, P.ac);
      }
      g.lineWidth = 1;
    }

    effects() {
      const g = this.x, P = this.P;
      for (const f of this.fx) {
        const k = f.t / f.life, { x, y } = f, out = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;      // Druck kennt kein Verblassen: Wolken schrumpfen
        if (f.k === 'dot') { g.fillStyle = f.c; g.fillRect(x - f.s / 2, y - f.s / 2, f.s, f.s); }
        else if (f.k === 'smoke') this.cloudlet(x, y, f.s * (0.6 + k * 0.5) * out, k < 0.35 ? P.d : P.smoke);
        else if (f.k === 'dust') this.cloudlet(x, y, f.s * (0.6 + k * 0.6) * out, P.N ? P.l : P.p);
        else if (f.k === 'puff') { this.cloudlet(x, y, f.s * (0.7 + k * 0.4) * out, P.smoke); if (k < 0.2) this.disc(x, y, f.s * 0.6, P.glow); }
        else if (f.k === 'helmet') { g.save(); g.translate(x, y); g.rotate(f.t * 9); g.fillStyle = P.smoke; g.beginPath(); g.arc(0, 0, 2.6, Math.PI, 0); g.fill(); g.restore(); }
        else if (f.k === 'ring') { g.strokeStyle = P.ac; g.lineWidth = 1.6; g.beginPath(); g.arc(x, y, f.s * (0.4 + k * 0.6), 0, 7); g.stroke(); }
        else if (f.k === 'boom') {
          const r = f.s * (0.4 + 0.6 * Math.sqrt(k)) * out, star = (R, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 18; i++) { const a = f.r + i / 18 * 6.283, q = i % 2 ? R * 0.66 : R; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); };
          star(r * 1.15, P.N ? P.ac : P.d); star(r * 0.92, k < 0.14 ? P.p : P.ac); star(r * 0.55, P.glow);
        }
        else if (f.k === 'ball') this.put('ball', x, y, { a: f.t * 9 * Math.sign(f.vx), s: BALL, q: out });
        else if (f.k === 'num') { g.font = `400 ${f.s || 13}px "League Gothic", Impact, sans-serif`; g.textAlign = 'center'; if (f.s) { g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = P.N ? P.d : P.p; g.strokeText(f.n, x, y); } g.fillStyle = f.c; g.fillText(f.n, x, y); }
      }
    }

    map(cv) {                                                      // Übersichtskarte im Armaturenbrett
      const q = Math.min(2, root.devicePixelRatio || 1), cw = Math.round(cv.clientWidth * q), ch = Math.round(cv.clientHeight * q);
      if (cw && (cv.width !== cw || cv.height !== ch)) { cv.width = cw; cv.height = ch; }
      const g = cv.getContext('2d'), w = this.w, P = this.P, W = cv.width, h = cv.height, k = W / w.width, u = q, yy = y => y / KK.WORLD_H * (h - 3 * u);
      g.fillStyle = mix(P.d, P.m, 0.35); g.fillRect(0, 0, W, h); g.fillStyle = P.m;
      g.beginPath(); g.moveTo(0, h); for (let i = 0; i <= W; i += 3 * u) g.lineTo(i, yy(w.ground(i / k))); g.lineTo(W, h); g.fill();
      const q0 = w.level.stadion; if (q0) { g.fillStyle = mix(P.m, P.l, 0.45); const y = w.ground(q0.x0 + 60); g.fillRect(q0.x0 * k, yy(y - 104), (q0.x1 - q0.x0) * k, yy(104)); }
      if (w.runway) g.fillStyle = P.p, g.fillRect(100 * k, yy(w.ground(250)) - u, Math.max(5 * u, 300 * k), 2.4 * u);
      g.fillStyle = mix(P.ac, '#ffffff', 0.12); for (const e of w.ents) if (e.T.obj) { const s = (e.kind === 'boss' ? 8 : 4.6) * u; g.fillRect(e.x * k - s / 2, yy(e.y) - s, s, s); }
      g.fillStyle = P.l; for (const c of w.crows) g.fillRect(c.x * k - 1.5 * u, yy(c.y) - u, 3 * u, 2 * u);
      g.strokeStyle = P.l; g.lineWidth = u; g.strokeRect(this.cam.x * k + 0.5, u / 2, this.W * k, h - u);
      if (!w.p.dead) { g.fillStyle = P.p; g.fillRect(w.p.x * k - 3 * u, yy(w.p.y) - 1.5 * u, 6 * u, 3 * u); }
    }
  }
  Object.assign(KK, { Renderer, THEMES, SPIN, palette, mixInk: mix, paint });
})(window);
