/* Papierkarten der Stadionreise: echte Küsten, Grenzen und Flüsse, darauf die Stadien im Schrägbild. Was eine Etappe zeigt, steht als map in ihrer Datei:
   geo: Ausschnitt aus Natural Earth 1:50 Mio. (gemeinfrei), vereinfacht; je Ring und Fluss Länge und Breite im Wechsel
   mid, par: Länge und Breite der Kartenmitte und die beiden Breiten, an denen die Karte unverzerrt ist. focus: hell gedruckte Länder
   from: Länge und Breite des Orts, an dem die Route beginnt; home in wide oder tall geht vor. deco(c, g): zeichnet Eigenes auf das Land, c.pin([Länge, Breite]) gibt den Bildpunkt
   wide, tall: Quer- und Hochformat bezogen auf 1440 × 900 und auf 390 Breite: mid Ort der Kartenmitte, km Bildpunkte je Kilometer, r Radius der Stadien,
     shift Versatz eines Stadions neben seine Stadt, home Beginn der Route (sonst der rechte Rand), H Mindesthöhe im Hochformat */
(function (root) {
  'use strict';
  const KK = root.KK, { TOUR, STADIA, drawStadium, mixInk: mix, chartKit: { P, trace, disc, rose, track, clearLabels } } = KK, RAD = Math.PI / 180;
  const pairs = a => { const o = []; for (let i = 0; i < a.length; i += 2) o.push([a[i], a[i + 1]]); return o; };
  const SEA = mix(P.p, P.l, 0.3), WASH = mix(P.p, P.l, 0.62), FAINT = mix(P.p, SEA, 0.5);
  // Flächentreue Kegelprojektion, Ergebnis in Kilometern um mid
  function cone(mid, [a, b]) {
    const n = (Math.sin(a * RAD) + Math.sin(b * RAD)) / 2, c = Math.cos(a * RAD) ** 2 + 2 * n * Math.sin(a * RAD), rad = f => Math.sqrt(c - 2 * n * Math.sin(f * RAD)) / n;
    return ([l, f]) => { const r = rad(f), t = n * (l - mid[0]) * RAD; return [r * Math.sin(t) * 6371, (r * Math.cos(t) - rad(mid[1])) * 6371]; };
  }

  const maps = new Map();
  // Karte einer Etappe, aufgebaut wie ERAS in chart.js
  function tourMap(stage) {
    if (maps.has(stage)) return maps.get(stage);
    const M = stage.map, km = cone(M.mid, M.par), LAND = Object.entries(M.geo.land).map(([id, rings]) => ({ id, rings: rings.map(pairs) })), RIVERS = M.geo.rivers.map(pairs), ids = stage.own.map(l => l.stadion.id);
    const map = {
      levels: stage.own, first: stage.first,
      layout(c) {
        const { W, V } = c, A = c.tall ? M.tall : M.wide, low = !c.tall && V < 480, u = c.u = c.tall ? Math.min(1.7, W / 390) : Math.min(W / 1440, V / 900);
        c.H = c.tall ? Math.max(V - 155, A.H * u) : V; c.r = A.r * u * (low ? 0.92 : 1); c.big = c.r * 1.12;
        const mid = c.tall ? [W / 2, A.mid[1] * u] : [A.mid[0] / 1440 * W, A.mid[1] / 900 * V]; c.pin = p => km(p).map((v, i) => v * A.km * u + mid[i]);
        c.towns = ids.map(id => c.pin(STADIA[id].at)); c.at = c.towns.map((p, i) => { const d = A.shift[ids[i]] || [0, 0]; return [p[0] + d[0] * u, p[1] + d[1] * u]; });
        c.home = A.home ? A.home.map(v => v * u) : M.from ? c.pin(M.from) : [W + 60 * u, c.at[0][1] - 120 * u];   // der Anflug kommt vom Kartenrand
      },
      box(c, i) { const R = c.radius(i); return [R * 2, R * 1.1, R * 0.88]; },
      hover: (c, x) => c.tall ? [c.big * 1.66 * Math.max(-1, Math.min(1, (c.W * 0.4 - x) / (c.W * 0.12))), -c.big * 0.5] : [-c.big * 1.6, -c.big * 0.5],   // schmal: auf der Seite mit mehr Platz
      paint(c, g) {
        const { W, H, u, at, towns, open } = c, land = LAND.map(f => ({ id: f.id, rings: f.rings.map(r => r.map(c.pin)) })), path = f => { g.beginPath(); for (const r of f.rings) { trace(g, r); g.closePath(); } }, coast = () => { g.beginPath(); for (const f of land) for (const r of f.rings) { trace(g, r); g.closePath(); } };
        const w = c.tall ? 0.7 : Math.max(0.5, u);
        g.fillStyle = SEA; g.fillRect(0, 0, W, H); g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = WASH;
        for (const [q, a] of [[34, 0.35], [22, 0.55], [11, 0.8]]) { g.globalAlpha = a; coast(); g.lineWidth = q * w; g.stroke(); } g.globalAlpha = 1;   // Küstensaum wie auf gedruckten Seekarten
        for (const f of land) { path(f); g.fillStyle = M.focus.includes(f.id) ? P.p : FAINT; g.fill(); }
        g.save(); coast(); g.clip(); g.strokeStyle = mix(P.p, P.l, 0.8); g.lineWidth = 3.4 * w; for (const r of RIVERS) { g.beginPath(); trace(g, r.map(c.pin)); g.stroke(); } g.restore();
        g.strokeStyle = P.m; g.lineWidth = 2.4 * w; coast(); g.stroke(); if (M.deco) M.deco(c, g);
        track(g, u, c.line.slice(TOUR.stages[0] === stage ? c.N : 0, open * c.N + 1), c.line.slice(open * c.N));
        at.forEach(([x, y], i) => { const [a, b] = towns[i]; if (Math.hypot(a - x, b - y) < c.r * 0.7) return; g.strokeStyle = P.d; g.lineWidth = 1.6 * w; g.beginPath(); g.moveTo(a, b); g.lineTo(x, y); g.stroke(); disc(g, a, b, 7 * w, P.p); disc(g, a, b, 5.4 * w, P.ac); });
        clearLabels(g, c.ui.chart);
        at.map((p, i) => i).sort((a, b) => at[a][1] - at[b][1]).forEach(i => { 
          const S = STADIA[ids[i]], [x, y] = at[i], s = c.radius(i) / 120; if (i < open) { drawStadium(g, S, x, y, s, P); return; }
          const R = c.r * 1.7, k = g.getTransform().a, cv = document.createElement('canvas'), q = cv.getContext('2d'); cv.width = cv.height = Math.ceil(R * 2 * k);   // gesperrt: als Ganzes blass gedruckt
          q.scale(k, k); drawStadium(q, S, R, R, s, P); g.globalAlpha = 0.45; g.drawImage(cv, x - R, y - R, R * 2, R * 2); g.globalAlpha = 1;
        });
        if (!c.tall) rose(g, 1376 / 1440 * W, 90 / 900 * H, u * 0.95);
      }
    };
    maps.set(stage, map); return map;
  }
  // Rundes Bild für die Karte der Zeitreise
  function badge(g, r) {
    const d = r * 2; g.clearRect(0, 0, d, d); g.save(); g.beginPath(); g.arc(r, r, r - 1, 0, 7); g.clip(); g.fillStyle = mix(P.l, P.p, 0.45); g.fillRect(0, 0, d, d);
    [1, 0.74].forEach((q, i) => disc(g, r, r * 0.86, r * q, mix(P.l, P.p, 0.65 + i * 0.35))); drawStadium(g, STADIA.koeln, r, r * 1.12, r / 158, P);
    g.restore(); g.lineWidth = Math.max(2.5, r * 0.05); g.strokeStyle = P.d; g.beginPath(); g.arc(r, r, r - g.lineWidth / 2, 0, 7); g.stroke();
  }
  Object.assign(KK, { tourMap, tourBadge: badge });
})(window);
