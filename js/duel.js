/* Dogfight: zwei Piloten auf der Flugphysik der Kampagne, dazu der Computer als Gegner. Kein DOM, läuft auch in Node.
   Es gibt keine Bahn und keine Bomben, die Munition ist unbegrenzt. Wer zuerst goal Abschüsse hat, gewinnt; ein Absturz zählt für den Gegner. */
(function (root) {
  'use strict';
  const KK = root.KK, { World, LEVELS, MAX, ROLLS, clamp, angDiff } = KK, PI = Math.PI;
  const WIDTH = 1100;                                              // schmal, damit beide Flugzeuge auch im gemeinsamen Bild groß genug bleiben
  const HIT = 13, HIT_R = 9.5, RAM = 10;                           // Schaden je Treffer, Trefferkreis, Abstand für einen Zusammenstoß
  const FAREWELL = 2.2;                                            // so lange läuft das Bild nach der Entscheidung weiter

  // Stärke des Computers. err: Zielfehler, range und cone: wann er schießt, thr: Gas, hold: Reaktionszeit, duty: Anteil der Zeit am Abzug
  const SKILLS = {
    leicht: { err: 0.2, range: 150, cone: 0.13, thr: 0.7, hold: 0.17, duty: 0.4 },
    mittel: { err: 0.09, range: 190, cone: 0.13, thr: 0.88, hold: 0.09, duty: 0.65 },
    schwer: { err: 0.04, range: 235, cone: 0.11, thr: 1, hold: 0.04, duty: 1 }
  };

  // Vom Level bleiben nur Kulisse und Gelände
  const arena = l => ({ name: l.name, year: l.year, width: WIDTH, seed: l.seed, amp: Math.min(l.amp, 26), scenery: l.scenery, wind: 0, runway: false, items: [], planes: { types: [], total: 0, max: 0 } });

  class Duel extends World {
    // era: Nummer des Levels für die Kulisse, bots: je Pilot die Stärke des Computers oder null für einen Menschen,
    // easy: Flughilfe für Menschen, gegen den Computer auch halber Schaden
    constructor({ era = 4, goal = 3, bots = [null, 'mittel'], easy = false, roll, seed = 1 } = {}) {
      super(arena(LEVELS[era]), { roll, seed });
      Object.assign(this, { goal, bots, aid: easy, wins: [0, 0], stats: [0, 1].map(() => ({ shots: 0, hits: 0, falls: 0 })), winner: null, rest: FAREWELL, minds: [{}, {}] });
      this.keyRolls = this.rolls; this.pilots = [this.p, {}];
      for (const i of [0, 1]) this.spawn(i);
    }
    get two() { return !this.bots[0] && !this.bots[1]; }

    // Die Regeln in World gelten immer für this.p: fn läuft mit Pilot i an dieser Stelle
    as(i, fn) {
      const keep = this.p, events = this.events.length, shots = this.shots.length;
      this.p = this.pilots[i]; this.easy = this.aid && !this.bots[i]; this.rolls = this.bots[i] ? ROLLS.auto : this.keyRolls;
      fn(this.p); this.p = keep;
      for (const s of this.shots.slice(shots)) { s.by = i; this.stats[i].shots++; }
      for (const e of this.events.slice(events)) { e.by = i; if (e.t === 'gun' && this.bots[i]) e.t = 'foegun'; }
    }

    spawn(i) {
      this.as(i, p => {
        const x = i ? this.width - 130 : 130, dir = i ? -1 : 1;
        this.resetPlayer();
        Object.assign(p, { x, y: this.ground(x) - 170 - this.rand() * 70, a: i ? PI : 0, flip: dir, roll: dir, v: 125, vx: 125 * dir, thr: 0.9, ground: false, safe: 2, out: false, shot: false, rammed: false });
      });
      this.minds[i] = {};
    }

    // inputs: je Pilot { up, down, left, right, fire, roll }; wo der Computer fliegt, zählt der Eintrag nicht
    step(dt, inputs = []) {
      if (this.phase !== 'fight') return;
      this.t += dt;
      this.pilots.forEach((p, i) => {
        if (p.dead) { if ((p.deadT -= dt) <= 0 && this.winner === null) this.spawn(i); return; }
        this.as(i, () => {
          p.fuel = MAX.fuel; p.ammo = MAX.ammo;
          this.stepPlayer(dt, { ...(this.bots[i] ? this.think(i, SKILLS[this.bots[i]], dt) : inputs[i]), bomb: false });
        });
      });
      this.stepShots(dt);
      this.judge();
      if (this.winner !== null && (this.rest -= dt) <= 0) this.phase = this.bots[this.winner] ? 'lost' : 'won';
    }

    stepShots(dt) {
      for (const s of this.shots) {
        const foe = 1 - s.by, p = this.pilots[foe]; s.life -= dt;
        for (let n = 0; n < 2 && s.life > 0; n++) {                // zwei Teilschritte, damit nichts durchrutscht
          s.x += s.vx * dt / 2; s.y += s.vy * dt / 2;
          if (s.y >= this.ground(s.x)) { s.life = 0; this.emit('dust', s.x, s.y); }
          else if (!p.dead && !p.falling && p.safe <= 0 && Math.hypot(p.x - s.x, p.y - s.y) < HIT_R) { s.life = 0; this.stats[s.by].hits++; this.emit('spark', s.x, s.y); this.damage(foe); }
        }
      }
      this.shots = this.shots.filter(s => s.life > 0);
    }
    damage(i) {
      const p = this.pilots[i];
      p.hull = Math.max(0, p.hull - HIT * (this.aid && !this.bots[i] && !this.two ? 0.5 : 1)); p.shot = true; this.emit('hit', p.x, p.y, { by: i });
      if (p.hull <= 0) { p.falling = true; this.emit('down', p.x, p.y, { by: i }); }
    }

    // Zusammenstöße und Punkte. Erst zählen beide, dann steht der Sieger fest: Bei Gleichstand am Ziel geht es weiter, bis einer führt
    judge() {
      const [a, b] = this.pilots, up = p => !p.dead && !p.falling && p.safe <= 0;
      if (up(a) && up(b) && Math.hypot(a.x - b.x, a.y - b.y) < RAM) { a.rammed = b.rammed = true; for (const i of [0, 1]) this.as(i, () => this.crash()); this.emit('ram', a.x, a.y); }
      let scored = false;
      this.pilots.forEach((p, i) => {
        if (p.out || !(p.dead || p.falling)) return;
        const foe = 1 - i; p.out = true;
        if (p.rammed || this.winner !== null) return;              // Zusammenstoß: beide zerlegt, kein Punkt
        if (!p.shot) this.stats[i].falls++;
        this.wins[foe]++; this.emit('kill', p.x, p.y, { by: foe, self: !p.shot });
        scored = true;
      });
      const [m, n] = this.wins; if (!scored || Math.max(m, n) < this.goal) return;
      if (m === n) this.emit('tie', (a.x + b.x) / 2, (a.y + b.y) / 2); else this.winner = m > n ? 0 : 1;
    }

    /* ---------- Der Computer am Steuer von Pilot i ---------- */
    think(i, S, dt) {
      const p = this.p, foe = this.pilots[1 - i], m = this.minds[i], face = Math.cos(p.a) >= 0 ? 1 : -1, inp = {};
      if (p.falling) return inp;
      let low = 1e9; for (let d = -10; d <= 90; d += 20) low = Math.min(low, this.ground(p.x + face * d));
      const clear = low - p.y, tilt = a => face > 0 ? a : PI - a;  // Höhe über Grund; Winkel zum Horizont in Flugrichtung, positiv ist abwärts
      m.t = (m.t || 0) + dt; m.dodge = Math.max(0, (m.dodge || 0) - dt);
      if (!(m.next > 0)) { m.next = 0.6 + this.rand() * 0.7; m.err = (this.rand() - 0.5) * 2 * S.err; } m.next -= dt;

      let want, fire = false;
      if (foe.dead || foe.falling || foe.safe > 0) want = Math.atan2(190 - p.y, this.width / 2 + Math.sin(m.t * 0.5) * 300 - p.x);   // kein Ziel: in der Mitte kreisen
      else {
        const dx = foe.x - p.x, dy = foe.y - p.y, dist = Math.max(1, Math.hypot(dx, dy)), t = dist / 390, aim = Math.atan2(dy + foe.vy * t, dx + foe.vx * t);
        const close = -(dx * (foe.vx - p.vx) + dy * (foe.vy - p.vy)) / dist;                        // Annäherung je Sekunde
        want = aim + m.err;
        if (!m.dodge && (dist < 34 || (close > 60 && dist / close < 0.42))) {                       // sonst stoßen sie frontal zusammen: einer weicht nach oben aus, der andere nach unten
          const down = dy < -4 ? 1 : dy > 4 ? -1 : i ? 1 : -1;
          m.dodge = 0.55; m.away = down > 0 && clear < 110 ? tilt(-0.6) : p.a + down * face * 1.1;
        }
        if (m.dodge) want = m.away;
        fire = !m.dodge && dist < S.range && Math.abs(angDiff(p.a, aim)) < S.cone && (m.t * 0.9) % 1 < S.duty;
      }
      if (p.v < 66 && clear > 80) want = tilt(0.4);                // Fahrt aufholen
      if (p.y < 46) want = tilt(0.25);
      const danger = clear < 46 + Math.max(0, p.vy) * 0.75; if (danger) want = tilt(-0.55);

      const gas = p.thr < S.thr - 0.05 ? face : p.thr > S.thr + 0.06 ? -face : 0;
      inp.right = gas > 0; inp.left = gas < 0; inp.fire = fire;
      m.hold = (m.hold || 0) - dt;
      if (m.hold <= 0 || danger || m.dodge) {
        m.hold = S.hold;
        const diff = angDiff(p.a, want), dive = angDiff(p.a, PI / 2); let dir = Math.sign(diff);
        if (clear < 135 && Math.abs(diff) > 1 && Math.sign(dive) === dir && Math.abs(dive) < Math.abs(diff)) dir = -dir;   // tief unten nicht durch den Sturzflug wenden
        m.stick = Math.abs(diff) > 0.07 ? -dir * p.flip : 0;
      }
      inp.up = m.stick > 0; inp.down = m.stick < 0;
      return inp;
    }
  }
  Object.assign(KK, { Duel, SKILLS });
})(typeof globalThis !== 'undefined' ? globalThis : window);
