/* Spielwelt und Regeln. Kein DOM, kein Canvas: läuft genauso in Node (siehe tests/). */
(function (root) {
  'use strict';
  const KK = root.KK = root.KK || {};
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

  const H = 420;                       // Welthöhe
  const RUNWAY = { x0: 100, x1: 400 };
  const MAX = { hull: 100, fuel: 100, ammo: 240, bombs: 10 };

  const PHYS = {
    thrust: 90, drag: 90 / (130 * 130), gravity: 75, turn: 2.7,
    stall: 40, recover: 60, liftoff: 58, landSpeed: 118, landSlope: 0.55
  };

  // w/h: Trefferbox, obj: muss für den Sieg zerstört werden
  const TYPES = {
    hut:     { w: 28, h: 17, hp: 8, score: 200, obj: true, flat: 40 },
    factory: { w: 46, h: 32, hp: 16, score: 400, obj: true, flat: 60 },
    radio:   { w: 14, h: 42, hp: 8, score: 300, obj: true, flat: 26 },
    nest:    { w: 50, h: 24, hp: 14, score: 500, obj: true, flat: 90 },
    flak:    { w: 18, h: 12, hp: 5, score: 250, flat: 26 },
    light:   { w: 12, h: 12, hp: 3, score: 100, flat: 20 },
    truck:   { w: 22, h: 12, hp: 3, score: 150, speed: 16 },
    tank:    { w: 26, h: 14, hp: 8, score: 350, obj: true, speed: 9 },
    soldier: { w: 6, h: 10, hp: 1, score: 50, speed: 12 },
    robot:   { w: 20, h: 36, hp: 16, score: 600, obj: true, speed: 8 },
    boss:    { w: 54, h: 90, hp: 170, score: 5000, obj: true, speed: 7 },
    balloon: { w: 24, h: 28, hp: 4, score: 300, obj: true },
    sheep:   { w: 11, h: 8, hp: 1, score: -200, animal: true, speed: 5 },
    cow:     { w: 16, h: 10, hp: 1, score: -200, animal: true, speed: 3 }
  };

  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function buildTerrain(level) {
    const r = rng(level.seed), n = level.width + 1, h = new Float32Array(n);
    const waves = [[310, 0.55], [130, 0.3], [47, 0.15]].map(([l, a]) => [l, a, r() * TAU]);
    for (let x = 0; x < n; x++) {
      let s = 0;
      for (const [l, a, f] of waves) s += a * Math.sin(x / l * TAU + f);
      h[x] = 376 - level.amp * (0.5 + 0.5 * s);
      for (const [px, ph, pw] of level.peaks || []) {
        const d = Math.abs(x - px) / pw;
        if (d < 1) h[x] -= ph * (1 - d) * (1 - d * 0.35) + 5 * Math.sin(x / 9) * (1 - d);
      }
    }
    const flats = [{ a: 60, b: 440 }];
    for (const [t, x] of level.items) if (TYPES[t].flat) flats.push({ a: x - TYPES[t].flat / 2, b: x + TYPES[t].flat / 2 });
    for (const { a, b } of flats) {
      const y = h[Math.round((a + b) / 2)], m = 26;
      for (let x = Math.max(0, Math.floor(a - m)); x <= Math.min(n - 1, b + m); x++) {
        const k = x < a ? (a - x) / m : x > b ? (x - b) / m : 0;
        const s = k * k * (3 - 2 * k);
        h[x] = y * (1 - s) + h[x] * s;
      }
    }
    return h;
  }

  class World {
    constructor(level, opts = {}) {
      this.level = level;
      this.easy = !!opts.easy;
      this.rand = rng(level.seed * 7919 + (opts.seed || 1));
      this.width = level.width;
      this.h = buildTerrain(level);
      this.t = 0;
      this.score = 0;
      this.lives = 3;
      this.animalsHit = 0;
      this.phase = 'fight';            // fight → return → won, oder lost
      this.events = [];                // wird pro Bild von Ton und Grafik abgeholt
      this.shots = []; this.bombs = []; this.rockets = []; this.crows = []; this.flocks = []; this.ruins = [];
      this.wind = 0;
      this.crowsLeft = level.planes.total;
      this.crowTimer = 6;
      this.ents = level.items.map(([type, x], i) => this.makeEnt(type, x, i));
      for (let i = 0; i < (level.flocks || 0); i++) this.addFlock(900 + i * 900 + this.rand() * 300);
      this.p = {};
      this.resetPlayer();
    }

    ground(x) { return this.h[clamp(Math.round(x), 0, this.width)]; }
    emit(t, x, y, extra) { this.events.push(Object.assign({ t, x, y }, extra)); }
    get targetsLeft() { let n = 0; for (const e of this.ents) if (TYPES[e.type].obj) n++; return n; }

    makeEnt(type, x, i) {
      const T = TYPES[type];
      const e = { type, x, home: x, w: T.w, h: T.h, hp: T.hp, max: T.hp, dir: i % 2 ? 1 : -1, cd: 1 + this.rand() * 2, ph: this.rand() * TAU, flash: 0 };
      e.y = this.ground(x);
      if (type === 'balloon') { e.alt = 120 + this.rand() * 70; e.y = this.ground(x) - e.alt; }
      if (type === 'light') e.beam = -Math.PI / 2;
      if (type === 'soldier') e.brave = i % 3 !== 0;
      return e;
    }

    addFlock(x) {
      const birds = [];
      for (let i = 0; i < 7; i++) birds.push({ dx: (i - 3) * 10, dy: Math.abs(i - 3) * 6, ph: this.rand() * TAU, vx: 0, vy: 0, free: false });
      this.flocks.push({ x, y: 110 + this.rand() * 90, v: this.rand() < 0.5 ? -26 : 26, birds });
    }

    resetPlayer() {
      const y = this.ground(150) - 7;
      this.p = Object.assign(this.p, {
        x: 150, y, a: 0, flip: 1, roll: 1, v: 0, thr: 0, vx: 0, vy: 0, ground: true, stalled: false, falling: false, dead: false,
        deadT: 0, inv: 0, hull: MAX.hull, fuel: MAX.fuel, ammo: MAX.ammo, bombs: MAX.bombs, gun: 0, drop: 0, safe: 1.5, bombHeld: false, spotted: 0
      });
    }

    step(dt, inp) {
      if (this.phase === 'won' || this.phase === 'lost') return;
      this.t += dt;
      const W = this.level.wind;
      this.wind = W ? W * (0.55 * Math.sin(this.t * 0.31) + 0.45 * Math.sin(this.t * 0.83 + 1)) : 0;
      this.p.spotted = Math.max(0, this.p.spotted - dt);
      this.stepPlayer(dt, inp);
      for (const e of this.ents) this.stepEnt(e, dt);
      this.stepCrows(dt);
      this.stepShots(dt);
      this.stepBombs(dt);
      this.stepRockets(dt);
      this.stepFlocks(dt);
      this.ents = this.ents.filter(e => e.hp > 0);
      if (this.phase === 'fight' && this.targetsLeft === 0) { this.phase = 'return'; this.emit('allclear', this.p.x, this.p.y); }
    }

    /* ---------- Spieler ---------- */
    stepPlayer(dt, inp) {
      const p = this.p;
      p.gun -= dt; p.drop -= dt; p.safe -= dt;
      if (p.dead) {
        p.deadT -= dt;
        if (p.deadT <= 0) {
          this.lives--;
          if (this.lives <= 0) { this.lives = 0; this.phase = 'lost'; this.emit('lost', p.x, p.y); } else this.resetPlayer();
        }
        return;
      }
      if (p.falling) {
        p.a += 3.2 * dt * p.flip; p.vy += 120 * dt; p.vx *= 1 - 0.4 * dt;
        p.x = clamp(p.x + p.vx * dt, 4, this.width - 4); p.y += p.vy * dt;
        if (p.y + 5 >= this.ground(p.x)) this.crash();
        return;
      }
      const face = Math.cos(p.a) >= 0 ? 1 : -1;
      const push = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
      if (push) p.thr = clamp(p.thr + (push === face ? 1.1 : -1.3) * dt, 0, 1);
      if (p.fuel <= 0) p.thr = 0;
      p.fuel = Math.max(0, p.fuel - (p.ground && p.thr === 0 ? 0 : 0.25 + p.thr * 0.85) * dt);
      if (p.ground) this.rollPlayer(dt, inp, push, face); else this.flyPlayer(dt, inp);
      if (p.dead) return;

      const dx = Math.cos(p.a), dy = Math.sin(p.a);
      if (inp.fire && p.gun <= 0 && p.ammo > 0 && !p.ground) {
        p.gun = 0.105; p.ammo--;
        const s = (this.rand() - 0.5) * 0.03, c = Math.cos(p.a + s), d = Math.sin(p.a + s);
        this.shots.push({ x: p.x + dx * 13, y: p.y + dy * 13, vx: c * 330 + p.vx * 0.5, vy: d * 330 + p.vy * 0.5, life: 0.75, mine: true, dmg: 1 });
        this.emit('gun', p.x, p.y);
      }
      if (inp.bomb && !p.bombHeld && p.drop <= 0 && p.bombs > 0 && !p.ground) {
        p.drop = 0.22; p.bombs--;
        this.bombs.push({ x: p.x, y: p.y + 6, vx: p.vx, vy: p.vy + 12 });
        this.emit('drop', p.x, p.y);
      }
      p.bombHeld = !!inp.bomb;
      p.roll += clamp(p.flip - p.roll, -7 * dt, 7 * dt);
    }

    rollPlayer(dt, inp, push, face) {
      const p = this.p;
      p.a = face > 0 ? 0 : Math.PI; p.flip = face;
      const brake = push === -face ? 110 : p.thr === 0 ? 55 : 0;
      p.v = Math.max(0, p.v + (p.thr * PHYS.thrust - PHYS.drag * p.v * p.v - brake) * dt);
      if (push === -face && p.v < 3) { p.a = face > 0 ? Math.PI : 0; p.flip = -face; p.v = 0; p.thr = 0.05; }
      p.vx = Math.cos(p.a) * p.v; p.vy = 0;
      p.x += p.vx * dt;
      if (p.x < RUNWAY.x0 - 20 || p.x > RUNWAY.x1 + 20) { p.x = clamp(p.x, RUNWAY.x0 - 20, RUNWAY.x1 + 20); if (p.v < PHYS.liftoff) p.v = 0; }
      p.y = this.ground(p.x) - 7;
      if ((inp.up && p.v > PHYS.liftoff) || p.v > 98) { p.ground = false; p.a += -p.flip * 0.12; p.y -= 2; this.emit('takeoff', p.x, p.y); return; }
      if (p.v < 6) {                                         // Service an der Basis
        const k = dt * (this.easy ? 1.6 : 1);
        const before = p.fuel + p.hull + p.ammo + p.bombs;
        p.fuel = Math.min(MAX.fuel, p.fuel + 42 * k); p.hull = Math.min(MAX.hull, p.hull + 34 * k);
        p.ammo = Math.min(MAX.ammo, p.ammo + 100 * k); p.bombs = Math.min(MAX.bombs, p.bombs + 4 * k);
        p.service = p.fuel + p.hull + p.ammo + p.bombs > before + 0.01;
        if (!p.service) { p.bombs = Math.floor(p.bombs); p.ammo = Math.floor(p.ammo); }
        if (this.phase === 'return') { this.phase = 'won'; this.emit('won', p.x, p.y); }
      } else { p.service = false; p.bombs = Math.floor(p.bombs); p.ammo = Math.floor(p.ammo); }
    }

    flyPlayer(dt, inp) {
      const p = this.p;
      p.service = false;
      if (p.v < PHYS.stall && !this.easy && !p.stalled) { p.stalled = true; this.emit('stall', p.x, p.y); }
      if (p.v > PHYS.recover) p.stalled = false;
      const stick = (inp.up ? 1 : 0) - (inp.down ? 1 : 0);
      const grip = p.stalled ? 0.25 : clamp(p.v / 85, 0.45, 1);
      p.a -= stick * p.flip * PHYS.turn * grip * dt;
      if (p.stalled) p.a += clamp(angDiff(p.a, Math.PI / 2), -1.9 * dt, 1.9 * dt);
      if (p.y < 14) { p.y = Math.max(p.y, 6); if (Math.sin(p.a) < 0.1) p.a += Math.cos(p.a) >= 0 ? 3.4 * dt : -3.4 * dt; }

      // Rückenlage ohne Knüppelausschlag: Maschine rollt sich von selbst aufrecht
      const up = p.flip * Math.cos(p.a);
      p.inv = up < -0.25 && !stick ? p.inv + dt : 0;
      if (p.inv > 0.28) { p.flip = -p.flip; p.inv = 0; }

      const dx = Math.cos(p.a), dy = Math.sin(p.a);
      p.v += (p.thr * PHYS.thrust - PHYS.drag * p.v * p.v + PHYS.gravity * dy) * dt;
      p.v = clamp(p.v, this.easy ? 58 : 8, 210);
      const sink = p.v < 60 ? (1 - (p.v / 60) * (p.v / 60)) * 60 : 0;
      p.vx = dx * p.v + this.wind; p.vy = dy * p.v + sink;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if ((p.x < 16 && dx < 0) || (p.x > this.width - 16 && dx > 0)) {  // Gewitterfront am Kartenrand
        p.a = Math.PI - p.a; p.flip = -p.flip; p.roll = p.flip; this.emit('edge', p.x, p.y);
      }
      p.x = clamp(p.x, 12, this.width - 12);

      if (p.y + 7 >= this.ground(p.x)) {
        const onRunway = p.x > RUNWAY.x0 - 15 && p.x < RUNWAY.x1 + 15;
        if (onRunway && up > 0.6 && Math.abs(Math.sin(p.a)) < PHYS.landSlope && p.v < (this.easy ? 145 : PHYS.landSpeed)) {
          p.ground = true; p.thr = 0; p.stalled = false; p.a = dx > 0 ? 0 : Math.PI; p.y = this.ground(p.x) - 7;
          this.emit('land', p.x, p.y);
        } else { this.crash(); return; }
      }
      for (const e of this.ents) {
        if (TYPES[e.type].animal || e.type === 'soldier') continue;
        if (this.inBox(e, p.x, p.y, 4)) { this.damageEnt(e, 10, 'ram'); this.crash(); return; }
        if (e.type === 'balloon' && Math.abs(p.x - e.x) < 3 && p.y > e.y) this.hurt(40 * dt);
      }
    }

    crash() {
      const p = this.p;
      if (p.dead) return;
      p.dead = true; p.falling = false; p.deadT = 1.9; p.v = 0; p.vx = p.vy = 0;
      this.explode(p.x, p.y, 20, 6, 'crash');
      this.emit('crash', p.x, p.y);
    }

    hurt(d) {
      const p = this.p;
      if (p.dead || p.falling || p.safe > 0 || p.ground) return;
      p.hull -= d * (this.easy ? 0.5 : 1);
      if (d >= 2) this.emit('hit', p.x, p.y);
      if (p.hull <= 0) { p.hull = 0; p.falling = true; this.emit('down', p.x, p.y); }
    }

    /* ---------- Bodenziele ---------- */
    inBox(e, x, y, pad = 0) {
      const top = e.type === 'balloon' ? e.y - e.h / 2 : e.y - e.h, bot = e.type === 'balloon' ? e.y + e.h / 2 : e.y;
      return Math.abs(x - e.x) < e.w / 2 + pad && y > top - pad && y < bot + pad;
    }

    damageEnt(e, d, how) {
      if (e.hp <= 0) return;
      e.hp -= d; e.flash = 0.08;
      if (e.type === 'robot' && e.hp <= e.max * 0.35 && !e.boil) {   // kocht über statt sofort umzufallen
        e.hp = Math.max(e.hp, 1); e.boil = 2.4; this.emit('boil', e.x, e.y - 30);
        return;
      }
      if (e.boil > 0 && how !== 'boil') { e.hp = Math.max(e.hp, 1); return; }
      if (e.hp <= 0) this.killEnt(e, how);
    }

    killEnt(e) {
      const T = TYPES[e.type];
      e.hp = 0;
      this.score = Math.max(0, this.score + T.score);
      const cy = e.type === 'balloon' ? e.y : e.y - e.h / 2;
      this.emit('points', e.x, cy - e.h / 2 - 4, { n: T.score });
      if (T.animal) { this.animalsHit++; this.emit('animal', e.x, e.y); return; }
      if (e.type === 'soldier') { this.emit('helmet', e.x, e.y - 8); return; }
      this.emit('boom', e.x, cy, { size: Math.max(e.w, e.h) });
      if (e.type !== 'balloon') this.ruins.push({ x: e.x, y: e.y, w: e.w, type: e.type });
      if (e.type === 'boss') this.emit('bossdown', e.x, cy);
    }

    explode(x, y, r, dmg, how) {
      this.emit('boom', x, y, { size: r });
      for (const e of this.ents) {
        if (e.hp <= 0) continue;
        const cy = e.type === 'balloon' ? e.y : clamp(y, e.y - e.h, e.y);
        const d = Math.hypot(Math.max(0, Math.abs(x - e.x) - e.w / 2), y - cy);
        if (d > r) continue;
        let k = dmg * (d < 7 ? 1 : 1 - 0.6 * d / r);
        if (e.type === 'boss' && how === 'bomb') k = y < e.y - e.h + 14 && Math.abs(x - e.x) < 15 ? 28 : 11;
        this.damageEnt(e, k, how);
      }
      for (const c of this.crows) if (Math.hypot(c.x - x, c.y - y) < r) c.hp -= dmg;
    }

    // Vorhaltewinkel auf den Spieler
    aim(x, y, speed, err) {
      const p = this.p, d = Math.hypot(p.x - x, p.y - y), t = d / speed;
      return Math.atan2(p.y + p.vy * t - y, p.x + p.vx * t - x) + (this.rand() - 0.5) * err;
    }
    foe(x, y, a, speed, life, dmg, kind) {
      this.shots.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life, mine: false, dmg, kind });
    }
    rocket(x, y, a) { this.rockets.push({ x, y, a, life: 4.2, hp: 1 }); this.emit('rocket', x, y); }

    stepEnt(e, dt) {
      if (e.hp <= 0) return;
      const p = this.p, T = TYPES[e.type];
      const live = !p.dead && !p.falling && !p.ground;
      const dx = p.x - e.x, dist = Math.hypot(dx, p.y - (e.y - e.h / 2));
      e.flash = Math.max(0, e.flash - dt); e.ph += dt; e.cd -= dt * (this.easy ? 0.65 : 1);

      const walk = (range, speed) => {
        e.x += e.dir * speed * dt;
        if (Math.abs(e.x - e.home) > range) e.dir = e.x > e.home ? -1 : 1;
        const g = this.ground(e.x + e.dir * 6) - this.ground(e.x);
        if (Math.abs(g) > 9) e.dir = -e.dir;
        e.y = this.ground(e.x);
      };

      switch (e.type) {
        case 'sheep': case 'cow': {
          const scared = live && dist < 90;
          if (scared) e.dir = dx > 0 ? -1 : 1;
          walk(scared ? 1e4 : 40, scared ? 34 : Math.sin(e.ph * 0.7) > 0 ? T.speed : 0);
          e.x = clamp(e.x, 480, this.width - 20);
          break;
        }
        case 'soldier': {
          const near = live && dist < 170;
          if (near && !e.brave) { e.dir = dx > 0 ? -1 : 1; walk(260, 40); } else if (!near) walk(30, T.speed);
          e.aim = near && e.brave;
          if (e.aim) e.dir = dx > 0 ? 1 : -1;
          if (e.aim && e.cd <= 0) { e.cd = 1.7 + this.rand(); this.foe(e.x, e.y - 8, this.aim(e.x, e.y - 8, 170, 0.3), 170, 1.1, 4); this.emit('rifle', e.x, e.y); }
          break;
        }
        case 'truck': walk(live && dist < 200 ? 140 : 90, live && dist < 200 ? 34 : T.speed); break;
        case 'tank':
          walk(70, T.speed);
          e.gun = dx > 0 ? 1 : -1;
          if (live && dist < 230 && p.y < e.y - 12 && e.cd <= 0) {
            e.cd = 2.6 + this.rand(); this.foe(e.x + e.gun * 14, e.y - 13, this.aim(e.x, e.y - 13, 150, 0.22), 150, 1.7, 14, 'shell'); this.emit('cannon', e.x, e.y);
          }
          break;
        case 'flak': {
          const a = Math.atan2(p.y - (e.y - 8), dx);
          e.gunA = clamp(a, -Math.PI + 0.25, -0.25); if (a > 0) e.gunA = dx > 0 ? -0.25 : -Math.PI + 0.25;
          const seen = !this.level.night || p.spotted > 0;
          if (live && dist < 270 && e.cd <= 0) {
            e.cd = (seen ? 1.35 : 2.1) + this.rand() * 0.5;
            this.foe(e.x, e.y - 12, this.aim(e.x, e.y - 12, 185, seen ? 0.2 : 0.6), 185, 1.5, 13, 'flak'); this.emit('cannon', e.x, e.y);
          }
          break;
        }
        case 'light': {
          const a = Math.atan2(p.y - e.y, dx);
          const lit = live && dist < 290 && Math.abs(angDiff(e.beam, a)) < 0.13;
          if (lit) { p.spotted = 0.5; e.beam += clamp(angDiff(e.beam, a), -0.55 * dt, 0.55 * dt); }
          else e.beam += clamp(angDiff(e.beam, -Math.PI / 2 + Math.sin(e.ph * 0.5) * 0.95), -0.9 * dt, 0.9 * dt);
          break;
        }
        case 'balloon': e.x = e.home + this.wind * 0.35 + Math.sin(e.ph * 0.5) * 4; e.y = this.ground(e.home) - e.alt + Math.sin(e.ph * 0.8) * 4; break;
        case 'robot':
          if (e.boil > 0) {
            e.boil -= dt; e.dir = Math.sin(e.ph * 14) > 0 ? 1 : -1;
            if (e.boil <= 0) { e.hp = 0; this.killEnt(e); this.explode(e.x, e.y - 16, 58, 16, 'boil'); if (Math.hypot(p.x - e.x, p.y - e.y + 16) < 58) this.hurt(35); }
            break;
          }
          walk(80, T.speed);
          e.warn = live && dist < 250 && e.cd < 0.7;              // Lampe glüht vor dem Schuss
          if (e.warn && e.cd <= 0) { e.cd = 3.6 + this.rand(); this.rocket(e.x, e.y - 34, -Math.PI / 2 + (dx > 0 ? 0.5 : -0.5)); }
          if (e.cd < -2) e.cd = 0.7;
          break;
        case 'boss': {
          walk(130, T.speed);
          e.warn = live && dist < 330 && e.cd < 0.8;
          if (e.warn && e.cd <= 0) {
            e.turn = ((e.turn || 0) + 1) % 3; e.cd = e.hp < e.max / 2 ? 1.9 : 2.7;
            if (e.turn === 0) { this.rocket(e.x - 24, e.y - 66, -2.2); this.rocket(e.x + 24, e.y - 66, -0.9); }
            else {
              const a = this.aim(e.x, e.y - 62, 150, 0.1);
              for (let i = -3; i <= 3; i++) this.foe(e.x + Math.cos(a) * 20, e.y - 62 + Math.sin(a) * 20, a + i * 0.15, 150, 1.9, 7, 'rivet');
              this.emit('cannon', e.x, e.y);
            }
          }
          if (e.cd < -2) e.cd = 0.8;
        }
      }
    }

    /* ---------- Feindflieger („Rostkrähen“) ---------- */
    stepCrows(dt) {
      const p = this.p, nest = this.ents.find(e => e.type === 'nest' && e.hp > 0);
      this.crowTimer -= dt;
      if (nest && this.crowsLeft > 0 && this.crows.length < this.level.planes.max && this.crowTimer <= 0 && !p.ground) {
        this.crowsLeft--; this.crowTimer = 9;
        this.crows.push({ x: nest.x, y: nest.y - 34, a: Math.PI + 0.5, flip: -1, v: 90, hp: 5, cd: 1, burst: 0, home: nest.x, ph: this.rand() * TAU, bored: 0 });
        this.emit('crow', nest.x, nest.y);
      }
      const live = !p.dead && !p.falling && !p.ground;
      for (const c of this.crows) {
        c.ph += dt; c.cd -= dt;
        const d = Math.hypot(p.x - c.x, p.y - c.y);
        let want;
        if (live && d < 620 && p.x > 520) want = this.aimFrom(c, 300);
        else want = Math.atan2(150 + Math.sin(c.ph) * 40 - c.y, (c.home - 500 + Math.sin(c.ph * 0.25) * 600) - c.x);
        c.bored = live && d < 70 ? c.bored + dt : Math.max(0, c.bored - dt * 0.5);
        if (c.bored > 1.6) want += Math.PI * 0.8;                 // nach engem Kurbeln abdrehen
        const clear = Math.min(this.ground(c.x + Math.cos(c.a) * 45), this.ground(c.x)) - c.y;
        if (clear < 50) want = Math.cos(c.a) >= 0 ? -0.8 : -Math.PI + 0.8;
        if (c.y < 24) want = Math.cos(c.a) >= 0 ? 0.3 : Math.PI - 0.3;
        const turn = this.easy ? 1.2 : 1.75;
        c.a += clamp(angDiff(c.a, want), -turn * dt, turn * dt);
        c.v += ((this.easy ? 88 : 104) + 30 * Math.sin(c.a) - c.v) * dt;
        c.x = clamp(c.x + (Math.cos(c.a) * c.v + this.wind * 0.6) * dt, 10, this.width - 10); c.y += Math.sin(c.a) * c.v * dt;
        if (Math.abs(Math.cos(c.a)) > 0.3) c.flip = Math.cos(c.a) > 0 ? 1 : -1;
        if (live && d < 190 && Math.abs(angDiff(c.a, this.aimFrom(c, 260))) < 0.14 && c.cd <= 0) {
          this.foe(c.x + Math.cos(c.a) * 13, c.y + Math.sin(c.a) * 13, c.a + (this.rand() - 0.5) * 0.08, 260, 0.8, 5);
          c.burst++; c.cd = c.burst % 5 ? 0.13 : 1.5; this.emit('foegun', c.x, c.y);
        }
        if (live && d < 13) { c.hp = 0; this.hurt(70); }
        if (c.y > this.ground(c.x) - 4) c.hp = 0;
        if (c.hp <= 0) { this.score += 400; this.emit('points', c.x, c.y - 10, { n: 400 }); this.emit('boom', c.x, c.y, { size: 24 }); }
      }
      this.crows = this.crows.filter(c => c.hp > 0);
    }
    aimFrom(c, speed) { const p = this.p, t = Math.hypot(p.x - c.x, p.y - c.y) / speed; return Math.atan2(p.y + p.vy * t - c.y, p.x + p.vx * t - c.x); }

    /* ---------- Geschosse ---------- */
    stepShots(dt) {
      const p = this.p;
      for (const s of this.shots) {
        s.life -= dt;
        for (let i = 0; i < 2 && s.life > 0; i++) {              // zwei Teilschritte, damit nichts durchrutscht
          s.x += s.vx * dt / 2; s.y += s.vy * dt / 2;
          if (s.y >= this.ground(s.x)) { s.life = 0; if (s.mine) this.emit('dust', s.x, s.y); break; }
          if (s.mine) {
            for (const e of this.ents) if (e.hp > 0 && this.inBox(e, s.x, s.y, 1)) { this.damageEnt(e, s.dmg, 'gun'); this.emit('spark', s.x, s.y); s.life = 0; break; }
            for (const c of this.crows) if (s.life > 0 && Math.hypot(c.x - s.x, c.y - s.y) < 10) { c.hp -= s.dmg; this.emit('spark', s.x, s.y); s.life = 0; }
            for (const r of this.rockets) if (s.life > 0 && Math.hypot(r.x - s.x, r.y - s.y) < 7) { r.hp = 0; s.life = 0; }
          } else if (!p.dead && !p.ground && Math.hypot(p.x - s.x, p.y - s.y) < (s.kind === 'flak' ? 13 : 8)) { this.hurt(s.dmg); s.life = 0; if (s.kind) this.emit('puff', s.x, s.y); }
        }
        if (s.kind === 'flak' && s.life <= 0) this.emit('puff', s.x, s.y);
      }
      this.shots = this.shots.filter(s => s.life > 0);
    }

    stepBombs(dt) {
      for (const b of this.bombs) {
        b.vy += 185 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
        let hit = b.y >= this.ground(b.x) || b.x < 2 || b.x > this.width - 2;
        if (!hit) for (const e of this.ents) if (this.inBox(e, b.x, b.y, 1)) { hit = true; break; }
        if (hit) { b.done = true; this.explode(b.x, Math.min(b.y, this.ground(b.x)), 27, 12, 'bomb'); }
      }
      this.bombs = this.bombs.filter(b => !b.done);
    }

    stepRockets(dt) {
      const p = this.p;
      for (const r of this.rockets) {
        r.life -= dt;
        if (!p.dead && !p.ground) r.a += clamp(angDiff(r.a, Math.atan2(p.y - r.y, p.x - r.x)), -1.25 * dt, 1.25 * dt);
        r.x += Math.cos(r.a) * 98 * dt; r.y += Math.sin(r.a) * 98 * dt;
        if (!p.dead && !p.ground && Math.hypot(p.x - r.x, p.y - r.y) < 10) { this.hurt(24); r.hp = 0; }
        if (r.y > this.ground(r.x) || r.life <= 0) r.hp = 0;
        if (r.hp <= 0) this.emit('boom', r.x, r.y, { size: 12 });
      }
      this.rockets = this.rockets.filter(r => r.hp > 0);
    }

    stepFlocks(dt) {
      const p = this.p;
      for (const f of this.flocks) {
        f.x += f.v * dt;
        if (f.x < 520 || f.x > this.width - 60) f.v = f.x < 520 ? Math.abs(f.v) : -Math.abs(f.v);
        for (const b of f.birds) {
          b.ph += dt * 9;
          if (b.free) { b.dx += b.vx * dt; b.dy += b.vy * dt; continue; }
          const x = f.x + b.dx, y = f.y + b.dy;
          if (!p.dead && !p.ground && Math.hypot(p.x - x, p.y - y) < 11) {
            this.hurt(9); this.emit('bird', x, y);
            for (const o of f.birds) if (!o.free) { o.free = true; o.vx = (this.rand() - 0.5) * 120; o.vy = -40 - this.rand() * 60; }
          }
        }
      }
    }

    medals() { return 1 + (this.lives === 3 ? 1 : 0) + (this.animalsHit === 0 ? 1 : 0); }
  }

  Object.assign(KK, { World, TYPES, PHYS, RUNWAY, MAX, WORLD_H: H, rng, clamp, angDiff });
})(typeof globalThis !== 'undefined' ? globalThis : window);
