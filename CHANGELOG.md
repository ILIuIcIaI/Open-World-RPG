# Änderungen

## In Arbeit (v0.2)

**Hitboxen**
- **Dungeons:** Der Fels um die Gänge war begehbar, man lief mitten durch die Wände. Jetzt sind alle Felsdecken gesperrt.
  - Im Spiel geprüft: In allen 8 Dungeons sind alle 3974 Schritte vom Boden in den Fels gesperrt.
- **Draußen:** Regalwände und Marktstand-Fronten waren begehbar, jetzt gesperrt.
- **Innen:** Der kleine Tisch war begehbar, jetzt gesperrt.
- **Unerreichbare Figuren:** 9 Figuren standen in Nischen, in die man nicht hineinkam. Betroffen waren Torvald, Lorin, Rieke und sechs Reisende. Der Generator rückt solche Figuren jetzt auf das nächste freie, erreichbare Feld.
- **Prüfung `Werkzeuge/world/reach_game.cjs`:** Sie nutzt die echte Begehbarkeit des Spiels. In jedem Innenraum und Dungeon muss alles erreichbar sein, mit `--welt` auch alles auf der Oberwelt (außer auf der Insel, die man nur per Schiff erreicht).
- Die Gegnergruppen in den Dungeons werden jetzt fest statt zufällig gewählt, damit jeder Lauf des Generators gleich ausfällt.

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
