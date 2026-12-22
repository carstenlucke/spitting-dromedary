/* Kampagne: sechs Landschaften. Alle x-Werte sind Weltpixel, die Basis liegt immer bei 100–400. */
(function (root) {
  'use strict';
  const KK = root.KK = root.KK || {};

  KK.LEVELS = [
    {
      name: 'Rübenacker', width: 2600, seed: 11, amp: 14, scenery: 'farm', wind: 0, night: false,
      brief: 'Das Blechregiment hat zwischen den Rüben fünf Stellungen aufgebaut. Räum sie weg, aber lass die Schafe in Ruhe.',
      planes: { total: 0, max: 0 },
      items: [['sheep', 620], ['sheep', 650], ['sheep', 675], ['hut', 860], ['soldier', 910], ['soldier', 940], ['truck', 1100],
        ['hut', 1290], ['cow', 1420], ['cow', 1455], ['soldier', 1560], ['soldier', 1580], ['factory', 1700], ['truck', 1820],
        ['radio', 1980], ['soldier', 2040], ['sheep', 2180], ['sheep', 2210], ['hut', 2360]]
    },
    {
      name: 'Mühlental', width: 3200, seed: 23, amp: 30, scenery: 'mill', wind: 0, night: false,
      brief: 'Erste Flakstellungen und ein Krähennest. Aus dem Nest starten feindliche Flieger, bis du es zerstörst.',
      planes: { total: 4, max: 1 },
      items: [['cow', 640], ['cow', 680], ['hut', 900], ['flak', 980], ['soldier', 1030], ['soldier', 1060], ['tank', 1240],
        ['factory', 1450], ['sheep', 1580], ['sheep', 1610], ['flak', 1760], ['radio', 1860], ['truck', 1960], ['soldier', 2030],
        ['soldier', 2050], ['tank', 2200], ['hut', 2380], ['cow', 2500], ['flak', 2620], ['nest', 2760], ['soldier', 2850], ['hut', 2960]]
    },
    {
      name: 'Windküste', width: 3400, seed: 37, amp: 22, scenery: 'coast', wind: 34, night: false,
      brief: 'Böen schieben dich vom Kurs, Möwen kreuzen die Bahn. Hol die Spähballons vom Himmel.',
      planes: { total: 5, max: 1 }, flocks: 3,
      items: [['sheep', 600], ['balloon', 820], ['flak', 900], ['hut', 1010], ['soldier', 1070], ['soldier', 1090], ['balloon', 1300],
        ['tank', 1420], ['tank', 1500], ['radio', 1660], ['flak', 1780], ['cow', 1880], ['cow', 1910], ['balloon', 2060], ['factory', 2220],
        ['truck', 2350], ['flak', 2460], ['soldier', 2520], ['soldier', 2545], ['balloon', 2700], ['nest', 2860], ['tank', 3020], ['hut', 3160]]
    },
    {
      name: 'Rostwüste', width: 3800, seed: 41, amp: 34, scenery: 'desert', wind: 14, night: false,
      brief: 'Hier stapfen die Blechkolosse. Schwer beschädigt kochen sie über und reißen alles in der Nähe mit.',
      planes: { total: 6, max: 2 },
      items: [['cow', 620], ['tank', 860], ['tank', 940], ['soldier', 1010], ['soldier', 1030], ['robot', 1220], ['hut', 1290], ['flak', 1440],
        ['truck', 1540], ['truck', 1590], ['robot', 1780], ['factory', 1900], ['flak', 2040], ['cow', 2150], ['cow', 2180], ['tank', 2300],
        ['robot', 2480], ['radio', 2590], ['soldier', 2660], ['soldier', 2685], ['soldier', 2710], ['flak', 2830], ['nest', 2980], ['robot', 3170],
        ['tank', 3300], ['factory', 3480]]
    },
    {
      name: 'Eulengrat', width: 4000, seed: 59, amp: 46, scenery: 'alps', wind: 10, night: true,
      brief: 'Nachtflug zwischen Felsgipfeln. Wer im Scheinwerfer hängt, den trifft die Flak. Schieß die Lampen zuerst aus.',
      planes: { total: 7, max: 2 }, flocks: 2,
      peaks: [[1150, 130, 150], [2020, 170, 170], [2980, 140, 150]],
      items: [['sheep', 600], ['sheep', 630], ['light', 800], ['flak', 870], ['hut', 950], ['tank', 1360], ['light', 1470], ['flak', 1540],
        ['factory', 1660], ['robot', 1780], ['soldier', 2230], ['soldier', 2250], ['light', 2330], ['flak', 2400], ['radio', 2490], ['balloon', 2600],
        ['robot', 2720], ['light', 3180], ['flak', 3240], ['flak', 3310], ['nest', 3430], ['robot', 3580], ['tank', 3700], ['factory', 3830]]
    },
    {
      name: 'Kesselwerk', width: 4200, seed: 71, amp: 18, scenery: 'works', wind: 18, night: false,
      brief: 'Das Hauptwerk. Am Ende wartet der Große Kessel. Bomben in seinen Schornstein tun ihm am meisten weh.',
      planes: { total: 9, max: 2 },
      items: [['cow', 600], ['tank', 820], ['tank', 890], ['flak', 980], ['hut', 1070], ['soldier', 1130], ['soldier', 1150], ['robot', 1320],
        ['factory', 1460], ['flak', 1580], ['balloon', 1700], ['truck', 1800], ['tank', 1900], ['robot', 2060], ['nest', 2220], ['flak', 2350],
        ['soldier', 2420], ['soldier', 2440], ['soldier', 2460], ['factory', 2600], ['radio', 2720], ['balloon', 2830], ['robot', 2960], ['flak', 3080],
        ['tank', 3180], ['factory', 3340], ['flak', 3470], ['boss', 3800]]
    }
  ];
})(typeof globalThis !== 'undefined' ? globalThis : window);
