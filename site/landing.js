/* Landingpage: Plakat bewegen, Flugkarte bedienen, in jedem Levelstreifen den Autopiloten fliegen lassen. */
(function () {
  'use strict';
  const KK = window.KK, { LEVELS, THEMES, World, Renderer, Chart, palette, paint, shape, botInput, mixInk: mix } = KK, { scene, layout, plane, P, CREAM, disc, line, poly } = KK.poster;
  const $ = id => document.getElementById(id), all = q => [...document.querySelectorAll(q)], root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)'), calm = { paused: false, get matches() { return this.paused || reduce.matches; } };   // ruhig: vom System gewünscht oder auf der Seite angehalten
  const dpr = () => Math.min(2, devicePixelRatio || 1), DT = 1 / 60;
  // Canvas auf seine Anzeigegröße bringen; liefert Zeichenfläche und Maße in CSS-Pixeln
  function fit(cv, w = cv.clientWidth, h = cv.clientHeight) { const k = dpr(), W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k)); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.setTransform(k, 0, 0, k, 0, 0); return [g, w, h]; }
  const put = (g, name, x, y, s, { Q = P, w = 0, a = 0, f = 1, flat } = {}) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s * f, s); paint(g, shape(name, w), Q, flat); g.restore(); };
  const inView = new Set(), seen = new IntersectionObserver(list => { for (const e of list) inView[e.isIntersecting ? 'add' : 'delete'](e.target); });

  { const c = document.createElement('canvas'); c.width = c.height = 180; const g = c.getContext('2d'), d = g.createImageData(180, 180);   // Papierkorn
    for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.random() < 0.5 ? 0 : 255; d.data[i + 3] = Math.random() * 20; }
    g.putImageData(d, 0, 0); root.style.setProperty('--grain', `url(${c.toDataURL()})`); }

  /* ---------- Plakat ---------- */
  const hero = $('hero'), tow = $('tow'), BOX = [-110, -70, 1370, 760];      // Ausschnitt des Flugzeugs samt Seil und Leuchtspur
  let L;
  function poster() {
    const [g, w, h] = fit($('sky')); L = scene(g, w, h);
    const { s, x, y, tilt } = L.plane, cv = $('plane'), y0 = y + 70 * s, c = Math.cos(tilt), n = Math.sin(tilt), at = (a, b) => [x + (a * c - b * n) * s, y0 + (a * n + b * c) * s];
    cv.style.width = BOX[2] * s + 'px'; cv.style.height = BOX[3] * s + 'px'; const [px, py] = at(BOX[0], BOX[1]); L.pos = [px, py, tilt];
    const H = Math.max(46, 112 * s), [bx, by] = at(-100, 392), left = bx - H * 4.1; L.towed = !L.tall && left >= 8;      // ohne Platz hinter dem Flugzeug steht das Banner mittig unter dem Titel
    hero.classList.toggle('tall', L.tall); hero.classList.toggle('loose', !L.towed);
    tow.style.cssText = L.towed ? `--h:${H}px;left:${left}px;top:${by - H / 2}px;bottom:auto;translate:none;transform-origin:100% 50%;rotate:${tilt}rad`
      : `--h:${Math.min(h < 400 ? (w - 110) / 4.1 : 76, Math.max(60, h * 0.08))}px`;                                       // in flachen Fenstern bleibt links Platz für den Pausenknopf
    flyHero(calm.matches ? null : 0);
  }
  function flyHero(t) {
    const s = L.plane.s, [g] = fit($('plane'), BOX[2] * s, BOX[3] * s), bob = t === null ? 0 : Math.sin(t * 1.7) * 7 * s; g.scale(s, s); g.translate(-BOX[0], -BOX[1]);
    if (L.towed) { const e = Math.max(46, 112 * s) / s * 0.43; line(g, P.d, 3.5, [-101, 392 - e], [72, 392], [-101, 392 + e]); }
    plane(g, t); $('plane').style.transform = `translate(${L.pos[0]}px,${L.pos[1] + bob}px) rotate(${L.pos[2]}rad)`; tow.style.marginTop = L.towed ? bob + 'px' : '';
  }
  // Wehendes Tuch hinter jedem Knopf
  function wave(a, t) {
    const [g, w, h] = fit(a.firstElementChild), top = h * 0.07, bot = h * 0.93, off = x => Math.sin(x / (h * 0.78) + t * 3) * h * 0.05 * (1 - x / w), up = [], low = [];
    for (let i = 0; i <= 48; i++) { const x = w * i / 48; up.push([x, top + off(x)]); low.unshift([x, bot + off(x)]); }
    poly(g, P.ac, [...up, ...low, [h * 0.24, h / 2 + off(h * 0.24)]]); g.fillStyle = mix(P.ac, P.d, 0.4); g.fillRect(w - h * 0.08, top, h * 0.08, bot - top);
  }

  /* ---------- Flugkarte ---------- */
  const map = $('karte'), chart = new Chart({ title: map, chart: $('chart'), art: $('art'), plane: $('mini'), levels: $('stations'), name: $('pickName'), brief: $('pickBrief'), best: $('pickBest'), go: $('go'), flag: $('flag') },
    i => { $(`level-${i + 1}`).scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth' }); });
  chart.calm = calm;
  function mapSize(draw = () => chart.resize()) {                  // im Hochformat bestimmt die Karte ihre Höhe selbst; gemessen wird immer ohne .tall, damit die vorige Fenstergröße nicht mitentscheidet
    const narrow = map.clientWidth < 760; map.classList.remove('tall'); map.style.height = narrow ? '700px' : ''; map.style.aspectRatio = narrow ? 'auto' : '';
    draw(); map.classList.toggle('tall', chart.tall); map.style.height = narrow ? 'auto' : '';
  }
  mapSize(() => chart.show({ open: LEVELS.length, best: {}, medals: {} }, 0));

  /* ---------- Levelstreifen ---------- */
  class Demo {
    constructor(cv) { this.cv = cv; this.i = +cv.dataset.level; this.seed = +cv.dataset.seed; this.from = +cv.dataset.from; this.out = cv.closest('.stage').querySelector('.right b'); }
    open() { if (this.R) return; this.R = new Renderer(this.cv); this.R.resize(); this.begin(); this.R.draw(); }
    close() { this.R = this.w = null; this.cv.width = this.cv.height = 1; }       // Speicher freigeben, wenn der Streifen weit weg ist
    begin() {
      const w = this.w = new World(LEVELS[this.i], { easy: true, seed: this.seed }); this.st = {}; this.acc = 0; this.rest = 2.5;
      const lead = this.from * 60; let n = 0;
      for (; n < lead - 90; n++) { w.step(DT, botInput(w, this.st)); w.events.length = 0; }
      this.R.load(w); for (; n < lead; n++) this.step();
      this.score();
    }
    step() { const w = this.w; w.step(DT, botInput(w, this.st)); this.R.events(w.events); w.events.length = 0; this.R.tick(DT); }
    score() { const s = this.w.score.toLocaleString('de-DE'); if (s !== this.last) this.out.textContent = this.last = s; }
    run(dt) {
      this.acc += dt;
      while (this.acc >= DT) { this.acc -= DT; const over = this.w.phase === 'won' || this.w.phase === 'lost'; if (over && (this.rest -= DT) <= 0) { this.begin(); break; } if (over) { this.w.t += DT; this.R.tick(DT); } else this.step(); }
      this.R.draw(); this.score();
    }
  }
  const demos = new Map(all('[data-level]').filter(n => n.tagName === 'CANVAS').map(cv => [cv, new Demo(cv)]));
  const near = new IntersectionObserver(list => { for (const e of list) { const d = demos.get(e.target); if (e.isIntersecting) d.open(); else if (d.R) d.close(); } }, { rootMargin: '70% 0px' });

  /* ---------- Stehende Bilder ---------- */
  const extent = name => { const b = [1e9, 1e9, -1e9, -1e9]; for (const z of shape(name, 0)) for (const [x, y] of z.pts) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); } return b; };
  const AIRBORNE = ['ptero', 'icarus', 'dragon', 'airship', 'crow', 'mono', 'heli', 'jet', 'drone', 'ringer', 'cube', 'balloon', 'kite'];
  function figure(cv) {
    const [g, w, h] = fit(cv), name = cv.dataset.fig, Q = palette(THEMES[cv.dataset.era]), b = extent(name), air = AIRBORNE.includes(name), s = Math.min(w * 0.84 / (b[2] - b[0]), h * (air ? 0.72 : 0.76) / (b[3] - b[1]), 2.4);
    g.fillStyle = Q.sky[2]; g.fillRect(0, 0, w, h); disc(g, Q.sky[3], w * 0.68, h * 0.4, h * 0.62); disc(g, Q.sky[4], w * 0.68, h * 0.4, h * 0.38);
    if (!air) { g.fillStyle = Q.edge; g.fillRect(0, h * 0.88, w, h); g.fillStyle = Q.ground; g.fillRect(0, h * 0.93, w, h); }
    put(g, name, w / 2 - (b[0] + b[2]) / 2 * s, air ? h / 2 - (b[1] + b[3]) / 2 * s : h * 0.88 + 1, s, { Q });
  }
  function ground(g, w, h, y, amp = 0) {
    for (const [c, o, k] of [[P.edge, 0, 0], [P.ground, 7, 2], [P.d, 24, 4]]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w + 4; x += 4) g.lineTo(x, y + o + Math.sin(x / w * TAU) * (amp + k)); g.lineTo(w + 4, h); g.fill(); }
  }
  const TAU = Math.PI * 2;
  function star(g, x, y, r) { for (const [q, c] of [[1.15, P.d], [0.92, P.ac], [0.5, P.glow]]) poly(g, c, Array.from({ length: 18 }, (_, i) => { const a = i / 18 * TAU + 0.2, R = r * q * (i % 2 ? 0.66 : 1); return [x + Math.cos(a) * R, y + Math.sin(a) * R]; })); }
  function lesson(cv) {                                            // vier Bilder, durch die eine einzige Flugspur läuft
    const [g, w, h] = fit(cv), n = +cv.dataset.lesson, y = h - 36, fly = h * 0.46, s = Math.min(w / 175, h / 145), path = [], ship = (x, Y, a = 0, f = 1) => { g.save(); g.translate(x, Y); g.rotate(a); g.scale(s, s * f); paint(g, shape('plane', 0), P); line(g, P.d, 1, [14.5, -8], [14.5, 8]); g.restore(); };
    const trail = pts => { g.setLineDash([9, 8]); line(g, P.ac, 3, ...pts); g.setLineDash([]); }, ease = k => k * k * (3 - 2 * k);
    ground(g, w, h, y); const strip = (a, b) => { g.fillStyle = P.p; g.fillRect(a, y - 1, b - a, 6); g.fillStyle = P.d; for (let x = a + 12; x < b - 16; x += 38) g.fillRect(x, y + 1.4, 18, 1.8); }, low = y - 11 * s;
    if (n === 0) {
      strip(0, w * 0.62); for (let x = w * 0.16; x <= w + 4; x += 4) path.push([x, low + (fly - low) * ease(Math.max(0, (x - w * 0.42) / (w * 0.58)))]); trail(path); ship(w * 0.16, low); ship(w * 0.73, low + (fly - low) * ease(0.534), -0.5);
    } else if (n === 1) {
      const r = h * 0.155, cx = w * 0.52, cy = fly - r; trail([[0, fly], [cx, fly]]); trail(Array.from({ length: 61 }, (_, i) => [cx + Math.sin(i / 60 * TAU) * r, cy + Math.cos(i / 60 * TAU) * r])); trail([[cx, fly], [w, fly]]);
      ship(w * 0.16, fly); ship(cx + r, cy, -Math.PI / 2); ship(cx - r * 0.35, cy - r * 0.94, -Math.PI + 0.36);
    } else if (n === 2) {
      trail([[0, fly], [w, fly]]); const x0 = w * 0.3, tx = w * 0.62; g.setLineDash([3, 6]); line(g, P.d, 2, ...Array.from({ length: 20 }, (_, i) => [x0 + (tx - x0) * i / 19, fly + 8 + (y - 26 * s * 0.8 - fly) * (i / 19) ** 2])); g.setLineDash([]);
      put(g, 'hangar', tx, y + 1, s * 0.95); star(g, tx, y - 24 * s, 17 * s); put(g, 'bomb', x0 + (tx - x0) * 0.62, fly + 8 + (y - 26 * s * 0.8 - fly) * 0.384, s, { a: -0.6 }); ship(x0, fly);
      for (const k of [0.2, 0.28, 0.36]) line(g, P.ac, 3, [x0 + w * k, fly], [x0 + w * k + 9, fly]); put(g, 'crow', w * 0.86, fly - 1, s);
    } else {
      strip(w * 0.3, w); for (let x = 0; x <= w * 0.62; x += 4) path.push([x, fly + (low - fly) * ease(Math.min(1, x / (w * 0.56)))]); put(g, 'home', w * 0.8, y + 1, s * 1.05); trail(path); ship(w * 0.23, fly + (low - fly) * ease(0.41), 0.42); ship(w * 0.55, low);
    }
  }
  function field(cv) {                                             // Abendlicht über der eigenen Bahn
    const [g, w, h] = fit(cv), y = h - 74, u = Math.min(w / 620, h / 330), sx = w * (w > 700 ? 0.7 : 0.62), sy = h * (w > 700 ? 0.5 : 0.62), k = Math.max(w, h * 1.6) / 400;
    g.fillStyle = P.sky[0]; g.fillRect(0, 0, w, h); [250, 185, 125, 72].forEach((r, i) => disc(g, P.sky[i + 1], sx, sy, r * k)); disc(g, P.ac, sx, sy, h * 0.21);
    for (const [c, a, len, f, o] of [[P.farHill, 46, 210, 1, 24], [P.mid, 34, 130, 3, 6]]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w + 6; x += 6) g.lineTo(x, y - o - a * u * (0.5 + 0.32 * Math.sin(x / (len * u) + f) + 0.18 * Math.sin(x / (len * u) * 2.6 + f))); g.lineTo(w + 6, h); g.fill(); }
    ground(g, w, h, y); g.fillStyle = P.p; g.fillRect(0, y - 1, w, 7); g.fillStyle = P.d; for (let x = 16; x < w; x += 58) g.fillRect(x, y + 1.6, 28, 2.4);
    put(g, 'home', w > 700 ? w * 0.86 : w * 0.74, y + 1, 2 * u); put(g, 'plane', w > 700 ? w * 0.64 : w * 0.26, y - 11 * 1.9 * u, 1.9 * u); const px = (w > 700 ? w * 0.64 : w * 0.26) + 14.5 * 1.9 * u; line(g, P.d, 2 * u, [px, y - 38 * u], [px, y - 6 * u]);
    put(g, 'dromedar', w > 700 ? w * 0.5 : w * 0.48, y + 1, 1.8 * u, { f: -1 });
  }

  const HERD = [['moonsheep', 0], ['cow', 46], ['dromedar', 96], ['elefree', 162], ['sheep', 212], ['sauro', 290]], TRAIN = 372;
  function herd(t) {                                               // laufen nach links aus dem Bild und rechts wieder hinein
    const [g, w, h] = fit($('herd')), y = h - 34, s = Math.min((h - 44) / 68, Math.max(1.25, w / TRAIN * 0.98)), span = Math.max(w + 80 * s, TRAIN * s);
    ground(g, w, h, y); for (const [name, x] of HERD) { const v = t * 9 * s, X = (((x + 34) * s - v) % span + span + 70 * s) % span - 70 * s; put(g, name, X, y + 2, s, { w: calm.matches ? 0 : [0, 1, 0, -1][Math.floor(t * (name === 'sauro' || name === 'elefree' ? 2 : 4) + x) & 3] }); }
  }

  function origin() {                                              // Flugzeug mit beschrifteten Namensteilen
    const [g, w] = fit($('origin')), s = w / 1180; g.scale(s, s); g.translate(20, 70);
    disc(g, '#c4cfc6', 500, 300, 330); plane(g, null, 1130);
    g.fillStyle = P.d; g.font = '104px "League Gothic", Impact, sans-serif'; g.textBaseline = 'alphabetic'; g.fillText('Dromedary', 0, 44); g.fillText('Spitting', 866, 470);
    line(g, P.d, 5, [322, 12], [414, 48]); line(g, P.d, 5, [930, 372], [886, 304]);
  }

  /* ---------- Eigene Bestwerte: gleicher Speicher wie im Spiel ---------- */
  const SAVE = 'spitting-dromedary';
  function own() {
    let best = {}; try { best = (JSON.parse(localStorage.getItem(SAVE)) || {}).best || {}; } catch (e) { /* ohne Speicher bleibt die Spalte offen */ }
    for (const td of all('[data-own]')) { const v = +best[td.dataset.own] || 0; td.textContent = v ? v.toLocaleString('de-DE') : ''; td.classList.toggle('beat', v > +td.previousElementSibling.textContent.replace(/\D/g, '')); }
  }
  addEventListener('pageshow', own); addEventListener('storage', e => { if (e.key === SAVE || e.key === null) own(); }); own();   // storage: das Spiel speichert in einem anderen Tab
  KK.stamp($('stamp'));

  /* ---------- Ablauf ---------- */
  const quick = $('quick'), pause = $('pause'), pick = $('pick'), banners = all('.banner');
  function stills() { poster(); for (const b of banners) wave(b, 0); all('[data-fig]').forEach(figure); all('[data-lesson]').forEach(lesson); field($('field')); herd(0); origin(); }
  document.fonts.load('104px "League Gothic"').then(origin);
  let wide = 0, high = 0;
  new ResizeObserver(() => {
    if (innerWidth === wide && hero.clientHeight === high) return;
    wide = innerWidth; high = hero.clientHeight; stills(); mapSize(); for (const d of demos.values()) if (d.R) { d.R.resize(); d.R.draw(); } corner();
  }).observe(hero);
  for (const n of [hero, map, $('herd'), document.querySelector('.home'), ...demos.keys()]) seen.observe(n);
  for (const cv of demos.keys()) near.observe(cv);
  // Kleiner Spielen-Knopf in der Ecke: nur, wenn gerade kein Banner lesbar im Bild ist und er auf kleinen Schirmen keine Station der Karte verdeckt
  const shows = (n, part = 0) => { const r = n.getBoundingClientRect(), k = r.height * part; return r.bottom - k > 0 && r.top + k < innerHeight; };      // part: Anteil der Höhe, der im Fenster liegen muss
  const corner = () => {
    quick.hidden = banners.some(b => shows(b, 0.85)) || (innerWidth < 1000 && shows(map));
    const r = pick.getBoundingClientRect(), under = map.classList.contains('tall') && r.top < innerHeight && r.bottom > innerHeight - 58; pause.style.translate = under ? `0 ${r.top - innerHeight}px` : '';   // über die klebende Leiste der Karte heben
  };
  addEventListener('scroll', corner, { passive: true }); new ResizeObserver(corner).observe(pick);

  /* ---------- Bewegung anhalten ---------- */
  function label() { const s = calm.paused ? 'Bewegung fortsetzen' : 'Bewegung anhalten'; pause.setAttribute('aria-label', s); pause.title = s; pause.classList.toggle('paused', calm.paused); pause.hidden = reduce.matches; }
  pause.addEventListener('click', () => { calm.paused = !calm.paused; if (calm.paused) { chart.pos = chart.sel; chart.fly(); } label(); });
  reduce.addEventListener('change', label); label();

  let last = 0, t = 0;
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now; if (!calm.matches) t += dt;
    if (inView.has(map)) chart.tick(dt);
    if (calm.matches) return;
    if (inView.has(hero)) { flyHero(t); wave(banners[0], t); }
    if (inView.has(banners[1].closest('.home'))) wave(banners[1], t);
    if (inView.has($('herd'))) herd(t);
    for (const [cv, d] of demos) if (d.R && inView.has(cv)) d.run(dt);
  }
  requestAnimationFrame(frame);
})();
