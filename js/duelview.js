/* Bild zum Dogfight: Kamera für zwei Flugzeuge, das Lama in der zweiten Druckfarbe, Namen über den Maschinen und die Karte auf der Dogfight-Seite. */
(function (root) {
  'use strict';
  const KK = root.KK, { Renderer, clamp, mixInk: mix, hero } = KK;
  const blue = P => P.N ? '#6fa9b0' : '#2b6470';
  const CLOSE_UP = 1.5;                                            // allein fliegt das Bild mit dem Dromedar mit und zoomt höchstens so weit heraus

  class DuelView extends Renderer {
    constructor(cv) { super(cv); this.z = 1; this.names = ['', '']; }
    load(w) { this.z = 1; super.load(w); }

    follow(k) {
      const w = this.w, [p, q] = w.pilots, { W, H } = this.full, fit = Math.min((w.width - 8) / W, w.two ? 9 : CLOSE_UP);
      let z = 1, cx = p.x + (Math.cos(p.a) >= 0 ? 1 : -1) * W * 0.16, top = p.y, low = p.y;
      const need = Math.max((Math.abs(q.x - p.x) + 190) / W, (Math.abs(q.y - p.y) + 130) / H);
      if (w.two || (!q.dead && need <= fit)) { z = clamp(need, 1, Math.max(1, fit)); cx = (p.x + q.x) / 2; top = Math.min(p.y, q.y); low = Math.max(p.y, q.y); }
      else if (!q.dead) { z = Math.max(1, fit); cx = p.x + Math.sign(q.x - p.x) * W * z * 0.2; }
      this.z += (Math.min(z, (w.width - 8) / W) - this.z) * (k === 1 ? 1 : k * 0.55);
      this.W = W * this.z; this.H = H * this.z; this.k = this.full.k / this.z;
      const c = this.wide, right = Math.max(0, w.width - this.W), floor = KK.WORLD_H + 10 - this.H;
      const ty = clamp(clamp(w.ground(cx) + 34 - this.H, low - this.H * 0.88, top - this.H * 0.17), Math.min(-10, floor), Math.max(-10, floor));
      c.x = clamp(c.x + (clamp(cx - this.W / 2, 0, right) - c.x) * k, 0, right); c.y += (ty - c.y) * Math.min(1, k * 2.5);
      this.cam.x = c.x; this.cam.y = c.y;
    }
    tick(dt) {
      super.tick(dt);
      const q = this.w.pilots[1];
      if (!q.dead && (q.falling || (q.hull < 45 && Math.random() < 0.2))) this.fx.push({ k: 'smoke', x: q.x, y: q.y, vx: 0, vy: -16, g: 0, t: 0, life: 1.1, s: q.falling ? 5 : 3 });
    }

    // Das Lama fliegt denselben Doppeldecker, nur mit blauem Rumpf
    sprite(name, w, mode, s) {
      if (name !== 'rival') return super.sprite(name, w, mode, s);
      const P = this.P, b = blue(P);
      this.P = { ...P, ac: b, ramp: [P.ramp[0], P.ramp[1], mix(b, P.d, 0.15), mix(b, P.p, 0.42), P.ramp[4]], shade: { ...P.shade, 2: mix(b, P.d, 0.5), 3: mix(b, P.p, 0.12), a: mix(b, P.d, 0.45) } };
      const o = super.sprite('plane', 2); this.P = P; return o;    // Beinstellung 2 gibt es nicht, sie hält die beiden Fassungen im Vorrat auseinander
    }
    warm() { super.warm(); this.sprite('rival'); }

    planes(t) {
      this.w.pilots.forEach((p, i) => {                            // wer gerade neu gestartet ist, flackert und kann nicht getroffen werden
        this.x.globalAlpha = p.safe > 0 && (this.calm.matches || Math.sin(t * 22) > 0.2) ? 0.45 : 1;
        this.plane(p, i ? 'rival' : 'plane', t);
      });
      this.x.globalAlpha = 1;
    }
    shot(s) { if (s.by) this.line(s.x, s.y, Math.atan2(s.vy, s.vx), 6, blue(this.P), 1.5); else super.shot(s); }

    draw() {
      super.draw();
      const g = this.x, { w, P, W, H, z, cam } = this, cols = [P.N ? mix(P.ac, P.p, 0.35) : P.ac, blue(P)], [p, q] = w.pilots;
      g.setTransform(this.k, 0, 0, this.k, 0, 0); g.font = `400 ${15 * z}px "League Gothic", Impact, sans-serif`; g.textAlign = 'center';
      w.pilots.forEach((o, i) => { if (!o.dead) { g.fillStyle = cols[i]; g.fillText(this.names[i], o.x - cam.x, Math.max(16 * z, o.y - cam.y - 19 - 3 * z)); } });
      if (p.dead || q.dead || (q.x > cam.x && q.x < cam.x + W)) return;
      const d = q.x > p.x ? 1 : -1, x = (d > 0 ? W - 16 * z : 16 * z) + d * Math.sin(w.t * 6) * 2, y = clamp(q.y - cam.y, Math.min(H / 2, 75 * z), H - 30 * z);   // Pfeil zum Gegner außerhalb des Bildes
      g.fillStyle = cols[1]; g.beginPath(); g.moveTo(x + d * 10 * z, y); g.lineTo(x - d * 6 * z, y - 11 * z); g.lineTo(x - d * 2 * z, y); g.lineTo(x - d * 6 * z, y + 11 * z); g.fill();
    }
    map(cv) {
      super.map(cv);
      const g = cv.getContext('2d'), q = this.w.pilots[1], u = Math.min(2, root.devicePixelRatio || 1);
      if (!q.dead) { g.fillStyle = mix(blue(this.P), this.P.p, 0.35); g.fillRect(q.x * cv.width / this.w.width - 3 * u, q.y / KK.WORLD_H * (cv.height - 3 * u) - 1.5 * u, 6 * u, 3 * u); }
    }
  }

  // Dromedar gegen Lama, über die Breite von cv. t = null: Standbild
  function poster(cv, t = null) {
    const k = Math.min(2, root.devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    if (cv.width !== Math.round(W * k) || cv.height !== Math.round(H * k)) { cv.width = Math.round(W * k); cv.height = Math.round(H * k); }
    const g = cv.getContext('2d'), P = hero.P, s = Math.min(H / 800, W * 0.46 / 830), y = H * 0.62;
    g.setTransform(k, 0, 0, k, 0, 0); g.fillStyle = P.sky[0]; g.fillRect(0, 0, W, H);
    [1.25, 0.9, 0.6].forEach((r, i) => hero.disc(g, P.sky[i + 1], W / 2, y, H * r)); hero.disc(g, P.ac, W / 2, y, H * 0.25);
    [['dromedar', W * 0.02, 1], ['lama', W * 0.98, -1]].forEach(([who, x, dir], i) => {
      g.save(); g.translate(x, H / 2 - 270 * s + (t === null ? 0 : Math.sin(t * 1.7 + i * 1.3) * 3)); g.scale(dir * s, s); hero.plane(g, t === null ? null : t + i * 1.3, 0, false, who); g.restore();
    });
  }
  // Rundes Bild für die Karte: Dromedar und Lama Nase an Nase, durch einen Blitz getrennt. r: Radius, links oben bei 0, 0
  function badge(g, r, t = null) {
    const P = hero.P, B = blue(P), R = r * 0.94, bolt = [[0.16, -1.1], [-0.1, -0.3], [0.12, -0.22], [-0.16, 1.1]].map(([x, y]) => [x * r, y * r]), s = r / 330;
    g.save(); g.translate(r, r);
    [['dromedar', P.ac, -1], ['lama', B, 1]].forEach(([who, c, d]) => {
      g.save(); g.beginPath(); g.arc(0, 0, R, 0, 7); g.clip(); g.beginPath(); for (const p of bolt) g.lineTo(...p); g.lineTo(d * r * 2, r * 1.1); g.lineTo(d * r * 2, -r * 1.1); g.clip();
      g.fillStyle = mix(c, P.l, 0.28); g.fillRect(-r, -r, r * 2, r * 2); hero.disc(g, mix(c, P.p, 0.6), d * r * 0.5, -r * 0.1, r * 0.62);
      g.translate(d * r * 1.98, -r * 0.36 + (t === null ? 0 : Math.sin(t * 2 + d) * r * 0.016)); g.scale(-d * s, s); hero.plane(g, t, 0, false, who); g.restore();
    });
    g.save(); g.beginPath(); g.arc(0, 0, R, 0, 7); g.clip(); g.strokeStyle = '#fff6e0'; g.lineWidth = r * 0.055; g.beginPath(); for (const p of bolt) g.lineTo(...p); g.stroke(); g.restore();
    [[P.ac, 0.5], [B, -0.5]].forEach(([c, a]) => { g.strokeStyle = c; g.lineWidth = r * 0.075; g.beginPath(); g.arc(0, 0, R, a * Math.PI, (a + 1) * Math.PI); g.stroke(); });
    g.restore();
  }
  Object.assign(KK, { DuelView, duelPoster: poster, duelBadge: badge, duelBlue: blue });
})(window);
