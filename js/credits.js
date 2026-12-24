/* Abspann „Heimflug“: Nach dem Chronosaurier fliegt das Dromedar von allein durch alle Zeitalter zurück,
   schießt bis zu den Dinosauriern übers Ziel hinaus, wendet und landet 1917 auf der Kamelwiese.
   Der Ablauf hängt nur von der Zeit t in Sekunden ab. Vor t = 0 öffnet sich eine Blende über dem letzten Spielbild. */
(function (root) {
  'use strict';
  const KK = root.KK, { LEVELS, SONGS } = KK;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), seg = (t, a, b) => clamp((t - a) / (b - a)), ease = x => x * x * (3 - 2 * x), out = x => 1 - (1 - x) ** 3, outQuad = x => 1 - (1 - x) ** 2;
  const rnd = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

  // ---------- Zeitplan ----------
  // Ein Zeitalter dauert genau zwei Takte, so wechselt das Orchester auf der Eins. Ab TURN stehen die Zeiten fest
  const ERA = 60 / SONGS.zeitreise.parts.heimflug.bpm * 8, BRAKE = 9.65 * ERA, TURN = 45.2, BACK = 47.4, DOWN = 57, HOME = 57.6, LEN = 66, INTRO = 1.4;
  // Ort der Kamera in Zeitaltern: 9 bis 10 ist das letzte Tor, 4.5 die Mitte der Kamelwiese
  const cam = t => t < BRAKE ? 10 - t / ERA : t < BRAKE + 2.4 ? 0.35 - 0.26 * outQuad(seg(t, BRAKE, BRAKE + 2.4)) : 0.09 + 4.41 * ease(seg(t, BACK, DOWN));
  const era = t => clamp(Math.floor(cam(t)), 0, 9);
  // Fassung der Musik, Zeitalter und Stelle im Teil; null vor dem ersten Takt.
  // Jeder Teil wird LEAD Sekunden vor seiner Eins verlangt, at ist dann noch negativ. Sonst käme der erste Schlag zu spät
  // eras nennt das Zeitalter an jeder Stelle des Flugs, denn die Töne werden vorausgeplant. Der Zuschlag hebt Rundungsfehler über die Grenze
  const LEAD = 0.2, eras = at => era(at + 1e-6);
  const cue = t => t < -LEAD ? null : t < HOME - LEAD ? { scene: t < HOME - 1 ? 'heimflug' : 'stille', era: era(t), at: t, eras } : { scene: t < LEN - 3 ? 'won' : 'ausklang', era: 4, at: t - HOME };

  const LINES = [
    ['Zu weit!', '68 Millionen Jahre zu weit. Bitte wenden.'], ['Stunts', 'Die Flügelmänner, alle ohne Netz'], ['Feuerwerk', 'Der Lindwurm'], ['Dampfeffekte', 'Zwei überkochende Panzerloks'],
    ['Kamelwiese, 1917', 'Moment, hier wohnen wir doch!'], ['Beleuchtung', 'Vier Suchscheinwerfer'], ['Zerlegte Kisten', 'Reden wir nicht drüber.'], ['Am Steuerknüppel', 'Ein Dromedar'],
    ['An den Tasten', 'Du'], ['Geschafft!', 'Der Chronosaurier ist besiegt, das letzte Tor ist zu.']
  ];
  const WELCOME = ['Willkommen zu Hause!', 'Alle zehn Zeitalter geschafft. Danke fürs Mitfliegen!'];
  // Figuren je Zeitalter: Name, Ort im Zeitalter (0 bis 1). walk: Schritte je Sekunde, nach links negativ; far: Umriss im Hintergrund
  const CAST = [
    [['b_volcano', 0.5, { far: true, s: 2.4 }], ['sauro', 0.24, { walk: -6 }], ['trex', 0.56], ['trike', 0.86, { walk: -5 }]],
    [['temple', 0.66], ['elefree', 0.36, { walk: -8 }], ['legion', 0.5], ['legion', 0.53], ['sheep', 0.88, { walk: -4 }]],
    [['castle', 0.6], ['knight', 0.34, { walk: -14 }], ['tent', 0.8], ['cow', 0.92, { walk: -3 }]],
    [['mill', 0.28], ['loco', 0.6, { walk: -22 }], ['house', 0.86], ['cow', 0.12, { walk: -3 }]],
    [['home', 0.3], ['cow', 0.1, { walk: -2 }], ['dromedar', 0.66, { f: -1 }], ['dromedar', 0.72], ['sheep', 0.8, { walk: -3 }], ['sheep', 0.84, { walk: -3 }]],
    [['search', 0.24], ['search', 0.72], ['bunker', 0.48], ['sheep', 0.9, { walk: -3 }]],
    [['radome', 0.52], ['silo', 0.26], ['mast', 0.8], ['sheep', 0.92, { walk: -3 }]],
    [['data', 0.58], ['quad', 0.3, { walk: -9 }], ['dish', 0.84]],
    [['spire', 0.64], ['crab', 0.34, { walk: -7 }], ['moonsheep', 0.84, { walk: -3 }], ['moonsheep', 0.88, { walk: -3 }]],
    [['gate', 0.3], ['monolith', 0.48], ['chrono', 0.74], ['hood', 0.92]]
  ];
  const AIR = ['ptero', 'icarus', 'dragon', 'airship', null, 'mono', 'heli', 'drone', 'ringer', 'cube'];

  // ---------- Bild ----------
  const L = 1300, Z = 1.75, FIELD = 4.5 * L, CREAM = '#fff6e0';     // Breite eines Zeitalters, Maßstab der Figuren, Mitte der Landebahn
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };

  class Credits {
    constructor(cv) { this.cv = cv; this.g = cv.getContext('2d'); this.t = LEN; this.bmp = new Map(); this.calm = matchMedia('(prefers-reduced-motion: reduce)'); }
    get done() { return this.t >= LEN; }
    // Wer wenig Bewegung wünscht, sieht nur das Schlussbild. Auch dort wartet die Musik, bis die Siegesmelodie aus audio.js verklungen ist
    start() { this.pal = this.pal || LEVELS.map(l => KK.palette(KK.THEMES[l.scenery])); this.still = this.calm.matches; this.t = this.still ? HOME - INTRO : -INTRO; this.resize(); this.draw(); }
    stop() { this.t = LEN; this.bmp.clear(); this.cv.width = this.cv.height = 1; }
    tick(dt) { this.t = Math.min(LEN, this.t + dt); this.draw(); }
    get cue() { return this.done || this.still && this.t < HOME - LEAD ? null : cue(this.t); }

    // Virtuelle Einheiten: 540 hoch, mindestens 430 breit
    resize() {
      const r = this.cv.parentElement.getBoundingClientRect(); if (!r.width || !r.height || this.done) return;
      const px = Math.min(2560 / r.width, 2, root.devicePixelRatio || 1), s = Math.min(r.height / 540, r.width / 430), w = Math.round(r.width * px), h = Math.round(r.height * px);
      if (this.cv.width === w && this.cv.height === h) return;
      this.cv.width = w; this.cv.height = h; this.k = s * px; this.W = r.width / s; this.H = r.height / s; this.bmp.clear();
    }

    // Figur mit Ursprung bei x, y, einmal vorgezeichnet; f spiegelt, a dreht, sy staucht
    put(name, x, y, P, { s = Z, w = 0, f = 1, a = 0, sy = 1, flat } = {}) {
      const res = this.k * s, key = `${name}|${w}|${P.d}|${s}|${flat || ''}`; let b = this.bmp.get(key);
      if (!b) {
        const shape = KK.shape(name, w), q = [1e9, 1e9, -1e9, -1e9], m = 2;
        for (const z of shape) for (const [px, py] of z.pts) { const e = (z.w || 0) / 2; q[0] = Math.min(q[0], px - e); q[1] = Math.min(q[1], py - e); q[2] = Math.max(q[2], px + e); q[3] = Math.max(q[3], py + e); }
        const c = canvas((q[2] - q[0] + 2 * m) * res, (q[3] - q[1] + 2 * m) * res), g = c.getContext('2d'); g.setTransform(res, 0, 0, res, (m - q[0]) * res, (m - q[1]) * res);
        KK.paint(g, shape, P, flat ? [flat, flat, flat] : null); b = { c, x: (q[0] - m) * s, y: (q[1] - m) * s, w: c.width / this.k, h: c.height / this.k }; this.bmp.set(key, b);
      }
      const g = this.g; g.save(); g.translate(x, y); if (a) g.rotate(a); g.scale(f, sy); g.drawImage(b.c, b.x, b.y, b.w, b.h); g.restore();
    }
    disc(x, y, r, c) { if (r <= 0) return; const g = this.g; g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    puffs(n, speed, at, c) { for (let j = 0; j < n; j++) { const p = (this.now * speed + j / n) % 1; const [x, y] = at(p, j); this.disc(x, y, 13 * Math.sin(p * Math.PI), c); } }
    ground(x) { return this.H - 84 + clamp((Math.abs(x - FIELD) - 420) / 400) * (9 * Math.sin(x / 210) + 5 * Math.sin(x / 83)); }
    // Die Räder stehen 262 Einheiten unter der Rumpfmitte
    plane(x, y, s, t, f, a, sy) { const g = this.g; g.save(); g.translate(x, y); g.scale(f, 1); g.rotate(a); g.scale(s, s * sy); g.translate(-470, -390); KK.hero.plane(g, t, 0, false); g.restore(); }

    // Zeitalter i zwischen den Bildkanten x0 und x1; cx ist die Bildmitte in der Welt
    zone(i, x0, x1, cx) {
      const { g, W, H, now: t } = this, P = this.pal[i], T = KK.THEMES[LEVELS[i].scenery], left = cx - W / 2, sx = x => x - left;
      g.save(); g.beginPath(); g.rect(x0, 0, x1 - x0, H); g.clip();
      const u = Math.max(W, H * 1.6) / 400, sun = (r, c) => this.disc(T.sun[0] * W, T.sun[1] * H, r, c), R = T.sun[2] * 1.5;
      g.fillStyle = P.sky[0]; g.fillRect(x0, 0, x1 - x0, H); [250, 185, 125, 72].forEach((r, k) => sun(r * u, P.sky[k + 1]));
      if (P.N) { g.fillStyle = P.l; for (let j = 0; j < 80; j++) g.fillRect(rnd(j) * W, rnd(j + 99) * H * 0.7, 1.7, 1.7); }
      sun(R, P.N ? P.p : P.ac); if (T.hole) sun(R - 5, P.d);
      g.fillStyle = P.cloud; for (let j = 0; j < 5; j++) { const s = W + 340, x = (((j * 317 - cx * 0.1 + t * 4) % s) + s) % s - 200, y = 60 + (j * 83) % 170; g.beginPath(); g.roundRect(x, y, 110 + j * 17, 9, 5); g.roundRect(x + 20, y - 8, 70, 12, 6); g.fill(); }
      const hill = (c, f, base, amp, len, ph) => { g.fillStyle = c; g.beginPath(); g.moveTo(-4, H); for (let x = -4; x <= W + 8; x += 8) { const q = (x + cx * f) / len; g.lineTo(x, H - base - amp * (0.5 + 0.32 * Math.sin(q + ph) + 0.18 * Math.sin(q * 2.6 + ph * 2))); } g.lineTo(W + 8, H); g.fill(); };
      hill(P.farHill, 0.2, 118, 66, 130, i * 1.7);
      for (const o of [0.3, 0.82]) this.put(T.far, W / 2 + ((i + o) * L - cx) * 0.55, H - 128, P, { s: 2.3, flat: P.far });
      hill(P.mid, 0.4, 88, 52, 85, i * 2.3);
      for (let j = 0; j < 4; j++) {
        const x = (i + 0.06 + j * 0.27) * L, d = T.deco[j % 3], s = Z * (0.8 + Math.round(rnd(i * 9 + j) * 3) / 10); if (i === 4 && Math.abs(x - FIELD) < 420) continue;
        this.put(d, sx(x), this.ground(x) + 3, P, { s }); if (d === 'turbine') this.put('rotor', sx(x), this.ground(x) - 58 * s, P, { a: t * 0.9 });
      }
      for (const [name, o, q = {}] of CAST[i]) this.actor(name, (i + o) * L + (q.walk || 0) * (t - 30), left, o, q, P);
      if (AIR[i]) for (let j = 0; j < (AIR[i] === 'drone' ? 6 : 1); j++) this.put(AIR[i], W / 2 + ((i + 0.42 + (j % 3) * 0.1) * L - cx) * 0.8 + Math.sin(t + j) * 14, H * 0.56 + (j * 37) % 90 + Math.sin(t * 1.6 + j) * 9, P, { s: 1.6, sy: KK.FLYERS[AIR[i]].soft ? 0.75 + 0.25 * Math.sin(t * 7) : 1 });
      if (i === 4) { const a = sx(FIELD - 380), y = this.ground(FIELD); g.fillStyle = P.l; g.fillRect(a, y, 760, 7); g.fillStyle = P.d; for (let j = 0; j < 12; j++) g.fillRect(a + 24 + j * 62, y + 2.5, 28, 2); }
      for (const [c, off, w] of [[P.edge, i === 4 ? 6 : 0, 0], [P.ground, 11, 3], [P.d, 44, 8]]) { g.fillStyle = c; g.beginPath(); g.moveTo(x0, H + 2); for (let x = Math.floor((left + x0) / 8) * 8; x <= left + x1 + 8; x += 8) g.lineTo(sx(x), this.ground(x) + off + Math.sin(x / 30) * w); g.lineTo(x1, H + 2); g.fill(); }
      g.restore();
    }
    actor(name, x, left, o, q, P) {
      const { g, now: t } = this, X = x - left, y = this.ground(x) + 2; if (X < -260 || X > this.W + 260) return;
      if (name === 'search') {
        const a = -Math.PI / 2 + Math.sin(t * 0.7 + o * 4) * 0.6; g.save(); g.globalAlpha = 0.3; g.fillStyle = P.p; g.translate(X, y - 16); g.rotate(a); g.beginPath(); g.moveTo(0, -4); g.lineTo(700, -80); g.lineTo(700, 80); g.lineTo(0, 4); g.fill(); g.restore();
        this.put(name, X, y, P); this.put('searchhead', X, y - 16, P, { a }); return;
      }
      if (name === 'chrono') { this.put(name, X, y + 12, P, { s: Z * 1.25, a: 0.1 }); this.puffs(4, 0.3, (p, j) => [X - 20 + j * 12 + Math.sin(p * 5 + j) * 8, y - 120 - p * 80], P.smoke); return; }
      this.put(name, X, y, P, { s: q.s, w: q.walk ? [0, 1, 0, -1][Math.floor(t * 5 + o * 9) & 3] : 0, f: q.f, flat: q.far && P.far });
      if (name === 'loco') this.puffs(4, 0.5, p => [X - 22 + p * 70, y - 52 - p * 60], P.smoke);
    }

    // Text zentriert, mit Umbruch; gibt die Höhe der letzten Zeile zurück
    text(str, y, size, lead, c) {
      const { g, W } = this; g.font = `400 ${size}px "League Gothic", Impact, "Arial Narrow", sans-serif`; g.textAlign = 'center'; g.fillStyle = c; let row = '';
      const put = s => { g.fillText(s, W / 2, y); y += lead; };
      for (const w of str.split(' ')) { const n = row ? row + ' ' + w : w; if (row && g.measureText(n).width > W - 40) { put(row); row = w; } else row = n; } put(row);
    }
    say([a, b], age, P, big = 1) {
      const { g, W, H } = this, q = out(clamp(age / 0.45)), size = Math.min(76, W * 0.125) * big, y = H * 0.2 + (1 - q) * 26, c = P.N ? P.p : P.d; if (age <= 0) return;
      g.save(); g.globalAlpha = clamp(age / 0.2); this.text(a, y, size, size, c); this.text(b, y + size * 0.58, Math.min(36, W * 0.066), Math.min(36, W * 0.07), c); g.restore();
    }
    confetti(age) {
      const { g, W, H, pal } = this, cols = [pal[4].ac, CREAM, pal[4].d, pal[4].m];
      for (let i = 0; i < 90; i++) {
        const own = age - rnd(i + 500) * 3; if (own < 0) continue;
        g.save(); g.translate(rnd(i + 900) * W + Math.sin(age * 1.4 + i) * 16, (own * (60 + rnd(i) * 70)) % (H + 40) - 20); g.rotate(i + age * (1 + rnd(i + 30) * 2)); g.scale(1, Math.cos(age * 4 + i));
        const r = 5 + rnd(i + 70) * 5; g.fillStyle = cols[i % 4]; g.fillRect(-r, -r / 2, r * 2, r); g.restore();
      }
    }

    draw() {
      if (this.done || !this.W) return;
      const { g, W, H } = this, t = this.now = this.still ? HOME + 4 : this.t, cx = cam(t) * L, left = cx - W / 2, first = clamp(Math.floor(left / L), 0, 9), last = clamp(Math.floor((left + W) / L), 0, 9);
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.cv.width, this.cv.height); g.setTransform(this.k, 0, 0, this.k, 0, 0); g.save();
      if (t < 0) { g.beginPath(); g.arc(W / 2, H / 2, Math.hypot(W, H) / 2 * ease(seg(t, -INTRO, -0.1)), 0, 7); g.clip(); }
      const edge = i => i === first ? 0 : i * L - left, end = i => i === last ? W : (i + 1) * L - left;
      for (let i = first; i <= last; i++) { this.zone(i, edge(i), end(i), cx); if (i > first) { g.fillStyle = CREAM; g.fillRect(edge(i) - 2, 0, 4, H); } }

      // Flugzeug: halber Looping und Rolle bei den Dinosauriern, dann die Landung
      const s = Math.min(0.25, W / 2600), loop = ease(seg(t, TURN, 47)) * Math.PI, roll = ease(seg(t, 47, 47.7)), land = ease(seg(t, 52, DOWN)), down = t > DOWN, floor = this.ground(FIELD) - 262 * s;
      const air = H * 0.54 + Math.sin(t * 1.3) * 10 * (1 - land), y = air + (floor - air) * land - 55 * (1 - Math.cos(loop)) * (1 - ease(seg(t, BACK, 51))), x = W / 2 - Math.sin(loop) * 70, tip = down ? 0 : 0.09 * (1 - land);
      const flip = Math.sin((roll - 0.5) * Math.PI), time = down ? null : Math.max(0, t + INTRO);
      if (loop < Math.PI) this.plane(x, y, s, time, -1, -tip * (1 - loop / Math.PI) - loop, 1); else this.plane(x, y, s, time, 1, -tip * roll, Math.abs(flip) < 0.2 ? (flip < 0 ? -0.2 : 0.2) : flip);
      const dust = seg(t, DOWN - 0.4, DOWN + 1); if (dust > 0 && dust < 1) for (let j = 0; j < 6; j++) this.disc(W / 2 - 20 - j * 16 * (1 + dust), floor + 255 * s - dust * 14, 11 * Math.sin(dust * Math.PI) * (1 - j * 0.1), this.pal[4].p);

      if (t > HOME + 0.9 && !this.still) this.confetti(t - HOME - 0.9);
      // Die Schrift steht über jedem Zeitalter in dessen Druckfarbe
      const at = era(t), line = t < TURN ? LINES[at] : t > HOME ? WELCOME : null, age = t < TURN ? t - (9 - at) * ERA - (at === 9 ? 0.3 : 0) : t - HOME;
      if (line) for (let i = first; i <= last; i++) { g.save(); g.beginPath(); g.rect(edge(i), 0, end(i) - edge(i), H); g.clip(); this.say(line, age, this.pal[i], line === WELCOME ? 1.15 : 1); g.restore(); }
      g.restore();
    }
  }
  Object.assign(KK, { Credits, credits: { LEN, INTRO, LEAD, ERA, TURN, HOME, cam, era, cue, LINES, CAST, AIR } });
})(typeof window === 'undefined' ? globalThis : window);
