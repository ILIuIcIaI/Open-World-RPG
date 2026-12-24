# Ausarbeitung Stimmung zuerst

_Aus dem Planungsablauf vom 24./25.11.2026 (Workflow wf_791aae67-7bf, nur gelesen, nichts geändert). Dient als Grundlage für die Umsetzung von Update v0.2._

# Spezifikation: Musik und Umgebungsgeräusche (Update v0.2, Punkt 2)

Blickwinkel: **Stimmung zuerst.** Jede Gegend, jeder Ort und jede Raumart soll sofort unverwechselbar klingen. Die Umgebung soll reich, aber nie nervig sein.

Grundlage: Code und Daten des Projekts (nur gelesen), der Audiokatalog im Scratchpad (`audiokatalog/katalog.csv`) und eigene Größenmessungen (`scratchpad/klangspec/sizes.cjs`, `htmlaudio.cjs`, beide nur lesend). Im Projekt wurde nichts geändert. Die Stimmungen der Stücke sind aus Name und Messwerten geschätzt, nicht angehört (Tests müssen stumm bleiben).

---

## 0 Kurzfassung

- **Klangbild in drei Ebenen:**
  - Musik (BGM) je Gebiet, Ort und Raumart.
  - Ein Grundgeräusch (BGS) je Zone bzw. Raum.
  - Sparsame, ortsabhängige Klänge: Fluss, Brandung, Lagerfeuer, Brunnen, Oasenquelle als leise Schleifen. Dazu Tiere, Schmiedehammer, Frösche, Krähen als seltene Einzelklänge, mit Lautstärke und Pan nach Entfernung.
- **Neues Plugin `Projekt/js/plugins/WeltKlang.js`**, in `plugins.js` direkt nach `WeltNahtlos`. Es steuert die Welt-Teilkarten über eine vom Generator berechnete **Zonenkarte**:
  - Raster aus 8 × 8 Feldern, geglättet.
  - Orte sind eigene Zonen.
  - Straßen, Strände und Brücken gehören zum umgebenden Gebiet.
  - Wechsel mit Hysterese, Mindestverweildauer und Überblenden.
  - Die Regionen (Ebene 5) bleiben unverändert.
- **Welt-Teilkarten ohne Autoplay.** Damit startet nichts mehr hinter dem Plugin Field1 neu, auch nicht im nahtlosen Wechsel (`WeltNahtlos.js:157`).
- **Innenräume:** derselbe Ortstitel, nur leiser (MV ändert bei gleichem Namen nur die Lautstärke, kein Neustart). Dazu ein Raumton je Art:
  - Gasthaus: Stimmengewirr und Kamin
  - Laden: leises Gemurmel
  - Schmiede: Esse und Hammer
  - Wohnhaus: Kamin und/oder Uhr
  - Ältestenhaus: eigenes ruhiges Stück und Uhr
- **Dungeons:** Die Musik bleibt exakt wie heute (Dungeon1–3, Lautstärke 75). Neu ist nur, dass beim Betreten das Außen-BGS stoppt.
- **Dateien:** 44 Dateien aus `dlc/BaseResource/audio` werden byte-gleich ins Projekt kopiert (10 BGM, 11 BGS, 1 SE, je .ogg und .m4a, zusammen 79,3 MB). 8 weitere benutzte Stücke liegen schon im Projekt-RTP. Aus ExtraAssets wird nichts verwendet.
- **Builds:** Sie kodieren keine Klänge mehr um. Eine Herkunftsprüfung per SHA-256 belegt, dass jede benutzte Klangdatei ein unverändertes Original ist.

---

## 1 Regeln und offene Freigaben

### 1.1 Wie die Nutzerregel eingehalten wird

- **Nichts komponiert, synthetisiert oder bearbeitet:** Es werden nur vorhandene Original-Dateien benutzt.
  - Quellen: `Projekt/audio` (= `NewData/audio`, Standard-RTP) und `dlc/BaseResource/audio`.
  - **Nicht verwendet:** `ExtraAssets/2000bgm`, `BaseResource_Compressed` (außer mit Freigabe F2), Beispielprojekte.
- **Kopien:** Jede kopierte Datei wird byte-gleich übernommen und per SHA-256 gegen die Quelle geprüft (Abschnitt 5.2).
- **Abspielen nur mit MV-Mitteln:**
  - AudioManager bzw. die WebAudio-Klasse von MV mit `volume`, `pitch`, `pan`.
  - Die MV-eigenen Blenden `fadeIn`/`fadeOut`.
  - Keine eigenen WebAudio-Knoten (kein Filter, kein Hall), kein zweiter AudioContext.
  - Alle Puffer hängen wie jeder MV-Klang an `WebAudio._masterGainNode`.
- **Builds:** Die bisherige ffmpeg-Neukodierung von BGM/BGS/ME in `build_single.js:48` ist technisch ein Umkodieren. Sie entfällt (Abschnitt 5.4).

### 1.2 Vom Nutzer zu klären (fragt die Hauptsession)

- **F1 – Gilt BaseResource als „RTP“?**
  - Der Nutzer schrieb „aus dem RTP“.
  - Der Auftrag erlaubt ausdrücklich auch `dlc/BaseResource` (offizielle, mit MV installierte Grundressourcen).
  - Ohne BaseResource gibt es keine Stimmen, kein Kaminfeuer, keine Uhr und nur 11 freie Musikstücke.
  - Diese Spezifikation geht von **Ja** aus und nimmt RTP-Stücke überall dort, wo sie passen (8 von 18 Titeln).
  - Meint der Nutzer streng nur das Standard-RTP, gilt die Rückfallebene in Abschnitt 8.
- **F2 – Klangquelle der Handy-HTML.** Ohne Umkodieren gibt es zwei Wege:
  - **(A) Original-m4a unverändert:** regelkonform, aber die HTML wächst auf ca. 135 MB. Für Handys zu groß.
  - **(B) Offiziell komprimierte Fassungen derselben Stücke** aus `dlc/BaseResource_Compressed/audio`:
    - unverändert verwendet, ca. 55 MB
    - Loop-Tags erhalten (an Town3, Night und 03_Passage_of_Eternal_Times stichprobenhaft bestätigt)
    - Dieser Ordner steht nicht in der erlaubten Liste, braucht also eine Freigabe.
  - **(C) Neukodierung wie in v0.1:** nur mit ausdrücklicher Ausnahme, Loop-Punkte gehen verloren.
  - **Empfehlung: B.** Bis zur Antwort baut `build_single.js` mit A.
- **F3 – Hörprobe.** Die Auswahl ist nur geschätzt. Der Nutzer hört sie am besten einmal im Editor an (Ereignisbefehl „BGM/BGS abspielen“ mit Vorschau-Knopf). Alternativen stehen in den Tabellen.
  - Auf Unsicheres achten: SE `Bell1` (Hafenglocke) und `Book1` (Seitenblättern).

---

## 2 Klangbild

**Lautstärke-Herleitung:** MV wendet `volume` linear an. Ziel draußen ist etwa −12,5 LUFS (wie Field1 mit 80 heute), daraus folgt `Vol = 100 · 10^((−12,5 − LUFS)/20)`, höchstens 100.

- **Leise abgemischte Titel:** The_Calm, Town1, Town3, Town5 und Castle2 bleiben auch bei Vol 100 bei −14 bis −16,6 LUFS. Orte und Moor klingen dadurch etwas ruhiger. Das ist gewollt.
- **Grundgeräusche:** Sie liegen bei −27 bis −31 LUFS, deutlich unter der Musik.
- **Herkunft:** P = Projekt/RTP, B = BaseResource.

### 2.1 Gebiete (Weltzonen)

| Zone (`key`) | Biom (Region) | BGM | Vol | Herkunft | Alternative | Grund-BGS | Vol | Gelegenheitslaute |
|---|---|---|---|---|---|---|---|---|
| Grünmark `wiese` | Wiese (4) | Field2 | 87 | P | 03_A_Gentle_Breeze (B) | Night (Grillen) | 45 | – |
| Wald `wald` | Wald (5) | 03_Fantasy_Forest | 89 | B | Field3 (B) | Wind4 (Blätterrauschen) | 22 | – |
| Steppe `steppe` | Steppe (6) | Field1 | 81 | P | Field4 (B) | Wind1 (weiter, tiefer Wind) | 70 | – |
| Wüste `wueste` | Wüste (7) | 03_Passage_of_Eternal_Times | 99 | B | 03_Ruin_Rummage (B) | Wind4 (Sandwind) | 40 | – |
| Schneefeld `schnee` | Schnee (8) | 03_Ice_Labyrinth | 82 | B | Field3 (B) | Wind2 (pfeifend) | 70 | Wolf, fern: Vol 10–15, alle 70–140 s |
| Nadelwald `taiga` | Taiga (9) | 03_Ice_Labyrinth | 82 | B | – | Wind2 | 45 | Wolf, fern: Vol 10–15, alle 90–160 s |
| Sumpf `sumpf` | Sumpf (10) | 03_The_Calm | 100 | B | Ship1 (P, Naht knackt leicht) | Rain2 (Niesel) | 100 | Frog 18–30, alle 7–16 s; Crow 12–20, alle 35–70 s |
| Gebirge `berg` | Berg (11) | Ship3 | 74 | P | 03_Adventurers (B) | Wind3 (kräftig, tief) | 50 | – |
| Schattenland `schatten` | Schattenland (14) | 03_Creeping_Darkness | 79 | B | 03_Altar_of_Darkness (B, knackt) | Darkness | 20 | Crow 15–22, alle 25–50 s |
| Meer `meer` | Meer, Flachwasser (1, 2) | neutral; im Schiff Ship2 (2.5) | – | | | im Schiff Sea | 30 | – |
| Strand | 3 | gehört zur Nachbarzone (Zonenkarte) | | | | Brandung als Schicht (2.6) | | |
| See, Fluss | 12, 13 | neutral, die Zone bleibt | | | | Fluss als Schicht | | |

Hinweise zu Schnee, Taiga und Sumpf:
- Schnee und Taiga teilen den Titel. Beim Wechsel zwischen ihnen ändert sich nur das BGS (Lautstärke-Rampe, kein Neustart).
- Sumpf mit Vol 100 liegt bei −16,4 LUFS, also bewusst ruhiger.

### 2.2 Orte (draußen)

Zonen-Schlüssel `ort:<Name>`. Wo im Ort kein Grundgeräusch eingetragen ist, wird das BGS ausgeblendet.

| Ort | BGM | Vol | Herkunft | Alternative | Grund-BGS | Vol | Klangquellen im Ort (2.6) |
|---|---|---|---|---|---|---|---|
| Lindenfeld | Town2 | 92 | P | Town6 (B) | Night | 35 | Hühner, Hunde, Katzen, Pferde (Koppel), Schmiedehammer, Brunnen, Teichfrösche (falls ein Teich gebaut wurde) |
| Möwenkap | Town3 | 100 | B | Town6 (B) | – | – | Brandung (Küstenschicht), Katzen, Hund, Hafenglocke am Stegende, Hammer (Werft), Münzen an den Fischständen |
| Sylvenheim | Town8 | 100 | B | 03_Dreamy_Daze (B) | Wind4 | 15 | Hühner, Katzen, Teichfrösche |
| Felsenhall | Castle2 | 100 | P | Town7 (B) | Wind3 | 30 | kräftiger Hammer (Große Schmiede), Hunde, Katze, Pferde, Brunnen |
| Oase Sahir | Town5 | 100 | B | 03_Ruin_Rummage (B) | Wind4 | 18 | Oasenquelle (River, leise), Hühner, Katzen, leiser Hammer (Klingenzelt), Münzen am Basar |
| Frostwacht | 03_Snow_Town | 89 | B | Town8 (B) | Wind2 | 55 | Hunde, Hammer (Eisschmiede), Brunnen (Schneebrunnen) |
| Moorwinkel | Town1 | 100 | P | Town5 (B) | Rain2 | 85 | Ortslaute Frog 20–32 alle 8–18 s und Crow 12–18 alle 40–80 s; Katzen |
| Kreuzweg | Town4 | 100 | B | 03_Chasing_Fortune (B, nur 31 s) | People1 (Marktgemurmel) | 55 | Pferde (2 Koppeln), Hühner, Hunde, Katzen, Münzen an den Ständen, Brunnen, Teichfrösche |

### 2.3 Innenräume

**Grundregel je Raumart.** Der Ortstitel klingt leiser als draußen. Beispiel Lindenfeld: Town2 92 draußen, 55 im Gasthaus, 51 im Laden, 46 in Schmiede und Wohnhaus. Bei Ortsmusik mit Vol 100 sind es 60 / 55 / 50 / 50.

| Raumart (`type`) | Musik | Raumton (MV-BGS) | Schicht (Feuerstelle, ortsabhängig im Raum) | Laute |
|---|---|---|---|---|
| Gasthaus `inn` | Ortsmusik × 0,6 | People2 40 (Stimmengewirr, ca. −24 LUFS) | Fire1 50 am Steinofen (9,3) | – |
| Laden `shop` | Ortsmusik × 0,55 | People1 40 (leises Gemurmel) | – | – |
| Schmiede `smith` | Ortsmusik × 0,5 | Fire3 28 (Esse) | – | Hammer 40–50, Serie aus 2–3 Schlägen im Abstand 0,45 s, alle 3–7 s |
| Ältestenhaus `elder` | **Theme2 60** (eigenes ruhiges Stück, P; Alternative 03_Childhood_Memories, B) | Clock 45 (Uhr) | – | Book1 30–35, alle 40–80 s |
| Wohnhaus `home` | Ortsmusik × 0,5 | je Haus fest im Wechsel: A still, B Clock 35, C Clock 40 | A Fire1 50, B Fire1 40, C keine (Ofen bei (11,3)) | – |

Warum das Ältestenhaus eine eigene Musik bekommt: Dort wird die Geschichte erzählt. Theme2 ist leiser abgemischt und landet bei Vol 60 bei etwa −18,5 LUFS. Ist das nicht gewünscht, wird es wie ein Wohnhaus behandelt (Ortsmusik × 0,5).

**Ausnahmen je Ort oder Haus.** Die Schlüssel sind Ort und Raumart (`RAUM_ORT`) bzw. Ort und `key` aus `town_plans3.mjs` (`RAUM_HAUS`).

| Ort / Haus | Änderung |
|---|---|
| Kreuzweg: Großes Rasthaus (inn) | People2 50, Fire1 45 (vielbesucht) |
| Frostwacht: Langhaus „Zum Bären“ (inn) | Schicht Fire3 22 am Herd (großes Feuer) |
| Oase Sahir: Karawanserei (inn) | keine Feuerstelle |
| Sylvenheim: Rasthaus „Moosbett“ (inn) | People1 70 statt People2 (ruhiges Waldvolk) |
| Moorwinkel: Pfahlschänke (inn) | People1 70; Schicht Rain2 70 (Regen auf dem Dach) |
| Möwenkap: Gasthaus „Zum Anker“ (inn) | Schicht Wave2 20 (gedämpfte Brandung) |
| Möwenkap `shop` (Fischmarkt) | People1 55 |
| Oase Sahir `shop` (Basarzelt) | People1 55; Schicht Wind4 15 (Zeltwand); Laut Coin 22–26 alle 20–45 s |
| Kreuzweg `shop` (Handelskontor) | People1 55; Laut Coin 22–26 alle 20–45 s |
| Felsenhall `smith` (Große Schmiede) | Fire3 35; Hammer 45–55 alle 2,5–5 s |
| Oase Sahir `smith` (Klingenzelt) | zusätzlich Schicht Wind4 15 |
| Sylvenheim `smith` (Stabschnitzer), Moorwinkel `smith` (Reusenmacher) | keine Esse: kein Raumton, kein Hammer |
| Kreuzweg `smith` (Waffenhändler) | wie ein Laden: People1 35, kein Hammer |
| Wohnhäuser Frostwacht | immer Kamin: A Fire1 60; B Clock 35 und Fire1 55 |
| Wohnhäuser Oase Sahir | kein Kamin: Clock 40 oder still |
| Wohnhäuser Moorwinkel | Raumton Rain2 70 (Regen auf dem Dach); jedes zweite Haus Schicht Fire1 45 |
| Ältestenhaus Frostwacht und Felsenhall | zusätzlich Schicht Fire1 40 (ohne Position) |
| Oase Sahir: Zelt der Sippenmutter | Schicht Wind4 15 |
| Moorwinkel: Hütte der Moormutter | Schicht Rain2 60 |
| Lindenfeld `home` (Jorins Elternhaus) | Fire1 55, kein Raumton |
| Lindenfeld `farmE` (Hof Sonnenfeld) | Fire1 50; Laut Chicken 12–18 alle 25–50 s |
| Kreuzweg `stall` (Stallmeisterhaus) | kein Raumton; Laut Horse 18–25 alle 25–50 s |
| Möwenkap `mira` (Miras Haus) | Raumton Wave2 20 |

Jeder Innenraum setzt `autoplayBgs = true`, bei „still“ mit leerem Namen. Damit endet das Außen-BGS (Wind, Grillen, Regen) beim Betreten immer.

### 2.4 Dungeons

Die Musik bleibt exakt wie heute (`content.mjs:19-44`, Zeile 73):

| Karte | Dungeon | BGM | Vol |
|---|---|---|---|
| 300 | Bienenhöhle | Dungeon1 | 75 |
| 301 | Wurzelruine | Dungeon2 | 75 |
| 302 | Mine | Dungeon3 | 75 |
| 303 | Sonnengrab | Dungeon1 | 75 |
| 304 | Tempel | Dungeon2 | 75 |
| 305 | Eisgrotte | Dungeon3 | 75 |
| 306 | Gezeitengrotte | Dungeon2 | 75 |
| 307 | Schattenturm | Dungeon3 | 75 |

- **Beim Betreten:** MV-Autoplay wie bisher (sofortiger Start). Neu: `autoplayBgs = true` mit leerem Namen, damit Wind und Brandung nicht mit in die Höhle kommen. WeltKlang stoppt seine Schichten. Neue Höhlenklänge gibt es nicht.
- **Beim Verlassen:** Die Gebietsmusik wird eingeblendet. Ist die Zone dieselbe wie beim Betreten, setzt der alte Titel an seiner gemerkten Stelle fort.

### 2.5 Schiff

- `db.mjs:31`: `boat`, `ship` und `airship` bekommen **Ship2, Vol 81** (MV-Standard fürs Schiff). Ship1 wird nicht mehr benutzt; seine Naht knackt.
- **Beim Einsteigen:** Überblenden zu Ship2 in 1,5 s. BGS **Sea 30**. Nahe der Küste kommt die Brandungsschicht dazu. Die Zonenlogik ruht während der Fahrt.
- **Beim Aussteigen:** Es gilt sofort die Zone des Landefelds, ohne Hysterese.
  - Ist es die Zone von vor dem Einsteigen, setzt deren Titel an der gemerkten Stelle fort.
  - Sonst blendet der Zonentitel ein.

### 2.6 Klangquellen

**Schichten** sind leise Schleifen, höchstens 2 gleichzeitig. Bei mehr Kandidaten spielen die zwei lautesten.

| Art | Klang | max. Vol | Kern | Reichweite | Erkennung |
|---|---|---|---|---|---|
| Fluss | River (P) | 65 | 1 | 8 | Region 13 im Umkreis 8 der Figur (auch Brücken und Furten) |
| Küste | Wave2 (B) | 60 | 1 | 8 | an Land: Region 1/2 im Umkreis; im Schiff: Land im Umkreis |
| Lagerfeuer | Fire1 (B) | 70 | 1 | 7 | Quellliste (19 Lager, `pois.mjs` `lager`) |
| Brunnen | Drips (P) | 90 | 1 | 4 | Quellliste (4 Brunnen: Lindenfeld, Kreuzweg, Felsenhall, Frostwacht) |
| Oasenquelle | River (P) | 45 | 5 | 9 | Quellliste (Mitte des Oasenteichs) |
| Wasserfall (vorbereitet) | Waterfall2 (B) | 70 | 2 | 12 | A1-Wasserfallkacheln. Erst mit dem Höhen-Update freischalten; dann Waterfall2 kopieren. Heute gibt es keine. |

**Laute** sind Einzelklänge über `AudioManager.playStaticSe`.

| Art | SE | Vol min–max | Abstand (s) | Reichweite | Anzahl Quellen |
|---|---|---|---|---|---|
| Huhn | Chicken (B) | 22–30 | 10–25 | 9 | 27 |
| Hund | Dog | 20–28 | 20–45 | 10 | 11 |
| Katze | Cat | 18–25 | 25–50 | 7 | 18 |
| Pferd | Horse | 22–30 | 25–55 | 10 | 2 |
| Teich | Frog | 18–28 | 8–20 | 10 | je gebautem Ortsteich |
| Schmiede (vor der Tür) | Hammer, Serie aus 2–3 Schlägen | 30–40 (Felsenhall 40–50, Oase 25–30) | 4–8 | 12 | 5 (Lindenfeld, Möwenkap, Felsenhall, Oase Sahir, Frostwacht) |
| Hafen (Stegende Möwenkap) | Bell1 (Hörprobe) | 15–20 | 45–90 | 14 | 1 |
| Markt (Stand) | Coin | 18–24 | 20–45 | 6 | Stände in Kreuzweg, Möwenkap und Oase |

- **Abfall mit der Entfernung:** `f(d) = 1` für `d ≤ Kern`, sonst `max(0, 1 − (d − Kern) / Reichweite)²`. Daraus folgt `vol = max · f(d)`.
- **Pan:** `clamp(dx / 6, −1, 1)`, mal 0,7 bei Lauten, 0,6 bei Punkt-Schichten und 0,5 bei Wasser (Schwerpunkt der Wasserfelder).
- **Tonhöhe:** Tiere 92–108, alles andere 96–104 (über MV `pitch`).
- **Hühner beim Ansprechen:** Das Huhn spielt jetzt `Chicken 60` (`town_cozy.mjs:169`), wie Hund, Katze und Pferd ihren Ton.

### 2.7 Schutz gegen Nerven

- **Abstände:** Zwischen zwei Lauten liegen mindestens 1,2 s. Höchstens 3 Laute in 10 s. Jede Quelle hat ihren eigenen zufälligen Abstand.
- **Kein Laut-Schwall beim Betreten eines Dorfs:** Beim ersten Auftauchen einer Quelle in Hörweite wird ihr erster Laut zufällig innerhalb ihres Abstands verzögert.
- **Wann keine Laute spielen:**
  - bei offenem Textfenster
  - während eines laufenden (nicht parallelen) Ereignisses, eines Transfers oder eines Szenenwechsels
  - im Fahrzeug
- **Lautstärken:** Laute unter Vol 6 entfallen. Alle Laute sind leise; das lauteste ist der Hammer direkt an der Schmiedetür mit Vol 50.
- **Während eines ME** (zum Beispiel Übernachten mit „Inn“): Raumton und Schichten auf 35 %. So ist es beim Schlafen im Gasthaus ruhig.
- **Optionen:** Die Lautstärke-Optionen gelten: Schichten und Raumton folgen der BGS-Option, Laute der SE-Option.

---

## 3 Plugin `Projekt/js/plugins/WeltKlang.js`

### 3.1 Einordnung

- **Eintrag in `plugins.js` direkt nach WeltNahtlos.** `gen_world.mjs` legt ihn an, falls er fehlt (beim Patch in Zeile 75–79):
  `{"name":"WeltKlang","status":true,"description":"Gebietsmusik und Umgebungsgeräusche (braucht WeltNahtlos)","parameters":{"Pausenschalter":"30","Protokoll":"200"}}`
- **Parameter:**
  - `Pausenschalter`: Schalter-Nummer. Ist der Schalter AN, ruhen Gebietsmusik, Umgebung und Laute. Für spätere Zwischensequenzen; die setzen ihn vor eigenen BGM-Befehlen.
  - `Protokoll`: Anzahl gemerkter Klang-Ereignisse für Tests.
- **Daten:**
  - `Projekt/data/WeltKlang.json` wird wie die Datenbank geladen: `DataManager._databaseFiles.push({ name: '$dataWeltKlang', src: 'WeltKlang.json' })`, aber nicht im Kampf- oder Ereignistest (die laden `Test_`-Dateien).
  - Die Handy-HTML bettet die Datei automatisch mit ein (`assets.js:13` nimmt alle `data/*.json`, der Patch `DataManager.loadDataFile` liest sie). Ein eigener Patch ist nicht nötig.
- **Wenn etwas fehlt:** Ohne `WeltNahtlos` oder ohne Daten ist das Plugin aus und schreibt eine Warnung in die Konsole.
- **Aufbau:**
  1. reine Funktionen (laufen auch in Node für `klang_sim.mjs`)
  2. `if (typeof Scene_Map === 'undefined') return;`
  3. alles mit MV-Bezug

### 3.2 Datenmodell `WeltKlang.json`

Erzeugt von `Werkzeuge/world/klang.mjs`, deterministisch, ohne Zeitstempel, etwa 35 KB.

```json
{
  "version": 1,
  "raster": { "zelle": 8, "breite": 125, "hoehe": 125, "daten": "<15625 Zeichen, je Zelle String.fromCharCode(48 + Zonen-Nr.)>" },
  "zonen": [ null,
    { "key": "meer", "name": "Meer", "art": "meer" },
    { "key": "wiese", "name": "Grünmark", "art": "gebiet",
      "bgm": { "name": "Field2", "volume": 87, "pitch": 100, "pan": 0 },
      "bgs": { "name": "Night", "volume": 45, "pitch": 100, "pan": 0 }, "laute": [] },
    { "key": "sumpf", "art": "gebiet", "bgm": {}, "bgs": {}, "laute": [["Frog", 18, 30, 7, 16, 1], ["Crow", 12, 20, 35, 70, 1]] },
    { "key": "ort:Lindenfeld", "name": "Lindenfeld", "art": "ort", "bgm": {}, "bgs": {}, "laute": [] }
  ],
  "quellen": [["huhn", 431, 750], ["feuer", 311, 522], ["brunnen", 429, 745], ["schmiede", 418, 736]],
  "quellArten": {
    "huhn": { "art": "laut", "se": "Chicken", "vol": [22, 30], "abstand": [10, 25], "radius": 9, "tier": true },
    "schmiede": { "art": "laut", "se": "Hammer", "vol": [30, 40], "abstand": [4, 8], "radius": 12, "serie": 3 },
    "feuer": { "art": "schicht", "bgs": "Fire1", "vol": 70, "kern": 1, "radius": 7 }
  },
  "wasser": { "fluss": { "bgs": "River", "vol": 65, "kern": 1, "radius": 8, "regionen": [13] },
              "kueste": { "bgs": "Wave2", "vol": 60, "kern": 1, "radius": 8, "regionen": [1, 2] },
              "wasserfall": null },
  "fahrzeug": { "boat": { "bgs": { "name": "Sea", "volume": 30, "pitch": 100, "pan": 0 } }, "ship": {}, "airship": null },
  "regeln": { "schritteGebiet": 8, "schritteOrtRein": 2, "schritteOrtRaus": 6, "mindestSek": 10, "hoerweite": 14,
              "blende": { "bgmAus": 2.0, "bgmEin": 2.5, "ortAus": 1.2, "ortEin": 1.5, "tuer": 1.0, "bgsAus": 1.5, "bgsEin": 2.0,
                          "rampeTuer": 0.8, "rampeZone": 1.5, "schichtTransfer": 0.4 },
              "maxSchichten": 2, "lautAbstandSek": 1.2, "lautMaxJe10s": 3 },
  "innenraeume": [{ "mapId": 31, "ort": "Lindenfeld", "typ": "inn", "key": "inn", "name": "Gasthaus „Zur Linde“",
                    "bgm": {}, "bgs": {}, "schicht": "Fire1,50,9,3", "laute": "" }],
  "testpunkte": { "wiese": [400, 700], "ort:Lindenfeld": [425, 742], "fluss": [455, 660], "kueste": [0, 0], "feuer": [0, 0], "brunnen": [0, 0] },
  "audio": { "bgm": [], "bgs": [], "me": [], "se": [] }
}
```

Erläuterungen zu den Feldern:
- **Zonen-Nummern:** 0 = neutral (nur Binnenwasser), 1 = `meer`, 2–10 = Gebiete, 11–18 = Orte.
- **Koordinaten:** Alle Quellen und Testpunkte sind Weltkoordinaten 0–999 (= Gesamtkarte − 12).
- **Laute:** `[Name, VolMin, VolMax, SekMin, SekMax, Serie]`.
- **`audio`:** alle Namen, die Plugin und Notizen brauchen. Grundlage für `assets.js` und die Herkunftsprüfung.
- **`innenraeume` und `testpunkte`:** nur für Tests und Doku.

### 3.3 Zonen und Hysterese

- **Zone der Figur:** `zoneBei(wx, wy)` liest das Raster an `floor(wx/8), floor(wy/8)` über `WeltNahtlos.worldPos()`. Das ist unabhängig von der Teilkarte; ein Teilkartenwechsel ändert nichts.
- **Neutral** sind 0 und `meer`: Die aktive Zone bleibt.
- **Nach Transfer, Landung oder Laden in einer neutralen Zelle** (`zoneOderNahe`): Gesucht wird in Ringen bis 4 Zellen die häufigste Landzone, sonst gilt `wiese`.
- **Je neuem Feld** (nur zu Fuß, ohne laufendes Ereignis, Transfer, Szenenwechsel oder Pause):

```js
// rein, ohne MV (auch für klang_sim.mjs). z = {zone, kand, n, seit, vorher}
WeltKlang.entscheide = function(z, neu, istSchritt, bild, R, info) {
    if (info.neutral(neu)) return false;
    if (neu === z.zone) { z.kand = -1; z.n = 0; return false; }
    if (istSchritt) { if (neu === z.kand) z.n++; else { z.kand = neu; z.n = 1; } }
    else if (neu !== z.kand) return false;
    var noetig = info.istOrt(neu) ? R.schritteOrtRein : info.istOrt(z.zone) ? R.schritteOrtRaus : R.schritteGebiet;
    if (z.n < noetig) return false;
    if (!info.istOrt(neu) && bild - z.seit < R.mindestSek * 60) return false;   // vorgemerkt
    z.vorher = z.zone; z.zone = neu; z.kand = -1; z.n = 0; z.seit = bild;
    return true;
};
```

- **Wann gewechselt wird:**
  - Ort betreten: nach 2 Feldern in der Ortszone. Die Ortszone ist um eine Rasterzelle (8 Felder) über den Ortsrand gewachsen, die Ortsmusik setzt also kurz vor dem Baumkranz ein.
  - Ort verlassen: nach 6 Feldern.
  - Gebiet zu Gebiet: nach 8 Feldern.
- **Mindestverweildauer:** 10 s seit dem letzten Wechsel, außer beim Betreten eines Orts.
  - Ist sie noch nicht um, prüft das Plugin alle 30 Bilder erneut (`istSchritt = false`) und wechselt, sobald sie um ist, falls die Figur noch in der Kandidatenzone steht.
- **Kein neuer Wechsel während einer laufenden Blende** (`S.blendeBis`). Der Wunsch wird danach ausgeführt.
- **Nie im selben Bild wie ein Teilkartenwechsel:** `WeltNahtlos.afterSwap` setzt `S.swapBild`, die Schrittauswertung folgt im nächsten Bild. Der Wechsel selbst braucht gedrosselt schon 7,6–12,1 ms (MESSUNG.md).

### 3.4 Musik- und BGS-Wechsel (nur MV-Mittel)

```js
// art: 'gebiet' | 'ort' | 'tuer' (Transfer/Landung) | 'abgleich' (nach Kampf, Menü, Laden, Pausenende)
function setzeBgm(soll, art) {
    var ist = AudioManager._currentBgm, B = D.regeln.blende;
    if (!soll || !soll.name) { abkoppeln('bgm', B.bgmAus); return; }
    if (ist && AudioManager._bgmBuffer && ist.name === soll.name) {           // gleicher Titel: kein Neustart
        rampe('bgm', soll.volume, art === 'tuer' ? B.rampeTuer : B.rampeZone); return;
    }
    var aus = art === 'ort' ? B.ortAus : (art === 'tuer' || art === 'abgleich') ? B.tuer : B.bgmAus;
    var ein = art === 'ort' ? B.ortEin : (art === 'tuer' || art === 'abgleich') ? B.tuer : B.bgmEin;
    var pos = S.aussenBgm && S.aussenBgm.name === soll.name ? (S.aussenBgm.pos || 0) : 0;   // Fortsetzen
    abkoppeln('bgm', aus);
    AudioManager.playBgm(soll, pos);
    AudioManager.fadeInBgm(ein);
    S.aussenBgm = null; S.blendeBis = Graphics.frameCount + Math.ceil(Math.max(aus, ein) * 60);
    protokoll('bgm', soll.name, soll.volume, art);
}
// alter Puffer blendet selbst aus und wird danach gestoppt; der AudioManager ist sofort frei für den neuen Titel
function abkoppeln(kanal, sek) {
    var buf = kanal === 'bgm' ? AudioManager._bgmBuffer : AudioManager._bgsBuffer;
    if (!buf) return;
    if (kanal === 'bgm') { AudioManager._bgmBuffer = null; AudioManager._currentBgm = null; }
    else { AudioManager._bgsBuffer = null; AudioManager._currentBgs = null; }
    buf.fadeOut(sek); S.ausklang.push(buf);
    setTimeout(function() { buf.stop(); var i = S.ausklang.indexOf(buf); if (i >= 0) S.ausklang.splice(i, 1); }, (sek + 0.2) * 1000);
}
```

- **`setzeBgs(soll, art)`:** gleich gebaut, ohne Fortsetzen. Gleicher Name: Rampe. Anderer Name: `abkoppeln('bgs', bgsAus)`, dann `playBgs` und `fadeInBgs(bgsEin)`. Leerer Name: nur abkoppeln.
- **`rampe(kanal, ziel, sek)`:** Die Lautstärke wird je Bild in kleinen Schritten über `AudioManager.playBgm({gleicher Name, volume: v, pitch, pan})` gesetzt. MV ändert bei gleichem Namen nur die Parameter.
- **`anwenden(art, trotzFahrzeug)`:** `setzeBgm(zone.bgm)` und `setzeBgs(zone.bgs)`. Im Fahrzeug nur mit `trotzFahrzeug` (Landung).
- **Stille füllen:** Alle 120 Bilder auf der Welt (zu Fuß, keine Pause, keine Blende): Ist keine BGM aktiv, wird `anwenden('abgleich')` aufgerufen. Das fängt zum Beispiel einen Kampf während einer Blende ab, bei dem `saveBgm` leer war. Fremde laufende Musik wird **nicht** überschrieben; dafür gibt es den Pausenschalter.
- **Warum abkoppeln:** MV kann nicht überblenden. `playBgm` mit neuem Namen stoppt sofort (`rpg_managers.js:1175-1193`), und `fadeOutBgm` leert `_currentBgm` (1251-1256). Das Abkoppeln nutzt nur `fadeOut`/`stop` der MV-WebAudio-Klasse. Annahme: `shouldUseHtml5Audio()` bleibt `false` (rpg_managers.js 1.6.3; in der HTML gepatcht).
- **Fortsetzen mit Position:** Keiner der gewählten Titel hat ein zu langes LOOPLENGTH-Tag. Das Fortsetzen springt also nicht.

### 3.5 Schichten (ortsabhängige Schleifen)

- **Puffer:** `AudioManager.createBuffer('bgs', name)` liefert eine MV-WebAudio, Startlautstärke 0, `play(true, Math.random() * 20)`. Der zufällige Start sorgt dafür, dass die Schicht nicht immer gleich anfängt.
- **Wunschliste:** Bei jedem Schritt (draußen) bzw. alle 6 Bilder (innen) entsteht eine Wunschliste `[{name, vol, pan}]`:
  - aus der Wasserabfrage (Fluss, Küste)
  - aus den Punktquellen der Art `schicht` in Hörweite
  - in Innenräumen aus `<KlangSchicht>`
  - Gleiche Namen werden zusammengefasst (der lauteste zählt), dann nach Lautstärke sortiert und auf `maxSchichten` gekappt.
- **Wasserabfrage je Schritt:** 17 × 17 Felder mit `$gameMap.regionId` um die Figur (lokale Koordinaten).
  - Ergibt die kleinste Entfernung und das mittlere dx für Region 13 (Fluss) bzw. 1/2 (Küste; im Schiff: Landfelder).
  - Radius 8 liegt sicher in der Randkopie: Die Figur ist höchstens 10 Felder vom Kartenrand entfernt.
- **Je Bild:**
  - `s.vol += (ziel − s.vol) · 0,04` und `s.pan += (zielPan − s.pan) · 0,08`
  - `s.buf.volume = AudioManager._bgsVolume · s.vol · duck / 10000` und `s.buf.pan = s.pan`
  - Ziel 0 und `s.vol < 0,5`: `stop()`, Schicht entfernen.
  - Freie Plätze werden mit neuen Wünschen gefüllt.
  - `duck` = 0,35 während eines ME, sonst 1.
- **Innen mit Position** (`<KlangSchicht:Fire1,50,11,3>`): `vol · (0,6 + 0,4 · max(0, 1 − d/12))`, Pan `clamp((x − px)/8) · 0,4`.

### 3.6 Laute (Einzelklänge)

Alle 10 Bilder werden die Kandidaten gesammelt:
- Punktquellen der Art `laut` in Reichweite (Entfernung in Weltkoordinaten, also auch über Teilkartengrenzen)
- Laute der aktiven Zone (Pan zufällig ±0,7)
- Laute aus der Innenraum-Notiz

Ablauf:
- Jede Quelle hat `S.faellig[id]`. Beim ersten Auftauchen wird die Zeit zufällig gesetzt, ohne zu spielen.
- Fällig ist die Quelle mit der frühesten Zeit, sofern die Abstände aus 2.7 erlaubt sind.
- `AudioManager.playStaticSe({name, volume, pitch, pan})`. Der Puffer wird wiederverwendet und nicht bei jedem Laut neu geladen und dekodiert.
- Serien (Hammer): weitere Schläge alle 27 Bilder.
- `WeltKlang.zeitraffer` (Standard 1) teilt alle Abstände, nur für Tests.

### 3.7 Innenräume

- MV-Autoplay setzt Musik und Raumton aus den Kartendaten (Generator, Abschnitt 4).
- WeltKlang liest beim Kartenstart die Notizen:
  - `<KlangSchicht:Name,Vol[,x,y]>`
  - `<KlangLaute:Name,VolMin,VolMax,SekMin,SekMax[,Serie]|…>`
  - Es gibt je Schlüssel nur einen Wert (`DataManager.extractMetadata`), daher die Trennung mit `|`.
- **Beim Betreten:** Die Lautstärke sinkt sofort, während das Bild schwarz ist (Tür zu). Kein Neustart, weil der Titel gleich bleibt.
- **Beim Verlassen:** WeltKlang hebt die Lautstärke in 0,8 s auf den Außenwert. Hatte der Raum einen anderen Titel (Ältestenhaus), blendet er in 1 s aus, und der Ortstitel setzt an der gemerkten Stelle fort.

### 3.8 Verhalten in Sonderfällen

| Fall | Ablauf |
|---|---|
| Nahtloser Teilkartenwechsel | Nichts. Die Weltposition läuft stetig weiter, Puffer und Schichten bleiben, `$gameMap.autoplay()` tut auf Weltkarten nichts mehr (kein Autoplay-Flag). Gebietsgrenzen und Kartengrenzen sind unabhängig. |
| Welt → Innenraum, Dungeon | Vor dem Transfer (`Scene_Map.stop`, nächste Szene Scene_Map) und nur wenn das Ziel keine Weltkarte ist: `S.aussenBgm = AudioManager.saveBgm()`. Schichten blenden in 0,4 s aus. Danach MV-Autoplay der Zielkarte und die Innenraum-Notiz. |
| Innenraum, Dungeon → Welt | `kartenStart(transfer)`: sofort Zone am Ankunftsfeld (ohne Hysterese), `anwenden('tuer')`: Rampe, Fortsetzen oder Einblenden in 1 s. Schichten bauen sich neu auf. |
| Neues Spiel, Ende-Transfer nach Lindenfeld | wie Transfer → Welt |
| Kampf | `Scene_Map.stopAudioOnBattleStart` (Hook danach): alle Schichten, ausklingenden Puffer, Serien und eigenen Static-SE sofort stoppen. MV sichert BGM und BGS mit Position und stellt sie nach dem Kampf mit 0,5 s Einblendung wieder her (`BattleManager.replayBgmAndBgs`). Danach `kartenStart(false)`: Abgleich und neue Schichten. |
| Menü | Musik, BGS und Schichten laufen weiter. Beim Zurückkommen Abgleich, meist ohne Änderung. Keine Laute während des Menüs. |
| Speichern | MV sichert BGM und BGS (`onBeforeSave`). Der WeltKlang-Zustand ist flüchtig. |
| Laden | `fadeOutAll` → Hook `AudioManager.fadeOutBgs` blendet auch die Schichten aus. `DataManager.loadGame` (Hook bei Erfolg) setzt den Zustand zurück. `onAfterLoad` spielt die gesicherte BGM und BGS. `kartenStart(false)` bestimmt die Zone neu, ohne einen gleichnamigen Titel neu zu starten. |
| Schiff einsteigen | MV `getOn` sichert die Gehmusik mit Position. Hook `Game_Vehicle.playBgm` auf Weltkarten: abkoppeln (1,5 s), dann Fahrzeugtitel mit `fadeIn(1,5)` und BGS Sea. Zonenlogik ruht, solange `isInVehicle()`. |
| Schiff aussteigen | Hook `Game_System.replayWalkingBgm` auf Weltkarten: Zone am Feld vor dem Schiff, Zielfeld per `roundX/YWithDirection`. `S.aussenBgm` = gemerkte Gehmusik. `anwenden('tuer', true)`. |
| Titel, Spielende | `Scene_Title.start` bzw. `Scene_Gameover.start` sowie `AudioManager.stopAll`: alles stoppen, Zustand zurücksetzen. |
| ME (Übernachten, Fanfare) | MV hält die BGM an und setzt sie fort. WeltKlang dämpft Raumton und Schichten auf 35 %. |
| Ereignisse | Während eines nicht parallelen Ereignisses keine Zonenwechsel und keine Laute. Zwischensequenzen mit eigener Musik schalten `Pausenschalter` AN (Schichten blenden aus, nichts wird angefasst) und am Ende AUS. Dann folgt ein Abgleich mit Überblenden zur Zonenmusik. Plugin-Befehle: `WeltKlang pause`, `WeltKlang weiter`, `WeltKlang neu`. |
| Späteres Action-Kampfsystem (nur Schnittstelle) | `WeltKlang.pausenPruefer.push(function() { return AK.inCombat; })`. Danach gilt wie beim Pausenende ein Abgleich. `Entwürfe/Kampfsystem/` wird nicht angefasst. |
| Fenster im Hintergrund | MV dämpft den Master (`WebAudio._onHide`). Die WeltKlang-Puffer hängen daran. |

### 3.9 Hooks (vollständig)

| Stelle | Was |
|---|---|
| `DataManager._databaseFiles` | `$dataWeltKlang` (nicht im Kampf- oder Ereignistest) |
| `Scene_Map.prototype.start` (danach) | `WeltKlang.kartenStart(!!this._transfer)` |
| `Scene_Map.prototype.stop` (davor) | wenn `SceneManager.isNextScene(Scene_Map)`: `WeltKlang.vorTransfer()` |
| `Scene_Map.prototype.update` (danach) | `WeltKlang.bild(this)`: Pausenwechsel, Rampen, Dämpfung, Schichten, Schritt, Zeitprüfung, Stille füllen, Laute, Messung |
| `Scene_Map.prototype.stopAudioOnBattleStart` (danach) | `WeltKlang.allesStopp()` |
| `Scene_Title.prototype.start`, `Scene_Gameover.prototype.start` | `allesStopp()` und `zuruecksetzen()` |
| `AudioManager.fadeOutBgs` (danach) | `schichtenAus(duration)` |
| `AudioManager.stopAll` (danach) | `allesStopp()` |
| `Game_System.prototype.replayWalkingBgm` | Welt: `WeltKlang.landen(this._walkingBgm)`, sonst Original |
| `Game_Vehicle.prototype.playBgm` | Welt: Überblenden und Fahrzeug-BGS, sonst Original |
| `DataManager.setupNewGame`, `DataManager.loadGame` (bei Erfolg) | `zuruecksetzen()`: laufende Schichten in 0,5 s ausblenden, Zustand neu |
| `Game_Interpreter.prototype.pluginCommand` | `WeltKlang pause`, `weiter`, `neu` |
| `WeltNahtlos.afterSwap.push(...)` | `S.swapBild = Graphics.frameCount` |

`Game_Map.prototype.autoplay` bleibt unverändert. Die Weltkarten haben kein Autoplay mehr; Innenräume und Dungeons nutzen es wie gewohnt.

### 3.10 Test-Schnittstelle und Leistung

- **Zustand und Abfragen:**
  - `WeltKlang.zustand()`: `{zone, kandidat, schritte, bgm, bgs, schichten: [{name, vol, pan}], ausklang, innen, pausiert}`
  - `WeltKlang.zoneBei(wx, wy)` gibt den Zonenschlüssel zurück.
  - `WeltKlang.protokoll`: Ringpuffer mit `{f, art: 'zone'|'bgm'|'bgs'|'schicht+'|'schicht-'|'laut'|'pause', name, vol, pan, info}`.
- **Leistung:**
  - `WeltKlang.messung`: `{bilder, summeMs, maxMs}` per `performance.now()` um `bild()`.
  - Budget: im Mittel 0,2 ms je Bild, höchstens 1 ms. Der Teilkartenwechsel darf nicht teurer werden.
  - Je Schritt: 289 Regionsabfragen und ein Durchlauf über etwa 100 Quellen.
- **Speicher:** Ein dekodierter BGM-Titel braucht etwa 30 MB PCM. Beim Überblenden liegen kurz zwei im Speicher, BGS-Schichten sind klein. Es gibt keinen Puffer-Cache für BGM.

---

## 4 Generator-Änderungen

Alle unter `Werkzeuge/world/`. Danach `node db.mjs` und `node gen_world.mjs`. Karten nie direkt bearbeiten.

| Datei | Änderung |
|---|---|
| **`klang.mjs` (neu)** | Tabellen `ZONEN`, `QUELL_ARTEN`, `WASSER`, `FAHRZEUG`, `REGELN`, `RAUM_TYP`, `RAUM_ORT`, `RAUM_HAUS` (Werte aus Abschnitt 2) und `baueKlang(ctx, maps)`. Die Funktion berechnet Raster, Quellen, Innenraum-Klang, Testpunkte und die Audioliste und schreibt `Projekt/data/WeltKlang.json`. Am Ende eine Zusammenfassung: Zellen je Zone, Quellen je Art, Innenräume je Art. |
| `gen_world.mjs` | Nach `buildWorld()`: `ctx.klangQuellen = []; ctx.klangHaeuser = [];`. Nach den `afterShape`-Aufrufen (Zeile 29) und **vor** dem Schreiben der Karten: `baueKlang(ctx, maps)`. Zeile 37–38: `emptyMap` **ohne** `bgm` (`autoplayBgm` false, `autoplayBgs` false). Beim Patch von `plugins.js` (75–79) den WeltKlang-Eintrag nach WeltNahtlos sicherstellen und `Pausenschalter` aus `SW.klangPause` setzen. |
| `lib.mjs` `emptyMap` (118–121) | neuer Parameter `bgs`; `autoplayBgs: bgs !== undefined`, `bgs: bgs || {name: '', …}`. Rückwärtskompatibel. |
| `interiors.mjs` | `res.spots.herd`: Wohnhaus `{x: W - 2, y: 3}` (Ofen, Zeile 59), Gasthaus `{x: 9, y: 3}` (Steinofen, Zeile 74). Nur Daten, keine sichtbare Änderung. |
| `towns.mjs` `house()` (80–111) | neuer Parameter `key = null`. Nach `buildInterior` wird ein Eintrag angelegt: `ctx.klangHaeuser.push({ mapId: id, ort: this.t.name, typ: type, key, name, tuer: {x: ox+dx, y: oy+dy+1}, herd: room.spots.herd || null })`. Neue Methode `quelle(typ, x, y)`: `ctx.klangQuellen.push({ typ, x: this.ox + x, y: this.oy + y, ort: this.t.name })` (Gesamtkarten-Koordinaten). |
| `town_cozy.mjs` | `place()` (56–57) reicht `key: spec.key` an `P.house` durch. Zeile 169: Huhn bekommt `E0.se('Chicken', 60)`. Teich (258–269): nach `P.water(...)` folgt `P.quelle('teich', px + (pw - 1) / 2, py + (ph - 1) / 2)`. Marktstand (271–275): `P.quelle('markt', sx + 1, sy + 1)`. |
| `town_plans3.mjs` | Brunnen: Lindenfeld 65 `P.quelle('brunnen', 4, 3)`, Kreuzweg 119 `(1, 1)`, Felsenhall 265 `(3, 3)`, Frostwacht 239 `(-2, 6)`. Nur dieser Platz-Brunnen zählt; der zweite B(147) ist Wanddeko und wird nicht erfasst. Oase 213: `P.quelle('quelle', 0, 0)` (Mitte des Oasenteichs). Möwenkap 160: `P.quelle('hafen', ex, ey)`. |
| `pois.mjs` `lager` (44–48) | nach `put(x + 4, y + 3, B(83))`: `(ctx.klangQuellen ||= []).push({ typ: 'feuer', x: x + 4, y: y + 3 })` |
| `content.mjs` Zeile 73 | Dungeon-`emptyMap` zusätzlich mit `bgs: { name: '', pan: 0, pitch: 100, volume: 90 }`. BGM unverändert. |
| `db.mjs` Zeile 31 | `boat`, `ship`, `airship`: `{ name: 'Ship2', pan: 0, pitch: 100, volume: 81 }` |
| `ids.mjs` | `SW.klangPause = 30` (Name in System.json über db.mjs). Ist die Nummer belegt, die nächste freie nehmen. |
| `check.mjs` | neue Prüfungen, siehe 6.2 |

### 4.1 Zonenraster in `klang.mjs`

Weltkoordinaten; der Index der Gesamtkarte ist `(wy + R) * MW + wx + R`.

1. **Klassifizieren**, je 8 × 8-Zelle:
   - Gezählt werden Landfelder je Zone über `BIO`. Zuordnung: `MEADOW` → wiese, `FOREST` → wald, `STEPPE` → steppe, `DESERT` → wueste, `SNOW` → schnee, `TAIGA` → taiga, `SWAMP` → sumpf, `MOUNTAIN` → berg, `CURSED` → schatten, `HILLS` → wiese. Straßenfelder zählen mit ihrem Biom.
   - Mindestens 16 `TOWN`-Felder: Ortszone des nächsten Ortsmittelpunkts (`ctx.towns`).
   - Sonst Landfelder vorhanden: deren Mehrheit.
   - Sonst nur Strand: „offen“.
   - Sonst nur Wasser: `meer`, wenn Meer/Flachwasser mindestens so viel wie Binnenwasser ist, sonst 0.
2. **Glätten:** zwei Durchgänge 3 × 3-Mehrheit nur über Landzonen. Orte, `meer` und 0 bleiben.
3. **Füllen:** Offene Zellen bekommen die Mehrheit der Landzonen im 5 × 5-Umfeld (bis zu 6 Runden). Der Rest wird `wiese`; so bekommen auch kleine Inseln eine Zone.
4. **Orte wachsen** um eine Zelle über Landzonen.
5. Ausgabe als Zeichenkette mit einem Zeichen je Zelle (Zonen-Nummern ≤ 43, also kein `\`).
6. **Testpunkte:** je Zone die zentralste Zelle mit einheitlichem 5 × 5-Umfeld; Orte: Ortsmitte. Fluss, Küste, Feuer und Brunnen: erster passender Fundort.

Eine parallele Analyse im Scratchpad (`klang_analyse/zonen.mjs`) hat genau dieses Verfahren gemessen. Ergebnis: 45–77 Zellen je Ort.

| Strecke | Verfahren | Wechsel | schnelle Rückwechsel |
|---|---|---|---|
| Straßen | geglättet mit Hysterese | ca. 40 | 0 |
| Straßen | „Region 0 = alte Zone“ | 0 (Musik ändert sich auf Straßen nie) | 0 |
| querfeldein | Region, Hysterese 8 | 1859 | 386 |
| querfeldein | Raster, Hysterese 10 | 1667 | 189 |

Für das Raster sprechen außerdem:
- Ebene 5 wird nur einmal vor den Orten gesetzt (`worldgen.mjs:423`), und Region 0 vermischt Straßen und Orte.
- WeltKampfhintergrund, REGKEY (`content.mjs:226-233`) und das künftige Kampfsystem lesen Regionen. Sie bleiben unberührt.

### 4.2 Quellen in `klang.mjs`

- **Tiere:** `w.events` mit Name `Tier`, Art aus `pages[0].image.characterIndex` (0 Hund, 1 Katze, 2 Huhn, 3 Pferd). Endgültige Position nach `afterShape`. Randkopien entstehen erst später und werden so nicht doppelt gezählt.
- **Weitere Punktquellen:** `ctx.klangQuellen` (feuer, brunnen, quelle, teich, hafen, markt).
- **Schmieden:** aus `ctx.klangHaeuser` mit `typ === 'smith'` und Esse (nicht Sylvenheim, Moorwinkel, Kreuzweg); Quelle an der Tür außen.
- Arten ohne Quelle stehen nicht in `quellArten` und nicht in `audio`.
- Alles wird in Weltkoordinaten umgerechnet (−R) und sortiert, damit die Ausgabe deterministisch bleibt.

### 4.3 Innenraum-Klang in `klang.mjs`

Für jeden Eintrag in `ctx.klangHaeuser`:

```js
const basis = RAUM_TYP[h.typ], ortTyp = RAUM_ORT[`${h.ort}/${h.typ}`] || {}, haus = h.key ? RAUM_HAUS[`${h.ort}/${h.key}`] || {} : {};
let s = { ...basis, ...ortTyp, ...haus };
if (s.varianten && !h.key) s = { ...s, ...s.varianten[homeIndex[h.ort]++ % s.varianten.length] };
const ortBgm = ZONEN.find(z => z && z.key === 'ort:' + h.ort).bgm;
const bgm = s.bgm || { ...ortBgm, volume: Math.round(ortBgm.volume * s.faktor) };
const m = maps[h.mapId].map;
m.autoplayBgm = true; m.bgm = bgm;
m.autoplayBgs = true; m.bgs = s.bgs || { name: '', pan: 0, pitch: 100, volume: 90 };   // '' stoppt das Außen-BGS
m.note = [s.schicht && `<KlangSchicht:${s.schicht.name},${s.schicht.volume}${s.schicht.herd && h.herd ? `,${h.herd.x},${h.herd.y}` : ''}>`,
          s.laute && s.laute.length && `<KlangLaute:${s.laute.map(l => l.join(',')).join('|')}>`].filter(Boolean).join('\n');
```

`schicht: null` bzw. `bgs: null` in einer Ausnahme schaltet die Grundregel ab.

---

## 5 Dateien und Builds

### 5.1 Was ins Projekt kopiert wird

Nur benutzte Dateien, jeweils .ogg **und** .m4a, aus `E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/<ordner>/` nach `Projekt/audio/<ordner>/`. Keine davon liegt schon im Projekt; die Quellen sind alle vorhanden (geprüft).

| Ordner | Dateien | ogg | m4a |
|---|---|---|---|
| bgm (10) | 03_Fantasy_Forest, 03_Passage_of_Eternal_Times, 03_Ice_Labyrinth, 03_The_Calm, 03_Creeping_Darkness, Town3, Town4, Town5, Town8, 03_Snow_Town | 46,5 MB | 28,4 MB |
| bgs (11) | Wind1, Wind2, Wind3, Wind4, Wave2, People1, People2, Fire1, Fire3, Clock, Rain2 | 2,2 MB | 2,1 MB |
| se (1) | Chicken | <0,1 MB | <0,1 MB |
| **Summe** | 44 Dateien | **48,8 MB** | **30,5 MB** |

- **Neu benutzt aus dem Projekt-RTP** (nichts zu kopieren): Field2, Town1, Town2, Castle2, Ship2, Ship3, Theme2; BGS Night, Darkness, Sea, River, Drips; SE Frog, Crow, Hammer, Coin, Wolf, Book1, Bell1. Field1, Dog, Cat und Horse sind schon benutzt.
- **Nicht mehr benutzt:** Ship1.
- **Nicht kopiert:** ExtraAssets (2000_*), BaseResource_Compressed (siehe F2), Waterfall2 (erst mit dem Höhen-Update).

### 5.2 Neues Werkzeug `Werkzeuge/build/klang_dateien.cjs`

**`--kopieren`:**
- Für jeden benutzten Klang (`assets.collect()`, inklusive `WeltKlang.json`) und jede Endung .ogg/.m4a: fehlt die Datei in `Projekt/audio/<ordner>/`, wird sie byte-gleich aus `NewData/audio` kopiert, sonst aus `dlc/BaseResource/audio`.
- Nichts anderes wird kopiert. Namen mit `2000_` gelten als Fehler.

**`--pruefen`:**
- Jede benutzte Datei muss per SHA-256 gleich der gleichnamigen Datei in `NewData/audio/<ordner>` oder `dlc/BaseResource/audio/<ordner>` sein.
- Listet außerdem Dateien in `Projekt/audio`, die keinem Original entsprechen (Fehler), und kopierte BaseResource-Dateien, die nicht mehr benutzt werden (Warnung: entfernen).
- Gibt Anzahl, MB und eine kurze Tabelle aus (Name, Quelle, SHA-256 gekürzt).
- Exit-Code 1 bei jeder Abweichung.

### 5.3 `Werkzeuge/build/assets.js`

- **Klangtabelle:** nach Zeile 67 `if (exists('data/WeltKlang.json')) { const wk = json('data/WeltKlang.json'); for (const k of Object.keys(audio)) for (const n of (wk.audio || {})[k] || []) audio[k].add(n); }`. Sonst fehlen die Klänge still in beiden Builds; in Game.exe würde das zu „Failed to load … Retry“ führen.
- **Lücken schließen** (empfohlen, klein):
  - Routenbefehl 44 (SE) in Befehl 205 und in `page.moveRoute`
  - Befehle 133 und 139 (ME)
  - Befehl 140 (Fahrzeug-BGM, `parameters[1].name`)

### 5.4 `Werkzeuge/build/build_single.js`

- **Zeile 44–50:** Klänge **unverändert** einbetten, kein `convert()` für Audio mehr.
  - `KLANG=original` (Standard): `Projekt/audio/<ordner>/<name>.m4a`.
  - `KLANG=kompakt` (nur nach Freigabe F2): BGM, BGS und ME aus `E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource_Compressed/audio/<ordner>/<name>.m4a`, SE aus dem Projekt.
- **Herkunft:** Je eingebetteter Datei Name, Quelle und SHA-256 ausgeben.
- **`FEHLEN` bricht ab** (`process.exit(1)`).
- **WeltKlang braucht keinen eigenen Patch:** Daten über `DataManager.loadDataFile`, Klänge über den vorhandenen `WebAudio._load`-Patch.

**Größe der Handy-HTML** (v0.1: 37,4 MB, davon 10,5 MB Klänge und 26,9 MB Rest):

| Variante | Klänge (base64) | HTML |
|---|---|---|
| A original | ca. 108 MB | **ca. 135 MB** (für Handys zu groß) |
| B kompakt (offiziell komprimiert, Loop-Tags erhalten) | ca. 29 MB | **ca. 55 MB** |
| C v0.1-Weg (Neukodierung) | ca. 28 MB | ca. 55 MB, aber Umkodieren und Verlust der Loop-Punkte; nur mit Ausnahme-Freigabe |

### 5.5 `Werkzeuge/build/build_windows.js`

- Kopiert weiter nur die Original-.ogg (Loop-Tags bleiben). `FEHLEN` → `process.exit(1)`.
- **Größe:** `www/audio` wächst von 46 MB auf etwa 124 MB (+78 MB). Der Ordner wächst von 280 auf etwa 358 MB, das Zip von 163 auf etwa 240 MB (ogg lässt sich kaum packen).
- `LIES-MICH.txt` bekommt den EULA-Vermerk (5.6).

### 5.6 Repository und Rechtevermerk

- **Repository:** wächst um 79,3 MB (44 Dateien, die größte 7,7 MB; kein LFS nötig).
- **Rechtevermerk** (EULA in `Help/page/02.html`, Anhang Art. 3; nur die lokale japanische Fassung wurde geprüft) in `README.md` (ersetzt Zeile 125), `LIES-MICH.txt` und den Release-Notizen:
  - Erstellt mit RPG Maker MV.
  - Grafik, Musik und Klänge stammen aus dem RPG Maker MV: Standard-RTP und mitgelieferte Grundressourcen (dlc/BaseResource), unverändert übernommen.
  - ©2015 KADOKAWA CORPORATION./YOJI OJIMA
  - Die Materialien dürfen nicht aus dem Spiel herausgelöst, verändert oder anderweitig verwendet werden.

---

## 6 Prüfplan (immer stumm)

### 6.1 Regeln für alle Tests

- **Nur stumm:** Headless-Chrome mit `--mute-audio`. Für Audiotests zusätzlich `--autoplay-policy=no-user-gesture-required` (Muster `smoke.cjs:11`), sonst läuft der AudioContext nicht, und `seek()` sowie die Blenden stehen.
- **Lautstärke 0:** Direkt nach Scene_Title `AudioManager.masterVolume = 0`; nach jedem Laden und Transfer erneut prüfen.
- **Verboten:** Game.exe, nw.exe, `nwjs-win(-test)`, `test_windows.cjs`, `exe_check.ps1`, Desktop-Bildschirmfotos. Nur `Page.captureScreenshot` der eigenen Seite.
- **Ablauf:**
  - Server: `node Werkzeuge/world/serve.cjs Projekt 8400`.
  - Spieltest: `cd Werkzeuge/world && node smoke.cjs http://127.0.0.1:8400/index.html <scratchpad>/klang ./t_klang.cjs`.
  - Ergebnis: Zeile je Test `OK` bzw. `FEHLER: …` und Exit-Code.

### 6.2 Ohne Spiel

- **`node check.mjs`**, neue Prüfungen:
  - Jeder benutzte Klang (`assets.collect()`) liegt als .ogg und .m4a in `Projekt/audio`.
  - Kein Name beginnt mit `2000_`.
  - Map001–025: `autoplayBgm` und `autoplayBgs` false.
  - Innenräume: beide true; BGM-Name = Ortstitel bzw. Theme2 (Ältestenhaus), passend zu `WeltKlang.json/innenraeume`.
  - Map300–307: BGM wie die `DUNGEONS`-Tabelle (Name und Vol 75); `autoplayBgs` true mit leerem Namen.
  - `WeltKlang.json`: vorhanden; Raster hat 15 625 Zeichen; jede Rasterzahl hat eine Zone; alle Quellen liegen in 0–999.
- **`node ../build/klang_dateien.cjs --pruefen`:** 0 Abweichungen. Ausgabe: alle benutzten Dateien byte-gleich mit NewData oder BaseResource.
- **`node klang_sim.mjs` (neu):**
  - Lädt `WeltKlang.json` und `WeltKlang.entscheide` aus dem Plugin (Node-`vm`; der MV-Teil wird übersprungen).
  - Baut die Welt nur im Speicher (`buildWorld`, ca. 18 s; schreibt nichts).
  - Simuliert alle Straßen aus `ctx.paths` und 3000 gerade Strecken querfeldein (Seed fest), mit 16 Bildern je Schritt.
  - Abnahme: Straßen 0 schnelle Rückwechsel (zurück in die vorige Zone innerhalb von 60 Schritten); querfeldein höchstens 0,1 % der Schritte. Daneben Wechsel je 1000 Schritte und Zellen je Zone ausgeben.

### 6.3 Spieltest `Werkzeuge/world/t_klang.cjs` (Zusatzskript für smoke.cjs)

**Hilfsfunktionen** (über `ev`):
- `welt(wx, wy)`: `WeltNahtlos.chunkPosOf`, dann `reserveTransfer(map, x, y, 2, 2)` und warten, bis Scene_Map läuft, die Karte stimmt und kein Transfer mehr ansteht.
- `gehe(richtung, n)`: `setThrough(true)`, `moveStraight` und warten, bis die Figur steht.
- `zustand()`: `WeltKlang.zustand()` plus `AudioManager._currentBgm/_currentBgs` und `_bgmBuffer`-Kennung.
- **SE-Spion:** Mitschnitt von `playStaticSe` und `playSe` mit Name, Vol, Pan und Bild.
- **Kontext-Zähler:** `Page.addScriptToEvaluateOnNewDocument` umhüllt `AudioContext`.

| Nr. | Test | Nachweis |
|---|---|---|
| T1 | Daten | `$dataWeltKlang` geladen; Raster-Länge; jede Datei aus `audio` liefert per `fetch` Status 200 (.ogg und .m4a) |
| T2 | Neues Spiel | Start in Lindenfeld: BGM Town2/92, BGS Night/35, Zone `ort:Lindenfeld`, Protokoll mit genau einem `bgm`-Eintrag |
| T3 | Zonen-Stichproben | Teleport zu jedem `testpunkt` (10 Zonen, 8 Orte): BGM und BGS wie in 2.1/2.2 (Name und Endlautstärke nach Rampe) |
| T4 | Hysterese | Gerade Strecke über genau eine Grenze zwischen zwei Landzonen (im Raster gesucht): Wechsel erst am 8. Feld der neuen Zone, genau einmal. Sofort 8 Felder zurück: kein Wechsel vor 10 s, danach genau einer. Ortsrand: Wechsel nach 2 Feldern hinein, nach 6 Feldern hinaus. |
| T5 | Teilkartenwechsel | Grenze mit gleicher Zone beiderseits: `WeltNahtlos.stats.swaps` +1, `_bgmBuffer` dasselbe Objekt, `seek()` gewachsen, kein `bgm`-Eintrag. Kartengrenze ≠ Gebietsgrenze: Wechsel nur nach der Zonenregel. |
| T6 | Alle 79 Innenräume | Nach Teleport: BGM, BGS, Schicht und Laute wie in `innenraeume`. Kein Außen-BGS. Gleicher Ortstitel: derselbe Puffer (kein Neustart). Zurück auf die Welt: Außenlautstärke nach höchstens 1 s, BGS der Zone, Innen-Schicht weg. |
| T7 | Ältestenhaus und Dungeons | Ältestenhaus: Theme2/60; beim Verlassen Ortstitel ab gemerkter Position (Abweichung höchstens 1,5 s). Alle 8 Dungeons: BGM genau wie die Tabelle in 2.4, kein BGS, keine Schicht, kein WeltKlang-`bgm`-Eintrag. Beim Verlassen: Zonentitel, gleiche Zone setzt fort. |
| T8 | Kampf | `BattleManager.setup(…)` und `SceneManager.push(Scene_Battle)` auf der Wiese: bei Kampfstart 0 Schichten, 0 ausklingende Puffer; im Kampf Battle1. Nach `BattleManager.processAbort()`: Zonentitel gleichen Namens, Schichten wieder da, nach 3 s `ausklang == 0`. |
| T9 | Schiff | Schiffsplatz aus Befehl 202 der Hafenmeisterin, einsteigen: Ship2/81 und Sea/30. Fahrt über eine Teilkartengrenze: Puffer gleich, keine Zonenwechsel. Aussteigen am Steg: Town3 setzt fort. Schiff per `setLocation` an eine andere Küste, aussteigen: Titel der Landezone. |
| T10 | Speichern und Laden | `onBeforeSave` und `DataManager.saveGame(1)`, teleportieren, laden, `onAfterLoad`, Scene_Map: Zone der gespeicherten Stelle, höchstens ein BGM-Start, Schichten neu |
| T11 | Menü | `push(Scene_Menu)`, `pop()`: derselbe BGM-Puffer, Schichten unverändert |
| T12 | Wasser und Punktquellen | `testpunkte.fluss`: River-Schicht, Lautstärke steigt beim Herangehen, auf der Brücke am höchsten. Küste: Wave2. Lagerfeuer: Fire1, 10 Felder weg → Schicht weg. Brunnen: Drips. Oase: River leise. Quelle rechts: Pan > 0. Höchstens 2 Schichten. |
| T13 | Tiere und Laute | Lindenfeld am Hühnerhof, `zeitraffer = 10`, 30 s: mindestens ein Chicken, nie mehr als 3 Laute je (Zeitraffer-)10 s, Abstand mindestens 1,2 s; Lautstärke fällt mit der Entfernung, Pan-Vorzeichen stimmt. Bei offenem Textfenster keine Laute. Im Wald 0 Tierlaute. Schmiede innen: Hammer-Serien. |
| T14 | Pause | Schalter 30 AN: Schichten blenden aus, Zonenwechsel ruhen. Fremde BGM per `playBgm` bleibt. AUS: Abgleich zur Zonenmusik. Plugin-Befehle `pause`, `weiter`, `neu`. |
| T15 | Stumm und Leistung | `WebAudio._masterGainNode.gain.value === 0`, genau 1 AudioContext. `WeltKlang.messung` im Mittel höchstens 0,2 ms, höchstens 1 ms. `WeltNahtlos.stats.maxSwapMs` höchstens 0,5 ms über einem Lauf mit abgeschaltetem Plugin. |

### 6.4 Builds

- **HTML** (`build_single.js` in den Scratchpad):
  - `__EMBED.audio` enthält alle Namen aus `assets.collect()`; kein `FEHLEN`.
  - Jede eingebettete Datei ist SHA-256-gleich mit ihrer Quelle.
  - Im Spiel (stumm über `serve.cjs <ordner> 8401 <datei>`): T2 und T6 (Stichprobe) laufen. `_bgmBuffer.isReady()`, kein `_hasError`.
  - Loop-Punkte gelesen: Night mit `_loopStart` ≈ 12,99 s, Town3 ≈ 17,45 s, Passage ≈ 29,98 s.
- **Windows** (`build_windows.js` in den Scratchpad): nur Dateiprüfung. Jede `www/audio/**/*.ogg` ist gleich mit `Projekt/audio`; keine benutzte fehlt. **Game.exe wird nicht gestartet.**

### 6.5 Regression

- `node check.mjs`: 0 Probleme.
- `node reach_game.cjs --welt`: 0 Probleme, auf der Oberwelt nur Gezeitengrotte und Schild nicht zu Fuß erreichbar.
- `node walkthrough.cjs <html> - --test`: kompletter Durchlauf ohne Fehler.

### 6.6 Abnahme

Alle Prüfungen aus 6.2 bis 6.5 sind grün, und die Hörprobe F3 durch den Nutzer ist erledigt.

---

## 7 Reihenfolge der Umsetzung

1. Freigaben F1–F3 einholen. Bis zur Antwort auf F2 nicht releasen.
2. `ids.mjs`, `db.mjs`.
3. `lib.mjs`, `interiors.mjs`, `towns.mjs`, `town_cozy.mjs`, `town_plans3.mjs`, `pois.mjs`, `content.mjs`.
4. `klang.mjs` und `gen_world.mjs`. Dann `node db.mjs` und `node gen_world.mjs`.
5. `klang_dateien.cjs --kopieren`, dann `--pruefen`.
6. `WeltKlang.js`.
7. `check.mjs`, `klang_sim.mjs`, `t_klang.cjs`; laufen lassen und Werte nachjustieren (nur in `klang.mjs`).
8. `assets.js`, `build_single.js`, `build_windows.js` mit den Build-Tests.
9. Doku:
   - `README.md`: Plugin-Liste, Quellen, Vermerk.
   - `STAND.md`: Musikabschnitt; Zeile 11 korrigieren (Map031–109, 79 Innenräume, Dungeons Map300–307); Zeile 116 als erledigt.
   - `CHANGELOG.md` „In Arbeit (v0.2)“: Abschnitt **Musik und Umgebungsgeräusche**.
10. Commit, Release, Video und interaktive Karte macht die Hauptsession. `extract.cjs:323` zeigt für Weltkarten dann keine Musik mehr an; optional dort die Zonenmusik aus `WeltKlang.json` anzeigen.

---

## 8 Rückfallebene „nur Standard-RTP“ (falls F1 = Nein)

Nur `Projekt/audio`; nichts wird kopiert. Die Technik bleibt gleich, nur `klang.mjs` ändert sich. Deutlich weniger unverwechselbar.

- **Gebiete:**
  - Wiese Field2 und Night
  - Steppe und Wald Field1 und Wind 25 (böig, kurzer Loop)
  - Wüste Theme2 und Wind 30
  - Schnee, Taiga und Berg Ship3 und Wind 30
  - Sumpf Ship1 (Naht knackt leicht) und Drips
  - Schattenland Dungeon3 (wie der Schattenturm; die Dungeonmusik selbst bleibt unverändert) und Darkness
  - Meer Ship2 und Sea
- **Orte:** Lindenfeld, Möwenkap und Sylvenheim Town2. Moorwinkel und Oase Sahir Town1. Felsenhall und Frostwacht Castle2. Kreuzweg Theme6 (MV-Titelthema).
- **Innen:** Ortsmusik leiser; Ältestenhaus Ortsmusik × 0,5. Es gibt **keine** Stimmen, kein Kaminfeuer und keine Uhr. Gasthaus höchstens City 15 (Straßenlärm, Naht knackt), sonst still.
- **Quellen:** Fluss, Brunnen, Tiere (ohne Huhn), Hammer, Frösche und Krähen bleiben. Lagerfeuer und Brandung entfallen bzw. werden durch Sea ersetzt.

---

## 9 Bekannte Grenzen und Hinweise

- **Nicht vorhanden in den erlaubten Quellen:** Vogelgezwitscher, Möwen, Grillen als Einzelklang, Amboss, Tavernenmusik. Wald und Küste bekommen deshalb Wind bzw. Brandung statt Vögeln.
- **Nähte und Loops** (gemessen, nicht angehört):
  - 03_Ice_Labyrinth macht alle 104 s etwa 0,2 s Pause.
  - 03_Fantasy_Forest beginnt alle 58 s hörbar neu.
  - Town1 und Town2 haben eine leichte Stufe.
  - 03_Snow_Town hat nur einen 36-s-Loop, Sea nur 3,7 s (unter der Schiffsmusik).
- **Auf dem Handy** dekodiert jeder Zonenwechsel einen Titel neu. Deshalb Hysterese, Mindestzeit und kein Wechsel im Bild eines Teilkartenwechsels. Safari/iOS ist ungetestet (nur Headless-Chrome).
- **Ein BGS-Kanal in MV:** Zusätzliche Schleifen laufen als eigene MV-WebAudio-Puffer (höchstens 2). Sie werden bei Kampf, Titel, Spielende und Laden ausdrücklich gestoppt (3.8/3.9).
- **Leise abgemischte Titel:** The_Calm, Town1, Town3, Town5 und Castle2 bleiben trotz Vol 100 leiser als die Gebiete. Gewollt, aber Teil der Hörprobe.


## Zu kopierende Ressourcen

- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_Fantasy_Forest.ogg -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/03_Fantasy_Forest.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_Fantasy_Forest.m4a -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/03_Fantasy_Forest.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_Passage_of_Eternal_Times.ogg -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/03_Passage_of_Eternal_Times.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_Passage_of_Eternal_Times.m4a -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/03_Passage_of_Eternal_Times.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_Ice_Labyrinth.ogg -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/03_Ice_Labyrinth.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_Ice_Labyrinth.m4a -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/03_Ice_Labyrinth.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_The_Calm.ogg -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/03_The_Calm.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_The_Calm.m4a -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/03_The_Calm.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_Creeping_Darkness.ogg -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/03_Creeping_Darkness.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_Creeping_Darkness.m4a -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/03_Creeping_Darkness.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/Town3.ogg -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/Town3.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/Town3.m4a -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/Town3.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/Town4.ogg -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/Town4.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/Town4.m4a -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/Town4.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/Town5.ogg -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/Town5.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/Town5.m4a -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/Town5.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/Town8.ogg -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/Town8.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/Town8.m4a -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/Town8.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_Snow_Town.ogg -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/03_Snow_Town.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_Snow_Town.m4a -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/03_Snow_Town.m4a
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
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgs/Rain2.ogg -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgs/Rain2.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgs/Rain2.m4a -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgs/Rain2.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/se/Chicken.ogg -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/se/Chicken.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/se/Chicken.m4a -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/se/Chicken.m4a
