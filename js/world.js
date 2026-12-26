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
  // Warnung bei knappem Treibstoff: mindestens LOW_FUEL, weiter draußen der Verbrauch für den Heimweg mit Vollgas
  // (1,1 je Sekunde bei Tempo 130) plus Reserve fürs Wenden und eine späte Reaktion
  const LOW_FUEL = 25, FUEL_PER_X = 1.1 / 130, FUEL_RESERVE = 12;

  // Bodencrew: Rolle, Anzeige, Rate je Sekunde und Standplatz vor (+) oder hinter (-) der Flugzeugmitte
  const CREW = [['bomb', 'bombs', 4, 9], ['mg', 'ammo', 100, 15.5], ['fuel', 'fuel', 42, -11], ['hull', 'hull', 34, -21]];
  const DOOR = 74, DOOR_T = 0.28;      // Tor des Häuschens und Dauer des Schritts hinaus oder hinein
  const CREW_V = 62, CREW_RUN = 2.6;   // Lauftempo; für weite Wege schneller, damit keiner länger als CREW_RUN Sekunden läuft
  const CHEER_V = 90, CHEER_RUN = 1.7, CHEER_T = 2;

  const PHYS = {
    thrust: 90, drag: 90 / (130 * 130), gravity: 75, turn: 2.7,
    stall: 40, recover: 60, liftoff: 58, landSpeed: 118, landSlope: 0.55
  };
  // Aufrichten aus der Rückenlage. wait: Sekunden ohne Knüppelausschlag, bis die Maschine von selbst rollt,
  // key: die Rolltaste wirkt, rate: Tempo der sichtbaren Rolle
  const ROLLS = {
    auto: { wait: 0.28, key: false, rate: 7 },
    key: { wait: Infinity, key: true, rate: 12 },
    net: { wait: 1.2, key: true, rate: 12 }
  };

  // Geschosse der Gegner: Tempo, Schaden, Lebensdauer, Fallbeschleunigung
  const SHOTS = {
    bullet: { v: 170, dmg: 4, life: 1.1 }, arrow: { v: 150, dmg: 4, life: 1.2 }, spit: { v: 125, dmg: 7, life: 1.6 }, stone: { v: 150, dmg: 14, life: 2.4, g: 70 },
    shell: { v: 150, dmg: 14, life: 1.7 }, flak: { v: 185, dmg: 13, life: 1.5 }, laser: { v: 300, dmg: 6, life: 0.9 }, plasma: { v: 130, dmg: 12, life: 2 }, rivet: { v: 150, dmg: 7, life: 1.9 },
    ball: { v: 150, dmg: 10, life: 2.4, g: 70 }
  };
  const HEAVY = { flak: 1, shell: 1, stone: 1, plasma: 1, rivet: 1 };

  // kind: Verhalten (siehe stepEnt), w/h: Trefferbox, obj: muss für den Sieg zerstört werden, flat: ebener Baugrund,
  // shot/cd/range/err/muz: Bewaffnung, soft: verpufft statt zu explodieren, leaves: läuft nach dem Treffer davon, boil: kocht erst über,
  // goal: ein Treffer ist ein Tor, das Publikum jubelt, last: erst zu treffen, wenn alle anderen Ziele erledigt sind
  const foot = shot => ({ kind: 'soldier', w: 6, h: 10, hp: 1, score: 50, speed: 12, shot });
  const TYPES = {
    // 1 Farnsumpf
    raptor: { kind: 'soldier', w: 20, h: 11, hp: 1, score: 50, speed: 26, soft: true },
    trike: { kind: 'truck', w: 32, h: 15, hp: 6, score: 250, obj: true, speed: 12, soft: true },
    spitter: { kind: 'flak', w: 16, h: 19, hp: 4, score: 250, flat: 20, shot: 'spit', cd: 1.7, range: 230, err: 0.2, muz: [9, 18], soft: true },
    trex: { kind: 'brute', w: 44, h: 29, hp: 14, score: 500, obj: true, speed: 12, soft: true },
    eggs: { kind: 'site', w: 26, h: 10, hp: 6, score: 200, obj: true, flat: 34, soft: true, leaves: 'raptor' },
    ribs: { kind: 'site', w: 32, h: 16, hp: 10, score: 400, obj: true, flat: 44 },
    sauro: { kind: 'animal', w: 66, h: 40, hp: 1, score: -200, speed: 4 },
    // 2 Elefantenpass
    legion: foot('arrow'),
    onager: { kind: 'flak', w: 22, h: 14, hp: 5, score: 250, flat: 30, shot: 'stone', cd: 2.2, range: 260, err: 0.2, muz: [6, 20] },
    chariot: { kind: 'truck', w: 40, h: 13, hp: 3, score: 150, speed: 28 },
    elephant: { kind: 'tank', w: 36, h: 32, hp: 9, score: 400, obj: true, speed: 9, shot: 'arrow', cd: 1.5, range: 210, err: 0.2, muz: [6, 32], leaves: 'elefree' },
    elefree: { kind: 'animal', w: 36, h: 21, hp: 1, score: -200, speed: 8 },
    temple: { kind: 'site', w: 38, h: 26, hp: 14, score: 400, obj: true, flat: 54 },
    wtower: { kind: 'site', w: 16, h: 28, hp: 9, score: 350, obj: true, flat: 28 },
    dromedar: { kind: 'animal', w: 18, h: 15, hp: 1, score: -200, speed: 5 },
    // 3 Burg Zinnenstein
    archer: foot('arrow'),
    knight: { kind: 'truck', w: 24, h: 18, hp: 3, score: 150, speed: 24 },
    treb: { kind: 'flak', w: 26, h: 20, hp: 7, score: 300, flat: 36, shot: 'stone', cd: 2.8, range: 300, err: 0.14, muz: [12, 32] },
    tent: { kind: 'site', w: 20, h: 13, hp: 5, score: 200, obj: true, flat: 28 },
    castle: { kind: 'site', w: 50, h: 28, hp: 24, score: 700, obj: true, flat: 70 },
    // 4 Kesselwerk
    kepi: foot('bullet'),
    cannon: { kind: 'flak', w: 22, h: 10, hp: 5, score: 250, flat: 30, shot: 'shell', cd: 2, range: 250, err: 0.2, muz: [14, 9] },
    house: { kind: 'site', w: 22, h: 17, hp: 8, score: 200, obj: true, flat: 34 },
    mill: { kind: 'site', w: 50, h: 24, hp: 18, score: 500, obj: true, flat: 66 },
    loco: { kind: 'train', w: 42, h: 18, hp: 16, score: 600, obj: true, speed: 36, shot: 'shell', cd: 2.8, range: 240, err: 0.24, muz: [4, 18], boil: true },
    balloon: { kind: 'balloon', w: 17, h: 30, hp: 4, score: 300, obj: true },
    // 5 Kamelwiese
    brodie: foot('bullet'),
    flak17: { kind: 'flak', w: 18, h: 11, hp: 5, score: 250, flat: 26, shot: 'flak', cd: 1.35, range: 270, err: 0.2, muz: [0, 8], barrel: 14 },
    truck: { kind: 'truck', w: 26, h: 12, hp: 3, score: 150, speed: 16 },
    rhomb: { kind: 'tank', w: 38, h: 16, hp: 9, score: 350, obj: true, speed: 9, shot: 'shell', cd: 2.6, range: 230, err: 0.22, muz: [14, 9] },
    ruin: { kind: 'site', w: 22, h: 15, hp: 9, score: 250, obj: true, flat: 30 },
    hangar: { kind: 'site', w: 38, h: 17, hp: 14, score: 500, obj: true, flat: 60 },
    kite: { kind: 'balloon', w: 32, h: 18, hp: 4, score: 300, obj: true },
    // 6 Lampenwald
    helm: foot('bullet'),
    half: { kind: 'truck', w: 28, h: 12, hp: 4, score: 200, speed: 20 },
    panzer: { kind: 'tank', w: 35, h: 17, hp: 10, score: 400, obj: true, speed: 12, shot: 'shell', cd: 2.4, range: 240, err: 0.2, muz: [24, 15] },
    search: { kind: 'light', w: 12, h: 12, hp: 3, score: 100, flat: 20 },
    bunker: { kind: 'site', w: 40, h: 14, hp: 20, score: 500, obj: true, flat: 54 },
    radar: { kind: 'site', w: 13, h: 28, hp: 8, score: 350, obj: true, flat: 24 },
    // 7 Radargipfel
    gi: foot('bullet'),
    sam: { kind: 'sam', w: 36, h: 14, hp: 7, score: 400, obj: true, flat: 46 },
    radome: { kind: 'site', w: 22, h: 26, hp: 16, score: 700, obj: true, flat: 40 },
    silo: { kind: 'site', w: 26, h: 20, hp: 12, score: 400, obj: true, flat: 46 },
    mast: { kind: 'site', w: 10, h: 33, hp: 7, score: 250, obj: true, flat: 24 },
    // 8 Schwarmfeld
    exo: foot('laser'),
    laser: { kind: 'flak', w: 15, h: 14, hp: 6, score: 300, flat: 24, shot: 'laser', cd: 1.7, range: 260, err: 0.13, muz: [0, 11], barrel: 12 },
    quad: { kind: 'tank', w: 26, h: 17, hp: 8, score: 350, obj: true, speed: 16, shot: 'laser', cd: 2.2, range: 230, err: 0.16, muz: [10, 17] },
    hauler: { kind: 'truck', w: 35, h: 12, hp: 5, score: 200, speed: 22 },
    data: { kind: 'site', w: 43, h: 19, hp: 20, score: 600, obj: true, flat: 58 },
    dish: { kind: 'site', w: 18, h: 18, hp: 7, score: 300, obj: true, flat: 26 },
    // 9 Stelzenmond
    ion: { kind: 'flak', w: 22, h: 16, hp: 7, score: 300, flat: 32, shot: 'plasma', cd: 1.9, range: 280, err: 0.14, muz: [13, 22] },
    roller: { kind: 'tank', w: 26, h: 26, hp: 9, score: 400, obj: true, speed: 30, shot: 'laser', cd: 2.2, range: 230, err: 0.18, muz: [18, 11] },
    crab: { kind: 'robot', w: 42, h: 34, hp: 20, score: 700, obj: true, speed: 9, muz: [0, 36], boil: true },
    shield: { kind: 'site', w: 18, h: 26, hp: 10, score: 500, obj: true, flat: 36, shield: 125 },
    pod: { kind: 'site', w: 22, h: 9, hp: 9, score: 250, obj: true, flat: 32 },
    spire: { kind: 'site', w: 14, h: 44, hp: 14, score: 500, obj: true, flat: 28 },
    // 10 Das letzte Tor
    hood: foot('laser'),
    lance: { kind: 'flak', w: 12, h: 25, hp: 7, score: 350, flat: 26, shot: 'plasma', cd: 1.7, range: 290, err: 0.12, muz: [9, 28] },
    orb: { kind: 'tank', w: 14, h: 15, hp: 7, score: 350, obj: true, speed: 24, shot: 'laser', cd: 1.9, range: 240, err: 0.16, muz: [0, 10] },
    monolith: { kind: 'site', w: 11, h: 36, hp: 16, score: 450, obj: true, flat: 26 },
    gate: { kind: 'site', w: 26, h: 41, hp: 22, score: 700, obj: true, flat: 44 },
    chrono: { kind: 'boss', w: 96, h: 50, hp: 170, score: 5000, obj: true, speed: 9 },
    // Stadionreise: getroffen wird mit Fußbällen, deshalb explodiert hier nichts
    torwand: { kind: 'site', w: 28, h: 20, hp: 6, score: 300, obj: true, flat: 34, soft: true, goal: true },
    ballkanone: { kind: 'flak', w: 20, h: 18, hp: 5, score: 250, obj: true, flat: 30, shot: 'ball', cd: 2.2, range: 260, err: 0.2, muz: [9, 18], soft: true },
    pokal: { kind: 'balloon', w: 16, h: 30, hp: 1, score: 500, obj: true, soft: true, goal: true },
    sendewagen: { kind: 'site', w: 30, h: 13, hp: 8, score: 250, obj: true, flat: 42, soft: true },
    geissbock: { kind: 'animal', w: 14, h: 12, hp: 1, score: -200, speed: 6 },
    // überall
    sheep: { kind: 'animal', w: 11, h: 8, hp: 1, score: -200, speed: 5 },
    moonsheep: { kind: 'animal', w: 12, h: 9, hp: 1, score: -200, speed: 5 },
    cow: { kind: 'animal', w: 16, h: 10, hp: 1, score: -200, speed: 3 }
  };

  // Flieger. mode dog: Kurvenkampf mit Bordwaffe nach vorn, hover: bleibt aufrecht und hält Abstand
  const FLYERS = {
    ptero: { mode: 'dog', hp: 3, v: 86, turn: 1.5, r: 13, ram: 25, score: 250, soft: true },
    icarus: { mode: 'hover', hp: 2, v: 62, r: 11, ram: 25, score: 250, soft: true, shot: 'arrow', cd: 2.2, range: 170, err: 0.2 },
    dragon: { mode: 'dog', hp: 12, v: 88, turn: 1.45, r: 16, ram: 70, score: 800, soft: true, fire: true },
    airship: { mode: 'hover', hp: 18, v: 30, r: 20, ram: 80, score: 800, shot: 'shell', cd: 2.4, range: 250, err: 0.2, high: true },
    crow: { mode: 'dog', hp: 5, v: 104, turn: 1.75, r: 13, ram: 70, score: 400, gun: 260 },
    mono: { mode: 'dog', hp: 5, v: 116, turn: 1.6, r: 13, ram: 70, score: 450, gun: 280 },
    heli: { mode: 'hover', hp: 7, v: 78, r: 14, ram: 70, score: 500, shot: 'bullet', cd: 0.9, range: 190, err: 0.16 },
    jet: { mode: 'dog', hp: 5, v: 150, turn: 1.15, r: 13, ram: 70, score: 500, gun: 330 },
    drone: { mode: 'hover', hp: 1, v: 72, r: 9, ram: 14, score: 75, shot: 'laser', cd: 2.6, range: 150, err: 0.2 },
    ringer: { mode: 'dog', hp: 6, v: 122, turn: 1.7, r: 13, ram: 70, score: 500, gun: 330, laser: true },
    cube: { mode: 'hover', hp: 8, v: 66, r: 12, ram: 60, score: 500, shot: 'plasma', cd: 1.9, range: 210, err: 0.12 },
    kamera: { mode: 'hover', hp: 2, v: 74, r: 9, ram: 12, score: 100, soft: true }     // schießt nicht, ist aber im Weg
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
    const flats = [...(level.runway === false ? [] : [{ a: 60, b: 440 }]), ...(level.rails || []).map(([a, b]) => ({ a, b }))];
    if (level.stadion) flats.push({ a: level.stadion.x0 - 40, b: level.stadion.x1 + 40 });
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
      this.rolls = ROLLS[opts.roll] || ROLLS.auto;
      this.rand = rng(level.seed * 7919 + (opts.seed || 1));
      this.width = level.width;
      this.balls = !!level.stadion;           // im Schacht liegen Fußbälle statt Bomben
      this.runway = level.runway !== false;   // ohne Bahn gibt es kein Landen, jede Bodenberührung ist ein Absturz
      this.h = buildTerrain(level);
      this.t = 0;
      this.score = 0;
      this.lives = 3;
      this.animalsHit = 0;
      this.phase = 'fight';            // fight → return → cheer (Jubel nach der letzten Landung) → won, oder lost
      this.events = [];                // wird pro Bild von Ton und Grafik abgeholt
      this.shots = []; this.bombs = []; this.rockets = []; this.crows = []; this.flocks = []; this.ruins = []; this.rocks = []; this.born = [];
      this.wind = 0;
      this.crowsLeft = level.planes.total;
      this.crowTimer = 6; this.rockTimer = 3; this.shieldNote = 0;
      this.ents = level.items.map(([type, x, alt], i) => this.makeEnt(type, x, i, alt));
      for (let i = 0; i < (level.flocks || 0); i++) this.addFlock(900 + i * 900 + this.rand() * 300);
      this.hasLights = this.ents.some(e => e.kind === 'light');   // gilt auch noch, wenn alle Lampen zerstört sind
      this.crew = { men: CREW.map(([role, key, rate, off]) => ({ role, key, rate, off, st: 'in', x: DOOR, d: 0, dir: 1, f: 1, load: 0, t: 0, v: CREW_V, panic: false })), busy: false, still: 0, gate: 0, hold: 0, t: 0 };
      this.p = {};
      this.resetPlayer();
    }

    ground(x) { return this.h[clamp(Math.round(x), 0, this.width)]; }
    emit(t, x, y, extra) { this.events.push(Object.assign({ t, x, y }, extra)); }
    get lowFuel() { return Math.max(LOW_FUEL, FUEL_RESERVE + Math.max(0, this.p.x - RUNWAY.x1) * FUEL_PER_X); }
    get targetsLeft() { let n = 0; for (const e of this.ents) if (TYPES[e.type].obj) n++; return n; }

    makeEnt(type, x, i, alt) {
      const T = TYPES[type];
      const e = { type, kind: T.kind, T, x, home: x, w: T.w, h: T.h, hp: T.hp, max: T.hp, dir: i % 2 ? 1 : -1, cd: 1 + this.rand() * 2, ph: this.rand() * TAU, flash: 0 };
      e.y = this.ground(x);
      if (T.kind === 'balloon') { e.alt = alt || 120 + this.rand() * 70; e.y = this.ground(x) - e.alt; }
      if (T.kind === 'light') e.beam = -Math.PI / 2;
      if (T.kind === 'soldier') e.brave = !!T.shot && i % 3 !== 0;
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
        deadT: 0, inv: 0, hull: MAX.hull, fuel: MAX.fuel, ammo: MAX.ammo, bombs: MAX.bombs, gun: 0, drop: 0, safe: 1.5, bombHeld: false, spotted: 0, landed: false, fuelWarned: false, rollHeld: false
      });
    }

    step(dt, inp) {
      if (this.phase === 'won' || this.phase === 'lost') return;
      this.t += dt;
      const W = this.level.wind;
      this.wind = W ? W * (0.55 * Math.sin(this.t * 0.31) + 0.45 * Math.sin(this.t * 0.83 + 1)) : 0;
      this.p.spotted = Math.max(0, this.p.spotted - dt);
      this.stepPlayer(dt, this.phase === 'cheer' ? {} : inp);
      this.stepCrew(dt);
      for (const e of this.ents) this.stepEnt(e, dt);
      this.stepCrows(dt);
      this.stepShots(dt);
      this.stepBombs(dt);
      this.stepRockets(dt);
      this.stepFlocks(dt);
      this.stepRocks(dt);
      this.ents = this.ents.filter(e => e.hp > 0);
      if (this.born.length) this.ents.push(...this.born.splice(0));
      if (this.phase === 'fight' && this.targetsLeft === 0) {
        const p = this.p; this.phase = 'return';
        this.emit('allclear', p.x, p.y, { parked: !p.dead && p.ground && !p.landed });   // parked: steht noch vor dem Start, muss also erst abheben
      }
    }

    /* ---------- Spieler ---------- */
    stepPlayer(dt, inp) {
      const p = this.p;
      p.gun -= dt; p.drop -= dt; p.safe -= dt;
      if (p.dead) {
        p.deadT -= dt;
        if (p.deadT <= 0) {
          this.lives--;
          if (this.lives <= 0) { this.lives = 0; this.phase = 'lost'; this.emit('lost', p.x, p.y); }
          else { this.resetPlayer(); if (this.phase === 'return') this.emit('again', p.x, p.y); }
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
      if (!p.ground && !p.fuelWarned && p.fuel < this.lowFuel) { p.fuelWarned = true; this.emit('lowfuel', p.x, p.y); }   // einmal je Tankfüllung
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
        this.emit(this.balls ? 'kick' : 'drop', p.x, p.y);
      }
      p.bombHeld = !!inp.bomb; p.rollHeld = !!inp.roll;
      p.roll += clamp(p.flip - p.roll, -this.rolls.rate * dt, this.rolls.rate * dt);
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
      if (p.v < 6 && this.phase === 'return' && p.landed) { this.phase = 'cheer'; p.thr = 0; this.crew.t = 0; this.emit('cheer', p.x, p.y); }
    }

    /* ---------- Bodencrew ---------- */
    // in: im Häuschen, out: tritt aus dem Tor, run: läuft zum Flugzeug, work: arbeitet dort, home: läuft zurück, enter: geht hinein
    stepCrew(dt) {
      const p = this.p, c = this.crew, cheer = this.phase === 'cheer', f = Math.cos(p.a) >= 0 ? 1 : -1;
      const still = !p.dead && p.ground && p.v < 6;
      c.still = still ? c.still + dt : 0; c.gate -= dt; c.hold = still ? c.hold - dt : 0;
      for (const m of c.men) {
        const lack = MAX[m.key] - p[m.key], back = m.st === 'in' || m.st === 'home' || m.st === 'enter';
        // Für den Schluck Sprit, den ein kurzes Rollen kostet, kommt niemand heraus
        const want = cheer || (c.still > 0.15 && lack > (back && m.key === 'fuel' ? 1 : 0));
        const door = DOOR + (m.role === 'bomb' && !cheer ? m.f * 4.2 : 0), goal = p.x + f * m.off * (cheer ? 1.25 : 1);
        const walk = (to, speed) => { const d = to - m.x, s = speed * dt; if (Math.abs(d) <= s) { m.x = to; return true; } m.dir = d > 0 ? 1 : -1; m.x += m.dir * s; return false; };
        if (want || still) m.load = lack / MAX[m.key];
        if (want) { m.f = f; m.panic = false; m.v = cheer ? Math.max(CHEER_V, Math.abs(goal - door) / CHEER_RUN) : Math.max(CREW_V, Math.abs(goal - door) / CREW_RUN); if (!cheer) c.hold = 0.5; }
        else if (!still && lack > 0 && (m.st === 'run' || m.st === 'work')) m.panic = true;       // Flugzeug rollt an, bevor alles an Bord ist
        m.t += dt;
        switch (m.st) {
          case 'in': if (want && c.gate <= 0) { c.gate = cheer ? 0.15 : 0.25; m.st = 'out'; m.d = 0; m.dir = 1; m.x = DOOR + (m.role === 'bomb' && !cheer ? f * 4.2 : 0); } break;
          case 'out': m.d += dt / DOOR_T; if (!want) m.st = 'enter'; else if (m.d >= 1) { m.d = 1; m.st = 'run'; } break;
          case 'run': if (!want) m.st = 'home'; else if (walk(goal, m.v)) { m.st = 'work'; m.t = 0; m.dir = goal > p.x ? -1 : 1; } break;
          case 'work':
            if (!want) m.st = 'home'; else if (Math.abs(goal - m.x) > 2) m.st = 'run'; else if (!cheer) this.serve(m, dt);
            break;
          case 'home': if (want) m.st = 'run'; else if (walk(door, m.v * (m.panic ? 1.4 : 0.9))) m.st = 'enter'; break;
          case 'enter': m.d -= dt / DOOR_T; if (want) m.st = 'out'; else if (m.d <= 0) { m.d = 0; m.st = 'in'; m.panic = false; } break;
        }
      }
      // Halb geladene Bomben und Patronen zählen nicht
      for (const m of c.men) if (m.st !== 'work' && (m.key === 'bombs' || m.key === 'ammo')) p[m.key] = Math.floor(p[m.key]);
      c.busy = cheer || c.hold > 0;                          // solange lohnt sich der Blick aus der Nähe
      if (cheer) { c.t = c.men.every(m => m.st === 'work') ? c.t + dt : 0; if (c.t > CHEER_T) { this.phase = 'won'; this.emit('won', p.x, p.y); } }
    }

    serve(m, dt) {
      const p = this.p, was = p[m.key];
      p[m.key] = Math.min(MAX[m.key], was + m.rate * dt * (this.easy ? 1.6 : 1));
      if (m.key === 'fuel' && p.fuel >= this.lowFuel) p.fuelWarned = false;
      if (m.key === 'bombs' && Math.floor(p.bombs) > Math.floor(was)) this.emit('load', p.x, p.y);
      if (m.key === 'hull' && Math.floor(m.t / 0.285) > Math.floor((m.t - dt) / 0.285)) this.emit('spark', m.x + m.dir * 5, p.y - 1);
    }

    flyPlayer(dt, inp) {
      const p = this.p;
      if (p.v < PHYS.stall && !this.easy && !p.stalled) { p.stalled = true; this.emit('stall', p.x, p.y); }
      if (p.v > PHYS.recover) p.stalled = false;
      if (this.rolls.key && inp.roll && !p.rollHeld) p.flip = -p.flip;     // einmal je Tastendruck
      const stick = (inp.up ? 1 : 0) - (inp.down ? 1 : 0);
      const grip = p.stalled ? 0.25 : clamp(p.v / 85, 0.45, 1);
      p.a -= stick * p.flip * PHYS.turn * grip * dt;
      if (p.stalled) p.a += clamp(angDiff(p.a, Math.PI / 2), -1.9 * dt, 1.9 * dt);
      if (p.y < 14) { p.y = Math.max(p.y, 6); if (Math.sin(p.a) < 0.1) p.a += Math.cos(p.a) >= 0 ? 3.4 * dt : -3.4 * dt; }

      // Rückenlage ohne Knüppelausschlag: Maschine rollt sich je nach Einstellung von selbst aufrecht
      const up = p.flip * Math.cos(p.a);
      p.inv = up < -0.25 && !stick ? p.inv + dt : 0;
      if (p.inv > this.rolls.wait) { p.flip = -p.flip; p.inv = 0; }

      const dx = Math.cos(p.a), dy = Math.sin(p.a);
      p.v += (p.thr * PHYS.thrust - PHYS.drag * p.v * p.v + PHYS.gravity * dy) * dt;
      // Flugschüler halten immer Mindesttempo, aber nur mit Treibstoff; sonst flöge die Maschine mit leerem Tank endlos
    p.v = clamp(p.v, this.easy && p.fuel > 0 ? 58 : 8, 210);
      const sink = p.v < 60 ? (1 - (p.v / 60) * (p.v / 60)) * 60 : 0;
      p.vx = dx * p.v + this.wind; p.vy = dy * p.v + sink;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if ((p.x < 16 && dx < 0) || (p.x > this.width - 16 && dx > 0)) {  // Gewitterfront am Kartenrand
        p.a = Math.PI - p.a; p.flip = -p.flip; p.roll = p.flip; this.emit('edge', p.x, p.y);
      }
      p.x = clamp(p.x, 12, this.width - 12);

      if (p.y + 7 >= this.ground(p.x)) {
        const onRunway = this.runway && p.x > RUNWAY.x0 - 15 && p.x < RUNWAY.x1 + 15;
        if (onRunway && up > 0.6 && Math.abs(Math.sin(p.a)) < PHYS.landSlope && p.v < (this.easy ? 145 : PHYS.landSpeed)) {
          p.ground = true; p.landed = true; p.thr = 0; p.stalled = false; p.a = dx > 0 ? 0 : Math.PI; p.y = this.ground(p.x) - 7;
          this.emit('land', p.x, p.y);
        } else { this.crash(); return; }
      }
      for (const e of this.ents) {
        if (e.kind === 'animal' || e.kind === 'soldier') continue;
        if (this.inBox(e, p.x, p.y, 4)) { this.damageEnt(e, 10, 'ram'); this.crash(); return; }
        if (e.kind === 'balloon' && Math.abs(p.x - e.x) < 3 && p.y > e.y) this.hurt(40 * dt);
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
      const top = e.kind === 'balloon' ? e.y - e.h / 2 : e.y - e.h, bot = e.kind === 'balloon' ? e.y + e.h / 2 : e.y;
      return Math.abs(x - e.x) < e.w / 2 + pad && y > top - pad && y < bot + pad;
    }

    // Schirmturm: alles in seiner Nähe ist geschützt, nur er selbst nicht
    shielded(e) { return e.T.last ? this.ents.some(o => o.T.obj && !o.T.last && o.hp > 0) : !e.T.shield && this.ents.some(s => s.T.shield && s.hp > 0 && Math.hypot(s.x - e.x, s.y - e.y) < s.T.shield); }

    damageEnt(e, d, how) {
      if (e.hp <= 0 || e.grace > 0) return;
      if (this.shielded(e)) { this.emit('shield', e.x, e.y - e.h / 2); if (!this.shieldNote) { this.shieldNote = 1; this.emit(e.T.last ? 'lastnote' : 'shieldnote', e.x, e.y); } return; }
      e.hp -= d; e.flash = 0.08;
      if (e.T.boil && e.hp <= e.max * 0.35 && !e.boil) {      // kocht über statt sofort umzufallen
        e.hp = Math.max(e.hp, 1); e.boil = 2.4; this.emit('boil', e.x, e.y - e.h);
        return;
      }
      if (e.boil > 0 && how !== 'boil') { e.hp = Math.max(e.hp, 1); return; }
      if (e.hp <= 0) this.killEnt(e);
    }

    killEnt(e) {
      const T = e.T;
      e.hp = 0;
      this.score = Math.max(0, this.score + T.score);
      const cy = e.kind === 'balloon' ? e.y : e.y - e.h / 2;
      this.emit('points', e.x, cy - e.h / 2 - 4, { n: T.score });
      if (e.kind === 'animal') { this.animalsHit++; this.emit('animal', e.x, e.y); return; }
      if (T.leaves) { const n = this.makeEnt(T.leaves, e.x, 0); n.grace = 2.5; this.born.push(n); this.emit('freed', e.x, e.y, { who: T.leaves }); }
      if (T.goal) this.emit('goal', e.x, cy, { who: e.type });
      if (T.soft) { this.emit('poof', e.x, cy, { size: Math.max(e.w, e.h) }); return; }
      if (e.kind === 'soldier') { this.emit('helmet', e.x, e.y - 8); return; }
      this.emit('boom', e.x, cy, { size: Math.max(e.w, e.h) });
      if (e.kind !== 'balloon' && !T.leaves) this.ruins.push({ x: e.x, y: e.y, w: e.w, type: e.type });
      if (e.kind === 'boss') this.emit('bossdown', e.x, cy);
      if (e.type === 'data' && !this.ents.some(o => o.type === 'data' && o.hp > 0) && this.crows.some(c => c.type === 'drone')) {
        for (const c of this.crows) if (c.type === 'drone') c.hp = 0;
        this.emit('swarmdown', e.x, cy);
      }
    }

    explode(x, y, r, dmg, how) {
      this.emit(this.balls && how === 'bomb' ? 'bounce' : 'boom', x, y, { size: r });
      for (const e of this.ents) {
        if (e.hp <= 0) continue;
        const cy = e.kind === 'balloon' ? e.y : clamp(y, e.y - e.h, e.y);
        const d = Math.hypot(Math.max(0, Math.abs(x - e.x) - e.w / 2), y - cy);
        if (d > r) continue;
        let k = dmg * (d < 7 ? 1 : 1 - 0.6 * d / r);
        if (e.kind === 'boss' && how === 'bomb') k = y < e.y - e.h + 14 && Math.abs(x - e.x) < 15 ? 28 : 11;
        this.damageEnt(e, k, how);
      }
      for (const c of this.crows) if (Math.hypot(c.x - x, c.y - y) < r) c.hp -= dmg;
    }

    // Vorhaltewinkel auf den Spieler
    aim(x, y, speed, err) {
      const p = this.p, d = Math.hypot(p.x - x, p.y - y), t = d / speed;
      return Math.atan2(p.y + p.vy * t - y, p.x + p.vx * t - x) + (this.rand() - 0.5) * err;
    }
    foe(x, y, a, kind, speed = SHOTS[kind].v, life = SHOTS[kind].life) {
      const S = SHOTS[kind];
      this.shots.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life, mine: false, dmg: S.dmg, kind, g: S.g || 0 });
    }
    // Schuss einer Bodenfigur: Mündung aus T.muz, Wurfgeschosse zielen entsprechend höher
    fire(e, err) {
      const p = this.p, T = e.T, S = SHOTS[T.shot], [mx, my] = T.muz || [0, 8];
      let x = e.x + mx * e.dir, y = e.y - my;
      const a = this.aim(x, y, S.v, err);
      if (T.barrel) { x += Math.cos(a) * T.barrel; y += Math.sin(a) * T.barrel; }
      this.foe(x, y, a, T.shot);
      if (S.g) { const s = this.shots[this.shots.length - 1], t = Math.min(S.life, Math.hypot(p.x - x, p.y - y) / S.v); s.vy -= S.g * t / 2; }
      this.emit(T.shot === 'laser' || T.shot === 'plasma' ? 'laser' : T.shot === 'ball' ? 'kick' : e.kind === 'soldier' || T.shot === 'arrow' || T.shot === 'spit' ? 'rifle' : 'cannon', x, y);
    }
    rocket(x, y, a) { this.rockets.push({ x, y, a, life: 4.2, hp: 1 }); this.emit('rocket', x, y); }

    stepEnt(e, dt) {
      if (e.hp <= 0) return;
      const p = this.p, T = e.T;
      const live = !p.dead && !p.falling && !p.ground;
      const dx = p.x - e.x, dist = Math.hypot(dx, p.y - (e.y - e.h / 2));
      e.flash = Math.max(0, e.flash - dt); e.grace = Math.max(0, (e.grace || 0) - dt); e.ph += dt; e.cd -= dt * (this.easy ? 0.65 : 1);

      const walk = (range, speed) => {
        e.x += e.dir * speed * dt;
        if (Math.abs(e.x - e.home) > range) e.dir = e.x > e.home ? -1 : 1;
        const g = this.ground(e.x + e.dir * 6) - this.ground(e.x);
        if (Math.abs(g) > 9) e.dir = -e.dir;
        e.y = this.ground(e.x);
      };

      switch (e.kind) {
        case 'animal': {
          const scared = live && (dist < 90 || e.grace > 0);
          if (scared) e.dir = dx > 0 ? -1 : 1;
          walk(scared ? 1e4 : 40, scared ? (e.w > 30 ? 22 : 34) : Math.sin(e.ph * 0.7) > 0 ? T.speed : 0);
          if (scared) e.home = e.x;
          e.x = clamp(e.x, 480, this.width - 20);
          break;
        }
        case 'soldier': {
          const near = live && dist < 170;
          if (near && !e.brave) { e.dir = dx > 0 ? -1 : 1; walk(260, T.speed + 28); } else if (!near) walk(30, T.speed);
          e.aim = near && e.brave;
          if (e.aim) e.dir = dx > 0 ? 1 : -1;
          if (e.aim && e.cd <= 0) { e.cd = 1.7 + this.rand(); this.fire(e, 0.3); }
          break;
        }
        case 'truck': { const hurry = live && dist < 200; walk(hurry ? 140 : 90, hurry ? T.speed + 18 : T.speed); break; }
        case 'brute': {                                         // Tyrannosaurus: läuft unter dem Flugzeug her
          const hunt = live && dist < 230 && Math.abs(dx) > 14 && Math.abs(p.x - e.home) < 170;
          if (hunt) e.dir = dx > 0 ? 1 : -1;
          walk(hunt ? 180 : 60, hunt ? 36 : T.speed); e.warn = hunt;
          break;
        }
        case 'tank': case 'train': {
          if (e.boil > 0) { this.boilOver(e, dt); break; }
          walk(e.kind === 'train' ? 250 : 70, T.speed);
          e.gun = dx > 0 ? 1 : -1;
          if (live && dist < T.range && p.y < e.y - 12 && e.cd <= 0) { e.cd = T.cd + this.rand(); const d = e.dir; e.dir = e.gun; this.fire(e, T.err); e.dir = d; }
          break;
        }
        case 'flak': {
          e.dir = dx > 0 ? 1 : -1;
          const a = Math.atan2(p.y - (e.y - 8), dx);
          e.gunA = clamp(a, -Math.PI + 0.25, -0.25); if (a > 0) e.gunA = dx > 0 ? -0.25 : -Math.PI + 0.25;
          const seen = !this.hasLights || p.spotted > 0;      // Flak mit Scheinwerfern trifft erst im Lichtkegel
          if (live && dist < T.range && e.cd <= 0) { e.cd = (seen ? T.cd : T.cd * 1.55) + this.rand() * 0.5; this.fire(e, seen ? T.err : T.err * 3); }
          break;
        }
        case 'sam': {
          e.dir = dx > 0 ? 1 : -1;
          e.warn = live && dist < 340 && e.cd < 0.7 && this.ents.some(o => o.type === 'radome' && o.hp > 0);
          if (e.warn && e.cd <= 0) { e.cd = 4.6 + this.rand(); this.rocket(e.x + e.dir * 10, e.y - 24, -Math.PI / 2 + e.dir * 0.7); }
          if (e.cd < -2) e.cd = 0.7;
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
          if (e.boil > 0) { this.boilOver(e, dt); break; }
          walk(80, T.speed);
          e.warn = live && dist < 250 && e.cd < 0.7;              // Licht glüht vor dem Schuss
          if (e.warn && e.cd <= 0) { e.cd = 3.6 + this.rand(); this.rocket(e.x, e.y - T.muz[1], -Math.PI / 2 + (dx > 0 ? 0.5 : -0.5)); }
          if (e.cd < -2) e.cd = 0.7;
          break;
        case 'boss': {
          walk(130, T.speed);
          e.warn = live && dist < 330 && e.cd < 0.8;
          if (e.warn && e.cd <= 0) {
            e.turn = ((e.turn || 0) + 1) % 3; e.cd = e.hp < e.max / 2 ? 1.9 : 2.7;
            if (e.turn === 0) { this.rocket(e.x - 20, e.y - 54, -2.2); this.rocket(e.x + 20, e.y - 54, -0.9); }
            else {                                                // Funkenfächer aus dem Maul
              const x = e.x + e.dir * 46, y = e.y - 44, a = this.aim(x, y, 150, 0.1);
              for (let i = -3; i <= 3; i++) this.foe(x, y, a + i * 0.15, 'rivet');
              this.emit('cannon', x, y);
            }
          }
          if (e.cd < -2) e.cd = 0.8;
        }
      }
    }

    boilOver(e, dt) {
      const p = this.p;
      e.boil -= dt; e.dir = Math.sin(e.ph * 14) > 0 ? 1 : -1;
      if (e.boil > 0) return;
      e.hp = 0; this.killEnt(e); this.explode(e.x, e.y - 16, 58, 16, 'boil');
      if (Math.hypot(p.x - e.x, p.y - e.y + 16) < 58) this.hurt(35);
    }

    /* ---------- Feindflieger ---------- */
    stepCrows(dt) {
      const p = this.p, P = this.level.planes, base = this.ents.filter(e => e.type === P.from && e.hp > 0).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
      this.crowTimer -= dt;
      if (base && this.crowsLeft > 0 && this.crows.length < P.max && this.crowTimer <= 0 && !p.ground && (P.edge || Math.abs(base.x - p.x) < 1500)) {
        const type = P.types[this.crowsLeft % P.types.length], F = FLYERS[type];
        this.crowsLeft--; this.crowTimer = P.every || 9;
        const x = P.edge ? this.width - 14 : base.x, y = P.edge ? 130 : base.y - base.h - 16;
        this.crows.push({ type, F, x, y, a: F.mode === 'dog' ? Math.PI + 0.5 : 0, flip: -1, dir: -1, v: F.v * 0.85, vx: 0, vy: -20, hp: F.hp, max: F.hp, cd: 1 + this.rand(), burst: 0, home: base.x, ph: this.rand() * TAU, bored: 0, side: this.rand() < 0.5 ? -1 : 1 });
        this.emit('crow', x, y);
      }
      const live = !p.dead && !p.falling && !p.ground;
      for (const c of this.crows) {
        const F = c.F, d = Math.hypot(p.x - c.x, p.y - c.y);
        c.ph += dt; c.cd -= dt * (this.easy ? 0.65 : 1);
        if (F.mode === 'dog') this.dogfight(c, F, d, live, dt); else this.hover(c, F, d, live, dt);
        if (live && d < F.r) { c.hp = 0; this.hurt(F.ram); }
        if (c.y > this.ground(c.x) - 4) c.hp = 0;
        if (c.hp <= 0) { this.score += F.score; this.emit('points', c.x, c.y - 10, { n: F.score }); this.emit(F.soft ? 'poof' : 'boom', c.x, c.y, { size: F.r * 1.8 }); }
      }
      this.crows = this.crows.filter(c => c.hp > 0);
    }

    dogfight(c, F, d, live, dt) {
      const p = this.p;
      let want;
      if (live && d < 620 && p.x > 520) want = this.aimFrom(c, 300);
      else want = Math.atan2(150 + Math.sin(c.ph) * 40 - c.y, (c.home - 500 + Math.sin(c.ph * 0.25) * 600) - c.x);
      c.bored = live && d < 70 ? c.bored + dt : Math.max(0, c.bored - dt * 0.5);
      if (c.bored > 1.6) want += Math.PI * 0.8;                   // nach engem Kurbeln abdrehen
      const clear = Math.min(this.ground(c.x + Math.cos(c.a) * 45), this.ground(c.x)) - c.y;
      if (clear < 50) want = Math.cos(c.a) >= 0 ? -0.8 : -Math.PI + 0.8;
      if (c.y < 24) want = Math.cos(c.a) >= 0 ? 0.3 : Math.PI - 0.3;
      const turn = F.turn * (this.easy ? 0.68 : 1);
      c.a += clamp(angDiff(c.a, want), -turn * dt, turn * dt);
      c.v += (F.v * (this.easy ? 0.85 : 1) + 30 * Math.sin(c.a) - c.v) * dt;
      c.x = clamp(c.x + (Math.cos(c.a) * c.v + this.wind * 0.6) * dt, 10, this.width - 10); c.y += Math.sin(c.a) * c.v * dt;
      if (Math.abs(Math.cos(c.a)) > 0.3) c.flip = Math.cos(c.a) > 0 ? 1 : -1;
      const nose = Math.abs(angDiff(c.a, this.aimFrom(c, F.gun || 200)));
      if (F.gun && live && d < 190 && nose < 0.14 && c.cd <= 0) {
        this.foe(c.x + Math.cos(c.a) * 13, c.y + Math.sin(c.a) * 13, c.a + (this.rand() - 0.5) * 0.08, F.laser ? 'laser' : 'bullet', F.gun, 0.8);
        c.burst++; c.cd = c.burst % 5 ? 0.13 : 1.5; this.emit(F.laser ? 'laser' : 'foegun', c.x, c.y);
      }
      if (F.fire && live && d < 120 && nose < 0.4 && c.cd <= 0) {  // Feuerstoß, kurz und breit
        this.shots.push({ x: c.x + Math.cos(c.a) * 18, y: c.y + Math.sin(c.a) * 18, vx: Math.cos(c.a + (this.rand() - 0.5) * 0.35) * 170, vy: Math.sin(c.a + (this.rand() - 0.5) * 0.35) * 170, life: 0.6, mine: false, dmg: 4, kind: 'fire', g: 0 });
        c.burst++; c.cd = c.burst % 12 ? 0.05 : 2; if (c.burst % 4 === 1) this.emit('fire', c.x, c.y);
      }
    }

    hover(c, F, d, live, dt) {
      const p = this.p, hunt = live && d < 560 && p.x > 520;
      let tx = hunt ? p.x + c.side * 95 + Math.sin(c.ph * 0.9) * 30 : c.home + Math.sin(c.ph * 0.3) * 260;
      let ty = F.high ? 105 + Math.sin(c.ph * 0.4) * 14 : hunt ? p.y - 26 + Math.sin(c.ph * 1.3) * 34 : 170 + Math.sin(c.ph) * 30;
      ty = Math.min(ty, Math.min(this.ground(c.x - 40), this.ground(c.x), this.ground(c.x + 40)) - 60);
      if (hunt && Math.sin(c.ph * 0.35) > 0.995) c.side = -c.side;
      const v = F.v * (this.easy ? 0.8 : 1), dx = tx - c.x, dy = Math.max(ty, 26) - c.y, n = Math.max(40, Math.hypot(dx, dy));
      for (const o of this.crows) if (o !== c && Math.abs(o.x - c.x) < 26 && Math.abs(o.y - c.y) < 18) { c.vx += (c.x >= o.x ? 60 : -60) * dt; c.vy += (c.y >= o.y ? 40 : -40) * dt; }
      c.vx += (dx / n * v - c.vx) * 1.6 * dt; c.vy += (dy / n * v - c.vy) * 1.6 * dt;
      c.x = clamp(c.x + (c.vx + this.wind * 0.3) * dt, 10, this.width - 10); c.y += c.vy * dt;
      c.dir = (hunt ? p.x - c.x : c.vx) > 0 ? 1 : -1; c.a = clamp(c.vx * 0.003, -0.25, 0.25);
      if (live && d < F.range && c.cd <= 0) { c.cd = F.cd + this.rand() * 0.5; const y = c.y + 5; this.foe(c.x, y, this.aim(c.x, y, SHOTS[F.shot].v, F.err * (this.easy ? 1.6 : 1)), F.shot); this.emit(F.shot === 'laser' || F.shot === 'plasma' ? 'laser' : F.shot === 'shell' ? 'cannon' : 'foegun', c.x, c.y); }
    }
    aimFrom(c, speed) { const p = this.p, t = Math.hypot(p.x - c.x, p.y - c.y) / speed; return Math.atan2(p.y + p.vy * t - c.y, p.x + p.vx * t - c.x); }

    /* ---------- Geschosse ---------- */
    stepShots(dt) {
      const p = this.p;
      for (const s of this.shots) {
        s.life -= dt;
        for (let i = 0; i < 2 && s.life > 0; i++) {              // zwei Teilschritte, damit nichts durchrutscht
          if (s.g) s.vy += s.g * dt / 2;
          s.x += s.vx * dt / 2; s.y += s.vy * dt / 2;
          if (s.y >= this.ground(s.x)) { s.life = 0; if (s.mine) this.emit('dust', s.x, s.y); break; }
          if (s.mine) {
            for (const e of this.ents) if (e.hp > 0 && this.inBox(e, s.x, s.y, 1)) { this.damageEnt(e, s.dmg, 'gun'); this.emit('spark', s.x, s.y); s.life = 0; break; }
            for (const c of this.crows) if (s.life > 0 && Math.hypot(c.x - s.x, c.y - s.y) < c.F.r * 0.85) { c.hp -= s.dmg; this.emit('spark', s.x, s.y); s.life = 0; }
            for (const r of this.rockets) if (s.life > 0 && Math.hypot(r.x - s.x, r.y - s.y) < 7) { r.hp = 0; s.life = 0; }
          } else if (!p.dead && !p.ground && Math.hypot(p.x - s.x, p.y - s.y) < (s.kind === 'flak' ? 13 : s.kind === 'plasma' ? 10 : 8)) { this.hurt(s.dmg); s.life = 0; if (HEAVY[s.kind]) this.emit('puff', s.x, s.y); }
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

    // Vulkanbrocken fliegen in hohem Bogen und treffen nur das Flugzeug
    stepRocks(dt) {
      const p = this.p, V = this.level.volcano;
      if (V && Math.abs(p.x - V.x) < 600 && !p.ground) {
        this.rockTimer -= dt * (this.easy ? 0.6 : 1);
        if (this.rockTimer <= 0) { this.rockTimer = 1.5 + this.rand(); this.rocks.push({ x: V.x, y: this.ground(V.x) - 100, vx: (this.rand() - 0.5) * 230, vy: -130 - this.rand() * 60, ph: 0 }); this.emit('rock', V.x, this.ground(V.x) - 100); }
      }
      for (const r of this.rocks) {
        r.vy += 105 * dt; r.x += r.vx * dt; r.y += r.vy * dt; r.ph += dt * 4;
        if (!p.dead && !p.ground && Math.hypot(p.x - r.x, p.y - r.y) < 11) { this.hurt(16); r.done = true; this.emit('puff', r.x, r.y); }
        if (r.y > this.ground(r.x)) { r.done = true; this.emit('puff', r.x, r.y); }
      }
      this.rocks = this.rocks.filter(r => !r.done);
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

  Object.assign(KK, { World, TYPES, FLYERS, PHYS, ROLLS, RUNWAY, DOOR, MAX, WORLD_H: H, rng, clamp, angDiff });
})(typeof globalThis !== 'undefined' ? globalThis : window);
