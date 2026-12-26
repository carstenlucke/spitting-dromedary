/* Ablauf: Eingabe, Menüs, Anzeigen, Bildschleife. */
(function () {
  'use strict';
  const KK = window.KK, { World, ROLLS, LEVELS, Renderer, Chart, THEMES, palette, mixInk, MAX, audio, music, Credits, Gamepads, Stick, Swipe, vacate, seatPads, addScore, outcome, adoptProgress, cleanName, NAME_MAX, SCORE_SIZE, NOBODY, Duel, SKILLS, DuelView, duelPoster } = KK, LAST = LEVELS.length - 1;
  const $ = id => document.getElementById(id);
  const field = new Renderer($('view')), sky = new DuelView($('view'));   // Kampagne und Dogfight teilen sich die Leinwand
  let R = field;
  const keys = {}, gamepad = new Gamepads(), stick = new Stick(), swipes = new Map(), coarse = matchMedia('(pointer: coarse)'), film = new Credits($('film')), HINT = 5.5;
  const store = { get() { try { return JSON.parse(localStorage.getItem('spitting-dromedary') || '{}'); } catch (e) { return {}; } }, set(v) { try { localStorage.setItem('spitting-dromedary', JSON.stringify(v)); return true; } catch (e) { return false; /* ohne Speicher geht es auch */ } } };
  const save = Object.assign({ open: 1, best: {}, medals: {}, easy: true, mute: false, music: true, invert: false, roll: 'auto', name: '', scores: {} }, store.get());
  const DUEL = { two: false, skill: 'mittel', goal: 3, era: 4 }, duel = save.duel = Object.assign({}, DUEL, save.duel);   // zuletzt gewählter Dogfight
  if (!SKILLS[duel.skill]) duel.skill = DUEL.skill; if (![3, 5].includes(duel.goal)) duel.goal = DUEL.goal; if (!LEVELS[duel.era]) duel.era = DUEL.era;
  adoptProgress(save, store.get());                                // bringt falsch sortierte Listen früherer Versionen schon für die erste Anzeige in Ordnung
  // Vor jeder Änderung neu lesen, damit zwei offene Tabs sich nicht den Fortschritt überschreiben
  const renamed = new Set();                                       // geänderte Namen, die noch nicht gespeichert sind
  const change = fn => {
    adoptProgress(save, store.get(), renamed); fn(); if (store.set(save)) renamed.clear();
    if (mode === 'end' && !$('endBoard').hidden) ranking();         // das Zusammenführen kann die angezeigte Liste geändert haben
  };
  let world, mode = 'title', view = 'title', cur = 0, sel = save.open - 1, opener = null, acc = 0, last = 0, toastT = 0, fuelT = 0, tips = [], shown = {}, entry = null, result = null, shownBoard = 0, byPad = false, padWait = 0, padLabels = null, after = null, flick = false, hinted = false, posterT = 0, posterAt = -1;

  const KEYS = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'fire', KeyB: 'bomb', KeyX: 'bomb', ShiftLeft: 'bomb', ShiftRight: 'bomb', KeyC: 'roll', KeyR: 'roll', ' ': 'fire', w: 'up', s: 'down', a: 'left', d: 'right', b: 'bomb', x: 'bomb', Shift: 'bomb', c: 'roll', r: 'roll' };
  const keyOf = e => KEYS[e.code] || KEYS[e.key] || KEYS[(e.key || '').toLowerCase()];
  // Zu zweit im Dogfight: Pilot 1 links auf der Tastatur, Pilot 2 rechts. Jeder Platz hat eigene Tasten und einen eigenen Controller
  const PAIR = { KeyW: [0, 'up'], KeyS: [0, 'down'], KeyA: [0, 'left'], KeyD: [0, 'right'], Space: [0, 'fire'], KeyC: [0, 'roll'], KeyR: [0, 'roll'],
    ArrowUp: [1, 'up'], ArrowDown: [1, 'down'], ArrowLeft: [1, 'left'], ArrowRight: [1, 'right'], Enter: [1, 'fire'], NumpadEnter: [1, 'fire'], Numpad0: [1, 'fire'], ShiftRight: [1, 'roll'] };
  const seats = [{ keys }, { keys: {} }]; seats.forEach(vacate);
  const flying = () => mode === 'play' || mode === 'pause' || mode === 'end' ? world.pilots : null, pair = () => !!flying() && world.two;
  const press = e => pair() ? PAIR[e.code] : keyOf(e) && [0, keyOf(e)];
  const isKey = (e, c) => e.code === 'Key' + c || (!e.code && (e.key || '').toUpperCase() === c);
  // Fenster umschalten; die Karte bleibt hinter ihren eigenen Fenstern sichtbar, ist dann aber gesperrt
  function show(id) {
    const duo = id === 'pause' && pair(); view = id;            // zu zweit feuert der andere vielleicht noch, wenn einer die Pause öffnet
    gamepad.release(); for (const s of seats) s.pad.release(); padWait = id === 'end' || id === 'credits' || duo ? 0.7 : 0;   // wer noch feuert, soll nicht gleich weiterklicken
    for (const s of document.querySelectorAll('.sheet')) s.hidden = s.id !== id && !(s.id === 'title' && mode === 'title');
    $('title').inert = id !== 'title'; $('fullHint').hidden = true;
    const f = duo ? $('pauseTitle') : id && $(id).querySelector('[data-first]:not([disabled])'); if (f) f.focus({ preventScroll: true });
  }
  // Welche Fassung der Musik zum offenen Fenster gehört; im Flug keine. Am Ende heißt die Phase der Welt won oder lost.
  // Ohne Fokus ist Ruhe, auch wenn das Spiel neben einem anderen Fenster sichtbar bleibt.
  const tune = () => save.mute || !save.music || document.hidden || !document.hasFocus() ? null : view === 'title' ? 'map' : view === 'duel' ? 'settings' : view === 'end' ? world.phase : view;
  // Im Abspann bestimmt die Filmzeit Fassung, Zeitalter und Stelle der Musik
  const filmMusic = () => { const c = tune() && film.cue; c ? music.update(c.scene, c.era, { song: 'zeitreise', at: c.at, eras: c.eras }) : music.update(null); };
  const era = () => mode !== 'title' ? cur : view === 'scores' ? shownBoard : chart.sel;
  const trial = new URLSearchParams(location.search).get('musik');   // weitere Stücke zum Ausprobieren, siehe variants.js
  if (trial === 'zeitreise') music.song = trial;
  if (trial === 'flugwetter') { const s = document.createElement('script'); s.src = 'js/variants.js'; document.head.append(s); music.song = trial; }
  const set = (id, v) => { if (shown[id] !== v) { shown[id] = v; $(id).textContent = v; } };
  const bar = (id, k, low = Math.round(k * 100) < 26) => { const v = Math.round(k * 100), key = `${v} ${low}`; if (shown[id] !== key) { shown[id] = key; $(id).style.width = v + '%'; $(id).parentElement.classList.toggle('low', low); } };
  const toast = (msg, t = 3) => { $('toast').textContent = msg; $('toast').hidden = false; toastT = t; };

  // Druckfarben des Zeitalters auf Rahmen, Anzeigen und Menüs übertragen
  function inks(scenery) {
    const P = palette(THEMES[scenery]), r = document.documentElement.style;
    for (const [n, c] of [['d', P.d], ['m', mixInk(P.d, P.m, 0.6)], ['l', mixInk(P.l, P.p, 0.3)], ['p', P.p], ['ac', P.ac], ['ink', P.N ? P.p : P.d], ['blue', KK.duelBlue(P)]]) r.setProperty('--' + n, c);
  }
  function paper() {                                               // Papierkorn, einmal erzeugt
    const c = document.createElement('canvas'); c.width = c.height = 180; const g = c.getContext('2d'), d = g.createImageData(180, 180);
    for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() < 0.5 ? 0 : 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = Math.random() * 20; }
    g.putImageData(d, 0, 0); document.documentElement.style.setProperty('--grain', `url(${c.toDataURL()})`);
  }

  const chart = new Chart({ title: $('title'), chart: $('chart'), art: $('art'), plane: $('plane'), levels: $('levels'), name: $('pickName'), brief: $('pickBrief'), best: $('pickBest'), go: $('go'), flag: $('flag'), duel: $('openDuel'), badge: $('badge') }, i => { audio.unlock(); start(i); });
  function title() {
    mode = 'title'; audio.motor(false); $('toast').hidden = true; document.body.classList.remove('playing', 'duel'); inks('weltkrieg'); $('replay').hidden = !save.medals[LAST];
    show('title'); chart.show(save, sel);
  }
  // Welt laden und losfliegen, für Kampagne und Dogfight
  function enter(w, renderer) {
    entry = result = null; world = w; tips = []; hinted = false; toastT = fuelT = 0; $('toast').hidden = true; gamepad.rollKey = ROLLS[save.roll].key; for (const s of seats) s.pad.rollKey = gamepad.rollKey;
    R = renderer; document.body.classList.toggle('duel', !!w.pilots); document.body.classList.add('playing'); mode = 'play'; show(null); clearKeys();   // erst ohne Fenster steht die Bildgröße fest
    R.resize(); R.load(w); inks(w.level.scenery);
    if (document.activeElement) document.activeElement.blur();
  }
  function start(i) {
    cur = sel = i; enter(new World(LEVELS[i], { easy: save.easy, roll: save.roll, seed: Date.now() % 1e6 }), field); $('again').textContent = 'Level neu starten'; $('scoreLabel').textContent = 'Punkte';
    $('lvName').textContent = LEVELS[i].name; $('lvYear').textContent = `Level ${i + 1}, ${LEVELS[i].year}`;
    toast(LEVELS[i].brief, 7);
    tips = i === 0 ? [['Halte {gas} für Gas und zieh mit ↑ hoch.', w => w.p.ground && w.t > 7], ['Halte ↑, dann fliegst du einen Looping. Bomben wirfst du mit {bomb}, das MG feuert mit {fire}.', w => !w.p.ground && w.p.x > 480], ['Leer? Flieg zurück und lande flach mit wenig Gas auf der Bahn. Dort lädt und tankt die Crew.', w => w.p.bombs < 4 || w.p.fuel < 45], ['Die Crew macht alles voll. Mit Gas kannst du jederzeit früher starten.', w => w.crew.busy && w.phase === 'fight']] : [];
  }

  /* ---------- Dogfight ---------- */
  function dogfight() {
    const l = LEVELS[duel.era], names = duel.two ? ['Dromedar', 'Lama'] : ['Du', 'Lama']; sky.names = names;
    enter(new Duel({ era: duel.era, goal: duel.goal, bots: [null, duel.two ? null : duel.skill], easy: save.easy, roll: save.roll, seed: Date.now() % 1e6 }), sky);
    $('again').textContent = 'Dogfight neu starten'; $('scoreLabel').textContent = `Bis ${duel.goal} Abschüsse`; $('lvName').textContent = l.name; $('lvYear').textContent = `Dogfight, ${l.year}`; names.forEach((n, i) => { $('ace' + i).textContent = n; });
    for (const id of ['pips0', 'pips1']) $(id).replaceChildren(...Array.from({ length: duel.goal }, () => document.createElement('i')));
    toast(duel.two ? 'Rot ist das Dromedar, Blau das Lama. Wer stürzt, schenkt dem anderen den Punkt.' : 'Hol das Lama vom Himmel! Wer abstürzt, schenkt dem anderen den Punkt.', 5);
  }
  // Auswahl auf dem Dogfight-Blatt; save.duel wird erst mit change() gespeichert
  function hangar() {
    for (const r of document.querySelectorAll('#duel [type=radio]')) r.checked = r.value === String(r.name === 'foe' ? (duel.two ? 'two' : 'bot') : duel[r.name]);
    $('skillRow').hidden = duel.two; $('soloKeys').hidden = duel.two; $('pairKeys').hidden = !duel.two;
    const l = LEVELS[duel.era]; $('arena').textContent = `${l.name}, ${l.year}`;
  }
  const pick = fn => { change(() => { fn(); save.duel = duel; }); hangar(); };
  for (const r of document.querySelectorAll('#duel [type=radio]')) r.addEventListener('change', () => pick(() => { if (r.name === 'foe') duel.two = r.value === 'two'; else duel[r.name] = r.name === 'goal' ? +r.value : r.value; }));
  for (const [id, d] of [['prevArena', -1], ['nextArena', 1]]) $(id).addEventListener('click', () => pick(() => { duel.era = (duel.era + d + LEVELS.length) % LEVELS.length; }));
  // Nur hier werden die Controller neu verteilt: Bei Revanche und Neustart behält jeder seinen
  $('takeoff').addEventListener('click', () => { audio.unlock(); sel = chart.sel; seats.forEach(vacate); dogfight(); });   // die gewählte Station bleibt gewählt
  function duelEnd() {
    mode = 'end'; audio.motor(false);
    const w = world, i = w.winner, [a, b] = w.stats, [n, m] = sky.names, quote = s => s.shots ? `${Math.round(s.hits / s.shots * 100)} %` : 'kein Schuss', time = `${Math.floor(w.t / 60)}:${String(Math.floor(w.t % 60)).padStart(2, '0')}`;
    $('endTitle').textContent = w.two ? `Das ${sky.names[i]} gewinnt` : i ? 'Das Lama gewinnt' : 'Luftkampf gewonnen';
    $('endText').textContent = `Endstand ${w.wins[0]} : ${w.wins[1]}. ` + (w.two ? 'Der Verlierer putzt beide Maschinen.' : i ? 'Es spuckt vor Freude auf dein Leitwerk.' : 'Das Lama spuckt Gift und Galle und will eine Revanche.');
    const rows = [[w.two ? `Trefferquote ${n}` : 'Deine Trefferquote', quote(a)], [`Trefferquote ${m}`, quote(b)], ['Ohne Treffer abgestürzt', `${a.falls} : ${b.falls}`], ['Flugzeit', time]];
    $('endRows').innerHTML = rows.map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join(''); $('endMedals').innerHTML = '';
    $('next').textContent = 'Revanche'; $('next').onclick = dogfight; $('rearm').hidden = false; $('end').querySelector('[data-title]').hidden = false;
    $('endCard').classList.remove('wide'); $('endBoard').hidden = $('nameForm').hidden = true; hud(); show('end');
  }
  $('rearm').addEventListener('click', () => { title(); opener = $('openDuel'); hangar(); show('duel'); });
  // Meldungen: das Tier, das getroffen hat, und das, das gerade fällt
  function duelSays(e) {
    const solo = !world.two, [win, lose] = [sky.names[e.by], sky.names[1 - e.by]];
    if (e.t === 'kill') return [solo ? (e.by ? (e.self ? 'Abgestürzt! Der Punkt geht ans Lama.' : 'Das Lama hat dich erwischt.') : e.self ? 'Das Lama ist abgestürzt. Punkt für dich!' : 'Abschuss! Punkt für dich.') : e.self ? `Das ${lose} ist abgestürzt. Punkt fürs ${win}.` : `Abschuss! Punkt fürs ${win}.`, 2.5];
    if (e.t === 'tie') return ['Gleichstand! Der nächste Punkt entscheidet.', 3];
    if (e.t === 'ram') return ['Zusammenstoß! Kein Punkt.', 2.5];
    return (e.t === 'stall' || e.t === 'edge') && solo && !e.by ? SAY[e.t] : null;
  }
  function pause(on, text = 'Der Motor läuft im Leerlauf.') { if (on && mode === 'play') { mode = 'pause'; $('pauseText').textContent = text; audio.motor(false); show('pause'); } else if (!on && mode === 'pause') { mode = 'play'; clearKeys(); show(null); } }
  // Abspann: nach dem Sieg im letzten Level und auf Wunsch aus dem Menü; then läuft, wenn er zu Ende ist oder übersprungen wird
  // Die Blende öffnet sich über dem Sieg im letzten Level. Steht noch ein anderes Spiel da, beginnt sie auf schwarzem Grund
  function roll(then) {
    if (world && !(cur === LAST && world.phase === 'won' && !world.pilots)) { world = null; R.cv.width = R.cv.width; }
    after = then; mode = 'credits'; document.body.classList.remove('playing', 'duel'); show('credits'); film.start();
  }
  function cut() { const then = after; after = null; film.stop(); then(); }
  // Mit der letzten Landung steht der Sieg fest und wird gleich gespeichert, damit er auch zählt, wenn jemand während des Jubels geht.
  // Das Ergebnis steht sofort in der Liste, der Name lässt sich am Ende noch ändern.
  function settle() {
    result = outcome(world); entry = { n: save.name, p: result.total, e: world.easy ? 1 : 0, id: `${Date.now()}-${Math.random()}` };
    sel = Math.min(cur + 1, LAST);
    change(() => {
      save.open = Math.min(LEVELS.length, Math.max(save.open, cur + 2)); save.best[cur] = Math.max(save.best[cur] || 0, result.total); save.medals[cur] = Math.max(save.medals[cur] || 0, result.medals);
      addScore(scoresOf(cur), entry);
    });
  }
  function finish(won) {
    if (won && !result) settle();
    mode = 'end'; audio.motor(false); const w = result || world, m = w.medals, total = w.total;
    const lastLevel = cur === LAST;
    $('endTitle').textContent = !won ? 'Alle Kisten zerlegt' : lastLevel ? 'Das letzte Tor ist zu' : 'Sauber gelandet';
    $('endText').textContent = !won ? 'Der Mechaniker nagelt schon die nächste zusammen. Versuch es noch einmal.' : lastLevel ? 'Der Chronosaurier rostet friedlich vor sich hin, und die Zeit läuft wieder geradeaus.' : 'Alle Ziele zerstört und heil zu Hause.';
    const rows = [['Treffer', w.score]]; if (won) rows.push([`Gerettete Maschinen (${w.lives})`, w.lives * 500], [w.animalsHit ? `Getroffene Tiere: ${w.animalsHit}` : 'Kein Tier getroffen', w.animalsHit ? 0 : 500], ['Gesamt', total]);
    $('endRows').innerHTML = rows.map(([a, b]) => `<tr><td>${a}</td><td>${b.toLocaleString('de-DE')}</td></tr>`).join('');
    $('endMedals').innerHTML = won ? [0, 1, 2].map(i => `<i class="${i < m ? 'on' : ''}"></i>`).join('') : ''; $('endMedals').setAttribute('aria-label', won ? `${m} von 3 Schrauben` : '');
    $('next').textContent = !won ? 'Noch einmal' : lastLevel ? 'Zum Hauptmenü' : 'Nächster Einsatz';
    $('end').querySelector('[data-title]').hidden = won && lastLevel;   // dort führt schon der Hauptknopf ins Menü
    $('rearm').hidden = true;
    $('next').onclick = () => !won ? start(cur) : lastLevel ? title() : start(cur + 1);
    $('endCard').classList.toggle('wide', won); $('endBoard').hidden = !won;
    if (won) $('endFrom').textContent = `Ort: ${LEVELS[cur].name}`;
    const report = () => {
      mode = 'end'; document.body.classList.add('playing'); const place = won ? ranking() : 0; $('nameForm').hidden = !place; $('name').value = save.name;
      show('end'); if (place && matchMedia('(pointer: fine)').matches) { $('name').focus(); $('name').select(); }
    };
    if (won && lastLevel) roll(report); else report();
  }

  // Liste und Platz am Ende eines Levels. Beides kann sich noch ändern, wenn ein zweiter Tab bessere Ergebnisse speichert.
  function ranking() {
    entry = entry && scoresOf(cur).find(o => o.id === entry.id) || null;   // null: inzwischen verdrängt
    const place = scoresOf(cur).indexOf(entry) + 1; board('endList', cur, entry);
    if (!place && $('nameRow').contains(document.activeElement)) $('endTitle').focus({ preventScroll: true });   // das Namensfeld verschwindet gleich
    $('nameRow').hidden = !place;
    $('place').textContent = place ? `Platz ${place} in der Bestenliste! Wie heißt du?` : 'Dein Ergebnis wurde inzwischen aus der Bestenliste verdrängt.';
    return place;
  }

  // Höhenruder wahlweise wie am Steuerknüppel: runter drücken zieht hoch
  function steer(i = 0) {
    const k = { ...seats[i].keys }, { held } = pair() ? seats[i].pad : gamepad; for (const a in held) k[a] = k[a] || held[a];
    if (!i) { for (const a in stick.held) k[a] = k[a] || stick.held[a]; k.roll = k.roll || flick; flick = false; }   // ein Wisch wirkt wie ein kurzer Tastendruck
    return save.invert ? { ...k, up: k.down, down: k.up } : k;
  }
  const tip = s => (save.invert ? s.replaceAll('↑', '↓') : s).replace('{gas}', coarse.matches && !byPad ? 'den Stick nach →' : '→').replace('{fire}', byPad ? gamepad.names.fire : coarse.matches ? 'dem Knopf „MG“' : 'Leertaste').replace('{bomb}', byPad ? gamepad.names.bomb : coarse.matches ? 'dem Knopf „Bombe“' : 'B');
  function invert(on) {
    save.invert = on; clearKeys();
    for (const c of document.querySelectorAll('[data-invert]')) c.checked = on;
    $('pitch').textContent = on ? '↓ ↑' : '↑ ↓';
  }

  // Rolle nach dem Looping: auto, key (nur von Hand) oder net (von Hand, sonst spät von selbst). Gilt ab dem nächsten Start.
  function rolling(v) {
    const inputs = [...document.querySelectorAll('[name=roll]')]; save.roll = inputs.some(r => r.value === v) ? v : 'auto';
    for (const r of inputs) r.checked = r.value === save.roll;
    document.body.classList.toggle('rollkey', save.roll !== 'auto');
  }

  // Liste eines Levels als Telegrammstreifen; mark hebt den eigenen Eintrag hervor. Namen nur als Text einsetzen, nie als HTML.
  const scoresOf = i => Array.isArray(save.scores[i]) ? save.scores[i] : save.scores[i] = [];
  const line = (tag, text, cls) => { const n = document.createElement(tag); n.textContent = text; if (cls) n.className = cls; return n; };
  function board(id, i, mark) {
    const rows = scoresOf(i).map((o, k) => { const li = line('li', '', o === mark ? 'new' : ''); li.append(line('i', k + 1), line('b', o.n || NOBODY)); if (o.e) li.append(line('small', 'Flugschüler')); li.append(line('span', o.p.toLocaleString('de-DE'))); return li; });
    $(id).replaceChildren(...(rows.length ? rows : [line('li', 'Noch keine Einträge stop'), line('li', 'Erst Level gewinnen stop')]));
  }
  // Bestenliste im Menü: rot ist das beste Ergebnis unter dem eigenen Namen, freie Plätze bleiben als Linien stehen
  function boards(i) {
    const l = LEVELS[i]; shownBoard = i; board('board', i, scoresOf(i).find(o => o.n && o.n === save.name));
    while ($('board').children.length < SCORE_SIZE) { const li = line('li', '', 'blank'); li.setAttribute('aria-hidden', 'true'); $('board').append(li); }
    $('boardFrom').textContent = `Ort: ${l.name}`; $('boardYear').textContent = /^\d+$/.test(l.year) ? `Anno ${l.year}` : l.year;
    for (const [id, k] of [['prevBoard', i - 1], ['nextBoard', i + 1]]) { const ok = k >= 0 && k < chart.open; $(id).disabled = !ok; $(id).textContent = !ok ? '' : k < i ? `← ${LEVELS[k].name}` : `${LEVELS[k].name} →`; }
  }
  function turn(d) {
    if (shownBoard + d < 0 || shownBoard + d >= chart.open) return;
    const f = document.activeElement; boards(shownBoard + d);
    if (f.disabled) $(d > 0 ? 'prevBoard' : 'nextBoard').focus();    // am Ende der Reihe verschwindet der Knopf
  }

  function clearKeys() { for (const s of seats) for (const k in s.keys) s.keys[k] = false; stick.end(); drawStick(); swipes.clear(); flick = false; }
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    audio.unlock();
    if (mode !== 'play' && e.repeat && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); return; }   // noch gehaltene Tasten drücken keine Knöpfe
    if (e.target === $('name')) { if (e.repeat && e.key.length === 1) e.preventDefault(); return; }   // noch gehaltene Flugtasten nicht mitschreiben
    if (mode === 'end' && e.key === 'Enter' && padWait > 0 && world.pilots) { e.preventDefault(); return; }   // Enter ist das MG von Pilot 2 und war vielleicht noch ein Schuss
    // Der Fokus liegt am Ende auf der Überschrift: Enter geht weiter, die Leertaste ist noch das MG und tut nichts
    if (mode === 'end' && e.key === 'Enter' && document.activeElement === $('endTitle')) { e.preventDefault(); $('next').click(); return; }
    // Die Leertaste ist auch hier noch das MG: Sie überspringt nur, wenn der Knopf den Fokus hat
    if (mode === 'credits' && !e.repeat && (e.key === 'Escape' || e.key === 'Enter')) { e.preventDefault(); cut(); return; }
    if (mode === 'title') {
      if (e.key === 'Escape' && $('title').inert) close();
      if (!$('title').inert && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { chart.step(e.key === 'ArrowLeft' ? -1 : 1); document.activeElement.blur(); e.preventDefault(); }
      else if (!$('title').inert && e.key === 'Enter' && !e.repeat && document.activeElement === document.body) { e.preventDefault(); start(chart.sel); return; }
      else if (!$('scores').hidden && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { turn(e.key === 'ArrowLeft' ? -1 : 1); e.preventDefault(); }
    }
    if (isKey(e, 'M') && !e.repeat) { change(() => mute(!save.mute)); return; }
    if ((isKey(e, 'P') || e.key === 'Escape') && !e.repeat) { pause(mode === 'play'); return; }
    const k = mode === 'play' && press(e); if (k) { seats[k[0]].byPad = false; if (!e.repeat || k[1] !== 'roll') seats[k[0]].keys[k[1]] = true; e.preventDefault(); }   // eine über die Pause gehaltene Rolltaste rollt nicht noch einmal
  });
  addEventListener('keyup', e => { const k = press(e); if (k) seats[k[0]].keys[k[1]] = false; });
  // Die Musik hier anhalten: Im Hintergrund kommt oft kein Bild mehr, das es nachholen könnte
  addEventListener('blur', () => { clearKeys(); pause(true); music.update(null); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(true); music.update(null); } });
  for (const t of ['pointerdown', 'pointerup', 'touchend', 'click']) addEventListener(t, () => audio.unlock());   // Bei Berührung geben Browser den Ton erst beim Loslassen frei
  for (const b of document.querySelectorAll('[data-key]')) {
    const on = v => e => { e.preventDefault(); keys[b.dataset.key] = v; if (v) seats[0].byPad = false; b.classList.toggle('on', v); if (v && b.setPointerCapture) try { b.setPointerCapture(e.pointerId); } catch (x) { /* egal */ } };
    b.addEventListener('pointerdown', on(true)); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, on(false));
  }

  // Daumenstick: Seine Mitte ist der Punkt, an dem der Daumen aufsetzt. Er rechnet in Fensterkoordinaten, damit ein verschobenes Layout nicht lenkt
  function drawStick() {
    const on = stick.active, b = $('stick').getBoundingClientRect(); $('stick').classList.toggle('on', on);
    $('ring').style.left = on ? stick.x - b.left + 'px' : ''; $('ring').style.top = on ? stick.y - b.top + 'px' : ''; $('knob').style.translate = `${stick.dx}px ${stick.dy}px`;
  }
  $('stick').addEventListener('pointerdown', e => {
    if (!stick.start(e.pointerId, e.clientX, e.clientY)) return;
    seats[0].byPad = false; drawStick(); try { $('stick').setPointerCapture(e.pointerId); } catch (x) { /* egal */ }
  });
  $('stick').addEventListener('pointermove', e => { if (e.pointerId === stick.id) { stick.move(e.pointerId, e.clientX, e.clientY); drawStick(); } });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $('stick').addEventListener(t, e => { stick.end(e.pointerId); drawStick(); });
  matchMedia('(orientation: portrait)').addEventListener('change', () => { stick.end(); drawStick(); swipes.clear(); });

  // Rolle: rechts hoch oder runter wischen, auch vom MG aus, das dabei weiterfeuert. Auf der Bombe nicht, sie fällt schon beim Berühren
  $('guns').addEventListener('pointerdown', e => {
    if (e.target.dataset.key === 'bomb') return;
    swipes.set(e.pointerId, new Swipe(e.clientX, e.clientY, e.timeStamp)); seats[0].byPad = false;
    if (e.target === $('guns')) try { $('guns').setPointerCapture(e.pointerId); } catch (x) { /* egal */ }
  });
  $('guns').addEventListener('pointermove', e => {
    const s = swipes.get(e.pointerId); if (!s || !s.move(e.clientX, e.clientY, e.timeStamp) || mode !== 'play' || !gamepad.rollKey) return;
    flick = true; if (!save.swiped) change(() => { save.swiped = true; });
  });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $('guns').addEventListener(t, e => swipes.delete(e.pointerId));
  // Wer noch nie gewischt hat, erfährt es in der Rückenlage, höchstens einmal je Flug
  function swipeHint() {
    if (hinted || save.swiped || toastT > 0 || !coarse.matches || byPad || !gamepad.rollKey) return;
    const p = (world.pilots || [world.p])[0]; if (p.dead || p.falling || p.inv < 0.3) return;
    hinted = true; toast('Du fliegst auf dem Rücken. Wisch rechts kurz hoch oder runter, dann rollt die Maschine.', HINT);
  }
  // Langes Drücken soll weder Lupe noch Menü öffnen
  $('pad').addEventListener('touchstart', e => e.preventDefault(), { passive: false }); $('pad').addEventListener('contextmenu', e => e.preventDefault());

  // Controller: im Flug lenkt gamepad.held über steer(), hier folgen Pause und Menüs
  const pads = () => { try { return navigator.getGamepads ? navigator.getGamepads() : []; } catch (e) { return []; /* in fremden Rahmen gesperrt */ } };
  function setByPad(on) { if (byPad !== on) { byPad = on; document.body.classList.toggle('gamepad', on); } }
  for (const t of ['keydown', 'pointerdown']) addEventListener(t, () => setByPad(false), true);
  function padInput(dt) {
    const list = pads(), { used, lost, dropped, events } = gamepad.poll(list, dt);
    // Wer an der Tastatur spielt, wird nicht gestört, wenn sich ein unbenutzter Controller abschaltet. Zu zweit zählt das je Platz
    const gone = pair() ? seatPads(seats, list, dt) : lost && (byPad || dropped), paused = gone && mode === 'play';
    if (gone) { setByPad(false); pause(true, 'Die Verbindung zum Controller ist weg.'); }
    if (used && document.hasFocus()) { setByPad(true); audio.unlock(); }
    if (padLabels !== gamepad.names) { padLabels = gamepad.names; padKeys(); }
    // Der Ton braucht je Seitenaufruf einen Klick oder Tastendruck, der Controller zählt dafür in den Browsern nicht
    $('padHint').hidden = !(mode === 'title' && byPad && !save.mute && !audio.running && !$('title').inert);
    if (padWait > 0) { padWait -= dt; return; }
    if (!paused && document.hasFocus()) for (const e of events) padEvent(e);   // die eben geöffnete Pause soll niemand im selben Bild wegklicken
  }
  function padKeys() { const n = gamepad.names; $('padKeys').textContent = `Stick oder Steuerkreuz: fliegen, Gas. ${n.fire} oder ${n.fire2}: MG. ${n.bomb} oder ${n.bomb2}: Bombe. ${n.roll} oder ${n.roll2}: Rolle von Hand. ${n.pause}: Pause`; }
  function padEvent(e) {
    if (mode === 'credits') { if (e === 'ok' || e === 'back' || e === 'pause') cut(); return; }
    if (e === 'pause') { pause(mode === 'play'); return; }
    if (mode === 'play') return;
    const sheet = document.querySelector('.sheet:not([hidden]):not([inert])'), at = document.activeElement, d = e === 'up' || e === 'left' ? -1 : 1;
    const focus = n => n && n.focus({ preventScroll: sheet.id === 'title' });
    if (sheet.id === 'title') {                                    // Karte: links und rechts wählt das Level, hoch geht ins Menü, runter zurück zur Karte
      const menu = [...sheet.querySelectorAll('nav button:not([hidden]), #openDuel')], i = menu.indexOf(at);
      if (e === 'ok') at && at.matches('#title button') ? at.click() : start(chart.sel);   // auch eine Station, die per Tab den Fokus hat
      else if (e === 'up') { if (i < 0) { if (chart.tall) sheet.scrollTo({ top: 0 }); focus(menu[0]); } }   // im Hochformat scrollt das Menü mit der Karte weg
      else if (e === 'down' || e === 'back') { at.blur(); if (i >= 0 && chart.tall) chart.select(chart.sel); }   // und zurück zur gewählten Station
      else if (i < 0) { chart.step(d); at.blur(); }
      else focus(menu[(i + d + menu.length) % menu.length]);     // im Kreis: links vom ersten Eintrag liegt der Dogfight
      return;
    }
    if (e === 'back') { mode === 'pause' ? pause(false) : mode === 'end' ? title() : close(); return; }
    if (e === 'ok') {
      if (at === $('name')) $('nameForm').requestSubmit(); else if (at === $('endTitle')) $('next').click(); else if (sheet.contains(at)) at.click(); else focus(sheet.querySelector('[data-first]'));
      return;
    }
    if (sheet.id === 'scores' && (e === 'left' || e === 'right')) { turn(d); return; }
    const all = [...sheet.querySelectorAll('button:not([disabled]),input')].filter(n => n.offsetParent), i = all.indexOf(at);
    focus(all[i < 0 ? (d > 0 ? 0 : all.length - 1) : (i + d + all.length) % all.length]);
  }

  function mute(m) { save.mute = m; audio.mute(m); $('sound').checked = !m; $('mute').textContent = m ? 'Ton an' : 'Ton aus'; }
  $('easy').addEventListener('change', e => { change(() => { save.easy = e.target.checked; }); });
  for (const c of document.querySelectorAll('[data-invert]')) c.addEventListener('change', () => change(() => invert(c.checked)));
  for (const r of document.querySelectorAll('[name=roll]')) r.addEventListener('change', () => change(() => rolling(r.value)));
  $('name').maxLength = NAME_MAX;
  $('name').addEventListener('input', () => {
    if (!entry) return;
    change(() => {
      save.name = cleanName($('name').value);
      const own = scoresOf(cur).find(o => o.id === entry.id);        // fehlt, wenn es inzwischen verdrängt wurde
      if (own) { own.n = save.name; renamed.add(own.id); }
    });
  });
  $('nameForm').addEventListener('submit', e => { e.preventDefault(); $('nameForm').hidden = true; $('next').focus(); });
  // Vollbild: Browser erlauben es nur nach einem Klick, darum wird es nicht gespeichert. Das iPhone kennt es nur für Videos, dort führt das Symbol zum Hinweis auf den Home-Bildschirm.
  // Ebenso auf dem iPad, das sich als Mac ausgibt: Safari beendet das Vollbild, sobald man nach unten zieht (WebKit 264215, Absicht), und meldet darin die Schultertasten des Controllers nicht (WebKit 311151)
  const iPad = /iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const root = document.documentElement, canFull = !iPad && !!(document.fullscreenEnabled && root.requestFullscreen), boxes = [...document.querySelectorAll('[data-full]')];
  const isFull = () => !!document.fullscreenElement, showFull = () => { for (const c of boxes) c.checked = isFull(); if (canFull) $('full').setAttribute('aria-pressed', isFull()); };
  let leaving = false;                                             // der Spieler hat das Vollbild selbst ausgeschaltet
  function setFull(on) {
    const from = view; if (!on) leaving = true;
    (on ? root.requestFullscreen({ navigationUI: 'hide' }) : document.exitFullscreen()).catch(() => {
      leaving = false; if (!on || isFull() || view !== from) return;   // abgelehnt wird etwa der Controller, dessen Tasten in den Browsern nicht als Klick zählen
      ($(from).querySelector('.body') || $('stage')).prepend($('fullHint')); $('fullHint').hidden = false;   // im Menü steht der Hinweis beim Schalter, sonst würde er ihn auf kleinen Bildschirmen verdecken
    }).then(showFull);                                             // abgelehnt: Schalter zurückstellen
  }
  if (canFull) {
    $('full').hidden = false; $('full').addEventListener('click', () => setFull(!isFull()));
    for (const c of boxes) { c.closest('.opt').hidden = false; c.addEventListener('change', () => setFull(c.checked)); }
    // Esc und die Zurück-Geste beenden es auch mitten im Flug. Wer es selbst ausschaltet, fliegt vielleicht schon weiter, bis das Ereignis kommt
    document.addEventListener('fullscreenchange', () => { showFull(); $('fullHint').hidden = true; if (!isFull() && !leaving) pause(true); leaving = false; });
    showFull();
  } else if (iPad ? !navigator.standalone && !matchMedia('(display-mode: standalone)').matches : navigator.standalone === false && coarse.matches) { $('homeHint').hidden = $('full').hidden = false; $('full').dataset.open = 'settings'; }
  const close = () => { show('title'); if (opener) opener.focus({ preventScroll: true }); };
  for (const b of document.querySelectorAll('[data-open]')) b.addEventListener('click', () => { opener = b; if (b.dataset.open === 'scores') boards(chart.sel); if (b.dataset.open === 'duel') hangar(); show(b.dataset.open); });
  for (const b of document.querySelectorAll('[data-close]')) b.addEventListener('click', close);
  $('version').textContent = 'Version ' + KK.VERSION;
  $('easy').checked = save.easy; $('sound').addEventListener('change', e => change(() => mute(!e.target.checked)));
  $('music').checked = save.music; $('music').addEventListener('change', e => change(() => { save.music = e.target.checked; }));
  $('prevBoard').onclick = () => turn(-1); $('nextBoard').onclick = () => turn(1); KK.stamp($('stamp'));
  $('mute').addEventListener('click', e => { change(() => mute(!save.mute)); e.currentTarget.blur(); });
  $('stop').addEventListener('click', e => { e.currentTarget.blur(); pause(mode === 'play'); });
  $('skip').onclick = cut; $('replay').onclick = () => { sel = chart.sel; roll(() => { title(); $('replay').focus({ preventScroll: true }); }); };   // die gewählte Station bleibt gewählt
  $('resume').onclick = () => pause(false); $('again').onclick = () => world.pilots ? dogfight() : start(cur);
  for (const b of document.querySelectorAll('[data-title]')) b.addEventListener('click', title);

  function hud() {
    const p = world.p;
    if (world.pilots) {
      world.pilots.forEach((o, i) => { bar('hull' + i, o.hull / MAX.hull, o.hull < 35); bar('speed' + i, Math.min(1, o.v / 180), !o.dead && o.v < 60); });
      set('score', world.wins.join(' : ')); for (const i of [0, 1]) if (shown['pips' + i] !== world.wins[i]) { shown['pips' + i] = world.wins[i]; [...$('pips' + i).children].forEach((n, j) => n.classList.toggle('on', j < world.wins[i])); $('pips' + i).setAttribute('aria-label', `${world.wins[i]} Abschüsse`); }
      R.map($('map')); return;
    }
    bar('fuel', p.fuel / MAX.fuel, p.fuelWarned || p.fuel < world.lowFuel); bar('hull', p.hull / MAX.hull); bar('ammo', p.ammo / MAX.ammo); bar('speed', Math.min(1, p.v / 180)); bar('thr', p.thr);
    set('bombs', String(Math.floor(p.bombs))); set('lives', String(Math.max(0, world.lives))); set('score', (result || world).score.toLocaleString('de-DE')); set('left', String(world.targetsLeft));
    set('wind', Math.abs(world.wind) < 4 ? 'still' : (world.wind > 0 ? '→ ' : '← ') + Math.round(Math.abs(world.wind))); R.map($('map'));
  }
  const SAY = { stall: ['Strömungsabriss! Nase runter und Gas geben.', 2.5], edge: ['Gewitterfront, hier geht es nicht weiter.', 2], allclear: ['Alle Ziele zerstört. Flieg nach Hause und lande!', 6], again: ['Das zählt nicht als Landung. Starte noch einmal und lande heil!', 6], lowfuel: ['Der Treibstoff wird knapp. Flieg zurück und lande zum Auftanken!', 5], boil: ['Der kocht über. Weg da!', 2], down: ['Getroffen, die Kiste geht runter!', 2], animal: ['Das war ein friedliches Tier. Minus 200 Punkte.', 2.5], bossdown: ['Der Chronosaurier zerfällt!', 4], shieldnote: ['Der Schild hält alles ab. Triff zuerst den Schirmturm!', 4], swarmdown: ['Rechenzentrum aus, der ganze Schwarm stürzt ab!', 3] };
  const FUEL_SEEN = 2.5;                                           // so lange muss die Treibstoffwarnung zu lesen sein, sonst kommt sie nach der Meldung wieder, die sie verdrängt hat
  const FREED = { raptor: 'Ein Raptor ist geschlüpft und rennt los.', elefree: 'Der Turm ist weg, der Elefant läuft davon. Lass ihn laufen!' };
  const PARKED = ['Alle Ziele zerstört. Starte noch einmal und lande heil!', 6];
  const says = e => e.t === 'allclear' && e.parked ? PARKED : e.t === 'crow' ? world.level.planes.say && [world.level.planes.say, 2.5] : e.t === 'freed' ? [FREED[e.who], 3] : SAY[e.t];

  // Ein Schritt im Dogfight; der Ton richtet sich nach der Bildmitte, weil dort niemand allein fliegt
  function duelStep() {
    world.step(1 / 60, [steer(0), steer(1)]); R.tick(1 / 60);
    if (world.events.length) { R.events(world.events); for (const e of world.events) { audio.play(e, R.cam.x + R.W / 2); const m = duelSays(e); if (m) toast(...m); if (e.t === 'tie') $('scoreLabel').textContent = 'Verlängerung'; } world.events.length = 0; }
    if (toastT > 0 && (toastT -= 1 / 60) <= 0) $('toast').hidden = true;
    swipeHint();
    if (world.phase !== 'fight') duelEnd();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now;
    padInput(dt); if (mode === 'credits') filmMusic(); else music.update(tune(), era());
    if (mode === 'credits') {                                      // ohne Fokus hält der Film an wie die Musik
      if (film.t < 0 && world) { if (world.phase === 'won' && document.hasFocus()) { world.t += dt; R.tick(dt); } R.draw(); }   // das letzte Spielbild samt Jubel, solange sich die Blende öffnet
      if (document.hasFocus()) film.tick(dt); if (film.done) cut();
      return;
    }
    if (mode === 'title') {
      if (view === 'duel') { if (chart.calm.matches) duelPoster($('rivals')); else if ((posterT += dt) - posterAt > 0.05) { posterAt = posterT; duelPoster($('rivals'), posterT); } } else chart.tick(dt);
      return;
    }
    if (mode === 'play') {
      acc += dt;
      while (acc >= 1 / 60) {
        acc -= 1 / 60; if (world.pilots) { duelStep(); if (mode !== 'play') break; continue; }
        world.step(1 / 60, steer()); R.tick(1 / 60);
        if (world.events.length) { R.events(world.events); for (const e of world.events) { if (e.t === 'lowfuel') fuelT = FUEL_SEEN; audio.play(e, world.p.x); const m = says(e); if (m) toast(...m); } world.events.length = 0; }
        if (toastT > 0 && (toastT -= 1 / 60) <= 0) $('toast').hidden = true;
        if (!world.p.fuelWarned || world.p.falling || world.p.dead) fuelT = 0;
        if (fuelT > 0) { if (toastT <= 0) toast(...SAY.lowfuel); if ($('toast').textContent === SAY.lowfuel[0]) fuelT -= 1 / 60; }
        swipeHint();
        if (toastT <= 0 && tips.length && tips[0][1](world)) toast(tip(tips.shift()[0]), HINT); else if (tips.length > 3 && !world.p.ground) tips.shift();
        if (world.phase === 'cheer' && !result) settle();
        if (world.phase === 'won' || world.phase === 'lost') { finish(world.phase === 'won'); break; }
      }
      if (mode === 'play') audio.motor(!world.p.dead, world.p.thr, world.p.v);
    }
    else if (mode === 'end' && world.phase === 'won' && !world.pilots) { world.t += dt; R.tick(dt); }   // hinter der Abrechnung jubelt die Crew weiter
    R.draw(); hud();
  }
  new ResizeObserver(() => { R.resize(); if (world && mode !== 'title') R.draw(); drawStick(); if (mode === 'title') chart.resize(); if (mode === 'credits') { film.resize(); film.draw(); } }).observe($('stage'));
  paper(); mute(save.mute); invert(save.invert); rolling(save.roll); title(); requestAnimationFrame(frame);
  KK.debug = { get world() { return world; }, get mode() { return mode; }, start, title, dogfight, duel, seats, get R() { return R; }, chart, film };
})();
