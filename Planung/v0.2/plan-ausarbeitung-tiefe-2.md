# Ausarbeitung tiefe 2

_Aus dem Planungsablauf vom 24./25.11.2026 (Workflow wf_cacac79f-234, nur gelesen, nichts geändert). Dient als Grundlage für die Umsetzung von Update v0.2._


# Spezifikation Punkt 3 „Tiefe" (Update v0.2) – Blickwinkel: Machbarkeit zuerst

Stand 24.11.2026. Alles nur geplant, im Projekt wurde nichts geändert. Vorversuche liefen nur im Speicher und im stummen Headless-Chrome (Ports 8498/9398, Ton aus).

## 0. Kurzfassung
Es wird nur gebaut, was mit MV 1.6.3, dem Generator und einem eigenen kleinen Plugin sicher und testbar ist:
1. **Höhen sauber und mehr davon**
   - Kanten-Lecks schließen.
   - Automatische Zugangstreppen.
   - Wasserfälle.
   - Vollständige Wände.
   - Schlagschatten (Ebene 4).
   - In Stufe B: Oberstadt-Terrasse in Felsenhall, Klammbrücke, Waldkanten mit Stämmen, Tafelberge und Kuppen.
2. **Brücken mit scheinbarer Höhe**
   - Stützen und Bögen unter den Ost-West-Brücken, dazu Schatten.
   - Eine hohe Klammbrücke über eine Schlucht.
3. **Parallaxe**
   - Eigenes Plugin `WeltTiefe.js` mit Ebenen über der Karte: Wolkenschatten (wandern), Sumpfnebel, Höhenschleier mit Parallax-Faktor 1,35 (läuft schneller als der Boden und wirkt dadurch näher an der Kamera) und Dunst im Schattenland.
   - Innen Lichtkegel, in Dungeons ein Rand-Vignette.
   - Die Ebenen bleiben über Teilkartenwechsel nahtlos.
4. **Innenräume**
   - Alle Innenräume und Dungeons bekommen korrekte Autotile-Formen und Schatten. Heute sind alle Formen 0, darum wirkt alles flach.
   - Gasthäuser (8) bekommen eine **Empore**: zweites Stockwerk mit Holztreppe und Geländer, von dem man in die Gaststube hinunterschaut.

**Begehbarkeit bleibt reine Kachel-Sache.** Es gibt keine Laufzeit-Höhenlogik und keine Überführung. Darum bleiben `wt_plan.cjs`, `wt_auto.js` (nutzt `$gameMap.isPassable`), `reach_game.cjs`, `reach.mjs`/`content.afterShape` und die interaktive Karte ohne Änderung gültig.

## 1. Leitentscheidungen
- **E1 Keine Unterquerung von Brücken in v0.2.**
  - Kein OverpassTile, kein Nachbau.
  - Gründe:
    - Kollisionen zwischen den Ebenen mit sichtbaren Gegnern.
    - `wt_plan`, `reach_game` und `wt_auto` müssten zwei Ebenen modellieren.
    - Die Regionen 254/255 kollidieren mit Biom-Regionen und Musik-Zonen.
    - Gegner-Events verlieren `_higherLevel` bei jedem Teilkartenwechsel.
  - Brücken führen nur über nicht begehbare Tiefe (Wasser, Wandfront).
- **E2 Keine Karten-Parallax auf der Welt.** Sie wäre unsichtbar, und an Teilkartengrenzen gäbe es Sprung- und Ladeprobleme. Parallaxe wird über eigene Ebenen über der Tilemap gelöst. Ihr Ursprung wird aus Weltkoordinaten berechnet, Wechsel sind dadurch per Konstruktion stetig.
- **E3 Kein Foreground.js oder ParallaxLayerMap.js.** Sie setzen den Ursprung bei jedem Setup zurück, hinterlassen Geister-Sprites und schieben das Wetter. Kein Parallax-Mapping-Bild je Teilkarte (10752² px).
- **E4 Ebene 5 (Regionen) wird nicht angefasst.**
  - Die Zonen für die Ebenen kommen aus einer eigenen Rasterdatei `data/WeltTiefe.json`.
  - Ebene 4 (Schatten, heute leer) wird neu genutzt.
- **E5 Neue Begehbarkeit nur über vorhandene Kachel-Flags.**
  - Einzige Flag-Änderung: Inside-A4 119 „Wall P (Stage)" bekommt die RTP-Kantenflags. Diese Art wird heute nirgends benutzt.
- **E6 Alle Höhenänderungen im Generator.**
  - Neues Modul `Werkzeuge/world/tiefe.mjs` mit kleinen, markierten Aufrufen in `worldgen.mjs` und `gen_world.mjs`.
  - Jeder Lauf ist deterministisch.
- **E7 Stufen**
  - A ist Pflicht und risikoarm.
  - B ist Pflicht nach grünen A-Tests und bringt mehr Vertikalität.
  - C ist optional.
  - Der Nutzer will nicht bei jedem Schritt gefragt werden. Die Abnahmen sind deshalb automatische Tests und eine eigene Sichtprüfung der erzeugten Bilder. Die Bilder bekommt der Nutzer am Ende per SendUserFile, ohne auf eine Freigabe zu warten.
- **E8** Tests laufen nur stumm im Headless-Chrome:
  - `--mute-audio` (macht renderer.cjs) und `AudioManager.masterVolume = 0`.
  - Ports 8497/8498, CDP 9397/9398.
  - Kein Game.exe, keine Desktop-Screenshots, keine git-Aktionen.
  - Nicht anfassen: `../Das Haus am Moor`, `Entwürfe/Kampfsystem/`. Kein Action-Kampfsystem.

## 2. Messwerte aus Vorversuchen (nur lesen, Skripte im Scratch-Ordner)
Ordner: `C:/Users/ADMINI~1/AppData/Local/Temp/claude/bdc49154eb610767/52417e61-7ef4-4fa3-85ae-87c306524aa0/scratchpad/tiefe_machbar/`
Dateien: mess1.mjs, mess2.mjs, probe_fix.mjs, probe_overlay.cjs, probe_notiz.cjs, WeltTiefe.js (Plugin-Entwurf), crop.mjs, o1–o5*.png (Bildschirmfotos über CDP).

**Kanten-Fixer**
- Volle Erzeugung im Speicher: 321 Lecks.
- Der Fixer entfernt 255 Kacheln, danach gibt es 0 Lecks.
- Entfernte Kacheln:

  | Kachel | Anzahl |
  |---|---|
  | A2 36 | 204 |
  | A2 17 (Straße) | 12 |
  | B 88/89/96–99/107 | 37 |
  | A2 44 | 2 |

**Erreichbarkeit**

| Zustand | Erreichbare Felder |
|---|---|
| Heute (mit Lecks) | 348.685 |
| Nur Fixer | 293.291 (−55.394) |
| Fixer + simulierte Zugangstreppen (27 Treppen) | 360.342 |

- Ohne Treppen würde unter anderem ein Becken mit 40.980 Feldern bei (750,327) isoliert.
- Nur 2 Ereignisse würden ohne Treppen unerreichbar: Reisender (776,438) und Gräber (778,465). Mit Treppen sind sie wieder erreichbar.
- 42 Flächen mit 150 Feldern oder mehr bleiben unerreichbar, meist Inseln (nur per Schiff) oder kleine Kessel.

**Weitere Messwerte**
- Wand im Fluss/See: 344 Zellen. Davon sind 43 schmale Läufe (31× 1–3 breit, 12× 4–8 breit) mit Wasser darunter, also Wasserfall-Kandidaten. Dazu kommen 24 Läufe im Meer (bleiben Klippe).
- Zu enge Täler, die Wände abschneiden: 55 Spalten mit 127 Zellen.
- Brücken: 8 Stück, davon 4 große Ost-West-Brücken (z. B. (487,717) 10×3, (247,781) 9×3, (307,539) 6×3, (502,789) 10×2).
- Südkante des dichten Blätterdachs: 3.536 Zellen.
- Gerade Nord-Süd-Straßenstücke auf Hochflächen mit mindestens 14 Feldern: (375,229) 51 Felder Stufe 1, (294,178) 37 Felder Stufe 1, (258,262) 25 Felder Stufe 1.

**Plugin-Entwurf im echten Spiel (per CDP eingespielt)**
- Wolken sind sichtbar.
- Ein Zonenwechsel dauert etwa 0,5 s.
- Teilkartenwechsel 18→19: größter Sprung der Wolken-`origin.x` 2 px pro Bild, also nahtlos.
- `updateTiefe` braucht 0,0064 ms pro Bild.
- Die Option „Tiefeneffekte" erscheint im Menü.
- Lichtkegel mit Anker und Bildschirm-Vignette funktionieren in Map031.
- 0 Seitenfehler. Der eine gemeldete Fehler stammt von der Karten-Seite `__karte.html` (pixi-picture fehlt dort). Tests leeren darum `r.errors` nach dem Wechsel auf `index.html`.

**Sonstiges**
- Innenräume und Dungeons haben heute nur Autotile-Form 0. Formen ändern die Begehbarkeit nicht: Flags sind je Art formunabhängig, Ausnahme nur Inside A2 46 und Dungeon A2 47 (nur Busch-Bit, nicht benutzt).
- `walkthrough.cjs` ruft in allen 8 Gasthäusern `inn()` → `talkLocal(Wirt)` auf. Dafür muss ein **Nachbarfeld** des Wirts erreichbar sein (Abstand 1).

## 3. Stufe A (Pflicht)

### A1 Kanten-Lecks schließen, Zugangstreppen, Höhenmodell vervollständigen
**Neu in `tiefe.mjs`:**
```js
import { tiles } from './mcp.mjs';
import { A, A5 } from './lib.mjs';
import { BI } from './drafts.mjs';
const kindOf = id => id >= 2048 ? ((id - 2048) / 48) | 0 : -1;
export const istOberseite = id => { const k = kindOf(id); return k >= 80 && ((k - 80) >> 3) % 2 === 0; };
export const istWand = id => { const k = kindOf(id); return k >= 80 && ((k - 80) >> 3) % 2 === 1; };
const RICHT = [[-1, 0, 0x2, 0x4], [1, 0, 0x4, 0x2], [0, -1, 0x8, 0x1]]; // dx, dy, Bit raus, Bit rein; Sued sperrt A4 nie
// Laufhoehe: L, auf Bruecken die Deckhoehe
export function laufhoehe(ctx) { const LW = ctx.L.slice(); for (let i = 0; i < LW.length; i++) if (ctx.ROAD[i] === 2) LW[i] = ctx.BRLV[i]; return (ctx.LW = LW); }
export function kantenFix(ctx, F) {
  const { w, LW } = ctx, MW = w.w, MH = w.h; let n = 0; const grund = {};
  const durch = (i, bit) => { for (let z = 3; z >= 0; z--) { const t = w.L[z][i]; if (!t || (F[t] & 0x10)) continue; return (F[t] & bit) === 0; } return false; };
  for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) {
    const i = y * MW + x, t0 = w.L[0][i]; if (!istOberseite(t0)) continue;
    for (const [dx, dy, bit, rbit] of RICHT) {
      if (!(F[t0] & bit)) continue;                       // A4-Form sperrt hier nicht
      const j = i + dy * MW + dx;
      if (LW[j] === LW[i] || !durch(j, rbit)) continue;   // gleiche Hoehe (Brueckenende) oder Ziel sperrt ohnehin
      while (durch(i, bit)) {                             // oberste begehbare Nicht-Stern-Kachel entfernen
        let z = 3; while (z >= 1 && (!w.L[z][i] || (F[w.L[z][i]] & 0x10))) z--;
        if (z < 1) break; const k = z + ':' + w.L[z][i]; grund[k] = (grund[k] || 0) + 1; w.L[z][i] = 0; n++;
      }
    }
  }
  return { n, grund };
}
```
**`zugangsTreppen(ctx, F, { min: 150, max: 60 })`** wird nach `kantenFix` ausgeführt und ist in probe_fix.mjs nachgebildet:
1. Erreichbarkeit nach Kacheln vom Start: `makePass` + `bfsReach` aus `reach.mjs`, ohne Ereignis-Sperren.
2. Komponenten der begehbaren, unerreichbaren Felder bilden (4er-Nachbarschaft über `pass`).
3. Für jede Komponente mit mindestens `min` Feldern einen Treppenplatz suchen, und zwar in beiden Richtungen:
   - Oben-Zelle `i`: kein WALLK, kein Wasser, kein TOWN.
   - Darunter `k = 2·Δ` Wandzellen (2/4/6), alle WALLK, kein Wasser oder Wasserfall, jede Reihe links und rechts ebenfalls WALLK (eingebettet).
   - Darunter ein begehbares Feld `j`.
   - Eine Seite (i oder j) ist erreichbar, die andere gehört zur Komponente.
   - Unter mehreren Plätzen den mit dem kleinsten Abstand zum nächsten ROAD-Feld der erreichbaren Seite nehmen, bei Gleichstand den westlichsten (deterministisch).
4. Treppe malen:
   - Bandzellen: `w.L[0] = A5(STAIRS_BY_WALL[WALLK][2] + 1)` (Einzeltreppe 27/31/43/47/59/63).
   - `w.L[1..3] = 0`, `ROAD = 3`, WALLK bleibt.
   - Komponente als erreichbar markieren und so lange wiederholen, bis sich nichts mehr ändert. Höchstens `max` Treppen; Komponenten ab 5000 Feldern dürfen 2 bekommen.
5. Danach `w.shapeAll(ctx.groupKey)` erneut ausführen (Wandformen neben den Treppen) und `kantenFix` noch einmal.

Log: `Zugangstreppen: N, angeschlossen M Felder, weiter unerreichbar (>=150): K`.

**Weitere Pflichtpunkte in A1:**
- `worldgen.mjs`: buildWorld liefert zusätzlich `roadDir, BRLV, WTOP, WF, TERR`.
  - **BRLV** (Uint8Array): Beim Brückenbau (Z. 223–224) bekommt jede Brückenzelle die Stufe des letzten Landfelds des Pfades. Normale Flussbrücken haben 0.
  - **WTOP**: Stufe der Oberkante, gesetzt in der Wandschleife Z. 133 (`WTOP[j] = a`).
- `content.mjs stampEntrance` (Z. 54–62): Den Felsen ins Höhenmodell eintragen.
  - Oberseite 3 Reihen: `L = L(Boden)+1`.
  - Wand 2 Reihen: `WALLK = wall`, `WTOP = L+1`, `L` bleibt Boden.
  - Damit hat der Felsen auf Stufe-1-Plateaus (Mine, Eisgrotte, Schattenturm) eigene Kanten und verschmilzt nicht mehr mit dem Plateau.
- `content.mjs afterShape`: Nach der Reichweitenberechnung Ereignisse namens „Gräber" ohne erreichbares Nachbarfeld (Abstand ≤ 2) entfernen und loggen. Erwartung nach den Zugangstreppen: 0. Reisende werden schon heute umgesetzt.
- `gen_world.mjs`: Nach allen `afterShape` noch einmal `kantenFix` ausführen. Das Ergebnis **muss 0** sein, sonst `console.log('FEHLER Kanten…')` und Exit-Code 1 am Ende.

### A2 Vollständige Wände, passende Treppen, Wasserarten
- **`fuelleTaeler({L, BIO, TOWN, MW, MH, isWater})`**
  - Wird in buildWorld direkt nach „Orte einebnen" (Z. 105) und vor topKind und Wänden aufgerufen.
  - Für k = 3..1: In jeder Spalte ein Lauf tieferer Zellen zwischen einer Zelle mit L≥k oben und L≥k unten, Lücke g < 2·(k − min L im Lauf) + 1, kein Wasser und kein TOWN im Lauf → Lauf auf k anheben.
  - Bis zu 3 Durchgänge, Log mit der Zellenzahl (erwartet um 127).
  - Ergebnis: Keine Wand endet mehr nach 1/3/5 Reihen.
- **Treppenart = Wandart** (Z. 316–322): `const st = STAIRS_BY_WALL[WALLK[i]] || STAIRS_BY_WALL[120];` mit
  `STAIRS_BY_WALL = {120:[24,25,26], 121:[28,29,30], 122:[40,41,42], 123:[44,45,46], 124:[56,57,58], 127:[60,61,62]}`.
  - Einzeltreppe ist jeweils `[2]+1`.
  - Das Schattenland bekommt damit Ruinentreppen (Outside A5 60–63) statt Erdtreppen.
  - `topKindAbove` entfällt.
  - Ergänzen: `TOP.paved = 116`, `WALL_OF[116] = 124`.
- **Hügeltreppen auf Bächen** (Z. 147): Bedingung ergänzen um `!isWater(BIO[i+MW]) && !isWater(BIO[i+2*MW])`.
- **Wasserarten** (Z. 255): `const k = snow > grass && snow > sand ? 4 : sand > grass ? 10 : 0;` (Schnee A1 4, Sand A1 10, sonst 0).

### A3 Wasserfälle
- **`markiereWasserfaelle({WALLK, BIO, MW, MH})`** nach der Wandschleife (Z. 135) gibt `WF` zurück (Uint8Array, A1-Art).
  - Je Zeile Läufe aus Zellen mit `WALLK && BIO ∈ {RIVER, LAKE}`, deren Zelle darüber nicht selbst Wand-im-Wasser ist.
  - Nur Läufe mit höchstens 8 Feldern. Bei mindestens der Hälfte der Spalten liegt unter dem Wandstück Wasser ohne WALLK.
  - Dann alle Wand-im-Wasser-Zellen des Laufs, über alle Reihen: `WF = WATERFALL_OF[WALLK]`.
  - `WATERFALL_OF = {120: 9 /*Waterfall C (Cliff)*/, 121: 7 /*B Dirt Wall*/, 122: 11 /*D Boulder*/, 123: 5 /*A Stone Wall*/, 124: 13, 127: 13 /*E Stone Wall*/}`.
  - Meer-Zellen bleiben Klippe.
- **Malen** (Z. 277): `if (WALLK[i]) g0 = A(WF[i] || WALLK[i]);`
  - WALLK bleibt gesetzt, die Zelle zählt weiter als Wand.
  - A1 5/7/9/11/13 sind X + Boot-X + Schiff-X, also gleich gesperrt wie die Wand.
  - groupKey (Z. 428) behandelt Wasserfälle schon getrennt; die Form ist links/rechts.
- Erwartung: etwa 40 Wasserfälle. Sie ersetzen den sichtbaren „Fels im Fluss" an Quellen und Klippen.

### A4 Brücken mit scheinbarer Höhe
- **`brueckenStuetzen(ctx)`** in buildWorld nach „Straßen malen" (Z. 329).
  - Je Ost-West-Brücke (`roadDir 2`) die untere Reihe bestimmen (`ROAD[i+MW] !== 2`).
  - In der Zeile darunter, nur auf Wasserzellen ohne ROAD, auf Ebene 2 Stützen setzen.
  - Holz: Anfang B 25, Spannweite B 26, Mittelpfosten B 24, Ende B 27.
  - Stein: 29 / 30 / 28 / 31. Stein in Gebirge, Schnee, Nadelwald, Wüste und Schattenland, sonst Holz.
  - n = 1 → Mittelpfosten. Sonst erste Zelle Anfang, letzte Zelle Ende, Position k dazwischen: `k % 3 === 0 ? Mittelpfosten : Spannweite`.
  - B 24–31 sind X + Boot-X + Schiff-X und liegen auf ohnehin gesperrtem Wasser.
  - Das Deck bleibt A5 5/6/13 bzw. 2/3/4.
- Schatten unter Brücken: siehe A5.

### A5 Schlagschatten (Ebene 4)
**Welt: `schattenWelt(ctx)`** ganz am Ende vor dem Zerlegen.
- Höhe H je Zelle:
  - A3 (Haus) auf Ebene 0 → `LW+2`.
  - WALLK → `WTOP`.
  - Sonst `LW`.
- Ziel ist jede Zelle, deren Ebene 0 weder A3 noch A4-Wand noch Wasserfall noch 0 ist.
- Wenn `H[i-1] > H[i]`: `L4[i] |= (H[i-1-MW] > H[i]) ? 5 : 4`. 5 = linke Hälfte, 4 = Viertel unten links, wie die Editor-Regel und mit Stufen erweitert.
- Nord-Süd-Brücken: rechtes Nachbarfeld, wenn es Wasser ist, `|= 5`.
- Ost-West-Brücken: Stützenreihe `|= 3` (obere Hälfte).
- Stege (A2 43 auf Ebene 1 über A1): Wasserfeld darunter `|= 3`.
- Log mit der Anzahl.

**Innenräume und Dungeons: `raumFertig(data, W, H)`.**
- Ebenen 0–1 mit der Regel „gleiche Art verbindet" formen. Außerhalb der Karte zählt als gleich, wie `World.shapeAll`.
- Danach Schatten: Zelle ohne A3/A4 auf Ebene 0, links daneben A3/A4 → `L4 = (links oben A3/A4) ? 5 : 4`.
- Aufruf in `towns.mjs house()` direkt nach `buildInterior` (Z. 96) und in `content.mjs` direkt nach `genCave` (Z. 70).
```js
export function raumFertig(data, W, H) {
  for (let z = 0; z < 2; z++) { const kinds = new Int16Array(W * H).fill(-1);
    for (let i = 0; i < W * H; i++) { const t = data[z * W * H + i]; if (t >= 2048) kinds[i] = tiles.autotileKind(t); }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = kinds[y * W + x]; if (k < 0) continue;
      const same = (dx, dy) => { const nx = x + dx, ny = y + dy; return nx < 0 || ny < 0 || nx >= W || ny >= H || kinds[ny * W + nx] === k; };
      data[z * W * H + y * W + x] = tiles.autotileId(k, tiles.computeShape(tiles.tableType(k), same)); } }
  const hoch = (x, y) => { const t = data[y * W + x]; return t >= 4352 && t < 8192; };
  for (let y = 1; y < H; y++) for (let x = 1; x < W; x++) if (data[y * W + x] && !hoch(x, y) && hoch(x - 1, y)) data[(4 * H + y) * W + x] = hoch(x - 1, y - 1) ? 5 : 4;
}
```

### A6 Empore (zweites Stockwerk) in allen 8 Gasthäusern
**`tileset_fix.mjs`**, nach der Sperrschleife Z. 20–24: Die Bühne Inside-A4 119 „Wall P (Stage)" bekommt die Kantenflags der Outside-Oberseiten.
```js
const outTop = 2048 + 112 * 48, stage = 2048 + 119 * 48;
for (let s = 0; s < 48; s++) ins[stage + s] = (out[outTop + s] & 0x0f) | 0xe00; // Innen frei, Raender sperren, Boot/Schiff/Luftschiff X
```
Art 119 wird heute in keiner Inside-Karte benutzt (geprüft: 0 Vorkommen).

**`interiors.mjs`:**
```js
export const GALERIE = { top: 119, face: 127, treppe: [1536+64, 1536+65, 1536+66, 1536+67] /*Inside A5 Stairs A (Wood) L/M/R/einzeln*/, gelaender: [480, 481, 482, 483] /*Inside C 224-227 Railings (Wood)*/ };
// Steinvariante fuer berg: treppe A5 68-71, gelaender C 228-231 (484-487)
function galerie(set, { x0, x1, y0, reihen = 3, treppeX, treppeB = 2, art = GALERIE }) {
  const y1 = y0 + reihen - 1;                                   // letzte Emporenreihe = Gelaenderreihe
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, 0, AT(art.top));
  for (let y = y1 + 1; y <= y1 + 2; y++) for (let x = x0; x <= x1; x++) set(x, y, 0, AT(art.face));
  const sx = Array.from({ length: treppeB }, (_, k) => treppeX + k);
  for (let y = y1 + 1; y <= y1 + 2; y++) sx.forEach((x, k) => set(x, y, 0, treppeB === 1 ? art.treppe[3] : k === 0 ? art.treppe[0] : k === treppeB - 1 ? art.treppe[2] : art.treppe[1]));
  const seg = []; let cur = []; for (let x = x0; x <= x1; x++) { if (sx.includes(x)) { if (cur.length) seg.push(cur); cur = []; } else cur.push(x); } if (cur.length) seg.push(cur);
  for (const s of seg) s.forEach((x, k) => set(x, y1, 2, s.length === 1 ? art.gelaender[3] : k === 0 ? art.gelaender[0] : k === s.length - 1 ? art.gelaender[2] : art.gelaender[1]));
  return { laufY: y1 - 1, frontY: y1 + 1, bodenY: y1 + 3, treppe: sx };
}
```

**Gasthaus neu: `SIZES.inn = [21, 17]`, Tür bei x = 10.**
```
y 0  #####################   Decke (st.top)
y 1  #===================#   Nordwand (st.face); Fenster B32/B40 bei x=11 und x=15
y 2  #===================#   Bett-Oberteile B84 bei x=2,4,6,8 (auf der Wand)
y 3  #ooooooooooooooooooo#   Empore A4 119: Bett-Unterteile B92 (x=2,4,6,8), Nachttisch B106 (x=3,5,7); x>=10 frei
y 4  #ooooooooooooooooooo#   Laufweg Empore – immer frei halten
y 5  #GGGGGGGGGGGGGGGGooG#   Geländer C224..227 (x=1..16 und 19), Lücke = Treppenabsatz x=17,18
y 6  #FFFFFFFFFFFFFFFFTTF#   Emporenfront A4 127; Treppe A5 64 (x=17) / 66 (x=18)
y 7  #FFFFFFFFFFFFFFFFTTF#   Regal-Oberteile B53/54 bei x=1,2,4 und Kamin B131 bei x=9 auf der Front
y 8  #rr.r....k..........#   Unterteile B61/62 und B139
y 9..15  Gaststube (st.floor)
y16  ##########.##########
```
- Theke: A2 23 auf Ebene 1 bei y = 11, x = 1..5.
- Wirt-Spot `keeper = {3,10}`.
- Zugang hinter die Theke über x = 6 (Felder (5..6, 8..10) frei halten). Pflicht für `walkthrough.cjs talkLocal`.
- Tische (B 96 + Hocker B 104): bei (8,13), (12,13), (15,11).
- Teppich: `st.rug` über x 8..16, y 12..14.
- `guest1 = {13,10}`, `guest2 = {12,3}` auf der Empore, neben dem Laufweg, nicht darauf.
- `corners()` darf den Laufweg y = 4 nicht belegen.
- Stil berg (Felsenhall): Steintreppe und Steingeländer.
- `res.galerie = { treppe: [17,6], lauf: [12,4], gelaender: [12,5] }` für die Testpunkte.
- Map-Notiz (siehe A7): `room.note`. towns.mjs Z. 97 bekommt `note: room.note || ''`.
- Punkt 4 baut auf `galerie()`/`raumFertig()` auf. Seine Prototypen (innen_spec/proto) nutzen dieselben IDs (Empore 119/127, Treppen 64–67/68–71/80–83, Geländer 224–227/228–231).

### A7 Ebenen „WeltTiefe" (Parallax, Wolken, Nebel, Licht)
- Plugin `Projekt/js/plugins/WeltTiefe.js` (Abschnitt 6).
- Eintrag in `js/plugins.js` hinter WeltNahtlos (und WeltKlang, falls vorhanden):
  `{"name":"WeltTiefe","status":true,"description":"Tiefe: Wolkenschatten, Nebel, Höhendunst, Licht","parameters":{}}`
- **`zonenRaster(ctx)`** in tiefe.mjs; gen_world schreibt `Projekt/data/WeltTiefe.json`.
  - Format: `{v:1, zelle:8, breite:125, hoehe:125, zonen:[…], raster:"<15625 Ziffern 0–7>"}`.
  - Je 8×8-Block der Welt (Kern 0..999, +R) zählen und zuordnen:
    - TOWN ≥ 25 % → 6
    - Meer ≥ 60 % → 7
    - Schattenland ≥ 35 % → 5
    - Sumpf ≥ 35 % → 3
    - Gebirge (L≥2) oder Schnee/Nadelwald ≥ 35 % → 4
    - Wald ≥ 50 % → 2
    - sonst 1
  - Danach 2× 3×3-Mehrheitsfilter (Orte bleiben).
- Notizen:
  - Gasthaus: `<Tiefe: Tiefe_Licht, 80, 1, 0, 0, add, 11, 1, 0.55>`.
  - Kapelle: zwei Lichtkegel an ihren Fenstern.
  - Alle Dungeons: `<Tiefe: Tiefe_Rand, 110, 0, 0, 0, normal, bildschirm>`.
  - Dungeon-Themen zusätzlich:

    | Thema | Notiz |
    |---|---|
    | schatten | `<Tiefe: Tiefe_Dunst, 110, 1.1, 0.2, 0.06, normal>` |
    | eis | `<Tiefe: Tiefe_Nebel, 70, 1.2, 0.3, 0.1, normal>` |
    | see | `<Tiefe: Tiefe_Nebel, 60, 1.15, 0.2, 0.05, normal>` |

### A8 Bilder (Werkzeug `Werkzeuge/world/tiefe_bilder.mjs`, einmalig, Ergebnisse kommen ins Projekt)
- Liest `E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/parallax_Resource_Pack/material/parallaxes/`.
- Dekodiert mit `png.decodePng` aus mcp.mjs (kann Palette + tRNS) und schreibt RGBA-PNG nach `Projekt/img/pictures/`:

  | Quelle | Ziel | Bearbeitung |
  |---|---|---|
  | ShadowClouds.png | Tiefe_Wolken.png | 1626×816, unverändert, Alpha ≤ 76 |
  | Smog.png | Tiefe_Nebel.png | Alpha × 0,6 |
  | Smog.png | Tiefe_Dunst.png | RGB × (96,72,120)/255, Alpha × 0,7 |
  | SunLight_T.png | Tiefe_Licht.png | unverändert |
  | IrisOut.png | Tiefe_Rand.png | 816×624 = Bildschirm |

- Fehlt der DLC-Ordner: Meldung und Abbruch, ohne etwas zu ändern.
- Bilder liegen in `img/pictures`, weil `assets.js` den Ordner immer vollständig in beide Builds packt. Die Handy-HTML wandelt sie in WebP mit Alpha.
- Lizenz:
  - README „Grafik" ergänzen: „Wolkenschatten, Nebel, Licht und Rand: Parallax Resource Pack (Bilder: BIT/O; RPG Maker MV DLC, KADOKAWA), nur in diesem mit RPG Maker MV erstellten Spiel."
  - Im Plugin-Kopf ebenso.
  - Foreground.js, ParallaxLayerMap.js und OverpassTile.js werden nicht verwendet.

## 4. Stufe B (nach grünen A-Tests)

### B1 Felsenhall-Oberstadt (Terrasse im Ort)
**worldgen.mjs**
- `const TERRASSEN = { Felsenhall: { y: -13, treppeX: 0, treppeB: 3 } };`
- In „Orte einebnen" (Z. 93–105) gilt für Ortszellen mit lokalem dy < T.y: `L = lv+1`, `TERR[i] = 1`.
- `topKind`: `if (TERR[i]) return TOP.paved` → Oberseite A4 116 „Ledge E (Paved)", Wand 124 „Wall (Paved)", Treppe A5 56/57/58 „Stairs (Paved)".
- Nach der Wandschleife Treppe setzen: Zellen x = treppeX−1..+1, Reihen T.y und T.y+1, wenn WALLK → `ROAD = 3` (wie HILLSTAIR).
- Straßen-A* bleibt unverändert. Kreuzt eine Weltstraße die Terrassenwand, entsteht dort automatisch eine zweite Treppe.

**town_cozy.mjs**
- `free(x, y, lv = P.t.level)` mit Stufenparameter; alle bisherigen Aufrufe bleiben gleich.
- `route()` bekommt eine Stufenprüfung: Bewegung nur, wenn `L` des Ziels = `L` des Startknotens. Heute sind alle Orte flach, die Prüfung ändert dort also nichts.
- Treppenzellen (`ROAD === 3`) nie mit Wegkacheln übermalen.
- Neuer Schlüssel `spec.oben`:
  - Platzsuche nur auf Stufe lv+1 im Terrassenband.
  - Eigener Wegebaum: Treppenkopf (treppeX, T.y−1) → Türen.
  - Im Hauptbaum zusätzlich der Knoten Treppenfuß (treppeX, T.y+2).
  - Hof-, Garten- und Kleinkram-Schleifen nutzen die Stufe des jeweiligen Hauses.
  - Klappt die Platzsuche nicht: normale Platzierung plus WARNUNG im Log.

**towns.mjs**
- `linkToLanes` und `connectRoads` bekommen dieselbe Stufenprüfung.

**town_plans3.mjs (Felsenhall)**
- Key `elder` bekommt `oben: true`.
- Auf der Terrasse: 2 Laternen (B 211, Stern) und eine Wache am Treppenkopf (`P.npc`).

**Abnahme**
- Ältestenhalle steht oben und ist nur über die Treppe erreichbar.
- `kanten.mjs` und `reach_game` sind grün.
- Optional B1b mit gleichem Mechanismus: Lindenfeld „Ältestenhügel" (Gras 112/120/24–26). Passt zum Einleitungstext „Ihr Haus steht nördlich vom Dorfplatz".

### B2 Klammbrücke (hohe Brücke über eine Schlucht)
**`klammBruecken(ctx, { max: 2 })`** in buildWorld nach den Straßen (Z. 235), vor HILLSTAIR und den Wasserarten.
- **Kandidaten**
  - Gerade Nord-Süd-Läufe eines Nicht-Abzweig-Pfads mit mindestens 20 Feldern auf gleicher Stufe a ≥ 1.
  - Kein TOWN im Umkreis r+12.
  - Mindestens 15 Felder Abstand zu Kerngrenzen.
  - Längster zuerst. Bekannte Kandidaten: (375,229) Länge 51, (294,178) 37, (258,262) 25.
- **Schlucht**
  - Mitte yc des Laufs.
  - Band y0 = yc−3 … y1 = y0+2a+3 (2a Wandreihen + 4 Wasserreihen).
  - x = xc±hw, hw = 9, Minimum 5.
  - Prüfen: alle Bandzellen und die Randreihen y0−1 und y1+1 haben L = a, kein WALLK, kein Wasser, kein TOWN, keine Ereignisse. ROAD nur in den 3 Straßenspalten. Sonst den Kandidaten verwerfen.
- **Schnitzen**
  - Reihen y0..y0+2a−1: `WALLK = WALL_OF[topKind(x, y0−1)]`, `WTOP = a`, `L = 0`.
  - Restliche Reihen: `BIO = LAKE`, `L = 0`.
  - Straßenspalten über das ganze Band: `ROAD = 2`, `roadDir = 1`, `BRLV = a`.
  - Übrige ROAD=1-Zellen im Band auf 0.
  - Optional 2 Wandspalten am Westende als Wasserfall (WF).
- **Begehbarkeit**
  - A5 2/3/4 auf Ebene 2 liegt über Wand und Wasser.
  - Nordkopf: Südkante sperrt nicht.
  - Südkopf: Straßenkachel bleibt, weil `LW` gleich ist (Brücke a), also kein Leck.
- Testpunkt in punkte.json.

### B3 Waldkante mit Stämmen
**`waldkante(ctx)`** in buildWorld nach dem Blätterdach (Z. 367).
- Unter jeder Südkante des Dachs (B 114/115/122/123 bzw. 130/131/138/139), wenn darunter kein Dach, kein Wasser, keine Straße, kein TOWN und keine Wand liegt:
  - 1 Reihe A4 125 „Forest A" (Nadelwald: 126) auf Ebene 0.
  - Ebenen 1–3 leeren, `OCC = 1`, `WALLK` setzen (gilt als Wand). Etwa 3.500 Zellen.
- Nur Abschnitte ab 2 Feldern Breite.
- Abnahme: Ansichtsbild prüfen; `reach_game --welt` grün.

### B4 Mehr Relief: Tafelberge und Kuppen
In der Stufenschleife Z. 64–74 mit neuen Rauschfunktionen `nM = fbm(616, 4)`, `nM2 = fbm(617, 2)`:
- **Wüste/Steppe:** `nM(x/18,y/18) > 0.72 && nM2(x/100,y/100) > 0.5` → L = 1.
- **Schnee/Nadelwald:** `nM(x/22+40, y/22) > 0.74 && nM2(x/110+40, y/110) > 0.5` → L = 2.
- Abstand: Orte r+14, Dungeons 14 Felder.
- Schwellen so einstellen, dass 3–5 % der jeweiligen Biomfläche betroffen sind (gen_world-Log).
- `topKind`: Wüste/Strand mit L≥1 → `TOP.sand`.
- HILLSTAIR auf alle Hügel-Biome verallgemeinern: Komponenten gleicher Stufe ab 16 Feldern. Bedingung unter der Wand: `L === L(i) − 1` statt `=== 0`.
- Zugänge darüber hinaus liefert A1.

### B5 Podest
- Kapelle und Ältestenhaus: Inside A2 „Raised Stone" (21/29/37/45, frei begehbar) als Podest am Altar bzw. Sitz.
- Rein optisch, Formen durch `raumFertig`.

## 5. Stufe C (optional, nur wenn Zeit bleibt)
- **C1 Dungeon-Abgründe mit echter Karten-Parallax.**
  - genCave: 1–2 Gruben in großen Hallen (Ellipse 2–3 × 2).
  - Abschneiden verhindern wie bei den Wasserlachen.
  - Grubenzellen bleiben auf allen Ebenen 0 und sind damit ungehbar.
  - Erste Reihe unter dem Nordrand bekommt `T.face`.
  - Karte: `parallaxName: 'Tiefe_Abgrund'`, LoopX/LoopY true.
  - `Tiefe_Abgrund.png` 816×816, dunkles, nahtloses Rauschen, selbst erzeugt in tiefe_bilder.mjs nach `img/parallaxes`. `assets.js` nimmt Parallaxen auf, wenn eine Karte sie nennt.
- **C2 Leitern** zu Kleinplateaus ohne Treppe: B 228/236 (Leiter-Flag, links/rechts gesperrt) auf 2 Wandreihen, Oberteil B 244 auf der Oberseite. Truhen landen dort dann über `content.afterShape` von selbst.
- **Nicht in v0.2:** Unterführungen/Überführungen (OverpassTile), Steilküste (Schiffsroute), Abstiege nach Norden, Kachelsatzwechsel zur Laufzeit, Karten-Parallax auf Teilkarten.

## 6. Plugin `WeltTiefe.js`
Im Spiel erprobter Entwurf: `scratchpad/tiefe_machbar/WeltTiefe.js`.
```js
/*:
 * @plugindesc Tiefe: Wolkenschatten, Nebel, Höhendunst und Licht als Ebenen über der Karte (nahtlos auf der Welt).
 * @author Open-World-RPG
 * @help Welt: Zone aus data/WeltTiefe.json. Andere Karten: <Tiefe: Bild, Deckkraft, Faktor, Sx, Sy, Mischung[, AnkerX, AnkerY, Maßstab]>
 * (Faktor 1 = am Boden, >1 = näher an der Kamera, "bildschirm" statt AnkerX = fest am Bildschirm; Mischung normal|add|multiply|screen).
 * Bilder: Parallax Resource Pack (BIT/O, KADOKAWA), nur in diesem Spiel. Tests: WeltTiefe.aus = true; WeltTiefe.info().
 */
var WeltTiefe = WeltTiefe || {};
(function () {
  'use strict';
  var EBENEN = { wolken: { bild: 'Tiefe_Wolken', f: 1.00, sx: -0.35, sy: 0.12, blend: 0 }, nebel: { bild: 'Tiefe_Nebel', f: 1.12, sx: 0.25, sy: 0.08, blend: 0 },
    schleier: { bild: 'Tiefe_Nebel', f: 1.35, sx: 0.50, sy: 0.15, blend: 0 }, dunst: { bild: 'Tiefe_Dunst', f: 1.10, sx: 0.20, sy: -0.05, blend: 0 } };
  var ZONEN = [{}, { wolken: 255 }, { wolken: 200 }, { wolken: 150, nebel: 150 }, { wolken: 220, schleier: 80 }, { dunst: 170 }, { wolken: 140 }, { wolken: 200 }];
  var FADE = 3, ZONE_TAKT = 8, ZONE_HALT = 24, BLEND = { add: 1, multiply: 2, screen: 3 };
  WeltTiefe.aus = false; WeltTiefe.daten = null;
  var laedt = false, stand = { zone: 1, kandidat: 1, seit: 0, deck: {}, zeit: 0 };       // eigener Takt (Graphics.frameCount springt)
  function datenLaden() { if (WeltTiefe.daten || laedt || !window.WeltNahtlos) return; laedt = true;   // fetchJson wird in der Ein-Datei-Fassung ersetzt
    WeltNahtlos.fetchJson('WeltTiefe.json', function (t) { try { WeltTiefe.daten = JSON.parse(t); } catch (e) { console.warn('WeltTiefe.json defekt'); } }, function () { console.warn('WeltTiefe.json fehlt'); }); }
  WeltTiefe.zoneAt = function (wx, wy) { var d = WeltTiefe.daten; if (!d) return 1; var gx = Math.floor(wx / d.zelle), gy = Math.floor(wy / d.zelle);
    return gx < 0 || gy < 0 || gx >= d.breite || gy >= d.hoehe ? 0 : d.raster.charCodeAt(gy * d.breite + gx) - 48; };
  function aktiv() { return !WeltTiefe.aus && ConfigManager.tiefe !== false; }
  function istWelt() { return !!(window.WeltNahtlos && WeltNahtlos.isWorldMap($gameMap.mapId())); }
  function eckePx() { var tw = $gameMap.tileWidth(), th = $gameMap.tileHeight();          // Weltpixel: stetig über Teilkartenwechsel
    if (istWelt()) { var c = WeltNahtlos.chunkOf($gameMap.mapId()); return { x: (c.cx * WeltNahtlos.K - WeltNahtlos.R + $gameMap.displayX()) * tw, y: (c.cy * WeltNahtlos.K - WeltNahtlos.R + $gameMap.displayY()) * th }; }
    return { x: $gameMap.displayX() * tw, y: $gameMap.displayY() * th }; }
  function notizEbenen() { var out = [], note = ($dataMap && $dataMap.note) || '', re = /<Tiefe:\s*([^>]+)>/g, m;
    while ((m = re.exec(note))) { var p = m[1].split(',').map(function (s) { return s.trim(); }), anker = p[6] !== undefined && p[6] !== '' && p[6] !== 'bildschirm';
      out.push({ bild: p[0], deck: Number(p[1] || 255), f: p[6] === 'bildschirm' ? 0 : Number(p[2] || 1), sx: Number(p[3] || 0), sy: Number(p[4] || 0), blend: BLEND[p[5]] || 0,
        ax: anker ? Number(p[6]) : null, ay: anker ? Number(p[7] || 0) : null, sc: anker ? Number(p[8] || 1) : 1 }); }
    return out; }
  function neueEbene(e) { var bmp = ImageManager.loadPicture(e.bild), s;
    if (e.ax !== null && e.ax !== undefined) { s = new Sprite(bmp); s.anchor.x = 0.5; s.scale.x = s.scale.y = e.sc; } else { s = new TilingSprite(bmp); s.move(0, 0, Graphics.width, Graphics.height); }
    s.blendMode = e.blend; s.opacity = 0; s.visible = false; s._e = e; return s; }
  var _cll = Spriteset_Map.prototype.createLowerLayer;
  Spriteset_Map.prototype.createLowerLayer = function () { _cll.call(this);
    this._tiefe = new Sprite(); this._tiefeEbenen = {}; this._tiefeSchluessel = null; this._baseSprite.addChild(this._tiefe); }; // über Tilemap+Figuren, unter Wetter/Bildern, vom Farbton erfasst
  var _upd = Spriteset_Map.prototype.update;
  Spriteset_Map.prototype.update = function () { _upd.call(this); if (this._tiefe) this.updateTiefe(); };
  Spriteset_Map.prototype.tiefeAufbauen = function (k) { this._tiefe.removeChildren(); this._tiefeEbenen = {}; this._tiefeSchluessel = k;
    if (k !== 'welt') notizEbenen().forEach(function (e, n) { var s = neueEbene(e); this._tiefeEbenen['n' + n] = s; this._tiefe.addChild(s); }, this); };
  Spriteset_Map.prototype.tiefeWeltEbene = function (k) { var s = this._tiefeEbenen[k]; if (!s) { s = neueEbene(EBENEN[k]); this._tiefeEbenen[k] = s; this._tiefe.addChild(s); } return s; };
  Spriteset_Map.prototype.updateTiefe = function () {
    var t = this._tiefe; t.visible = aktiv(); if (!t.visible) return;
    var welt = istWelt(), key = welt ? 'welt' : $gameMap.mapId(); if (key !== this._tiefeSchluessel) this.tiefeAufbauen(key);
    var p = eckePx(), fc = ++stand.zeit, k, s, e;
    if (welt) { datenLaden();
      if (fc % ZONE_TAKT === 0) { var wp = WeltNahtlos.worldPos(), z = WeltTiefe.zoneAt(wp.x, wp.y);
        if (z !== stand.kandidat) { stand.kandidat = z; stand.seit = fc; } else if (z !== stand.zone && fc - stand.seit >= ZONE_HALT) stand.zone = z; }
      var ziel = ZONEN[stand.zone] || {};
      for (k in EBENEN) { var soll = ziel[k] || 0, ist = stand.deck[k] || 0;
        ist = ist < soll ? Math.min(soll, ist + FADE) : Math.max(soll, ist - FADE); stand.deck[k] = ist;
        if (!ist && !this._tiefeEbenen[k]) continue;                           // erst anlegen, wenn gebraucht
        s = this.tiefeWeltEbene(k); e = EBENEN[k]; s.opacity = ist; s.visible = ist > 0;
        if (s.visible) { s.origin.x = p.x * e.f + fc * e.sx; s.origin.y = p.y * e.f + fc * e.sy; } }
    } else for (k in this._tiefeEbenen) { s = this._tiefeEbenen[k]; e = s._e; s.opacity = Math.min(e.deck, s.opacity + FADE * 2); s.visible = s.opacity > 0;
      if (e.ax !== null && e.ax !== undefined) { s.x = (e.ax + 0.5) * $gameMap.tileWidth() - p.x; s.y = e.ay * $gameMap.tileHeight() - p.y; }
      else { s.origin.x = p.x * e.f + fc * e.sx; s.origin.y = p.y * e.f + fc * e.sy; } }
  };
  WeltTiefe.info = function () { var ss = SceneManager._scene && SceneManager._scene._spriteset, l = [];
    if (ss && ss._tiefeEbenen) for (var k in ss._tiefeEbenen) { var s = ss._tiefeEbenen[k]; l.push({ name: k, bild: s._e.bild, deck: Math.round(s.opacity), sichtbar: s.visible, bereit: !!(s.bitmap && s.bitmap.isReady()), breite: s.bitmap ? s.bitmap.width : 0 }); }
    return { aktiv: aktiv(), zone: stand.zone, daten: !!WeltTiefe.daten, ebenen: l }; };
  ConfigManager.tiefe = true;
  var _mk = ConfigManager.makeData; ConfigManager.makeData = function () { var c = _mk.call(this); c.tiefe = this.tiefe; return c; };
  var _ap = ConfigManager.applyData; ConfigManager.applyData = function (c) { _ap.call(this, c); this.tiefe = c.tiefe === undefined ? true : !!c.tiefe; };
  var _ag = Window_Options.prototype.addGeneralOptions; Window_Options.prototype.addGeneralOptions = function () { _ag.call(this); this.addCommand('Tiefeneffekte', 'tiefe'); };
})();
```
**Leistung**
- Höchstens 2–3 TilingSprites sind sichtbar. Sie werden erst angelegt, wenn sie gebraucht werden.
- Texturen zusammen etwa 11 MB (Wolken 5,3 MB, Nebel 2,7 MB, Dunst 2,7 MB) und werden nur in der passenden Zone geladen.
- Keine Speicher-Anlage pro Bild, gemessen 0,006 ms pro Bild.
- Die Option „Tiefeneffekte" schaltet alles ab (für schwache Handys).

## 7. Ablauf in `gen_world.mjs` (Block markiert mit „// --- Tiefe (Punkt 3) ---")
```
fixTilesets()                      // + Inside A4 119 (A6)
ctx = buildWorld()                 // fuelleTaeler, Waende(+WTOP), markiereWasserfaelle, Huegeltreppen-Fix, Strassen(+BRLV),
                                   // [B2 klammBruecken], HILLSTAIR, Wasserarten-Fix, Malen (WF, STAIRS_BY_WALL), brueckenStuetzen,
                                   // [B3 waldkante], [B4 Relief in der Stufenschleife], [B1 TERR in Orte einebnen]
towns.apply / content.apply        // raumFertig() für Innenräume und Dungeons, Empore, Notizen, Felsen im Höhenmodell, [B1 oben]
w.shapeAll(ctx.groupKey)
tiefe.laufhoehe(ctx); fx1 = tiefe.kantenFix(ctx, F)
zt = tiefe.zugangsTreppen(ctx, F); if (zt.n) { w.shapeAll(ctx.groupKey); tiefe.kantenFix(ctx, F); }
afterShape (towns, content)        // Reichweite, Truhen, Gegner, Gedenksteine, Gräber-Bereinigung
fx2 = tiefe.kantenFix(ctx, F)      // muss 0 sein
tiefe.schattenWelt(ctx)
schreibe Projekt/data/WeltTiefe.json (zonenRaster) und Builds/tiefe-test/punkte.json (testPunkte)
Log: "Tiefe: Lecks entfernt a (Rest 0), Zugangstreppen b, Wasserfälle c, Täler d, Schatten e, Stützen f, Klamm g"
sliceWorld … (wie bisher)
```
`F = loadFlags(2)` aus reach.mjs, gelesen nach `fixTilesets`.

**Inhalt von punkte.json**
- `kanten`: 30 Stichproben (wx, wy, d) mit tieferem, begehbarem Nachbarn.
- `regression`: (752,408,4), (142,311,8), (870,764,4). Das sind die früher bestätigten Lecks Map014/006/020 in Weltkoordinaten.
- `treppen`: je Art 5 Stück.
- `bruecken`: alle.
- `wasserfaelle`: 10 Stück.
- `klamm`.
- `terrasse`.
- `galerie`: mapId, Name, treppe, lauf, gelaender.

## 8. Prüfplan (alles stumm)
**1. Statisch**
- `node gen_world.mjs`: läuft ohne FEHLER. Das Log zeigt die Tiefe-Zeile mit „Rest 0" und kein „NICHT ERREICHBAR".
- `node check.mjs`: keine Probleme.
- **Neu `node kanten.mjs`** (Vorlage leaks2.mjs, nur Kacheln, ohne Höhenmodell). Exit 1 bei Fehlern.
  - Welt-Kerne Map001–025: A4-Oberseiten, deren Kantenrichtung durch eine höhere Kachel geöffnet ist, während das Ziel annimmt, sind Fehler. Erlaubt nur, wenn das Nachbarfeld auf Ebene 2 eine Brückenkachel trägt (A5 2–7/10–15, B 16–23).
  - A4-Wände dürfen nirgends begehbar sein. Ausnahmen: oberste Kachel C 127 (ID 383, Mineneingang) oder Brückenkachel.
  - Wasserfälle A1 5/7/9/11/13 sind nie begehbar.
  - Inside-Karten: Kanten der Bühne 119 ebenso prüfen.
  - Ausgabe: Anzahl je Klasse und Fundstellen.
- `node reach_game.cjs --welt`: 0 Probleme, etwa 360.000 Felder zu Fuß.

**2. Stummer Spieltest (neu `Werkzeuge/world/t_tiefe.cjs`)**
- Aufbau:
  - `renderer.cjs start({port: 8497, cdp: 9397})`, dann `index.html`.
  - `r.errors.length = 0` nach dem Titel.
  - `AudioManager.masterVolume = 0`, `DataManager.setupNewGame()`, Schalter 16 an, `Game_Event.prototype.updateSelfMovement = function(){}`.
  - Positionen kommen aus punkte.json und werden im Spiel mit `WeltNahtlos.chunkPosOf(wx, wy)` umgerechnet.
- Prüfungen:
  1. **Kanten und Regression:** `reserveTransfer` → `moveStraight(d)` → Position unverändert.
  2. **Treppen:** hinauf und hinab gelingt.
  3. **Brücken und Klamm:** ganz überqueren. Seitlich herunter scheitert.
  4. **Wasserfall:** nicht betretbar.
  5. **Empore (Gasthaus „Zur Linde", Kartennummer per Name aus MapInfos):**
     - Treppe hinauf, Laufweg nach Westen.
     - Abwärts durchs Geländer scheitert.
     - Treppe hinab.
     - Wirt über ein Nachbarfeld ansprechbar.
  6. **Felsenhall-Terrasse:** Treppe hinauf, Seitenkante gesperrt.
  7. **WeltTiefe:**
     - `info()` zeigt Wolken, bereit, Breite 1626.
     - Teleport in Sumpf, Gebirge und Schattenland → Zielzone erreicht (Wartezeit höchstens 3 s).
     - Über eine Teilkartengrenze laufen (`setThrough(true)`, `moveStraight(6)`): Sprung von `origin.x` höchstens 64 px pro Bild.
     - Mittlere Zeit von `updateTiefe` < 0,2 ms.
     - `ConfigManager.tiefe = false` → `_tiefe.visible === false`.
     - Optionsliste enthält „Tiefeneffekte".
  8. **Fehler:** `r.errors` ist leer.
- CDP-Bildschirmfotos aller Stellen nach `Builds/tiefe-test/spiel/`.

**3. Ansichtsbilder (neu `Werkzeuge/karte/tiefe_ansicht.cjs`, `r.region` aus renderer.cjs)**
- Ausschnitte: 3 Wasserfälle, 2 Ost-West-Brücken, Klamm, Felsenhall, Waldkante, 3 Zugangstreppen, Gasthaus Map „Zur Linde" (48 px) und ein Dungeon (24 px).
- Ziel: `Builds/tiefe-test/bilder/`.
- Selbst ansehen. Am Ende dem Nutzer per SendUserFile schicken, ohne auf eine Freigabe zu warten.

**4. Durchlauf**
- `node Werkzeuge/build/build_single.js Builds/Open-World-RPG.html`
- `cd Werkzeuge/world && node walkthrough.cjs ../../Builds/Open-World-RPG.html - --test` muss bis zum Ende laufen. Er prüft alle 8 Gasthäuser (`inn()`), Treppen auf dem Weg, Schiff und Dungeons.

**5. Builds und Handy**
- Die Handy-HTML stumm mit Handy-Größe starten (`Emulation.setDeviceMetricsOverride` 375×812, mobile).
- Teleport in den Sumpf. `WeltTiefe.info()` zeigt bereit = true.
- `ImageManager.loadPicture('Tiefe_Wolken').getAlphaPixel(…) < 255` irgendwo: WebP behält Alpha.
- 0 Fehler.
- Dateigröße der HTML wächst um höchstens 1 MB.
- `build_windows.js` und `test_windows.cjs` wie bisher stumm.

**6. Pixelvergleich `compare_game.cjs`**
- Vor dem Foto `if (window.WeltTiefe) WeltTiefe.aus = true;` setzen.
- Spot Gasthaus auf ein Bodenfeld legen (z. B. 31, 10, 12).
- Erwartung wie bisher: mindestens 5 von 6 Stellen 100 %.

**7. Nach Stufe B**
- Schritte 1, 2, 4 und 6 erneut.
- `TOWN=Felsenhall node smoke.cjs <url> <ordner> ./t_house.cjs`.

## 9. Koordination
**Musik-Gruppe**
- Wir ändern keine Regionen (Ebene 5, Z. 423), keine BGM/BGS, nicht `emptyMap`, nicht `WeltNahtlos.js`.
- Gemeinsame Dateien: `gen_world.mjs` (eigener markierter Block), `worldgen.mjs` (andere Stellen), `towns.mjs` (eine Zeile `note` und ein Aufruf von `raumFertig`), `js/plugins.js` (eigener Eintrag).
- Vor jeder Änderung die Datei neu lesen und nur kleine Blöcke ändern.
- Ihr 8×8-Klangzonenraster und unser `WeltTiefe.json` könnten später zusammengelegt werden. Das gehört nicht zu dieser Aufgabe.

**Punkt 4 (Innenräume)**
- `raumFertig()`, `galerie()` und die Bühnenflags sind die Basis. Den Gasthaus-Grundriss erweitern, nicht ersetzen.
- Regeln einhalten: Wirt hat ein Nachbarfeld, Laufweg der Empore bleibt frei, Spots `keeper`/`guest1`/`guest2` bleiben.

## 10. Risiken und Gegenmaßnahmen

| Risiko | Gegenmaßnahme |
|---|---|
| Leck-Fix isoliert Gebiete (−55.394 Felder) | Zugangstreppen (simuliert: +67.051 Felder). `reach_game` und `content.afterShape` melden Reste; Gräber-Bereinigung. |
| Neue Inhalte erzeugen neue Lecks (Orte, Stempel) | Generischer `kantenFix` nach allen Schritten, harter Fehler, wenn danach nicht 0. `kanten.mjs` als unabhängige Prüfung. |
| Galerie bricht den Walkthrough | Wirt-Nachbarfeld ist Pflicht. Durchlauf `--test` prüft alle 8 Gasthäuser. |
| Bühnenflag 119 wirkt anderswo | Heute 0 Vorkommen. `kanten.mjs` prüft Inside-Karten. |
| Formen in Innenräumen und Dungeons ändern die Begehbarkeit | Flags sind je Art formunabhängig (geprüft). `reach_game` prüft alle 73 Karten. |
| Wasserfälle oder Stützen blockieren das Schiff | Dieselben Zellen waren vorher schon Wand bzw. Wasser direkt neben einer Brücke. Schiffsstrecke im Durchlauf prüfen. |
| Ebenen springen beim Teilkartenwechsel oder flackern an Zonengrenzen | Ursprung aus Weltpixeln (gemessen 2 px pro Bild). Haltezeit 24 Takte plus weiches Überblenden; Raster geglättet. |
| WebP ohne Alpha in der Handy-HTML | Prüfung in Schritt 5. Notfalls PNG für `Tiefe_*`: in `build_single.js` das Muster LOSSY um eine Ausnahme `Tiefe_` ergänzen. |
| Geändertes Gelände verschiebt Inhalte (B4) | Alles wird erzeugt. Schutzabstände zu Orten und Dungeons, volle Testkette nach B. |
| Parallele Bearbeitung | Kleine markierte Blöcke, Dateien vor dem Bearbeiten neu lesen. Eigene Ports 8497/8498 und 9397/9398. |

## 11. Reihenfolge und Abschluss
1. **Vorbereitung**
   - `tiefe.mjs` anlegen und `tiefe_bilder.mjs` ausführen.
   - Plugin und plugins.js-Eintrag anlegen.
   - `kanten.mjs` und `t_tiefe.cjs` anlegen.
2. **Stufe A in der Reihenfolge A1 → A2 → A3 → A4 → A5 → A6 → A7.** Nach jedem Baustein:
   - `gen_world`
   - `kanten.mjs`
   - `check.mjs`
   - `reach_game --welt`
3. **Volle A-Prüfung:** Prüfplan Schritte 1–6.
4. **Stufe B in der Reihenfolge B1 → B2 → B4 → B3 → B5.** Danach Prüfplan Schritt 7.
5. **Doku**
   - README: Grafik-Hinweis BIT/O, Plugin `WeltTiefe.js`, Option „Tiefeneffekte".
   - STAND.md: Punkt 3 erledigt, Entscheidungen E1–E5.
   - CHANGELOG „Tiefe": Lecks, Zugangstreppen, Wasserfälle, Brücken, Schatten, Empore, Ebenen.
6. **Abschluss:** Ansichtsbilder und Spiel-Fotos an den Nutzer. Keine git-Aktionen.


## Betroffene Dateien

- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/tiefe.mjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/worldgen.mjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/gen_world.mjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/tileset_fix.mjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/interiors.mjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/towns.mjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/town_cozy.mjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/town_plans3.mjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/content.mjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/dungeons.mjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/tiefe_bilder.mjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/kanten.mjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/t_tiefe.cjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/karte/tiefe_ansicht.cjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/karte/compare_game.cjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/js/plugins/WeltTiefe.js
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/js/plugins.js
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/data/WeltTiefe.json
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/data/Tilesets.json
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/data/Map*.json (alle, durch gen_world neu erzeugt)
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/data/MapInfos.json (durch gen_world)
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/img/pictures/Tiefe_Wolken.png
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/img/pictures/Tiefe_Nebel.png
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/img/pictures/Tiefe_Dunst.png
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/img/pictures/Tiefe_Licht.png
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/img/pictures/Tiefe_Rand.png
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/img/parallaxes/Tiefe_Abgrund.png (nur Stufe C1, selbst erzeugt)
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/README.md
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/STAND.md
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/CHANGELOG.md

## Zu kopierende Ressourcen

- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/parallax_Resource_Pack/material/parallaxes/ShadowClouds.png -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/img/pictures/Tiefe_Wolken.png (RGBA-PNG, unverändert, 1626x816)
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/parallax_Resource_Pack/material/parallaxes/Smog.png -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/img/pictures/Tiefe_Nebel.png (RGBA-PNG, Alpha x 0,6)
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/parallax_Resource_Pack/material/parallaxes/Smog.png -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/img/pictures/Tiefe_Dunst.png (RGBA-PNG, RGB x (96,72,120)/255, Alpha x 0,7)
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/parallax_Resource_Pack/material/parallaxes/SunLight_T.png -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/img/pictures/Tiefe_Licht.png (RGBA-PNG, unverändert)
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/parallax_Resource_Pack/material/parallaxes/IrisOut.png -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/img/pictures/Tiefe_Rand.png (RGBA-PNG, unverändert, 816x624)
- Urheberhinweis: Bilder des Parallax Resource Pack von BIT/O (RPG Maker MV DLC, KADOKAWA), sample_project/README.txt; Nutzung nur in diesem mit RPG Maker MV erstellten Spiel, Hinweis in README.md und im Kopf von WeltTiefe.js
- Keine Plugins aus dem DLC übernehmen (Foreground.js, ParallaxLayerMap.js, OverpassTile.js werden nicht verwendet)
