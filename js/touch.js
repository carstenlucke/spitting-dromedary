/* Daumenstick für Touch-Geräte: entsteht, wo der Daumen aufsetzt, und übersetzt den Ausschlag in Flugaktionen, ohne DOM. */
(function (root) {
  'use strict';
  const KK = root.KK = root.KK || {};
  const R = 52;                                                    // Weg des Daumens bis zum vollen Ausschlag in Pixeln
  const ON = 0.34, OFF = 0.24;                                     // Ausschlag zum Auslösen und zum Halten, damit nichts flattert
  const SIDE = 0.5, SIDE_OFF = 0.4;                                // so groß muss die schwächere Achse gegen die stärkere sein, sonst bremst ein schief gezogener Looping

  class Stick {
    // x, y: Mitte, dx, dy: Ausschlag des Knaufs, beides in Pixeln; held: gedrückte Richtungen wie bei Tastatur und Controller
    constructor() { this.r = R; this.held = {}; this.end(); }
    get active() { return this.id !== null; }
    // Es zählt nur der erste Finger; gibt zurück, ob er den Stick bekommen hat
    start(id, x, y) { if (this.active) return false; Object.assign(this, { id, x, y }); return true; }
    move(id, x, y) {
      if (!this.active || id !== this.id) return;
      let dx = x - this.x, dy = y - this.y; const d = Math.hypot(dx, dy);
      // Die Mitte zieht mit, wenn der Daumen weiter rutscht. So wirkt eine Umkehr sofort
      if (d > R) { const k = R / d; dx *= k; dy *= k; this.x = x - dx; this.y = y - dy; }
      this.dx = dx; this.dy = dy;
      const h = this.held, on = (a, v, side) => { v /= R; h[a] = v > (h[a] ? OFF : ON) && v > Math.abs(side) / R * (h[a] ? SIDE_OFF : SIDE); };
      on('up', -dy, dx); on('down', dy, dx); on('left', -dx, dy); on('right', dx, dy);
    }
    // Ohne id auf jeden Fall loslassen, zum Beispiel für die Pause
    end(id = this.id) { if (id !== this.id) return; this.id = null; this.x = this.y = this.dx = this.dy = 0; for (const a of ['up', 'down', 'left', 'right']) this.held[a] = false; }
  }
  Object.assign(KK, { Stick });
})(typeof window === 'undefined' ? globalThis : window);
