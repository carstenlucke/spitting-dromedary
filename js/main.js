/* Ablauf: Eingabe, Menüs, Anzeigen, Bildschleife. */
(function () {
  'use strict';
  const KK = window.KK, { World, LEVELS, Renderer, MAX, audio } = KK;
  const $ = id => document.getElementById(id);
  const R = new Renderer($('view')), keys = {}, HINT = 5.5;
  const store = { get() { try { return JSON.parse(localStorage.getItem('klapperkiste') || '{}'); } catch (e) { return {}; } }, set(v) { try { localStorage.setItem('klapperkiste', JSON.stringify(v)); } catch (e) { /* ohne Speicher geht es auch */ } } };
  const save = Object.assign({ open: 1, best: {}, medals: {}, easy: true, mute: false }, store.get());
  let world, mode = 'title', cur = 0, bot = {}, acc = 0, last = 0, toastT = 0, tips = [], shown = {};

  const KEYS = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'fire', KeyB: 'bomb', KeyX: 'bomb', ShiftLeft: 'bomb', ShiftRight: 'bomb', ' ': 'fire', w: 'up', s: 'down', a: 'left', d: 'right', b: 'bomb', x: 'bomb', Shift: 'bomb' };
  const keyOf = e => KEYS[e.code] || KEYS[e.key] || KEYS[(e.key || '').toLowerCase()];
  const isKey = (e, c) => e.code === 'Key' + c || (!e.code && (e.key || '').toUpperCase() === c);
  const show = id => { for (const s of document.querySelectorAll('.sheet')) s.hidden = s.id !== id; const f = id && $(id).querySelector('[data-first]:not([disabled])'); if (f) f.focus({ preventScroll: true }); };
  const set = (id, v) => { if (shown[id] !== v) { shown[id] = v; $(id).textContent = v; } };
  const bar = (id, k) => { const v = Math.round(k * 100); if (shown[id] !== v) { shown[id] = v; $(id).style.width = v + '%'; $(id).parentElement.classList.toggle('low', v < 26); } };
  const toast = (msg, t = 3) => { $('toast').textContent = msg; $('toast').hidden = false; toastT = t; };

  function menu() {
    $('levels').innerHTML = LEVELS.map((l, i) => {
      const locked = i >= save.open, m = save.medals[i] || 0;
      return `<li><button data-level="${i}" ${locked ? 'disabled' : ''} ${i === Math.min(save.open, 6) - 1 ? 'data-first' : ''}><b>${i + 1}. ${l.name}</b><span>${locked ? 'Noch gesperrt' : m ? `${m} von 3 Schrauben, ${save.best[i]} Punkte` : 'Bereit zum Start'}</span></button></li>`;
    }).join('');
    $('easy').checked = save.easy;
  }
  function title() { mode = 'title'; world = new World(LEVELS[0], { easy: true }); world.lives = 99; bot = {}; R.demo = true; R.load(world); menu(); show('title'); $('toast').hidden = true; audio.motor(false); document.body.classList.remove('playing'); }
  function start(i) {
    cur = i; world = new World(LEVELS[i], { easy: save.easy, seed: Date.now() % 1e6 }); R.demo = false; R.load(world); mode = 'play'; show(null); clearKeys();
    document.body.classList.add('playing'); toast(`${i + 1}. ${LEVELS[i].name}: ${LEVELS[i].brief}`, 7);
    tips = i === 0 ? [['Halte → für Gas und zieh mit ↑ hoch.', w => w.p.ground && w.t > 7], ['Lass ↑ gedrückt, dann fliegst du einen Looping. Bomben wirfst du mit B, das MG feuert mit Leertaste.', w => !w.p.ground && w.p.x > 480], ['Leer? Flieg zurück und lande flach mit wenig Gas auf der Bahn. Dort wird alles aufgefüllt.', w => w.p.bombs < 4 || w.p.fuel < 45]] : [];
    if (document.activeElement) document.activeElement.blur();
  }
  function pause(on) { if (on && mode === 'play') { mode = 'pause'; audio.motor(false); show('pause'); } else if (!on && mode === 'pause') { mode = 'play'; clearKeys(); show(null); } }
  function finish(won) {
    mode = 'end'; audio.motor(false); const w = world, m = w.medals();
    const total = w.score + (won ? w.lives * 500 + (w.animalsHit ? 0 : 500) : 0);
    if (won) { save.open = Math.min(6, Math.max(save.open, cur + 2)); save.best[cur] = Math.max(save.best[cur] || 0, total); save.medals[cur] = Math.max(save.medals[cur] || 0, m); store.set(save); }
    const lastLevel = cur === 5;
    $('endTitle').textContent = !won ? 'Alle Kisten zerlegt' : lastLevel ? 'Der Große Kessel ist aus' : 'Sauber gelandet';
    $('endText').textContent = !won ? 'Der Mechaniker nagelt schon die nächste zusammen. Versuch es noch einmal.' : lastLevel ? 'Das Blechregiment rostet friedlich vor sich hin. Die Schafe danken.' : 'Alle Ziele zerstört und heil zu Hause.';
    const rows = [['Treffer', w.score]]; if (won) rows.push([`Gerettete Maschinen (${w.lives})`, w.lives * 500], [w.animalsHit ? `Getroffene Tiere: ${w.animalsHit}` : 'Kein Tier getroffen', w.animalsHit ? 0 : 500], ['Gesamt', total]);
    $('endRows').innerHTML = rows.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('');
    $('endMedals').innerHTML = won ? [0, 1, 2].map(i => `<i class="${i < m ? 'on' : ''}"></i>`).join('') : ''; $('endMedals').setAttribute('aria-label', won ? `${m} von 3 Schrauben` : '');
    $('next').textContent = !won ? 'Noch einmal' : lastLevel ? 'Zum Hauptmenü' : 'Nächster Einsatz';
    $('next').onclick = () => !won ? start(cur) : lastLevel ? title() : start(cur + 1);
    show('end');
  }

  function clearKeys() { for (const k in keys) keys[k] = false; }
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    audio.unlock();
    if (isKey(e, 'M') && !e.repeat) { mute(!save.mute); return; }
    if ((isKey(e, 'P') || e.key === 'Escape') && !e.repeat) { pause(mode === 'play'); return; }
    if (mode === 'play' && keyOf(e)) { keys[keyOf(e)] = true; e.preventDefault(); }
  });
  addEventListener('keyup', e => { if (keyOf(e)) keys[keyOf(e)] = false; });
  addEventListener('blur', () => { clearKeys(); pause(true); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); });
  addEventListener('pointerdown', () => audio.unlock());
  for (const b of document.querySelectorAll('[data-key]')) {
    const on = v => e => { e.preventDefault(); keys[b.dataset.key] = v; b.classList.toggle('on', v); if (v && b.setPointerCapture) try { b.setPointerCapture(e.pointerId); } catch (x) { /* egal */ } };
    b.addEventListener('pointerdown', on(true)); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, on(false)); b.addEventListener('contextmenu', e => e.preventDefault());
  }
  function mute(m) { save.mute = m; store.set(save); audio.mute(m); $('mute').textContent = m ? 'Ton an' : 'Ton aus'; }
  $('levels').addEventListener('click', e => { const b = e.target.closest('[data-level]'); if (b) { audio.unlock(); start(+b.dataset.level); } });
  $('easy').addEventListener('change', e => { save.easy = e.target.checked; store.set(save); });
  $('mute').addEventListener('click', e => { mute(!save.mute); e.currentTarget.blur(); });
  $('stop').addEventListener('click', e => { e.currentTarget.blur(); pause(mode === 'play'); });
  $('resume').onclick = () => pause(false); $('again').onclick = () => start(cur);
  for (const b of document.querySelectorAll('[data-title]')) b.addEventListener('click', title);

  function hud() {
    const p = world.p;
    bar('fuel', p.fuel / MAX.fuel); bar('hull', p.hull / MAX.hull); bar('ammo', p.ammo / MAX.ammo); bar('speed', Math.min(1, p.v / 180)); bar('thr', p.thr);
    set('bombs', String(Math.floor(p.bombs))); set('lives', String(Math.max(0, world.lives))); set('score', String(world.score)); set('left', String(world.targetsLeft));
    set('wind', Math.abs(world.wind) < 4 ? 'still' : (world.wind > 0 ? '→ ' : '← ') + Math.round(Math.abs(world.wind))); R.map($('map'));
  }
  const SAY = { stall: ['Strömungsabriss! Nase runter und Gas geben.', 2.5], edge: ['Gewitterfront, hier geht es nicht weiter.', 2], allclear: ['Alle Ziele zerstört. Flieg nach Hause und lande!', 6], boil: ['Der Koloss kocht über. Weg da!', 2], crow: ['Eine Rostkrähe ist gestartet.', 2.5], down: ['Getroffen, die Kiste geht runter!', 2], animal: ['Das war ein Tier. Minus 200 Punkte.', 2.5], bossdown: ['Der Große Kessel ist geplatzt!', 4] };

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now;
    if (mode === 'play' || mode === 'title') {
      acc += dt;
      while (acc >= 1 / 60) {
        acc -= 1 / 60; world.step(1 / 60, mode === 'title' ? KK.botInput(world, bot) : keys); R.tick(1 / 60);
        if (world.events.length) { R.events(world.events); if (mode === 'play') for (const e of world.events) { audio.play(e, world.p.x); if (SAY[e.t]) toast(...SAY[e.t]); } world.events.length = 0; }
        if (mode === 'title' && (world.phase === 'won' || world.phase === 'lost')) { world = new World(LEVELS[0], { easy: true }); world.lives = 99; bot = {}; R.load(world); }
        if (mode === 'play') {
          if (toastT > 0 && (toastT -= 1 / 60) <= 0) $('toast').hidden = true;
          if (toastT <= 0 && tips.length && tips[0][1](world)) toast(tips.shift()[0], HINT); else if (tips.length > 2 && !world.p.ground) tips.shift();
          if (world.phase === 'won' || world.phase === 'lost') { finish(world.phase === 'won'); break; }
        }
      }
      if (mode === 'play') audio.motor(!world.p.dead, world.p.thr, world.p.v);
    }
    R.draw(); hud();
  }
  new ResizeObserver(() => { R.resize(); }).observe($('stage'));
  R.resize(); mute(save.mute); title(); requestAnimationFrame(frame);
  KK.debug = { get world() { return world; }, get mode() { return mode; }, start, title, R };
})();
