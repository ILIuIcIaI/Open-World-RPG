# Fakten innen

_Aus dem Planungsablauf vom 24./25.11.2026 (Workflow wf_cacac79f-234, nur gelesen, nichts geändert). Dient als Grundlage für die Umsetzung von Update v0.2._

## Fakten

- Ablauf: gen_world.mjs:21-26 lädt towns.mjs. towns.mjs:228-240 apply() setzt nextMapId=31 (Z.229) und ruft je Ort TOWN_SCRIPTS[name].build. town_plans.mjs:110-116 überschreibt die Pläne zuerst mit MORE_TOWNS (town_plans2) und dann mit NEW_TOWNS (town_plans3.mjs:57-310). Damit bauen alle 8 Orte über cozyTown (town_cozy.mjs:12, place() Z.50-65 → P.house Z.56-57). Die Hausdefinitionen in town_plans.mjs und town_plans2.mjs sind für Innenräume toter Code.
- TownPainter.house (towns.mjs:80-111): id = nextMapId++ (Z.95), room = buildInterior(type, st.inside, id) (Z.96), emptyMap mit tilesetId 3 und displayName, ohne bgm/bgs (Z.97). Ausgangs-Event 'Ausgang' (E.door, Auslöser Berührung, Priorität unter Figuren) liegt auf room.exit=(doorX,H-1) und führt auf das Feld unter der Außentür, Blick 2 (Z.101). Die Karte heißt 'Ort: Raum' (Z.103). Außentür-Event '<Name> Tür' (Auslöser 1, Priorität 1) versetzt auf room.entry=(doorX,H-2), Blick nach oben (Z.107-108).
- Innenräume bekommen nie Autotile-Formen: gen_world.mjs:28 ruft shapeAll nur für die Welt auf, Zusatzkarten werden in Z.58 unverändert geschrieben. interiors.mjs:7 setzt AT(k)=autotileId(k), also Form 0. In Map033 geprüft: Decke Art 99, Wand Art 109, Boden Art 24 und Theke Art 23 haben alle Form 0. Folge: Teppiche ohne Rand, Theke ohne Vorderkante (MV zeichnet die Tischkante aus der Form der A2-Thekenkachel darüber, rpg_core.js:4896/5136/5232), Decken und Wände ohne Kantenlinien.
- Grundriss (interiors.mjs:33-39): Der Rand (x=0, x=W-1, y=0, y=H-1) ist A4-Oberseite st.top (Decke). y=1 und y=2 sind A4-Wandfront st.face; nur die Nordwand hat Front, Seiten und Süden nur Decke. Der Rest ist Boden st.floor, dazu die Türlücke (doorX=floor(W/2), H-1). Begehbarer Boden: x=1..W-2, y=3..H-2, also Wohnhaus 11×6=66 Felder, Halle 13×7=91, Gasthaus 17×9=153.
- Stile ISTYLE (interiors.mjs:10-19), Arten nach Werkzeug-Zählung (Boden / Front / Decke / Teppich):
- gruen: 24 Wood Floor B / 109 Wall L (Stone) / 99 Interior Wall A (Wood) / 27 Rug C
- meer: 16 Wood Floor A / 120 Interior Wall C / 99 / 34 Rug D
- wald und moor (identisch): 24 / 104 Wall I (Wood) / 99 / 27
- berg: 25 Cobblestones B / 88 Wall A (Stone) / 80 / 35 Demon Castle Floor
- sand: 32 Cobblestones C / 91 Wall D / 82 Wall C (Brick) / 42 Rug E
- nord: 24 / 104 / 99 / 35
- kreuz: 16 / 90 Wall C (Brick) / 82 / 42
Die Zelte (Basarzelt, Klingenzelt, Zelt der Sippenmutter) haben Steinwände. Wall O (Tent) Art 118/126 und A5 53 Interior Floor F (Tent) werden nicht genutzt.
- Größen (interiors.mjs:21): home 13×10, inn 19×13, shop 13×10, smith 13×10, elder 15×11, chapel 15×13, big 17×12. Möbel-Zweige gibt es nur für home, inn, shop/smith, elder und chapel (Z.57-104). 'big' hat keinen Zweig und würde leer bleiben. chapel und big werden nirgends benutzt. Die im Kopfkommentar (Z.1) genannte Höhlenwohnung gibt es nicht.
- Bestand: 79 Innenräume Map031–109, nämlich 8 Gasthäuser 19×13, 6 Hallen/Ältestenhäuser 15×11 (Möwenkap und Kreuzweg haben keins) sowie 8 Läden, 8 Schmieden und 49 Wohnhäuser zu je 13×10. Dungeons sind Map300–307. Kein Innenraum hat BGM/BGS (die Welt-BGM Field1 läuft drinnen weiter), Regionen (Ebene 5), Schatten (Ebene 4) oder Kacheln auf Ebene 3. Möbel liegen nur auf Ebene 2, Teppich und Theke auf Ebene 1. Benutzt werden nur B-Kacheln und C86. STAND.md:11 und CHANGELOG nennen noch 65 Innenräume, Map031–097 und Dungeons Map150–157; das ist veraltet.
- Helfer (interiors.mjs:42-53):
- free(x,y): Boden, nicht belegt, nicht Türspalte doorX ab y=H-3.
- north2(x,oben,unten): oben auf Wandreihe y=2, unten auf y=3.
- north1: nur y=3.
- put: beliebiges freies Feld, Ebene 2.
- window2: B32 auf y=1, B40 auf y=2.
- wallDeco: y=1, nur wenn leer.
- rug: A(st.rug) auf Ebene 1, markiert nicht als belegt.
- counterRow: A(23) Table A auf Ebene 1, markiert.
- table(cx,cy): B96 mit Hockern B104 links und rechts.
- corners: (1,3), (W-2,3), (1,H-2), (W-2,H-2); die oberen zwei sind immer schon durch north2 belegt.
Zufall gibt es nur im Wohnhaus (pick Z.55, 58, 61), Seed ist die Karten-ID (Z.25).
- Wohnhaus (interiors.mjs:57-66, W=13, H=10, doorX=6):
- Bett B84/B92 bei x=1; Bett bei x=2 zufällig B80/88, B83/91 oder B86/94 (Bed Ruins)
- Kamin B131/B139 bei x=11 ('Ofen')
- Herd B112 (10,3), Spüle B113 (9,3), Küchentheke B115 (8,3)
- Regal bei x=5 zufällig B64/72, B65/73 oder B66/74
- Fenster bei x=3 und x=7, Bild B174 auf (4,1)
- Tisch B96 (6,6) mit Hockern (5,6) und (7,6) auf Teppich (4..8, 5..7)
- B209 (11,8), C86 (1,8), B200 (11,7), B224 (1,7)
Spots: npc (8,5), chest (10,4).
- Gasthaus (interiors.mjs:67-78, 19×13, doorX=9):
- Theke A(23) auf (1..5,6), Wirt-Spot (3,5)
- Weinregal B53/B61 bei x=1 und x=4, Flaschenregal B54/B62 bei x=2, Fässer B209 (5,3) und (5,4)
- Betten B84/B92 bei x=13, 15, 17, Nachttische B106 (14,3) und (16,3)
- Fenster x=7 und x=10, Bilder B175 (8,1) und B174 (16,1), Kamin B131/B139 bei x=9
- Tischgruppen bei (5,9), (10,9), (14,9) und (9,6), Teppich (8..16, 8..10)
- C86 (1,11), B219 (17,11), Gäste (11,10) und (13,6)
Alle 8 Gasthäuser haben genau diesen Plan.
- Laden und Schmiede (interiors.mjs:79-86, 13×10): Theke A(23) auf (3..9,6), Händler-Spot (6,5).
- Laden: Regale bei x=1,2,3,9,10,11 (B64/72, 65/73, 66/74, 67/75, 68/76, 64/72), Säcke B248 (1,5) und B249 (11,5).
- Schmiede: Regale B67/75 und B68/76 bei x=1,2,10,11, B209 (1,5), B219 (11,5), Schild B192 (6,1). Die Schwerter B193 (4,1) und B194 (8,1) überschreibt window2 (Z.83-84); in allen 8 Schmieden steht dort B32.
- Beide: Fenster x=4 und x=8, C86 (1,8), B226 (11,8), Kisten B240 (2,8) und B241 (10,8).
Amboss, Esse und Waffenständer fehlen.
- Halle/Ältestenhaus (interiors.mjs:87-95, 15×11, doorX=7):
- Bücherregale B69/77, B70/78, B69/77 bei x=1..3
- Doppelbett B81/B82 auf y=2 und B89/B90 auf y=3 bei x=12–13
- Fenster x=5 und x=9, Weltkarte B164/B165 (7,1)/(8,1), Porträt B172 (4,1)
- Beistelltisch B100 (7,4) und Stuhllehne B177 (7,3) ohne Sitzteil B185
- NPC-Spot (6,4)
- Teppich (4..10, 6..8) mit Tisch (7,7)
- B200 (1,9), B209 (13,9)
- Figuren und Truhen:
- roomNpc (towns.mjs:196) setzt die Figur auf room.spots[spot], sonst auf room.entry, also das Ankunftsfeld.
- house_content.mjs makeFurnisher (Z.35-90): Bewohner auf spots.npc oder entry (Z.87-88). Beim Angebot 'truhe' kommt eine Truhe auf spots.chest, sonst auf (W-3,4) (Z.60-61). Die Angebote verteilt ORDER (Z.32).
- town_plans3.mjs: shopNpcs (Z.41-53) mit keeper, guest1/2 und npc; Berta auf elder.spots.npc (Z.86); Truhe im Hof Sonnenfeld auf (2,H-3) (Z.108).
Alle Figuren stehen (keine sitzt), Bewegung 0, Blick nach unten. 9 Räume haben eine Truhe. Untersuchbare Möbel gibt es nirgends (Map-Guide 9.9 verlangt mindestens eins pro Raum).
- Leere Mitte, gemessen (Mitte = x 3..W-4, y 4..H-3):
- leer: Gasthaus 72 von 91 Feldern, Halle 40/45, Laden/Schmiede 20/28, Wohnhaus 24/28
- erreichbar laut reach_game (Boden plus Tür): Gasthaus 129–130 von 154, Halle 81/92, Laden 48/67, Schmiede 50/67, Wohnhaus 53–54/67
Möbel stehen fast nur in Reihe y=3 und in den Südecken.
- Gründe für die leere Mitte im Code:
(a) Die Regeln (interiors.mjs:2-3) und die Helfer sind an die Wand gebunden.
(b) Für die Mitte gibt es nur table() mit 3 Feldern und rug(): Wohnhaus und Halle je eine Gruppe, Gasthaus vier.
(c) free() hält die Türspalte frei (Z.42).
(d) NPC- und Truhen-Spots sind feste Koordinaten mitten im Raum, werden aber nicht als belegt markiert (Z.54-93). Dort wurde deshalb bewusst nichts hingestellt.
(e) buildInterior hat keine Wegsuche, darum wurde die Dichte klein gehalten.
(f) Zufall nur bei zwei Möbeln im Wohnhaus, daher sehen alle Räume eines Typs gleich aus.
- Kachel-IDs im Tileset 3 'Inside' (Tilesets.json[3]: A1, A2, A4, A5, B, C; A3, D und E sind leer):
- B = Index 0–255, C = 256 + Index, A5 = 1536 + Index
- A2-Art k: 2816 + (k−16)·48 + Form
- A4-Art k: 5888 + (k−80)·48 + Form
Namen je Index stehen in Projekt/img/tilesets/Inside_*.txt (Zeile n = Index n, Englisch|Japanisch).
Flags: Bit 0x0f gesperrt (unten/links/rechts/oben), 0x10 Stern, 0x20 Leiter, 0x40 Busch, 0x80 Theke. Die Kachelsätze im lokalen DLC enthalten keine zusätzlichen Innen-Kacheln, nur RTP-Kopien.
- Teppiche (A2, Ebene 1, alle frei): Art 18 Rug A (ID 2912), 19 Straw Mat (2960), 26 Rug B (3296), 27 Rug C (3344), 34 Rug D (3680), 35 Demon Castle Floor (3728, wird als lila Teppich genutzt), 42 Rug E (4064, rot-gold), 43 Rug F (4112). Gerollte Teppiche als Ware: C108–C110 (ID 364–366, gesperrt).
- Tische, alle gesperrt und mit Theke-Flag 0x80:
- B96 Table A (rund, Holz), B97 Table B (rund, Stein), B98 Table C (rund, Tischdecke)
- B99 und B107 Wahrsagertische, B100 Mini Table A, B108 Mini Table B (mit Blume), B203 Table A (Ruins)
- A2-Tisch-Autotiles für lange Tische (brauchen Formen): Art 23 Table A (ID 3152), 31 Table B (3536), 39 Table C (3920), 47 Table D (4304)
- Altar C184–C186 und C192–C194: obere Reihe Stern/frei, untere gesperrt, C193 mit Theke. C187/C195 Church Table B.
Geschirr und Speisen C0–C55 (ID 256–311), Bücher, Karten und Notizen C56–C83 (312–339) sind alle voll gesperrt; sie gehören auf Ebene 3 über einen Tisch.
- Sitzmöbel:
- frei: Hocker B104 und B105; Sitzteil B184 von Stuhl A (Holz), Lehne B176 gesperrt; Sitzteil B185 von Stuhl B (Stein), Lehne B177 gesperrt; Thron A B178–180/B186–188 mit Sitz B187
- gesperrt: B106 Stool C (seit tileset_fix.mjs:17), B211 Stool (Ruins)
- Thron B: B181–183 / B189–191
Auf freien Sitzkacheln kann eine Figur 'sitzen'.
- Pflanzen (alle gesperrt): C84 Vase (ID 340), C85 Potted Plant A (341, orange), C86 Potted Plant B (342, grün, als einzige im Einsatz), C87 Planter (343), B108 Mini Table B mit Blume, C137 Dry Flowers (Wand, 393).
- Regale und Schränke (alle gesperrt):
- zweiteilig, oben/unten: B50/58 Closet, B51/59 Chest of Drawers, B52/60 Dish Cabinet, B53/61 Wine Rack, B54/62 und B55/63 Bottle Shelf, B64/72 Bread, B65/73 und B66/74 Sundries A, B67/75 Sundries B, B68/76 Medicine, B69/77 Bookshelf A, B70/78 und B71/79 Bookshelf B, B87/95 Tipped Shelf
- niedrig, einteilig: B48 Chest A, B49 Cabinet, B56/B57 Chest B/C, B120–B124 Simple Shelf A–E (leer, Krüge, Bücher, Säcke, Flaschen), B116 Dresser
- Kisten, Fässer und Säcke:
- B209 Barrel, B210 Barrel (Ruins), B208/B216 Basin, B217/B218 Tub, B219 Crate A (Ruins)
- B224 und B225 Crate B/C, B232/B233 und B240/B241 Kisten mit Gemüse oder Obst
- B242/B250 Sacks C (zweiteilig), B243/B251 Large Crate (zweiteilig), B248/B249 Sack A/B
- B226/B234 und B227/B235 Stacked Crates: oberer Teil Stern und frei, unterer gesperrt
- C92–C95 Small Box, C96–C98 Sacks, C104–C107 Baskets (ID 360–363)
Alle gesperrt außer den Stern-Oberteilen.
- Kamin, Küche, Schmiede:
- Large Fireplace B128–130/B136–138 (3×2)
- Fireplace A Stein B131/139, B Ziegel B132/140, C Eisen B133/141
- Küche: Herd B112, Spüle B113, Küchentheken B114/B115, Dresser B116, Wandgerät C136 Cooking Utensils (392), C91 Cutting Board, C24 Teapot
- Schmiede (alle ungenutzt): C144/C145 Sword Rack, C146 Hammers, C147 Bows, C148/C149 Blacksmith's Table (Werkbank/Amboss), C150 Large Basin (Löschtrog), C151 Scrap Metal, C160–C163 Rüstungsständer (ID 416–419), Wandwaffen C128–C135
Alles gesperrt.
- Treppen und Leitern:
- B1–B4 Stairs Up und B9–B12 Stairs Down: frei, einteilig, für Übergangs-Events
- B5–B7 und B13–B15 Leiter/Seil: Leiter-Flag, seitlich gesperrt; B21–B23 und B29–B31 frei
- A5 64–87 (ID 1600–1623): Treppenstreifen aus Holz, Stein und Teppich mit Links-, Mitte- und Rechts-Teil. Links sperrt links (0x02), Mitte frei, rechts sperrt rechts (0x04), Einzelstück 0x06.
- Geländer und Balustraden, alle voll gesperrt (0x0f):
- waagrecht Holz: C224 linkes Ende, C225 Mitte, C226 rechtes Ende, C227 Einzelstück (ID 480–483)
- waagrecht Stein: C228–C231 genauso (484–487)
- senkrechte Pfosten, je oben/Mitte/unten, links/rechts: Holz C232/240/248 und C233/241/249, Stein C234/242/250 und C235/243/251, Tempel C236…/C237…, Burg gold C238…/C239… (ID 488–511)
Am Bild geprüft.
- Säulen und Statuen:
- B204/B212, B205/B213, B206/B214: oben Stern und frei, unten gesperrt (korrekt)
- Statuen C168–C172 und C174/C175 oben Stern, C176–C183 unten gesperrt, C173 Dais gesperrt
- Decorative Pillar C188–C191 (oben) und C196–C199 (Mitte) gesperrt, aber Fuß C204–C207 frei, also verkehrt herum
- Monumente und Drachen C208–C223: oben Stern, unten gesperrt
- Erhöhte Böden:
- A4-Oberseiten-Arten 80–87, 96–103, 112–119 (z. B. 96 Wall I Holz, ID 6656; 119 Wall P Stage, 7760). Front-Art = Oberseite + 8, z. B. 104 (7040), 127 Stage-Front (8144).
- Im Projekt sind alle 48 Formen dieser 24 Arten gesperrt (tileset_fix.mjs:19-24; gen_world.mjs:8 wendet das bei jedem Lauf neu an).
- Im RTP-Original (dlc/parallax_Resource_Pack/sample_project/data/Tilesets.json[3]) sind sie begehbar mit formabhängigen Rändern: Formen 0–15 und 28–31 frei, 16–19 sperren links (0x02), 20–23 oben (0x08), 24–27 rechts (0x04), 32 = 0x06, 33 = 0x08, 34–35 = 0x0a, 36–37 = 0x0c, 38–39 = 0x04, 40–41 = 0x02, 42 = 0x0e, 43 = 0x0a, 44 = 0x06, 45 = 0x0c, 46 = 0x0e, 47 = 0x0f. Die Unterkante sperrt also nie, Treppen in der Front funktionieren.
- Das Projekt weicht vom RTP-Original nur bei B106 und diesen A4-Oberseiten ab.
- Ohne Flag-Änderung möglich: A5-Böden 16–23, 32–39, 48–55 (ID 1552–1559, 1568–1575, 1584–1591, frei), A5-Kanten 24–31, 40–47, 56–63 (1560–1567, 1576–1583, 1592–1599, gesperrt), A5-Treppen, A2 Raised Stone Art 21/29/37/45 (ID 3056/3440/3824/4208, frei, flaches Podest).
- MV-Regeln (geprüft im Projekt-Code):
- Über eine Theke reden geht nur, wenn das Feld dazwischen das Theke-Flag hat (isCounter, rpg_objects.js:5983 und 7892) und das Ziel-Event Priorität 'wie Figuren' hat (startMapEvent(...,true), Z.7891/7895).
- Durchgang nach checkPassage: Ebene 3→0, Stern-Kacheln werden übersprungen, die erste andere Kachel entscheidet.
- Bildschirm 816×624 = 17×13 Felder (Community_Basic). Räume mit 13×10 werden mittig gezeigt, das Gasthaus mit 19 Feldern Breite scrollt.
- reach_game.cjs prüft die Erreichbarkeit innen:
- Eingänge sind die Ziele aller Ortswechsel (Befehl 201) im ganzen Spiel (Z.69-74).
- BFS mit echter MV-Durchgangsprüfung (Z.34-51): Kachel-Events mit Priorität 0 zählen als Kachel, Events mit Priorität 1 ohne Durchgehen sperren (Z.31-32), Seite nach Spielstart-Bedingungen (Z.14-23).
- Jedes Event mit Inhalt muss erreichbar sein: Berührungs-Events und solche unter oder über Figuren auf ihrem eigenen Feld, Aktions-Events mit Priorität 1 von einem Nachbarfeld aus (Z.86-92). Zusätzlich gilt jedes Aktions-Event als ansprechbar, wenn ein Feld 2 Schritte gerade entfernt erreichbar ist, ohne das Theke-Flag zu prüfen (Z.93-94).
- Gezählt wird nur, nicht geprüft: die erreichbaren Felder. Die im Kopf (Z.3) versprochene Kennzahl 'sieht aus wie Wand, ist aber begehbar' ist nicht umgesetzt.
- Läuft nicht in gen_world mit. Stand jetzt: 319 Ereignisse in 87 Innenräumen und Dungeons, 0 Probleme.
- Weitere Prüfungen:
- check.mjs prüft Übergänge: Zielkarte vorhanden, Feld im Bereich und begehbar, keine Ankunft auf einem Übergangs-Event (Z.14-19, 26-33). Ergebnis jetzt: 112 Karten, 218 Übergänge, keine Probleme.
- pruneFinds (town_cozy.mjs:316-331) und content.mjs afterShape prüfen nur die Oberwelt.
- t_house.cjs teleportiert neben jedes Event und betritt jeden Raum fest bei (6,8) (Z.12); das ist kein Erreichbarkeitstest.
- walkthrough.cjs geht echt hin: talkLocal braucht ein Nachbarfeld (Z.142, Wegsuche wt_auto.js:89). visit() spricht alle Events im Raum an (Z.163-172); besucht werden Haus Weber, Müller, Lindner, Hof Sonnenfeld, Miras Haus, Haus Strand, Stallmeisterhaus, Haus Krämer, Farn, Grat, Sonne, Torf und Eis (Z.355-497). Gasthäuser und Heiler nutzt es über restIfWeak (HEALERS Z.215).
- Heute sind alle Wirte und Händler von der Seite erreichbar, weil die Thekenenden offen sind (Laden: x=1–2 und 10–11 auf y=6; Gasthaus: ab x=6).
- Map-Guide (C:/Claude/RPG Maker/KI-Map-Guide.md, laut AUFTRAG.md:14 Grundlage):
- 9.3: Möbel an der Nordwand mit Oberteil auf der unteren Front-Reihe; frei im Raum stehen beide Teile auf dem Boden, mit Gang davor.
- 9.4: Mehrteilige Objekte immer vollständig.
- 9.8: Wände etwa zur Hälfte möbliert, eine Gruppe in der Mitte, Kleinkram in den Ecken.
- 9.9: Gasthaus mit Treppe zu den Zimmern und Bühne oder Musiker, Laden mit Waffenständern, je Raum ein untersuchbares Objekt.
- 9.2 / 12: ein Stockwerk = eine Karte, Wechsel an Treppen.
Nutzer-Wunschliste STAND.md:108-109: 'Innen ein zweites Stockwerk mit Geländer' und 'Innenräume gemütlicher und voller, auch in der Raummitte'.
- Hilfsdateien liegen nur im Scratchpad, das Projekt bleibt unverändert, im Ordner C:\Users\ADMINI~1\AppData\Local\Temp\claude\bdc49154eb610767\52417e61-7ef4-4fa3-85ae-87c306524aa0\scratchpad\innen_analyse\ :
- beschriftete Bögen: Inside_B_lab.png, Inside_C_lab.png, Inside_A5_lab.png
- Musterbögen mit richtigen Formen: A2_muster.png, A4_muster.png
- Raumbilder: room31/32/33/34/35/36/38/47/64/73/76/82/91/101.png
- Flag-Liste mit Namen: inside_flags.txt
- Skripte: render_rooms.mjs, grid_rooms.cjs (ASCII-Grundriss), scan_rooms.cjs, sample_inside.mjs, zoom.mjs

## Risiken

- Erhöhte Böden: tileset_fix.mjs:19-24 sperrt alle A4-Oberseiten im Tileset Innen und Dungeon, und gen_world.mjs:8 schreibt das bei jedem Lauf neu. Eine Empore aus A4-Kacheln geht nur, wenn man die Sperre lockert.
- Weil alle Innen-Autotiles Form 0 haben, wäre dann sofort der ganze Deckenrand (Arten 80/82/99) begehbar: RTP-Form 0 hat Flag 0.
- reach_game würde das nicht melden, es prüft nur Events.
- Die Sperre für Dungeons muss bleiben, sie steht in derselben Schleife.
Sicherer: A5-Boden, A5-Kanten und A5-Treppen nutzen, oder eine eigene Oberseiten-Art nur für Emporen, mit berechneten Formen.
- Fehlende Autotile-Formen: Lange A2-Tische, Teppiche mit Rand und A4-Emporen brauchen einen Formschritt (z. B. World/shapeAll aus lib.mjs:56-74 oder tiles.computeShape), mit editorgleicher Gruppierung für Wandfront und Oberseite. Dieser Schritt ändert das Aussehen aller 79 Räume auf einmal (Teppichränder, Thekenkante, Deckenlinien), also müssen alle neu angesehen werden.
- Spots sind nicht reserviert (interiors.mjs:54-93): Neue Möbel in der Mitte können auf Figur- oder Truhenplätzen landen.
- reach_game meldet keine Figur, die auf einer gesperrten Kachel steht; ein freier Nachbar genügt.
- Fehlt ein Spot, fallen roomNpc, makeFurnisher und shopNpcs auf room.entry zurück (towns.mjs:196, house_content.mjs:87, town_plans3.mjs:49). Die Figur stünde dann auf dem Ankunftsfeld; weder check.mjs (Z.31-33) noch reach_game prüfen das.
- Theke gegen Walkthrough: reach_game.cjs:93-94 akzeptiert jedes Aktions-Event, das 2 Felder gerade entfernt ist, ohne das Theke-Flag 0x80 zu prüfen. walkthrough.cjs:142 und wt_auto.js:89 brauchen dagegen ein Nachbarfeld. Wird eine Theke geschlossen (Wirt nur noch über die Theke erreichbar), besteht reach_game, aber visit und restIfWeak brechen ab. Eine Figur hinter einem Tisch ohne Theke-Flag würde von reach_game fälschlich als erreichbar gemeldet.
- Tote Flächen: reach_game prüft nur Events. Eine Empore ohne Treppe oder eine Bodeninsel, die Möbel abschneiden, fällt nicht auf (Map-Guide: 'Klippe ohne Aufgang'). Die Kennzahl aus reach_game.cjs:3 fehlt. reach_game läuft nicht automatisch in gen_world und muss nach jedem Lauf von Hand gestartet werden.
- Verschobene Karten-IDs: nextMapId zählt fortlaufend (towns.mjs:10, 95, 229). Ein zusätzlicher Raum mitten in der Reihe, z. B. ein Obergeschoss gleich nach dem Gasthaus, nummeriert alle folgenden Karten 31–109 um.
- Der Zufalls-Seed ist die Karten-ID (interiors.mjs:25), also ändern sich auch Betten und Regale späterer Häuser.
- Spielstände, Karten-Cache und eine nach IDs geschlüsselte Audio-Zuordnung brechen.
Besser ein eigener Bereich 110–299: karte/extract.cjs:322 und walkthrough.cjs:218 behandeln IDs unter 300 als Innenraum, ab 300 als Dungeon.
- Platz: Das Wohnhaus hat nur 6 Bodenreihen (y=3..8). y=3 gehört den Wandmöbeln, y=7–8 und die Türspalte müssen frei bleiben, für eine Empore reicht das nicht.
- Nur das Gasthaus (19×13) kommt für eine Empore auf derselben Karte infrage, braucht aber einen ganz neuen Plan: Theke y=6, Betten y=3, Wirt (3,5).
- Größenänderungen treffen t_house.cjs:12 (Ankunft fest bei 6,8), town_plans3.mjs:108 (Truhe 2,H-3), die Truhe (W-3,4) in house_content.mjs:60 und den Bildschirm von 17×13 Feldern.
- Parallele Audio-Arbeit: Innenräume haben weder BGM noch BGS noch Regionen. Die Audio-Gruppe wird wahrscheinlich towns.mjs:97 (emptyMap-Aufruf), lib.mjs:118-125 (emptyMap, auch für Welt und Dungeons) oder Ebene 5 in interiors.mjs ändern, also dieselben Dateien wie die Innenraum-Arbeit. Abstimmen: Möbel nur in interiors.mjs; Klang über H.room.type (interiors.mjs:54) oder den Kartennamen nach buildInterior; keine Zuordnung nach Karten-ID.
- Untersuchbare Möbel: E.sign hat Priorität 0 (events.mjs:106). Auf einer gesperrten Möbelkachel lässt es sich nicht auslösen, weil MV von vorn nur Events mit Priorität 'wie Figuren' startet (rpg_objects.js:7884-7898), und reach_game meldet es als unerreichbar. Priorität 1 nehmen, wie town_plans3.mjs:54. Neue Events in den vom Walkthrough besuchten Häusern werden von visit() mit angesprochen und brauchen ein freies Nachbarfeld.
- Vorhandene Mängel nach Map-Guide 9.4, die ein Umbau beheben sollte:
- B226 ist ein schwebendes, begehbares Kisten-Oberteil auf (11,8) in allen 16 Läden und Schmieden (interiors.mjs:85).
- Die Stuhllehne B177 steht ohne Sitz auf (7,3) in allen 6 Hallen (Z.92).
- Die Schmiede-Schwerter B193/B194 werden von Fenstern überschrieben (Z.83-84).
- Das Ruinenbett B86/B94 steht in 16 von 49 Wohnhäusern (Z.58).
- Zelte haben Steinwände.
- Eintönigkeit: Alle 8 Gasthäuser, 8 Läden, 8 Schmieden und 6 Hallen sind gleich gebaut. Wohnhäuser unterscheiden sich nur in zwei Zufallsmöbeln, die Stile wald und moor sind identisch. Das widerspricht dem Nutzer-Feedback 'jedes Dorf, jedes Haus anders'.
- Flag-Fallen beim Füllen der Mitte:
- Begehbar sind Hocker B104/B105, Sitzteile B184/B185/B187, Strohbett B85/B93 und Stern-Oberteile (B204–206, B226/227, C168–175, C184–187, C208–215) ohne ihr Unterteil.
- Die Zierpfeiler C188–199 sind gesperrt, ihr Fuß C204–207 aber frei.
- Geschirr C0–C55 ist voll gesperrt; auf Ebene 3 über einem Hocker sperrt es den Hocker.
- Geländer C224–255 ist voll gesperrt: Die Kantenreihe einer Empore ist nicht begehbar, dahinter braucht es mindestens eine freie Reihe, und die Treppe muss in eine Lücke.
- Alle runden Tische und A2-Tische haben das Theke-Flag.
- Flag-Änderungen nur in tileset_fix.mjs: gen_world schreibt Tilesets.json und alle Karten bei jedem Lauf neu, Handänderungen gehen verloren. Eine Änderung am Tileset 3 wirkt auf alle 79 Innenräume.
- Walkthrough-Abhängigkeiten: Er besucht Häuser über ihren Namen und erwartet bestimmte Angebote, z. B. visit('Lindenfeld: Haus Weber', {choices:[0]}) (walkthrough.cjs:355-497). Grundlage sind homesFor (town_plans3.mjs:35-39) und ORDER (house_content.mjs:32). Ein Umbau der Innenräume darf Hausnamen, Reihenfolge und Angebotszuteilung nicht ändern.
