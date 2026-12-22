# Spitting Dromedary

Ein Doppeldecker-Spiel für den Browser im Geist der seitlich scrollenden DOS-Flugspiele der 80er.
Name, Grafik, Level, Figuren und Töne sind eigenständig; es enthält keinen Code und keine Inhalte anderer Spiele.

## Starten

`index.html` im Browser öffnen. Es gibt keine Abhängigkeiten und keinen Build-Schritt.
Nur die Schrift kommt von Google Fonts; ohne Netz greift eine Ersatzschrift.

## Steuerung

| Taste | Wirkung |
|---|---|
| ↑ / ↓ (W / S) | Nase hoch / runter, gehalten: Looping |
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
- Krähennest zerstören, dann starten keine feindlichen Flieger mehr.
- Blechkolosse kochen schwer beschädigt über und explodieren kurz darauf samt Umgebung.
- Getroffene Tiere kosten 200 Punkte und eine der drei Schrauben.

## Aufbau

| Datei | Inhalt |
|---|---|
| `js/levels.js` | Die sechs Level als Daten: Gelände, Wind, Gegner, Positionen |
| `js/world.js` | Simulation und Regeln, ohne DOM; Flugwerte in `PHYS`, Gegnerwerte in `TYPES` |
| `js/bot.js` | Autopilot für Startbild und Tests |
| `js/sprites.js`, `js/render.js` | Pixelgrafik und Darstellung |
| `js/audio.js` | Erzeugte Töne (Web Audio) |
| `js/main.js` | Eingabe, Menüs, Bildschleife |

## Tests

`node --test tests/` prüft Flugverhalten und Regeln und lässt den Autopiloten jedes Level durchspielen.
