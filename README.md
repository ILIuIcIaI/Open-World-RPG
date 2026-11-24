# Open-World-RPG

Ein klassisches Rollenspiel mit **einer großen, zusammenhängenden Welt**, gebaut mit **RPG Maker MV** (Version 1.6.3).

Im Norden wird das Gras grau. Die Älteste von Lindenfeld schickt Jorin los. Er findet Gefährten, sammelt die sechs Siegel der Völker und stellt sich im Schattenturm dem Schattenweber Morvak.

![Die Welt von oben](Entwürfe/Welt-Gelaende.png)

## Spielen

Die fertigen Spiel-Dateien liegen unter **Releases**:

- **Windows:** `Open-World-RPG-Windows-v0.1.zip` herunterladen, entpacken und `Game.exe` starten.
- **Handy und Browser:** `Open-World-RPG-v0.1.html` herunterladen und öffnen. Es ist eine einzige Datei und läuft ohne Server und ohne Internet.
- **Walkthrough-Video:** `Open-World-RPG-Walkthrough-v0.1.mp4` zeigt einen kompletten Durchlauf vom Start bis zum Ende, mit Ton.

Steuerung am PC: Pfeiltasten zum Laufen, Umschalt zum Rennen, Enter oder Leertaste zum Sprechen und Untersuchen, Esc für das Menü.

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
- **Acht Dungeons:** Bienenhöhle, Wurzelruine, Alte Zwergenmine, Sonnengrab, Versunkener Tempel, Eisgrotte, Gezeitengrotte (auf einer Insel, nur mit dem Schiff) und der Schattenturm.
- **Sichtbare Gegner:** Sie stehen in der Welt, verfolgen dich in ihrer Nähe, und bei Berührung beginnt ein Rundenkampf.
- **Geheimnisse:**
  - rund 90 versteckte Truhen abseits der Wege
  - Gedenksteine mit Geschichten
  - Lager mit Reisenden, Steinkreise und alte Gräber
- **Weltkarte als Gegenstand:** Sie zeigt, wo man gerade steht.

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
| `Entwürfe/` | Weltkarten-Entwürfe und Übersichtsbilder der Orte. |
| `STAND.md` | Entscheidungen, Aufbau und offene Ideen. |
| `MESSUNG.md` | Messwerte zur nahtlosen Welt (Ladezeit, Wechsel der Teilkarten). |
| `CHANGELOG.md` | Was sich von Version zu Version geändert hat. |

Eigene Plugins in `Projekt/js/plugins/`:

- `WeltNahtlos.js`: setzt die 25 Teilkarten zu einer Welt zusammen und wechselt sie ohne Ladezone.
- `WeltKampfhintergrund.js`: passender Kampfhintergrund je nach Gegend.

## Selbst bauen

Die Welt wird komplett von Skripten erzeugt. Achtung: Ein neuer Lauf überschreibt alle Karten, im Editor bearbeitete Karten gehen dabei verloren.

```
cd Werkzeuge/world
node db.mjs          # Datenbank (Figuren, Gegner, Gegenstände)
node gen_world.mjs   # Welt, Orte, Innenräume, Dungeons
node check.mjs       # Prüfung: Übergänge, Verweise, leere Nummern
```

Builds:

```
node Werkzeuge/build/build_single.js Builds/Open-World-RPG.html "Open-World-RPG"
node Werkzeuge/build/build_windows.js Builds/Open-World-RPG-Windows "Open-World-RPG"
```

Kompletter Testdurchlauf (stumm, ohne Aufnahme, vierfache Geschwindigkeit):

```
cd Werkzeuge/world
node walkthrough.cjs ../../Builds/Open-World-RPG.html - --test
```

Grafik und Musik stammen aus dem RPG Maker MV (RTP).
