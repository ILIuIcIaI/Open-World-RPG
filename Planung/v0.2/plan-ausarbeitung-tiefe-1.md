# Ausarbeitung tiefe 1

_Aus dem Planungsablauf vom 24./25.11.2026 (Workflow wf_cacac79f-234, nur gelesen, nichts geändert). Dient als Grundlage für die Umsetzung von Update v0.2._

SPEZIFIKATION Punkt 3 „Tiefe" (Update v0.2) – Blickwinkel: Wirkung zuerst

==========================================================================
0. ÜBERBLICK
==========================================================================
Ziel: So viel scheinbares 3D und Abwechslung wie möglich – Klippen mit Schatten, Wasserfälle, Terrassen, Brücken über Schluchten und Flüsse, Brücken zum Darunter-Durchgehen, Parallax-Ebenen (Wolkenschatten, Nebel, Lichtstrahlen, Vignette), Hintergründe in Dungeons, Orte auf mehreren Ebenen, Gasthaus-Empore mit Geländer.

Umfang in 8 Stufen. Jede Stufe ist einzeln lauffähig und geprüft (Abschnitt 9). Die Reihenfolge folgt „Wirkung je Aufwand". Wenn gekürzt werden muss, dann von hinten (Kür-Punkte sind markiert).

| Stufe | Inhalt | Wirkung | Risiko |
|---|---|---|---|
| 1 | Autotile-Formen in Innenräumen/Dungeons, Kantenschutz, Ost- und Hausschatten, Klippen-Deko, Waldkante mit Stammwand, Brücken mit Stützen, kleine Fehler | sehr hoch | gering |
| 2 | Mehr Relief (Kuppen, Tafelberge, Firnfelder, Schattenland-Zacken/Krater, Steilküsten), Bergbäche mit Wasserfall-Kaskaden, Zugänge (Treppen/Leitern), Aussichtspunkte | hoch | mittel |
| 3 | Plugin WeltTiefe.js (Überführungen), 3 Schluchtberge mit begehbarer Brücke über einem begehbaren Schluchtweg | hoch | mittel |
| 4 | Plugin WeltAtmosphaere.js (Parallax-Ebenen), Dungeon-Hintergründe | hoch | gering |
| 5 | Orte auf mehreren Ebenen (8 verschiedene Lösungen), Felsenhall-Bogenbrücke | hoch | mittel–hoch |
| 6 | Innenräume: Empore in allen 8 Gasthäusern, Podest beim Ältesten, Licht | hoch | gering |
| 7 | Dungeons: Felsvorsprünge mit Treppen, Abgründe mit Brücken, Turm über der Leere | mittel–hoch | mittel |
| 8 | Prüfungen, Builds, Karte, Walkthrough, Doku | – | – |

Machbarkeit (vorab geprüft, nur Temp-Ordner, Projekt unverändert):
- Muster-Renderings mit dem echten Kachelsatz:
  - C:/Users/ADMINI~1/AppData/Local/Temp/claude/bdc49154eb610767/52417e61-7ef4-4fa3-85ae-87c306524aa0/scratchpad/spec_wirkung/muster_welt.png: Klippen mit Ostschatten, Ranken, Leiter, Wasserfall-Kaskade, Schluchtberg mit Brücke über dem Schluchtweg, Flussbrücke mit Steinbögen.
  - muster_welt2.png: Wasserfall nahtlos, wenn Wasserfälle zur Wassergruppe gehören.
  - muster_innen.png: Gasthaus mit Empore, Geländer, Treppenwangen und Regalen unter der Empore.
  - muster_wald.png: Waldkante heute und mit Stammwand.
  - d302_nachher.png, d307_nachher.png: Dungeons mit berechneten Autotile-Formen.
  - Alle Bilder liegen im selben Ordner.
- Stummer Headless-Test im echten Spiel (Port 8497, CDP 9397), Skript poc_spiel.cjs im selben Ordner:
  - Tilemap._isOverpassPosition zeichnet ein A5-Brückendeck über einer Figur mit z=3. Mit z=5 steht die Figur auf dem Deck (poc_unter_bruecke.png, poc_auf_bruecke.png).
  - Ein TilingSprite im _baseSprite nach der Tilemap liegt über Boden und Figuren und unter Wetter und Bildern (poc_overlay.png).
  - Bei beidem gab es keine Fehler.
- Messwerte (buildWorld, nur gelesen):
  - Nur 143 Binnenwasserzellen liegen auf einer Hochfläche. Natürliche Wasserfälle entstehen also kaum, deshalb werden Bergbäche gezielt angelegt (3.2).
  - 104 Hochflächen ab 16 Feldern, nur 48 davon mit Treppe.
  - 3536 Spalten am Südrand der Kronendächer (Stammwand möglich).
  - 1123 flache Standorte für Schluchtberge, davon 15 verteilt, in allen Biomen.

Feste Regeln:
- Karten nur über den Generator.
- Alles deterministisch über rng(seed).
- Regionen (Ebene 5) bleiben unangetastet. Sie gehören Begegnungen, Kampfhintergrund und der Musik-Gruppe.
- Keine git-Aktionen.
- Tests nur stumm im Headless-Chrome.
- Neue Logik möglichst in neuen Modulen. In worldgen.mjs und gen_world.mjs nur kurze Aufruf-Haken, damit die parallele Musik-Gruppe wenig Konflikte hat (siehe 10.2).

==========================================================================
1. GEMEINSAME BAUSTEINE
==========================================================================
1.1 Neues Modul Werkzeuge/world/tiefe.mjs (Tabellen + Funktionen, alle mit Kontext T aus buildWorld)
Tabellen (Outside, Kachelsatz 2):
- WALL_OF = {112:120, 113:121, 114:122, 115:123, 116:124, 117:125, 118:126, 119:127}
- STAIRS_BY_WALL (Treppe richtet sich nach der WAND, nicht nach der Oberseite; behebt „Treppenart ≠ Wandart"). [links, Mitte, rechts, einzeln]:
  | Wand | Art | A5 |
  |---|---|---|
  | 120 | Wiese | 24, 25, 26, 27 |
  | 121 | Erde | 28, 29, 30, 31 |
  | 122 | Wüste | 40, 41, 42, 43 |
  | 123 | Schnee | 44, 45, 46, 47 |
  | 124 | Pflaster | 56, 57, 58, 59 |
  | 125 | Stammwand | 28, 29, 30, 31 |
  | 126 | Stammwand Schnee | 44, 45, 46, 47 |
  | 127 | Schattenland (Ruinen) | 60, 61, 62, 63 |
- FALL_OF (Wasserfall-Art je Wand):
  - 120, 121, 123, 127 → A1 9 „Waterfall C (Cliff)"
  - 122 → A1 7 „Waterfall B (Dirt Wall)"
  - 124 → A1 5 „Waterfall A (Stone Wall)"
- isA4Top(k) = k>=80 && floor((k-80)/8)%2==0, isA4Wall(k) = k>=88 && !isA4Top(k).
- Brückenstützen (Outside B): Holz 25 links, 24/26 Mitte abwechselnd, 27 rechts. Stein 29 links, 28/30 Mitte, 31 rechts.
- Leitern (Outside B):
  - Haken oben auf dem Randfeld: 245 (Strickleiter), 244 (Metall).
  - Wandreihen abwechselnd 229/237 (Strickleiter) bzw. 228/236 (Metall).
  - Ranken 231/239 (ohne Haken).
- Klippen-Deko (B, alle gesperrt, also kein Leck):
  - Ranken-Paare 192/200, 193/201, 194/202.
  - Farn 195, Moos 203.
  - Keine Risse 196–199/204–207: Sie wirken als schwarze Löcher (im Muster gesehen).

Neue Felder im Kontext (buildWorld legt sie an, Rückgabe in ctx):
- TOPK (Uint8, Oberseiten-Art erzwingen, 0 = topKind)
- WTOP (Stufe der Oberkante über einer Wandzelle)
- FALL (A1-Art eines Wasserfalls, 0 = keiner)
- TRUNK (Stammwand)
- TSTAIR (Treppe in Ort oder Schauplatz)
- NSTAIR (Nordtreppe, Kür)
- LADDER
- RES (reserviert: Brückendeck, Kopf, Front, Schauplatz-Wege)
- NOENEMY
- overpasses[] (Weltkoordinaten der Gesamtkarte: {mx, my, w, h, axis:'V'|'H', front:0|1})
- waterfalls[] ({mx, my, h})

Funktionen:
a) buildWalls(T, box): Ersatz für worldgen Z. 121–135, wasserbewusst.
```
for x in box, for y in box: i=y*MW+x; a=L[i]; if(!a||WALLK[i]||FALL[i]) continue
  below=L[i+MW]; if(below>=a) continue
  top=TOPK[i]||topKind(x,y); kind=WALL_OF[top]; rows=2*(a-below); waterTop=isWater(BIO[i])
  for k=1..rows: j=i+k*MW; if(L[j]>=a) break
    if(waterTop && isWater(BIO[j])) { FALL[j]=FALL_OF[kind]; WTOP[j]=a; continue }
    WALLK[j]=kind; WTOP[j]=a
```
b) closeWallGaps(T): Läuft vor buildWalls, bis zu 4 Durchgänge.
  - Liegt unter einer Oberkante (Stufe a über Stufe b) innerhalb von 2·(a−b) Reihen wieder ein Feld mit Stufe ≥ a, dann werden die Felder dazwischen auf a gehoben (nur Land).
  - Damit gibt es keine Wandhöhen 1/3/5 mehr (heute 17 Spalten, z. B. Map008 (58,158)).
  - Flusskerbe: Steht unter einer Oberkante Wasser und bleibt in dieser Spalte nach 2·(a−b) Wandreihen kein Wasser mehr übrig, dann wird die Oberkante auf die Wasserstufe gesenkt. Die Wiederholung erzeugt eine Kerbe. So verdeckt Fels keinen Fluss mehr auf ganzer Breite.
c) decorateCliffs(T, rand):
  - Auf Wandspalten der Arten 120/121 mit genau 2 Reihen (nicht in Orten, nicht unter Treppen, Leitern oder Wasserfällen): mit 7 % ein Ranken-Paar, mit 3 % Farn oder Moos.
  - Alles auf Ebene 2, nur wo Ebene 2 leer ist.
d) forestEdges(T) (nach dem Kronendach Z. 359–367, vor Bäumen und Deko):
  - Fällt unter einer Kronendach-Zelle (CANOPY) die Kronenschicht weg, bekommen die 2 Felder darunter A4 125 (Taiga 126) auf Ebene 0.
  - Dazu WALLK = Art und TRUNK = 1.
  - Nur wenn beide Felder freier Waldboden sind: kein ROAD, TOWN, WALLK, Wasser oder OCC, und kein Feld im Abstand 1 zu ROAD.
  - Die vorhandenen Kronen B 114/115/122/123 bleiben. Das A4-Wald-Dach 117 wird nicht gebraucht (Muster: die Kronen decken es ohnehin).
e) bridgeDressing(T) (nach dem Malen der Straßen Z. 313–329):
  - Brücken in Kälte (Ufer überwiegend SNOW/TAIGA): A5 10/11/12 statt 2/3/4 und A5 7/14/15 statt 5/6/13.
  - Unter jeder Spalte einer O-W-Brücke liegt in der Reihe unter der Unterkante eine Wasserzelle ohne ROAD. Sie bekommt Stützen auf Ebene 2: Holzbrücke Holzmuster, Hauptstraße (Breite 3) Steinmuster.
  - Schatten setzt castShadows.
f) castShadows(T) + Höhenkanal (in gen_world, nach towns/content.apply, vor shapeAll):
  - Höhe H(c):
    - WALLK-Feld (nicht TRUNK): WTOP
    - TRUNK, CANOPY oder A3-Haus (Ebene-0-Art 48–79): L+1
    - sonst L
  - Für jedes „Bodenfeld" c (kein WALLK/A3/CANOPY): d = H(West) − L(c).
    - d == 1: Schattenbits 5 (linke Hälfte).
    - d ≥ 2: 15 (ganzes Feld), dazu im Feld östlich davon 5, wenn es gleich hoch und noch ohne Schatten ist.
  - Brücken: Bei V-Brücken bekommt das Wasserfeld östlich der rechten Spalte 5. Bei H-Brücken bekommt die Reihe unter dem Deck 3 (obere Hälfte).
  - Höhenkanal: w.L[4][i] = (Schatten & 15) | (min(L[i],3) << 4).
  - Die Engine liest nur die Bits 0–3 (rpg_core _drawShadow, ShaderTilemap und Canvas-Tilemap geprüft, auch die Cache-Logik mit −shadowBits). Der Software-Renderer des MCP (render.js) liest ebenfalls nur bits & 15.
  - Bits 4–5 sind damit eine kostenlose Höhenkarte für Plugins (WeltTiefe.stufe, WeltAtmosphaere, WeltKlang) und für Tests.
  - Hinweis: Der MV-Editor könnte Werte ab 16 seltsam anzeigen. Das ist egal, weil die Karten erzeugt werden.
g) sanitizeEdges(grid) – Kantenschutz, generisch für Welt, Innenräume und Dungeons. In gen_world direkt vor w.shapeAll; in interiors/dungeons vor deren Formberechnung.
```
für jede Zelle i mit Ebene-0-Autotile k:
  mask = 0
  wenn isA4Top(k): für d in {W:4, O:6, N:8}: wenn key0(Nachbar) != key0(i) → mask |= bit(d)   // Süd sperrt nie
  wenn isA4Wall(k): mask = 0x0f
  wenn mask == 0 oder ALLOW[i] (Brückenkopf/Deck/Front): weiter
  für z = 3..1: t = Ebene z; wenn !t oder flags[t]&0x10: weiter
    wenn flags[t]&0x20 (Leiter): stopp
    wenn (flags[t] & mask) != mask: Ebene z = 0 (entfernen), weiter prüfen   // t wäre in einer gesperrten Richtung begehbar
    sonst stopp
```
  - key0 ist derselbe Schlüssel wie in shapeAll (ctx.groupKey(0, i, kind)). Weil der Schutz vor shapeAll läuft, bekommen Nachbar-Überlagerungen automatisch saubere Ränder.
  - Das ersetzt alle Einzelkorrekturen: worldgen Z. 284–294, deco, Straßen Z. 228–233, content Z. 61, Orts-Wege und künftige Funde.
  - Damit Straßen nicht sichtbar „angeknabbert" werden: Im A* kosten Randfelder +2 (Straßen halten 1 Feld Abstand zur Kante).
h) chunkNotes(ctx, cx, cy): Notiz-Zusätze je Teilkarte. Lokal gilt lx = mx − cx·K, ly = my − cy·K, nur Einträge innerhalb 0..223:
  - `<Ueber:x,y,b,h,A,f;…>` (Format in 4.1)
  - `<Wasserfall:x,y,h;…>` (Fußpunkt Mitte, Höhe)
  - Ergänzt gen_world Z. 37: note: `<Welt:cx,cy>` + Zusätze.

1.2 lib.mjs
- emptyMap(...) bekommt `parallax = {name:'', loopX:false, loopY:false, sx:0, sy:0}` und gibt parallaxName/LoopX/LoopY/Sx/Sy/Show weiter. note wird schon durchgereicht.
- `shapeGrid(W, H, data, group)`: Hilfsfunktion für Innenräume und Dungeons. Sie verpackt data in World, ruft shapeAll(group) auf und schreibt zurück. Rand außerhalb gilt als gleich, wie heute.
- Kür (nur für Nordtreppen 3.3): shapeAll ruft group(z, i, -1) auch für Nicht-Autotiles auf. Standard-Rückgabe −1, also unverändertes Verhalten.

1.3 groupKey (worldgen Z. 426–430) – geändert
```
z==0 && isA4Top(k)        → 1000 + L[i]        (wie bisher)
z==0 && k < 16 && k != 15 → 2000               (NEU: Wasserfälle 5/7/9/11/13 gehören dazu → Bach fließt
                                                 ohne Uferlinie in den Fall, geprüft in muster_welt2.png;
                                                 die Seitenkanten des Falls entstehen gegen die Felswand)
z==0 && k == -1           → NSTAIR[i] ? 1000+L[i] : -1   (nur Kür Nordtreppe)
sonst                     → k
```

==========================================================================
2. STUFE 1 – SOFORT SICHTBAR (geringes Risiko)
==========================================================================
2.1 Autotile-Formen in Innenräumen und Dungeons (größter Einzelgewinn)
- Befund: interiors.mjs und dungeons.mjs schreiben alle Autotiles mit Form 0. Es gibt keine Deckenränder, keine Wandober- und Unterkanten, keine Thekenkanten (_drawTableEdge), keine Teppichränder. Das betrifft 79 Innenräume und 8 Dungeons. Der Schattenturm zeigt schwarze Kästen statt Mauerkronen.
- Lösung:
  - Am Ende von buildInterior: shapeGrid(W, H, data) (Standard: gleiche Art = verbunden).
  - Am Ende von genCave: shapeGrid(W, H, data).
  - Vorher sanitizeEdges mit dem jeweiligen Kachelsatz.
- Prüfen: Vorher/Nachher-Bilder (render_all.cjs), compare_game.cjs (Innenraum „gasthaus-linde" und „bienenhoehle" müssen weiter 100 % gleich sein, Spiel und Karte nutzen dieselben Daten).

2.2 Kantenschutz (siehe 1.1 g)
- Ziel: 0 Kanten-Lecks (heute 326, im Spiel bestätigt).
- Neuer Test: kanten_test.mjs (9.2).

2.3 Ost- und Hausschatten + Höhenkanal (1.1 f)
- Erwartung: ca. 4100 Felder Ostschatten an Klippen (gemessen), dazu Häuser und Waldkanten.
- Licht kommt von links oben, wie bei den RTP-Schatten des Editors.

2.4 Klippen-Deko (1.1 c)

2.5 Waldkante mit Stammwand (1.1 d)
- Ca. 3500 Spalten. Dichte Wälder bekommen eine sichtbare „Höhe", siehe muster_wald.png.
- Ostschatten am Kronendach (CANOPY gilt als höher).

2.6 Brücken, Stege, Kaimauer
- Flussbrücken: Schnee-Varianten, Stützen unter O-W-Brücken, Schatten (1.1 e).
- Moorwinkel (cozyTown water-Modus):
  - Neben dem Steg (A2 43 auf Ebene 1 über A1-Wasser) liegt in der Reihe darunter eine Wasserzelle ohne Steg und ohne Haus.
  - Sie bekommt Holzstützen B 25/24/26/27 auf Ebene 2 (Pfahlbau-Wirkung). Gleiches gilt für den Möwenkap-Pier (towns.mjs pier()).
- Möwenkap-Kaimauer (neu, towns.mjs oder town_cozy):
  - Ortsfeld (Land) mit Meer-Südnachbar, und darunter ist noch Meer, und es ist kein Pier: Die Meerzelle bekommt auf Ebene 0 A5 65 „Ledge (Port, Center)" (64 linkes Ende, 66 rechtes Ende, 67 einzeln), Ebene 1 = 0.
  - Ergebnis: steinerne Hafenkante, gesperrt, Schiff ebenfalls.

2.7 Kleine Korrekturen
- Wasserarten (worldgen Z. 255): Schneeufer → A1 4, Sandufer → A1 10, sonst 0. Bisher waren 8 und 10 vertauscht.
- Für Bergbäche gilt: Ufer-Oberseite 115 → 4, 113/119 → 8, 114 → 10, sonst 0.
- Hügeltreppe (Z. 147): zusätzlich !isWater(BIO[i+MW]) && !isWater(BIO[i+2MW]). Bisher standen 8 Treppen auf Bachzellen.
- Treppenkacheln nach STAIRS_BY_WALL[WALLK[i]] (Z. 316–321). Das Schattenland bekommt Ruinentreppen statt Erdtreppen.
- content.mjs stampEntrance:
  - Die Felsoberseite (3 Reihen) bekommt L = Basis+1, die Wandreihen WALLK/WTOP.
  - Damit verschmilzt der Eingangsfels auf Stufe-1-Plateaus (Mine, Eisgrotte, Schattenturm) nicht mehr mit dem Plateau und wirft Schatten.

==========================================================================
3. STUFE 2 – MEHR HÖHE, WASSERFÄLLE, ZUGÄNGE
==========================================================================
3.1 Relief-Erweiterungen (neues Modul tiefe_relief.mjs, Funktion extraHeight(T, x, y, i, b))
- Wird in der Höhenschleife worldgen Z. 64–74 nach den bestehenden Regeln aufgerufen, also vor dem Glätten und der Mindesttiefe. Damit gelten dieselben Regeln gegen dünne Streifen.
- Neue Rauschfelder mit festen Seeds 621–626.

| Merkmal | Regel | Stufe | Oberseite/Wand |
|---|---|---|---|
| Kuppen (Hügel mit 2. Stufe) | Wiese/Steppe, L==1, nH(x/24)>0.80 und nH2(x/120)>0.5 | 2 | 112/120 |
| Tafelberge | Wüste oder Steppe, m = nM(x/38)+0.25·nM2(x/9): m>0.74 → ≥1, m>0.86 → 2; nicht nearTown(14), nicht ≤20 an Dungeons | 1–2 | Wüste 114/122, Steppe 112/120 (TOPK) |
| Firnfelder | SNOW, nS(x/30)>0.72, nicht nearTown(14) | 2 | 115/123 |
| Schattenland-Zacken | CURSED, s=nC2(x/26)>0.74 | 2 | 119/127 |
| Schattenland-Krater | CURSED, s<0.20, nicht ≤25 am Schattenturm | 0 | Boden A2 24 (Dirt) + A2 23 (Fissures) mit nE>0.6, Knochen C 24/25 |
| Steilküste | Land ≤25 Felder vom Meer, Küstenrauschen nK3(x/45)>0.66; nicht ≤80 an Möwenkap, nicht ≤40 am Insel-Dungeon (950,936), nicht nearTown(20); nur wo das Meer 4 Reihen tief Meer bleibt | 1 | Wiese/Wald im Inland: 112/120, sonst 114/122 |

- topKind() beachtet zuerst TOPK, danach: DESERT mit L≥1 → 114 (heute fällt Wüste auf Gras 112 zurück).
- Malen (Z. 280–282): Krater-Boden im Schattenland mit L==0 ist A2 24 statt A2 16 (heute grünes Gras).
- Zählen und in gen_world ausgeben: Zellen je Stufe vorher/nachher, Anzahl der Tafelberge, Kuppen, Krater und Küstenkilometer.

3.2 Gewässer auf Hochflächen und Bergbäche mit Wasserfällen (tiefe_relief.mjs)
Wasser darf jetzt eine Stufe haben: L[i] für Wasser = Wasserstufe, Standard 0. Alle Stellen mit `isWater → continue` bleiben gleich, weil dort L ohnehin 0 ist.

carveMountainStreams(T, n = 8) – nach buildWalls, vor den Straßen:
```
Quellen: Raster 7×7, Zellen mit L≥2, BIO in {MOUNTAIN, SNOW, TAIGA}, ≥20+r von Orten, ≥25 von Dungeons, ≥16 von Kerngrenzen
simulieren(x0,y0): lvl=L; x=x0; y=y0; Weg=[]; drops=0
  Schleife (max 400):
    Bachzellen (x,y),(x+1,y); Ufer (x-1,y),(x+2,y) müssen L>=lvl haben, sonst seitlich ±1..±4 suchen, sonst Ende
    Süd (y+1) gleich lvl und kein WALLK → y++ (alle 6 Schritte Mäander ±1 per Rauschen, nur auf gleicher Stufe)
    Süd ist WALLK-Band (Fall): Breite x-1..x+2 muss gerade Wand sein; Band = rows=2Δ Zellen;
         unter dem Band (y+rows+1) muss Land mit L==lvl-Δ, ohne WALLK, liegen → Fall merken, y += rows+1, lvl -= Δ, drops++
    lvl==0 und ≥12 Schritte nach dem letzten Fall → Ende (Teich 6×4, BIO=LAKE)
    trifft vorhandenes Binnenwasser → Ende (verbunden)
  Wertung = drops*20 + min(Länge,80); beste n mit Abstand ≥90 wählen
Ausführen: Bachzellen BIO=RIVER, L bleibt (= Wasserstufe); Fallband: WALLK=0, FALL=FALL_OF[Wandart], BIO=RIVER, L=untere Stufe;
           waterfalls.push({mx: Mitte, my: Fußreihe, h: rows})
```
- Quellfälle an den 3 Flussquellen von Entwurf 1 (470,400), (600,470), (420,450):
  - Liegt nördlich innerhalb von 20 Feldern eine Südwand, wird der Fluss mit demselben Verfahren rückwärts nach Norden verlängert: 3 breit, bis 12 Felder auf die Hochfläche.
  - Am Ende eine Quelle als Teich 5×4. An der Wand entsteht ein Wasserfall.
  - Felsenhall (527,407) bekommt so einen Fall in Sichtweite.
- Straßen-A*:
  - cellCost: FALL → 0 (gesperrt).
  - Flusszellen auf Hochflächen sind ganz normale Brückenstellen (gleiche Stufe beider Ufer).
- Wasserkacheln: WKIND nach Ufer-Oberseite (2.7).
- Ziel: mindestens 6 Bergbäche mit zusammen mindestens 12 Fallstufen, plus 2–3 Quellfälle. Liste der Positionen in der gen_world-Ausgabe.
- Schnittstelle Musik-Gruppe: Notiz `<Wasserfall:x,y,h>` je Teilkarte (1.1 h). WeltKlang kann dort die BGS „River" nach Entfernung lauter machen.

3.3 Zugänge zu Hochflächen: plateauAccess(T), nach den Straßen, ersetzt den HILLSTAIR-Block Z. 136–152
- Für jede Komponente gleicher Stufe ab 16 Feldern (Land, kein WALLK/TRUNK) ohne vorhandene Treppe:
  1. Südtreppe:
     - Randfeld c mit gerader Wandspalte darunter, Δ=1 bevorzugt, sonst 2.
     - Wandnachbarn links und rechts sind auch Wand.
     - Unter der Wand liegt begehbares Tiefland (kein Wasser, WALLK, TOWN, OCC).
     - Gewählt wird der Kandidat, der der Komponentenmitte am nächsten liegt, bei Gleichstand der näher an einer Straße.
     - Breite 1 (<200 Felder) oder 2. Markiert ROAD=3, gemalt nach STAIRS_BY_WALL.
  2. Sonst Strickleiter:
     - Nur an einer 2-Reihen-Wand.
     - Das Randfeld darf keine Ecke sein: Nachbarn W/O/N haben die gleiche Stufe, also kein Leck.
     - Kacheln: B 245 auf dem Randfeld, 229 und 237 auf den Wandreihen. Bei 4 Reihen 229, 237, 229, 237.
     - LADDER=1, OCC=1.
  3. Sonst (Kür) Nordtreppe:
     - 2 Reihen A5-Treppe (nach Oberseite) als Kerbe am Nordrand, NSTAIR=1.
     - Nur mit der lib-Option aus 1.2/1.3, sonst bleibt die Fläche unzugänglich.
     - Melden: maximal 5 erlaubt.
- Große Flächen (>2000 Felder) bekommen 2 Zugänge.
- Ziel: 0 Hochflächen ab 16 Feldern ohne Zugang (heute 56). Prüfung in kanten_test.mjs über den Höhenkanal.

3.4 Aussichtspunkte (content.afterShape, nach dem Erreichbarkeitslauf)
- Kandidaten:
  - Erreichbare Südrand-Felder von Flächen mit Stufe ≥ 2.
  - Freie Sicht: 8 Reihen darunter keine Stufe ≥ der eigenen.
  - ≥25 Felder von Orten, Abstand untereinander ≥70.
  - Höchstens 12 Stück.
- Ereignis „Aussicht" (Auslöser Aktion, Priorität unter Figur, ohne Bild), daneben das Schild B 73 (gesperrt). Liste:
  1. Text: „Ein Aussichtspunkt. Von hier oben sieht man weit über das Land."
  2. Karte rollen (Code 204) [2, 8, 4].
  3. Warten 50.
  4. Karte rollen [8, 8, 4].
  5. Beim ersten Mal: VAR.geheimnisse +1 und 50 Gold. Selbstschalter A.
- Während das Ereignis läuft, prüft WeltNahtlos nicht (check() kehrt bei isEventRunning zurück). Es gibt also keinen Wechsel mitten im Rollen.

3.5 Straßen
- Kosten +2 für Randfelder.
- FALL gesperrt.
- Brücken bleiben gerade.
- Hinweis: Neues Relief verändert Straßenführungen. Deshalb nach dieser Stufe wt_plan und walkthrough --test neu laufen lassen (9.5).

==========================================================================
4. STUFE 3 – BRÜCKEN ZUM DARUNTER-DURCHGEHEN
==========================================================================
4.1 Datenformat
- Kartennotiz `<Ueber:x,y,b,h,A,f;…>`: Deck-Rechteck in Kartenfeldern.
  - A = V (Weg auf der Brücke Nord–Süd) oder H (Ost–West).
  - f = Frontreihen direkt unter einem H-Deck (Bögen oder Stützen), 0 oder 1.
- Brückenköpfe sind die Felder direkt vor den Deck-Enden in Achsrichtung: V oberhalb und unterhalb, H links und rechts.
- Keine Regionen und keine Geländemarken: Ebene 5 bleibt frei für Biome und Musik.
- Generator-Regeln:
  - Decks ≥16 Felder von jeder Kerngrenze entfernt (kein Teilkarten-Wechsel auf der Brücke).
  - Nie über schiffbarem Wasser.
  - Brückenköpfe sind begehbares Land der oberen Ebene.
  - Auf Deck, Kopf und Front keine Ereignisse und keine Deko (RES/OCC, NOENEMY).
  - Jede Überführung ist eine Abkürzung oder ein Bonusweg, nie der einzige Weg zu Pflichtinhalt.

4.2 Plugin Projekt/js/plugins/WeltTiefe.js (Entwurf, ES5, eigene Umsetzung; OverpassTile wird NICHT verwendet)
```js
/*:
 * @plugindesc Ueberfuehrungen (unter Bruecken durchgehen), Hoehenkanal, Rettung alter Spielstaende.
 * @author Open-World-RPG
 * @help Notiz <Ueber:x,y,b,h,A,f;...> (A = V oder H, f = Frontreihen unter H-Deck).
 * Wer von einem Brueckenkopf laengs aufs Deck geht, ist "oben": laeuft nur laengs, z = 5.
 * Alle anderen sind "unten": auf Deck/Front zaehlen nur Ebene 0/1, das Deck liegt ueber ihnen.
 * Ebenen stossen nicht zusammen und loesen sich nicht aus. Ebene 4 Bits 4-5 = Hoehenstufe.
 */
var WeltTiefe = WeltTiefe || {};
(function() {
    'use strict';
    var T = WeltTiefe, DV = 1, DH = 2, FR = 3, EV = 4, EH = 5;
    T.grid = null; T.w = 0; T.h = 0;
    function deck(v) { return v === DV || v === DH; }
    function kopf(v) { return v === EV || v === EH; }
    function laengs(v, d) { return (v === DV || v === EV) ? (d === 2 || d === 8) : (d === 4 || d === 6); }
    T.at = function(x, y) { var g = T.grid; return (!g || x < 0 || y < 0 || x >= T.w || y >= T.h) ? 0 : g[y * T.w + x]; };
    T.bauen = function() {
        T.grid = null;
        var s = $dataMap && $dataMap.meta && $dataMap.meta.Ueber;
        if (!s || s === true) return;
        var w = $dataMap.width, h = $dataMap.height, g = new Uint8Array(w * h);
        function put(x, y, v, force) { if (x >= 0 && y >= 0 && x < w && y < h && (force || !g[y * w + x])) g[y * w + x] = v; }
        String(s).split(';').forEach(function(t) {
            var p = t.split(','); if (p.length < 5) return;
            var x = +p[0], y = +p[1], bw = +p[2], bh = +p[3], v = p[4].trim() === 'V', f = +(p[5] || 0), i, j;
            for (j = y; j < y + bh; j++) for (i = x; i < x + bw; i++) put(i, j, v ? DV : DH, true);
            if (v) for (i = x; i < x + bw; i++) { put(i, y - 1, EV); put(i, y + bh, EV); }
            else {
                for (j = y; j < y + bh; j++) { put(x - 1, j, EH); put(x + bw, j, EH); }
                for (j = 0; j < f; j++) for (i = x; i < x + bw; i++) put(i, y + bh + j, FR);
            }
        });
        T.grid = g; T.w = w; T.h = h;
    };
    T.stufe = function(x, y) { return ($gameMap.tileId(x, y, 4) >> 4) & 3; };
    function boden(x, y, d) {
        var flags = $gameMap.tilesetFlags(), bit = (1 << (d / 2 - 1)) & 0x0f;
        for (var z = 1; z >= 0; z--) {
            var f = flags[$gameMap.tileId(x, y, z)];
            if (f & 0x10) continue;
            if ((f & bit) === 0) return true;
            if ((f & bit) === bit) return false;
        }
        return false;
    }
    // true/false = Sonderregel, null = Engine entscheidet
    T.schritt = function(x, y, d, oben) {
        if (!T.grid) return null;
        var x2 = $gameMap.roundXWithDirection(x, d), y2 = $gameMap.roundYWithDirection(y, d);
        var a = T.at(x, y), b = T.at(x2, y2);
        if (!deck(a) && !deck(b) && a !== FR && b !== FR) return null;
        if (!$gameMap.isValid(x2, y2)) return false;
        if (deck(a) && oben) return laengs(a, d) && (deck(b) || kopf(b));
        if (kopf(a) && deck(b)) return laengs(b, d);          // Auffahrt
        if (kopf(b)) return false;                             // von unten nie auf den Kopf
        var raus = (deck(a) || a === FR) ? boden(x, y, d) : $gameMap.isPassable(x, y, d);
        var rein = (deck(b) || b === FR) ? boden(x2, y2, 10 - d) : $gameMap.isPassable(x2, y2, 10 - d);
        return raus && rein;
    };
    T.passUnten = function(x, y, d) {                          // Planer/Autopilot: Bruecken nur von unten
        var x2 = $gameMap.roundXWithDirection(x, d), y2 = $gameMap.roundYWithDirection(y, d);
        if (kopf(T.at(x, y)) && deck(T.at(x2, y2))) return false;
        var r = T.schritt(x, y, d, false);
        return r !== null ? r : ($gameMap.isPassable(x, y, d) && $gameMap.isPassable(x2, y2, 10 - d));
    };
    T.gleicheEbene = function(a, b, x, y) {
        var v = T.at(x, y);
        return (!deck(v) && v !== FR) || !!a._wtOben === !!b._wtOben;
    };
    var _imp = Game_CharacterBase.prototype.isMapPassable;
    Game_CharacterBase.prototype.isMapPassable = function(x, y, d) {
        var r = T.schritt(x, y, d, !!this._wtOben);
        return r === null ? _imp.call(this, x, y, d) : r;
    };
    var _rbd = Game_CharacterBase.prototype.refreshBushDepth;
    Game_CharacterBase.prototype.refreshBushDepth = function() {
        var v = T.at(this._x, this._y);
        if (kopf(v)) this._wtOben = true; else if (!deck(v)) this._wtOben = false;
        _rbd.call(this);
        if (this._wtOben && deck(v)) this._bushDepth = 0;
    };
    var _sz = Game_CharacterBase.prototype.screenZ;
    Game_CharacterBase.prototype.screenZ = function() {
        if (this._wtOben && T.grid && (deck(T.at(Math.floor(this._realX), Math.floor(this._realY))) ||
            deck(T.at(Math.ceil(this._realX), Math.ceil(this._realY))))) return 5;
        return _sz.call(this);
    };
    Game_CharacterBase.prototype.isCollidedWithEvents = function(x, y) {
        var self = this;
        return $gameMap.eventsXyNt(x, y).some(function(e) { return e.isNormalPriority() && T.gleicheEbene(self, e, x, y); });
    };
    Game_Event.prototype.isCollidedWithEvents = function(x, y) {
        var self = this;
        return $gameMap.eventsXyNt(x, y).some(function(e) { return T.gleicheEbene(self, e, x, y); });
    };
    var _cwp = Game_Event.prototype.isCollidedWithPlayerCharacters;
    Game_Event.prototype.isCollidedWithPlayerCharacters = function(x, y) {
        return _cwp.call(this, x, y) && T.gleicheEbene(this, $gamePlayer, x, y);
    };
    var _sme = Game_Player.prototype.startMapEvent;
    Game_Player.prototype.startMapEvent = function(x, y, triggers, normal) {
        var v = T.at(x, y);
        if (!deck(v) && v !== FR) return _sme.call(this, x, y, triggers, normal);
        if ($gameMap.isEventRunning()) return;
        var self = this;
        $gameMap.eventsXy(x, y).forEach(function(e) {
            if (e.isTriggerIn(triggers) && e.isNormalPriority() === normal && T.gleicheEbene(self, e, x, y)) e.start();
        });
    };
    var _ett = Game_Event.prototype.checkEventTriggerTouch;
    Game_Event.prototype.checkEventTriggerTouch = function(x, y) {
        if (T.gleicheEbene(this, $gamePlayer, x, y)) _ett.call(this, x, y);
    };
    var _iop = Tilemap.prototype._isOverpassPosition;      // gilt auch fuer ShaderTilemap (erbt)
    Tilemap.prototype._isOverpassPosition = function(mx, my) {
        var v = T.at(mx, my);
        return deck(v) || v === FR || _iop.call(this, mx, my);
    };
    var _setup = Game_Map.prototype.setup;                  // auch bei WeltNahtlos.swap
    Game_Map.prototype.setup = function(mapId) { _setup.call(this, mapId); T.bauen(); };
    var _oml = Scene_Map.prototype.onMapLoaded;             // Spielstand laden, Rueckkehr aus Menue/Kampf
    Scene_Map.prototype.onMapLoaded = function() { T.bauen(); _oml.call(this); };
    var _ptr = Game_Player.prototype.performTransfer;
    Game_Player.prototype.performTransfer = function() {
        var t = this.isTransferring(); _ptr.call(this);
        if (t) { var o = kopf(T.at(this.x, this.y)); this._wtOben = o; this.followers().forEach(function(f) { f._wtOben = o; }); }
    };
    // v0.1-Spielstaende: Steht die Figur nach dem Laden in einer neuen Wand, auf das naechste freie Feld
    var _lg = DataManager.loadGame;
    DataManager.loadGame = function(id) { var ok = _lg.call(this, id); if (ok) T._pruefen = true; return ok; };
    var _st = Scene_Map.prototype.start;
    Scene_Map.prototype.start = function() { _st.call(this); if (T._pruefen) { T._pruefen = false; T.retten(); } };
    T.retten = function() {
        var p = $gamePlayer; if (p.isInVehicle()) return;
        var frei = function(x, y) { return [2, 4, 6, 8].some(function(d) { return p.isMapPassable(x, y, d); }); };
        if (frei(p.x, p.y)) return;
        for (var r = 1; r <= 8; r++) for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) {
            if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
            var x = p.x + dx, y = p.y + dy;
            if ($gameMap.isValid(x, y) && frei(x, y)) { p.locate(x, y); return; }
        }
    };
})();
```
Notizen zur Umsetzung:
- Reihenfolge in plugins.js: WeltNahtlos, WeltKampfhintergrund, WeltTiefe, WeltAtmosphaere (WeltKlang der Musik-Gruppe beliebig danach).
- WeltNahtlos.swap ruft $gameMap.setup auf, also wird das Gitter vor ss._tilemap.refresh() neu gebaut. Die Ebene des Spielers bleibt erhalten. Sie wird mit gespeichert (Eigenschaft von Game_CharacterBase).
- Gefolge: Es ist „through". Seine Ebene folgt über refreshBushDepth den Feldern.
- Fahrzeuge: Decks nie über schiffbarem Wasser, deshalb keine Sonderregel für isShipPassable nötig.

4.3 Schauplätze „Schluchtberg" (neues Modul schauplaetze.mjs, placeCanyonMesas(T))
- Läuft nach Orten, Terrassen und closeWallGaps und vor buildWalls. Die Straßen werden danach gesucht und weichen dem Berg aus.
- Standortsuche:
  - Kasten 44×40, alles Land gleicher Stufe.
  - Kein Wasser ≤6, keine Stadt ≤70, kein Dungeon ≤40, Kerngrenze ≥24.
  - ≥20 Felder Abstand zu den Geraden zwischen verbundenen Orten (roadLinks aus Z. 202–206 vorziehen).
  - Je Stil der beste Standort (größte freie Fläche), untereinander ≥150 Abstand.
  - Gefunden wurden z. B.:
    | Stil | Kandidaten (Welt) |
    |---|---|
    | sand | (826,424), (718,640) |
    | erde | (310,628), (490,628) |
    | schnee | (346,256), Taiga (442,118) |
- Stile:
  | Stil | Oben/Wand | Weg | Treppe | Deck | Stützen | Fall |
  |---|---|---|---|---|---|---|
  | sand | 114/122 | A2 34 | A5 40–42 | B 19 „Wood Bridge (H)" | Holz | 7 |
  | erde | 113/121 | A2 17 | A5 28–30 | B 17 „Log Bridge (H)" | Holz | 9 |
  | schnee | 115/123, Basis Stufe 1, Berg Stufe 3 | A2 41 | A5 44–46 | B 21 „Stone Bridge (H)" | Stein | 9 |
- Geometrie relativ zur Schluchtmündung (mx,my) am Südrand, Basisstufe b:
  - Berg: Ellipse um (mx, my−12), rx 17, ry 12, Rand ±2 per Rauschen. L=b+2, TOPK=Stil.
  - Schlucht:
    - x∈[mx−2, mx+1] für y∈[my−16, my], Mäander ±1 je 4 Reihen.
    - Kessel: Ellipse (mx, my−20), rx 5, ry 5.
    - L=b. Die Wände (4 Reihen am Kesselnordrand) setzt buildWalls.
  - Brücke:
    - H-Deck in den Reihen yb=my−9 und yb+1 über allen Schluchtfeldern dieser Reihen.
    - Köpfe: die Bergfelder links und rechts.
    - Front: Reihe yb+2 mit Stützen (25…27 bzw. 29…31).
    - overpasses.push({mx: x0, my: yb, w, h:2, axis:'H', front:1}).
    - Deckkacheln auch auf die Köpfe legen (ALLOW-Maske, damit sanitizeEdges sie lässt).
  - Treppe: 3 breit in der Südwand östlich der Mündung, x∈[mx+6, mx+8], TSTAIR/ROAD=3.
  - Wege:
    - Oben von der Treppe nach Norden bis yb, dann west zum Kopf, über das Deck, weiter 6 Felder zum Aussichtspunkt am Westrand.
    - Unten 2 breit von der Mündung durch die Schlucht in den Kessel.
    - Wege nie auf Randfeldern (die Kosten verhindern das).
- Inhalt:
  - Kessel: Feuerstelle B 83 (gesperrt), Reisende/r mit Hinweis „Die Brücke dort oben hat mein Großvater gebaut …" (Figuren aus TRAVELERS) und eine versteckte Truhe (zählt in Variable Geheimnisse).
  - Westlicher Aussichtspunkt: Ereignis wie 3.4 plus Truhe mit besserer Beute (LOOT nach Biom, eine Stufe höher).
  - Der Westteil oben ist nur über die Brücke erreichbar (Bonusweg).
- Masken: RES für Deck, Kopf, Front und Wege; NOENEMY für den ganzen Kasten.
- Schatten: Die Schlucht bekommt am Westhang automatisch 15+5 (Δ=2). Das ergibt eine tiefe, dunkle Schlucht wie im Muster.
- Namensschild am Eingang (Ereignis „Schild" mit Name):
  - sand: „Rotfelsschlucht"
  - erde: „Grünklamm"
  - schnee: „Frostklamm"

4.4 Planer, Autopilot, Erreichbarkeit
- reach.mjs makePass: neuer optionaler Parameter deckAt(x,y) (0/1–5 wie im Plugin).
  - Semantik „nur unten": Auf Deck/Front zählen nur Ebene 0/1, Schritt Kopf→Deck gesperrt.
  - content.afterShape (Truhen, Figuren, Gegner) nutzt das. So landet nichts nur oben.
- reach_game.cjs: BFS über Zustände (Feld, oben 0/1) mit genau den Regeln von WeltTiefe.schritt.
  - Kleine Node-Kopie der Funktion; boden() mit Ebene 1/0; Brückenköpfe und Decks aus den Notizen. Bei --welt aus den Kernen der Teilkarten in Weltkoordinaten.
  - Neue Ausgabe je Überführung: „oben erreichbar ja/nein, unten durchquerbar ja/nein". Beides muss ja sein.
- wt_auto.js localRoute: statt `$gameMap.isPassable(cx,cy,d) && $gameMap.isPassable(nx,ny,10-d)` gilt `(window.WeltTiefe ? WeltTiefe.passUnten(cx, cy, d) : …)`.
- wt_plan.cjs (Welt-Dijkstra): Notizen der Teilkarten lesen. Für Deck/Front nur Ebene 0/1, Kopf↔Deck gesperrt.
- Damit nutzt der Walkthrough Brücken nur von unten. Das ist möglich, weil Überführungen nie der einzige Weg zu Pflichtinhalten sind.

==========================================================================
5. STUFE 4 – PARALLAX UND ATMOSPHÄRE
==========================================================================
5.1 Plugin Projekt/js/plugins/WeltAtmosphaere.js (Entwurf)
Ebenen liegen im _baseSprite nach der Tilemap: über Boden und Figuren, unter Wetter und Bildern. Der Bildschirm-Farbton tönt sie mit. Sie überstehen den Teilkarten-Wechsel (sie hängen nicht an der Karte). Die Herkunft berechnet sich aus der Weltposition, deshalb springt nichts.

| Ebene | Bild | Mischung | Bewegung (Parallax) | Stärke |
|---|---|---|---|---|
| Wolkenschatten | ShadowClouds (1626×816, Alpha ≤76, nahtlos), tileScale 1.6 | normal | Weltposition ×1.0 + Wind (0.35, 0.12) px/Bild | 170 offen; ×(1−0.6·Wald); +60 Schattenland |
| Nebel 1 | Smog (nahtlos), tileScale 1.0 | normal, Tönung | ×1.15 + Wind (0.25, 0.05) | max(150·Sumpf, 130·Schattenland, 80·Höhe≥2) |
| Nebel 2 | Smog, tileScale 1.7 | normal, Tönung | ×1.35 + Wind (−0.15, 0.08) | 0.6 × Nebel 1 |
| Lichtstrahlen | SunLight_T (waagrecht nahtlos) | ADD | x: ×0.35 + Pendeln, y fest | 140·Wald·(1−Schattenland) |
| Lichtdunst | SunLightSmoke_T | ADD | x: ×0.6 + Zeit | 0.6 × Licht |
| Raumlicht | per Notiz (SunLightWide_LT/Thin_LT), nicht gekachelt | ADD | fest | aus Notiz |
| Vignette | IrisOut (816×624 = Bildschirm) | normal | fest | 80·Wald + 100·Schattenland; Dungeons 170 |

- Nebel-Tönung (nur WebGL über tint): Sumpf 0xCFE3C8, Schattenland 0xB89AD8, Höhe weiß.
- Wetter:
  - Schneeanteil ≥0.6 und Wetter „none" → changeWeather('snow', 4, 90). Unter 0.3 wieder aus.
  - Nur eigenes Wetter wird zurückgesetzt (Merker $gameScreen._wtSchnee).
- Schattenland-Ton:
  - Anteil ≥0.6 und Ton [0,0,0,0] → startTint([−34,−40,−6,50], 90). Unter 0.3 zurück.
  - Nur eigener Ton (Merker $gameScreen._wtTon).
- Anteile:
  - Alle 20 Bilder messen, 9×7 Stichproben (Schritt 2) um die Figur. Regionen: Wald 5, 9; Sumpf 10; Schattenland 14; Schnee 8, 9.
  - Höhe aus WeltTiefe.stufe ≥ 2 (Wolkenfetzen auf Bergen).
  - Gibt es WeltKlang mit einer Zonen-Abfrage (WeltKlang.zone()), werden deren geglättete Zonen genutzt. So passen Klang und Bild zusammen.
- Übergang: Deckkraft ±3 je Bild. Beim Aufbau des Spritesets sofort auf den Zielwert (kein Aufblitzen nach Menü oder Kampf).
- Andere Karten per Notiz: `<Licht:Bild,Deckkraft>`, `<Nebel:Deckkraft,RRGGBB>`, `<Vignette:Deckkraft>`, `<Wolken:Deckkraft>`. Kachelsatz 4 ohne Notiz: Vignette 170.
- Option: Im Optionen-Menü der Schalter „Licht & Nebel" (ConfigManager.weltAtmo, Standard an, für schwache Handys). Für Tests: WeltAtmosphaere.aktiv = false.
Code-Kern:
```js
var WeltAtmosphaere = WeltAtmosphaere || {};
(function() {
    'use strict';
    var A = WeltAtmosphaere, P = PluginManager.parameters('WeltAtmosphaere');
    A.aktiv = String(P['Aktiv'] || 'true') !== 'false';
    A.BILDER = ['ShadowClouds', 'Smog', 'SunLight_T', 'SunLightSmoke_T', 'SunLightWide_LT', 'SunLightThin_LT', 'IrisOut'];
    A.ziel = { wolken: 0, nebel: 0, licht: 0, vignette: 0 }; A.anteil = {}; A.nebelFarbe = 0xffffff;
    A.lichtBild = 'SunLight_T'; A.lichtKachel = true;
    function an() { return A.aktiv && ConfigManager.weltAtmo !== false; }
    function welt() { return !!(window.WeltNahtlos && WeltNahtlos.isWorldMap($gameMap.mapId())); }
    function notiz(n) { var m = $dataMap && $dataMap.meta; return m && m[n] && m[n] !== true ? String(m[n]).split(',') : null; }
    A.weltPx = function() {
        var x = $gameMap.displayX(), y = $gameMap.displayY();
        if (welt()) { var c = WeltNahtlos.chunkOf($gameMap.mapId()); x += c.cx * WeltNahtlos.K; y += c.cy * WeltNahtlos.K; }
        return { x: x * $gameMap.tileWidth(), y: y * $gameMap.tileHeight() };
    };
    A.messen = function() {
        var z = A.ziel; z.wolken = z.nebel = z.licht = z.vignette = 0;
        A.anteil = { wald: 0, sumpf: 0, schatten: 0, schnee: 0, hoehe: 0 };
        if (!an()) return;
        if (welt()) {
            var n = 0, c = A.anteil, px = $gamePlayer.x, py = $gamePlayer.y;
            for (var dy = -6; dy <= 6; dy += 2) for (var dx = -8; dx <= 8; dx += 2) {
                var x = px + dx, y = py + dy; if (!$gameMap.isValid(x, y)) continue;
                var r = $gameMap.regionId(x, y); n++;
                if (r === 5 || r === 9) c.wald++; if (r === 10) c.sumpf++; if (r === 14) c.schatten++;
                if (r === 8 || r === 9) c.schnee++;
                if (window.WeltTiefe && WeltTiefe.stufe(x, y) >= 2) c.hoehe++;
            }
            for (var k in c) c[k] = n ? c[k] / n : 0;
            z.wolken = Math.round(170 * (1 - 0.6 * c.wald) + 60 * c.schatten);
            z.nebel = Math.round(Math.max(150 * c.sumpf, 130 * c.schatten, 80 * c.hoehe));
            A.nebelFarbe = c.schatten > c.sumpf ? 0xb89ad8 : (c.sumpf > 0.2 ? 0xcfe3c8 : 0xffffff);
            z.licht = Math.round(140 * c.wald * (1 - c.schatten));
            z.vignette = Math.round(80 * c.wald + 100 * c.schatten);
            A.lichtBild = 'SunLight_T'; A.lichtKachel = true;
        } else {
            var l = notiz('Licht'), nb = notiz('Nebel'), v = notiz('Vignette'), w = notiz('Wolken');
            if (l) { A.lichtBild = l[0]; A.lichtKachel = false; z.licht = +l[1] || 90; }
            if (nb) { z.nebel = +nb[0] || 60; A.nebelFarbe = parseInt(nb[1] || 'ffffff', 16); }
            z.vignette = v ? +v[0] : ($gameMap.tilesetId() === 4 ? 170 : 0);
            z.wolken = w ? +w[0] : 0;
        }
    };
    var _cll = Spriteset_Map.prototype.createLowerLayer;
    Spriteset_Map.prototype.createLowerLayer = function() {
        _cll.call(this);
        var gw = Graphics.width, gh = Graphics.height, b = this._baseSprite;
        function kachel(name, blend, sc) { var s = new TilingSprite(ImageManager.loadParallax(name)); s.move(0, 0, gw, gh);
            s.blendMode = blend; s.tileScale.x = s.tileScale.y = sc; s.opacity = 0; b.addChild(s); return s; }
        this._atWolken = kachel('ShadowClouds', Graphics.BLEND_NORMAL, 1.6);
        this._atNebel1 = kachel('Smog', Graphics.BLEND_NORMAL, 1.0);
        this._atNebel2 = kachel('Smog', Graphics.BLEND_NORMAL, 1.7);
        this._atLicht = kachel('SunLight_T', Graphics.BLEND_ADD, 1.0);
        this._atDunst = kachel('SunLightSmoke_T', Graphics.BLEND_ADD, 1.0);
        this._atRaum = new Sprite(); this._atRaum.blendMode = Graphics.BLEND_ADD; this._atRaum.opacity = 0; b.addChild(this._atRaum);
        this._atVignette = new Sprite(ImageManager.loadParallax('IrisOut')); this._atVignette.opacity = 0; b.addChild(this._atVignette);
        A.messen(); this._atSofort = true;
    };
    var _upd = Spriteset_Map.prototype.update;
    Spriteset_Map.prototype.update = function() { _upd.call(this); if (this._atWolken) this.updateAtmosphaere(); };
    Spriteset_Map.prototype.updateAtmosphaere = function() {
        if (Graphics.frameCount % 20 === 0) { A.messen(); this.updateAtmoWetter(); }
        var z = A.ziel, t = Graphics.frameCount, p = A.weltPx(), sofort = this._atSofort; this._atSofort = false;
        function nah(s, ziel) { s.opacity = sofort ? ziel : s.opacity + Math.max(-3, Math.min(3, ziel - s.opacity)); }
        nah(this._atWolken, z.wolken); this._atWolken.origin.x = p.x + t * 0.35; this._atWolken.origin.y = p.y + t * 0.12;
        nah(this._atNebel1, z.nebel); nah(this._atNebel2, Math.round(z.nebel * 0.6));
        this._atNebel1.origin.x = p.x * 1.15 + t * 0.25; this._atNebel1.origin.y = p.y * 1.15 + t * 0.05;
        this._atNebel2.origin.x = p.x * 1.35 - t * 0.15; this._atNebel2.origin.y = p.y * 1.35 + t * 0.08;
        if (Graphics.isWebGL()) { this._atNebel1.tint = A.nebelFarbe; this._atNebel2.tint = A.nebelFarbe; }
        if (A.lichtKachel) {
            nah(this._atLicht, z.licht); nah(this._atDunst, Math.round(z.licht * 0.6)); nah(this._atRaum, 0);
            this._atLicht.origin.x = p.x * 0.35 + Math.sin(t / 240) * 20; this._atLicht.origin.y = 0;
            this._atDunst.origin.x = p.x * 0.6 + t * 0.1; this._atDunst.origin.y = 0;
        } else {
            if (this._atRaum._wtName !== A.lichtBild) { this._atRaum.bitmap = ImageManager.loadParallax(A.lichtBild); this._atRaum._wtName = A.lichtBild; }
            nah(this._atRaum, z.licht); nah(this._atLicht, 0); nah(this._atDunst, 0);
        }
        nah(this._atVignette, z.vignette);
    };
    Spriteset_Map.prototype.updateAtmoWetter = function() {
        var a = A.anteil, s = $gameScreen, aus = !an() || !welt();
        if (!aus && a.schnee >= 0.6 && s.weatherType() === 'none' && !$gameMap.isEventRunning()) { s.changeWeather('snow', 4, 90); s._wtSchnee = true; }
        else if (s._wtSchnee && (aus || a.schnee < 0.3)) { s.changeWeather('none', 0, 90); s._wtSchnee = false; }
        var t = s.tone(), null0 = t[0] === 0 && t[1] === 0 && t[2] === 0 && t[3] === 0;
        if (!aus && a.schatten >= 0.6 && !s._wtTon && null0) { s.startTint([-34, -40, -6, 50], 90); s._wtTon = true; }
        else if (s._wtTon && (aus || a.schatten < 0.3)) { s.startTint([0, 0, 0, 0], 90); s._wtTon = false; }
    };
    ConfigManager.weltAtmo = true;
    var _md = ConfigManager.makeData; ConfigManager.makeData = function() { var c = _md.call(this); c.weltAtmo = this.weltAtmo; return c; };
    var _ad = ConfigManager.applyData; ConfigManager.applyData = function(c) { _ad.call(this, c); this.weltAtmo = c.weltAtmo !== false; };
    var _ago = Window_Options.prototype.addGeneralOptions;
    Window_Options.prototype.addGeneralOptions = function() { _ago.call(this); this.addCommand('Licht & Nebel', 'weltAtmo'); };
})();
```

5.2 Bilder und Lizenz
- Neues Skript Werkzeuge/world/atmo_assets.mjs (idempotent, von gen_world aufgerufen wie tileset_fix):
  - Kopiert die Overlay-PNGs aus E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/parallax_Resource_Pack/material/parallaxes nach Projekt/img/parallaxes, nur wenn sie fehlen oder eine andere Größe haben.
  - Erzeugt Projekt/img/parallaxes/Schlucht.png aus dem RTP-Bild DarkSpace2.png: Original + senkrecht gespiegelte Kopie untereinander = 816×1632.
  - DarkSpace2 ist waagrecht nahtlos (gemessen 1.27), senkrecht nicht (14.7). Durch die Spiegelung wird es in beiden Richtungen nahtlos. Es zeigt eine Felsschlucht von oben.
- Lizenz:
  - Die Bilder stammen von BIT/O (laut sample_project/README.txt) aus dem offiziellen DLC „Parallax Resource Pack". Sie werden nur in diesem RPG-Maker-MV-Spiel verwendet.
  - Credits ergänzen: README.md (Abschnitt „Grafik"), STAND.md und Plugin-Hilfe.
  - Keine Plugins aus dem DLC übernehmen: Foreground.js und ParallaxLayerMap.js werden nicht genutzt, OverpassTile.js liegt nicht in einer erlaubten Quelle.
- Kür: ForestSummer.png für den Baumwipfelpfad (6.3).

5.3 Builds
- Werkzeuge/build/assets.js: zusätzlich img/parallaxes/<Name>.png für alle Namen in WeltAtmosphaere.BILDER. Die Namen per Regex aus der Plugin-Datei lesen (wie heute die Kampfhintergründe aus WeltKampfhintergrund.js).
  - Karten-Parallaxen (Schlucht, DarkSpace1) kommen schon über m.parallaxName.
- Werkzeuge/build/build_single.js:
  - Die Overlay-Bilder VERLUSTFREI umwandeln (Alpha!).
  - Regex `img\/parallaxes\/(ShadowClouds|Smog|SunLight[A-Za-z_]*|IrisOut)\.png` VOR der LOSSY-Regel prüfen und mit '-lossless 1' wie die Kachelsätze behandeln.
  - Test 9.5 prüft den Alphakanal in der Handy-HTML.

5.4 Dungeon-Hintergründe (Karten-Parallax, Engine-Standard)
- Schattenturm (Map307):
  - Leere statt Felsmasse: Felszellen mit Chebyshev-Abstand ≥2 zum Boden werden Leere. Ausgenommen sind die 2 Wandreihen über Boden und die Kronenreihe darüber.
  - Leere = Ebene 0 Dungeon A5 8 „Transparent" (Alpha 0 geprüft, gesperrt X).
  - Parallax DarkSpace1 (RTP, nahtlos in beiden Richtungen), LoopX/LoopY an, sx=sy=0. Er läuft mit halber Geschwindigkeit (parallaxOx = _parallaxX·24), dadurch wirkt der Abgrund tief.
  - Notiz `<Nebel:50,B89AD8><Vignette:190>`.
- Alte Zwergenmine (Map302) und Sonnengrab (Map303): Abgründe mit Brücken (7.3), Parallax Schlucht.png, LoopX/LoopY.
- Versunkener Tempel und Gezeitengrotte: `<Nebel:50,A0C8FF>`. Eisgrotte: `<Nebel:40,DDEEFF>`. Alle Dungeons: Vignette 170 (Standard).

==========================================================================
6. STUFE 5 – ORTE AUF MEHREREN EBENEN
==========================================================================
6.1 Mechanik
- Neues Datenmodul town_terraces.mjs: TERRASSEN[Ortsname] = {
  - stufen: [{form:'rect'|'ellipse', ...Maße relativ zur Ortsmitte, plus:1|2, stil:'gras'|'pflaster'|'sand'|'schnee'}],
  - luecken: [{rect, plus:0}],
  - treppen: [{x, breite, zu:'stufe-index'}],
  - leitern: [{x}],
  - bruecken: [{x, y, b, h, achse, front, deck: Kachel, stuetzen: 'stein'|'holz'}],
  - wege: [[x,y],…]  (erzwungene Gasse, z. B. unter der Brücke)
  - }
- Stile:
  | Stil | Oben/Wand | Treppe |
  |---|---|---|
  | gras | 112/120 | A5 24–26 |
  | pflaster | 116/124 („Ledge E (Paved)"/„Wall (Paved)") | A5 56–58 |
  | sand | 114/122 | A5 40–42 |
  | schnee | 115/123 | A5 44–46 |
- worldgen applyTownTerraces(T) direkt nach „Orte einebnen" (Z. 93–105):
  - Nur TOWN-Felder.
  - L = Ortsstufe + plus.
  - TOPK = Stil.
  - Lücken zurück auf die Ortsstufe.
  - Die Wände setzt buildWalls (Pflasterwand 124 sieht nach Stadtmauer aus).
- townStairs(T) nach buildWalls: In den angegebenen Spalten werden die Wandzellen unter dem Terrassenrand zu ROAD=3 + TSTAIR=1 (Breite wie angegeben).
- towns.mjs (TownPainter):
  - landOk(x,y,lvl?): lvl standardmäßig beliebig, aber nie Randfeld (Rand wie in 1.1 g aus L/WALLK berechnet: P.rim(x,y)).
  - ground(): überspringt WALLK/TSTAIR und Randfelder. Wichtig: Heute malt ground() über alles, auch über Wände (Fakt aus der Analyse).
  - clear(): Setzt ROAD nicht mehr auf 0, wenn TSTAIR gesetzt ist.
  - connectRoads, linkToLanes, pruneFinds.pass: Schritt nur bei gleicher Stufe ohne WALLK, oder senkrecht durch eine TSTAIR-Zelle (Treppe ↔ Fläche darüber/darunter).
- town_cozy.mjs:
  - free(x,y): wie bisher, aber ohne L==Ortsstufe; dafür !RES und !Randfeld.
  - fits(x,y,w,h,lvl): alle Zellen inkl. Rand und 2 Vorreihen haben L==lvl.
  - place(spec):
    - lvl = Ortsstufe + (spec.ebene ?? 0); 'beliebig' probiert beide.
    - Kandidaten nur auf dieser Stufe.
    - Neu spec.at = [x,y]: zuerst genau dort versuchen.
  - route(): Nachbar erlaubt, wenn TOWN und (gleiche Stufe, kein WALLK) oder (TSTAIR und senkrecht). Randfelder kosten +6. Keine Wege auf RES außer erzwungenen wege.
  - Gehege, Teiche, Marktstände: alle Zellen gleiche Stufe. Teiche nur auf Ortsstufe.
  - Brücken aus TERRASSEN:
    - Deck-Kacheln (Ebene 2) auf Deck und Köpfen.
    - Stützen in der Frontreihe.
    - RES/occupied setzen.
    - ctx.overpasses.push(...).

6.2 Die 8 Orte – jedes Mal eine andere Lösung (Startwerte, nach gen_world --png und render_all prüfen und feinjustieren)
| Ort | Idee | Terrassen (relativ zur Mitte) | Zugang | Schlüsselhaus oben |
|---|---|---|---|---|
| Lindenfeld (gruen, St. 0) | Ältestenhügel | Ellipse (0,−15) rx 10 ry 6, +1, gras | Wiesentreppe 3 breit bei x −1 | elder (+1). Wegweiser Ole sagt: „Oben auf dem Hügel im Norden, die Treppe hinauf." |
| Felsenhall (berg, St. 0, Bergfuß) | Felsterrassen mit Bogenbrücke | T1: Rechteck x −24..24, y −26..−9, +1, pflaster. T2: Ellipse (12,−19) rx 8 ry 5, +2, pflaster. Lücke x −6..−4, y −26..−9 (Gasse auf St. 0, wege [(−5,−8),(−5,−26)]) | Pflastertreppen T1 x −15 (3) und x 6 (2); T2 x 11 (2) | elder „Halle des Steinrats" (+2), smith (+1) |
| Möwenkap (meer, Hafen) | Oberstadt über dem Hafen + Kaimauer | Ellipse (−14,−14) rx 12 ry 7, +1, gras | Treppe x −14 (3) | elder (+1); Kaimauer A5 64–67 (2.6) |
| Sylvenheim (wald) | Moosbühl, das Waldvolk klettert | Ellipse (12,−10) rx 9 ry 6, +1, gras | nur Strickleiter bei x 12 (B 245/229/237) | elder „Haus der Baumhüterin" (+1) |
| Oase Sahir (sand) | Sandsteinterrassen um das Oasenbecken | Rechteck x −26..26, y −26..−12, +1, sand | Wüstentreppen x −10 (3) und x 10 (3) | elder „Zelt der Sippenmutter" (+1) |
| Frostwacht (nord, St. 1) | Wachtfelsen | Ellipse (14,−14) rx 9 ry 6, +1 (= St. 2), schnee | Schneetreppe x 14 (2) | elder „Haus des Wachthauptmanns" (+1) |
| Moorwinkel (moor, Wasser) | Pfahldorf mit Höhe | keine Terrassen; Stege mit Pfählen (2.6), Nebel (Stufe 4), ggf. Wasserfall-Quelle nicht nötig | – | – |
| Kreuzweg (kreuz) | erhöhter Marktplatz | Rechteck x −9..10, y −4..5, +1, pflaster (Platz und Brunnen oben) | Pflastertreppe Süd x 0 (3) | Marktstände auf der Terrasse (cfg.stalls) |

- Felsenhall-Bogenbrücke (Überführung):
  - H-Deck B 21 „Stone Bridge (H)" in den Reihen y −17..−16, x −6..−4.
  - Köpfe x −7 und −3 (T1).
  - Front y −15 mit Steinstützen 29, 28, 31.
  - Darunter verläuft die Gasse (St. 0) Nord–Süd.
  - Lage: Welt-y ≈ 390. Damit liegt sie ≥8 Felder von der Kerngrenze y=400 (Wechselbereich 397–402) entfernt. Die Ortsgrenze schneidet diese Kerngrenze, deshalb diesen Abstand unbedingt halten.
- Kür: In der Lücke kann ein kleiner Kanal (A1 6 „Canal") die Gasse begleiten, gespeist vom Quellfall aus 3.2.

6.3 Kür: Baumwipfelpfad Sylvenheim (eigene Karte, ID-Bereich 200–229, damit sich keine Innenraum-Nummern verschieben)
- Karte 40×30, Kachelsatz 2.
- Ebene 0 leer. Plattformen: A2 43 auf Ebene 1. Ränder: Zaun A2 22. Hängebrücken: B 17/16 auf Ebene 2 über leeren Feldern. Großbäume B 112–115/120–123 an den Plattformen.
- Parallax ForestSummer, LoopX/LoopY → Blick auf ein Kronenmeer mit halber Geschwindigkeit.
- Zugang über eine Strickleiter im Moosbühl (Ereignis mit Ortswechsel). Oben eine Truhe und eine Figur.
- Leere Felder sind gesperrt, weil alle Ebenen 0 sind.

==========================================================================
7. STUFE 6 – INNENRÄUME
==========================================================================
7.1 Kachelsatz (tileset_fix.mjs)
- Inside A4 115, 117, 119 (Oberseiten „Desert", „Temple", „Stage"): Kantenmuster wie Outside 112 übernehmen. Je Form:
  - 0–15 und 28–31 frei
  - 16–19, 40, 41 links gesperrt
  - 20–23, 33 oben
  - 24–27, 38, 39 rechts
  - 32, 44 links + rechts
  - 34, 35, 43 links + oben
  - 36, 37, 45 rechts + oben
  - 42, 46 drei Seiten
  - 47 ganz
  - Technisch: flags[base+s] = outsideFlags[2048+112*48+s].
- Alle anderen Inside-Oberseiten bleiben ganz gesperrt (Decken).
- Dungeon A4 116–119 („Ledge A–D") bekommen dasselbe Muster (für 8.1). Die Themen nutzen sie bisher nicht.

7.2 Empore in allen 8 Gasthäusern (neues Modul interior_levels.mjs, addGallery(room, stil))
Raum 'inn' wird 21×17 (statt 19×13). IDs bleiben gleich, Eingang/Ausgang werden aus W/H berechnet.

| Reihen | Inhalt |
|---|---|
| 0 | Decke (st.top) |
| 1–2 | Nordwand (st.face) mit Fenstern (window2 bei x 14 und 18) |
| 3–6 | Empore: Oberseite GT. Betten an der Nordwand (north2 bei x 2, 5, 8, 11 mit B 84/92) und Nachttische B 106 |
| 6 | Geländer (Ebene 2): x 1..14 C 224 (Anfang), 225 (Mitte), 226 (Ende); x 19 C 227 (einzeln) |
| 7–8 | Emporenfront GF (2 Reihen = ein Stockwerk). Treppe x 16–17: A5 64, 66 (Holz) |
| 6–8 an x 15 | Treppenwange mit Holm rechts: C 233, 241, 249 |
| 6–8 an x 18 | Treppenwange mit Holm links: C 232, 240, 248 |
| 8–9 an x 2–4 | Regale unter der Empore an der Front: B 53/61, 54/62, 55/63 |
| 11 | Theke x 1–6 (A2 23), Wirt auf (3,10) |
| 9–15 | Gaststube: Tische, Teppich unter den Tischen (nicht ausgespart), Gäste |
| 16 | untere Decke, Tür bei x 10 |

Stil-Tabelle (GT/GF ≠ st.top, sonst verschmelzen sie):
| Stile | GT/GF | Geländer | Wangen | Treppe |
|---|---|---|---|---|
| gruen, meer, wald, nord, moor | 119/127 (Bühnenboden, dunkle Holzfront) | 224–227 | 232/233/240/241/248/249 | A5 64–66 |
| berg | 117/125 (Marmor) | Stein 228–231 | 234/235/242/243/250/251 | A5 68–70 |
| sand | 115/123 | Holz | Holz | A5 72–74 |
| kreuz | 119/127 | Holz | Holz | Teppichtreppe A5 80–82 |

- Passierbarkeit:
  - Ränder der Empore sperren über das neue Kantenmuster (Nordwand, Seitendecken).
  - Die Geländerreihe ist gesperrt (C 224–231 sind X).
  - Nur die Treppenöffnung (x 16–17, Reihe 6) führt hinunter.
  - Geprüft im Muster (muster_innen.png).
- spots:
  - keeper {3,10}, guest1 {12,12}, guest2 {14,10}
  - neu oben1 {9,5}, oben2 {18,4}, truhe {19,3}
- Inhalt oben (Regel „jedes Haus bietet etwas"):
  - Figur „Gast auf der Empore" auf oben1 mit Blick nach unten (dir 2), z. B. „Von hier oben sieht man alles, was unten passiert."
  - Ort-spezifischer Hinweis auf den Schluchtberg oder Aussichtspunkt der Gegend.
  - Ein Fund (Fass oder Truhe) auf „truhe".
- Kür: Übernachten beim Wirt blendet aus und setzt die Gruppe ans obere Bett (Ortswechsel innerhalb der Karte, danach Einblenden).
- Notiz: `<Licht:SunLightWide_LT,70>`.

7.3 Weitere Höhen im Haus
- Podest beim Ältesten (elder 15×11):
  - Oberseite GT auf x W−6..W−2, Reihen 3–4. Front GF 1 Reihe (Reihe 5).
  - Einzelstufe A5 67 bei x W−4 in Reihe 5.
  - Das Doppelbett steht oben.
  - Notiz `<Licht:SunLightThin_LT,70>`.
- Kür: Bühne mit Barde im Gasthaus Kreuzweg.
  - 1-Reihen-Podest in der Gaststube, Barde Lukas darauf (er ist schon Gast in town_plans3).
- Gemeinsam für alle Innenräume: sanitizeEdges, dann shapeGrid (2.1).

7.4 Abstimmung mit Punkt 4 (Innenräume gemütlicher)
- Im Temp-Ordner liegt ein Prototyp einer anderen Gruppe mit derselben Empore-Idee (innen_spec/proto: Empore 119/127, Formberechnung).
- Regel: Die Empore lebt NUR in interior_levels.mjs (addGallery, addPodium, shapeRoom). interiors.mjs ruft sie für 'inn' und 'elder' auf. Punkt 4 baut seine Möblierung um diese Bereiche herum.
- room.reserved (Menge der Emporen-, Front- und Treppenfelder) wird an free() in interiors.mjs übergeben.

==========================================================================
8. STUFE 7 – DUNGEONS
==========================================================================
8.1 Felsvorsprünge (genCave, nach dem Verbinden, vor Truhen und Boss)
- 1–3 Bodenbereiche (Rauschen > 0.6, ≥30 Felder, nicht am Eingang oder Boss) werden zur Empore L=1.
- Die 2 Bodenreihen direkt unter ihrem Südrand werden Front (nur Spalten, unter denen weiter Boden liegt).
- Eine Treppe 2 breit führt durch die Front.
- Danach Erreichbarkeit mit Ebenenregel (Wechsel nur über Treppen, senkrecht) prüfen. Bricht der Zusammenhang, den Vorsprung verwerfen.
- Truhen-Plätze: Vorsprünge bevorzugen (Wertung +15). Das belohnt Klettern.
- Kacheln je Thema:
  | Thema | Oben/Front | Treppe |
  |---|---|---|
  | erde, moos, sand | A4 116/124 | A5 24–26 |
  | fels, see | 117/125 | A5 28–30 |
  | eis | 119/127 | A5 44–46 |
  | schatten | 118/126 (Lava) | A5 40–42 |
- Passierbarkeit über 7.1.

8.2 Lichtschacht am Eingang
- Dungeon B 140 „Light From Exit A (Top)" auf den 2 Bodenfeldern über dem Ausgang, B 141 darunter. Beide sind begehbar ('o').

8.3 Abgründe mit Brücken (Mine Map302, Sonnengrab Map303)
- Sucht gerade Felsstücke der Länge 3–7 zwischen zwei Bodenbereichen, deren Laufweg (BFS) mehr als 40 Felder auseinanderliegt. Höchstens 2 je Dungeon.
- Daraus wird ein Abgrund-Rechteck (Länge × 3–5): Ebene 0 = A5 8. Bodenkanten zum Abgrund mit 1 Reihe Wandfront (Thema-Front) an der Nordseite.
- In der Mitte eine Brücke: Dungeon B 34/35 „Wood Bridge V/H" auf Ebene 2, unter H-Brücken Stützen B 41/40/42/43.
- Keine Überführung nötig, denn darunter ist nichts begehbar.
- Parallax Schlucht.png. Er zeigt sich auch durch Restflächen der Leere.

8.4 Schattenturm-Leere: siehe 5.4.

==========================================================================
9. PRÜFPLAN (alles stumm, Headless, eigene Ports 8497/8498, CDP 9397/9398)
==========================================================================
9.1 Generator
- `node db.mjs`, `node gen_world.mjs`. Neue Konsolenzeilen (vorher/nachher):
  - Zellen je Stufe
  - Wandspalten 2/4/6 und ungerade (muss 0 sein)
  - Wasserfälle (Anzahl, Fallstufen, Positionen)
  - Bergbäche
  - Tafelberge, Kuppen, Krater, Küste
  - Zugänge (Treppe, Leiter, Nord)
  - Hochflächen ohne Zugang (0)
  - Überführungen (Liste)
  - Schatten-Felder
  - entfernte Lecks (sanitizeEdges, Anzahl je Ursache)
- `node check.mjs`: keine Probleme.
- `node reach_game.cjs --welt` (erweitert, 4.4):
  - Alle Innenräume, Dungeons und die Welt.
  - Je Überführung oben und unten ja.
  - Empore jedes Gasthauses: Figur oben erreichbar.
  - Dungeon-Vorsprünge erreichbar.

9.2 Neues Werkzeuge/world/kanten_test.mjs (nur Kartendaten, Vorlage Temp/leaks2.mjs)
1. Kanten-Lecks: Für jede Zelle mit A4-Oberseite (Form aus der Tile-ID) und jede Richtung, die die Form sperrt, muss die entscheidende Kachel (Ebene 3→0, Stern übersprungen) ebenfalls sperren. Ausnahmen: Leiter (0x20), Brückenkopf/Deck/Front (aus `<Ueber>`).
   - Welt-Kerne Map001–025, Innenräume, Dungeons.
   - Soll 0 (heute 326).
2. Wand-Lecks: A4-Wände (Ausnahme Leiter): decisive sperrt alle 4 Richtungen.
3. Wandspalten: Jede senkrechte Folge von A4-Wänden in der Welt hat gerade Länge (2/4/6).
4. Wasserfälle: Über jeder Fallspalte liegt Wasser (A1 ohne Fall) oder eine Quelle, darunter Wasser. Länge gerade.
5. Höhenkanal: Ebene 4 Bits 4–5 vorhanden. Daraus Hochflächen ab 16 Feldern bilden. Jede braucht einen Zugang (A5-Treppe oder Leiter in der Südwand, Nordtreppe). Soll: 0 ohne Zugang.
6. Fels über Fluss: Keine Flussspalte, in der Fels das Wasser auf ganzer Höhe zwischen zwei Landstücken verdeckt.
7. Überführungen: Deckfelder haben Ebene-2-Kacheln. Köpfe sind begehbares Land. ≥16 Felder Abstand zur Kerngrenze. Kein Ereignis auf Deck/Kopf/Front.
8. Schatten: keine Schattenbits auf A3/A4-Wänden; Anzahl je Teilkarte.
9. Innenräume: Form 0 kommt bei A4-Decken am Rand nicht mehr vor (shapeGrid lief). Gasthäuser: Emporenart vorhanden, Geländer in der Südreihe der Empore bis auf die Treppenöffnung, A5-Treppe in den Frontreihen.
- Ausgabe wie reach_game (ok/FEHLT); Rückgabecode ≠ 0 bei Fehlern.

9.3 Neuer Spieltest Werkzeuge/world/tiefe_spiel.cjs
- Mit Werkzeuge/karte/renderer.cjs: start({port: 8497, cdp: 9397}).
- Ablauf wie compare_game.cjs: index.html, Titel abwarten, AudioManager.masterVolume = 0, DataManager.setupNewGame(), Schalter 16 (Einleitung) an, reserveTransfer.
- Schritte über `$gamePlayer.canPass(x, y, d)` und `moveStraight` mit Abwarten von `isMoving()`.
- Fälle:
  a) Kanten: Die drei bekannten Lecks Map014 (164,20) nach links, Map006 (154,123) nach oben, Map020 (82,176) nach links. Dazu je Teilkarte 10 zufällige Randrichtungen aus kanten_test. canPass muss false sein.
  b) Treppe: senkrecht durch, seitlich am Rand gesperrt.
  c) Wasserfall: nicht betretbar.
  d) Überführung oben (Schluchtberg):
     - Vom Kopf längs über das Deck bis zum anderen Kopf.
     - Auf dem Deck: _wtOben true, screenZ 5.
     - Seitlich canPass false.
  e) Überführung unten:
     - Im Schluchtweg Nord–Süd unter Deck und Front hindurch.
     - _wtOben false, screenZ 3.
     - Bildschirmfoto der Headless-Seite (CDP Page.captureScreenshot, kein Desktop-Foto): Die Figur ist vom Deck verdeckt.
  f) Ebenen-Kollision:
     - Test-Ereignis = Kopie eines Gegner-Ereignisses (Auslöser Berührung) unter dem Deck.
     - Der Spieler kreuzt oben: kein Kampf (BattleManager nicht gestartet) und keine Blockade.
     - Gegenprobe unten: Kampf startet.
  g) Teilkarten-Wechsel:
     - Über eine Kerngrenze laufen. WeltAtmosphaere.weltPx() ändert sich nur um die gelaufene Strecke.
     - WeltTiefe.grid passt zur neuen Karte.
     - Die Wolkenschatten springen nicht: origin vorher/nachher vergleichen.
  h) Atmosphäre:
     - Je 1 Stelle Wald, Sumpf, Schattenland, Wüste, Schnee, Berg (Stufe ≥2). Nach 150 Bildern liegen die Deckkräfte im erwarteten Bereich.
     - Schnee-Wetter und Schattenland-Ton an und wieder aus.
     - Keine Ausnahmen (r.errors). Mittlere Bildzeit mit/ohne Overlays (WeltAtmosphaere.aktiv): nur Vergleich, Grenze +10 %.
  i) Gasthaus (Map031):
     - Eingang → Treppe → Empore → Gast oben ansprechbar.
     - Von Reihe 5 nach Reihe 6 gesperrt, außer an der Treppe.
  j) Dungeon:
     - Map307: Leere-Felder gesperrt, Parallax DarkSpace1 geladen.
     - Map302: Abgrund-Brücke begehbar, seitlich gesperrt.
     - Ein Vorsprung über die Treppe erreichbar.
  k) Laden/Speichern:
     - Auf dem Deck (oben) speichern und laden: _wtOben bleibt, Gitter wird gebaut (onMapLoaded).
     - v0.1-Rettung: Spieler per Skript in eine Wandzelle setzen, Spielstand laden → T.retten() setzt ihn auf ein freies Feld.
  l) Schaufenster-Bilder:
     - 10 Stellen: Kaskade, Schluchtberg oben und unten, Felsenhall-Brücke, Lindenfeld-Hügel, Gasthaus-Empore, Turm-Leere, Mine-Abgrund, Sumpfnebel, Waldlicht.
     - Ziel: Builds/tiefe-test/*.png zur Sichtprüfung. Mit SendUserFile an den Nutzer schicken.

9.4 Karte und Vergleich
- Werkzeuge/karte/compare_game.cjs: vor der Aufnahme `WeltAtmosphaere.aktiv = false; $gameScreen.changeWeather('none',0,0); $gameScreen.startTint([0,0,0,0],0)`.
- Erwartung weiter 100 % gleich (außer animiertem Wasser). Schatten und Formen zeichnen Spiel und Karte gleich.
- `node render_all.cjs --neu`, `node assemble.cjs`, `node verify.cjs`, `node test_karte.cjs`.
- Vorher/Nachher-Ausschnitte für das CHANGELOG.

9.5 Gesamtprüfung
- `node walkthrough.cjs ../../Builds/Open-World-RPG.html - --test`: durchspielen ohne Hänger. Wege neu planen, weil sich das Relief ändert.
- Builds: build_single (Handy-HTML) und build_windows. Danach test_windows.cjs (stumm).
- Handy-HTML: im Headless prüfen, dass ImageManager.loadParallax('ShadowClouds') an einer transparenten Stelle Alpha 0 liefert (Bitmap.getAlphaPixel). Damit ist sicher, dass die verlustfreie WebP-Umwandlung den Alphakanal behält.
- Vor jedem Veröffentlichen: Secret-Guard laut Nutzerregel. Neu sind nur Bilder und Code, es kommen keine Schlüssel hinzu.

9.6 Abnahme (Soll)
- Ohne Fehler:
  - 0 Kanten-Lecks
  - 0 ungerade Wandspalten
  - 0 Hochflächen ohne Zugang
  - 0 Flussunterbrechungen durch Fels
- Wasser: mindestens 6 Bergbäche mit zusammen mindestens 12 Fallstufen, dazu mindestens 2 Quellfälle.
- Schauplätze: 3 Schluchtberge mit beiden Ebenen erreichbar.
- Orte:
  - 7 Orte mit zweiter Ebene.
  - Felsenhall-Überführung beidseitig nutzbar.
  - Moorwinkel mit Pfählen und Nebel.
- Innen und Dungeons:
  - 8 Gasthäuser mit Empore.
  - Alle 79 Innenräume und 8 Dungeons mit Formen.
  - ≥5 Dungeons mit Vorsprung.
  - Turm über der Leere.
  - Mine und Sonnengrab mit Abgrund-Brücke.
- Spieltest und Builds:
  - Spieltest a–k grün.
  - compare_game 5/6 bei 100 %.
  - Walkthrough grün.
  - Handy-HTML mit Alpha.

==========================================================================
10. DATEIEN, REIHENFOLGE, ABSTIMMUNG, RISIKEN
==========================================================================
10.1 Reihenfolge im Generator (buildWorld)
1. Biome
2. Bäche
3. Höhen + extraHeight
4. Glätten, Mindesttiefe
5. Orte einebnen + applyTownTerraces
6. closeWallGaps
7. placeCanyonMesas
8. buildWalls
9. carveMountainStreams (+ Quellfälle)
10. townStairs, Schauplatz-Treppen
11. Straßen (A*-Anpassungen)
12. plateauAccess
13. Wasserarten
14. Boden malen (TOPK, Krater)
15. Straßen, Brücken, Treppen malen (STAIRS_BY_WALL)
16. Kronendach + forestEdges
17. Bäume und Deko (TRUNK/FALL/RES meiden)
18. decorateCliffs, bridgeDressing
19. Regionen (UNVERÄNDERT)
20. Rückgabe

In gen_world:
1. fixTilesets
2. atmo_assets
3. buildWorld
4. towns.apply, content.apply (Dungeon-Karten mit Parallax und Notizen; Schauplatz-Inhalte)
5. castShadows
6. sanitizeEdges
7. shapeAll
8. afterShape (Aussichtspunkte)
9. Teilkarten mit chunkNotes schreiben
10. ensurePlugins(['WeltTiefe', 'WeltAtmosphaere']) in plugins.js einfügen (idempotent, nach WeltKampfhintergrund)

10.2 Abstimmung mit der Musik-Gruppe
- Gemeinsam berührt: gen_world.mjs (emptyMap-Felder, Plugin-Liste), worldgen.mjs, Kartennotizen.
- Regeln:
  - emptyMap bekommt ein Optionsobjekt; jede Gruppe ergänzt nur eigene Felder.
  - Die Plugin-Liste wird über eine gemeinsame Hilfsfunktion ensurePlugins(list) gepflegt.
  - Kartennotizen werden nur angehängt, nie ersetzt.
  - worldgen Z. 423 (Regionen) fasse ich nicht an.
  - Eigene Logik liegt in neuen Modulen (tiefe*.mjs, schauplaetze.mjs, town_terraces.mjs, interior_levels.mjs).
- Angebote an WeltKlang:
  - `<Wasserfall:…>` für Fall-Rauschen (BGS River).
  - WeltTiefe.stufe(x,y) für Wind auf Höhen (BGS Wind).
  - WeltAtmosphaere nutzt WeltKlang.zone(), falls vorhanden (gleiche Zonen für Klang und Nebel/Licht).

10.3 Risiken und Gegenmaßnahmen
| Risiko | Gegenmaßnahme |
|---|---|
| Straßen ändern sich durch neues Relief | Ausschlüsse um Orte, Dungeons und Straßenkorridore; Pflichtlauf wt_plan + walkthrough --test |
| Alte Spielstände stehen in neuen Wänden | WeltTiefe.retten() beim Laden |
| Zusammenstöße zwischen Brückenebenen | Plugin-Regeln + Spieltest f |
| Teilkarten-Wechsel auf Brücken | Decks ≥16 von Kerngrenzen (Felsenhall prüfen!) |
| Alpha in Handy-HTML | verlustfreie Umwandlung + Pixeltest |
| Handy-Leistung | Optionsschalter, nur 5 Vollbild-Ebenen, Bilder ≤1626×816 |
| Lizenz Parallax-Paket | nur im MV-Spiel, Credits BIT/O; keine DLC-Plugins |
| Editor zeigt Höhenbits in Ebene 4 | unkritisch (Karten werden erzeugt); im README vermerken |
| Konflikte mit Punkt 4 | Empore nur in interior_levels.mjs (7.4) |
| Laufzeit gen_world | erwartet +5–10 s (heute ca. 30 s) |

10.4 Doku
- STAND.md: Abschnitt „Tiefe (v0.2 Punkt 3)" mit Entscheidungen (Höhenkanal, Überführungsformat, Stile, Orte-Tabelle, Credits).
- README.md:
  - neue Plugins WeltTiefe und WeltAtmosphaere
  - Prüfskripte kanten_test.mjs und tiefe_spiel.cjs
  - Grafik-Credits BIT/O
- CHANGELOG.md: „Tiefe" mit Vorher/Nachher-Zahlen und Bildern.

## Betroffene Dateien

- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/tiefe.mjs (neu)
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/tiefe_relief.mjs (neu)
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/schauplaetze.mjs (neu)
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/town_terraces.mjs (neu)
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/interior_levels.mjs (neu)
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/atmo_assets.mjs (neu)
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/kanten_test.mjs (neu)
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/tiefe_spiel.cjs (neu)
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/js/plugins/WeltTiefe.js (neu)
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/js/plugins/WeltAtmosphaere.js (neu)
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/worldgen.mjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/lib.mjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/gen_world.mjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/tileset_fix.mjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/towns.mjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/town_cozy.mjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/town_plans3.mjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/interiors.mjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/dungeons.mjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/content.mjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/reach.mjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/reach_game.cjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/wt_plan.cjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/wt_auto.js
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/build/assets.js
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/build/build_single.js
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/karte/compare_game.cjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/js/plugins.js (über gen_world ensurePlugins)
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/data/Tilesets.json (über tileset_fix.mjs)
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/data/Map*.json und MapInfos.json (über gen_world)
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/img/parallaxes/Schlucht.png (neu, erzeugt aus RTP DarkSpace2.png)
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/STAND.md
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/README.md
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/CHANGELOG.md

## Zu kopierende Ressourcen

- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/parallax_Resource_Pack/material/parallaxes/ShadowClouds.png -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/img/parallaxes/ShadowClouds.png
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/parallax_Resource_Pack/material/parallaxes/Smog.png -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/img/parallaxes/Smog.png
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/parallax_Resource_Pack/material/parallaxes/SunLight_T.png -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/img/parallaxes/SunLight_T.png
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/parallax_Resource_Pack/material/parallaxes/SunLightSmoke_T.png -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/img/parallaxes/SunLightSmoke_T.png
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/parallax_Resource_Pack/material/parallaxes/SunLightWide_LT.png -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/img/parallaxes/SunLightWide_LT.png
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/parallax_Resource_Pack/material/parallaxes/SunLightThin_LT.png -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/img/parallaxes/SunLightThin_LT.png
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/parallax_Resource_Pack/material/parallaxes/IrisOut.png -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/img/parallaxes/IrisOut.png
- (Kür, nur für den Baumwipfelpfad) E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/parallax_Resource_Pack/material/parallaxes/ForestSummer.png -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/img/parallaxes/ForestSummer.png
- (erzeugt, nicht kopiert) C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/img/parallaxes/DarkSpace2.png (RTP) + senkrecht gespiegelte Kopie -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/img/parallaxes/Schlucht.png (816x1632)
