# Stand und Entscheidungen (Open-World-RPG)

Stand: 23.11.2026, erste spielbare Fassung fertig, beide Builds getestet.

## Entscheidungen des Nutzers
- **Welt:** Entwurf 1 „Der Kontinent“, 1000 × 1000 Felder, 5 × 5 Teilkarten (Kern 200, Rand 12 → 224 × 224).
- **Party** (schließt sich in den Heimatdörfern an): Jorin (Held, Lindenfeld), Selva (Magierin, Sylvenheim), Brakka (Raufbold, Felsenhall), Mira (Heilerin, Möwenkap), Fenn (Schurke, Oase Sahir).
- **Tests immer lautlos** (Headless-Chrome mit `--mute-audio`, Spiellautstärke 0, Game.exe-Test mit `chromium-args: --mute-audio`).

## Inhalt
- 25 Welt-Teilkarten (Map001–025), 8 Orte mit 65 Innenräumen (Map031–097), 8 Dungeons (Map150–157).
- Biome: Wiese, Wald (dichtes Blätterdach), Steppe, Wüste, Schnee mit Nadelwald (Hochplateau), Sumpf, Gebirge (bis 3 Stufen, Treppen), Schattenland, Strand, Flüsse mit Brücken, Seen, 3 Inseln.
- Völker und Orte: Grünmärker (Lindenfeld, Start), Gezeitenvolk (Möwenkap, Hafen + Schiff), Waldvolk (Sylvenheim), Bergvolk (Felsenhall), Sandvolk (Oase Sahir), Nordvolk (Frostwacht), Moorvolk (Moorwinkel), Händler (Kreuzweg).
- Geschichte: Älteste Berta schickt Jorin los. Sechs Siegel (Wald, Berg, Sand, Moor, Frost, Meer) in beliebiger Reihenfolge, dann Schattenturm (öffnet nur mit 6 Siegeln), Endgegner Morvak, Ende mit Weiterspielen.
- Dungeons: Bienenhöhle (Einstieg), Wurzelruine, Alte Zwergenmine, Sonnengrab, Versunkener Tempel, Eisgrotte, Gezeitengrotte (Insel, mit Schiff), Schattenturm.
- Geheimnisse: ca. 85 versteckte Truhen (zählen in Variable 2), 9 Gedenksteine, ca. 180 Entdeckungsorte (Ruinen, Lager mit Reisenden, Steinkreise, Gräber, Teiche, Felder, Wüstenruinen, Schneemänner).
- Weltkarte als Gegenstand (Allgemeines Ereignis 1) mit eigener Position.

## Werkzeuge (Werkzeuge/)
- `world/db.mjs`: Datenbank. Danach `world/gen_world.mjs`: ganze Welt, Orte, Dungeons, Inhalte.
  - `gen_world` überschreibt alle Karten und löscht nicht eingetragene MapXXX.json.
  - Im Editor bearbeitete Karten gehen beim nächsten Lauf verloren.
- Prüfen:
  - `world/check.mjs`: leere Nummern, Übergänge, Verweise.
  - Erreichbarkeit: wird in `gen_world` geprüft.
  - `world/smoke.cjs` + `t_story.cjs` / `t_cross.cjs` / `t_game.cjs`: stumme Spieltests im Headless-Chrome.
- Builds:
  - `build/build_single.js <out.html> [Titel]`: Handy-HTML, Karten gzip, Bilder WebP, Musik 64 kbit/s.
  - `build/build_windows.js <ordner> [Titel]`: Game.exe, Originaldateien, nur .ogg.
  - Tests: `build/test_windows.cjs` (Test-Laufzeit `nwjs-win-test`, stumm) und `build/exe_check.ps1` (echte Game.exe, stumm, kein Bildschirmfoto).
- Nahtlose Welt: Plugin `Projekt/js/plugins/WeltNahtlos.js`, Messwerte in `MESSUNG.md`.

## Änderungen 23.11.2026 (nach Nutzer-Feedback)
- Sichtbare Gegner statt Zufallskämpfen (Werkzeuge/world/enemies.mjs): verfolgen in 6 Feldern Nähe, langsamer als die Figur; Berührung startet Rundenkampf, danach verschwunden.
  - Kennzeichen für das spätere Action-Kampfsystem: <AK Nest: gegnerId, anzahl, radius> an Gegner-Events, <AK Boss: gegnerId, Schalter N> an Bossen.
- Dungeons breiter (Gänge ab 3 Felder, mehr Hallen), Dungeon-Karten jetzt ab Map300.
- WeltNahtlos.js: WeltNahtlos.afterSwap (Funktionsliste) und WeltNahtlos.chunkPosOf(weltX, weltY).
- Dörfer gemütlich und verwinkelt (town_cozy.mjs): Häuser kreuz und quer, gewundene Pfade, Gärten mit Zaun, Baumkranz, Teiche; eigene Note je Volk.
- Wildnis dichter: Hügel mit Treppe, Bäche mit Furten, Hecken, dichtere Haine.
- Dörfer kuscheliger (2. Runde, town_cozy.mjs):
  - Häuser dicht an dicht mit Gassen von 1–2 Feldern, versetzt, kleine und große Häuser.
  - Schuppen und Ställe, teils angebaut. Rundwege statt Sackgassen.
  - Begehbare Gärten mit Tor, Hühnerhof, Pferdekoppel (Lindenfeld, Kreuzweg, Felsenhall).
  - Tiere (Events „Tier“, Grafik Nature): Hunde, Katzen, Hühner, Pferde. Die erste Katze je Ort schenkt einmal etwas.
  - Funde (Events „Fund“): 1–7 je Ort in Fässern, Kisten, Körben, im Heu und hinter Häusern. Unerreichbare werden automatisch entfernt.
  - Die Dörfer liegen wie Lichtungen in einem dichten Baumkranz.
  - NPCs stehen neben den Wegen, nie vor Türen.
- Qualität über Quantität (Nutzer-Wunsch: jedes Haus muss etwas bieten), `house_content.mjs`:
  - Weniger Wohnhäuser: 5–8 je Ort statt bis zu 16. Dafür mehr Schuppen und Gärten, die nicht betreten werden.
  - Jeder Bewohner hat ein Angebot:
    - Aufgabe: Gegenstand bringen, dafür Ausrüstung und Gold. In Lindenfeld will eine Bewohnerin den Königshonig.
    - Truhe mit Ausrüstung.
    - Hinweis: Richtung zum nächsten Dungeon, dazu ein Geschenk.
    - Dienst: Heilen, Tausch (3 Heiltränke gegen 1 Großen), Geschichten (Erfahrung), Essen (3 Wanderbrote).
  - Belohnungen steigen je Ort: Lindenfeld Lederkappe, Frostwacht Plattenpanzer.
  - Hof Sonnenfeld, Stallmeister und Miras Haus geben jetzt einmal ein Geschenk.
  - Prüfen: `TOWN=<Ort> node smoke.cjs <url> <ordner> ./t_house.cjs` betritt jedes Haus und zeigt, was es bringt.

## Kompletter Durchlauf und Release v0.1 (24.11.2026)
- `world/walkthrough.cjs` spielt das ganze Spiel ohne Teleport durch:
  - Es läuft durch die Welt, kämpft im Auto-Kampf, fährt Schiff und erledigt alle Dungeons.
  - Es nimmt dabei Bild und Ton lautlos auf.
  - `--test` ist der Schnelltest: ohne Aufnahme, vierfache Geschwindigkeit, mit Spielstand nach jedem Kapitel (`--from=N`).
  - Wegplaner: `world/wt_plan.cjs`. Autopilot im Spiel: `world/wt_auto.js`.
- Dabei gefundene und behobene Fehler stehen im CHANGELOG, unter anderem:
  - Schiff nicht betretbar
  - Bienenhöhle zu schwer
  - zu wenig Erfahrung
  - unerreichbare Truhe
  - Tiere blockieren Gassen
- Stufen im Testdurchlauf:

  | Dungeon | Stufe |
  |---|---|
  | Bienenhöhle | 5 |
  | Wurzelruine | 8 |
  | Mine | 10 |
  | Sonnengrab | 13 |
  | Gezeitengrotte | 14 |
  | Tempel | 15 |
  | Eisgrotte | 17 |
  | Schattenturm | 19–20 |

## Interaktive Karte (24.11.2026)
- `Werkzeuge/karte/` erzeugt `Open-World-RPG-Karte-v0.1.html` (eine Datei, ca. 50 MB, läuft offline).
- `extract.cjs` liest jede Karte und jedes Ereignis aus `Projekt/data` und übersetzt die Befehle in lesbaren Text:
  - Dialoge, Bedingungen, Auswahl
  - Geschenke, Läden, Kämpfe, Ortswechsel
- `render_all.cjs` + `render_page.js` zeichnen die Bilder mit dem Tilemap-Code des RPG Maker (rpg_core.js) im stummen Headless-Chrome:
  - Welt 8 px je Feld, Übersicht 2 px
  - Orte und Innenräume 48 px
  - Dungeons und Nahaufnahmen in der Wildnis 24 px
  - Bilder liegen in `Builds/karte-cache/img`. Mit `--neu` alles neu zeichnen.
- `assemble.cjs` baut die HTML aus `viewer.html`.
- Prüfen:
  - `verify.cjs`: Vollständigkeit
  - `compare_game.cjs`: Pixelvergleich mit dem Spiel, Ergebnis vom 24.11.: 5 von 6 Stellen 100 % gleich, Möwenkap nur animiertes Wasser anders
  - `test_karte.cjs`: Bedienung, ohne Fehler

## Update v0.2 (Wunschliste des Nutzers vom 24.11.2026, in dieser Reihenfolge)
1. Hitboxen: **erledigt** (siehe CHANGELOG, Prüfung mit `world/reach_game.cjs [--welt]`).
2. Musik und Umgebungsgeräusche:
   - Jedes Gebiet bekommt eigene Musik, Innenräume leisere Musik.
   - Geräusche: Stimmen im Gasthaus, Tiere im Dorf.
   - Die Dungeon-Musik bleibt.
3. Tiefe:
   - Höhenunterschiede, Parallax, Brücken, mehr vertikale Karten.
   - Innen ein zweites Stockwerk mit Geländer.
4. Innenräume gemütlicher und voller, auch in der Raummitte.
5. Cutscenes und Story, vor allem ein richtiger Anfang. Dazu ein passender Spielname.
6. Kampf in Seitenansicht: in MV eingebaut (System → Seitenansicht), testen und mit dem Kampfsystem-Entwurf abstimmen.
Am Ende Walkthrough-Video und interaktive Karte neu erzeugen.

## Offen / Ideen
- Kampfsystem: Eine eigene Session entwirft ein Action-Kampfsystem (`Entwürfe/Kampfsystem/`). Bisher Standard-Rundenkampf.
- Gebietsmusik (Stadt- und Gebietsmusik je Region) fehlt noch, überall Field1.
- Orte könnten noch dichter dekoriert werden, besonders Frostwacht und Möwenkap.
