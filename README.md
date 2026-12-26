# Spitting Dromedary

[![Plakat: Ein Dromedar mit Fliegerhaube fliegt einen Doppeldecker und feuert mit dem MG, darunter ein Planet mit zehn Zeitaltern](site/poster.jpg)](https://carstenlucke.github.io/spitting-dromedary/)

**[Im Browser spielen](https://carstenlucke.github.io/spitting-dromedary/)**

Ein Doppeldecker-Spiel für den Browser im Geist der seitlich scrollenden DOS-Flugspiele der 80er.
Der Einsatz führt durch zehn Zeitalter, von den Dinosauriern über 1917 bis ins Jahr 1.000.000. Die Grafik ist an Plakatdrucke angelehnt.
Name, Grafik, Level, Figuren und Töne sind eigenständig; es enthält keinen Code und keine Inhalte anderer Spiele.

## Starten

`index.html` im Browser öffnen. Es gibt keine Abhängigkeiten, und das Spiel braucht keinen Build-Schritt.
Die Schriften liegen in `fonts/` (SIL Open Font License), es wird nichts nachgeladen.

## Steuerung

| Taste | Wirkung |
|---|---|
| ↑ / ↓ (W / S) | Nase hoch / runter, gehalten: Looping (mit der Option „Steuerknüppel“ in den Einstellungen und im Pausenmenü vertauscht) |
| ← / → (A / D) | Gas in Flugrichtung, sonst bremsen |
| Leertaste | Maschinengewehr |
| B, X oder Umschalt | Bombe |
| C oder R | Rolle, wenn eine Rolltaste gewählt ist |
| P oder Esc | Pause |
| M | Ton an / aus (die Menümusik lässt sich in den Einstellungen einzeln abschalten) |

Auf Touch-Geräten erscheinen Schaltflächen.

### Rolle nach dem Looping

Auf dem Rücken wirken ↑ und ↓ umgekehrt, bis die Maschine sich aufrichtet. Wann das geschieht, legt eine Einstellung fest. Sie gilt ab dem nächsten Start eines Levels.

| Einstellung | Wirkung |
|---|---|
| Wie bisher (Vorgabe) | Die Maschine rollt nach 0,28 Sekunden ohne Höhenruder von selbst |
| Rolltaste | Sie rollt nur auf Tastendruck; auf dem Rücken lässt sich nicht landen |
| Rolltaste mit Netz | Sie rollt auf Tastendruck, sonst nach 1,2 Sekunden ohne Höhenruder |

### Dogfight

Auf der Karte im Hauptmenü öffnet das rot-blaue Bild „Dogfight“ das Duell Dromedar gegen Lama, allein gegen den Computer (drei Stärken) oder zu zweit an einem Rechner. Die Kulisse ist aus allen zehn Zeitaltern wählbar, auch aus noch gesperrten Leveln.

- Beide fliegen dasselbe Flugzeug mit unbegrenzter Munition. Es gibt keine Bomben, keinen Treibstoffverbrauch und keine Bahn: Jede Bodenberührung ist ein Absturz.
- Wer zuerst 3 oder 5 Abschüsse hat, gewinnt. Wer abstürzt, schenkt dem anderen den Punkt. Bei einem Zusammenstoß bekommt niemand einen. Steht es am Ziel unentschieden, weil beide zugleich abgeschossen werden, geht es weiter, bis einer führt.
- Nach dem Neustart flackert ein Flugzeug zwei Sekunden lang und kann nicht getroffen werden.
- „Flugschüler“ verhindert auch hier den Strömungsabriss. Den halben Schaden gibt es nur gegen den Computer.

| Zu zweit | Dromedar | Lama |
|---|---|---|
| Nase, Gas | W A S D | Pfeiltasten |
| Maschinengewehr | Leertaste | Enter |
| Rolle, wenn eine Rolltaste gewählt ist | C oder R | Rechte Umschalttaste |

Ein einzelner Controller steuert das Lama. Sind es zwei, steuert der erste das Dromedar.

### Stadionreise

Das runde Bild „Stadionreise“ auf der Karte öffnet die zweite Welt: eine Rundreise durch große Fußballstadien mit einer Papierkarte je Etappe. „Zeitreise“ im Menü führt zurück. Beide Reisen haben eigene Freischaltungen, Bestwerte und Bestenlisten.

- Statt Bomben wirfst du Fußbälle. Triff alle Torwände und Ballkanonen, hol die Pokale vom Himmel und lande auf der eigenen Bahn. Es explodiert nichts, und das Publikum jubelt nur.
- Ballkanonen schießen zurück. Kameradrohnen schießen nicht, sind aber im Weg. Sie starten, solange ein Sendewagen steht.
- Die Reise hat sechs Etappen mit elf Stadien. Wer das letzte Stadion einer Etappe schafft, öffnet die nächste Karte. Über die Leiste der Etappen oder mit ← und → kommst du zu jeder freigeschalteten zurück.

| Nr. | Stadt | Stadion | Besonderheit |
|---|---|---|---|
| 1 | Dortmund | Signal Iduna Park | Start und Landung auf dem Rasen, Choreografie mit Dromedar |
| 2 | Köln | RheinEnergieStadion | Flutlichtspiel zwischen vier Lichttürmen |
| 3 | Amsterdam | Johan Cruijff ArenA | Seewind, Ballkanonen, offenes Dach mit zwei Bögen |
| 4 | Liverpool | Anfield | Regen, vom Wind losgerissene Regenschirme, Haupttribüne in drei Rängen |
| 5 | London | Emirates Stadium | Dämmerung, fahrende Doppeldeckerbusse als Ziele, gläserne Schüssel |
| 6 | Paris | Parc des Princes | Treppe aus Heißluftballons, Fledermausflieger, Ringautobahn unter dem Rasen |
| 7 | Lissabon | Estádio da Luz | Starker Atlantikwind, Torwand auf der Straßenbahn, Papierdrachen |
| 8 | Madrid | Santiago Bernabéu | Rollende Torwände, silberne Hülle, Einflug durch den Spalt im Dach |
| 9 | Barcelona | Camp Nou | Offene Schüssel bei Sonnenuntergang, Stoffdrachen spucken Fußbälle |
| 10 | Mailand | San Siro | Hexenkessel bei Nacht, Straßenbahn mit Ballkanone, fliegende Pizza |
| 11 | München | Allianz Arena | Finale bei Nacht, der Riesenpokal lässt sich erst zuletzt treffen |

Vereinswappen kommen nicht vor. Die Stadionnamen gehören ihren Inhabern, das Spiel steht in keiner Verbindung zu den Vereinen oder Namensgebern.

### Controller

Der Controller wird in den Bluetooth-Einstellungen des Systems gekoppelt. Im Spiel weckt ihn der erste Tastendruck.

| PlayStation | Nintendo Switch | Wirkung |
|---|---|---|
| Linker Stick, Steuerkreuz | Linker Stick, Steuerkreuz | Nase hoch / runter, Gas / Bremse |
| ✕ oder R2 | B oder ZR | Maschinengewehr |
| ○ oder R1 | A oder R | Bombe |
| △ oder L1 | X oder L | Rolle, wenn eine Rolltaste gewählt ist |
| Options | + | Pause |
| ✕ / ○ | B / A | In Menüs auswählen / zurück |

- Auf der Karte wählen links und rechts das Level, hoch führt ins Menü.
- Browser geben den Ton erst nach einem Klick oder Tastendruck auf der Tastatur frei, der Controller genügt dafür nicht.
- Der Switch Pro Controller funktioniert über Bluetooth in Firefox [derzeit nicht richtig](https://bugzilla.mozilla.org/show_bug.cgi?id=2082306), auf dem Mac gar nicht.
- Controller, die der Browser nicht in der Standardbelegung meldet, werden ignoriert.

## Regeln

- Alle Hauptziele zerstören (rote Punkte auf der Karte), dann auf der eigenen Bahn landen.
- Wenn das Flugzeug auf der Bahn steht, läuft die Bodencrew aus dem Häuschen, tankt, lädt und flickt den Rumpf. Wer früher Gas gibt, fliegt mit dem los, was schon an Bord ist.
- Nach der letzten Landung jubelt die Crew, dann ist das Level gewonnen.
- Zum Landen: wenig Gas, flacher Winkel.
- Nach dem Sieg im letzten Level läuft der Abspann. Enter, Esc oder „Überspringen“ beendet ihn, danach lässt er sich im Hauptmenü wieder ansehen.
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
| `js/version.js` | Versionsnummer des Spiels |
| `js/levels.js` | Die zehn Level als Daten: Gelände, Wind, Gegner, Flieger, Positionen |
| `js/tour.js` | Stadionreise: Reihenfolge der Etappen und ihre Anmeldung mit `KK.stage` |
| `js/etappen/` | Je Etappe eine Datei mit allem, was zu ihr gehört: Level, Stadien, Kulissen, Figuren und Kartenausschnitt |
| `js/world.js` | Simulation und Regeln, ohne DOM; Flugwerte in `PHYS`, Rolle nach dem Looping in `ROLLS`, Bodenfiguren in `TYPES`, Flieger in `FLYERS`, Geschosse in `SHOTS` |
| `js/duel.js` | Dogfight: zwei Piloten auf der Flugphysik aus `world.js`, Punkte und der Computer als Gegner (Stärken in `SKILLS`), ohne DOM |
| `js/duelview.js` | Bild zum Dogfight: gemeinsame Kamera, Lama-Flugzeug, Namen, Kopfbild der Auswahl und rundes Bild auf der Karte |
| `js/bot.js` | Autopilot für die Tests |
| `js/sprites.js` | Figuren als Formenlisten mit Tonwerten statt Farben |
| `js/render.js` | Darstellung; Druckfarben je Zeitalter in `THEMES`, Figurengröße in `Z`, Bildausschnitt in `VIEW` |
| `js/stadium.js` | Zeichnet Stadien: Schrägbild für die Karte und Querschnitt mit Publikum für das Level, jeweils mit Einhängepunkten für eigene Wahrzeichen |
| `js/audio.js` | Erzeugte Töne (Web Audio) |
| `js/music.js` | Musik (Web Audio): Instrumente, Notenschrift, Abspielgerät |
| `js/songs.js` | Menümusik „Karawane“ mit einer Fassung je Menü |
| `js/zeitreise.js` | Musik zum Abspann: eine Melodie in zehn Besetzungen |
| `js/hero.js` | Doppeldecker mit Dromedar oder Lama in groß, für Abspann, Landingpage und Dogfight |
| `js/credits.js` | Abspann „Heimflug“: Zeitplan, Texte, Figuren und Bild |
| `js/variants.js` | Weitere Menümusik zum Ausprobieren, wird nur auf Wunsch geladen |
| `js/chart.js` | Levelauswahl als Flugkarte: Kartenbild, Route, Stationen im Quer- und Hochformat, Losfliegen-Banner und Telegrammstempel |
| `js/tourmap.js` | Papierkarten der Stadionreise mit Küsten, Grenzen und Flüssen aus [Natural Earth](https://www.naturalearthdata.com/) (gemeinfrei) |
| `js/scores.js` | Abrechnung und Bestenliste je Level: Einsortieren, Namen bereinigen |
| `js/gamepad.js` | Controller: übersetzt Sticks und Tasten in Flug- und Menüaktionen, ohne DOM |
| `js/main.js` | Eingabe, Menüs, Bildschleife |
| `site/` | Landingpage für GitHub Pages |

## Musik

In den Menüs läuft „Karawane“, im Flug schweigt die Musik. Zum Abspann spielt „Zeitreise“: Jedes Zeitalter dauert dort auf dem Hinweg genau zwei Takte, damit das Orchester mit dem Bild wechselt. Die Dauer richtet sich nach dem Tempo in `js/zeitreise.js`. Wende und Landung haben in `js/credits.js` feste Zeiten; wer das Tempo senkt, muss sie nach hinten schieben.

Zwei Stücke lassen sich als Menümusik ausprobieren:

- `index.html?musik=zeitreise`: eine Melodie in zehn Besetzungen, das Orchester wechselt mit dem gewählten Level
- `index.html?musik=flugwetter`: Wind, Klangflächen und Harfe, ohne Ohrwurm (`js/variants.js`)

## Version

Die Versionsnummer steht in `js/version.js` und folgt [Semantic Versioning](https://semver.org/lang/de/). Im Spiel wird sie in den Einstellungen angezeigt.

## GitHub Pages

Jeder Push auf `main` testet, baut und veröffentlicht die Seite (`.github/workflows/pages.yml`). In den Einstellungen des Repositorys muss dafür unter Pages als Quelle „GitHub Actions“ gewählt sein.

`node site/build.js` baut dasselbe lokal nach `_site/`: die Landingpage im Wurzelverzeichnis, das Spiel unter `spielen/`. Zum Ansehen genügt `python3 -m http.server -d _site`.

| Datei | Inhalt |
|---|---|
| `site/build.js` | Setzt die Levelstreifen aus `js/levels.js` zusammen, lässt den Autopiloten jedes Level fliegen und trägt seine Punkte ein. Hier stehen auch die Texte je Level. |
| `site/poster.js` | Teaser-Plakat: Planet mit zehn Zeitaltern, dazu der Doppeldecker aus `js/hero.js` |
| `site/landing.js`, `site/landing.css`, `site/index.html` | Ablauf, Gestaltung und Text der Seite |
| `site/poster.jpg` | Aufnahme des Plakats in 1200 × 630 als Vorschaubild für geteilte Links |

Kommt ein Level dazu, braucht es in `site/build.js` einen Eintrag in `ERAS`, sonst bricht der Build ab.

## Tests

`node --test tests/` prüft Flugverhalten, Regeln, Dogfight, Controller-Belegung, Bestenliste, Stadionreise, Wolken, Musikstücke, Abspann und das Format der Versionsnummer und lässt den Autopiloten jedes Level durchspielen.
