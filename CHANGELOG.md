# Änderungen

## v0.2 – Siegelbund (24.12.2026)

Das große Update: Das Spiel heißt jetzt „Siegelbund – Sechs Völker gegen die Nacht“. Neu sind die Hitboxen (Punkt 1), Musik und Umgebungsgeräusche (Punkt 2), Tiefe (Punkt 3), gemütliche Innenräume (Punkt 4), Geschichte und Spielname (Punkt 5), Kampf in Seitenansicht (Punkt 6) und die frei skalierbare Browser-Fassung (Punkt 7), dazu dichtere Orte und die Fundstücke. „Zwischenstand 1“ meint unten eine Testfassung vom 15.12.2026 mit den Punkten 1 und 2. Sie wurde nie veröffentlicht.

**Hitboxen**
- **Dungeons:** Der Fels um die Gänge war begehbar, man lief mitten durch die Wände. Jetzt sind alle Felsdecken gesperrt.
  - Im Spiel geprüft: In allen 8 Dungeons sind alle 3974 Schritte vom Boden in den Fels gesperrt.
- **Draußen:** Regalwände und Marktstand-Fronten waren begehbar, jetzt gesperrt.
- **Innen:** Der kleine Tisch war begehbar, jetzt gesperrt.
- **Unerreichbare Figuren:** 9 Figuren standen in Nischen, in die man nicht hineinkam. Betroffen waren Torvald, Lorin, Rieke und sechs Reisende. Der Generator rückt solche Figuren jetzt auf das nächste freie, erreichbare Feld.
- **Prüfung `Werkzeuge/world/reach_game.cjs`:** Sie nutzt die echte Begehbarkeit des Spiels. In jedem Innenraum und Dungeon muss alles erreichbar sein, mit `--welt` auch alles auf der Oberwelt (außer auf der Insel, die man nur per Schiff erreicht).
- Die Gegnergruppen in den Dungeons werden jetzt fest statt zufällig gewählt, damit jeder Lauf des Generators gleich ausfällt.

**Musik und Umgebungsgeräusche**
- Jedes Gebiet und jeder Ort hat eigene Musik: 17 Stücke aus dem RPG Maker, unverändert. Dazu kommt eine neue Schiffsmusik. Die Dungeon-Musik bleibt gleich.
  - Schneefeld und Nadelwald klingen verschieden: Der Nadelwald spielt „Theme5“. Zuerst lief dort dieselbe Musik wie im Schneefeld.
- In Häusern läuft die Ortsmusik leiser weiter. Im Gasthaus reden die Gäste und das Feuer knistert, in der Schmiede hämmert es, in Läden murmelt es.
- Draußen gibt es Wind, Grillen, Flussrauschen und Brandung. In den Dörfern sind Tiere, Brunnen und die Schmiede zu hören, aus der passenden Richtung und leiser, je weiter weg.
  - Tiere hört man auch im Vorbeigehen: Ein Tier meldet sich 1–5 s, nachdem man in seine Nähe kommt. Zuerst kam der erste Laut erst nach 12–60 s, dann war man meist schon weiter, und auf dem Weg durchs Dorf war kaum ein Tier zu hören.
- Die Musik blendet weich über und flackert an Grenzen nicht. Nach Kampf, Menü und Innenraum geht derselbe Titel an derselben Stelle weiter.
- Kaminfeuer (Gasthaus und Wohnhaus), Lagerfeuer und Brunnen laufen gleichmäßig durch. Zuerst waren sie etwa einmal pro Sekunde für einen Moment weg, beim Vorbeigehen am Lagerfeuer auch die Brandung. Der stumme Spieltest misst dafür jetzt die wirklich berechnete Lautstärke.
- Nach dem Laden eines Spielstands setzen Musik und Grundgeräusch nicht mehr kurz aus. Das passierte, wenn das Laden der Musik knapp vor dem Kartenbeginn fertig wurde.
- Musik und Geräusche, die einblenden sollen, setzen nicht mehr für einen Augenblick mit voller Lautstärke ein. Das kam manchmal vor, etwa wenn nach dem Übernachten die Musik weiterging oder man durch eine Gasthaustür ging.
- Während einer kurzen Melodie (Übernachten, Fanfare) bleiben die Umgebungsgeräusche leise, auch wenn man währenddessen durch eine Tür geht oder in ein anderes Gebiet kommt. Vorher setzte das neue Geräusch dann mit voller Lautstärke ein.
- Der Regler für Umgebungsgeräusche wirkt im Optionsmenü sofort auch auf Feuer, Wasser und Brunnen, nicht erst nach dem Schließen.
- Alte Spielstände aus v0.1, die an Bord gespeichert wurden, laden ohne Abbruch. Die alte Schiffsmusik „Ship1“ wird nicht mehr mitgeliefert, die Windows-Version hätte beim Laden mit „Failed to load“ angehalten. Jetzt läuft die neue Schiffsmusik.
- Die Handy-Version spielt die Musik jetzt mit den richtigen Wiederholpunkten. Alle Klänge sind Originaldateien aus dem RPG Maker, unverändert übernommen.
- Die Handy-Version gibt es in zwei Fassungen:
  - kompakt: etwa 63 MB, mit den offiziell komprimierten Klängen aus dem RPG Maker
  - Originalklang: etwa 154 MB
  - Zum Vergleich: v0.1 hatte 37 MB. Damals war die Musik neu kodiert, dabei gingen die Wiederholpunkte verloren.
- Neues Plugin `WeltKlang.js`; die Klangtabellen stehen in `Werkzeuge/world/klang.mjs`. Prüfungen: `check.mjs`, `klang_sim.mjs`, `t_klang.cjs` (stummer Spieltest) und `klang_dateien.cjs --pruefen` (SHA-256 gegen die Originale).

**Nachbesserungen nach Zwischenstand 1 (15.12.2026)**
- Laufende Tiere klingen dort, wo sie gerade sind. Vorher kam ihr Laut von der Stelle, an der sie anfangs standen, im Test bis 8 Felder daneben.
- Möwenkap hat jetzt ein leises Grundgeräusch, einen tiefen Seewind. Vorher war auf rund 71 % der Ortsfläche nichts zu hören, weil die Brandung nur nahe am Ufer klingt.
- Kommt ein Kampf, eine Tür oder eine Fanfare gleich nach einem Gebietswechsel, beginnt die neue Gebietsmusik danach am Anfang. Vorher setzte sie mitten im Stück ein, weil MV die Stelle eines noch ladenden Titels falsch sicherte.
- Fehlt die Klangdatei `WeltKlang.json` oder ist sie unlesbar, startet das Spiel sofort mit der alten Musik (Notbetrieb). Vorher dauerte das bei einem Serverfehler 5 s, und eine unlesbare Datei hielt das Spiel an. Die Builds lassen die Datei nie weg.
- Handy-Version: Die Markierung auf der Weltkarte, die Weltkarte selbst und die Gegnerbilder sind jetzt verlustfrei eingebettet. Markierung und Weltkarte sind pixelgleich mit den Originalen, die Gegnerbilder sehen gleich aus (nur die unsichtbaren Farbwerte ganz durchsichtiger Pixel weichen ab). Vorher war der Rand der Markierung fleckig und dunkler, und die Gegner hatten leichte Kompressionsspuren. Beide Fassungen werden dadurch etwa 1,6 MB größer: kompakt etwa 57 MB, Originalklang etwa 137 MB.
- Der Leistungstest T15 im stummen Spieltest hängt nicht mehr vom Zufall ab: Nach einzelnen Ausreißern, wie sie GC-Pausen des Browsers verursachen, misst er eine feste Strecke bis zu zweimal neu. Ist das Plugin auf dieser Strecke wirklich zu langsam, bleibt er rot. `TK_NUR=T15` führt nur diesen Test aus.
- Kein Knacken mehr, wenn eine laufende Blende neu geplant wird, etwa beim Gehen an Feuer, Brunnen und Fluss oder beim Aus- und Einblenden. Vorher sprang die Lautstärke dabei manchmal für einen einzigen Abtastwert auf einen alten Wert, im stummen Test 379-mal in 135 Mio. geprüften Werten. Jetzt kommt das nicht mehr vor. Der stumme Spieltest prüft dafür jeden einzelnen Wert (T19 h und h2).
- Alte Spielstände aus Frostwacht und Möwenkap: Stand man beim Speichern dort, wo jetzt neue Deko steht, kam man nach dem Laden nicht mehr weg, und zwei Hunde standen in Laterne und Holzstapel. Jetzt lädt das Spiel die Karte neu, wenn sich die Karten seit dem Speichern geändert haben, und setzt den Spieler auf das nächste freie Feld. Dafür ist die Versions-ID in System.json jetzt eine Prüfsumme aller Karten; `check.mjs` prüft sie, der stumme Spieltest prüft das Laden (T10c).
- Lädt man einen älteren Spielstand in einem Raum mit Hintergrundgeräusch (Gasthaus, Laden, Schmiede, Ältestenhaus, Zelt), läuft das Geräusch jetzt einfach weiter. Vorher brach es kurz ab und blendete sich neu ein, im stummen Test fast eine Dreiviertelsekunde lang. Betroffen waren alle 26 solcher Räume, mit jedem Spielstand von vor der letzten Kartenänderung. Der stumme Spieltest prüft das jetzt mit (T10c, T19 a2).

**Kleinigkeiten vor dem Release (15.12.2026)**
- Musik und Geräusche, die einblenden, setzen auch in seltenen Fällen nicht mehr für einen Augenblick mit voller Lautstärke ein. Das konnte passieren, wenn der Browser genau beim Start beschäftigt war. Im stummen Belastungstest vorher bei 62 von 63 Starts, jetzt bei keinem.
- Zieht man im Optionsmenü den Regler für Musik oder Umgebungsgeräusche von 0 hoch, während nach einem Gebietswechsel gerade eingeblendet wird, ist der Klang jetzt gleich zu hören. Vorher blieb es still, bis man das Menü schloss.
- Tiere melden sich schneller, 1–2 s nachdem man in ihre Nähe kommt (vorher 1–5 s), und Hunde warten untereinander nur noch 5 statt 10 s. In Frostwacht hört man so auch den Hund an der Eisschmiede, wenn man auf dem Hauptweg vorbeigeht: im Test zweimal in 18 von 18 Durchgängen, vorher nur in 3 bzw. 6 von 18.
- Orte: In den Toren von Gärten und Gehegen, in Zaunlücken und am Ende von Wegen steht keine Deko mehr, auch kein Baum und keine Figur. Dadurch kommt man an alle 58 Tiere heran; vorher waren 5 eingesperrt oder nicht zu erreichen.
  - Möwenkap: Im Tor des Hühnerhofs und direkt vor dem Gasthaus steht keine Laterne mehr. Das Wegende am Hühnerhof ist frei, drei gemessene Wege dort sind wieder kurz (7, 14 und 12 statt 11, 20 und 16 Schritte). Am Marktstand steht jetzt eine Fischkiste statt eines Fasses, neben dem Steg eine Laterne. Die Beschreibung nannte vorher Fischkisten und eine Laterne am Steg, die es nicht gab.
  - Frostwacht: Brunnen und Grabsteine dienen nicht mehr als Wandschmuck, es gibt nur noch den Brunnen am Dorfplatz.
  - Oase Sahir: Im Hühnerhof liegt ein Fund mehr; vorher stand Fenn im Tor. Der Fund kommt als letztes Ereignis dazu, damit alte Spielstände weiter stimmen (geöffnete Truhen, eingesammelte Funde).
- Prüfungen: `reach_game.cjs` meldet jetzt auch eingesperrte oder unerreichbare Tiere. Der stumme Spieltest prüft die neuen Fälle mit (T19 e2 und g2). T19 h zählt nur noch, wenn er genug kritische Stellen trifft. Der Leistungstest T15 misst bei einer Wiederholung auch Fanfare, Menü, Pause, Kampf, Speichern und Laden, je einen Raum jeder Art, Dungeon und Schiff; eine Verzögerung nur auf diesen Wegen wäre vorher durchgerutscht. Der erste Tierlaut nach dem Herankommen muss jetzt nach höchstens 2,5 s kommen (1–2 s Wartezeit plus Pflegetakt; vorher galt „höchstens 5 s“), und der Innenraum-Test T6 wartet vor jeder Tür, bis die Ortsmusik spielt: Auf einem stark belasteten Rechner hatte er eine noch ladende Musik, die nach dem Laden richtig einblendete, als Fehler gemeldet (22.12.2026).

**Orte**
- Frostwacht und Möwenkap sind dichter ausgestattet, nur mit Kacheln aus dem RPG Maker. Wege, Gassen und Türen bleiben frei.
  - Frostwacht: Hühnerhof am Weg zum Pelzhandel, Banner, verschneite Laternen, Holzstapel, Fässer, Trockengestelle für Felle, Schneemänner.
  - Möwenkap: Poller, Fässer und Kisten am Ufer, eine Fischkiste am Marktstand, Bauholz an der Werft, Laternen (eine nahe am Steg), Blumenkästen.
- In Frostwacht stehen Hühner und Hunde jetzt höchstens 3 Felder neben den Hauptwegen. Vorher waren es 8–17 Felder, und man hörte sie nur, wenn man hinging.

**Orte dichter 2 (22.12.2026)**
- Die übrigen sechs Orte sind dichter geschmückt, nur mit Kacheln aus dem RPG Maker (`town_dress_orte_a.mjs`, `town_dress_orte_b.mjs`, `town_dress_orte_c.mjs`). Es gibt keine neuen Ereignisse. Auf Wegen, vor Türen und Ständen und in Gassen von einem Feld Breite steht nichts. Was blockiert aussieht, blockiert; Gras, Beete, Laub und Trittsteine sind begehbar.
  - Lindenfeld (Bauerndorf): Heuhaufen, Brennholz, Stämme, Fässer, Kisten und Eimer an den Hofseiten, grüne Wappenbanner an Gasthaus und Haus der Ältesten, drei Vogelscheuchen neben den Gärten, kleine Heu- und Holzlager, Beerensträucher und Blumenbeete. Keine Laternen.
  - Kreuzweg (Handelsknoten): sieben Eisenlaternen, Banner an Rasthaus, Handelskontor und Waffenhändler, Warenstapel, Heu, Holz und zwei Wassertröge am Stall, zwei Anbindebalken, zwei Wegweiser und Lagerplätze an den Wegen.
  - Sylvenheim (Waldvolk): Baumstümpfe, Stämme und Holzstapel, Findlinge, fünf Feenringe, Kräuterbeete an der Kräuterhütte, Rafflesien am Teich, grüne Banner und drei Laternen am Hauptweg.
  - Moorwinkel (Pfahlbauten): Schilf und Seerosen nahe der Stege, 14 Baumstumpf-Pfähle im Wasser, fünf abgestorbene Bäume, Findlinge und Schilfkörbe an den Ufern. Die Stege selbst bleiben frei.
  - Felsenhall (Bergvolk): Wandbehänge an Schmiede, Gasthaus, Vorratslager und Halle des Steinrats, ein Steinmetzplatz neben der Großen Schmiede, Holz, Fässer und Kisten an den Hauswänden, sechs Laternen am Hauptweg und Platz, Blumenkästen.
  - Oase Sahir (Sandvolk): Teppiche als Wandbehänge an den vier Hauptzelten, Kisten, Fässer, Krüge und Heuballen an Karawanserei, Basar und Zelten, fünf Laternen am Platz, Kakteen, Trockenbüsche und Felsen im Sand.
- Alle Häuser, Bewohner, Truhen, Funde und Tiere bleiben erreichbar.

**Tiefe (Punkt 3, 22.12.2026)**
- Oberwelt:
  - Klippenkanten halten. Man kann nicht mehr über den Rand einer Hochfläche hinauslaufen, 327 solche Lücken sind geschlossen. 27 neue Treppen mit einem kleinen Absatz führen auf Hochflächen, die vorher nur über diese Lücken erreichbar waren.
  - Klippenwände haben die Farbe ihres Bodens (Gras, Erde, Sand, Schnee, Fluchland), die Treppen passen dazu. Kleine Täler zwischen Klippen sind aufgefüllt (132 Felder).
  - Seen und Bäche im Schnee und in der Wüste haben die passende Wasserart aus dem RTP. Vorher nutzten Wüstenseen die Meeres-Kachel.
  - An 31 Stellen stürzt ein Wasserfall über eine Klippe, dazu je einer in den zwei Klammen. Man kann nicht hindurchlaufen. Einen sichtbaren Zufluss oben haben sie nicht (siehe Nachbesserung nach der Prüfung).
  - Brücken haben Stützpfeiler im Wasser, Brücken im Schnee ein verschneites Deck. Bei (375,249) und (258,271) führt die Straße auf einer Brücke über eine Schlucht mit Bach.
  - Klippen, Häuser, Brücken und Stege werfen Schatten nach rechts, auch in allen 8 Orten. Etwa 7 % der Felswände tragen Ranken, Farn und Moos oder Risse; diese Felder sind nicht begehbar.
  - Die 8 Höhleneingänge sind ein eigener Fels mit Oberseite, Kanten und Schatten.
- Neues Plugin `WeltTiefe.js` mit Ebenen über der Karte (spielt keinen Ton):
  - Wolkenschatten ziehen langsam über die ganze Welt, ohne Sprung an den Grenzen der Teilkarten. In Orten, in der Wüste und über dem Meer sind sie schwächer.
  - Je Gegend kommt eine Ebene dazu: Licht durch die Bäume in Wald und Taiga, Nebel im Sumpf, ein heller Schleier in Gebirge, Schnee und Taiga, violetter Dunst im Schattenland. Wechselt man die Gegend, blendet sie in 2 Sekunden über.
  - In allen 8 Gasthäusern fallen zwei Lichtbahnen durch die Fenster. Alle 8 Dungeons haben einen weichen dunklen Rand, Versunkener Tempel, Eisgrotte und Gezeitengrotte zusätzlich Nebel, der Schattenturm violetten Dunst.
  - Neuer Schalter „Tiefeneffekte“ in den Optionen (Standard an). Aus blendet die Ebenen aus, die Schatten auf dem Boden bleiben.
  - Fehlt `data/WeltTiefe.json` oder geht etwas schief, schaltet sich das Plugin ab und das Spiel läuft weiter.
  - Die Bilder der Ebenen sind unveränderte Originale aus dem RPG-Maker-DLC „Parallax Resource Pack“ (seit der Nachbesserung nach der Prüfung fünf; ein sechstes war nie in Gebrauch).
- Orte:
  - Felsenhall hat eine Oberstadt. Die Halle des Steinrats steht auf einer gepflasterten Terrasse im Norden des Ortes. Hinauf führt nur eine breite Steintreppe, am Treppenkopf stehen Wache Hagen und zwei Laternen.
  - Lindenfeld hat einen Ältestenhügel. Das Haus der Ältesten steht auf einem Grashügel nördlich vom Dorfplatz, hinauf führt eine Treppe in der Erdwand, oben steht Opa Hinnerk. Der Älteste-Wegweiser Ole sagt jetzt: „Oben auf dem Hügel, die Treppe hinauf.“ Die übrigen elf Häuser stehen, wo sie standen; der alte Platz des Hauses ist Wiese.
- Dungeons:
  - Wurzelruine, Alte Zwergenmine, Eisgrotte und Schattenturm haben einen Vorsprung, eine erhöhte Fläche mit Treppe und einer Truhe oben.
  - Alte Zwergenmine, Eisgrotte und Schattenturm haben einen Abgrund mit einer Holzbrücke. In der Tiefe sieht man einen dunklen Hintergrund (RTP: DarkSpace2, im Schattenturm DarkSpace1), der sich langsamer bewegt als der Boden.
  - In allen acht Dungeons sind Wände, Böden und Kanten richtig geformt, an den Wänden liegen Schatten.
- In Orten und Dungeons läuft man nicht mehr über Kanten von Höhen oder an Wänden hinauf. Höhen wechselt man nur über Treppen.
- Alte Spielstände laden weiter. Wer auf einem Feld gespeichert hat, das jetzt gesperrt ist (Klippe, Wand, Haus, Grube, Baum), oder in einem Stück Land, das jetzt rundum abgeschlossen ist, steht nach dem Laden auf dem nächsten freien, erreichbaren Feld.
- Nebenwirkungen, die man merken kann:
  - Weil sich das Gelände geändert hat, verteilt der Generator Bäume, Steine, Gegner, Truhen, Funde, Reisende und Lagerfeuer auf der Oberwelt neu. Auf den 25 Weltkarten, vorher → jetzt: Ereignisse 1001 → 1025 (davon 6 unsichtbare Feldrettungen), Gegner 526 → 536, Truhen 89 → 94, Gräber 17 → 20, Funde 38 → 34, Reisende 15 → 13. Entdeckungsorte 164 → 158; die zwei Moorstege fehlen jetzt.
  - Die Ereignis-Nummern auf den Weltkarten verschieben sich. In alten Spielständen können geöffnete Truhen und aufgehobene Funde der Oberwelt deshalb wieder da sein, und andere gelten als schon geöffnet.
  - Felsenhall hat seit der Oberstadt 3 statt 6 Funde und ein Huhn mehr. Lindenfeld hat einen Fund weniger (er war nicht erreichbar) und einen Schuppen mehr.
  - In Wurzelruine, Alter Zwergenmine, Eisgrotte und Schattenturm stehen die sichtbaren Gegner an anderen Stellen, und welche Gruppe dort steht, hängt an der Stelle. In der Wurzelruine waren danach 7 der 12 Gruppen zwei Wurzeltrolle (vorher 3); seit der Seitenansicht ist es keine mehr (siehe unten). Lebenspunkte aller Gegner zusammen: Wurzelruine +5 %, Zwergenmine −20 %, Eisgrotte +3 %, Schattenturm −4 %. In den anderen vier Dungeons stehen die Gegner wie bisher.

**Gemütliche Innenräume (Punkt 4, 22.12.2026)**
- Alle 79 Häuser sind innen neu eingerichtet: Küche mit Herd, Kamin mit Teppich davor, gedeckter Esstisch mit Stühlen, Betten mit Nachttisch, Regale, Bilder, Vorräte in den Ecken, Pflanzen und Kleinkram. Kein Haus gleicht dem anderen. Jedes Volk hat seinen Stil: Holzhäuser in Lindenfeld, Fischerhäuser in Möwenkap, Baumhäuser in Sylvenheim, Steinhäuser in Felsenhall, Lehmhäuser und Zelte in der Oase, Blockhäuser in Frostwacht, Pfahlhütten in Moorwinkel, Fachwerk in Kreuzweg.
- Fünf Gasthäuser haben eine Galerie, ein oberes Stockwerk mit Betten, Geländer und Treppe auf derselben Karte („Zur Linde“, „Moosbett“, „Zum Amboss“, „Zum Bären“, „Kreuzweg“). Zwei haben ein Podest („Zum Anker“, Karawanserei).
- Wer oben an der Brüstung die Taste drückt, schaut 4 Felder in den Gastraum hinunter und hört, was unten los ist. Danach springt die Sicht zurück.
- In sechs Gasthäusern steht eine Truhe auf der Galerie.
- In jedem Haus lassen sich 1 bis 4 Dinge untersuchen (Bett, Kamin, Herd, Regal, Aushang, Weltkarte …), mit kurzen Texten im Ton des Ortes. Weltkarten im Haus sagen, in welcher Richtung und wie weit der nächste Dungeon liegt.
- In 25 Häusern döst eine Katze am Feuer.
- Wirte und Händler stehen hinter der Theke (24) und werden wie gewohnt über die Theke angesprochen.
- Das Kaminfeuer klingt dort, wo das Feuer brennt. Es knistert jetzt in allen 8 Gasthäusern, allen 53 Wohnhäusern und auch in den 3 Ältestenhäusern; vorher fehlte es in den Ältestenhäusern und in 4 Wohnhäusern.
- Alte Spielstände laden weiter. Stand man beim Speichern in einem Haus auf einem Feld, auf dem jetzt ein Möbelstück oder eine Figur steht, setzt das Spiel einen beim Laden über den Ausgang (neues Plugin `InnenSicher.js`). Alle bisherigen Figuren und Truhen haben dieselben Ereignis-Nummern: Geöffnete Truhen bleiben offen, erledigte Aufgaben bleiben erledigt.

**Zusammenführung von Orten, Tiefe und Innenräumen (22.12.2026)**
- Lichtbahnen fielen nach dem Zusammenführen zuerst nur in 3 der 8 Gasthäuser, weil die Tiefe die neuen Fensterarten der Innenräume nicht kannte. Jetzt kennt sie alle (`FENSTER_OBEN` in `tiefe_welt.mjs`), und alle 8 Gasthäuser haben Licht.
- Der Schmuck der Hauptwege kennt die Treppen von Oberstadt und Ältestenhügel. Die Warnungen „nicht über Wege erreichbar“ für Lindenfeld und Felsenhall sind weg; die Karten sind dadurch nicht anders geworden.
- Tests: Der Fluss-Testpunkt liegt jetzt auf einem Brückenfeld direkt am Wasser (`klang.mjs`, vorher an der Kante einer Klammbrücke zwei Felder vor dem Wasser). Musik- und Tiefe-Spieltest setzen die Figur beim Springen kurz durchlässig, damit die Feldrettung sie nicht verschiebt; die Stichproben der Klippenkanten lassen dieselben Ausnahmen aus wie die Kantenprüfung.

**Geschichte und Spielname (Punkt 5, 22.12.2026)**
- Das Spiel heißt jetzt **„Siegelbund“**. Im Titelbild (Tower1 aus dem RPG Maker, unverändert) steht darunter „Sechs Völker gegen die Nacht“. Fenster- und Browsertitel heißen „Siegelbund“, die Builds `Siegelbund-0.2.html` und `Siegelbund-0.2-Windows`. Ordner und Repository heißen weiter Open-World-RPG. Der Name steht nur in `Werkzeuge/spielname.json`.
- Neuer Anfang:
  - Ein neues Spiel beginnt mit einem Lauftext über den Bund der sechs Völker. Danach träumt Jorin vom Schattenturm (neue Karte „Traum vom Turm“): Eine Gestalt in dunkler Rüstung sagt, ihr fehlen sechs Steine, und Jorin werde sie ihr bringen. Gibt es schon einen Spielstand, fragt das Spiel vorher „Den Vorspann ansehen?“.
  - Jorin wacht im Elternhaus auf, Mutter Elsa kommt ans Bett. Vor der Tür sieht er das graue Gras im Norden; das Ziel heißt „Sprich mit der Ältesten Berta.“
  - Berta erzählt vom Traum, der Graufäule und den sechs Siegeln. Die Geschenke bleiben (3 Heiltränke, 100 Gold, Weltkarte).
  - Verlässt Jorin ihr Haus, greift vor der Tür ein Schatten an: ein Lernkampf gegen zwei Schattenfetzen, ohne Flucht, Verlieren ist erlaubt. Danach tritt Berta aus der Tür, vertreibt den Schatten und heilt die Gruppe.
- Die Weltkarte zeigt jetzt auch Ziel und Tipp, passend zum Spielstand (zum Beispiel „Sieh in der Bienenhöhle nach dem Rechten.“). In Häusern und Dungeons nennt sie nur Ziel und Tipp.
- Nach jedem Siegel erscheint Morvak am Platz des besiegten Wächters und spricht, ein Gefährte antwortet. Nach dem sechsten Siegel formen die Siegel die **Morgenklinge**; Jorin lernt dazu den Morgenstoß, falls er ihn noch nicht kann.
- Ab dem dritten Siegel erzählt Berta, dass Morvak ihr jüngerer Bruder ist, und gibt Jorin das **Sternenbuch**.
- Nachtgespräche: Beim Übernachten im Gasthaus und bei Elsas „Ausruhen“ spricht nachts ein Gefährte mit Jorin, nach dem Siegel seiner Heimat ein zweites Mal (mit kleinem Bonus). Jedes Gespräch gibt es nur einmal.
- Selva, Brakka, Fenn und Mira sagen etwas vor und nach dem Wächter ihrer Heimat. Das Anwerben ist neu geschrieben, „Nein“ geht auch. Die Ältesten danken nach ihrem Siegel und geben etwas mit (Eiba 2 Manatränke, Varga 2 Große Heiltränke, Leyla eine Phönixfeder, Brakwa 3 Gegengifte, Torvald ein Elixier).
- Turmtor: Mit weniger als sechs Siegeln zeigt es, wie viele Jorin hat. Mit allen sechs öffnet es sich in einer Szene, danach die Wahl „Hinein!“ oder „Erst mache ich mich bereit.“
- Finale: Gespräch mit Morvak, Endkampf mit eigener Musik, bei der Hälfte seiner Lebenspunkte eine Szene. Nach dem Sieg bleibt ein alter Mann zurück, der sich verabschiedet. Morvak hat mehr Lebenspunkte (28 895 statt 21 190), weil Morgenklinge und Lichtschwäche Jorins Schaden verdoppeln.
- Fest unter der Linde in Lindenfeld mit Berta, Elsa und den Gefährten aus der Gruppe, danach ein Abspann und „Du kannst weiterspielen.“ Hat Berta das Sternenbuch bekommen, steht danach unter der Linde eine Kerze daneben.
- Während einer Szene stehen Leute und Tiere still, oben und unten erscheinen Kinobalken mit dem Hinweis „Enter oder Finger halten: schneller“, und Orts- und Gebietsmusik ruhen (neues Plugin `WeltSzene.js`, Schalter 30).
- Neue Musik, byte-gleich aus BaseResource: 03_Childhood_Memories, 03_The_Final_Battle und 03_A_Hero's_Return.
- Alle Texte werden beim Erzeugen automatisch umbrochen. Die 56 Zeilen, die bisher aus dem Fenster ragten, passen jetzt hinein.
- Alte Spielstände laden weiter, im Browser und auf dem Handy auch mit dem alten Titel „Open-World-RPG“. Traum, Dorfmorgen und Überfall kommen in alten Spielständen nicht.

**Kampf in Seitenansicht (Punkt 6, 22.12.2026)**
- Die Gruppe steht rechts, die Gegner links. Die Figuren treten vor, schwingen ihre Waffe, zaubern, weichen aus und liegen, wenn sie fallen. Es ist die eingebaute Seitenansicht des RPG Maker, die Kampfbilder sind unveränderte RTP-Bilder.
- Fenn hat ein neues Aussehen (grüne Haare, Kapuze mit Fuchsohren). Für sein altes gab es im RPG Maker kein Kampfbild.
- Gegner verdecken die Gruppe nie. Gruppe 52 ist jetzt Wurzeltroll und Waldspinne; die zwei Wurzeltrolle verdeckten sich fast ganz.
- Große Zauber wie Feuersturm oder Großheilung erscheinen über der getroffenen Seite statt in der Bildmitte.
- Alte Spielstände funktionieren weiter: Beim Laden bekommen alle Figuren ihre Kampfbilder und Fenn sein neues Aussehen.
- Neues Plugin `WeltSeitenansicht.js`. Prüfungen: `check.mjs` (Aufstellung, Bilder, Build-Liste) und der stumme Spieltest `t_seite.cjs` (alle 68 Gegnergruppen, Sieg, Flucht, Niederlage, alte Spielstände).

**Browser-Fassung frei skalierbar (Punkt 7, 22.12.2026, nur Browser und Handy)**
- Das Bild füllt jedes Browserfenster und jeden Handybildschirm so groß wie möglich, scharf und ohne Verzerrung. Breite Fenster zeigen mehr von der Welt (bis 16:9). In kleinen Fenstern ist das Bild nicht mehr abgeschnitten, sondern verkleinert ganz zu sehen.
- Ändert man die Fenstergröße, passt sich das Bild sofort an. Menüs, Texte und die Weltkarte stehen wie gewohnt in der Mitte, Mausklicks treffen das richtige Feld.
- Vollbild per F4, F11 des Browsers oder im Menü unter Optionen → Vollbild.
- Handy: neue Bildschirm-Tasten (Steuerkreuz, ganz außen drücken = rennen; OK; Menü, in Menüs und Gesprächen „Zurück“; Vollbild, wenn der Browser es erlaubt). Sie liegen immer neben dem Bild, nie darauf: hochkant darunter, quer links und rechts. Abschaltbar unter Optionen → Bildschirm-Tasten. Tippen aufs Bild geht weiter.
- Alte Spielstände laden weiter und stehen mittig, auch wenn das Fenster jetzt anders groß ist.
- Bei genau 816 × 624 bleibt alles wie vorher. Mit `?skalaus` am Ende der Adresse läuft die HTML wie früher. Die Windows-Fassung ist unverändert.
- Neue Datei `Werkzeuge/build/WeltSkalierung.js`; nur `build_single.js` bettet sie ein.

**Fundstücke (22.12.2026)**
- Wurzelgriff (Würgranke, Wurzeltroll, Wurzelgeist) kann jetzt wirklich lähmen. Die Zustände „Gelähmt“ und „Betäubt“ fehlten in der Datenbank, der Effekt verpuffte still.
- Jorin und Brakka dürfen Schmuck tragen (Ringe, Amulette, Stiefel, Mantel); vorher nur Selva, Mira und Fenn.
- Menü auf Deutsch und richtig geschrieben: „Fähigkeiten“, „Waffen“, „Rüstungen“, „Wichtiges“, „Max. LP“, „Zur nächsten Stufe“, „EP bisher“, „dazugewonnen“. Die Lautstärken heißen Musik, Umgebung, Kurze Melodien und Geräusche. Zustand 3 heißt „Unsterblich“.
- Alle Waffen und Rüstungen haben eine Beschreibung (für wen, Element, Schutz, beim Schmuck die Werte). Die Weltkarte beschreibt sich selbst statt mit einem Tastenhinweis.
- Fenns Stehlen nennt den Betrag (zum Beispiel „Fenn hat 43 Gold stibitzt!“); vorher stand dort „V[3]“.
- Fundmeldungen in der Mehrzahl: „Im Topf liegen 2 Heiltränke!“ statt „liegt 2 × Heiltrank“, auch bei Truhen und beim Geschenk der Katze.
- Hinweise mit richtigem Artikel: „Das Sonnengrab liegt …“, „Der Versunkene Tempel liegt …“.
- Bewohner passen zu ihren Figuren: Vorher trugen 39 Figuren einen Männernamen auf einer Frauenfigur oder umgekehrt, und in allen acht Orten gab es Vornamen doppelt. Jetzt passen Name, Figur und Satz zusammen, und jeder Vorname kommt in einem Ort nur einmal vor. Baumhüterin Eiba, Lagerverwalterin Hilde und Steinrätin Varga haben Frauenfiguren. Die Reisende mit Frauenfigur heißt im Text „Reisende“.
- Das Schild in Lindenfeld zeigt die richtigen Richtungen („Nach Möwenkap über Kreuzweg“ statt „Süden: Möwenkap“). In Lindenfeld zirpen abends die Grillen statt Fröschen an einem Teich, den es dort nicht gibt.
- Der Kampfhintergrund auf Straßen, Brücken, Seen und in Orten richtet sich nach dem Gebiet ringsum (Wüste, Schnee, Sumpf …); vorher war er dort immer Wiese.
- Alle zehn Gedenkstein-Texte stehen jetzt in der Welt, vorher acht: „Die Moorleute bauen ihre Häuser auf Pfählen …“ nahe Moorwinkel und „Frostwacht hält Wache gegen den Norden …“ südlich von Frostwacht.

**Zusammenführung von Geschichte, Seitenansicht, Skalierung und Fundstücken (22.12.2026)**
- Bertas Lernkampf (Gruppe 68, zwei Schattenfetzen) hatte in der Seitenansicht noch die festen Plätze der Frontansicht, ein Schattenfetzen verdeckte eine Figur. Jetzt stellt `db.mjs` auch Gruppe 68 nach den Bildgrößen auf wie alle anderen Gruppen.
- Fenn hat auch in den Szenen der Geschichte sein neues Gesicht (Actor3 Nr. 6).
- Das Aufwachen findet Jorins Bett auch in den neuen Innenräumen: Es nimmt alle Bettarten der Innenräume und davon das Bett, das dem Untersuchen-Punkt „Jorins Bett“ am nächsten liegt.
- Moormutter Brakwa gibt „3 Gegengifte“ (vorher stand dort „3 Gegengift“).
- Der Mann, der in Lindenfeld den Weg zur Ältesten zeigt, heißt jetzt einfach „Ole“, wie in den Texten der Geschichte (vorher „Älteste-Wegweiser Ole“).
- Seit Gruppe 52 Wurzeltroll und Waldspinne ist, besteht in der Wurzelruine keine Gruppe mehr aus zwei Wurzeltrollen (Verteilung siehe unten).
- Browser und Handy: In Dungeons deckt der dunkle Rand jetzt auch bei hochkant gehaltenem Handy und auf hohen Bildschirmen die ganze Spielfläche. Vorher blieb oben und unten ein heller Streifen, weil das Randbild nur für 816 × 624 bemessen war (`WeltTiefe.js`; bei 816 × 624 bleibt alles wie vorher).
- Werkzeuge, die noch vom Start auf der Weltkarte ausgingen: `tiefe_welt_pruefung.mjs` prüft die Erreichbarkeit wieder vom Weltstart aus (mit dem Traum als Startkarte fand sie 0 erreichbare Felder und keine Kanten-Stichproben), `tiefe_orte_pruefung.mjs` zählt die Traumkarte nicht als Dungeon, und `t_innen.cjs` prüft den alten Spielstand auf der Oberwelt am Weltstart statt auf der Traumkarte.

**Nachbesserungen nach der Zusammenführung (23.12.2026)**
- Die Wurzelruine ist wieder so schwer wie in Zwischenstand 1. Die Gegnergruppen stehen jetzt gleichmäßig verteilt: je viermal Wurzeltroll und Würgranke, Würgranke und Waldspinne, Wurzeltroll und Waldspinne. Vorher hing die Gruppe an der Stelle, und nach der neuen Form des Dungeons stand eine Gruppe 7-mal da (zuerst zwei Wurzeltrolle, seit der Seitenansicht Wurzeltroll und Waldspinne).
  - Dasselbe in Alter Zwergenmine, Eisgrotte und Schattenturm. Die Lebenspunkte aller Gegner eines Dungeons zusammen liegen jetzt höchstens 3,5 % über Zwischenstand 1 (Wurzelruine 3,9 % darunter, Zwergenmine vorher 20 % darunter). Die Prüfung `check.mjs` meldet mehr als 5 %.
- Alte Spielstände: Geöffnete Truhen, aufgehobene Funde und das Geschenk der Katzen bleiben, obwohl sich das Gelände geändert hat. Vorher hatten sich die Nummern dieser Ereignisse verschoben, und in alten Spielständen konnten Truhen wieder zu und fremde offen sein. Geprüft mit einem Spielstand aus Zwischenstand 1, in dem alle 137 Truhen, Funde und Geschenke genommen waren: Alle 137 bleiben weg, die 10 neuen sind da.
- Funde in den Orten: Felsenhall hat wieder 6 Funde (zwischendurch 3), Lindenfeld 7 (zwischendurch 6). Ein Fund, der nicht erreichbar wäre, liegt jetzt im nächsten erreichbaren Fass, in einer Kiste oder im Heu, statt zu fehlen. Kein Ort hat weniger Funde als in Zwischenstand 1.
- Der Fundtext nennt den richtigen Gegenstand. Vorher stand bei 9 von 34 Funden etwas Falsches da, zum Beispiel „Im Topf“ an einem Heuhaufen, im Schilf, an einem Stein oder „Im Gartenkorb“ an einem Eimer.
- Oase Sahir: Beim Erzeugen kommt keine Warnung mehr, weil die Ortsmitte der Teich ist. Die Karte ist gleich geblieben.
- Testdurchlauf (Autopilot): Er hält auf seinen Wegen Abstand zu Gegnern, die er noch nicht sicher besiegt, und flieht aus aussichtslosen Kämpfen. Vorher verlor er einmal auf dem Weg nach Sylvenheim gegen drei Skorpione neben dem Weg.
- 46 abgeschlossene Flächen ohne Treppe bleiben, wie sie sind: An keiner sieht die Spezifikation der Tiefe eine Zugangstreppe vor (Begründung in `STAND.md`).

**Nachbesserung nach der Prüfung (23.12.2026)**
- Handy und Browser: Öffnete man kurz nach einem Gebietswechsel das Menü oder baute sich das Bild still neu auf (etwa beim Drehen des Handys), stoppte der alte Musiktitel noch hörbar (bei 6 bis 30 % seiner Lautstärke) und der neue blendete in 1 statt 2,5 Sekunden ein. Jetzt stoppt der alte Titel erst ganz ausgeblendet, der neue kommt wie gewohnt in 2,5 Sekunden.
- Ebenen: An der Grenze von Schattenland und Taiga verschwand eine Ebene (Dunst oder Schleier) schlagartig, weil höchstens drei Ebenen gleichzeitig erlaubt waren. Jetzt sind es vier; muss trotzdem eine weichen, blendet sie in einer Viertelsekunde aus.
- Alte Spielstände: Wer in einem älteren Stand auf einem Feld gespeichert hat, das jetzt in einer abgeschlossenen Tasche liegt, blieb dort nach dem Laden gefangen. Die Rettung hielt den Rand einer Teilkarte für einen Ausweg und übersah Figuren und Kisten. Jetzt kennt das Spiel die Erreichbarkeit der ganzen Welt, zählt feste Figuren und Kisten als Wand und setzt den Spieler auf das nächste erreichbare Feld. Das gilt auch für die unsichtbaren Feldrettungen in Oberstädten und Dungeons.
- Ohne die Klangdaten (Notbetrieb, sollte nie vorkommen): Nach einer Szene lief die Szenenmusik weiter, und nach dem Kampf im Überfall setzte mitten in der Szene die Feldmusik ein. Jetzt kommt die Musik der Karte (draußen Field1, in Häusern ihre eigene) erst nach dem Ende der Szene zurück, und während der Szene bleibt ihr Klang.
- Moorwinkel: Zwei Katzen standen im Wasser, eine davon die Katze mit dem Geschenk. Jetzt stehen sie ein paar Schritte weiter auf dem Weg. Das Geschenk bleibt in alten Spielständen, wie es war.
- Miras Vater sagte „Mira ist am Hafen“, auch wenn Mira schon mitreiste. Jetzt weiß er, dass sie mit dir unterwegs ist, und gibt ihr die Tränke einmal mit.
- Der Abspann nennt jetzt auch das „Parallax Resource Pack“ (BIT/O), aus dem Wolken, Nebel und Licht stammen.
- Gegnergruppe im Schattenland mit zwei Schattendämonen: Der hintere war zur Hälfte verdeckt. Jetzt kämpfen ein Starrauge (gleiche Werte) und ein Schattendämon, beide gut zu sehen.
- Aufgefüllte Täler zwischen Klippen hatten oft die Farbe einer anderen Hochfläche, zum Beispiel ein grüner Fleck mitten im Schnee. Jetzt haben sie die Farbe der gleich hohen Umgebung. Nur die Bodenfarbe ändert sich, Wege, Bäume und alles andere bleiben.
- Handy-HTML: Der Sternenhimmel ist jetzt verlustfrei eingebettet. Von den Hintergrundbildern (Parallaxen) sind nur noch die beiden dunklen Abgrund-Hintergründe der Dungeons verlustbehaftet.
- Lichtbahnen gibt es nur in den Gasthäusern. Die Beschreibung versprach sie auch in Kapellen, die es nicht gibt; das dafür vorgesehene, ungenutzte Bild ist entfernt. Die Tiefe nutzt fünf Bilder.
- Werkzeuge: Der Testdurchlauf trainiert vor einem Dungeon, bis die Zielstufe erreicht ist, statt nach einer Runde mit zu niedriger Stufe hineinzugehen. Neu im Projekt ist der Test der festen Ereignis-Nummern (`t_nummern.cjs` mit alten Spielständen). Die Prüfung der Erreichbarkeit meldet Tiere, die im Wasser oder in einer Wand stehen.
- Bekannt: Die Wasserfälle haben oben keinen sichtbaren Zufluss, das Wasser beginnt an der Klippenkante.

**Politur (24.12.2026)**
- Gasthaus „Zur Linde“ in Lindenfeld: Der Blick von der Galerie zeigte „Hilde lacht über einen Witz der Händlerin“. Die Händlerin steht aber oben neben dir. Jetzt lacht Hilde über einen Witz des Reisenden, der unten am Tisch sitzt.
- Bergschänke „Zum Amboss“ in Felsenhall: Dort stießen unten „Bergleute“ an, der einzige Bergmann steht aber oben auf der Galerie. Jetzt füllt unten Wirt Gorm die Krüge.
- Rasthaus „Moosbett“ in Sylvenheim: Der Blick von der Galerie versprach Moos und Ranken am Geländer, die es dort nicht gibt. Jetzt nennt er, was man sieht: Blumen, Laternen und die Katze am Kamin.
- Handy und Browser: Auf dem Titelbild und auf dem Game-Over-Bild gibt es keine Menü-Taste mehr. Dort hieß sie „Zurück“ und tat nichts. Bild und übrige Tasten bleiben, wo sie waren. In den Optionen, auf der Karte und in den Menüs ist die Taste wie bisher da.
- Spielstände aus v0.1: Auf einem Teil der Welt (Karte 14) waren die sechs Truhen seit v0.1 um eine Nummer verrutscht. Wer dort Truhen geöffnet hatte, fand sie wieder zu und eine Nachbartruhe offen. Beim Laden eines v0.1-Spielstands rücken die Truhen jetzt richtig nach. Neue Spielstände ändern sich dadurch nicht.
- Werkzeuge: Fehlt ein benutztes Bild, brechen beide Builds ab und sagen, wie man es holt. Vorher ließen sie es ohne Meldung weg. Zwei HTML-Builds dürfen jetzt gleichzeitig laufen, ohne sich halb fertige Bilder unterzuschieben. `check_innen.mjs` prüft, dass der Text an der Brüstung keine Figur nennt, die oben auf der Galerie steht. `t_nummern.cjs` lädt jetzt auch zwei Spielstände aus v0.1. Geprüft: Mit `SEITENANSICHT = false` in `db.mjs` entsteht wieder ein Spiel mit Frontansicht, die Kämpfe laufen ohne Fehler.
- Karten in zwei Häusern sagten „Die Versunkener Tempel liegt im Westen“. Jetzt heißt es „Der Versunkene Tempel“ (in v0.1 stand der Fehler in einem anderen Haus).
- Interaktive Karte: Alle Zwischenszenen sind jetzt zu lesen, zum Beispiel Morvaks Auftritte nach den Siegeln, die Szene am Turmtor und die Nachtgespräche. Beim Endgegner stehen auch die Gespräche während des Kampfes. Die Suche findet ganze Sätze. Kurztexte werden an Wortgrenzen gekürzt.
- Windows: `LIES-MICH.txt` erklärt richtig, woher die Weltkarte kommt und wo man sie im Menü findet.
- Rechtehinweis auf den heutigen Stand gebracht (Abspann, `LIES-MICH.txt`, README). Der Abspann nennt auch, wem die Marke RPG MAKER gehört. In den HTML-Dateien steht jetzt der Lizenztext der mitgelieferten Bibliothek fflate.

## v0.1 – Erste spielbare Fassung (24.11.2026)

Die erste komplette Fassung: Man kann das Spiel vom Start bis zum Ende durchspielen.

**Inhalt**
- Nahtlose Welt mit 1000 × 1000 Feldern (5 × 5 Teilkarten, Plugin `WeltNahtlos`).
- Acht Orte mit eigenem Volk und Stil, 65 Innenräume, acht Dungeons, Schiff zur Insel.
- Hauptgeschichte:
  - Die Älteste Berta schickt Jorin los.
  - Sechs Siegel lassen sich in beliebiger Reihenfolge sammeln.
  - Danach geht es in den Schattenturm zum Endgegner Morvak.
- Fünf Gefährten, sichtbare Gegner, versteckte Truhen, Gedenksteine und Entdeckungsorte.
- Dörfer gemütlich und verwinkelt, mit Gärten, Tieren und Funden. Jedes Wohnhaus bietet etwas: Aufgabe, Truhe, Hinweis, Heilen, Tausch, Geschichten oder Essen.

**Nachbesserung (24.11.2026)**
- **Wirte:** Alle 8 Wirte öffneten zuerst ein leeres Textfenster, in dem nur ihr Name stand. Jetzt beginnen sie gleich mit dem Angebot. Gefunden hat das die interaktive Karte. Das Video zeigt noch den alten Stand.

**Interaktive Karte (nachgereicht, 24.11.2026)**
- `Open-World-RPG-Karte-v0.1.html`: Welt, Dörfer, Innenräume und Dungeons zum Anklicken.
  - Gezeigt werden alle Figuren mit Dialogen, Truheninhalte, Läden mit Preisen, Aufgaben, Gegner mit Werten und Bosse.
  - Mit Suche und Übersichtslisten.
- Erzeugt aus den Spieldaten mit `Werkzeuge/karte/`. Geprüft wird zweifach:
  - Vollständigkeit: alle 1230 Ereignisse
  - Pixelvergleich mit dem laufenden Spiel

**Vor dem Release gefunden und behoben (kompletter Testdurchlauf ohne Abkürzungen)**
- **Schiff:** Die „Seeschwalbe“ lag ein Feld vom Steg entfernt und ließ sich nicht betreten. Ohne sie war die Gezeitengrotte (Meersiegel) unerreichbar und das Spiel nicht zu schaffen.
- **Bienenhöhle:** Jorin hatte allein keine Chance, schon die ersten Gegner waren zu stark.
  - Die Höhle hat jetzt passende Gegner für den Einstieg.
  - Die Hornissenkönigin hat nur noch eine Wespe dabei.
- **Erfahrung:** Gegner geben doppelt so viel Erfahrung wie vorher. Für den Endgegner muss man nicht mehr stundenlang trainieren.
- **Neue Gefährten** steigen auf Jorins Stufe ein, statt weit darunter.
- **Gift:** Der Giftstachel vergiftet seltener (30 statt 50 %). Gift kostet pro Runde 5 statt 10 % der Lebenspunkte und endet nach dem Kampf.
- **Gegend um Lindenfeld:** Dort tauchen Wespen nur noch einzeln auf.
- **Königshonig:** Die Hornissenkönigin gab ihn doppelt. Jetzt gibt es ihn nur einmal.
- **Gezeitengrotte:** Eine Truhe lag hinter Wasser und war nicht erreichbar. Wasserlachen in Dungeons schneiden jetzt nie mehr Bereiche ab.
- **Tiere:** Hunde und Katzen versperrten schmale Gassen und Stege. Frei laufende Tiere bleiben jetzt an ihrem Platz, schauen sich um und hüpfen. Hühner und Pferde laufen weiter in ihren Gehegen herum.
