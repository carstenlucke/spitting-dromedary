/* Bestenliste: je Level die zehn besten Ergebnisse, ohne DOM und ohne Speicherzugriff. */
(function (root) {
  'use strict';
  const KK = root.KK = root.KK || {};
  const SIZE = 10, NAME = 14, NOBODY = 'Ohne Name';
  const cleanName = s => Array.from(String(s == null ? '' : s).replace(/\s+/g, ' ').trim()).slice(0, NAME).join('').trim();
  // Die id beginnt mit dem Zeitpunkt in ms; Einträge ohne lesbaren Zeitpunkt gelten als älter als der neue.
  const bornAt = o => parseInt(o.id, 10);
  // Trägt entry = { n: Name, p: Punkte, e: Flugschüler, id } ein und liefert den Platz ab 1, oder 0, wenn es nicht reicht.
  // Bei gleicher Punktzahl bleibt das ältere Ergebnis vorn, auch wenn es erst beim Zusammenführen nachgetragen wird.
  function addScore(list, entry) {
    if (!(entry.p > 0)) return 0;
    let i = list.findIndex(o => o.p < entry.p || (o.p === entry.p && bornAt(o) > bornAt(entry))); if (i < 0) i = list.length;
    if (i >= SIZE) return 0;
    list.splice(i, 0, entry); list.length = Math.min(list.length, SIZE);
    return i + 1;
  }
  // Führt den Fortschritt mit dem gespeicherten Stand zusammen: Den kann ein zweiter Tab inzwischen geändert haben,
  // und er ist veraltet, wenn das letzte Speichern scheiterte. Einstellungen bleiben, wie dieser Tab sie anzeigt.
  // renamed: ids der Einträge, deren Namen dieser Tab geändert, aber noch nicht gespeichert hat.
  function adoptProgress(save, stored, renamed = new Set()) {
    if (!stored) return save;
    save.open = Math.max(save.open, stored.open || 0);
    for (const k of ['best', 'medals']) for (const [i, v] of Object.entries(stored[k] || {})) save[k][i] = Math.max(save[k][i] || 0, v || 0);
    for (const [i, list] of Object.entries(stored.scores || {})) {
      if (!Array.isArray(list)) continue;
      for (const o of Array.isArray(save.scores[i]) ? save.scores[i] : []) {
        if (!o.id) continue;                                         // alte Einträge ohne id stammen immer aus dem Speicher
        const twin = list.find(s => s.id === o.id);
        if (!twin) addScore(list, o); else if (renamed.has(o.id)) twin.n = o.n;
      }
      save.scores[i] = list;
    }
    return save;
  }
  Object.assign(KK, { addScore, adoptProgress, cleanName, SCORE_SIZE: SIZE, NAME_MAX: NAME, NOBODY });
})(typeof window === 'undefined' ? globalThis : window);
