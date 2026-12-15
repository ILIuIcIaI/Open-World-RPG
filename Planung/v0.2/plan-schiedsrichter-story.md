# Endgültige Spezifikation Punkt 5: Anfang, Zwischenszenen, Story

> **Hinweis (13.12./14.12.2026):** Diese Planung entstand mit einer älteren Vorgabe, nach der auch ExtraAssets, Freebies und andere DLC-Pakete erlaubt waren. Verbindlich ist die Nutzerregel: nur Originaldateien aus dem Standard-RTP (`NewData`) und `dlc/BaseResource`, byte-gleich und per SHA-256 geprüft, nichts selbst erstellen. Ausnahme: Die kompakte Handy-HTML darf die offiziell komprimierten Klänge aus `dlc/BaseResource_Compressed` nutzen. Ob `dlc/parallax_Resource_Pack` für Punkt 3 erlaubt ist, muss der Nutzer noch entscheiden.

# Endgültige Spezifikation v0.2, Punkt 5: Ein richtiger Anfang, Zwischensequenzen und mehr Geschichte

Stand: 14.12.2026. Grundlagen:
- Entwurf 1 „Erzählung zuerst“ (E1) und Entwurf 2 „Spielbarkeit zuerst“ (E2).
- Stichproben im Projekt, nur lesend.
- Stumme Prototyp-Läufe im Temp-Ordner.

Sprache überall Deutsch. Diese Spezifikation ersetzt beide Entwürfe.

## 0. Ergebnis

Die beiden Entwürfe werden kombiniert:
- **Aus E1:** die Geschichte und die Szenentechnik. Beides ist im Prototyp mit dem echten `events.mjs` gebaut und im Spiel gelaufen.
- **Aus E2:** der Rahmen, der das robust macht:
  - Ziel-Anzeige
  - Textumbruch und Textprüfung
  - Spielstand-Version
  - eine einzige Namensquelle
  - Endzustands-Tests
  - die Regel „keine Zufallsänderung in Dörfern“

Abgelehnt werden:
- E2s Esc-Überspringen, E2s selbst erstellte Bilder und E2s 300-Jahre-Vorgeschichte.
- E1s Einbau als nachträgliche Überlagerung fertiger Kartendateien.

## 1. Bewertung der Entwürfe

| | E1 „Erzählung zuerst“ | E2 „Spielbarkeit zuerst“ |
|---|---|---|
| **Wirkung für den Nutzer** | Sehr hoch. Vorspann, Traum, Aufwachen, Überfall mit Lernkampf, 6 Wendepunkte, Bertas Geheimnis, Morgenklinge, Erlösung, Fest, Abspann. Die Gefährten bekommen eine Stimme. | Mittel. Man findet sich besser zurecht, aber es gibt kaum neue Geschichte. |
| **Machbarkeit** | Hoch. Im Prototyp gebaut und stumm gelaufen. | Hoch für die Werkzeugteile. Esc-Überspringen und „Weltstart über Ausgang“ sind nie gelaufen. |
| **Risiko** | Mittel: 444 Textzeilen, viele neue Ereignisse. Der Prototyp schrieb nachträglich in fertige Karten und an feste Ereignisnummern; Zufall und IDs blieben ungeprüft. Sternenbuch-Symbol 189 ist doppelt belegt. | Niedrig bis mittel: Esc×2 kann Szenen halb abbrechen (Schalter halb gesetzt). Szene_Vignette/Licht/Wolken.png haben keine RTP/DLC-Quelle, das widerspricht „nichts selbst erstellen“. „Vor dreihundert Jahren eingeschlossen“ widerspricht Berta, den Lore-Steinen und E1. |
| **Prüfbarkeit** | Gut: ein Szenentest mit 55 Fällen liegt als Vorlage vor. | Sehr gut: klare Endzustände und die Regel „R11: kein Zufall in Dörfern ändern“. |

**Übernommen aus E1:**
- Handlung und Drehbuch (Anhang A)
- Karte 310 „Traum vom Turm“
- Plugin WeltSzene: Stillstand, Kinobalken, alte Titel
- Szenenbausteine
- Wendepunkte (CE 2), Morgenklinge (CE 6), Turmtor (CE 4), Nachtgespräche (CE 5)
- Finale mit 50-%-Seite, Fest, Abspann
- Vorspann-Frage für Spieler mit Spielstand
- Musik: Theme2, 03_Creeping_Darkness, 03_Childhood_Memories, 03_The_Final_Battle, 03_A_Hero's_Return

**Übernommen aus E2:**
- Automatischer Textumbruch in `text()` sowie Breiten- und Steuerzeichenprüfung in `check.mjs` für Karten, Allgemeine Ereignisse und Truppen.
- Fehler in CE 30 behoben.
- Ziel-System: CE 3 mit den Textvariablen Ziel/Tipp. Die Weltkarte zeigt das Ziel als Meldung statt einer Tastenschleife.
- versionId je Release.
- `Werkzeuge/spielname.json` als einzige Namensquelle; dazu ein Untertitel-Parameter.
- Dank der Ältesten.
- Mira nennt Bente.
- R11.
- Endzustands-Tests: Gruppe, Gegenstände, Schalter, Weltkarte.

**Abgelehnt:**
- Esc×2-Überspringen (ungetestet, riskant).
- Selbst erstellte Bilder.
- „Dreihundert Jahre“.
- Weltstart über das „Ausgang“-Ereignis.
- Fest eingetragene Ereignisnummern (E1-Prototyp).

## 2. Stichproben (14.12.2026, nur lesend)

### Bestätigt

**Plugins und Nummern**
- `Projekt/js/plugins.js` enthält WeltKlang mit Pausenschalter 30 und Protokoll 300. Die FAKTEN-Angabe „WeltKlang noch nicht in plugins.js“ ist veraltet; E1 hat recht.
- `ids.mjs`:
  - SW 1–16 und 30 sind belegt; SW 9 `turmOffen` wird heute nirgends benutzt.
  - Benutzt sind nur die Variablen 1, 2 und 3 (CE 30).
  - Gegenstände gehen bis 30, Gegner bis 47, Truppen bis 67. Belegt sind nur CE 1 und CE 30.
  - Alle unten vergebenen Nummern sind frei.

**System und Datenbank**
- `System.json`: versionId 58569641 ist seit v0.1 unverändert, weil `db.mjs` sie nie setzt. Nach einem Update laden alte Spielstände die Karte deshalb nicht neu (`Scene_Load.reloadMapIfUpdated`).
- `db.mjs:262` (CE 30): Dort steht `'Fenn hat \V[3] Gold stibitzt!'` mit einfachem Backslash. Im Spiel erscheint deshalb „V[3]“.
- Waffe 17 Morgenklinge (ATK 80, Licht) und Fertigkeit 14 Morgenstoß werden heute nirgends vergeben:
  - Die Klasse Held lernt 14 erst auf Stufe 32; im Durchlauf liegt die Endstufe bei etwa 20.
  - Morvak (Gegner 47, 21190 TP, mult 11) ist schwach gegen Licht (×2).
- Symbol 189 belegt bereits die Rauchkugel. Das Sternenbuch bekommt deshalb Symbol 187 (schräges Buch).

**Karten**
- Karten 300–307 sind Dungeons, 308–310 sind frei.
- Map035 „Lindenfeld: Jorins Elternhaus“:
  - Bett B(92) auf (1,3), nicht begehbar; B(84) auf (1,2).
  - (1,4), (2,4) und (10,8) sind frei.
  - Mutter Elsa ist Ereignis 2 auf (8,5) mit einer Seite und der Auswahl Ausruhen/Weiter.
  - Die Zeile y=4 ist von x=1 bis 11 frei; der Ausgang liegt auf (6,9).
- Map032 „Haus der Ältesten“: Älteste Berta ist Ereignis 2 auf (6,4). Seite 1 setzt Selbstschalter A, Seite 2 hat Bedingung A. Das Regal B(77) auf (3,3) ist nicht begehbar.
- Map018 Lindenfeld:
  - Einleitung: Ereignis 37 auf (50,146), Autostart, Seite 2 bei SW 16.
  - Älteste-Wegweiser Ole: Ereignis 38 auf (40,160), eine Seite.
  - Türen: Elternhaus (47,144), Ältestenhaus (44,150).
  - Alle Festfelder aus E1 sind begehbar und frei.
  - Der Lindenstamm (37,155)/(38,155) ist gesperrt; das Feld (44,154) ist frei.
- Kachelarten der Traumkarte (Tileset 4 Dungeon): A(103) Wandoberseite, A(111) Wandseite, A(41) Boden. Im Prototyp gerendert und gelaufen.

**Ereignisse, die geändert werden** (Seitenstruktur geprüft)
- Die Ältesten Baumhüterin Eiba (Map057), Steinrätin Varga (Map067), Sippenmutter Leyla (Map076), Hauptmann Torvald (Map085) und Moormutter Brakwa (Map094) haben je eine Seite ohne Funktion.
- Miras Vater (Map046) hat Seite 1 mit Geschenk und Selbstschalter A sowie Seite 2 bei A.
- Selva, Brakka, Mira und Fenn haben Seite 1 mit Auswahl und Anwerben sowie Seite 2 beim jeweiligen Schalter. Selva und Brakka liegen am Kartenrand und stehen deshalb zweimal in den Daten; beide Kopien kommen aus `w.events`.
- Boss-Ereignisse heißen „<Dungeon> Boss“. Das Turmtor ist das Weltereignis „Schattenturm“ (Map009).

**Vorhandene Bilder und Klänge** (alle Audiodateien als .ogg und .m4a)

| Art | Dateien |
|---|---|
| Gesichter | Evil, People1, Actor1–3 |
| Figuren | Evil, !$Gate1, !Flame, People1, Actor1–3 |
| Gegnerbild | Ghost |
| Parallaxe | StarlitSky |
| Animationen | 41, 101, 117, 120 (Bilder vorhanden) |
| SE | Darkness3/5, Jump1, Door1, Saint3/5, Open3, Item3, Applause1 |
| ME | Musical1, Inn, Fanfare1 |
| BGS | Wind, Darkness |
| BGM | Theme2, 03_Creeping_Darkness |

**BaseResource** (lokal, ogg / m4a)

| Stück | BaseResource | BaseResource_Compressed (für KLANG=kompakt) |
|---|---|---|
| 03_Childhood_Memories | 2,05 / 1,37 MB | 0,25 / 0,31 MB |
| 03_The_Final_Battle | 2,83 / 1,74 MB | 0,34 / 0,39 MB |
| 03_A_Hero's_Return | 10,08 / 6,0 MB | 1,18 / 1,37 MB |

**Werkzeuge und Erzeuger**
- `check.mjs` verlangt Innenraum-Klang nur für die Karten 31–299 und Dungeon-BGM nur für 300–307. Karte 310 braucht deshalb keinen Klang-Eintrag. Titel-BGM Theme1 und Kampf-BGM Battle1 bleiben Pflicht.
- `klang_dateien.cjs --kopieren` holt jede benutzte Klangdatei byte-gleich aus RTP oder `dlc/BaseResource/audio`.
- Erzeuger (`gen_world.mjs`):
  - Ereignis-IDs entstehen je Teilkarte in der Reihenfolge von `w.events`. Zuletzt angehängte Ereignisse verschieben keine bestehende ID.
  - Ereignisse in weniger als 12 Feldern Abstand zum Kernrand werden in die Nachbarkarte kopiert. Für Autostarts heißt das: doppelt.
- Richtungen von Lindenfeld (aus den Karten berechnet):

| Ziel | Richtung | Entfernung |
|---|---|---|
| Bienenhöhle | südöstlich | 116 Felder (heutige Texte sagen teils „östlich“) |
| Wurzelruine | nordwestlich | |
| Alte Zwergenmine | nördlich | |
| Sonnengrab | östlich | |
| Versunkener Tempel | westlich | |
| Eisgrotte | nördlich | |
| Gezeitengrotte | östlich | |
| Schattenturm | nordöstlich | |

### Korrigiert gegenüber den Entwürfen
- **„52 von 52“ (E1) stimmt nicht.** Der Prototyp-Lauf um 16:42 ergab 54 OK und 1 FEHLT; der Fehler lag im Alt-Titel-Test. Der berichtigte Einzeltest `t_alt.cjs` lief heute: OK, fremde Spielstände werden abgelehnt. `story_texte.mjs` wurde nach dem Lauf noch geändert (16:55). Deshalb wird im echten Bau alles neu geprüft.
- **Einbau (E1-Prototyp):** Der Prototyp hängte Ereignisse an fertige Kartendateien und feste Nummern, etwa Map009 Ereignis 1. Im echten Bau entsteht alles im Erzeuger: `story.mjs` läuft als letztes Modul und sucht Ereignisse per Name mit genau einem Treffer.
- **Sternenbuch:** Symbol 189 → 187.
- **Assets (E2):** Route-SE (44) sammelt `assets.js` bereits. Es fehlen aber Animationen aus Allgemeinen Ereignissen (Befehl 212); die werden ergänzt.
- **Zeilenangaben (E1/E2):** Das Bett steht in `interiors.mjs` auf Zeile 58, nicht 57. Die übrigen Angaben stimmen.
- **Schriftbreite war in beiden Entwürfen ungeprüft.** Gemessen in M+ 1m mit 28 px im stummen Headless-Chrome:
  - Alle lateinischen Zeichen, Umlaute sowie „ “ – · × sind 14 px breit; „…“ und „→“ sind 28 px breit.
  - Das Nachrichtenfenster hat 780 px Inhalt. Das ergibt 55 Zellen ohne Gesicht und 43 mit Gesicht; „…“ zählt doppelt.
  - Heute sind 56 Zeilen zu lang (20 verschiedene Texte, bis 70 Zellen); keine davon wegen „…“.
  - Alle 256 Boxen und 444 Zeilen des Drehbuchs passen auch mit doppeltem „…“.
- **Startannahmen in Werkzeugen:**
  - `reach_game.cjs --welt` und `karte/extract.cjs` nehmen an, dass das Spiel auf einer Weltkarte (1–25) beginnt.
  - `t_klang.cjs` (T2) und `smoke.cjs` nehmen an, dass ein neues Spiel in Lindenfeld beginnt.
  - Alle vier werden über einen gemeinsamen Helfer `teststart.cjs` angepasst.
- **Walkthrough:** `walkthrough.cjs:346` drückt nach der Weltkarte von Hand OK. Das entfällt mit der neuen Weltkarte.

## 3. Feste Regeln (gelten unverändert)

**Testen**
- Tests nur stumm im Headless-Chrome: `--mute-audio` und `AudioManager.masterVolume = 0`. Das gilt auch für die Windows-Dateien (`www` im Headless-Chrome).
- Niemals Game.exe oder NW.js starten. Das heißt auch: kein `test_windows.cjs`, kein `exe_check.ps1`.
- Keine sichtbaren Fenster, keine Desktop-Screenshots. Bildschirmfotos nur per CDP aus der Headless-Seite.

**Quellen**
- Nichts aus dem Internet laden oder kaufen.
- Zusatzquellen nur aus `E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/`, byte-gleich. Hier: drei BGM aus BaseResource.
- Keine eigenen Bilder, keine bearbeitete Musik.

**Nicht anfassen**
- `../Das Haus am Moor` (`db.mjs` liest dort weiter nur Begriffe).
- `Entwürfe/Kampfsystem/` (nur lesen).
- Kein Action-Kampfsystem.
- Keine git-Aktionen in diesem Arbeitsschritt.

**Abstimmung mit der WeltKlang-Gruppe**
- `gen_world.mjs` niemals gleichzeitig laufen lassen.
- `check.mjs` nur um eigene Abschnitte erweitern.
- `t_klang.cjs` nur in T2 ändern, und zwar nach Absprache.
- Gemeinsame Regel: Zwischensequenzen schalten SW 30 AN und am Ende AUS (Musik-Spezifikation Zeile 567).

**Für spätere Releases** (nicht Teil dieses Schritts)
- Secret-Guard-Prüfung aller hochgeladenen Dateien und der Release-Notizen.
- Keine `.claude/`-, `*.jsonl`- oder `.env`-Dateien.
- Jeder Release: Handy-HTML kompakt, Handy-HTML mit Originalklang, PC-ZIP.

## 4. Spielablauf (Szenen)

### S1 Vorspann und Traum
Karte 310 „Traum vom Turm“. Startkarte des neuen Spiels, Ereignis „Prolog“, Autostart.

1. Der Bildschirm ist schwarz.
2. Wenn es schon Spielstände gibt, fragt das Spiel „Den Vorspann ansehen?“ mit den Optionen [Ja, ansehen | Nein, gleich aufwachen]. Abbrechen gilt als Nein; Nein springt zur Marke „Aufwachen“.
3. Lauftext (Theme2, Tempo 3, zentriert): tausend Jahre, sechs Völker, sechs Siegel, das Gras wird grau, Jorin träumt.
4. Musikwechsel auf 03_Creeping_Darkness. Einblenden auf den Sternenhimmel; die Kamera fährt 17 Felder hinab in den Turmsaal (Tor, Fackeln, Irrlichter). Jorin schaut sich um.
5. „???“ (Gesicht Evil 5, Name in Farbe 31) flackert herbei, spricht und tritt zwei Schritte vor. Sprechblase „!“, dann „Frag Berta, wer ich bin.“
6. Darkness5, Animation 101, violetter Blitz, Beben, Ausblenden.
7. SW 23 wird gesetzt, Ortswechsel ins Elternhaus.

### S2 Aufwachen
Map035, neues Ereignis „Aufwachen“, Autostart bei SW 23.

1. Jorin liegt im Bett (Zzz), dazu 03_Childhood_Memories und ein bläulicher Morgenton.
2. Elsa geht ans Bett. Gespräch: der Traum, Berta hat nach Jorin geschickt, ihr Haus liegt {RICHTUNG}, graues Gras an den Nordfeldern, Holzschwert.
3. Jorin springt aus dem Bett, Elsa geht zurück.
4. Steuerungs-Tipp.
5. Szene aus, SW 16 an.

### S3 Dorfmorgen
Vorhandenes Weltereignis „Einleitung“, neue Seiten; Autostart bei SW 23.

Jorin sagt einen Satz, dann erscheint der Ziel-Hinweis mit Richtung. Danach SW 24.

### S4 Berta, Erstgespräch
- Inhalt: Vorgeschichte und Auftrag.
- Geschenke: 3 Heiltränke, 100 Gold, Weltkarte. Ist die Bienenhöhle schon erledigt, zusätzlich eine Phönixfeder und SW 20.
- Danach SW 1 und Selbstschalter A. Selbstschalter A wie bisher, damit alte Spielstände passen.

### S5 Schattenüberfall
Lindenfeld vor Bertas Haus, Weltereignisse „Schattenfetzen“ und „Szene: Berta“. Autostart bei SW 1 und SW 23.

1. Ole ruft. Der Schatten gleitet heran.
2. Kampf-Tipp, dann der Lernkampf gegen Truppe 68: keine Flucht, Verlieren erlaubt.
3. Der Schatten zerfasert. Berta tritt aus der Tür und bannt ihn (Saint3, Animation 117).
4. Die Stimme des Schattens spricht, dann verschwindet er.
5. Berta heilt Jorin (Animation 41, alles voll).
6. SW 19.

### S6 Weltkarte mit Ziel
CE 1, jederzeit über den Gegenstand Weltkarte.

- Die Karte erscheint. CE 3 berechnet Ziel und Tipp.
- Die Meldung (abgedunkelt) steht oben, wenn Jorin in der Südhälfte steht (Welt-y ≥ 500), sonst unten.
- Eine Bestätigung schließt alles. Drinnen erscheint ein Ersatztext mit Ziel und Tipp.

### S7 Wendepunkte 1–6
CE 2 nach jedem Siegel-Boss. Er spielt nur, wenn die Siegelzahl über VAR 6 liegt.

- Morvak erscheint am Platz des besiegten Bosses: Bild Evil 5, flackernd, violetter Ton, 03_Creeping_Darkness.
- Je Stufe ein Dialog:
  1. Er nennt seinen Namen.
  2. Er droht dem Dorf.
  3. „Grüß meine Schwester“; danach Ziel „Berta“.
  4. Er bietet einen Handel an.
  5. Er hat Angst.
  6. „Ich warte oben im Turm“; danach Ziel „Turm“.
- Der erste anwesende Gefährte kommentiert. Morvak vergeht.
- Bei Stufe 6 läuft vorher CE 6: Licht, Waffe 17 angelegt, Fertigkeit 14 gelernt, SW 25.
- Am Ende wird VAR 6 auf die Siegelzahl gesetzt.

### S8 Bertas Geheimnis
Map032, ab VAR 6 ≥ 3.

- Szene mit 03_Childhood_Memories: Morvak ist ihr jüngerer Bruder und ging vor zwanzig Jahren zum Turm.
- Jorin erhält das Sternenbuch (Gegenstand 31). SW 21.
- Der Text des neuen Bücherregals ändert sich.
- Ab SW 25 sieht Berta die Klinge: SW 22.

### S9 Nachtgespräche
CE 5 beim Ausruhen: alle Gasthäuser über `inn()` und Elsas „Ausruhen“.

- Je Gefährte gibt es Stufe 1 nach dem Anwerben und Stufe 2 nach dem Boss seiner Heimat.
- Stufe 2 gibt einen Bonus: Selva MAT +5, Brakka ATK +5, Mira MaxMP +20, Fenn AGI +5.
- Höchstens ein Gespräch je Rast.

### S10 Gefährten und Älteste
- **Anwerben** in zwei Varianten: Heimat-Dungeon schon erledigt oder noch offen. Mira nennt Bente.
- **Bemerkungen vor und nach Bossen.**

| Boss | spricht |
|---|---|
| Wurzelruine | Selva |
| Alte Zwergenmine | Brakka |
| Sonnengrab | Fenn |
| Gezeitengrotte | Mira |
| Versunkener Tempel | Jorin (nur danach) |
| Eisgrotte | Jorin (nur danach) |

- **Dank der Ältesten** nach ihrem Siegel:

| Älteste | Siegel (Schalter) | Gabe |
|---|---|---|
| Eiba | Wald (SW 3) | 2 Manatränke |
| Varga | Berg (SW 4) | 2 Große Heiltränke |
| Leyla | Sand (SW 5) | Phönixfeder |
| Brakwa | Moor (SW 6) | 3 Gegengift |
| Torvald | Frost (SW 7) | Elixier |
| Miras Vater | Meer (SW 8) | nur Worte |
| Ole | nach dem Ende | nur Worte |

### S11 Turmtor
Weltereignis „Schattenturm“ mit CE 4 und Auswahl.

- Ohne 6 Siegel: „Siegel: \V[1] von 6“.
- Mit 6 Siegeln:
  1. Fehlt die Klinge, wird sie nachgereicht (CE 6).
  2. Die Siegel schweben, das Tor öffnet sich (Saint5, Animation 120, Open3, Beben).
  3. Morvak: „Endlich.“ Danach die Gefährten und Jorin.
  4. SW 9, dann die Auswahl [Hinein! | Erst mache ich mich bereit.].
- Ist SW 9 schon gesetzt, öffnet das Tor sofort.

### S12 Finale
Boss-Ereignis in Map307.

1. Dialog, mit eigenem Zweig, wenn Jorin das Sternenbuch hat.
2. Kampfmusik 03_The_Final_Battle, Kampf gegen Truppe 67. Bei 50 % TP spielt Seite 2: Morvak, die Gefährten, Jorin mit der Klinge.
3. Danach Erlösung: Bild People1 6, 03_Childhood_Memories, Buch-Zweig, Abschied, Morvak wird zu Licht.
4. Die Siegel schließen das Tor; Gegenstände 21–26 werden abgegeben.
5. SW 10 und SW 17, Ortswechsel zum Fest.

### S13 Fest und Abspann
Lindenfeld unter der Linde, Autostart bei SW 17.

1. Gefolge aus, Abendton, 03_A_Hero's_Return.
2. Elsa und Berta sprechen.
3. Jorin gibt das Sternenbuch an Berta (SW 26, die Kerze erscheint). Ohne Buch gibt es einen kurzen Dank.
4. Die Gefährten sprechen je nach Gruppe; Mira singt (ME Musical1).
5. Schluss, Applaus.
6. Abspann als Lauftext mit dem Spieltitel aus VAR 11.
7. „Ende – du kannst weiterspielen“.
8. SW 18, Gefolge an, Szene aus.

### S14 Danach
Elsa, Berta, Ole und die Ältesten haben Sätze für die Zeit danach. Linde und Kerze kann man ansehen.

## 5. Szenenregeln (gelten für jede Szene)

**Rahmen**
- `szeneStart({musik, vol})` setzt SW 30 AN (wahlweise mit BGM).
- `szeneEnde()` setzt SW 30 AUS. Dazu kommt ein Rückfall-Skript nur für den Fall ohne WeltKlang: `if (!window.WeltKlang) { … $gameMap.autoplay() … }`.
- Jede Befehlsliste, die SW 30 einschaltet, schaltet ihn im selben Ablauf wieder aus. Ein „Ereignis abbrechen“ (115) darf nur vor `szeneStart` stehen. `check.mjs` prüft das.

**Während SW 30**
- Ereignisse bewegen sich nicht von selbst (WeltSzene). Routen aus Befehl 205 laufen weiter.
- WeltKlang ruht.
- Kinobalken, je 40 px. Im oberen Balken steht der Hinweis „Enter oder Finger halten: schneller“.

**Textformate**
- Sprecherbox: Namenszeile `\\C[6]Name:\\C[0]` (für „???“ und Morvak `\\C[31]`) plus höchstens 3 Zeilen. Mit Gesicht höchstens 43 Zellen je Zeile, ohne 55.
- „erz“: abgedunkelte Box ohne Namen.
- „info“: normale Box.
- „erz“ und „info“: höchstens 4 Zeilen zu je 55 Zellen. Lauftext: 55 Zellen.
- „…“ und „→“ zählen 2 Zellen.
- Steuerzeichen im JS immer doppelt schreiben.
- Texte in Variablen (Ziel, Tipp) enthalten keine Steuerzeichen. Zahlen setzt das Skript direkt ein, weil MV `\V` innerhalb eines Variablenwerts nicht auflöst.

**Routen**
- Immer `skippable: true`, damit nichts hängen bleibt.
- Ziele: -1 Spieler, 0 dieses Ereignis, oder `'@Name'`. `@Name` wird beim Schreiben jeder Karte in die Ereignis-ID aufgelöst; fehlt der Name oder ist er doppelt, bricht der Bau ab.
- Wege von Figuren (etwa Elsa zum Bett) werden aus den Positionen berechnet und beim Bau gegen die Begehbarkeit geprüft.

**Positionen neuer Ereignisse**
- Weltereignisse liegen mindestens 13 Felder vom Kernrand entfernt, damit es keine Randkopien und keine doppelten Autostarts gibt.
- Jedes Feld ist begehbar, frei und keine Türstufe.
- Ausnahmen:
  - „Linde“ auf dem Stamm (Priorität 1, Ansprechen).
  - „Bücherregal“ auf dem Regal.
  - „Szene: Berta“ auf Bertas Türfeld (durchlässig, nur während der Szene sichtbar).

**Auswahl, Warten, Überspringen**
- Bei jeder Auswahl führt die erste Option weiter, denn der Autopilot wählt die erste.
- Keine Schleifen, die auf Tasten warten. Erlaubt sind nur Meldungen, Wartezeiten, Routen und Lauftext.
- Kein eigenes Überspringen. MV-Vorlauf: Enter oder Finger halten bedeutet doppeltes Tempo und blättert Texte. Spieler mit Spielstand bekommen die Vorspann-Frage.

**Musik und Kämpfe**
- Musik nur über Befehle in der Szene. Nach `szeneEnde` stellt WeltKlang den Ortsklang wieder her.
- Lernkampf mit „Verlieren erlaubt“. Der Endkampf bleibt wie bisher: Verlieren bedeutet Spielende.

## 6. Nummern (in ids.mjs)

**Schalter (SW)**
- 9 `turmOffen` wird jetzt benutzt.
- Neu:

| Nr. | Name |
|---|---|
| 17 | epilog |
| 18 | epilogFertig |
| 19 | ueberfall |
| 20 | bertaHonig |
| 21 | bertaWahrheit |
| 22 | bertaKlinge (statt E1s Selbstschalter B, damit CE 3 es lesen kann) |
| 23 | traum |
| 24 | dorfmorgen |
| 25 | klinge |
| 26 | buchLinde |

- 30 `klangPause` ist zugleich der Szenenschalter. 27–29 bleiben frei.

**Variablen (VAR)**

| Nr. | Name |
|---|---|
| 3 | diebesgut |
| 4 | ziel (Text) |
| 5 | tipp (Text) |
| 6 | wendepunkt |
| 7 | nachtSelva |
| 8 | nachtBrakka |
| 9 | nachtMira |
| 10 | nachtFenn |
| 11 | spieltitel (zentrierter Titel für den Abspann) |

**Allgemeine Ereignisse (CE, neu als Konstante `CE`)**

| Nr. | Name |
|---|---|
| 1 | weltkarte (umgebaut) |
| 2 | wendepunkt |
| 3 | ziel |
| 4 | turmtor |
| 5 | nacht |
| 6 | klinge |
| 30 | stehlen (repariert) |

**Datenbank**
- **Gegenstand 31 `sternenbuch`:** Schlüsselgegenstand, Symbol 187, Beschreibung „Morvaks altes Buch über die Sterne.\nVorne steht: „Für M., von B.““.
- **Gegner 48 `schattenfetzen`:** Bild Ghost, Farbton 250.
  - TP 38, MP 0, ATK 18, DEF 9, MAT 12, MDF 9, AGI 15, LUK 12.
  - EXP 12, Gold 4, schwach gegen Licht.
  - ATK 18 statt 26 aus dem Prototyp, damit der Lernkampf ungefährlich bleibt.
- **Truppen:**
  - 68 „Schattenüberfall“: zweimal Gegner 48 auf x 300 und 516, y 436.
  - 67 bekommt Seite 2: Gegner 1 hat höchstens 50 % TP, einmal je Kampf.
- **Karte:** `MAP.traum = 310`.
- **Balance:** Morvak (Gegner 47) mult 11 → 15, also etwa 28 900 TP. Grund: Morgenklinge und Lichtschwäche verdoppeln Jorins Schaden. Startwert; endgültig nach der Rundenmessung im Durchlauf (Abschnitt 12).

## 7. Plugin Projekt/js/plugins/WeltSzene.js (neu, vollständig)

Den folgenden Code genau so übernehmen. Er entspricht dem getesteten Prototyp (SHA-256 4dc99fea25cd…) und enthält zusätzlich Hinweis und Untertitel.

```js
//=============================================================================
// WeltSzene.js
//=============================================================================
/*:
 * @plugindesc Zwischensequenzen: Figuren halten still, Kinobalken mit Hinweis, Untertitel im Titelbild, alte Spielstaende nach einer Umbenennung.
 * @author Open-World-RPG
 *
 * @param Szenenschalter
 * @desc Ist dieser Schalter AN, laeuft eine Zwischensequenz. Derselbe Schalter laesst WeltKlang ruhen (Pausenschalter).
 * @default 30
 *
 * @param Balken
 * @desc Hoehe der Kinobalken oben und unten in Pixeln (0 = keine Balken).
 * @default 40
 *
 * @param Hinweis
 * @desc Kleiner Text rechts im oberen Balken (leer = keiner).
 * @default Enter oder Finger halten: schneller
 *
 * @param Untertitel
 * @desc Zeile unter dem Spieltitel im Titelbild (leer = keine). Setzt gen_world.mjs aus Werkzeuge/spielname.json.
 * @default
 *
 * @param AlteTitel
 * @desc Fruehere Spieltitel (Komma-Liste). Browser-Spielstaende mit diesen Titeln bleiben ladbar. Setzt gen_world.mjs.
 * @default Open-World-RPG
 *
 * @help
 * - Solange der Szenenschalter AN ist, bewegen sich Ereignisse nicht von selbst
 *   (Zufall, Verfolgen, eigene Route). Bewegungsrouten aus Befehl 205 laufen weiter.
 * - Kinobalken oben und unten blenden in 20 Bildern ein und aus (nur auf der Karte).
 * - Titelbild: optionaler Untertitel unter dem Spieltitel.
 * - Browser und Handy: DataManager.isThisGameFile akzeptiert auch die alten Titel,
 *   damit Spielstaende eine Umbenennung des Spiels ueberleben. NW.js ist nicht betroffen.
 * Keine Plugin-Befehle.
 */
var WeltSzene = WeltSzene || {};

(function(WS) {
    'use strict';
    var P = PluginManager.parameters('WeltSzene');
    var SW = Number(P['Szenenschalter'] || 30);
    var H = Number(P['Balken'] || 0);
    var HINWEIS = String(P['Hinweis'] || '');
    var UNTER = String(P['Untertitel'] || '');
    var ALT = String(P['AlteTitel'] || '').split(',').map(function(s) { return s.trim(); }).filter(Boolean);

    WS.aktiv = function() { return SW > 0 && !!$gameSwitches && $gameSwitches.value(SW); };

    // 1. Ereignisse halten still (erzwungene Routen laufen ueber updateRoutineMove weiter)
    var _updateSelfMovement = Game_Event.prototype.updateSelfMovement;
    Game_Event.prototype.updateSelfMovement = function() {
        if (WS.aktiv()) return;
        _updateSelfMovement.call(this);
    };

    // 2. Kinobalken (oben mit Hinweis)
    var _createUpperLayer = Spriteset_Map.prototype.createUpperLayer;
    Spriteset_Map.prototype.createUpperLayer = function() {
        _createUpperLayer.call(this);
        if (H <= 0) return;
        this._wsBalken = [];
        for (var i = 0; i < 2; i++) {
            var s = new Sprite(new Bitmap(Graphics.width, H));
            s.bitmap.fillAll('black');
            if (i === 0 && HINWEIS) {
                s.bitmap.fontSize = 16;
                s.bitmap.textColor = '#a0a0a0';
                s.bitmap.outlineWidth = 0;
                s.bitmap.drawText(HINWEIS, 0, 0, Graphics.width - 12, H, 'right');
            }
            this.addChild(s);
            this._wsBalken.push(s);
        }
        this._wsAnteil = WS.aktiv() ? 1 : 0;
        this.updateWsBalken();
    };
    var _update = Spriteset_Map.prototype.update;
    Spriteset_Map.prototype.update = function() {
        _update.call(this);
        if (this._wsBalken) this.updateWsBalken();
    };
    Spriteset_Map.prototype.updateWsBalken = function() {
        var ziel = WS.aktiv() ? 1 : 0, d = ziel - this._wsAnteil;
        this._wsAnteil += Math.max(-0.05, Math.min(0.05, d));
        var h = Math.round(H * this._wsAnteil);
        this._wsBalken[0].y = h - H;
        this._wsBalken[1].y = Graphics.height - h;
        this._wsBalken[0].visible = this._wsBalken[1].visible = h > 0;
    };

    // 3. Untertitel im Titelbild
    var _drawGameTitle = Scene_Title.prototype.drawGameTitle;
    Scene_Title.prototype.drawGameTitle = function() {
        _drawGameTitle.call(this);
        if (!UNTER) return;
        var b = this._gameTitleSprite.bitmap;
        b.fontSize = 28;
        b.outlineWidth = 6;
        b.drawText(UNTER, 20, Graphics.height / 4 + 64, Graphics.width - 40, 36, 'center');
    };

    // 4. Alte Spielstaende (Browser): Titelvergleich auch mit frueheren Titeln
    var _isThisGameFile = DataManager.isThisGameFile;
    DataManager.isThisGameFile = function(savefileId) {
        if (_isThisGameFile.call(this, savefileId)) return true;
        if (StorageManager.isLocalMode() || !ALT.length) return false;
        var info = this.loadGlobalInfo(), s = info && info[savefileId];
        return !!(s && s.globalId === this._globalId && ALT.indexOf(s.title) >= 0);
    };
})(WeltSzene);
```

Den Eintrag in `plugins.js` schreibt `gen_world.mjs` idempotent direkt nach WeltKlang:

`{"name":"WeltSzene","status":true,"description":"Zwischensequenzen: Stillstand, Kinobalken, Untertitel, alte Spielstaende","parameters":{"Szenenschalter":"30","Balken":"40","Hinweis":"Enter oder Finger halten: schneller","Untertitel":"<spielname.untertitel>","AlteTitel":"<alteTitel ohne aktuellen Titel, Komma>"}}`

Die Werte werden bei jedem Lauf aktualisiert, mit `JSON.stringify` maskiert. Der Szenenschalter ist immer `SW.klangPause`.

## 8. Änderungen je Datei

### Werkzeuge/spielname.json (neu, einzige Namensquelle)

Startinhalt, bis der Name feststeht:

`{ "titel": "Open-World-RPG", "untertitel": "", "dateiname": "Open-World-RPG", "paket": "open-world-rpg", "alteTitel": ["Open-World-RPG"], "version": "0.2" }`

- `paket`: nur Kleinbuchstaben, Ziffern und `-._` (NW.js).
- `alteTitel`: jeder frühere Titel. Der aktuelle Titel wird beim Schreiben herausgefiltert.

### Werkzeuge/world/ids.mjs
- SW und VAR um die Werte aus Abschnitt 6 erweitern.
- Neu: `CE`, `EN = { schattenfetzen: 48 }`, `MAP = { traum: 310 }`, `IT.sternenbuch: 31`, `TR.ueberfall: 68`.

### Werkzeuge/world/events.mjs
- **`indentList` exportieren** als `einruecken`. Sie wird für Allgemeine Ereignisse und Truppen-Seiten gebraucht und ersetzt E1s `flat()`, das identisch ist.
- **`text(lines, face = null, pos = 2, bg = 0)`:** neuer Parameter `bg` (1 = abgedunkelt).
  - Automatischer Umbruch: Zeilen über 55 Zellen (ohne Gesicht) bzw. 43 (mit Gesicht) werden an Leerzeichen umgebrochen, nie in Steuerzeichen.
  - Ist die erste Zeile eine Namenszeile (`^\\C\[\d+\][^\\]*:\\C\[0\]$`), wird sie in jeder Folgebox wiederholt; dann gibt es 3 Textzeilen je Box.
  - Ohne Überlänge bleibt die Ausgabe exakt wie heute: Boxen zu 4 Zeilen.
- **Neue Funktion `zellen(s)`:** sichtbare Breite in 14-px-Zellen.
  - `\V[n]` zählt 2, andere Steuerzeichen 0.
  - „…“ und „→“ zählen 2.
  - `check.mjs` und `story_texte.mjs` benutzen dieselbe Funktion.
- **Neue Bausteine:**
  - `bewegung(ziel, schritte, {wait = true, repeat = false, skippable = true})` erzeugt Befehl 205 und Zeilen 505 ohne indent. Der Name weicht vom privaten `route` ab.
  - `SCHRITT`: runter 1, links 2, rechts 3, hoch 4, sprung(x,y) 14, warte(f) 15, blickRunter 16, blickLinks 17, blickRechts 18, blickHoch 19, zumSpieler 25, tempo(n) 29, durchAn 37, durchAus 38, bild(name,i) 41, deckkraft(n) 42, se(name,vol) 44.
  - Kamera und Effekte: `bildlauf(richtung, n, tempo)` (204), `bildlaufWarten()` (204 [2,0,4]), `blitz(r,g,b,a,f,wait)` (224), `beben(stärke,tempo,f,wait)` (225).
  - Klang: `bgmAus(s)` (242), `bgs(name,vol)` (245), `bgsAus(s)` (246).
  - Ablauf: `gefolge(an)` (216: 0 an / 1 aus), `gemeinsam(id)` (117), `marke(n)` (118), `springe(n)` (119), `ereignisEnde()` (115).
  - Werte: `lerneFertigkeit(actor, skill)` (318 [0,actor,0,skill]), `ausruesten(actor, etype, id)` (319), `wertPlus(actor, p, n)` (317 [0,actor,p,0,0,n]), `varAusVar(id, quelle)` (122 [id,id,0,1,quelle]).
  - Text: `lauftext(zeilen, tempo = 3, ohneVorlauf = false)` (105/405).
- **`inn()`:** nach `recoverAll` folgt `gemeinsam(CE.nacht)`, noch vor dem Einblenden. Nur der Inhalt ändert sich, kein Zufall.
- **`say`** (unbenutzt und fehlerhaft) entfernen.

### Werkzeuge/world/story_texte.mjs (neu)
- Inhalt: das Drehbuch aus Anhang A, `SPRECHER`, `GEFAEHRTEN`, `ZIELE` und `NAECHSTES` aus Anhang B.
- Prüfung beim Import (wirft bei jedem Fehler):
  - Zeilenbreite mit `zellen()` und den Grenzen aus Abschnitt 5.
  - Zeilenzahl je Box, unbekannte Sprecher.
  - Steuerzeichen ohne Backslash: `/(^|[^\\])[CVNI]\[\d+\]/` nach Entfernen gültiger Codes.
  - Ziel- und Tipp-Texte höchstens 49 Zellen (wegen „Ziel: “ davor) und ohne Steuerzeichen.

### Werkzeuge/world/story.mjs (neu, letztes Modul im Erzeuger)

**Exporte**
- `afterShape(ctx, maps)`
- `vorSchreiben(map, id)`
- `gemeinsameEreignisse()` gibt `{1..6: {name, list}}` zurück; `db.mjs` schreibt sie.
- `truppenSeiten()` gibt Truppe 68 und Seite 2 für Truppe 67 zurück.
- Beim Import werden keine Dateien geschrieben.
- Die Szenen-Befehlslisten folgen dem Prototyp `story3/story.mjs` (Pfad in Abschnitt 14). Ablauf je Szene siehe Abschnitt 8a.

**Positionen ohne Planänderung**
- Elternhaus und Ältestenhaus aus `ctx.klangHaeuser`: `ort` „Lindenfeld“, `typ` „home“ mit dem Namen „Jorins Elternhaus“ bzw. `typ` „elder“. `mapId` ist die Innenkarte, `tuer` das Feld vor der Tür in Weltkoordinaten.
- Bett: Feld mit Kachel B(92) in der Elternhaus-Karte. Jorin liegt darauf; Ziel nach dem Aufstehen ist (x, y+1).
- Regal: das rechteste Feld mit B(77) in der Ältestenhaus-Karte, unter dem ein begehbares Feld liegt.
- Elsa und Berta: per Ereignisname „Mutter Elsa“ bzw. „Älteste Berta“.
- Bertas Tür: das Weltereignis, dessen Befehl 201 in die Ältestenhaus-Karte führt.
- Linde: Ortsmitte von Lindenfeld (`ctx.towns`, `mx`/`my`; dort steht `P.tree(0,0,true)`). Die Versätze werden einmal so eingestellt, dass heute genau diese Felder herauskommen (Map018-Koordinaten):

| Ereignis | Feld |
|---|---|
| Linde | (37,155) |
| Kerze | (36,155) |
| Fest: Berta | (37,156) |
| Fest: Elsa | (38,156) |
| Ziel Jorin | (37,158) |
| Fest (Autostart) | (38,159) |
| Fest: Selva | (35,158) |
| Fest: Mira | (35,157) |
| Fest: Brakka | (40,158) |
| Fest: Fenn | (40,157) |
| Laternen | (33,156), (42,156), (33,159), (42,159) |
| Schattenfetzen | (44,154) |
| Szene: Berta | (44,150) |
| Aufwachen (Map035) | (10,8) |
| Bücherregal (Map032) | (3,3) |

- `town_plans3.mjs` und `interiors.mjs` bleiben unverändert. Nur wenn die Ortsmitte nicht verfügbar ist, setzt Lindenfelds `center(P)` reine Daten `P.ctx.story = { linde: {mx: P.ox, my: P.oy} }`, ohne Zufallsaufruf.

**Ablauf in afterShape**
1. **Karte 310** bauen (Werte aus dem Prototyp):
   - `World(17,30)`.
   - Wände A(103) auf (3..13,18) und (3..13,27); A(111) auf (3..13,28..29); A(103) auf (3,18..27) und (13,18..27).
   - Boden A(41) auf (4..12,19..26). Danach `shapeAll`.
   - `emptyMap` mit tileset 4, displayName leer, Notiz `<Prolog><Weltstart:m,x,y>` (`chunkPos(ctx.start)`).
   - Parallaxe StarlitSky, `loopX`, `sx` -2, sichtbar. Autoplay-BGS Wind 40. Rennen aus, keine Begegnungen.
   - Ereignisse:
     - „Prolog“ (8,26): Seite 1 Autostart; Seite 2 Autostart bei SW 16: `$gameScreen.clear()`, SW 30 aus, Ortswechsel zum Weltstart, Blende 0.
     - „Traum: Morvak“ (8,20): Evil 5, Priorität 1, Tempo 2.
     - „Traum: Tor“ (8,18): !$Gate1 0, Richtung 8, Muster 1, dirFix.
     - „Traum: Fackel“ (5,18) und (11,18): !Flame 0, Schrittanimation.
     - „Traum: Irrlicht West“ (4,23) und „Traum: Irrlicht Ost“ (12,23): !Flame 5.
   - Eintrag: `maps[310] = {map, name: 'Traum vom Turm'}`. Dazu `ctx.prolog = {mapId: 310, x: 8, y: 25}`.
2. **Map035:** Ereignis „Aufwachen“ anhängen. Elsas Seiten ersetzen; alle vier Seiten behalten die Auswahl „Ausruhen“ (siehe 8a).
3. **Map032:** Bertas Seiten ersetzen und „Bücherregal“ anhängen.
4. **Weltereignisse:**
   - „Einleitung“: Seiten ersetzen.
   - „Schattenfetzen“ und „Szene: Berta“ an `w.events` anhängen.
   - Fest: „Fest“, die sechs „Fest: <Name>“-Figuren, vier „Fest: Laterne“, „Linde“ und „Kerze“ anhängen.
5. **Bosse** (über `ctx.DUNGEONS`, Ereignis „<name> Boss“ in `maps[D.mapId]`):
   - Bemerkung „vorher“ nach dem ersten Text und vor 132 einfügen, nur wenn der Gefährte in der Gruppe ist.
   - Nach den after-Texten „nachher“ einfügen, dann `gemeinsam(CE.wendepunkt)`. Das gilt für die sechs Siegel-Bosse, nicht für die Bienenhöhle.
   - Den Endboss in Map307 ganz durch die Finale-Liste ersetzen. Das Ziel ist Jorins Festplatz. Die alte Ersetzung in `content.mjs` wird damit wirkungslos und bleibt unberührt.
6. **Turmtor:** Weltereignis „Schattenturm“ mit trigger 1 bekommt `gateListe(turm.mapId, cave.entry.x, cave.entry.y)`.
7. **Anwerben:** Seite 1 von Selva, Brakka, Mira und Fenn in `w.events` neu bauen (Varianten erledigt/offen über den Boss-Schalter).
   - Die Mechanik bleibt: Auswahl [Komm mit uns! | Später vielleicht.] mit Abbrechen 1, `addActor`, Stufenangleich-Skript, Schalter, ME Fanfare1 und „\C[3]Name\C[0] gehört jetzt zur Gruppe!“.
8. **Älteste:**
   - Eiba, Varga, Leyla, Torvald und Brakwa bekommen zwei Seiten:
     - Seite 2, Bedingung Boss-Schalter: Dank, Gegenstand, Hinweis, Selbstschalter D.
     - Seite 3, Bedingung Boss-Schalter und Selbstschalter D: „danach“.
   - Miras Vater bekommt Seite 3, Bedingung SW 8 und Selbstschalter A, damit sein Geschenk nie verloren geht.
   - Ole bekommt Seite 2 bei SW 10.
   - Jede Ersetzung braucht genau einen Treffer je Name in `w.events` bzw. `maps`, sonst bricht der Bau ab. Ausnahme: Randkopien entstehen erst beim Schreiben.
9. **Prüfungen**, die den Bau bei einem Fehler abbrechen:
   - Für alle neuen Ereignisse: begehbar, frei, mindestens 13 Felder zum Kernrand (mit den Ausnahmen aus Abschnitt 5).
   - Elsas Weg ist frei.
   - `{RICHTUNG}` wird mit `himmelsrichtung(dx, dy)` von der Elternhaus-Tür zu Bertas Tür ersetzt; heute ergibt das „südwestlich“.

**vorSchreiben(map, id)**
- Löst `'@Name'` in den Befehlen 205, 212 und 213 jeder Karte auf. Dazu gehören die 25 Teilkarten, nachdem sie aus `w.events` zusammengesetzt sind, und alle Zusatzkarten.
- Fehlt ein Name oder ist er mehrdeutig, bricht der Bau ab.

### 8a. Befehlsfolgen (verdichtet; Texte nach Anhang A)

**Prolog** (Seite 1)
1. `script $gameScreen.startFadeOut(1)`; warten 2; `script $gameMap.setDisplayPos(0,0)`.
2. Morvak `deckkraft(0)` (ohne Warten). Irrlichter `deckkraft(150)`. Spieler `blickHoch`.
3. `szeneStart()`.
4. `ifScript('DataManager.isAnySavefileExists()')`: `vorspannFrage` und die Auswahl [Ja, ansehen | Nein, gleich aufwachen] mit Abbrechen 1; die zweite Option springt zu „Aufwachen“.
5. BGM Theme2 80; `lauftext(zentriert(vorspann), 3)`; `bgmAus(2)`; warten 60.
6. BGM 03_Creeping_Darkness 70; Einblenden; warten 30; `bildlauf(2,17,4)`; `bildlaufWarten`; warten 30.
7. Spieler: blickLinks, warte 20, blickRechts, warte 20, blickHoch.
8. `traum[0]`; SE Darkness3. Morvak `deckkraft` 60/120/190/255, dazwischen je warte 5.
9. `traum[1..3]`; Morvak zweimal runter; `traum2[0..1]`; Sprechblase 1 am Spieler; `traum2[2]`.
10. SE Darkness5 90; `anim(-1,101)`; `blitz(140,60,255,200,40,false)`; `beben(6,6,40,false)`.
11. Ausblenden; `bgmAus(2)`; `bgsAus(2)`; warten 60.
12. `marke('Aufwachen')`; SW 23 an; Ortswechsel `[0, Elternhaus, bett.x, bett.y+1, 8, 2]`.

**Aufwachen** (Seiten: [leer], [Autostart SW 23], [leer SW 16])
1. `script startFadeOut(1); $gamePlayer.locate(Bett); setDirection(2)`.
2. `szeneStart({musik: '03_Childhood_Memories', vol: 100})`; `tint(-40,-40,0,40,1)`; warten 30; Einblenden; Sprechblase 10; warten 20.
3. Elsa: hoch und links bis vor das Bett, `blickHoch`.
4. `aufwachen[0]`; SE Jump1; Sprechblase 1; restliche Boxen.
5. Elsa rechts und `blickLinks`; Spieler `sprung(0,1)` und `blickRechts`; `tint(0,0,0,0,60)`.
6. Elsa zurück, ohne Warten.
7. `aufwachenTipp`; `szeneEnde`; SW 16 an.

**Elsa** (vier Seiten, alle mit Bild People1 5)

| Seite | Bedingung | Text |
|---|---|---|
| 1 | keine | `elsa1` |
| 2 | VAR 6 ≥ 2 | `elsa2` |
| 3 | SW 25 | `elsa3` |
| 4 | SW 10 | `elsa4` |

Jede Seite endet mit der Auswahl [Ausruhen | Weiter] und Abbrechen 1. Ausruhen: Ausblenden, `recoverAll`, `gemeinsam(5)`, warten 30, Einblenden, `elsaRuhe`.

**Einleitung (Dorfmorgen)**
- Seite 1: leer, Priorität 0.
- Seite 2: Autostart bei SW 23: warten 10, `dorfmorgen`, SW 24.
- Seite 3: leer, bei SW 24.

**Berta** (alle Seiten mit Bild People1 7)
- **Seite 1, keine Bedingung:**
  1. `bertaErst`.
  2. Bei SW 2: `bertaErstBienenJa`, Phönixfeder, SW 20. Sonst `bertaErstBienenNein`.
  3. 3 Heiltränke, 100 Gold, Weltkarte; SE Item3; `bertaGeschenk`. Bei SW 2 zusätzlich `phoenixErhalten`.
  4. SW 1; Selbstschalter A.
- **Seite 2, Selbstschalter A** (Hinweis):
  - Siegel zählen. Bei 6 `bertaAlleSechs`, sonst `bertaHinweis`.
  - Honig-Block: bei SW 2 und noch nicht SW 20 `bertaHonig`, Phönixfeder, `phoenixErhalten`, SW 20.
- **Seite 3, A und VAR 6 ≥ 3:** ohne SW 21 das Geständnis, sonst der Hinweis. Ablauf des Geständnisses:
  1. `szeneStart(03_Childhood_Memories 75)`; `bertaGestaendnis`.
  2. Sternenbuch +1; SE Item3; `sternenbuchErhalten`; `bertaGestaendnis2`.
  3. SW 21; `szeneEnde`.
- **Seite 4, A und SW 25:** ohne SW 21 erst das Geständnis. Dann ohne SW 22 `bertaKlinge` und SW 22, sonst `bertaKlingeKurz`.
- **Seite 5, SW 10:** `bertaDanach`.

**Bücherregal**
- Seite 1, Priorität 1: `regal`.
- Seite 2, bei SW 21: `regalDanach`.

**Überfall**
Seite 2 von „Schattenfetzen“: Autostart bei SW 1 und SW 23, Bild Evil 4, Blick hoch.
1. `szeneStart`; `bgmAus(1)`; BGS Darkness 60.
2. Spieler `blickRunter`; Sprechblase 1; `ueberfall1`.
3. Dieses Ereignis: `durchAn`, `tempo(2)`, hoch, `durchAus`.
4. `ueberfallTipp`; Kampf 68 ohne Flucht, Verlieren erlaubt.
5. Dieses Ereignis flackert (deckkraft 120/255/120); `ueberfall2[0]`.
6. SE Door1; `@Szene: Berta` bekommt `bild(People1,7)` und `blickRunter`. Spieler `blickHoch`; `ueberfall2[1]`.
7. SE Saint3; `anim(0,117)`; Spieler `blickRunter`; `ueberfall3`.
8. SE Darkness5; dieses Ereignis deckkraft 80 → 0; `bgsAus(2)`.
9. Spieler `blickHoch`; `ueberfall4[0..3]`; `anim(-1,41)`; `recoverAll`; `ueberfall4[4]`.
10. SE Door1; Berta `bild('',0)`; `szeneEnde`; SW 19.

Seite 3 (SW 19) ist leer.

„Szene: Berta“ hat drei Seiten, alle durchlässig: [leer], [SW 1 + SW 23: Priorität 1, ohne Bild], [SW 19: leer].

**CE 2 Wendepunkt**
1. Siegel zählen.
2. Ist VAR 1 ≤ VAR 6: Ereignis abbrechen.
3. `szeneStart(03_Creeping_Darkness 70)`.
4. Je k = 1..6:
   1. Bei k = 6 zuerst `gemeinsam(6)`.
   2. ERSCHEINEN:
      - `script $gameTemp._szeneTon = $gameScreen.tone().slice()`.
      - Dieses Ereignis: `bild(Evil,5)`, `deckkraft(0)`, `durchAn`, `zumSpieler`.
      - SE Darkness3; `tint(-40,-60,-10,60,30)`; deckkraft 60/120/170.
   3. `wende<k>`; der erste anwesende Gefährte aus `wendeG[k]` spricht.
   4. VERSCHWINDEN:
      - deckkraft 110 → 50 → 0; `bild('')`; `durchAus`; deckkraft 255.
      - Ton auf `$gameTemp._szeneTon` zurück; warten 30.
   5. Bei k = 3 `wende3Ziel`, bei k = 6 `wende6Ziel`.
5. `varAusVar(6, 1)`; `szeneEnde`.

**CE 6 Klinge**
1. SE Saint3; `anim(-1,117)`; Blitz; `klinge[0]`.
2. Waffe 17 +1; `ausruesten(1,1,17)`; SE Item3; `klinge[1]`.
3. Wenn Fertigkeit 14 noch nicht gelernt: `lerneFertigkeit(1,14)` und `klingeSkill`.
4. SW 25.

**CE 4 Turmtor**
1. `szeneStart(03_Creeping_Darkness 70)`.
2. Wenn Waffe 17 fehlt (auch angelegt geprüft): `gemeinsam(6)`.
3. `tor[0]`; SE Saint5; `anim(0,120)`.
4. `tor[1]`; SE Open3; Blitz; `beben(4,6,40)`.
5. `tor[2]`; alle `torG`; `torJorin`.
6. `szeneEnde`; SW 9.

**Tor-Liste (Weltereignis „Schattenturm“)**
- Bei SW 9: SE Open3, Ortswechsel.
- Sonst: zählen.
  - Bei 6: `gemeinsam(4)` und die Auswahl [Hinein! | Erst mache ich mich bereit.] mit Abbrechen 1. Ja: SE Open3, Ortswechsel. Nein: `torNein`.
  - Sonst: `torZu`.

**CE 5 Nacht**
Je Gefährte in der Gruppe:
- VAR = 0: Stufe 1, VAR = 1, Ereignis abbrechen.
- Boss-Schalter an und VAR = 1: Stufe 2, `wertPlus`, VAR = 2, Ereignis abbrechen.

Boss-Schalter: Selva SW 3, Brakka SW 4, Mira SW 8, Fenn SW 5.

**Finale**
1. `szeneStart(03_Creeping_Darkness 75)`; `finaleVorher`; mit Sternenbuch `finaleBuch`; `finaleKampf`.
2. 132 → 03_The_Final_Battle 90; Kampf 67 ohne Flucht, ohne Verlieren; 132 → Battle1 80.
3. `anim(0,117)`; Blitz; dieses Ereignis `bild(People1,6)` und `zumSpieler`; BGM 03_Childhood_Memories 75.
4. `finaleNachher`; mit Buch `finaleNachherBuch`; `finaleAbschied`.
5. SE Saint5; deckkraft 170 → 85 → 0; `finaleLicht`.
6. Gegenstände 21–26 je -1; SE Saint3; weißer Blitz; `finaleTor[0]`.
7. Ausblenden; `finaleTor[1]`.
8. SW 10, SW 17; `bgmAus(3)`; warten 60; Ortswechsel zu Jorins Festplatz, Blick hoch, Blende 2.

**Fest** (Autostart bei SW 17; Seite 3 bei SW 18 leer)
1. `gefolge(false)`; `szeneStart("03_A_Hero's_Return" 80)`; `tint(68,-34,-34,0,1)`; Spieler `blickHoch`; warten 30; Einblenden.
2. Sprechblase 4 an Elsa; `fest1`.
3. Mit Sternenbuch: `festBuch`, Buch -1, SW 26. Sonst `festOhneBuch`.
4. Gefährten je nach Gruppe: Brakka Sprechblase 1; Mira `festG` mit Sprechblase 3, ME Musical1 und warten 150; Fenn Sprechblase 6.
5. `festSchluss`; SE Applause1; warten 60; `tint(-136,-136,-102,68,60)`.
6. `script` setzt VAR 11 auf den zentrierten `$dataSystem.gameTitle`.
7. `lauftext(zentriert(abspann))`; `ende`.
8. Ausblenden; `tint(0,0,0,0,1)`; SW 18; `gefolge(true)`; `szeneEnde`; warten 30; Einblenden.

Die Festfiguren haben je drei Seiten: [leer], [Bild bei SW 17, bei Gefährten zusätzlich „Actor in Gruppe“], [leer bei SW 18]. Die Laternen ebenso (!Flame 1, Schrittanimation). „Linde“: Priorität 1, Text `linde`. „Kerze“: Seite 2 bei SW 26 mit !Flame 1, Text `kerze`.

**CE 1 Weltkarte**

Auf der Weltkarte:
1. Bilder 1 und 2 wie bisher; warten 20; `gemeinsam(3)`.
2. Bei `WeltNahtlos.worldPos().y >= 500` Text oben, sonst unten. Hintergrund 1 (abgedunkelt), Zeilen `\\C[6]Ziel:\\C[0] \\V[4]` und `\\C[6]Tipp:\\C[0] \\V[5]`.
3. Bilder 1 und 2 löschen.

Drinnen: `gemeinsam(3)`, dann eine Box mit „Hier drinnen hilft die Weltkarte nicht weiter.“ und den beiden Zeilen.

Die Schleife mit `Input.isTriggered` entfällt.

**CE 3 Ziel**
Ein Skript (355/655), erzeugt aus `ZIELE`/`NAECHSTES` (Anhang B):
- zählt die Siegel nach VAR 1,
- wählt die erste passende Zeile,
- setzt VAR 4 und VAR 5 als Zeichenketten.

### Werkzeuge/world/db.mjs
- **System:**
  - `gameTitle` aus `spielname.json`.
  - `versionId = 1000000 + major·10000 + minor·100 + patch` aus `version` (0.2 ergibt 1000200).
  - Schalter- und Variablennamen laufen automatisch über SW/VAR.
- **CE 30:** `'Fenn hat \\V[3] Gold stibitzt!'`.
- **CE 1–6** aus `story.gemeinsameEreignisse()` (CE 1 nach 8a).
- **Gegenstand 31.** Gegner 48 (Grundlage Gegner 1, Werte aus Abschnitt 6, Eigenschaft Licht ×2).
- **Truppe 68 und Truppe 67 Seite 2** aus `story.truppenSeiten()`. Die Seite 2 enthält:
  - `kampf50.morvak`,
  - je anwesendem Gefährten die eigene Zeile,
  - wenn Jorin Waffe 17 trägt (`$gameActors.actor(1).hasWeapon($dataWeapons[17])`), `kampf50.jorin`.
- **Morvak mult 15.**

### Werkzeuge/world/gen_world.mjs
- Modulliste: `['towns.mjs', 'content.mjs', 'story.mjs']`.
- Vor jedem `writeMap` (Teilkarten und Zusatzkarten) `story.vorSchreiben(map, id)` aufrufen.
- **Start:**
  - `ctx.start` bleibt der Weltstart in Lindenfeld. `content.mjs` braucht ihn für die Erreichbarkeit.
  - Mit `ctx.prolog` werden `startMapId`, `startX` und `startY` auf 310/8/25 gesetzt.
  - Ausgabe: `Start: Karte 310 8 25 (Weltstart 18 47 145)`.
- **plugins.js:** WeltSzene-Eintrag und Parameter wie in Abschnitt 7. Werte aus `spielname.json`.
- Nichts sonst ändern. `baueKlang` lässt Karte 310 unberührt.

### Werkzeuge/world/check.mjs (nur neue Abschnitte)
- **Text:** Jede 401 und 405 in Karten, CommonEvents und Troops prüfen. Das Gesicht kommt aus der letzten 101. Grenze 55/43 mit `zellen()`; 405-Zeilen mit nur `\V[11]` werden übersprungen.
- **Steuerzeichen:** jedes Zeichen ohne Backslash ist ein Fehler. Das fängt den CE-30-Fehler.
- **SW 30:**
  - AN ohne späteres AUS im selben Ablauf ist ein Fehler.
  - 115 zwischen AN und AUS ist ein Fehler.
  - AN bis zum Listenende ist ein Fehler.
- **Verweise und Daten:**
  - Kein `'@'` mehr in 205/212/213; keine Route mit `indent: null`.
  - Schalter, die abgefragt, aber nie gesetzt werden: Fehler.
- **Start:**
  - Startkarte 310 existiert und hat ein „Prolog“-Ereignis mit Autostart.
  - Die Notiz `<Weltstart:m,x,y>` zeigt auf ein begehbares Weltfeld.
- **Plugins:** WeltSzene steht nach WeltKlang, Szenenschalter = `SW.klangPause`.
- **Story-Positionen:** begehbar, frei, mindestens 13 Felder zum Kernrand, mit den Ausnahmen aus Abschnitt 5.

### Werkzeuge/world/teststart.cjs (neu, gemeinsamer Helfer)
- `weltStart()`:
  - Liest `System.json`. Ist `startMapId` ≤ 25, ist das der Start.
  - Sonst kommt der Start aus der Notiz `<Weltstart:m,x,y>` der Startkarte. Fehlt sie, gibt es einen Fehler.
- `ohneProlog()` liefert den JS-Text: SW 16, 23 und 24 an, dann `$gamePlayer.reserveTransfer(m, x, y, 2, 0)`. Aufruf nach `DataManager.setupNewGame()`.

### Werkzeuge/world/reach_game.cjs
- Ist `startMapId` > 25, gilt der Systemstart als Eingang dieser Karte.
- `--welt` berechnet den Start mit `weltStart()`.

### Werkzeuge/world/walkthrough.cjs
- **Start:**
  - Nach „Neues Spiel“ `waitIdle(600000)`.
  - Steht die Figur nicht auf einer Weltkarte: `exitRoom()`, dann `waitIdle()` (Dorfmorgen).
- **Kapitel Lindenfeld:**
  - Marke „Die Älteste Berta wohnt im Haus mit dem roten Dach“.
  - Nach `exitRoom()` `waitIdle(300000)` (Überfall).
  - Weltkarte nur noch `reserveCommonEvent(1)` und `waitIdle()`; das manuelle `pressOk` entfällt.
- **Ende:**
  - Nach dem Schattenturm `waitIdle(900000)`.
  - Prüfen: SW 10, 17, 18 an; SW 30 aus; Map018; Jorin trägt Waffe 17; VAR 6 = 6.
- Titelmarke aus `spielname.json`.

### Werkzeuge/world/wt_auto.js
Am Kampfende (`BattleManager.endBattle`) `{truppe, runden: $gameTroop.turnCount(), sieg}` in `A.log` schreiben. Das ist die Balance-Messung.

### Werkzeuge/world/smoke.cjs
- **Standard:**
  1. Titel → Neues Spiel.
  2. Enter-Schleife, bis die Figur auf einer Weltkarte steht, kein Ereignis läuft und keine Meldung offen ist. Höchstens 300 s.
  3. Steht die Figur untätig im Elternhaus, Ortswechsel per `weltStart()`.
- **`--ohne-prolog`:** `setupNewGame` plus `ohneProlog()`.
- Ausgabe enthält SW 16, 23, 24.

### Werkzeuge/world/t_story.cjs
- Start wie `smoke`. Überfall und Fest laufen über `run()`.
- Endprüfung: SW 10 und 18, Waffe 17, Sternenbuch abgegeben (SW 26), falls Berta das Geständnis gemacht hat.

### Werkzeuge/world/t_klang.cjs
Nur T2: nach `setupNewGame` den Text `ohneProlog()` ausführen. Die Erwartungen bleiben gleich. In Absprache mit der Klang-Gruppe.

### Werkzeuge/world/t_szenen.cjs (neu)
- Portierung von `story3/test.cjs` gegen das echte Projekt, ohne Überlagerungen und ohne DLC-Rückfall.
- Eigener Server mit MIME-Typen für .css/.ttf/.ogg/.m4a, damit GameFont lädt. Er protokolliert jede 404.
- Headless, `--mute-audio`, `masterVolume = 0` über `addScriptToEvaluateOnNewDocument`.
- Turbo 4 über `SceneManager._deltaTime`; `wt_auto.js` bedient die Meldungen.
- Fälle A–O siehe Abschnitt 12. Ausgabe OK/FEHLT je Fall, Exit-Code 1 bei einem Fehler.
- Bildschirmfotos und Protokoll nach `%TEMP%/owrpg-szenen/`.

### Werkzeuge/world/t_gleich.cjs (neu)
Vergleich mit einem Schnappschuss von `Projekt/data` vor dem Umbau. OK nur, wenn:
- alle Kachel-Ebenen, Größen und Tilesets der Karten 1–307 gleich sind,
- jedes bisherige Ereignis dieselbe ID, denselben Namen und dieselbe Position hat,
- neue Ereignisse nur hinten stehen,
- neue Karten nur 310 sind.

### Werkzeuge/build/assets.js
Animationen aus CommonEvents sammeln (212, auch 337 für Truppen sind schon drin). Grund: CE 2, 4 und 6 spielen 101, 117 und 120.

### Werkzeuge/build/build_single.js und build_windows.js
- TITLE-Standard ist `spielname.titel`; ein Argument überschreibt ihn weiter.
- Standard-Ausgabenamen mit `dateiname` und `version`.
- `pkg.name = spielname.paket`. LIES-MICH mit dem Titel.

### Werkzeuge/karte/extract.cjs, viewer.html, assemble.cjs
- `extract.cjs`: Start über `weltStart()`. Karten mit `<Prolog>` bekommen `kind` „traum“.
- `viewer.html`: `document.title` und Überschrift aus `D.title`.
- `assemble.cjs`: Standardausgabe `Builds/<dateiname>-Karte.html`.

### README.md, STAND.md, CHANGELOG.md
- v0.2-Abschnitt: neuer Anfang, Szenen, Ziel-Anzeige, Morgenklinge, Fest und Abspann, neue Musik (BaseResource), versionId.
- Befehle für den Nutzer als eine lange PowerShell-Zeile, zum Beispiel:

`Set-Location "C:\Claude\RPG Maker\RPG Maker MV\Open-World-RPG\Werkzeuge\world"; node db.mjs; if ($?) { node gen_world.mjs }; if ($?) { node ..\build\klang_dateien.cjs --kopieren }; if ($?) { node check.mjs }; if ($?) { node reach_game.cjs --welt }; if ($?) { node t_szenen.cjs }`

### Unverändert
`content.mjs`, `town_plans*.mjs`, `interiors.mjs`, `towns.mjs`, `town_cozy.mjs`, `klang.mjs`, `WeltKlang.js`, `WeltNahtlos.js`, `compare_game.cjs`.

`compare_game.cjs` setzt nur SW 16 und springt direkt; alle neuen Ereignisse sind dort unsichtbar oder inaktiv. In `content.mjs` und `town_plans3.mjs` sind höchstens Hinweis-Kommentare erlaubt („Seiten ersetzt story.mjs“).

## 9. Musik und Dateien

| Szene | Musik |
|---|---|
| Vorspann | Theme2 (vorhanden) |
| Traum, Wendepunkte, Tor | 03_Creeping_Darkness (vorhanden) |
| Aufwachen, Geständnis, Erlösung | 03_Childhood_Memories (neu) |
| Endkampf | 03_The_Final_Battle (neu) |
| Fest und Abspann | 03_A_Hero's_Return (neu) |

- Titel bleibt Theme1, Kampf Battle1.
- **Kopieren** nur mit `node Werkzeuge/build/klang_dateien.cjs --kopieren`, nachdem `db.mjs` und `gen_world.mjs` die Namen benutzen. Danach `--pruefen` (SHA-256).
- **Kompakte HTML** (KLANG=kompakt): nimmt die drei Stücke automatisch aus BaseResource_Compressed. Dort ist nichts zu kopieren.
- **Größe:** Die HTML mit Originalklang wächst um rund 24 MB, davon 16 MB für 03_A_Hero's_Return.
- **Rückfall**, wenn die HTML mit Originalklang 70 MB übersteigt oder der Apostroph im Build Probleme macht: Das Fest nimmt 03_Party_at_the_Royal_Palace (eine Konstante `MUSIK.fest` in `story.mjs`).
- **Abspann:** nennt „RPG Maker MV (Standardpaket und BaseResource)“ und „©2015 KADOKAWA CORPORATION./YOJI OJIMA“.
- Keine Bilder kopieren. Alles Nötige liegt im Projekt.

## 10. Name

- `Werkzeuge/spielname.json` ist die einzige Quelle. Sie wird gelesen von:
  - `db.mjs` (gameTitle, versionId)
  - `gen_world.mjs` (Untertitel, AlteTitel)
  - Builds (Titel, Dateinamen, Paketname)
  - `walkthrough.cjs`
  - `assemble.cjs`
- Der Abspann liest den Titel zur Laufzeit (VAR 11).
- Nach der Namenswahl ändert man nur die JSON:
  1. neuer `titel`,
  2. alter Titel bleibt in `alteTitel`,
  3. dann `db.mjs` und `gen_world.mjs`.
- Browser- und Handy-Spielstände bleiben ladbar (WeltSzene AlteTitel, heute geprüft). NW.js speichert dateibasiert und ist nicht betroffen.

## 11. Alte Spielstände (v0.1)

- Die neue versionId führt beim Laden zu `reloadMapIfUpdated`, die neuen Seiten gelten sofort. Bestehende IDs bleiben, weil nur hinten angehängt wird; Truhen-Selbstschalter stimmen also.
- Ein v0.1-Stand hat SW 16 an und SW 23/24 aus:
  - Prolog, Aufwachen, Dorfmorgen und Überfall spielen nicht.
  - Berta hat Selbstschalter A und kommt auf die Hinweisseite.
  - Wendepunkte spielen ab dem nächsten neuen Siegel, ohne Nachholen.
  - Mit 6 Siegeln reicht das Tor die Klinge nach.
  - Wer v0.1 beendet hat (SW 10), sieht `bertaDanach`, aber kein Fest (SW 17 aus).
- Bekannte Grenze: Wer Wendepunkt 3 nie gesehen hat, bekommt Bertas Geständnis ohne Vorlauf. Das wird hingenommen.

## 12. Prüfplan (alles stumm, Headless, ohne sichtbare Fenster)

### P1 Statisch, nach jedem gen_world
- `node check.mjs`: 0 Probleme. Die 56 Überlängen von heute verschwinden durch den Umbruch.
- `node reach_game.cjs --welt`: 0 Probleme. „Traum vom Turm“ ist alles erreichbar; die Oberwelt vom Weltstart ist wie vorher.
- `node t_gleich.cjs <Schnappschuss>`: OK.
- `node ../build/klang_dateien.cjs --pruefen`: OK.

### P2 Szenentest
`node t_szenen.cjs`, 0 FEHLT, 404-Liste leer.

**A Start und Prolog**
- Start auf Map310 (8,25), der Bildschirm ist schwarz.
- Der Lauftext läuft, BGM Theme2 und danach 03_Creeping_Darkness.
- SW 30 ist an, die Balken sind sichtbar, der Hinweis ist gezeichnet.
- Morvak hat Deckkraft 255, die Kamera steht unten (displayY ≥ 13).

**B Aufwachen**
- Map035; Jorin auf (1,4), Elsa wieder auf (8,5).
- Während der Szene 03_Childhood_Memories, danach Innenraumklang laut WeltKlang.
- SW 30 aus, SW 16 an.

**C Dorfmorgen:** Map018, SW 24, Richtungstext.

**D Berta und Überfall**
- SW 1; 3 Heiltränke, 100 Gold, Weltkarte.
- Der Überfall startet auf Map018. Die Tiere stehen still (Position 3 s gleich).
- Kampf gegen Truppe 68; Berta erscheint in der Tür.
- Danach: SW 19, SW 30 aus, Balken weg, Tiere laufen wieder, Jorin voll geheilt, Bertas Bild leer.

**E Weltkarte**
- Bilder 1 und 2 sichtbar; die Meldung steht bei Lindenfeld oben und zeigt das passende Ziel, etwa „Sieh in der Bienenhöhle nach dem Rechten.“
- Eine Bestätigung schließt alles.
- Drinnen erscheint der Ersatztext mit Ziel.

**F Wendepunkte**
- Boss Wurzelruine im Spiel; der Kampf wird per Skript beendet. Ergebnis: SW 3, Waldsiegel, VAR 6 = 1, Morvak am Bossplatz, danach SW 30 aus und die Dungeon-BGM zurück.
- Ein erneuter Aufruf ohne neues Siegel spielt nichts.
- Stufe 2 mit Selva in der Gruppe: Selvas Zeile.

**G Nachtgespräche**
- Elsa „Ausruhen“ mit Selva: Stufe 1 (VAR 7 = 1).
- Nach SW 3: Stufe 2, MAT +5 (VAR 7 = 2).
- Die dritte Rast bleibt still.

**H Klinge:** Stufe 6 legt Waffe 17 an, Fertigkeit 14 ist gelernt, SW 25.

**I Berta**
- VAR 6 = 3 bringt das Geständnis, Sternenbuch, SW 21; das Regal zeigt den „danach“-Text.
- SW 25 bringt die Klingen-Seite, SW 22.
- CE 3 zeigt zu jedem Zustand die richtige Zeile.

**J Tor**
- Mit 6 Siegeln: Torszene, erste Option, Map307, SW 9.
- Ohne 6 Siegel: Hinweis, kein Ortswechsel.

**K Finale**
- Endkampf: Morvak-TP per Skript auf 40 %, Seite 2 erscheint, dann Sieg.
- Erlösung, Gegenstände 21–26 weg, SW 10 und 17.
- Fest auf Map018, Abspann mit Spieltitel, Ende, SW 18.
- Gefolge sichtbar, SW 30 aus, Festfiguren weg, Kerze sichtbar (SW 26), Linde ansprechbar.

**L Alte Spielstände**
- Ein Spielstand mit altem Titel ist ladbar, ein fremder nicht.
- Ein Stand mit versionId 58569641 lädt die Karte neu.
- v0.1-Zustand: kein Prolog, kein Überfall, Berta auf der Hinweisseite.

**M Vorspann-Frage:** Mit Spielstand erscheint die Frage. „Nein“ führt in weniger als 2 s zum Aufwachen, ohne Lauftext.

**N Daten:** keine Route mit indent null, keine `@`-Verweise, Musik je Szene wie festgelegt.

**O Klang-Übergabe:** Nach jeder Szene stellt WeltKlang den Ortsklang her; Lindenfeld nach dem Überfall wie in t_klang T2.

### P3 Bestehende Tests grün
- `smoke.cjs` mit Zusatz `t_start.cjs`.
- `t_story.cjs`.
- `t_klang.cjs` (T2 angepasst).
- `t_house.cjs`, `t_town.cjs`, `t_enemy.cjs`, `t_cross.cjs`.
- `compare_game.cjs`: keine neuen Abweichungen.
- `karte`: `extract` → `assemble` → `test_karte`.

### P4 Durchlauf
`node walkthrough.cjs --test` vom Titel bis zum Ende des Fests, ohne Teleport:
- keine Fehler, kein Spielende,
- Endzustand wie unter `walkthrough.cjs` beschrieben,
- Rundenprotokoll: Endkampf gewonnen, mindestens 6 Runden. Bei weniger als 6 Runden mult 17; bei einer Niederlage mult 13; danach erneut messen.

### P5 Builds
Nur bauen und per file:// stumm im Headless-Chrome prüfen:
- HTML mit Originalklang, HTML mit `KLANG=kompakt`, Windows-Ordner (www).
- `smoke` gegen beide HTML: Prolog bis Lindenfeld ohne Fehler.
- Keine fehlenden Dateien: Evil, !$Gate1, !Flame, StarlitSky, Ghost, BGM mit Apostroph.
- Titel und Untertitel kommen aus `spielname.json`.

### P6 Sichtprüfung
Per CDP-Bildschirmfoto: Traum, Aufwachen, Überfall mit Balken, Wendepunkt, Tor, Finale, Fest, Abspann, Weltkarte mit Ziel, Titelbild.

## 13. Reihenfolge der Umsetzung

Erst weitermachen, wenn der Prüfpunkt eines Schritts erfüllt ist.

**S0 Vorbereitung**
- Mit der Klang-Gruppe abstimmen: kein paralleles `gen_world`, auf ihren Arbeitsstand aufbauen, nichts zurücksetzen.
- `Projekt/data` als Schnappschuss nach Temp kopieren.
- Ausgangswerte notieren: Ergebnis von `check.mjs` und `reach_game.cjs --welt`; wenn vorhanden, die v0.1-Endkampfrunden.

**S1 Grundlagen ohne sichtbare Geschichte**
- Dateien: `spielname.json`, `ids.mjs`, `events.mjs` (Bausteine, Umbruch, `zellen`, Export `einruecken`, `inn` mit CE 5), `db.mjs` (Name, versionId, CE 30, Gegenstand 31, Gegner 48, Truppen, Morvak, CE 1/3), `WeltSzene.js` und der Plugin-Eintrag in `gen_world.mjs`, Textprüfung in `check.mjs`.
- Prüfen: `db.mjs`, `gen_world.mjs`, P1, `smoke --ohne-prolog` mit der Weltkarte samt Ziel.

**S2 Anfang**
- Dateien: `story_texte.mjs`, `story.mjs` (Karte 310, Aufwachen, Elsa, Dorfmorgen, Berta, Regal, Überfall, `vorSchreiben`), Modulliste und Start in `gen_world.mjs`, `teststart.cjs`, `reach_game.cjs`, `smoke.cjs`, `t_klang.cjs` T2.
- Dann `klang_dateien --kopieren`.
- Prüfen: P1, `t_szenen` A–E sowie L und M, `t_klang`, `smoke`.

**S3 Mitte**
- Inhalt: CE 2, 4, 5, 6, Bossbemerkungen, Anwerben, Älteste, Ole, Miras Vater, Turmtor.
- Prüfen: P1, `t_szenen` F–J, `t_story` bis zum Turm.

**S4 Ende**
- Inhalt: Finale (Truppe 67 Seite 2), Fest, Abspann, Linde und Kerze, Rundenprotokoll in `wt_auto`, Balance.
- Prüfen: P1, `t_szenen` K, N, O, `t_story` komplett, P4.

**S5 Werkzeuge, Name, Builds**
- Dateien: `assets.js`, die Build-Skripte, `extract.cjs`, `viewer.html`, `assemble.cjs`, Titelmarke im Walkthrough.
- Prüfen: P3, P5, P6.

**S6 Doku**
- README, STAND, CHANGELOG.
- Ein Release ist ein eigener Schritt mit den Secret-Guard-Regeln.

## 14. Risiken und Gegenmaßnahmen

| Risiko | Gegenmaßnahme |
|---|---|
| Zufall oder IDs verschieben sich | Neues nur in `story.mjs`/`afterShape` hinten anhängen; keine Planänderung; `t_gleich.cjs`. |
| Randkopien starten Autostarts doppelt | Regel „mindestens 13 Felder“ und Prüfung in `check.mjs`. |
| Konflikt mit WeltKlang | Gemeinsamer SW 30, Rückfall in `szeneEnde`, `gen_world` nie parallel, `check.mjs` nur ergänzen, T2 abgestimmt. |
| Zu lange Texte | Gemessene Breiten, Prüfung beim Import und global, Umbruch. |
| Autopilot hängt | Erste Option führt weiter, keine Tastenschleifen, Lauftext läuft von selbst, großzügige `waitIdle`-Zeiten. |
| Balance | mult 15 und gemessene Runden. |
| Szene bleibt stecken | `skippable`-Routen, Wege beim Bau geprüft, SW-30-Paarprüfung. |
| Dateigröße und Apostroph | Rückfall auf 03_Party_at_the_Royal_Palace. |
| Alte Spielstände | versionId, AlteTitel, Bedingungen so gewählt, dass v0.1-Stände weiterlaufen. |
| Prototyp-Abweichungen | Alles im echten Bau mit `t_szenen.cjs` neu prüfen. |

**Prototyp-Vorlagen** (nur lesen, solange Temp besteht), Ordner `C:/Users/Administrator/AppData/Local/Temp/claude/bdc49154eb610767/52417e61-7ef4-4fa3-85ae-87c306524aa0/scratchpad/`:
- `story3/story.mjs`: Befehlslisten
- `story3/test.cjs`: 55 Prüffälle
- `story3/t_alt.cjs`
- `story3/story_texte.mjs`: SHA b520a4276ed8…
- `story3/js/plugins/WeltSzene.js`
- `story3/shots/`
- `merge/font_mess.cjs`: Schriftmessung
- `merge/breite.mjs`: Überlängen im Projekt
- `merge/texte_check.mjs`

## Anhang A: Drehbuch (Inhalt von Werkzeuge/world/story_texte.mjs)

Geprüft: alle Zeilen passen mit „…“ = 2 Zellen. Gegenüber dem Prototyp geändert:
- `bertaErstBienenNein` sagt jetzt richtig „südöstlich“.
- `bertaKlinge` wird über SW 22 gesteuert, nicht über Selbstschalter B.

Boxformat: `[sprecher, ...zeilen]`. Sprecher `'erz'`, `'info'` und `'lauf'` siehe Abschnitt 5.

```js
export const SPRECHER = {
  jorin: { name: 'Jorin', face: { name: 'Actor1', index: 4 } },
  elsa: { name: 'Elsa', face: { name: 'People1', index: 5 } },
  berta: { name: 'Berta', face: { name: 'People1', index: 7 } },
  schatten: { name: '???', face: { name: 'Evil', index: 5 }, farbe: 31 },
  morvak: { name: 'Morvak', face: { name: 'Evil', index: 5 }, farbe: 31 },
  morvakAlt: { name: 'Morvak', face: { name: 'People1', index: 6 } },
  selva: { name: 'Selva', face: { name: 'Actor3', index: 7 } },
  brakka: { name: 'Brakka', face: { name: 'Actor1', index: 2 } },
  mira: { name: 'Mira', face: { name: 'Actor2', index: 3 } },
  fenn: { name: 'Fenn', face: { name: 'Actor3', index: 2 } },
  ole: { name: 'Ole' }   // ohne Gesicht: Namenszeile + 3 Zeilen zu 55 Zeichen
};
export const GEFAEHRTEN = ['selva', 'brakka', 'mira', 'fenn'];

export const T = {
  // ---------- Prolog (Map310) ----------
  vorspann: [['lauf',
    'Vor tausend Jahren kroch die Nacht',
    'aus einem Turm im Nordosten.',
    'Sie fraß Felder, Wälder und Lieder.',
    '',
    'Da schlossen sechs Völker einen Bund:',
    'Wald und Berg, Sand und Moor, Frost und Meer.',
    'Mit sechs Siegeln verschlossen sie das Tor,',
    'und der Turm schlief tausend Jahre lang.',
    '',
    'Doch in diesem Frühjahr wird im Norden',
    'das Gras grau. Jede Nacht ein Stück mehr.',
    '',
    'In Lindenfeld, einem Dorf in der Grünmark,',
    'schläft ein Bauernsohn namens Jorin.',
    'Und er träumt.']],
  vorspannFrage: [['info', 'Den Vorspann ansehen?']],
  traum: [
    ['jorin', 'Wo … bin ich hier?'],
    ['schatten', 'Ganz oben, kleiner Bauer. Im Turm,', 'den deine Völker einst verschlossen haben.'],
    ['jorin', 'Wer bist du?'],
    ['schatten', 'Einer, der wartet. Schon sehr lange.', 'Sechs Steine fehlen mir.', 'Sechs kleine Steine.']],
  traum2: [
    ['schatten', 'Und du wirst sie mir bringen.'],
    ['jorin', 'Niemals! Ich bring dir gar nichts!'],
    ['schatten', 'Oh doch. Du hörst mich ja schon.', 'Frag Berta, wer ich bin.']],
  // ---------- Aufwachen (Jorins Elternhaus) ----------
  aufwachen: [
    ['elsa', 'Jorin? … Jorin!'],
    ['jorin', 'Haah … Nur ein Traum.'],
    ['elsa', 'Du hast im Schlaf gerufen. Schon wieder.'],
    ['jorin', 'Da war ein Turm. Und ein Mann in Rüstung.', 'Ich soll Berta fragen, wer er ist.'],
    ['elsa', 'Berta? Seltsam. Sie hat heute früh', 'nach dir schicken lassen.'],
    ['elsa', 'Ihr Haus liegt {RICHTUNG} von hier.'],
    ['elsa', 'Und Jorin … Ole sagt, an den Nordfeldern', 'ist das Gras heute Nacht grau geworden.'],
    ['elsa', 'Frühstück gibt es, wenn du zurück bist.', 'Und vergiss dein Holzschwert nicht.']],
  aufwachenTipp: [['info', '\\C[6]Tipp:\\C[0] Mit Enter oder Antippen sprichst du Leute an.', 'Esc oder ein Tipp mit zwei Fingern öffnet das Menü.']],
  // ---------- Dorfmorgen (Welt, vor dem Elternhaus) ----------
  dorfmorgen: [
    ['jorin', 'Im Norden wird das Gras grau …', 'Ich geh besser gleich zu Berta.'],
    ['info', '\\C[6]Ziel:\\C[0] Sprich mit der Ältesten Berta.', 'Ihr Haus liegt {RICHTUNG} von hier.']],
  // ---------- Berta ----------
  bertaErst: [
    ['berta', 'Jorin. Gut, dass du so schnell kommst.'],
    ['jorin', 'Berta, ich hab von einem Turm geträumt.', 'Ein Mann in Rüstung. Er sagte, ich soll', 'dich fragen, wer er ist.'],
    ['berta', '… Dann ist es schlimmer, als ich dachte.'],
    ['berta', 'Die Graufäule frisst sich vom Schattenland', 'bis an unsere Felder. Der Turm erwacht.'],
    ['berta', 'Vor tausend Jahren verschlossen ihn', 'die sechs Völker mit sechs Siegeln.', 'Jedes Volk hütet seither eins davon.'],
    ['berta', 'Jetzt hat der Schatten die Hüter vergiftet.', 'Hol die Siegel zurück: Wald, Berg, Sand,', 'Moor, Frost und Meer. Der Weg ist deiner.'],
    ['berta', 'Mit allen sechs öffnet sich das Turmtor.', 'Und nur mit ihnen schließt man es wieder.'],
    ['jorin', 'Und der Mann aus meinem Traum?'],
    ['berta', 'Darüber reden wir, wenn du zurück bist.']],
  bertaErstBienenNein: [['berta', 'Fang klein an: In der Bienenhöhle', 'südöstlich von hier stimmt etwas nicht.', 'Sieh dort nach. Und nimm das hier mit.']],
  bertaErstBienenJa: [['berta', 'Du warst schon in der Bienenhöhle?', 'Dann kennst du die grauen Fäden.', 'Das ist sein Werk. Nimm das hier mit.']],
  bertaGeschenk: [['info', '\\C[3]3 Heiltränke\\C[0], \\C[3]100 Gold\\C[0] und die \\C[3]Weltkarte\\C[0] erhalten!', 'Die Karte kannst du unter „Gegenstand“ benutzen.']],
  phoenixErhalten: [['info', '\\C[3]Phönixfeder\\C[0] erhalten!']],
  bertaHonig: [
    ['berta', 'Graue Fäden um die Bienenkönigin?', 'Wie Spinnweben aus Rauch …'],
    ['berta', 'Das ist die Graufäule. Sie macht selbst', 'Tiere zu Dienern des Schattens.'],
    ['berta', 'Gut gemacht, Jorin. Nimm das für den Weg.']],
  bertaAlleSechs: [['berta', 'Alle sechs Siegel! Unglaublich.', 'Der Schattenturm liegt im Nordosten,', 'mitten im Schattenland. Viel Glück!']],
  bertaHinweis: [['berta', 'Siegel gesammelt: \\V[1] von 6.', 'Die Völker leben weit verstreut.', 'Frag in den Gasthäusern nach dem Weg.']],
  bertaGestaendnis: [
    ['jorin', 'Berta … er nennt dich seine Schwester.'],
    ['berta', 'Morvak. Ja. Er ist mein jüngerer Bruder.'],
    ['berta', 'Er war der klügste Kopf der Grünmark.', 'Er wollte wissen, was im Turm schläft.'],
    ['berta', 'Vor zwanzig Jahren ging er zum Turm.', 'Er kam nie zurück. Und dieses Frühjahr …'],
    ['berta', '… wurde das Gras grau. Ich wusste es.', 'Ich wollte es nur nicht glauben.'],
    ['jorin', 'Warum hast du es mir nicht gesagt?'],
    ['berta', 'Weil ich Angst hatte, Jorin.', 'Angst um ihn. Und Angst um dich.'],
    ['berta', 'Nimm das hier. Sein altes Sternenbuch.', 'Er hat es als Junge überall mitgeschleppt.']],
  sternenbuchErhalten: [['info', 'Das \\C[3]Sternenbuch\\C[0] erhalten!']],
  bertaGestaendnis2: [['berta', 'Vielleicht erinnert es ihn daran,', 'wer er einmal war. Er war einmal gut.', 'Vergiss das nicht.']],
  bertaKlinge: [
    ['berta', 'Die Klinge … die Morgenklinge ist erwacht.', 'Dann hast du alle sechs Siegel.'],
    ['berta', 'Der Turm steht im Nordosten,', 'mitten im Schattenland.', 'Nimm alle mit, die an dich glauben.'],
    ['berta', 'Bring meinen Bruder zur Ruhe, Jorin.'],
    ['jorin', 'Ich bring ihn nach Hause. Versprochen.']],
  bertaKlingeKurz: [['berta', 'Der Turm steht im Nordosten.', 'Bring meinen Bruder nach Hause, Jorin.']],
  bertaDanach: [['berta', 'Morvak hat seinen Frieden gefunden.', 'Ich spüre es. Danke dir, Jorin.'], ['berta', 'Die Welt ist groß. Geh und sieh sie dir an.']],
  regal: [['info', 'Lauter alte Bücher. Eins über die Sterne ist', 'ganz zerlesen. Vorne steht: „Für M., von B.“']],
  regalDanach: [['info', 'Morvaks alte Bücher. Berta hat keins weggegeben.', 'Eine Lücke zeigt, wo das Sternenbuch stand.']],
  // ---------- Schattenueberfall (Welt, vor Bertas Tuer) ----------
  ueberfall1: [
    ['ole', 'Jorin! Pass auf! Ein Schatten, mitten im Dorf!'],
    ['jorin', 'Was ist das für ein Ding?!']],
  ueberfallTipp: [['info', '\\C[6]Tipp:\\C[0] Im Kampf wählst du Befehle mit den', 'Pfeiltasten und Enter oder per Antippen.']],
  ueberfall2: [
    ['erz', 'Der Schatten zerfasert, aber er vergeht nicht.'],
    ['berta', 'Weiche, Schatten!', 'Hier hast du nichts verloren!']],
  ueberfall3: [
    ['schatten', 'Der Junge aus dem Traum. Wie rührend.'],
    ['schatten', 'Lauf nur, Bauernjunge.', 'Lauf zu deinen Siegeln. Ich warte.']],
  ueberfall4: [
    ['berta', 'Jorin! Bist du verletzt?'],
    ['jorin', 'Die Stimme … das war der Mann im Traum!'],
    ['berta', 'Er kennt dich also schon.', 'Dann bleibt uns keine Zeit mehr.'],
    ['berta', 'Geh, Jorin. Hol die Siegel.', 'Und komm heil wieder nach Hause.'],
    ['erz', 'Berta legt Jorin die Hand auf die Schulter.', 'Alle Wunden schließen sich.']],
  // ---------- Wendepunkte (CE 2), k = Zahl der Siegel ----------
  wende1: [
    ['schatten', 'Der erste Stein. Gut gemacht, Bauernjunge.'],
    ['morvak', 'Ich bin Morvak. Merk dir den Namen.'],
    ['jorin', 'Ich hab keine Angst vor dir!'],
    ['morvak', 'Das kommt noch, Jorin. Das kommt noch.']],
  wende2: [
    ['morvak', 'Zwei Siegel. Und weißt du, was', 'in der Zwischenzeit geschieht?'],
    ['morvak', 'Das Grau erreicht dein Dorf.', 'Deine Mutter sieht es jeden Morgen.'],
    ['jorin', 'Lass meine Mutter aus dem Spiel!'],
    ['morvak', 'Dann beeil dich lieber, Bauernjunge.']],
  wende3: [
    ['morvak', 'Drei. Du bist zäher, als du aussiehst.'],
    ['morvak', 'Grüß meine Schwester von mir.', 'Ach, das hat Berta dir nicht erzählt?'],
    ['jorin', 'Berta ist … deine Schwester?'],
    ['morvak', 'Frag sie, warum ich gegangen bin.', 'Frag sie, was sie dir verschwiegen hat.']],
  wende3Ziel: [['info', '\\C[6]Ziel:\\C[0] Frag Berta in Lindenfeld nach ihrem Bruder.']],
  wende4: [
    ['morvak', 'Vier Siegel. Lass uns verhandeln, Jorin.'],
    ['morvak', 'Bring mir die letzten zwei, und ich nehme', 'das Grau von der Grünmark. Mein Wort.'],
    ['jorin', 'Dein Wort? Du hast mein Dorf bedroht!'],
    ['morvak', 'Ich … Das war nicht ich. Das war …'],
    ['morvak', 'Genug! Bring mir die Siegel. Oder lass es.']],
  wende5: [
    ['morvak', 'Hör auf! Du weißt nicht, was du tust!'],
    ['morvak', 'Hinter dem Tor schläft die Nacht selbst.', 'Ich halte sie fest. Seit zwanzig Jahren.'],
    ['morvak', 'Ohne mich kommt sie frei. Denk daran.'],
    ['jorin', 'Er klang fast … ängstlich.']],
  klinge: [['erz', 'Die sechs Siegel leuchten auf.', 'Ihr Licht fließt zusammen und formt eine Klinge.'],
    ['info', 'Jorin erhält die \\C[3]Morgenklinge\\C[0] und trägt sie gleich.']],
  klingeSkill: [['info', 'Jorin beherrscht jetzt den \\C[3]Morgenstoß\\C[0].']],
  wende6: [
    ['morvak', 'Alle sechs. Dann komm, Jorin.', 'Ich warte oben im Turm.'],
    ['jorin', 'Erst nach Hause. Berta muss das wissen.']],
  wende6Ziel: [['info', '\\C[6]Ziel:\\C[0] Der Schattenturm im Nordosten.', 'Berta in Lindenfeld möchte dich vorher sehen.']],
  // je Wendepunkt spricht der erste anwesende Gefaehrte in dieser Reihenfolge
  wendeG: {
    1: [['selva', 'Die Bäume haben diesen Namen schon', 'einmal geflüstert. Vor zwanzig Jahren.'], ['brakka', 'Morvak, hm? Klingt wie ein Schnupfen.', 'Den kriegen wir auch noch weg.'],
      ['mira', 'Hörst du, wie leer seine Stimme klingt?', 'Als hätte er das Lachen vergessen.'], ['fenn', 'Ein Geist, der Steine sammelt?', 'Endlich mal Konkurrenz.']],
    2: [['brakka', 'Wer Mütter bedroht, kriegt meine Faust.'], ['mira', 'Er will dir Angst machen, Jorin.', 'Lass ihn nicht in dein Herz.'],
      ['fenn', 'Drohen kann jeder. Wir sind schneller.'], ['selva', 'Das Grau ist langsam. Wir sind es nicht.']],
    3: [['mira', 'Jede Familie hat ein Geheimnis.', 'Frag sie. Aber frag sie sanft.'], ['selva', 'Die Älteste und der Schatten …', 'Darum ist sie immer so traurig.'],
      ['fenn', 'Und ich dachte, meine Familie', 'wäre schwierig.'], ['brakka', 'Seine Schwester? Dann hatte der Kerl', 'ja doch mal ein Zuhause.']],
    4: [['fenn', 'Ein Handel ohne Pfand? Glaub ihm nichts.', 'Ich erkenne einen Betrüger. Ich bin einer.'], ['brakka', 'Mit Schatten handelt man nicht.', 'Man haut sie.'],
      ['selva', 'Wer das Grau bringt, kann es nicht nehmen.'], ['mira', '„Das war nicht ich“, sagt er.', 'Ich glaube, das stimmt sogar.']],
    5: [['selva', 'Vielleicht ist er selbst ein Gefangener.'], ['mira', 'Er hat Angst. Wie ein Kind im Sturm.'],
      ['brakka', 'Angst hin oder her. Das Grau muss weg.'], ['fenn', 'Ein Bösewicht mit Angst? Das ist neu.']],
    6: [['brakka', 'Was für eine Klinge! Darf ich mal?', '… Nein? Na gut.'], ['fenn', 'Die ist bestimmt ein Vermögen wert.', 'Keine Sorge, ich fass sie nicht an.'],
      ['mira', 'Sie leuchtet wie der Mond auf dem Meer.'], ['selva', 'Das Licht aller sechs Völker.', 'Jetzt sind wir bereit.']]
  },
  // ---------- Bemerkungen der Gefaehrten an Bossen (Schluessel = DUNGEONS key) ----------
  boss: {
    wurzel: { wer: 'selva', vorher: [['selva', 'Der Wurzelgeist … er hütete diesen Ort.', 'Der Schatten hat ihn ganz verdreht.']], nachher: [['selva', 'Ruh dich aus, alter Hüter.']] },
    mine: { wer: 'brakka', vorher: [['brakka', 'Grummel! Ich bin es, Brakka!', '… Er erkennt mich nicht mehr.']], nachher: [['brakka', 'Mach es gut, Grummel.', 'Ich bau dich wieder auf. Stein für Stein.']] },
    grab: { wer: 'fenn', vorher: [['fenn', 'Die Wächterin. Ich hab Geschichten gehört.', 'Keine davon geht gut aus.']], nachher: [['fenn', 'Kein Gold. Nur ein Stein. Typisch.']] },
    insel: { wer: 'mira', vorher: [['mira', 'Hörst du? Der Krake weint.', 'Der Schatten tut ihm weh.']], nachher: [['mira', 'Schlaf, Großer. Das Meer ist wieder still.']] },
    tempel: { wer: 'jorin', nachher: [['jorin', 'Graue Augen. Genau wie bei den Bienen.']] },
    grotte: { wer: 'jorin', nachher: [['jorin', 'Selbst der Drache war grau vor Schatten.']] }
  },
  // ---------- Anwerben ----------
  rekrut: {
    selva: {
      erledigt: { intro: [['selva', 'Du hast die Wurzelruine schon befreit?', 'Ohne mich? Die Bäume singen von dir.', 'Ich will sehen, wohin dein Weg führt.']],
        jorin: [['jorin', 'Dann komm mit. Der Weg ist noch lang.']], ja: [['selva', 'Gern. Meine Flammen gegen den Schatten!']] },
      offen: { intro: [['selva', 'Du bist der Junge aus Lindenfeld?', 'Die Bäume haben dich angekündigt.', 'Ich will die Wurzelruine befreien.']],
        jorin: [['jorin', 'Ich suche die Siegel. Hilfst du mir?']], ja: [['selva', 'Dann gehen wir zusammen.', 'Meine Flammen gegen den Schatten!']] },
      nein: [['selva', 'Gut. Die Bäume sagen mir, wenn du kommst.']] },
    brakka: {
      erledigt: { intro: [['brakka', 'Du hast Grummel besiegt? Den Steinriesen?', 'Danke, dass du ihn erlöst hast.', 'Ich schulde dir was, Bauer.']],
        jorin: [['jorin', 'Dann hilf mir mit den anderen Siegeln.']], ja: [['brakka', 'Abgemacht! Wer meinen Freund rettet,', 'hat eine Faust an seiner Seite.']] },
      offen: { intro: [['brakka', 'Ha! Ein Bauer, der Siegel sammelt?', 'Der Steinriese in der Mine war mein Freund.', 'Jemand hat ihn verhext.']],
        jorin: [['jorin', 'Dann holen wir ihn gemeinsam zurück.']], ja: [['brakka', 'Dann hauen wir den Zauber aus ihm raus.', 'Ich bin dabei!']] },
      nein: [['brakka', 'Überleg nicht zu lange, Bauer.']] },
    mira: {
      erledigt: { intro: [['mira', 'Das Meer ist wieder still. Warst du das?', 'Dann hast du den Kraken erlöst.', 'Ich möchte mit dir gehen.']],
        jorin: [['jorin', 'Wir können jede Hilfe brauchen.']], ja: [['mira', 'Ohne Heilerin kommt ihr sowieso', 'nicht weit. Ich komme mit.']] },
      offen: { intro: [['mira', 'Das Meer ist unruhig. Ich spüre es.', 'Du suchst die Siegel? Das Meersiegel liegt', 'in der Gezeitengrotte auf der Insel.'], ['mira', 'Bente am Steg hat ein Schiff für euch.']],
        jorin: [['jorin', 'Kommst du mit? Wir brauchen dich.']], ja: [['mira', 'Dann komme ich mit. Ohne Heilerin', 'kommt ihr sowieso nicht weit.']] },
      nein: [['mira', 'Das Meer wartet. Ich auch.']] },
    fenn: {
      erledigt: { intro: [['fenn', 'Du warst im Sonnengrab? Vor mir?!', 'Na schön. Respekt, Bauer.', 'Aber das Gold da drin war meins.']],
        jorin: [['jorin', 'Komm mit. Unterwegs gibt es genug Gold.']], ja: [['fenn', 'Jetzt redest du meine Sprache!']] },
      offen: { intro: [['fenn', 'Pssst. Ich gehe heute Nacht ins Sonnengrab.', 'Da drin liegt mehr Gold als in Lindenfeld.', 'Und angeblich ein Siegel.']],
        jorin: [['jorin', 'Mir geht es nur um das Siegel.']], ja: [['fenn', 'Na gut, zu zweit ist es sicherer.', 'Das Gold teilen wir gerecht. Also mir mehr.']] },
      nein: [['fenn', 'Dein Pech. Mehr Gold für mich.']] }
  },
  // ---------- Nachtgespraeche (CE 5), Stufe 1 und 2 ----------
  nacht: {
    selva: [[['selva', 'Kannst du auch nicht schlafen?'], ['jorin', 'Ich denk an den Turm. Und an mein Dorf.'], ['selva', 'Die Bäume haben von dir geflüstert.', 'Ein Junge, der zuhört. Das ist selten.'],
      ['jorin', 'Ich bin nur ein Bauer, Selva.'], ['selva', 'Bauern wissen, wann man säen muss.', 'Und wann man warten muss. Schlaf jetzt.']],
      [['selva', 'Die Wurzelruine war unser heiligster Ort.', 'Ich dachte, er ist für immer verloren.'], ['selva', 'Heute hat mir ein alter Baum zugeflüstert:', '„Danke.“ Das war für dich, Jorin.'],
        ['jorin', 'Für uns beide.'], ['info', '\\C[3]Selva\\C[0] fühlt sich dem Wald nah. \\C[3]Magie +5\\C[0]']]],
    brakka: [[['brakka', 'Hörst du das? Das ist mein Magen.'], ['jorin', 'Wir haben doch gerade gegessen!'], ['brakka', 'Eben. Er erinnert sich gern daran.', '… Sag mal, Bauer. Hast du Angst?'],
      ['jorin', 'Jeden Tag ein bisschen.'], ['brakka', 'Gut. Wer keine Angst hat, ist dumm.', 'Wer trotzdem geht, ist mutig. Gute Nacht!']],
      [['brakka', 'Grummel hat mir als Kind das Werfen', 'beigebracht. Mit Steinen, so groß', 'wie Schafe.'], ['brakka', 'Der Schatten hat ihn zerbrochen.', 'Aber ich bau ihn wieder auf.'],
        ['jorin', 'Ich helfe dir dabei. Versprochen.'], ['info', '\\C[3]Brakka\\C[0] ballt die Faust. \\C[3]Angriff +5\\C[0]']]],
    mira: [[['mira', 'Ich höre das Meer. Sogar hier im Land.'], ['jorin', 'Was sagt es denn?'], ['mira', 'Dass es Angst hat. Wie wir alle.', 'Mein Vater sagt, Angst ist wie Ebbe.'],
      ['mira', 'Sie geht. Und dann kommt die Flut zurück.']],
      [['mira', 'Das Meer singt wieder, Jorin. Hörst du?'], ['mira', 'In Möwenkap gibt es ein altes Lied', 'für alle, die heimkommen. Ich sing es dir,', 'wenn wir das hier überstanden haben.'],
        ['jorin', 'Ich halte dich beim Wort.'], ['info', '\\C[3]Mira\\C[0] summt leise. \\C[3]Max. MP +20\\C[0]']]],
    fenn: [[['fenn', 'Zwölf, dreizehn … nicht schlecht.'], ['jorin', 'Fenn! Wem hast du das abgenommen?'], ['fenn', 'Einem Händler, der Wasser teuer verkauft.', 'Ich hab es nur … umverteilt.'],
      ['fenn', 'Unser Brunnen in Sahir wird jedes Jahr', 'flacher. Meine kleine Schwester läuft', 'jeden Tag drei Stunden zum Wasser.'], ['jorin', 'Dann helfen wir ihr. Ohne Klauen.'], ['fenn', 'Ohne Klauen. Na gut. Meistens.']],
      [['fenn', 'Weißt du, was ich mit dem Grabgold mache?'], ['jorin', 'Lass mich raten: Es ist schon weg.'], ['fenn', 'Ich hab es der Oase geschenkt.', 'Für einen neuen Brunnen.', 'Erzähl es keinem. Ich hab einen Ruf.'],
        ['info', '\\C[3]Fenn\\C[0] grinst. \\C[3]Beweglichkeit +5\\C[0]']]]
  },
  // ---------- Turmtor (CE 4) ----------
  tor: [
    ['erz', 'Die sechs Siegel lösen sich aus Jorins Tasche', 'und schweben vor das schwarze Tor.'],
    ['erz', 'Eins nach dem anderen leuchtet in seiner Mulde.', 'Das Tor öffnet sich knirschend.', 'Die Siegel kehren zu Jorin zurück.'],
    ['morvak', 'Endlich.']],
  torG: { selva: [['selva', 'Der Wald steht hinter dir, Jorin.']], brakka: [['brakka', 'Ich geh vor. Ich bin am breitesten.']],
    mira: [['mira', 'Ich bleibe an deiner Seite.']], fenn: [['fenn', 'Und ich hinten. Rein strategisch.']] },
  torJorin: [['jorin', 'Jetzt gibt es kein Zurück mehr.']],
  torNein: [['jorin', 'Ich komme wieder. Bald.']],
  torZu: [['info', 'Ein schwarzes Tor mit sechs leeren Mulden.', 'Siegel: \\V[1] von 6.', 'Ohne alle sechs Siegel bleibt es verschlossen.']],
  // ---------- Finale (Map307) ----------
  finaleVorher: [
    ['morvak', 'Da bist du also. Der Junge aus dem Traum.', 'Du hast sie alle gebracht. Alle sechs.'],
    ['jorin', 'Nicht für dich. Um das Tor zu schließen.'],
    ['morvak', 'Hinter mir liegt die Nacht selbst.', 'Ich halte sie fest. Seit zwanzig Jahren.', 'Gib mir die Siegel, und ich halte sie ewig.'],
    ['jorin', 'Berta wartet auf dich. Deine Schwester.'],
    ['morvak', '… Berta.', 'Zu spät, Junge. Viel zu spät.']],
  finaleBuch: [
    ['jorin', 'Sie hat dir das hier aufgehoben.'],
    ['erz', 'Jorin hält das \\C[3]Sternenbuch\\C[0] hoch.'],
    ['morvak', 'Mein Sternenbuch …', 'Das hat sie all die Jahre behalten?'],
    ['morvak', 'Nein. Die Nacht lässt mich nicht gehen.']],
  finaleKampf: [
    ['jorin', 'Dann schließen wir das Tor. Ohne dich.'],
    ['morvak', 'Dann nehme ich sie mir!']],
  kampf50: { morvak: [['morvak', 'Ihr seid stärker, als ich dachte …', 'Aber die Nacht ist stärker als ihr!']],
    selva: [['selva', 'Für den Wald!']], brakka: [['brakka', 'Für Grummel!']], mira: [['mira', 'Das Meer ist mit uns.']], fenn: [['fenn', 'Hoffentlich hat er Gold dabei.']],
    jorin: [['jorin', 'Morgenklinge … zeig ihm das Licht!']] },
  finaleNachher: [
    ['morvak', 'Das Licht … es tut gar nicht weh.'],
    ['erz', 'Der Schatten löst sich von Morvak.', 'Zurück bleibt ein alter Mann.'],
    ['morvakAlt', 'Ich wollte die Nacht nur verstehen.', 'Aber sie hat mich zuerst verstanden.'],
    ['jorin', 'Komm mit nach Hause, Morvak.', 'Berta wartet auf dich.']],
  finaleNachherBuch: [['morvakAlt', 'Gib ihr das Buch zurück.', 'Sie soll es unter die Linde legen.', 'Dort haben wir als Kinder gelesen.']],
  finaleAbschied: [['morvakAlt', 'Sag Berta … es tut mir leid.', 'Und schließ das Tor, Jorin. Für immer.']],
  finaleLicht: [['erz', 'Morvak lächelt. Dann wird er zu Licht.']],
  finaleTor: [
    ['erz', 'Die sechs Siegel lösen sich von Jorin.', 'Sie schweben zum Tor und schließen es für immer.'],
    ['erz', 'Über dem Schattenland reißt der Himmel auf.', 'Zum ersten Mal seit zwanzig Jahren', 'scheint dort wieder die Sonne.']],
  // ---------- Fest in Lindenfeld ----------
  fest1: [
    ['elsa', 'Jorin! Mein Junge!', 'Ich hab jeden Abend eine Kerze', 'ins Fenster gestellt.'],
    ['berta', 'Du bist zurück. Und das Gras wird grün.'],
    ['berta', 'Ich habe gespürt, wie er gegangen ist.', 'Mein Bruder hat am Ende das Licht gesehen.'],
    ['jorin', 'Er hat gesagt, es tut ihm leid.']],
  festBuch: [
    ['jorin', 'Und er bat mich, dir das hier zu geben.'],
    ['erz', 'Jorin gibt Berta das \\C[3]Sternenbuch\\C[0].'],
    ['berta', 'Sein Sternenbuch … Danke, Jorin.', 'Es bekommt einen Platz unter der Linde.']],
  festOhneBuch: [['berta', '… Danke, Jorin. Für alles.']],
  festG: { selva: [['selva', 'Im Norden treiben die Bäume wieder aus.', 'Der Wald wird sich an dich erinnern.']], brakka: [['brakka', 'Und ich bau Grummel wieder auf!', 'Wer hilft mit? Alle? Sehr gut!']],
    mira: [['mira', 'Das Lied für alle, die heimkommen.', 'Jetzt darf ich es endlich singen.']], fenn: [['fenn', 'Ich hab übrigens nichts mitgenommen.', 'Aus dem Turm. Fast nichts.']] },
  festSchluss: [
    ['jorin', 'Wir haben es zusammen geschafft.', 'Aber die Welt ist so groß.', 'Ich will sie sehen.'],
    ['berta', 'Dann geh, Jorin. Die Wege warten.'],
    ['elsa', 'Aber zum Abendessen bist du zu Hause!']],
  abspann: [['lauf', '\\C[6]\\V[11]\\C[0]', '', 'Eine Geschichte aus der Grünmark', '',
    '\\C[3]Jorin\\C[0] – der Bauernsohn', '\\C[3]Selva\\C[0] – Hüterin des Waldes', '\\C[3]Brakka\\C[0] – die Felsfaust',
    '\\C[3]Mira\\C[0] – Stimme der Gezeiten', '\\C[3]Fenn\\C[0] – der Sandfuchs', '',
    '\\C[3]Berta\\C[0] – Älteste von Lindenfeld', '\\C[3]Elsa\\C[0] – Jorins Mutter', '\\C[3]Morvak\\C[0] – der Gelehrte', '',
    'Gemacht mit RPG Maker MV', 'Grafik, Musik und Klänge:', 'RPG Maker MV (Standardpaket und BaseResource)',
    '©2015 KADOKAWA CORPORATION./YOJI OJIMA', '', 'Danke fürs Spielen!']],
  ende: [['info', '\\C[3]Ende\\C[0]', 'Die Geschichte ist erzählt. Die Welt noch lange nicht.', 'Du kannst weiterspielen.']],
  linde: [['info', 'Die alte Linde. Sie gab dem Dorf seinen Namen.']],
  kerze: [['info', 'Unter der Linde liegt Morvaks Sternenbuch.', 'Jemand hat eine Kerze danebengestellt.']],
  // ---------- Elsa (Seiten nach Fortschritt) ----------
  elsa1: [['elsa', 'Pass auf dich auf, Jorin.', 'Wenn du müde bist, leg dich hin.']],
  elsa2: [['elsa', 'Das Grau ist bis an unseren Zaun gekommen.', 'Beeil dich. Aber sei vorsichtig.']],
  elsa3: [['elsa', 'Was für eine Klinge! Sie leuchtet ja.', 'Komm mir heil zurück, hörst du?']],
  elsa4: [['elsa', 'Mein Sohn hat die Grünmark gerettet!', 'Ich erzähle es jedem. Zweimal.']],
  elsaRuhe: [['info', 'Alle sind wieder bei Kräften.']],
  // ---------- Dank der Aeltesten (nur Zeilen; Namenszeile mit vollem NPC-Namen setzt story.mjs) ----------
  aelteste: {
    eiba: { dank: ['Die alten Bäume flüstern wieder ohne Schmerz.', 'Das Waldvolk dankt dir, Jorin. Nimm das.'], danach: ['Der Wald vergisst dich nicht.'], got: '\\C[3]2 Manatränke\\C[0] erhalten!' },
    varga: { dank: ['Der Berg brummt wieder zufrieden. Grummel war', 'unser Freund. Danke, dass du ihn erlöst hast.'], danach: ['Die Mine gehört wieder uns. Dank dir.'], got: '\\C[3]2 Große Heiltränke\\C[0] erhalten!' },
    leyla: { dank: ['Die Grabwächterin schläft wieder.', 'Die Oase atmet auf. Nimm das, Jorin.'], danach: ['Möge der Wind dich tragen, Jorin.'], got: '\\C[3]Phönixfeder\\C[0] erhalten!' },
    brakwa: { dank: ['Das Wasser steigt nicht mehr.', 'Das Moor gibt, das Moor nimmt. Heute gibt es.'], danach: ['Unsere Boote fahren wieder. Dank dir.'], got: '\\C[3]3 Gegengift\\C[0] erhalten!' },
    torvald: { dank: ['Tausend Jahre Wache, und ein Bauernsohn', 'erledigt den Drachen. Respekt. Nimm das.'], danach: ['Frostwacht steht in deiner Schuld.'], got: '\\C[3]Elixier\\C[0] erhalten!' },
    miraVater: { dank: ['Das Meer ist ruhig wie lange nicht.', 'Pass gut auf meine Tochter auf, hörst du?'] },
    ole: { dank: ['Ein Held aus Lindenfeld! Das erzähl ich', 'noch meinen Enkeln.'] }
  }
};
```

**Zuordnung der Ältesten-Texte**

| Schlüssel | Ereignis | Bedingung | Gabe |
|---|---|---|---|
| eiba | „Baumhüterin Eiba“ | SW 3 | Gegenstand 3 ×2 |
| varga | „Steinrätin Varga“ | SW 4 | Gegenstand 2 ×2 |
| leyla | „Sippenmutter Leyla“ | SW 5 | Gegenstand 5 ×1 |
| brakwa | „Moormutter Brakwa“ | SW 6 | Gegenstand 4 ×3 |
| torvald | „Hauptmann Torvald“ | SW 7 | Gegenstand 6 ×1 |
| miraVater | „Miras Vater“ | SW 8 + Selbstschalter A | – |
| ole | „Älteste-Wegweiser Ole“ | SW 10 | – |

**Zuordnung der Anwerbe-Schalter**

| Gefährte | Boss-Schalter | eigener Schalter |
|---|---|---|
| Selva | SW 3 | SW 11 |
| Brakka | SW 4 | SW 12 |
| Mira | SW 8 | SW 13 |
| Fenn | SW 5 | SW 14 |

**Nachtgespräche, Bonus mit Befehl 317:** Selva Wert 4 +5, Brakka Wert 2 +5, Mira Wert 1 +20, Fenn Wert 6 +5.

## Anhang B: Ziel-Anzeige (CE 3, Daten in story_texte.mjs)

Regeln für die Texte:
- Die erste passende Zeile gilt.
- Texte ohne Steuerzeichen, höchstens 49 Zellen.
- Platzhalter: `{k}` ist die Siegelzahl, `{g}` steht für VAR 2, `{n}` für den ersten noch fehlenden Eintrag aus `NAECHSTES`.

```js
export const ZIELE = [
  { wenn: 'SW10', ziel: 'Die Grünmark ist gerettet. Die Welt gehört dir.', tipp: 'Geheimnisse gefunden: {g}' },
  { wenn: 'SW9', ziel: 'Besiege Morvak oben im Schattenturm.', tipp: 'Vor ihm wartet ein Heilkristall.' },
  { wenn: 'k==6', ziel: 'Zum Schattenturm im Nordosten!', tipp: 'Berta in Lindenfeld möchte dich vorher sehen.', tippMitSW22: 'Nimm alle mit, die an dich glauben.' },
  { wenn: 'VAR6>=3 && !SW21', ziel: 'Frag Berta in Lindenfeld nach ihrem Bruder.', tipp: '{n}' },
  { wenn: 'SW1 && !SW2 && k==0', ziel: 'Sieh in der Bienenhöhle nach dem Rechten.', tipp: 'Sie liegt südöstlich von Lindenfeld.' },
  { wenn: 'SW1', ziel: 'Hol die Siegel der sechs Völker: {k} von 6.', tipp: '{n}' },
  { wenn: 'sonst', ziel: 'Sprich mit der Ältesten Berta in Lindenfeld.', tipp: 'Ihr Haus hat ein rotes Dach.' }
];
// Reihenfolge wie im Walkthrough; Gegenstand-Nr. des Siegels -> Tipp
export const NAECHSTES = [[21, 'Waldsiegel: Wurzelruine, nordwestlich'], [22, 'Bergsiegel: Alte Zwergenmine, nördlich'], [23, 'Sandsiegel: Sonnengrab, östlich'],
  [26, 'Meersiegel: Gezeitengrotte, per Schiff'], [24, 'Moorsiegel: Versunkener Tempel, westlich'], [25, 'Frostsiegel: Eisgrotte, hoher Norden']];
```

`story.mjs` übersetzt die Tabelle in ein einziges Skript, das die Schalter, Variablen und Gegenstände direkt abfragt. Weil nichts gespeichert wird, stimmt die Anzeige auch für alte Spielstände.

## Betroffene Dateien
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/spielname.json
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/ids.mjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/events.mjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/story_texte.mjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/story.mjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/db.mjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/gen_world.mjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/check.mjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/reach_game.cjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/teststart.cjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/t_szenen.cjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/t_gleich.cjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/walkthrough.cjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/wt_auto.js
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/smoke.cjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/t_story.cjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/t_klang.cjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/build/assets.js
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/build/build_single.js
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/build/build_windows.js
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/karte/extract.cjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/karte/viewer.html
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/karte/assemble.cjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/js/plugins/WeltSzene.js
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/js/plugins.js
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/data/System.json
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/data/CommonEvents.json
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/data/Items.json
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/data/Enemies.json
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/data/Troops.json
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/data/MapInfos.json
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/data/Map310.json
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/data
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/README.md
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/STAND.md
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/CHANGELOG.md

## Zu kopierende Ressourcen
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_Childhood_Memories.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_Childhood_Memories.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_The_Final_Battle.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_The_Final_Battle.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_A_Hero's_Return.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_A_Hero's_Return.m4a
