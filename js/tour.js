/* Stadionreise: zweite Welt neben der Zeitreise, eine Karte je Etappe. Jede Etappe steht vollständig in einer Datei unter js/etappen und meldet sich mit KK.stage an.
   Level wie in levels.js, die Basis liegt bei 100–400. Dazu stadion: id aus stadia, x0 bis x1 ist der ebene Bauplatz, sw die Breite einer Seitentribüne.
     rasen: der Rasen ist die Bahn der Basis, dann fehlen rechts die Tribüne und links das Häuschen. fans: 'choreo' zeigt die Figur bild.
   items: bei Ballons steht als dritter Wert die Höhe über dem Boden. Jedes Level mit stadion wirft Fußbälle statt Bomben. */
(function (root) {
  'use strict';
  const KK = root.KK = root.KK || {};
  // Etappen in Reisefolge. first und count: ihre Level in levels; ohne count ist die Etappe noch nicht gebaut
  const stages = [{ id: 'deutschland', land: 'Deutschland, Niederlande' }, { id: 'england', land: 'England' }, { id: 'frankreich', land: 'Frankreich' }, { id: 'iberien', land: 'Portugal, Spanien' }, { id: 'italien', land: 'Italien' }, { id: 'finale', land: 'Finale in München' }];
  const levels = [];                                               // alle Level der Reise hintereinander, gefüllt von stage()
  /* levels: Level der Etappe, stadia: Stadien (siehe stadium.js), themes: Kulissen (siehe THEMES in render.js), end: Satz nach dem letzten Stadion,
     map: Karte der Etappe (siehe tourmap.js) */
  function stage(id, { levels: own, stadia, themes, map, end }) {
    const s = stages.find(q => q.id === id); Object.assign(s, { own, map, end }); Object.assign(KK.STADIA, stadia); Object.assign(KK.THEMES, themes);
    levels.length = 0; for (const q of stages) if (q.own && q.own.length) { q.first = levels.length; q.count = q.own.length; levels.push(...q.own); }
  }
  const stageOf = i => stages.find(s => s.count && i >= s.first && i < s.first + s.count);
  Object.assign(KK, { TOUR: { levels, stages, stageOf }, stage });
})(typeof globalThis !== 'undefined' ? globalThis : window);
