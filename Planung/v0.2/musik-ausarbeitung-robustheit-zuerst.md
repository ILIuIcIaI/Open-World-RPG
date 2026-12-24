# Ausarbeitung Robustheit zuerst

_Aus dem Planungsablauf vom 24./25.11.2026 (Workflow wf_791aae67-7bf, nur gelesen, nichts geändert). Dient als Grundlage für die Umsetzung von Update v0.2._

# Spezifikation „WeltKlang“: Gebietsmusik und Umgebungsklang (Update v0.2, Punkt 2)

Stand: 24.11.2026. Grundlage: Code im Projekt (gelesen, nichts geändert), die Messdaten aus `…\scratchpad\audiokatalog\katalog.csv` und eigene Größenmessungen (nur lesend). Blickwinkel: **Robustheit zuerst** (kein Flackern an Grenzen, sauber nach Kampf, Schiff, Laden/Speichern, Ortswechsel, Menü) und **geringe Build-Größe**.

---

## 0. Kurzfassung

- **Nur vorhandene Originale.** Es wird keine Musik geschrieben, erzeugt, geschnitten, gemischt oder umkodiert. Alle Klänge sind unveränderte Dateien aus dem Standard-RTP (`Projekt/audio` = `NewData/audio`) oder aus den mitgelieferten Grundressourcen `dlc/BaseResource/audio`. Neue Dateien werden byte-gleich kopiert und per SHA-256 geprüft. Lautstärke, Tonhöhe und Pan laufen nur über die normalen MV-Werte (volume/pitch/pan). Überblenden ist eine Lautstärke-Rampe zur Laufzeit, wie MVs eigenes Ein- und Ausblenden.
- **17 verschiedene Titel draußen:** 8 Wildnis-Gebiete, 8 Orte und das Schiff. 5 davon kommen aus dem RTP, 12 aus BaseResource. **Dungeons bleiben exakt wie sie sind** (Dungeon1–3, Lautstärke 75).
- **Innenräume** spielen den **Ortstitel leiser** (Faktor 0,5–0,6, also Lautstärke 45–60). Weil der Titel derselbe ist, startet er beim Betreten und Verlassen **nicht neu**. Dazu kommt ein Raumklang: Gasthaus mit Stimmengewirr und Kaminfeuer, Laden mit leisem Gemurmel, Schmiede mit Esse und Hammer, Ältestenhaus mit Uhr, Wohnhaus ruhig (nur Kamin nahe der Feuerstelle).
- **Erkennung über Regionen.** Orte bekommen eigene Regionen 20–27. Straßen tragen künftig die Region des Bioms darunter (bisher 0). Ein Gebiet wechselt erst nach einer **7×7-Mehrheit und mehreren Schritten**, mit Mindestdauer und Rückkehrsperre. Danach wird **echt überblendet**: Der alte Titel blendet aus, während der neue einblendet.
- **Welt-Teilkarten ohne Autoplay.** Der Teilkartenwechsel ändert am Klang nichts mehr. Fahrzeug, Kampf, Laden, Menü und Transfers sind einzeln geregelt (Tabelle 3.6).
- **Positionsklänge** mit Lautstärke und Pan nach Entfernung: Tiere, Lagerfeuer, Brunnen, Schmiede-Hammer, Stimmen an der Gasthaustür, Hafenglocke, Kamin, Fluss, Brandung. Wasserfall ist vorbereitet, aber aus. Alles sparsam, mit Abklingzeiten pro Quelle, pro Art und insgesamt.
- **Builds:** Alle Namen stehen in `data/WeltKlang.json`, und `assets.js` liest sie mit. `build_single.js` darf **nicht mehr mit ffmpeg umkodieren** (verstößt gegen die Regel). Option A: Original-m4a einbetten (regelkonform, HTML ≈ 125 MiB). Option B: offizielle Dateien aus `dlc/BaseResource_Compressed` (HTML ≈ 53 MiB, **Freigabe des Nutzers nötig**).
- **Prüfplan:** statische Prüfung (`klang_check.mjs`) und stummer Headless-Test (`klang_test.cjs`). Nachweis über `AudioManager._currentBgm/_currentBgs`, die aufgezeichneten `playBgm/playBgs/playSe`-Aufrufe, die erzeugten Puffer und `WeltKlang.zustand()`. Niemals Game.exe oder NW.js, nie Ton.

---

## 1. Regeln und Quellen

| Regel | Umsetzung |
|---|---|
| Keine Musik schreiben, nichts selbst erstellen | Nur vorhandene Dateien. Kein ffmpeg, kein Schneiden oder Mischen in Dateien, auch nicht im Build (siehe 5.3). |
| Erlaubte Quellen | `Projekt/audio` (Standard-RTP, byte-gleich mit `NewData/audio`) und `E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio`. **Nicht:** ExtraAssets/2000bgm, Beispielprojekte, alles andere. |
| Unverändert kopieren | `klang_kopieren.mjs` (5.1) kopiert mit `fs.copyFileSync` und prüft SHA-256 von Quelle und Kopie. `klang_check.mjs` prüft das Manifest bei jedem Lauf. |
| Nur MV-Parameter | Tabellenwerte volume ≤ 100 und pitch 100 (BGM/BGS). Einzelklänge (SE) bekommen pitch 75–115 als Abwechslung. Pan −70…70. |
| Nur Verwendetes kopieren | Die Kopierliste wird aus der Klangtabelle abgeleitet (`klangDateien()`). Wasserfall1 wird nicht kopiert, solange es keine Wasserfälle gibt. |

**Hinweis zum Wort „RTP“:** Der Nutzer schrieb „aus dem RTP“, die Aufgabe erlaubt zusätzlich BaseResource (die mitgelieferten Grundressourcen der MV-Installation). Ohne BaseResource gibt es weder Stimmen, Kaminfeuer und Uhr noch genug verschiedene Titel. Für den Fall, dass der Nutzer streng nur das Standard-RTP meint, steht in 2.7 eine fertige Ersatz-Zuordnung (nur Datenänderung in `klang.mjs`, kein Code).

**Hörprobe:** Die Stimmung der Titel ist aus Name und Messwerten geschätzt, nicht angehört (Tests sind stumm). Vor der Abnahme sollte der Nutzer die Auswahl einmal anhören (Liste in Abschnitt 9).

---

## 2. Klangtabellen

Lautstärke-Ziel für Musik draußen: etwa −12,5 LUFS (heute Field1 mit 80). MV setzt Volume linear um: Volume = 100·10^((−12,5 − LUFS)/20), höchstens 100. Grundklänge (BGS) liegen 10–17 dB unter der Musik (etwa −24 bis −31 LUFS). P = Standard-RTP (schon im Projekt), B = BaseResource (neu kopieren).

### 2.1 Gebiete (Wildnis)

| Zone | Regionen | BGM (Quelle) | Vol | ≈ LUFS | Grund-BGS (Quelle) | Vol | Einzelklänge (zufällig, Pan zufällig ±60) |
|---|---|---|---|---|---|---|---|
| `wiese` (Grünmark) | 4 | Field2 (P), 72 s | 87 | −12,5 | Night (P), Grillen | 50 | – |
| `wald` | 5 | 03_Fantasy_Forest (B), 58 s | 89 | −12,5 | Wind1 (B), tiefes Rauschen | 70 | – |
| `steppe` | 6 | Field1 (P), 70 s | 81 | −12,5 | Wind3 (B) | 50 | – |
| `wueste` | 7 | 03_Ruin_Rummage (B), 77 s | 100 | −13,4 | Wind4 (B) | 45 | – |
| `nord` (Schnee + Taiga) | 8, 9 | 03_Ice_Labyrinth (B), 104 s | 82 | −12,5 | Wind2 (B), pfeifend | 100 | Wolf (P) 20, alle 70–140 s |
| `sumpf` | 10 | 03_The_Calm (B), 72 s | 100 | −16,4 | Night (P) | 75 | Frog (P) 35, alle 12–30 s |
| `berg` | 11 | 03_Adventurers (B), 86 s | 100 | −12,9 | Wind1 (B) | 100 | – |
| `schatten` | 14 | 03_Creeping_Darkness (B), 45 s | 79 | −12,4 | Darkness (P) | 30 | Crow (P) 30, alle 30–60 s |
| `meer` (nur Schiff) | – | Ship2 (P), 89 s | 81 | −12,5 | Wave2 (B) | 70 | – |

**Neutrale Regionen** (die laufende Musik bleibt, der Zähler ruht): 1 Meer, 2 Flachwasser, 3 Strand (schmaler Streifen, eigene Musik würde flackern), 12 See, 13 Fluss bzw. Brücke, außerdem alle nicht genannten Regionen wie 0, 15 und 16. Strand und Ufer bekommen ihren Klang über die Brandungs-Schleife (2.6).

Gleicher BGS-Name in Nachbargebieten (zum Beispiel Wind1 in Wald und Berg) bedeutet beim Wechsel nur eine Lautstärke-Rampe, keinen Neustart.

### 2.2 Orte (draußen)

| Ort | Region | BGM (Quelle) | Vol | ≈ LUFS | Grund-BGS | Vol | Punktquellen und Einzelklänge |
|---|---|---|---|---|---|---|---|
| Lindenfeld | 20 | Town2 (P), 70 s | 92 | −12,5 | Night (P) | 35 | Brunnen, Gasthaus-Tür (Stimmen), Schmiede (Hammer), Tiere laut Ortsplan (Hunde, Katzen, Hühner, Pferde) |
| Möwenkap | 21 | Town6 (B), 60 s | 92 | −12,5 | keiner | – | Brandung über die Wasserabtastung, Hafenglocke am Stegende, Gasthaus-Tür, Werft (Hammer), Katzen, Hund |
| Sylvenheim | 22 | Town8 (B), 77 s | 100 | −14,2 | Wind1 (B) | 50 | Gasthaus-Tür, Katzen, Hühner |
| Felsenhall | 23 | Town7 (B), 73 s | 89 | −12,5 | Wind1 (B) | 60 | Brunnen, Große Schmiede (Hammer), Gasthaus-Tür, Hunde, Katze, Pferde |
| Oase Sahir | 24 | Town5 (B), 96 s | 100 | −16,6 | Wind4 (B) | 25 | Gasthaus-Tür, Katzen, Hühner |
| Frostwacht | 25 | 03_Snow_Town (B), 36 s | 89 | −12,5 | Wind2 (B) | 55 | Brunnen, Eisschmiede (Hammer), Gasthaus-Tür, Hunde |
| Moorwinkel | 26 | Town1 (P), 84 s | 100 | −15,7 | Night (P) | 55 | Frog (P) 30, alle 15–35 s; Gasthaus-Tür, Katzen |
| Kreuzweg | 27 | Town4 (B), 75 s | 100 | −14,4 | People1 (B), Rasthof-Gemurmel | 40 | Brunnen, Pferde, Hunde, Katzen, Hühner. Die Gasthaus-Tür-Schleife entfällt automatisch, weil sie dieselbe Datei wie der Grundklang nutzt. |

### 2.3 Innenräume

Die BGM ist der **Ortstitel** mit `round(Vol_draußen × Faktor)`. Der Generator schreibt sie als Autoplay in die Innenkarte. Gleicher Name heißt: kein Neustart, nur leiser.

| Raumart (`<KlangRaum:…>`) | Faktor | BGM-Vol (je nach Ort) | BGS | Positionsquelle | Einzelklänge |
|---|---|---|---|---|---|
| `gasthaus` | 0,60 | 53–60 | People2 (B) 55 (≈ −21 LUFS, dicht) | Kamin (Fire1) an der Feuerstelle | – |
| `gasthaus_klein` | 0,60 | 60 | People1 (B) 70 (≈ −25 LUFS) | Kamin | – |
| `laden` | 0,55 | 49–55 | People1 (B) 35 (leises Gemurmel) | – | Coin (P) 20, alle 25–50 s |
| `schmiede` | 0,55 | 49–55 | Fire3 (B) 30 (Esse) | – | Hammer (P) 30, 2–3 Schläge im Abstand 0,45 s, alle 8–15 s |
| `wohnhaus` | 0,50 | 45–50 | keiner (stoppt den Außen-BGS) | Kamin, falls die Feuerstelle gesetzt ist | – |
| `aeltester` | 0,50 | 45–50 | Clock (B) 50 (Uhrticken) | – | – |
| `zelt` | 0,50 | 50 | Wind4 (B) 20 (Wind am Zelt) | – | – |

**Zuordnung:** `inn→gasthaus`, `shop→laden`, `smith→schmiede`, `elder→aeltester`, `home/chapel/big→wohnhaus`. Ausnahmen werden im Ortsplan mit `klang:` gesetzt:

| Ort | Gebäude (Schlüssel) | Raumart |
|---|---|---|
| Sylvenheim | Rasthaus „Moosbett“ (inn) | `gasthaus_klein` |
| Moorwinkel | Pfahlschänke (inn) | `gasthaus_klein` |
| Sylvenheim | Stabschnitzer (smith) | `wohnhaus` (Holzwerkstatt, keine Esse) |
| Moorwinkel | Reusenmacher (smith) | `wohnhaus` |
| Kreuzweg | Waffenhändler (smith) | `laden` |
| Oase Sahir | Klingenzelt (smith) | `laden` |
| Oase Sahir | Zelt der Sippenmutter (elder) | `zelt` |
| Sylvenheim | Haus der Baumhüterin (elder) | `wohnhaus` (keine Uhr im Baumhaus) |
| Moorwinkel | Hütte der Moormutter (elder) | `wohnhaus` |
| Möwenkap | Werft und Waffen (smith) | `schmiede` (Standard, Hämmern passt zur Werft) |

### 2.4 Dungeons (unverändert)

Map300–307 behalten BGM und Lautstärke **exakt**: Bienenhöhle Dungeon1/75, Wurzelruine Dungeon2/75, Mine Dungeon3/75, Sonnengrab Dungeon1/75, Tempel Dungeon2/75, Eisgrotte Dungeon3/75, Gezeitengrotte Dungeon2/75, Schattenturm Dungeon3/75. Die Boss-Befehle 132 (Battle2/3) bleiben. **Einzige Änderung:** `autoplayBgs: true` mit leerem Namen. Dadurch stoppt MV beim Betreten den Außen-BGS (sonst liefe zum Beispiel Wind in der Höhle weiter). Keine Schleifen und keine Einzelklänge im Dungeon.

### 2.5 Fahrzeuge

`db.mjs:31`: Boot, Schiff und Luftschiff bekommen Ship2/81 statt Ship1/80. Nur das Schiff wird benutzt. Ship1 hat laut Messung ein Knacken an der Loop-Naht und fällt damit aus beiden Builds heraus (−3,3 MB ogg). Grundklang auf See: Wave2 70 (Zone `meer`).

### 2.6 Positionsquellen (Lautstärke und Pan nach Entfernung)

Abfall: `g(d) = 1` für d ≤ 1,5 Felder, sonst `(1 − (d−1,5)/(r−1,5))²` bis Radius r. Pan = `clamp(dx/6, −1, 1) × 0,7` (nie ganz hart). Schleifen hängen am BGS-Regler, Einzelklänge laufen über `AudioManager.playSe` und damit über den SE-Regler.

| Art | Typ | Datei (Quelle) | Vol max | Radius | Abstand je Quelle | Mindestabstand je Art | Herkunft der Position |
|---|---|---|---|---|---|---|---|
| `lagerfeuer` | Schleife | Fire1 (B) | 75 | 7 | – | – | Notiz der Teilkarte, gesetzt von pois.mjs „lager“ (Feuerstelle x+4, y+3), 19 Stück |
| `kamin` | Schleife | Fire1 (B) | 60 | 6 | – | – | Notiz der Innenkarte aus `room.klang` (Feuerstelle B(131)/B(139)) |
| `gasthaus` | Schleife | People1 (B) | 50 | 6 | – | – | Notiz der Teilkarte an der Gasthaustür |
| `schmiede_aussen` | Einzel, 2–3 Schläge | Hammer (P) | 35 | 9 | 6–14 s | 5 s | Tür von Gebäuden mit Raumart `schmiede` |
| `brunnen` | Einzel | Water1 (P), pitch 85–95 | 25 | 5 | 20–45 s | 15 s | Lindenfeld (4,3), Kreuzweg (1,1), Felsenhall (3,3), Frostwacht (−2,6) |
| `hafenglocke` | Einzel | Bell3 (P), pitch 75–80 | 30 | 16 | 45–90 s | 40 s | Möwenkap, Stegende |
| `hund` | Einzel, 1–2× | Dog (P) | 45 | 9 | 20–45 s | 10 s | Ereignis „Tier“ mit Notiz `<Klang:hund>` |
| `katze` | Einzel | Cat (P) | 40 | 7 | 25–55 s | 12 s | `<Klang:katze>` |
| `huhn` | Einzel | Chicken (B) | 35 | 7 | 12–30 s | 8 s | `<Klang:huhn>` (Hühner sind heute stumm) |
| `pferd` | Einzel | Horse (P) | 40 | 9 | 30–60 s | 20 s | `<Klang:pferd>` |
| Wasser `fluss` | Schleife, Abtastung | River (P) | 80 | 7 | – | – | Regionen 13 (Bäche, Flüsse, Brücken) um die Figur, Norm 10 |
| Wasser `kueste` | Schleife, Abtastung | Wave2 (B) | 65 | 8 | – | – | Regionen 1/2 mit Land als Nachbar (Ufer), Norm 12 |
| Wasser `wasserfall` | Schleife, Abtastung | **aus** (Name leer) | 80 | 9 | – | – | `Tilemap.isWaterfallTile` auf Ebene 0/1; erst einschalten und Waterfall1 kopieren, wenn das Höhen-Update Wasserfälle bringt |

Gemeinsame Grenzen: höchstens **2 Punkt-Schleifen** (die lautesten) plus je eine Wasserart. Insgesamt höchstens 1 Einzelklang alle 3 s. Eine Schleife wird stumm geschaltet, wenn ihre Datei gleich dem laufenden BGS ist (zum Beispiel Brandung auf dem Schiff oder Gasthaus-Tür in Kreuzweg). Einzelklänge gibt es nicht im Fahrzeug, nicht in Kampf und Menü, nicht bei SE-Regler 0.

### 2.7 Ersatz nur mit Standard-RTP (falls der Nutzer BaseResource nicht will)

| Zone/Ort | Wahl | nur RTP |
|---|---|---|
| wiese, wald, Sylvenheim | Field2 / 03_Fantasy_Forest / Town8 | Field2 |
| steppe, wueste | Field1 / 03_Ruin_Rummage | Field1 |
| nord, berg, Felsenhall | 03_Ice_Labyrinth / 03_Adventurers / Town7 | Castle2 |
| sumpf, Moorwinkel, Oase | 03_The_Calm / Town1 / Town5 | Town1 |
| schatten | 03_Creeping_Darkness | Theme2 |
| Lindenfeld, Kreuzweg | Town2 / Town4 | Town2 |
| Möwenkap | Town6 | Ship3 |
| Frostwacht | 03_Snow_Town | Castle1 (knackt laut Messung an der Naht) |
| meer | Ship2 | Ship2 |

BGS nur RTP: Wind (4,6-s-Böe) statt Wind1–4, Sea statt Wave2, sonst Night, Darkness, River, Drips. **Ohne BaseResource fehlen** Stimmen (People), Kamin und Esse (Fire), Uhr (Clock) und das Huhn. Das Gasthaus wäre dann nur leiser, ohne Stimmen. Damit ist der Wunsch des Nutzers nicht erfüllbar.

---

## 3. Plugin `Projekt/js/plugins/WeltKlang.js`

### 3.1 Einbindung

In `Projekt/js/plugins.js` als **letzte** Zeile eintragen (nach WeltNahtlos und WeltKampfhintergrund):

```json
{"name":"WeltKlang","status":true,"description":"Gebietsmusik, Grundklang und Raumklang","parameters":{"Ueberblenden":"1.5,2.0","Schritte":"6,3,5","Mindestdauer":"8","Sperrschalter":"0"}}
```

`gen_world.mjs` ersetzt in plugins.js nur `"Kern"`, `"Rand"`, `"Spalten"` und `"Zeilen"` per Regex. WeltKlang nutzt diese Namen nicht, es gibt also keinen Konflikt.

### 3.2 Daten: `Projekt/data/WeltKlang.json`

- Wird von `gen_world.mjs` über `klang.mjs` geschrieben (Abschnitt 4). Das ist die einzige Quelle für Plugin, Builds und Prüfungen.
- Das Plugin lädt die Datei in `DataManager.loadDatabase` **selbst** per `loadDataFile('$dataWeltKlang', 'WeltKlang.json')`, ohne `_databaseFiles`. Sonst sucht der Kampftest des Editors nach `Test_WeltKlang.json`. `isDatabaseLoaded` wartet zusätzlich auf `$dataWeltKlang`. Die Handy-HTML bettet die Datei automatisch ein (`A.data` enthält alle `data/*.json`), ihr Patch von `loadDataFile` greift. Der Windows-Build kopiert sie ebenfalls automatisch.
- Aufbau: `{version, regionen: {"4":"wiese", …, "20":"ort:Lindenfeld", …}, zonen: {wiese:{bgm,bgs,einzel}, …, "ort:Lindenfeld":{…}, meer:{…}}, innen: {gasthaus:{faktor,bgs,einzel}, …}, quellen: {…}, wasser: {…}, wasserRegionen: [1,2,12,13]}`. Ein Eintrag hat die Form `{name, volume, pitch, pan}`, `null` bzw. ein leerer Name bedeutet Stille.

### 3.3 Zustand

- **Gespeichert** (`$gameSystem._weltKlang`, klein, JSON-fest): `{zone, bgm, bgs}`, also die aktuelle Zone und die zuletzt vom Plugin gesetzten Namen. Alte Spielstände ohne dieses Feld legen es beim ersten Zugriff an.
- **Flüchtig** (Modul): Kandidat und Schrittzähler, letzte Wechselzeit, vorherige Zone, Ausläufer-Puffer `rest.bgm/bgs`, auf Handys wartende Starts `wartet.bgm/bgs`, Quellenliste, Schleifen-Slots, Abklingzeiten. Die Zeit zählt in Spiel-Frames und ruht im Menü.

### 3.4 Gebiet erkennen, Hysterese

1. **Feldwechsel:** Schlüssel aus `WeltNahtlos.worldPos()`. Ein Teilkartenwechsel zählt deshalb nicht als Schritt. Ausgewertet wird höchstens einmal pro Bild und **nie im Bild eines Teilkartenwechsels** (`afterSwap` merkt sich das Bild, Auswertung frühestens 2 Bilder später).
2. **Abstimmung:** 7×7 Felder um die Figur, Mitte zählt dreifach. Neutrale Regionen zählen nicht. Gewinner nur bei Anteil ≥ 55 %, sonst `null` (neutral). Region außerhalb der Karte ist 0 und damit neutral. Radius 3 liegt immer in der 12 Felder breiten Randkopie.
3. **Zähler:** Ist das Ergebnis neutral, ruht der Zähler. Gleich der aktuellen Zone: Zähler auf 0. Neue Zone: Kandidat setzen bzw. Zähler +1.
4. **Schwelle:** Wildnis↔Wildnis 6 Schritte, Ort betreten 3, Ort verlassen 5. Rückkehr in die gerade verlassene Zone innerhalb von 30 s braucht die doppelte Zahl.
5. **Mindestdauer:** Wildnis↔Wildnis frühestens 8 s nach dem letzten Wechsel. Orte sind davon ausgenommen.
6. **Ruht** während eines laufenden Ereignisses (`$gameMap.isEventRunning()`), im Fahrzeug, bei Sperre (Plugin-Befehl, Sperrschalter, `AK.inCombat`) und auf Nicht-Weltkarten.
7. **Erzwungene Auswertung** (Ankunft per Transfer, nach dem Laden, nach dem Anlegen, nach Freigabe der Sperre): sofortige Abstimmung ohne Schritte und Mindestdauer. Ist sie neutral, sucht sie spiralförmig bis Radius 12 nach der nächsten nicht neutralen Region. Findet sie nichts, bleibt alles, wie es ist.

### 3.5 Überblenden (MV kann es nicht, daher so)

- **Gleicher Name** (BGM oder BGS): keine neue Datei, nur eine Lautstärke-Rampe auf `_gainNode` (weich 1,0 s, nach Transfer 0,4 s). `_currentBgm.volume` wird angepasst.
- **Anderer Name, weich** (Gebietswechsel, Schiff an/aus): Den laufenden Puffer vom AudioManager **lösen** (`_bgmBuffer = null`, `_currentBgm = null`), ihn als „Ausläufer“ in 1,5 s auf 0 rampen und dann stoppen (`setTimeout`, läuft auch im Menü). Danach `AudioManager.playBgm(neu, 0)` und `fadeIn(2,0)`. MV kennt also **sofort** den neuen Titel als aktuellen: Speichern, Kampfbeginn und `saveBgm` sind in jedem Moment richtig. BGS: Ausblenden 2,0 s, Einblenden 2,5 s.
- **Handy** (`Utils.isMobileDevice()`): kein Überlappen, um den Speicher zu schonen (zwei dekodierte BGM können 60–80 MB belegen). Erst ausblenden, nach 1,5 s den neuen Titel starten (`wartet`). Bis dahin vergleicht das Plugin nichts. Ein dazwischenkommender Kampf oder Transfer führt den Start im nächsten `Scene_Map.start` aus bzw. verwirft ihn.
- **Nach Transfer (kurz):** BGM mit anderem Namen wird hart gewechselt (wie MV, im Schwarzbild) und 0,5 s eingeblendet. BGS: alt 0,4 s aus, neu 0,8 s ein.
- **ME läuft** (Sieg, Gasthaus-Jingle): BGM nicht lösen. MV erzeugt den neuen Puffer ohne Start, `stopMe` startet ihn mit 0,5 s Einblenden.
- **Rampen-Schutz:** `AudioManager.updateBufferParameters` wird so ergänzt, dass vor MVs `volume = …` die geplanten Gain-Werte gelöscht werden (`cancelScheduledValues`). Sonst würde eine laufende Einblendung eine spätere Lautstärkeänderung (zum Beispiel Autoplay beim Betreten eines Hauses oder der Options-Regler) wieder auf den alten Zielwert ziehen.
- Höchstens 1 Ausläufer pro Kanal. Ein neuer Wechsel stoppt den alten Ausläufer sofort.

### 3.6 Verhalten je Lage

| Lage | heute (MV) | mit WeltKlang |
|---|---|---|
| Teilkartenwechsel | `$gameMap.autoplay()` mit Field1 (kein Neustart) | Weltkarten haben **kein Autoplay**, also passiert nichts. Quellen werden im nächsten Bild neu eingelesen. Schleifen und Abklingzeiten hängen an Weltkoordinaten und laufen weiter. Kein Zonenwechsel im Wechselbild. |
| Gebietsgrenze Wildnis | – | Hysterese nach 3.4, weich überblenden |
| Ort betreten/verlassen | – | 3 bzw. 5 Schritte, weich überblenden. BGS gleich benannt → nur Rampe |
| Haus betreten | Außenmusik läuft gleich laut weiter | MV-Autoplay der Innenkarte: gleicher Ortstitel leiser (kein Neustart). Raum-BGS bzw. Stille hart beim Schwarzbild. Schleifen in 0,25 s aus, Ausläufer gestoppt |
| Haus verlassen | Field1 per Autoplay | erzwungene Auswertung: gleicher Titel → Rampe 0,4 s nach oben, BGS kurz gewechselt |
| Dungeon betreten | Dungeon-BGM hart | unverändert. BGS stoppt (Karte hat `autoplayBgs` mit leerem Namen), Schleifen aus |
| Dungeon verlassen | Field1 neu | Gebietsmusik hart plus 0,5 s Einblenden |
| Kampfbeginn | `saveBgmAndBgs`, `stopAudioOnBattleStart` | MV unverändert. WeltKlang stoppt vorher Ausläufer und Schleifen und verwirft Einzelklang-Folgen. Im Kampfanlauf läuft kein Update (Szene inaktiv). |
| Kampfende (Sieg/Flucht/Abbruch) | `replayBgmAndBgs` mit Position | unverändert. Zurück auf der Karte werden die Quellen neu eingelesen, die Schleifen blenden in 0,8 s ein, kein Zonenwechsel |
| Menü, Laden-Szene, Namensszene | – | nichts. Schleifen laufen mit fester Lautstärke weiter, Einzelklänge pausieren |
| Schiff an (`Game_Vehicle.playBgm`) | Ship1 hart, `_walkingBgm` gespeichert | Hook auf Weltkarten: weich auf die Fahrzeug-BGM (Ship2) und `meer`-BGS (Wave2). Die Zone ruht. In den Bildern zwischen `getOnVehicle` und `getOn` läuft die Gebietsmusik einfach weiter |
| Fahrt über Teilkartengrenzen | `_walkingBgm = $dataMap.bgm` je Wechsel | nichts (kein Autoplay). `_walkingBgm` bleibt unbenutzt |
| Schiff aus (`replayWalkingBgm`) | Field1 bzw. alte Musik von vorn | Hook auf Weltkarten: Merker setzen. Im nächsten Bild Landefeld erzwungen auswerten, weich überblenden. `_vehicleGettingOff` gilt als „zu Fuß“ |
| Speichern | BGM und BGS mit Position | dazu `$gameSystem._weltKlang` |
| Laden | `onAfterLoad` spielt BGM und BGS | erzwungene Auswertung: gleicher Name → kein Neustart. Innenraum und Dungeon: Autoplay der Karte angleichen (repariert alte v0.1-Spielstände mit Field1) |
| Neues Spiel | Field1 in Lindenfeld | erzwungen: Town2 + Night 35 |
| Titel, Gameover | MV blendet aus | alles WeltKlang-Eigene sofort aus, Zustand zurücksetzen |
| Ereignis spielt BGM/BGS (Befehl 241/245) | bleibt bis Kartenwechsel | Das Plugin setzt Musik **nur bei Anlässen** (Zonenwechsel, Transfer, Fahrzeug, Laden, Freigabe) und erzwingt nie laufend. Fremdmusik bleibt also bis zum nächsten Anlass. Während Ereignissen ruht die Zählung |
| Cutscenes (später) | – | Plugin-Befehl `WeltKlang aus` / `WeltKlang an` oder Sperrschalter. `an` wertet erzwungen aus |
| Action-Kampfsystem (später, nicht einbauen) | – | ruht, solange `AK.inCombat` gilt. Dessen `saveBgm/replayBgm` bleibt ungestört |
| Lautstärke-Optionen | MV-Regler | Schleifen × BGS-Regler, Einzelklänge über den SE-Regler. Bei Regler 0 werden keine Schleifen angelegt |
| Fehler im Plugin | – | Alle Hooks laufen in `try/catch`. Beim ersten Fehler eine `console.error`-Meldung, dann schaltet sich WeltKlang für die Sitzung ab, das Spiel läuft weiter |

### 3.7 Positionsquellen im Plugin

- **Einlesen** (bei Kartenstart, nach Teilkartenwechsel, nach Kampf):
  - aus der Karten-Notiz `<Klang:art@x,y art@x,y …>` (Welt: lokale Koordinaten inklusive Randkopie; Innen: Raumkoordinaten),
  - aus Ereignis-Notizen `<Klang:art>` (Tiere, Position live über `_realX/_realY`),
  - aus `<KlangRaum:art>` (Raum-Einzelklänge).
  - Schlüssel: `w:art@Gx,Gy` mit Gesamtkarten-Koordinate `cx·200 + x` bzw. `m<id>:art@x,y`. Damit setzen Original und Randkopie dieselbe Quelle fort. Bei Tieren gilt die Startposition aus den Ereignisdaten.
- **Wasser-Abtastung** nur auf Weltkarten und nur beim Feldwechsel: Kreis mit Radius 7 bzw. 8 (etwa 450 Regionsabfragen plus Ufer-Nachbarn, unter 0,1 ms). Intensität = Σ g(d) / Norm, begrenzt auf 1, Pan aus dem gewichteten Mittel von dx.
- **Schleifen** (alle 6 Bilder): Wunschliste bilden, die 2 lautesten Punktquellen plus Wasser zuteilen. Neuer Slot erst ab Stärke 0,02 über `AudioManager.createBuffer('bgs', name)`, damit WebAudio am Master-Gain hängt (Tests stumm, Walkthrough nimmt es auf, `.m4a` im HTML-Patch). Dann `volume = g`, `play(true, 0)`, `fadeIn(0,8)`. Danach Rampen über 0,15 s. Wird eine Quelle nicht mehr gewünscht: Rampe auf 0, nach 2 s stoppen.
- **Einzelklänge:** Je Quelle die nächste Zeit = Zufall im Bereich „Abstand“ × `zeitFaktor`. Außerhalb des Radius 1 s später erneut prüfen. Freigabe nur, wenn der globale Abstand (3 s) und der Art-Abstand eingehalten sind. Lautstärke = Vol × g(d), unter 3 wird nichts gespielt. Folgen (Hammer, Hund) laufen über eine kleine Warteschlange.

### 3.8 Hooks (vollständige Liste)

| Hook | Zweck |
|---|---|
| `DataManager.loadDatabase` / `isDatabaseLoaded` | WeltKlang.json laden |
| `DataManager.setupNewGame`, `DataManager.loadGame` (bei Erfolg) | flüchtigen Zustand zurücksetzen, Auswertung erzwingen |
| `Scene_Map.prototype.start` (nach Original und WeltNahtlos) | Auswertung (erzwungen bei Transfer oder nach Laden), Quellen neu, wartende Starts |
| `Scene_Map.prototype.stop` (vor Original) | Kampf: Ausläufer und Schleifen sofort aus. Transfer: Ausläufer aus, Schleifen 0,25 s. Titel/Gameover: alles zurücksetzen |
| `Scene_Map.prototype.update` (nach Original, einmal pro Bild) | `WeltKlang.update`, nur wenn die Szene aktiv ist und kein Szenenwechsel läuft |
| `WeltNahtlos.afterSwap.push` | Quellen „schmutzig“ markieren, Bild des Wechsels merken |
| `Game_Vehicle.prototype.playBgm` | Weltkarte: weich zur Fahrzeug-BGM und `meer`-BGS |
| `Game_System.prototype.replayWalkingBgm` | Weltkarte: Lande-Merker statt `_walkingBgm` |
| `AudioManager.updateBufferParameters` | geplante Gain-Werte vor dem Setzen löschen |
| `Game_Interpreter.prototype.pluginCommand` | `WeltKlang aus` / `an` |

### 3.9 Code-Gerüst (Referenz, MV 1.6.3, ES5 wie WeltNahtlos.js)

```js
//=============================================================================
// WeltKlang.js
//=============================================================================
/*:
 * @plugindesc Gebietsmusik, Grundklang und Raumklang fuer die nahtlose Welt, Orte und Haeuser.
 * @author Open-World-RPG
 * @param Ueberblenden
 * @desc Sekunden Aus- und Einblenden beim Gebietswechsel (aus,ein).
 * @default 1.5,2.0
 * @param Schritte
 * @desc Schritte im neuen Gebiet bis zum Wechsel: Wildnis, Ort betreten, Ort verlassen.
 * @default 6,3,5
 * @param Mindestdauer
 * @desc So viele Sekunden laeuft eine Wildnis-Musik mindestens.
 * @default 8
 * @param Sperrschalter
 * @desc Schalter-ID. Solange AN, aendert das Plugin Musik und Grundklang nicht (0 = keiner).
 * @default 0
 * @help
 * Braucht WeltNahtlos (davor eintragen) und data/WeltKlang.json (schreibt gen_world.mjs).
 * Weltkarten: Region unter der Figur -> Gebiet (4-14) oder Ort (20-27), mit Hysterese und Ueberblenden.
 * Haeuser/Dungeons: Karten-Einstellung (automatisch abspielen). Klangquellen: Karten-Notiz
 * <Klang:art@x,y ...>, Ereignis-Notiz <Klang:art>, Raumklang <KlangRaum:art>.
 * Plugin-Befehle: WeltKlang aus | WeltKlang an
 */
var WeltKlang = WeltKlang || {};
(function() {
    'use strict';
    var P = PluginManager.parameters('WeltKlang');
    var UEB = String(P['Ueberblenden'] || '1.5,2.0').split(',').map(Number);
    var SCH = String(P['Schritte'] || '6,3,5').split(',').map(Number);
    var MIND = Number(P['Mindestdauer'] || 8), SPERRE = Number(P['Sperrschalter'] || 0);
    var UEBERLAPPEN = !Utils.isMobileDevice();
    var D = null, T, kaputt = false;
    WeltKlang.zeitFaktor = 1;            // nur Tests: < 1 verkuerzt Wartezeiten
    WeltKlang.protokoll = [];
    function neuT() { return { frame: 0, feld: '', neuFeld: false, kand: null, n: 0, vorher: null, wechsel: -1e9, swap: -10,
        dirty: true, landen: false, erzwingen: false, geladen: false, aus: false, warSperre: false,
        rest: { bgm: null, bgs: null }, wartet: { bgm: null, bgs: null }, quellen: [], raum: null, slots: {}, wasser: {},
        cool: {}, artFrei: {}, globalFrei: 0, folge: [] }; }
    T = neuT();
    function sicher(f) { return function() { if (kaputt || !D) return; try { return f.apply(this, arguments); }
        catch (e) { kaputt = true; console.error('WeltKlang abgeschaltet:', e); } }; }

    // ---------- Daten ----------
    var _ldb = DataManager.loadDatabase;
    DataManager.loadDatabase = function() { _ldb.call(this); this.loadDataFile('$dataWeltKlang', 'WeltKlang.json'); };
    var _idl = DataManager.isDatabaseLoaded;
    DataManager.isDatabaseLoaded = function() { if (!_idl.call(this) || !window.$dataWeltKlang) return false; D = window.$dataWeltKlang; return true; };

    // ---------- Hilfen ----------
    function st() { var s = $gameSystem._weltKlang; if (!s) s = $gameSystem._weltKlang = { zone: null, bgm: '', bgs: '' }; return s; }
    function welt() { return !!(window.WeltNahtlos && WeltNahtlos.isWorldMap($gameMap.mapId())); }
    function imFahrzeug() { return $gamePlayer.isInVehicle() && !$gamePlayer._vehicleGettingOff; }
    function gesperrt() { return T.aus || (SPERRE > 0 && $gameSwitches.value(SPERRE)) || !!(window.AK && AK.inCombat); }
    function sek() { return T.frame / 60; }
    function zf() { return WeltKlang.zeitFaktor; }
    function log(o) { o.f = Graphics.frameCount; var p = WeltKlang.protokoll; p.push(o); if (p.length > 300) p.shift(); }
    function audio(o) { return o && o.name ? { name: o.name, volume: o.volume, pitch: o.pitch || 100, pan: o.pan || 0 } : null; }
    function zufall(a) { return a[0] + Math.random() * (a[1] - a[0]); }
    function abfall(d, r) { return d <= 1.5 ? 1 : d >= r ? 0 : Math.pow(1 - (d - 1.5) / (r - 1.5), 2); }
    function panVon(dx) { return Math.max(-1, Math.min(1, dx / 6)) * 0.7; }

    // ---------- Gebiet ----------
    function zoneVon(r) { return D.regionen[r] || null; }
    function istOrt(z) { return !!z && z.indexOf('ort:') === 0; }
    function abstimmen(x, y) {
        var n = {}, sum = 0, best = null, bv = 0, dx, dy, z, w;
        for (dy = -3; dy <= 3; dy++) for (dx = -3; dx <= 3; dx++) {
            z = zoneVon($gameMap.regionId(x + dx, y + dy)); if (!z) continue;
            w = (dx === 0 && dy === 0) ? 3 : 1; n[z] = (n[z] || 0) + w; sum += w;
        }
        for (z in n) if (n[z] > bv) { bv = n[z]; best = z; }
        return sum > 0 && bv / sum >= 0.55 ? best : null;
    }
    function zoneErzwungen(x, y) {
        var z = abstimmen(x, y), r, dx, dy;
        for (r = 1; !z && r <= 12; r++) for (dy = -r; dy <= r && !z; dy++) for (dx = -r; dx <= r && !z; dx++)
            if (Math.max(Math.abs(dx), Math.abs(dy)) === r) z = zoneVon($gameMap.regionId(x + dx, y + dy));
        return z;
    }
    function schritt() {
        var S = st(), z = abstimmen($gamePlayer.x, $gamePlayer.y), rein, raus, need;
        if (!z) return;
        if (z === S.zone) { T.kand = null; T.n = 0; return; }
        if (z !== T.kand) { T.kand = z; T.n = 0; }
        T.n++; rein = istOrt(z); raus = istOrt(S.zone);
        need = rein ? SCH[1] : raus ? SCH[2] : SCH[0];
        if (z === T.vorher && sek() - T.wechsel < 30 * zf()) need *= 2;
        if (T.n < need) return;
        if (!rein && !raus && sek() - T.wechsel < MIND * zf()) return;
        wechsleZone(z, 'weich');
    }
    function wechsleZone(z, art) {
        var S = st(), Z = D.zonen[z] || {};
        T.vorher = art === 'weich' ? S.zone : null; S.zone = z; T.kand = null; T.n = 0; T.wechsel = sek();
        log({ typ: 'zone', zone: z, art: art });
        setzeKanal('bgm', Z.bgm, art); setzeKanal('bgs', Z.bgs, art);
    }
    function neuBewerten() {
        if (gesperrt()) return;
        T.wartet = { bgm: null, bgs: null };
        if (welt()) { if (imFahrzeug()) return; var z = zoneErzwungen($gamePlayer.x, $gamePlayer.y); if (z) wechsleZone(z, 'kurz'); }
        else if (T.geladen) {
            if ($dataMap.autoplayBgm) setzeKanal('bgm', $dataMap.bgm, 'kurz');
            if ($dataMap.autoplayBgs) setzeKanal('bgs', $dataMap.bgs, 'kurz');
        }
    }

    // ---------- Kanaele, Ueberblenden ----------
    var K = {
        bgm: { buf: function() { return AudioManager._bgmBuffer; }, cur: function() { return AudioManager._currentBgm; },
            loese: function() { AudioManager._bgmBuffer = null; AudioManager._currentBgm = null; },
            ist: function(a) { return AudioManager.isCurrentBgm(a); }, play: function(a) { AudioManager.playBgm(a, 0); },
            vol: function() { return AudioManager._bgmVolume; }, ueb: UEB },
        bgs: { buf: function() { return AudioManager._bgsBuffer; }, cur: function() { return AudioManager._currentBgs; },
            loese: function() { AudioManager._bgsBuffer = null; AudioManager._currentBgs = null; },
            ist: function(a) { return AudioManager.isCurrentBgs(a); }, play: function(a) { AudioManager.playBgs(a, 0); },
            vol: function() { return AudioManager._bgsVolume; }, ueb: [2.0, 2.5] }
    };
    function rampe(buf, ziel, s) {
        if (!buf) return;
        buf._volume = ziel;
        var ctx = WebAudio._context, g = buf._gainNode && buf._gainNode.gain, t;
        if (!ctx || !g) return;
        t = ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(ziel, t + Math.max(0.02, s));
    }
    function stoppeRest(k) { var b = T.rest[k]; T.rest[k] = null; if (b) b.stop(); }
    function auslaufen(k, buf, s) {
        stoppeRest(k); rampe(buf, 0, s); T.rest[k] = buf;
        setTimeout(function() { if (T.rest[k] === buf) stoppeRest(k); }, s * 1000 + 100);
    }
    function setzeKanal(k, o, art) {
        var C = K[k], S = st(), a = audio(o), alt = C.buf(), weich = art === 'weich', me = k === 'bgm' && AudioManager._meBuffer;
        if (gesperrt()) return;
        T.wartet[k] = null;
        if (!a) { if (alt) { C.loese(); auslaufen(k, alt, weich ? C.ueb[0] : 0.4); } S[k] = ''; log({ typ: k, name: '' }); return; }
        if (C.ist(a)) { rampe(alt, C.vol() * a.volume / 10000, weich ? 1.0 : 0.4); C.cur().volume = a.volume; S[k] = a.name; return; }
        if (alt && alt.isPlaying() && !me) {
            C.loese(); auslaufen(k, alt, weich ? C.ueb[0] : (k === 'bgm' ? 0.05 : 0.4));
            if (weich && !UEBERLAPPEN) { T.wartet[k] = { a: a, ab: T.frame + Math.round(C.ueb[0] * 60) }; S[k] = a.name; return; }
        }
        starte(k, a, weich ? C.ueb[1] : (k === 'bgm' ? 0.5 : 0.8));
    }
    function starte(k, a, ein) {
        var C = K[k], b; C.play(a); b = C.buf();
        if (b && !(k === 'bgm' && AudioManager._meBuffer)) b.fadeIn(ein);
        st()[k] = a.name; log({ typ: k, name: a.name, vol: a.volume });
    }
    var _ubp = AudioManager.updateBufferParameters;
    AudioManager.updateBufferParameters = function(buffer, cfg, a) {
        if (buffer && buffer._gainNode && WebAudio._context) buffer._gainNode.gain.cancelScheduledValues(WebAudio._context.currentTime);
        _ubp.call(this, buffer, cfg, a);
    };

    // ---------- Quellen ----------
    function quellenIndex() {
        var meta = ($dataMap && $dataMap.meta) || {}, o = { x: 0, y: 0, p: 'm' + $gameMap.mapId() + ':' }, c;
        if (welt()) { c = WeltNahtlos.chunkOf($gameMap.mapId()); o = { x: c.cx * WeltNahtlos.K, y: c.cy * WeltNahtlos.K, p: 'w:' }; }
        T.quellen = [];
        String(meta.Klang || '').split(/\s+/).forEach(function(t) {
            var m = /^([a-z_]+)@(-?\d+),(-?\d+)$/.exec(t); if (!m || !D.quellen[m[1]]) return;
            T.quellen.push({ art: m[1], x: +m[2], y: +m[3], key: o.p + m[1] + '@' + (+m[2] + o.x) + ',' + (+m[3] + o.y) });
        });
        $gameMap.events().forEach(function(ev) {
            var d = ev.event(), a = d && d.meta && d.meta.Klang; if (typeof a !== 'string' || !D.quellen[a]) return;
            T.quellen.push({ art: a, ev: ev, key: o.p + a + '@' + (d.x + o.x) + ',' + (d.y + o.y) });
        });
        T.raum = meta.KlangRaum ? (D.innen[String(meta.KlangRaum).trim()] || null) : null;
        if (!welt()) T.wasser = {};
    }
    function istLand(x, y) { var r = $gameMap.regionId(x, y); return r > 0 && D.wasserRegionen.indexOf(r) < 0; }
    function istWasser(k, W, x, y) {
        if (k === 'wasserfall') return Tilemap.isWaterfallTile($gameMap.tileId(x, y, 0)) || Tilemap.isWaterfallTile($gameMap.tileId(x, y, 1));
        if (W.regionen.indexOf($gameMap.regionId(x, y)) < 0) return false;
        return !W.nurUfer || istLand(x + 1, y) || istLand(x - 1, y) || istLand(x, y + 1) || istLand(x, y - 1);
    }
    function wasserScan() {
        var x = $gamePlayer.x, y = $gamePlayer.y; T.wasser = {};
        Object.keys(D.wasser).forEach(function(k) {
            var W = D.wasser[k], r = W.radius, sum = 0, sx = 0, dx, dy, d, w;
            if (!W.loop || !W.loop.name) return;
            for (dy = -r; dy <= r; dy++) for (dx = -r; dx <= r; dx++) {
                d = Math.sqrt(dx * dx + dy * dy); if (d > r || !istWasser(k, W, x + dx, y + dy)) continue;
                w = abfall(d, r); sum += w; sx += w * dx;
            }
            T.wasser[k] = { i: Math.min(1, sum / W.norm), pan: sum > 0 ? panVon(sx / sum) : 0 };
        });
    }
    function schleifen() {
        var bv = AudioManager._bgsVolume / 100, px = $gamePlayer._realX, py = $gamePlayer._realY, punkte = [], wasser = [];
        var akt = AudioManager._currentBgs ? AudioManager._currentBgs.name : '';
        if (!T.aus && bv > 0) {
            T.quellen.forEach(function(q) {
                var Q = D.quellen[q.art], L = Q.loop; if (!L || !L.name || L.name === akt) return;
                var qx = q.ev ? q.ev._realX : q.x, qy = q.ev ? q.ev._realY : q.y;
                var g = abfall(Math.sqrt((qx - px) * (qx - px) + (qy - py) * (qy - py)), Q.radius) * L.volume / 100 * bv;
                if (g > 0) punkte.push({ key: q.key, name: L.name, g: g, pan: panVon(qx - px) });
            });
            Object.keys(T.wasser).forEach(function(k) {
                var W = D.wasser[k], s = T.wasser[k]; if (W.loop.name === akt) return;
                var g = s.i * W.loop.volume / 100 * bv; if (g > 0) wasser.push({ key: 'wasser:' + k, name: W.loop.name, g: g, pan: s.pan });
            });
        }
        punkte.sort(function(a, b) { return b.g - a.g; });
        zuteilen(punkte.slice(0, 2).concat(wasser));
    }
    function zuteilen(liste) {
        var da = {};
        liste.forEach(function(w) {
            var s = T.slots[w.key], buf;
            if (!s) {
                if (w.g < 0.02) return;
                buf = AudioManager.createBuffer('bgs', w.name); buf.volume = w.g; buf.pan = w.pan; buf.play(true, 0); buf.fadeIn(0.8);
                s = T.slots[w.key] = { buf: buf, name: w.name, ab: T.frame + 48, leise: 0 }; log({ typ: 'schleife', key: w.key, name: w.name });
            } else if (T.frame >= s.ab) { rampe(s.buf, w.g, 0.15); s.buf.pan = w.pan; }
            s.g = w.g; s.leise = 0; da[w.key] = true;
        });
        Object.keys(T.slots).forEach(function(k) {
            var s = T.slots[k]; if (da[k]) return;
            if (s.g !== 0) { rampe(s.buf, 0, 0.3); s.g = 0; }
            if (++s.leise >= 20) { s.buf.stop(); delete T.slots[k]; log({ typ: 'schleife', key: k, name: '' }); }
        });
    }
    function schleifenAus(s) {
        Object.keys(T.slots).forEach(function(k) { var b = T.slots[k].buf; if (s > 0) { rampe(b, 0, s); setTimeout(function() { b.stop(); }, s * 1000 + 50); } else b.stop(); });
        T.slots = {};
    }
    function frei(art, Q) {
        var f = T.frame; if (f < T.globalFrei || f < (T.artFrei[art] || 0)) return false;
        T.globalFrei = f + Math.round(180 * zf()); T.artFrei[art] = f + Math.round((Q.artAbstand || 6) * 60 * zf()); return true;
    }
    function spiele(Q, g, pan) {
        var n = Q.folge ? Q.folge[0] + Math.floor(Math.random() * (Q.folge[1] - Q.folge[0] + 1)) : 1, v = Math.round(Q.se.volume * g), i;
        if (v < 3) return;
        for (i = 0; i < n; i++) T.folge.push({ ab: T.frame + Math.round(i * (Q.folgeAbstand || 0.4) * 60),
            se: { name: Q.se.name, volume: v, pitch: Math.round(zufall(Q.tonhoehe || [100, 100])), pan: Math.round(pan * 100) } });
    }
    function einzel() {
        var f = T.frame, px = $gamePlayer._realX, py = $gamePlayer._realY, Z, pref;
        T.folge = T.folge.filter(function(x) { if (f < x.ab) return true; AudioManager.playSe(x.se); log({ typ: 'se', name: x.se.name, vol: x.se.volume, pan: x.se.pan }); return false; });
        if (T.aus || AudioManager._seVolume <= 0) return;
        T.quellen.forEach(function(q) {
            var Q = D.quellen[q.art], c = T.cool[q.key], qx, qy, d;
            if (!Q.se) return;
            if (c === undefined) { T.cool[q.key] = f + Math.round(zufall(Q.abstand) * 60 * zf()); return; }
            if (f < c) return;
            qx = q.ev ? q.ev._realX : q.x; qy = q.ev ? q.ev._realY : q.y; d = Math.sqrt((qx - px) * (qx - px) + (qy - py) * (qy - py));
            if (d > Q.radius) { T.cool[q.key] = f + 60; return; }
            if (!frei(q.art, Q)) { T.cool[q.key] = f + 30 + Math.floor(Math.random() * 60); return; }
            spiele(Q, abfall(d, Q.radius), panVon(qx - px)); T.cool[q.key] = f + Math.round(zufall(Q.abstand) * 60 * zf());
        });
        Z = welt() ? (imFahrzeug() ? null : D.zonen[st().zone]) : T.raum;
        pref = welt() ? 'z:' + st().zone : 'r:' + $gameMap.mapId();
        ((Z && Z.einzel) || []).forEach(function(e, i) {
            var key = pref + ':' + i, c = T.cool[key];
            if (c === undefined) { T.cool[key] = f + Math.round(zufall(e.abstand) * 60 * zf()); return; }
            if (f < c) return;
            if (!frei('e:' + e.se.name, e)) { T.cool[key] = f + 60; return; }
            spiele(e, 1, (Math.random() * 2 - 1) * 0.6); T.cool[key] = f + Math.round(zufall(e.abstand) * 60 * zf());
        });
    }

    // ---------- Ablauf ----------
    WeltKlang.update = sicher(function(scene) {
        if (!scene.isActive() || SceneManager.isSceneChanging()) return;
        T.frame++;
        var sperre = gesperrt(), w = welt(), p;
        if (T.warSperre && !sperre) T.erzwingen = true;
        T.warSperre = sperre;
        if (T.dirty) { quellenIndex(); T.dirty = false; T.neuFeld = true; }
        ['bgm', 'bgs'].forEach(function(k) { var x = T.wartet[k]; if (x && T.frame >= x.ab) { T.wartet[k] = null; starte(k, x.a, K[k].ueb[1]); } });
        p = w ? WeltNahtlos.worldPos() : { x: $gamePlayer.x, y: $gamePlayer.y };
        p = (w ? 'w' : $gameMap.mapId()) + ':' + p.x + ',' + p.y;
        if (p !== T.feld) { T.feld = p; T.neuFeld = true; }
        if (T.frame - T.swap > 1) {
            if (T.landen && !sperre) { T.landen = false; var z = zoneErzwungen($gamePlayer.x, $gamePlayer.y); if (z) wechsleZone(z, 'weich'); }
            if (T.erzwingen && !sperre) { T.erzwingen = false; neuBewerten(); }
            if (T.neuFeld) { T.neuFeld = false; if (w) { wasserScan(); if (!sperre && !imFahrzeug() && !$gameMap.isEventRunning()) schritt(); } }
        }
        if (T.frame % 6 === 0) schleifen();
        einzel();
    });
    WeltKlang.beimStart = sicher(function(scene) {
        var erzwungen = !!scene._transfer || SceneManager.isPreviousScene(Scene_Load) || T.geladen || T.erzwingen;
        T.geladen = T.geladen || SceneManager.isPreviousScene(Scene_Load);
        T.dirty = true; T.erzwingen = false;
        if (erzwungen) neuBewerten();
        else ['bgm', 'bgs'].forEach(function(k) { var x = T.wartet[k]; if (x) { T.wartet[k] = null; starte(k, x.a, 0.5); } });
        T.geladen = false;
    });
    WeltKlang.beimStopp = sicher(function() {
        if (SceneManager.isNextScene(Scene_Battle)) { stoppeRest('bgm'); stoppeRest('bgs'); schleifenAus(0); T.folge = []; }
        else if (SceneManager.isNextScene(Scene_Map)) { stoppeRest('bgm'); stoppeRest('bgs'); schleifenAus(0.25); T.folge = []; }
        else if (SceneManager.isNextScene(Scene_Title) || SceneManager.isNextScene(Scene_Gameover)) WeltKlang.reset();
    });
    WeltKlang.reset = function() { if (T) { stoppeRest('bgm'); stoppeRest('bgs'); schleifenAus(0); } T = neuT(); };
    WeltKlang.aus = function() { T.aus = true; schleifenAus(0.5); T.folge = []; };
    WeltKlang.an = function() { T.aus = false; T.erzwingen = true; };

    var _start = Scene_Map.prototype.start;
    Scene_Map.prototype.start = function() { _start.call(this); WeltKlang.beimStart(this); };
    var _stop = Scene_Map.prototype.stop;
    Scene_Map.prototype.stop = function() { WeltKlang.beimStopp(); _stop.call(this); };
    var _update = Scene_Map.prototype.update;
    Scene_Map.prototype.update = function() { _update.call(this); WeltKlang.update(this); };
    if (window.WeltNahtlos) WeltNahtlos.afterSwap.push(function() { T.dirty = true; T.swap = T.frame; });
    var _sng = DataManager.setupNewGame;
    DataManager.setupNewGame = function() { _sng.call(this); WeltKlang.reset(); T.erzwingen = true; };
    var _lg = DataManager.loadGame;
    DataManager.loadGame = function(id) { var ok = _lg.call(this, id); if (ok) { WeltKlang.reset(); T.geladen = true; } return ok; };
    var _vpb = Game_Vehicle.prototype.playBgm;
    Game_Vehicle.prototype.playBgm = function() {
        if (D && !kaputt && welt() && !gesperrt()) { setzeKanal('bgm', this._bgm || this.vehicle().bgm, 'weich'); setzeKanal('bgs', D.zonen.meer && D.zonen.meer.bgs, 'weich'); log({ typ: 'fahrzeug', an: true }); return; }
        _vpb.call(this);
    };
    var _rwb = Game_System.prototype.replayWalkingBgm;
    Game_System.prototype.replayWalkingBgm = function() { if (D && !kaputt && welt() && !gesperrt()) { T.landen = true; return; } _rwb.call(this); };
    var _pc = Game_Interpreter.prototype.pluginCommand;
    Game_Interpreter.prototype.pluginCommand = function(command, args) {
        _pc.call(this, command, args);
        if (command === 'WeltKlang') { var a = String(args[0] || '').toLowerCase(); if (a === 'aus') WeltKlang.aus(); else if (a === 'an') WeltKlang.an(); }
    };

    // ---------- Test-Schnittstelle ----------
    WeltKlang.zustand = function() {
        var am = AudioManager, S = $gameSystem ? st() : {};
        return { zone: S.zone, kand: T.kand, n: T.n, aus: T.aus, kaputt: kaputt,
            bgm: am._currentBgm && { name: am._currentBgm.name, volume: am._currentBgm.volume },
            bgs: am._currentBgs && { name: am._currentBgs.name, volume: am._currentBgs.volume },
            rest: { bgm: !!T.rest.bgm, bgs: !!T.rest.bgs }, wartet: { bgm: !!T.wartet.bgm, bgs: !!T.wartet.bgs },
            slots: Object.keys(T.slots).map(function(k) { var s = T.slots[k]; return { key: k, name: s.name, g: s.g, pan: s.buf.pan }; }),
            wasser: T.wasser, quellen: T.quellen.map(function(q) { return q.key; }), raum: $dataMap && $dataMap.meta && $dataMap.meta.KlangRaum || null };
    };
})();
```

Anmerkungen zum Gerüst:
- Es nutzt private Felder von MV 1.6.3 (`_bgmBuffer`, `_currentBgm`, `_gainNode`, `_volume`), so wie WeltNahtlos es auch tut. Html5Audio und Verschlüsselung werden nicht benutzt (`shouldUseHtml5Audio` gibt immer false).
- Pitch von BGM und BGS wird **nie** geändert. MVs Pitch-Setter startet den Puffer neu.
- `_bgmOnSave` spielt MV nach dem Laden von Position 0 (MV-Verhalten). Das Plugin startet dann nichts zusätzlich neu.

### 3.10 Test-Schnittstelle

`WeltKlang.zustand()`, `WeltKlang.protokoll` (letzte 300 Einträge: zone, bgm, bgs, schleife, se, fahrzeug) und `WeltKlang.zeitFaktor` (Tests: 0,1, verkürzt Abklingzeiten und Mindestdauer). Keine Debug-Anzeige im Spiel.

---

## 4. Generator-Änderungen (Werkzeuge/world)

Danach immer: `node gen_world.mjs`, `node db.mjs`, `node check.mjs`, `node reach_game.cjs --welt` (weiter 0 Probleme, nur Gezeitengrotte und Schild nicht zu Fuß erreichbar) und `node klang_check.mjs`.

### 4.1 Neu: `klang.mjs` (Klangtabelle, einzige Quelle)

```js
// Klangtabelle: Musik und Umgebungsklang je Gebiet, Ort und Raumart. Quelle fuer data/WeltKlang.json,
// die Innenraum-Karten, das Kopierskript und die Pruefungen. Nur unveraenderte Originale (Standard-RTP, BaseResource).
import fs from 'fs';
import path from 'path';
import { PROJ } from './lib.mjs';
const A = (name, volume) => ({ name, volume, pitch: 100, pan: 0 });
const SE = (name, volume, abstand, mehr = {}) => ({ se: A(name, volume), abstand, ...mehr });

export const ORT_REGION = { 'Lindenfeld': 20, 'Möwenkap': 21, 'Sylvenheim': 22, 'Felsenhall': 23, 'Oase Sahir': 24, 'Frostwacht': 25, 'Moorwinkel': 26, 'Kreuzweg': 27 };
export const GEBIET_REGION = { 4: 'wiese', 5: 'wald', 6: 'steppe', 7: 'wueste', 8: 'nord', 9: 'nord', 10: 'sumpf', 11: 'berg', 14: 'schatten' };
export const ZONEN = {
  wiese:    { bgm: A('Field2', 87),               bgs: A('Night', 50) },
  wald:     { bgm: A('03_Fantasy_Forest', 89),    bgs: A('Wind1', 70) },
  steppe:   { bgm: A('Field1', 81),               bgs: A('Wind3', 50) },
  wueste:   { bgm: A('03_Ruin_Rummage', 100),     bgs: A('Wind4', 45) },
  nord:     { bgm: A('03_Ice_Labyrinth', 82),     bgs: A('Wind2', 100), einzel: [SE('Wolf', 20, [70, 140], { tonhoehe: [90, 100], artAbstand: 60 })] },
  sumpf:    { bgm: A('03_The_Calm', 100),         bgs: A('Night', 75),  einzel: [SE('Frog', 35, [12, 30], { tonhoehe: [90, 110] })] },
  berg:     { bgm: A('03_Adventurers', 100),      bgs: A('Wind1', 100) },
  schatten: { bgm: A('03_Creeping_Darkness', 79), bgs: A('Darkness', 30), einzel: [SE('Crow', 30, [30, 60], { tonhoehe: [85, 100] })] },
  meer:     { bgm: A('Ship2', 81),                bgs: A('Wave2', 70) }
};
export const ORTE = {
  'Lindenfeld': { bgm: A('Town2', 92),        bgs: A('Night', 35) },
  'Möwenkap':   { bgm: A('Town6', 92),        bgs: null },
  'Sylvenheim': { bgm: A('Town8', 100),       bgs: A('Wind1', 50) },
  'Felsenhall': { bgm: A('Town7', 89),        bgs: A('Wind1', 60) },
  'Oase Sahir': { bgm: A('Town5', 100),       bgs: A('Wind4', 25) },
  'Frostwacht': { bgm: A('03_Snow_Town', 89), bgs: A('Wind2', 55) },
  'Moorwinkel': { bgm: A('Town1', 100),       bgs: A('Night', 55), einzel: [SE('Frog', 30, [15, 35], { tonhoehe: [90, 110] })] },
  'Kreuzweg':   { bgm: A('Town4', 100),       bgs: A('People1', 40) }
};
export const INNEN = {
  gasthaus:       { faktor: 0.60, bgs: A('People2', 55) },
  gasthaus_klein: { faktor: 0.60, bgs: A('People1', 70) },
  laden:          { faktor: 0.55, bgs: A('People1', 35), einzel: [SE('Coin', 20, [25, 50], { tonhoehe: [95, 110] })] },
  schmiede:       { faktor: 0.55, bgs: A('Fire3', 30),   einzel: [SE('Hammer', 30, [8, 15], { folge: [2, 3], folgeAbstand: 0.45, tonhoehe: [95, 105] })] },
  wohnhaus:       { faktor: 0.50, bgs: null },
  aeltester:      { faktor: 0.50, bgs: A('Clock', 50) },
  zelt:           { faktor: 0.50, bgs: A('Wind4', 20) }
};
export const ART_VON_TYP = { inn: 'gasthaus', shop: 'laden', smith: 'schmiede', elder: 'aeltester', home: 'wohnhaus', chapel: 'wohnhaus', big: 'wohnhaus' };
export const QUELLEN = {
  lagerfeuer:      { loop: A('Fire1', 75),   radius: 7 },
  kamin:           { loop: A('Fire1', 60),   radius: 6 },
  gasthaus:        { loop: A('People1', 50), radius: 6 },
  schmiede_aussen: { ...SE('Hammer', 35, [6, 14], { folge: [2, 3], folgeAbstand: 0.45, tonhoehe: [95, 105] }), radius: 9, artAbstand: 5 },
  brunnen:         { ...SE('Water1', 25, [20, 45], { tonhoehe: [85, 95] }), radius: 5, artAbstand: 15 },
  hafenglocke:     { ...SE('Bell3', 30, [45, 90], { tonhoehe: [75, 80] }), radius: 16, artAbstand: 40 },
  hund:            { ...SE('Dog', 45, [20, 45], { folge: [1, 2], folgeAbstand: 0.35, tonhoehe: [95, 110] }), radius: 9, artAbstand: 10 },
  katze:           { ...SE('Cat', 40, [25, 55], { tonhoehe: [95, 115] }), radius: 7, artAbstand: 12 },
  huhn:            { ...SE('Chicken', 35, [12, 30], { tonhoehe: [95, 110] }), radius: 7, artAbstand: 8 },
  pferd:           { ...SE('Horse', 40, [30, 60], { tonhoehe: [95, 105] }), radius: 9, artAbstand: 20 }
};
export const WASSER = {
  fluss:      { loop: A('River', 80), radius: 7, regionen: [13], norm: 10 },
  kueste:     { loop: A('Wave2', 65), radius: 8, regionen: [1, 2], norm: 12, nurUfer: true },
  wasserfall: { loop: A('', 80), radius: 9, norm: 6 }   // aus, bis es Wasserfaelle gibt (dann Waterfall1 kopieren)
};
export function innenKlang(ort, art) {
  const o = ORTE[ort], i = INNEN[art] || INNEN.wohnhaus;
  if (!o) throw new Error('Kein Ortsklang fuer ' + ort);
  return { bgm: { ...o.bgm, volume: Math.round(o.bgm.volume * i.faktor) }, bgs: i.bgs || A('', 90) };
}
export function klangDaten() {
  const regionen = { ...GEBIET_REGION }, zonen = { ...ZONEN };
  for (const [ort, r] of Object.entries(ORT_REGION)) { regionen[r] = 'ort:' + ort; zonen['ort:' + ort] = ORTE[ort]; }
  return { version: 1, regionen, zonen, innen: INNEN, quellen: QUELLEN, wasser: WASSER, wasserRegionen: [1, 2, 12, 13] };
}
export function klangDateien() {   // { bgm:Set, bgs:Set, se:Set } aller benutzten Namen
  const o = { bgm: new Set(), bgs: new Set(), se: new Set() }, add = (f, a) => { if (a && a.name) o[f].add(a.name); };
  const d = klangDaten(), ein = l => (l || []).forEach(e => add('se', e.se));
  for (const z of Object.values(d.zonen)) { add('bgm', z.bgm); add('bgs', z.bgs); ein(z.einzel); }
  for (const r of Object.values(d.innen)) { add('bgs', r.bgs); ein(r.einzel); }
  for (const q of Object.values(d.quellen)) { add('bgs', q.loop); add('se', q.se); }
  for (const w of Object.values(d.wasser)) add('bgs', w.loop);
  return o;
}
export function schreibeKlangJson() { fs.writeFileSync(path.join(PROJ, 'data/WeltKlang.json'), JSON.stringify(klangDaten())); }
```

### 4.2 `worldgen.mjs`: Regionen für Orte, Biome unter Straßen

- `import { ORT_REGION } from './klang.mjs';`
- Vor „Orte einebnen“ (Z. 93) `const ORTREG = new Uint8Array(N);`. In der Schleife Z. 102: `L[i] = lv; TOWN[i] = 1; ORTREG[i] = ORT_REGION[t.name] || 0;`
- Z. 422–423 ersetzen:
  ```js
  // ---------- Regionen: Biom + 1 (auch unter Strassen/Bruecken), Orte eigene Region 20-27 (Gebietsklang) ----------
  for (let i = 0; i < N; i++) w.L[5][i] = TOWN[i] ? (ORTREG[i] || 0) : (BIO[i] + 1);
  ```
- **Folgen, geprüft:**
  - `content.mjs:232` schließt ROAD- und TOWN-Felder vor der REGKEY-Abfrage aus. Gegner verteilen sich also unverändert.
  - `gen_world.mjs:11–13` (encounterList) ist ohnehin ungenutzt.
  - WeltKampfhintergrund zeigt auf Straßen jetzt das Biom statt des Wiesen-Fallbacks (gewollte Verbesserung). Orte 20–27 fallen wie bisher Region 0 auf Grassland zurück.
  - Brücken liegen in Region 13 (neutral).
  - Sonst nutzt nur WeltKampfhintergrund Regionen (per grep geprüft). `gen_proto.mjs` wird nicht verwendet.

### 4.3 `lib.mjs`

- `World`-Konstruktor: `this.klang = []; // {x, y, art} Klangquellen in Gesamtkarten-Koordinaten`
- `emptyMap({ …, bgm, bgs, autoplayBgm = !!bgm, autoplayBgs = !!bgs, … })`: liefert `autoplayBgm`, `autoplayBgs` und `bgs: bgs || {name:'',pan:0,pitch:100,volume:90}`. Ein BGS-Objekt mit leerem Namen und `autoplayBgs: true` heißt: MV stoppt den BGS beim Betreten.

### 4.4 `gen_world.mjs`

- Z. 37–38: `bgm` entfernen, damit `autoplayBgm` und `autoplayBgs` false sind. Notiz um die Klangquellen ergänzen:
  ```js
  const kx0 = c.cx * K, ky0 = c.cy * K;
  const q = w.klang.filter(s => s.x >= kx0 && s.y >= ky0 && s.x < kx0 + c.width && s.y < ky0 + c.height).map(s => `${s.art}@${s.x - kx0},${s.y - ky0}`);
  const map = emptyMap({ width: c.width, height: c.height, data: c.data, note: `<Welt:${c.cx},${c.cy}>` + (q.length ? `<Klang:${q.join(' ')}>` : ''), encounterStep: 40 });
  ```
  Gleiche Regel wie bei Ereignissen: Quellen im Rand stehen in beiden Teilkarten.
- Am Ende (nach MapInfos): `schreibeKlangJson();` und Ausgabe `Klangquellen: ${w.klang.length}`.
- **Warum Notizen statt unsichtbarer Ereignisse:** Die Ereignis-IDs bleiben gleich (alte Spielstände bleiben gültig), es gibt keine Kosten pro Bild, und `WeltNahtlos.preload` wertet Notizen schon aus.

### 4.5 `towns.mjs`

- `import { innenKlang, ART_VON_TYP } from './klang.mjs';`
- TownPainter: `klang(x, y, art) { this.w.klang.push({ x: this.ox + x, y: this.oy + y, art }); }`
- `house({ …, klang = null })`, im Block `if (interior)`:
  ```js
  const art = klang || ART_VON_TYP[type] || 'wohnhaus';
  const room = buildInterior(type, this.st.inside, id);
  const ton = innenKlang(this.t.name, art);
  const q = (room.klang || []).map(k => `${k.art}@${k.x},${k.y}`).join(' ');
  const map = emptyMap({ width: room.width, height: room.height, data: room.data, tilesetId: 3, displayName: name,
    bgm: ton.bgm, bgs: ton.bgs, autoplayBgs: true, note: `<KlangRaum:${art}>` + (q ? `<Klang:${q}>` : '') });
  ...
  interiorIndex.push({ id, name, town: this.t.name, type, klang: art });
  if (art === 'gasthaus' || art === 'gasthaus_klein') this.klang(dx, dy, 'gasthaus');   // Stimmen an der Tuer
  if (art === 'schmiede') this.klang(dx, dy, 'schmiede_aussen');                         // Hammer draussen
  ```

### 4.6 `town_cozy.mjs`

- `place()` (Z. 56–57): `klang: spec.klang` an `P.house({…})` weitergeben.
- `animal()` (Z. 187): `P.worldEvent(x, y, E.ev(0, 0, 'Tier', pages, `<Klang:${kind}>`));` (kind ist hund, katze, huhn oder pferd).

### 4.7 `town_plans3.mjs`

- Brunnen: Lindenfeld `P.obj(4, 3, B(75)); P.klang(4, 3, 'brunnen');`, Kreuzweg `P.klang(1, 1, 'brunnen')`, Felsenhall `P.klang(3, 3, 'brunnen')`, Frostwacht `P.klang(-2, 6, 'brunnen')` (nur der Brunnen in der Mitte, nicht die Wand-Deko B(147)).
- Möwenkap nach `const [ex, ey] = pier.end …`: `P.klang(ex, ey, 'hafenglocke');`
- `klang:`-Ausnahmen in den key-Listen nach Tabelle 2.3: inn Sylvenheim und Moorwinkel → `gasthaus_klein`; smith Stabschnitzer und Reusenmacher → `wohnhaus`; Waffenhändler und Klingenzelt → `laden`; elder Sippenmutter → `zelt`, Baumhüterin und Moormutter → `wohnhaus`.

### 4.8 `pois.mjs` (Reisende-Lager)

Z. 46: nach `put(x + 4, y + 3, B(83));` die Zeile `w.klang.push({ x: x + 4, y: y + 3, art: 'lagerfeuer' });`. Gilt für alle Lager, auch die ohne Reisenden.

### 4.9 `interiors.mjs` (kleine Schnittstelle, mit dem Innenraum-Update abstimmen)

- `res` bekommt `klang: []`.
- home: `if (north2(W - 2, Bi(131), Bi(139))) res.klang.push({ art: 'kamin', x: W - 2, y: 3 });`
- inn: `if (north2(9, Bi(131), Bi(139))) res.klang.push({ art: 'kamin', x: 9, y: 3 });`
- Wenn das Innenraum-Update (nicht Teil dieser Aufgabe) `buildInterior` umbaut, muss es `res.klang` weiter füllen. Fehlt die Liste, gibt es nur keinen Kamin, sonst bleibt alles gleich.

### 4.10 `content.mjs` (Dungeons)

Z. 73: `emptyMap({ …, bgm: { name: D.bgm, pan: 0, pitch: 100, volume: 75 }, bgs: { name: '', pan: 0, pitch: 100, volume: 90 }, autoplayBgs: true, … })`. Die BGM bleibt exakt.

### 4.11 `db.mjs`

Z. 31: `for (const v of ['boat', 'ship', 'airship']) sys[v].bgm = { name: 'Ship2', pan: 0, pitch: 100, volume: 81 };`. `versionId` bleibt unverändert, alte Spielstände bleiben ladbar.

---

## 5. Audiodateien und Builds

### 5.1 Kopieren (nur BaseResource, nur Verwendetes, je .ogg und .m4a)

Ziel: `Projekt/audio/<ordner>/<datei>`. Der Ordner ist der Teil hinter `/audio/` im Quellpfad, die Dateien werden **unverändert** kopiert. 23 Titel = 46 Dateien, 86,9 MB (ogg 53,6 MB + m4a 33,4 MB):

- **BGM (12):** 03_Fantasy_Forest, 03_Ruin_Rummage, 03_Ice_Labyrinth, 03_The_Calm, 03_Adventurers, 03_Creeping_Darkness, Town4, Town5, Town6, Town7, Town8, 03_Snow_Town
- **BGS (10):** Wind1, Wind2, Wind3, Wind4, Wave2, Fire1, Fire3, People1, People2, Clock
- **SE (1):** Chicken

Alle übrigen benutzten Klänge liegen schon im Projekt (Standard-RTP): BGM Field1, Field2, Town1, Town2, Ship2; BGS Night, Darkness, River; SE Dog, Cat, Horse, Hammer, Coin, Water1, Frog, Crow, Wolf, Bell3. Laut Katalog kommt kein Name in zwei Quellen vor.

Neues Skript `Werkzeuge/world/klang_kopieren.mjs` (bearbeitet nichts, kopiert nur):

```js
// Kopiert die benutzten Klaenge, die nicht im Standard-RTP liegen, unveraendert aus dlc/BaseResource ins Projekt
// und prueft jede Datei per SHA-256. Aufruf: node klang_kopieren.mjs [--nur-pruefen]
import fs from 'fs'; import path from 'path'; import crypto from 'crypto';
import { PROJ } from './lib.mjs'; import { klangDateien } from './klang.mjs';
const MV = 'E:/SteamLibrary/steamapps/common/RPG Maker MV';
const BASE = MV + '/dlc/BaseResource/audio', RTP = MV + '/NewData/audio';
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const nur = process.argv.includes('--nur-pruefen'), liste = [], fehler = [];
for (const [ordner, namen] of Object.entries(klangDateien())) for (const n of namen) for (const ext of ['ogg', 'm4a']) {
  const rel = `${ordner}/${n}.${ext}`, ziel = path.join(PROJ, 'audio', rel);
  if (fs.existsSync(path.join(RTP, rel))) { if (!fs.existsSync(ziel) || sha(ziel) !== sha(path.join(RTP, rel))) fehler.push('RTP-Datei fehlt oder weicht ab: ' + rel); continue; }
  const von = path.join(BASE, rel);
  if (!fs.existsSync(von)) { fehler.push('weder RTP noch BaseResource: ' + rel); continue; }
  const h = sha(von);
  if (!fs.existsSync(ziel)) { if (nur) { fehler.push('nicht kopiert: ' + rel); continue; } fs.copyFileSync(von, ziel, fs.constants.COPYFILE_EXCL); }
  if (sha(ziel) !== h) fehler.push('NICHT byte-gleich: ' + rel);
  liste.push({ datei: 'audio/' + rel, quelle: 'dlc/BaseResource/audio/' + rel, bytes: fs.statSync(ziel).size, sha256: h });
}
if (!nur) fs.writeFileSync(new URL('./klang_quellen.json', import.meta.url), JSON.stringify(liste, null, 1));
console.log(`${liste.length} Dateien aus BaseResource, SHA-256 geprueft.`, fehler.length ? '\nFEHLER:\n  ' + fehler.join('\n  ') : 'Keine Fehler.');
process.exit(fehler.length ? 1 : 0);
```

### 5.2 `Werkzeuge/build/assets.js`

Vor Z. 68 (`audio[k].delete('')`) einfügen:

```js
  // Klangtabelle des Plugins WeltKlang (Gebiete, Orte, Raeume, Klangquellen)
  if (exists('data/WeltKlang.json')) {
    const wk = json('data/WeltKlang.json');
    const add = (f, a) => { if (a && a.name) audio[f].add(a.name); };
    const ein = l => (l || []).forEach(e => add('se', e.se));
    for (const z of Object.values(wk.zonen)) { add('bgm', z.bgm); add('bgs', z.bgs); ein(z.einzel); }
    for (const r of Object.values(wk.innen)) { add('bgs', r.bgs); ein(r.einzel); }
    for (const q of Object.values(wk.quellen)) { add('bgs', q.loop); add('se', q.se); }
    for (const w of Object.values(wk.wasser)) add('bgs', w.loop);
  }
```

Innenraum-BGM/BGS und Dungeon-Stille kommen schon über die Autoplay-Erfassung (Z. 38–39). Ship1 fällt heraus, weil alle drei Fahrzeuge jetzt Ship2 nutzen.

### 5.3 `build_single.js` (Handy-HTML)

- **Pflicht:** Die ffmpeg-Neukodierung der Klänge (Z. 48: `-c:a aac -b:a 64k`) **entfernen**. Sie erzeugt neue Audiodateien und verstößt damit gegen die Regel. Nebenbei entfernt sie die Loop-Tags, sodass heute schon Battle1, Battle3 und Dungeon1 bei jeder Wiederholung ihr Intro spielen. Bilder dürfen weiter über ffmpeg nach WebP laufen, das ist keine Audio-Datei.
- **Option A (Standard, ohne Freigabe):** Original-`.m4a` aus `Projekt/audio` unverändert einbetten:
  `audio[key] = fs.readFileSync(path.join(SRC, rel)).toString('base64');`
- **Option B (empfohlen, braucht Freigabe des Nutzers):** Für BGM, BGS und ME die offiziellen, unveränderten Dateien aus `E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource_Compressed/audio/<ordner>/<name>.m4a` (etwa 64 kbit/s) einbetten, SE als Original. Gesteuert über die Umgebungsvariable `KLANG_KOMPAKT=1`. Fehlt dort eine Datei, wird das Original genommen und im Protokoll gemeldet. Geprüft: Alle benötigten Namen sind dort vorhanden, die Loop-Tags gleichen dem Original, MV liest sie richtig.
  ```js
  const KOMPAKT = process.env.KLANG_KOMPAKT ? 'E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource_Compressed/audio' : null;
  const komp = KOMPAKT && folder !== 'se' ? path.join(KOMPAKT, folder, n + '.m4a') : null;
  const file = komp && fs.existsSync(komp) ? komp : path.join(SRC, rel);
  ```
- `FEHLEN` beendet den Build mit Fehlercode (`process.exitCode = 1`), statt nur zu warnen.

### 5.4 `build_windows.js`

- Bleibt bei den Original-`.ogg` aus `Projekt/audio`. Die Loop-Tags bleiben erhalten.
- `FEHLEN` beendet den Build mit Fehlercode. Wichtig, weil Game.exe bei fehlender Datei mit „Failed to load“ anhält, während die lokalen Testserver nur still 404 liefern.
- Optional `KLANG_KOMPAKT=1`: BGM, BGS und ME als `.ogg` aus BaseResource_Compressed (nur mit Freigabe).
- LIES-MICH.txt bekommt den Rechtevermerk (Abschnitt 7).

### 5.5 Größen (gemessen, MiB)

| | heute v0.1 | neu, Option A (Originale) | neu, Option B (Compressed, Freigabe nötig) |
|---|---|---|---|
| Projekt/audio (Git-Repo) | 164 MB | +82,9 MiB (46 Dateien) | wie A (B wird nur im Build gelesen) |
| Windows www/audio | 45,7 | 112,2 | 18,4 |
| Windows-Zip | 162,6 | ≈ 229 | ≈ 135 |
| Handy-HTML | 37,4 (davon Klang ≈ 10,5 als base64) | ≈ 125 (Klang 73,4 → base64 97,9) | ≈ 53 (Klang 19,6 → base64 26,1) |
| Loop-Punkte in der HTML | fehlen (ffmpeg) | erhalten | erhalten |

Option A ist regelkonform, aber eine HTML von etwa 125 MiB ist auf älteren Handys riskant. Deshalb die Empfehlung B für die HTML.

---

## 6. Prüfplan (immer stumm)

Feste Regeln:
- Nur Headless-Chrome mit `--mute-audio`, für Audiotests zusätzlich `--autoplay-policy=no-user-gesture-required` (sonst bleibt der AudioContext angehalten und Rampen laufen nicht).
- Sofort nach Scene_Title `AudioManager.masterVolume = 0`. Der Test prüft `WebAudio._masterGainNode.gain.value === 0`.
- Niemals Game.exe, nw.exe, `test_windows.cjs` oder `exe_check.ps1`. Bildschirmfotos nur per `Page.captureScreenshot`.

### 6.1 Statisch: neues `Werkzeuge/world/klang_check.mjs` (Node, ohne Browser)

1. **Dateien:** Jeder Name aus `klangDateien()` existiert als `.ogg` und `.m4a` in `Projekt/audio/<ordner>`.
2. **SHA-256:**
   - Jede Datei aus `klang_quellen.json` ist im Projekt hash-gleich zum Manifest und, falls Laufwerk E: vorhanden, zur Quelle in BaseResource.
   - Jede andere Datei in `Projekt/audio` ist hash-gleich mit `NewData/audio`.
   - Es gibt keine dritte Herkunft.
3. **Karten:**
   - Map001–025: `autoplayBgm === false`, `autoplayBgs === false`.
   - Jede Innenkarte (MapInfos-Name „Ort: …“): `autoplayBgm` true, `bgm.name` = Ortstitel, `bgm.volume` = round(Vol × Faktor der Art aus `<KlangRaum:…>`), `autoplayBgs` true, BGS laut Art.
   - Map300–307: BGM exakt nach Tabelle 2.4 (Name und 75), `autoplayBgs` true mit leerem Namen.
4. **Regionen in Map001–025:**
   - Jede gefundene Region ist in `regionen` oder neutral (1, 2, 3, 12, 13).
   - Im Kern gibt es keine Region 0 mehr.
   - Alle 8 Orts-Regionen kommen vor, und die Mitte jedes Ortes (Lindenfeld 425,742 usw.) trägt ihre Region.
   - Randkopien gleich dem Original (wie bisher 0 Abweichungen).
5. **Notizen:**
   - Jede Art in `<Klang:…>` existiert in `quellen`, jede `<KlangRaum:…>` in `innen`.
   - Alle 58 „Tier“-Ereignisse plus Randkopien tragen `<Klang:hund|katze|huhn|pferd>`.
   - 19 `lagerfeuer`, 4 `brunnen`, 1 `hafenglocke`, 8 `gasthaus`, 4 `schmiede_aussen` (Lindenfeld, Möwenkap, Felsenhall, Frostwacht).
   - `kamin` in jedem Gasthaus und Wohnhaus mit Feuerstelle.
6. **Builds:** `require('../build/assets').collect().audio` enthält jeden Namen aus WeltKlang.json, alle Innenraum- und Dungeon-Autoplay-Namen und Ship2, aber nicht mehr Ship1.
7. **Werte:**
   - BGM/BGS 0 < volume ≤ 100 und pitch 100.
   - SE-Tonhöhe 50–150.
   - Innen-BGM 45–60.
   - Kein Name aus `ExtraAssets`, kein Name mit Präfix `2000_`.

Ausgabe wie `check.mjs` („Keine Probleme gefunden.“ bzw. Liste), Fehlercode bei Problemen.

### 6.2 Headless-Spieltest: neues `Werkzeuge/world/klang_test.cjs`

**Aufbau:**
- `Werkzeuge/karte/renderer.cjs` erweitern: `start({ port, cdp, args = [] })` hängt `args` an die Chrome-Argumente an. Aufruf mit `args: ['--autoplay-policy=no-user-gesture-required']`, Ports zum Beispiel 8581/9461.
- Zum Spiel navigieren `http://127.0.0.1:<port>/index.html`, auf Scene_Title warten, dann:
  ```js
  AudioManager.masterVolume = 0;
  window.__K = { bgm: [], bgs: [], se: [], puffer: [] };
  ['playBgm', 'playBgs', 'playSe'].forEach(function(f) { var o = AudioManager[f], k = f.slice(4).toLowerCase();
    AudioManager[f] = function(a, pos) { __K[k].push({ f: Graphics.frameCount, name: a.name, vol: a.volume, pan: a.pan, pitch: a.pitch, gleich: k === 'bgm' ? this.isCurrentBgm(a) : k === 'bgs' ? this.isCurrentBgs(a) : null }); return o.apply(this, arguments); }; });
  var cb = AudioManager.createBuffer; AudioManager.createBuffer = function(folder, name) { var b = cb.apply(this, arguments); __K.puffer.push({ f: Graphics.frameCount, url: folder + '/' + name, b: b }); return b; };
  Game_Event.prototype.updateSelfMovement = function() {};   // Figuren und Tiere stehen still
  WeltNahtlos.afterSwap.push(function() { $gameMap.events().forEach(function(e) { if (e.event().name === 'Gegner') e.erase(); }); });
  DataManager.setupNewGame(); $gameSwitches.setValue(16, true); WeltKlang.zeitFaktor = 0.1; SceneManager.goto(Scene_Map);
  ```
- **Gehen:** Hilfsfunktion im Seitenkontext mit Weltkoordinaten. Die Teilkarte wechselt dabei selbst über WeltNahtlos.
  ```js
  gehe = function(wx, wy) { var c = WeltNahtlos.chunkOf($gameMap.mapId()); $gamePlayer.locate(wx - c.cx * 200 + 12, wy - c.cy * 200 + 12); }
  ```
  Ein Schritt alle 4 Bilder (wie Laufen). Gegner werden auch nach jedem Transfer gelöscht.
- **Testorte:** Node liest sie vor dem Start aus den erzeugten Map001–025, Notizen und MapInfos (nie feste Map-IDs bei Innenräumen, sondern über den Namen, zum Beispiel „Lindenfeld: Gasthaus „Zur Linde““):
  - Ortsmitte und ein gerader Weg aus jedem Ort hinaus,
  - eine Wiese-Wald-Grenze,
  - eine zerfaserte Grenze (Zeile mit häufigem Regionswechsel),
  - ein Straßenstück über eine Biomgrenze (Straßenfelder erkennt man an den A2-Wegarten auf Ebene 1 oder über einen einmaligen In-Speicher-Lauf von `buildWorld`, etwa 18 s),
  - ein Fluss- und ein Ufer-Feld,
  - ein Lagerfeuer,
  - ein Hund,
  - die Schiffsposition aus Befehl 202 der Hafenmeisterin.

**Szenarien und Prüfungen** (je „OK“/„FEHLER“, Fehlercode am Ende):

| # | Ablauf | Erwartung |
|---|---|---|
| S1 | Neues Spiel in Lindenfeld | Zone `ort:Lindenfeld`, `_currentBgm` {Town2, 92}, `_currentBgs` {Night, 35}, masterVolume 0 |
| S2 | Aus Lindenfeld hinaus in die Wiese | Genau 1 Zonenwechsel, frühestens nach 5 Schritten hinter der Mehrheitsgrenze. Danach {Field2, 87} und BGS {Night, 50} **ohne neuen BGS-Puffer** (gleicher Name, nur Rampe). Ausläufer nach ≤ 2 s weg (`zustand().rest.bgm === false`) |
| S3 | Teilkartengrenze 10× hin und her, einmal im Wald, einmal in Lindenfeld (017/018) | 0 neue bgm/bgs-Puffer, Zone gleich, Schleifen-Schlüssel gleich, kein `playBgm` mit `gleich: false` |
| S4 | 120 Schritte entlang der zerfaserten Grenze | ≤ 2 Zonenwechsel, keine zwei innerhalb der Mindestdauer (× zeitFaktor) |
| S5 | Straße über die Biomgrenze | Wechsel findet statt (Straßen sind nicht mehr neutral) |
| S6 | Transfer ins Gasthaus „Zur Linde“, zur Feuerstelle gehen, zurück zur Tür, hinaus | Innen: BGM-Name unverändert und kein neuer bgm-Puffer, Volume 55, BGS {People2, 55}, `raum` = gasthaus. Slot `kamin` mit g > 0 an der Feuerstelle, Pan ≈ 0 direkt davor und < 0, wenn das Feuer links liegt, g = 0 an der Tür. Draußen: {Town2, 92} ohne neuen Puffer, BGS {Night, 35}, kein Ausläufer, keine Innen-Slots mehr |
| S7 | Bienenhöhle betreten und verlassen | Innen {Dungeon1, 75} **unverändert**, `_currentBgs` leer, keine Slots. Draußen Gebietsmusik, kein Rest-BGS |
| S8 | Kampf: `BattleManager.setup(1, true, true); SceneManager.push(Scene_Battle)`, im Kampf `BattleManager.abort()`. Danach Sieg per Tasten-Folge | Im Kampf keine Slots, kein Ausläufer. Nach Kampf: gleicher BGM-Name wie vorher, `pos > 0` (fortgesetzt, nicht neu), Zone gleich, Slots in ≤ 1 s wieder da. Beim Sieg: ME Victory1, danach dieselbe BGM |
| S9 | Menü öffnen und schließen | Identische Pufferobjekte (`_bgmBuffer`/`_bgsBuffer` per Referenz), keine neuen Puffer, Slots unverändert |
| S10 | Nach Zonenwechsel speichern (`DataManager.saveGame(1)`), woanders hin, dann laden über `SceneManager.goto(Scene_Load)` → `DataManager.loadGame(1) && SceneManager._scene.onLoadSuccess()` | BGM = gespeicherter Name (genau 1 neuer bgm-Puffer, von `onAfterLoad`), `_weltKlang.zone` wiederhergestellt, erzwungene Auswertung ohne zweiten Neustart |
| S10b | Alter Spielstand: vor dem Speichern `delete $gameSystem._weltKlang` und Field1 spielen, einmal draußen, einmal im Gasthaus | Laden ohne Fehler, danach Zonen- bzw. Karten-Musik |
| S11 | Schiff: Spieler neben dem Schiff am Steg, `getOnVehicle()`, über eine Teilkartengrenze fahren (`gehe` auf Meerfeldern), an einer Küste `getOffVehicle()` | Nach dem Anlegen {Ship2, 81} und BGS {Wave2, 70}. Während der Fahrt 0 neue bgm-Puffer, `kueste`-Schleife unterdrückt. Nach dem Landen Gebietsmusik des Landefeldes. **Kein** `playBgm` mit dem Namen von vor dem Anlegen und `pos` 0 |
| S12 | Lagerfeuer in Abstand 1, 4 und 8; Fluss in Abstand 1 und 10; Ufer bei Möwenkap | g(1) > g(4) > g(8) = 0. Pan > 0, wenn das Feuer rechts liegt. `fluss` g > 0,5 bei 1, Slot nach ≤ 3 s weg bei 10. `kueste` g > 0 am Ufer |
| S13 | Je 20 s (zeitFaktor 0,1) neben einem Hund (2 Felder) und weit weg (12 Felder); neben der Schmiede; im Laden | Nah: ≥ 1 `playSe` Dog mit 0 < vol ≤ 45. Weit: 0. Schmiede: Hammer in Folgen von 2–3. Laden: Coin. Abstand zwischen zwei Einzelklängen ≥ 3 s × zeitFaktor |
| S14 | Ereignis-Musik: `AudioManager.playBgm({name:'Theme1',volume:80,pitch:100,pan:0})`, dann 3 Schritte im selben Gebiet | Theme1 bleibt. Erst nach Gebietswechsel oder Transfer übernimmt das Plugin |
| S15 | `WeltKlang aus` per Plugin-Befehl, Gebietsgrenze überqueren, `WeltKlang an` | Bei „aus“ kein Wechsel und keine Slots. Nach „an“ erzwungener Wechsel |
| S16 | BGS-Regler 0 | Keine neuen Slots, BGM unverändert |
| S17 | Alle angefragten Dateien (`__K.puffer[].url`) | Jede existiert in `Projekt/audio` (.ogg) **und** steht in `assets.collect().audio` (fängt Namen ab, die nur im Plugin stehen) |
| S18 | Leistung: `WeltKlang.update` mit `performance.now()` umwickeln, 2000 Bilder Wildnislauf, auch mit `Emulation.setCPUThrottlingRate` 4 | Mittel ≤ 0,3 ms, Spitze ≤ 2 ms. Im Wechselbild kein Zonenwechsel (Protokoll gegen `WeltNahtlos.stats.swaps`) |

Am Ende `__K` und `WeltKlang.protokoll` als JSON nach `Builds/klang-test/ergebnis.json` schreiben.

### 6.3 Builds (stumm)

- `node build_single.js …` und `node build_windows.js …` ohne „FEHLEN“ (sonst Fehlercode).
- Handy-HTML mit `smoke.cjs <file-URL> <outDir> klang_smoke.cjs` (läuft schon mit `--mute-audio` und autoplay-policy):
  - `WeltKlang.zustand().zone === 'ort:Lindenfeld'`,
  - `AudioManager._bgmBuffer.isReady()` innerhalb von 10 s,
  - kein Puffer mit `_hasError`,
  - **Loop-Punkte erhalten:** nach Transfer nach Kreuzweg `AudioManager._bgmBuffer._loopStart ≈ 8,33` s (Town4 hat ein Intro). Bei Option A und B muss das stimmen.
- Windows-Build nur statisch prüfen: jede Datei aus `assets.collect()` liegt unter `www/audio` als `.ogg`. Kein Start von Game.exe.

### 6.4 Bestehende Prüfungen

`check.mjs`, `reach_game.cjs --welt` (0 Probleme), `compare_game.cjs`, `smoke.cjs` müssen unverändert bestehen. `extract.cjs` (interaktive Karte) zeigt für Weltkarten keine Musik mehr an. Optional dort die Zone je Region aus WeltKlang.json anzeigen.

---

## 7. Doku und Rechtliches

- **README.md:125** ersetzen durch: „Grafik, Musik und Klänge stammen aus dem RPG Maker MV (Standard-RTP und mitgelieferte Grundressourcen „BaseResource“), unverändert. Mit RPG Maker MV erstellt. ©2015 KADOKAWA CORPORATION./YOJI OJIMA. Es ist nicht erlaubt, Programm oder Materialien aus dem Spiel herauszulösen, zu verändern, weiterzugeben oder in eigenen Spielen zu verwenden.“ Grundlage ist die lokale MV-EULA, Anhang Art. 3 (Help/page/02.html). Werkzeuge ergänzen: `klang.mjs`, `klang_kopieren.mjs`, `klang_check.mjs`, `klang_test.cjs`.
- **LIES-MICH.txt** (`build_windows.js`) und die Release-Notizen bekommen denselben Vermerk. Für die HTML genügt das Logo „Made with MV“ (CustomLogo) plus der Vermerk in den Release-Notizen bzw. auf der Downloadseite.
- **STAND.md:** Abschnitt Audio neu: Zonen und Regionen 20–27, Plugin, Datei WeltKlang.json, Innenraum-Faktoren. Die Zeilen 116 und „Gebietsmusik fehlt noch“ entfernen.
- **CHANGELOG.md „In Arbeit (v0.2)“:** „Musik je Gebiet und Ort (17 Titel, RTP und BaseResource, unverändert), leisere Musik und Raumklang in Häusern (Gasthaus-Stimmen, Kamin, Esse, Uhr), Tier- und Umgebungsgeräusche mit Richtung und Entfernung, weiches Überblenden ohne Flackern. Dungeon-Musik unverändert.“

---

## 8. Reihenfolge und Abnahme

1. `klang.mjs`, dann die Änderungen in `lib.mjs`, `worldgen.mjs`, `gen_world.mjs`, `towns.mjs`, `town_cozy.mjs`, `town_plans3.mjs`, `pois.mjs`, `interiors.mjs`, `content.mjs` und `db.mjs`. Danach `node gen_world.mjs`, `node db.mjs`.
2. `node klang_kopieren.mjs` (46 Dateien, SHA-256).
3. `WeltKlang.js` und Eintrag in `plugins.js`.
4. `klang_check.mjs`, dazu `check.mjs` und `reach_game.cjs --welt`.
5. `assets.js`, `build_single.js` (ohne ffmpeg für Klänge), `build_windows.js`.
6. `renderer.cjs` (args), `klang_test.cjs`, `klang_smoke.cjs`.
7. Doku.

Keine git-Commits (macht die Hauptsession).

**Abnahme:**
- Alle Prüfungen grün.
- Jede neu kopierte Datei hash-gleich mit der Quelle.
- Keine Audiodatei erzeugt oder umkodiert, auch nicht im Build.
- Dungeon-BGM unverändert.
- Im stummen Test keine unerwarteten Neustarts (S3, S6, S9, S10, S11).
- Builds ohne FEHLEN.
- Größenbericht nach 5.5.

---

## 9. Offene Entscheidungen für den Nutzer

1. **Handy-HTML:** Option B (offizielle `dlc/BaseResource_Compressed`, unveränderte Dateien, HTML ≈ 53 MiB) freigeben? Ohne Freigabe Option A (Originale, ≈ 125 MiB). Die bisherige ffmpeg-Neukodierung entfällt in beiden Fällen, weil sie gegen die Regel verstößt. Optional auch für den Windows-Build (≈ 135 statt ≈ 229 MiB Zip).
2. **BaseResource bestätigen:** Der Nutzer schrieb „aus dem RTP“. Gilt BaseResource (mitgelieferte Grundressourcen) als erlaubt? Sonst greift 2.7, aber ohne Stimmen, Kamin, Uhr und Huhn.
3. **Hörprobe** (5–10 Minuten, nicht von uns, da Tests stumm). Ordner `E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio`:
   - BGM: 03_Fantasy_Forest, 03_Ruin_Rummage, 03_Ice_Labyrinth, 03_The_Calm, 03_Adventurers, 03_Creeping_Darkness, Town4–8, 03_Snow_Town
   - BGS: People1/2, Fire1/3, Wind1–4, Wave2, Clock
   - SE: Chicken
   - Aus `Projekt/audio`: Field2, Town1, Town2, Ship2, Night, SE Wolf, Bell3
   - Alternativen bei Nichtgefallen: Wüste 03_Passage_of_Eternal_Times, Möwenkap Town3, Nord Theme5, Sumpf Scene3, Felsenhall Castle2. Austausch nur in `klang.mjs`, dann `klang_kopieren.mjs` und `gen_world.mjs`.
4. **Geschmack:** Wolfsheulen im Norden, Krähen im Schattenland und Hafenglocke behalten? Jeweils eine Zeile in `klang.mjs`.

Bekannte Restpunkte, nur gemessen und nicht angehört:
- 03_Ice_Labyrinth hat 0,2 s Pause vor dem Loop-Ende (Wind2 deckt sie zu).
- 03_Fantasy_Forest beginnt an der Naht hörbar neu.
- Town1 und Town2 haben leichte Stufen an der Naht.
- Kurzer Loop 03_Snow_Town (36 s).
- Wie Safari/iOS die m4a-Loops dekodiert, ist ungeprüft.


## Zu kopierende Ressourcen

- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_Fantasy_Forest.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_Fantasy_Forest.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_Ruin_Rummage.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_Ruin_Rummage.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_Ice_Labyrinth.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_Ice_Labyrinth.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_The_Calm.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_The_Calm.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_Adventurers.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_Adventurers.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_Creeping_Darkness.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_Creeping_Darkness.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/Town4.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/Town4.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/Town5.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/Town5.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/Town6.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/Town6.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/Town7.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/Town7.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/Town8.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/Town8.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_Snow_Town.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_Snow_Town.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgs/Wind1.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgs/Wind1.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgs/Wind2.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgs/Wind2.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgs/Wind3.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgs/Wind3.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgs/Wind4.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgs/Wind4.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgs/Wave2.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgs/Wave2.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgs/Fire1.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgs/Fire1.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgs/Fire3.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgs/Fire3.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgs/People1.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgs/People1.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgs/People2.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgs/People2.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgs/Clock.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgs/Clock.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/se/Chicken.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/se/Chicken.m4a
