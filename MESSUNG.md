# Prototyp-Messung: Welt aus Teilkarten (23.11.2026)

## Aufbau
- Testwelt 624 × 624 Felder aus 3 × 3 Teilkarten (Map001–009).
- Jede Teilkarte: 200 × 200 Felder eigener Bereich („Kern“) plus 12 Felder Rand rundherum = 224 × 224 (Editor erlaubt bis 256).
- Der Rand enthält eine Kopie der Nachbarkarten. Geht die Figur 3 Felder über die Kerngrenze, setzt das Plugin `WeltNahtlos.js`
  die Nachbarkarte ein: ohne Szenenwechsel, ohne Blende, Figur, Begleiter und Kamera werden nur verschoben.
- Die 8 Nachbarkarten werden im Voraus geladen; im Speicher liegen höchstens 9 Karten.
- Belastung: 80 umherlaufende Figuren pro Teilkarte (720 insgesamt), ca. 21 700 Bäume.
- Werkzeuge: `Werkzeuge/world/gen_proto.mjs` (Testwelt), `measure.cjs` (Messung im Headless-Chrome), `serve.cjs` (Testserver).

## Ergebnisse
| Messung | PC (RTX 5070 Ti) | CPU 6-fach gedrosselt (schwaches Handy) |
|---|---|---|
| Start bis Titelbild | 3,2 s | 3,7 s |
| Neues Spiel bis Karte | 1,0 s | 1,5 s |
| Wechsel an der Kartengrenze | 0,8–1,4 ms | 7,6–12,1 ms |
| Teilkarte einlesen (JSON) | 3 ms | 12 ms |
| Schlechtestes Einzelbild beim Laufen | 5,1 ms | 12,5 ms |
| Bilder über 50 ms | 0 | 0 |
| JS-Speicher | 45 MB | 30 MB |

- Ein Bild dauert bei 60 Bildern pro Sekunde 16,7 ms. Auch gedrosselt bleibt der Wechsel darunter: kein sichtbares Ruckeln.
- **Bildvergleich:** Bild direkt vor und direkt nach dem Wechsel im selben Zustand: 0 von 509 184 Pixeln verschieden. Der Übergang ist unsichtbar.
- **Dateigröße:** 0,83 MB pro Teilkarte (roh). Gepackt (gzip) 30-mal kleiner: 9 Karten 7,4 MB → 0,24 MB.
  Eine Welt mit 25–50 Teilkarten wäre in der Handy-Datei gepackt nur etwa 1–4 MB groß.

## Entscheidung
- Welt aus einem Raster von Teilkarten mit Rand und nahtlosem Wechsel (wie im Auftrag vorgeschlagen).
- Eine einzige Riesenkarte (über 256 × 256) geht im Editor nicht und wäre als Datei 20–40 MB groß; keine Vorteile gegenüber den Teilkarten.
- Regeln für den Weltbau:
  - Figuren, Truhen und andere Events mindestens 14 Felder von der Kerngrenze entfernt (sonst wären sie vom Nachbarn aus unsichtbar).
  - Alle Welt-Teilkarten nutzen dasselbe Tileset.
  - Die Welt wird mit Skripten aus einer Gesamtkarte erzeugt und dann zerlegt; Ränder passen dadurch immer.
- Noch offen: Messung auf einem echten Handy (nicht möglich hier; nur CPU-Drosselung im Chrome).
