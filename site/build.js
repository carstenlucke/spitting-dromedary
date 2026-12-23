/* Baut die Seite für GitHub Pages nach _site/: Landingpage im Wurzelverzeichnis, das Spiel unter spielen/.
   Aufruf: node site/build.js [Adresse der Seite] */
'use strict';
const fs = require('node:fs'), path = require('node:path');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, '_site'), GAME = path.join(OUT, 'spielen');
const URL = (process.argv[2] || 'https://carstenlucke.github.io/spitting-dromedary/').replace(/\/*$/, '/');
globalThis.window = globalThis;                                    // render.js und sprites.js erwarten ein Fenster, zeichnen hier aber nichts
for (const f of ['levels', 'world', 'bot', 'sprites', 'render']) require(`../js/${f}.js`);
const { LEVELS, TYPES, World, THEMES, palette, mixInk, botInput, hasShape } = globalThis.KK;
const DT = 1 / 60;

// Text und Figuren je Level. Reihenfolge wie in js/levels.js; die erste Figur ist das Wahrzeichen und soll beim Vorfliegen im Bild sein.
// null: nur Wahrzeichen, ohne eigenes Bild (der Lampenkopf wird im Spiel getrennt gezeichnet).
const ERAS = [
  ['Unter dir läuft ein Tyrannosaurus mit, und der Vulkan wirft Brocken in die Flugbahn. Den Langhals solltest du in Ruhe lassen.', { trex: 'Tyrannosaurus', trike: 'Dreihorn', spitter: 'Giftspucker', ptero: 'Flugsaurier' }],
  ['Wenn du den Turm auf dem Elefanten triffst, läuft das Tier friedlich davon. Von den Wachtürmen springen Männer mit umgeschnallten Flügeln.', { elephant: 'Turmelefant', onager: 'Steinschleuder', wtower: 'Wachturm', icarus: 'Flügelmann' }],
  ['Aus der Burg kommt ein Lindwurm, solange sie steht. Zudem schleudern Triböcke Steine nach dir.', { castle: 'Burg', treb: 'Tribock', knight: 'Ritter', dragon: 'Lindwurm' }],
  ['Auf den Schienen pendeln Panzerloks. Schwer beschädigt kochen sie über und explodieren, dann solltest du nicht mehr in der Nähe sein.', { loco: 'Panzerlok', mill: 'Fabrik', balloon: 'Fesselballon', airship: 'Luftschiff' }],
  ['Hier fliegen auch die Gegner Doppeldecker, und zwar so gut wie du. Sie starten aus den Flugzeughallen.', { hangar: 'Flugzeughalle', rhomb: 'Rautenpanzer', kite: 'Drachenballon', crow: 'Doppeldecker' }],
  ['Dieser Einsatz findet nachts statt. Die Flak trifft vor allem, wenn du im Scheinwerfer hängst. Daher lohnt es sich, zuerst die Lampen auszuschießen.', { search: null, panzer: 'Panzer', radar: 'Funkmessgerät', half: 'Halbkettenwagen', mono: 'Eindecker' }],
  ['Die Radarkuppel lenkt die Raketen und ruft Flieger, bis du sie zerstört hast. Sie steht hinter zwei Gipfeln.', { radome: 'Radarkuppel', sam: 'Raketenwerfer', heli: 'Hubschrauber', jet: 'Düsenjäger' }],
  ['Drei Rechenzentren steuern 26 Drohnen. Sobald das letzte zerstört ist, stürzen alle Drohnen ab.', { data: 'Rechenzentrum', quad: 'Laufroboter', hauler: 'Lastwagen', drone: 'Drohne' }],
  ['In der Nähe eines Schirmturms ist alles unverwundbar. Daher musst du zuerst den Turm bombardieren.', { crab: 'Stelzenpanzer', shield: 'Schirmturm', spire: 'Landeturm', ringer: 'Ringjäger' }],
  ['Am Ende wartet der Chronosaurier. Er hat einen glühenden Kern im Rücken, und Bomben darauf richten am meisten Schaden an.', { chrono: 'Chronosaurier', gate: 'Stundentor', monolith: 'Monolith', cube: 'Schwebewürfel' }]
];
if (ERAS.length !== LEVELS.length) throw new Error('Texte und Level passen nicht zusammen');
for (const [, figs] of ERAS) for (const f in figs) if (!hasShape(f)) throw new Error(`Figur ${f} gibt es nicht`);

// Lässt den Autopiloten ein Level ganz durchspielen; look(w) sieht jeden Schritt
function fly(i, seed, look) {
  const w = new World(LEVELS[i], { easy: true, seed }), st = {};
  for (let n = 0; n < 60 * 900 && w.phase !== 'won' && w.phase !== 'lost'; n++) { w.step(DT, botInput(w, st)); if (look) look(w); w.events.length = 0; }
  if (w.phase !== 'won') throw new Error(`Der Autopilot verliert Level ${i + 1}`);
  return w.score + w.lives * 500 + (w.animalsHit ? 0 : 500);       // wie im Spiel: Prämie für Maschinen und verschonte Tiere
}
// Wo das Vorfliegen einsteigt: der Moment, ab dem zehn Sekunden lang am meisten zu sehen ist
function highlight(i, seed) {
  const mark = Object.keys(ERAS[i][1])[0], per = [];
  fly(i, seed, w => {
    const p = w.p, near = o => Math.abs(o.x - p.x) < 230, s = Math.floor(w.t);
    per[s] = (per[s] || 0) + (p.dead || p.ground ? -8 : 0) + Math.min(5, w.ents.filter(near).length) * 0.5 + w.crows.filter(near).length * 2 + Math.min(6, w.shots.length) * 0.3 + w.bombs.length * 0.5
      + (w.ents.some(e => e.type === mark && near(e)) ? 6 : 0) + w.events.filter(e => e.t === 'boom').length * 25;
  });
  let best = 0, top = -1e9;
  for (let s = 5; s < per.length - 12; s++) { const v = per.slice(s, s + 10).reduce((a, b, k) => a + b * (k < 4 ? 1.6 : 1), 0); if (v > top) { top = v; best = s; } }
  return best;
}

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const eras = LEVELS.map((l, i) => {
  const P = palette(THEMES[l.scenery]), [text, figs] = ERAS[i];
  const ink = { d: P.d, l: mixInk(P.l, P.p, 0.3), p: P.p, ink: P.N ? P.p : P.d, sky: P.sky[2], plate: mixInk(P.d, P.m, P.N ? 0.7 : 0.35) };
  return `  <article class="era" id="level-${i + 1}" style="${Object.entries(ink).map(([k, v]) => `--${k}:${v}`).join(';')}">
    <div class="stage"><canvas data-level="${i}" data-seed="1" data-from="${highlight(i, 1)}" aria-hidden="true"></canvas>
      <div class="head"><h3>${esc(l.name)}</h3><p>Level ${i + 1}, ${esc(l.year)}</p></div><div class="head right" aria-hidden="true"><b>0</b><span>Punkte</span></div></div>
    <div class="plate"><p>${esc(text)}</p><ul>${Object.entries(figs).filter(([, n]) => n).map(([f, n]) => `<li><canvas data-fig="${f}" data-era="${l.scenery}" aria-hidden="true"></canvas>${esc(n)}</li>`).join('')}</ul></div>
  </article>`;
}).join('\n');
const board = LEVELS.map((l, i) => `      <tr><th scope="row">${esc(l.name)}</th><td>${fly(i, 1).toLocaleString('de-DE')}</td><td data-own="${i}"></td></tr>`).join('\n');

fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(GAME, { recursive: true });
for (const f of ['index.html', 'js', 'fonts']) fs.cpSync(path.join(ROOT, f), path.join(GAME, f), { recursive: true });
for (const f of ['landing.css', 'landing.js', 'poster.js', 'poster.jpg', 'favicon.svg']) fs.cpSync(path.join(__dirname, f), path.join(OUT, f));
const fill = { URL, ERAS: eras, BOARD: board };
const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8').replace(/\{\{(\w+)\}\}/g, (_, k) => { if (!(k in fill)) throw new Error(`Unbekannter Platzhalter ${k}`); return fill[k]; });
fs.writeFileSync(path.join(OUT, 'index.html'), html);
console.log(`Fertig: ${path.relative(process.cwd(), OUT) || OUT}`);
