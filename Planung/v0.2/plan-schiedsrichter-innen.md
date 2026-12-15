# Endgültige Spezifikation Punkt 4: Innenräume (mit Galerie aus Punkt 3)

> **Hinweis (13.12./14.12.2026):** Diese Planung entstand mit einer älteren Vorgabe, nach der auch ExtraAssets, Freebies und andere DLC-Pakete erlaubt waren. Verbindlich ist die Nutzerregel: nur Originaldateien aus dem Standard-RTP (`NewData`) und `dlc/BaseResource`, byte-gleich und per SHA-256 geprüft, nichts selbst erstellen. Ausnahme: Die kompakte Handy-HTML darf die offiziell komprimierten Klänge aus `dlc/BaseResource_Compressed` nutzen. Ob `dlc/parallax_Resource_Pack` für Punkt 3 erlaubt ist, muss der Nutzer noch entscheiden.

# Endgültige Spezifikation „Gemütliche Innenräume mit Galerie“

Update v0.2: Punkt 4 (Innenräume voller und gemütlicher) und aus Punkt 3 das zweite Stockwerk mit Geländer. Projekt: `C:\Claude\RPG Maker\RPG Maker MV\Open-World-RPG`. Alles wird im Generator `Werkzeuge/world` gebaut, Karten werden nie direkt bearbeitet. Stand: 14.12.2026.

Grundlagen:
- Entwurf 1 „Gemütlichkeit zuerst“ (E1) und Entwurf 2 „Ordnung zuerst“ (E2).
- Stichproben im Projekt (nur gelesen).
- Eigene Prototypen im Scratchpad (Abschnitt 16).

Bei dieser Bewertung wurde keine Projektdatei verändert und keine git-Aktion ausgeführt.

---------------------------------------------------------------------------------------------------
## 0. Kurzfassung

**Was der Nutzer sieht**
- **Belebte Raummitte:** Tischgruppe auf einem Teppich, mit Gedeck und Kerzenleuchter. Kleinkram steht an den Wänden und in den Ecken. Möbel stehen an den Wänden, die Mitte lässt sich umrunden.
- **Licht:**
  - Kaminfeuer, Wandlampen, Laternen und Feuerschalen flackern (Ereignisbilder !Flame, !Other2).
  - Am Feuer döst eine Katze: in jedem Gasthaus, in etwa 40 % der Wohnhäuser.
- **Saubere Kanten wie im Editor:** Teppiche mit Rand, Theken und Tafeln mit Vorderkante, Deckenkanten, Wandschatten.
- **Gasthäuser:**
  - 5 mit Galerie:
    - Lindenfeld
    - Kreuzweg mit zwei Treppen (Rundweg)
    - Frostwacht-Langhaus mit Schlafboden und Feuergrube
    - Sylvenheim mit Strohmatten-Galerie
    - Felsenhall mit Holzempore über Steinboden
  - 2 mit Podest: Shanty-Bühne in Möwenkap, Diwan in der Oase Sahir.
  - 1 kompakte Pfahlschänke in Moorwinkel.
  - Zur Galerie führt eine Treppe mit Handlauf, oben läuft eine lückenlose Brüstung.
  - **Hinunterschauen:** An der Brüstung „Untersuchen“ fährt die Kamera 4 Felder nach unten. Oben steht ein Satz über die Gaststube, dann fährt sie zurück.
  - Auf jeder Galerie und auf dem Diwan steht eine Truhe.
- **Völker und Häuser:**
  - Jedes Volk hat eigene Wände, Böden, Teppiche und Möbel.
  - Alle Wohnhäuser eines Ortes sehen verschieden aus.
  - Das Thema des Hauses passt zum Angebot des Bewohners, z. B. Bäckerin mit Brotregal, Heiler mit Arzneiregal.
- **Untersuchen:** In jedem Raum gibt es 1–3 Dinge, z. B. Kamin, Regal, Aushang mit Ortsneuigkeit oder Weltkarte mit Dungeon-Hinweis.

**Technik**
- **Kennungen bleiben:** Keine neuen Karten. Karten-IDs 31–109, Hausnamen, Angebote und bestehende Ereignis-IDs bleiben gleich. Neue Ereignisse kommen hinten in die Liste.
- **Keine Flag-Änderung:** tileset_fix.mjs bleibt, wie es ist.
- **Galerie nach RTP-Muster:** A2-Boden, A4-Front, 3 breite A5-Treppe, Geländer und Pfosten auf Ebene 3. Das Muster ist im Bild, per Breitensuche und im Spiel geprüft.
- **Baukasten `Plan`:** Er setzt jedes Teil über `tryPut` und prüft sofort die Begehbarkeit nach den Spielregeln. Tote Flächen, eingesperrte Figuren und unerreichbare Truhen werden zurückgerollt.
- **Formen und Schatten:** Ein Formschritt und Schatten wie im Editor gelten für alle Innenräume.
- **Klang:** Diese Arbeit setzt kein BGM, kein BGS und keine Regionen; das macht klang.mjs. Jede Feuerstelle wird als Anker gemeldet: `room.feuer` → `klangHaeuser` → klang.mjs.
- **Prüfung:**
  - statisch: check_innen in gen_world, reach_game
  - im Spiel: t_innen, stumm im Headless-Chrome

---------------------------------------------------------------------------------------------------
## 1. Bewertung der Entwürfe

### E1 „Gemütlichkeit zuerst“

**Wirkung für den Nutzer: stark**
- Themen nach dem Angebot (furnish.peek)
- Völker mit eigenen Hüllen
- Licht-Ereignisse und Katze
- Hinunterschauen mit Kamerafahrt
- Texte je Volk, Galerie-Truhen
- 8 Hausvorlagen mit Spiegelung

**Umsetzbarkeit: mittel**
- Sehr viele Tabellen, aber kein Baukasten mit Sofortprüfung.
- Das Spiegeln „am Ende“ dreht Mehrfelder-Teile falsch herum: Bilderpaare, großer Kamin, Klavier, Geschirr links/rechts.
- Alle 8 Gasthäuser folgen einem Schema in 21×17.

**Risiko: hoch**
- Statuen im Steinrat, gegen den Nutzerwunsch.
- B203 ist ein Ruinentisch.
- Moos (A2 38) als Teppich, obwohl es zu 63 % durchsichtig ist.
- Teppich auf Ebene 1, dadurch keine Tafel auf Teppich möglich.
- **Fehlende Kaminschicht:** Diese Fälle hätten keine Kachel 139, check.mjs Z.74 meldet „ohne Kaminschicht“:
  - Vorlagen H2, H5, H8 (nur großer Kamin)
  - Sand ohne Kamin
  - Gasthäuser mit Feuergrube oder Becken
- B166/B167 als Einzelbilder.
- Der Prototyp-Ordner fehlt.

**Testbarkeit: mittel**
- interiors_test, t_galerie und innen_bilder sind gut.
- Fehler fallen aber erst hinterher auf.

### E2 „Ordnung zuerst“

**Wirkung für den Nutzer: mittel**
- Dicht und ordentlich, 5 Emporen, 2 Podeste, Rundweg mit zwei Treppen.
- Kaum Licht und Leben.
- Wohnhäuser 11×9 sind eng.
- Teil-Emporen wirken schwach: Im eigenen Prototyp sind Steinboden 41 und 25 kaum zu unterscheiden, und das Seitengeländer sieht aus wie ein Zaun.

**Umsetzbarkeit: stark**
- Plan mit tryPut und Breitensuche nach Spielregeln
- Spots mit Ansprechfeldern
- gallery() nach RTP-Muster
- Regeln R1–R16 und G1–G7
- Seeds aus Ort und Name, neue Ereignisse hinten

**Risiko: gering bis mittel**
- B16 gilt als einteiliges Fenster, ist aber nur das Oberteil.
- B166/B167 als Einzelbilder.
- Wiederholtes `<Treppe:…>`: meta überschreibt gleiche Tags.
- Die Hof-Truhe liegt auf spots.chest und stößt mit dem Angebot „truhe“ zusammen.
- Der große Kamin in Lindenfeld hat keine Kachel 139, also keine Kaminschicht.
- Die Meiden-Liste C188–C207 ist zu breit.
- „kein BGM/BGS“ ist überholt: klang.mjs setzt beides inzwischen selbst.

**Testbarkeit: stark**
- check_innen läuft in gen_world mit.
- reach_game wird korrigiert: Theke-Flag, tote Felder, „A4 begehbar“, Figur auf Sperre.
- t_innen im Spiel: Thekentest, Gehtest, Kantentest.
- InnenSicher und versionId.

### Entscheidung
Gerüst, Regeln, Prüfungen und Reihenfolge kommen aus E2. Ausstattung, Stimmung, Themen und Texte kommen aus E1. Dazu kommen die Korrekturen aus Abschnitt 2.

**Übernommen aus E1:**
- Völkertabelle (korrigiert)
- Hausvorlagen H1–H8 mit Modulcodes, Themen aus `furnish.peek()` und NAME_THEME
- Licht-Ereignisse, Katze
- Hinunterschauen mit Kamerafahrt
- Galerie-Truhen je Stufe
- Texte (Aushang und Brüstung je Volk, Untersuchen-Texte)
- Ensembles in den Ecken (korrigiert), innen_bilder, Synthese-Stresstest
- Ankunftsprüfung in check.mjs
- Kür „Aufwachen auf der Galerie“

**Übernommen aus E2:**
- `Plan`: pass, canMove, bfs, ok, tryPut, spot, north/low/counter/rug/window/wallDeco, gallery, fill
- Regeln R1–R14 und G1–G7
- Theke-Regel R4
- check_innen in gen_world
- Korrekturen an reach_game und check.mjs
- t_innen, Korrekturen an t_house und walkthrough
- Variantenvielfalt der Gasthäuser
- InnenSicher.js und versionId
- Reihenfolge mit Haltepunkten

**Verworfen:**
- Spiegeln fertiger Karten (E1)
- Wohnhäuser 11×9 (E2)
- Teppich auf Ebene 1 (E1)
- Moos-Teppich, B203, Statuen, Thron, Rüstungsständer im Wohnhaus
- Teil-Empore ohne starken Bodenkontrast
- einteilige Fenster
- Partition (Trennwand) als Pflicht; sie kommt in die Kür

**Neu aus den Stichproben:**
- Feuer-Anker-Schnittstelle zu klang.mjs
- B54+B55 und B166+B167 als Paare, B208/B216 als Zweiteiler
- ein `<Treppen:…>`-Tag
- Truhe `chest2` für Hof Sonnenfeld
- untersuchbare Wanddeko nur auf der unteren Frontreihe
- Wartebefehl nach der Kamerafahrt
- Bars an der Wand mit dem Wirt am geschlossenen Gangende

---------------------------------------------------------------------------------------------------
## 2. Stichproben und Korrekturen

### Dateien und Stellen

| Prüfpunkt | Ergebnis |
|---|---|
| towns.mjs `house()` | Steht jetzt in Z.81–114. Der klangHaeuser-Eintrag steht in Z.108, `roomNpc` in Z.201 (Fallback `room.entry`), `roomEvent` in Z.202. Die Zeilen sind gegenüber den Fakten um etwa 5 verschoben, weil die Klang-Gruppe towns.mjs geändert hat (noch nicht eingecheckt). |
| interiors.mjs | `SIZES` in Z.21, `buildInterior(type, styleName, seed)` in Z.23. Einziger Aufrufer ist towns.mjs Z.97. Richtig. |
| house_content.mjs `makeFurnisher` | Truhe auf `spots.chest`, sonst (W-3,4). Figur auf `spots.npc`, sonst `entry`. Alle Seiten haben Blick 2. Richtig. |
| town_plans3.mjs | `shopNpcs` Z.41–53: Geschenkfigur auf `spots.npc` oder `entry`. Berta Z.86 auf `elder.room.spots.npc`. Hof-Truhe Z.108 auf (2,H-3). Richtig. |
| town_cozy.mjs `place()` | Wohnhausbreite `pickR([3,4,5,5,6])`. `furnish(H, spec)` läuft erst nach `P.house`. Richtig; das Thema braucht deshalb `peek()` vor dem Bau. |
| klang.mjs | Feuerschicht nur für Kachel 139 (B139, Fireplace A unten), Z.41 und 232–235. klang.mjs setzt BGM/BGS der Innenräume selbst. Richtig. **Folge:** B140, B141, großer Kamin und Feuergrube blieben stumm, und check.mjs Z.74 meldet bei Gasthaus und Wohnhaus „ohne Kaminschicht“. |
| tileset_fix.mjs | B106 gesperrt; alle 48 Formen der A4-Oberseiten (Innen und Dungeon) gesperrt. Richtig. Alle A4-Arten 80–127 sind in allen Formen 0xe0f, also auch die Fronten gesperrt. |
| lib.mjs `emptyMap({… note})` | `note` wird unterstützt. |
| events.mjs | `npc(…, {dir})`, `page({… stepAnime, dirFix, priority})`, `text(lines, face, pos)`, `se`, `script`, `chest` sind vorhanden. |
| extract.cjs `classify` (Z.231–258) | „Tier“ → animal; Ereignis mit Bild → npc; ohne Bild → object. |
| SW.intro | ist 16 |
| Ports | compare_game 8462/9343, t_klang 8470/9350. Neue Tests nehmen freie Ports. |

### Kacheln
Grundlagen: Namen aus Inside_*.txt, Flags aus Tilesets.json[3], Bilder gerendert.

**Kachel-IDs**
- B(n) = n, C(n) = 256 + n, A5(n) = 1536 + n.
- A1-, A2- und A4-Art k: 2048 + 48·k + Form. A2 hat k 16–47, A4 hat k 80–127, die Front ist Oberseite + 8.

**A2 (Böden, Teppiche, Tische)**
- Böden:
  - 16 Wood Floor A (Fischgrät)
  - 24 Wood Floor B (Dielen)
  - 17 Cobblestones A (orangebraun)
  - 25 Cobblestones B (graue Platten)
  - 32 Cobblestones C (orange Kiesel)
  - 33 Cobblestones D (graue Rundsteine)
  - 40 Cobblestones E (hell)
  - 41 Cobblestones F (helle Fliesen)
- Teppiche:
  - 18 Rug A (Strohgeflecht)
  - 19 Straw Mat (grüne Matte)
  - 26 Rug B (orange-rot)
  - 27 Rug C (Sand mit braunem Rand)
  - 34 Rug D (blau-gold)
  - 35 Demon Castle Floor (lila)
  - 42 Rug E (rot-gold)
  - 43 Rug F (dunkelblau)
  - Alle 0x600, begehbar.
- Tische 23, 31, 39, 47: gesperrt und mit Theke-Flag.
- **Keine Teppiche**, weil durchsichtig; nur auf Ebene 1 über Boden:
  - 22 Ground Cracks, 30 Soil (je 100 % durchsichtig)
  - 38 Moss (63 %)
  - 46 Wire mesh
- Erhöhte Steine 21, 29, 37, 45: begehbar, zu 28 % durchsichtig, also nur Ebene 1.
- **Korrektur E1:** Moos 38 ist kein Teppich.

**A4 (Wände)**
- 80/88 Stein grau
- 82/90 Ziegel braun
- 96/104 Holz senkrecht
- 97/105 Blockbohlen
- 98/106 Bretter mit Leiste
- 99/107 Putzfelder mit Holzrahmen
- 113/121 Ziegel mit Holzrahmen
- 115/123 Wüste
- 118/126 Zelt
- 119/127 dunkle Bühnenbretter
- 87 Dämonenschloss: meiden.

**A5-Treppen**
- 64–67 Holz, 68–71 heller Stein, 72–75 grauer Stein, 76–79 Ruine (meiden), 80–83 roter Teppich, 84–87 dunkelblauer Teppich.
- Das linke Teil sperrt links (0x02), das mittlere ist frei, das rechte sperrt rechts (0x04).

**Fenster**
- Alle sind zweiteilig: B16/24, B17/25, B18/26, B32–35/40–43.
- **Korrektur E2:** B16 ist kein einteiliges Fenster.
- Meiden: B36/44 (nicht geprüft) und B37–39/45–47.

**Bilder und Wanddeko**
- B166+B167 sind **ein** zweibreites Gemälde. **Korrektur beider Entwürfe**, die sie als Einzelbilder führen.
- B164+B165 ist die zweibreite Weltkarte.
- Einzelbilder: B172–B175, B162 (Aushang), B192 (Schild).
- Zweihoch: B134/142 Wandteppich, B144–147/152–155 Vorhänge, B161/169 Spiegel.

**Schränke und Regale**
- B54+B55 / B62+B63 ist **ein** zweibreiter Flaschenschrank. **Korrektur beider Entwürfe.**
- B53 Weinregal und B52 Geschirrschrank sind einzeln.
- B65+B66 und B70+B71 werden als Paar behandelt (E1, schadet nicht).
- B208/B216 „Basin“ sind zwei Teile übereinander. **Korrektur E1**, das B208 allein nutzt.

**Geländer und Pfosten**
- C224–C231 heißen in Inside_C.txt alle „Railings (Wood)“. Gerendert sind C224–C227 ein Holzgeländer und C228–C231 eine helle Steinbalustrade.
- Pfosten aus Holz: links C232, C240, C248; rechts C233, C241, C249.
- Pfosten aus Stein: links C234, C242, C250; rechts C235, C243, C251.

**Licht und Tiere**
Es gibt keine Licht-Kacheln, Licht kommt nur über Ereignisse.

!Flame:

| Index | Blick 2 | Blick 4 | Blick 6 | Blick 8 |
|---|---|---|---|---|
| 0 | Wandfackel | blaue Fackel | Wandlampe | goldener Dreifachleuchter |
| 1 | Öllampe | Standlaterne | großer Leuchter | unbewegt: Muster 0 Schalenlampe, 1 Laterne, 2 Kerzenständer |
| 2 | Holzfeuer, passt in jede Kaminöffnung | | | Glut |
| 3 | großes Feuer | | | |

Weitere Bilder:
- !Other2 Index 7 Blick 2: Feuerschale (48×96).
- !Other2 Index 4: Statuen, meiden.
- Nature Index 1: Katze.
- SE Cat.ogg und Cat.m4a sind vorhanden.
- Alle Bilder sind in assets.js enthalten (ganzer Ordner characters).

**Flags der Deko-Kacheln**
- Gesperrt (0x60f): C84–C167, C200–C203, B116, B120–B124, B200/B201, B217/B218, B223–B225, B232/B233, B240/B241, B248/B249.
- Frei: B104, B105, B184, B185.
- Gesperrt mit Theke-Flag: B100, B108.

**Weitere Korrekturen**
- **E2 „Meiden C188–C207“ ist zu breit.** Zierpfeiler mit verkehrten Flags sind nur C188–C191, C196–C199 und C204–C207. C192–C195 sind Altarteile (keine Kapelle, also nicht benutzt). C200–C203 sind Gold- und Silberbarren und im Kontor erlaubt.
- **`$dataMap.meta`:** Gleiche Tags überschreiben sich. Mehrere `<Treppe:…>` (E2) gehen verloren, daher gibt es **einen** Tag `<Treppen:…>`.
- **MV 1.6.3, Befehl 204 (Karte scrollen):** Er wartet nicht. Darum steht nach dem Zurückscrollen Befehl 230 „Warten 64 Bilder“: Geschwindigkeit 4 sind 1/16 Feld je Bild, 4 Felder also 64 Bilder.
- **Fehlende Prototyp-Ordner:** innen_gemuetlich (E1), innen_ordnung (E2) und innen_analyse fehlen im Scratchpad. Die Prototyp-Belege beider Entwürfe sind nicht nachprüfbar. Die Kernaussagen sind durch eigene Prototypen belegt (Abschnitt 16).

---------------------------------------------------------------------------------------------------
## 3. Grundentscheidungen

### 3.1 Galerie auf derselben Karte
- Kein Obergeschoss als eigene Karte.
- Keine Verschiebung der IDs 31–109.
- Kein Bruch von Spielständen, Kartencache oder Klang-Zuordnung.
- Die Galerie ist ein Teil der Karte nach RTP-Muster: Boden oben, zwei Frontreihen, Treppe 3 breit, nur die Mitte begehbar.

### 3.2 Keine Flag-Änderung
- tileset_fix.mjs bleibt unverändert.
- Alles Begehbare ist A2-Boden oder A5-Treppe; Sperren kommen von A4 und Ebene-3-Geländern.
- **Kennzahl:** In keinem Innenraum ist eine A4-Zelle begehbar (Prüfung in reach_game und t_innen).

### 3.3 Formen und Schatten
- `shapeRoom` rechnet für die Ebenen 0–3 die Autotile-Formen aus.
  - Verbunden ist, was dieselbe Art hat.
  - Außerhalb der Karte zählt als verbunden.
- `shadows` setzt Ebene 4 nach der Editorregel: Wert 5 auf eine Nicht-Wand-Zelle, wenn ihr linker und ihr oberer linker Nachbar A4 sind. Die Regel stimmt an Beispielkarten 60 von 60.
- Das gilt in allen Innenräumen, auch in Zelten.
- Dieser Schritt ändert das Bild aller 79 Räume. Deshalb ist er ein eigener Haltepunkt (Abschnitt 11).

### 3.4 Baukasten mit Sofortprüfung
- Jedes Teil wird über `tryPut` gesetzt.
- Danach läuft die Breitensuche nach den Spielregeln (Abschnitt 5).
- Bricht das Teil eine Regel, wird es zurückgerollt.
- Direktes `set` ist nur in `shell`, `gallery` und `rug` erlaubt.

### 3.5 Zufall und Vielfalt
- Seed = `hashSeed(`${town}|${name}`)` (FNV-1a), Zufall nur aus `Plan.r = rng(seed)`, kein Math.random.
- gen_world bleibt deterministisch.
- **Spiegeln nur logisch**, über `mx(x, breite) = mirror ? W-1-x-(breite-1) : x`.
  - Mehrfelder-Teile bleiben in ihrer inneren Reihenfolge.
  - Richtungskacheln werden getauscht: Geschirr links/rechts, Vorhänge B146 ↔ B147, Geländerenden, Pfosten links/rechts.
- Gasthäuser werden nie gespiegelt; jede Variante ist ausdrücklich festgelegt.

### 3.6 Ereignis-IDs stabil
- Die Reihenfolge der vorhandenen Ereignisse bleibt: Ausgang, dann alles aus den Ortsskripten.
- Neue Ereignisse hängt `finishRooms` hinten an: Deko, Untersuchen, Tier, Galerie-Truhe, Brüstung.
- Spots und Felder für spätere Ereignisse werden schon beim Bau als Hindernis eingeplant.

### 3.7 Abgrenzung zur Klang-Gruppe
- Ihre Arbeit liegt uneingecheckt im selben Arbeitsbaum. Betroffen sind towns.mjs, town_cozy.mjs, town_plans3.mjs, check.mjs, gen_world.mjs, klang.mjs, WeltKlang.js und t_klang.cjs.
- **Nie zurücksetzen, nur ergänzen.**
- **Was diese Arbeit nicht anfasst:**
  - kein BGM, kein BGS, kein autoplay
  - keine Ebene 5
  - keine Zuordnung nach Karten-ID
- **Raumart:** Den Raum erkennt klang.mjs weiter über `klangHaeuser` (typ, key, name).
- **Neu: Feuer-Anker.** Der Raum liefert `feuer = [[x,y], …]` (Feuerstellen mit sichtbarem Feuer, höchstens 2). towns.mjs gibt sie weiter, klang.mjs nutzt sie, sonst die bisherige Suche nach Kachel 139 (Abschnitt 9).
- **Pflicht wegen check.mjs Z.74:** Jedes Gasthaus und jedes Wohnhaus hat mindestens ein Feuer.
- **Feuer auch in Wohnhaus-Art:** Räume mit Klang-Art „wohnhaus“ bekommen ein Feuer, damit der Hinweis „ohne Kamin“ (Z.75) entfällt:
  - Stabschnitzer (Sylvenheim), Reusenmacher (Moorwinkel)
  - Baumhüterin (Sylvenheim), Moormutter (Moorwinkel)
- **Ausnahmen in klang.mjs bleiben stimmig:**

| Raum | Ausnahme in klang.mjs | Folge für die Einrichtung |
|---|---|---|
| Sylvenheim: Stabschnitzer, Moorwinkel: Reusenmacher | „keine Esse“ | keine Esse |
| Sylvenheim: Haus der Baumhüterin | „keine Uhr“ | keine Uhr |
| Kreuzweg: Waffenhändler, Oase Sahir: Klingenzelt | Raumart „laden“ | keine Esse |
| Frostwacht: Langhaus | „großes Herdfeuer im Langhaus“ | Feuergrube in der Mitte |
| Lindenfeld, Felsenhall, Frostwacht: Ältestenhaus | Uhr-BGS | Standuhr B160/B168 |

### 3.8 Bildschirm und Größen
- Der Bildschirm zeigt 17×13 Felder. Räume bis 15×11 werden mittig gezeigt, größere scrollen.
- Größen:

| Raum | Größe |
|---|---|
| Gasthaus mit Galerie | 21×17 (Kreuzweg 23×17) |
| Gasthaus mit Podest | 19×14 |
| Pfahlschänke Moorwinkel | 19×13 |
| Laden, Schmiede, Ältestenhaus | 15×11 |
| Wohnhaus, Außenbreite ≤ 5 | 13×10 |
| Wohnhaus, Außenbreite ≥ 6 | 15×11 |

- doorX = (W-1)/2, entry = (doorX, H-2), exit = (doorX, H-1).

---------------------------------------------------------------------------------------------------
## 4. Dateien

**Neu**
- `Werkzeuge/world/interior_kit.mjs`: Baukasten, Formen, Schatten, Plan, Galerie.
- `Werkzeuge/world/interior_parts.mjs`: Daten (Völker, Teile, Paare, Meiden, Ensembles, Themen, Texte, Gasthaus-Varianten).
- `Werkzeuge/world/check_innen.mjs`: statische Prüfung, auch in gen_world; Optionen `--synth`, `--vorher`.
- `Werkzeuge/world/t_innen.cjs`: Prüfung im Spiel, stumm im Headless-Chrome.
- `Werkzeuge/karte/innen_bilder.cjs`: Raumbilder und Kontaktbogen je Ort.
- `Projekt/js/plugins/InnenSicher.js`: empfohlen.

**Ändern**
- `Werkzeuge/world/interiors.mjs`: neu geschrieben, nur Rezepte.
- `Werkzeuge/world/towns.mjs`
- `Werkzeuge/world/town_cozy.mjs`
- `Werkzeuge/world/house_content.mjs`
- `Werkzeuge/world/town_plans3.mjs`
- `Werkzeuge/world/klang.mjs`: nur die Feuer-Stelle, mit der Klang-Gruppe abgestimmt.
- `Werkzeuge/world/gen_world.mjs`
- `Werkzeuge/world/check.mjs`
- `Werkzeuge/world/reach_game.cjs`
- `Werkzeuge/world/t_house.cjs`
- `Werkzeuge/world/walkthrough.cjs`
- `Werkzeuge/karte/extract.cjs`
- `Werkzeuge/karte/compare_game.cjs`
- `STAND.md`, `README.md`, `CHANGELOG.md`: CHANGELOG ist schon von der Klang-Gruppe geändert, also nur anhängen.

**Erzeugt (nur durch gen_world)**
- Projekt/data/Map031–Map109.json
- WeltKlang.json, MapInfos.json (Namen unverändert)
- System.json (versionId)
- js/plugins.js (Eintrag InnenSicher)

**Nicht anfassen**
- tileset_fix.mjs, Dungeons Map300–307, Weltkarten
- ../Das Haus am Moor, Entwürfe/Kampfsystem/
- Builds/: Releases sind eingefroren, Testbuilds gehen in den Temp-Ordner.

**Neue Grafiken:** keine. Alles stammt aus dem Kachelsatz Inside, aus !Flame, !Other2 und Nature und aus SE Cat.

---------------------------------------------------------------------------------------------------
## 5. `interior_kit.mjs`

```js
import fs from 'fs'; import path from 'path';
import { tiles } from './mcp.mjs'; import { PROJ, rng } from './lib.mjs';
export const AT = (k, s = 0) => tiles.autotileId(k, s), B = i => i, C = i => 256 + i, A5 = i => 1536 + i;
export const kindOf = id => id >= 2048 ? Math.floor((id - 2048) / 48) : -1;
export const isA4 = id => { const k = kindOf(id); return k >= 80 && k < 128; };
export const isFaceId = id => { const k = kindOf(id); return k >= 80 && k < 128 && Math.floor((k - 80) / 8) % 2 === 1; };
const DX = { 2: 0, 4: -1, 6: 1, 8: 0 }, DY = { 2: 1, 4: 0, 6: 0, 8: -1 }, BIT = { 2: 1, 4: 2, 6: 4, 8: 8 };
let FL = null;   // erst beim ersten Gebrauch lesen: gen_world ruft vorher fixTilesets()
export const flags = () => FL || (FL = JSON.parse(fs.readFileSync(path.join(PROJ, 'data/Tilesets.json'), 'utf8'))[3].flags);
export function hashSeed(s) { let h = 2166136261; for (const ch of s) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

export function shapeRoom(data, W, H) {          // Formen wie der Editor, Ebenen 0..3
  for (let z = 0; z < 4; z++) {
    const o = z * W * H, kind = new Int32Array(W * H).fill(-1);
    for (let i = 0; i < W * H; i++) if (data[o + i] >= 2048) kind[i] = tiles.autotileKind(data[o + i]);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const k = kind[y * W + x]; if (k < 0) continue;
      const same = (dx, dy) => { const nx = x + dx, ny = y + dy; return nx < 0 || ny < 0 || nx >= W || ny >= H || kind[ny * W + nx] === k; };
      data[o + y * W + x] = tiles.autotileId(k, tiles.computeShape(tiles.tableType(k), same));
    }
  }
}
export function shadows(data, W, H) {            // Editorregel, Ebene 4
  const o4 = 4 * W * H, wall = (x, y) => isA4(data[y * W + x]);
  for (let y = 1; y < H; y++) for (let x = 1; x < W; x++)
    data[o4 + y * W + x] = (!wall(x, y) && wall(x - 1, y) && wall(x - 1, y - 1)) ? 5 : 0;
}
```

### Klasse `Plan`

**Felder**
- Grundwerte: `W, H, hull {top, face, floor}, volk, type, variant, mirror`, `r = rng(seed)`, `data` (W·H·6).
- Tür: `doorX`, `entry`, `exit`.
- **Mengen**, Schlüssel jeweils `"x,y"`:
  - `used`: Möbel auf Bodenzellen
  - `wall`: Spaltenbuch; jede Frontzelle trägt höchstens 1 Teil
  - `struct`: Treppe, Front, Brüstung; nicht möblierbar
  - `blockers`: Spot-Felder und Ereignisse auf Boden (Katze, Feuerschale, Standlaterne); beim Prüfen wie eine Figur
  - `reserved`: Feld → Grund
  - `must`: Feld → Zähler; Felder, die erreichbar bleiben müssen
- **Listen und Ablagen:**
  - `spots`: Name → `{x, y, dir, talk:{x,y}, sitz}`
  - `looks`: Untersuchen-Kandidaten `{x, y, key, talk, image?}`
  - `deko`: `{x, y, name, image:{name,index,dir,pattern}, anim}`
  - `feuer`: `[[x,y]]`
  - `zones`: `{ ground, galleries:[{x0,x1,y0,edge,face,foot,stairs:[sx…],typ}] }`
  - `notes`, `problems`, `log`

**Methoden**

```js
shell() {        // Rand = A4-Oberseite, y=1..2 = A4-Front (Nordwand), sonst Boden; Türlücke (doorX,H-1) = Boden
  // danach reserve(entry) und reserve(doorX,H-3), beide in must; reserve(doorX,H-1)
}
pass(x, y, d) {  // wie Game_Map.checkPassage: Ebene 3→0, Stern (und leere Kachel, flags[0]=0x10) überspringen
  const F = flags(), bit = BIT[d];
  for (let z = 3; z >= 0; z--) { const f = F[this.get(x, y, z)]; if (f & 0x10) continue; return (f & bit) === 0; }
  return false;
}
canMove(x, y, d) { const nx = x + DX[d], ny = y + DY[d];
  if (nx < 0 || ny < 0 || nx >= this.W || ny >= this.H) return false;
  return this.pass(x, y, d) && this.pass(nx, ny, 10 - d) && !this.blockers.has(nx + ',' + ny); }
bfs() { /* Breitensuche ab entry über canMove, liefert Set "x,y" */ }
ok() {
  const seen = this.bfs();
  for (const k of this.must.keys()) if (!seen.has(k)) return false;                 // Ansprechfelder, Türgang, Treppenabsätze
  for (let y = 0; y < this.H; y++) for (let x = 0; x < this.W; x++) {               // R2: keine toten Flächen
    const k = x + ',' + y; if (seen.has(k) || this.blockers.has(k)) continue;
    if ([2, 4, 6, 8].some(d => this.pass(x, y, d))) return false;
  }
  return this.edgesOk(seen);                                                         // G2 für jede Galerie
}
tryPut(cells, { access = [], block = [], tag = '', look = null } = {}) {             // cells: [x, y, z, id]
  // Frontzelle: nur z ≥ 2 und Spaltenbuch frei. Bodenzelle: free() oder Aufsatz z=3 über eigenem/vorhandenem Tisch.
  // access: Felder, die frei bleiben und erreichbar sein müssen (Zähler in must, beim Zurückrollen nur dekrementieren).
  // block: Ereignisfelder auf Boden (in blockers).
  // Setzen → ok()? → Protokoll, look merken, true : alles zurückrollen, false.
}
spot(name, { x, y, dir = 2, talk, sitz = false }) {
  // Feld frei (bei sitz: Sitzkachel B104/B105/B184/B185) und nicht im Türgang; talk frei oder schon reserviert.
  // blockers.add(Feld), reserve(talk) + must; ok() sonst zurück und false.
}
north(x, cols, { row = 2, tag, look, access }) // Wandmöbel: Oberteil Ebene 2 auf Frontreihe row, Unterteil auf row+1; cols = [[top,bottom], …]
low(x, y, id, opts)                            // einteiliges Bodenteil, Ebene 2
counter(x0, x1, y, kind)                       // A2-Tisch, Ebene 1, used
rug(x0, y0, w, h, kind)                        // Ebene 0, nur auf Boden (nie Front, Treppe, struct); ändert keine Begehbarkeit
window(x, [top, bottom])                       // nur Nordwand y=1/2, beide Zellen im Spaltenbuch frei; nie auf einer Galeriefront
wallDeco(x, y, id, { look })                   // Frontzelle frei im Spaltenbuch; untersuchbar nur, wenn y die untere Frontreihe ist
gallery(o)                                     // siehe unten
group(name, x, y, opts)                        // Mittelgruppen (rund, lang, sessel, arbeit, auslage, waffen), 5 Versuche je Lage
fill(area, maxSq, kinds)                       // Lückenfüller, 7.6
addDeko(x, y, name, image, { block, anim })    // Licht-/Tier-Ereignis vormerken; auf Boden immer mit block
finish()                                       // shapeRoom, shadows, audit (gleiche Regeln wie check_innen), Untersuchen-Auswahl, Rückgabe
```

**Galerie** (verifiziertes RTP-Muster; Prototyp Map990/991)

```js
gallery(o) { // o = { x0, x1, y0, depth = 4, faceRows = 2, floor, face, stairs: [l,m,r], rail: R, posts = true, frontRail = true, side = null|'west'|'ost', stairX: [sx…], typ: 'galerie'|'podest' }
  const edge = o.y0 + o.depth - 1, face = [...Array(o.faceRows)].map((_, i) => edge + 1 + i), foot = edge + o.faceRows + 1;
  for (let y = o.y0; y <= edge; y++) for (let x = o.x0; x <= o.x1; x++) this.set(x, y, 0, AT(o.floor));
  for (const y of face) for (let x = o.x0; x <= o.x1; x++) { this.set(x, y, 0, AT(o.face)); this.struct.add(x + ',' + y); }
  for (const sx of o.stairX) {
    for (const y of [...face, foot]) for (let i = 0; i < 3; i++) { this.set(sx + i, y, 0, A5(o.stairs[i])); this.struct.add((sx + i) + ',' + y); }
    if (o.posts) [edge, ...face, foot].forEach((y, j, a) => { const p = j === 0 ? 0 : j === a.length - 1 ? 2 : 1;
      this.set(sx, y, 3, o.rail.postL[p]); this.set(sx + 2, y, 3, o.rail.postR[p]); this.struct.add(sx + ',' + y); this.struct.add((sx + 2) + ',' + y); });
    this.reserve(sx + 1, edge - 1, 'Treppe oben'); this.reserve(sx + 1, foot + 1, 'Treppe unten');          // beide in must
    (o.posts ? [1] : [0, 1, 2]).forEach(i => this.reserve(sx + i, edge, 'Treppenkopf'));
  }
  const onStair = x => o.stairX.some(sx => x >= sx && x <= sx + 2);
  if (o.frontRail) for (let x = o.x0; x <= o.x1; x++) if (!onStair(x)) { this.set(x, edge, 3, o.rail.M); this.struct.add(x + ',' + edge); }
  if (o.side) { const x = o.side === 'ost' ? o.x1 : o.x0, post = o.side === 'ost' ? o.rail.postR : o.rail.postL, end = o.side === 'ost' ? o.rail.R : o.rail.L;
    for (let y = o.y0; y <= edge; y++) { this.set(x, y, 3, y === o.y0 ? post[0] : y < edge ? post[1] : (o.frontRail ? end : post[2])); this.struct.add(x + ',' + y); } }
  this.zones.galleries.push({ x0: o.x0, x1: o.x1, y0: o.y0, edge, face, foot, stairs: o.stairX, typ: o.typ });
  return { edge, face, foot };
}
```

**Geländer und Treppen**
- Geländer Holz: `{ L: C(224), M: C(225), R: C(226), postL: [C(232), C(240), C(248)], postR: [C(233), C(241), C(249)] }`.
- Geländer Stein: `{ L: C(228), M: C(229), R: C(230), postL: [C(234), C(242), C(250)], postR: [C(235), C(243), C(251)] }`.
- Treppen als A5-Index [links, Mitte, rechts]: holz [64,65,66], stein [68,69,70], grau [72,73,74], rot [80,81,82], blau [84,85,86].
- **Galerie:** Mit Pfosten ist nur die Treppenmitte begehbar.
- **Podest:** keine Pfosten, keine Frontbrüstung, eine Frontreihe. Alle 3 Treppenspalten sind begehbar; die gesperrte A4-Front verhindert das Herabsteigen.

**Notizfeld der Karte**
- immer: `<Raum:typ/variante><Volk:name>`
- bei Galerie oder Podest: `<Empore:x0,x1,y0,edge,typ>` und **ein** Tag `<Treppen:sx,edge,foot;sx2,edge,foot>`
- `<Feuer:x,y;x,y>`, wenn Feuerstellen vorhanden sind

---------------------------------------------------------------------------------------------------
## 6. `interior_parts.mjs` (Daten)

### 6.1 Völker (`VOLK`)

Hülle: A4-Oberseite und Front passen zusammen; Boden ist eine A2-Art, beim Zelt A5. Die Hülle wird je Raum über den Seed gewählt; Läden, Schmieden und Ältestenhäuser nehmen Variante 0.

| Volk (Ort) | Hüllen {Oberseite, Front, Boden} | Teppiche (A2) | Tisch rund / Tafel / Theke | Stuhl (Lehne/Sitz) / Hocker | Betten | Kamin | Fenster |
|---|---|---|---|---|---|---|---|
| gruen (Lindenfeld) | {99,107,24} {99,107,16} | 27, 26, 18 | B96 / 23 / 23 | B176/B184 / B104 | B84/92, B80/88 | B131/139 | B32/40, B17/25 |
| meer (Möwenkap) | {98,106,24} {98,106,16} | 34, 43 | B97 / 39 / 39 | B176/B184 / B104 | B80/88, B84/92 | B132/140 | B16/24, B32/40 |
| wald (Sylvenheim) | {96,104,24} {96,104,16} | 19, 18 | B96 / 23 / 23 | B176/B184 / B104 | B83/91, B84/92 | B131/139 | B17/25, B16/24 |
| berg (Felsenhall) | {80,88,25} {80,88,33} | 42, 35 | B97 / 31 / 31 | B177/B185 / B104 | B83/91, B80/88 | B131/139 | B16/24 |
| sand (Oase Sahir) | {115,123,17} {115,123,32} | 42, 26, 35 | B98 / 39 / 39 | – / B105 (Kissen) | B84/92, Doppelbett | B132/140 als Lehmofen | B33/41, B34/42 |
| zelt (Name mit „zelt“) | {118,126, A5 53} | 42, 43, 35 | B98 / 39 / 39 | – / B105 | B84/92 | keiner; Licht: Feuerschale | keine; Vorhänge B144/152 |
| nord (Frostwacht) | {97,105,24} {97,105,16} | 43, 26 | B96 / 31 / 31 | B177/B185 / B104 | B80/88, B83/91 | B133/141 (Eisenofen), auch B131/139 | B16/24 |
| moor (Moorwinkel) | {119,127,24} {119,127,33} | 18, 19 | B96 / 23 / 31 | – / B104 | B83/91 | B131/139 | B16/24 |
| kreuz (Kreuzweg) | {113,121,16} {82,90,16} | 42, 34, 43 | B98 / 39 / 23 | B176/B184 / B105 | B84/92, Doppelbett | B132/140, Rasthaus großer Kamin | B32/40, B18/26 |

- Doppelbett: B81+B82 / B89+B90.
- Großer Kamin: B128–B130 / B136–B138.
- Die Hülle {119,127} (moor) ist an ganzen Räumen noch nicht angesehen. Wirkt sie im Haltepunkt-Bild schlecht, wird sie ersetzt durch {96,104,33}.

**Weitere Felder je Volk** (alle Teile einteilig, außer wo ein Paar genannt ist)

**gruen**
- bilder: B174, B175, Paar B166+B167
- wand: C137, C136
- pflanzen: C86, C85, C84, B108
- seite: B48, B116, B49, B56, B120–B124
- regale: [64,72], [52,60], [51,59], [69,77], Paar [54+55 / 62+63]
- ensembles: vorrat, ernte, holz
- geschirr: C35, C24, C44, C37
- klein: C104, C105, C106, C96
- licht: Tisch Leuchter, Wand Wandlampe

**meer**
- bilder: B175, Paar B166+B167; karte: B164+B165
- wand: B162, C136, C140
- pflanzen: C87, C84
- seite: B209, B56, B49, B217, B218
- regale: [52,60], Paar [54+55 / 62+63], [64,72]
- ensembles: fischer, netz, vorrat
- geschirr: C32, C39, C24
- klein: C122, C123, C104, C96
- licht: Tisch Kerzenständer, Wand Wandlampe, Boden Standlaterne

**wald**
- bilder: B174, Paar B166+B167
- wand: C137, C136
- pflanzen: C85, C86, C87, C84, B108
- seite: B121, B48, B209, B116
- regale: [68,76], [64,72], [69,77], Paar [70+71 / 78+79]
- ensembles: kraeuter, holz, ernte
- geschirr: C35, C46, C24, C44
- klein: C104, C105, C99, C100
- licht: Tisch Kerzenständer, Boden Standlaterne, Wand Wandlampe

**berg**
- bilder: B192, B193, B194, C138; Wandteppich B134/142
- wand: C131, C138, B192
- pflanzen: C87
- seite: B209, B224, B225, B57
- regale: [67,75], [51,59], [50,58]
- ensembles: bier, bergbau, vorrat
- geschirr: C20, C36, C16, C33
- klein: C121, C120, C96, C92
- licht: Tisch Leuchter, Wand Wandfackel, Halle Feuerschale

**sand**
- bilder: Wandteppich B134/142; Vorhang B145/153
- wand: B162, C137
- pflanzen: C87, C84
- seite: B200, B201, B49, B100
- regale: [52,60], Paar [65+66 / 73+74]
- ensembles: krug, basar, gewuerz
- geschirr: C46, C35, C24, C0
- klein: C96, C97, C84, C125
- licht: Tisch Kerzenständer, Wand Wandlampe, Boden Feuerschale

**nord**
- bilder: C139, C138, C131, C132; Wandteppich B134/142
- wand: C140, C141, C139
- pflanzen: C87
- seite: B56, B57, B209, B224
- regale: [67,75], [51,59], [50,58]
- ensembles: jagd, vorrat, bier
- geschirr: C20, C36, C16, C33
- klein: C96, C97, C122, C92
- licht: Tisch Leuchter, Wand Wandfackel, Halle Feuerschale

**moor**
- bilder: B162
- wand: C137, C136, C135
- pflanzen: C86, C87
- seite: B217, B218, B121, B209
- regale: [68,76], [64,72]
- ensembles: bottich, netz, kraeuter
- geschirr: C32, C53, C24; C47 („Cooking Disaster“) nur hier
- klein: C104, C105, C99, C122
- licht: Tisch Kerzenständer, Wand Wandlampe

**kreuz**
- bilder: B172, B173, Paar B166+B167; karte: B164+B165; Uhr
- wand: B162, C136
- pflanzen: C84, C87, C85
- seite: B49, B116, B48
- regale: [51,59], [52,60], Paar [70+71 / 78+79]
- ensembles: ware, kontor, vorrat
- geschirr: Gedecke C40–C43, C37, C8
- klein: C92, C93, C94, C118
- licht: Tisch Leuchter, Wand Wandlampe

### 6.2 Licht und Tiere (`LIGHTS`)
Alle sind Deko-Ereignisse: Priorität 1, Auslöser 0, ohne Befehle, `dirFix`, `stepAnime` an (außer bei unbewegten).

| Name | Bild | Einsatz |
|---|---|---|
| kaminfeuer | !Flame 2, Blick 2 | in der Kaminöffnung (Unterteil) |
| glut | !Flame 2, Blick 8 | Esse |
| eisfeuer | !Flame 5, Blick 2 | Esse der Eisschmiede |
| grossfeuer | !Flame 3, Blick 2 | Feuergrube Frostwacht |
| leuchter | !Flame 0, Blick 8 | auf Tischen |
| wandlampe | !Flame 0, Blick 6 | auf Frontzellen |
| wandfackel | !Flame 0, Blick 2 | auf Frontzellen |
| standlaterne | !Flame 1, Blick 4 | auf Boden, Feld wird blockiert |
| kerzenstaender | !Flame 1, Blick 8, Muster 2, unbewegt | auf Tisch oder Nachttisch |
| feuerschale | !Other2 7, Blick 2 | auf Boden, Feld wird blockiert, 48×96 |
| katze | Nature 1, Blick 2/4/6 | Ereignis „Tier“ mit Text und SE Cat, Feld wird blockiert |

Untersuchbare Feuerstellen tragen ihr Flammenbild selbst (Abschnitt 8). Je Feld gibt es höchstens ein Ereignis.

### 6.3 Mehrteiler (`PAIRS`), immer vollständig (Map-Guide 9.4)

**Senkrecht, oben → unten**
- B16–B18 → B24–B26
- B32–B35 → B40–B43
- B50–B55 → B58–B63
- B64–B71 → B72–B79
- B80–B84 → B88–B92
- B101–B103 → B109–B111
- B128–B133 → B136–B141
- B134 → B142
- B144–B147 → B152–B155
- B160 → B168
- B161 → B169
- B176/B177 → B184/B185
- B208 → B216
- B226/B227 → B234/B235
- B242/B243 → B250/B251
- C174/C175 → C182/C183

**Waagrecht**
- B81+B82 (B89+B90)
- B54+B55 (B62+B63)
- B65+B66 (B73+B74)
- B70+B71 (B78+B79)
- B101–B103 (B109–B111)
- B128–B130 (B136–B138)
- B164+B165
- B166+B167

**Regeln**
- **Wandmöbel:** Das Oberteil steht auf der unteren Frontreihe, das Unterteil auf der ersten Bodenreihe.
- **Frei im Raum:** Beide Teile stehen auf Boden, davor bleibt ein Gang.
- **Stern-Oberteile** (B226/B227, C174/C175) nur an Wandlinien.
- Über einem Wandmöbel-Oberteil auf y=2 ist auf y=1 nur einteilige Deko erlaubt, keine Fenster.
- Keine senkrecht gestapelten Regale.

### 6.4 Meiden (`AVOID`) und Auflagen

**Nie verwenden**

| Kacheln | Grund |
|---|---|
| B85/93 | Strohbett, begehbar |
| B86/94 | Ruinenbett |
| B87/95 | umgekipptes Regal |
| B19/27, B20/28 | Ruinen- und Schlossfenster |
| B36/44, B37–39/45–47 | Fenster, nicht geprüft oder unpassend |
| B117–119/125–127 | Orgel |
| B135/143, B148–151/156–159, B163 | Ruinen |
| B170/171 | Steintafeln |
| B178–183/186–191 | Throne |
| B195–199 | dunkle Durchgänge |
| B202, B203, B207, B210, B211, B215, B219–B222 | Ruinen |
| B228–B239 | Risse |
| B244–B255 | Gitter |
| C28, C38, C45 | Scherben, Pizza, Bratreis |
| C168–C173, C176–C181 | Statuen und Kirchenzeichen (Nutzerwunsch: keine Statuen) |
| C184–C187, C192–C195 | Altar |
| C188–C191, C196–C199, C204–C207 | Zierpfeiler |
| C208–C223 | Monumente, Dämonen- und Drachenstatuen |
| !Other2 Index 4 | Statuen |

**Auflagen**
- B106 nur dort, wo Sperren gewollt ist. Als Nachttisch B100 oder B108 nehmen.
- Rüstungsständer C160–C163 höchstens 2 je Raum, nur in Schmiede, Waffenhändler und Wachthauptmann.
- Waffengestelle C174/182 und C175/183 nur an Wandlinien.
- C200–C203 nur im Kontor und in der Großen Schmiede.
- B223 (Brennholz) ist erlaubt.

**Ebenen**
- 0: Boden, Teppich, Galeriefront, A5-Treppe, A1-Becken
- 1: A2-Tische und Theken, erhöhter Stein
- 2: Möbel, Wanddeko, Gedeck „Top“ über A2-Tafel
- 3: Aufsätze über B-Tischen oder als zweites Gedeck („Bottom“) über A2-Tafel, Geländer, Pfosten
- 4: Schatten
- 5: bleibt leer

### 6.5 Ensembles (Ecken)
- Zellen [dx, dy, id] sind relativ zur Ecke links unten (1, H-2). Rechts unten gilt x = W-2-dx.
- Ein Ensemble wird als ein `tryPut` gesetzt.

| Name | Zellen |
|---|---|
| vorrat | [0,0,B209] [1,0,B248] [0,-1,C105] |
| ernte | [0,0,B232] [1,0,B240] [0,-1,C106] |
| holz | [0,0,B223] [1,0,C104] |
| fischer | [0,0,B217] [1,0,C122] [0,-1,B209] |
| netz | [0,0,C123] [1,0,C104] [0,-1,B224] |
| kraeuter | [0,0,C87] [1,0,C104] [0,-1,C86] |
| bier | [0,0,B209] [1,0,B209] [0,-1,B224] |
| bergbau | [0,0,B224] [1,0,C121] [0,-1,C120] |
| krug | [0,0,B200] [1,0,B201] [0,-1,C84] |
| basar | [0,0,C108] [1,0,C109] [0,-1,C110] |
| gewuerz | [0,0,C96] [1,0,C97] [0,-1,C104] |
| jagd | [0,0,C147] [1,0,B224] [0,-1,C122] |
| bottich | [0,0,B217] [1,0,B218] [0,-1,C104] |
| ware | [0,0,B224] [1,0,B225] [0,-1,C92] |
| kontor | [0,0,C200] [1,0,C202] [0,-1,C93] |
| spielzeug | [0,0,C112] [1,0,C116] [0,-1,C113] |

Korrigiert gegenüber E1: bier, bergbau, jagd ohne Ruinenteile; bottich ohne B208 allein.

### 6.6 Themen

**NAME_THEME** (Name → Thema)

Wohnhäuser:

| Haus | Thema |
|---|---|
| Jorins Elternhaus | familie |
| Hof Sonnenfeld | hof |
| Miras Haus | heilerin |
| Stallmeisterhaus | stall |

Läden:

| Laden | Thema |
|---|---|
| Krämerladen | kraemer |
| Fischmarkt und Vorräte | fisch |
| Kräuterhütte | kraeuter |
| Basarzelt | basar |
| Pelzhandel | pelz |
| Vorratslager | lager |
| Sumpfkräuter | hexe |
| Handelskontor | kontor |

Schmieden:

| Schmiede | Thema |
|---|---|
| Schmiede | schmiede |
| Werft und Waffen | werft |
| Stabschnitzer | schnitzer |
| Große Schmiede | grossschmiede |
| Klingenzelt | klingen |
| Eisschmiede | eisschmiede |
| Reusenmacher | reusen |
| Waffenhändler | waffen |

Ältestenhäuser:

| Haus | Thema |
|---|---|
| Haus der Ältesten | aelteste |
| Haus der Baumhüterin | baumhueterin |
| Zelt der Sippenmutter | sippenmutter |
| Haus des Wachthauptmanns | wache |
| Halle des Steinrats | steinrat |
| Hütte der Moormutter | moormutter |

**Wohnhaus-Themen**
Das Thema kommt aus dem Angebot über `furnish.peek()` (Abschnitt 9), sonst aus NAME_THEME.

| Thema | A-Modul | Mitte / Extras | Bewohner-Spot | Untersuchen |
|---|---|---|---|---|
| auftrag:27 (Königshonig, Bäckerin) | Brotregal B64/72 | Tafel mit C44 und C37, Ensemble vorrat | am Herd, Blick 8 | regal (Brot) |
| auftrag:4 (Gegengift) | Arzneiregal B68/76 | – | – | arznei |
| auftrag:9 (Wanderbrot) | Truhe B57 | Ensemble gewuerz, Seil C122 | – | „Gepackt für eine lange Reise.“ |
| auftrag:3 (Manatrank) | Bücherregal B69/77 | Tisch mit C60 und C102, Leuchter | – | „Zaubersprüche für Anfänger. Seite 1: Nicht im Haus üben.“ |
| auftrag:8 (Feuerbombe) | große Kiste B243/251 | Ensemble bergbau | – | – |
| auftrag:1 (Heiltränke, Kinder) | Schrank B50/58 | Spielecke: Ensemble spielzeug und Teppich 19 | – | spielzeug |
| truhe | Schild B192 (y1) über Truhe B57 (y3) | Truhen-Spot in einer Nische y3 | – | „Viele Kerben. Der Schild hat einiges abgehalten.“ (auf B57) |
| hinweis | Weltkarte B164+B165 auf y2, untersuchbar | Ensemble gewuerz | – | karte (Dungeon-Hinweis) |
| heilen | Arzneiregal | Tisch mit C99 und C100 | vor dem Regal, Blick 8 | kraeuter |
| lehre | Wandwaffen C129 auf y2 | Lesecke: Sessel, B100, C64, Kerzenständer | vor der Lesecke, Blick 2 | waffen |
| tausch | Arzneiregal | Tisch mit C111, C102, C103 | – | „Ein Labor im Wohnzimmer. Es riecht nach Schwefel.“ |
| koch | Geschirrschrank B52/60 | Tafel mit C33, C36, C44, Ensembles vorrat und holz | am Herd, Blick 8 | herd |
| familie | Vorlage mit Doppelbett, Schwert C128 an der Wand (y2) | Tafel | am Herd | Jorins Bett: „Dein Bett. Unter dem Kissen liegt noch das Holzschwert, das du als Kind geschnitzt hast.“ |
| hof | Brotregal | 2 × Ensemble ernte, Teppich 19, Spot chest2 | – | fass |
| heilerin | Arzneiregal | Tisch mit C99, viele Pflanzen | – | arznei |
| stall | – | Ensembles bottich und holz, Seile C122/C123, Teppich 19 | – | fass |

- Steht unter Bewohner-Spot nichts, steht der Bewohner an der Mittelgruppe.
- Stehende Figuren haben Blick 2 und ein freies Südfeld zum Ansprechen.

### 6.7 Texte (`LOOKS`)
Jeder Eintrag ist ein Zeilen-Array für `E.text`. Wo es keinen Volkseintrag gibt, gilt `default`.

**kamin**
- default: „Das Feuer knistert. Du wärmst dir kurz die Hände.“
- nord: „Im Rauch hängt Räucherfleisch. Ohne Räucherfleisch kein Winter.“
- moor: „Torf brennt lange und warm.“
- berg: „Die Glut ist so heiß, dass man darin Eisen biegen könnte.“

**feuerstelle** (Frostwacht): „Ein Feuer mitten in der Halle. Rauch zieht durch das Dachloch hinaus in die Kälte.“

**herd**
- default: „Im Topf blubbert ein Eintopf. Es riecht nach Kräutern.“
- moor: „Im Topf blubbert etwas Grünes. Lieber nicht probieren.“

**fass**
- default: „Ein Fass Apfelmost. Es riecht süß.“
- berg: „Bergbier. So stark, dass Steine weinen.“
- nord: „Met. Er wärmt bis in die Zehen.“
- meer: „Salzheringe, fest eingelegt.“
- sand: „Wasser. Hier kostbarer als Gold.“
- moor: „Torfschnaps. Riecht nach Rauch und Moor.“
- wald: „Holunderwein, leicht und süß.“
- kreuz: „Wein aus allen Ecken des Kontinents.“

**regal**
- default: „Ordentlich gestapeltes Geschirr und ein Glas Honig.“
- wald: „Gläser mit Beeren, Pilzen und Harz, sauber beschriftet.“
- sand: „Gewürze: Pfeffer, Zimt und Wüstensalz.“
- meer: „Muscheln, Glasperlen und ein Buddelschiff.“
- berg: „Erzbrocken, jeder mit Fundort beschriftet.“
- nord: „Räucherfleisch, Talglichter und Wollsocken.“
- moor: „Eingelegte Kröten? Nein, zum Glück nur Gurken.“
- kreuz: „Waren aus allen Ländern, jede mit Preisschild.“

**buecher**
- gruen: „Ein Bauernkalender und ein Buch über Bienen.“
- meer: „Seekarten und ein Buch über Knoten.“
- wald: „Ein Herbarium mit gepressten Blüten.“
- berg: „‚Die Stollen der Alten‘, voller Zeichnungen von Gängen.“
- sand: „Sternkarten, mit Goldtinte gezeichnet.“
- nord: „Ein Buch über Frostdrachen. Einige Seiten sind angesengt.“
- moor: „Ein klammes Buch über Moorkräuter.“
- kreuz: „Reiseberichte aus allen sechs Völkern.“

**chronik** (Ältestenhaus): „Die Chronik der sechs Völker.“ / „Eine Seite ist mit einem Band markiert: Die Siegel.“

**Einzelne Texte**

| Schlüssel | Text |
|---|---|
| weinregal | „Staubige Flaschen. Die Wirtsleute hüten sie wie einen Schatz.“ |
| klavier | „Ein paar Tasten klemmen. Trotzdem klingt es schön.“ |
| bett | „Frisch bezogen. Es duftet nach Lavendel.“ |
| schrank | „Sonntagskleider, ein Wintermantel und ganz unten Kinderschuhe.“ |
| uhr | „Tick, tack. Die Uhr geht ein paar Minuten nach.“ |
| arznei | „Fläschchen mit Kräutersud, sauber beschriftet.“ |
| kraeuter | „Getrocknete Kräuter: Kamille, Salbei und etwas, das du nicht kennst.“ |
| amboss | „Der Amboss ist noch warm.“ / „Daneben liegt ein halb geschmiedetes Hufeisen.“ |
| esse_eis | „Eine blaue Flamme. Der Schmied schwört, sie brenne kälter als Eis.“ |
| waffen | „Gut geölte Klingen. Besser nicht anfassen.“ |
| ruestung | „Verbeult, aber blank geputzt. Sie hat schon viele Kämpfe gesehen.“ |
| kristall | „In der Kugel wirbelt Nebel. Für einen Moment siehst du einen dunklen Turm.“ |
| becken | „Klares Wasser. Ein paar Blätter treiben darauf.“ |
| spielzeug | „Ein abgeliebter Stoffbär mit nur einem Knopfauge.“ |
| katze | „Die Katze döst am Feuer und schnurrt.“ |

**karte**
- Kommt aus `dungeonHint` (Abschnitt 9): „Eine Karte des Kontinents. Die {Dungeon} ist rot umkreist.“ / „Sie liegt im {Richtung}, {Entfernung} von hier.“
- Ohne Dungeon: „Eine Karte des Kontinents. Jemand hat die Wege mit Kohle nachgezogen.“

**aushang** (je Volk)

| Volk | Text |
|---|---|
| gruen | „Gesucht: Wer bringt Königshonig aus der Bienenhöhle?“ / „Belohnung bei der Bäckerin.“ |
| meer | „Mannschaft für die Seeschwalbe gesucht.“ / „Wer seefest ist, meldet sich am Hafen.“ |
| wald | „Bitte keine Feuer im Wald.“ / „Die Bäume danken es euch.“ |
| berg | „Die Alte Zwergenmine ist gesperrt.“ / „Wer den Steinriesen gesehen hat, bitte beim Rat melden.“ |
| sand | „Karawane nach Kreuzweg sucht Begleitschutz.“ / „Abreise, wenn der Sand ruht.“ |
| nord | „Wachdienst an der Palisade: Freiwillige gesucht.“ / „Warme Suppe inklusive.“ |
| moor | „Boote nur bei Tag benutzen.“ / „Nachts tanzen Irrlichter.“ |
| kreuz | „Gesucht: Begleitschutz bis Felsenhall.“ / „Zu verkaufen: ein gutmütiges Pferd. Fragt den Stallmeister.“ |

**bruestung** (je Volk)

| Volk | Text |
|---|---|
| gruen | „Unten klappern Krüge, im Kamin knackt das Holz.“ / „Hilde lacht über einen Witz der Händlerin.“ |
| wald | „Zwischen Moos und Laternen summt unten jemand ein Lied.“ / „Ranken hängen vom Geländer.“ |
| berg | „Unten stoßen Bergleute mit schweren Krügen an.“ / „Die Feuerschalen tauchen alles in rotes Licht.“ |
| nord | „Von oben siehst du das Feuer in der Mitte der Halle.“ / „Rauch zieht durch das Dachloch hinaus in die Kälte.“ |
| kreuz | „Unten spielt der Barde, an den Tischen wird gefeilscht.“ / „Hier oben ist es ruhiger.“ |

Alle Namen sind im Spiel vorhanden: Seeschwalbe, Zwergenmine, Steinriese, Palisade, Irrlichter, Königshonig, Bienenhöhle, Hilde, Händlerin Ilka, Barde Lukas.

---------------------------------------------------------------------------------------------------
## 7. `interiors.mjs` (neu geschrieben): Rezepte

### 7.1 Signatur und Ablauf
```js
export function buildInterior({ type, style, name, town, key = null, outerW = 5, theme = null })   // → room (7.7)
```

1. Volk und Hülle:
   - `zelt`, wenn `/zelt/i.test(name)`, sonst `VOLK[style]`.
   - Größe nach 3.8.
   - Unbekannte Typen (chapel, big) werden wie home 15×11 gebaut, mit WARNUNG.
2. `seed = hashSeed(`${town}|${name}`)`, dann `new Plan(…)` und `shell()`.
3. Das Rezept des Typs (7.2–7.5) setzt in dieser Reihenfolge:
   1. Struktur: Galerie oder Podest
   2. Pflicht-Spots
   3. Pflichtmöbel
   4. Mittelgruppen
   5. Nordwand
   6. Seiten
   7. Ecken
4. Füll-Durchgänge (7.6).
5. `finish()`.
6. Ist `room.problems` nicht leer: Ausgabe `FEHLER Innenraum <Ort>: <Name> …` (gen_world setzt Exitcode 1).

### 7.2 Wohnhaus (13×10 oder 15×11)

**Nordwand-Leiste**
- Module von links ab x = 1.
- Die Breiten ergeben zusammen W-2 (11 bzw. 13); ein Assert prüft das.
- Gespiegelt wird über die Modulfolge (3.5).

**Module**

| Code | Breite | Inhalt |
|---|---|---|
| B | 1 | Bett aus V.betten (Oberteil y2, Unterteil y3); auf y1 mit 50 % ein einteiliges Bild |
| D | 2 | Doppelbett B81+B82 / B89+B90 |
| n | 1 | Nachttisch B100 oder B108 (y3), mit 50 % Kerzenständer; darüber Fenster (y1/y2) |
| F | 1 | Fenster (y1/y2); (x,3) bleibt frei und ist Nische und Truhen-Kandidat |
| w | 1 | Bild auf y1 oder Wanddeko auf y2 (dort untersuchbar); Boden frei |
| T | 1 | Wandteppich B134/B142 bei berg, nord, sand, kreuz; sonst wie w |
| K | 1 | Kamin V.kamin (y2/y3) mit Feuer auf (x,3) und Anker; C137 auf y1 mit 50 % |
| G | 3 | großer Kamin B128–130 (y2) / B136–138 (y3), Feuer auf (x+1,3), Anker |
| R | 1 | Regal aus V.regale; ein Paar nur, wenn das nächste Modul auch R ist |
| S | 1 | Schrank B50/58, Kommode B51/59 oder Geschirrschrank B52/60 |
| U | 1 | Standuhr B160/B168 |
| k | 3 | Küche B115, B113, B112 auf y3; C136 auf (x,2), C137 auf (x+2,1) mit 50 %; Herdplatz (x+2,4) |
| t | 1 | niedriges Teil aus V.seite (y3) |
| P | 1 | Pflanze (y3); Bild auf y1 mit 50 % |
| - | 1 | frei |
| A | 1 | Thema-Modul (6.6); fehlt A in der Vorlage, wird das erste R zu A |

**Vorlagen**
Jede Vorlage hat K oder G, also immer ein Feuer. Beim Volk sand ist K der Lehmofen B132/B140.

| Größe | Vorlagen |
|---|---|
| 13×10 | H1 'B n B w R K F k R', H2 'k F G R B n B', H3 'D n F K A F S R t P', H4 'S k F K A B n B -' |
| 15×11 | H5 'B n B F R G F k R', H6 'D n F A K w F k S t', H7 'S R F k K F A B n B P', H8 'k F R G w D n t' |

**Wahl der Vorlage**
- n = laufende Nummer der gleich großen Wohnhäuser im Ort (Bauordnung), s = hashSeed(town) % 4.
- Die Kombinationen (Vorlage, Spiegel) werden ab Index n+s der Reihe nach durchgegangen:
  - Vorlage = Liste[i % 4]
  - Spiegel = ((⌊i/4⌋ + s) % 2) == 1
  - Genommen wird die erste Kombination, die im Ort noch frei ist.
  - Bei familie kommen nur Vorlagen mit D in Frage.
- Bei höchstens 8 gleich großen Häusern je Ort sind alle verschieden.
- Heute gibt es höchstens 8 Wohnhäuser je Ort, laut WeltKlang.json.

**Mitte (Pflicht)**
- Gruppenart:
  - 'lang' bei Thema koch, familie, hof, auftrag:27 oder wenn variant % 3 == 2
  - sonst 'rund'
- **rund:**
  - Tisch V.rund auf (cx, cy), Hocker links und rechts.
  - cx aus [doorX-3, doorX+3, doorX-2, doorX+2], cy aus [5, 6].
  - Geschirr Ebene 3 aus V.geschirr, Leuchter-Deko auf dem Tisch.
  - Teppich V.teppich auf Ebene 0, (cx-2..cx+2, cy-1..cy+1).
- **lang:**
  - A2-Tafel V.lang, 3 breit, auf Zeile y ∈ [6, 5].
  - Stühle nördlich: Lehne y-2, Sitz y-1, auf x0 und x0+2; Völker ohne Stuhl bekommen Hocker.
  - 3 Hocker südlich.
  - Gedeck „Top“ (C41, C49, C1) Ebene 2 und „Bottom“ (C40, C48, C0) Ebene 3 auf x0 und x0+2.
  - Mittelstück C35/C33/C44 und Leuchter auf x0+1.
  - Teppich darunter erlaubt.
- Die Gruppe muss frei umlaufbar sein: auf jeder Seite ein begehbarer Weg (Rundweg). Sie hat 1 Feld Abstand zu den Wandmöbeln.

**Spots (immer reservieren)**
- **npc:**
  - Lage nach Thema (Herd: (herdX, 4) mit Blick 8 und Ansprechfeld (herdX, 5)).
  - Sonst neben der Mittelgruppe stehend mit Blick 2 und freiem Südfeld.
  - Nie im Türgang.
- **chest:** in der ersten freien Nische (x,3) unter F, w oder -, mit Ansprechfeld (x,4); sonst (1,5) bzw. (W-2,5).
- **chest2:** nur bei hof, in einer Ecke (1,H-3) oder (W-2,H-3) mit seitlichem Ansprechfeld.
- **extra:** 1 freier Ausweichplatz.

**Kaminplatz**
- Teppich 3×2 vor dem Feuer: (fx-1..fx+1, 4..5).
- Mit 40 % eine Katze auf (fx-1,4) oder (fx+1,4). Ihr Feld ist Hindernis; das Ansprechfeld des Kamins (fx,4) bleibt frei.

**Zweite Insel** (nur 15×11, auf der Gegenseite der Mittelgruppe)
- Lesecke: Sessel V.stuhl, B100 oder B108 daneben, Kerzenständer.
- Oder die Insel des Themas.

### 7.3 Laden und Schmiede (15×11, doorX 7)

**Grundriss**

| Teil | Lage |
|---|---|
| Wandregale (Profil) | y 2/3 |
| Gang hinter der Theke | y 4–5, 2 Reihen tief |
| Theke A2 V.theke | Ebene 1, (3..11, 6) |
| Händler (Spot keeper) | (7,5), Blick 2, Thekenplatz (7,7) frei und reserviert |
| Offene Enden | x 1–2 und x 12–13 |
| Ladenraum | y 7–9 |
| Türgang | (7, 8..10) |

- Auf der Theke liegen Waren auf Ebene 2/3, nie auf (7,6).
- **Ladenraum:** Seitenstücke an x 1 und x 13, Ensembles in den Ecken, eine Auslage (A2-Tisch 2 breit mit Ware) oder ein Tisch mit Kleinkram.
- t_story spricht den Händler von (7,7) über die Theke an. Er ist außerdem zu Fuß erreichbar (Nachbarfeld im Gang).

**Laden-Profile**

| Ort | Laden | Ausstattung |
|---|---|---|
| Lindenfeld | Krämerladen | Brot B64/72, Paar B65+B66 (B73+B74), B67/75; Gemüsekisten B232, B233, B240, B241; Säcke B248/B249; Körbe; Auslage mit C35/C44 |
| Kreuzweg | Handelskontor | Kisten B224/B225, große Kiste B243/251, Kistenstapel B226/234 an der Wand, Truhen B48/B56; Waage C111 und Briefe C80 auf der Theke; Ensemble kontor; Weltkarte B164+B165 (y2, untersuchbar) |
| Möwenkap | Fischmarkt und Vorräte | Fässer, Wannen B217/B218, Becken B208/B216, Seile C122/C123, Fisch C32/C39 auf der Auslage, Brot |
| Sylvenheim | Kräuterhütte | 2 × Arzneiregal B68/76, Flaschen C99–C103 auf der Theke, Trockenblumen C137, Pflanzen, Körbe; Kamin (Anker) |
| Oase Sahir | Basarzelt (Stil zelt) | Teppichrollen C108–C110, Töpfe B200/B201, Körbe, Paar B65+B66, Teppiche 42/43, Schmuck C124–C127 auf der Theke, Feuerschale |
| Frostwacht | Pelzhandel | hängende Kleider C140–C143 an der Wand, Kleiderständer C164–C167, Hüte C155–C157, Truhen B48/B57 |
| Felsenhall | Vorratslager | Fässer, Kistenstapel B226/234 und B227/235 an der Wand, große Kiste, Säcke B242/250, Werkzeug C120/C121, Brot |
| Moorwinkel | Sumpfkräuter | Arzneiregal, Flaschen, Töpfe, Becken B208/B216, Körbe, Trockenblumen; Kamin (Anker) |

**Schmiede**
- Grundriss wie der Laden.
- **Werkstatt hinter der Theke** (nur Klang-Art „schmiede“: Lindenfeld, Möwenkap, Felsenhall, Frostwacht):
  - Esse = Fireplace C B133/B141 an der Nordwand, mit Glut-Deko (Eisschmiede: eisfeuer).
  - Amboss C148 oder C149 im Gang auf y=4, Ansprechfeld y=5, untersuchbar.
  - Löschtrog C150, Hämmer C146 an der Wand oder auf dem Boden, Schrott C151.
  - Der Gang bleibt 1 Reihe frei.
- **Ladenraum:** Schwertgestelle C144/C145, höchstens 2 Rüstungsständer, Waffengestelle C174/182 und C175/183 an der Wand.
- **Wandwaffen** C128–C135, B193/B194, Schilde C138/C139 und B192 auf freie Frontzellen. Das Spaltenbuch verhindert, dass ein Fenster sie überdeckt.
- **Profile:**

| Schmiede | Ausstattung |
|---|---|
| Schmiede (Lindenfeld) | Esse, Amboss C148, Löschtrog, Hämmer, Schwertgestelle, Wand C128/C129, Schild C138 |
| Werft und Waffen (Möwenkap) | Esse, Amboss, Holzreste B223, Seile, Fässer, Werkbank (A2 39, 2 breit) mit C121, Wand-Speere C132/C133 |
| Große Schmiede (Felsenhall) | 2 Essen, Amboss C148 und C149, Löschtrog, Schrott, Barren C202/C203, Hämmer |
| Eisschmiede (Frostwacht) | Esse mit blauer Flamme, Amboss C149, Löschtrog, Rüstungen C160/C162, Helme C152–C154 |
| Waffenhändler (Kreuzweg) | ohne Esse; Waffengestelle an der Wand, Rüstungen (höchstens 2), Helme, Wandwaffen |
| Klingenzelt (Oase Sahir, Stil zelt) | ohne Esse; Wandwaffen C128–C131, Waffengestell C174/182, Teppich 43, Töpfe |
| Stabschnitzer (Sylvenheim) | ohne Esse; Werkbank mit C121, Holzreste, Paar B70+B71, Bögen C147, Pflanzen, Kamin (Anker) |
| Reusenmacher (Moorwinkel) | ohne Esse; Seile, Körbe, Becken B208/B216, Fässer, Wand-Speere C132, Kamin (Anker) |

### 7.4 Ältestenhaus (15×11)

Für alle gilt:
- Die Figur steht mit Blick 2.
- Ihr Südfeld ist frei und reserviert; t_start und t_story sprechen Berta von (x, y+1) aus an.

| Ort | Haus | Ausstattung |
|---|---|---|
| Lindenfeld | Haus der Ältesten | Bücherregal B69/77 und Paar B70+B71; Schreibtisch (A2 23, 2 breit) mit C61 und C73 und Stuhl nördlich; Doppelbett mit Nachttisch; Weltkarte B164+B165 auf y2 (untersuchbar: karte); Teetisch B98 mit Hockern B105 auf Teppich 42; Standuhr B160/B168; Kamin B131/B139 (Anker); Untersuchen: chronik |
| Sylvenheim | Haus der Baumhüterin | 6–8 Pflanzen, Blumentische B108, Strohmatte 19, Trockenblumen, Paar B70+B71; Kamin (Anker); keine Uhr |
| Oase Sahir | Zelt der Sippenmutter | Stil zelt; Teppiche 42/43; Kristallkugel B107 (kristall); Mini-Tische B100/B108; Töpfe; Vorhänge B144/B152; Kissen B105; Feuerschale |
| Frostwacht | Haus des Wachthauptmanns | Wandwaffen C128–C133, Schilde, 2 Rüstungsständer C160/C162; Kartentisch (A2 39, 3 breit) mit Karten C76–C79 in passender Richtung; Wandteppich B134/B142; Eisenofen B133/B141 (Anker); Standuhr |
| Felsenhall | Halle des Steinrats | Ratstafel (A2 31, 4 breit) mit Steinstühlen B177/B185 nördlich und Hockern südlich; Wandteppiche; 2 Feuerschalen; großer Kamin (Anker); Standuhr; keine Statuen, kein Thron |
| Moorwinkel | Hütte der Moormutter | Arzneiregal, Kräuter C137, Töpfe, Wannen, Körbe, Flaschen C99–C103 auf dem Tisch, Kerzenständer; Kamin (Anker) |

### 7.5 Gasthäuser

**Gemeinsam für alle Galerie-Varianten**
- Geometrie: y0 = 3, Tiefe 4, also Brüstung edge = 6, Front y = 7–8, foot = 9. Das Erdgeschoss reicht von y = 9 bis H-2.
- Zone ground = {x0: 1, x1: W-2, y0: 10, y1: H-2}.
- **Auf der Galerie:**
  - Rückwand y = 1–3 mit Betten, Schränken, Nachttischen und Fenstern.
  - Der Gang y = 4–5 bleibt möbelfrei; nur Spots sind erlaubt.
  - Ein Läufer (Teppich) liegt auf y = 4.
  - Spot `chestUp` auf y = 3 mit Ansprechfeld y = 4.
  - Brüstungs-Ereignis auf einer Brüstungszelle (x, 6), Ansprechfeld (x, 5).
- **Erdgeschoss:**
  - Die Front ist die Nordwand des Erdgeschosses: Oberteile auf y = 8, Unterteile auf y = 9.
  - Auf der Front sind Wanddeko, Aushang und Wandlampen erlaubt, aber keine Fenster.
- **Wirt (Spot keeper):** Blick 2, Theke direkt südlich, Thekenplatz 2 Felder südlich frei.
  - Ist der Gang hinter der Theke nur 1 Reihe tief und an einem Ende geschlossen, steht der Wirt am geschlossenen Ende.
  - Er ist immer auch zu Fuß erreichbar.
- **Spots:** keeper, guest1, guest2 (falls vorhanden), chestUp (Galerie/Diwan), bruestung, extra.

**Varianten**

| Ort / Haus | Art | Größe | Hülle (Oberseite/Front/Boden) |
|---|---|---|---|
| Lindenfeld „Zur Linde“ | Galerie voll (Referenz unten) | 21×17 | 99/107/24 |
| Kreuzweg „Großes Rasthaus“ | Galerie voll mit zwei Treppen (Rundweg) | 23×17 | 113/121/16 |
| Frostwacht Langhaus „Zum Bären“ | Galerie voll (Schlafboden) | 21×17 | 97/105/33 |
| Sylvenheim Rasthaus „Moosbett“ | Galerie voll | 21×17 | 96/104/24 |
| Felsenhall Bergschänke „Zum Amboss“ | Teilgalerie links mit Seitenbrüstung | 21×17 | 80/88/25 |
| Möwenkap „Zum Anker“ | Podest: Shanty-Bühne rechts | 19×14 | 98/106/24 |
| Oase Sahir Karawanserei | Podest: Diwan links | 19×14 | 115/123/17 |
| Moorwinkel Pfahlschänke | kompakt, ohne Erhöhung | 19×13 | 119/127/24 |

Galerie oder Podest und Treppe:

| Ort | Galerie oder Podest | Treppe |
|---|---|---|
| Lindenfeld | x 1–19, Boden 16, Front 104, Holzgeländer | holz, sx 16 |
| Kreuzweg | x 1–21, Boden 24, Front 104, Holzgeländer, Läufer 42 | rot (sonst holz), sx 2 und 18 |
| Frostwacht | x 1–19, Boden 24, Front 105, Holzgeländer | holz, sx 2 |
| Sylvenheim | x 1–19, Boden 19 (Strohmatte), Front 104, Holzgeländer | holz, sx 9 (Mitte) |
| Felsenhall | x 1–11, Boden 24 (Holz über Stein), Front 104, Holzgeländer, Seite 'ost' auf x 11 | holz, sx 6 |
| Möwenkap | x 13–17, y0 3, Tiefe 3, Front y 6 (A4 127), Boden 16, Seite 'west' auf x 13 (Holz), ohne Frontbrüstung | holz ohne Pfosten, sx 14 |
| Oase Sahir | x 1–6, y0 3, Tiefe 3, Front y 6 (A4 123), Boden 42, Seite 'ost' auf x 6 (Stein), ohne Frontbrüstung | rot ohne Pfosten, sx 2 |

Bar, Mittelpunkt und Gäste:

| Ort | Bar | Mittelpunkt | Gäste |
|---|---|---|---|
| Lindenfeld | links an der Front | großer Kamin und Klavier an der Front, Tafel auf Teppich 27 | Reisender an der Tafel, Händlerin Ilka an der Brüstung |
| Kreuzweg | Mitte unter der Galerie: Regale x 8–12 an der Front, Wirtin Martha (10,10), Theke A2 23 (8..12, 11), offene Enden x 7 und 13, Thekenplatz (10,12) | großer Kamin x 14–16 und Klavier x 5–7 an der Front; Barde Lukas am Klavier (6,10), Blick 8, Ansprechfeld (6,11); 2 runde Tische und 1 Tafel A2 39 auf Teppichen 42 | Pilgerin Hanne an der Tafel |
| Frostwacht | rechts: Regale x 15–18 an der Front, Wirtin Sigrun (19,10), Theke A2 31 (15..19, 11), Thekenplatz (19,12), offenes Ende x 14 | Feuergrube in der Mitte: A2 29 auf Ebene 1 (9..11, 11..13); großes Feuer (Untersuchen: feuerstelle) auf (10,12), Ansprechfeld (10,13), Anker (10,12); zwei Tafeln A2 31 links und rechts mit Hockern | Jägerin Runa an einer Tafel |
| Sylvenheim | rechts wie Frostwacht, Wirtin Farna (19,10), Theke A2 23 | Kamin B131/B139 an der Front x 3 (Anker); Standlaternen, viele Pflanzen; 2 runde Tische, 1 Tafel; Teppiche 19/18 | Jäger Birk an der Brüstung (14,5), Blick 2, Ansprechfeld (14,4) |
| Felsenhall | rechts an der Nordwand: Regale y 2/3 x 13–17, Wirt Gorm (15,4), Theke A2 31 (13..17, 5), Thekenplatz (15,6), Fässer (19,3) und (19,4) | Kamin B131/B139 an der Front x 2 (Anker); Feuerschalen (12,9) und (19,9); Tafel A2 31 auf Teppich 35 mit Steinstühlen und Braten C36; runder Steintisch B97 | Bergmann Thrak auf der Galerie (4,5), Ansprechfeld (4,4) |
| Möwenkap | links an der Nordwand: Regale y 2/3 x 1–4, Wirt Kalle (1,4), Theke A2 39 (1..4, 5), Thekenplatz (1,6), offenes Ende x 5 | Vorhänge B146/B154 auf (13,1–2) und B147/B155 auf (17,1–2); Seekarte B164+B165 (6–7, 2), untersuchbar, Ansprechfeld (6,3); Ziegelkamin B132/B140 an der Nordwand (Anker); runde Tische B97 mit Fisch C32/C39; Fässer, Seile | Matrose Piet auf der Bühne (16,4), Blick 2, Ansprechfeld (16,5); Händler Oskar am Tisch |
| Oase Sahir | rechts an der Nordwand: Regale y 2/3 x 13–17, Wirt Hamid (17,4) am geschlossenen Ende, Theke A2 39 (13..17, 5), Thekenplatz (17,6), offenes Ende x 12 | Wasserbecken A1 10 (2×2, Ebene 0) mit Pflanzen C87; Lehmofen B132/B140 an der Nordwand (Anker); Kissen B105 und Mini-Tische auf dem Diwan; Wandteppich; Feuerschalen; Truhe auf dem Diwan | Karawanenführer Omar auf dem Diwan (4,4), Ansprechfeld (4,5) |
| Moorwinkel | links an der Nordwand wie Möwenkap, Wirt Unke (1,4), Theke A2 31 | Kaminecke rechts: Kamin B131/B139 bei x 15 (Anker), 2 Sessel und B100, Teppich 18; 2–3 runde Tische mit Kerzenständer; Körbe, Wannen, Trockenblumen | Moorgänger Schlick am Kamin |

- **Bilder prüfen:** Wasserbecken A1 10 und Feuergrube A2 29 sind an ganzen Räumen noch nicht angesehen.
- **Ersatz bei schlechtem Haltepunkt-Bild:**
  - Oase: ohne Becken, dafür Pflanzeninsel.
  - Frostwacht: großer Kamin an der Front mit Anker.

**Galerie-Truhe** (`chestUp`, Ereignis „Truhe“)

| Ort | Inhalt |
|---|---|
| Lindenfeld | 2 Heiltränke (IT 1) |
| Kreuzweg | 2 Manatränke (IT 3) |
| Sylvenheim | Großer Heiltrank (IT 2) |
| Felsenhall | 2 Feuerbomben (IT 8) |
| Oase Sahir | 2 Große Heiltränke |
| Frostwacht | Phönixfeder (IT 5) |

Möwenkap (Bühne) und Moorwinkel bekommen keine.

**Referenz Lindenfeld** (gebaut, gerendert, Breitensuche und Spieltest geprüft, Abschnitt 16)

```
    012345678901234567890
 0  #####################
 1  #==w===w===w========#
 2  #=bwbr=w=b=wbu=====r#
 3  #,btbr,C,bt,bu,,,,,r#
 4  #,~~~~~~~~~~~~~,,,,,#
 5  #,,,,,G,,,,,,,,,,,,,#
 6  #-------?-------|,|-#
 7  #===============|S|=#
 8  #rrrr=?=fff*PPP*|S|=#
 9  #rrrrx.pf*fxPPP.|S|.#
10  #K......l.l.........#
11  #TTTTT.~h~h~........#
12  #..h.h.~T*T~........#
13  #......~hhG~..hth...#
14  #x.....~~~~~.......x#
15  #p.................x#
16  ##########A##########
```

Legende:

| Zeichen | Bedeutung | Zeichen | Bedeutung |
|---|---|---|---|
| # | Decke | b | Bett |
| = | Wand oder Galeriefront | t | Tisch, Nachttisch |
| , | Galerieboden | h | Hocker oder Sitz |
| . | Boden | l | Stuhllehne |
| ~ | Teppich | T | Theke oder Tafel |
| - | Brüstung | f | Kamin |
| \| | Pfosten | P | Klavier |
| S | Treppenmitte | x | Fass oder Kiste |
| r | Regal oder Schrank | p | Pflanze |
| u | Uhr | w | Fenster |
| C | Truhe | K | Wirtin |
| G | Gast | ? | Untersuchen |
| * | Licht | A | Ausgang |

Hülle, Galerie, Treppe:
- **Hülle:** 21×17, Oberseite A4 99, Front 107, Boden A2 24. doorX 10, entry (10,15), exit (10,16).
- **Galerie:** Boden A2 16 auf (1..19, 3..6). Front A4 104 auf (1..19, 7..8).
- **Treppe:** A5 64/65/66 auf x 16–18, Zeilen 7–9.
- **Pfosten**, Ebene 3: links C232 (16,6), C240 (16,7) und (16,8), C248 (16,9); rechts C233, C241, C241, C249 auf x 18.
- **Brüstung:** C225, Ebene 3, auf (1..15, 6) und (19, 6).

Galerie oben:
- Fenster B32/B40 bei x 3, 7, 11.
- Betten B84/B92 bei x 2, 4, 9, 12; Nachttische B100 auf (3,3) und (10,3).
- Schrank B50/B58 bei x 5; Standuhr B160/B168 bei x 13; Kommode B51/B59 bei x 19.
- Läufer A2 26 auf Ebene 0, (2..14, 4).
- guest2 Händlerin Ilka (6,5), Blick 2, Ansprechfeld (6,4).
- chestUp (7,3), Ansprechfeld (7,4).
- Brüstung (8,6), Ansprechfeld (8,5).

Erdgeschoss:
- **Bar an der Front** (Oberteil y 8, Unterteil y 9):
  - Möbel: x 1 B53/B61; x 2–3 Paar B54+B55 / B62+B63; x 4 B52/B60; Fass B209 (5,9).
  - Wirtin Hilde (1,10).
  - Theke A2 23 auf Ebene 1, (1..5, 11), mit C16 auf (2,11) und C20 auf (4,11).
  - Barhocker B104 (3,12), (5,12); Thekenplatz (1,12).
- **Großer Kamin:** B128–B130 / B136–B138 bei x 8–10.
  - Feuer = Untersuchen: kamin mit !Flame 2/2 auf (9,9), Ansprechfeld (9,10), Anker (9,9).
  - Pflanze C86 (7,9), Brennholz B223 (11,9).
- **Aushang:** B162 auf (6,8) mit Untersuchen: aushang, Ansprechfeld (6,9).
- **Wandlampen:** !Flame 0/6 auf (11,8) und (15,8).
- **Klavier:** B101–B103 / B109–B111 bei x 12–14.
- **Tafel:**
  - Teppich A2 27 auf (7..11, 11..14); Tafel A2 23 auf (8..10, 12).
  - Stuhllehnen B176 (8,10), (10,10); Sitze B184 (8,11), (10,11).
  - Gedeck C41 (Ebene 2) und C40 (Ebene 3) auf (8,12) und (10,12).
  - Obstschale C35 und Leuchter (!Flame 0/8) auf (9,12).
  - Hocker B104 auf (8..10, 13); guest1 Reisender (10,13), Blick 8, Ansprechfeld (11,13).
- **Runde Gruppe:** B96 (15,13) mit Hockern (14,13), (16,13) und C24 auf Ebene 3.
- **Ecken:** B48 (1,14), C86 (1,15), B224 (19,14), B209 (19,15).
- **Katze** (immer im Gasthaus): vor dem Kamin, z. B. (8,10) ist schon die Lehne, also (7,10) oder (11,10). tryPut wählt.
- **Rest:** Füll-Durchgänge, bis das Erdgeschoss die Dichte erfüllt (7.6). Der Platz rechts (x 12–19, y 10–12) bekommt eine zweite Gruppe.

### 7.6 Füll-Durchgänge und Dichte (alle Typen, jeweils über tryPut)

**Durchgänge**
1. **Nischen y 3** (freies Feld zwischen zwei belegten): mit 60 % ein niedriges Teil aus seite, pflanzen oder klein.
2. **Seitenwände** x 1 und x W-2, ab y 4 (im Gasthaus ab y 10):
   - Jede zweite Zeile bekommt ein Teil.
   - Höchstens ein zweihohes Teil je Raum (Standuhr oder Spiegel).
3. **Ecken unten:** zwei verschiedene Ensembles (Volk oder Thema).
4. **Kleinkram:** bis zu 3 Teile auf Feldern mit mindestens 2 gesperrten Nachbarn, nie im Türgang ±1.
5. **Wanddeko:**
   - Freie Wandspalten bekommen mit 50 % ein Bild oder Wanddeko.
   - Zweiteilige Fenster nur, wo y 1 und y 2 frei sind.
   - Gasthaus: insgesamt mindestens 4 Wanddekos.
6. **fill(area, maxSq):** Solange ein leeres Quadrat größer als maxSq existiert:
   - eine kleine Gruppe an der nächsten Wand versuchen, sonst in der Mitte
   - Gruppen: Hocker mit Mini-Tisch, Pflanze, Kisten, Korb, rund, arbeit, sessel
   - je 5 Verschiebungen; höchstens 40 Versuche
   - maxSq: 2 für Wohnhaus, Laden, Schmiede; 3 für Ältestenhaus und Gasthaus-Erdgeschoss
7. **Mindestausstattung:**
   - 1–3 Untersuchen (Abschnitt 8)
   - mindestens 1 Licht
   - Wohnhaus und Gasthaus mit Feuer-Anker

**Dichteziele**
- „Objekt“ ist eine Kachel auf Ebene 2/3, eine A2-Tafel auf Ebene 1 oder ein Ereignisfeld mit Bild. Teppiche zählen nicht.
- „Mitte“ ist x 3..W-4, y 4..H-3; beim Gasthaus gilt die Zone ground.

| Raum | Mitte objektfrei höchstens | Größtes leeres Quadrat (ganze Bodenfläche, Türgang ausgenommen) |
|---|---|---|
| Wohnhaus, Laden, Schmiede | 65 % | 2×2 |
| Ältestenhaus | 70 % | 3×3 |
| Gasthaus-Erdgeschoss | 72 % | 3×3 |

Für alle Räume gilt außerdem:
- Nordwand-Spalten zu mindestens 60 % belegt.
- Mindestens 1 Mittelgruppe.
- Beide unteren Ecken belegt.

Heute sind die Mitten zu 71–89 % leer.

### 7.7 Rückgabe

```js
{ type, variant, volk, width: W, height: H, data, entry, exit, spots, feuer, deko, looks, tier, chestUp, bruestung,
  note, zones, stats: { reach, dead, a4walk, center, maxSq, wall }, problems }
```

- `spots` behält die alte Form `{x, y}` und ergänzt `dir`, `talk` und `sitz`; house_content, roomNpc und shopNpcs lesen `x` und `y`.
- Pflicht-Spots:

| Raum | Spots |
|---|---|
| Wohnhaus | npc, chest (Hof zusätzlich chest2) |
| Gasthaus | keeper, guest1, guest2, bei Galerie oder Diwan chestUp und bruestung |
| Laden, Schmiede | keeper |
| Ältestenhaus | npc |

- Kein Spot liegt auf entry, auf (doorX, H-3) oder im Türgang.

---------------------------------------------------------------------------------------------------
## 8. Ereignisse (`finishRooms`)

`finishRooms(ctx)` läuft in towns.mjs `apply()` direkt nach `script.build(P, E, ctx)` und vor dem Wegebau. Es geht alle Innenräume durch und hängt in fester Reihenfolge an: chestUp, Brüstung, Untersuchen (sortiert nach y, x), Deko (sortiert), Tier.

**Ereignisse**
- **Deko:**
  ```js
  E.ev(x, y, 'Deko: ' + name, E.page({ image, priority: 1, trigger: 0, stepAnime: anim, dirFix: true, walkAnime: false, list: [] }))
  ```
- **Untersuchen:**
  - `E.ev(x, y, 'Untersuchen: ' + titel, E.page({ priority: 1, trigger: 0, image?, stepAnime?, dirFix: true, list: E.text(zeilen) }))`.
  - Nur Text: keine Gegenstände, kein Befehl 314.
  - Das Ereignis liegt auf einer gesperrten Möbel- oder Frontzelle; das Ansprechfeld ist erreichbar und kein Spot.
  - Wanddeko ist nur auf der unteren Frontreihe untersuchbar: y 2 bzw. die zweite Galerie-Frontreihe.
  - Feuerstellen sind ein „Untersuchen“ mit Flammenbild; je Feld nur ein Ereignis.
- **Auswahl:**
  - 1–3 je Raum, verschiedene Schlüssel, deterministisch über `Plan.r`.
  - Gasthaus: Aushang oder Weinregal. Ältestenhaus: Weltkarte, chronik oder Bücher. Schmiede: Amboss oder Waffen.
- **Brüstung** (Name „Untersuchen: Brüstung“, Priorität 1, Auslöser 0, auf einer Brüstungszelle). Ablauf:
  ```js
  [ { code: 204, params: [2, 4, 4] },                    // Karte 4 Felder nach unten scrollen, Geschwindigkeit 4
    ...E.text(BRUESTUNG[volk], null, 0),               // Fenster oben
    { code: 204, params: [8, 4, 4] },                    // zurück
    { code: 230, params: [64] },                         // warten, bis das Scrollen fertig ist (204 wartet in MV nicht)
    E.script('$gameMap._scrollRest = 0; $gamePlayer.center($gamePlayer.x, $gamePlayer.y);') ]
  ```
- **Tier (Katze):**
  - `E.ev(x, y, 'Tier', E.page({ image: { name: 'Nature', index: 1, dir }, priority: 1, trigger: 0, list: [E.se('Cat', 70), ...E.text(['Die Katze döst am Feuer und schnurrt.'])] }))`.
  - Bewegung 0; das Feld ist beim Bau ein Hindernis.
- **Galerie-Truhe:** `E.chest(x, y, { item, n }, label)`.

**Prüfungen in finishRooms** (FEHLER bei Verstoß)
- keine zwei Ereignisse auf einem Feld
- jedes Ereignis mit Bild auf einem Spot-Feld oder einer gesperrten Zelle (Deko, Untersuchen)
- kein Ereignis auf entry oder (doorX, H-3)
- jede Figur aus den Ortsskripten steht auf ihrem Spot

---------------------------------------------------------------------------------------------------
## 9. Einbau in den Generator

**towns.mjs**
- `house()`: `buildInterior({ type, style: this.st.inside, name, town: this.t.name, key, outerW: w, theme })`; der neue Parameter `theme = null` kommt in die Parameterliste.
- `emptyMap({ …, note: room.note })`. Die Klang-Gruppe setzt bgm und bgs später in klang.mjs; hier nicht eintragen.
- `interiorIndex.push({ id, name, town, type, variant: room.variant })`.
- `this.rooms.push(H)`.
- klangHaeuser-Eintrag (Z.108) um `feuer: room.feuer` ergänzen, alle anderen Felder unverändert.
- `room.problems` ausgeben.
- `roomNpc`:
  - `const p = H.room.spots[spot]`.
  - Fehlt der Spot: WARNUNG und `spots.extra`, nie mehr `room.entry`.
  - `E.npc(p.x, p.y, …, { dir: p.dir ?? 2, ...opts })`.
- Neu: `finishRooms(ctx)` (Abschnitt 8), Aufruf in `apply()` nach `script.build`.

**town_cozy.mjs `place()`**
- Vor `P.house(...)`: `const theme = furnish && (spec.type || 'home') === 'home' && spec.npc ? furnish.peek() : null;`.
- `theme` an `P.house` übergeben.
- Sonst nichts ändern, damit Reihenfolge und Zufallsfolge gleich bleiben.

**house_content.mjs**
- `makeFurnisher` gibt `f` zurück mit `f.peek = () => { const t = ORDER[k % ORDER.length]; return t === 'auftrag' ? 'auftrag:' + (!honeyUsed ? IT.honig : REQUESTS[req % REQUESTS.length][0]) : t; }`. peek zählt nichts hoch.
- Truhe: `const c = H.room.spots.chest;` (gibt es in Wohnhäusern immer).
- Figur: `const p = H.room.spots.npc;` alle Seiten mit `dir: p.dir ?? 2`.
- `export function dungeonHint(P, i = 0)`: dieselbe Logik wie dungeonsByDist und DIRS, Rückgabe `{ name, dir, far } | null`.

**town_plans3.mjs**
- Geschenkfigur (Z.49–51): `spots.npc` mit Blick aus dem Spot.
- Berta (Z.86) bleibt auf `spots.npc`, Blick 2, Südfeld frei.
- Hof Sonnenfeld (Z.108): `const c = B_.farmE.room.spots.chest2; P.roomEvent(B_.farmE, E.chest(c.x, c.y, { item: IT.heiltrank, n: 2 }, '2 Heiltränke'));`.

**klang.mjs (mit der Klang-Gruppe abstimmen)**
- Z.232–234:
  ```js
  const orte = h.feuer && h.feuer.length ? h.feuer : suche139(m)   // alte Suche als Rückfall
  if (s.kamin) for (const [x, y] of orte) schichten.push([s.kamin[0], s.kamin[1], x, y]);
  ```
- Kommentar Z.41 anpassen.
- t_klang.cjs muss grün bleiben. Hängen Erwartungen an alten Kaminpositionen, passt die Klang-Gruppe sie an.

**check.mjs**
- Die Feuerregel (Z.74) bleibt.
- Neu: Liegt auf einem Ankunftsfeld (Ziel von Befehl 201) ein Ereignis mit Priorität 1, melden „Ankunft auf Figur“.

**gen_world.mjs**
- Nach dem Bau der Zusatzkarten:
  ```js
  const { auditMaps } = await import('./check_innen.mjs');
  const au = auditMaps(maps);
  console.log(au.summary);
  if (au.errors) process.exitCode = 1;
  ```
  Die Karten werden trotzdem geschrieben.
- **plugins.js:** InnenSicher idempotent eintragen, direkt hinter WeltKlang, nach demselben Muster wie Z.84–90.
- **System.json** (empfohlen, siehe Abschnitt 11, Schritt 8):
  - `sys.versionId` = FNV-1a über alle geschriebenen Map*.json in ID-Reihenfolge, % 100000000, nicht 0.
  - Danach laden alte Spielstände die aktuelle Karte neu (Scene_Load.reloadMapIfUpdated).
- `w.shapeAll` bleibt nur für die Welt; Innenräume formen sich selbst.

**InnenSicher.js** (empfohlen)
- `Scene_Map.prototype.onMapLoaded` erweitern; nur für Karten 26–299, nicht im Fahrzeug.
- Bedingung: Die Figur steht auf einem Feld, das in keiner Richtung begehbar ist, oder auf einem Ereignis mit normaler Priorität.
- Dann: `locate(Ausgang.x, Ausgang.y - 1)`, Blick 8.
- Kommentar `@plugindesc` auf Deutsch.

---------------------------------------------------------------------------------------------------
## 10. Prüfwerkzeuge

### check_innen.mjs (neu)
`export auditMaps(maps)` plus Kommandozeile:
- `node check_innen.mjs`: Karten 26–299 aus Projekt/data.
- `--zeige <id>`: ASCII-Grundriss.
- `--synth N`: N zufällige Räume aus buildInterior, Stresstest.
- `--vorher <ordner>`: Vergleich mit gesicherten alten Karten.

Ausgabe:
- je Raum eine Zeile `ok`, `WARNUNG` oder `FEHLER` mit Kennzahlen
- Summe „Innenräume: 79, FEHLER 0, WARNUNG n“
- Exitcode 1 bei FEHLER

**Regeln (FEHLER, wenn nicht anders angegeben)**
- **R1 Türgang:** (doorX, H-2) und (doorX, H-3) frei und erreichbar, ein seitlicher Nachbar von (doorX, H-3) frei, Ausgang auf (doorX, H-1).
- **R2 Tote Flächen:** keine; jede in einer Richtung begehbare Zelle, die kein Hindernis ist, ist erreichbar.
- **R3 Spots:** jedes Ansprechfeld frei und erreichbar; stehende Figur mit Südfeld, sonst ausdrücklich gesetztes Feld.
- **R4 Theke:**
  - A2-Tisch mit Form, Wirt direkt nördlich, Thekenplatz frei.
  - mindestens ein offenes Ende, Wirt zu Fuß erreichbar.
  - kein Aufsatz vor dem Wirt.
  - Liste der Thekenpaare für t_innen ausgeben.
- **R5 Mehrteiler:** vollständig nach PAIRS.
- **R6 Wand:**
  - Wandmöbel-Oberteile auf der unteren Frontreihe.
  - Stern-Oberteile nur an Wandlinien.
  - Fenster nur auf der Nordwand y 1/2, nie über einem Oberteil.
  - Jede Frontzelle höchstens einfach belegt.
- **R7 Meiden:** keine Kachel aus AVOID; Auflagen aus 6.4 eingehalten.
- **R8 Ebenen:**
  - Teppich auf Ebene 0.
  - A2-Tische auf Ebene 1.
  - Überlagerungen (22, 30, 38, 46, 21, 29, 37, 45) nur auf Ebene 1.
  - Ebene 5 leer.
- **R9 A4 begehbar:** 0.
- **R10 Vielfalt:**
  - keine zwei Räume mit gleichen Ebenen 1–3 (Hash)
  - im Ort keine zwei Wohnhäuser mit gleicher (Vorlage, Spiegel)
  - Zelte mit Zeltwand
- **R11 Ereignisse:** keine zwei auf einem Feld; Untersuchen auf gesperrter Zelle mit erreichbarem Ansprechfeld; nichts auf Ankunftsfeldern.
- **R12 Feuer:** jedes Gasthaus und Wohnhaus hat mindestens einen Anker; `<Feuer:…>` passt zu room.feuer.
- **R13 Notiz:** `<Raum:…>` immer vorhanden.
- **R14 Invarianten** (mit `--vorher`):
  - gleiche Karten-IDs und Namen
  - alle alten Ereignis-IDs vorhanden mit gleichem Namen
  - neue Ereignisse nur hinten
- **G1–G7 Galerie und Podest:**
  - **G1:** Jede Galeriezelle ist nur über eine Treppe erreichbar.
  - **G2 Kante:** Kein möglicher Schritt führt von der Galerie nach draußen, außer auf Treppenzellen (sx..sx+2, edge..foot).
  - **G3:** Die Treppenmitte ist durchgehend begehbar; mit Pfosten sind die Außenspalten gesperrt.
  - **G4:** Die Brüstung ist lückenlos; beim Podest ist die Front darunter gesperrt.
  - **G5:** keine Fenster und keine Oberteile auf der Brüstung; keine Fenster auf der Front.
  - **G6:** Gehtest im Spiel (t_innen).
  - **G7:** keine Ankunft auf der Galerie; die Notiz enthält `<Empore>` und `<Treppen>`.
- **D Dichte** (WARNUNG): Ziele aus 7.6.

### reach_game.cjs
- **Theke:** Die Zwei-Felder-Ansprache gilt nur noch, wenn das Mittelfeld das Theke-Flag 0x80 hat und das Ereignis Priorität 1 hat.
  ```js
  ok = [2,4,6,8].some(d => reach(ev.x - 2*DX[d], ev.y - 2*DY[d]) && isCounter(ev.x - DX[d], ev.y - DY[d]))
  ```
  `isCounter` prüft alle Ebenen 0–3 auf das Flag 0x80.
- **Neu für Innenräume:**
  - Figur auf einer Zelle, die in allen 4 Richtungen gesperrt ist
  - Figur oder Truhe auf einem Ankunftsfeld
  - tote Felder (nur Innenräume)
  - Kennzahl „A4 begehbar“ für alle Karten, in Innenräumen 0
  - Galeriekanten statisch über `<Empore>` und `<Treppen>`
- **Ausgabe:** `ok … (n Felder, tot 0, A4 0, Kanten 0)`.

### t_innen.cjs (neu, stumm)
- Grundlage `renderer.cjs`, `start({ port: 8464, cdp: 9345 })`, `Page.navigate` auf `index.html`.
- **Nach dem Titel:**
  ```js
  AudioManager.masterVolume = 0; Game_Event.prototype.updateSelfMovement = function(){};
  DataManager.setupNewGame(); $gameSwitches.setValue(16, true); SceneManager.goto(Scene_Map)
  ```
- **Je Innenraum** 26–299 (Option `--nur 31,64`):
  1. Ankunft:
     - Feld über „Ausgang“.
     - `$gameMessage.clear(); $gameMap._interpreter.clear(); $gamePlayer.reserveTransfer(id, x, y, 8, 2)`, warten.
  2. Breitensuche im Spiel:
     - `$gameMap.isPassable(x,y,d) && $gameMap.isPassable(nx,ny,10-d)`.
     - Ereignisse mit `isNormalPriority()` sperren.
     - Kennzahlen: erreichbar, tot, A4 begehbar.
  3. **Erreichbarkeit:** Jedes Ereignis mit Inhalt außer „Ausgang“ ist erreichbar, entweder über ein Nachbarfeld oder als Theke (2 Felder, `$gameMap.isCounter(Mitte)`, Priorität 1).
     - Fehler sind auch: Figur auf Sperre, Figur auf dem Ankunftsfeld.
  4. **Thekentest** für jede Figur mit Befehl 302 oder 314:
     - `$gameMap.isCounter(k.x, k.y+1)`.
     - `locate(k.x, k.y+2)`, `setDirection(8)`, `checkEventTriggerThere([0,1,2])`.
     - Das gestartete Ereignis muss k sein.
     - Danach `clear()`.
     - Zusätzlich „zu Fuß“: ein Nachbarfeld ist erreichbar.
  5. **Galerie und Podest:**
     - Kantentest G2 im Spiel.
     - Gehtest G6: von (sx+1, foot+1) mit `moveStraight(8)` bis (sx+1, edge-1), dabei jeweils `!isMoving()` abwarten.
     - Schritt nach Süden von einer Galeriezelle neben der Brüstung: Die Position bleibt.
     - Seitlicher Schritt in eine Treppe mit Pfosten: Die Position bleibt.
  6. **Brüstung:**
     - `locate(bx, edge-1)`, Blick 2, auslösen.
     - Erwartet: `displayY` steigt um 4 (bzw. bis Kartenende), `$gameMessage.positionType() === 0`.
     - Nach dem Schließen ist `displayY` wieder der Wert davor, auf ±0,01 genau.
  7. **`--bilder <ordner>`:**
     - Foto 816×624 je Raum vom Ankunftsfeld.
     - bei Galerie zusätzlich: oben an der Treppe und während des Hinunterschauens
  8. **`--speicher`:**
     - Spielstand im Speicher anlegen: in Map031 mit `locate` auf eine gesperrte Zelle, ebenso auf der Oberwelt (Teilkarte) und auf dem Schiff.
     - `$dataSystem.versionId` im Speicher ändern, laden wie Scene_Load (`DataManager.loadGame`, `reloadMapIfUpdated`, `goto(Scene_Map)`).
     - Erwartet:
       - Innenraum: Die Figur steht am Eingang, die Ereignisse stehen auf den neuen Plätzen.
       - Oberwelt und Schiff: gleiche Position, Fahrzeug intakt, keine Seitenfehler.
- **Ausgabe:** je Raum eine Zeile, Summe, Exitcode 1 bei Fehlern.
- Bekannter harmloser Seitenfehler rpg_core.js:5910: Er kommt auch in compare_game und wird gefiltert.

### Weitere Skripte
- **t_house.cjs Z.12:** Ankunft nicht mehr fest auf (6,8), sondern aus der Karte: Ereignis „Ausgang“ (x, y-1).
- **walkthrough.cjs `visit()`:** überspringen, wenn `e.n === 'Ausgang' || e.n === 'Tier' || /^(Untersuchen|Deko):/.test(e.n)`. inn(), shop() und HEALERS bleiben, weil die Wirte zu Fuß erreichbar sind.
- **extract.cjs `classify()`:**
  - vor `anyImg`: `if (/^Untersuchen:/.test(n)) return 'object';`
  - Deko-Ereignisse nicht als Markierung ausgeben; sie bleiben im Kartenbild sichtbar.
  - verify.cjs muss grün bleiben.
- **compare_game.cjs SPOTS:**
  - 'gasthaus-linde' → [31, 10, 12]
  - neu: ['gasthaus-galerie', 31, 10, 5]
  - 'haus-weber' auf das Ankunftsfeld von Map037
- **innen_bilder.cjs** (neu):
  - Aufruf `node innen_bilder.cjs <ordner> [--nur …]`, Port 8466, CDP 9346.
  - je Raum `r.region(id, 0, 0, W, H, 1, 0.9)` als WebP oder PNG
  - je Ort ein Kontaktbogen über `KARTE.newTarget`, `blit` und `exportTarget`

---------------------------------------------------------------------------------------------------
## 11. Reihenfolge mit Haltepunkten

**Haltepunkte:** Bilder mit SendUserFile an den Nutzer schicken und weiterarbeiten, nicht auf Antwort warten (Nutzerwunsch „Punkte ohne Nachfrage“). Pläne als PNG zeigen.

0. **Vorher-Stand sichern**, nur in den Temp-Ordner:
   - Kopie von Projekt/data/Map031–109.json
   - Ausgaben von reach_game --welt und check.mjs
   - Ausgabe von t_house für alle 8 Orte (Angebotslisten)
1. **Formschritt auf die alten Rezepte:**
   - interior_kit.mjs mit shapeRoom und shadows; der alte `buildInterior` ruft beide am Ende auf.
   - dazu innen_bilder.cjs
   - **Prüfen:**
     - gen_world, check.mjs
     - reach_game: gleiche Zahlen
     - compare_game: Innenraum-Stellen 100 %
   - **Haltepunkt 1:** Kontaktbogen (Teppichrand, Thekenkante, Deckenlinien, Schatten).
2. **Prüfwerkzeuge vor dem Umbau:**
   - check_innen, Korrekturen an reach_game, Ankunftsprüfung in check.mjs
   - t_innen, t_house-Ankunft, walkthrough-Skip, extract-Regel
   - Grundlinie für die alten Räume aufnehmen; Dichte-WARNUNGEN werden dort erwartet.
3. **Plan, Teile, Hüllen; Wohnhäuser:**
   - Plan und interior_parts, Völkerhüllen
   - Wohnhäuser mit Vorlagen, Themen über `peek` und Spots
   - finishRooms (Feuer, Licht, Katze, Untersuchen)
   - Feuer-Anker in towns.mjs und klang.mjs (abgestimmt)
   - house_content und town_plans3 (chest2, Spots, Blick)
   - **Prüfen:**
     - gen_world (FEHLER 0), check.mjs (Kaminschichten), check_innen
     - reach_game, t_innen (Wohnhäuser)
     - t_house für alle Orte, gleiche Angebote
     - walkthrough --test bis nach Lindenfeld
     - t_klang
   - **Haltepunkt 2:** Kontaktbogen der Wohnhäuser je Ort.
4. **Läden und Schmieden:**
   - inklusive Zeltstil, Esse und Amboss
   - **Prüfen:** t_story (Laden über die Theke), Thekentest in t_innen.
   - Bilder.
5. **Ältestenhäuser:**
   - **Prüfen:** t_start und t_story (Berta von Süden).
   - Bilder.
6. **Gasthäuser:**
   - Zuerst nur Lindenfeld nach der Referenz.
     - **Prüfen:** Gehtest, Kante und Hinunterschauen in t_innen.
     - **Haltepunkt 3:** Raumbild und Spielbild vom Hinunterschauen.
   - Danach die anderen 7 Varianten.
   - **Haltepunkt 4:** Kontaktbogen aller Gasthäuser.
   - Danach der ganze Prüfplan.
7. **Abschluss Ereignisse und Karte:**
   - Galerie-Truhen und Brüstung in allen Galerien
   - compare_game-Stellen, extract und verify
   - walkthrough --test komplett
8. **InnenSicher.js und versionId, Doku:**
   - InnenSicher.js, versionId und `t_innen --speicher`.
     - Scheitert der Test auf Oberwelt oder Schiff, bleibt versionId weg. Das wird in STAND.md vermerkt: alte Spielstände sollen den Raum einmal verlassen.
   - STAND.md: 79 Innenräume Map031–109, Dungeons Map300–307, Aufbau, Regeln.
   - README.md: neue Werkzeuge.
   - CHANGELOG.md: anhängen.
   - Video und interaktive Karte neu zu erzeugen ist nicht Teil dieser Arbeit (Ende v0.2).

Commit oder Release nur auf Wunsch des Nutzers. Dann gelten die Secret-Guard-Regeln aus CLAUDE.md: Prüfung mit `secret-guard.js files`, kein `--no-verify`, keine `.claude/`-, `*.jsonl`- oder `.env`-Dateien.

---------------------------------------------------------------------------------------------------
## 12. Prüfplan

Arbeitsordner: Werkzeuge/world. Alles läuft lautlos: nur Headless-Chrome mit `--mute-audio` und `masterVolume = 0`. Nie Game.exe, NW.js, sichtbare Fenster oder Desktop-Fotos.

1. `node gen_world.mjs`
   - Exitcode 0, Zeile „Innenräume: 79, FEHLER 0“.
   - Ein zweiter Lauf erzeugt identische Karten (gleicher versionId-Hash).
2. `node check.mjs`
   - „Keine Probleme“.
   - 218 Übergänge wie vorher, keine Ankunft auf einer Figur, alle Kaminschichten vorhanden.
3. `node check_innen.mjs --vorher <Temp>\innen_vorher`
   - 0 FEHLER, Dichteziele erfüllt.
   - Invarianten R14 erfüllt.
4. `node check_innen.mjs --synth 500`: 0 FEHLER.
5. `node reach_game.cjs --welt`
   - 0 Probleme.
   - In allen Innenräumen „A4 begehbar 0“ und „tot 0“.
   - Oberwelt-Zahlen wie vorher.
6. `node t_innen.cjs --bilder <Temp>\innen_test`
   - 79/79 ok, 24/24 Theken ok und zu Fuß.
   - 7 Galerien und Podeste: Kanten 0, Gehtest ok.
   - 5 Brüstungen: Kamerafahrt ok.
7. `node ..\karte\innen_bilder.cjs <Temp>\innen_bilder`, dann die Kontaktbögen ansehen. Achten auf:
   - schwebende Teile, halbe Mehrteiler
   - Fenster hinter Möbeln
   - Statuen
   - Bodenkontrast der Galerien
8. Spieltests mit smoke.cjs:
   - Zuerst den Server starten: `node serve.cjs ../../Projekt 8400` (im Hintergrund).
   - `node smoke.cjs http://127.0.0.1:8400/ <ordner> ./t_story.cjs`: „Laden geöffnet: true“ und „Gasthaus über die Theke: Gold … weniger, LP voll: true“.
   - Ebenso `./t_start.cjs`.
   - Je Ort `$env:TOWN='<Ort>'; node smoke.cjs http://127.0.0.1:8400/ <ordner> ./t_house.cjs`: kein „(nicht erreichbar!)“; die Angebotslisten sind gleich wie vorher.
9. `node t_klang.cjs <ordner>` (Klang-Gruppe): grün.
10. `node ..\build\build_single.js <Temp>\owr-test.html "Open-World-RPG"`, dann `node walkthrough.cjs <Temp>\owr-test.html - --test`: kompletter Durchlauf ohne „Kein lokaler Weg“ oder „Ereignis fehlt“.
11. `cd ..\karte; node compare_game.cjs`: Innenraum-Stellen 100 % gleich.
12. `node t_innen.cjs --speicher`: alle drei Fälle ok.

Befehl für den Nutzer (eine Zeile, PowerShell):

```
cd "C:\Claude\RPG Maker\RPG Maker MV\Open-World-RPG\Werkzeuge\world"; node gen_world.mjs; if ($?) { node check.mjs }; if ($?) { node check_innen.mjs }; if ($?) { node reach_game.cjs --welt }; if ($?) { node t_innen.cjs }
```

---------------------------------------------------------------------------------------------------
## 13. Abnahmekriterien

1. **Prüfungen grün:**
   - gen_world, check.mjs (inkl. Kaminschichten)
   - check_innen: 0 FEHLER, 0 Dichte-WARNUNGEN, Invarianten
   - check_innen --synth 500
   - reach_game --welt: 0 Probleme, A4 begehbar 0, tot 0 in Innenräumen
   - t_innen: 79/79, 24 Theken ok und zu Fuß, Galerien und Podeste ok, Kamerafahrt ok
2. **Spieltests ohne Abbruch:** t_story, t_start, t_house (alle 8 Orte, gleiche Angebote), walkthrough --test komplett, compare_game Innenräume 100 %, t_klang grün.
3. **Galerien und Podeste:** 5 Galerien und 2 Podeste vorhanden.
   - Jede ist nur über ihre Treppe erreichbar.
   - Die Brüstung ist lückenlos.
   - In allen 5 Galerien funktioniert das Hinunterschauen.
   - Jede Galerie und der Diwan haben eine Truhe.
4. **Ausstattung:**
   - Jeder Raum hat 1–3 Untersuchen und mindestens 1 Licht.
   - Jedes Gasthaus und Wohnhaus hat ein Feuer mit Anker.
   - In jedem Gasthaus liegt eine Katze am Feuer.
   - Die Nordwand ist zu mindestens 60 % belegt.
5. **Vielfalt:**
   - Kein Raum gleicht einem anderen.
   - Die Wohnhäuser eines Ortes sind verschieden.
   - Zelte haben Zeltwände.
   - wald und moor unterscheiden sich.
6. **Nichts Verbotenes:**
   - keine Kachel aus AVOID
   - keine halben Mehrteiler, keine Fenster hinter Oberteilen
   - Teppiche auf Ebene 0
   - keine Statuen
7. **Unverändert:**
   - Karten-IDs 31–109, Hausnamen, Angebote, bestehende Ereignis-IDs
   - tileset_fix.mjs
   - kein BGM, BGS oder Ebene 5 durch diese Arbeit
8. **Bilder:** Der Nutzer hat die Kontaktbögen und das Hinunterschauen gesehen (Haltepunkte 1–4).
9. **Spielstände:** InnenSicher und versionId mit `--speicher` geprüft, oder bewusst weggelassen und in STAND.md vermerkt.

---------------------------------------------------------------------------------------------------
## 14. Risiken und Gegenmaßnahmen

| Risiko | Gegenmaßnahme |
|---|---|
| Der Formschritt ändert das Bild aller Räume | eigener Schritt 1, Kontaktbogen, compare_game |
| Kaminschicht fehlt (klang sucht nur B139) | Feuer-Anker plus Rückfall; R12; check.mjs Z.74 bleibt Prüfstein |
| Klang-Gruppe ändert dieselben Dateien | nur ergänzen, nie zurücksetzen; die klang.mjs-Zeile abstimmen; t_klang im Prüfplan |
| Stern-Oberteile oder Möbel schaffen begehbares „Dahinter“ | R2 in tryPut; Stern-Teile nur an Wänden |
| Wirt nur über die Theke erreichbar, der Walkthrough bricht ab | R4 offenes Ende, Wirt am geschlossenen Gangende, Test „zu Fuß“ |
| reach_game akzeptierte die Zwei-Felder-Ansprache ohne Theke | Flagprüfung |
| Mehrteiler falsch gespiegelt | Spiegeln nur logisch, Gasthäuser nie |
| Fenster oder Bild verdeckt | Spaltenbuch, R6 |
| Teppich überdeckt die Tafel | Teppich Ebene 0, Tafel Ebene 1 |
| Ereignis-IDs verschoben | neue Ereignisse nur in finishRooms hinten; R14 |
| Seeds ändern sich bei anderer Reihenfolge | Seed aus Ort und Name |
| Flags erst nach fixTilesets gültig | `flags()` liest erst beim ersten Gebrauch |
| Größere Räume, feste Koordinaten in Tests | t_house aus „Ausgang“, compare_game-Stellen; t_story nutzt Ereignisorte |
| Alte Spielstände in umgebauten Räumen | versionId und InnenSicher, getestet; sonst Hinweis in STAND.md |
| versionId lädt auch die Oberwelt neu (WeltNahtlos, Schiff) | Test `--speicher` für Oberwelt und Schiff; bei Fehler ohne versionId |
| Zu voll, Wege zu eng | Türgang und Ansprechfelder reserviert, Rundweg um die Mittelgruppe, maxSq, Bilder ansehen |
| Ungeprüfte Optik (Hülle 119/127, Becken A1 10, Feuergrube A2 29, Treppe 80–82) | Haltepunkt-Bilder; Ersatz festgelegt (7.5, 6.1) |
| Brüstungstext erscheint während des Scrollens | gewollt; Rückfahrt mit Wartebefehl, danach Kamera zentrieren |

---------------------------------------------------------------------------------------------------
## 15. Später (Kür, nicht Teil der Abnahme)

- **Aufwachen auf der Galerie:** Nach dem Ausruhen im Gasthaus wird die Figur auf derselben Karte neben ein Galeriebett versetzt. Der Interpreter bleibt bei einer Versetzung auf dieselbe Karte erhalten. Danach walkthrough restIfWeak erneut prüfen.
- **WeltSitzen.js:** Sitzende Figuren auf Stuhl, Hocker und Kissen, mit eigenem Ansprechfeld zur Seite.
- **Trennwand-Nische** im Ältestenhaus Lindenfeld (`partition`), wenn das Bild überzeugt.
- **KI-Map-Guide.md:** Erkenntnisse nachtragen (Paare B54+B55 und B166+B167, B208/B216, Galeriemuster), nur auf Wunsch des Nutzers.

---------------------------------------------------------------------------------------------------
## 16. Belege (Scratchpad, Projekt unverändert)

Ordner: `C:\Users\Administrator\AppData\Local\Temp\claude\bdc49154eb610767\52417e61-7ef4-4fa3-85ae-87c306524aa0\scratchpad\innen_final\` (kann bei Aufräumen verschwinden; alles Nötige steht oben).

**Prototypen**
- `proto\build_proto.mjs` baut zwei Karten:
  - Map990: volle Galerie Holz, wie die Referenz Lindenfeld.
  - Map991: Teilgalerie Stein mit Seitenbrüstung.
- `proto\render_proto.cjs` erzeugt `proto_990.png` und `proto_991.png`: echter MV-Tilemap-Code, stumm.
- `proto\build_styles.mjs` und `proto_992.png`: Musterbogen aller A4-Wandarten.

**Breitensuche** `proto\bfs_proto.cjs` (Spielregeln, Figuren als Hindernis)

| Karte | erreichbar | davon Galerie | einziger Übergang | tote Felder | A4 begehbar |
|---|---|---|---|---|---|
| Map990 | 151 | 47 | (17,7) ↔ (17,6), die Treppenmitte | 0 | 0 |
| Map991 | 184 | 25 | (7,7) ↔ (7,6) | 0 | 0 |

**Spieltest** `proto\t_proto.cjs` (stumm, Headless, Karte nur im Speicher untergeschoben)
- Zu Fuß 26 Schritte bis an die Brüstung.
- Ein Schritt über die Brüstung bleibt stehen.
- Hinunterschauen: Kamera 0 → 4,00 → 0, Text oben (Position 0). Spielbild: `proto\spiel_bruestung.png`.
- Seitlicher Schritt in die Treppe ist gesperrt.
- Die Wirtin ist über die Theke ansprechbar und zu Fuß erreichbar.

**Bildproben**

| Datei | Inhalt |
|---|---|
| kamin_test*.png | !Flame 2/2 passt in alle Kaminöffnungen |
| fenster*.png | Fenster sind zweiteilig |
| bilder.png | B166+B167 ist ein Bild |
| flaschen.png | B54+B55 ist ein Schrank |
| teppiche.png | Teppich- und Bodenfarben |
| treppen.png | A5-Treppen |
| flame.png, other2.png, nature.png, kerzen.png, c_teile.png | Licht, Tiere, C-Teile |

**Weitere Skripte**
- `flags.cjs`: Flags aus Tilesets.json[3].
- `alpha*.mjs`: Durchsichtigkeit.
- `shadow_check.cjs`: Schattenregel, 60 von 60 auf Magic_and_SFPack-Beispielkarten.


## Betroffene Dateien
- Werkzeuge/world/interior_kit.mjs (neu)
- Werkzeuge/world/interior_parts.mjs (neu)
- Werkzeuge/world/interiors.mjs (neu geschrieben)
- Werkzeuge/world/towns.mjs
- Werkzeuge/world/town_cozy.mjs
- Werkzeuge/world/house_content.mjs
- Werkzeuge/world/town_plans3.mjs
- Werkzeuge/world/klang.mjs (nur Feuer-Anker, mit Klang-Gruppe abgestimmt)
- Werkzeuge/world/gen_world.mjs
- Werkzeuge/world/check.mjs
- Werkzeuge/world/check_innen.mjs (neu)
- Werkzeuge/world/reach_game.cjs
- Werkzeuge/world/t_innen.cjs (neu)
- Werkzeuge/world/t_house.cjs
- Werkzeuge/world/walkthrough.cjs
- Werkzeuge/karte/extract.cjs
- Werkzeuge/karte/compare_game.cjs
- Werkzeuge/karte/innen_bilder.cjs (neu)
- Projekt/js/plugins/InnenSicher.js (neu, empfohlen)
- Projekt/js/plugins.js (nur über gen_world)
- Projekt/data/Map031.json bis Map109.json (nur über gen_world)
- Projekt/data/WeltKlang.json (nur über gen_world/klang.mjs)
- Projekt/data/System.json (versionId, nur über gen_world)
- Projekt/data/MapInfos.json (nur über gen_world, Namen unverändert)
- STAND.md
- README.md
- CHANGELOG.md (anhängen)

## Zu kopierende Ressourcen
- (keine)
