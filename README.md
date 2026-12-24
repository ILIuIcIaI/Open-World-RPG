# Siegelbund

*Sechs Völker gegen die Nacht.* Ein klassisches Rollenspiel mit **einer großen, zusammenhängenden Welt**, gebaut mit **RPG Maker MV** (Version 1.6.3). Bis Version 0.1 hieß das Spiel „Open-World-RPG“; Ordner und Repository heißen weiter so.

Im Norden wird das Gras grau. Jorin träumt vom Schattenturm, am Morgen schickt ihn die Älteste Berta los. Er findet Gefährten, sammelt die sechs Siegel der Völker und stellt sich im Schattenturm dem Schattenweber Morvak.

![Die Welt von oben](Entwürfe/Welt-Gelaende.png)

## Spielen

Die fertigen Spiel-Dateien liegen unter **Releases**:

- **Windows:** `Open-World-RPG-Windows-v0.1.zip` herunterladen, entpacken und `Game.exe` starten.
- **Handy und Browser:** `Open-World-RPG-v0.1.html` herunterladen und öffnen. Es ist eine einzige Datei und läuft ohne Server und ohne Internet.
- **Walkthrough-Video:** `Open-World-RPG-Walkthrough-v0.1.mp4` zeigt einen kompletten Durchlauf vom Start bis zum Ende, mit Ton.
- **Interaktive Karte:** `Open-World-RPG-Karte-v0.1.html` herunterladen und im Browser öffnen. Sie zeigt alles, was im Spiel steckt (siehe unten).
- **Vorab-Stand v0.2 (Zwischenstand 1):** Der Vorab-Release `v0.2-zwischenstand-1` bringt Musik und Umgebungsgeräusche. Die Handy-HTML gibt es dort in zwei Fassungen: `…-Handy-kompakt.html` (etwa 56 MB, mit den offiziell komprimierten Klängen aus dem RPG Maker) und `…-Originalklang.html` (etwa 135 MB). Dazu kommt die Windows-Version als ZIP. Alte Releases bleiben unverändert stehen.
- **Stand im Repository (noch in keinem Release):** Zusätzlich zu Zwischenstand 1 kommen Tiefe, gemütliche Innenräume, die Geschichte mit dem neuen Namen „Siegelbund“, Kampf in Seitenansicht und die frei skalierbare Browser-Fassung dazu. Damit sind alle Punkte der Wunschliste für v0.2 umgesetzt. Spielstände aus Zwischenstand 1 laden weiter, geöffnete Truhen und aufgehobene Funde bleiben weg. Die Builds heißen dann `Siegelbund-0.2.html` und `Siegelbund-0.2-Windows`.

Steuerung am PC: Pfeiltasten zum Laufen, Umschalt zum Rennen, Enter oder Leertaste zum Sprechen und Untersuchen, Esc für das Menü.

Ab v0.2 in der Browser- und Handy-Fassung:
- **Browser:** Das Bild passt sich jeder Fenstergröße an. F4 oder F11 schaltet auf Vollbild, ebenso Optionen → Vollbild.
- **Handy:** Steuerkreuz zum Laufen (ganz außen drücken = rennen), OK zum Sprechen und Bestätigen, Menü (in Menüs und Gesprächen heißt die Taste „Zurück“). Die Tasten liegen neben dem Bild, nie darauf. Tippen aufs Bild geht weiter. Unter Optionen → Bildschirm-Tasten lassen sie sich ausschalten.

## Was es gibt

- **Eine Welt ohne Ladezonen:** 1000 × 1000 Felder aus 5 × 5 Teilkarten. Ein eigenes Plugin wechselt die Teilkarten unsichtbar, man läuft einfach weiter.
- **Biome:** Wiesen, dichte Wälder, Steppe, Wüste, Schneeland mit Nadelwald, Sumpf, Gebirge mit Treppen, Strände, Flüsse mit Brücken, Seen, drei Inseln und das Schattenland.
- **Acht Orte und acht Völker:**
  - Lindenfeld (Start)
  - Möwenkap (Hafen)
  - Sylvenheim (Waldvolk)
  - Felsenhall (Bergvolk)
  - Oase Sahir (Sandvolk)
  - Frostwacht (Nordvolk)
  - Moorwinkel (Pfahldorf)
  - Kreuzweg (Händler)
- **Dörfer:** verwinkelt und gemütlich, mit Gärten, Tieren und Funden in Fässern und Kisten. **Jedes Wohnhaus bietet etwas**, zum Beispiel:
  - eine Aufgabe
  - eine Truhe
  - einen Hinweis
  - Heilung
  - einen Tausch
- **Fünf Gefährten:** Jorin (Held), Selva (Magierin), Brakka (Raufbold), Mira (Heilerin) und Fenn (Schurke). Neue Gefährten steigen auf Jorins Stufe ein.
- **Geschichte (ab v0.2):** Vorspann und Traum vom Schattenturm, Aufwachen bei Mutter Elsa, ein Schatten vor Bertas Tür. Nach jedem Siegel erscheint Morvak, Berta hat ein Geheimnis, die Gefährten erzählen in Nachtgesprächen von sich. Am Ende ein Finale mit eigener Musik, ein Fest unter der Linde und ein Abspann. Während einer Szene steht die Welt still, oben und unten erscheinen Kinobalken.
- **Kampf in Seitenansicht (ab v0.2):** Die Gruppe steht rechts, die Gegner links. Die Figuren treten vor, schwingen ihre Waffe, zaubern und weichen aus.
- **Acht Dungeons:** Bienenhöhle, Wurzelruine, Alte Zwergenmine, Sonnengrab, Versunkener Tempel, Eisgrotte, Gezeitengrotte (auf einer Insel, nur mit dem Schiff) und der Schattenturm.
- **Sichtbare Gegner:** Sie stehen in der Welt, verfolgen dich in ihrer Nähe, und bei Berührung beginnt ein Rundenkampf.
- **Geheimnisse:**
  - 94 versteckte Truhen abseits der Wege
  - zehn Gedenksteine mit Geschichten
  - Lager mit Reisenden, Steinkreise und alte Gräber
- **Weltkarte als Gegenstand:** Sie zeigt, wo man gerade steht.
- **Musik und Geräusche (ab v0.2):** Jedes Gebiet und jeder Ort hat eigene Musik aus dem RPG Maker. In Häusern läuft sie leiser, dazu kommt Raumklang: Gäste im Gasthaus, Kaminfeuer, Schmiede, Uhr. Draußen hört man Wind, Flussrauschen, Brandung, Lagerfeuer, Brunnen und Tiere, je nach Nähe lauter oder leiser.
- **Tiefe (ab v0.2):** Klippen mit festen Kanten, Treppen, Wasserfälle, Klammbrücken und Schatten. Wolkenschatten ziehen über die Welt, im Wald fällt Licht durch die Bäume, im Sumpf liegt Nebel. Felsenhall hat eine Oberstadt, Lindenfeld einen Ältestenhügel, vier Dungeons Vorsprünge mit Truhe und drei Abgründe mit Holzbrücke. In den Optionen lassen sich die Ebenen ausschalten („Tiefeneffekte“).
- **Gemütliche Häuser (ab v0.2):** dicht eingerichtete Häuser im Stil jedes Volkes, Gasthäuser mit Galerie, Dinge zum Untersuchen und Katzen am Feuer.

## Interaktive Karte

Die Karte ist eine einzige HTML-Datei und läuft ohne Internet, am PC und auf dem Handy. Sie wird direkt aus den Spieldaten erzeugt. Darin stecken alle 1230 Ereignisse des Spiels, ohne Ausnahme.

- **Welt:** Man sieht die ganze Welt von oben und kann in die Dörfer hineinzoomen. Die Dörfer sind in Originalgröße gezeichnet.
- **Häuser:** Ein Klick auf ein Haus zeigt, was es bietet. „Hineingehen“ öffnet den Innenraum mit allen Bewohnern.
- **Figuren und Truhen:** Ein Klick zeigt die Dialoge, Bedingungen und Auswahlmöglichkeiten. Dazu kommen Geschenke, Truheninhalte, Ladenangebote mit Preisen und Aufgaben mit Belohnung.
- **Dungeons:** Jeder Dungeon lässt sich wie ein Innenraum ansehen, mit Truhen, Heilkristall, Gegnergruppen und Boss samt Werten und Beute.
- **Übersichten:** Es gibt Listen für Orte, Dungeons, Geheimnisse (versteckte Truhen, Gedenksteine, Reisende, Funde), Läden, Aufgaben und Gegner.
- **Suche:** Sie findet Orte, Figuren, Gegenstände und jeden Satz aus den Dialogen.
- **Gegenstände:** Ein Klick auf einen Gegenstand zeigt seine Werte und wo man ihn bekommt.

Die Bilder zeichnet der Kartencode des RPG Maker selbst. Ein Vergleich mit Bildschirmfotos aus dem laufenden Spiel ergibt gleiche Pixel. Nur animiertes Wasser weicht ab.

## Bilder

| Lindenfeld | Möwenkap | Moorwinkel |
|---|---|---|
| ![Lindenfeld](Entwürfe/Lindenfeld-Dorf.png) | ![Möwenkap](Entwürfe/Moewenkap-Dorf.png) | ![Moorwinkel](Entwürfe/Moorwinkel-Dorf.png) |

Alle acht Orte im Überblick:

![Alle Orte](Entwürfe/Alle-Orte.png)

## Inhalt des Repositorys

| Ordner | Inhalt |
|---|---|
| `Projekt/` | Das RPG-Maker-MV-Projekt. Im RPG Maker über *Datei → Projekt öffnen* die Datei `Projekt/Game.rpgproject` öffnen. |
| `Werkzeuge/world/` | Node.js-Skripte, die Datenbank, Welt, Orte, Innenräume und Dungeons erzeugen, dazu Prüf- und Testskripte. |
| `Werkzeuge/build/` | Erzeugt die Handy-HTML und die Windows-Version. |
| `Werkzeuge/karte/` | Erzeugt die interaktive Karte aus den Spieldaten und prüft sie. |
| `Entwürfe/` | Weltkarten-Entwürfe und Übersichtsbilder der Orte. |
| `STAND.md` | Entscheidungen, Aufbau und offene Ideen. |
| `MESSUNG.md` | Messwerte zur nahtlosen Welt (Ladezeit, Wechsel der Teilkarten). |
| `CHANGELOG.md` | Was sich von Version zu Version geändert hat. |

Eigene Plugins in `Projekt/js/plugins/`:

- `WeltNahtlos.js`: setzt die 25 Teilkarten zu einer Welt zusammen und wechselt sie ohne Ladezone. Übernimmt in alten Spielständen geöffnete Truhen und aufgehobene Funde, deren Ereignis auf eine Nachbarkarte gewandert ist (`<Altnummer:Karte,Nr>`).
- `WeltKampfhintergrund.js`: passender Kampfhintergrund je nach Gegend.
- `WeltKlang.js`: Gebietsmusik, Raumklang und Umgebungsgeräusche.
- `WeltTiefe.js`: Ebenen über der Karte (Wolkenschatten, Licht, Nebel, Dunst), Lichtbahnen in den Gasthäusern, dunkler Rand in Dungeons, Rettung alter Spielstände auf jetzt gesperrten Feldern und in jetzt abgeschlossenen Taschen der Welt.
- `InnenSicher.js`: Wer in einem Haus auf einem Feld gespeichert hat, auf dem jetzt ein Möbelstück oder eine Figur steht, steht nach dem Laden über dem Ausgang.
- `WeltSzene.js`: Zwischensequenzen. Figuren halten still, Kinobalken mit Hinweis, Untertitel im Titelbild; alte Spielstände mit dem alten Titel laden weiter.
- `WeltSeitenansicht.js`: Ergänzung zur eingebauten Seitenansicht. Alte Spielstände bekommen beim Laden die Kampfbilder, große Zauber erscheinen über der getroffenen Seite.

Nur in der Handy-HTML: `Werkzeuge/build/WeltSkalierung.js` (Bild füllt jedes Fenster, Bildschirm-Tasten). `build_single.js` bettet die Datei ein; im Projektordner und in der Windows-Fassung ist sie nicht dabei.

Der Spielname steht nur in `Werkzeuge/spielname.json`. Datenbank, Welt, Builds, Walkthrough und Karte lesen ihn dort.

Klang-Werkzeuge in `Werkzeuge/`:

- `world/klang.mjs`: alle Klangtabellen (Musik je Gebiet und Ort, Raumklang, Klangquellen), erzeugt `Projekt/data/WeltKlang.json`.
- `build/klang_dateien.cjs`: kopiert die benutzten Original-Klänge aus dem RPG Maker (`--kopieren`) und prüft sie per SHA-256 (`--pruefen`).
- `world/klang_sim.mjs`: prüft, dass die Musik an Gebietsgrenzen nicht flackert.
- `world/t_klang.cjs`: stummer Spieltest der Musik und Geräusche im Headless-Chrome.

## Selbst bauen

Die Welt wird komplett von Skripten erzeugt. Achtung: Ein neuer Lauf überschreibt alle Karten, im Editor bearbeitete Karten gehen dabei verloren.

```
cd Werkzeuge/world
node db.mjs                          # Datenbank (Figuren, Gegner, Gegenstände)
node gen_world.mjs                   # Welt, Orte, Innenräume, Dungeons, Geschichte
node ../build/klang_dateien.cjs --kopieren   # benutzte Original-Klänge ins Projekt
node check.mjs                       # Prüfung: Übergänge, Verweise, Texte, Szenen, Seitenansicht
node reach_game.cjs --welt           # Prüfung: alles zu Fuß erreichbar, kein Tier im Wasser
node t_nummern.cjs                   # Spieltest: alte Spielstände behalten geöffnete Truhen und Funde
```

Builds:

```
node Werkzeuge/build/build_single.js Builds/Siegelbund-0.2.html "Siegelbund"
node Werkzeuge/build/build_windows.js Builds/Siegelbund-0.2-Windows "Siegelbund"
```

Ohne Angaben schreiben beide nach `Builds/` mit Namen und Version aus `Werkzeuge/spielname.json`. Die Handy-HTML gibt es in zwei Fassungen. Ohne Zusatz enthält sie die Original-Klangdateien (etwa 154 MB). Mit `KLANG=kompakt` nimmt sie für Musik und Hintergrundklänge die offiziell komprimierten Fassungen aus `dlc/BaseResource_Compressed` der RPG-Maker-Installation (etwa 63 MB, unverändert). In PowerShell:

```
$env:KLANG='kompakt'; node Werkzeuge/build/build_single.js Builds/Siegelbund-0.2-kompakt.html "Siegelbund"; Remove-Item Env:KLANG
```

Die Bibliothek fflate, die im Browser die Karten entpackt, liegt in `Werkzeuge/build/vendor/` (MIT-Lizenz).

Kompletter Testdurchlauf (stumm, ohne Aufnahme, vierfache Geschwindigkeit):

```
cd Werkzeuge/world
node walkthrough.cjs ../../Builds/Siegelbund-0.2.html - --test
```

Interaktive Karte (stumm im Headless-Chrome gezeichnet):

```
cd Werkzeuge/karte
node render_all.cjs      # alle Kartenbilder (WebP) nach Builds/karte-cache
node assemble.cjs ../../Builds/Open-World-RPG-Karte.html
node verify.cjs          # Prüfung: jedes Ereignis, jedes Ziel, jedes Bild ist da
node compare_game.cjs    # Vergleich mit Bildschirmfotos aus dem echten Spiel
```

Erstellt mit RPG Maker MV. Grafik, Musik und Klänge stammen aus dem RPG Maker MV (Standard-RTP und mitgelieferte Grundressourcen „BaseResource“) und sind unverändert übernommen.

Ausnahmen:
- Die Weltkarte im Spiel und ihre Markierung (`img/pictures/Weltkarte.png` und `Markierung.png`) zeichnen die Werkzeuge des Projekts, die Weltkarte verkleinert aus den RTP-Kacheln.
- In der Handy-HTML sind die meisten Bilder zum Platzsparen ins WebP-Format umgewandelt: Kampfhintergründe, Animationen, das Titelbild und die beiden Hintergründe der Dungeon-Abgründe (DarkSpace1/2) verlustbehaftet, Tilesets, Figuren, Gesichter, Gegner, Bilder und der Sternenhimmel im Traum (StarlitSky) verlustfrei. Die Systembilder, einige Tilesets und die fünf Ebenenbilder der Tiefe bleiben PNG.
- Die kompakte Handy-Fassung nutzt für Musik und Hintergrundklänge die offiziell komprimierten Fassungen aus dem RPG Maker („BaseResource_Compressed“).
- Wolken, Nebel, Lichtbahnen und der dunkle Rand in Dungeons (`img/parallaxes`) sind unveränderte Bilder aus dem RPG-Maker-DLC „Parallax Resource Pack“ (BIT/O).

©2015 KADOKAWA CORPORATION./YOJI OJIMA. Programm und Materialien des RPG Maker MV dürfen nicht aus dem Spiel herausgelöst, verändert oder anderweitig verwendet werden, auch nicht in eigenen Spielen.
