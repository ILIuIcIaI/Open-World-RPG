# Ausarbeitung innen 1

_Aus dem Planungsablauf vom 24./25.11.2026 (Workflow wf_cacac79f-234, nur gelesen, nichts geändert). Dient als Grundlage für die Umsetzung von Update v0.2._

# Spezifikation „Gemütliche Innenräume mit Galerie“ (Update v0.2, Punkt 4 + zweites Stockwerk aus Punkt 3)

Blickwinkel: Gemütlichkeit zuerst. Jeder Raum soll wirken wie von Hand eingerichtet: volle Raummitte (Teppiche, Tische mit Stühlen, Pflanzen, Kisten, Feuerstelle), Gasthäuser mit Galerie (Treppe, Geländer, Blick hinunter), je Volk ein eigener Stil.
Grundlage: Code-Stand vom 24.11.2026 sowie ein Referenz-Prototyp im Scratchpad (Abschnitt 14). Der Prototyp wurde stumm mit dem echten MV-Tilemap-Code gerendert und ohne Änderung am Projekt geprüft.

---------------------------------------------------------------------
## 0. Kurzfassung
1. **Neuer Raum-Baukasten `interior_kit.mjs`:** Jede Möbel-Platzierung wird sofort mit der echten MV-Begehbarkeit geprüft. Dabei gilt:
   - Es entstehen keine abgeschnittenen Taschen.
   - Jede Figur, Truhe und jedes untersuchbare Objekt hat einen erreichbaren Nachbarn.
   - Verletzt eine Platzierung diese Regeln, wird sie zurückgenommen. Deshalb darf die Mitte jetzt voll werden.
2. **Autotile-Formen wie im Editor** für alle Innenräume:
   - Teppiche bekommen Ränder, Theken eine Vorderkante.
   - Decken bekommen Rahmen, Wände an Treppen eine Kante.
   - Dazu kommen Editor-Schatten auf Ebene 4.
3. **Stil je Volk** (Wand, Decke, Boden, Teppiche, Möbel, Deko, Licht), dazu ein Thema je Gebäude (Bäckerin, Kräuterfrau, Waffenhändler …). Wohnhäuser richten sich nach ihrem Angebot (Aufgabe, Truhe, Hinweis, Dienst), die Einrichtung erzählt also etwas.
4. **Alle 8 Gasthäuser** werden 21×17 groß und bekommen eine Galerie (Obergeschoss auf derselben Karte):
   - Holz- oder Steintreppe, Geländer, Schlafplätze oben
   - eine Brüstung zum Hinunterschauen (die Kamera fährt in die Gaststube hinunter)
   - eine Galerie-Truhe
   - darunter Schank, Kaminecke, Bühne, Wasserbecken oder Feuerstelle, je nach Volk
5. **Leben im Raum:** Kaminfeuer, Kerzen, Laternen und Feuerschalen als Deko-Events, eine Katze am Kamin, sitzende Gäste und Bewohner.
6. **Was gleich bleibt:**
   - keine neuen Karten, Karten-IDs 31–109 bleiben
   - keine Änderung an Kachel-Flags (tileset_fix.mjs bleibt), keine neuen Assets
   - Hausnamen, Angebotsreihenfolge sowie Event-IDs von Ausgang und Figuren bleiben gleich
7. **Prüfungen:**
   - reach_game wird schärfer: Theke-Flag, Taschen, begehbare Wand.
   - check.mjs prüft zusätzlich „Ankunft auf Figur“.
   - Neu sind ein Node-Test aller Raumtypen, ein stummer Galerie-Spieltest und Bilder aller 79 Räume.

---------------------------------------------------------------------
## 1. Abnahmekriterien (messbar)

### Begriffe
- **Bodenfeld:** Ebene 0 ist kein A4 (ID < 5888) und keine A5-Treppe (1600–1623); der Randring gehört nicht dazu.
- **Leer:** Ebene 1, 2 und 3 sind 0 und auf dem Feld steht kein Event.
- **Mitte:** x 3..W-4, y 4..H-3.

### Kriterien
1. **Node-Test:** `node interiors_test.mjs` ist grün für alle Typen × 8 Völker × Themen × Varianten 0..11. Es gibt kein `errors`, keine Tasche und keinen Pflichtfehler.
2. **Nach `node gen_world.mjs`:**
   - `node check.mjs` meldet „Keine Probleme gefunden.“
   - `node reach_game.cjs --welt` meldet 0 Probleme, auch mit den neuen Prüfungen TASCHE, WAND und Theke.
3. **Dichte** (gemessen auf den erzeugten Karten):

   | Raumtyp | leer gesamt | Mitte leer |
   |---|---|---|
   | Wohnhaus | ≤ 45 % | ≤ 40 % |
   | Gasthaus, Laden, Schmiede, Halle | ≤ 50 % | ≤ 45 % |

   - Zum Vergleich heute: Map031 65 %/60 %, Map033 70 %/71 %, Map035 61 %/46 %.
   - Jeder Raum hat erreichbare Bodenfelder ≥ 30 % (nicht zugestellt).
4. **Ausstattung je Raum:**
   - mindestens 1 Untersuchen-Event (Gasthaus und Halle: mindestens 2)
   - mindestens 2 Wanddekos (Gasthaus: mindestens 4)
   - mindestens 1 Licht- oder Feuer-Event
   - ein Teppich (außer Lager und Schmiede)
5. **Kacheln:** Mehrteilige Objekte sind vollständig (Liste 5.4). Verbotene Kacheln (5.4) kommen nicht vor.
6. **Gasthaus:**
   - Die Galerie ist nur über die Treppe erreichbar, von unten und von der Seite nicht betretbar.
   - Das Geländer hat nur an der Treppe eine Lücke.
   - Das Event „Untersuchen: Brüstung“ fährt die Kamera hinunter und zurück.
   - Der Wirt ist über die Theke (Feld dazwischen mit Theke-Flag) und von der Seite (Thekendurchgang) ansprechbar.
7. **Abwechslung:**
   - Je Ort haben keine zwei Wohnhäuser dieselbe Kombination aus Vorlage und Spiegelung.
   - Keine zwei Gasthäuser sind gleich gebaut (Tabelle 5.7).
8. **Stumme Spieltests:**
   - t_house läuft für alle 8 Orte ohne „(nicht erreichbar!)“.
   - t_galerie besteht 8/8.
   - `walkthrough.cjs --test` läuft durch.
9. **Behobene Altmängel:**
   - schwebendes Kistenoberteil B226
   - Stuhllehne B177 ohne Sitz
   - Schwerter von Fenstern überschrieben
   - Ruinenbett B86/B94
   - Zelte mit Steinwand
   - wald = moor identisch
   - alle Gasthäuser, Läden, Schmieden und Hallen gleich
10. **Unverändert:** Karten-IDs, Hausnamen, Angebotszuteilung (ORDER) und die IDs von Ausgang und Figur-Events.

---------------------------------------------------------------------
## 2. Grundentscheidungen (mit Begründung)

### 2.1 Galerie auf derselben Karte statt eigener Obergeschoss-Karte
- Nur so sieht man von oben die echte Gaststube mit ihren Figuren; das ist der Nutzerwunsch „hinunterschauen“.
- Map-Guide 9.2 („ein Stockwerk = eine Karte“) zielt auf erkundbare Gebäude. Hier ist die Galerie eine Empore im selben Raum.
- Es entsteht keine neue Karte. Damit gibt es keine ID-Verschiebung, keinen Seed-Bruch und kein gebrochenes Klang-Mapping.
- Falls später echte Obergeschosse dazukommen: IDs 110–299 erst nach allen Orten vergeben, nie mitten in der Reihe.

### 2.2 Keine Flag-Änderung
Alle Teile der Galerie sind ohne Eingriff in die Flags richtig begehbar oder gesperrt (geprüft):

| Teil | Kachel | Begehbarkeit |
|---|---|---|
| Galerieboden | A2-Boden | frei |
| Kante | Geländer C224–C231 | voll gesperrt |
| offene Seite | senkrechtes Geländer C232–C251 | voll gesperrt |
| Front | A4-Wandfront (2 Reihen) | voll gesperrt |
| Treppe | A5 64–87, nur seitlich sperrend | links 0x02, Mitte frei, rechts 0x04 |

- Die Bühne (Kreuzweg) ist reine Deko: A4 119 als Oberseite und 127 als Front bleiben gesperrt.
- `tileset_fix.mjs` bleibt unverändert.

### 2.3 Formen für Innenräume
- Neu ist `Room.shape()` für Ebene 0 und 1, wie `World.shapeAll`.
- Ein Nachbar außerhalb der Karte zählt als „gleich“.
- Ebene 0 wird zusätzlich nach Stockwerk gruppiert (Schlüssel = Art + 1000·Stockwerk).
- Am Bild geprüft (siehe Abschnitt 14):
  - Deckenrahmen
  - Teppichränder
  - Vorderkante von Theke und Langtisch (rpg_core zeichnet sie aus der Form)
  - Wandkanten an der Treppe
  - Türlücke
- **Schatten wie im Editor:** Ebene 4 = 5 (linke Hälfte) auf jedem Nicht-A4-Feld, dessen linker und links-oberer Nachbar A4 ist. Abschaltbar je Stil (Zelte: aus).

### 2.4 Baukasten mit eingebauter Prüfung
- `Room.put()` setzt ein Teil, ruft `valid()` auf und nimmt das Teil bei einem Verstoß zurück.
- `valid()` ist eine Breitensuche mit MV-checkPassage über Ebene 3..0. Stern-Kacheln werden übersprungen, Events „wie Figuren“ sperren.
- Pflichtteile probieren Kandidatenpositionen. Scheitern alle, landet der Fall in `room.errors`, und gen_world bricht mit Meldung ab.
- Optionale Teile werden still verworfen und in `room.log` vermerkt.

### 2.5 Zufall
- Seed = FNV-1a über „Ort:Name“ statt Karten-ID.
- Die Vorlage kommt aus einem Zähler je Ort und Typ. Das garantiert Abwechslung und hängt nicht von IDs ab.

### 2.6 Event-IDs stabil
Zusatz-Events des Raums (Deko, Untersuchen, Tier, Galerie-Truhe) hängt `TownPainter.finishRooms()` erst nach dem Ortsskript an. Ausgang (ID 1) und Figuren behalten so ihre IDs, und Selbstschalter in Spielständen stimmen weiter.

### 2.7 Abgrenzung zur Klang-Gruppe
- interiors schreibt nie Ebene 5 und nie bgm/bgs.
- In towns.mjs kommt nur eine neue Zeile `map.note = room.note;` nach dem `emptyMap`-Aufruf. Der Aufruf selbst bleibt unangetastet.
- **Notiz-Tags** (MV legt sie in `$dataMap.meta` ab):

  | Tag | Wann |
  |---|---|
  | `<Innen:home|inn|shop|smith|elder>` | immer |
  | `<Volk:gruen …>` | immer |
  | `<Galerie:6>` | Gasthaus, Wert = Geländerreihe |
  | `<Kamin:x,y>` | Feuerstelle, auch mehrfach als `x,y;x,y` |

- Zusätzlich gibt es `room.anchors` (kamin, theke, buehne, galerie) für WeltKlang. Eine Zuordnung nach Karten-ID gibt es nicht.
- **Vor dem Umbau** towns.mjs, interiors.mjs, lib.mjs und events.mjs mit dem Stand dieser Spezifikation vergleichen. Fremde Änderungen der Klang-Gruppe übernehmen, nicht überschreiben.

---------------------------------------------------------------------
## 3. Dateien

### Neu (Werkzeuge/world)
| Datei | Inhalt |
|---|---|
| `interior_kit.mjs` | Raum-Baukasten (Abschnitt 4) |
| `interior_style.mjs` | Daten: Völker, Themen, Ensembles, Texte, Gasthauspläne (Abschnitt 5) |
| `interiors_test.mjs` | Node-Test aller Raumtypen (Abschnitt 9.1) |
| `t_galerie.cjs` | stummer Spieltest der Galerien (Abschnitt 9.2) |

### Neu (Werkzeuge/karte)
- `innen_bilder.cjs`: Bilder aller Innenräume (Abschnitt 9.3)

### Ändern
| Datei | Änderung |
|---|---|
| `Werkzeuge/world/interiors.mjs` | Neubau (Abschnitt 6) |
| `towns.mjs`, `town_cozy.mjs`, `house_content.mjs`, `town_plans3.mjs` | Einbau (Abschnitt 7) |
| `reach_game.cjs`, `check.mjs`, `t_house.cjs`, `walkthrough.cjs` | Prüfwerkzeuge (Abschnitt 8) |
| `Werkzeuge/karte/extract.cjs` | 2 Zeilen |
| `STAND.md`, `CHANGELOG.md`, `README.md` | Doku |

### Erzeugt
- `Projekt/data/Map031–Map109.json`, nur über gen_world, nie von Hand.

### Nicht anfassen
- tileset_fix.mjs, lib.mjs, Dungeons, Welt
- events.mjs (außer Kür 1)
- plugins.js (außer Kür 2)

---------------------------------------------------------------------
## 4. `interior_kit.mjs` (neu, vollständig)

```js
// Raum-Baukasten fuer Innenraeume: Raster, gepruefte Platzierung (echte MV-Begehbarkeit), Autotile-Formen, Schatten, Spiegeln, Events.
import { tiles } from './mcp.mjs';
import { rng } from './lib.mjs';
import { loadFlags } from './reach.mjs';
import * as E from './events.mjs';

export const AT = (k, s = 0) => tiles.autotileId(k, s);
export const B = i => i, C = i => 256 + i, A5 = i => 1536 + i;
const isAuto = id => id >= 2048;
let FLAGS = null; export const flags = () => FLAGS || (FLAGS = loadFlags(3));   // nach fixTilesets() (gen_world.mjs Z. 8)
export function hashSeed(str) { let h = 2166136261; for (const ch of str) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
const DX = { 2: 0, 4: -1, 6: 1, 8: 0 }, DY = { 2: 1, 4: 0, 6: 0, 8: -1 }, REV = { 2: 8, 4: 6, 6: 4, 8: 2 }, BIT = { 2: 1, 4: 2, 6: 4, 8: 8 };
const NEED_NEIGHBOR = new Set(['figur', 'truhe', 'untersuchen']);

export class Room {
  constructor(W, H, seed) {
    this.W = W; this.H = H; this.data = new Array(W * H * 6).fill(0); this.r = rng(seed);
    this.level = new Uint8Array(W * H);            // 0 Erdgeschoss, 1 Galerie
    this.reserved = new Map();                     // "x,y" -> 'tuer'|'weg'|'treppe'|'figur'|'truhe'|'untersuchen'
    this.evBlock = new Set();                      // Events "wie Figuren" (Figuren, Truhen, Deko auf freiem Boden)
    this.events = []; this.spots = {}; this.anchors = { kamin: [] }; this.errors = []; this.log = [];
    this.entry = null; this.exit = null; this.doorX = Math.floor(W / 2); this.schatten = true;
  }
  k(x, y) { return x + ',' + y; }
  in(x, y) { return x >= 0 && y >= 0 && x < this.W && y < this.H; }
  get(x, y, z) { return this.in(x, y) ? this.data[(z * this.H + y) * this.W + x] : 0; }
  set(x, y, z, id) { if (this.in(x, y)) this.data[(z * this.H + y) * this.W + x] = id; }
  pick(a) { return a[Math.floor(this.r() * a.length)]; }
  chance(p) { return this.r() < p; }
  passBit(x, y, bit) {                              // wie Game_Map.checkPassage
    const F = flags();
    for (let z = 3; z >= 0; z--) { const f = F[this.get(x, y, z)] || 0; if (f & 0x10) continue; if ((f & bit) === 0) return true; if ((f & bit) === bit) return false; }
    return false;
  }
  canMove(x, y, d) { const x2 = x + DX[d], y2 = y + DY[d]; return this.in(x2, y2) && this.passBit(x, y, BIT[d]) && this.passBit(x2, y2, BIT[REV[d]]) && !this.evBlock.has(this.k(x2, y2)); }
  walkable(x, y) { return !this.evBlock.has(this.k(x, y)) && [2, 4, 6, 8].some(d => this.passBit(x, y, BIT[d])); }
  bfs(sx, sy) {
    const seen = new Uint8Array(this.W * this.H), q = [[sx, sy]]; seen[sy * this.W + sx] = 1;
    for (let h = 0; h < q.length; h++) { const [x, y] = q[h]; for (const d of [2, 4, 6, 8]) { if (!this.canMove(x, y, d)) continue; const x2 = x + DX[d], y2 = y + DY[d], i = y2 * this.W + x2; if (!seen[i]) { seen[i] = 1; q.push([x2, y2]); } } }
    return seen;
  }
  valid() {
    if (!this.entry) return { ok: true };
    const W = this.W, seen = this.bfs(this.entry.x, this.entry.y);
    for (let y = 0; y < this.H; y++) for (let x = 0; x < W; x++) if (this.walkable(x, y) && !seen[y * W + x]) return { ok: false, why: `Tasche ${x},${y}` };
    for (const [key, why] of this.reserved) {
      const [x, y] = key.split(',').map(Number);
      if (NEED_NEIGHBOR.has(why)) { if (![2, 4, 6, 8].some(d => { const nx = x + DX[d], ny = y + DY[d]; return this.in(nx, ny) && seen[ny * W + nx]; })) return { ok: false, why: `${why} ${x},${y} ohne Nachbarn` }; }
      else if (!seen[y * W + x]) return { ok: false, why: `${why} ${x},${y} unerreichbar` };
    }
    return { ok: true, seen };
  }
  used(x, y) { return !!(this.get(x, y, 2) || this.get(x, y, 3)) || this.evBlock.has(this.k(x, y)) || !!(flags()[this.get(x, y, 1)] & 0x80); }
  isFree(x, y) { return this.in(x, y) && !this.reserved.has(this.k(x, y)) && !this.used(x, y) && this.walkable(x, y); }
  reserve(x, y, why) { this.reserved.set(this.k(x, y), why); }
  // cells [{x,y,z,id}], need [[x,y]] muessen frei sein, l1free [[x,y]] Ebene 1 leer (A2-Tische nie auf Teppich)
  put(cells, need, { optional = true, name = '', l1free = [] } = {}) {
    for (const [x, y] of need) if (!this.isFree(x, y)) return this.fail(optional, name, `${x},${y} belegt`);
    for (const [x, y] of l1free) if (this.get(x, y, 1)) return this.fail(optional, name, `${x},${y} Teppich`);
    const old = cells.map(c => [c.x, c.y, c.z, this.get(c.x, c.y, c.z)]);
    for (const c of cells) this.set(c.x, c.y, c.z, c.id);
    const v = this.valid();
    if (!v.ok) { for (const [x, y, z, id] of old.reverse()) this.set(x, y, z, id); return this.fail(optional, name, v.why); }
    return true;
  }
  fail(optional, name, why) { (optional ? this.log : this.errors).push(`${name}: ${why}`); return false; }
  // Pflichtteil: Kandidaten der Reihe nach, erster Erfolg gewinnt
  tryPlaces(name, cands, fn, optional = false) { for (const c of cands) if (fn(...c)) return c; if (!optional) this.errors.push(`${name}: kein Platz`); return null; }
  // Plaetze fuer Figuren/Truhen (Event sperrt, braucht erreichbaren Nachbarn)
  spot(name, x, y, dir = 2, extra = {}) {
    if (!this.isFree(x, y) && !(this.walkable(x, y) && this.get(x, y, 2) && !this.reserved.has(this.k(x, y)))) return false;   // auch Sitz/Hocker erlaubt
    const why = /^(chest|chest2|galerieTruhe)$/.test(name) ? 'truhe' : 'figur';
    this.reserve(x, y, why); this.evBlock.add(this.k(x, y));
    const v = this.valid(); if (!v.ok) { this.reserved.delete(this.k(x, y)); this.evBlock.delete(this.k(x, y)); return false; }
    this.spots[name] = { x, y, dir, ...extra }; return true;
  }
  event(e, { block = true, reserveAs = null } = {}) {
    if (block) this.evBlock.add(this.k(e.x, e.y)); if (reserveAs) this.reserve(e.x, e.y, reserveAs);
    const v = this.valid(); if (!v.ok) { this.evBlock.delete(this.k(e.x, e.y)); if (reserveAs) this.reserved.delete(this.k(e.x, e.y)); this.log.push(`${e.name}: ${v.why}`); return false; }
    this.events.push(e); return true;
  }
  shape() {
    const { W, H } = this;
    for (let z = 0; z < 2; z++) {
      const key = new Int32Array(W * H).fill(-1);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const id = this.get(x, y, z); if (isAuto(id)) key[y * W + x] = tiles.autotileKind(id) + (z === 0 ? 1000 * this.level[y * W + x] : 0); }
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const kk = key[y * W + x]; if (kk < 0) continue; const kind = tiles.autotileKind(this.get(x, y, z));
        const same = (dx, dy) => { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) return true; return key[ny * W + nx] === kk; };
        this.set(x, y, z, AT(kind, tiles.computeShape(tiles.tableType(kind), same)));
      }
    }
  }
  shadows() {
    if (!this.schatten) return; const a4 = (x, y) => this.get(x, y, 0) >= 5888;
    for (let y = 1; y < this.H; y++) for (let x = 1; x < this.W; x++) if (!a4(x, y) && a4(x - 1, y) && a4(x - 1, y - 1)) this.set(x, y, 4, 5);
  }
  // Waagrecht spiegeln (vor shape()/shadows()): Kacheln, Stockwerk, Reservierungen, Events, Plaetze, Anker
  mirror() {
    const { W, H } = this, d = this.data.slice(), lv = this.level.slice(), fx = x => W - 1 - x, fd = v => v === 4 ? 6 : v === 6 ? 4 : v;
    for (let z = 0; z < 6; z++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const id = d[(z * H + y) * W + fx(x)]; this.data[(z * H + y) * W + x] = MIRROR[id] ?? id; }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) this.level[y * W + x] = lv[y * W + fx(x)];
    const mk = k => { const [x, y] = k.split(',').map(Number); return fx(x) + ',' + y; };
    this.reserved = new Map([...this.reserved].map(([k, v]) => [mk(k), v])); this.evBlock = new Set([...this.evBlock].map(mk));
    for (const e of this.events) { e.x = fx(e.x); for (const p of e.pages) p.image.direction = fd(p.image.direction); }
    for (const s of Object.values(this.spots)) { s.x = fx(s.x); s.dir = fd(s.dir); }
    const mp = p => p && (p.x = fx(p.x)); this.anchors.kamin.forEach(mp); mp(this.anchors.theke); mp(this.anchors.buehne);
    if (this.anchors.galerie) { const g = this.anchors.galerie; [g.x0, g.x1] = [fx(g.x1), fx(g.x0)]; }
  }
}
// Spiegel-Tabelle: Rand-/Endstuecke und Haelften mehrbreiter Objekte tauschen (Pixel werden nicht gespiegelt, Haelften schon)
export const MIRROR = {};
const swap = (a, b) => { MIRROR[a] = b; MIRROR[b] = a; };
[[224, 226], [228, 230], [232, 233], [240, 241], [248, 249], [234, 235], [242, 243], [250, 251], [236, 237], [244, 245], [252, 253], [238, 239], [246, 247], [254, 255],
 [184, 186], [192, 194], [213, 215], [221, 223]].forEach(([a, b]) => swap(C(a), C(b)));
[[81, 82], [89, 90], [65, 66], [73, 74], [70, 71], [78, 79], [164, 165], [128, 130], [136, 138], [101, 103], [109, 111], [117, 119], [125, 127], [178, 180], [186, 188], [181, 183], [189, 191]].forEach(([a, b]) => swap(B(a), B(b)));
[[64, 66], [68, 70], [72, 74], [76, 78], [80, 82], [84, 86]].forEach(([a, b]) => swap(A5(a), A5(b)));
```

### Bausteine (ebenfalls in interior_kit.mjs exportieren, alle über `R.put`, Rückgabe true/false)
- `wall(R, x, y0, tops[], bottoms[], name, opt)`
  - Möbel an einer Front: oben (y0-1, Ebene 2), unten (y0, Ebene 2). `need` = Bodenzellen.
  - Scheitert, wenn (x+i, y0-1, Ebene 2) schon belegt ist (Fenster, Bild).
  - Gilt für die Nordwand (y0 = 3) und für die Galeriefront (y0 = railY + 3).
- `low(R, x, y, id, name, opt)`: einteilig, Ebene 2.
- `tall(R, x, y, top, bottom, name, opt)`: frei stehend, beide Teile auf dem Boden.
- `windowAt(R, x, top, bottom)` und `decoAt(R, x, y, id)`
  - Nur auf Wandfront (y 1/2 bzw. railY+1/railY+2) und nur, wenn das Feld leer ist.
  - Keine Prüfung nötig, die Front ist gesperrt.
- `rug(R, x0, y0, w, h, kind)`: Ebene 1, nur wo Ebene 1 leer ist, auch auf reservierten Wegen (sperrt nicht).
- `roundGroup(R, cx, cy, V, { chair = !!V.stuhl, stools = 2, dish, opt })`
  - Tisch V.tisch (cx, cy), Geschirr auf Ebene 3.
  - Stuhl: Lehne (cx, cy-2), Sitz (cx, cy-1).
  - Hocker (cx±1, cy).
- `longTable(R, x0, y, w, V, { top: 'stuhl'|'hocker'|null, bottom: 'hocker'|null, dishes, opt })`
  - A2 V.tischArt auf Ebene 1 mit `l1free`.
  - Geschirr auf Ebene 2.
  - Sitzplätze oben (Stuhl: Lehne y-2, Sitz y-1) bzw. unten.
- `counter(R, x0, x1, y, kind, goods)`: A2 auf Ebene 1, Pflicht, Ware auf Ebene 2.
- `light(R, x, y, art, name)`
  - Deko-Event ohne Befehle: `E.ev(x, y, 'Deko: ' + name, E.page({ image: { name, index, dir, pattern: 1 }, priority: 1, stepAnime, walkAnime: false, dirFix: true }))`.
  - Mit `R.event(e, { block: true })`. Arten siehe 5.2.
- `untersuchen(R, x, y, name, lines, zugang)`
  - `E.ev(x, y, 'Untersuchen: ' + name, E.page({ list: E.text(lines), priority: 1 }))`.
  - Priorität 1 ist nötig, sonst lässt sich das Event vor gesperrten Möbeln nicht auslösen.
  - Reserviert als 'untersuchen'. `zugang` [x,y] wird zusätzlich als 'weg' reserviert, wenn angegeben.
- `tier(R, x, y, lines)`
  - Katze: `E.ev(x, y, 'Tier', E.page({ image: { name: 'Nature', index: 1, dir: 2 }, priority: 1, list: [E.se('Cat', 60), E.balloon(0, 4), ...E.text(lines)] }))`.
  - Reserviert als 'figur'.
  - Name „Tier“, damit die Karte (extract.cjs) sie als Tier zeigt.
- `galerieTruhe(R, x, y, inhalt, label)`: `E.chest(x, y, inhalt, label)`, Platz über `R.spot('galerieTruhe', …)`.

---------------------------------------------------------------------
## 5. `interior_style.mjs` (neu, Daten)

### 5.1 Völker (`VOLK`)
Kachel-Schreibweise:
- B(n) = n, C(n) = 256+n, A5(n) = 1536+n.
- A2- und A4-Werte sind Art-Nummern. Hülle = { top, face, floor | floorA5 }.

| Volk | Hüllen (Variante 0/1/2) | Teppiche | Tisch / Langtisch / Theke | Stuhl / Hocker | Betten | Kamin | Fenster |
|---|---|---|---|---|---|---|---|
| gruen | {99,107,24} {99,107,16} {98,106,24} | 27, 18 | B96 / 23 / 23 | [B176,B184] / B104 | [84,92] [80,88] | [131,139] | [17,25] [32,40] |
| meer | {116,124,16} {98,106,16} {116,124,24} | 34, 43 | B97 / 39 / 31 | [176,184] / B104 | [80,88] [84,92] | [132,140] | [32,40] [16,24] |
| wald | {97,105,24} {97,105,16} {98,106,24} | 38 (Moos), 19 | B96 / 23 / 23 | [176,184] / B104 | [83,91] [84,92] | [131,139] | [17,25] [16,24] |
| berg | {80,88,25} {101,109,33} {80,88,33} | 42, 35 | B97 / 31 / 31 | [177,185] / B104 | [83,91] [80,88] | [131,139] | [16,24] |
| sand | {115,123,32} {115,123,floorA5 53}; Zelt {118,126,floorA5 53} | 42, 26, 35 | B98, B99 / 39 / 39 | – / B105 (Sitzkissen) | [84,92], Doppel | – | [33,41] |
| nord | {99,104,24} {97,105,24} {99,104,16} | 43, 19 | B96 / 31 / 31 | [177,185] / B104 | [80,88] [83,91] | [133,139→141] | [16,24] |
| moor | {98,106,24} {97,105,16} {98,106,16} | 19, 38; Flecken A2 30 | B203 / 23 / 23 | – / B104 | [83,91] | [131,139] | [16,24] |
| kreuz | {113,121,16} {82,90,16} {113,121,24} | 42, 18, 43 | B98 / 39 / 31 | [176,184] / B105 | [84,92], Doppel | [132,140] | [145,153] (Vorhang), [32,40] |

Hinweise zur Tabelle:
- **nord, Kamin:** Eisenkamin = [133,141].
- **Zelt:** gilt für Namen mit „zelt“ (Basarzelt, Klingenzelt, Zelt der Sippenmutter).
- **Doppelbett:** [81,82]/[89,90].
- **Schatten:** aus nur bei Zelten.

Weitere Felder je Volk:

**gruen**
- bilder [B174,B175,B166,B167]
- wand [C137,C136,B162]
- pflanzen [C86,C85,C84,B108]
- seite [B48,B116,B49,B56]
- regale [[64,72],[52,60],[51,59],[69,77]]
- ensembles [vorrat, ernte, holz]
- geschirr [C35,C24,C44,C0,C37]
- klein [C104,C105,C106,C96]
- licht kerze, wandlicht fackel
- galerie { boden 16, front 104, treppe 64, gelaender holz }

**meer**
- bilder [B166,B167,B175], karte B164/B165
- wand [B162,C136]
- pflanzen [C87,C84]
- seite [B209,B56,B49,B217]
- regale [[52,60],[54,62],[55,63],[64,72]]
- ensembles [fischer, netz, vorrat]
- geschirr [C32,C39,C24,C12,C8]
- klein [C122,C123,C104,C96]
- licht laterne, wandlicht wandlampe
- galerie { boden 16, front 106, treppe 68, gelaender holz }

**wald**
- bilder [B174,B166]
- wand [C137,C136]
- pflanzen [C85,C86,C87,C84,B108]
- seite [B121,B48,B209,B116]
- regale [[68,76],[64,72],[69,77]]
- ensembles [kraeuter, holz, ernte]
- geschirr [C35,C46,C24,C44]
- klein [C104,C105,C99,C100]
- licht laterne, wandlicht laterne
- galerie { boden 24, front 105, treppe 64, gelaender holz }

**berg**
- bilder [B192,B193,B194,C138], wandteppich B134/B142
- wand [C131,C138,B192]
- pflanzen [C87]
- seite [B209,B219,B210,B57]
- regale [[67,75],[51,59],[50,58]]
- ensembles [bier, bergbau, vorrat]
- geschirr [C20,C36,C16,C33]
- klein [C121,C122,C96,C92]
- licht kerze, wandlicht fackel, halle feuerschale
- galerie { boden 25, front 88, treppe 72, gelaender stein }

**sand**
- bilder [B134/B142 als 2-teilig, B145/B153 Vorhang]
- wand [B162]
- pflanzen [C87,C84]
- seite [B200,B201,B49]
- regale [[52,60],[66,74]→nur als Paar 65/66]
- ensembles [krug, basar, gewuerz]
- geschirr [C46,C35,C24,C0]
- klein [C96,C97,C84,C125]
- licht wandlampe, wandlicht wandlampe
- galerie { boden 32, front 123, treppe 68, gelaender stein }

**nord**
- bilder [C139,C138,C131,C132], wandteppich B134/B142
- wand [C139,C140,C141]
- pflanzen [C87]
- seite [B56,B57,B209,B210]
- regale [[67,75],[51,59],[50,58]]
- ensembles [jagd, vorrat, bier]
- geschirr [C20,C36,C16,C33]
- klein [C96,C97,C122,C92]
- licht kerze, wandlicht fackel, halle feuerschale
- galerie { boden 24, front 105, treppe 64, gelaender holz }

**moor**
- bilder [B162]
- wand [C137,C136,C135]
- pflanzen [C86,C87]
- seite [B208,B217,B121,B209]
- regale [[68,76],[64,72]]
- ensembles [bottich, netz, kraeuter]
- geschirr [C32,C53,C47,C24]
- klein [C104,C105,C99,C122]
- licht kerzenstock, wandlicht laterne
- galerie { boden 16, front 106, treppe 64, gelaender holz }

**kreuz**
- bilder [B172,B173,B166,B167], karte B164/B165, uhr
- wand [B162,C136]
- pflanzen [C84,C87,C85]
- seite [B49,B116,B48]
- regale [[51,59],[52,60]], Paar [70/71,78/79]
- ensembles [ware, kontor, vorrat]
- geschirr [C40,C37,C38,C8]
- klein [C92,C93,C94,C118]
- licht kerze, wandlicht wandlampe
- galerie { boden 16, front 90, treppe 80 (Teppichtreppe), gelaender stein }

Hüllenwahl: Variante = variant % Anzahl. Damit sind wald und moor nicht mehr gleich.

### 5.2 Geländer, Treppen, Licht

**Geländer**

| Satz | quer [links, Mitte, rechts, einzeln] | senkrecht links [oben, Mitte, unten] | senkrecht rechts [oben, Mitte, unten] |
|---|---|---|---|
| holz | C224, C225, C226, C227 | C232, C240, C248 | C233, C241, C249 |
| stein | C228, C229, C230, C231 | C234, C242, C250 | C235, C243, C251 |

**Treppe (A5-Index)**
- 2 breit: links = t, rechts = t+2. Einzelstück = t+3.
- Werte: holz 64, weiß 68, grau 72, Fels 76, Teppich 80.

**Licht** (Deko-Events, alle Priorität 1, stepAnime an, außer kerzenstock)

| Name | Bild | Einsatz |
|---|---|---|
| kaminfeuer | !Flame Index 2, Blick 2 | Holzscheite mit Flamme |
| essenfeuer | !Flame 4/2 | Schmiede |
| eisfeuer | !Flame 5/2 | blaue Flamme |
| grossfeuer | !Flame 3/2 | Feuerstelle |
| kerze | !Flame 0/8 | Leuchter auf Tisch |
| leuchter | !Flame 1/6 | Standleuchter |
| laterne | !Flame 1/4 | – |
| fackel | !Flame 0/2 | an der Wandfront |
| wandlampe | !Flame 0/6 | – |
| kerzenstock | !Flame 1/8, pattern 2, stepAnime aus | – |
| feuerschale | !Other2 Index 7, Blick 2 | 48×96, 2 Felder hoch, nur auf freiem Boden |

### 5.3 Ensembles (Ecken)
- Zellen relativ zur Ecke links unten (1,H-2): [dx, dy, id]. Für rechts unten wird dx gespiegelt (x = W-2-dx).
- Gesetzt als ein `R.put`.

| Name | Zellen |
|---|---|
| vorrat | [0,0,B209] [1,0,B248] [0,-1,C105] |
| ernte | [0,0,B232] [1,0,B240] [0,-1,C106] |
| holz | [0,0,B223] [1,0,C104] |
| fischer | [0,0,B217] [1,0,C122] [0,-1,B209] |
| netz | [0,0,C123] [1,0,C104] [0,-1,B224] |
| kraeuter | [0,0,C87] [1,0,C104] [0,-1,C86] |
| bier | [0,0,B209] [1,0,B210] [0,-1,B209] |
| bergbau | [0,0,B219] [1,0,C121] [0,-1,C122] |
| krug | [0,0,B200] [1,0,B201] [0,-1,C84] |
| basar | [0,0,C108] [1,0,C109] [0,-1,C110] |
| gewuerz | [0,0,C96] [1,0,C97] [0,-1,C104] |
| jagd | [0,0,C147] [1,0,B219] [0,-1,C122] |
| bottich | [0,0,B217] [1,0,B208] [0,-1,B218] |
| ware | [0,0,B224] [1,0,B225] [0,-1,C92] |
| kontor | [0,0,C200] [1,0,C202] [0,-1,C93] |
| spielzeug | [0,0,C112] [1,0,C116] [0,-1,C113] |

### 5.4 Katalogregeln
Mehrteilig, immer vollständig (Map-Guide 9.4):

**Senkrecht (oben → unten, +8)**
- Schränke und Regale: B50–B55 → B58–B63, B64–B71 → B72–B79
- Betten: B80–B84 → B88–B92
- Klavier und Orgel: B101–B103 → B109–B111, B117–B119 → B125–B127
- Kamine: B128–B133 → B136–B141
- Wandteppich und Vorhänge: B134 → B142, B144–B147 → B152–B155
- Uhr, Spiegel, Stühle, Thron: B160 → B168, B161 → B169, B176/B177 → B184/B185, B178–B183 → B186–B191
- Kistenstapel und Säcke: B226/B227 → B234/B235, B242/B243 → B250/B251
- Fenster: B16–B18 → B24–B26, B32–B35 → B40–B43
- C-Blatt: C168–C175 → C176–C183, C184–C187 → C192–C195

**Waagrecht (Paare / Dreier)**
- B81+B82 / B89+B90 (Doppelbett)
- B65+B66 / B73+B74 (Krämerregal A, 2 breit)
- B70+B71 / B78+B79 (Bücherregal B, 2 breit, im Prototyp sichtbar)
- B164+B165 (Weltkarte)
- B128–B130 / B136–B138 (großer Kamin)
- B101–B103 / B109–B111 (Klavier)
- B117–B119 / B125–B127 (Orgel)
- C184–C186 / C192–C194 (Altar)

**Verboten (Test 9.1)**

| Kacheln | Grund |
|---|---|
| B85, B93 | Strohbett begehbar |
| B86, B94 | Ruinenbett |
| B135, B143, B148–B151, B156–B159, B163, B171, B202, B207, B215, B220–B222 | Ruinen |
| B228–B239 | Risse |
| B244–B255 | Gitter |
| C188–C207 | Zierpfeiler, Fuß begehbar |
| B226 ohne B234 darunter | – |
| B176/B177 ohne Sitz B184/B185 darunter | – |

Erlaubt ist B223 (als Brennholz).

**Ebenen**
- A2-Tische und Theken nie auf Teppich, beide liegen auf Ebene 1.
- Geschirr C0–C55 nur über Tischen: über B-Tischen auf Ebene 3, über A2-Tischen auf Ebene 2.

### 5.5 Themen

**NAME_THEME** (Name → Thema)

| Gruppe | Name | Thema |
|---|---|---|
| Wohnhaus | Jorins Elternhaus | familie |
| Wohnhaus | Hof Sonnenfeld | hof |
| Wohnhaus | Miras Haus | heilerin |
| Wohnhaus | Stallmeisterhaus | stall |
| Laden | Krämerladen | kraemer |
| Laden | Fischmarkt und Vorräte | fisch |
| Laden | Kräuterhütte | kraeuter |
| Laden | Basarzelt | basar |
| Laden | Pelzhandel | pelz |
| Laden | Vorratslager | lager |
| Laden | Sumpfkräuter | hexe |
| Laden | Handelskontor | kontor |
| Schmiede | Schmiede | schmiede |
| Schmiede | Werft und Waffen | werft |
| Schmiede | Stabschnitzer | schnitzer |
| Schmiede | Große Schmiede | grossschmiede |
| Schmiede | Klingenzelt | klingen |
| Schmiede | Eisschmiede | eisschmiede |
| Schmiede | Reusenmacher | reusen |
| Schmiede | Waffenhändler | waffen |
| Halle | Haus der Ältesten | aelteste |
| Halle | Haus der Baumhüterin | baumhueterin |
| Halle | Zelt der Sippenmutter | sippenmutter |
| Halle | Haus des Wachthauptmanns | wache |
| Halle | Halle des Steinrats | steinrat |
| Halle | Hütte der Moormutter | moormutter |

**Wohnhaus-Themen** (aus dem Angebot über `furnish.peek()`, Abschnitt 7.3)

| Thema | A-Modul | Mitte / Extras | Bewohner | Untersuchen |
|---|---|---|---|---|
| auftrag:27 (Honig/Bäckerin) | Brotregal B64/B72 | Langtisch mit C44, C37, Ensemble vorrat | am Herd, Blick 8 | Brotregal |
| auftrag:4 (Gegengift) | Medizinregal B68/B76 | – | – | Regal |
| auftrag:9 (Wanderbrot) | Truhe B57 | Ensemble gewuerz, Seil C122 | – | „Gepackt für eine lange Reise.“ |
| auftrag:3 (Manatrank) | Bücherregal B69/B77 | Tisch mit C60 und C102, Kerze | – | Bücher: „Zaubersprüche für Anfänger …“ |
| auftrag:8 (Feuerbombe) | große Kiste B243/B251 | Ensemble bergbau | – | – |
| auftrag:1 (3 Heiltränke, Kinder) | Schrank B50/B58 | Spielecke: Ensemble spielzeug + Teppich 19 | – | Stoffbär |
| truhe | Schild B192 (y1) über niedriger Truhe B57 | Truhen-Spot in einer Nische y3 | – | Schild „Viele Kerben …“ |
| hinweis | Weltkarte B164/B165 (y1, braucht (x+1,1) frei, sonst B175) | Ensemble gewuerz | – | Karte |
| heilen | Medizinregal | Tisch mit C99/C100 | vor dem Regal, Blick 8 | Kräuter |
| lehre | Rüstungsständer C160 | Lesecke: Sessel + B100 + C64 + Kerze | im Sessel, sitzt, Blick 2 | Rüstung |
| tausch | Medizinregal | Tisch mit C111, C102, C103 | – | Laborgerät |
| koch | Geschirrschrank B52/B60 | Langtisch mit C33, C36, C44, Ensembles vorrat und holz | am Herd, Blick 8 | Herd |
| familie | Vorlage H3/H6 (mit Doppelbett), Holzschwert C128 an der Wand | Langtisch | am Herd | Jorins Bett: „Dein Bett. Unter dem Kissen liegt das Holzschwert, das du als Kind geschnitzt hast.“ |
| hof | Vorratsregal B64/B72 | Ensembles ernte ×2, Teppich 19, chest2 in einer Ecke | – | – |
| heilerin | Medizinregal | Tisch mit C99, viele Pflanzen | – | – |
| stall | – | Ensembles bottich und holz, Teppich 19, Seile C122/C123 | – | – |

Wenn in der Spalte „Bewohner“ nichts steht, sitzt der Bewohner am Tisch: auf dem Stuhlsitz (Blick 2, sitzt) oder auf dem Hocker (Blick zum Tisch).

### 5.6 Texte
Auswahl je Volk, sonst `default`. Jeder Eintrag ist ein Zeilen-Array für E.text.

| Objekt | Text |
|---|---|
| regal | default „Ordentlich gestapeltes Geschirr und ein Glas Honig.“ |
| | wald „Gläser mit Beeren, Pilzen und Harz, sauber beschriftet.“ |
| | sand „Gewürze: Pfeffer, Zimt und Wüstensalz.“ |
| | meer „Muscheln, Glasperlen und ein Buddelschiff.“ |
| | berg „Erzbrocken, jeder mit Fundort beschriftet.“ |
| | nord „Räucherfleisch, Talglichter und Wollsocken.“ |
| | moor „Eingelegte Kröten? Nein, zum Glück nur Gurken.“ |
| | kreuz „Waren aus allen Ländern, jede mit Preisschild.“ |
| buecher | „Alte Chroniken der sechs Völker.“ / „Ein Lesezeichen steckt bei: Die Siegel und der Schattenturm.“ |
| chronik | „Die Chronik der sechs Völker.“ / „Eine Seite ist mit einem Band markiert: Die Siegel.“ |
| kamin | default „Das Feuer knistert. Du wärmst dir kurz die Hände.“ |
| | nord „Im Rauch hängt Räucherfleisch. Ohne Räucherfleisch kein Winter.“ |
| | moor „Torf brennt lange und warm.“ |
| | berg „Die Glut ist so heiß, dass man darin Eisen biegen könnte.“ |
| herd | default „Im Topf blubbert ein Eintopf. Es riecht nach Kräutern.“ |
| | moor „Im Topf blubbert etwas Grünes. Lieber nicht probieren.“ |
| fass | default „Ein Fass Apfelmost. Es riecht süß.“ |
| | berg „Bergbier. So stark, dass Steine weinen.“ |
| | nord „Met. Er wärmt bis in die Zehen.“ |
| | meer „Salzheringe, fest eingelegt.“ |
| | sand „Wasser. Hier kostbarer als Gold.“ |
| | moor „Torfschnaps. Riecht nach Rauch und Moor.“ |
| | wald „Holunderwein, leicht und süß.“ |
| | kreuz „Wein aus allen Ecken des Kontinents.“ |
| schrank | „Sonntagskleider, ein Wintermantel und ganz unten Kinderschuhe.“ |
| karte | „Eine Karte des Kontinents. Jemand hat die Wege mit Kohle nachgezogen.“ |
| uhr | „Tick, tack. Die Uhr geht ein paar Minuten nach.“ |
| spielzeug | „Ein abgeliebter Stoffbär mit nur einem Knopfauge.“ |
| kraeuter | „Getrocknete Kräuter: Kamille, Salbei und etwas, das du nicht kennst.“ |
| amboss | „Der Amboss ist noch warm.“ / „Daneben liegt ein halb geschmiedetes Hufeisen.“ |
| waffen | „Gut geölte Klingen. Besser nicht anfassen.“ |
| ruestung | „Verbeult, aber blank geputzt. Sie hat schon viele Kämpfe gesehen.“ |
| becken | „Klares Wasser. Ein paar Blätter treiben darauf.“ |
| bett | „Frisch bezogen. Es duftet nach Lavendel.“ |

**aushang** (je Ort, 2 Zeilen)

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
| meer | „Unten riecht es nach Räucheraal und Salz.“ / „Ein Matrose summt ein Lied von den drei Inseln.“ |
| wald | „Zwischen Moos und Laternen summt unten jemand ein Lied.“ / „Ranken hängen vom Geländer.“ |
| berg | „Unten stoßen Bergleute mit schweren Krügen an.“ / „Die Feuerschalen tauchen alles in rotes Licht.“ |
| sand | „Unten plätschert das Becken.“ / „Der Duft von Minztee steigt herauf.“ |
| nord | „Von oben siehst du das Feuer in der Mitte der Halle.“ / „Rauch zieht durch das Dachloch hinaus in die Kälte.“ |
| moor | „Unten blubbert ein Kessel.“ / „Jemand erzählt von Irrlichtern über dem Wasser.“ |
| kreuz | „Unten spielt der Barde, an den Tischen wird gefeilscht.“ / „Hier oben ist es ruhiger.“ |

### 5.7 Gasthaus-Plan je Volk (`INN_PLAN`)

| Volk / Ort | Layout | Spiegeln | Treppe sX | Hohe Seite bzw. Mitte | Geländer | Treppe A5 |
|---|---|---|---|---|---|---|
| gruen Lindenfeld „Zur Linde“ | B | nein | 17 | kamin | holz | 64 |
| meer Möwenkap „Zum Anker“ | B | ja (Treppe dann x 2–3) | 17 | kamin + Seekarte B164/B165 | holz | 68 |
| wald Sylvenheim „Moosbett“ | A | – | 9 | kamin | holz | 64 |
| berg Felsenhall „Zum Amboss“ | A | – | 16 | kamin + 2 Feuerschalen | stein | 72 |
| sand Oase Sahir Karawanserei | B | nein | 17 | becken | stein | 68 |
| nord Frostwacht „Zum Bären“ | A | – | 3 | feuerstelle | holz | 64 |
| moor Moorwinkel Pfahlschänke | B | ja | 17 | herd | holz | 64 |
| kreuz Kreuzweg Großes Rasthaus | B | ja | 17 | buehne (guest2 = Bühnenplatz) | stein | 80 |

Galerie-Truhe je Stufe:

| Volk | Stufe | Inhalt |
|---|---|---|
| gruen | 0 | 2 Heiltränke |
| meer, kreuz | 1 | 2 Manatränke |
| wald | 2 | Großer Heiltrank |
| berg, moor | 3 | 2 Feuerbomben |
| sand | 4 | 2 Große Heiltränke |
| nord | 5 | Phönixfeder |

Die IDs stammen aus ids.mjs (IT).

---------------------------------------------------------------------
## 6. `interiors.mjs` (Neubau)

### 6.1 Signatur und Ablauf
```js
export function buildInterior(type, styleName, seed, { name = '', town = '', outerW = 6, theme = null, variant = 0 } = {})
```
1. **Größe:**
   - inn 21×17
   - shop, smith, elder 15×11
   - home: 15×11 bei outerW ≥ 6, sonst 13×10
   - doorX = (W-1)/2. Weil W ungerade ist, bleibt die Tür beim Spiegeln in der Mitte.
2. **Stil:**
   - V = VOLK[styleName] || VOLK.gruen.
   - Hülle = Zelt, wenn /zelt/i.test(name), sonst V.huelle[variant % n].
   - R.schatten = !Zelt.
3. **Thema:** T = theme || NAME_THEME[name] || null.
4. **Hülle bauen:**
   - Rand = A4 top.
   - y 1–2 = A4 face.
   - Rest Boden: A2 floor oder A5 floorA5.
   - Türlücke (doorX, H-1) = Boden.
5. **Ein- und Ausgang:**
   - entry = (doorX, H-2), exit = (doorX, H-1).
   - Reserviere (doorX, H-3..H-1) als 'tuer'.
   - R.entry setzen, ab jetzt prüft put().
6. **Typ-Planer** im logischen Koordinatensystem (6.2–6.5). Die Pflichtteile kommen zuerst, die Spots direkt danach.
7. **Füll-Durchgänge** (6.6).
8. Bei Spiegeln (Vorlage oder Gasthausplan) `R.mirror()`, danach `R.shape()` und `R.shadows()`.
9. **Rückgabe** (6.7).

Bei Pflichtverstoß `R.errors` füllen. towns.mjs wirft dann einen Fehler (Abschnitt 7.1).

### 6.2 Wohnhaus

**Nordwand-Leiste:** Module von links ab x = 1, Boden y0 = 3, untere Front y = 2, obere Front y = 1. Die Summe der Breiten ist W-2 (bei 13×10 sind es 11, bei 15×11 sind es 13); als Assert prüfen.

| Code | Breite | Inhalt |
|---|---|---|
| B | 1 | Bett V.betten[variant % n] als wall (oben y2, unten y3); Bild auf y1 mit 50 % |
| D | 2 | Doppelbett B81/B82 über B89/B90 |
| n | 1 | Nachttisch B106 (y3) + Fenster V.fenster[0] (y1/y2) |
| F | 1 | Fenster V.fenster[variant % n] auf y1/y2, Boden frei |
| w | 1 | Wandbild V.bilder (y1), Boden frei |
| T | 1 | Wandteppich B134/B142 (y1/y2), nur berg/nord/sand/kreuz, sonst wie w |
| K | 1 | Kamin V.kamin (Volk ohne Kamin → wie R) + Licht kaminfeuer auf (x,3) + C137 auf y1 (50 %); anchors.kamin += (x,3); Untersuchen kamin mit 50 % |
| G | 3 | großer Kamin B128–B130 (y2), B136–B138 (y3) + kaminfeuer auf (x+1,3) |
| R | 1 | Regal aus V.regale; die Paare B65/66 und B70/71 nur, wenn das nächste Modul ebenfalls R ist (dann beide Spalten) |
| S | 1 | Schrank aus [50,58], [51,59], [52,60] |
| U | 1 | Standuhr B160/B168 |
| k | 3 | Küche: B115 (x), B113 (x+1), B112 (x+2) auf y3; C136 auf (x,2), C137 auf (x+2,1); anchors.herd = (x+2,3) |
| t | 1 | niedrig aus V.seite |
| P | 1 | Pflanze V.pflanzen + Bild y1 (50 %) |
| - | 1 | frei |
| A | 1 | Thema-Modul (5.5); fehlt A in der Vorlage, wird das erste R zu A |

**Vorlagen**

| Größe | Vorlagen |
|---|---|
| 13×10 | H1 'B n B w R K F k R', H2 'k F G R B n B', H3 'D n F K A F S R t P', H4 'S k F K A B n B -' |
| 15×11 | H5 'B n B F R G F k R', H6 'D n F A K w F k S t', H7 'S R F k K F A B n B P', H8 'k F R G w D n t' |

**Vorlagenwahl**
- s = hashSeed(town) % 4, i = variant + s.
- Vorlage = Liste[i % 4].
- spiegeln = ((⌊i / 4⌋ + s) % 2) === 1.
- Thema familie → H3 bzw. H6.
- Bei bis zu 8 Häusern gleicher Größe je Ort sind alle Kombinationen verschieden.

**Mitte** (Pflicht, Kandidaten in dieser Reihenfolge):
- Gruppe 'lang' bei Thema koch, familie, hof, auftrag:27 oder variant % 3 = 2, sonst 'rund'.
- **'rund':**
  - cx aus [doorX-3, doorX+3, doorX-2, doorX+2, doorX-4, doorX+4], nur 2..W-3.
  - cy aus [6, 5].
  - Teil: roundGroup, Geschirr aus V.geschirr.
  - Danach rug(V.teppich[variant % 2], cx-2..cx+2, cy-1..cy+1).
  - Fallback: ohne Stuhl, dann mit nur einem Hocker.
- **'lang':**
  - x0 aus [doorX-4, doorX+2, doorX-3, doorX+1], y aus [6, 5], Breite 3.
  - Oben Stühle auf x0 und x0+2 (Volk mit Stuhl), sonst 3 Hocker.
  - Unten 3 Hocker.
  - Geschirr auf x0 und x0+2.
  - Kein Teppich darunter.
- **Tischlicht:** V.licht auf der Tischmitte (rund: (cx,cy); lang: (x0+1,y)).
- **Bewohner-Spot** (Pflicht): nach Thema (5.5), sonst Stuhlsitz (Blick 2, sitzt) oder linker Hocker (Blick 6).
  - Platz vor dem Herd = (herdX, 4), Blick 8.
  - Fallback: jedes freie Feld neben dem Tisch, nicht in der Türspalte.
- **Truhe:** Spot 'chest' immer (Pflicht).
  - Bevorzugt die erste freie Nische (x,3) unter F, w oder -.
  - Sonst (1,5) bzw. (W-2,5).
  - Bei Thema hof zusätzlich 'chest2' auf (1,H-3) bzw. (W-2,H-3).
- **Kaminplatz** (wenn K oder G und frei):
  - Teppich 3×2 vor dem Kamin (fx-1..fx+1, 4..5).
  - Katze mit Text „Die Katze döst am Feuer und schnurrt.“: Wohnhaus 40 %, Gasthaus immer.
- **Zweite Insel**, nur bei 15×11, auf der Gegenseite der Hauptgruppe:
  - Lesecke: Sessel V.stuhl (Lehne y, Sitz y+1) + B100 oder B108 rechts daneben + Licht.
  - Oder die Thema-Insel (Spielecke, Kräutertisch …).

### 6.3 Gasthaus mit Galerie (21×17, doorX 10)
Gebaut wird im logischen Layout. Gespiegelt wird laut 5.7 erst am Ende.

#### Galerie, gemeinsam für A und B
- **Fläche:** Galerieboden auf x0..x1, y 3..railY (railY = 6). Kachel: V.galerie.boden (A2), level = 1.
- **Front:** x0..x1, y 7..8 mit V.galerie.front (A4).
- **Treppe:** x sX und sX+1, y 7..8.
  - A5(t) links, A5(t+2) rechts, Ebene 0.
  - Reserviert als 'treppe': (sX..sX+1, 4..6) oben und das Podest (sX..sX+1, 9) unten.
- **Geländerreihe y 6, Ebene 2:** Segmente zwischen den Lücken.
  - Länge 1 → Einzelstück (C227 bzw. C231).
  - Sonst erstes = links (C224 bzw. C228), letztes = rechts (C226 bzw. C230), dazwischen Mitte.
- **Offene Seite** (nur Layout B, Spalte x0):
  - (x0,3) senkrecht oben, (x0,4..5) senkrecht Mitte, jeweils Satz „links“.
  - (x0,6) ist der Segmentanfang (linkes Ende).
- **Brüstung:**
  - guest2-Spot auf der Galerie, y 5, Blick 2.
  - Untersuchen „Brüstung“ auf (guest2.x+2, 6); Zugang (guest2.x+2, 5) reserviert als 'weg'.
  - Liste:
    ```js
    [{ code: 204, params: [2, 4, 3] }, ...E.text(TEXTE.bruestung[volk]), E.script('$gameMap._scrollRest = 0; $gamePlayer.center($gamePlayer.x, $gamePlayer.y);')]
    ```
  - Die Karte fährt 4 Felder hinunter, Tempo 3. Nach dem Text springt die Kamera sicher zurück, auch wenn der Bildlauf noch läuft.
- **Galerie-Truhe:** Spot 'galerieTruhe' auf einer freien Nische y 3, als Event `E.chest` (5.7).
- **Wanddeko an der Galeriefront** (y 7/8), für die Gaststube:
  - Aushang B162 auf einer freien Frontspalte, dazu Untersuchen „Aushang“ (Zugang darunter als 'weg').
  - Ein wandlicht-Event daneben.
  - Je eine Volk-Wanddeko auf jeder dritten freien Frontspalte.
- **anchors.galerie** = { x0, x1, railY: 6 }; `note += <Galerie:6>`.

#### Layout B (Galerie rechts, hohe Seite links)
- **Galerie:** x0 8, x1 19, sX 17, offene Seite links.
- **Galerie-Nordwand** x 9..19, Vorlage 't B n B n B w S t - P'. Die Galerie-Truhe kommt auf (18,3).
- **Läufer:** V.teppich[1] auf (9..16, 4).
- **guest2:** (12,5); Brüstung auf (14,6).
- **Schank unter der Galerie:**
  - Regale mit wall(y0 = 9) auf x 9..13: [53,61], [54,62], [52,60], [55,63], [53,61].
  - Fässer B209 auf (14,9) und (15,9).
  - Theke counter(8, 14, 11, V.thekeArt, Ware aus V.geschirr auf x 8/10/12/14).
  - Wirt-Spot (11,10), Blick 2; anchors.theke.
  - Durchgänge (7,10), (7,11), (15,10), (15,11) reserviert als 'weg'.
- **Unter der Treppe:** (19,9) Fass, (19,10) Kiste.
- **Gaststube:**
  - Langtisch A2 (3..5, 13) mit Hockern oben (y 12) und unten (y 14).
  - Teppich V.teppich[0] auf (12..18, 12..15).
  - Runde Gruppen: (13,14) mit Stuhl, (17,13) mit Stuhl, (7,14) ohne Stuhl.
  - guest1-Spot auf dem Hocker (16,13), Blick 6, sitzt.
  - Licht auf (4,13) und (17,13).
- **Hohe Seite x 1..7, y 3..8:**

  | Variante | Inhalt |
  |---|---|
  | kamin | Fenster auf x 1 und 7 (y1/2). Großer Kamin x 3..5 mit kaminfeuer (4,3), anchors.kamin. Brennholz B223 (2,3), Pflanze (6,3). Teppich V.teppich[0] (2..6, 5..7). Sessel V.stuhl auf (2,4)+(2,5) und (6,4)+(6,5); ohne Stuhl B105. Blumentisch B108 (4,6). Katze (4,5). Untersuchen kamin auf (4,3), Zugang (4,4). meer: Seekarte B164/B165 auf (3,1),(4,1)? Bei Konflikt mit dem Kamin stattdessen auf der Galeriewand (15,1)+(16,1)… |
  | buehne | Oberseite A4 119 auf (2..6, 3..5), Front A4 127 auf (2..6, 6), beides Ebene 0 und gesperrt. Klavier B101–B103 auf (3..5,3), B109–B111 auf (3..5,4). Leuchter-Events (2,5) und (6,5). Vorhänge B145/B153 auf x 1 und 7. Bild B166 (4,1). Spot 'buehne' (4,7), Blick 2; in Kreuzweg spots.guest2 = buehne. anchors.buehne. |
  | becken | Wasser A1 10 auf (2..6, 5..6), gesperrt und animiert. Kissen B105 auf (2,7), (3,7), (5,7), (6,7). Krüge B200 (1,3) und B201 (7,3). Wandteppiche B134/B142 auf x 2 und 6. Fenster x 4. Wandlampe-Events an der Front. Untersuchen becken (4,5), Zugang (4,4). |
  | herd | Steinplatte A2 29 auf (4,5) mit kaminfeuer (4,5). Hocker (3,5), (5,5), (4,6). Bottiche B217 (2,3), B218 (6,3). Kräuter C137 auf (3,1) und (5,1). Aushang B162 (4,1). Teppich 19 auf (2..6, 4..7), ohne die Platte. Untersuchen kamin (4,5), Zugang (4,4). Schlammflecken A2 30 auf Ebene 1 neben der Tür (2–3 Felder). |

- Die Seekarte in Möwenkap kommt an die Galeriewand: (15,1) B164 und (16,1) B165, falls frei, sonst entfällt sie.

#### Layout A (Vollgalerie)
- **Galerie:** x0 1, x1 19, sX laut 5.7, keine offene Seite.
- **Galerie-Nordwand** x 1..19, Vorlage 'P B n B F t T S w B n B F t B n B t P'. Galerie-Truhe auf dem ersten t mit x ≥ 8, das nicht in sX..sX+1 liegt.
- **Läufer:** V.teppich[1] auf (2..18, 4), ohne die Treppenspalten.
- **guest2:** (sX < 10 ? 13 : 7, 5); Brüstung auf (guest2.x+2, 6).
- **Schank** auf der Seite gegenüber der Treppe:

  | Bedingung | Regale (y0 9) | Fässer | Theke y 11 | Wirt | Durchgänge |
  |---|---|---|---|---|---|
  | sX ≤ 9 | x 13..17 | (18,9), (19,9) | x 12..17 | (15,10) | (11, 10..11), (18, 10..11) |
  | sX ≥ 10 | x 3..7 | (1,9), (2,9) | x 2..8 | (5,10) | (1, 10..11), (9, 10..11) |

- **Mitte 'kamin'** (wald, berg):
  - Großer Kamin an der Front (wall y0 9) auf der Treppenseite, ohne Konflikt mit Podest und Schank: sX = 9 → x 4..6, sX = 16 → x 11..13.
  - kaminfeuer in der Mitte; Teppich 5×3 davor; Katze.
  - berg zusätzlich: Feuerschalen auf den zwei freien Bodenfeldern links und rechts neben dem Kamin, y 9.
- **Mitte 'feuerstelle'** (nord):
  - Steinpodest A2 29 auf (9..11, 12..14), grossfeuer-Event (10,13), anchors.kamin = (10,13).
  - Langtisch A2 31 (3..6, 12) mit Hockern (3..6, 11) und (3..6, 13).
  - Langtisch (14..17, 14) mit Hockern (14..17, 13) und (14..17, 15).
  - Feuerschalen (1,9) und (19,13).
  - Untersuchen kamin (10,13), Zugang (10,12) ist begehbares Podest.
- **Danach:** runde Gruppen aus [(13,14), (17,13), (4,14), (7,13), (16,11)], bis die Dichte erreicht ist.
- **guest1:** Hocker der ersten gültigen Gruppe, Blick zum Tisch, sitzt.

### 6.4 Laden und Schmiede (15×11, doorX 7, logisch, Thema aus NAME_THEME)

#### Laden
- **Nordwand:**
  - x 1..3: Regale links (Thema).
  - x 4: Fenster + niedrig (4,3).
  - x 5: Deko (5,1) + niedrig (5,3).
  - x 6 und x 8: Boden frei (Weg hinter dem Händler), Deko auf y1.
  - x 7: Pflicht 2-teilig hinter dem Händler, Standuhr B160/B168 oder Thema-Möbel. Sonst wird (7,3) eine Tasche, im Prototyp nachgewiesen.
  - x 9: Deko + niedrig.
  - x 10: Fenster + niedrig.
  - x 11..13: Regale rechts.
- Händler-Spot (7,4), Blick 2.
- Theke counter(3, 11, 5, Thema.theke || V.thekeArt, Ware auf x 3/5/7/9/11).
- Durchgänge (1..2, 4..5) und (12..13, 4..5) als 'weg'.
- **Kundenbereich:**
  - Läufer V.teppich[0] auf (6..8, 6..9).
  - Auslagen als A2-Tisch 2×1 mit Ware auf (3..4, 7) und (10..11, 7), oder das Thema-Mittelstück.
  - Seiten x 1 und x 13, y 6..8: Thema.seite.
  - Ecken: Thema.ensembles.
- Untersuchen auf (4,3), Zugang (4,4).

**Laden-Themen**

| Thema | Regale / Ausstattung | Theke-Ware | Auslage | Ensembles / Sonstiges |
|---|---|---|---|---|
| kraemer | [64,72], Paar 65/66 / [67,75], [68,76], [64,72] | C102, C104, C111, C99, C105 | C106, C107 / C104, C35 | vorrat, ernte |
| fisch | – | C32, C39, C12 | Wannen B217/B218 + Fässer | fischer, netz |
| kraeuter | Medizinregale [68,76] ×2, B121 niedrig | C99–C103 | Pflanzen | kraeuter |
| basar (Zelt) | statt Regalen Teppichrollen C108–C110 und Krüge B200/B201 | Schmuck C124–C127, Theke A2 39 | – | Teppiche 42 + 26 übereinander, Wandlampen |
| pelz | – | Hüte C155–C157 | Kleiderständer C164–C167 als Reihe | Kleider an der Wand C140–C143, Truhen B56/B57 |
| lager | – | Kisten C92–C95 | große Kisten B243/B251, Säcke B242/B250, Fässer | einfache Regale B120–B124 |
| hexe | Medizinregal | C99–C103 | Wahrsagetisch B107 mit Kristallkugel in der Mitte + Hocker | Krüge B121, Kräuter, Kerzen, Wanne B208 |
| kontor | – | Bücher C56/C64, Waage C111, Gold C200/C201 | – | Weltkarte B164/B165, Uhr, Kisten, Teppich 42 |

#### Schmiede
**Werkstatt links:**
- Schrott C151 (1,3).
- Esse x 2: B133/B141 + essenfeuer, Eisschmiede eisfeuer; anchors.kamin.
- Hämmer C146 (3,3).
- x 4: kleines Fenster [16,24] + Kohlesack C97 (4,3).
- Wandwaffen C131 (1,1), C129 (3,1), C130 (5,1).
- Amboss C148 (2,5) und C149 (3,5).
- Löschtrog C150 (1,6).
- Holz B223 (4,8).
- Untersuchen amboss (2,5), Zugang (2,4).

**Verkauf rechts:**
- Regal [67,75] auf x 9.
- Pflicht hinter dem Händler: Rüstungsständer C160 (10,3).
- Schwertständer C144 (11,3), C145 (12,3); Bögen C147 (13,3).
- Wand: B193 (9,1), B192 (10,1), C128 (11,1), C132 (12,1), C139 (13,2).
- Händler (10,4); Theke counter(8, 12, 5, 31, [C129, 0, C138, 0, C135]).
- Durchgänge (7, 4..5) und (13, 4..5).
- Rüstungen C161 (13,7), C162 (13,8).
- Waffentisch A2 31 auf (9..10, 7) mit C129/C135.
- Läufer (6..8, 6..9).
- Fackel an der Front (6,2).

**Schmiede-Themen**

| Thema | Änderung |
|---|---|
| schmiede | wie oben |
| werft | zusätzlich Ensembles netz und fischer; Holz B223 ×2 |
| schnitzer | statt Esse Werkbank C148 + Holz B223 ×2 + Speerlager C175/C183 (2-teilig, Nordwand); Pflanzen |
| grossschmiede | großer Kamin B128–B130 als zweite Esse + 2 Feuerschalen |
| klingen | Zelt-Hülle, Schwertlager C174/C182, Teppiche |
| eisschmiede | blaue Flamme |
| reusen | ohne Esse: Körbe C104–C107, Seile C122/C123, Wannen B217/B218, Fässer |
| waffen | ohne Esse: Lager C174/C182 und C175/C183 an der Nordwand, Rüstungsständer C160–C163 als Reihe, Wandwaffen |

### 6.5 Halle / Ältestenhaus (15×11, doorX 7, logisch)

**Grundplan**
- **Nordwand:**
  - (1) B69/B77, (2..3) Paar B70+B71 über B78+B79.
  - x 4: Fenster.
  - x 5..6: Weltkarte B164/B165 auf y1 über Truhe B57 (5,3) und Lesepult B100 + C60 auf Ebene 3 (6,3).
  - x 7: Kamin V.kamin + kaminfeuer.
  - x 8: Bild B172 (y1) + Pflanze (8,3).
  - x 9: Fenster.
  - x 10: Standuhr.
  - x 11..12: Doppelbett.
  - x 13: Nachttisch + Fenster.
- **Ratstisch:** A2 V.tischArt auf (5..9, 6), Ebene 2: C56, C60, C76, C72, C24.
  - Stühle (6,4)+(6,5) und (8,4)+(8,5).
  - Hocker (5,7) und (9,7).
  - Ältester-Spot (6,5), Blick 2, sitzt.
  - Untersuchen chronik (6,6), Zugang (6,7).
  - Kerze (9,6).
- **Sesselecke:** (2,5)+(2,6) mit Blumentisch B108 (3,6).
- **Teppich:** V.teppich[1] auf (11..13, 5..7).

Geprüft im Prototyp: gültig. Mit den Füll-Durchgängen wird die Dichte erreicht.

**Halle-Themen**

| Thema | Änderung |
|---|---|
| aelteste | Grundplan |
| baumhueterin | Bücherregale → [68,76] + B121, Karte → Pflanzen; runde Gruppe auf Moosteppich 38 statt Ratstisch; Becken A1 6 (Holzrand) 2×2 auf (11..12, 6..7); viele Pflanzen; Laternen |
| sippenmutter (Zelt) | kein Kamin; Wahrsagetisch B107 auf (7,6) mit Kissen B105 auf (6,6) und (8,6) (Spot auf (6,6), Blick 6, sitzt); Teppiche 42 groß und 26 klein übereinander; Krüge; Wandlampen; Wandteppiche |
| wache | Kartentisch A2 31 3×2 auf (6..8, 6..7) mit C76–C79; Spot (7,5), Blick 2; Rüstungsständer C160–C163 rechts; Lager C174/C182 und C175/C183 an der Nordwand statt Bücherregalen; Schilde |
| steinrat | Ratstisch A2 31 mit Stühlen [177,185]; Statuen C172/C180 an den Seitenwänden (2-teilig frei); Feuerschalen (1,8) und (13,8); Wandteppiche |
| moormutter | Wahrsagetisch B107 mit Hockern; Medizinregale, Krüge, Wanne B208, Kräuter, Kerzen, Schlammflecken |

### 6.6 Füll-Durchgänge (alle Typen, nach dem Plan, jeweils geprüft)
1. **Nischen y 3** (freies Feld zwischen zwei belegten): mit 60 % ein niedriges Teil aus V.seite, V.pflanzen oder V.klein.
2. **Seitenwände** x 1 und x W-2, y 4..H-3:
   - Jede zweite Zeile (Start 4 + variant % 2) bekommt ein Teil aus V.seite oder V.pflanzen.
   - Höchstens ein 2-teiliges Teil je Raum (Standuhr B160/B168 oder Spiegel B161/B169), wenn zwei Zeilen frei sind.
   - Bei Gasthäusern gilt das nur für die Gaststube y ≥ 9.
3. **Ecken unten** (1,H-2) und (W-2,H-2):
   - Zwei verschiedene Ensembles aus V.ensembles bzw. Thema.
   - Je ein Einzelstück auf (2..doorX-2, H-2) und (doorX+2..W-3, H-2) mit 50 %.
4. **Kleinkram:** bis zu 3 Teile aus V.klein auf Feldern mit mindestens 2 gesperrten Nachbarn (orthogonal). Nicht in der Türspalte ±1 ab y H-4.
5. **Wanddeko:**
   - Freie Wandspalten (y1 leer) bekommen mit 50 % Bild oder V.wand.
   - 2-teilige Fenster nur, wo y1 und y2 frei sind.
   - Gasthaus: mindestens 4 Wanddekos insgesamt.
6. **Nachfüllen**, solange die Dichteziele (Abschnitt 1) nicht erreicht sind, höchstens 8 Versuche:
   - (a) Teppich unter oder um bestehende B-Gruppen erweitern
   - (b) Pflanze oder Kleinkram neben einer Tischgruppe
   - (c) kleine Gruppe B100/B108 + Hocker auf einem freien 2×2-Feld
7. **Mindestausstattung sicherstellen:** Untersuchen-Events (Thema-Objekt, sonst regal, buecher, fass oder uhr an einem passenden Möbel mit erreichbarem Nachbarn) und Lichter.

Alle Zufallswerte kommen aus R.r. Kein Math.random.

### 6.7 Rückgabe
```js
{ type, width: W, height: H, data, entry, exit, spots, events, anchors, errors, log,
  note: `<Innen:${type}><Volk:${styleName}>` + (galerie ? '<Galerie:6>' : '') + (anchors.kamin.length ? `<Kamin:${anchors.kamin.map(p => p.x + ',' + p.y).join(';')}>` : '') }
```

**Pflicht-Spots**

| Typ | Spots |
|---|---|
| home | npc, chest (hof zusätzlich chest2) |
| inn | keeper, guest1, guest2, galerieTruhe |
| shop, smith | keeper |
| elder | npc |

- Spot = { x, y, dir, sitzt? }.
- Kein Spot liegt in der Türspalte oder auf dem Ankunftsfeld.

---------------------------------------------------------------------
## 7. Einbau in den Generator (genaue Änderungen)

### 7.1 `towns.mjs`
- **Import:** `import { hashSeed } from './interior_kit.mjs';`
- **Konstruktor:** `this.rooms = []; this.roomCount = {};`
- **`house({ …, theme = null })`:** Z. 95–97 werden zu
  ```js
  const id = nextMapId++;
  const variant = this.roomCount[type] = (this.roomCount[type] ?? -1) + 1;
  const room = buildInterior(type, this.st.inside, hashSeed(`${this.t.name}:${name}`), { name, town: this.t.name, outerW: w, theme, variant });
  if (room.errors.length) throw new Error(`Innenraum ${this.t.name}: ${name}: ${room.errors.join(' | ')}`);
  const map = emptyMap({ width: room.width, height: room.height, data: room.data, tilesetId: 3, displayName: name });   // Zeile unveraendert (Klang-Gruppe)
  map.note = room.note;
  ```
- **Nach Z. 105** (`H.mapId = id; …`): `this.rooms.push(H);`
- **`roomNpc`:**
  ```js
  const p = H.room.spots[spot] || H.room.entry;
  const e = E.npc(p.x, p.y, name, img, lines, { dir: p.dir || 2, ...opts });
  if (p.sitzt) e.note = '<Sitzt>';
  return this.addMapEvent(H.map, e);
  ```
- **Neu:** `finishRooms() { for (const H of this.rooms) for (const e of H.room.events) this.addMapEvent(H.map, e); }`
- **`apply()`:** nach `script.build(P, E, ctx);` die Zeile `P.finishRooms();` einfügen.

### 7.2 `town_cozy.mjs`, `place()` (Z. 56–57)
Zum Aufruf `P.house(...)` kommt `theme` dazu. Davor steht:
```js
const theme = spec.theme || (furnish && spec.npc && (spec.type || 'home') === 'home' ? furnish.peek() : null);
```
- Keinen zusätzlichen Aufruf von `r()` einbauen, sonst verschieben sich alle Dörfer.

### 7.3 `house_content.mjs`
- In `makeFurnisher` die Rückgabefunktion als `const fn = (H, spec) => {…}` benennen.
- Am Anfang von `fn`:
  ```js
  const p0 = H.room.spots.npc || H.room.entry;
  const face = { ...img, dir: p0.dir || 2 };
  ```
- Alle `{ ...img, dir: 2 }` durch `face` ersetzen (11 Stellen).
- Z. 87–88:
  ```js
  const e = E.ev(p0.x, p0.y, nm, pages);
  if (p0.sitzt) e.note = '<Sitzt>';
  P.roomEvent(H, e);
  ```
- Vor `return fn` ergänzen (zählt k nicht hoch):
  ```js
  fn.peek = () => {
    const t = ORDER[k % ORDER.length];
    return t === 'auftrag' ? 'auftrag:' + (!honeyUsed ? IT.honig : REQUESTS[req % REQUESTS.length][0]) : t;
  };
  ```
- Z. 60 bleibt; spots.chest ist jetzt immer gesetzt.

### 7.4 `town_plans3.mjs`
- **Z. 50–51:** `image: { ...img, dir: p.dir || 2 }` an beiden Stellen; bei `p.sitzt` dem Event `note '<Sitzt>'` geben.
- **Z. 86–94 (Berta):** `image: { ...P1(7), dir: elder.room.spots.npc.dir || 2 }` auf beiden Seiten; dazu `note '<Sitzt>'` (5. Parameter von E.ev).
- **Z. 108:**
  ```js
  const c = B_.farmE.room.spots.chest2;
  P.roomEvent(B_.farmE, E.chest(c.x, c.y, { item: IT.heiltrank, n: 2 }, '2 Heiltränke'));
  ```
- Hausnamen, `homesFor`, `ORDER` und Gästeliste bleiben unverändert.

---------------------------------------------------------------------
## 8. Prüfwerkzeuge anpassen

### 8.1 `reach_game.cjs`
- **In `makeMap`** ergänzen und `isCounter` mit zurückgeben:
  ```js
  const isCounter = (x, y) => valid(x, y) && [0, 1, 2, 3].some(z => (F[m.data[(z * H + y) * W + x]] & 0x80) !== 0);
  ```
- **Z. 93–94** ersetzen (wie `Game_Player.checkEventTriggerThere`):
  ```js
  if (!ok && p.trigger === 0 && p.priorityType === 1) ok = [2, 4, 6, 8].some(d => M.isCounter(ev.x - DX[d], ev.y - DY[d]) && reach(ev.x - 2 * DX[d], ev.y - 2 * DY[d]));
  ```
- **Nach der Event-Schleife**, nur für Innenräume 26 ≤ id < 300:
  - **TASCHE:** begehbare Felder (kein Blocker, mindestens eine Richtung passierbar) mit `!seen` → `problems++`, Ausgabe `TASCHE  <Name>: n Felder: x,y …`.
  - **WAND:** `seen` und Ebene 0 ≥ 5888 → `problems++`, Ausgabe `WAND …`.
- Dungeons zählen nur, ohne Fehler.

### 8.2 `check.mjs`
Nach Z. 33 ergänzen:
```js
const blk = t.events.find(o => o && o.x === x && o.y === y && o.pages.some(pg => pg.priorityType === 1 && !pg.through));
if (blk) problems.push(`Ankunft auf Figur/Objekt (${blk.name}) ${mid} ${x},${y}: ${where}`);
```

### 8.3 `t_house.cjs`
- **Z. 12:** `reserveTransfer(id, 0, 0, 8, 2)`, nach dem Laden:
  ```js
  var a = $gameMap.events().filter(function(e){ return e.event().name === 'Ausgang'; })[0];
  $gamePlayer.locate(a.x, a.y - 1);
  ```
- **Z. 15:** nur Events mit Befehlen, also `&& e.page() && e.list().length > 1`.

### 8.4 `walkthrough.cjs`
- `localEvents()`: im Objekt `cmd: !!p && p.list.length > 1` ergänzen.
- `visit()`: `if (!e.cmd) continue;`. Deko-Events haben keine Befehle und werden übersprungen. Untersuchen-Events und Katzen haben laut Baukasten immer einen erreichbaren Nachbarn.

### 8.5 `karte/extract.cjs`, `classify()`
Vor `if (anyImg) return 'npc';` einfügen:
```js
if (/^Deko:/.test(n)) return 'object';
if (/^Untersuchen:/.test(n)) return 'sign';
```

---------------------------------------------------------------------
## 9. Neue Tests

### 9.1 `Werkzeuge/world/interiors_test.mjs` (Node, ohne Browser)

**Aufruf**
- `node interiors_test.mjs`: synthetisch, schnell.
- `node interiors_test.mjs --karten`: prüft die erzeugten Map031–109 inkl. Events.

**Synthetischer Teil**
- Für jeden Typ in [home (outerW 4 und 6), inn, shop, smith, elder] × 8 Völker × Thema-Liste (Wohnhaus: alle aus 5.5 + null; sonst die Namen aus NAME_THEME bzw. INN_PLAN) × variant 0..11 → `buildInterior`.
- Je Raum prüfen:
  1. `errors` ist leer.
  2. Ein neuer `Room` aus `data` und Events erfüllt `valid()`: keine Tasche, alle Spots, Truhen und Untersuchen mit erreichbarem Nachbarn.
  3. Dichte gemäß Abschnitt 1, erreichbar ≥ 30 %.
  4. Mehrteilige Objekte sind vollständig; Tabellen 5.4 für senkrecht/waagrecht in beide Richtungen.
  5. Keine verbotenen Kacheln.
  6. Ebene 5 ist überall 0; Ebene 4 ∈ {0, 5}.
  7. Formen idempotent: `shape()` erneut ausführen ergibt dieselben Daten.
  8. Pflicht-Spots vorhanden, nicht in der Türspalte, ≠ entry, Kachel darunter begehbar.
  9. Gasthaus:
     - Galeriezelle (y ≤ 5, level 1) erreichbar.
     - Jede Geländerzelle gesperrt.
     - Treppe erreichbar.
     - Brüstung vorhanden.
     - Wirt: (kx, ky+1) mit Theke-Flag und (kx, ky+2) erreichbar.
     - Mindestens ein seitlicher Nachbar des Wirts erreichbar.
  10. Mindestens N Untersuchen- und Licht-Events, mindestens 2 bzw. 4 Wanddekos.
  11. Determinismus: zweimal bauen ergibt gleiches JSON.
  12. Je (Ort, Größe): Kombination (Vorlage, Spiegel) verschieden für variant 0..7.

**Ausgabe**
- Tabelle je Typ und Volk: min/max „leer“ und „Mitte leer“.
- Exit-Code 1 bei Fehlern.

### 9.2 `Werkzeuge/world/t_galerie.cjs` (stumm, über smoke.cjs)
```js
// Galerie-Test: in jedem Gasthaus mit <Galerie> zu Fuss die Treppe hinauf, an der Bruestung hinunterschauen, Kanten pruefen.
// Aufruf: node smoke.cjs http://127.0.0.1:8400/index.html <ordner> ./t_galerie.cjs
module.exports = async ({ ev, key, shot, sleep }) => {
  const busy = () => ev('$gameMessage.isBusy() || $gameMap.isEventRunning() || $gamePlayer.isTransferring() || SceneManager._scene.constructor !== Scene_Map || !SceneManager._scene._mapLoaded');
  const idle = async () => { for (let i = 0; i < 300 && await busy(); i++) await sleep(50); };
  const J = async js => JSON.parse(await ev(`JSON.stringify((function(){ ${js} })())`));
  const ids = await J('return $dataMapInfos.filter(function(m){ return m && m.id >= 26 && m.id < 300; }).map(function(m){ return m.id; });');
  let n = 0, good = 0;
  for (const id of ids) {
    await ev(`$gamePlayer.reserveTransfer(${id}, 0, 0, 2, 2); true`); await idle(); await sleep(250);
    const info = await J(`var g = $dataMap.meta && $dataMap.meta.Galerie; if (!g) return null;
      var f = function(nm){ return $gameMap.events().filter(function(e){ return e.event().name === nm; })[0]; }, a = f('Ausgang'), b = f('Untersuchen: Brüstung');
      return { name: $dataMap.displayName, railY: +g, ax: a.x, ay: a.y, bx: b ? b.x : -1, by: b ? b.y : -1 };`);
    if (!info) continue; n++;
    const errs = [];
    await ev(`$gamePlayer.locate(${info.ax}, ${info.ay - 1}); true`);
    const path = info.bx < 0 ? null : await J(`var sx = $gamePlayer.x, sy = $gamePlayer.y, tx = ${info.bx}, ty = ${info.by - 1}, prev = {}, q = [[sx, sy]], D = [[2,0,1],[4,-1,0],[6,1,0],[8,0,-1]]; prev[sx + ',' + sy] = null;
      while (q.length) { var c = q.shift(); if (c[0] === tx && c[1] === ty) break;
        for (var i = 0; i < 4; i++) { var d = D[i], nx = c[0] + d[1], ny = c[1] + d[2], k = nx + ',' + ny; if (k in prev) continue;
          if (!$gameMap.isValid(nx, ny) || !$gameMap.isPassable(c[0], c[1], d[0]) || !$gameMap.isPassable(nx, ny, 10 - d[0])) continue;
          if ($gameMap.eventsXyNt(nx, ny).some(function(e){ return e.isNormalPriority(); })) continue;
          prev[k] = [c[0], c[1], d[0]]; q.push([nx, ny]); } }
      if (!((tx + ',' + ty) in prev)) return null; var out = [], k2 = tx + ',' + ty;
      while (prev[k2]) { out.unshift(prev[k2][2]); k2 = prev[k2][0] + ',' + prev[k2][1]; } return out;`);
    if (!path) errs.push('kein Weg zur Brüstung');
    else {
      for (const d of path) {
        await ev(`$gamePlayer.moveStraight(${d}); true`);
        for (let i = 0; i < 40 && await ev('$gamePlayer.isMoving()'); i++) await sleep(25);
        if (!(await ev('$gamePlayer.isMovementSucceeded()'))) { errs.push('Schritt blockiert'); break; }
      }
      const pos = await J('return [$gamePlayer.x, $gamePlayer.y];');
      if (pos[1] >= info.railY) errs.push(`nicht auf der Galerie (${pos})`);
      const dy0 = await ev('$gameMap.displayY()');
      await ev('$gamePlayer.setDirection(2); true'); await key('Enter'); await sleep(1200);
      const msg = await ev('$gameMessage.isBusy()'), dy1 = await ev('$gameMap.displayY()');
      await shot(`galerie-${id}.png`);
      for (let i = 0; i < 10 && await busy(); i++) { await key('Enter'); await sleep(250); }
      const dy2 = await ev('$gameMap.displayY()');
      if (!msg) errs.push('kein Brüstungstext'); if (!(dy1 > dy0)) errs.push('Kamera fährt nicht hinunter'); if (Math.abs(dy2 - dy0) > 0.01) errs.push('Kamera nicht zurück');
    }
    const leak = await J(`var r = [], Y = ${info.railY};
      for (var x = 1; x < $gameMap.width() - 1; x++) { var t = $gameMap.tileId(x, Y, 2); if (t >= 480 && t <= 487 && $gameMap.isPassable(x, Y - 1, 2) && $gameMap.isPassable(x, Y, 8)) r.push('Geländer ' + x); }
      for (var y = 3; y < Y; y++) for (var x2 = 1; x2 < $gameMap.width() - 1; x2++) { var t2 = $gameMap.tileId(x2, y, 2);
        if (t2 >= 488 && t2 <= 511 && ($gameMap.isPassable(x2, y, 4) || $gameMap.isPassable(x2, y, 6))) r.push('Pfosten ' + x2 + ',' + y); }
      return r;`);
    errs.push(...leak);
    console.log(`  ${errs.length ? 'FEHLER' : 'ok    '} ${info.name}${errs.length ? ': ' + errs.join('; ') : ''}`);
    if (!errs.length) good++;
  }
  console.log(`Galerie-Test: ${good} von ${n} Gasthäusern in Ordnung.`);
};
```

### 9.3 `Werkzeuge/karte/innen_bilder.cjs` (stumm, headless, nur Seitenbilder, kein Desktop)
```js
// Alle Innenraeume mit dem echten Tilemap-Code zeichnen -> Builds/innen-bilder/MapNNN.webp. Aufruf: node innen_bilder.cjs [--nur=31,43]
const fs = require('fs'); const path = require('path');
const { start, PROJ } = require('./renderer.cjs');
(async () => {
  const out = path.resolve(__dirname, '../../Builds/innen-bilder'); fs.mkdirSync(out, { recursive: true });
  const nur = ((process.argv.find(a => a.startsWith('--nur=')) || '').slice(6)).split(',').filter(Boolean).map(Number);
  const infos = JSON.parse(fs.readFileSync(path.join(PROJ, 'data/MapInfos.json'), 'utf8')).filter(m => m && m.id >= 26 && m.id < 300 && (!nur.length || nur.includes(m.id)));
  const r = await start({ port: 8475, cdp: 9355 });
  try {
    for (const m of infos) {
      const f = `Map${String(m.id).padStart(3, '0')}`, d = JSON.parse(fs.readFileSync(path.join(PROJ, 'data', f + '.json'), 'utf8'));
      fs.writeFileSync(path.join(out, f + '.webp'), await r.region(m.id, 0, 0, d.width, d.height, 1, 0.85));
      console.log(f, `${d.width}x${d.height}`, m.name);
    }
  } finally { r.close(); }
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
```
Der Seitenfehler in rpg_core.js:5910 beim Laden der Render-Seite ist bekannt und harmlos. Im Prototyp trat er ebenfalls auf, die Bilder sind trotzdem korrekt.

---------------------------------------------------------------------
## 10. Prüfplan (Reihenfolge)

**Ort und Regeln**
- Alles im Ordner `Werkzeuge/world`.
- Tests nur stumm im Headless-Chrome: smoke.cjs startet mit `--mute-audio` und setzt `AudioManager.masterVolume = 0`.
- Kein Game.exe, kein NW.js, keine Desktop-Screenshots.

**Schritte**
1. Vorher Stand sichern: `node reach_game.cjs --welt > <scratch>/vorher_reach.txt` und `node check.mjs` (Basis).
2. `node interiors_test.mjs` → grün. Die Dichte-Tabelle ansehen.
3. `node gen_world.mjs` (ca. 30 s)
   - Darf keine Ausnahme „Innenraum …“ werfen.
   - Laut Ausgabe weiter 79 Innenräume, Zusatzkarten unverändert 87.
4. `node check.mjs` → „Keine Probleme gefunden.“, auch keine „Ankunft auf Figur/Objekt“.
5. `node reach_game.cjs --welt` → 0 Probleme, keine TASCHE- oder WAND-Zeilen, Oberwelt unverändert.
6. `node interiors_test.mjs --karten` → grün auf den echten Karten.
7. **Bilder:** `node ../karte/innen_bilder.cjs` → 79 Bilder in `Builds/innen-bilder`. Alle ansehen. Checkliste je Bild:
   - Deckenrahmen geschlossen, Türlücke unten sichtbar.
   - Teppiche mit Rand, Theken und Langtische mit Vorderkante.
   - Keine halben Möbel, nichts schwebt.
   - Fenster und Deko nur auf der Wandfront.
   - Mitte belegt, Wege erkennbar.
   - Feuer sitzt in der Kaminöffnung.
   - Gasthaus: Galerie wirkt erhöht, Geländer und Treppe sauber.
   - Zelte haben Stoffwände.
   - Stil passt zum Volk.

   Auffälliges im Generator beheben, nie in der Karte, und ab Schritt 3 wiederholen.
8. **Stummer Spieltest:**
   - Testserver: `node serve.cjs ../../Projekt 8400`, im Hintergrund lassen.
   - Je Ort in PowerShell: `$env:TOWN='Lindenfeld'; node smoke.cjs http://127.0.0.1:8400/index.html <scratch>/haus_lindenfeld ./t_house.cjs`. Alle 8 Orte: Lindenfeld, Möwenkap, Sylvenheim, Felsenhall, Oase Sahir, Frostwacht, Moorwinkel, Kreuzweg.
   - Erwartung: kein „(nicht erreichbar!)“, keine EXCEPTION, Angebote wie vorher (Gold, EP, Inventar).
9. **Galerie-Test:** `node smoke.cjs http://127.0.0.1:8400/index.html <scratch>/galerie ./t_galerie.cjs`
   - Erwartung: „8 von 8 Gasthäusern in Ordnung.“
   - Die Seitenbilder `galerie-NNN.png` ansehen: Blick von der Galerie hinunter.
10. `node walkthrough.cjs --test` (Schnelltest ohne Aufnahme) → läuft komplett durch; Besuche und Ausruhen funktionieren. Bei Abbruch mit `--from=N` am Kapitel weitermachen.
11. Vergleich mit Schritt 1: Oberwelt-Zahlen gleich, Innenraum-Ereignisse mehr (Deko und Untersuchen), Probleme 0.
12. Am Ende von v0.2, nicht Teil dieser Aufgabe: Bilder der interaktiven Karte mit `--neu` neu zeichnen, Video neu aufnehmen.

---------------------------------------------------------------------
## 11. Doku
- **STAND.md:**
  - Zeile 11 korrigieren: 79 Innenräume Map031–109, Dungeons Map300–307.
  - Neuen Abschnitt „Innenräume v0.2“ anlegen: Baukasten, Völkerstile, Themen, Galerie, Prüfungen.
  - Bei der Wunschliste Punkt 4 und „Innen ein zweites Stockwerk mit Geländer“ als erledigt markieren.
- **CHANGELOG** (In Arbeit v0.2), Eintrag „Innenräume“:
  - Was sich geändert hat, in Nutzersprache.
  - Hinweis: Spielstände, die in einem Innenraum gesichert wurden, können nach dem Update in einer Wand landen. Vor dem Update draußen speichern.
- **README:** Werkzeug-Tabelle um interiors_test.mjs, t_galerie.cjs und innen_bilder.cjs ergänzen.

---------------------------------------------------------------------
## 12. Kür (optional, nach Abnahme)

### Kür 1: Aufwachen auf der Galerie
- **events.mjs:**
  - `inn(price, who, face = null, wake = null)` bekommt nach `recoverAll()` und vor `fadein()` den Befehl `...(wake ? [transfer(wake.map, wake.x, wake.y, 2, 2)] : [])`.
  - Ortswechsel auf derselben Karte bei schwarzem Bild, Überblendung „keine“.
- **shopNpcs:** `E.inn(sh.innPrice, sh.innName, null, { map: B_.inn.mapId, ...B_.inn.room.spots.aufwachen })`.
- Der Spot 'aufwachen' ist ein freies Galeriefeld neben einem Bett, nur als 'weg' reserviert, ohne Event.
- Vorher mit der Klang-Gruppe abstimmen, falls sie inn() ändert.
- walkthrough.exitRoom findet den Weg über die Treppe.

### Kür 2: Sitzende Figuren (Plugin `Projekt/js/plugins/WeltSitzen.js`)
```js
//=============================================================================
// WeltSitzen.js - Figuren mit <Sitzt> in der Event-Notiz werden tiefer gezeichnet (sitzen auf Stuhl/Hocker)
//=============================================================================
/*:
 * @plugindesc Sitzende Figuren in Innenraeumen (Notiz <Sitzt>).
 * @author Open-World-RPG
 */
(function () {
  var _shiftY = Game_Event.prototype.shiftY;
  Game_Event.prototype.shiftY = function () {
    var ev = this.event();
    return ev && ev.meta && ev.meta.Sitzt ? -6 : _shiftY.call(this);   // 12 Pixel tiefer als normal
  };
})();
```
- Eintrag in `plugins.js` (status true, keine Parameter) neben WeltNahtlos.
- gen_world ändert dort nur Parameter.
- Mit der Klang-Gruppe abstimmen, die WeltKlang dort einträgt.
- Wirkung im Galerie-Test-Bild prüfen.

---------------------------------------------------------------------
## 13. Risiken und Gegenmaßnahmen

| Risiko | Gegenmaßnahme |
|---|---|
| **Formen ändern das Aussehen aller 79 Räume** | Gewollt. Schritt 7 (alle Bilder ansehen) ist Pflicht. |
| **Spots nicht reserviert / Rückfall auf entry** | Der Baukasten reserviert jeden Spot als sperrendes Event, Pflicht-Spots fehlen nie, towns.mjs wirft bei Fehlern. check.mjs meldet zusätzlich Figuren auf dem Ankunftsfeld. |
| **Taschen und tote Flächen** | Lokal prüft valid() bei jeder Platzierung, global prüft reach_game mit TASCHE und WAND. |
| **Theke** | Immer mit Durchgängen; Wirt seitlich und über die Theke erreichbar. reach_game prüft jetzt das Theke-Flag; der Walkthrough braucht keine Änderung an talkLocal. |
| **Deko-Events stören Tests** | `visit()` und t_house überspringen Events ohne Befehle; extract.cjs klassifiziert sie. |
| **Event-IDs** | Zusatz-Events stehen am Ende, die Reihenfolge der Figuren ist unverändert. |
| **Seeds** | Seeds kommen aus dem Namen, nicht aus der Karten-ID. Neue Häuser verschieben nichts. |
| **Klang-Gruppe** | Dateiabgleich vor dem Start. towns.mjs bekommt nur neue Zeilen; Ebene 5 und bgm/bgs bleiben tabu. Notiz-Tags und anchors stehen als Schnittstelle bereit. |
| **Altlasten tileset_fix (A4-Oberseiten gesperrt)** | Bleibt so. Galerie und Bühne kommen ohne begehbare A4 aus; reach_game WAND bewacht das. |
| **Leistung** | Die Prüfung je Platzierung kostet ca. 100 × 400 Felder je Raum, also unter 1 s für alle Räume zusammen. Bis zu 15 Events je Gasthaus sind für MV unkritisch. |
| **Kamera-Rücksprung an der Brüstung** | `$gameMap._scrollRest = 0` + `center()` setzen sicher zurück; t_galerie prüft das. |
| **Spielstände v0.1 in Innenräumen** | Hinweis im CHANGELOG (siehe 11). |

---------------------------------------------------------------------
## 14. Referenz-Prototyp (Scratchpad, Projekt unverändert)
Ordner: `C:\Users\ADMINI~1\AppData\Local\Temp\claude\bdc49154eb610767\52417e61-7ef4-4fa3-85ae-87c306524aa0\scratchpad\innen_gemuetlich\`

| Datei | Inhalt |
|---|---|
| `kit.mjs`, `cat.mjs` | Baukasten-Kern und Bausteine (Vorlage für Abschnitt 4) |
| `render.cjs` | stummes Rendern beliebiger Karten-JSON über `karte/renderer.cjs` (fetch-Umleitung, nichts im Projekt) |
| `dichte.cjs` | Dichte-Kennzahl wie in Abschnitt 1 |
| `proto_inn.mjs` → `proto_inn2.webp` | Gasthaus Layout B gruen: gültig, leer 48 %, Mitte 46 % |
| `proto_inn2.mjs` → `langhaus.webp`, `rasthaus.webp` | Layout A mit Feuerstelle, Layout B gespiegelt mit Bühne, Steingeländer und Teppichtreppe |
| `proto_rest.mjs` → `aelteste.webp`, `laden2.webp` | Halle und Laden 15×11 |
| `proto_shop.mjs` → `schmiede.webp` | Schmiede |
| `proto_misc.mjs` → `misc.webp` | Becken, Feuerarten, Wandteppich, Uhr, Waffenlager, Statue, Spielzeug, Lichter |
| `crop_galerie_links.webp`, `crop_treppe.webp` | Nahaufnahmen von Galerieecke und Treppe |
| `sampler.webp`, `sampler2.webp` | Stilmuster aller Völker |

**Lehren aus dem Prototyp** (in die Regeln oben eingearbeitet):
- Ein Feld direkt hinter dem Händler ohne Möbel wird zur Tasche.
- Leere Einzelnischen in Reihe y 3 werden zu Taschen, wenn die Tischgruppe davor steht. Deshalb gibt es Kandidatenpositionen und die Nischenfüllung.
- Pflicht-Fehlschläge machen sonst jede weitere Platzierung ungültig, darum wird hart abgebrochen.
- B70/B71 und B65/B66 sind 2-breite Möbel.
- Lichter nur setzen, wenn ihr Möbel steht.
- Geländer-Untersuchen nie unter einer Figur platzieren.


## Betroffene Dateien

- Werkzeuge/world/interior_kit.mjs (neu)
- Werkzeuge/world/interior_style.mjs (neu)
- Werkzeuge/world/interiors.mjs (Neubau)
- Werkzeuge/world/towns.mjs
- Werkzeuge/world/town_cozy.mjs
- Werkzeuge/world/house_content.mjs
- Werkzeuge/world/town_plans3.mjs
- Werkzeuge/world/reach_game.cjs
- Werkzeuge/world/check.mjs
- Werkzeuge/world/t_house.cjs
- Werkzeuge/world/walkthrough.cjs
- Werkzeuge/world/interiors_test.mjs (neu)
- Werkzeuge/world/t_galerie.cjs (neu)
- Werkzeuge/karte/innen_bilder.cjs (neu)
- Werkzeuge/karte/extract.cjs
- STAND.md
- CHANGELOG.md
- README.md
- Projekt/data/Map031.json bis Map109.json (nur über node gen_world.mjs erzeugt)
- optional Kür 1: Werkzeuge/world/events.mjs
- optional Kür 2: Projekt/js/plugins/WeltSitzen.js (neu) und Projekt/js/plugins.js
