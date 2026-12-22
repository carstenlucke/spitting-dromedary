/* Kampagne: zehn Zeitalter. Alle x-Werte sind Welteinheiten, die Basis liegt immer bei 100–400.
   planes: Flieger des Levels; sie starten bei einem Gebäude vom Typ „from“ (edge: sie kommen vom Kartenrand), solange eines davon steht. */
(function (root) {
  'use strict';
  const KK = root.KK = root.KK || {};
  // Gruppe gleicher Figuren mit festem Abstand
  const row = (type, x, n, gap = 15) => Array.from({ length: n }, (_, i) => [type, x + i * gap]);

  KK.LEVELS = [
    {
      name: 'Farnsumpf', year: 'vor 68 Mio. Jahren', width: 2700, seed: 11, amp: 14, scenery: 'farn', wind: 0, volcano: { x: 1560 },
      brief: 'Räum Gelege, Knochenlager und die großen Räuber weg. Der Vulkan wirft Brocken, und der Langhals ist friedlich.',
      planes: { types: ['ptero'], total: 2, max: 1, from: 'ribs', say: 'Ein Flugsaurier steigt auf.' },
      items: [...row('raptor', 640, 2, 34), ['eggs', 820], ['raptor', 950], ['trike', 1080], ['sauro', 1270], ['spitter', 1470], ['eggs', 1640],
        ...row('raptor', 1730, 2, 34), ['trex', 1930], ['spitter', 2110], ['ribs', 2260], ['trike', 2400], ['eggs', 2540]]
    },
    {
      name: 'Elefantenpass', year: '218 v. Chr.', width: 3200, seed: 23, amp: 30, scenery: 'antike', wind: 0, peaks: [[1700, 110, 170]],
      brief: 'Triff den Turm auf dem Elefanten, dann läuft das Tier friedlich davon. Von den Wachtürmen springen Flügelmänner.',
      planes: { types: ['icarus'], total: 5, max: 2, from: 'wtower', say: 'Ein Flügelmann ist gesprungen.' },
      items: [...row('dromedar', 610, 2, 45), ...row('legion', 800, 3), ['temple', 960], ['onager', 1120], ['chariot', 1260], ['wtower', 1430],
        ...row('legion', 1950, 2), ['elephant', 2080], ['onager', 2240], ['wtower', 2400], ...row('sheep', 2520, 2, 28), ['chariot', 2650], ['elephant', 2800],
        ...row('legion', 2920, 2), ['temple', 3070]]
    },
    {
      name: 'Burg Zinnenstein', year: '1347', width: 3400, seed: 31, amp: 26, scenery: 'mittelalter', wind: 20,
      brief: 'In der Burg haust ein Lindwurm, der Feuer nach vorn speit. Fällt die Burg, kommt keiner mehr nach.',
      planes: { types: ['dragon'], total: 3, max: 1, from: 'castle', say: 'Der Lindwurm fliegt aus!' }, flocks: 2,
      items: [...row('sheep', 600, 2, 30), ['tent', 800], ['tent', 850], ...row('archer', 925, 2), ['knight', 1060], ['treb', 1240], ['tent', 1420],
        ['knight', 1560], ['knight', 1640], ...row('archer', 1760, 2), ['cow', 1890], ['cow', 1930], ['treb', 2060], ['tent', 2210], ['tent', 2260], ['archer', 2340],
        ['knight', 2460], ['treb', 2630], ['castle', 2860], ...row('archer', 2960, 2), ['knight', 3080], ['tent', 3230]]
    },
    {
      name: 'Kesselwerk', year: '1871', width: 3600, seed: 41, amp: 12, scenery: 'dampf', wind: 14, rails: [[1480, 2880]],
      brief: 'Panzerloks pendeln auf den Schienen. Schwer beschädigt kochen sie über und reißen alles in der Nähe mit.',
      planes: { types: ['airship'], total: 3, max: 1, from: 'mill', every: 14, say: 'Ein Luftschiff legt ab.' },
      items: [...row('cow', 600, 2, 36), ...row('kepi', 780, 2), ['house', 880], ['cannon', 1000], ['balloon', 1120], ['house', 1240], ...row('kepi', 1330, 2),
        ['mill', 1660], ['loco', 1800], ['cannon', 2050], ...row('kepi', 2130, 2), ['mill', 2330], ['balloon', 2470], ['loco', 2560], ['cannon', 2960], ['house', 3060],
        ['balloon', 3180], ...row('kepi', 3260, 3), ['mill', 3440]]
    },
    {
      name: 'Kamelwiese', year: '1917', width: 3800, seed: 37, amp: 28, scenery: 'weltkrieg', wind: 26,
      brief: 'Deine eigene Zeit: Hier fliegen die Gegner so gut wie du. Hol die Drachenballons vom Himmel und zerstöre die Hallen.',
      planes: { types: ['crow'], total: 6, max: 2, from: 'hangar', say: 'Ein feindlicher Doppeldecker startet.' }, flocks: 3,
      items: [...row('cow', 610, 2, 36), ['kite', 830], ['flak17', 930], ...row('brodie', 1010, 2), ['ruin', 1130], ['truck', 1270], ['rhomb', 1420],
        ['kite', 1560], ['flak17', 1690], ['hangar', 1830], ...row('brodie', 1930, 3), ['truck', 2060], ['rhomb', 2210], ['ruin', 2370], ['flak17', 2480],
        ...row('sheep', 2590, 2, 30), ['kite', 2740], ['rhomb', 2880], ['flak17', 3010], ...row('brodie', 3080, 2), ['hangar', 3220], ['truck', 3350], ['ruin', 3480], ['kite', 3640]]
    },
    {
      name: 'Lampenwald', year: '1943', width: 4000, seed: 59, amp: 40, scenery: 'nacht', wind: 10, night: true, peaks: [[2060, 130, 170]],
      brief: 'Nachtflug. Wer im Scheinwerfer hängt, den trifft die Flak. Schieß die Lampen zuerst aus.',
      planes: { types: ['mono'], total: 6, max: 2, from: 'hangar', say: 'Ein Eindecker ist in der Luft.' }, flocks: 1,
      items: [...row('sheep', 600, 2, 30), ['search', 800], ['flak17', 880], ['radar', 990], ...row('helm', 1080, 2), ['half', 1190], ['bunker', 1350], ['search', 1480], ['flak17', 1560],
        ['panzer', 1720], ['radar', 1840], ...row('helm', 2280, 2), ['search', 2380], ['flak17', 2460], ['hangar', 2590], ['panzer', 2740], ['half', 2870], ['bunker', 3010],
        ['search', 3140], ['flak17', 3210], ...row('helm', 3290, 3), ['radar', 3420], ['panzer', 3560], ['flak17', 3690], ['bunker', 3820]]
    },
    {
      name: 'Radargipfel', year: '1983', width: 4100, seed: 67, amp: 42, scenery: 'kalt', wind: 18, peaks: [[1380, 130, 170], [2620, 145, 170]],
      brief: 'Die Radarkuppel lenkt Raketen und ruft Flieger. Steht sie nicht mehr, bleibt beides aus.',
      planes: { types: ['heli', 'jet'], total: 7, max: 2, from: 'radome', edge: true, say: 'Feindliche Flieger im Anflug.' }, flocks: 1,
      items: [...row('sheep', 600, 3, 28), ['mast', 800], ...row('gi', 880, 2), ['panzer', 980], ['sam', 1110], ['silo', 1630], ...row('gi', 1730, 2), ['sam', 1840], ['mast', 1960],
        ['panzer', 2080], ['silo', 2220], ['sam', 2360], ...row('gi', 2860, 3), ['panzer', 2980], ['sam', 3110], ['radome', 3260], ['mast', 3370], ['panzer', 3490], ['sam', 3620], ['silo', 3760], ['mast', 3920]]
    },
    {
      name: 'Schwarmfeld', year: '2061', width: 4200, seed: 71, amp: 16, scenery: 'morgen', wind: 24,
      brief: 'Rechenzentren steuern den Drohnenschwarm. Fällt das letzte, stürzen alle Drohnen ab.',
      planes: { types: ['drone'], total: 26, max: 5, from: 'data', every: 2.6 },
      items: [...row('sheep', 600, 3, 28), ['dish', 800], ['laser', 900], ...row('exo', 970, 2), ['quad', 1080], ['hauler', 1210], ['data', 1370], ['laser', 1500], ['quad', 1630],
        ['dish', 1770], ...row('exo', 1860, 3), ['hauler', 2000], ['laser', 2120], ['quad', 2260], ['quad', 2360], ['dish', 2500], ['laser', 2620], ['data', 2780], ...row('exo', 2890, 2),
        ['hauler', 3020], ['quad', 3150], ['laser', 3290], ['dish', 3420], ['quad', 3560], ...row('exo', 3660, 3), ['laser', 3780], ['data', 3950]]
    },
    {
      name: 'Stelzenmond', year: '3177', width: 4300, seed: 83, amp: 24, scenery: 'sterne', wind: 0,
      brief: 'Unter dem Schild eines Schirmturms ist alles unverwundbar. Bombardiere zuerst den Turm, dann den Rest.',
      planes: { types: ['ringer'], total: 8, max: 2, from: 'spire', say: 'Ein Ringjäger hat abgelegt.' },
      items: [...row('moonsheep', 600, 3, 30), ['pod', 800], ...row('exo', 880, 2), ['ion', 980], ['roller', 1120], ['pod', 1290], ['shield', 1370], ['ion', 1450], ['spire', 1620],
        ['crab', 1820], ...row('exo', 1950, 3), ['roller', 2080], ['ion', 2240], ['shield', 2350], ['crab', 2430], ['pod', 2620], ['roller', 2760], ['spire', 2920], ...row('exo', 3020, 2),
        ['crab', 3160], ['ion', 3320], ['roller', 3450], ['pod', 3610], ['shield', 3700], ['spire', 3790], ['ion', 3890], ['crab', 4080]]
    },
    {
      name: 'Das letzte Tor', year: 'Jahr 1.000.000', width: 4400, seed: 97, amp: 18, scenery: 'ende', wind: 16, night: true,
      brief: 'Hinter den Stundentoren wartet der Chronosaurier. Bomben auf den glühenden Kern in seinem Rücken tun ihm am meisten weh.',
      planes: { types: ['cube'], total: 9, max: 2, from: 'gate', say: 'Ein Schwebewürfel löst sich aus dem Tor.' },
      items: [...row('moonsheep', 600, 2, 32), ...row('hood', 800, 3), ['monolith', 920], ['lance', 1040], ['orb', 1160], ['gate', 1320], ['orb', 1470], ['lance', 1590], ...row('hood', 1680, 3),
        ['monolith', 1810], ['orb', 1940], ['lance', 2070], ['monolith', 2200], ['orb', 2340], ['gate', 2500], ...row('hood', 2610, 4), ['lance', 2750], ['orb', 2880], ['monolith', 3010],
        ['lance', 3150], ['orb', 3280], ...row('hood', 3380, 3), ['lance', 3520], ['chrono', 3950]]
    }
  ];
})(typeof globalThis !== 'undefined' ? globalThis : window);
