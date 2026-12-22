/* Darstellung: grobes Pixelbild, wird vom Browser ohne Glättung vergrößert. */
(function (root) {
  'use strict';
  const KK = root.KK;
  const { S, C, clamp, rng } = KK;
  const THEMES = {
    farm:   { sky: ['#4f9bc9', '#7fc0d6', '#bfe0cf', '#fbe7b0'], sun: '#fff6cf', sunAt: [0.74, 0.30], far: '#8fb9ac', mid: '#5f9a78', grass: '#7fae3f', edge: '#b9d25a', soil: '#7a5230', deep: '#5c3b27', deco: ['tree', 'tree', 'mill'] },
    mill:   { sky: ['#e0794f', '#f0a05c', '#f8c878', '#fdeab0'], sun: '#fff3c4', sunAt: [0.3, 0.45], far: '#c98a6c', mid: '#8f6a5c', grass: '#8a8a3a', edge: '#c9b84f', soil: '#6b4430', deep: '#4e3027', deco: ['mill', 'tree', 'tree'] },
    coast:  { sky: ['#5d7f95', '#86a8b0', '#b5cbc4', '#e6e3cd'], sun: '#fbf7e2', sunAt: [0.55, 0.22], far: '#7f9ea5', mid: '#557c86', grass: '#6f9a68', edge: '#a8c284', soil: '#8c7a60', deep: '#665746', deco: ['lighthouse', 'tree', 'tree'], sea: true },
    desert: { sky: ['#c4503a', '#e07a45', '#f2a95a', '#fbd98a'], sun: '#fff0b8', sunAt: [0.62, 0.52], far: '#b8664a', mid: '#8f4a3c', grass: '#d79a4c', edge: '#f3c56d', soil: '#a8633a', deep: '#7c432d', deco: ['cactus', 'cactus', 'pipe'] },
    alps:   { sky: ['#131638', '#1e2654', '#33407a', '#5a659c'], sun: '#f4efcf', sunAt: [0.78, 0.18], far: '#2c3566', mid: '#222a52', grass: '#5a7a8c', edge: '#a9c4cc', soil: '#3d4260', deep: '#2b2e48', deco: ['pine', 'pine', 'pine'], night: true },
    works:  { sky: ['#3f3350', '#77435a', '#b9594f', '#eb9554'], sun: '#ffd58a', sunAt: [0.5, 0.6], far: '#5d3f55', mid: '#432f45', grass: '#6b5a50', edge: '#93796a', soil: '#4a3838', deep: '#342830', deco: ['pipe', 'pipe', 'tree'], chimneys: true }
  };
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const FONT = { '0': [7, 5, 5, 5, 7], '1': [2, 6, 2, 2, 7], '2': [7, 1, 7, 4, 7], '3': [7, 1, 3, 1, 7], '4': [5, 5, 7, 1, 1], '5': [7, 4, 7, 1, 7], '6': [7, 4, 7, 5, 7], '7': [7, 1, 2, 2, 2], '8': [7, 5, 7, 5, 7], '9': [7, 5, 7, 1, 7], '-': [0, 0, 7, 0, 0], '+': [0, 2, 7, 2, 0] };

  class Renderer {
    constructor(cv) { this.cv = cv; this.x = cv.getContext('2d'); this.fx = []; this.shake = 0; this.cam = { x: 0, y: 0 }; this.calm = matchMedia('(prefers-reduced-motion: reduce)'); }

    resize() {
      const r = this.cv.parentElement.getBoundingClientRect(), a = Math.max(0.3, r.width / Math.max(1, r.height));
      let h = 244, w = h * a;
      if (w > 480) { w = 480; h = w / a; }
      if (w < 270) { w = 270; h = Math.min(400, w / a); }
      w = Math.round(w); h = Math.round(h);
      if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; if (this.w) this.paintSky(); }
      this.x.imageSmoothingEnabled = false;
    }

    load(world) {
      this.w = world; this.fx = []; this.shake = 0; this.theme = THEMES[world.level.scenery];
      const r = rng(world.level.seed + 99), n = world.width;
      this.deco = [];
      for (let x = 480; x < n - 20; x += 46 + r() * 90) {
        const t = this.theme.deco[Math.floor(r() * 3)];
        if (Math.abs(world.ground(x + 8) - world.ground(x - 8)) < 8 && !world.level.items.some(([k, ix]) => KK.TYPES[k].flat && Math.abs(ix - x) < 48)) this.deco.push({ t, x: Math.round(x) });
      }
      const hills = (len, amp, seed) => { const q = rng(seed), f = [q() * 6, q() * 6, q() * 6]; return Array.from({ length: 1400 }, (_, x) => Math.round(amp * (0.5 + 0.28 * Math.sin(x / len + f[0]) + 0.16 * Math.sin(x / len * 2.7 + f[1]) + 0.06 * Math.sin(x / len * 7 + f[2])))); };
      this.far = hills(80, 96, world.level.seed + 5); this.mid = hills(46, 62, world.level.seed + 6);
      this.follow(1); this.paintSky(); this.paintGround();
    }

    paintSky() {
      const { width: w, height: h } = this.cv, T = this.theme, c = this.sky = KK.makeCanvas(w, h), x = c.getContext('2d'), n = T.sky.length - 1;
      for (let j = 0; j < h; j += 2) for (let i = 0; i < w; i += 2) {
        const v = j / h * n, k = Math.min(n - 1, Math.floor(v));
        x.fillStyle = T.sky[k + ((v - k) * 16 > BAYER[(j / 2 % 4) * 4 + (i / 2 % 4)] + 0.5 ? 1 : 0)]; x.fillRect(i, j, 2, 2);
      }
      if (T.night) { const r = rng(4); for (let i = 0; i < 90; i++) { x.fillStyle = i % 4 ? '#8f9ace' : '#fff3d6'; x.fillRect(r() * w | 0, r() * h * 0.7 | 0, 1, 1); } }
      const [sx, sy] = [T.sunAt[0] * w | 0, T.sunAt[1] * h | 0], R = T.night ? 13 : 19;
      x.fillStyle = T.sun; for (let j = -R; j <= R; j++) { const q = Math.round(Math.sqrt(R * R + R * 0.7 - j * j)); x.fillRect(sx - q, sy + j, q * 2, 1); }
      if (T.night) { x.fillStyle = '#d5cfae'; x.fillRect(sx - 6, sy - 4, 4, 3); x.fillRect(sx + 2, sy + 3, 5, 4); x.fillRect(sx + 3, sy - 7, 3, 2); }
    }

    paintGround() {                                        // Boden einmal vorzeichnen, in Kacheln für kleine Grafikspeicher
      const T = this.theme, w = this.w, r = rng(3); this.tiles = [];
      for (let x0 = 0; x0 < w.width; x0 += 512) {
        const c = KK.makeCanvas(512, 420), x = c.getContext('2d');
        for (let i = 0; i < 512; i++) {
          const y = Math.round(w.ground(x0 + i));
          x.fillStyle = T.soil; x.fillRect(i, y, 1, 420 - y); x.fillStyle = T.deep; x.fillRect(i, y + 17 + Math.round(3 * Math.sin((x0 + i) / 17)), 1, 420);
          x.fillStyle = T.grass; x.fillRect(i, y, 1, 4 + (r() * 3 | 0)); x.fillStyle = T.edge; x.fillRect(i, y, 1, r() < 0.3 ? 2 : 1);
          if (r() < 0.2) { x.fillStyle = r() < 0.5 ? T.deep : T.grass; x.fillRect(i, y + 9 + r() * 30, 2, 1); }
        }
        this.tiles.push(c);
      }
    }

    follow(k) {
      const p = this.w.p, { width: w, height: h } = this.cv, face = Math.cos(p.a) >= 0 ? 1 : -1;
      const ahead = this.demo && w > 330 ? -w * 0.24 : face * w * (p.ground ? 0.12 : 0.2);
      const tx = clamp(p.x + ahead - w / 2, 0, this.w.width - w);
      // so tief wie möglich blicken, damit der Boden mit den Zielen im Bild bleibt
      const ty = clamp(clamp(this.w.ground(p.x) + 26 - h, p.y - h * 0.62, p.y - h * 0.17), -10, KK.WORLD_H - h);
      this.cam.x += (tx - this.cam.x) * k; this.cam.y += (ty - this.cam.y) * Math.min(1, k * 2.5);
    }

    events(list) {
      const add = (o) => this.fx.push(Object.assign({ vx: 0, vy: 0, g: 0, t: 0 }, o));
      const burst = (x, y, n, sp, cols, life, g = 60, size = 2) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = sp * (0.3 + Math.random() * 0.7); add({ k: 'dot', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * 0.3, g, life: life * (0.5 + Math.random() * 0.5), c: cols[i % cols.length], s: size }); } };
      for (const e of list) {
        if (e.t === 'boom') { add({ k: 'boom', x: e.x, y: e.y, life: 0.45, s: e.size }); burst(e.x, e.y, 8 + e.size / 2 | 0, 90, [C.Y, C.R, C.K, C.o], 0.9); for (let i = 0; i < e.size / 7; i++) add({ k: 'smoke', x: e.x + (Math.random() - 0.5) * e.size, y: e.y, vy: -14 - Math.random() * 16, life: 1.6, s: 3 + Math.random() * 3 }); this.shake = Math.max(this.shake, e.size / 9); }
        else if (e.t === 'spark') burst(e.x, e.y, 3, 60, [C.Y, C.w], 0.25, 60, 1);
        else if (e.t === 'dust') burst(e.x, e.y, 2, 30, [this.theme.edge, this.theme.soil], 0.35, 60, 1);
        else if (e.t === 'puff') { add({ k: 'puff', x: e.x, y: e.y, life: 0.6, s: 8 }); }
        else if (e.t === 'helmet') { add({ k: 'dot', x: e.x, y: e.y, vx: 20, vy: -95, g: 190, life: 1, c: C.g, s: 4 }); add({ k: 'puff', x: e.x, y: e.y + 3, life: 0.4, s: 5 }); }
        else if (e.t === 'animal') burst(e.x, e.y - 4, 12, 40, [C.w, C.w, C.G], 0.8, 20);
        else if (e.t === 'bird') burst(e.x, e.y, 8, 40, [C.w, C.G], 0.9, 25);
        else if (e.t === 'points') add({ k: 'num', x: e.x, y: e.y, vy: -18, life: 1.2, n: (e.n > 0 ? '+' : '') + e.n, c: e.n > 0 ? C.w : C.p });
      }
    }

    tick(dt) {
      const w = this.w, p = w.p;
      this.follow(1 - Math.pow(0.02, dt));
      this.shake = Math.max(0, this.shake - dt * 9);
      for (const f of this.fx) { f.t += dt; f.vy += f.g * dt; f.x += f.vx * dt; f.y += f.vy * dt; if (f.k === 'dot' && f.y > w.ground(f.x)) { f.y = w.ground(f.x); f.vy *= -0.3; f.vx *= 0.5; } }
      const puff = (x, y, s, life = 1.1) => this.fx.push({ k: 'smoke', x, y, vx: w.wind * 0.4, vy: -16, g: 0, t: 0, life, s });
      if (!p.dead && (p.falling || (p.hull < 45 && Math.random() < 0.3))) puff(p.x, p.y, p.falling ? 5 : 3);
      for (const e of w.ents) {
        if (e.type === 'robot' && Math.random() < (e.boil ? 0.7 : 0.04)) puff(e.x + 4, e.y - 38, e.boil ? 5 : 2);
        if (e.type === 'boss' && Math.random() < 0.18) puff(e.x, e.y - 98, 5, 1.8);
        if (e.type === 'factory' && Math.random() < 0.05) puff(e.x + 17, e.y - 36, 3, 1.8);
      }
      for (const r of w.rockets) puff(r.x, r.y, 2, 0.5);
      this.fx = this.fx.filter(f => f.t < f.life); if (this.fx.length > 400) this.fx.splice(0, this.fx.length - 400);
    }

    spr(s, x, y, dir = 1, flash = 0) {                       // x = Mitte, y = Unterkante
      const g = this.x, img = flash > 0 ? KK.white(s) : s, px = Math.round(x), py = Math.round(y - s.height);
      if (dir < 0) { g.save(); g.translate(px, py); g.scale(-1, 1); g.drawImage(img, -(s.width >> 1), 0); g.restore(); } else g.drawImage(img, px - (s.width >> 1), py);
    }
    disc(x, y, r, c) { const g = this.x; g.fillStyle = c; r = Math.round(r); x = Math.round(x); y = Math.round(y); for (let j = -r; j <= r; j++) { const q = Math.round(Math.sqrt(r * r - j * j)); g.fillRect(x - q, y + j, q * 2, 1); } }
    ray(x, y, a, len, c, s = 2) { const g = this.x; g.fillStyle = c; for (let i = 0; i < len; i++) g.fillRect(Math.round(x + Math.cos(a) * i) - (s >> 1), Math.round(y + Math.sin(a) * i) - (s >> 1), s, s); }

    draw() {
      const g = this.x, w = this.w, T = this.theme, W = this.cv.width, Hh = this.cv.height, t = w.t;
      const sh = this.calm.matches ? 0 : this.shake, cx = Math.round(this.cam.x + (Math.random() - 0.5) * sh), cy = Math.round(this.cam.y + (Math.random() - 0.5) * sh);
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(this.sky, 0, 0);
      // Wolken
      g.fillStyle = T.night ? '#3b487f' : T.sky[3];
      for (let i = 0; i < 7; i++) { const x = ((i * 137 - this.cam.x * 0.12 + t * (2 + w.wind * 0.08)) % (W + 120) + W + 120) % (W + 120) - 60 | 0, y = 24 + (i * 53) % 90 - cy * 0.15 | 0, n = 26 + (i * 17) % 30; g.fillRect(x, y, n, 5); g.fillRect(x + 6, y - 4, n - 16, 4); g.fillRect(x - 6, y + 3, n + 14, 3); }
      // Hügelketten
      const layer = (arr, col, f, base) => { g.fillStyle = col; const o = this.cam.x * f, b = base - cy * (0.35 + f); for (let i = 0; i < W; i++) { const y = Math.round(b - arr[Math.floor(i + o) % 1400]); g.fillRect(i, y, 1, Hh - y); } };
      layer(this.far, T.far, 0.18, 330);
      if (T.sea) { const y = Math.round(318 - cy * 0.6); g.fillStyle = '#48788a'; g.fillRect(0, y, W, Hh); g.fillStyle = '#9fc4c4'; for (let i = 0; i < 26; i++) g.fillRect(((i * 61 + t * 5 - this.cam.x * 0.25) % (W + 20) + W + 20) % (W + 20) - 10 | 0, y + 3 + (i * 7) % 40, 6, 1); }
      layer(this.mid, T.mid, 0.36, 372);
      if (T.chimneys) { const o = this.cam.x * 0.36; g.fillStyle = T.mid; for (let i = 0; i < 22; i++) { const x = Math.round(i * 97 - o), y = Math.round(372 - cy * 0.71 - 78 - (i * 31) % 34); if (x > -14 && x < W) g.fillRect(x, y, 9, 160); } }

      g.translate(-cx, -cy);
      const vis = (x, m = 60) => x > cx - m && x < cx + W + m;
      for (const d of this.deco) if (vis(d.x)) {
        this.spr(S[d.t], d.x, w.ground(d.x) + 2);
        if (d.t === 'mill') for (let i = 0; i < 4; i++) this.ray(d.x, w.ground(d.x) - 26, t * 0.7 + i * Math.PI / 2, 15, i % 2 ? C.b : C.B, 2);
      }
      this.tiles.forEach((c, i) => { if (i * 512 < cx + W && i * 512 + 512 > cx) g.drawImage(c, i * 512, 0); });
      // Heimatbasis
      const gy = Math.round(w.ground(250));
      if (vis(200, 260)) {
        g.fillStyle = '#b9a988'; g.fillRect(100, gy, 300, 3); g.fillStyle = C.w; for (let i = 0; i < 10; i++) g.fillRect(110 + i * 30, gy + 1, 12, 1);
        this.spr(S.hangar, 74, gy); g.fillStyle = C.K; g.fillRect(398, gy - 26, 1, 26);
        const wl = 10 + Math.abs(w.wind) * 0.15, wd = w.wind < 0 ? -1 : 1; for (let i = 0; i < wl; i++) { g.fillStyle = (i >> 2) % 2 ? C.w : C.R; g.fillRect(398 + wd * i, gy - 26 + Math.round(Math.sin(t * 5 + i / 3)) + (w.level.wind ? 0 : i >> 1), 1, 5 - (i >> 2)); }
        if (w.phase === 'return' || T.night) for (let i = 0; i < 11; i++) { g.fillStyle = Math.floor(t * 6) % 11 === i ? C.w : C.y; g.fillRect(100 + i * 30, gy - 2, 2, 2); }
      }
      for (const r of w.ruins) if (vis(r.x)) { const n = r.w; g.fillStyle = C.k; for (let i = 0; i < n; i += 3) g.fillRect(Math.round(r.x - n / 2 + i), Math.round(r.y - 2 - (i * 7 + r.x) % 6), 3, 9); g.fillStyle = C.K; for (let i = 1; i < n; i += 5) g.fillRect(Math.round(r.x - n / 2 + i), Math.round(r.y - 1 - (i * 5) % 4), 3, 3); }

      for (const e of w.ents) if (vis(e.x, 90)) this.ent(e, t);
      for (const f of w.flocks) if (vis(f.x, 400)) { for (const b of f.birds) { const up = Math.sin(b.ph) > 0, x = Math.round(f.x + b.dx), y = Math.round(f.y + b.dy); g.fillStyle = T.night ? '#aab4dc' : C.w; g.fillRect(x - 1, y, 3, 2); g.fillRect(x - 4, y + (up ? -2 : 1), 3, 1); g.fillRect(x + 2, y + (up ? -2 : 1), 3, 1); } }
      if (T.night) { g.globalAlpha = 0.34; g.fillStyle = '#0d1033'; g.fillRect(cx, cy, W, Hh); g.globalAlpha = 1; for (const e of w.ents) if (vis(e.x, 330)) this.glow(e); }

      for (const c of w.crows) this.flyer(S.crow, c.x, c.y, c.a, c.flip, t);
      for (const b of w.bombs) { const a = Math.atan2(b.vy, b.vx); this.ray(b.x - Math.cos(a) * 3, b.y - Math.sin(a) * 3, a, 6, C.k, 3); this.ray(b.x - Math.cos(a) * 4, b.y - Math.sin(a) * 4, a, 2, C.R, 4); }
      for (const r of w.rockets) { this.ray(r.x - Math.cos(r.a) * 5, r.y - Math.sin(r.a) * 5, r.a, 9, C.G, 3); this.ray(r.x + Math.cos(r.a) * 3, r.y + Math.sin(r.a) * 3, r.a, 2, C.R, 3); this.ray(r.x - Math.cos(r.a) * 8, r.y - Math.sin(r.a) * 8, r.a, 3, C.Y, 2); }
      const p = w.p;
      if (!p.dead) { this.flyer(S.plane, p.x, p.y, p.a, p.roll, p.ground && p.thr < 0.02 ? 0 : t); if (p.spotted > 0) { g.globalAlpha = 0.35; this.disc(p.x, p.y, 15, C.l); g.globalAlpha = 1; } }
      for (const s of w.shots) { if (s.mine) this.ray(s.x, s.y, Math.atan2(s.vy, s.vx), 5, C.Y, 1); else if (s.kind) { this.disc(s.x, s.y, 2, C.k); g.fillStyle = C.R; g.fillRect(Math.round(s.x) - 1, Math.round(s.y) - 1, 2, 2); } else { g.fillStyle = C.w; g.fillRect(Math.round(s.x) - 1, Math.round(s.y) - 1, 2, 2); } }
      this.effects();
      g.setTransform(1, 0, 0, 1, 0, 0);
      // Pfeil zum nächsten Ziel oder nach Hause
      if (!p.dead && !p.ground && !this.demo) {
        const list = w.phase === 'return' ? [{ x: 250 }] : w.ents.filter(e => KK.TYPES[e.type].obj);
        if (list.length && !list.some(e => e.x > cx && e.x < cx + W)) { const n = list.reduce((a, b) => Math.abs(b.x - p.x) < Math.abs(a.x - p.x) ? b : a), d = n.x > p.x ? 1 : -1, x = d > 0 ? W - 8 : 8, o = Math.sin(t * 6) * 2 | 0; for (let i = 0; i < 6; i++) { g.fillStyle = w.phase === 'return' ? C.T : C.R; g.fillRect(x + d * (o - i), (Hh >> 1) - i, 2, i * 2 + 1); } }
      }
    }

    flyer(s, x, y, a, roll, t) {
      const g = this.x; g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(a); const r = Math.abs(roll) < 0.25 ? 0.25 : Math.abs(roll); g.scale(1, roll < 0 ? -r : r);
      g.drawImage(s, -13, -(s.height >> 1)); g.fillStyle = C.w;
      if (!t) g.fillRect(10, -7, 1, 14); else { g.globalAlpha = 0.75; const n = [7, 4, 6, 2][Math.floor(t * 40) % 4]; g.fillRect(10, -n, 1, n * 2); g.globalAlpha = 1; }
      g.restore();
    }

    ent(e, t) {
      const g = this.x, y = e.y + 1;
      switch (e.type) {
        case 'soldier': { this.spr(S.soldier[Math.floor(e.x / 4) & 1], e.x, y, e.dir, e.flash); break; }
        case 'sheep': case 'cow': this.spr(S[e.type], e.x, y - (Math.floor(e.x / 3) & 1), e.dir); break;
        case 'tank': { const d = e.gun || e.dir; this.ray(e.x + d * 4, y - 11, d > 0 ? -0.35 : Math.PI + 0.35, 14, C.D, 2); this.spr(S.tank, e.x, y, d, e.flash); break; }
        case 'flak': this.ray(e.x, y - 8, e.gunA === undefined ? -1.2 : e.gunA, 13, C.K, 3); this.spr(S.flak, e.x, y, 1, e.flash); break;
        case 'light': this.spr(S.light, e.x, y, 1, e.flash); break;
        case 'balloon': g.fillStyle = C.K; for (let i = e.y + 16; i < this.w.ground(e.home); i += 3) g.fillRect(Math.round(e.x + (e.home - e.x) * (i - e.y) / e.alt), Math.round(i), 1, 2); this.spr(S.balloon, e.x, e.y + 16, 1, e.flash); break;
        case 'robot': case 'boss': {
          const boss = e.type === 'boss'; this.spr(S[e.type][Math.floor(e.ph * (boss ? 1.6 : 2.6)) & 1], e.x + (e.boil ? Math.round(Math.sin(t * 60)) : 0), y, 1, e.flash || (e.boil && Math.sin(t * 24) > 0.3 ? 1 : 0));
          if (e.warn && Math.sin(t * 30) > 0) { if (boss) { this.disc(e.x - 5, y - 65, 5, C.R); this.disc(e.x + 6, y - 65, 5, C.R); } else this.disc(e.x + 1, y - 25, 4, C.R); }
          break;
        }
        default: this.spr(S[e.type], e.x, y, e.type === 'truck' ? e.dir : 1, e.flash);
      }
      if (e.hp < e.max && !e.boil && e.max > 3) { const n = e.type === 'boss' ? 50 : 18, top = e.type === 'balloon' ? e.y - 21 : e.y - e.h - 6; g.fillStyle = C.k; g.fillRect(Math.round(e.x - n / 2) - 1, Math.round(top) - 1, n + 2, 4); g.fillStyle = C.R; g.fillRect(Math.round(e.x - n / 2), Math.round(top), Math.ceil(n * Math.max(0, e.hp) / e.max), 2); }
    }

    glow(e) {
      const g = this.x;
      if (e.type === 'light') { const gr = g.createRadialGradient(e.x, e.y - 8, 4, e.x, e.y - 8, 300); gr.addColorStop(0, 'rgba(255,240,138,.42)'); gr.addColorStop(0.7, 'rgba(255,240,138,.16)'); gr.addColorStop(1, 'rgba(255,240,138,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(e.x, e.y - 8); g.lineTo(e.x + Math.cos(e.beam - 0.12) * 300, e.y - 8 + Math.sin(e.beam - 0.12) * 300); g.lineTo(e.x + Math.cos(e.beam + 0.12) * 300, e.y - 8 + Math.sin(e.beam + 0.12) * 300); g.fill(); g.globalAlpha = 1; this.disc(e.x, e.y - 8, 3, C.l); }
      g.fillStyle = C.l; const L = { hut: [[-10, 8], [7, 8]], factory: [[-20, 16], [-12, 16], [-4, 16], [4, 16]], radio: [[-4, 7], [2, 7]], robot: [[-2, 26]] }[e.type]; if (L) for (const [a, b] of L) g.fillRect(Math.round(e.x + a), Math.round(e.y - b), 3, 3);
    }

    effects() {
      const g = this.x;
      for (const f of this.fx) {
        const k = f.t / f.life, x = Math.round(f.x), y = Math.round(f.y);
        if (f.k === 'dot') { g.fillStyle = f.c; g.fillRect(x, y, f.s, f.s); }
        else if (f.k === 'smoke') { g.globalAlpha = 0.6 * (1 - k); this.disc(x, y, f.s * (0.7 + k), k < 0.3 ? C.K : C.g); g.globalAlpha = 1; }
        else if (f.k === 'puff') { g.globalAlpha = 1 - k; this.disc(x, y, f.s * (0.5 + k * 0.6), C.K); g.globalAlpha = 1; if (k < 0.25) this.disc(x, y, f.s * 0.5, C.Y); }
        else if (f.k === 'boom') { const r = f.s * (0.35 + 0.65 * Math.sqrt(k)); if (k < 0.6) { this.disc(x, y, r, k < 0.18 ? C.w : C.R); this.disc(x, y, r * 0.68, C.y); if (k < 0.4) this.disc(x, y, r * 0.35, C.w); } }
        else if (f.k === 'num') this.num(f.n, x, y, f.c);
      }
    }
    num(s, x, y, c) { const g = this.x; x -= s.length * 2; for (const [o, col] of [[1, C.k], [0, c]]) { g.fillStyle = col; [...s].forEach((ch, i) => FONT[ch].forEach((row, j) => { for (let b = 0; b < 3; b++) if (row & (4 >> b)) g.fillRect(x + i * 4 + b + o, y + j + o, 1, 1); })); } }

    map(cv) {                                                // Übersichtskarte im Armaturenbrett
      const g = cv.getContext('2d'), w = this.w, W = cv.width, h = cv.height, k = W / w.width, yy = y => Math.round(y / KK.WORLD_H * (h - 2));
      g.fillStyle = '#14252a'; g.fillRect(0, 0, W, h); g.fillStyle = '#3f6a5e';
      for (let i = 0; i < W; i++) { const y = yy(w.ground(i / k)); g.fillRect(i, y, 1, h - y); }
      g.fillStyle = C.T; g.fillRect(100 * k, yy(w.ground(250)) - 1, Math.max(4, 300 * k), 3);
      for (const e of w.ents) if (KK.TYPES[e.type].obj) { g.fillStyle = C.R; const s = e.type === 'boss' ? 5 : 3; g.fillRect(Math.round(e.x * k) - 1, yy(e.y) - s, s, s); }
      g.fillStyle = C.p; for (const c of w.crows) g.fillRect(Math.round(c.x * k) - 1, yy(c.y) - 1, 2, 2);
      g.strokeStyle = 'rgba(255,243,214,.35)'; g.strokeRect(Math.round(this.cam.x * k) + 0.5, 0.5, Math.round(this.cv.width * k), h - 1);
      if (!w.p.dead) { g.fillStyle = C.Y; g.fillRect(Math.round(w.p.x * k) - 1, yy(w.p.y) - 2, 4, 3); }
    }
  }
  KK.Renderer = Renderer; KK.THEMES = THEMES;
})(window);
