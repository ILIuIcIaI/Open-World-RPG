# Endgültige Spezifikation Punkt 3: Tiefe

> **Hinweis (13.12./14.12.2026):** Diese Planung entstand mit einer älteren Vorgabe, nach der auch ExtraAssets, Freebies und andere DLC-Pakete erlaubt waren. Verbindlich ist die Nutzerregel: nur Originaldateien aus dem Standard-RTP (`NewData`) und `dlc/BaseResource`, byte-gleich und per SHA-256 geprüft, nichts selbst erstellen. Ausnahme: Die kompakte Handy-HTML darf die offiziell komprimierten Klänge aus `dlc/BaseResource_Compressed` nutzen. Ob `dlc/parallax_Resource_Pack` für Punkt 3 erlaubt ist, muss der Nutzer noch entscheiden.

# Punkt 3 „Tiefe" – Endgültige Spezifikation (Schiedsrichter, 14.12.2026)

Grundlage: Entwurf 1 „Wirkung zuerst" (Planung/v0.2/plan-ausarbeitung-tiefe-1.md), Entwurf 2 „Machbarkeit zuerst" (plan-ausarbeitung-tiefe-2.md), Fakten (plan-fakten-tiefe.md). Abgeglichen mit dem heutigen Code nach Punkt 1 (Hitboxen, erledigt) und Punkt 2 (Musik, WeltKlang, erledigt). Bei der Prüfung wurde im Projekt nichts geändert. Hilfsskripte und ein Empore-Prototyp liegen nur im Scratch-Ordner `C:\Users\Administrator\AppData\Local\Temp\claude\bdc49154eb610767\52417e61-7ef4-4fa3-85ae-87c306524aa0\scratchpad\tiefe_schied\` (kachel.cjs, bilder.mjs, profil.mjs, crop.mjs, empore.mjs, empore_gruen_1.png, empore_gruen_2.png, empore_berg_2.png). Für die Umsetzung braucht man sie nicht, diese Spezifikation reicht allein.

## 0. Kurzfassung

Warum die Karte heute flach wirkt (gemessen, siehe 3.1):
1. Innenräume und Dungeons haben keine Autotile-Formen. Alles steht auf Form 0, darum fehlen Kanten an Decken, Wänden, Teppichen und Theken.
2. Es gibt nirgends Schatten. Ebene 4 ist in allen Karten leer.
3. Höhen sind nicht echt. Rund 320 Kantenlecks: An vielen Stellen läuft man einfach von einer Klippe herunter.
4. Wasser fällt nie, Brücken schweben, Wände sind kahl, Treppen passen nicht zur Wand, Schneeseen haben Sandwasser.
5. Über der Karte liegt nichts: keine Wolken, kein Nebel, kein Licht.
6. In Orten, Häusern und Dungeons gibt es keine begehbaren Ebenen.

Lösung in drei Stufen:
- **Stufe A** (Pflicht, geringes Risiko, größte Wirkung):
  - Formen und Schatten in Innenräumen und Dungeons
  - Kantenschutz und Zugangstreppen
  - Vollständige Wände, passende Treppen, richtige Wasserarten
  - Wasserfälle
  - Brücken mit Stützen, auch Schneebrücken
  - Schlagschatten in der Welt
  - Bewuchs und Risse an Klippen
  - Höhleneingang mit eigener Höhe
  - Empore in allen 8 Gasthäusern
  - Plugin `WeltTiefe.js`: Wolkenschatten, Nebel, Höhenschleier mit Parallaxe, Waldlicht, Lichtbahnen, Dungeon-Rand
- **Stufe B** (Pflicht nach grünen A-Tests, mehr Vertikalität):
  - Felsenhall-Oberstadt
  - Klammbrücken
  - Dungeon-Vorsprünge und Abgründe mit Brücken
  - Tafelberge und Kuppen
  - Leitern
  - Podeste
  - Waldkante (nur wenn die Sichtprüfung überzeugt)
- **Stufe C** (optional): Lindenfeld-Ältestenhügel, Bergbach-Kaskaden, Aussichtspunkte, Möwenkap-Kaimauer.

Grundsätze:
- Begehbarkeit bleibt reine Kachelsache, es gibt keine Über- oder Unterführungen.
- Nur Originalbilder, byte-gleich.
- Regionen (Ebene 5) bleiben unangetastet.
- Zonen kommen von WeltKlang.
- Alles entsteht im Generator.
- Alles wird stumm geprüft.

## 1. Bewertung der Entwürfe

| Kriterium | Entwurf 1 „Wirkung zuerst" | Entwurf 2 „Machbarkeit zuerst" |
|---|---|---|
| Wirkung für den Nutzer | Sehr hoch, teils durch teure Effekte: Unterquerungen, Schluchtberge, 8 Ortslösungen. Gute Einzelideen: Klippenbewuchs, Kaskaden, Aussichtspunkte, Dungeon-Abgründe, Stützen. | Hoch. Deckt Welt, Orte und Innen ab: echte Höhen, Wasserfälle, Schatten, Formen, Empore, Ebenen. Dungeons bleiben flach (nur optional). |
| Umsetzbarkeit | Mittel. Zwei Plugins, Höhenlogik zur Laufzeit, Änderungen an wt_plan/wt_auto/reach, viele Generatorstellen. | Hoch. Ein Plugin und ein Generatormodul. Vorversuche mit Messwerten: 321 Lecks → 0, Erreichbarkeit, 43 Wasserfall-Kandidaten. |
| Risiko | Hoch. Überführungen bringen Kollisionen zwischen Ebenen; Gegner verlieren `_higherLevel` beim Teilkartenwechsel; Spielstände und alle Wegetests müssten zwei Ebenen kennen. Höhenbits in Ebene 4. Das bearbeitete Bild Schlucht.png verstößt gegen „Nur RTP". | Gering bis mittel. Regelverstöße: tiefe_bilder.mjs bearbeitet Bilder (Alpha, Tönung, Neukodierung) und erzeugt Tiefe_Abgrund.png selbst. Unnötig: Flag-Änderung an Inside-A4 119 und ein eigenes Zonenraster, das WeltKlang schon hat. |
| Testbarkeit | Gute Prüfpunkte, aber Überführungen brauchen neue Testmodelle. | Sehr gut. Alles bleibt Kachel-Begehbarkeit, alle vorhandenen Tests gelten unverändert. |
| Urteil | Ideenquelle für A/B. Die Kernmechanik (Überführung) wird gestrichen. | Grundgerüst der endgültigen Fassung. |

**Aus Entwurf 2 übernommen:**
- Leitentscheidungen E1–E3 und E6–E8
- kantenFix und zugangsTreppen
- fuelleTaeler, STAIRS_BY_WALL, Wasserarten, Hügeltreppen
- Wasserfälle (WF), Brückenstützen
- Schattenregeln, raumFertig
- Empore-Grundriss 21×17
- Felsenhall-Oberstadt, Klammbrücke, Tafelberge und Kuppen, Podest, Leitern
- Gerüst des Prüfplans

**Aus Entwurf 1 übernommen:**
- Klippenbewuchs (jetzt in Stufe A)
- Dungeon-Vorsprünge und Abgründe mit Brücken (jetzt Pflicht in Stufe B, weil der Nutzer ausdrücklich vertikale Karten mit Brücken will)
- Schneebrücken
- Prüfpunkte für Wandlecks, Wandspalten, Wasserfälle und Formen
- Kurze markierte Aufruf-Haken statt großer Eingriffe
- Optional: Bergbach-Kaskaden und Aussichtspunkte

**Gestrichen:**
- Jede Über- oder Unterführung (Höhenlogik von WeltTiefe, OverpassTile-Nachbau)
- Schluchtberge mit Weg darunter, Felsenhall-Bogenbrücke
- 8 Ortslösungen: Pflicht ist nur Felsenhall, Lindenfeld ist optional
- Höhenbits in Ebene 4
- Alle Bildbearbeitungen und selbst erzeugten Bilder (Schlucht.png, tiefe_bilder.mjs, Tiefe_Abgrund.png)
- Flag-Änderung an Inside-A4 119, eigenes Zonenraster
- Steilküsten, DLC-Plugins, Baumwipfelpfad mit ForestSummer

**Neu in dieser Fassung:**
- Empore nach dem RTP-Beispielprojekt, ohne jede Flag-Änderung. Prototyp gerendert und Erreichbarkeit geprüft.
- Kopier- und Prüfwerkzeug für Bilder nach dem Muster von klang_dateien.cjs.
- „Feldrettung" für alte Spielstände.
- Ausnahmeregeln für den statischen Kantentest.
- `reach_game.cjs --welt` bekommt einen Exit-Code.
- Klammbrücken-Wasser zählt als Fluss, damit WeltKlang dort rauscht.

## 2. Leitentscheidungen (verbindlich)

- **L1 Keine Über- oder Unterführungen in v0.2.** Brücken führen nur über nicht begehbare Tiefe: Wasser, Schlucht, Abgrund. Darum bleiben `reach.mjs`, `reach_game.cjs`, `wt_plan.cjs`, `wt_auto.js`, `content.afterShape` und die interaktive Karte gültig.
- **L2 Flags.** Begehbarkeit entsteht nur aus vorhandenen Kachel-Flags. Einzige Flag-Änderung ist B3: Für Dungeon-A4 116–119 werden die RTP-Kantenflags wiederhergestellt. Diese Arten nutzt heute keine Karte. Inside bleibt unverändert, auch die Empore braucht keine Flag-Änderung.
- **L3 Nur Originalbilder, byte-gleich.**
  - Kopiert wird aus dem DLC Parallax Resource Pack bzw. RTP und per SHA-256 geprüft.
  - Angepasst wird nur zur Laufzeit über MV-/PIXI-Parameter: opacity, blendMode, tint (nur WebGL), scale, Ursprung.
  - Kein Spiegeln, Tönen, Neukodieren und kein Erzeugen.
- **L4 Ebene 5 (Regionen) bleibt unangetastet.** Sie gilt weiter als Biom+1 bzw. 0 auf Straßen und in Orten (worldgen.mjs Z. 423). Gelesen wird sie von:
  - WeltKampfhintergrund.js Z. 30
  - content.mjs (Gegnerverteilung, REGKEY um Z. 232)
  - gen_world.mjs Z. 11–15
  - WeltKlang.js `wasserScan` Z. 301–336: Regionen 1/2 Küste, 13 Fluss, 12 gilt als Wasser
- **L5 Zonen für die Ebenen über `WeltKlang.zoneBei(wx, wy)`** (WeltKlang.js Z. 717). Schlüssel: neutral, meer, wiese, wald, steppe, wueste, schnee, taiga, sumpf, berg, schatten, `ort:<Name>`. Kein eigenes Raster. Fehlt WeltKlang, gibt es nur Wolkenschatten.
- **L6 Ebene 4 nur für Schatten.** Nur Bits 0–3 nach der Editor-Regel.
- **L7 Generator.** Alles entsteht im Generator, Karten werden nie von Hand bearbeitet. Neue Logik kommt ins neue Modul `Werkzeuge/world/tiefe.mjs`. In worldgen.mjs, gen_world.mjs, towns.mjs und content.mjs gibt es nur kurze Haken, markiert mit `// --- Tiefe (Punkt 3) ---`. Alles ist deterministisch über rng(seed).
- **L8 Tests nur stumm im Headless-Chrome.** `--mute-audio` (renderer.cjs) und `AudioManager.masterVolume = 0`. Eigene Ports 8497/8498, CDP 9397/9398. Kein Game.exe/NW.js, kein sichtbares Fenster, keine Desktop-Screenshots. Nicht anfassen: `../Das Haus am Moor`, `Entwürfe/Kampfsystem/`, kein Action-Kampfsystem.
- **L9 Keine DLC-Plugins.** Foreground.js, ParallaxLayerMap.js und OverpassTile.js werden nicht verwendet. Keine Karten-Parallax auf den Welt-Teilkarten.
- **L10 Abnahme ohne Rückfragen.** Der Nutzer will nicht nach jedem Punkt gefragt werden. Abgenommen wird über automatische Tests und eine eigene Sichtprüfung der erzeugten Bilder. Am Ende jeder Stufe gehen Vorher/Nachher-Bilder per SendUserFile an den Nutzer, ohne auf eine Freigabe zu warten.

## 3. Stichproben (14.12.2026)

### 3.1 Gemessen
- **Autotile-Formen in Innenräumen und Dungeons:**

  | Karte | Autotiles | davon geformt |
  |---|---|---|
  | Map031 (Gasthaus, 19×13) | 279 | 0 |
  | Map037 | 145 | 0 |
  | Map300 | 1887 | 0 |
  | Map305 | 2935 | 0 |

  Zum Vergleich: Welt-Teilkarte Map013 hat 13.642 von 59.803 geformt, weil die Welt durch shapeAll läuft.
- **Schatten:** Ebene 4 hat in Map013, 031, 037, 300 und 305 keinen einzigen Eintrag. Keine Karte hat eine Parallaxe.
- **Formen ändern die Begehbarkeit nicht.** Die Flags sind in allen 48 Formen gleich:
  - Inside-A2 21/29 (Raised Stone) und 43 (Rug F): überall 0x0
  - A2 23 (Table A): überall 0xf
  - Inside-A4 99: überall 0xf
  - Outside-A2 36: überall 0x0
  - Outside-A4 112/116 tragen das RTP-Kantenmuster (Werte 0/2/4/6/8/a/c/e/f)
- **worldgen.mjs ist seit 23.11. unverändert.** Alle Zeilenangaben der Fakten zu dieser Datei stimmen. Geprüft: Z. 11–13, 50–60, 62–75, 93–105, 107–119, 121–135, 136–152 (Bedingung Z. 147), 154–235 (Brücken Z. 223–226), 238, 240–258 (Z. 255), 273–296 (Z. 277, Überlagerungen 284–294), 304–330, 358–367, 423, 426–430, 431.
- **Engine-Zeilen geprüft:**
  - rpg_core.js: `_drawShadow` 5173 (`& 0x0f`), ShaderTilemap 5885
  - rpg_objects.js: checkPassage 5911, isPassable 5952
  - rpg_sprites.js: createToneChanger 2160, createLowerLayer 2264, createWeather 2361 (Wetter hängt am Spriteset, nicht an `_baseSprite`), updateParallax 2384
- **Projekt/img/parallaxes** enthält 15 RTP-Bilder. DarkSpace1.png ist byte-gleich mit NewData (SHA-256 e8d8c29059f56017…). img/pictures enthält nur Weltkarte.png und Markierung.png.
- **Empore-Prototyp** (Scratch, echte Projekt-Flags, gerendert):
  - Die Empore hat 31 erreichbare Felder und ist nur über die Treppenmitte erreichbar.
  - Geländer und Pfosten sperren.
  - Alle Nachbarn des Wirts sind erreichbar.
  - Holz- und Steinvariante wirken wie ein echtes Obergeschoss.
  - Die Variante mit nur einer Frontreihe (A5 56 wie im RTP-Muster) wirkt wie ein Podest → verworfen.

### 3.2 Korrekturen an Fakten und Entwürfen
1. **Regionen:** Die Musikgruppe hat keine Orts-Regionen eingeführt. WeltKlang **liest** aber Ebene 5 (wasserScan, Regionen 1/2/12/13). Ebene 5 zu ändern würde Wasserklang, Kampfhintergründe und Gegnerverteilung brechen.
2. **gen_world.mjs** (von der Musikgruppe geändert):

   | Stelle | Zeile heute | laut Fakten |
   |---|---|---|
   | buildWorld | Z. 18 | |
   | towns/content.apply | Z. 24–29 | |
   | shapeAll | Z. 31 | Z. 28 |
   | afterShape | Z. 32 | |
   | baueKlang | Z. 34 | |
   | emptyMap mit Notiz | Z. 43 | Z. 37 |
   | Zusatzkarten schreiben | Z. 63 | |
   | WeltKlang in plugins.js einfügen (idempotent) | Z. 84–90 | |
   | Weltkarte.png | Z. 97–114 | |

3. **towns.mjs:**
   - ground() Z. 40 prüft WALLK nicht.
   - house() Z. 81, buildInterior Z. 97, emptyMap für Innenräume Z. 98 (ohne Notiz).
   - `this.maps[id]` Z. 104, klangHaeuser Z. 108 mit {mapId, ort, typ, key, name, tuer}.
   - landOk Z. 136 (nicht 133), Steg ≈ Z. 187–195, quelle() Z. 196.
4. **content.mjs:**
   - stampEntrance Z. 54–62 (stimmt), genCave-Aufruf Z. 72 (nicht 70), emptyMap Dungeon Z. 73.
   - `maps[id]` Z. 130, afterShape Z. 143. Start der Erreichbarkeit ist `ctx.start || ctx.towns[0]`.
5. **interiors.mjs:**
   - SIZES Z. 21 (inn 19×13), Gasthaus Z. 67–78 (keeper {3,5}, guest1 {11,10}, guest2 {13,6}).
   - B 106 heißt „Stool C" (X), nicht Nachttisch.
   - guest1 und guest2 setzen `roomNpc` (town_plans.mjs Z. 75–76, town_plans2.mjs Z. 53, town_plans3.mjs Z. 45).
6. **reach_game.cjs:** Der Kopfkommentar nennt eine Wand-Quote, der Code zählt sie aber nicht. Im `--welt`-Teil wird Unerreichbares nur ausgegeben und setzt keinen Exit-Code (Z. 106–137).
7. **Temp-Dateien:** Was Fakten und Entwürfe im Temp-Ordner nennen (leaks2.mjs, spec_wirkung/*.png, tiefe_machbar/*, innen_spec/proto, view/), gibt es seit dem Umzug nicht mehr. Die Messwerte der Entwürfe gelten als Erwartung und werden neu gemessen.
8. **Inside-C 224–231** heißen in der RTP-Namensliste alle „Railings (Wood)". Im Kachelbild (Inside_C.png, Reihe 12 rechts) sind aber 224–227 Holz und 228–231 Stein. Bestätigt durch Prototyp-Rendering.
9. **Entwurf 2** nennt A2 17 „Straße". Outside-A2 17 ist „Dirt (Meadow)", die Straße ist A2 18 „Road (Meadow)".

### 3.3 Kachel-IDs (verbindlich, geprüft gegen RTP-Namenslisten img/tilesets/*.txt und Projekt-Tilesets.json)

**Outside (Kachelsatz 2)**

| Gruppe | Kacheln | Flags |
|---|---|---|
| Wasser A1 | 0 Water A (Meadow), 4 Water B (Snow), 8 Water C (Dirt), 10 Water D (Sand) | alle 0x80f |
| Wasserfälle A1 | 5 A (Stone Wall), 7 B (Dirt Wall), 9 C (Cliff), 11 D (Boulder), 13 E (Stone Wall) | 0xe0f (X, Boot X, Schiff X) |
| A4-Oberseiten | 112 Ledge A (Meadow), 113 B (Dirt), 114 C (Desert), 115 D (Snow), 116 E (Paved), 117 Forest A, 118 Forest B (Snow), 119 Demon Castle | Kantenmuster |
| A4-Wände | 120 Cliff A (Meadow), 121 Cliff B (Dirt), 122 Cliff C (Desert), 123 Cliff D (Snow), 124 Wall (Paved), 125 Forest A, 126 Forest B (Snow), 127 Demon Castle | alle X |
| A5-Treppen | 24–27 Meadow, 28–31 Dirt, 40–43 Desert, 44–47 Snow, 56–59 Paved, 60–63 Ruins | L sperrt links, M frei, R sperrt rechts, „einzeln" sperrt beide Seiten |
| A5-Brücken | 2/3/4 (senkrecht L/M/R), 5/6/13 (waagerecht oben/Mitte/unten) | |
| A5-Schneebrücken | 10/11/12 (senkrecht), 7/14/15 (waagerecht) | gleiche Flags wie oben |
| B-Stützen Holz | 24 Mitte A, 25 links, 26 Mitte B, 27 rechts | alle X |
| B-Stützen Stein | 28 Mitte A, 29 links, 30 Mitte B, 31 rechts | alle X |
| B-Bewuchs | Ranken 192/193/194 (obere Reihe) über 200/201/202 (untere Reihe); Farn 195; Moos 203; Risse 196–199 über 204–207 | alle X |
| B-Leitern | 228 Metall, 229 Strick, 231 Ranken; Unterstücke 236/237/239; Kopfstücke 244 Metall, 245 Strick | Leitern: Leiter-Flag, sperren links/rechts; Kopfstücke frei |
| Laterne | B 211 Kopf (Stern) und B 227 Fuß (X) | |

**Inside (Kachelsatz 3)**

| Gruppe | Kacheln | Flags |
|---|---|---|
| Böden A2 | Stilboden st.floor | |
| Theke | A2 23 Table A | X, Theke |
| Podest | A2 21/29/37/45 Raised Stone A–D | frei |
| A5-Treppen | 64/65/66 Holz L/M/R (67 einzeln), 68/69/70 Stein (71), 80/81/82 Teppich (83) | |
| Geländer C | Holz 224 links, 225 Mitte, 226 rechts, 227 einzeln; Stein 228/229/230/231 | alle X |
| Treppenwangen C | Holz („Banister A"): 232/233 Geländerreihe, 240/241 Frontreihen, 248/249 Fuß. Stein („Banister B"): 234/235, 242/243, 250/251 | alle X |
| Möbel | Bett B 84/92; Hocker B 104 (frei); B 106 (X); Tisch B 96 (Theke); Fenster B 32/40; Regale B 53/61 und 54/62; Kamin B 131/139 | |
| Kanten A5 | 56–63 „Ledge Q (Wood)" … „Ledge X (Dirt)" | X (nur Prototyp-Vergleich, nicht verwendet) |

**Dungeon (Kachelsatz 4)**
- A4-Vorsprünge 116 Ledge A (Dirt Cave), 117 B (Rock Cave), 118 C (Lava Cave), 119 D (Ice Cave), Wände dazu 124–127.
  - Heute im Projekt voll gesperrt (0xe0f) und unbenutzt; die Themen nutzen die Oberseiten 81/82/83/84/87/99/103.
  - Die RTP-Flags tragen das Kantenmuster (16× 0, 2 2 2 2 8 8 8 8 4 4 4 4 0 0 0 0, 6 8 a a c c 4 4 2 2 e a 6 c e f).
- A5-Treppen 24–27 Dirt Cave, 28–31 Rock Cave, 40–43 Lava Cave, 44–47 Ice Cave. A5 8 Transparent (X).
- B 34 Wood Bridge (senkrecht) und 35 (waagerecht) sind frei; Stützen B 40 Mitte A, 41 links, 42 Mitte B, 43 rechts (X).
- Parallaxe DarkSpace1/DarkSpace2: RTP, liegen schon byte-gleich im Projekt.

### 3.4 Bilder (DLC `parallax_Resource_Pack/material/parallaxes`)

| Bild | Größe | Alpha und Farbe | Nahtlos | Einsatz |
|---|---|---|---|---|
| ShadowClouds.png | 1626×816 | 0–76, schwarz | X und Y | Wolkenschatten |
| Smog.png | 816×816 | 97–182, weiß | X und Y | Nebel, Dunst, Höhenschleier |
| SunLight_T.png | 816×816 | 0–152, weiß, oben hell, nach unten auslaufend | nur X | Waldlicht |
| SunLightThin_LT.png | 816×816 | 0–125, schmale Strahlen von links oben | Einzelbild | Lichtbahnen im Gasthaus |
| SunLightWide_LT.png | 816×816 | 0–126, breiter Lichtfächer von links oben | Einzelbild | Lichtbahnen in der Kapelle |
| IrisOut.png | 816×624 | 0–255, schwarz mit weichem Loch in der Mitte (Alpha 0 bis r≈100 px, 255 ab r≈200 px) | – | Dungeon-Rand |

- Die vollständigen SHA-256-Werte stehen in assetsToCopy und später in data/WeltTiefe.json.
- **Lizenz:** Laut sample_project/README stammen die Bilder von BIT/O, als DLC zu RPG Maker MV (KADOKAWA). Eine eigene Lizenzdatei für die Bilder gibt es nicht. Genutzt werden sie nur in diesem mit RPG Maker MV erstellten Spiel; Nennung in README.md und im Plugin-Kopf.

## 4. Stufe A (Pflicht)

### A1 Formen und Schatten in Innenräumen und Dungeons
- **Neue Funktion `raumFertig(data, W, H)` in tiefe.mjs** (Codevorlage: Entwurf 2, Abschnitt A5):
  - Ebenen 0–1 formen wie World.shapeAll. Gleiche Art verbindet, Zellen außerhalb der Karte gelten als gleich. Dafür `tiles.computeShape(tiles.tableType(k), same)`.
  - Danach Schatten: Eine Zelle, deren Ebene 0 weder A3 noch A4 (IDs 4352–8191) noch 0 ist und links neben sich A3/A4 hat, bekommt Ebene 4 = 5 (wenn links oben ebenfalls A3/A4) bzw. 4.
- **Aufruf:** einmal in gen_world.mjs nach afterShape (Z. 32), für alle Einträge in `maps` mit `tilesetId` 3 oder 4, also nach allen Änderungen an Innenräumen und Dungeons und vor baueKlang.
- **Abnahme:**
  - tiefe_pruefung: Jedes Autotile der Ebenen 0–1 entspricht der Neuberechnung (0 Abweichungen).
  - Jeder Innenraum hat mindestens 1 Schattenfeld; Schattenbits nie auf A3/A4.
  - reach_game unverändert grün.

### A2 Kantenschutz und Zugangstreppen
- **buildWorld** gibt zusätzlich `roadDir, BRLV, WTOP, WF, TERR` zurück (Z. 431):
  - BRLV: Bei jedem Brückenfeld (Z. 223–226) die Stufe des letzten Landfelds; Flussbrücken haben 0.
  - WTOP: Stufe der Oberkante, gesetzt in der Wandschleife Z. 133.
- **`laufhoehe(ctx)`:** LW = L, auf Brückenfeldern BRLV. Wird nach towns/content.apply neu berechnet, weil A8 die Höhen ändert.
- **`kantenFix(ctx, F)`** (Codevorlage Entwurf 2 A1):
  - Geprüft wird jede Weltzelle mit A4-Oberseite auf Ebene 0, in jeder Richtung W/O/N, die die A4-Form sperrt.
  - Ist das Nachbarfeld anders hoch (LW) und von dieser Seite betretbar, wird auf der Zelle die oberste begehbare Nicht-Stern-Kachel der Ebenen 1–3 entfernt. Das wiederholt sich, bis die Richtung sperrt.
  - Süden nie, denn dort sperrt die Wand.
  - Log je Kachelart. Option `{ nurZaehlen: true }` zählt nur und entfernt nichts.
  - Erwartung (Vorversuch 24.11.): 321 Lecks → 0. Entfernt werden vor allem A2 36 (204×), B 88/89/96–99/107 (37×), A2 17 (12×), A2 44 (2×).
- **`zugangsTreppen(ctx, F, { min: 150, max: 60 })`** (Ablauf wie Entwurf 2 A1, Punkte 1–5):
  1. Erreichbarkeit mit makePass und bfsReach aus reach.mjs ab `ctx.start || ctx.towns[0]`.
  2. Begehbare, aber unerreichbare Komponenten bilden.
  3. Für jede Komponente mit mindestens 150 Feldern einen Treppenplatz suchen. Bedingungen:
     - eine Spalte aus 2/4/6 eingebetteten Wandzellen, links und rechts ebenfalls WALLK;
     - kein Wasser, kein Wasserfall, kein TOWN;
     - oben und unten begehbar, eine Seite erreichbar;
     - unter mehreren Kandidaten den mit der kürzesten Entfernung zur nächsten Straße, bei Gleichstand den westlichsten.
  4. Malen: Einzeltreppe `A5(STAIRS_BY_WALL[WALLK][2] + 1)`, Ebenen 1–3 leeren, ROAD = 3, WALLK bleibt.
  5. Komponente als erreichbar markieren und wiederholen. Höchstens 60 Treppen; Komponenten ab 5000 Feldern dürfen 2 bekommen.
  - Danach shapeAll und kantenFix erneut.
  - Log: `Zugangstreppen: N, angeschlossen M Felder, weiter unerreichbar (>=150): K` mit Liste.
  - Erwartung: rund 27 Treppen. Erreichbare Felder heute 348.685, mit Fix und Treppen etwa 360.000.
- **content.afterShape:** Ereignisse „Gräber" ohne erreichbares Feld im Abstand ≤ 2 entfernen und loggen. Soll: 0.
- **Am Ende von gen_world:** `kantenFix(..., { nurZaehlen: true })` muss 0 ergeben. Sonst `FEHLER Tiefe: Kantenlecks` und `process.exitCode = 1`.
- **Abnahme:**
  - Kantenlecks 0 (statisch, 25 Teilkarten).
  - `reach_game --welt` zeigt als unerreichbar nur Ereignisse der Insel.
  - `walkthrough --test` grün.

### A3 Vollständige Wände, passende Treppen, Wasserarten, Hügeltreppen
- **`fuelleTaeler`** in buildWorld direkt nach „Orte einebnen" (Z. 105), vor topKind und Wänden (Regel aus Entwurf 2 A2):
  - Für k = 3..1: Läufe tieferer Zellen in einer Spalte zwischen L≥k oben und L≥k unten, Lücke < 2·(k − min L)+1, ohne Wasser und TOWN → auf k anheben.
  - Bis zu 3 Durchgänge, Log mit Zahl der Zellen (Erwartung um 127).
- **Treppenart = Wandart:**
  - `STAIRS_BY_WALL = {120:[24,25,26], 121:[28,29,30], 122:[40,41,42], 123:[44,45,46], 124:[56,57,58], 127:[60,61,62]}`, die Einzeltreppe ist `[2]+1`.
  - Ersetzt die Treppenwahl Z. 316–322; `topKindAbove` (Z. 330) entfällt.
  - Ergänzen: `TOP.paved = 116`, `WALL_OF[116] = 124` (für B1).
- **Hügeltreppen (Z. 147):** zusätzlich `!isWater(BIO[i+MW]) && !isWater(BIO[i+2*MW])`.
- **Wasserarten (Z. 255):** `const k = snow > grass && snow > sand ? 4 : sand > grass ? 10 : 0;`
  - Heute ist das vertauscht: Schnee bekommt A1 10 (Sandwasser), Sand bekommt A1 8 (Erdwasser).
  - Flags und Schiffbarkeit sind gleich (0x80f).
- **Abnahme:**
  - 0 Wandspalten mit ungerader Länge (Ausnahmen in 10.2).
  - Im Schattenland Ruinentreppen.
  - Schneeseen A1 4, Oasen A1 10.

### A4 Wasserfälle
- **`markiereWasserfaelle`** nach der Wandschleife (Z. 135):
  - Sucht je Zeile Läufe aus Zellen mit `WALLK && BIO ∈ {RIVER, LAKE}`, höchstens 8 breit.
  - In mindestens der Hälfte der Spalten muss unter dem Lauf Wasser ohne WALLK liegen.
  - Dann bekommen alle Wand-im-Wasser-Zellen des Laufs über alle Reihen `WF = WATERFALL_OF[WALLK]`.
  - `WATERFALL_OF = {120: 9, 121: 7, 122: 11, 123: 5, 124: 13, 127: 13}`.
  - Meer-Zellen bleiben Klippe.
- **Malen (Z. 277):** `if (WALLK[i]) g0 = A(WF[i] || WALLK[i]);`
  - WALLK bleibt gesetzt.
  - Wasserfälle sind X, Boot X und Schiff X, also genauso gesperrt wie die Wand.
  - groupKey (Z. 426–430) trennt Wasserfälle schon.
- **Region bleibt Biom+1.** Flusswasserfälle liegen damit in Region 13 und rauschen über WeltKlang.
- **Abnahme:**
  - Mindestens 30 Läufe (Vorversuch: 43 Kandidaten).
  - Unter jeder Fallspalte liegt Wasser (A1, kein Fall).

### A5 Brücken mit Stützen, Schneebrücken
- **`brueckenStuetzen(ctx)`** in buildWorld nach dem Straßenmalen (Z. 329):
  - Für jede waagerechte Brücke (roadDir 2) in der Zeile unter dem Deck, nur auf Wasserzellen ohne ROAD, auf Ebene 2.
  - Erste Zelle „links", letzte „rechts", dazwischen `k % 3 === 0 ? Mitte A : Mitte B`; bei n = 1 Mitte A.
  - Holz: 25 / 26 / 24 / 27. Stein (Gebirge, Hügel über L1, Schnee, Nadelwald, Wüste, Schattenland): 29 / 30 / 28 / 31.
- **Schneebrücken (Z. 223–226):** Liegt ein Ende in SNOW oder TAIGA, werden A5 10/11/12 statt 2/3/4 und 7/14/15 statt 5/6/13 verwendet.
- **Abnahme:**
  - Unter jedem Deckfeld über Wasser liegt eine Stütze.
  - Die Schiffsroute (walkthrough, Seeschwalbe) ist unverändert.

### A6 Schlagschatten in der Welt
- **`schattenWelt(ctx)`** nach afterShape, vor sliceWorld (siehe 8).
- **Höhe H je Zelle:**
  - A3 (Haus) auf Ebene 0 → LW+2
  - WALLK → WTOP
  - sonst LW
- **Ziel** ist jede Zelle, deren Ebene 0 weder A3 noch A4-Wand noch Wasserfall noch 0 ist. Gilt `H[i−1] > H[i]`, dann `L4[i] |= (H[i−1−MW] > H[i]) ? 5 : 4`.
- **Zusätzlich:**
  - Senkrechte Brücken: Ist das rechte Nachbarfeld Wasser, `|= 5`.
  - Stützenreihe waagerechter Brücken: `|= 3`.
  - Wasser unter Stegen (A2 43 auf Ebene 1 über A1): `|= 3`.
- **Abnahme:**
  - Jede Teilkarte mit Land hat Schatten.
  - Keine Schattenbits auf A3/A4-Wand oder Wasserfall, alle Werte ≤ 15.
  - Sichtprüfung: Häuser in allen 8 Orten werfen Schatten.

### A7 Klippenbewuchs und Risse
- **`klippenDeko(ctx)`** in buildWorld nach dem Blätterdach (Z. 367).
- **Kandidaten:** Wandzellen (WALLK 120–124, 127), nicht Treppe (ROAD 3), nicht Wasserfall, keine Leiter, nicht TOWN, Ebene 2 leer.
- **Setzen** spaltenweise für eine ganze Wandstufe auf Ebene 2:
  - Ranken 192/193/194 oben mit 200/201/202 unten;
  - Risse 196–199 oben mit 204–207 unten;
  - Farn 195 nur in der oberen Reihe, Moos 203 nur in der unteren.
- **Je Biom:**
  - Ranken, Farn und Moos bei MEADOW, FOREST, HILLS, SWAMP, TAIGA;
  - Risse bei MOUNTAIN, DESERT, STEPPE, SNOW, CURSED.
- **Verteilung:** eigenes Rauschen (fbm, eigener Seed), Gruppen von 1–3 Spalten. Ziel 6–8 % der Wandspalten, mit Log.
- **Begehbarkeit unverändert:** X liegt auf X.
- **Abnahme:** Wandlecks 0; Sichtprüfung an 3 Stellen.

### A8 Höhleneingang im Höhenmodell
- **content.mjs stampEntrance (Z. 54–62)** schreibt den Felsen ins Höhenmodell:
  - Oberseite (3 Reihen) `L = L(Boden)+1`;
  - Wand (2 Reihen) `WALLK = wall`, `WTOP = L(Boden)+1`;
  - L der Wandzellen bleibt die Bodenhöhe.
- **Wirkung:** Auf Plateaus (Mine, Eisgrotte, Schattenturm) hat der Felsen eigene Kanten und Schatten und verschmilzt nicht mehr mit dem Plateau.
- **Abnahme:** Sichtprüfung der 7 Eingänge; Eingangsereignisse erreichbar (reach --welt).

### A9 Empore in allen 8 Gasthäusern (RTP-Muster, ohne Flag-Änderung)
- **interiors.mjs:**
  - `SIZES.inn = [21, 17]`, Tür x = 10, entry {10,15}, exit {10,16}.
  - Neue exportierte Funktion `empore(set, st, { yR: 5, front: [6, 7], treppeX: 16, stein })`. Rückgabe `res.galerie = { laufY: 4, gelaenderY: 5, treppe: { x: 17, von: 5, bis: 8 }, front: [6, 7] }`. Punkt 4 baut darauf auf.
- **Grundriss** (y = Reihe; Ebene 0 sofern nicht anders angegeben):

  | Reihe | Inhalt |
  |---|---|
  | y 0 | Decke st.top |
  | y 1–2 | Nordwand st.face. Fenster B 32/40 bei x = 11 und 15. Bett-Oberteile B 84 (Ebene 2, y 2) bei x = 2, 4, 6, 8 |
  | y 3 | Emporenboden st.floor. Bett-Unterteile B 92 bei x = 2, 4, 6, 8; B 106 bei x = 3, 5, 7 |
  | y 4 | Laufweg, immer frei |
  | y 5 | Geländerreihe: Boden st.floor. Auf Ebene 3: x = 1 → 224, x = 2..14 → 225, x = 15 → 226, x = 19 → 227. Treppenöffnung x = 16..18: Wangen 232 (x = 16) und 233 (x = 18); x = 17 bleibt frei |
  | y 6–7 | Emporenfront st.face (A4-Wand, X, wird geformt), außer x = 16..18: Treppe A5 64/65/66 und Wangen auf Ebene 3: 240 (x = 16), 241 (x = 18) |
  | y 7 | Auf der Front (Ebene 2): Regal-Oberteile B 53 (x = 1), B 54 (x = 2), B 53 (x = 4), Kamin B 131 (x = 9) |
  | y 8 | Treppenfuß A5 64/65/66 bei x = 16..18 mit Wangen 248/249 (Ebene 3). Regal-Unterteile B 61/62/61, Kamin B 139 |
  | y 8–15 | Gaststube st.floor. Theke A2 23 auf Ebene 1 bei y = 11, x = 1..5. Wirt keeper {3,10}. Felder (5..6, 8..10) frei lassen (Zugang hinter die Theke über x = 6). Tische B 96 mit Hockern B 104 links und rechts bei (8,13), (12,13), (15,11). Teppich st.rug auf Ebene 1 über x 8..16, y 12..14, vollständig, auch unter den Tischen |
  | y 16 | Decke mit Tür x = 10 |

  corners() bleibt wie heute bei (1,3), (19,3), (1,15), (19,15), nie auf y = 4 und nie auf Treppenfeldern.
- **Stein statt Holz** (Geländer 228–231, Wangen 234/235 – 242/243 – 250/251, Treppe A5 68/69/70) für die Stile berg (Felsenhall, „Zum Amboss") und sand (Oase Sahir), sonst Holz. Nach der Sichtprüfung darf nur innerhalb dieser zwei Kachelfamilien gewechselt werden.
- **Spots:** keeper {3,10}, guest1 {13,10}, guest2 {12,3} (auf der Empore, neben dem Laufweg). Freie Emporenfelder für Punkt 4: y = 3, x = 9..18 außer guest2.
- **Der Kamin (B 139) bleibt erhalten**, damit klang.mjs die Kaminschicht findet (check.mjs, Klang Punkt 4).
- **Lichtbahnen:** WeltTiefe.json `innen[mapId]` bekommt 2× SunLightThin_LT mit Anker (11,1) und (15,1), ADD, Deckkraft 70.
- **compare_game.cjs:** Den Punkt 'gasthaus-linde' (31, 9, 6) auf (31, 10, 12) setzen.
- **Abnahme:**
  - tiefe_pruefung, Empore-Teil (10.2).
  - reach_game: alle Ereignisse erreichbar.
  - `walkthrough --test`: 8× inn() über talkLocal, also Nachbarfeld des Wirts.
  - t_tiefe, Empore-Teil.
  - Renderings aller 8 Gasthäuser selbst ansehen.

### A10 Ebenen über der Karte (Plugin WeltTiefe.js)
- **Bilder:** byte-gleiche Kopie nach `Projekt/img/parallaxes/` mit neuem Werkzeug `Werkzeuge/build/bild_dateien.cjs` (Muster wie klang_dateien.cjs):
  - `--kopieren` kopiert mit COPYFILE_EXCL und überschreibt nie.
  - `--pruefen` vergleicht SHA-256 mit data/WeltTiefe.json und, falls Laufwerk E: da ist, mit dem DLC-Original. Exit 1 bei Abweichung; fehlt E:, nur eine Warnung.
- **assets.js** (nach Z. 45): `if (exists('data/WeltTiefe.json')) for (const n of Object.keys(json('data/WeltTiefe.json').bilder || {})) addImg('parallaxes', n);`
- **build_single.js:** Bilder aus WeltTiefe.json.bilder werden **verlustfrei** gewandelt (`-lossless 1`). Sonst würde die Regel Z. 37 sie als „parallaxes" verlustbehaftet packen und das Alpha verfälschen. build_windows.js übernimmt sie automatisch über collect().
- **Aufbau des Plugins:** siehe Abschnitt 7.

## 5. Stufe B (Pflicht nach grünen A-Tests)

### B1 Felsenhall-Oberstadt (Terrasse im Ort)
- **worldgen.mjs:**
  - `TERRASSEN = { Felsenhall: { y: -13, treppeX: 0, treppeB: 3 } }`.
  - In „Orte einebnen" (Z. 93–105) bekommen Ortszellen mit lokalem dy < T.y `L = lv+1` und `TERR = 1`.
  - topKind: `TERR → TOP.paved`, also Oberseite 116, Wand 124 und Treppe A5 56/57/58.
  - Nach der Wandschleife die Treppe setzen: x = treppeX−1..+1, Reihen T.y und T.y+1 → ROAD = 3.
- **town_cozy.mjs:**
  - `free(x, y, lv = P.t.level)` mit Stufenparameter.
  - `route()` erlaubt nur Schritte auf gleiche Stufe.
  - Treppenzellen (ROAD 3) nie übermalen.
  - Neuer Schlüssel `spec.oben`: Platz nur auf Stufe lv+1, eigener Wegebaum ab Treppenkopf.
  - Scheitert die Platzsuche: normale Platzierung und WARNUNG.
- **towns.mjs:**
  - ground() (Z. 40) überspringt WALLK und ROAD = 3. Das gilt schon ab Stufe A und schadet dort nicht.
  - linkToLanes und connectRoads bekommen dieselbe Stufenprüfung.
- **town_plans3.mjs (Felsenhall):**
  - Key elder (Halle des Steinrats) bekommt `oben: true`.
  - Auf der Terrasse 2 Laternen (B 211 + 227) und eine Wache am Treppenkopf.
  - Die vorhandene Zeile „Folge den Treppen in den Felsen." passt dazu.
- **Abnahme:**
  - Die Halle steht oben und ist nur über die Treppe erreichbar (BFS mit gesperrter Treppe → unerreichbar).
  - Kantentest und reach grün; Rendering.

### B2 Klammbrücken (höchstens 2)
- **`klammBruecken(ctx, { max: 2 })`** in buildWorld nach den Straßen (Z. 235), vor Z. 238 und den Wasserarten (Regeln wie Entwurf 2 B2).
- **Kandidaten:**
  - Gerade Nord-Süd-Läufe mit mindestens 20 Feldern auf Stufe a ≥ 1.
  - Kein TOWN im Umkreis r+12, mindestens 15 Felder Abstand zu Kerngrenzen.
  - Bekannt: (375,229) mit 51 Feldern, (294,178) mit 37, (258,262) mit 25.
- **Schlucht schnitzen:**
  - 2a Wandreihen, darunter 4 Reihen Wasser.
  - **BIO = RIVER statt LAKE**, damit WeltKlang die Region 13 als Flussrauschen hört.
  - Straßenspalten werden ROAD = 2 mit BRLV = a; das Deck (A5 2/3/4) liegt auf Ebene 2 über Wand und Wasser.
  - Optional 2 Wasserfall-Spalten am Westende.
- **Abnahme:**
  - Beide Brückenköpfe erreichbar, seitliches Herunterlaufen gesperrt.
  - walkthrough grün; Testpunkt für t_tiefe.

### B3 Dungeon-Höhen: Vorsprünge und Abgründe mit Brücken
- **tileset_fix.mjs:** nach der Sperrschleife (Z. 20–24), nur für Kachelsatz 4: Arten 116–119 (IDs 2048+116·48 bis 2048+120·48−1) bekommen `flags = (OutsideFlags[2048+112·48+s] & 0x0f) | 0x600`. Das ist das unveränderte RTP-Kantenmuster mit Boot und Schiff X. Alle Themen-Felsdecken bleiben gesperrt.
- **dungeons.mjs genCave({ …, hoehen })**, Zuordnung je Thema:

  | Thema | Vorsprung | Wand | Treppe |
  |---|---|---|---|
  | erde, moos, sand | 116 | 124 | A5 24–26 |
  | fels, see | 117 | 125 | 28–30 |
  | schatten | 118 | 126 | 40–42 |
  | eis | 119 | 127 | 44–46 |

  - **Vorsprung:**
    - In einer Halle mit mindestens 60 Bodenfeldern eine Fläche (Ellipse ca. 5–8 × 3–4) am Nordrand anheben: Oberseite auf Ebene 0, darunter 2 Wandreihen, eine 3 Felder breite Treppe (L/M/R) in den Wandreihen.
    - Auf Vorsprungfeldern kein `over`-Belag.
    - Danach Zusammenhang prüfen (BFS vom Eingang), sonst verwerfen.
    - Eine Truhe oder der Heilkristall wandert auf den Vorsprung.
  - **Abgrund:**
    - In einer zweiten großen Halle eine Grube (Ellipse 3–5 × 2–3) mit leeren Ebenen 0–3. Dort ist die Karten-Parallaxe sichtbar. Die Reihe am Nordrand der Grube bekommt T.face.
    - Quer darüber eine Holzbrücke B 35 (waagerecht) bzw. B 34 (senkrecht) auf Ebene 2. Darunter Stützen B 41/42/40/43, sofern dort noch Grube ist.
    - Grube und Stützen gelten als solid: keine Gegner, keine Truhen.
    - Zusammenhang prüfen, sonst verwerfen.
  - **Karten mit Abgrund** (lib.mjs emptyMap bekommt die Parameter parallaxName, parallaxLoopX, parallaxLoopY, parallaxSx, parallaxSy, parallaxShow):
    - Schattenturm: DarkSpace1. Mine und Eisgrotte: DarkSpace2 (nach Sichtprüfung austauschbar).
    - Beide Loops an. Die MV-Parallaxe läuft halb so schnell wie der Boden, dadurch wirkt der Abgrund tief.
    - assets.js nimmt sie über Z. 45 schon auf.
- **Welche Dungeons:**
  - Vorsprung: Wurzelruine, Alte Zwergenmine, Eisgrotte, Schattenturm.
  - Abgrund: Alte Zwergenmine, Eisgrotte, Schattenturm.
  - Bienenhöhle (Einstieg), Sonnengrab, Versunkener Tempel und Gezeitengrotte bleiben, wie sie sind.
- **content.mjs:**
  - Z. 73: Parallaxe an emptyMap weitergeben.
  - Z. 130: `maps[id].thema = D.theme` (für WeltTiefe.json).
- **Abnahme:**
  - reach_game: alle Ereignisse erreichbar.
  - Kantentest auch für Dungeons 0.
  - t_tiefe: Grube gesperrt, Brücke begehbar, Parallaxe gesetzt.
  - walkthrough grün; Renderings.

### B4 Tafelberge und Kuppen (Regeln wie Entwurf 2 B4)
- In der Stufenschleife (Z. 64–74) mit neuem Rauschen:
  - Wüste/Steppe: L = 1.
  - Schnee/Nadelwald: L = 2.
- Abstand zu Orten r+14, zu Dungeons 14 Felder.
- Ziel 3–5 % der Biomfläche (Log).
- topKind: Wüste/Strand mit L ≥ 1 → TOP.sand.
- HILLSTAIR wird auf alle Hügel-Biome verallgemeinert (Bedingung `L === L(i) − 1`). Weitere Zugänge liefert A2.
- **Abnahme:** wie A2.

### B5 Leitern zu Kleinplateaus
- Komponenten mit 16–149 Feldern, die nach A2 noch unerreichbar sind, bekommen eine Leiter.
- In einer eingebetteten 2-Reihen-Wandspalte auf Ebene 2: B 229 (obere Reihe) und B 237 (untere), Kopfstück B 245 auf dem Oberseitenfeld.
- Höchstens 20 Leitern, mindestens 30 Felder Abstand.
- Funde und Truhen, die heute nach afterShape verlegt würden, bleiben dann oben liegen.
- **Abnahme:** Plateau erreichbar; Kantentest (Ausnahme: Leiter-Flag).

### B6 Podest
- Ältestenhaus und Kapelle: Inside-A2 Raised Stone (21; bei berg/sand 29 bzw. 37) auf Ebene 1, wie ein Teppich.
- Ältestenhaus: 3×2 unter Sitz und npc-Spot. Kapelle: 3×2 vor Altar und Orgel.
- Durch raumFertig bekommt das Podest Kanten. Es ist frei begehbar, also rein optisch.

### B7 Waldkante mit Stammwand (nur bei überzeugender Sichtprüfung)
- Unter jeder Südkante des Blätterdachs (B 114/115/122/123 bzw. 130/131/138/139) 1 Reihe A4 125 (Nadelwald: 126) auf Ebene 0.
- Ebenen 1–3 leeren, OCC = 1, eigene Maske WALDK (nicht WALLK).
- Nur Abschnitte ab 2 Feldern Breite; im Wandspaltentest ausgenommen.
- Wirkt das Rendering nicht stimmig, wird B7 gestrichen und das in STAND.md vermerkt.

## 6. Stufe C (optional) und nicht in v0.2
- **C1 Lindenfeld-Ältestenhügel:** gleicher Mechanismus wie B1, Gras 112/120, Treppe 24–26, in town_plans.mjs. Passt zum Einleitungstext („nördlich vom Dorfplatz").
- **C2 Bergbach-Kaskaden** (Entwurf 1 3.2): höchstens 4, nur wenn A4 weniger als 30 Wasserfälle ergibt.
- **C3 Aussichtspunkte:** höchstens 8 Ereignisse an hohen Plateaukanten mit kurzem Text.
- **C4 Möwenkap-Kaimauer** (Outside-A5 64–67 „Ledge (Port)"): nur wenn die Schiffsroute im walkthrough grün bleibt.
- **Nicht in v0.2:**
  - Unter- und Überführungen jeder Art
  - Schluchtberge mit Weg darunter, Felsenhall-Bogenbrücke
  - Steilküsten, Abstiege nach Norden
  - Kachelsatzwechsel zur Laufzeit
  - Karten-Parallaxe auf Welt-Teilkarten
  - Foreground.js, ParallaxLayerMap.js, OverpassTile.js
  - jede Bildbearbeitung und jedes selbst erzeugte Bild
  - Baumwipfelpfad

## 7. Plugin `Projekt/js/plugins/WeltTiefe.js` und `data/WeltTiefe.json`

### 7.1 Kopf und Laden
- **Kopf:** `@plugindesc Tiefe: Wolkenschatten, Nebel, Höhenschleier, Licht und Rand (v0.2 Punkt 3)`. Im Hilfetext die Bildnennung: „Parallax Resource Pack (Bilder: BIT/O; RPG Maker MV DLC, KADOKAWA), unverändert".
- **Laden:** `$dataWeltTiefe` wie WeltKlang über DataManager.loadDataFile (WeltKlang.js Z. 181). Fehlt die Datei: Plugin aus, kein Absturz. Die Handy-HTML liefert die Datei über den gepatchten loadDataFile.

### 7.2 Option und Ebenen
- **Option „Tiefeneffekte":** `ConfigManager.weltTiefe`, Standard an, in Window_Options. Aus → Container unsichtbar, Kachelschatten bleiben.
- **Container:** In `Spriteset_Map.createLowerLayer` direkt nach `_tilemap` in `_baseSprite` einfügen (addChildAt(index+1)). Damit liegt er:
  - über Boden und Figuren;
  - unter Wetter, Bildern und Fenstern;
  - im Bildschirmton (ToneFilter).
- **Ebenenarten:**
  - **welt:** TilingSprite in Bildschirmgröße (`Graphics.width/height`, wegen Punkt 7).
    - `origin = Weltpixel × faktor + Graphics.frameCount × drift`.
    - Weltpixel der linken oberen Ecke: `((cx·K − R) + $gameMap.displayX()) × 48`, entsprechend für y; cx/cy aus `WeltNahtlos.chunkOf($gameMap.mapId())`, K/R aus WeltNahtlos.
    - Beim Teilkartenwechsel ist das damit von selbst stetig.
    - `festY: true` hält y am Bildschirm, für SunLight_T.
  - **anker:** Sprite an einem Kartenfeld (Innenräume).
  - **bildschirm:** Sprite fest in der Mitte mit Skalierung (Dungeon-Rand).

### 7.3 Zonen und Übergänge
- **Zone:** alle `pruefBilder` (15) Bilder `WeltKlang.zoneBei(WeltNahtlos.worldPos())`. `ort:*` wird zu „ort".
- Eine neue Zone gilt erst, wenn sie `halteBilder` (60) Bilder lang besteht.
- **Überblendung:** Die Zieldeckkraft wird in `blendeSek` (2,0) linear erreicht.
- Bei neuer Szene (Menü, Kampf, Tür) entstehen die Ebenen sofort mit Zieldeckkraft, ohne Einblenden.
- `WeltNahtlos.afterSwap.push(...)` erzwingt eine neue Zonenprüfung.

### 7.4 Feldrettung und Schutz
- **Feldrettung:** am Ende von `Scene_Map.onMapLoaded` (nicht im Fahrzeug).
  - Ist vom Spielerfeld aus keine Richtung begehbar (`$gameMap.isPassable`), sucht eine BFS bis Radius 20 das nächste Feld mit mindestens einer begehbaren Richtung. Dort `$gamePlayer.locate`.
  - Wird in `zustand().gerettet` vermerkt.
  - Schützt Spielstände aus v0.1, etwa im vergrößerten Gasthaus oder auf geänderten Klippen.
- **Fehlerschutz:** update in try/catch. Bei einem Fehler Container aus und Eintrag in `zustand().fehler`; das Spiel läuft weiter.
- **Kein Ton:** keine Audio-Aufrufe. check.mjs prüft, dass AudioContext, createGain und AudioManager im Quelltext fehlen.
- **Leistung:** höchstens 3 Welt-Ebenen gleichzeitig, update unter 0,2 ms je Bild.
- **Canvas-Modus:** ohne Tönung.

### 7.5 Test-Schnittstelle
- `WeltTiefe.zustand()` liefert `{ aktiv, zone, ebenen: [{ name, bild, geladen, deckkraft, ziel, ox, oy }], gerettet, fehler }`.
- `WeltTiefe.aus(bool)` ist nur für Tests (zum Beispiel compare_game) und ändert ConfigManager nicht.

### 7.6 Eintrag in plugins.js
- Über gen_world, mit demselben idempotenten Muster wie Z. 84–90, nach WeltKlang:
  `{"name":"WeltTiefe","status":true,"description":"Tiefe: Wolkenschatten, Nebel, Höhenschleier, Licht","parameters":{}}`

### 7.7 data/WeltTiefe.json
Erzeugt von gen_world aus der Tabelle `TIEFE` in tiefe.mjs; Feinabstimmung nur dort. Startwerte, Deckkraft von 0 bis 255:
- `version: 1`
- `bilder`: { ShadowClouds, Smog, SunLight_T, SunLightThin_LT, SunLightWide_LT, IrisOut } → jeweils der volle SHA-256
- `welt.immer`: Wolken (ShadowClouds, NORMAL, Deckkraft 255, Faktor 1,0, Drift 0,25/0,08 px je Bild)
- `welt.wolkenJeZone`: ort 150, wueste 120, meer 200
- `welt.zonen`:

  | Zone | Ebenen |
  |---|---|
  | wald | Waldlicht (SunLight_T, ADD, 60, Faktor 1,0, festY) |
  | taiga | Waldlicht 40 und Höhenschleier 35 |
  | sumpf | Nebel (Smog, NORMAL, 80, Faktor 1,15, Drift 0,15/0,05) |
  | schatten | Dunst (Smog, 100, Tönung #8070b0, Faktor 1,1, Drift 0,2/0,06) |
  | berg und schnee | Höhenschleier (Smog, 50, **Faktor 1,35**, Drift 0,3/0). Er läuft schneller als der Boden und wirkt dadurch näher an der Kamera. |

- `innen`:
  - Gasthäuser (typ inn aus ctx.klangHaeuser): 2× SunLightThin_LT, Anker (11,1) und (15,1), ADD, 70.
  - Kapellen: 2× SunLightWide_LT an den äußeren Fenstern (3,1) und (W−7,1), ADD, 60.
- `dungeon`:
  - alle 8: IrisOut, bildschirmfest, Skala 1,6, Deckkraft 80;
  - eis: zusätzlich Smog 50 (Faktor 1,2);
  - see: Smog 40;
  - schatten: Smog 80 mit Tönung #8070b0.
- `regeln`: { blendeSek: 2.0, pruefBilder: 15, halteBilder: 60 }

## 8. Ablauf in gen_world.mjs (heutige Zeilen)
1. **Z. 10** `fixTilesets()`. Ab B3 mit den RTP-Kanten für Dungeon-A4 116–119.
2. **Z. 18** `buildWorld()` mit A3, A4, A5, A7 und ab Stufe B mit B1, B2, B4, B7.
3. **Z. 24–29** towns/content.apply mit A8, A9, B1, B3, B6.
4. **Neuer Block** `// --- Tiefe (Punkt 3) ---`:
   - `const F2 = loadFlags(2); laufhoehe(ctx); const reg0 = regionHash(w);`
5. **Z. 31** `w.shapeAll(ctx.groupKey)`, danach:
   - `kantenFix`
   - `zugangsTreppen`
   - `leitern` (B5)
   - `w.shapeAll(ctx.groupKey)`
   - `kantenFix`
6. **Z. 32** afterShape (Figuren rücken, Gräber-Prüfung).
7. **Neuer Block:**
   - `kantenFix(…, { nurZaehlen: true })` muss 0 sein;
   - `schattenWelt(ctx)`;
   - `raumFertig` für alle maps mit tilesetId 3/4;
   - `regionHash(w) === reg0`, sonst FEHLER;
   - `schreibeTiefe(ctx, maps)` → Projekt/data/WeltTiefe.json.
8. **Z. 34** `baueKlang(ctx, maps)`, unverändert. Er sieht danach die neuen Innenräume, WeltKlang.json wird neu erzeugt.
9. **Z. 84–90** WeltTiefe nach WeltKlang in plugins.js eintragen (idempotent).
10. **Ende:** Bei Tiefe-Fehlern `console.log('FEHLER Tiefe: …')` und `process.exitCode = 1`. Laufzeit loggen; Ziel ist höchstens 15 s mehr als heute.

## 9. Reihenfolge der Umsetzung
Nach jedem Schritt: `node gen_world.mjs`, `node db.mjs`, die Prüfungen aus 10.1 bis zum Schritt, Renderings ansehen. Geht etwas schief, wird repariert, bevor es weitergeht.

0. **Ausgangsmessung:**
   - tiefe_pruefung.mjs zuerst bauen und mit `--ist` laufen lassen. Ergebnis: Lecks, ungerade Wände, Formen 0, Schatten 0, erreichbare Felder.
   - Vorher-Renderings der Testpunkte nach Builds/tiefe/vorher.
1. **A1** (raumFertig): größte Wirkung, kein Begehbarkeitsrisiko.
2. **A3** (fuelleTaeler, STAIRS_BY_WALL, Z. 147, Z. 255). Kommt vor A2, weil A2 die fertigen Wände und Treppenarten braucht.
3. **A2** (BRLV/WTOP, kantenFix, zugangsTreppen, Gräber-Prüfung, Exit-Code). Dazu reach_game.cjs: `--welt` setzt Exit 1, wenn Ereignisse außerhalb des Inselbereichs (Umkreis 40 um (950,936)) unerreichbar sind. walkthrough --test.
4. **A4, A5, A7, A8** (Wasserfälle, Stützen und Schneebrücken, Klippenbewuchs, Höhleneingang).
5. **A6** (Weltschatten). Zuletzt im Gelände, weil alle Höhen fertig sein müssen.
6. **A9** (Empore).
7. **A10:** bild_dateien.cjs --kopieren, Plugin, WeltTiefe.json, assets.js, build_single.js, check.mjs, compare_game.cjs (Ebenen aus, neuer Gasthaus-Punkt).
8. **Abnahme Stufe A:**
   - alle Tests aus 10.1;
   - beide Handy-Fassungen und PC-ZIP bauen und stumm testen;
   - Vorher/Nachher-Bilder selbst prüfen und per SendUserFile schicken;
   - CHANGELOG-Abschnitt „Tiefe".
9. **Stufe B:** B1 → B2 → B3 → B4 → B5 → B6 → B7, jeweils mit Prüfung. Danach Abnahme wie in Schritt 8.
10. **Optional C1–C4.**
11. **Abschluss:**
    - Volle Prüfung.
    - Interaktive Karte neu erzeugen und prüfen (verify.cjs, test_karte.cjs).
    - README, CHANGELOG und STAND.md aktualisieren.
    - Kein Release ohne Auftrag. Bei einem Release gilt die Freeze-Regel (Handy-HTML kompakt und mit Originalklang, PC-ZIP, alte Releases bleiben), vorher Secret-Guard.

## 10. Prüfplan

### 10.1 Befehle
Aus `Werkzeuge/world`:
- `node gen_world.mjs`
- `node db.mjs`
- `node check.mjs`
- `node reach_game.cjs --welt`
- `node tiefe_pruefung.mjs`
- `node t_tiefe.cjs`
- `node walkthrough.cjs --test`
- Klang-Prüfungen der Musikgruppe: `node klang_sim.mjs`, `node t_klang.cjs`, `node ../build/klang_dateien.cjs --pruefen`

Aus `Werkzeuge/build` und `Werkzeuge/karte`:
- `node bild_dateien.cjs --pruefen`
- build_single in beiden Fassungen (KLANG=kompakt und Original)
- build_windows.js und test_windows.cjs (stumm)
- `node ../karte/compare_game.cjs` (Ebenen aus)

Alle Prüfungen müssen grün sein (Exit 0). Bekommt der Nutzer einen Befehl, dann als eine lange PowerShell-Zeile.

### 10.2 tiefe_pruefung.mjs (neu, statisch, liest Projekt/data, Exit 1 bei Verstoß)
1. **Welt zusammensetzen** wie `reach_game --welt` (Kern 1000×1000, Ebenen 0–5).
2. **Kantenlecks = 0:** Welt und Dungeons mit Vorsprüngen. Für jede A4-Oberseite und jede gesperrte Richtung W/O/N muss die entscheidende Kachel (Ebene 3→0, Stern übersprungen) ebenfalls sperren. Ausnahmen:
   - Nachbarfeld trägt eine Brückenkachel (Outside-A5 2–7/10–15, B 16–23);
   - Leiter-Flag 0x20.
3. **Wandlecks = 0:** Auf jeder A4-Wand sperrt die entscheidende Kachel alle 4 Richtungen. Ausnahmen: Leiter, Brückendeck (Klammbrücke).
4. **Wandspalten mit ungerader Länge = 0.** Als Wand zählen A4-Wand, A1-Wasserfall, A5-Treppe in Wandreihen und Leiter. Ausgenommen: Waldkante 125/126 (B7) und Läufe am Weltrand.
5. **Wasserfälle:** mindestens 30 Läufe, unter jeder Fallspalte Wasser.
6. **Schatten:**
   - jede Teilkarte mit Land hat Schatten;
   - keine Bits auf A3/A4-Wand und Wasserfall;
   - alle Werte ≤ 15;
   - jeder Innenraum hat mindestens 1 Schatten.
7. **Formen:** Innenräume und Dungeons stimmen mit der Neuberechnung überein (0 Abweichungen).
8. **Empore**, je Gasthaus (8, Liste aus WeltKlang.json innen mit typ inn):
   - Galerie erreichbar;
   - mit gesperrter Treppenmitte nicht erreichbar;
   - Geländerreihe vollständig;
   - Nachbarfeld des Wirts erreichbar;
   - guest2 steht auf der Galerie;
   - B 139 vorhanden.
9. **Brückenstützen** unter jedem waagerechten Deckfeld über Wasser.
10. **Dungeon-Abgründe** (ab B3): Grube unbegehbar, Brücke begehbar, parallaxName gesetzt.
11. **Bilder:** SHA-256 in img/parallaxes = WeltTiefe.json.bilder.
12. **Ausgabe:** Zahlen je Prüfung. `--ist` gibt nur Messwerte aus und bricht nicht ab.

### 10.3 t_tiefe.cjs (neu, stumm)
**Rahmen:**
- `renderer.cjs start({ port: 8497, cdp: 9397 })` (startet mit --mute-audio), danach `AudioManager.masterVolume = 0`.
- Start wie compare_game: Scene_Title, dann setupNewGame, Schalter 16.
- Für einen zweiten Lauf parallel Port 8498, CDP 9398.

**Prüfungen:**
1. **Kanten im echten Spiel:** 30 Stichproben aus `tiefe_pruefung --liste`. `$gamePlayer.canPass(x,y,d) === false` in gesperrten Richtungen. 10 Zugangstreppen sind durchgängig begehbar.
2. **Empore** (Map031 und Bergschänke): Eingang → Treppenmitte → Galerie per BFS über `$gameMap.isPassable`. Geländer gesperrt.
3. **Ebenen:** An den Testpunkten aus WeltKlang.json (sumpf, wald, berg, schatten, ort, meer) hat nach 180 Bildern die passende Zonenebene ein Ziel > 0, die anderen Zonenebenen 0. Wolken sind immer > 0.
4. **Nahtlos:** 12 Schritte über eine Teilkartengrenze (z. B. 18 → 19). Je Bild die Wolken-origin aufzeichnen: max |Δ| ≤ 6 px, `WeltNahtlos.stats.swaps` steigt.
5. **Option aus:** unsichtbar; wieder an: sichtbar.
6. **Innen und Dungeon:**
   - Map031 hat 2 Lichtbahnen, Map300 den Rand.
   - Abgrund-Dungeon: `$gameMap.parallaxName()` gesetzt, Grube gesperrt, Brücke frei.
7. **Feldrettung:** Spieler in eine Wand setzen, Karte neu laden → er steht auf einem begehbaren Feld.
8. **Leistung:** mittleres update über 600 Bilder < 0,2 ms.
9. **Seitenfehler:** `r.errors` leer. Erst nach dem Wechsel auf index.html leeren, denn `__karte.html` meldet eine fehlende pixi-picture.
10. **Fotos:** Page.captureScreenshot im Headless-Browser (kein Desktop), je Testpunkt mit und ohne Ebenen, nach Builds/tiefe/spiel/.
11. **Handy-HTML:** Dieselben Ebenenprüfungen in der gebauten Datei. Zusätzlich `ImageManager.loadParallax('ShadowClouds').getAlphaPixel()` an 50 Stellen gegen das PNG (Abweichung ±2).

### 10.4 Sichtprüfung
- Renderings mit lib.renderPng (tileSize 24) an festen Punkten, vorher/nachher:
  - Klippe mit Schatten, Bewuchs und Wasserfall
  - Brücke mit Stützen, Schneebrücke
  - 3 Zugangstreppen
  - Lindenfeld (Hausschatten), Felsenhall-Oberstadt
  - Klammbrücke
  - alle 8 Gasthäuser
  - Dungeon mit Vorsprung und Abgrund
  - Kapelle und Ältestenhaus mit Podest
- Dazu die Spielfotos aus 10.3.
- Erst selbst ansehen und offensichtliche Fehler beheben. Danach per SendUserFile schicken, ohne auf Freigabe zu warten.

## 11. Abstimmung mit anderen Punkten
- **Punkt 2 Musik (fertig):**
  - WeltKlang.js und klang.mjs bleiben unverändert. Genutzt werden nur `zoneBei`, `WeltNahtlos.afterSwap` und das Laden wie WeltKlang.
  - Ebene 5 bleibt (L4).
  - Gasthaus-Kamin bleibt, WeltKlang.json wird automatisch neu erzeugt.
  - Alle Klang-Prüfungen müssen grün bleiben. Neue Wasserflächen (Klammbrücke als Fluss, Wasserfälle) rauschen über die vorhandene Regionslogik.
- **Punkt 4 Innenräume gemütlicher:**
  - Baut auf `raumFertig()` und `empore()` auf.
  - Vertrag: res.galerie, die Spots keeper/guest1/guest2, freie Emporenfelder (y 3, x 9–18), Kamin bleibt.
  - Punkt 4 darf die Empore möblieren (Truhe, Sitzecke), aber Laufweg y 4 und Treppenspalten nicht belegen.
  - tiefe_pruefung muss danach grün bleiben.
- **Punkt 5 Story/Name:** kein Konflikt. C1 passt zur Einleitung.
- **Punkt 6 Seitenansicht:** kein Konflikt, Kampfszenen haben keine Ebenen.
- **Punkt 7 Browser skalierbar:** Die Ebenen nutzen Graphics.width/height, der Rand skaliert mit.
- **Interaktive Karte:** zeichnet mit dem Original-Tilemap-Code (render_page.js), Formen und Schatten erscheinen dort automatisch. Die Ebenen nicht, das ist gewollt. Neu erzeugen beim nächsten Release.

## 12. Risiken und Gegenmaßnahmen

| Risiko | Gegenmaßnahme |
|---|---|
| kantenFix schneidet Wege oder Gebiete ab | zugangsTreppen, Leitern, reach --welt mit Exit-Code, walkthrough |
| Treppen an unschönen Stellen | Nähe zu Straßen bevorzugen, höchstens 60, Liste im Log, Renderings |
| Mehr Erreichbarkeit verschiebt Gegner und Figuren | deterministisch; Karte, walkthrough und compare_game laufen neu |
| Spielstände aus v0.1 stehen im vergrößerten Gasthaus oder auf geänderten Klippen in einer Wand | Feldrettung (7.4) |
| Alpha geht im Handy-Build verloren | verlustfrei gewandelt, Alpha-Test in der gebauten HTML |
| Ebenen stören den Pixelvergleich | `WeltTiefe.aus(true)` in compare_game |
| Leistung auf dem Handy | höchstens 3 Ebenen, Budget, Option zum Ausschalten |
| WeltKlang fehlt oder liefert keine Zone | nur Wolken, kein Fehler |
| Flag-Änderung in B3 | betrifft nur unbenutzte Dungeon-Arten 116–119; Kantentest für Dungeons |
| Felsenhall-Plan scheitert | normale Platzierung mit WARNUNG; Abnahme verlangt die Halle oben, sonst nachbessern |
| Waldkante oder Bewuchs wirken unpassend | Sichtprüfung; B7 kann ohne Folgen entfallen, Dichte von A7 ist ein Parameter |
| Generator wird langsamer | Komponenten nur markieren statt neu zu suchen; Laufzeit loggen |
| Konflikt mit späteren Änderungen anderer Gruppen | nur markierte Haken; neue Logik in tiefe.mjs |

## 13. Doku und Abschluss
- **README.md, Abschnitt „Grafik":** „Wolkenschatten, Nebel, Licht und Dungeon-Rand: Parallax Resource Pack (Bilder: BIT/O; RPG Maker MV DLC, KADOKAWA), unverändert übernommen, nur in diesem mit RPG Maker MV erstellten Spiel."
- **CHANGELOG.md:** unter „In Arbeit (v0.2)" ein Abschnitt **Tiefe**, kurze Punkte im Stil der vorhandenen Einträge, nur das für den Spieler Sichtbare:
  - Klippen echt, Zugangstreppen, Wasserfälle, Schatten
  - Brücken mit Stützen, Wolken und Nebel
  - Empore im Gasthaus
  - Oberstadt Felsenhall, Klammbrücken, Dungeon-Abgründe
  - Prüfskripte
  - Über Ressourcen sagt man dem Nutzer „Auswahl/Zuordnung", nicht „Entwurf".
- **STAND.md:** Punkt 3 erledigt, Messwerte (Lecks vorher/nachher, Treppen, Wasserfälle, Schatten, Laufzeit), Prüfbefehle, gestrichene Teile (B7, falls entfallen).
- **Vor jedem Commit, Push oder Release:** Secret-Guard laufen lassen (`node "$HOME/.claude/secret-guard/secret-guard.js" files <Dateien>`) und das Ergebnis nennen. Keine .claude-Dateien, *.jsonl oder .env einpacken.

## Betroffene Dateien
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/tiefe.mjs (neu: raumFertig, laufhoehe, kantenFix, zugangsTreppen, leitern, fuelleTaeler, markiereWasserfaelle, brueckenStuetzen, schattenWelt, klippenDeko, klammBruecken, regionHash, schreibeTiefe, Tabelle TIEFE)
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/tiefe_pruefung.mjs (neu: statische Prüfungen, --ist, --liste)
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/t_tiefe.cjs (neu: stummer Headless-Spieltest, Port 8497/8498, CDP 9397/9398)
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/worldgen.mjs (Haken: Tabellen Z. 11–13, fuelleTaeler nach Z. 105, WTOP Z. 133, Wasserfälle nach Z. 135, Z. 147, BRLV/Schneebrücken Z. 223–226, klammBruecken nach Z. 235, Z. 255, Z. 277, Treppen Z. 316–322/330, Stützen nach Z. 329, Klippenbewuchs/Waldkante nach Z. 367, Rückgabe Z. 431; B1 Z. 93–105, B4 Z. 64–74)
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/gen_world.mjs (Tiefe-Blöcke um Z. 29–34, Plugin-Eintrag nach Z. 84–90, Exit-Code)
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/lib.mjs (emptyMap: Parallax-Parameter)
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/interiors.mjs (SIZES.inn 21x17, empore(), neue Spots, Podest B6)
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/towns.mjs (ground() ohne WALLK/Treppen, Stufenprüfung linkToLanes/connectRoads für B1)
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/content.mjs (stampEntrance ins Höhenmodell, Gräber-Prüfung in afterShape, Parallaxe und Thema für Dungeons Z. 73/130)
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/town_cozy.mjs (nur B1: free(lv), route-Stufenprüfung, spec.oben)
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/town_plans3.mjs (nur B1: Felsenhall elder oben, Laternen, Wache)
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/dungeons.mjs (nur B3: Vorsprünge, Abgründe mit Brücken)
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/tileset_fix.mjs (nur B3: RTP-Kantenflags für Dungeon-A4 116–119)
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/town_plans.mjs (nur optional C1: Lindenfeld-Ältestenhügel)
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/reach_game.cjs (--welt: Exit 1 bei unerreichbaren Ereignissen außerhalb der Insel)
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/check.mjs (Abschnitt Tiefe: WeltTiefe.json, Bilder-SHA, Plugin-Reihenfolge, kein Audio im Plugin)
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/build/bild_dateien.cjs (neu: --kopieren/--pruefen, byte-gleich, SHA-256)
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/build/assets.js (Bilder aus WeltTiefe.json nach Z. 45)
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/build/build_single.js (Tiefe-Bilder verlustfrei statt Regel Z. 37)
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/karte/compare_game.cjs (Ebenen aus, Gasthaus-Punkt 31/10/12)
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/js/plugins/WeltTiefe.js (neu)
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/js/plugins.js (über gen_world, idempotent nach WeltKlang)
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/data/WeltTiefe.json (neu, über gen_world)
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/data/Map*.json und MapInfos.json (über gen_world)
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/data/WeltKlang.json (über gen_world/baueKlang, automatisch)
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/data/Tilesets.json (über tileset_fix, nur B3)
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/img/parallaxes/ (6 neue Bilder, siehe assetsToCopy)
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/README.md (Bildnennung BIT/O)
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/CHANGELOG.md
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/STAND.md

## Zu kopierende Ressourcen
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/parallax_Resource_Pack/material/parallaxes/ShadowClouds.png -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/img/parallaxes/ShadowClouds.png (byte-gleich, 35403 B, SHA-256 70912d13e31f7affde29587a4231a6ba1c4f72bd0c21994d476e40f6de93a3c3)
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/parallax_Resource_Pack/material/parallaxes/Smog.png -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/img/parallaxes/Smog.png (byte-gleich, 111212 B, SHA-256 44b94f7bdcd30d29efb2fa5d45f2b026a0aa53cdb4ce85f1e2e00225891b028d)
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/parallax_Resource_Pack/material/parallaxes/SunLight_T.png -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/img/parallaxes/SunLight_T.png (byte-gleich, 39090 B, SHA-256 b31b86e93fc88402680e4e996e3f44451194c7af6fbac7244cf5e4b84f2720fb)
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/parallax_Resource_Pack/material/parallaxes/SunLightThin_LT.png -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/img/parallaxes/SunLightThin_LT.png (byte-gleich, 10736 B, SHA-256 3bcfbe377cd4caef8ff7236fee0925d072cd77bbd0cdf69c3bd9658c3439bf2a)
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/parallax_Resource_Pack/material/parallaxes/SunLightWide_LT.png -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/img/parallaxes/SunLightWide_LT.png (byte-gleich, 31773 B, SHA-256 b1d43e5dc1e35f99d54b4af06700d649f059ae36953e953db166bd1af90bb879)
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/parallax_Resource_Pack/material/parallaxes/IrisOut.png -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/img/parallaxes/IrisOut.png (byte-gleich, 15368 B, SHA-256 92553ea46b73e414af03c382085c50f428064d3774789cf2c256153224be62dd)
- Kein Kopieren nötig: DarkSpace1.png und DarkSpace2.png (RTP) liegen schon im Projekt unter Projekt/img/parallaxes (DarkSpace1 SHA-256 e8d8c29059f560178a2f6e69fdeb8dfd82d0c66eb65e03661523ddee585566c6 = NewData)
- Urheberhinweis: Bilder des Parallax Resource Pack von BIT/O (RPG Maker MV DLC, KADOKAWA), laut sample_project/README; Nennung in README.md und im Kopf von WeltTiefe.js. Keine DLC-Plugins übernehmen (Foreground.js, ParallaxLayerMap.js, OverpassTile.js).
