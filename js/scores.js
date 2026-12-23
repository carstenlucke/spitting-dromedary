/* Bestenliste: je Level die zehn besten Ergebnisse, ohne DOM und ohne Speicherzugriff. */
(function (root) {
  'use strict';
  const KK = root.KK = root.KK || {};
  const SIZE = 10, NAME = 14, NOBODY = 'Ohne Name';
  const cleanName = s => Array.from(String(s == null ? '' : s).replace(/\s+/g, ' ').trim()).slice(0, NAME).join('').trim();
  // Trägt entry = { n: Name, p: Punkte, e: Flugschüler, id } ein und liefert den Platz ab 1, oder 0, wenn es nicht reicht.
  // Bei gleicher Punktzahl bleibt das ältere Ergebnis vorn.
  function addScore(list, entry) {
    if (!(entry.p > 0)) return 0;
    let i = list.findIndex(o => o.p < entry.p); if (i < 0) i = list.length;
    if (i >= SIZE) return 0;
    list.splice(i, 0, entry); list.length = Math.min(list.length, SIZE);
    return i + 1;
  }
  // Übernimmt den Fortschritt aus dem gespeicherten Stand, den ein zweiter Tab inzwischen geändert haben kann.
  // Einstellungen bleiben, wie dieser Tab sie anzeigt.
  function adoptProgress(save, stored) {
    for (const k of ['open', 'best', 'medals', 'scores']) if (stored && stored[k]) save[k] = stored[k];
    return save;
  }
  Object.assign(KK, { addScore, adoptProgress, cleanName, SCORE_SIZE: SIZE, NAME_MAX: NAME, NOBODY });
})(typeof window === 'undefined' ? globalThis : window);
