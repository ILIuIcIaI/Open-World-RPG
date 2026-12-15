# Ausarbeitung innen 2

_Aus dem Planungsablauf vom 24./25.11.2026 (Workflow wf_cacac79f-234, nur gelesen, nichts geändert). Dient als Grundlage für die Umsetzung von Update v0.2._

# Spezifikation Innenräume v0.2 (Punkt 4 und Empore aus Punkt 3)
Blickwinkel: Ordnung zuerst. Räume werden dicht, bleiben aber sicher begehbar. Figuren, Truhen und Theken bleiben erreichbar. Der Generator hält jede Regel durch seine Bauweise ein. Die Empore ist technisch sauber: erhöhter Boden, Wandkante, Treppe, Geländer und Begehbarkeit stimmen.
Grundlage: Projektstand vom 24.11.2026 und die Analyse-Fakten aus dem Auftrag. Alle Prototypen liegen nur im Scratchpad, das Projekt blieb unverändert.

---------------------------------------------------------------------------------------------------
## 0. Kurzfassung

Für den Spieler:
- Alle 79 Innenräume (Map031–109) werden neu erzeugt.
- Sichtbare Verbesserungen ohne Möbeländerung:
  - Decken und Wände haben Kantenlinien.
  - Teppiche haben Ränder.
  - Theken haben eine Vorderkante.
- Jede Raumart hat mehrere Grundrisse, jedes Volk eigene Möbel und Materialien.
  - Zelte bekommen Zeltwände.
  - Schmieden bekommen Esse, Amboss und Löschtrog.
  - Läden bekommen Waffenständer und Auslagen.
- Die Raummitte bekommt Möbelgruppen: Tafeln mit Stühlen, Sessel mit Beistelltisch, Arbeitsbänke.
- Gäste sitzen an Tischen. In jedem Raum lassen sich 1–3 Möbel untersuchen.
- Gasthäuser:
  - 5 bekommen eine Empore: zweite Ebene über eine Treppe, oben eine Brüstung, von der man in die Gaststube hinunterschaut.
  - 2 bekommen ein Podest (Bühne bzw. Diwan).
  - 1 bleibt eine kompakte Schänke.

Technische Leitplanken:
1. Keine neuen Karten, keine Verschiebung der Karten-IDs 31–109, keine Änderung an tileset_fix.mjs und keine Flag-Änderung im Tileset 3.
2. Hausnamen, Reihenfolge, Angebote (ORDER) und die IDs aller bestehenden Ereignisse bleiben gleich. Neue Ereignisse werden hinten angehängt.
3. Jedes Möbelstück wird über tryPut gesetzt. Danach läuft eine Breitensuche mit echter Spiel-Begehbarkeit; bricht sie eine Regel, wird zurückgerollt. Tote Flächen und abgeschnittene Figuren können so nicht entstehen.
4. Prüfungen gibt es zweifach: statisch in Node und im echten Spiel, stumm im Headless-Chrome.
5. Kein BGM, kein BGS und keine Regionen (Ebene 5) durch diese Arbeit. Die Klang-Gruppe erkennt den Raum über `room.type` / `room.variant` und das Notizfeld `<Raum:…>`, nicht über Karten-IDs.
6. Zusätzliche Grafiken werden nicht gebraucht, alles steckt im vorhandenen Tileset „Inside“ (assetsToCopy bleibt leer).

---------------------------------------------------------------------------------------------------
## 1. Entscheidungen mit Belegen (Prototypen im Scratchpad)

Scratchpad-Ordner: C:\Users\ADMINI~1\AppData\Local\Temp\claude\bdc49154eb610767\52417e61-7ef4-4fa3-85ae-87c306524aa0\scratchpad\innen_ordnung\
Er kann bei einer Aufräumaktion verschwinden. Diese Spezifikation enthält deshalb alles Nötige selbst.

**E1 Autotile-Formen für Innenräume berechnen (`shapeRoom`).**
- Prüfung: In Tileset 3 haben alle A2-Arten 16–47 und alle A4-Arten 80–127 in allen 48 Formen dieselben Flags (A2-Tische 0x8f, Böden und Teppiche 0x00, A4 0x0f).
- Die Formen ändern also nur das Bild, nie die Begehbarkeit.
- Im Spielcode gerendert (render_page.js), vorher/nachher für Map031, 033 und 037: Thekenkante, Teppichrand sowie Decken- und Wandlinien erscheinen (out_before_*.png / out_after_*.png).

**E2 Empore auf derselben Karte nach dem offiziellen RTP-Muster.**
Das RTP-Beispielprojekt (dlc/parallax_Resource_Pack/sample_project, Map007–011, Tileset Innen) baut erhöhte Böden so:
- Boden: frei begehbare A2-Art (dort Art 43) auf Ebene 0.
- Kante: A5 58 (eine Reihe, gesperrt).
- Treppe: A5 84/85/86, 3 breit. Sie läuft über die Kantenreihe und eine Reihe tiefer.
- Geländer auf Ebene 3:
  - C229 entlang der Kante.
  - Pfosten C234/C242/C250 (links) und C235/C243/C251 (rechts) auf den äußeren Treppenspalten. Begehbar ist nur die Treppenmitte.

Übernommen mit zwei Reihen Front (A4-Frontart) für „ein Stockwerk“. Prototyp 21×17 im echten Spiel (stumm) geprüft:
- Breitensuche mit $gameMap.isPassable: 146 Felder, davon 43 auf der Empore, nur über die Treppenmitte erreichbar.
- Gehtest mit moveStraight:
  - Von (17,11) sechsmal hoch: Die Figur landet auf (17,5) oben.
  - Über die Brüstung nach unten: Sie bleibt stehen.
  - Seitlich in die Treppe: gesperrt.
  - Auf der Treppe seitlich: gesperrt.
- Über die Theke ansprechen: Das Ereignis der Wirtin startet.
- Offene Kanten 0, tote Felder 0.
- Bilder: inn_c.png (Karte), bilder_c\Map031.png (Blick beim Eintreten), game_inn_oben.png (Figur oben an der Treppe).

Verworfene Alternativen:
- (a) Emporenboden aus A4-Oberseiten mit RTP-Flags: braucht eine Flag-Änderung in tileset_fix.mjs. Fehlt irgendwo der Formschritt, wird der Deckenrand begehbar, und reach_game merkt das nicht. Nicht nötig, weil das offizielle Muster ohne auskommt.
- (b) Obergeschoss als eigene Karte: kein echter Blick hinunter (nur ein Standbild), neue IDs ab 110, mehr Übergänge und Tests. Für v0.2 verworfen, später möglich (IDs 110–299, nie mitten in 31–109).

**E3 Begehbarkeit durch Bauweise.**
- `tryPut` setzt atomar und prüft danach per Breitensuche (Regeln R1–R5). Bei einem Verstoß wird zurückgerollt.
- Der Prüfentwurf fand im ersten Prototyp zwei echte Fehler:
  - Die Wirtin stand mitten im 1 Feld breiten Gang hinter der Theke und schnitt 2 Felder ab.
  - Eine Kiste neben dem Treppenfuß schloss ein Feld ein.
- Beides ist jetzt als Regel R4/R2 festgeschrieben.

**E4 Spots zuerst reservieren.** Figur, Truhe, Wirt, Thekenplatz, Gäste, Treppenabsätze und Türgang werden vor den Möbeln belegt. Beim Prüfen zählt jeder Spot als Hindernis (Figur), sein Ansprechfeld muss erreichbar sein.

**E5 Lückenfüller.**
- Wohnhaus-Prototypen 13×10 (5 Stück, 4 Volksstile):
  - Objektfreie Mitte 57–68 %, vorher 86 %.
  - Größtes leeres Quadrat 2×2, vorher 3×3.
  - 0 tote Felder, Figur erreichbar.
- Bilder: homes2.png. Weitere Belege:
  - more.png: Ältestenhaus mit Trennwand, Schmiede.
  - var_teil.png: Teil-Empore aus Stein.
  - var_podest.png: Podest.
  - styles.png: neue Wandstile.

**E6 Zufall nach Ort und Hausname** (FNV-1a über `town + '|' + name`), nicht nach Karten-ID. Räume bleiben gleich, auch wenn sich die Reihenfolge ändert.

**E7 Neue Ereignisse hinten anhängen**, also Untersuchen-Objekte und die Truhe auf der Empore. So bleiben Selbstschalter alter Spielstände gültig.

**E8 Alte Spielstände.**
- gen_world setzt `System.json.versionId` auf einen Hash über alle Karten. MV lädt dann beim Laden die Karten neu (Scene_Load.reloadMapIfUpdated).
- Das kleine Plugin InnenSicher.js setzt eine Figur, die in einer Wand oder auf einer Figur steht, an den Eingang.
- Im Spiel getestet: Laden auf (9,6) (Brüstungsreihe) führt nach (10,15). Ein freies Feld bleibt unverändert.

**E9 Prüfung im echten Spiel.** Entwurf t_innen_proto.cjs auf dem heutigen Projekt:
- 79/79 Räume ok in 35 s.
- Alle 24 Wirte und Händler starten über die Theke.

---------------------------------------------------------------------------------------------------
## 2. Dateien und Funktionen

| Datei | Art | Inhalt |
|---|---|---|
| Werkzeuge/world/interior_kit.mjs | neu | Plan-Klasse: Raster, Reservierung, Begehbarkeit, tryPut, Bausteine, Empore, Lückenfüller, Formen, Abschlussprüfung |
| Werkzeuge/world/interior_parts.mjs | neu | Kachel-Katalog, Gruppen, Volksprofile, Untersuchen-Texte |
| Werkzeuge/world/interiors.mjs | neu geschrieben | `buildInterior({...})`, Stile, Größen, Raumrezepte je Typ und Ort |
| Werkzeuge/world/check_innen.mjs | neu | statische Prüfung (Funktion + Kommandozeile) |
| Werkzeuge/world/t_innen.cjs | neu | stummer Test aller Innenräume im echten Spiel |
| Werkzeuge/world/towns.mjs | ändern | Aufruf buildInterior, Notizfeld, Spots mit Blickrichtung, finishRooms |
| Werkzeuge/world/house_content.mjs | ändern | Truhe und Figur nur auf Spots, Blickrichtung |
| Werkzeuge/world/town_plans3.mjs | ändern | Hof-Sonnenfeld-Truhe auf Spot, Geschenkfiguren mit Blickrichtung |
| Werkzeuge/world/gen_world.mjs | ändern | Innenraum-Prüfung nach apply, versionId |
| Werkzeuge/world/reach_game.cjs | ändern | Theke nur mit Flag, tote Felder, A4-begehbar, Figur auf Sperre, Emporenkanten |
| Werkzeuge/world/check.mjs | ändern | Ankunft auf Figur/Truhe melden |
| Werkzeuge/world/t_house.cjs | ändern | Ankunft aus dem „Ausgang“-Ereignis statt fest (6,8) |
| Werkzeuge/world/walkthrough.cjs | ändern | visit() überspringt „Untersuchen: …“ |
| Werkzeuge/karte/compare_game.cjs | ändern | Gasthaus-Stellen anpassen, Emporen-Stelle ergänzen |
| Projekt/js/plugins/InnenSicher.js | neu (empfohlen) | Rettung alter Spielstände |
| Projekt/js/plugins.js | ändern (empfohlen) | Eintrag InnenSicher, nur anhängen (Klang-Gruppe trägt WeltKlang ein, beim Zusammenführen nichts umsortieren) |
| STAND.md, README.md, CHANGELOG.md | ändern | Zahlen korrigieren (79 Innenräume Map031–109, Dungeons Map300–307), neue Werkzeuge, Empore |

Von gen_world erzeugt, nicht von Hand bearbeiten: Projekt/data/Map031–109.json, MapInfos.json, System.json. Kein Eingriff in tileset_fix.mjs, lib.mjs (emptyMap), dungeons.mjs, content.mjs, town_cozy.mjs, WeltNahtlos.js.

### 2.1 interior_kit.mjs (neu)

```js
import fs from 'fs'; import path from 'path';
import { tiles } from './mcp.mjs'; import { PROJ, rng } from './lib.mjs';
import { RAIL, STAIRS, GROUPS } from './interior_parts.mjs';
export const AT = k => tiles.autotileId(k), B = i => i, C = i => 256 + i, A5 = i => 1536 + i;
const DX = { 2: 0, 4: -1, 6: 1, 8: 0 }, DY = { 2: 1, 4: 0, 6: 0, 8: -1 };
let FL = null;   // Flags erst beim ersten Gebrauch lesen (gen_world ruft vorher fixTilesets auf)
export const flags = () => FL || (FL = JSON.parse(fs.readFileSync(path.join(PROJ, 'data/Tilesets.json'), 'utf8'))[3].flags);
export function hashSeed(s) { let h = 2166136261; for (const ch of s) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
// Formen wie der Editor: je Ebene 0..3, verbunden = gleiche Art, außerhalb der Karte = verbunden
export function shapeRoom(data, W, H) {
  for (let z = 0; z < 4; z++) {
    const o = z * W * H, kind = new Int32Array(W * H).fill(-1);
    for (let i = 0; i < W * H; i++) if (data[o + i] >= 2048) kind[i] = tiles.autotileKind(data[o + i]);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, k = kind[i]; if (k < 0) continue;
      const same = (dx, dy) => { const nx = x + dx, ny = y + dy; return nx < 0 || ny < 0 || nx >= W || ny >= H || kind[ny * W + nx] === k; };
      data[o + i] = tiles.autotileId(k, tiles.computeShape(tiles.tableType(k), same));
    }
  }
  return data;
}
```

Klasse `Plan`:
- **Felder:** `W, H, st, r = rng(seed), data (W*H*6), doorX = floor(W/2), entry = {x: doorX, y: H-2}, exit = {x: doorX, y: H-1}`.
- **Mengen:**
  - `used`: belegte Bodenzellen.
  - `reserved`: Map Feld → Grund.
  - `blockers`: Spot-Felder, zählen beim Prüfen als Figur.
  - `mustReach`: Ansprechfelder, Zugänge, Treppenabsätze, Türgang.
  - `struct`: Treppe, Front, Brüstung, Trennwand; nicht möblierbar.
  - `wall`: Spaltenbuch, je Frontzelle (x,y) höchstens 1 Belegung.
- **Weitere Felder:**
  - `spots`: Name → `{x, y, dir, talk:{x,y}}`.
  - `looks`: Untersuchen-Kandidaten `{x, y, key, talk}`.
  - `zones`: `{ ground:{x0,x1,y0,y1}, galleries:[...] }`.
  - `note`: z. B. '<Raum:inn/E1>'.
  - `log`: Liste der gesetzten Teile.
- **Methoden:**
  - `shell()`:
    - Rand (x=0, x=W-1, y=0, y=H-1) ist `AT(st.top)`.
    - Nordwand y=1–2 ist `AT(st.face)`.
    - Sonst Boden `st.floor` (fertige Kachel-ID, A2 oder A5).
    - Türlücke (doorX, H-1) ist Boden.
    - Danach `reserve(entry)`, `reserve(doorX, H-3)` und beide in `mustReach`.
  - `pass(x,y,d)`: wie Game_Map.checkPassage, siehe unten.
  - `canMove(x,y,d)`: pass in beide Richtungen und Ziel nicht in `blockers`.
  - `bfs()`: Breitensuche ab entry.
  - `ok()`: R2 und R3, siehe unten.
  - `free(x,y)`: Bodenzelle, nicht used/reserved/blockers/struct.
  - `spot(name, {x,y,dir,talk})`:
    - Prüft `free(x,y)`, `pass` in ≥1 Richtung und `free(talk)`.
    - Setzt `blockers.add(x,y)`, `reserve(talk)` und `mustReach.add(talk)`.
    - Ruft `ok()` auf, sonst Rückgabe false.
  - `tryPut(cells, access=[], tag, look=null)`: siehe unten.
  - `north(x, cols, tag, {row = 2, look})`: Wandmöbel. Oberteil (Ebene 2) auf Frontreihe `row`, Unterteil auf row+1. `cols = [[top, bottom], …]` nebeneinander. Zugang: Feld (x+mitte, row+2) muss erreichbar bleiben, wenn `look` gesetzt ist.
  - `low(x, y, id, tag, {access, look})`: einteiliges Bodenmöbel.
  - `counter(x0, x1, y, kind)`: A2-Tischart auf Ebene 1, markiert used.
  - `rug(x0, y0, w, h, kind)`: Ebene 0, ersetzt den Boden. Nie auf Front, Treppe oder Struct. Liegt unter Möbeln, deshalb vor oder nach den Möbeln setzbar.
  - `window(x, art)`: nur Nordwand y=1+2, Spalte frei im Spaltenbuch.
  - `wallDeco(x, y, id)`: nur auf A4-Frontzellen, frei im Spaltenbuch.
  - `partition(px, yEnd)`: Trennwand. (px, 1..yEnd-2) ist `AT(st.top)`, (px, yEnd-1..yEnd) ist `AT(st.face)`; alle Zellen struct.
  - `gallery(o)`: Abschnitt 4.
  - `group(name, x, y, opts)`: Gruppe aus `GROUPS` über tryPut, optional Teppich, optional Sitzplatz-Spot.
  - `fill(area, maxSq, kinds)`: Lückenfüller, Abschnitt 6.1.
  - `addLook(x, y, key, talk)`.
  - `finish()`: siehe unten.

```js
pass(x, y, d) {                      // wie Game_Map.checkPassage: Ebene 3→0, Stern überspringen, erste andere Kachel entscheidet
  const F = flags(), bit = (1 << (d / 2 - 1)) & 0x0f;
  for (let z = 3; z >= 0; z--) { const f = F[this.get(x, y, z)]; if (f & 0x10) continue; if ((f & bit) === 0) return true; if ((f & bit) === bit) return false; }
  return false;
}
ok() {
  const seen = this.bfs();
  for (const k of this.mustReach) if (!seen.has(k)) return false;                        // R3: Ansprechfelder, Türgang, Treppenabsätze
  for (let y = 0; y < this.H; y++) for (let x = 0; x < this.W; x++) {                    // R2: keine toten Flächen
    const k = x + ',' + y; if (seen.has(k) || this.blockers.has(k)) continue;
    if ([2, 4, 6, 8].some(d => this.pass(x, y, d))) return false;
  }
  return true;
}
tryPut(cells, access = [], tag = '', look = null) {   // cells: [x, y, z, id]
  for (const [x, y, z] of cells) {
    if (this.isFront(x, y)) { if (z < 2 || this.wall.has(x + ',' + y)) return false; }   // Oberteil/Wanddeko nur auf freie Frontzelle
    else if (!this.free(x, y) && !(z === 3 && cells.some(c => c[0] === x && c[1] === y && c[2] < 3))) return false;
  }
  for (const [x, y] of access) if (!this.free(x, y) && !this.reserved.has(x + ',' + y)) return false;
  const before = cells.map(([x, y, z]) => [x, y, z, this.get(x, y, z)]);
  for (const [x, y, z, id] of cells) { this.set(x, y, z, id); if (this.isFront(x, y)) this.wall.add(x + ',' + y); else this.used.add(x + ',' + y); }
  access.forEach(([x, y]) => this.mustReach.add(x + ',' + y));
  if (this.ok()) { this.log.push(tag); if (look) this.looks.push(look); return true; }
  for (const [x, y, z, id] of before) this.set(x, y, z, id);                               // zurückrollen
  cells.forEach(([x, y]) => { this.used.delete(x + ',' + y); this.wall.delete(x + ',' + y); });
  access.forEach(([x, y]) => this.mustReach.delete(x + ',' + y));
  return false;
}
```

Hinweise zum Code:
- Ein Zugangsfeld, das schon vorher in `mustReach` stand, darf beim Zurückrollen nicht gelöscht werden. Dafür einen Zähler pro Feld führen.
- `isFront(x, y)` ist wahr, wenn auf Ebene 0 eine A4-Frontart liegt, also `Math.floor((kind - 80) / 8) % 2 === 1`.

`finish()` macht der Reihe nach:
1. `shapeRoom(data, W, H)` aufrufen.
2. Die Abschlussprüfung `audit()` laufen lassen, gleiche Regeln wie check_innen.mjs. Probleme stehen in `room.problems` (FEHLER/WARNUNG).
3. Untersuchen-Auswahl, Abschnitt 7.
4. Ergebnis zurückgeben:

```
{ type, variant, width: W, height: H, data, entry, exit, spots, looks, note, zones, stats: { reach, dead, center, maxSq, wall }, problems }
```

### 2.2 interior_parts.mjs (neu)
Exportiert die Tabellen aus Abschnitt 5 als Konstanten:
- `RAIL`, `STAIRS`
- `WALL2` (Wandmöbel 2 hoch), `LOW` (einteilig), `WALLDECO`, `WINDOWS`
- `TABLES`, `SEATS`, `GROUPS`
- `PROFILES` (je Volk), `SHOP_PROFILES`, `SMITH_PROFILES`, `ELDER_VARIANTS`, `INN_VARIANTS`
- `PAIRS` (Mehrteiler für die Prüfung), `AVOID` (verbotene Kacheln)
- `LOOKS` (Texte)

### 2.3 interiors.mjs (neu geschrieben)
```js
export const ISTYLE = {           // floor = fertige Kachel-ID (A2 über AT, Zelt A5)
  gruen: { floor: AT(24), face: 109, top: 99,  rug: 27, counter: 23, galFloor: 16, galFace: 104, rail: 'holz',  stairs: 'holz' },
  meer:  { floor: AT(16), face: 120, top: 99,  rug: 34, counter: 23, galFloor: 43, galFace: 127, rail: 'holz',  stairs: 'blau' },
  wald:  { floor: AT(24), face: 105, top: 99,  rug: 19, counter: 23, galFloor: 19, galFace: 105, rail: 'holz',  stairs: 'holz' },
  moor:  { floor: AT(24), face: 106, top: 98,  rug: 26, counter: 31 },
  berg:  { floor: AT(25), face: 88,  top: 80,  rug: 35, counter: 31, galFloor: 41, galFace: 88,  rail: 'stein', stairs: 'stein' },
  sand:  { floor: AT(32), face: 91,  top: 82,  rug: 42, counter: 39, galFloor: 42, galFace: 91,  rail: 'stein', stairs: 'rot' },
  zelt:  { floor: A5(53), face: 126, top: 118, rug: 43, counter: 39 },
  nord:  { floor: AT(24), face: 105, top: 97,  rug: 43, counter: 23, galFloor: 16, galFace: 105, rail: 'holz',  stairs: 'holz' },
  kreuz: { floor: AT(16), face: 90,  top: 82,  rug: 42, counter: 23, galFloor: 24, galFace: 106, rail: 'holz',  stairs: 'rot' }
};
export function buildInterior({ type, style, name, town, w = 5 }) { ... }   // gibt das room-Objekt aus 2.1 zurück
```
- Zur Tabelle:
  - Die Stile wald und moor sind jetzt verschieden: wald Blockwand 105, moor Bretterwand 106 mit Decke 98.
  - nord ist ein Blockhaus (105/97).
  - Zelt-Stil gilt für jeden Namen mit „zelt“ (Basarzelt, Klingenzelt, Zelt der Sippenmutter).
  - Alle Stile sind in styles.png als Sichtprobe gerendert.
- Variante: aus Tabellen nach `town`/`name` (Abschnitt 6), sonst aus `hashSeed(town+'|'+name)`.
- Unbekannte Typen ('chapel', 'big' aus totem Code): Rezept 'home' mit Größe 15×11 und `WARNUNG`.
- Kopfkommentar korrigieren: keine Höhlenwohnung.

### 2.4 towns.mjs
- Z.96: `const room = buildInterior({ type, style: /zelt/i.test(name) ? 'zelt' : this.st.inside, name, town: this.t.name, w });`
- Z.97: `emptyMap({ width: room.width, height: room.height, data: room.data, tilesetId: 3, displayName: name, note: room.note })`.
  - Die Klang-Gruppe ergänzt hier vielleicht bgm/bgs. Das ist dieselbe Zeile, beim Zusammenführen beides behalten.
- Z.104: `interiorIndex.push({ id, name, town: this.t.name, type, variant: room.variant })`.
- Konstruktor: `this.rooms = []`, in house() `this.rooms.push(H)`.
- `room.problems` mit FEHLER ausgeben: `console.log('  FEHLER Innenraum', id, name, …)`.
- Z.196 `roomNpc`:
  - `const p = H.room.spots[spot];` Fehlt der Spot, `WARNUNG` und `H.room.spots.extra.shift()`, nie mehr `room.entry`.
  - Das Event wird mit `{ dir: p.dir ?? 2, ...opts }` gebaut.
- Neue Methode `finishRooms(ctx)`, wird in `apply()` direkt nach `script.build(P, E, ctx)` aufgerufen, vor connectRoads. Für jedes H in `this.rooms`:
  1. Truhe auf der Empore anhängen (nur Gasthaus-Varianten mit `chestUp`), falls der Spot `chestUp` frei ist. Inhalt je Stufe: Lindenfeld 2 Heiltränke, Kreuzweg/Möwenkap 100 Gold, Sylvenheim 2 Manatränke, Felsenhall/Moorwinkel Großer Heiltrank, Oase/Frostwacht 250 Gold.
  2. Untersuchen-Ereignisse anhängen, siehe unten.
  3. Event-Prüfung:
     - keine zwei Ereignisse auf einem Feld
     - jedes Ereignis mit Bild auf einem Spot-Feld
     - kein Ereignis auf entry oder (doorX, H-3)

Untersuchen-Ereignis (Schritt 2):

```js
E.ev(L.x, L.y, 'Untersuchen: ' + L.title, E.page({ priority: 1, trigger: 0, list: E.text(L.lines) }))
```

Bei `key` 'weltkarte' oder 'aushang' kommt der Text aus `dungeonHint(P)`. Das ist die Logik aus house_content (dungeonsByDist und DIRS) als exportierte Funktion.

### 2.5 house_content.mjs und town_plans3.mjs
- house_content.mjs Z.60: `const c = H.room.spots.chest;` (für Wohnhäuser immer vorhanden).
- house_content.mjs Z.87–88: `const p = H.room.spots.npc;`. Nach dem Bau aller Seiten `pages.forEach(pg => pg.image.direction = p.dir ?? 2)`.
- town_plans3.mjs Z.49–51 (Geschenkfigur): Spot statt `room.entry`, Blickrichtung wie oben.
- town_plans3.mjs Z.86 (Berta): bleibt auf `spots.npc`. Berta steht (dir 2) mit freiem Südfeld, weil t_start.cjs und t_story.cjs sie von (x, y+1) ansprechen.
- town_plans3.mjs Z.108: `const c = B_.farmE.room.spots.chest; P.roomEvent(B_.farmE, E.chest(c.x, c.y, …))`.
- Gäste im Gasthaus (shopNpcs Z.45): keine Änderung nötig. Die Spots guest1/guest2 tragen `dir`, roomNpc reicht ihn weiter.

### 2.6 gen_world.mjs
- Nach `for (const m of extra) if (m.apply) await m.apply(ctx, maps);`:

```js
const { auditMaps } = await import('./check_innen.mjs');
const au = auditMaps(maps);
console.log(au.summary);
if (au.errors) process.exitCode = 1;
```

  Die Karten werden trotzdem geschrieben, damit man sie ansehen kann.
- Beim Schreiben von System.json:

```js
sys.versionId = hash32(alle Karten-JSON-Texte) % 100000000
```

  Eine eigene FNV-1a-Funktion genügt. So laden alte Spielstände nach jeder Kartenänderung die Karte neu.
- `w.shapeAll(ctx.groupKey)` bleibt nur für die Welt. Innenräume formen sich selbst in `finish()`.

### 2.7 check_innen.mjs (neu)
- `export function auditMaps(maps)` (im Speicher) und Kommandozeile `node check_innen.mjs [--zeige]`: liest Projekt/data, nimmt Karten 26–299.
- Gleiche Prüfungen wie `Plan.audit()`, also die Regeln R1–R16 und G1–G7.
- Ausgabe je Raum: eine Zeile `ok`, `WARNUNG` oder `FEHLER` mit Kennzahlen, am Ende Summen. Exitcode 1 bei FEHLER.

### 2.8 reach_game.cjs und check.mjs
reach_game.cjs:
- In `makeMap` zusätzlich:

```js
isCounter = (x, y) => [0, 1, 2, 3].some(z => (F[m.data[(z * H + y) * W + x]] & 0x80) !== 0)
```

  Damit liefert `makeMap` auch `F` und `data` zurück.
- Z.93–94 ersetzen:

```js
if (!ok && p.trigger === 0 && p.priorityType === 1) ok = [2,4,6,8].some(d => reach(ev.x - 2*DX[d], ev.y - 2*DY[d]) && M.isCounter(ev.x - DX[d], ev.y - DY[d]));
```

- Neu je Innenraum (26–299):
  - **Figur auf Sperre:** `p.image.characterName && p.priorityType === 1 &&` alle 4 Richtungen gesperrt.
  - **Figur oder Truhe auf einem Eingangsfeld.**
  - **tote Felder:** begehbar in ≥1 Richtung, nicht erreicht, kein Blocker. Nur Innenräume, Dungeons dürfen abgetrennte Taschen haben.
  - **A4 begehbar:** begehbare Zelle mit A4 auf Ebene 0. Die im Kopf Z.3 versprochene Kennzahl gilt für alle Karten und muss in Innenräumen 0 sein.
  - **Emporenkanten statisch:** über `<Empore:…>` und `<Treppe:…>` aus `m.note`, Regel G2.
- Ausgabe: `ok … (n Felder, tot 0, A4 0, Kanten 0)`.

check.mjs:
- Bei jedem Übergang (Z.26–34) zusätzlich melden, wenn auf dem Zielfeld ein Ereignis mit Priorität 1 liegt (Figur/Truhe): `Ankunft auf Figur (…)`.

### 2.9 t_innen.cjs (neu, stumm im Headless-Chrome)
- Grundlage `Werkzeuge/karte/renderer.cjs`: `start({ port: 8464, cdp: 9345 })`, dann `Page.navigate` auf `http://127.0.0.1:${r.port}/index.html` wie compare_game.cjs.
- Nach dem Titel:

```js
AudioManager.masterVolume = 0; Game_Event.prototype.updateSelfMovement = function(){}; DataManager.setupNewGame(); $gameSwitches.setValue(16, true); SceneManager.goto(Scene_Map)
```

- Je Innenraum 26–299 (Option `--nur 31,64`):
  1. Ankunft = Feld über „Ausgang“. `$gameMessage.clear(); $gameMap._interpreter.clear(); $gamePlayer.reserveTransfer(id, x, y, 8, 2)` und warten, bis die Karte steht.
  2. Breitensuche im Spiel mit `$gameMap.isPassable(x,y,d) && $gameMap.isPassable(nx,ny,10-d)`. Ereignisse mit `isNormalPriority()` sperren (wie wt_auto.localRoute).
  3. Kennzahlen: erreichbar, tot (begehbar, nicht erreicht, kein Ereignis), A4 begehbar (`Tilemap.isTileA4($gameMap.tileId(x,y,0))` und begehbar).
  4. Jedes Ereignis mit Inhalt außer „Ausgang“ muss erreichbar sein:
     - „nachbar“: ein Nachbarfeld wurde erreicht, oder
     - „theke“: 2 Felder gerade entfernt erreichbar, `$gameMap.isCounter(Mitte)` und `isNormalPriority()`.
     - Figur auf Sperre und Figur auf dem Ankunftsfeld gelten als Fehler.
  5. Thekentest für jede Figur mit Befehl 302 (Laden) oder 314+125 (Gasthaus):

```js
$gameMap.isCounter(k.x, k.y+1) || Fehler;
$gamePlayer.locate(k.x, k.y+2); $gamePlayer.setDirection(8); $gamePlayer.checkEventTriggerThere([0,1,2]);
var s = $gameMap.setupStartingEvent(), id = $gameMap._interpreter.eventId(); $gameMap._interpreter.clear(); $gameMessage.clear();
s && id === k.id || Fehler
```

     Zusätzlich muss der Wirt ein erreichbares Nachbarfeld haben („zu Fuß“, sonst bricht der Walkthrough ab).
  6. Empore/Podest, falls das Notizfeld `<Empore:x0,x1,y0,edge>` enthält:
     - Kantentest G2: Für jede erreichte Emporenzelle und jede Richtung führt ein möglicher Schritt nur in die Empore oder auf eine Treppenzelle (sx..sx+2, edge..foot).
     - Gehtest G6: `$gamePlayer.locate(sx+1, foot+1)`, dann `(foot+1)-(edge-1)` mal `moveStraight(8)`, dabei jeweils warten, bis `!isMoving()`. Erwartet: Position (sx+1, edge-1).
       Danach Versuch `moveStraight(2)` von einer Emporenzelle ohne Treppe: Die Position muss gleich bleiben.
  7. `--bilder <ordner>`: Bildschirmfoto 816×624 je Raum, Figur auf dem Ankunftsfeld. Bei Emporen ein zweites Foto oben an der Treppe.
- Ausgabe je Raum eine Zeile, Summe, Exitcode 1 bei Fehlern.
- Laufzeit des Entwurfs: 35 s für 79 Räume.
- Regeln: nur `--mute-audio` (macht renderer.cjs) plus `masterVolume = 0`. Kein Game.exe, kein sichtbares Fenster, kein Desktop-Foto.

### 2.10 Weitere Skripte
- **t_house.cjs Z.12:**
  - Die Karte per fs lesen.

```js
const ex = m.events.find(e => e && e.name === 'Ausgang'); reserveTransfer(id, ex.x, ex.y - 1, 8, 2)
```

  - Die Liste „talked“ zeigt Untersuchen-Ereignisse mit an, das ist gewollt.
- **walkthrough.cjs visit() (Z.163–172):** `if (e.n === 'Ausgang' || e.n.startsWith('Untersuchen')) continue;`.
  - inn(), shop() und HEALERS bleiben, weil der Wirt zu Fuß erreichbar ist (Regel R4).
  - HEALERS sucht Befehl 314 in Seite 1. Untersuchen-Ereignisse enthalten nie 314.
- **compare_game.cjs Z.8:** 'gasthaus-linde' auf [31, 10, 12], neu ['gasthaus-empore', 31, 10, 5].

### 2.11 InnenSicher.js (empfohlen, im Spiel getestet)
```js
/*:
 * @plugindesc Innenräume: Steht die Figur nach dem Laden in einer Wand oder auf einer Figur, kommt sie an den Eingang.
 * @author Open-World-RPG
 */
(function () {
  var _onMapLoaded = Scene_Map.prototype.onMapLoaded;
  Scene_Map.prototype.onMapLoaded = function () {
    _onMapLoaded.call(this);
    var id = $gameMap.mapId(), p = $gamePlayer;
    if (id <= 25 || id >= 300 || p.isInVehicle()) return;
    var frei = [2, 4, 6, 8].some(function (d) { return $gameMap.isPassable(p.x, p.y, d); });
    var figur = $gameMap.eventsXyNt(p.x, p.y).some(function (e) { return e.isNormalPriority(); });
    if (frei && !figur) return;
    var ex = $gameMap.events().filter(function (e) { return e.event().name === 'Ausgang'; })[0];
    if (ex) { p.locate(ex.x, ex.y - 1); p.setDirection(8); }
  };
})();
```
plugins.js: `{"name":"InnenSicher","status":true,"description":"Rettet Spielstände in umgebauten Innenräumen","parameters":{}}` am Ende anhängen.

---------------------------------------------------------------------------------------------------
## 3. Feste Regeln (der Generator hält sie durch Bauweise ein, check_innen/t_innen prüfen nach)

- **R1 Türgang:**
  - Ankunft (doorX, H-2) und (doorX, H-3) frei von Möbeln und Figuren und erreichbar.
  - Ausgang auf (doorX, H-1).
  - Mindestens ein seitlicher Nachbar von (doorX, H-3) frei, damit sich der Raum öffnet.
- **R2 Keine toten Flächen:** Jede Zelle, die in mindestens einer Richtung begehbar ist und kein Spot ist, ist vom Eingang erreichbar. Das schließt Taschen hinter Möbeln, hinter Figuren und neben Treppen aus.
- **R3 Spots:**
  - Feld frei, begehbar, nicht im Türgang, nicht auf Treppe oder Struct.
  - Das Spot-Feld zählt beim Prüfen als Hindernis.
  - Ansprechfeld reserviert und erreichbar:
    - Stehende Figuren: Südfeld (x, y+1). Das brauchen t_start/t_story und Spieler, die von unten kommen.
    - Sitzende Figuren (Hocker oder Stuhlsitz): ein Seitenfeld.
    - Truhen: Südfeld, sonst Seite.
- **R4 Theke:**
  - A2-Tischart (23/31/39/47) auf Ebene 1, 3–7 Felder lang, mit Form (Kante sichtbar).
  - Wirt-Spot direkt nördlich einer Thekenzelle (kx, yT-1), dir 2.
  - Thekenplatz (kx, yT+1) frei, ohne Hocker, reserviert, erreichbar.
  - Mindestens ein offenes Thekenende (1 Feld Durchgang).
  - Der Wirt ist zu Fuß erreichbar (Nachbarfeld).
  - Ist der Gang hinter der Theke nur 1 Reihe tief, steht der Wirt an dessen geschlossenem Ende. Sonst muss der Gang 2 Reihen tief sein.
  - Aufsätze (Krug, Waage) auf Ebene 3 nicht auf der Thekenzelle vor dem Wirt.
- **R5 Möbel nur über tryPut.** Direktes `set` ist nur in shell, gallery und partition erlaubt (Struktur) sowie für Wanddeko über `wallDeco`.
- **R6 Mehrteiler vollständig:**
  - Liste PAIRS siehe Abschnitt 5.
  - Wandmöbel: Oberteil auf der unteren Frontreihe, Unterteil auf der ersten Bodenreihe.
  - Frei im Raum: beide Teile auf Boden, Gang davor.
  - Objekte mit Stern-Oberteil nur an Wandlinien (Oberteil auf Frontzelle): B204–206/B212–214, B226/B234, B227/B235, C174/C182, C175/C183. Sonst entsteht ein begehbares „Dahinter“.
  - Fehler heute, die damit verschwinden:
    - B226 schwebend in 16 Läden und Schmieden
    - Stuhllehne B177 ohne Sitz in 6 Hallen
    - Schwerter B193/B194 unter Fenstern
- **R7 Wanddeko und Fenster:**
  - Nur auf A4-Frontzellen.
  - Fenster nur an der Außenwand (Nordwand y=1–2), nie auf Emporenfront oder Trennwand.
  - Jede Frontzelle hat höchstens eine Belegung (Spaltenbuch), nichts überschreibt etwas.
  - Steht ein Wandmöbel-Oberteil auf y=2, ist darüber nur einteilige Deko auf y=1 erlaubt: Bild oder kleines Fenster B16.
- **R8 Keine senkrecht gestapelten Regale** (Map-Guide 9.7).
- **R9 Ebenen:**

  | Ebene | Inhalt |
  |---|---|
  | 0 | Boden, Teppich, Emporenboden, Decke, Front, A5-Treppe |
  | 1 | A2-Tische und Theken |
  | 2 | Möbel und Wanddeko |
  | 3 | Aufsätze (Essen, Bücher, Flaschen), Brüstung und Pfosten |
  | 4 | leer |
  | 5 | leer, bleibt der Klang-Gruppe |

- **R10 Gemiedene Kacheln:**
  - B85/B93 (Strohbett ist begehbar)
  - B86/B94, B87/B95, B19/B27, B20/B28, B135/B143, B148–151/B156–159, B163
  - B170/B171 (Grabtafeln)
  - Ruinenteile B202, B203, B207, B210, B211, B215, B219–B222
  - B195–B199 (dunkle Durchgänge), B244–B255 (Gitter)
  - C188–C207 (Zierpfeiler mit verkehrten Flags)
  - Statuen C168–C183 außer Waffenständern C174/C175/C182/C183 und Monumente C208–C223 (Nutzerwunsch: keine Statuen)
  - B106 ist gesperrt (tileset_fix) und darf als Nachttisch/Hocker nur dort stehen, wo Sperren gewollt ist. Als Nachttisch B100 nehmen.
- **R11 Dichte** (WARNUNG, kein Fehler). „Objekt“ heißt: Kachel auf Ebene 2/3, A2-Tisch auf Ebene 1, oder Ereignis mit Bild/Priorität 1. Teppiche zählen nicht.
  - **Wohnhaus/Laden/Schmiede:**
    - Mitte (x 3..W-4, y 4..H-3) höchstens 65 % objektfrei (heute 71–86 %).
    - Größtes leeres Quadrat auf der ganzen Bodenfläche höchstens 2×2 (heute 3×3).
  - **Ältestenhaus:** höchstens 70 % objektfrei (heute 89 %), Quadrat höchstens 3×3 (heute 5×5).
  - **Gasthaus-Erdgeschoss** (Zone ground): höchstens 72 % objektfrei (heute 79 %), Quadrat höchstens 3×3 (heute 4×4).
  - **Alle Räume:**
    - Nordwand-Spalten (x 1..W-2) zu mindestens 60 % belegt (Möbel, Fenster oder Deko).
    - Mindestens 1 Mittelgruppe.
    - Mindestens 1 Untersuchen-Objekt.
    - Beide unteren Ecken belegt.
- **R12 Vielfalt:**
  - Innerhalb eines Ortes nie zwei Wohnhäuser mit gleichem Archetyp und gleicher Spiegelung.
  - check_innen meldet als FEHLER, wenn zwei Räume gleiche Ebenen 1–3 haben (Hash).
- **R13 Ereignisse:**
  - Figuren und Truhen nur auf Spots.
  - Untersuchen-Ereignisse nur auf gesperrten Möbel- oder Frontzellen mit erreichbarem Ansprechfeld.
  - Priorität 1, Auslöser 0.
  - Keine zwei Ereignisse auf einem Feld.
- **R14 IDs:** keine neuen Karten. Bestehende Ereignisse in gleicher Reihenfolge, neue hinten.
- **R15 Höhen:** Empore und Podest nach Abschnitt 4 (G1–G7).
- **R16 Kein BGM/BGS**, keine Regionen. Notizfeld `<Raum:typ/variante>` immer setzen.

---------------------------------------------------------------------------------------------------
## 4. Empore und Podest (Baustein `Plan.gallery(o)`)

### 4.1 Geometrie
- **Parameter:**
  - `o = { x0, x1, y0, depth, faceRows, floor, face, rail, stairs, stairX: [sx…], frontRail = true, banister = true, side = null|'west'|'ost' }`
  - edge = y0 + depth - 1 (Brüstungsreihe)
  - face = edge+1 .. edge+faceRows (Front)
  - foot = edge + faceRows + 1 (unterste Treppenreihe, liegt schon im Erdgeschoss)
- **Empore** (Gasthaus): y0 = 3, depth = 4, faceRows = 2.
  - y=3 ist die Möbelreihe an der Rückwand (Betten, Schränke; Oberteile auf y=2 Nordwand).
  - y=4–5 Gang mit 2 Reihen, y=6 Brüstung, y=7–8 Front, y=9 Treppenfuß, Erdgeschoss ab y=9.
- **Podest:** depth = 3, faceRows = 1, frontRail = false, banister = false.
- **Treppe:**
  - 3 breit (sx..sx+2), Abstand zur Emporen-Seitengrenze mindestens 1 Feld.
  - Mit Pfosten ist nur die Mitte sx+1 begehbar.
  - Ohne Pfosten (Podest) sind alle 3 Spalten begehbar; die A5-Seitenstücke sperren seitlich.

### 4.2 Kacheln
- Emporenboden: A2-Art `o.floor` auf Ebene 0, eine andere Art als der Erdgeschossboden, damit die Ebenen lesbar sind.
- Front: A4-Frontart `o.face` (in Tileset 3 in allen Formen 0x0f gesperrt) auf Ebene 0, Formen über shapeRoom (Tabelle „wall“).
- Treppe: A5 `[links, mitte, rechts]` in allen Reihen face + foot.

  | Material | A5 links | A5 Mitte | A5 rechts | Kachel-IDs |
  |---|---|---|---|---|
  | holz | 64 | 65 | 66 | 1600–1602 |
  | stein | 68 | 69 | 70 | 1604–1606 |
  | grau | 72 | 73 | 74 | |
  | rot (Teppich) | 80 | 81 | 82 | |
  | blau (Teppich) | 84 | 85 | 86 | |

  Flags: links 0x02, Mitte 0, rechts 0x04.
- Brüstung (Ebene 3, voll gesperrt):

  | Material | linkes Ende | Mitte | rechtes Ende | Einzelstück |
  |---|---|---|---|---|
  | holz | C224 | C225 | C226 | C227 (ID 480–483) |
  | stein | C228 | C229 | C230 | C231 (ID 484–487) |

- Pfosten (Ebene 3, voll gesperrt), jeweils oben, Mitte, unten:

  | Material | linke Treppenspalte (Stange am linken Kachelrand) | rechte Treppenspalte (Stange rechts) |
  |---|---|---|
  | holz | C232 / C240 / C248 | C233 / C241 / C249 |
  | stein | C234 / C242 / C250 | C235 / C243 / C251 |

```js
gallery(o) {
  const R = RAIL[o.rail], S = STAIRS[o.stairs], edge = o.y0 + o.depth - 1;
  const face = [...Array(o.faceRows)].map((_, i) => edge + 1 + i), foot = edge + o.faceRows + 1;
  for (let y = o.y0; y <= edge; y++) for (let x = o.x0; x <= o.x1; x++) this.set(x, y, 0, AT(o.floor));
  for (const y of face) for (let x = o.x0; x <= o.x1; x++) { this.set(x, y, 0, AT(o.face)); this.struct.add(x + ',' + y); }
  for (const sx of o.stairX) {
    for (const y of [...face, foot]) for (let i = 0; i < 3; i++) { this.set(sx + i, y, 0, A5(S[i])); this.struct.add((sx + i) + ',' + y); }
    if (o.banister) [edge, ...face, foot].forEach((y, j, a) => { const p = j === 0 ? 0 : j === a.length - 1 ? 2 : 1;
      this.set(sx, y, 3, R.postL[p]); this.set(sx + 2, y, 3, R.postR[p]); this.struct.add(sx + ',' + y); this.struct.add((sx + 2) + ',' + y); });
    this.reserve(sx + 1, edge - 1, 'Treppe oben'); this.reserve(sx + 1, foot + 1, 'Treppe unten');   // beide auch in mustReach
    (o.banister ? [1] : [0, 1, 2]).forEach(i => this.reserve(sx + i, edge, 'Treppenkopf'));
  }
  const onStair = x => o.stairX.some(sx => x >= sx && x <= sx + 2);
  if (o.frontRail) for (let x = o.x0; x <= o.x1; x++) if (!onStair(x)) { this.set(x, edge, 3, R.M); this.struct.add(x + ',' + edge); }
  if (o.side) { const x = o.side === 'ost' ? o.x1 : o.x0, post = o.side === 'ost' ? R.postR : R.postL, end = o.side === 'ost' ? R.R : R.L;
    for (let y = o.y0; y <= edge; y++) { this.set(x, y, 3, y === o.y0 ? post[0] : y < edge ? post[1] : (o.frontRail ? end : post[2])); this.struct.add(x + ',' + y); } }
  this.zones.galleries.push({ x0: o.x0, x1: o.x1, y0: o.y0, edge, face, foot, stairX: o.stairX });
  this.note += `<Empore:${o.x0},${o.x1},${o.y0},${edge}>` + o.stairX.map(sx => `<Treppe:${sx},${edge},${foot}>`).join('');
  return { edge, face, foot };
}
```

Die Grenzen der Empore:
- Vollbreite Empore (x0 = 1, x1 = W-2): Seitlich begrenzen die Deckenränder.
- Teil-Empore: `side` setzt die senkrechte Brüstung auf die offene Randspalte (var_teil.png).

### 4.3 Möblierung rund um die Empore
- **Auf der Empore:**
  - Wandmöbel mit `north(x, …, {row: 2})` (Betten, Schränke, Uhr B160/B168, Bücher) und Einzelstücke auf Reihe y0.
  - Der Gang edge-1..y0+1 bleibt möbelfrei, nur Figuren-Spots sind erlaubt, z. B. Gast an der Brüstung auf (x, edge-1) mit dir 2.
  - Fenster auf der Nordwand.
- **Erdgeschoss:**
  - Die Front ist seine „Nordwand“: `north(x, …, {row: face.at(-1)})` stellt Oberteile auf die untere Frontreihe und Unterteile auf foot (Barregale, großer Kamin B128–130/B136–138, Klavier B101–103/B109–111).
  - Wanddeko auf Frontzellen (Aushang B162, Schild B192, Bilder).
  - Keine Fenster auf der Front.
  - Treppenspalten und die Felder (sx-1, foot) / (sx+3, foot) neben dem Fuß nur dann belegen, wenn R2 hält (tryPut prüft das).

### 4.4 Regeln G1–G7 (Builder-Abschlussprüfung, check_innen statisch, t_innen im Spiel)
- **G1:** Jede Emporen-Bodenzelle ohne Möbel ist vom Eingang erreichbar, nur über eine Treppe.
- **G2 Kantenregel:** Von keiner Emporenzelle führt ein möglicher Schritt (`canMove` ohne Figuren) auf ein Feld außerhalb der Empore, außer auf Treppenzellen (sx..sx+2, edge..foot).
- **G3:** Treppenmitte in allen Reihen edge..foot senkrecht begehbar. Mit Pfosten sind die Außenspalten gesperrt.
- **G4:** Brüstungsreihe lückenlos. Jede Zelle (x0..x1, edge) außerhalb der Treppenmitte trägt Brüstung oder Pfosten, oder (Podest ohne Frontbrüstung) die Front darunter ist gesperrt.
- **G5:** Keine Fenster und keine Möbel-Oberteile auf der Brüstungsreihe. Keine Fenster auf der Front.
- **G6:** Gehtest im Spiel von (sx+1, foot+1) nach (sx+1, edge-1) gelingt. Ein Schritt nach Süden von einer Brüstungs-Nachbarzelle bewegt die Figur nicht.
- **G7:** Ankunftsfelder von Übergängen nie auf der Empore. Notizfeld trägt `<Empore:…>` und `<Treppe:…>`.

---------------------------------------------------------------------------------------------------
## 5. Kachel-Katalog (Tileset 3 „Inside“)

IDs: B = Index, C = 256+Index, A5 = 1536+Index, A2/A4-Art k = 2048 + 48·k (+ Form). Flags: gesperrt 0x0f, Stern 0x10, Theke 0x80.

**Wandmöbel, 2 hoch** (Oberteil auf Frontreihe, Unterteil +8), alle gesperrt:

| Gruppe | Kacheln |
|---|---|
| Schränke | Kleiderschrank B50/58, Kommode B51/59, Geschirrschrank B52/60 |
| Flaschen | Weinregal B53/61, Flaschenregal B54/62 und B55/63 |
| Regale | Brot B64/72, Krämer B65/73, B66/74, B67/75, Arznei B68/76 |
| Bücher | B69/77, B70/78, B71/79 |
| Betten | B80/88, B83/91, B84/92; Doppelbett B81+B82 / B89+B90 |
| Kamine | Stein B131/139, Ziegel B132/140, Eisen B133/141 (= Esse); groß B128–130 / B136–138 |
| Sonstiges | Standuhr B160/168, Spiegel B161/169, Klavier B101–103 / B109–111, Wandteppich B134/142, Vorhänge B144–147 / B152–155 |
| Kisten (Stern oben) | Kistenstapel B226/234, B227/235 (Oberteil Stern, nur an Wandlinie) |
| Ständer | Waffenständer C174/182 (Schwerter), C175/183 (Speere), Oberteil Stern, nur an Wandlinie |

**Einteilig, gesperrt:**

| Gruppe | Kacheln |
|---|---|
| Küche | Herd B112, Spüle B113, Küchentheke B114/B115, Kommode mit Spiegel B116 |
| Truhen | B48, B49, B56, B57 |
| Niedrige Regale | B120–B124 |
| Behälter | Fass B209, Töpfe B200/B201, Becken B208/B216, Wannen B217/B218 |
| Kisten | B224/B225, mit Gemüse/Obst B232/B233/B240/B241, Säcke B248/B249, Holzreste B223 (nur Werft/Lager/Schnitzer) |
| Kleinzeug | Kisten C92–C95, Säcke C96–C98, Körbe C104–C107, Teppichrollen C108–C110 |
| Pflanzen | Vase C84, Topfpflanzen C85/C86, Blumenkasten C87 |
| Spielzeug | Puppen C112–C117, Geschenke C118/C119 |
| Werkzeug | Schaufel C120, Spitzhacke C121, Seile C122/C123 |
| Schmiede | Schwertgestell C144/C145, Hämmer C146, Bögen C147, Amboss C148/C149, Löschtrog C150, Schrott C151 |
| Ständer | Helme C152–C154, Hüte C155–C157, Kleider C158/C159, Rüstungen C160–C163, Kleiderständer C164–C167 |
| Barren | Gold C200/C201, Silber C202/C203 |

**Wanddeko** (nur Frontzellen):

| Gruppe | Kacheln |
|---|---|
| Fenster 2 hoch | Bogen B32/40, mit grünem Vorhang B17/25, mit rosa Vorhang B33/41, bunt B35/43 |
| Fenster 1 Feld | B16 (wenn darunter ein Möbel steht) |
| Papier und Karten | Aushang B162, Weltkarte B164+B165 (2 breit) |
| Bilder | B166, B167, B172–B175 |
| Waffen | Schild B192, Schwerter B193/B194; Wandwaffen C128–C135, Schilde C138/C139 |
| Küche und Kräuter | Kochgeschirr C136, Trockenblumen C137 |
| Kleidung | hängende Kleider C140–C143 |

**Tische:**
- A2 (Ebene 1, mit Form): 23 Holz, 31 dunkel, 39 Tuch, 47 weiß.
- Rund (Ebene 2): B96 Holz, B97 Stein, B98 Tuch, B99 Wahrsager, B107 Kristallkugel.
- Klein: B100, B108 (Blume).
- Alle mit Theke-Flag.

**Sitze:**
- Hocker B104/B105 (frei).
- Stuhl Holz B176 Lehne gesperrt über B184 Sitz frei; Stein B177/B185; Thron B178–180/B186–188 (Sitz B187 frei).
- Stühle zeigen nach Süden, also Lehne y-1, Sitz y, Tisch y+1.

**Aufsätze** (Ebene 3, über Tisch oder Theke): Geschirr und Essen C0–C55, Bücher und Papiere C56–C83, Flaschen und Tränke C99–C103, Waage C111, Schmuck C124–C127.

**Teppiche** (Ebene 0): A2 18, 19, 26, 27, 34, 35, 42, 43.

**PAIRS für die Prüfung:**
- Senkrecht (oben, unten = +8):
  - B17, B32–B36, B50–B55, B64–B71, B80–B84, B101–B103, B117–B119, B128–B134
  - B144–B147, B160, B161, B176–B183, B204–B206, B226, B227, B242, B243
  - C174, C175, C184–C187
- Waagrecht:
  - Doppelbett B81+B82 und B89+B90
  - Karte B164+B165
  - Klavier B101–103 und B109–111
  - großer Kamin B128–130 und B136–138
  - Thron B178–180 und B186–188

---------------------------------------------------------------------------------------------------
## 6. Raumrezepte

### 6.1 Ablauf jedes Rezepts (feste Reihenfolge)
1. `shell()`. Bei Bedarf `partition()`, `gallery()`.
2. Spots: Pflichtfiguren, Truhe, Wirt, Thekenplatz, Gäste, `extra` (1–2 freie Ausweichplätze).
3. Pflichtmöbel des Typs (Theke, Betten, Esse, Küche …).
4. Mittelgruppe(n) aus `GROUPS`:
   - **rund:** Tisch, links und rechts Hocker, 3×1.
   - **tafel(n):** A2-Tisch n=2–5 breit. Nördlich Stühle (Lehne y-2, Sitz y-1) auf jedem zweiten Feld, südlich Hocker. Höhe 4.
   - **sessel:** B176/B184 und B100/B108 daneben.
   - **arbeit:** A2-Tisch 2–3 breit mit Werkzeug/Büchern auf Ebene 3 und Hocker.
   - **auslage:** A2-Tisch 2–3 breit mit Ware auf Ebene 3.
   - **waffen:** C144/C145 + C160–C163 im Wechsel mit Lücken.
   - Unter eine Gruppe je Raum kommt ein Teppich (Ebene 0, Gruppenrahmen + 1).
5. Nordwand auffüllen auf mindestens 60 % der Spalten (Profilmöbel, dann Fenster, dann Wanddeko).
6. Seitenwände (x=1 und x=W-2, y ≥ 5): Einzelstücke aus dem Profil, höchstens 2 nebeneinander.
7. Ecken (1, H-2) und (W-2, H-2): Pflanze, Fass oder Korb.
8. Lückenfüller `fill(area, maxSq, kinds)`:
   - Ein leeres Quadrat größer als maxSq suchen.
   - Erst eine kleine Gruppe an der nächsten Wand versuchen, dann in der Mitte.
   - Gruppen: hocker+mini, pflanze, kisten, korb, rund, arbeit, sessel. Je 5 Verschiebungen, jede über tryPut.
   - Gelingt nichts, das Quadrat als „Weg“ merken und weiter, höchstens 40 Versuche.
   - maxSq: 2 für 13×10-Räume, 3 für Ältestenhaus und Gasthaus-Erdgeschoss.
9. Aufsätze (Ebene 3) auf Tische.
10. `finish()`.

Spiegelung: 50 % der Räume werden links/rechts gespiegelt gebaut (Rezept arbeitet mit `mx(x) = mirror ? W-1-x : x`). Die Tür bleibt mittig.

### 6.2 Wohnhäuser
**Größe nach Außenbreite w:**

| Außenbreite | Innenmaß |
|---|---|
| w ≤ 3 | 11×9 |
| w = 4–5 | 13×10 |
| w ≥ 6 | 15×10 |

**Archetypen** (Index = (hashSeed(town) + Hausnummer im Ort) % 4, so dass Nachbarn verschieden sind):
- **kueche (Wohnküche):**
  - Küchenzeile an der Nordwand: B115, B113, B112 nebeneinander, darüber C136 auf y=2.
  - Kamin, 1–2 Betten, Schrank.
  - Mitte: rund mit Teppich.
  - Figur: am Herd, (herdX, 4), dir 8, Ansprechfeld Süd.
- **stube:**
  - tafel(3) mit 2 Stühlen und 1–2 Hockern, Teppich, Geschirrschrank B52/60, Kamin, Betten.
  - Figur: sitzt auf einem Stuhl (dir 2), Ansprechfeld Seite.
- **werkstatt:**
  - Werkbank arbeit(3) an Reihe y=3 oder frei.
  - Profil-Werkzeug (siehe Volksprofil), 1 Bett.
  - Figur: steht an der Werkbank (dir 8).
- **schlaf (Familie):**
  - Doppelbett und Kinderbett B83/91, Spielzeug C112–C117 als Einzelstücke.
  - Kommode B116, rund mit Tuch B98.
  - Figur: steht (dir 2).

**Volksprofile** (Teppich, Wanddeko, Seitenstücke, Spezial):

| Volk | Teppich | Seitenstücke und Spezial | Wanddeko |
|---|---|---|---|
| gruen | 27 | Brotregal B64/72, Säcke B248/249, Gemüse B232/B240, Körbe C104/C106 | Trockenblumen C137, Bild B174 |
| kreuz | 42 | Kisten B224/B225, große Kiste B243/251, Briefe C80/C81, Bücher C56–C59 auf Tisch, Truhe B48, Waage C111 | Weltkarte B164+B165 |
| meer | 34 | Fässer B209, Wannen B217/B218, Seile C122/C123, Fisch C32/C39 auf Tisch | Ölzeug C140, Bild B175 |
| wald | 19 | Pflanzen C84–C87, Blumentisch B108, Bücher B71/79 | Trockenblumen C137 |
| berg | 35 | Steintisch B97 statt B96, Fässer, Spitzhacke C121, Schaufel C120, Silberbarren C202 | Schild B192 |
| sand | 42/43 | Töpfe B200/B201, Körbe, Mini-Tische B100/B108, Wahrsagetisch B99, Kissenhocker B105 | Vorhang B146/154 |
| nord | 43 | Fässer, Bögen C147, Braten C36 auf Tisch | Speere C132, Mantel C141 |
| moor | 26 | Körbe C104–C107, Becken B208/B216, Töpfe | Trockenblumen C137 |

**Sonderhäuser:**
- **Jorins Elternhaus:** kueche, Kinderbett, Spielzeug C112. Mutter Elsa steht neben den Betten (Text „leg dich hier hin“).
- **Hof Sonnenfeld:** stube, Säcke und Körbe, Spot chest an der Bettseite.
- **Miras Haus:** Arznei B68/76, Flaschen C99–C103 auf Tisch, Teppich 34.
- **Stallmeisterhaus:** Seile, Becken B216, Fässer, Bild B166.

**Spots:**
- npc je Archetyp.
- chest an Bettseite oder Ecke mit Südfeld frei, immer reserviert, auch wenn das Angebot keine Truhe ist.
- extra.

### 6.3 Läden (13×10)
**Grundriss:**
- Theke A2 `st.counter` auf y=6, x 3..9.
- Wirt (6,5) mit dir 2, Thekenplatz (6,7) = Türgang.
- Gang hinter der Theke y=4–5 (2 Reihen tief, so darf der Wirt mittig stehen).
- Offene Enden x=1–2 und x=10–11.
- Rückwand (y=2/3): Profilregale.
- Vorne (y ≥ 7): Seitenstücke, Ecken, eine Auslage oder Lückenfüller.

**Profile:**

| Ort | Laden | Ausstattung |
|---|---|---|
| Lindenfeld | Krämerladen | Brot B64/72, Krämer B65/73, B66/74, B67/75; Gemüsekisten B232/B233/B240/B241, Säcke, Körbe; auslage mit C35/C44 |
| Kreuzweg | Handelskontor | Kisten, große Kiste B243/251, Kistenstapel B226/234 an der Wand, Truhen B48/B56; auf der Theke Waage C111 und Briefe C80; Goldbarren C200 hinter der Theke; Karte B164+B165 |
| Möwenkap | Fischmarkt und Vorräte | Fässer, Wannen B217/B218, Becken B208/B216, Seile, Fisch C32/C39 auf der Auslage, Brot B64/72 |
| Sylvenheim | Kräuterhütte | Arznei B68/76 (2×), Flaschen C99–C103 auf der Theke (Ebene 3, nicht vor dem Wirt), Trockenblumen C137, Pflanzen C84–C87, Körbe |
| Oase Sahir | Basarzelt (Stil zelt) | Teppichrollen C108–C110, Töpfe, Körbe, Krämer B66/74, Teppiche A2 42/43, Schmuck C124–C127 auf der Theke |
| Frostwacht | Pelzhandel | hängende Kleider C140–C143 (Wand), Kleiderständer C164–C167, Hüte C155–C157, Truhen B48/B57 |
| Felsenhall | Vorratslager | Fässer, Kistenstapel B226/234 und B227/235 (Wand), große Kiste, Säcke B242/250, Werkzeug C120/C121, Brot |
| Moorwinkel | Sumpfkräuter | Arznei, Flaschen, Töpfe, Becken B216, Körbe, Trockenblumen |

### 6.4 Schmieden (13×10, Große Schmiede 15×10)
**Grundriss:**
- Wie Laden, Theke A2 31 (Holz 23 bei wald/meer).
- Hinter der Theke die Werkstatt:
  - Esse B133/141 an der Nordwand mittig.
  - Amboss C148 oder C149 auf (5,4) mit Zugang (5,5).
  - Löschtrog C150 und Hämmer C146 daneben.
- Vorne Waffengestelle und Ständer.
- Wandwaffen nie auf Fensterspalten (Spaltenbuch).

**Profile:**

| Ort | Schmiede | Ausstattung |
|---|---|---|
| Lindenfeld | Schmiede | Esse, Amboss C148, Löschtrog, Hämmer; Schwertgestelle C144/C145; Wand C128/C129, Schild C138 |
| Kreuzweg | Waffenhändler | ohne Esse; Waffenständer C174/182 und C175/183 an der Nordwand, Rüstungen C160–C163, Helme C152–C154, Wand C128–C135, C138/C139 |
| Möwenkap | Werft und Waffen | Holzreste B223, Seile, Fässer, Werkbank arbeit mit C121, Wand Speere C132/C133 |
| Sylvenheim | Stabschnitzer | Werkbank, Holzreste, Bücher B71/79, Pflanzen, Bögen C147, Wand C132 |
| Oase Sahir | Klingenzelt (Stil zelt) | Wand C128–C131, Waffenständer C174/182, Teppich 43, Töpfe |
| Frostwacht | Eisschmiede | Esse, Amboss C149, Löschtrog, Rüstungen C160/C162, Helme |
| Felsenhall | Große Schmiede (15×10) | zwei Essen, Ambosse C148 und C149, Löschtrog, Schrott C151, Barren C202/C203, Hämmer |
| Moorwinkel | Reusenmacher | Seile, Körbe, Becken B208/B216, Fässer, Wand C132 |

### 6.5 Ältestenhäuser (15×11)

| Ort | Haus | Ausstattung | Figur |
|---|---|---|---|
| Lindenfeld | Haus der Ältesten | Bücher B69/77, B70/78, B71/79; Schreibtisch arbeit(2) mit C61/C73 und Stuhl B176/B184; Schlafnische hinter Trennwand `partition(10, 6)` mit Doppelbett, Kommode, Pflanze; Weltkarte B164+B165 (Untersuchen: Hinweis); Teetisch B98 mit Hockern B105 auf Teppich 42; Standuhr (Prototyp more.png) | Berta steht (dir 2), Südfeld frei |
| Sylvenheim | Haus der Baumhüterin | Pflanzen C84–C87 (6–8), Blumentische B108, Strohmatte 19, Trockenblumen, Bücher | Eiba steht |
| Oase Sahir | Zelt der Sippenmutter (Stil zelt) | Teppiche 42/43, Kristallkugel B107 (Untersuchen), Mini-Tische, Töpfe, Vorhänge | Leyla sitzt auf B105, Ansprechfeld Seite |
| Frostwacht | Haus des Wachthauptmanns | Wandwaffen C128–C133, Schilde, Rüstungen C160–C163, Kartentisch A2 39 (3 breit) mit Karten C76–C79, Wandteppich B134/142 | Torvald steht |
| Felsenhall | Halle des Steinrats | Ratstafel tafel(4) aus A2 31 mit Steinstühlen B177/B185; optional Podest (stein, ohne Frontbrüstung) mit Thron B178–180/B186–188 | Varga sitzt auf B187, Ansprechfeld Süd = Podestrand |
| Moorwinkel | Hütte der Moormutter (Stil moor) | Kräuter C137, Töpfe, Becken, Körbe, Flaschen auf Tisch, Arznei B68/76 | |

### 6.6 Gasthäuser
**Varianten:**

| Ort | Haus | Variante | Größe | Treppe | Bar | Gäste |
|---|---|---|---|---|---|---|
| Lindenfeld | „Zur Linde“ | E1 volle Empore (Boden 16, Front 104, holz) | 21×17 | rechts sx=16 | links | guest1 Reisender sitzt am Tisch; guest2 Händlerin Ilka an der Brüstung (6,5) dir 2 |
| Kreuzweg | Großes Rasthaus | E1b volle Empore, zwei Treppen (Rundweg), Läufer A2 42 auf Gang y=4, Front 106, Treppe rot | 23×17 | sx=2 und sx=18 | mittig unter der Empore, offenes Ende rechts | Pilgerin Hanne am Tisch; Barde Lukas am Klavier |
| Felsenhall | Bergschänke | E2 Teil-Empore links x 1..11, side 'ost', Boden 41, Front 88, stein | 21×17 | sx=6 | rechts an der Nordwand (Regale y=2/3, Wirt y=4, Theke y=5) | Thrak an der Steintafel A2 31 |
| Frostwacht | Langhaus „Zum Bären“ | E1 (Schlafboden), Boden 16, Front 105 | 21×17 | links sx=2 | rechts | Runa an der langen Tafel tafel(5) in der Mitte; großer Kamin an der Front |
| Sylvenheim | Rasthaus „Moosbett“ | E2 Teil-Empore rechts x 9..19, side 'west', Boden 19 (Strohmatte) | 21×17 | sx=13 | links | Birk an der Brüstung |
| Möwenkap | „Zum Anker“ | P Shanty-Bühne rechts x 13..17, y0 3, Boden 43, Front 127, Treppe blau, side 'west' | 19×14 | vorne sx=14 | links | Piet singt auf der Bühne (16,4) dir 2; Oskar am Tisch |
| Oase Sahir | Karawanserei | P Diwan links x 1..6, Boden 42, Front 91, Treppe rot, side 'ost' | 19×14 | sx=2 | rechts, Theke 39 | Omar sitzt auf dem Diwan (B105) |
| Moorwinkel | Pfahlschänke | K kompakt, ohne Erhöhung | 19×13 | – | links, Theke 31 | Schlick am Kamin |

**Referenz E1 Lindenfeld** (im Spiel geprüft, Prototyp proto_inn_c.mjs). Legende:
- `#` Decke, `=` Wand oder Front, `,` Emporenboden, `.` Boden, `-` Brüstung, `|` Pfosten, `S` Treppenmitte
- `r` Regal/Schrank, `b` Bett, `t` Tisch, `h` Hocker, `T` Theke, `f` Kamin, `P` Klavier
- `x` Fass/Kiste, `p` Pflanze, `w` Fenster/Bild, `u` Uhr, `k` Kommode, `n` Aushang, `~` Teppich
- `K` Wirt, `G` Gast/Musiker, `C` Truhe, `?` Untersuchen, `A` Ausgang

```
    012345678901234567890
 0 #####################
 1 #=====w====www======#
 2 #rb=b=wurr==w=b==br=#
 3 #rbtbkuC,rrp,,bt,brp#
 4 #,,,,,,,,,,,,,,,,,,,#
 5 #,,,,,G,,,,,,,,,,,,,#
 6 #---------------|,|-#
 7 #===============|S|=#
 8 #rrr=r=?=fff=PPP|S|=#
 9 #rrrxr...fff.PPP|S|x#
10 #K............G.....#
11 #TTTTT.~~~~~.......x#
12 #.h.h..~Gth~.hth....#
13 #......~~~~~........#
14 #x..............TTT.#
15 #p....x.....ht..h.hp#
16 ##########A##########
```

Hinweise zur Referenz:
- Die Standuhr steht hier auf y=2/3 (Boden), die Truhe der Empore auf (7,3) mit Südfeld (7,4).
- Kiste (6,15) als B225, nicht Ruinen-B219.
- Untersuchen:
  - Aushang (7,8), Ansprechfeld (7,9)
  - Kamin (10,9) von (10,10)
  - Bücher (8,3) von (8,4)
  - Klavier (14,9) von (14,10), wenn kein Musiker dort steht
- Thekenplatz (1,12).

**Geometrie** aller E-Varianten: y0=3, edge=6, face 7–8, foot=9, Erdgeschoss y 9..H-2, `zones.ground = {x0: 1, x1: W-2, y0: 10, y1: H-2}`.

**Bar (E1, E1b)** an der Front:
- Regale B53/61, B54/62, B52/60, B55/63 mit Oberteil y=8 und Unterteil y=9; dazu ein Fass.
- Wirt (Ende, 10), Theke y=11 über 5 Felder, offenes Ende daneben frei auf y 10–12, Thekenplatz (Wirt.x, 12).
- Barhocker B104 auf y=12, nicht auf dem Thekenplatz.

**Erdgeschoss:** 3–4 Gruppen (rund ×2–3, tafel(3) oder tafel(5)), großer Kamin oder Klavier an der Front, Ecken, Lückenfüller mit maxSq=3.

**E2:**
- Die Bar steht im hohen Raumteil wie im Laden: Regale an der Nordwand y=2/3, Wirt y=4, Theke y=5, Thekenplatz y=6.
- Die Seitenbrüstung (side) läuft auf der Randspalte der Empore.

**P-Varianten:**
- Podest in einer Ecke.
- Frontreihe ohne Brüstung (die gesperrte Front verhindert das Herabsteigen).
- Offene Seite mit senkrechter Brüstung, Treppe 3 breit ohne Pfosten.

**K:** Bar an der Nordwand, Kaminecke mit Sessel-Gruppe, 2–3 runde Tische.

**Spots je Gasthaus:**
- keeper (dir 2, talk = Thekenplatz)
- guest1
- guest2 (falls Gast vorhanden)
- chestUp (E-Varianten, Reihe y0 der Empore)
- extra

---------------------------------------------------------------------------------------------------
## 7. Untersuchen-Ereignisse

**Auswahl:**
- Je Raum 1–3 aus `looks`, verschiedene Schlüssel.
- Bevorzugt Wandmöbel, deren Ansprechfeld erreichbar ist und kein Spot ist.
- Deterministisch über `r()`.
- Gasthaus mindestens Aushang oder Weinregal.
- Ältestenhaus mindestens Weltkarte oder Bücher.
- Schmiede: Amboss oder Waffenständer.

**Ereignis:**
- Name `Untersuchen: <Titel>`, Priorität 1, Auslöser 0, ohne Bild.
- Liegt auf der gesperrten Unterkachel bzw. der Frontzelle (Aushang).
- Nur Text, keine Gegenstände, kein Befehl 314.

**Texte** (Standard; pro Volk ersetzbar):

| Schlüssel | Text |
|---|---|
| kamin | „Das Feuer knistert und wärmt die Hände.“ |
| herd | „Im Topf blubbert ein Eintopf. Es riecht nach Kräutern.“ |
| bett | „Frisch bezogen. Sieht sehr bequem aus.“ |
| schrank | „Ordentlich gefaltete Kleider. Es duftet nach Lavendel.“ |
| uhr | „Tick, tack. Die Uhr geht ein paar Minuten nach.“ |
| fass | „Dünnbier. Es riecht süßlich.“ (meer: „Salzheringe, dicht an dicht.“; berg: „Starkes Bergbier. Sehr starkes.“) |
| weinregal | „Staubige Flaschen. Die Wirtsleute hüten sie wie einen Schatz.“ |
| klavier | „Ein paar Tasten klemmen. Trotzdem klingt es schön.“ |
| arznei | „Fläschchen mit Kräutersud, sauber beschriftet.“ |
| amboss | „Der Amboss ist noch warm.“ |
| waffen | „Fein geschliffene Klingen. Nur ansehen, nicht anfassen!“ |
| kleider | „Dicke Pelze. Im Norden überlebt man ohne sie keinen Winter.“ |
| kristall | „In der Kugel wirbelt Nebel. Für einen Moment siehst du einen dunklen Turm.“ |
| aushang | Text aus dungeonHint: „Gesucht: Wer war in der {Dungeon}? Sie liegt im {Richtung}. Meldet euch beim Wirt.“ |
| weltkarte | Text aus dungeonHint: „Eine Karte des Kontinents. Die {Dungeon} ist rot umkreist.“ |

**Bücher je Volk:**

| Volk | Text |
|---|---|
| gruen | „Ein Bauernkalender und ein Buch über Bienen.“ |
| meer | „Seekarten und ein Buch über Knoten.“ |
| wald | „Ein Herbarium mit gepressten Blüten.“ |
| berg | „‚Die Stollen der Alten‘, voller Zeichnungen von Gängen.“ |
| sand | „Sternkarten, mit Goldtinte gezeichnet.“ |
| nord | „Ein Buch über Frostdrachen. Einige Seiten sind angesengt.“ |
| moor | „Ein klammes Buch über Moorkräuter.“ |
| kreuz | „Reiseberichte aus allen sechs Völkern.“ |

---------------------------------------------------------------------------------------------------
## 8. Prüfplan (alles lautlos, nur Headless-Chrome)

Regeln für alle Tests:
- Nur Headless-Chrome mit `--mute-audio` und `AudioManager.masterVolume = 0`.
- Nie Game.exe, NW.js, sichtbare Fenster oder Desktop-Fotos.

Arbeitsordner: Werkzeuge/world.

1. **`node gen_world.mjs`**
   - Exitcode 0.
   - Ausgabe „Innenräume: 79, FEHLER 0“ und eine Kennzahlen-Zeile je Raumtyp.
   - Keine Zeile „WARNUNG …: kein Platz“, die neu dazukommt.
2. **`node check.mjs`**: „Keine Probleme gefunden.“ und die Übergänge wie bisher (heute 218), auch keine Ankunft auf einer Figur.
3. **`node check_innen.mjs`**
   - 0 FEHLER.
   - WARNUNGEN der Dichte einzeln ansehen.
   - Für alle Räume: Mehrteiler, Wanddeko, Stapel, Sternobjekte, Spots, Theke R4, tote Felder 0, A4 begehbar 0, G1–G5 und G7, Vielfalt.
4. **`node reach_game.cjs --welt`**
   - 0 Probleme in Innenräumen und Dungeons.
   - Theke nur mit Flag.
   - Kennzahl „A4 begehbar“ in allen Karten 0.
   - Oberwelt-Ergebnis wie vorher.
5. **`node t_innen.cjs --bilder ../../Builds/innen-test`**
   - 79/79 ok.
   - Alle 24 Theken „ok“ und „zu Fuß“.
   - Alle Emporen/Podeste: Kanten 0, Gehtest ok.
   - Fotos ansehen.
6. **Kontaktbogen aller Räume aus den Kartendaten:**
   - Mit `Werkzeuge/karte/renderer.cjs` + `KARTE.newTarget/blit/exportTarget`, wie in render_many.cjs im Scratchpad.
   - Je Ort ein Bild ansehen: Kanten, Mehrteiler, nichts schwebt, keine Fenster hinter Möbeln.
   - Dem Nutzer je Ort ein Übersichtsbild mit SendUserFile zeigen (AUFTRAG: Bilder bei Designentscheidungen).
7. **Spieltests mit der vorhandenen smoke.cjs.** Zuerst den Server starten: `node serve.cjs ../../Projekt 8400` (im Hintergrund). Dann:
   - `node smoke.cjs http://127.0.0.1:8400/ <ordner> ./t_story.cjs`: „Laden geöffnet: true“, „Gasthaus über die Theke: Gold 10 weniger, LP voll: true“.
   - Für jeden Ort `TOWN=<Ort> node smoke.cjs http://127.0.0.1:8400/ <ordner> ./t_house.cjs`: kein „(nicht erreichbar!)“, jedes Haus bringt dasselbe wie vorher (Liste vorher/nachher vergleichen).
8. **`node walkthrough.cjs ../../Builds/Open-World-RPG.html - --test`** nach einem neuen Build (build_single.js).
   - Mindestens bis nach Kreuzweg (alle visit/inn/shop in Lindenfeld, Möwenkap und Kreuzweg).
   - Besser ganz: läuft ohne „Kein lokaler Weg“ oder „Ereignis fehlt“.
9. **`cd ../karte && node compare_game.cjs`**: Innenraum-Stellen 100 % gleich (Tischkanten, Formen und Geländer zeichnet das Spiel genauso).
10. **Speicherstand-Test** (wie t_plugin.cjs im Scratchpad): Spiel laden, Figur per `reserveTransfer(31, 9, 6)` auf die Brüstungsreihe setzen. InnenSicher setzt sie auf den Eingang. Ein freies Feld bleibt unverändert.

---------------------------------------------------------------------------------------------------
## 9. Umsetzungsreihenfolge mit Haltepunkten

1. **interior_kit.mjs:** shapeRoom, Plan mit pass/bfs/ok/tryPut.
   - Die alten Rezepte unverändert hineinhängen: buildInterior ruft am Ende `shapeRoom` auf.
   - Prüfen: gen_world, reach_game (gleiche Zahlen), t_innen (79 ok), Kontaktbogen. Sichtbar werden Thekenkante, Teppichrand und Deckenlinien.
   - **Haltepunkt:** Bilder dem Nutzer zeigen.
2. **check_innen.mjs, reach_game-Fixes, t_innen.cjs, check.mjs:** Prüfwerkzeuge vor dem Umbau, damit jeder weitere Schritt gemessen wird.
3. **Neue Rezepte Wohnhaus** (Archetypen, Profile, Sonderhäuser), dazu house_content- und town_plans3-Änderungen (Spots, Blickrichtung, Hof-Truhe).
   - t_house je Ort, walkthrough bis Kapitel Lindenfeld.
4. **Läden und Schmieden**, Zeltstil.
   - t_story (Laden über die Theke), t_innen Thekentest.
5. **Ältestenhäuser** (Trennwand, optional Podest Felsenhall). t_start/t_story (Berta).
6. **Gasthäuser:**
   - Zuerst nur Lindenfeld E1 nach der Referenz, Gehtest, Bild an den Nutzer.
   - Danach E1b, E2, P, K.
   - Kompletter Prüfplan.
7. **Untersuchen-Ereignisse, Emporen-Truhen** (finishRooms), walkthrough-Skip, compare_game-Stellen.
8. **InnenSicher.js, versionId, Doku** (STAND.md, README.md, CHANGELOG.md).
   - Am Ende des Updates v0.2 Walkthrough-Video und interaktive Karte neu erzeugen (STAND.md Z.112). Das ist nicht Teil dieser Arbeit.

---------------------------------------------------------------------------------------------------
## 10. Risiken und Gegenmaßnahmen

| Risiko | Gegenmaßnahme |
|---|---|
| Teppich auf Ebene 1 überschreibt A2-Tafel (im Prototyp passiert) | Teppiche immer Ebene 0 (R9) |
| Stern-Oberteile mitten im Raum erzeugen begehbares „Dahinter“ (tote Zelle im Prototyp) | nur an Wandlinien (R6); R2 fängt den Rest |
| Figur schneidet Gang ab (Prototyp) | Spots zählen als Hindernis (E4, R2, R4) |
| Wirt nur über die Theke erreichbar, Walkthrough bricht | R4: offenes Ende und Zu-Fuß-Prüfung in t_innen |
| reach_game akzeptierte 2-Felder-Ansprache ohne Theke | Flag-Prüfung (2.8) |
| Formschritt ändert das Bild aller Räume | Haltepunkt 1, Kontaktbogen, compare_game |
| Größere Gasthäuser: fixe Koordinaten in Tests | t_house aus „Ausgang“, compare_game neue Stellen; t_story nutzt Ereignisorte (bleibt) |
| Alte Spielstände in umgebauten Räumen | versionId-Hash + InnenSicher.js |
| Event-IDs verschieben sich | neue Ereignisse nur hinten (R14); Reihenfolge der town_plans-Aufrufe nicht ändern |
| Seeds ändern sich bei neuer Reihenfolge | Seed aus Ort+Name (E6) |
| Flags erst nach fixTilesets gültig | `flags()` liest lazy |
| A4-Oberseiten in Innenräumen begehbar | keine Flag-Änderung; Kennzahl „A4 begehbar = 0“ in reach_game/t_innen |
| Klang-Gruppe ändert dieselben Dateien | Siehe Abstimmung unten |
| Zu voll, Wege eng | Lückenfüller nur bis maxSq; Türgang und Ansprechfelder reserviert; Map-Guide 9.8 als Maß; Bilder ansehen |

**Abstimmung mit der Klang-Gruppe:**
- Gemeinsame Stellen: towns.mjs Z.97 (emptyMap: wir ergänzen `note`, sie ggf. `bgm`/`bgs`), gen_world.mjs (wir: Prüfung und versionId), plugins.js (beide hängen an).
- Wir schreiben Ebene 5 nicht.
- Raumtyp kommt aus `interiorIndex` (`type`, `variant`) und `<Raum:…>`.
- Die Empore liegt auf derselben Karte, Gasthaus-Geräusche gelten dort mit.

---------------------------------------------------------------------------------------------------
## 11. Abnahmekriterien
- gen_world, check.mjs, check_innen.mjs (0 FEHLER), reach_game --welt (0 Probleme, A4 begehbar 0, tote Felder 0 in Innenräumen) und t_innen (79/79, 24 Theken ok + zu Fuß, Emporen Kanten 0 + Gehtest) sind grün.
- t_story, t_house für alle 8 Orte und walkthrough --test ohne Abbruch. compare_game Innenräume 100 % gleich.
- Kennzahlen:

  | Raumart | Mitte objektfrei | größtes leeres Quadrat |
  |---|---|---|
  | Wohnhaus/Laden/Schmiede | ≤ 65 % | ≤ 2×2 |
  | Ältestenhaus | ≤ 70 % | ≤ 3×3 |
  | Gasthaus-Erdgeschoss | ≤ 72 % | ≤ 3×3 |

  Dazu Nordwand ≥ 60 % belegt und je Raum ≥ 1 Untersuchen.
- 5 Emporen und 2 Podeste vorhanden, jede nur über ihre Treppe erreichbar. Brüstung lückenlos, Blick von oben ins Erdgeschoss mit Figuren.
- Kein Raum gleicht einem anderen (Hash Ebenen 1–3). Wohnhäuser eines Ortes haben verschiedene Archetypen. Zelte haben Zeltwände.
- Karten-IDs 31–109, Hausnamen, Angebote und bestehende Event-IDs unverändert. Kein BGM/BGS, keine Regionen gesetzt. tileset_fix.mjs unverändert.


## Betroffene Dateien

- C:\Claude\RPG Maker\RPG Maker MV\Open-World-RPG\Werkzeuge\world\interiors.mjs
- C:\Claude\RPG Maker\RPG Maker MV\Open-World-RPG\Werkzeuge\world\interior_kit.mjs
- C:\Claude\RPG Maker\RPG Maker MV\Open-World-RPG\Werkzeuge\world\interior_parts.mjs
- C:\Claude\RPG Maker\RPG Maker MV\Open-World-RPG\Werkzeuge\world\check_innen.mjs
- C:\Claude\RPG Maker\RPG Maker MV\Open-World-RPG\Werkzeuge\world\t_innen.cjs
- C:\Claude\RPG Maker\RPG Maker MV\Open-World-RPG\Werkzeuge\world\towns.mjs
- C:\Claude\RPG Maker\RPG Maker MV\Open-World-RPG\Werkzeuge\world\house_content.mjs
- C:\Claude\RPG Maker\RPG Maker MV\Open-World-RPG\Werkzeuge\world\town_plans3.mjs
- C:\Claude\RPG Maker\RPG Maker MV\Open-World-RPG\Werkzeuge\world\gen_world.mjs
- C:\Claude\RPG Maker\RPG Maker MV\Open-World-RPG\Werkzeuge\world\reach_game.cjs
- C:\Claude\RPG Maker\RPG Maker MV\Open-World-RPG\Werkzeuge\world\check.mjs
- C:\Claude\RPG Maker\RPG Maker MV\Open-World-RPG\Werkzeuge\world\t_house.cjs
- C:\Claude\RPG Maker\RPG Maker MV\Open-World-RPG\Werkzeuge\world\walkthrough.cjs
- C:\Claude\RPG Maker\RPG Maker MV\Open-World-RPG\Werkzeuge\karte\compare_game.cjs
- C:\Claude\RPG Maker\RPG Maker MV\Open-World-RPG\Projekt\js\plugins\InnenSicher.js
- C:\Claude\RPG Maker\RPG Maker MV\Open-World-RPG\Projekt\js\plugins.js
- C:\Claude\RPG Maker\RPG Maker MV\Open-World-RPG\STAND.md
- C:\Claude\RPG Maker\RPG Maker MV\Open-World-RPG\README.md
- C:\Claude\RPG Maker\RPG Maker MV\Open-World-RPG\CHANGELOG.md
