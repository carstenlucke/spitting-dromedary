# Spitting Dromedary

Ein Doppeldecker-Spiel für den Browser im Geist der seitlich scrollenden DOS-Flugspiele der 80er.
Der Einsatz führt durch zehn Zeitalter, von den Dinosauriern über 1917 bis ins Jahr 1.000.000. Die Grafik ist an Plakatdrucke angelehnt.
Name, Grafik, Level, Figuren und Töne sind eigenständig; es enthält keinen Code und keine Inhalte anderer Spiele.

## Starten

`index.html` im Browser öffnen. Es gibt keine Abhängigkeiten und keinen Build-Schritt.
Nur die Schriften kommen von Google Fonts; ohne Netz greifen Ersatzschriften.

## Steuerung

| Taste | Wirkung |
|---|---|
| ↑ / ↓ (W / S) | Nase hoch / runter, gehalten: Looping (mit der Option „Steuerknüppel“ in den Einstellungen und im Pausenmenü vertauscht) |
| ← / → (A / D) | Gas in Flugrichtung, sonst bremsen |
| Leertaste | Maschinengewehr |
| B, X oder Umschalt | Bombe |
| P oder Esc | Pause |
| M | Ton an / aus |

Auf Touch-Geräten erscheinen Schaltflächen.

## Regeln

- Alle Hauptziele zerstören (rote Punkte auf der Karte), dann auf der eigenen Bahn landen.
- Auf der Bahn stehen füllt Treibstoff, Munition, Bomben und Rumpf auf.
- Zum Landen: wenig Gas, flacher Winkel.
- Mit leerem Tank bleibt nur ein kurzer Gleitflug, auch für Flugschüler. Vorher erscheint eine Warnung.
- Feindliche Flieger hängen an einem Gebäude des Levels, etwa der Burg oder der Flugzeughalle. Ist es zerstört, kommen keine mehr.
- Panzerloks und Stelzenpanzer kochen schwer beschädigt über und explodieren kurz darauf samt Umgebung.
- Getroffene Tiere kosten 200 Punkte und eine der drei Schrauben.
- Die zehn besten Ergebnisse je Level stehen mit Name in der Bestenliste. Sie wird nur im Browser gespeichert (`localStorage`).

## Level

| Nr. | Level | Zeit | Besonderheit |
|---|---|---|---|
| 1 | Farnsumpf | vor 68 Mio. Jahren | Vulkan wirft Brocken in die Flugbahn |
| 2 | Elefantenpass | 218 v. Chr. | Elefanten laufen ohne Turm friedlich davon |
| 3 | Burg Zinnenstein | 1347 | Lindwurm speit Feuer |
| 4 | Kesselwerk | 1871 | Panzerloks pendeln auf Schienen |
| 5 | Kamelwiese | 1917 | Luftkampf gegen Doppeldecker |
| 6 | Lampenwald | 1943 | Nachtflug mit Scheinwerfern |
| 7 | Radargipfel | 1983 | Radarkuppel lenkt Raketen und ruft Flieger |
| 8 | Schwarmfeld | 2061 | Drohnenschwarm hängt an den Rechenzentren |
| 9 | Stelzenmond | 3177 | Schirmtürme machen ihre Umgebung unverwundbar |
| 10 | Das letzte Tor | Jahr 1.000.000 | Endgegner Chronosaurier |

## Aufbau

| Datei | Inhalt |
|---|---|
| `js/levels.js` | Die zehn Level als Daten: Gelände, Wind, Gegner, Flieger, Positionen |
| `js/world.js` | Simulation und Regeln, ohne DOM; Flugwerte in `PHYS`, Bodenfiguren in `TYPES`, Flieger in `FLYERS`, Geschosse in `SHOTS` |
| `js/bot.js` | Autopilot für die Tests |
| `js/sprites.js` | Figuren als Formenlisten mit Tonwerten statt Farben |
| `js/render.js` | Darstellung; Druckfarben je Zeitalter in `THEMES`, Figurengröße in `Z`, Bildausschnitt in `VIEW` |
| `js/audio.js` | Erzeugte Töne (Web Audio) |
| `js/chart.js` | Levelauswahl als Flugkarte: Kartenbild, Route, Stationen im Quer- und Hochformat, Losfliegen-Banner und Telegrammstempel |
| `js/scores.js` | Bestenliste je Level: Einsortieren, Namen bereinigen |
| `js/main.js` | Eingabe, Menüs, Bildschleife |

## Tests

`node --test tests/` prüft Flugverhalten, Regeln und Bestenliste und lässt den Autopiloten jedes Level durchspielen.
