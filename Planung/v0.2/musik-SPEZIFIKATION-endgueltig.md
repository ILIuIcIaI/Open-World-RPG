# Schiedsrichter

_Aus dem Planungsablauf vom 24./25.11.2026 (Workflow wf_791aae67-7bf, nur gelesen, nichts geändert). Dient als Grundlage für die Umsetzung von Update v0.2._

# Spezifikation „WeltKlang“: Gebietsmusik und Umgebungsgeräusche (Update v0.2, Punkt 2) – endgültige Fassung

Stand: 25.11.2026. Zusammengeführt aus Entwurf A („Stimmung zuerst“) und Entwurf B („Robustheit zuerst“).

Grundlage:
- Code und Daten des Projekts (nur gelesen)
- Audiokatalog im Scratchpad (`audiokatalog/katalog.csv`, `step.json`, `seam2.json`) und die Zonenmessung `klang_analyse/zonen_ergebnis.json`
- eigene, nur lesende Prüfskripte unter `scratchpad/klang_merge/` (`verify.cjs`, `sizes.cjs`, `loops.cjs`, `scan_maps.cjs`, `towns_audio.cjs`, `copylist.cjs`)

Im Projekt wurde nichts geändert. Die Stimmung der Stücke ist aus Name und Messwerten geschätzt und nicht angehört, weil alle Tests stumm bleiben.

---

## 0 Kurzfassung

- **Musik je Gebiet und Ort:** Draußen laufen 18 verschiedene Titel: 9 für Gebiete, 8 für Orte und einer für das Schiff. 5 stammen aus dem Standard-RTP, 13 aus `dlc/BaseResource`. Dungeon-, Kampf- und Titelmusik bleiben genau wie heute. (Nachbesserung 14.12.2026: Der Nadelwald hat jetzt einen eigenen Titel, vorher teilte er ihn mit dem Schneefeld.)
- **Erkennung:** Der Generator berechnet ein Zonenraster aus Zellen von 8 × 8 Feldern und glättet es.
  - Orte sind eigene Zonen und reichen eine Rasterzelle über das Dorf hinaus.
  - Gewechselt wird nur mit Hysterese, Mindestdauer und Rückkehrsperre, und nie im selben Bild wie ein Teilkartenwechsel.
  - Die Regionen (Kartenebene 5) bleiben unverändert.
- **Überblenden nur mit MV-Mitteln:**
  - Der alte Puffer wird vom AudioManager gelöst und klingt allein aus, während der neue einblendet.
  - Bei gleichem Titel ändert sich nur die Lautstärke, er startet nicht neu.
  - Auf dem Handy überlappen sich die beiden Titel nicht.
- **Innenräume:** Der Ortstitel läuft leiser weiter (Faktor 0,5–0,6) und startet beim Betreten nicht neu. Dazu kommt ein Raumton je Raumart:
  - Gasthaus: Stimmengewirr und Kaminfeuer
  - Laden: leises Gemurmel und selten Münzen
  - Schmiede: Esse und Hammer
  - Ältestenhaus: Uhr
  - Wohnhaus: nur das Feuer an der Feuerstelle
- **Draußen:**
  - ein Grundgeräusch je Gebiet und Ort: Grillen, Wind, Marktgemurmel oder Dröhnen (Möwenkap seit der Restliste vom 15.12.2026 mit leisem Seewind statt still)
  - Wasser je nach Entfernung: Fluss und Brandung
  - leise Schleifen an Punktquellen: Lagerfeuer, Brunnen, Oasenquelle, Stimmen an der Gasthaustür
  - seltene Einzelklänge mit Richtung und Entfernung: Hühner, Hunde, Katzen, Pferde, Teichfrösche, Schmiedehammer und Hafenglocke; je Gebiet außerdem Wölfe, Frösche und Krähen
- **Neue Dateien:**
  - Plugin `Projekt/js/plugins/WeltKlang.js`
  - Daten `Projekt/data/WeltKlang.json`
  - Generator-Modul `Werkzeuge/world/klang.mjs`
  - Werkzeug `Werkzeuge/build/klang_dateien.cjs`
  - Tests `Werkzeuge/world/klang_sim.mjs` und `Werkzeuge/world/t_klang.cjs`
- **Kopierte Dateien:** 48 Dateien (24 Klänge, je als .ogg und .m4a) kommen byte-gleich aus `dlc/BaseResource/audio`, zusammen 103,0 MiB (Nachbesserung 14.12.2026: dazu Theme5). Nichts wird erzeugt oder umkodiert, auch nicht im Handy-Build. Die bisherige Neukodierung der Handy-HTML entfällt; sie hat nachweislich die Loop-Punkte gelöscht.
- **Eine offene Entscheidung des Nutzers:** die Klangquelle der Handy-HTML (Abschnitt 2.3).

---

## 1 Bewertung der Entwürfe

### 1.1 Vergleich

| Kriterium | Entwurf A | Entwurf B |
|---|---|---|
| Stimmung | Sehr reich: Teichfrösche, Hafenglocke, belebte Läden, Herdfeuer im Langhaus, Stall- und Hofgeräusche. Nervt aber: Regen ohne sichtbaren Regen (Sumpf, Moorwinkel, „Regen auf dem Dach“), Uhrticken in 2 von 3 Wohnhäusern, Seitenblättern (Book1), Münzklang an unbesetzten Marktständen, Hammer alle 2,5–5 s, Frösche alle 7–16 s, ein Theme2-Wechsel bei jeder Tür des Ältestenhauses | Solide Grundausstattung, Stimmen an der Gasthaustür, sinnvolle Raumarten-Ausnahmen (Zelt, Baumhaus ohne Uhr). Teils zu laut: Wind2 100, Wind1 100, Tiere 35–45, People2 55 in jedem Gasthaus |
| Robustheit | Zonenraster unabhängig von den Regionen und gemessen; Mindestdauer, Fortsetzen an gemerkter Stelle, Pausenschalter, kein Wechsel im Bild eines Teilkartenwechsels. Die Lautstärke-Rampe läuft pro Bild über `playBgm` | Rampen über AudioParam, Rampen-Schutz gegen einen echten MV-Fehler (siehe 4.5), Handy ohne Überlappung, Sonderfall ME, Abgleich alter Spielstände in Innenräumen, try/catch mit Abschalten |
| Umsetzbarkeit | Klare Schnittstellen im Generator; die Entscheidungsfunktion ist rein und in Node testbar; das Herkunftswerkzeug nutzt `assets.collect()` | Fast vollständiges Code-Gerüst. Aber: Umbau der Regionen in `worldgen.mjs`, und die Daten sind verstreut (`klang:` in den Ortsplänen, Notizen an Karten und Ereignissen) |
| Risiko | Theme2 im Ältestenhaus bedeutet einen zusätzlichen Titelwechsel; die Daten hängen an `_databaseFiles` (der Kampftest sucht dann `Test_`-Dateien) | Der Regionen-Umbau ändert die Kampfhintergründe auf Straßen und betrifft alle künftigen Nutzer der Regionen; `renderer.cjs` müsste geändert werden |
| Build-Größe | 44 Dateien, 79,3 MB (mit Rain2, ohne Town7 und 03_Adventurers) | 46 Dateien, 86,9 MB (03_Ruin_Rummage, Town6) |

### 1.2 Was in die endgültige Fassung kommt

| Thema | Entscheidung | Herkunft |
|---|---|---|
| Gebietserkennung | Zonenraster aus Biom und Ortsflächen, geglättet, Orte eine Zelle größer, Hysterese, Mindestdauer, Blendensperre, kein Wechsel im Swap-Bild. Dazu die Rückkehrsperre (doppelte Schrittzahl) und die Regel „neutrale Felder lassen den Zähler ruhen“ | A + B |
| Technik des Überblendens | Abkoppeln und Rampen über AudioParam, Rampen-Schutz (seit Nachbesserung 3 über den Hüllkurven-Plan, 4.5), Handy ohne Überlappung, Sonderfall ME | B |
| Fortsetzen | Nach Dungeon und Schifffahrt setzt derselbe Titel an der gemerkten Stelle fort; außerdem „Stille füllen“ als Sicherheitsnetz | A |
| Daten laden | eigener `loadDataFile`-Aufruf, `isDatabaseLoaded` wartet darauf | B |
| Musikwahl | Wüste 03_Passage_of_Eternal_Times und Möwenkap Town3 aus A; Gebirge 03_Adventurers und Felsenhall Town7 aus B; der Rest ist in beiden Entwürfen gleich | A + B |
| Grundgeräusche | Vier verschiedene Winde je nach Biom (A); Sumpf und Moorwinkel mit Night statt Regen (B); auf dem Schiff Wave2 statt der kurzen Sea-Schleife (B). Lautstärken neu abgestimmt | A + B |
| Innenräume | Raumarten mit Ausnahmen (B), dazu die Ausnahmen aus A (vielbesuchtes Rasthaus, Herdfeuer im Langhaus, belebte Läden, Große Schmiede, Hof Sonnenfeld, Stallmeisterhaus) und A's Raumformel für das Kaminfeuer | A + B |
| Klangquellen | Eine Liste in Weltkoordinaten in `WeltKlang.json` (A), Stimmen an der Gasthaustür und Wasserstärke als Summe geteilt durch Norm (B). Neu: Brunnen und Feuerstellen werden über ihre Kacheln gefunden, das Lagerfeuer knistert nur, wenn ein Reisender da ist | A + B + neu |
| Einzelklänge | `playStaticSe` mit wiederverwendetem Puffer (A); Abstandsregeln aus beiden Entwürfen | A + B |
| Pause | Schalter 30 und Plugin-Befehle (A), Prüfung auf das künftige Action-Kampfsystem (B) | A + B |
| Fehlerfall | try/catch und Abschalten (B). Neu ist ein Notbetrieb: Auf der Welt läuft dann Field1 wie in v0.1 | B + neu |
| Alte Spielstände | Nach dem Laden in Innenräumen und Dungeons wird die Musik an das Autoplay der Karte angeglichen | B |
| Tests | Gerüst aus A (`check.mjs`, `klang_sim.mjs`, `t_klang.cjs` über `smoke.cjs`) mit den Szenarien aus B | A + B |
| Builds | Werkzeug und Klangliste über `WeltKlang.json` aus A, Messwerte und Loop-Befund aus B. Keine Neukodierung (beide Entwürfe) | A + B |

### 1.3 Gestrichen

- **Theme2 im Ältestenhaus (A):** Bei jeder Tür gäbe es einen zusätzlichen Titelwechsel. Der Nutzer wünscht sich innen leisere Musik, keine andere.
- **Rain2 (A):** Regen ohne sichtbaren Regen verwirrt und läuft dauernd.
- **Uhren in Wohnhäusern und Book1 (A):** Dauerndes Ticken und zufälliges Blättern nerven. Kleine Häuser sollen wenig bieten.
- **Münzen an Marktständen draußen (A):** Die Stände sind unbesetzt.
- **Sea auf dem Schiff (A):** Die Schleife ist nur 3,7 s lang und wiederholt sich hörbar.
- **Umbau der Regionen (B):** unnötiges Risiko für Kampfhintergründe, Gegnerverteilung und das künftige Kampfsystem.
- **Klang-Notizen an Karten und Ereignissen, `klang:` in den Ortsplänen (B):** Die Daten stehen zentral in `klang.mjs` und `WeltKlang.json`.
- **Water1 am Brunnen (B):** Zufälliges Platschen ohne jemanden, der Wasser schöpft. Stattdessen die leise Tropf-Schleife Drips.
- **Erweiterung von `renderer.cjs` (B):** `smoke.cjs` hat die Autoplay-Freigabe schon.
- **Rückfallebene „nur RTP“ (A §8, B §2.7):** Laut verbindlicher Regel ist BaseResource erlaubt. Mit dem RTP allein müssten Titel mehrfach vorkommen, was dem Wunsch widerspricht.
- **Wasserfall-Vorbereitung (A, B):** Es gibt keine Wasserfälle; das gehört zum Höhen-Update.
- **Zu laute Werte aus B und zu häufige Laute aus A:** Wind2 100, Wind1 100, Tiere 35–45, Frösche alle 7–16 s, Hammer alle 2,5–5 s.

---

## 2 Regeln, geprüfte Dateien, offene Entscheidungen

### 2.1 Einhaltung der Nutzerregel

- **Quellen:** nur Original-Dateien aus
  - `Projekt/audio` (= `E:/SteamLibrary/steamapps/common/RPG Maker MV/NewData/audio`)
  - `E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio`
- **Nicht verwendet:**
  - ExtraAssets/2000bgm
  - BaseResource_Compressed (nur nach Freigabe, siehe 2.3)
  - Beispielprojekte
- **Kopieren:** byte-gleich mit `fs.copyFileSync`, danach SHA-256 gegen die Quelle (Abschnitt 6.2). Es wird nichts erzeugt, geschnitten, gemischt oder umkodiert.
- **Abspielen nur über MV:** `AudioManager` und `WebAudio` mit volume, pitch und pan.
  - Blenden sind Lautstärke-Rampen auf dem Gain der MV-WebAudio-Objekte, genau wie MVs eigenes `fadeIn`/`fadeOut`.
  - Keine eigenen Audio-Knoten, keine Filter, kein zweiter AudioContext.
  - Alles hängt an `WebAudio._masterGainNode`. Damit ist alles in Tests stumm, und der Walkthrough nimmt es mit auf.
- **Tonhöhe:** BGM und BGS haben immer 100, weil MVs pitch-Setter einen laufenden Puffer neu startet. Nur Einzelklänge (SE) bekommen leichte Abwechslung.
- **Wortwahl:** Gegenüber dem Nutzer „Auswahl“ oder „Zuordnung“ sagen, nicht „Entwurf“.

### 2.2 Geprüft am 25.11.2026 (nur lesend)

- **Projekt-RTP:** Alle 528 Dateien in `Projekt/audio` sind SHA-256-gleich mit `NewData/audio`.
- **Vorhanden:** Jede hier genannte Datei existiert als .ogg und als .m4a, auch die Alternativen:
  - RTP, BGM: Field1, Field2, Town1, Town2, Ship2, Ship3, Castle2, Dungeon1–3
  - RTP, BGS: Night, Darkness, River, Drips
  - RTP, SE: Dog, Cat, Horse, Frog, Crow, Wolf, Hammer, Coin, Bell1, Bell3
  - BaseResource, BGM: 03_Fantasy_Forest, 03_Passage_of_Eternal_Times, 03_Ruin_Rummage, 03_Ice_Labyrinth, 03_The_Calm, 03_Adventurers, 03_Creeping_Darkness, 03_Snow_Town, Field3, Town3–Town8
  - BaseResource, BGS: Wind1–Wind4, Wave2, People1, People2, Fire1, Fire3, Clock
  - BaseResource, SE: Chicken
- **Keine Namensdoppel:** Kein Name kommt im selben Ordner in NewData und in BaseResource vor.
- **Loop-Tags:**
  - Die Originale (.ogg und .m4a) und die Compressed-Fassungen enthalten LOOPSTART und LOOPLENGTH. Geprüft an Battle1, Dungeon1, Town3, Town4, 03_Passage_of_Eternal_Times, Night, Theme2 und Field2.
  - Die v0.1-Cachedateien der HTML (ffmpeg, 64 kbit/s) haben keine Loop-Tags mehr. In der v0.1-HTML spielen Battle1 und Dungeon1 deshalb bei jeder Wiederholung ihr Intro.
- **Spieldaten:**

  | Was | Bestand |
  |---|---|
  | Innenräume (Map031–109) | 79: 8 Gasthäuser, 8 Läden, 8 Schmieden, 6 Ältestenhäuser, 49 Wohnhäuser |
  | Dungeons (Map300–307) | 8, Dungeon1–3 mit Vol 75 |
  | Tiere im Weltkern | 27 Hühner, 11 Hunde, 18 Katzen, 2 Pferde, dazu 17 Randkopien |
  | Lager-Feuerstellen (Kachel B 83) | 19, davon 14 mit Reisendem |
  | Brunnenkacheln | 4: B 75 in Lindenfeld, Kreuzweg und Felsenhall; B 147 in Frostwacht (Platzbrunnen). Bis zu den Kleinigkeiten vor dem Release stand in Frostwacht ein zweiter B 147 als Kram an einer Hauswand (Wanddeko aus `town_cozy.mjs`, dazu zwei Grabsteine B 151); dort stehen jetzt eine verschneite Kiste (B 144) bzw. zweimal Heu (B 185) |
  | Ortsteiche | Lindenfeld und Sylvenheim |
  | Wasserfälle | keine |
  | Schalter | 1–16 belegt, Schalter 30 frei |
  | Klang-Befehle in Ereignissen | keine BGM- oder BGS-Befehle; nur 132 (Boss-Kampfmusik), ME Inn/Fanfare1 und SE |

- **Tiere je Ort:**

  | Ort | Hühner | Hunde | Katzen | Pferde |
  |---|---|---|---|---|
  | Lindenfeld | 4 | 2 | 3 | – |
  | Möwenkap | 4 | 1 | 4 | – |
  | Sylvenheim | 5 | – | 2 | – |
  | Felsenhall | – | 2 | 1 | 2 |
  | Oase Sahir | 4 | – | 3 | – |
  | Frostwacht | 3 | 4 | – | – |
  | Moorwinkel | – | – | 3 | – |
  | Kreuzweg | 7 | 2 | 2 | – |

### 2.3 Offene Entscheidungen (fragt die Hauptsession)

1. **Klangquelle der Handy-HTML.** Die bisherige Neukodierung entfällt in jedem Fall, weil sie gegen die Regel verstößt und die Loop-Punkte löscht.
   - **(A) Original-.m4a unverändert:** regelkonform, HTML etwa 131 MiB. Für ältere Handys riskant (v0.1: 37,4 MiB).
   - **(B) Offiziell komprimierte Fassungen derselben Stücke** aus `dlc/BaseResource_Compressed/audio` für BGM, BGS und ME, SE bleiben original:
     - unverändert verwendet, Loop-Tags erhalten
     - HTML etwa 54 MiB
     - Dieser Ordner steht nicht in der erlaubten Liste. Deshalb ist eine ausdrückliche Freigabe nötig.
     - Entschieden: Der Nutzer hat B am 13.12.2026 freigegeben, nur für die kompakte Handy-HTML. Mit Theme5 (Nachbesserung 14.12.2026) gemessen: A 135,3 MiB, B 55,5 MiB.
   - **Empfehlung: B.** Bis zur Antwort baut `build_single.js` mit A. Vor einem Release muss die Entscheidung vorliegen.
2. **Hörprobe** (empfohlen, keine technische Abnahmebedingung). Die Auswahl ist nur geschätzt. Der Nutzer hört sie am besten im Editor an (Ereignisbefehl „BGM abspielen“ oder „BGS abspielen“ mit dem Vorschau-Knopf). Die Liste steht in Abschnitt 10.2. Austausch nur in den Tabellen von `klang.mjs`.

Sollte der Nutzer BaseResource doch ausschließen: Nur NewData verwenden und die Tabellen neu abstimmen. Dann gibt es weder Stimmen noch Kaminfeuer, Uhr oder Hühner, und Titel müssten mehrfach vorkommen.

---

## 3 Klangbild (= Tabellen in `klang.mjs`)

### 3.1 Lautstärke

- **Musik:** MV setzt `volume` linear um. Ziel draußen sind etwa −12,5 LUFS, wie Field1 mit 80 heute. Daraus folgt `Vol = 100 · 10^((−12,5 − LUFS)/20)`, höchstens 100.
  - Leise abgemischte Titel bleiben auch bei 100 ruhiger: 03_The_Calm, Town1, Town3, Town5, Town8, Town4. Das ist gewollt und Teil der Hörprobe.
- **Grundgeräusche:** etwa −25 bis −34 LUFS, also deutlich unter der Musik.
- **Innen:** Die Musik liegt 4,4 bis 6 dB tiefer. Der Raumton liegt etwa 4–10 dB darunter.
- **Abkürzungen:** RTP = Standard-RTP (schon im Projekt), BR = BaseResource (wird kopiert).

### 3.2 Gebiete

Zonen-Nr. 2–10, gleiche Reihenfolge wie im Raster.

| Nr. | key / Name | Biome (BIO) | BGM | Vol | Quelle | BGS | Vol | ≈ LUFS BGS | Zonen-Laute |
|---|---|---|---|---|---|---|---|---|---|
| 2 | `wiese` / Grünmark | MEADOW, HILLS | Field2 | 87 | RTP | Night (Grillen) | 45 | −30,9 | – |
| 3 | `wald` / Wald | FOREST | 03_Fantasy_Forest | 89 | BR | Wind4 (leises Rauschen) | 22 | −30,4 | – |
| 4 | `steppe` / Steppe | STEPPE | Field1 | 81 | RTP | Wind1 (weit, tief) | 70 | −28,5 | – |
| 5 | `wueste` / Wüste | DESERT | 03_Passage_of_Eternal_Times | 99 | BR | Wind4 (Sandwind) | 40 | −25,2 | – |
| 6 | `schnee` / Schneefeld | SNOW | 03_Ice_Labyrinth | 82 | BR | Wind2 (pfeifend) | 70 | −27,3 | Wolf |
| 7 | `taiga` / Nadelwald | TAIGA | Theme5 | 100 | BR | Wind2 | 45 | −31,1 | Wolf |
| 8 | `sumpf` / Sumpf | SWAMP | 03_The_Calm | 100 | BR | Night | 70 | −27,1 | Frosch, Krähe |
| 9 | `berg` / Gebirge | MOUNTAIN | 03_Adventurers | 100 | BR | Wind3 (kräftig, tief) | 50 | −25,6 | – |
| 10 | `schatten` / Schattenland | CURSED | 03_Creeping_Darkness | 79 | BR | Darkness (Dröhnen) | 20 | −27,2 | Krähe |

- **Neutral:** 0 = Binnenwasser (See, Fluss), 1 = `meer` (Meer, Flachwasser). Dort bleibt die aktive Zone.
- **Strand, Straßen, Brücken:** gehören über das Raster zum umgebenden Gebiet.
- **Schneefeld und Nadelwald** (Nachbesserung 14.12.2026): Sie teilten zuerst 03_Ice_Labyrinth, zwischen ihnen änderte sich nur die Lautstärke von Wind2. Weil jede Gegend anders klingen soll, spielt der Nadelwald jetzt Theme5 (BR, 103 s, Loop ab 13,8 s, Naht ohne Auffälligkeit, −13,1 LUFS, nach 3.1 Vol 107, also 100). Das Grundgeräusch Wind2 bleibt (nur Rampe 70 ↔ 45). `check.mjs` prüft, dass kein Gebiet und kein Ort seinen Titel mit einer anderen Zone teilt.
- **Gleiche BGS-Datei bedeutet nur eine Rampe:**
  - Night: Grünmark, Sumpf, Lindenfeld, Moorwinkel
  - Wind4: Wald, Wüste, Sylvenheim, Oase
  - Wind3: Gebirge, Felsenhall
  - Wind1: Steppe, Möwenkap (Restliste 15.12.2026)
  - Wind2: Schnee, Taiga, Frostwacht

### 3.3 Orte

Zonen-Nr. 11–18 in der Reihenfolge von `ctx.towns`: Lindenfeld, Möwenkap, Sylvenheim, Felsenhall, Oase Sahir, Frostwacht, Moorwinkel, Kreuzweg.

| Ort | BGM | Vol | Quelle | ≈ LUFS | BGS | Vol | Klänge im Ort (Abschnitt 3.7) |
|---|---|---|---|---|---|---|---|
| Lindenfeld | Town2 | 92 | RTP | −12,5 | Night | 35 | Brunnen, Gasthaustür, Schmiede, Teichfrösche, Hühner, Hunde, Katzen |
| Möwenkap | Town3 | 100 | BR | −15,6 | Wind1 (leiser, tiefer Seewind, ≈ −33,4 LUFS) | 40 | Brandung (Küste), Hafenglocke, Gasthaustür, Werft-Hammer, Hühner, Hund, Katzen |
| Sylvenheim | Town8 | 100 | BR | −14,2 | Wind4 | 15 | Gasthaustür, Teichfrösche, Hühner, Katzen |
| Felsenhall | Town7 | 89 | BR | −12,5 | Wind3 | 30 | Brunnen, Große Schmiede, Gasthaustür, Pferde, Hunde, Katze |
| Oase Sahir | Town5 | 100 | BR | −16,6 | Wind4 | 18 | Oasenquelle, Gasthaustür, Hühner, Katzen |
| Frostwacht | 03_Snow_Town | 89 | BR | −12,5 | Wind2 | 55 | Brunnen (Dorfplatz), Eisschmiede, Gasthaustür, Hunde, Hühner |
| Moorwinkel | Town1 | 100 | RTP | −15,7 | Night | 55 | Zonen-Laut Frosch, Gasthaustür, Katzen |
| Kreuzweg | Town4 | 100 | BR | −14,4 | People1 (Marktgemurmel) | 50 | Brunnen, Hühner, Hunde, Katzen. Die Gasthaustür-Schleife entfällt von selbst, weil sie dieselbe Datei wie der Grundklang nutzt |

- **Möwenkap** (Restliste 15.12.2026): Der Ort war zuerst ohne Grundgeräusch geplant, die Brandung sollte als Küstenschicht kommen. Die Küstenschicht reicht aber nur bis 8 Felder vom Ufer. Auf 1548 von 2170 zu Fuß erreichbaren Ortsfeldern (71,3 %) lief deshalb keine Schleife; im Spiel hatten 34 von 40 Stichprobenfeldern weder BGS noch Schicht. Jetzt läuft Wind1 mit 40 (≈ −33,4 LUFS, etwa so leise wie Night 35 in Lindenfeld, im Bereich aus 3.1). Gemessen: 0 von 2170 Feldern ohne Klang, im Spiel 0 von 40.
  - Nicht Wave2: Die Küstenschicht nutzt dieselbe Datei. Als Grundgeräusch hieße das nur eine Rampe, die Brandung wäre im ganzen Ort gleich laut und am Ufer nicht mehr lauter.

### 3.4 Schiff

- **Musik:** In `db.mjs` bekommen `boat`, `ship` und `airship` den Titel Ship2 mit Vol 81 statt Ship1 mit 80. Ship1 hat an der Loop-Naht eine starke Stufe (−13,9 dBFS) und fällt damit aus beiden Builds heraus. Alte Spielstände, die an Bord gespeichert wurden, nennen noch Ship1; das Plugin ersetzt den Titel beim Laden (4.9, Nachbesserung 14.12.2026).
- **Grundgeräusch an Bord:** Wave2 mit 45 (`FAHRZEUG.bgs`). Die Küstenschleife entfällt dann, weil sie dieselbe Datei nutzt.

### 3.5 Innenräume

**Grundregel je Raumart.** Die Musik ist der Ortstitel mit `round(Vol draußen × Faktor)`. Der Generator schreibt sie als Autoplay in die Innenkarte. Weil der Name gleich bleibt, startet nichts neu.

| Raumart | aus `typ` | Faktor | BGS (MV-Autoplay) | Kaminfeuer an jeder Feuerstelle | Laute |
|---|---|---|---|---|---|
| `gasthaus` | inn | 0,60 | People2 45 (≈ −22,7 LUFS) | Fire1 55 | – |
| `laden` | shop | 0,55 | People1 35 | – | Coin 18–24, alle 30–60 s |
| `schmiede` | smith | 0,55 | Fire3 28 (Esse) | – | Hammer-Serie (2–3 Schläge), 30–40, alle 6–12 s |
| `aeltester` | elder | 0,50 | Clock 40 (Uhr) | Fire1 50 (falls eine Feuerstelle da ist) | – |
| `wohnhaus` | home, chapel, big | 0,50 | still (leerer Name; stoppt das Außen-BGS) | Fire1 50 | – |
| `zelt` | nur über Ausnahme | 0,50 | Wind4 18 (Wind an der Zeltwand) | – | – |

Beispiel Lindenfeld (Town2 92): Gasthaus 55, Laden 51, Schmiede 51, Wohnhaus und Ältestenhaus 46. Bei Ortsmusik mit Vol 100: 60, 55, 55 und 50.

**Ausnahmen.** `Ort/typ` gilt für alle Häuser dieses Typs. `Ort#key` gilt für ein Schlüsselgebäude, mit `key` aus `town_plans3.mjs`. Die Ausnahme überschreibt die Grundregel feldweise; `raum` wählt eine andere Raumart.

| Schlüssel | Gebäude | Änderung |
|---|---|---|
| `Kreuzweg/inn` | Großes Rasthaus „Kreuzweg“ | People2 55 (vielbesucht) |
| `Sylvenheim/inn` | Rasthaus „Moosbett“ | People1 60 statt People2 |
| `Moorwinkel/inn` | Pfahlschänke | People1 60 statt People2 |
| `Frostwacht/inn` | Langhaus „Zum Bären“ | Kaminfeuer Fire3 25 statt Fire1 (großes Herdfeuer) |
| `Möwenkap/shop` | Fischmarkt und Vorräte | People1 50 |
| `Oase Sahir/shop` | Basarzelt | People1 50 |
| `Kreuzweg/shop` | Handelskontor | People1 50 |
| `Felsenhall/smith` | Große Schmiede | Fire3 35; Hammer 35–45, alle 5–10 s |
| `Kreuzweg/smith` | Waffenhändler | `raum: 'laden'` |
| `Oase Sahir/smith` | Klingenzelt | `raum: 'laden'` |
| `Sylvenheim/smith` | Stabschnitzer (keine Esse) | `raum: 'wohnhaus'` |
| `Moorwinkel/smith` | Reusenmacher (keine Esse) | `raum: 'wohnhaus'` |
| `Sylvenheim/elder` | Haus der Baumhüterin (keine Uhr im Baumhaus) | `raum: 'wohnhaus'` |
| `Moorwinkel/elder` | Hütte der Moormutter | `raum: 'wohnhaus'` |
| `Oase Sahir/elder` | Zelt der Sippenmutter | `raum: 'zelt'` |
| `Frostwacht/home` | alle Wohnhäuser in Frostwacht | Kaminfeuer Fire1 60 |
| `Lindenfeld#farmE` | Hof Sonnenfeld | Laute Chicken 12–18, alle 25–50 s |
| `Kreuzweg#stall` | Stallmeisterhaus | Laute Horse 16–22, alle 30–60 s |

**Kaminfeuer im Raum.** Die Formel stammt aus A: Das Feuer ist im ganzen Raum zu hören, nah am Herd lauter.
- Lautstärke: `vol · (0,6 + 0,4 · max(0, 1 − d/10))`
- Pan: `clamp((x_Feuer − x_Figur)/8, −1, 1) · 0,4`

**Wo die Feuerstellen sind:** `klang.mjs` sucht sie in den fertigen Kacheln der Innenkarte (Inside_B 139 auf Ebene 2 oder 3, unterer Teil von Ofen und Kamin). Heute ist das in jedem Gasthaus (9,3) und jedem Wohnhaus (W−2,3). Baut das Innenraum-Update (Punkt 4, nicht Teil dieser Aufgabe) Räume um, folgt der Klang automatisch der Kachel. `interiors.mjs` wird nicht geändert.

### 3.6 Dungeons

- **Musik exakt wie heute** (`content.mjs`):

  | Karte | Dungeon | BGM | Vol |
  |---|---|---|---|
  | 300 | Bienenhöhle | Dungeon1 | 75 |
  | 301 | Wurzelruine | Dungeon2 | 75 |
  | 302 | Alte Zwergenmine | Dungeon3 | 75 |
  | 303 | Sonnengrab | Dungeon1 | 75 |
  | 304 | Versunkener Tempel | Dungeon2 | 75 |
  | 305 | Eisgrotte | Dungeon3 | 75 |
  | 306 | Gezeitengrotte | Dungeon2 | 75 |
  | 307 | Schattenturm | Dungeon3 | 75 |

- **Unverändert:** die Boss-Befehle 132 (Battle2/Battle3, danach zurück zu Battle1).
- **Einzige Änderung:** `autoplayBgs = true` mit leerem Namen. Damit stoppt MV beim Betreten das Außen-BGS; sonst liefe der Wind in der Höhle weiter.
- **Keine neuen Klänge im Dungeon.** WeltKlang stoppt seine Schleifen beim Transfer.

### 3.7 Klangquellen

Die Abfallfunktion gilt überall:

`f(d) = 1` für `d ≤ kern`, `0` für `d ≥ radius`, sonst `(1 − (d − kern)/(radius − kern))²`

`d` ist die euklidische Entfernung in Feldern, gemessen von `$gamePlayer._realX/_realY` in Weltkoordinaten.

**Schleifen an Punktquellen** (nur auf der Welt). Pan = `clamp(dx/6, −1, 1) · 0,6`.

| Art | Datei | max. Vol | kern | radius | Anzahl | Herkunft der Position |
|---|---|---|---|---|---|---|
| `lagerfeuer` | Fire1 (BR) | 65 | 1 | 7 | 14 | `pois.mjs`, nur Lager mit Reisendem (Feuerstelle x+4, y+3). Lager ohne Reisenden sind kalt und still |
| `brunnen` | Drips (RTP) | 100 | 1 | 4 | 5 | Kacheln Outside_B 75 und 147 im Weltkern (Kachelsuche in `klang.mjs`) |
| `quelle` | River (RTP) | 40 | 4 | 8 | 1 | Oase Sahir, Mitte des Oasenteichs (`town_plans3.mjs`) |
| `gasthaus` | People1 (BR) | 40 | 1 | 5 | 8 | Feld vor der Gasthaustür (Hausdaten) |

**Wasser.** Abgetastet wird bei jedem neuen Feld in 17 × 17 Feldern um die Figur mit `$gameMap.regionId`, nur gültige Felder.

- Stärke: `i = min(1, Σ f(d) / Norm)` mit `kern` 1. Lautstärke: `vol · i`.
- Pan: gewichtetes Mittel von dx, geteilt durch 6, mal 0,5.

| Art | Datei | max. Vol | radius | Norm | Felder |
|---|---|---|---|---|---|
| `fluss` | River (RTP) | 65 | 8 | 10 | Region 13 (Bäche, Flüsse, unter Brücken) |
| `kueste` | Wave2 (BR) | 60 | 8 | 12 | Region 1 und 2 mit mindestens einem gültigen Nachbarfeld, das Land ist (Region nicht 1, 2, 12, 13). Ufer, auch vom Schiff aus |

**Einzelklänge an Punktquellen.** Gespielt wird über `AudioManager.playStaticSe`. Der Puffer je Datei wird wiederverwendet und nur einmal dekodiert. Pan = `clamp(dx/6, −1, 1) · 0,7`, Lautstärke = `5 + (Zufall im Bereich − 5) · f(d)` mit `kern` 1,5: bis 1,5 Felder voll, am Rand des Radius genau Vol 5 (Nachbesserung 14.12.2026; vorher `Zufall · f(d)`, dadurch fiel ein Huhn schon ab etwa 5 Feldern unter Vol 5 und entfiel).

| Art | SE | Vol | Abstand je Quelle (s) | radius | Art-Abstand (s) | Tonhöhe | Serie | Anzahl |
|---|---|---|---|---|---|---|---|---|
| `huhn` | Chicken (BR) | 20–28 | 12–30 | 8 | 8 | 92–108 | – | 27 |
| `hund` | Dog | 20–28 | 20–45 | 9 | 5 (bis zu den Kleinigkeiten vor dem Release 10) | 95–108 | 1–2 Bellen, 0,35 s | 11 |
| `katze` | Cat | 16–24 | 25–55 | 7 | 12 | 95–110 | – | 18 |
| `pferd` | Horse | 20–28 | 30–60 | 10 | 20 | 95–105 | – | 2 |
| `teich` | Frog | 16–24 | 12–25 | 9 | 8 | 90–110 | – | je gebautem Ortsteich (heute 2) |
| `schmiede` | Hammer | 28–36 | 10–20 | 10 | 8 | 96–104 | 2–3 Schläge, 0,5 s | 4: Lindenfeld, Möwenkap (Werft), Felsenhall, Frostwacht |
| `hafen` | Bell1 | 14–20 | 60–120 | 14 | 60 | 90–95 | – | 1 (Liegeplatz `ctx.shipHome`) |

**Zonen-Laute** (ohne Position). Pan zufällig ±0,7.

| Zone | SE | Vol | Abstand (s) | Tonhöhe |
|---|---|---|---|---|
| `schnee` | Wolf | 10–16 | 80–160 | 90–100 |
| `taiga` | Wolf | 10–16 | 90–180 | 90–100 |
| `sumpf` | Frog | 16–24 | 12–25 | 90–110 |
| `sumpf` | Crow | 12–18 | 45–90 | 85–100 |
| `schatten` | Crow | 14–20 | 30–60 | 85–100 |
| `ort:Moorwinkel` | Frog | 16–24 | 12–28 | 90–110 |

**Gesprächsklang des Huhns.** Beim Ansprechen spielt das Huhn jetzt `Chicken 60` (`town_cozy.mjs:169`), so wie Hund, Katze und Pferd ihren Laut spielen.

### 3.8 Schutz gegen Nerven

- **Schleifen:**
  - höchstens 3 gleichzeitig, die lautesten zuerst
  - gleiche Datei wird zusammengefasst; die lauteste Quelle bestimmt Lautstärke und Pan
  - eine Schleife entfällt, wenn ihre Datei gerade als BGS läuft (`AudioManager._currentBgs.name`), zum Beispiel Gasthaustür in Kreuzweg oder Küste an Bord
- **Einzelklänge:**
  - Zwischen zwei Einzelklängen liegen mindestens 2,5 s.
  - Je Art gilt der Art-Abstand, und jede Quelle hat ihren eigenen Zufallsabstand.
  - Erster Laut (Nachbesserung 14.12.2026, Kleinigkeiten vor dem Release): Eine Punktquelle (Tier, Schmiede, Hafenglocke) plant ihren ersten Laut 1–2 s nach dem ersten Auftauchen (`REGELN.erstLaut`, bis zu den Kleinigkeiten 1–5 s), danach gilt ihr eigener Abstand. Vor dem 14.12.2026 lag der erste Laut zufällig innerhalb des Abstands (je nach Art 10–120 s); wer vorbeiging, war längst weiter, und der Plan verfiel. Zonen- und Raumlaute planen ihren ersten Laut weiter innerhalb ihres Abstands.
  - Gesperrt (Kleinigkeiten vor dem Release): Ist ein Laut fällig, sperren aber die 2,5 s oder der Art-Abstand, kommt er dran, sobald die Sperre endet (im nächsten Pflegetakt danach). Vorher erst 0,5–1,5 s später; bis dahin kam oft ein anderer Laut dazwischen.
  - Anlass: In Frostwacht war der Hund an der Eisschmiede (287,158) beim Vorbeigehen auf dem Hauptweg kaum zu hören (Prüfrunde 5: 1 von 6 Durchgängen). Man ist dort 4,7 s in seinem Radius; drei andere Hunde hielten die gemeinsame Art-Sperre (10 s), die Eisschmiede die 2,5-s-Pause. Gemessen im Spiel mit derselben Strecke (Teleport auf 300,150, 3 s, Hauptweg hin und zurück im Gehtempo): vorher 3 von 18 Durchgängen (je 6: 1, 0, 2), in einer zweiten Messung am selben Tag 6 von 18 (1, 3, 2; frühere Messungen derselben Strecke 4 von 18 und 2 von 12), jetzt in beiden Messungen 18 von 18 (je 6: 6, 6, 6; Art-Abstand Hund 5 s, erster Laut 1–2 s, Wiederholung zum Sperrende; Nachmessungen vom 22.12.2026, alter Stand mit Daten und Plugin von vor den Kleinigkeiten). Der Hund bellt jetzt meist aus 2,8–5,7 Feldern Abstand (33 von 36 Durchgängen, sonst aus 6,0–6,3). Die Zahl „vorher 5 von 18“, die hier zuerst stand, ließ sich keiner Messung zuordnen. Nebenwirkung bei der Ankunft in einem Ort (30 s stehen): gleich viele Laute (zwei Messungen mit je zwei Ankünften je Ort, 15. und 22.12.2026: Lindenfeld 2–3, Frostwacht 6–7, vorher wie nachher), der erste nach 1,2–2,1 statt 1,3–4,3 s, kleinster Abstand weiter 2,5 s.
  - Kein Schwall: Die 2,5 s zwischen zwei Einzelklängen und der Art-Abstand gelten auch für die ersten Laute.
  - Innerhalb des Radius liegt ein Laut nie unter Vol 5 (3.7). Wäre er trotzdem zu leise, wird er nach 1 s erneut versucht; der Termin verfällt nicht.
- **Keine Einzelklänge**
  - bei offenem Textfenster (`$gameMessage.isBusy()`)
  - während eines laufenden, nicht parallelen Ereignisses (`$gameMap.isEventRunning()`)
  - bei Transfer und Szenenwechsel
  - im Fahrzeug
  - während der Pause
  - wenn der SE-Regler auf 0 steht
- **ME** (Übernachten mit „Inn“, Fanfare): Schleifen und der aktuelle BGS werden auf 35 % gedämpft und danach zurückgeholt. Beide folgen gemeinsam mit einer Rampe von 0,3 s (`duckSek`), die im Bild des ME-Beginns bzw. -Endes startet (Nachbesserung 3, 15.12.2026; vorher folgten die Schleifen erst im nächsten Pflegetakt, gemessen 45 ms später mit 0,15 s). Gedämpft wird nur der aktuelle BGS (`AudioManager._currentBgs`), nicht ein von MV oder einem Ereignis ausgeblendeter, und in der Pause gar nichts. Ein BGS, der während des ME startet (Tür ins Gasthaus gleich nach dem Übernachten, Kartenwechsel), startet gleich gedämpft. Einzelheiten in 4.5.
- **Optionen:** Schleifen folgen dem BGS-Regler, Einzelklänge dem SE-Regler. Steht ein Regler auf 0, wird für ihn nichts angelegt.

---

## 4 Plugin `Projekt/js/plugins/WeltKlang.js`

ES5 wie `WeltNahtlos.js`, Kopfzeilen und Kommentare auf Deutsch in ASCII (ae, oe, ue), MV 1.6.3.

### 4.1 Einbindung

- **Eintrag in `plugins.js`** direkt nach `WeltKampfhintergrund`, also nach `WeltNahtlos`. `gen_world.mjs` legt ihn an, falls er fehlt (siehe 5.2):
  `{"name":"WeltKlang","status":true,"description":"Gebietsmusik und Umgebungsgeraeusche (braucht WeltNahtlos)","parameters":{"Pausenschalter":"30","Protokoll":"300"}}`
- **Parameter:**
  - `Pausenschalter`: Ist der Schalter AN, ruhen Gebietsmusik, Schleifen und Laute. Für spätere Zwischensequenzen.
  - `Protokoll`: Länge des Test-Protokolls.
- **Aufbau der Datei:**
  1. reine Funktionen, die auch in Node für `klang_sim.mjs` laufen: `entscheide`, `abfall`, `zoneNrBei`, `zoneOderNahe`
  2. `if (typeof Scene_Map === 'undefined') return;`
  3. alles mit MV-Bezug, erst danach `PluginManager.parameters(...)`

### 4.2 Daten laden

```js
var _ldb = DataManager.loadDatabase;
DataManager.loadDatabase = function() { _ldb.call(this); this.loadDataFile('$dataWeltKlang', 'WeltKlang.json'); };
var _idl = DataManager.isDatabaseLoaded;
DataManager.isDatabaseLoaded = function() { return _idl.call(this) && !!window.$dataWeltKlang; };
```

- **Warum nicht `_databaseFiles`:** Der Kampf- oder Ereignistest des Editors würde sonst `Test_WeltKlang.json` suchen.
- **Handy-HTML:** Der vorhandene Patch von `loadDataFile` liest die eingebettete Datei. `assets.js` nimmt alle `data/*.json` mit. Die Windows-Version kopiert sie ebenfalls.
- **Prüfung beim ersten Kartenstart:** `version === 1` und Rasterlänge 15 625. Sonst Notbetrieb (4.12).
- **Fehlende Datei:** Das ist ein Build-Fehler. `check.mjs` meldet ihn, beide Builds brechen mit `FEHLEN: data/WeltKlang.json` ab, solange das Plugin in `plugins.js` an ist (`assets.js` → `collect().fehlen`; 6.3–6.5, 7.2).
- **Fehlt sie trotzdem** (Nachbesserung 3), startet das Spiel im Notbetrieb (4.12), statt mit „Failed to load“ anzuhalten:
  - Ein Hook vor `DataManager.checkError` nimmt einen Ladefehler von `WeltKlang.json` zurück (`_errorUrl = null`) und setzt `$dataWeltKlang = { fehlt: true }`. Das betrifft die Windows-Fassung (Netzfehler) und die Handy-HTML (Datei nicht eingebettet: ihr `loadDataFile`-Patch setzt `_errorUrl` sofort).
  - ~~Liefert ein Server 404, meldet MV keinen Fehler. Nach 5 s gilt die Datei dann als fehlend (nur im Browser-Test mit eigenem Server).~~ Restliste 15.12.2026: MVs `onload` wertet eine Antwort ab Status 400 nicht aus und meldet auch keinen Fehler; ebenso bei abgebrochener Anfrage (`onabort`) und bei unlesbarem JSON (die Ausnahme in `onload` hätte MV sogar angehalten). `loadDatabase` fängt darum die Anfrage für `WeltKlang.json` (`XMLHttpRequest.prototype.send` nur während dieses einen `loadDataFile`-Aufrufs umgehängt) und hängt sich an `onload`, `onabort` und `ontimeout`: HTTP-Fehler, Abbruch, Zeitüberschreitung und unlesbare Datei setzen sofort `$dataWeltKlang = { fehlt: true, grund }`. Den Grund nennt die Meldung des Notbetriebs.
  - Bleibt die Anfrage ganz ohne Antwort (oder kam keine Anfrage zustande), gilt die Datei wie bisher nach 5 s als fehlend.
  - Gemessen (stummer Headless-Chrome, Zeit bis zum Titelbild, mit vorhandener Datei 2,85–2,95 s): 404 vorher 7,86 s, jetzt 2,92 s; abgebrochene Anfrage 7,83 → 2,86 s; unlesbares JSON vorher Halt mit „SyntaxError“, jetzt 2,89 s; Netzfehler 2,88 → 2,85 s; file:// ohne Datei 3,25 → 3,33 s; Handy-HTML ohne eingebettete Datei 3,42 → 3,21 s (gebaute HTML per file://); Anfrage ohne Antwort 7,82 → 7,80 s. Alle Fälle enden ohne Fehlerbild im Notbetrieb mit Field1.
  - MV merkt sich nur den ersten Ladefehler. Kam hinter dem zurückgenommenen ein zweiter (eine echte MV-Datei fehlt auch), meldet `isDatabaseLoaded` ihn nach 20 s doch.
  - Gemessen: vorher hielt das Spiel bei Netzfehler und bei fehlender Einbettung mit „Failed to load: data/WeltKlang.json“ an. Jetzt erreicht es in allen drei Fällen (Netzfehler, Handy-Patch, 404) den Titel und spielt auf der Welt Field1.

### 4.3 Zustand

Der Zustand ist flüchtig und steht nicht im Spielstand. Bei neuem Spiel und nach dem Laden wird er zurückgesetzt.

`S = { bild, zone, kand, n, seit, vorher, feld, swapBild, blendeBis, merk, landen, nachLaden, erzwingen, aus, wasser, schichten, auslaeufer:{bgm,bgs}, wartet:{bgm}, faellig, lautFrei, artFrei, serie, raum, duck, geduckt }`

- `S.duck`: 0,35 während eines ME, sonst 1. `S.geduckt`: der gedämpfte BGS-Puffer (4.5, Nachbesserung 3).

- `S.bild`: eigener Bildzähler. Er zählt nur, solange die Kartenszene aktiv ist, und ruht also im Menü und im Kampf. Alle Zeiten der Spiellogik laufen über ihn.
- Ausläufer werden über `setTimeout` gestoppt (Echtzeit). Das funktioniert auch im Menü.

### 4.4 Zonen und Hysterese

- **Zone der Figur:** `zoneNrBei(D, wx, wy)` liest das Raster bei `floor(wx/8), floor(wy/8)`, auf 0–124 begrenzt. `wx, wy` kommen aus `WeltNahtlos.worldPos()`; ein Teilkartenwechsel ändert daran nichts.
- **Neutral:** 0 (Binnenwasser) und 1 (`meer`). Dort bleibt die aktive Zone, und der Zähler ruht.
- **`zoneOderNahe`:** Nach Transfer, Landung oder Laden in einer neutralen Zelle wird in Ringen bis 4 Zellen die häufigste Landzone gesucht (bei Gleichstand die kleinste Nummer). Gibt es keine, gilt `wiese`.

**Entscheidung je neuem Feld.** Sie läuft nur zu Fuß, ohne laufendes Ereignis, ohne Pause, nach Ende der Blende (`S.bild ≥ S.blendeBis`) und frühestens 2 Bilder nach einem Teilkartenwechsel. Steht ein Kandidat an, aber Mindestdauer oder Blende sperren noch, wird alle `pruefBilder` (30) mit `istSchritt = false` erneut geprüft.

```js
// rein, ohne MV (auch in Node fuer klang_sim.mjs). z = {zone, kand, n, seit, vorher}; neu = Zonen-Nr. am neuen Feld
WeltKlang.entscheide = function(z, neu, istSchritt, bild, R, info) {
    if (info.neutral(neu)) return false;                                   // Wasser: Zaehler ruht
    if (neu === z.zone) { z.kand = -1; z.n = 0; return false; }
    if (istSchritt) { if (neu === z.kand) z.n++; else { z.kand = neu; z.n = 1; } }
    else if (neu !== z.kand) return false;
    var rein = info.istOrt(neu), raus = info.istOrt(z.zone);
    var noetig = rein ? R.schritteOrtRein : raus ? R.schritteOrtRaus : R.schritteGebiet;
    if (neu === z.vorher && bild - z.seit < R.rueckkehrSek * 60 / info.zeitraffer) noetig *= 2;   // Rueckkehrsperre
    if (z.n < noetig) return false;
    if (!rein && bild - z.seit < R.mindestSek * 60 / info.zeitraffer) return false;              // Mindestdauer, Ort betreten ausgenommen
    z.vorher = z.zone; z.zone = neu; z.kand = -1; z.n = 0; z.seit = bild;
    return true;
};
```

Werte in `REGELN`:

| Regel | Wert |
|---|---|
| Gebiet zu Gebiet | 8 Felder |
| Ort betreten | 3 Felder; die Ortszone ist eine Zelle größer, die Ortsmusik setzt also kurz vor dem Baumkranz ein |
| Ort verlassen | 6 Felder |
| Mindestdauer | 10 s seit dem letzten Wechsel, außer beim Betreten eines Orts |
| Rückkehrsperre | Wer innerhalb von 30 s in die gerade verlassene Zone zurückgeht, braucht doppelt so viele Felder |

Nach dem Wechsel: `anwenden(art)` setzt BGM und BGS der neuen Zone. `art` ist `'ort'`, wenn alte oder neue Zone ein Ort ist, sonst `'gebiet'`.

### 4.5 Musik und BGS wechseln

MV kann nicht überblenden. `playBgm` mit neuem Namen stoppt sofort (`rpg_managers.js:1175–1194`), und `fadeOutBgm` leert `_currentBgm` (`1251–1256`). Deshalb wird der alte Puffer abgekoppelt und klingt allein aus. Der AudioManager kennt sofort den neuen Titel als aktuellen. Damit sind Speichern, Kampfbeginn und `saveBgm` in jedem Moment richtig.

```js
// Geplante Huellkurve je Puffer: letztes Segment {g, t0, v0, t1, v1}, linear von v0 nach v1, danach v1 (g: Gain-Knoten, fuer den es gilt)
function planWert(buf, t) {
    var p = buf._wkPlan;
    if (!p || p.g !== buf._gainNode) return buf._volume * faktor(buf);
    if (t >= p.t1) return p.v1;
    if (t <= p.t0) return p.v0;
    return p.v0 + (p.v1 - p.v0) * (t - p.t0) / (p.t1 - p.t0);
}
function planSetzen(buf, t0, v0, t1, v1) { buf._wkPlan = { g: buf._gainNode, t0: t0, v0: v0, t1: t1, v1: v1 }; }
function faktor(buf) { return buf && buf._wkGeduckt && !kaputt && S && S.duck < 1 ? S.duck : 1; }   // ME-Daempfung des markierten BGS
function ansetzen(buf, g, t, von) {                     // neues Segment ab t beim Wert von (Nachbesserung 4)
    g.cancelScheduledValues(t);
    if (buf._wkErstG === buf._gainNode && t > buf._wkErst) g.linearRampToValueAtTime(von, t);   // Knoten aelter als t: Rampenende
    else g.setValueAtTime(von, t);                      // im selben Moment angelegt: leere Zeitleiste, Rampe begaenne bei 1
}
function rampe(buf, ziel, sek, merken) {               // Lautstaerke-Rampe wie MVs fadeIn/fadeOut
    if (!buf) return;
    var ctx = WebAudio._context, g = buf._gainNode && buf._gainNode.gain;
    if (!ctx || !g) { if (merken) buf._volume = ziel; return; }   // noch nicht gestartet: _volume gilt beim Start
    var t = ctx.currentTime, von = planWert(buf, t), bis = t + Math.max(0.02, sek);   // nie gain.value
    if (merken) buf._volume = ziel;
    ansetzen(buf, g, t, von); g.linearRampToValueAtTime(ziel, bis);
    planSetzen(buf, t, von, bis, ziel);
}
function duckMarke(buf) {                               // BGS startet waehrend eines ME: gleich gedaempft
    if (!buf || !(S.duck < 1) || S.pausiert) return;
    if (S.geduckt && S.geduckt !== buf) S.geduckt._wkGeduckt = false;
    buf._wkGeduckt = true; S.geduckt = buf;
}
function duckPflege() {                                 // jedes Bild und bei jedem Kartenstart
    var am = AudioManager, b = am._bgsBuffer, g = S.geduckt;
    var aktuell = b && am._currentBgs && am._currentBgs.name ? b : null;   // nicht ein ausgeblendeter BGS
    var soll = S.duck < 1 && !S.pausiert ? aktuell : null;
    if (g === soll) return;
    if (g) { g._wkGeduckt = false; S.geduckt = null; if (g === aktuell) rampe(g, g._volume, D.regeln.duckSek, false); }
    if (soll) { soll._wkGeduckt = true; S.geduckt = soll; rampe(soll, soll._volume * S.duck, D.regeln.duckSek, false); }
}
function abkoppeln(kanal, sek) {                        // alten Puffer loesen, er klingt allein aus
    var am = AudioManager, buf = kanal === 'bgm' ? am._bgmBuffer : am._bgsBuffer;
    if (!buf) return;
    if (kanal === 'bgm') { am._bgmBuffer = null; am._currentBgm = null; } else { am._bgsBuffer = null; am._currentBgs = null; }
    auslaeuferStopp(kanal);                             // hoechstens ein Auslaeufer je Kanal
    if (!(sek > 0) || !buf.isPlaying()) { buf.stop(); return; }
    rampe(buf, 0, sek, false); S.auslaeufer[kanal] = buf;
    setTimeout(function() { if (S.auslaeufer[kanal] === buf) auslaeuferStopp(kanal); }, sek * 1000 + 100);
}
function setzeKanal(kanal, soll, art) {
    var am = AudioManager, bgm = kanal === 'bgm', t = D.regeln.blende[art][kanal];   // t = [aus, ein, rampe]
    var ist = bgm ? am._currentBgm : am._currentBgs, buf = bgm ? am._bgmBuffer : am._bgsBuffer;
    var merk = bgm ? S.merk : null; if (bgm) { S.merk = null; S.wartet.bgm = null; }
    if (!soll || !soll.name) { abkoppeln(kanal, t[0] || 0.4); return; }
    if (ist && buf && ist.name === soll.name) {         // gleicher Titel: kein Neustart, nur Lautstaerke
        var ziel = (bgm ? am._bgmVolume : am._bgsVolume) * soll.volume / 10000, p = buf._wkPlan;
        buf._volume = ziel;
        // nur rampen, wenn sich das Ziel (mit ME-Daempfung) wirklich aendert: nach Laden, Menue und Tuer bleibt die Spur unberuehrt
        if (buf._gainNode && !(p && p.g === buf._gainNode && Math.abs(p.v1 - ziel * faktor(buf)) < 1e-4)) rampe(buf, ziel * faktor(buf), t[2], false);
        ist.volume = soll.volume; return;
    }
    if (bgm && am._meBuffer) { am.playBgm(soll, 0); return; }        // ME laeuft: MV startet den Titel nach dem ME
    var pos = merk && merk.name === soll.name ? (merk.pos || 0) : 0;  // Fortsetzen an gemerkter Stelle
    abkoppeln(kanal, t[0]);
    if (bgm && MOBIL && t[0] > 0) { S.wartet.bgm = { a: soll, pos: pos, ein: t[1], ab: S.bild + Math.ceil(t[0] * 60) }; return; }
    starte(kanal, soll, pos, t[1]);
}
function starte(kanal, a, pos, ein) {
    var am = AudioManager;
    if (kanal === 'bgm') am.playBgm(a, pos); else am.playBgs(a, 0);
    var buf = kanal === 'bgm' ? am._bgmBuffer : am._bgsBuffer;
    if (kanal === 'bgs') duckMarke(buf);                // laeuft ein ME: gedaempft starten
    if (buf && ein > 0 && !(kanal === 'bgm' && am._meBuffer)) buf.fadeIn(ein);   // MV: wartet selbst aufs Laden
    S.blendeBis = Math.max(S.blendeBis, S.bild + Math.ceil(Math.max(ein, 0.5) * 60));
    protokoll({ art: kanal, name: a.name, vol: a.volume });
}
```

- **Hüllkurven-Plan** (Nachbesserung 3, 15.12.2026; ersetzt den früheren Rampen-Schutz an `updateBufferParameters` und die 50-ms-Regel `_wkKnoten`): Jeder MV-Puffer trägt sein zuletzt geplantes Segment `_wkPlan`. `rampe()`, `fadeOut` und der `volume`-Setter starten beim geplanten Wert `planWert(buf, t)`, nie bei `gain.value`.
  - **Warum:** `gain.value` meldet einen neuen Wert erst nach dem nächsten Renderblock, ein frischer Knoten bis dahin den Grundwert 1. Gemessen in Chrome 159 waren das 10 bis 170 ms, je nach Audiopuffer des Geräts.
  - **Was die 50-ms-Regel falsch machte:** Sie startete jede Rampe in den ersten 50 ms nach dem Anlegen eines Knotens bei 0 und zog damit Klänge herunter, die MV ohne Einblendung startet.
    - Laden eines Spielstands, bei dem die Dekodierung von BGM und BGS kurz vor `Scene_Map.start` endet: BGM und BGS fielen auf 0 % des Ziels (gemessen mit erzwungenem Vorlauf 0 ms; bei 30 ms und bei natürlichem Laden blieb es bei 100 %). Jetzt bleiben beide in allen Fällen bei 100 %.
    - Rampe im selben Bild wie `play()`: Sprung auf 0 (3 von 3 Versuchen, BGM und BGS). Jetzt läuft sie vom geplanten Wert zum Ziel.
  - **Hooks an `WebAudio.prototype`** (immer aktiv, auch im Notbetrieb). Sie pflegen den Plan zusammen mit `rampe()`:

    | Hook | Verhalten |
    |---|---|
    | `_createNodes` | Knoten mit dem geplanten Startwert anlegen: bei vorgemerkter Einblendung (`_wkEinblenden`) 0, sonst `_volume · faktor` (ME-Dämpfung). MVs Aufruf sieht dafür kurz dieses `_volume`. Danach auch der Grundwert `gain.value = start` (Kleinigkeiten vor dem Release, siehe Startblitz). Kommt im selben Ablauf kein `fadeIn`, stellt ein Microtask den Knoten auf das Ziel |
    | `fadeIn` | Geladen: alte Automation löschen (MV tut das nicht), dann von 0 auf `_volume · faktor`. Vor dem Laden mit vorgemerktem Start (`_autoPlay`): `_wkEinblenden` setzen, dann MVs `fadeIn`, das aufs Laden wartet |
    | `fadeOut` | Vom geplanten Wert auf 0. MV sprang zuerst auf `_volume`, bei ME-Dämpfung also auf voll. Die Dämpfungsmarke fällt weg |
    | `volume` (Setter) | `_volume` setzen. Läuft eine Blende zu einem hörbaren Ziel, wird sie mit dem neuen Ziel bis zu ihrem Ende geführt. Sonst zöge MVs `fadeIn`-Rampe am Ende auf den alten Zielwert zurück (MV-Fehler, etwa wenn man direkt nach dem Ortswechsel ein Haus betritt oder am Optionsregler dreht). Eine Ausblendung läuft weiter: nur ein Plan aus dem `fadeOut`-Hook, markiert mit `_wkPlan.aus` (Kleinigkeiten vor dem Release). Vorher galt jeder Plan mit Endwert 0 als Ausblendung, auch eine Einblendung oder Rampe auf 0 bei Musik- oder Umgebungsregler 0; zog man den Regler im Optionsmenü in dieser Zeit hoch, blieb der Klang bis zum Schließen des Menüs still (gemessen über die Schattenspur: Field1 und Wind1 blieben bei 0 statt 0,81 bzw. 0,70). Jetzt erreichen beide das neue Ziel, eine echte Ausblendung (`fadeOutBgm`) bleibt bei 0 (T19 g2). Ohne Blende wird sofort gesetzt; bei vorgemerkter Einblendung nur `_volume` |
    | `stop` | Merker `_wkEinblenden` löschen |
    | `AudioManager.stopMe` (davor) | Setzt MV die Musik nach dem ME mit `play` und `fadeIn` fort (Puffer schon geladen), wird vorher der Merker gesetzt |

- **Startblitz** (Nachbesserung 3): Ohne Merker legte MV den Knoten mit `_volume` an, erst das folgende `fadeIn` setzte 0. Rendert der Audio-Thread dazwischen einen Block, setzt der Klang für einen Augenblick mit voller Lautstärke ein.
  - Gemessen mit 3 ms Verzögerung zwischen Start und `fadeIn` (Belastungsprobe, damit sicher ein Renderblock dazwischen fällt), über die ersten 4 Renderquanten (10,7 ms) nach dem Start: vorher 16 von 42 Starts mit Einblendung bei 100 % des Ziels (Ortsmusik nach einem ME, Raumton und Grundgeräusch nach der Gasthaustür), jetzt 0 von 42 über 10 %.
  - Der Merker wird gesetzt, bevor MV den Knoten anlegt: vom `fadeIn`-Hook vor dem Laden (`starte`, `neueSchicht`, MVs `replayBgm`/`replayBgs`) und vom `stopMe`-Hook. Starts ohne Einblendung bleiben unverändert.
  - **Grundwert** (Kleinigkeiten vor dem Release, Befunde 1 und 9 der Prüfrunden 4 und 5): MVs `_createNodes` setzt nur `setValueAtTime`, der Grundwert `gain.value` des Knotens blieb 1. Kann der Audio-Thread die Zeitleiste im ersten Block nicht lesen (Chromes Try-Lock) oder ist sie kurz leer (der `fadeIn`-Hook ruft im selben Takt `cancelScheduledValues`), rechnet Chrome mit dem Grundwert: ein Quantum mit Faktor 1, auch über dem Ziel. Einmal bei einem gewöhnlichen Zonensprung gemessen (Wind2, 1 von 498 Starts unter voller Messhülle). Der Hook setzt deshalb nach MVs Aufruf auch `gain.value = start` (0 bei Einblendungen). Belastungsprobe im Spiel (12 ms Pause direkt nach dem ersten `cancelScheduledValues` eines frisch verbundenen Knotens, 10 ME-Fortsetzungen, 8 Gasthaustüren hin und zurück, 10 Zonensprünge, zusammen 63 Starts mit Einblendung; erste 4 Renderquanten über die Schattenspur): vorher 62 von 63 Starts mit Blitz (z. B. Town2 nach dem ME: erste Blöcke 1,0 bei Ziel 0,92; ohne Blitz nur River mit Ziel 0,022), jetzt 0 von 63 (erste Blöcke 0, dann die Rampe). Stumm geprüft mit T19 e2; mit dem Plugin davor 25 von 25 Starts mit Blitz.
- **ME-Dämpfung** (Nachbesserung 3): Gedämpft wird nur der aktuelle BGS (`AudioManager._currentBgs` gesetzt, also nicht einer, den MV oder ein Ereignis mit `fadeOutBgs` ausblendet) und in der Pause nichts.
  - Der gedämpfte Puffer ist markiert (`_wkGeduckt`, `S.geduckt`). Nur er wird zurückgeholt, und nur solange er der aktuelle ist. MVs eigene Lautstärke-Aufrufe halten die Dämpfung über `faktor()` ein.
  - Ein BGS, der während eines ME startet, startet gleich gedämpft: `starte` und der Raumton nach der Tür in `kartenStart` rufen `duckMarke`, `kartenStart` ruft außerdem `duckPflege`.
  - Gemessen vorher: Pause, `fadeOutBgs` und dann ein ME holten das BGS zurück (0,35 nach dem ME). `fadeOutBgs` während des ME sprang zuerst auf 0,35 statt vom gedämpften Wert 0,122 auszublenden. Raumton und Wald-BGS, die während des ME starteten, liefen ungedämpft (0,45 bzw. 0,22). Jetzt: still, Ausblendung ab 0,123, gedämpft 0,157 bzw. 0,077.
- **Rampe ohne `cancelAndHoldAtTime`** (Nachbesserung 15.12.2026): Die erste Umsetzung hielt den Wert mit `cancelAndHoldAtTime`. Chrome bricht damit bei Rampen im 100-ms-Takt immer wieder auf 0 ein. Gemessen über eine Schattenspur mit Analyser fielen im Stand das Kaminfeuer in Gasthaus und Wohnhaus, das Lagerfeuer und der Brunnen etwa einmal je Sekunde für etwa 0,3 s aus, beim Vorbeigehen auch die Brandung am Lagerfeuer. Küste (Wave2) und Stimmen an der Gasthaustür (People1) zeigten im Stand keinen Einbruch, der Fluss wurde nicht gemessen. Die Windows-Laufzeit (Chromium 65) kennt `cancelAndHoldAtTime` auch. Es gilt deshalb der Weg oben mit `cancelScheduledValues` und einem neuen Startpunkt, seit Nachbesserung 4 über `ansetzen()` (nächster Punkt).
- **Neues Segment mit Rampenende** (Nachbesserung 4, 15.12.2026): `ansetzen(buf, g, t, von)` verwirft das Geplante ab t und setzt den Startpunkt als Rampenende `linearRampToValueAtTime(von, t)`, wenn der Knoten älter als t ist (`_wkErst`, gemerkt in `_createNodes` nach MVs Aufruf, damit nie früher als MVs `setValueAtTime`), sonst wie bisher mit `setValueAtTime(von, t)`. Grund: Chrome rechnet ein `setValueAtTime` bei t erst ab Abtastwert ceil(t · 48000). `currentTime` ist ein Blockanfang F/48000, und F/48000 · 48000 liegt durch Rundung bei etwa 6 % der Blockanfänge knapp über F, gehäuft in den ersten zwei Dritteln jeder Zweierpotenz der Audiozeit (z. B. 256–350 s, keine von 350 bis 512 s). Dann galt für den Wert F noch das letzte Ereignis davor, nach `cancelScheduledValues` also der Startwert der vorigen Rampe: ein einzelner Ausreißer, wenn diese Rampe noch lief. Hinkt der Hauptthread einen Block hinterher, verschiebt Chrome neue Ereignisse an den nächsten Blockanfang; der Ausreißer lag dann bei F + 128. Ein Rampenende bei t nähert der Wert F dagegen stetig an. Auf leerer Zeitleiste (Knoten im selben Moment angelegt) begänne eine Rampe beim Grundwert 1 des Knotens, deshalb dort `setValueAtTime`. Das gilt für `rampe()` und die Hooks an `fadeIn`, `fadeOut` und den `volume`-Setter, dort auch beim Sprung (er hält so eine genau bei t endende Rampe). Gemessen im Spiel auf Schattenspuren mit AudioWorklet, jeder Wert gegen seine Nachbarn (Gehen an Lagerfeuer, Brunnen und Fluss, Dauerpflege, Testpuffer mit `rampe`, `volume`, `fadeOut`, `fadeIn` und gemischt): vorher 379 Ausreißer in 135,1 Mio. Werten bei 376 kritischen Neuplanungen, 369 genau am Blockanfang einer Neuplanung und 10 einen Block danach (z. B. Lagerfeuer beim Gehen 0,114 zwischen 0,181 und 0,181; `fadeIn` 0,904 zwischen 0,759 und 0,0001). Jetzt 0 in 137,0 Mio. Werten bei 291 kritischen Neuplanungen (Gehen 24, Dauerpflege 16, `rampe` 114, `volume` 27, `fadeOut` 42, `fadeIn` 16, gemischt 52). Offline (T19 h2) an 88 kritischen Blockanfängen: vorher 91 Ausreißer, jetzt 0.

- **Zeiten je Anlass** (`REGELN.blende`, Werte `[aus, ein, rampe]` in Sekunden):

  | Anlass | BGM | BGS |
  |---|---|---|
  | `gebiet` (Gebiet zu Gebiet) | [2,0, 2,5, 1,5] | [1,5, 2,0, 1,5] |
  | `ort` (Ort betreten oder verlassen, Landung) | [1,2, 1,5, 1,0] | [1,0, 1,5, 1,0] |
  | `tuer` (Ankunft nach Transfer; das Bild ist noch schwarz, der alte Titel stoppt sofort) | [0, 1,0, 0,8] | [0,4, 0,8, 0,8] |
  | `abgleich` (nach Kampf, Menü, Laden, Pausenende, Stille füllen) | [1,0, 1,0, 0,5] | [1,0, 1,0, 0,5] |
  | `fahrzeug` (Einsteigen) | [1,5, 1,5, 1,0] | [1,5, 1,5, 1,0] |

- **Handy** (`MOBIL = Utils.isMobileDevice()`): Bei BGM überlappen die Titel nicht, um Speicher zu sparen. Ein dekodierter Titel braucht 30–50 MB PCM. Erst wird ausgeblendet, dann startet der neue Titel per `S.wartet.bgm`, sobald `S.bild ≥ ab` ist. Kommt ein Kampf dazwischen, startet `vorStopp` den Titel sofort, damit MV ihn sichert. Bei einem Transfer wird er verworfen, denn dann entscheidet die Zielkarte.
- **Fortsetzen:** `S.merk = AudioManager.saveBgm()` wird beim Verlassen der Welt zu einer Nicht-Weltkarte gesetzt (Dungeon, Haus) und beim Einsteigen ins Schiff (aus `_walkingBgm`). Bei der Rückkehr setzt derselbe Titel an der gemerkten Stelle fort. Jeder BGM-Entscheid verbraucht den Merker.
  - **Gesicherte Stelle bei noch ladendem Puffer** (Restliste 15.12.2026): MVs `saveBgm`/`saveBgs` nehmen `seek()`, also Audiouhr minus `_startTime`. Hat ein Puffer noch nicht begonnen (er lädt noch, `_startTime` ist 0), kommt dabei die Laufzeit der Audiouhr heraus, über die Schleife gewickelt. Kam ein Kampf, ein Haus oder ein Dungeon kurz nach einem Gebietswechsel, setzte der neue Titel danach mitten im Stück ein. Die Hooks an `saveBgm` und `saveBgs` nehmen deshalb, wenn der Puffer nicht spielt, die geplante Stelle `_currentBgm.pos` bzw. `_currentBgs.pos` (Startstelle aus `playBgm`, während eines ME die Stelle beim ME-Beginn), sonst 0. Das gilt für den Kampf, für `S.merk`, für Spielstände und den Befehl „BGM merken“. Ebenso hält der Hook an `playMe` die geplante Stelle fest, wenn die BGM beim ME-Beginn noch lädt, denn MV setzt dort `_currentBgm.pos = seek()`.
  - Gemessen im Spiel (zu Fuß über die Grenze, Kampf, Haus oder ME genau beim Zonenwechsel): Nadelwald → Schattenland gesichert vorher 9,26 s (= Audiouhr), jetzt 0; Nadelwald → Schneefeld 18,45 s → 0 (der schon spielende Wind2 behält 5,5 s); Handy-Pfad 27,59 s → 0; Gasthaus über `S.merk` 36,74 s → 0; ME „Inn“ 9,21 s → 0. Nach dem Kampf, dem Haus und dem ME beginnt der Titel jetzt bei 0,00 s.
- **Stille füllen:** Ist auf der Welt alle 120 Bilder keine BGM aktiv (`!AudioManager._currentBgm`), wird `anwenden('abgleich')` aufgerufen. Voraussetzungen: zu Fuß, keine Pause, kein Ereignis, kein ME, keine Blende. Fremde laufende Musik wird nicht überschrieben; dafür gibt es den Pausenschalter.

### 4.6 Schleifen

- **Wunschliste:** Sie entsteht alle 6 Bilder.
  - Auf der Welt aus den Punktquellen der Art `schleife` in Reichweite und dem letzten Wasser-Scan.
  - Innen aus `D.innen[mapId].schichten` mit der Raumformel (3.5).
  - Danach werden gleiche Dateien zusammengefasst, Dateien des laufenden BGS gestrichen, nach Lautstärke sortiert und auf `maxSchichten` (3) gekappt.
- **Ziel:** `vol/100 · Stärke · AudioManager._bgsVolume/100 · duck`. Bei Pause ist das Ziel 0; `duck` ist während eines ME 0,35, sonst 1.
- **Sofort nachführen** (Nachbesserung 3): Ändert sich `duck` (ME beginnt oder endet) oder der BGS-Regler, folgt `pflegeSchichten(sek)` sofort, nicht erst im nächsten Pflegetakt. Dabei bekommt jede Zieländerung eine Rampe, auch unter der Schwelle, mit `duckSek` (0,3 s) bzw. `schichtNach` (0,15 s).
  - Der BGS-Regler wirkt so auch im Optionsmenü, wo die Kartenszene ruht (Hook am Setter `AudioManager.bgsVolume`). Gemessen vorher: Regler 50 im Optionsmenü, Feuer nach 0,5 s noch bei 100 %. Jetzt bei 50 %.
- **Neue Schicht** (erst ab Ziel 0,01): `AudioManager.createBuffer('bgs', datei)` liefert eine MV-WebAudio. Dann `_volume = ziel`, `pan`, `play(true, Math.random() * 8)` für einen zufälligen Startpunkt und `fadeIn(schichtEin)` (0,8 s). MV wartet selbst aufs Laden; der Knoten entsteht dank des Merkers bei 0 (4.5). Ab dem Laden zählt die Einblendung (`einAb`).
- **Bestehende Schicht:** `pan` setzen. `rampe(ziel, max(0,15, Rest der Einblendung))` nur, wenn das Ziel um mehr als `schichtSchwelle` (0,003) vom Ziel der letzten Rampe abweicht (Nachbesserung 15.12.2026). Im Stillstand bleibt die Gain-Spur damit unberührt; vorher kam alle 6 Bilder eine neue Rampe, auch bei gleichem Ziel.
- **Nicht mehr gewünscht:** `rampe(0, 0,5)`. Bleibt der Wunsch 2 s lang aus, folgen `stop()` und Entfernen.
- **Wasser-Scan** bei jedem neuen Feld auf der Welt, siehe 3.7. Er macht höchstens etwa 1 500 Regionsabfragen.

### 4.7 Einzelklänge

- **Kandidaten** alle 10 Bilder:
  - Punktquellen der Art `laut` mit Abstand ≤ radius + 2 (Weltkoordinaten, also auch über Kartengrenzen)
  - **Tiere klingen an ihrer jetzigen Stelle** (Restliste 15.12.2026): Die Quelle steht in `WeltKlang.json` an der Startstelle des Tiers. Laufende Tiere (41 von 75 Tier-Ereignissen bewegen sich) waren bis zu 9 Felder weiter, der Laut kam trotzdem von der Startstelle. `tiereDerKarte()` ordnet je Teilkarte einmal jeder Tierquelle ihr Ereignis zu (Ereignis „Tier“ in `$dataMap.events`, Startstelle in Weltkoordinaten gleich der Quelle; zwischengespeichert je Karten-ID). Im Pflegetakt (alle 10 Bilder) zählt dann `_realX/_realY` des Ereignisses plus Ursprung der Teilkarte (`WeltNahtlos`); ein gelöschtes Ereignis schweigt. Ohne Ereignis (Quelle außerhalb der aktuellen Teilkarte, Kern und 12 Felder Rand; Tiere im Rand haben dort eine Randkopie, die ebenfalls zugeordnet wird) bleibt die gespeicherte Stelle. Keine Suche je Bild.
  - Gemessen im Spiel (Kreuzweg, Möwenkap, Lindenfeld, Frostwacht, je 25 s Umherlaufen, dann neben jedes bewegliche Tier): vorher 108 Tierlaute, Abstand Quelle–Tier bis 8,25 Felder, 24 über 1 Feld; jetzt 109 Laute, Abstand höchstens 0,00, davon 38 von weggelaufenen Tieren (bis 8,5 Felder von der Startstelle). Richtung und Entfernung im Laut stimmen jetzt bei allen 109 (vorher bei 18 bzw. 17 um mehr als 1 Feld daneben).
  - Zonen-Laute der aktiven Zone
  - Raum-Laute aus `D.innen[mapId].laute`
- **Planung je Kandidat** mit Schlüssel `S.faellig[id]`:
  - Beim ersten Auftauchen wird gesetzt: `S.bild + zufall(erstLaut) · 60 / zeitraffer` für Punktquellen (1–2 s, Kleinigkeiten vor dem Release; ab 14.12.2026 1–5 s), `S.bild + zufall(abstand) · 60 / zeitraffer` für Zonen- und Raumlaute. Es wird noch nichts gespielt.
  - Ist der Laut fällig, aber die Quelle außer Reichweite: in 1 s erneut prüfen.
  - Ist er fällig, aber der globale oder der Art-Abstand sperrt: erneut, sobald die Sperre endet, also `max(S.lautFrei, S.artFrei[art])` (Kleinigkeiten vor dem Release; vorher in 0,5–1,5 s). Warten mehrere, spielt im Pflegetakt danach der erste in der Reihenfolge der Kandidaten, die übrigen warten auf das neue Sperrende.
  - Sonst `spiele()` und den nächsten Termin zufällig setzen. Spielt `spiele()` nichts, weil der Laut zu leise wäre: in 1 s erneut prüfen.
- **`spiele()`:**
  - `AudioManager.playStaticSe({ name, volume, pitch: round(zufall(ton)), pan: round(p · 100) })` mit `volume = round(5 + (zufall(vol) − 5) · f(d))` an Punktquellen (`WeltKlang.lautStaerke`, Nachbesserung 14.12.2026), sonst `round(zufall(vol))`
  - Weitere Schläge einer Serie kommen in eine kleine Warteschlange (`S.serie`, Abstand `serieAbstand`).
- **Bedingungen** wie in 3.8. Beim Kampfbeginn, beim Transfer und in der Pause wird die Warteschlange geleert.

### 4.8 Innenräume und Dungeons

- **Musik und Raumton** setzt MV-Autoplay aus den Kartendaten (Generator, 5.1). Gleicher Ortstitel heißt: Die Lautstärke sinkt beim Schwarzbild der Tür, nichts startet neu.
- **Schleifen und Laute des Raums** liest WeltKlang beim Kartenstart aus `D.innen[mapId]`.
- **Verlassen:** Der gleiche Titel wird in 0,8 s auf die Außenlautstärke angehoben. Das Raum-BGS blendet in 0,4 s aus, das Zonen-BGS in 0,8 s ein.
- **Dungeon betreten:** MV wechselt hart auf die Dungeonmusik, wie heute, und stoppt das BGS. WeltKlang blendet die Schleifen in 0,25 s aus.
- **Dungeon verlassen:** Der Dungeontitel stoppt sofort, der Zonentitel blendet in 1 s ein. Gleiche Zone wie beim Betreten heißt: Fortsetzen an der gemerkten Stelle.

### 4.9 Sonderfälle

| Fall | Ablauf |
|---|---|
| Nahtloser Teilkartenwechsel | Es passiert nichts: Weltkarten haben kein Autoplay mehr, `$gameMap.autoplay()` in `WeltNahtlos.swap` tut nichts. `afterSwap` setzt `S.swapBild`; die Zone wird frühestens 2 Bilder später ausgewertet. Puffer, Schleifen und Pläne der Laute laufen weiter. |
| Neues Spiel | Transfer nach Lindenfeld: Zone sofort (`zoneOderNahe`), `anwenden('tuer')`. Das gilt auch, wenn das Einleitungsereignis schon läuft. Ergebnis: Town2 92 und Night 35. |
| Welt zu Haus oder Dungeon | `vorStopp`: Merker setzen, Ausläufer stoppen, Schleifen in 0,25 s aus. Danach MV-Autoplay der Zielkarte und die Raumdaten. |
| Haus oder Dungeon zur Welt | `kartenStart` mit Transfer: Zone am Ankunftsfeld ohne Hysterese, dann `anwenden('tuer')`. |
| Kampf | `vorStopp` (nächste Szene Scene_Battle): wartenden Handy-Start sofort ausführen, Ausläufer, Schleifen und Serien sofort stoppen. MV sichert BGM und BGS mit Position und spielt sie nach dem Kampf mit 0,5 s Einblendung weiter (`replayBgmAndBgs`). Lädt der Titel beim Kampfbeginn noch, gilt seine geplante Stelle statt `seek()` (4.5, Restliste 15.12.2026). Danach `anwenden('abgleich')`, meist ohne Änderung, und die Schleifen bauen sich neu auf. |
| Menü | Musik, BGS und Schleifen laufen weiter. Einzelklänge ruhen, weil `update` nicht läuft. Danach `abgleich`. |
| Speichern | MV sichert BGM und BGS (`onBeforeSave`). WeltKlang speichert nichts. |
| Laden | `fadeOutAll` blendet auch die Schleifen aus (Hook an `fadeOutBgs`). `DataManager.loadGame` setzt bei Erfolg zurück und merkt `S.nachLaden`. `onAfterLoad` spielt die gesicherte Musik. Auf der Welt: Zone sofort, `abgleich`; gleicher Titel heißt kein zweiter Start. In Haus oder Dungeon: Musik an `$dataMap.autoplayBgm/Bgs` angleichen. Das repariert alte v0.1-Spielstände, in denen im Haus noch Field1 läuft. Vorher ersetzt der Hook an `Game_System.onAfterLoad` Titel aus `WeltKlang.json` → `veraltet` (Ship1, bis v0.1 die Musik aller Fahrzeuge): an Bord durch die Fahrzeugmusik (Ship2, ab Anfang), sonst durch Stille; ebenso Gehmusik, gemerkte Musik, Fahrzeug-, Kampf-, Sieg- und Niederlagenmusik. Ohne das hält MV beim Laden eines an Bord gespeicherten v0.1-Spielstands mit „Failed to load: audio/bgm/Ship1.ogg“ an (Nachbesserung 14.12.2026). **Spielstand aus einem anderen Datenstand** (Nachbesserung 4): Die Versions-ID ist die Prüfsumme der Karten (5.2). Weicht die des Spielstands ab, lädt MV die Karte neu (`Scene_Load.reloadMapIfUpdated`), die Figuren stehen dann an ihren neuen Plätzen. Der Hook an `onAfterLoad` merkt sich das, und beim nächsten `Scene_Map.start` setzt WeltKlang den Spieler auf das nächste freie Feld, wenn von seiner Stelle kein Weg hinausführt (z. B. neue Laterne in Frostwacht): nur auf Weltkarten, nicht in Fahrzeugen und nicht bei `through`; Breitensuche bis 12 Schritte, frei heißt ohne Ereignis und Fahrzeug, mit Ausgang und mindestens 30 Feldern Bewegungsraum. Protokoll `befreit` mit alter und neuer Stelle. Eigener Fehlerschutz, wirkt auch im Notbetrieb. **Neuladen zählt wie Laden** (Nachbesserung 5): Den Transfer an dieselbe Stelle, mit dem MV die Karte neu lädt, behandelt `kartenStart` beim ersten Kartenstart nach dem Laden (`S.nachLaden`) nicht als Tür, sondern wie das Laden selbst (`transfer = scene._transfer && !S.nachLaden`): auf der Welt Zone sofort und `abgleich`, in Haus oder Dungeon Angleichen ans Autoplay ohne neues Einblenden des Raumtons; Protokoll `karte` mit `zurueck`. Vorher galt er als Tür: auf der Welt `anwenden('tuer')`, innen `fadeIn` auf den Raumton, den `onAfterLoad` schon gestartet hatte. Spielte er schon, fiel er auf 0 und kam in 0,8 s zurück; lud er noch, setzte er erst mit 0,8 s Einblendung ein. Betroffen waren alle 26 Innenräume mit Raumton (Gasthäuser, Läden, Schmieden, Ältestenhäuser, Zelt) mit jedem Spielstand aus einem anderen Datenstand, etwa aus `v0.2-zwischenstand-1`. Gemessen über die Schattenspur (BGS 2 s ab dem Verbinden; Gasthaus People2, Laden People1, Ältester Clock; Versions-ID 58569641): vorher 22 von 22 Ladevorgängen unter 90 % des Ziels, je etwa 720 ms, tiefster Wert 0 (aus dem Spiel 9 von 9, Dekodierung 30 bzw. 100 ms vor `Scene_Map.start` erzwungen 7 von 7, kalt vom Titel mit frischem Profil 6 von 6). Jetzt 0 von 22, durchgehend 100 % des Ziels. Spielstände mit aktueller ID waren und sind unauffällig (0 von 7). |
| Schiff einsteigen | MV sichert die Gehmusik mit Position. Hook `Game_Vehicle.playBgm` auf Weltkarten: `setzeKanal('bgm', Fahrzeugtitel, 'fahrzeug')` und `setzeKanal('bgs', FAHRZEUG.bgs, 'fahrzeug')`. Die Zonenlogik ruht, solange `isInVehicle() && !_vehicleGettingOff` gilt. |
| Schiff aussteigen | Hook `Game_System.replayWalkingBgm` auf Weltkarten: `S.landen = true`, `S.merk = this._walkingBgm`. Im nächsten erlaubten Bild: Zone am Feld der Figur (sie steht schon an Land), `anwenden('ort')`. Gleicher Titel wie vor dem Einsteigen heißt Fortsetzen. |
| ME (Übernachten, Fanfare) | MV hält die BGM an und setzt sie fort. WeltKlang dämpft BGS und Schleifen auf 35 %. |
| Ereignis spielt eigene Musik | WeltKlang setzt Musik nur bei Anlässen: Zonenwechsel, Transfer, Fahrzeug, Laden, Pausenende, Stille. Zwischensequenzen schalten den Pausenschalter AN und am Ende AUS. |
| Titel, Spielende | `vorStopp` (nächste Szene Titel oder Spielende) und Hook `Scene_Title.start`/`Scene_Gameover.start`: alles Eigene stoppen (1 s Ausblenden) und den Zustand zurücksetzen. |
| Optionen | Schleifen folgen dem BGS-Regler, Laute dem SE-Regler; die Musik regelt MV. |
| Fenster im Hintergrund | MV dämpft den Master (`WebAudio._onHide`, nur auf Handys). Alle Puffer hängen daran. |

### 4.10 Hooks (vollständig)

| Stelle | Art | Zweck |
|---|---|---|
| `DataManager.loadDatabase`, `DataManager.isDatabaseLoaded` | danach / UND | `WeltKlang.json` laden (4.2) |
| `DataManager.setupNewGame` | danach | `zuruecksetzen()` |
| `DataManager.loadGame` | danach, nur bei Erfolg | `zuruecksetzen()` mit Schleifen in 0,5 s aus, dazu `S.nachLaden = true`; beim ersten Kartenstart danach zählt auch ein Neulade-Transfer von MV als Laden, nicht als Tür (4.9, Nachbesserung 5) |
| `Game_System.prototype.onAfterLoad` | davor, eigener Fehlerschutz (wirkt auch im Notbetrieb) | veraltete Titel alter Spielstände ersetzen (4.9, Nachbesserung 14.12.2026); merken, ob die Versions-ID des Spielstands von `$dataSystem.versionId` abweicht (Nachbesserung 4) |
| `Scene_Map.prototype.start` | davor (einmal nach dem Laden, eigener Fehlerschutz) und danach (nach WeltNahtlos) | davor: eingeklemmten Spieler aus einem anderen Datenstand befreien (4.9, Nachbesserung 4); danach: `WeltKlang.kartenStart(this)` |
| `Scene_Map.prototype.stop` | davor | `WeltKlang.vorStopp()`: Kampf, Transfer, Titel oder Spielende (4.9) |
| `Scene_Map.prototype.update` | danach | `WeltKlang.bild(this)`, nur bei `isActive()` und ohne Szenenwechsel |
| `Scene_Title.prototype.start`, `Scene_Gameover.prototype.start` | davor | alles Eigene stoppen, zurücksetzen |
| `AudioManager.stopAll` | danach | alles Eigene stoppen |
| `AudioManager.fadeOutBgs` | danach | Schleifen mit gleicher Dauer ausblenden, aber nur wenn keine Kartenszene aktiv läuft (Laden, Titel); auf der Karte gilt der Pausenschalter |
| `WebAudio.prototype._createNodes`, `fadeIn`, `fadeOut`, `volume` (Setter), `stop` | ummantelt, immer aktiv | Hüllkurven-Plan, Startblitz, Rampen-Schutz (4.5, Nachbesserung 3); neue Segmente beginnen mit `ansetzen()`, `_createNodes` merkt dafür die Audiozeit des Anlegens in `_wkErst` (4.5, Nachbesserung 4) |
| `AudioManager.stopMe` | davor, immer aktiv | Merker `_wkEinblenden`, wenn MV die Musik nach dem ME fortsetzt (4.5) |
| `AudioManager.saveBgm`, `AudioManager.saveBgs` | danach | Spielt der Puffer noch nicht (Titel lädt), die geplante Stelle statt `seek()` sichern, also die Laufzeit der Audiouhr (4.5, Restliste 15.12.2026) |
| `AudioManager.playMe` | ummantelt | Lädt die BGM beim ME-Beginn noch, die geplante Stelle festhalten; MV sichert sonst `seek()` des ladenden Titels (4.5, Restliste 15.12.2026) |
| `AudioManager.bgsVolume` (Setter) | danach | Schleifen sofort nachführen, auch im Optionsmenü (4.6) |
| `DataManager.checkError` | davor | Ladefehler von `WeltKlang.json` zurücknehmen, Notbetrieb statt Anhalten (4.2) |
| `Game_Vehicle.prototype.playBgm` | ersetzt auf Weltkarten | Überblenden zur Fahrzeugmusik, BGS Wave2 |
| `Game_System.prototype.replayWalkingBgm` | ersetzt auf Weltkarten | Landung merken |
| `Game_Interpreter.prototype.pluginCommand` | danach | `WeltKlang aus`, `WeltKlang an`, `WeltKlang neu` |
| `WeltNahtlos.afterSwap.push(...)` | – | `S.swapBild = S.bild + 1`: Der Teilkartenwechsel läuft in `Scene_Map.updateMain`, also vor `bild()`, das `S.bild` im selben Bild noch erhöht. So zählt das Wechselbild selbst |

`Game_Map.prototype.autoplay` bleibt unverändert.

**Ablauf von `bild(scene)` je Bild:**
1. `S.bild++`, Messung starten.
2. Pausenwechsel prüfen. Beim Eintritt: Schleifen aus, Laute leeren. Beim Austritt: `S.erzwingen = true`.
3. Einen fälligen Handy-Start (`S.wartet`) ausführen.
4. ME-Dämpfung: Ändert sie sich, die Schleifen sofort mit `duckSek` nachführen. Dann den aktuellen BGS dämpfen bzw. zurückholen (`duckPflege`, 4.5).
5. Auf der Welt, frühestens 2 Bilder nach einem Swap:
   - Landung erledigen
   - `erzwingen` erledigen
   - bei neuem Feld den Wasser-Scan machen und die Zone entscheiden; sonst alle 30 Bilder den vorgemerkten Kandidaten prüfen
   - alle 120 Bilder Stille füllen
6. Auf Nicht-Weltkarten: Ist `erzwingen` gesetzt, an das Karten-Autoplay angleichen.
7. Alle 6 Bilder die Schleifen pflegen, alle 10 Bilder die Laute, jedes Bild die Serien.
8. Messung beenden.

### 4.11 Pause und Schnittstelle zum Action-Kampfsystem

- **Pausiert ist das Plugin**, wenn eine dieser Bedingungen gilt:
  - Schalter 30 (`SW.klangPause`) ist AN
  - Plugin-Befehl `WeltKlang aus` (bis `WeltKlang an`)
  - eine Funktion in `WeltKlang.pausenPruefer` liefert true. Standard ist `[function() { return !!(window.AK && AK.inCombat); }]`; damit ruht WeltKlang später, solange das Action-Kampfsystem kämpft, und dessen `saveBgm`/`replayBgm` bleibt ungestört. `Entwürfe/Kampfsystem/` wird nicht angefasst.
- **In der Pause:**
  - kein Zonenwechsel
  - keine Musik- und BGS-Änderung durch WeltKlang
  - die Schleifen blenden in 0,5 s aus
  - keine Laute
- **Nach der Pause:** `erzwingen`. Auf der Welt wird die Zone sofort bestimmt und `abgleich` aufgerufen; innen wird an das Karten-Autoplay angeglichen.
- **`WeltKlang neu`:** wertet sofort neu aus.

### 4.12 Fehlerfall und Notbetrieb

- **Schutz:** Alle Hooks laufen in `try/catch` (Hilfsfunktion `sicher(fn)`).
- **Beim ersten Fehler:**
  - `console.error('WeltKlang abgeschaltet:', e)`
  - alle eigenen Klänge stoppen
  - WeltKlang ist für die Sitzung aus
- **Notbetrieb:** Auf Weltkarten spielt `AudioManager.playBgm({ name: 'Field1', volume: 80, pitch: 100, pan: 0 })`, auch bei jedem späteren Kartenstart auf der Welt. Das ist das Verhalten von v0.1, die Welt bleibt also nie stumm. Häuser und Dungeons nutzen weiter ihr Autoplay. Das Spiel läuft weiter.
- **An Bord** (Nachbesserung 3): Im Fahrzeug bleibt die Fahrzeugmusik. Field1 kommt erst beim Aussteigen (`replayWalkingBgm`, das MV aufruft, bevor es `_vehicleGettingOff` setzt) oder beim nächsten Kartenstart zu Fuß. Vorher wechselte die Musik an Bord zu Field1, und beim Aussteigen kam die gemerkte Ortsmusik statt Field1.
- **Gleiches Verhalten**, wenn `WeltKlang.json` fehlt (4.2) oder die Version nicht passt.

### 4.13 Test-Schnittstelle und Leistung

- **Schnittstelle:**
  - `WeltKlang.zustand()` liefert `{ zone (key), kandidat, schritte, bgm:{name,volume}, bgs:{name,volume}, schichten:[{name, ziel, pan}], auslaeufer:{bgm,bgs}, wartet, raum, pausiert, kaputt }`
  - `WeltKlang.protokoll`: Ringpuffer mit `{ b, f, art: 'zone'|'bgm'|'bgs'|'schicht+'|'schicht-'|'laut'|'pause'|'fahrzeug'|'notbetrieb'|'befreit', name, vol, pan, info }`; ein Laut an einer Punktquelle trägt dazu `id` der Quelle, `d`, `dx` und die benutzte Stelle `x`, `y` in Weltkoordinaten (Restliste 15.12.2026, für die Messung der Tierlaute)
  - `WeltKlang.zeitraffer` (Standard 1): teilt Laut-Abstände, Mindestdauer und Rückkehrsperre. Nur für Tests.
  - `WeltKlang.messung`: `{ bilder, summeMs, maxMs, letzteMs }`, gemessen mit `performance.now()` um `bild()`
  - `WeltKlang._rampe`: die Funktion `rampe()` (4.5), nur für T19
  - `WeltKlang._befreien()`: die Befreiung nach dem Laden (4.9) sofort an der Stelle des Spielers, liefert den Protokolltext oder `null`; nur für Tests (Nachbesserung 4)
  - `WeltKlang.zoneBei(wx, wy)` liefert den Zonen-key
  - die reinen Funktionen (4.1)
  - `WeltKlang._testFehler` (false): Ist es true, wirft `bild()` einmal einen Fehler. Nur für T16.
- **Budget:** im Mittel ≤ 0,2 ms je Bild, 99,9 % der Bilder ≤ 1 ms und höchstens ein Bild je Lauf über 1 ms (Nachbesserung 3; vorher: Spitze ≤ 1 ms). Bei 4-facher CPU-Drosselung im Mittel ≤ 0,8 ms. Der Teilkartenwechsel darf nicht messbar teurer werden (≤ +0,5 ms gegenüber einem Lauf ohne Plugin).
- **Warum nicht mehr die Spitze:** T15 umschließt `bild()` mit `performance.now()` (Schritte von 0,1 ms) und zählt damit alles mit, was der Hauptthread in dieser Zeit tut. In 2 von etwa 11 Läufen lag die Spitze bei 15,6 bzw. 17,6 ms, in einem bei 1,2 ms, sonst bei 0,4–0,8 ms. Ursachensuche vom 15.12.2026 mit einer Messkopie (Abschnittszeiten je langsamem Bild), CDP-Tracing der GC-Ereignisse und der Systemlast alle 100 ms:
  - **WeltKlangs eigene Arbeit:** Mittel 0,008 ms, 99,9-Perzentil 0,2 ms, 0 von 33 443 Bildern über 1 ms. Die teuersten Bilder (Laute, Schichten) brauchten 0,6 ms.
  - **GC:** Im selben Lauf hatte der Hauptthread 152 Mark-Compact-Pausen von bis zu 36 ms (99. Perzentil 27 ms). Fällt eine davon in `bild()`, misst T15 sie mit. Die früheren Ausreißer von 15,6 und 17,6 ms passen in Größe und Seltenheit dazu, während kein Abschnitt von WeltKlang in der Messkopie je mehr als 1,0 ms brauchte. In den beiden Läufen mit Spurensicherung kam kein solcher Ausreißer vor; ein Ausreißer zusammen mit einer GC-Pause ist also nicht unmittelbar aufgezeichnet.
  - **Systemlast:** Unter voller Last (28 Rechenprozesse auf 28 logischen Kernen, 3 Minuten T19) brauchte das langsamste Bild 1,8 ms, davon 1,0 ms im wartenden Handy-Start, einem Abschnitt ohne Arbeit, ohne GC.
  - **Folgerung:** Das 99,9-Perzentil prüft WeltKlangs Arbeit, ein einzelner Ausreißer je Lauf ist erlaubt. Jedes Bild über 1 ms steht mit Uhrzeit, Bildnummer, Karte, letzter Prüfung und den letzten Protokolleinträgen im Ergebnis (`klang_bildzeit.json`).
  - **Wiederholung nach Ausreißern** (Restliste 15.12.2026): T15 blieb zufallsabhängig. Fielen in einem Lauf zwei GC-Pausen in `bild()`, wurde er rot (geschätzt etwa 3 von 100 Läufen). Jetzt gilt: Fällt die Messung nur durch wenige Ausreißer durch (Mittel ≤ 0,2 ms, mindestens 1 000 Bilder, 2 bis 4 Bilder über 1 ms), misst T15 eine feste Messstrecke neu, höchstens zweimal. Die Messstrecke dauert etwa 38 s mit rund 2 300 Bildern: Lindenfeld mit Tieren, Brunnen und Schmiede, das Gasthaus hinein und hinaus, eine Gebiets- und eine Ortsgrenze zu Fuß, ein Teilkartenwechsel, Küste, Fluss und Kreuzweg.
    - Grün, sobald eine Messung das Budget einhält. Rot, wenn auch beide Wiederholungen durchfallen oder eine Messung klar daneben liegt (Mittel über 0,2 ms oder 5 und mehr Bilder über 1 ms; dann ohne Wiederholung). Kostet WeltKlang auf einem Weg der Messstrecke selbst zu viel, fällt jede Wiederholung wieder durch. `klang_bildzeit.json` enthält alle Versuche.
    - **Erweiterte Messstrecke** (Kleinigkeiten vor dem Release, Befunde 3 und 12 der Prüfrunden 4 und 5): Im ganzen Lauf misst der erste Versuch alle rund 35 000 Bilder, auch Kampf, Speichern und Laden, alle Innenräume (T6), ME, Pause, Fahrzeug und Dungeon; die Wiederholung maß nur die Strecke oben. Eine wegabhängige Spitze, etwa bei jeder Rückkehr aus dem Kampf, rutschte so durch. Jetzt folgen auf der Messstrecke zweimal ME (Shock1), Menü, Pause (Schalter 30), Kampf mit Abbruch, Speichern und Laden über den Ladebildschirm, je ein Raum jeder weiteren Art hinein und hinaus (Laden, Schmiede, Ältestenhaus, Wohnhaus, Zelt; das Gasthaus kommt schon vorher), Dungeon hinein und hinaus, Ein- und Aussteigen am Schiffsliegeplatz und eine Gebietsgrenze auf dem Handy-Pfad. Zweimal, damit eine Spitze auf einem dieser Wege in jeder Messung mindestens zweimal über 1 ms liegt (erlaubt ist eines). Rund 8 200 Bilder, etwa 2,5 min. Nicht auf der Messstrecke: Notbetrieb (T16 läuft nach T15) und Spielstände aus einem anderen Datenstand (T10c).
    - Die Räume kamen dazu, weil Prüfrunde 5 die höchste Bildzeit ihres ganzen Laufs (1,10 ms) gleich nach „T13 Laden“ fand, also in T6, das alle 79 Innenräume betritt; auf der Messstrecke lagen davon nur Gasthaus und Dungeon.
    - Grenze: Die Wiederholung misst nur die Messstrecke. Trifft eine Spitze, die nur außerhalb davon vorkommt (etwa ein Raumlaut wie die Münzen im Laden, der bei den kurzen Besuchen nicht fällt), im ganzen Lauf 2–4 Bilder, gilt sie nach einer grünen Wiederholung als Ausreißer. Das Ergebnis nennt deshalb jede Spitze mit Uhrzeit, Bild, Karte, letzter Prüfung und Protokoll. Ab 5 Bildern ist T15 ohne Wiederholung rot; eine Spitze bei jedem Betreten eines Wohnhauses (53) oder Ladens (10) fällt so schon im ersten Versuch auf.
    - Nachweis: `TK_NUR=T15` grün, 8 168 Bilder, Mittel 0,014 ms, kein Bild über 1 ms; alle Wege kamen im Protokoll vor (Menü, Kampf und Laden als `zurueck`, Pause an/aus, die fünf Räume je zweimal, Karte 300, Schiff ein/aus, BGM `handy`). Vor den Räumen: 6 186 Bilder, Mittel 0,017 ms. Gegenproben mit Plugin-Kopien: 2 ms im ersten Bild nach jeder Rückkehr aus dem Kampf: mit der erweiterten Messstrecke rot (2 bzw. 3 Bilder über 1 ms in jedem der drei Versuche), mit der alten grün (0 von 2 304 Bildern über 1 ms). 2 ms im ersten Bild nach jedem Betreten eines Ältestenhauses (drei in der Welt, T6 betritt alle drei): mit den Räumen rot (2, 3 und 2 Bilder über 1 ms in den drei Versuchen, Spitze in Karte 32), ohne sie grün (1 von 6 187 Bildern über 1 ms, ein einzelner Ausreißer in Lindenfeld außerhalb jedes Ältestenhauses).
    - `TK_NUR=T15 node t_klang.cjs [ordner]` führt nach einem neuen Spiel nur T15 auf der Messstrecke aus, für Serien und Gegenproben.
    - Die folgenden Nachweise und Gegenproben vom 15.12.2026 galten der alten Messstrecke (ohne die Erweiterung oben).
    - Nachweis (15.12.2026): 25 Läufe mit `TK_NUR=T15` hintereinander, alle grün und alle schon im ersten Versuch. Mittel 0,009–0,011 ms, 99,9-Perzentil 0,2–0,4 ms, kein Bild über 1 ms, Spitze 0,4–0,8 ms bei je rund 2 290 Bildern. Die Prüfungen mit 4-facher Drosselung (Mittel höchstens 0,042 ms) und zum Teilkartenwechsel waren in allen 25 Läufen grün.
    - Gegenproben mit einer gebremsten Plugin-Kopie (nur im Scratchpad, über den Testserver ausgeliefert; die Bremse sitzt am Ende von `bild()`, also innerhalb der Messung): A, jedes Bild 0,25 ms: rot ohne Wiederholung (Mittel 0,309 ms). B, jedes 240. Bild 1,5 ms: rot ohne Wiederholung (10 Bilder über 1 ms). C, jedes 1 000. Bild 2 ms: rot nach zwei Wiederholungen, jede Messung mit 2 Bildern über 1 ms. D, zweimal 2 ms nur in der ersten Messstrecke (wie zwei zufällige GC-Pausen): erste Messung Ausreißer, die Wiederholung im Budget, T15 grün.
- **Speicher:** Beim Überblenden liegen kurz zwei dekodierte Titel im Speicher, auf dem Handy nicht. Schleifen und SE sind klein. Es gibt keinen eigenen Puffer-Cache für Musik.

---

## 5 Generator (`Werkzeuge/world/`)

Danach immer `node db.mjs` und `node gen_world.mjs`. Karten nie direkt bearbeiten.

### 5.1 Neu: `klang.mjs` – einzige Quelle aller Klangentscheidungen

**Exporte:** die Tabellen `GEBIETE`, `ORTE`, `RAUM`, `RAUM_VON_TYP`, `RAUM_AUSNAHMEN`, `QUELL_ARTEN`, `WASSER`, `FAHRZEUG`, `REGELN` (Werte aus Abschnitt 3 und 4.4/4.5) und `baueKlang(ctx, maps)`. Kurzformen:

```js
const A = (name, volume) => ({ name, volume, pitch: 100, pan: 0 });
const L = (se, vol, abstand, ton, serie) => ({ se, vol, abstand, ton, ...(serie ? { serie, serieAbstand: 0.5 } : {}) });
// Beispiel: GEBIETE[4] = { key: 'schnee', name: 'Schneefeld', bio: ['SNOW'], bgm: A('03_Ice_Labyrinth', 82), bgs: A('Wind2', 70), laute: [L('Wolf', [10, 16], [80, 160], [90, 100])] }
// RAUM.schmiede = { faktor: 0.55, bgs: A('Fire3', 28), laute: [L('Hammer', [30, 40], [6, 12], [96, 104], [2, 3])] }
// RAUM_AUSNAHMEN['Kreuzweg#stall'] = { laute: [L('Horse', [16, 22], [30, 60], [95, 105])] }
```

**`baueKlang(ctx, maps)`** wird nach den `afterShape`-Aufrufen und vor dem Schreiben der Karten aufgerufen, also auf die endgültigen Positionen. Es arbeitet deterministisch: kein `Math.random`, feste Sortierung, kein Zeitstempel. Es macht Folgendes:

1. **Zonenraster** (Weltkoordinaten 0–999, Index der Gesamtkarte `(wy + R) · MW + wx + R`), je Zelle 8 × 8:
   - **Klassifizieren:** `TOWN`-Felder zählen; Landfelder je Zone über `ctx.BIO` nach `GEBIETE[].bio`; Strandfelder (BEACH); Meer/Flachwasser; Binnenwasser (LAKE/RIVER).
     - Mindestens 16 `TOWN`-Felder: Ortszone des nächsten Ortsmittelpunkts (`ctx.towns`, `mx − R`, `my − R`).
     - Sonst bei Landfeldern: die häufigste Landzone (bei Gleichstand die kleinste Nummer).
     - Sonst bei nur Strand: „offen“.
     - Sonst `meer`, wenn Meer und Flachwasser mindestens so viel ausmachen wie Binnenwasser, andernfalls 0.
   - **Glätten**, zwei Durchgänge: Jede Landzonen-Zelle übernimmt die häufigste Landzone ihres 3 × 3-Umfelds. Gezählt werden nur Landzonen-Zellen; bei Gleichstand bleibt die eigene. Orte, `meer` und 0 bleiben, wie sie sind.
   - **Füllen**, bis zu 6 Runden: Offene Zellen übernehmen die häufigste Landzone im 5 × 5-Umfeld. Der Rest wird `wiese`, so bekommen auch kleine Inseln eine Zone.
   - **Orte wachsen** um eine Zelle über die 4 Nachbarn, nur über Land- oder offene Zellen.
   - **Ausgabe:** 15 625 Zeichen, je Zelle `String.fromCharCode(48 + Nr.)`. Die größte Nummer ist 18, es entsteht also kein Sonderzeichen.
   - Die Zonenmessung im Scratchpad hat dieses Verfahren schon nachgebildet: 45–77 Zellen je Ort, auf Straßen keine schnellen Rückwechsel.
2. **Quellen** in Weltkoordinaten, sortiert nach Art, x, y. Format `[art, wx, wy]`:
   - Tiere: alle `w.events` mit Namen `Tier`, Art aus `pages[0].image.characterIndex` (0 Hund, 1 Katze, 2 Huhn, 3 Pferd). Es sind nur Originale, keine Randkopien. Gespeichert wird die Startstelle; das Plugin ordnet jeder Tierquelle zur Laufzeit ihr Ereignis zu und nimmt dessen jetzige Stelle (4.7, Restliste 15.12.2026).
   - `ctx.klangQuellen`: `lagerfeuer` (pois), `teich` (town_cozy), `quelle` (town_plans3).
   - Brunnen: Kachelsuche nach Outside_B 75 und 147 auf `w.L[2]` und `w.L[3]` im Weltkern.
   - Hafen: `ctx.shipHome`, falls vorhanden.
   - Aus `ctx.klangHaeuser`, jeweils am Feld vor der Tür: `gasthaus` für jedes Haus der aufgelösten Raumart `gasthaus`; `schmiede` für jedes Haus der aufgelösten Raumart `schmiede`.
   - Arten ohne Quelle fehlen in `quellArten` und in der Klangliste.
3. **Innenräume:** Für jeden Eintrag in `ctx.klangHaeuser`:
   - Raumart auflösen: `Ort#key`, dann `Ort/typ`, dann `RAUM_VON_TYP`, dann `wohnhaus`. Ausnahmen feldweise zusammenführen; `raum` wählt die Basis.
   - Auf `maps[mapId].map` setzen:
     - `autoplayBgm = true` und `bgm = { …ORTE[ort].bgm, volume: round(vol × faktor) }`
     - `autoplayBgs = true` und `bgs = s.bgs || A('', 90)`. Ein leerer Name stoppt das Außen-BGS.
   - Feuerstellen: Kachelsuche nach Inside_B 139 auf den Ebenen 2 und 3 der Innenkarte. Je Fund und vorhandenem `s.kamin` entsteht ein Eintrag `[datei, vol, x, y]`.
   - JSON-Eintrag `innen[mapId] = { ort, typ, art, name, bgm, bgs, schichten, laute }`.
   - Ein Ort ohne `ORTE`-Eintrag ist ein Fehler (Abbruch mit Meldung).
4. **Dungeons:** Für jede Karte in `maps`, deren Name in `DUNGEONS` aus `content.mjs` steht: `autoplayBgs = true` und `bgs = A('', 90)`. Die BGM wird nicht angefasst.
5. **Testpunkte:**
   - je Gebiet die zentralste Zelle mit einheitlichem 5 × 5-Umfeld (Zellmitte)
   - je Ort die Ortsmitte
   - für `fluss`, `kueste`, `lagerfeuer` (mit und ohne Reisenden), `brunnen`, `quelle`, `teich`, `hafen`, `schmiede`, `gasthaus` jeweils der erste Fund
6. **Klangliste** `audio: { bgm, bgs, me, se }`: alle Namen, die Plugin und Karten wirklich nutzen. Sie ist die Grundlage für `assets.js` und die Herkunftsprüfung.
7. **`Projekt/data/WeltKlang.json` schreiben**, kompakt, etwa 35 KB:

   ```json
   { "version": 1,
     "raster": { "zelle": 8, "breite": 125, "hoehe": 125, "daten": "…15625 Zeichen…" },
     "zonen": [ { "key": "neutral" }, { "key": "meer" },
       { "key": "wiese", "name": "Grünmark", "art": "gebiet", "bgm": {…}, "bgs": {…}, "laute": [] }, …,
       { "key": "ort:Lindenfeld", "name": "Lindenfeld", "art": "ort", "bgm": {…}, "bgs": {…}, "laute": [] } ],
     "quellen": [ ["brunnen", 298, 156], ["huhn", 431, 750], … ],
     "quellArten": { "huhn": { "typ": "laut", "se": "Chicken", "vol": [20, 28], "abstand": [12, 30], "radius": 8, "artAbstand": 8, "ton": [92, 108] },
                     "brunnen": { "typ": "schleife", "datei": "Drips", "vol": 100, "kern": 1, "radius": 4 }, … },
     "wasser": { "fluss": { "datei": "River", "vol": 65, "radius": 8, "norm": 10, "regionen": [13] },
                 "kueste": { "datei": "Wave2", "vol": 60, "radius": 8, "norm": 12, "regionen": [1, 2], "nurUfer": true } },
     "fahrzeug": { "bgs": { "name": "Wave2", "volume": 45, "pitch": 100, "pan": 0 } },
     "regeln": { … },
     "innen": { "31": { "ort": "Lindenfeld", "typ": "inn", "art": "gasthaus", "name": "Gasthaus „Zur Linde“",
                        "bgm": { "name": "Town2", "volume": 55, "pitch": 100, "pan": 0 }, "bgs": { "name": "People2", "volume": 45, "pitch": 100, "pan": 0 },
                        "schichten": [["Fire1", 55, 9, 3]], "laute": [] }, … },
     "testpunkte": { "wiese": [400, 700], "ort:Lindenfeld": [425, 742], "fluss": […], … },
     "audio": { "bgm": […], "bgs": […], "me": [], "se": […] } }
   ```

8. **Zusammenfassung ausgeben:** Zellen je Zone, Quellen je Art, Innenräume je Raumart, Größe der JSON.

### 5.2 `gen_world.mjs`

- `import { baueKlang } from './klang.mjs';`
- **Nach Zeile 16** (`const ctx = buildWorld();`): `ctx.klangQuellen = []; ctx.klangHaeuser = [];`
- **Nach Zeile 29** (afterShape) und vor dem Zerschneiden und Schreiben: `baueKlang(ctx, maps);`
- **Zeile 37–38:** `emptyMap` der Teilkarten ohne `bgm`. Damit sind `autoplayBgm` und `autoplayBgs` false.
- **Patch von `plugins.js`** (Zeile 75–79): Fehlt `"name":"WeltKlang"`, wird der Eintrag aus 4.1 nach dem WeltKampfhintergrund-Eintrag eingefügt. `"Pausenschalter"` wird auf `SW.klangPause` gesetzt. Das ist idempotent.
- **Versions-ID** (Nachbesserung 4): Nach dem Schreiben aller Karten setzt `gen_world.mjs` in System.json `versionId = kartenPruefsumme()` (`lib.mjs`: FNV-1a über die Bytes aller `MapNNN.json` in Nummernfolge, modulo 100 000 000, nie 0; etwa 40 ms) und gibt sie aus. Bis dahin stand dort seit v0.1 unverändert 58569641, und MV lud bei alten Spielständen die Karte nicht neu, auch wenn sie sich geändert hatte (4.9). Gleiche Karten ergeben dieselbe ID, ein Lauf ohne Kartenänderung ändert also nichts. Stand 15.12.2026: 70558278.

### 5.3 `towns.mjs`

- `house({ …, key = null })`. Im Block `if (interior)` nach dem Anlegen der Karte:
  `(this.ctx.klangHaeuser ||= []).push({ mapId: id, ort: this.t.name, typ: type, key, name, tuer: { x: this.ox + dx, y: this.oy + dy + 1 } });`
  Die Koordinaten sind Gesamtkarten-Koordinaten.
- Neue Methode `quelle(art, x, y) { (this.ctx.klangQuellen ||= []).push({ art, x: this.ox + x, y: this.oy + y }); }`

### 5.4 `town_cozy.mjs`

- `place()` (Zeile 56–57): `key: spec.key` an `P.house({…})` weiterreichen.
- Zeile 169 (`huhn`): `E0.se('Chicken', 60)` vor den Sprechblasen-Befehl setzen.
- Teich (ab Zeile 257): nach `P.water(px, py, pw, ph, …)` folgt `P.quelle('teich', px + Math.floor(pw / 2), py + Math.floor(ph / 2));`

### 5.5 `town_plans3.mjs`

- Oase Sahir, `center()` (Zeile 213): nach `P.water(-6, -4, 13, 9, 8);` folgt `P.quelle('quelle', 0, 0);`

### 5.6 `pois.mjs`

- `lager` (Zeile 47): im Zweig `if (r() < 0.7) { … Reisender … }` zusätzlich `(ctx.klangQuellen ||= []).push({ art: 'lagerfeuer', x: x + 4, y: y + 3 });`. Das verbraucht keinen Zufallswert; die Welt bleibt gleich.

### 5.7 `ids.mjs` und `db.mjs`

- `ids.mjs`: `SW.klangPause = 30`. Der Name erscheint über `db.mjs` Zeile 27 in System.json.
- `db.mjs` Zeile 31: `boat`, `ship`, `airship` bekommen `{ name: 'Ship2', pan: 0, pitch: 100, volume: 81 }`. `db.mjs` lässt `versionId` unverändert; sie setzt seit Nachbesserung 4 `gen_world.mjs` als Prüfsumme der Karten (5.2). Alte Spielstände bleiben ladbar, auch an Bord gespeicherte (Ship1 ersetzt das Plugin, 4.9, Nachbesserung 14.12.2026).

### 5.8 Unverändert

`worldgen.mjs` (Regionen), `lib.mjs` (bis auf `kartenPruefsumme`, Nachbesserung 4), `interiors.mjs`, `content.mjs` (die Dungeon-BGS setzt `klang.mjs`), `WeltNahtlos.js`, `WeltKampfhintergrund.js`.

---

## 6 Dateien und Builds

### 6.1 Kopierliste

Nur Benutztes, je .ogg und .m4a, aus `E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/<ordner>/` nach `Projekt/audio/<ordner>/`. Keine dieser Dateien liegt schon im Projekt.

| Ordner | Titel | ogg | m4a |
|---|---|---|---|
| bgm (13) | 03_Fantasy_Forest, 03_Passage_of_Eternal_Times, 03_Ice_Labyrinth, 03_The_Calm, 03_Adventurers, 03_Creeping_Darkness, Town3, Town4, Town5, Town7, Town8, 03_Snow_Town, Theme5 (Nachbesserung 14.12.2026) | 61,5 MiB | 37,4 MiB |
| bgs (10) | Wind1, Wind2, Wind3, Wind4, Wave2, People1, People2, Fire1, Fire3, Clock | 2,1 MiB | 2,0 MiB |
| se (1) | Chicken | < 0,1 MiB | < 0,1 MiB |
| **Summe** | **48 Dateien** | | **103,0 MiB** |

- Die größte Datei ist 03_Passage_of_Eternal_Times.ogg mit 7,7 MiB. Es ist kein LFS nötig.
- **Neu benutzt aus dem Projekt-RTP** (nichts zu kopieren): Field2, Town1, Town2, Ship2; BGS Night, Darkness, River, Drips; SE Frog, Crow, Wolf, Hammer, Coin, Bell1.
- **Schon benutzt:** Field1, Dog, Cat, Horse.
- **Nicht mehr benutzt:** Ship1.

### 6.2 Neues Werkzeug `Werkzeuge/build/klang_dateien.cjs`

- **`--kopieren`:** Für jeden benutzten Namen aus `assets.collect().audio` (mit `WeltKlang.json`) und jede Endung .ogg/.m4a gilt:
  - Fehlt die Datei in `Projekt/audio/<ordner>/`, wird sie mit `fs.copyFileSync(…, COPYFILE_EXCL)` kopiert. Zuerst aus `NewData/audio`, sonst aus `dlc/BaseResource/audio`.
  - Sonst wird nichts kopiert. Namen mit `2000_` sind ein Fehler.
- **`--pruefen`**, auch als exportierte Funktion `pruefe()`:
  - Jede benutzte Datei muss per SHA-256 gleich der gleichnamigen Datei in `NewData/audio/<ordner>` oder `dlc/BaseResource/audio/<ordner>` sein.
  - Fehler sind auch Dateien in `Projekt/audio`, die keinem Original entsprechen.
  - Als Warnung gemeldet werden kopierte BaseResource-Dateien, die nicht mehr benutzt werden (nach einem Austausch in `klang.mjs` entfernen).
  - Ausgabe: Anzahl, MiB und eine Tabelle mit Name, Quelle und gekürztem SHA-256.
  - Exit-Code 1 bei jeder Abweichung.
  - Fehlt Laufwerk E:, gibt es eine Warnung statt eines Fehlers.

### 6.3 `Werkzeuge/build/assets.js`

- **Vor Zeile 68** (`audio[k].delete('')`):
  `if (exists('data/WeltKlang.json')) { const wk = json('data/WeltKlang.json'); for (const k of Object.keys(audio)) for (const n of (wk.audio || {})[k] || []) audio[k].add(n); }`
  Ohne diese Zeile fehlen die Klänge still in beiden Builds. Game.exe hielte dann mit „Failed to load“ an.
- **Lücken schließen** (klein, empfohlen):
  - SE in Bewegungsrouten: Code 44 in Befehl 205 und in `page.moveRoute`
  - ME-Wechsel: Befehle 133 und 139
  - Fahrzeug-BGM: Befehl 140, `parameters[1].name`

### 6.4 `Werkzeuge/build/build_single.js` (Handy-HTML)

- **Zeile 43–50 neu: Klänge unverändert einbetten.** Kein `convert()` mehr für Audio; Bilder bleiben wie bisher.
- **Bilder** (Restliste 15.12.2026): Verlustbehaftetes WebP nur noch für `battlebacks1`, `battlebacks2`, `animations`, `titles1`, `titles2` und `parallaxes`. Verlustfrei sind `tilesets`, `characters`, `faces`, `enemies` und `pictures`. Ist das WebP nicht kleiner als das PNG, kommt das PNG unverändert hinein (7 Tilesets). Der Build nennt die Zahl je Art.
  - Anlass: Die Markierung der Weltkarte (`pictures/Markierung.png`, 18 × 18 mit Transparenz) war verlustbehaftet eingebettet, 207 sichtbare Pixel wichen ab (PSNR 23,7 dB, Abweichung bis 113 Stufen, der Rand dunkler). Jetzt ist sie verlustfreies WebP mit 110 B (PNG 128 B) und nach dem Dekodieren pixelgleich, ebenso die Weltkarte selbst (vorher 31,0 dB).
  - Die übrigen Bilder mit Transparenz: Die 34 Gegnerbilder lagen verlustbehaftet bei 27,5–33,7 dB (Plant am schlechtesten), jetzt alle sichtbar gleich. Genauer (Kleinigkeiten vor dem Release, Befund 4 der Prüfrunde 4): Pixelgleich nach dem Dekodieren sind nur Markierung und Weltkarte (`pictures`, verlustfreies WebP) und die PNGs (`system` 14, 7 Tilesets). Bei den verlustfreien WebP der Gegner (34), Charaktere (29), Gesichter (3) und übrigen Tilesets (12) weichen nur die Farbwerte voll transparenter Pixel ab; das ist unsichtbar (libwebp verlustfrei, das lokale ffmpeg bietet keine Option „exact“). Verlustbehaftet bleiben die Animationen (34, schlechtestes Bild 35,3 dB, Median 44 dB), die oberen Kampfhintergründe `battlebacks2` (14, schlechtestes 35,9 dB), die unteren `battlebacks1` (12, schlechtestes 33,3 dB, das schlechteste verlustbehaftete Bild) und das Titelbild `titles1` (37,4 dB); gemessen in der kompakten Handy-HTML (`html_bilder.txt` der Restliste). Verlustfrei wären die Animationen 3,6 MiB und die oberen Kampfhintergründe 4,3 MiB größer (in der HTML als base64 etwa 4,8 bzw. 5,8 MiB).
  - Geprüft mit einem Skript, das jedes eingebettete Bild aus der HTML dekodiert und mit dem PNG vergleicht (RGBA, ffmpeg).
  - Standard: `Projekt/audio/<ordner>/<name>.m4a`
  - `KLANG=kompakt` (nur nach Freigabe, 2.3): Für BGM, BGS und ME wird `E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource_Compressed/audio/<ordner>/<name>.m4a` genommen, falls vorhanden; sonst das Original mit Hinweis. SE bleiben immer original.
- **Herkunft:** Je eingebetteter Datei Name, Quellpfad und gekürzten SHA-256 ausgeben.
- **`FEHLEN` bricht ab** (`process.exit(1)`). Das gilt auch für `data/WeltKlang.json`, solange das Plugin an ist (`assets.js` → `collect().fehlen`, Nachbesserung 3).
- **Kein eigener Patch für WeltKlang nötig:** Die Daten kommen über `DataManager.loadDataFile`, die Klänge über den vorhandenen `WebAudio._load`-Patch.
- **Kopfkommentar anpassen:** Die Musik ist nicht mehr auf 64 kbit/s umgerechnet.

### 6.5 `Werkzeuge/build/build_windows.js`

- **Klänge:** Es bleiben die Original-.ogg aus `Projekt/audio`; die Loop-Tags bleiben erhalten.
- **`FEHLEN`** führt zu `process.exit(1)`, auch für `data/WeltKlang.json` (wie 6.4). Geprüft wird vor dem Leeren des Zielordners.
- **`LIES-MICH.txt`** bekommt den Rechtevermerk (6.7).
- **Game.exe** wird nie gestartet.

### 6.6 Größen

| | v0.1 | neu |
|---|---|---|
| Projekt/audio (Repository) | 164 MB | + 103,0 MiB (48 Dateien; Nachbesserung 14.12.2026: mit Theme5) |
| Windows `www/audio` | 45,7 MiB | 124,8 MiB (Nachbesserung 14.12.2026: mit Theme5; vorher 119,3 MiB) |
| Windows-Zip | 162,6 MiB | ca. 242 MiB (ogg lässt sich kaum packen) |
| Handy-HTML, Variante A (Originale) | 37,4 MiB (Klang 10,5 MiB base64, ohne Loop-Tags) | 136,9 MiB gemessen am 15.12.2026 (143 547 441 B; Klang 108,3 MiB base64; Bilder 22,4 MiB base64). Mit den verlustfreien Gegnern und Bildern 1,6 MiB mehr als mit dem alten Bild-Verfahren auf demselben Stand (135,3 MiB, 141 845 956 B). Früher: 135,3 MiB mit Theme5, davor ca. 131 MiB |
| Handy-HTML, Variante B (kompakt, freigegeben 13.12.2026) | – | 57,2 MiB gemessen am 15.12.2026 (59 959 177 B; Klang 28,6 MiB base64). Altes Bild-Verfahren auf demselben Stand 55,6 MiB (58 257 692 B), also 1,6 MiB mehr. Früher: 55,5 MiB mit Theme5, davor ca. 54 MiB |

### 6.7 Rechtevermerk

Grundlage ist die lokale MV-EULA (`Help/page/02.html`, Anhang Art. 3; geprüft wurde nur die japanische Fassung). Der Vermerk kommt in `README.md` (ersetzt Zeile 125), in `LIES-MICH.txt` und in die Release-Notizen:

> Erstellt mit RPG Maker MV. Grafik, Musik und Klänge stammen aus dem RPG Maker MV (Standard-RTP und mitgelieferte Grundressourcen „BaseResource“) und sind unverändert übernommen. ©2015 KADOKAWA CORPORATION./YOJI OJIMA. Die Materialien dürfen nicht aus dem Spiel herausgelöst, verändert oder anderweitig verwendet werden.

---

## 7 Prüfplan (immer stumm)

### 7.1 Regeln für alle Tests

- **Browser:**
  - Nur Headless-Chrome mit `--mute-audio` und `--autoplay-policy=no-user-gesture-required`. Ohne die Autoplay-Freigabe läuft der AudioContext nicht, und Blenden sowie `seek()` stehen still. `smoke.cjs` setzt beides schon.
  - Direkt nach Scene_Title `AudioManager.masterVolume = 0`. Nach jedem Laden erneut prüfen.
- **Verboten:** Game.exe, nw.exe, `nwjs-win(-test)`, `test_windows.cjs`, `exe_check.ps1` und Bildschirmfotos vom Desktop. Erlaubt sind nur `Page.captureScreenshot`-Aufnahmen der eigenen Seite.
- **Ablauf:**
  1. Server: `node Werkzeuge/world/serve.cjs Projekt 8400`
  2. Test: `cd Werkzeuge/world` und `node smoke.cjs http://127.0.0.1:8400/index.html <scratchpad>/klang ./t_klang.cjs`
  3. Jede Prüfung gibt `OK` oder `FEHLER: …` aus und setzt den Exit-Code.

### 7.2 Ohne Spiel: neue Prüfungen in `check.mjs`

1. Jeder Name aus `assets.collect().audio` liegt als .ogg und .m4a in `Projekt/audio`. Kein Name beginnt mit `2000_`.
2. Herkunft: `require('../build/klang_dateien.cjs').pruefe()` über `createRequire` liefert 0 Abweichungen. Fehlt E:, gibt es eine Warnung.
3. Map001–025: `autoplayBgm` und `autoplayBgs` sind false.
4. Innenräume: Autoplay, BGM (Name und Lautstärke) und BGS stimmen genau mit `WeltKlang.json/innen` überein. Jedes Gasthaus und Wohnhaus hat eine Kaminschicht.
5. Map300–307: BGM genau wie die Tabelle in 3.6 (Name, 75, pitch 100, pan 0); `autoplayBgs` true mit leerem Namen.
6. `WeltKlang.json`:
   - Version 1, Raster mit 15 625 Zeichen
   - jede Rasterzahl hat eine Zone
   - jede Ortszone hat mindestens 30 Zellen, und die Ortsmitte liegt in der eigenen Zone
   - alle Quellen liegen in 0–999
   - Quellenzahl je Art wie in 2.2 (Hühner 27, Hunde 11, Katzen 18, Pferde 2, Lagerfeuer 14, Brunnen 4, Schmieden 4, Gasthäuser 8, Hafen 1)
   - Testpunkte vorhanden
7. System.json: Fahrzeuge Ship2/81; Titelmusik Theme1 und Kampfmusik Battle1 unverändert.
8. `assets.collect().audio` enthält jeden Namen aus `WeltKlang.json/audio`, aber nicht Ship1.
   - Nachbesserung 14.12.2026: `WeltKlang.json/veraltet` nennt Ship1, und kein veralteter Titel wird noch benutzt. Kein Gebiet und kein Ort teilt seinen Titel mit einer anderen Zone.
9. Statische Code-Prüfung: `WeltKlang.js` enthält weder `AudioContext` noch `createGain`, `createBiquadFilter` oder `createConvolver`.
10. Nachbesserung 4: `versionId` in System.json ist gleich `kartenPruefsumme()` der Karten in `Projekt/data` (5.2). Sonst: „System.json versionId … passt nicht zu den Karten (Prüfsumme …): node gen_world.mjs ausführen“. Gegenprobe mit dem Datenstand vor der Orte-Nachbesserung: ID 58569641, Prüfsumme 97901982, gemeldet.

Ausgabe wie bisher: „Keine Probleme gefunden.“ oder eine Liste.

### 7.3 Simulation `Werkzeuge/world/klang_sim.mjs` (neu, schreibt nichts)

- **Laden:** `WeltKlang.json` und `WeltKlang.entscheide`/`zoneNrBei` aus dem Plugin, über Node `vm`; der MV-Teil wird übersprungen.
- **Welt:** `buildWorld()` nur im Speicher (etwa 19 s) für `ctx.paths`.
- **Strecken** mit 16 Bildern je Schritt:
  - alle Straßen
  - 3 000 gerade Strecken querfeldein (fester Seed, 150 Felder, Abbruch am Meer)
- **Abnahme:**
  - Straßen: 0 schnelle Rückwechsel (zurück in die vorige Zone innerhalb von 60 Schritten)
  - querfeldein: schnelle Rückwechsel ≤ 0,1 % der Schritte
  - Ausgabe: Wechsel je 1 000 Schritte und Zellen je Zone

### 7.4 Spieltest `Werkzeuge/world/t_klang.cjs`

Zusatzskript für `smoke.cjs`.

**Hilfen** (über `ev`):
- `welt(wx, wy)`: `WeltNahtlos.chunkPosOf`, dann `reserveTransfer(map, x, y, 2, 2)` und warten, bis Scene_Map läuft und kein Transfer mehr ansteht.
- `gehe(richtung, n)`: `setThrough(true)`, `moveStraight`, warten, bis die Figur steht.
- **Spion:** Mitschnitt von `playBgm`, `playBgs`, `playSe`, `playStaticSe` und `createBuffer` mit Name, Lautstärke, Pan und Bild.
- **Ruhe:** Gegner nach jedem Swap und Transfer per `erase()` entfernen; `Game_Event.prototype.updateSelfMovement` leeren.
- **Zeitraffer:** `WeltKlang.zeitraffer = 10`, wo nötig.
- **Testorte:** Node liest Testpunkte, Raster, Innenraum-IDs (über `MapInfos`-Namen „Ort: …“), den Schiffsplatz (Befehl 202 der Hafenmeisterin) und eine Meeresstrecke über eine Teilkartengrenze vorab aus den Projektdaten.

| Nr. | Test | Nachweis |
|---|---|---|
| T1 | Daten und Dateien | `$dataWeltKlang` geladen; jede Datei aus `audio` liefert per `fetch` Status 200, als .ogg und .m4a |
| T2 | Neues Spiel | Zone `ort:Lindenfeld`, BGM Town2/92, BGS Night/35, genau ein BGM-Start |
| T3 | Zonen-Stichproben | Teleport zu jedem Testpunkt (9 Gebiete, 8 Orte): BGM und BGS mit Name und Endlautstärke wie in 3.2/3.3 |
| T4 | Hysterese | Gerade Strecke über genau eine Gebietsgrenze: der Wechsel kommt genau am 8. Feld, und nur einmal. Sofort zurück: kein Wechsel vor der Mindestdauer, Rückkehr erst nach 16 Feldern. Ortsrand: Wechsel nach 3 Feldern hinein und nach 6 hinaus |
| T5 | Teilkartenwechsel | Grenze mit gleicher Zone auf beiden Seiten: `WeltNahtlos.stats.swaps` +1, `_bgmBuffer` ist dasselbe Objekt, `seek()` ist gewachsen, kein Eintrag `zone` oder `bgm` im Protokoll |
| T6 | Alle 79 Innenräume | BGM, BGS und Schichten wie `innen[mapId]`, kein Außen-BGS. Bei gleichem Ortstitel derselbe `_bgmBuffer` (kein Neustart). Zurück auf der Welt: Außenlautstärke nach höchstens 1 s, BGS der Zone, Raumschichten weg. Die Sekunde zählt in Audiozeit (`WebAudio._context.currentTime`) ab dem Szenenstart, weil die Audiouhr des Headless-Chrome zeitweise langsamer läuft als die Echtzeit (Nachbesserung 14.12.2026). Vor jeder Tür wartet T6, bis die Ortsmusik spielt (22.12.2026): Im Gesamtlauf auf einem von mehreren Agenten belasteten Rechner kam Raum 43, der erste Raum in Möwenkap, 150 ms nach dem Ortswechsel dran; Town3 lud noch, als T6 das Gasthaus wieder verließ. MV legt den Knoten erst nach dem Laden an, WeltKlang blendet von dort in 1 s auf das Ziel ein, und 1 s nach dem Szenenstart stand die Musik mitten in dieser Einblendung (0,699 statt 1). Nachgestellt mit um 1,3 s verzögerter Dekodierung von Town3: ohne Wartebedingung 0,309 und 0,229, mit ihr 3 von 3 richtig (ohne Verzögerung ebenso 3 von 3). Am Spiel ist dabei nichts falsch: Die Musik setzt nach dem Laden mit Einblendung auf das richtige Ziel ein. Gesamtlauf mit der Wartebedingung am 22.12.2026 grün (79 von 79 Räumen). |
| T7 | Dungeons | Alle 8: BGM genau wie in 3.6, `_currentBgs` leer, keine Schicht, kein BGM-Eintrag von WeltKlang. Verlassen: Zonentitel; gleiche Zone heißt Fortsetzen (Abweichung von der gemerkten Stelle ≤ 1,5 s) |
| T8 | Kampf | Auf der Wiese `BattleManager.setup(<Gruppe>, true, true)` und `SceneManager.push(Scene_Battle)`. Beim Start: 0 Schichten, 0 Ausläufer. Im Kampf läuft Battle1. Nach `BattleManager.abort()`: gleicher Titel mit `seek()` ≥ gesicherter Stelle, Schichten nach ≤ 1 s zurück, Ausläufer nach 3 s gleich 0. Kampf während einer Blende: MV sichert den neuen Titel |
| T9 | Menü | `push(Scene_Menu)`, dann `pop()`: dieselben Pufferobjekte, Schichten unverändert, keine neuen Puffer |
| T10 | Speichern und Laden | `onBeforeSave` und `DataManager.saveGame(1)`, woanders hin, `DataManager.loadGame(1)`, `onAfterLoad`, Scene_Map: Zone der gespeicherten Stelle, höchstens ein BGM-Start, Schichten neu. Alter Spielstand: im Gasthaus Field1 spielen, speichern, laden; danach der Innenraum-Titel |
| T11 | Schiff | Einsteigen am Steg: Ship2/81 und Wave2/45. Fahrt über eine Teilkartengrenze: derselbe Puffer, kein Zonenwechsel. Aussteigen am Steg: Town3 setzt fort (`seek()` > 0,5 s). Schiff per `setLocation` an eine andere Küste, aussteigen: Titel der Landezone |
| T10b | Alter Spielstand an Bord (Nachbesserung 14.12.2026) | Nach T11 am Steg einsteigen, `onBeforeSave`, `_bgmOnSave` auf Ship1 setzen (wie in v0.1), speichern. Anfragen nach `audio/bgm/Ship1.*` brechen im Browser mit Netzfehler ab (wie eine fehlende Datei in der Windows-Version, ein 404 hielte MV nicht an). Über den Ladebildschirm laden und 6,5 s warten: Das Spiel hält nicht an, `ResourceHandler` wiederholt nichts, keine Ship1-Anfrage, Ship2/81 und Wave2/45, Protokoll `altstand` |
| T10c | Spielstand aus einem anderen Datenstand auf inzwischen gesperrtem Feld (Nachbesserung 4) | In Frostwacht ab Weltfeld 304,157 (dort steht seit der Orte-Nachbesserung eine Laterne) das nächste gesperrte Feld ohne Ereignis neben einem freien suchen, den Spieler dorthin setzen, ein Ereignis markieren, `onBeforeSave`, `_versionId` auf 58569641 (die ID bis Nachbesserung 4), speichern, über den Ladebildschirm laden: Markierung weg (MV hat die Karte neu geladen), Spieler höchstens 12 Schritte weiter auf einem Feld mit Ausgang, ohne Ereignis, mit mindestens 30 Feldern Bewegungsraum, genau ein Protokolleintrag `befreit`. Danach mit unveränderter ID speichern und laden: Markierung bleibt, keine Versetzung, kein `befreit`. `TK_NUR=T10c` führt nur diesen Test aus. Gegenprobe mit dem Plugin-Stand vor Nachbesserung 4: Die Karte wird neu geladen, der Spieler bleibt aber auf 304,157 ohne Ausgang, die Prüfung scheitert; jetzt 304,157 → 303,157. **Neuladen wie Laden (Nachbesserung 5):** Auf der Welt erzeugt der Ladevorgang mit anderer ID genau einen Protokolleintrag `karte` mit `zurueck`, kein Kanaleintrag mit `tuer`. Im Innenraum mit Raumton: an der Tür des Gasthauses Frostwacht ankommen (Karte 82, Raumton People2; fehlt es, der erste Innenraum mit Raumton), ein Ereignis markieren, während des Ladens jeden `fadeIn` auf `AudioManager._bgsBuffer` mitschreiben, mit ID 58569641 speichern und laden: Markierung weg, genau ein Protokolleintrag `karte` mit `zurueck`, kein `fadeIn` auf den Raumton, der Raumton aus dem Spielstand läuft. Gegenprobe mit dem Plugin-Stand vor Nachbesserung 5 (`TK_NUR=T10c`, 6 von 8): auf der Welt Protokoll `transfer`, im Gasthaus `transfer gasthaus` und zwei `fadeIn` mit 0,8 s (einer vorgemerkt, solange der Raumton noch lud, einer auf den schon laufenden), beide Prüfungen scheitern; jetzt 8 von 8, `zurueck` und `zurueck gasthaus` ohne `fadeIn` |
| T12 | Wasser und Punktquellen | Fluss: die River-Schicht wird beim Herangehen lauter, auf der Brücke am lautesten. Küste: Wave2. Lager mit Reisendem: Fire1; 10 Felder weg ist die Schicht weg; Lager ohne Reisenden bleibt still. Brunnen: Drips. Oase: River leise. Quelle rechts heißt Pan > 0. Höchstens 3 Schichten. In Kreuzweg keine People1-Schicht an der Gasthaustür (gleiche Datei) |
| T13 | Einzelklänge | Lindenfeld am Hühnerhof mit Zeitraffer 10, 30 s lang: mindestens ein Chicken; Abstand ≥ 2,5 s geteilt durch den Zeitraffer; Lautstärke fällt mit der Entfernung; Pan-Vorzeichen stimmt. Bei offenem Textfenster keine Laute; im Wald keine Tierlaute. Nachbesserung 14.12.2026: erster Laut einer Punktquelle nach höchstens 5 s (Zeitraffer 1), seit den Kleinigkeiten vor dem Release (`erstLaut` 1–2 s) nach höchstens 150 Spielbildern ab der Ankunft (2 s, dazu Pflegetakt; in Bildern gezählt, damit ein langsamer Rechner nicht mitzählt); im Radius nie leiser als Vol 5. Schmiede innen: Hammer in Serien von 2–3. Laden: Coin |
| T14 | Pause | Schalter 30 AN: Schichten blenden aus, keine Zonenwechsel, Fremd-BGM per `playBgm` bleibt. AUS: Abgleich zur Zonenmusik. Plugin-Befehle `aus`, `an`, `neu`. `window.AK = { inCombat: true }` pausiert ebenfalls |
| T15 | Stumm und Leistung | `WebAudio._masterGainNode.gain.value === 0`; alle WeltKlang-Puffer sind `WebAudio`-Instanzen. `WeltKlang.messung` im Mittel ≤ 0,2 ms. Je Bild (`letzteMs`, aufgezeichnet ab dem neuen Spiel, mindestens 1 000 Bilder): 99,9-Perzentil ≤ 1 ms und höchstens ein Bild über 1 ms (4.13, Nachbesserung 3). Die Spitze steht mit Uhrzeit, Bildnummer, Karte, letzter Prüfung und Protokoll im Ergebnis. Fällt die Messung nur durch 2–4 Ausreißer durch, wird eine feste Messstrecke bis zu zweimal neu gemessen (4.13, Restliste 15.12.2026; seit den Kleinigkeiten vor dem Release mit zweimal ME, Menü, Pause, Kampf, Speichern und Laden, je einem Raum jeder Art, Dungeon, Schiff und Handy-Pfad); `TK_NUR=T15` führt nur T15 auf der Messstrecke aus. Mit `Emulation.setCPUThrottlingRate` 4 im Mittel ≤ 0,8 ms. `WeltNahtlos.stats.maxSwapMs` ≤ Vergleichslauf ohne Plugin + 0,5 ms |
| T16 | Fehlerfall | `WeltKlang._testFehler = true`: `zustand().kaputt`, Protokoll `notbetrieb`, auf der Welt läuft Field1, das Spiel läuft weiter |
| T17 | Handy-Pfad | `Utils.isMobileDevice = function() { return true; }`, dann Gebietswechsel: Der neue Titel startet erst nach dem Ausblenden, keine zwei BGM-Puffer gleichzeitig |
| T18 | Optionen | BGS-Regler 0: keine Schichten. SE-Regler 0: keine Einzelklänge. Musik unverändert |
| T19 | Hüllkurven von Schleifen, BGM und BGS (Nachbesserungen 15.12.2026) | **Messung:** Legt MV in `_createNodes` den Gain-Knoten einer Schleife oder eines Kanalpuffers (BGM, BGS) an, entsteht daneben eine Schattenspur: ConstantSource 1 → Gain → AudioWorklet (kleinster und größter Wert je Renderquantum von 128 Werten, lückenlos; seit Nachbesserung 4 dazu jeder einzelne Wert gegen seine beiden Nachbarn, auch über Blockgrenzen: Ausreißer liegt außerhalb [kleinerer Nachbar − 0,0015, größerer Nachbar + 0,0015]) → Gain 0. Der Aufzeichner kommt aus einem Vorrat schon laufender Worklet-Knoten, weil ein neuer erst nach einigen Renderquanten beginnt und den Start sonst nicht sähe. Jeder Automationsaufruf und jede `value`-Zuweisung an der echten Spur geht auch an die Schattenspur; ihre Quelle wird mit `_connectNodes` verbunden. Ausgewertet wird die berechnete Lautstärke, nie `gain.value`. **Schleifen:** Gasthaus Lindenfeld (Kamin) und Lagerfeuer je 6 s stehen: jedes Fenster von 2048 Werten nach der Einblendung (ab 1,2 s) ≥ 0,95 · Ziel − 0,005 und ≤ größtes Ziel der letzten Sekunde + 0,02, mindestens 50 Fenster, im Stillstand kein Automationsaufruf. Dieselbe Stelle mit abgeschalteter Schwelle (neue Rampe in jedem Pflegetakt, 5 s): dieselben Grenzen. Zweimal am Lagerfeuer vorbei: nie unter 0,5 · kleinstes Ziel der letzten 0,35 s − 0,01, nie über größtes Ziel der letzten Sekunde + 0,02, mindestens 20 Fenster. **Neue Fälle (Nachbesserung 3):** a) Laden eines Spielstands, Dekodierung von BGM und BGS gehalten und 30 ms bzw. ein Bild vor `Scene_Map.start` freigegeben (`_onLoad` und `Scene_Map.isReady` gehalten): 2 s ab dem Verbinden nie unter 0,9 · Ziel, nie über 1,02 · Ziel + 0,002. b) Pause (Schalter 30), `fadeOutBgs(1)`, dann ME „Inn“: ab 1,05 s nach dem Ausblenden bis 1 s nach dem ME höchstens 0,005. c) ME „Inn“, nach 0,9 s `fadeOutBgs(1)`: Ausblendung höchstens gedämpfter Wert + 0,005, danach bis 1,2 s nach dem ME höchstens 0,005. d) `play()` und `WeltKlang._rampe` auf 80 % im selben Ablauf, BGM und BGS: 0,6 s ab dem Verbinden zwischen 0,8 · Ziel − 0,01 und Ziel + 0,01. e) Startblitz: mindestens 30 Starts mit Einblendung (10 × ME „Shock1“ abgebrochen, 8 × Gasthaustür hin und zurück), Belastungsprobe 3 ms zwischen Start und `fadeIn`; die ersten 4 Renderquanten nach dem Verbinden höchstens 10 % des Ziels. Starts mit weniger als 3 Messwerten im Fenster zählen nicht und werden gesondert genannt. f) BGS-Start während eines ME (Tür ins Gasthaus, Sprung in den Wald): vom Verbinden bis 20 ms vor dem ME-Ende (Audiozeit des ersten `stopMe`, danach beginnt das Zurückholen) höchstens MV-Ziel · 0,35 + 0,003. g) BGS-Regler im Optionsmenü 100 → 50 → 100: 0,5–0,7 s nach jeder Änderung liegt das Lagerfeuer innerhalb von ±3 % des erwarteten Anteils (50 % bzw. 100 %). **Gegenprobe:** `TK_NUR=T19` mit dem Plugin-Stand vor Nachbesserung 3 (Kopie im Scratchpad, über den Testserver ausgeliefert): a–g scheitern, die vier Schleifen-Prüfungen bestehen. **Neue Fälle (Nachbesserung 4):** h) Eigener BGS-Puffer (Drips, MV-`WebAudio` in Schleife) auf der Wiese: alle 25–45 ms `WeltKlang._rampe` (0,3 s), nach der halben Zeit reihum `volume`-Setter, `fadeOut(0,3)` oder `fadeIn(0,2)` mitten in der laufenden Rampe, bis 25 kritische Neuplanungen (alte Rampe läuft, t · 48000 knapp über der Blockgrenze, alter Rampenstart sichtbar anders), mindestens 8 s, höchstens 30 s, mindestens 150 Rampen: kein einzelner Ausreißer in dieser Reihe und in keiner anderen T19-Aufnahme. Kritische Blockanfänge gibt es nur in etwa den ersten zwei Dritteln jeder Zweierpotenz der Audiozeit (keine z. B. von 350 bis 512 s und von 699 bis 1024 s), deshalb zusätzlich h2) unabhängig von der Audiouhr: OfflineAudioContext (48 kHz, 12 s, Gleichspannung 1), ein MV-`WebAudio`-Objekt, dessen Knoten MVs `_createNodes` mit WeltKlangs Hook im Offline-Kontext anlegt. An Blockanfängen mit F/48000 · 48000 > F (Abstand mindestens 50 ms; `suspend` rundet auf den Blockanfang auf, daher (F − 64)/48000) startet 40 ms vorher eine Rampe, bei F folgt reihum `rampe`, `fadeOut`, `volume` oder `fadeIn`; `WebAudio._context` zeigt nur innerhalb der Haltepunkte auf den Offline-Kontext. Je Weg mindestens 10 kritische Neuplanungen, alle Haltepunkte genau am geplanten Blockanfang, kein Ausreißer. **Gegenprobe (Nachbesserung 4):** `TK_NUR=T19` mit dem Plugin-Stand vor Nachbesserung 4: h) scheitert (27 Ausreißer in der Reihe bei 29 kritischen Neuplanungen, 9 in den übrigen T19-Aufnahmen), h2) scheitert (91 Ausreißer an 88 kritischen Blockanfängen), alle übrigen 14 Prüfungen bestehen. **Neuer Fall (Nachbesserung 5):** a2) Spielstand aus einem anderen Datenstand (ID 58569641) im Gasthaus Lindenfeld (Town2, Raumton People2), MV lädt die Karte über einen Transfer an dieselbe Stelle neu; Dekodierung gehalten und 30 bzw. 100 ms vor `Scene_Map.start` freigegeben, dazu einmal ohne Halten: Markierung weg, genau ein Protokolleintrag `karte` mit `zurueck`, BGM und BGS 2 s ab dem Verbinden nie unter 0,9 · Ziel, nie über 1,02 · Ziel + 0,002. **Auswertung a und a2:** Höchstens 4 führende Renderquanten, die ganz 0 sind, zählen nicht (`mmAb`, im Ergebnis als „Anfang ohne Signal“ genannt). Der Aufzeichner hängt ab dem Anlegen des Knotens an der Schattenspur, ihre Quelle erst ab `_connectNodes`; fällt dazwischen eine Blockgrenze, zeichnet er davor Blöcke ohne Signal auf, obwohl der echte Knoten nie 0 war und der Ton erst danach beginnt. Nachgestellt in 1 von 12 Ladevorgängen: 3 ms zwischen Anlegen und Verbinden, nur der erste Block 0, kein Automationsaufruf auf 0. Eine Einblendung (nach dem ersten Block nicht mehr ganz 0) und ein Einbruch (folgt auf einen hörbaren Wert) bleiben sichtbar, 5 und mehr Blöcke 0 zählen voll. **Gegenprobe (Nachbesserung 5):** `TK_NUR=T19` mit dem Plugin-Stand vor Nachbesserung 5: a2) scheitert (Protokoll `transfer gasthaus`, Raumton People2 in allen drei Ladevorgängen bis auf 0 % des Ziels), alle übrigen Prüfungen bestehen. **Kleinigkeiten vor dem Release:** h) läuft jetzt in einem eigenen, frischen Echtzeit-Kontext (`new AudioContext` mit derselben Abtastrate, Audiozeit ab 0, dort liegen kritische Blockanfänge dicht): ein MV-`WebAudio`-Objekt mit Gleichspannung 1 als Quelle, Knoten über MVs `_createNodes` mit WeltKlangs Hook, `WebAudio._context` zeigt nur während jedes einzelnen Aufrufs auf diesen Kontext; aufgezeichnet wird der echte Gain-Ausgang. Bestanden nur mit mindestens 25 kritischen Neuplanungen, sonst ausdrücklich „nicht prüfbar“. Bis dahin lag die Reihe im ganzen Lauf bei einer Audiozeit ohne kritische Blockanfänge (Prüfrunde 5: 0 kritische Neuplanungen, trotzdem grün; dort sicherte allein h2 den Fall). Jetzt `TK_NUR=T19`: kritisch 25 bei Audiozeit 0,3–8,3 s, 0 Ausreißer. Gegenprobe mit dem Plugin-Stand vor Nachbesserung 4: h) scheitert (24 Ausreißer in der Reihe), h2) scheitert (91). e2) Startblitz bei leerer Zeitleiste: direkt nach dem ersten `cancelScheduledValues` eines frisch verbundenen Knotens 12 ms warten (wie ein Renderblock, der die Zeitleiste wegen des Try-Locks nicht lesen kann), 8 × ME „Shock1“ abgebrochen und 8 Zonensprünge; mindestens 20 Starts mit Einblendung, die ersten 8 Renderquanten höchstens 10 % des Ziels. Gegenprobe mit dem Plugin-Stand davor: 25 von 25 Starts mit Blitz (108,7 % des Ziels). g2) Musik- und Umgebungsregler 0, Sprung in die Steppe, während Field1 auf 0 einblendet beide Regler 100: 0,3–1,5 s nach dem Ende der Einblendung BGM ≥ 0,95 · Ziel und BGS ≥ 0,9 · Ziel (beide ≤ 1,02 · Ziel + 0,002); Gegenprobe im selben Fall: `fadeOutBgm(2)` in der Pause, nach 0,5 s Regler 60, danach höchstens 0,005. Mit dem Plugin-Stand davor bleiben BGM und BGS bei 0 % des Ziels. Auswertung d) jetzt wie a und a2 ohne führende Quanten ganz 0 (`mmAb`), e) und e2) über die ersten 4 bzw. 8 Quanten nach höchstens 4 führenden Quanten ganz 0 (`mmN`; ein Blitz ist nie ganz 0). Gesamtläufe vom 22.12.2026 nach dem Abschluss (zweimal 127 von 127): e) 42 Starts, 0 Blitze (12 bzw. 15 Fenster nach Quanten ohne Signal versetzt); e2) 25 Lücken, 25 Starts mit Einblendung, 0 Blitze; g2) Field1 und Wind1 bei 100 % des Ziels, Gegenprobe 0,000; h) eigener Kontext, Audiozeit 0,3–8,8 s, 235 bzw. 221 Rampen, kritisch 25 bzw. 26, 0 Ausreißer; h2) 162 Haltepunkte, kritisch 88, 0 Ausreißer. |

Am Ende den Spion und `WeltKlang.protokoll` als JSON in den Ausgabeordner schreiben.

### 7.5 Builds

- **HTML:** `node build_single.js <scratchpad>/klang/owrpg.html "Open-World-RPG"` (ohne `KLANG`).
  - kein `FEHLEN`
  - Ein kleines Prüfskript liest `window.__EMBED.audio` aus der HTML. Jeder Eintrag muss nach base64-Dekodierung SHA-256-gleich mit seiner Quelldatei sein.
  - Spiel stumm über `serve.cjs <ordner> 8401 owrpg.html`: T2 und eine Stichprobe aus T6; `_bgmBuffer.isReady()` innerhalb von 10 s; kein `_hasError`.
  - Loop-Punkte erhalten: Möwenkap Town3 mit `_loopStart` ≈ 17,45 s, Kreuzweg Town4 ≈ 8,33 s, Lindenfeld Night (BGS) ≈ 12,99 s.
  - Nach Freigabe dasselbe mit `KLANG=kompakt`.
- **Windows:** `node build_windows.js <scratchpad>/klang/win "Open-World-RPG"`, nur Dateiprüfung.
  - Jede `www/audio/**/*.ogg` ist SHA-256-gleich mit `Projekt/audio`.
  - Kein benutzter Name fehlt.
  - Game.exe wird nicht gestartet.

### 7.6 Regression

- `node check.mjs`: 0 Probleme.
- `node reach_game.cjs --welt`: 0 Probleme; auf der Oberwelt sind nur Gezeitengrotte und Schild nicht zu Fuß erreichbar.
- `node walkthrough.cjs <html> - --test`: kompletter Durchlauf ohne Fehler.

### 7.7 Abnahme

- Alle Prüfungen aus 7.2 bis 7.6 sind grün.
- Jede neu kopierte Datei ist SHA-256-gleich mit ihrer Quelle. Keine Audiodatei wurde erzeugt oder umkodiert, auch nicht im Build.
- Die Dungeon-Musik ist unverändert.
- Im stummen Test gibt es keine unerwarteten Neustarts (T5, T6, T8, T9, T10, T11).
- Die Builds laufen ohne `FEHLEN`, und der Größenbericht nach 6.6 liegt vor.
- Vor dem Release müssen die Entscheidung 2.3 (HTML) und möglichst die Hörprobe vorliegen.

---

## 8 Reihenfolge der Umsetzung

1. `ids.mjs` und `db.mjs`.
2. `towns.mjs`, `town_cozy.mjs`, `town_plans3.mjs`, `pois.mjs`.
3. `klang.mjs` und `gen_world.mjs`. Danach `node db.mjs` und `node gen_world.mjs`.
4. `node ../build/klang_dateien.cjs --kopieren`, danach `--pruefen`.
5. `WeltKlang.js`.
6. `check.mjs`, `klang_sim.mjs` und `t_klang.cjs` laufen lassen. Werte werden nur in `klang.mjs` nachjustiert.
7. `assets.js`, `build_single.js`, `build_windows.js` mit den Build-Prüfungen, Ausgabe in den Scratchpad.
8. Doku (Abschnitt 9).
9. Hauptsession: Entscheidung 2.3, Hörprobe, Secret-Prüfung, Commit, Release, Walkthrough-Video und interaktive Karte. Keine Commits durch die Umsetzung selbst. `extract.cjs:323` zeigt für Weltkarten danach keine Musik mehr; optional dort die Zonenmusik aus `WeltKlang.json` anzeigen.

---

## 9 Doku

- **`README.md`:**
  - Plugin-Liste um `WeltKlang.js` ergänzen: „Gebietsmusik, Raumklang und Umgebungsgeräusche“.
  - Werkzeuge nennen: `klang.mjs`, `klang_dateien.cjs`, `klang_sim.mjs`, `t_klang.cjs`.
  - Zeile 125 durch den Rechtevermerk aus 6.7 ersetzen.
- **`STAND.md`:**
  - neuer Abschnitt „Musik und Umgebungsgeräusche“: Zonenraster, Plugin, `WeltKlang.json`, Raumarten und Faktoren, Pausenschalter 30
  - Zeile „Gebietsmusik … fehlt noch, überall Field1“ entfernen
  - Inhaltszeile korrigieren: 79 Innenräume (Map031–109), Dungeons Map300–307
  - Build-Zeile: „Klänge unverändert (Original-m4a)“ statt „Musik 64 kbit/s“
  - Auf Inhalt Bezug nehmen, nicht auf Zeilennummern; die Datei hat gerade ungesicherte Änderungen der Hauptsession.
- **`CHANGELOG.md`**, Abschnitt „In Arbeit (v0.2)“, neuer Punkt **Musik und Umgebungsgeräusche**, einfach formuliert:
  - Jedes Gebiet und jeder Ort hat eigene Musik (18 Stücke aus dem RPG Maker, unverändert; Nachbesserung 14.12.2026: vorher 17). Die Dungeon-Musik bleibt gleich.
  - In Häusern läuft die Ortsmusik leiser weiter. Im Gasthaus reden die Gäste und das Feuer knistert, in der Schmiede hämmert es, in Läden murmelt es.
  - Draußen gibt es Wind, Grillen, Flussrauschen und Brandung. In den Dörfern sind Tiere, Brunnen und die Schmiede zu hören, aus der passenden Richtung und leiser, je weiter weg.
  - Die Musik blendet weich über und flackert an Grenzen nicht.
  - Die Handy-Version spielt die Musik jetzt mit den richtigen Wiederholpunkten.
- **`LIES-MICH.txt`** (in `build_windows.js`) und die Release-Notizen bekommen den Vermerk aus 6.7.

---

## 10 Bekannte Grenzen, Hörprobe

### 10.1 Grenzen (gemessen, nicht angehört)

- **Nähte:**
  - 03_Fantasy_Forest beginnt alle 58 s hörbar neu.
  - 03_Ice_Labyrinth hat alle 104 s eine Pause von 0,2 s; Wind2 deckt sie zu.
  - Town1 und Town2 haben eine leichte Stufe an der Naht.
  - 03_Snow_Town (36 s) und 03_Creeping_Darkness (45 s) haben kurze Loops.
- **Fehlende Klänge:** Vogelgezwitscher, Möwen, Grillen als Einzelklang, Amboss und Tavernenmusik gibt es in den erlaubten Quellen nicht. Wald und Küste bekommen deshalb Wind und Brandung.
- **Handy:** Jeder Zonenwechsel dekodiert einen Titel neu; deshalb Hysterese, Mindestdauer und keine Überlappung. Safari/iOS ist ungetestet (nur Headless-Chrome).
- **Ein BGS-Kanal in MV:** Schleifen laufen als eigene MV-WebAudio-Puffer (höchstens 3). Sie werden bei Kampf, Transfer, Titel, Spielende und Laden ausdrücklich gestoppt.
- **Leise abgemischte Titel** bleiben trotz Vol 100 ruhiger als die Gebiete. Das ist gewollt und Teil der Hörprobe.

### 10.2 Hörprobe für den Nutzer (über die Hauptsession, freiwillig)

| Bereich | Stücke |
|---|---|
| Musik aus BaseResource | 03_Fantasy_Forest (Wald), 03_Passage_of_Eternal_Times (Wüste), 03_Ice_Labyrinth (Schneefeld), Theme5 (Nadelwald, Nachbesserung 14.12.2026), 03_The_Calm (Sumpf), 03_Adventurers (Gebirge), 03_Creeping_Darkness (Schattenland), Town3 (Möwenkap), Town4 (Kreuzweg), Town5 (Oase), Town7 (Felsenhall), Town8 (Sylvenheim), 03_Snow_Town (Frostwacht) |
| Musik aus dem RTP | Field2 (Grünmark), Field1 (Steppe), Town2 (Lindenfeld), Town1 (Moorwinkel), Ship2 (Schiff) |
| Geräusche | Wind1–4, Wave2, People1/2, Fire1/3, Clock, Night, Darkness, River, Drips; SE Chicken und Bell1 (Hafenglocke) |

Alternativen, falls etwas nicht gefällt:

| Bereich | Alternative | Quelle |
|---|---|---|
| Wüste | 03_Ruin_Rummage | BR |
| Gebirge | Ship3 | RTP |
| Möwenkap | Town6 | BR |
| Felsenhall | Castle2 | RTP |
| Wald | Field3 | BR, leise abgemischt |
| Nadelwald | Field3 (−18,2 LUFS, auch mit Vol 100 deutlich leiser) oder 03_Lonely_Departure (wehmütig, Vol 97) | BR |
| Hafenglocke | Bell3 | RTP |

Ein Austausch geschieht nur in `klang.mjs`. Danach `node gen_world.mjs` und `klang_dateien.cjs --kopieren`/`--pruefen`. Nicht mehr benutzte Kopien meldet `--pruefen`; sie werden dann entfernt.

## Zu kopierende Ressourcen

- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_Fantasy_Forest.ogg -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/03_Fantasy_Forest.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_Fantasy_Forest.m4a -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/03_Fantasy_Forest.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_Passage_of_Eternal_Times.ogg -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/03_Passage_of_Eternal_Times.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_Passage_of_Eternal_Times.m4a -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/03_Passage_of_Eternal_Times.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_Ice_Labyrinth.ogg -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/03_Ice_Labyrinth.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_Ice_Labyrinth.m4a -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/03_Ice_Labyrinth.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_The_Calm.ogg -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/03_The_Calm.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_The_Calm.m4a -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/03_The_Calm.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_Adventurers.ogg -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/03_Adventurers.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_Adventurers.m4a -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/03_Adventurers.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_Creeping_Darkness.ogg -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/03_Creeping_Darkness.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_Creeping_Darkness.m4a -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/03_Creeping_Darkness.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/Town3.ogg -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/Town3.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/Town3.m4a -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/Town3.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/Town4.ogg -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/Town4.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/Town4.m4a -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/Town4.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/Town5.ogg -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/Town5.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/Town5.m4a -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/Town5.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/Town7.ogg -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/Town7.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/Town7.m4a -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/Town7.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/Town8.ogg -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/Town8.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/Town8.m4a -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/Town8.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_Snow_Town.ogg -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/03_Snow_Town.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_Snow_Town.m4a -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/03_Snow_Town.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/Theme5.ogg -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/Theme5.ogg (Nachbesserung 14.12.2026)
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/Theme5.m4a -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/Theme5.m4a (Nachbesserung 14.12.2026)
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgs/Wind1.ogg -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgs/Wind1.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgs/Wind1.m4a -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgs/Wind1.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgs/Wind2.ogg -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgs/Wind2.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgs/Wind2.m4a -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgs/Wind2.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgs/Wind3.ogg -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgs/Wind3.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgs/Wind3.m4a -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgs/Wind3.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgs/Wind4.ogg -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgs/Wind4.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgs/Wind4.m4a -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgs/Wind4.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgs/Wave2.ogg -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgs/Wave2.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgs/Wave2.m4a -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgs/Wave2.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgs/People1.ogg -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgs/People1.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgs/People1.m4a -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgs/People1.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgs/People2.ogg -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgs/People2.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgs/People2.m4a -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgs/People2.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgs/Fire1.ogg -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgs/Fire1.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgs/Fire1.m4a -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgs/Fire1.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgs/Fire3.ogg -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgs/Fire3.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgs/Fire3.m4a -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgs/Fire3.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgs/Clock.ogg -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgs/Clock.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgs/Clock.m4a -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgs/Clock.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/se/Chicken.ogg -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/se/Chicken.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/se/Chicken.m4a -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/se/Chicken.m4a
