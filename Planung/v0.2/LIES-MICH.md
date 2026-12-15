# Planung für das Update v0.2

Hier liegen die Planungen für die Punkte 2 bis 6 des Updates v0.2. Sie entstanden am 13. und 14.12.2026 in Agenten-Abläufen, die nur lesen durften. Im Spiel wurde dabei nichts geändert.

## Verbindliche Regeln (gehen jeder Planung vor)

- **Nur Originaldateien:** aus dem Standard-RTP (`NewData`) und aus `dlc/BaseResource`, byte-gleich und per SHA-256 geprüft. Nichts selbst erstellen, nichts bearbeiten, keine Musik komponieren.
- **Ausnahme:** Die kompakte Handy-HTML darf die offiziell komprimierten Klänge aus `dlc/BaseResource_Compressed` nutzen.
- **Ältere Vorgabe:** Einige Planungen entstanden mit einer älteren Vorgabe, die auch ExtraAssets, Freebies und andere DLC-Pakete erlaubte. Diese Teile gelten nicht. Jede betroffene Datei beginnt mit einem Hinweis darauf.
- **Offene Frage:** Ob `dlc/parallax_Resource_Pack` für Punkt 3 (Tiefe) erlaubt ist, muss der Nutzer noch entscheiden.
- **Tests:** nur stumm im Headless-Chrome. Kein Game.exe und kein NW.js, keine sichtbaren Fenster.

## Dateien

| Punkt | Bestandsaufnahme | Ausarbeitungen | Endgültige Spezifikation |
|---|---|---|---|
| 2 Musik (umgesetzt) | `musik-ressourcen-katalog.md`, `musik-audio-aufbau.md` | `musik-ausarbeitung-robustheit-zuerst.md`, `musik-ausarbeitung-stimmung-zuerst.md` | `musik-SPEZIFIKATION-endgueltig.md` |
| 3 Tiefe | `plan-fakten-tiefe.md` | `plan-ausarbeitung-tiefe-1.md`, `plan-ausarbeitung-tiefe-2.md` | `plan-schiedsrichter-tiefe.md` |
| 4 Innenräume | `plan-fakten-innen.md` | `plan-ausarbeitung-innen-1.md`, `plan-ausarbeitung-innen-2.md` | `plan-schiedsrichter-innen.md` |
| 5 Anfang und Story | `plan-fakten-story.md` | `plan-ausarbeitung-story-1.md`, `plan-ausarbeitung-story-2.md` | `plan-schiedsrichter-story.md` |
| 6 Seitenansicht | `plan-fakten-seite.md` | (ein Durchgang) | `plan-spezifikation-seitenansicht.md` |
| Spielname | – | `plan-namensideen-klassisch-episch.md`, `plan-namensideen-poetisch-geheimnisvoll.md`, `plan-namensideen-kurz.md` | `plan-schiedsrichter-name.md` |

## Spielname

Die Auswahl empfiehlt „Siegelbund – Sechs Völker gegen die Nacht“. Danach folgen „Grünmark – Das Lied der sechs Siegel“ und „Turmträumer – Wenn der Schattenturm erwacht“. Der Nutzer hat noch nicht gewählt. Der Name kommt nur in den Spieltitel. Ordner und Repository werden nicht umbenannt.

Die Namen wurden nur aus dem Wissen der Agenten auf Doppelungen geprüft, ohne Internetsuche. Vor der Festlegung sollte der Nutzer kurz bei Steam und im Markenregister nachsehen.

## Reihenfolge

Die Reihenfolge wünscht der Nutzer so:

1. Punkt 3 Tiefe
2. Punkt 4 Innenräume
3. Punkt 5 Story mit Spielname
4. Punkt 6 Seitenansicht
5. Zuletzt Punkt 7: Die Browser-Fassung skaliert frei.
