# Ausarbeitung Story 1 (Blickwinkel: Erzählung zuerst)

> **Hinweis (13.12./14.12.2026):** Diese Planung entstand mit einer älteren Vorgabe, nach der auch ExtraAssets, Freebies und andere DLC-Pakete erlaubt waren. Verbindlich ist die Nutzerregel: nur Originaldateien aus dem Standard-RTP (`NewData`) und `dlc/BaseResource`, byte-gleich und per SHA-256 geprüft, nichts selbst erstellen. Ausnahme: Die kompakte Handy-HTML darf die offiziell komprimierten Klänge aus `dlc/BaseResource_Compressed` nutzen. Ob `dlc/parallax_Resource_Pack` für Punkt 3 erlaubt ist, muss der Nutzer noch entscheiden.

# Spezifikation Update v0.2, Punkt 5: Zwischensequenzen und Geschichte (Blickwinkel „Erzählung zuerst“)

Stand: 14.12.2026. Grundlage ist der aktuelle Arbeitsstand: Die Musikgruppe hat WeltKlang eingebaut, aber noch nicht committet. Nichts davon wird zurückgedreht.

Feste Regeln für die Umsetzung:
- Keine git-Aktionen.
- Nie Game.exe/NW.js starten, keine sichtbaren Fenster, keine Desktop-Screenshots.
- Tests nur stumm im Headless-Chrome: `--mute-audio` und `AudioManager.masterVolume = 0`.
- Nichts aus dem Internet. Zusatzquellen nur aus `E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/`, byte-gleich.
- Nicht anfassen: `../Das Haus am Moor`, `Entwürfe/Kampfsystem/` (nur lesen). Das Action-Kampfsystem wird nicht eingebaut, die Notiz `<AK Boss: …>` an Bossen bleibt.

## 0. Ergebnis in Kürze

- **Neuer Anfang:** Bei „Neues Spiel“ steht man nicht mehr einfach auf dem Dorfplatz. Es gibt einen Vorspann (Lauftext mit der Legende), dann einen Traum im Schattenturm, in dem Morvak Jorin anspricht. Jorin wacht im Bett auf, Mutter Elsa weckt ihn, er springt aus dem Bett.
- **Lernkampf:** Direkt nach Bertas Auftrag gibt es einen Schattenüberfall in Lindenfeld. Berta bannt den Schatten, Morvaks Stimme ist zu hören.
- **Wendepunkte:** Nach jedem der sechs Siegel erscheint Morvak dort, wo der besiegte Hüter stand. Jede Szene geht eine Stufe weiter: Name, Drohung, „Berta ist meine Schwester“, Handel, Angst, dann formen die Siegel die Morgenklinge.
- **Berta:** Sie bekommt ein Geheimnis: Morvak ist ihr jüngerer Bruder, er ging vor 20 Jahren zum Turm. Nach Wendepunkt 3 gesteht sie es und gibt Jorin Morvaks Sternenbuch. Im Bücherregal steht die Widmung „Für M., von B.“.
- **Gefährten** haben eigene kleine Szenen:
  - Anwerben in zwei Fassungen, je nachdem, ob ihr Dungeon schon erledigt ist.
  - Sätze vor und nach „ihrem“ Boss.
  - Nachtgespräche beim Ausruhen in 2 Stufen, mit kleinem Wertebonus.
  - Sätze bei Wendepunkten, am Turmtor, im Endkampf und beim Fest.
- **Würdiges Ende:**
  - Gespräch mit Morvak, Endkampf mit eigener Musik und einem Zwischenruf bei halber Lebensenergie.
  - Erlösung: Morvak wird zum alten Mann, dann zu Licht. Die Siegel schließen das Tor für immer.
  - Fest unter der Linde in Lindenfeld mit Laternen, Abspann mit dem Spielnamen. Danach kann man frei weiterspielen.
  - Nachspiel-Sätze bei Berta, Elsa, den Ältesten, Miras Vater und Ole.
- **Technik:**
  - Neues Plugin `WeltSzene.js`: Figuren halten während Szenen still, Kinobalken, alte Browser-Spielstände bleiben nach einer Umbenennung ladbar.
  - Neue Generator-Dateien `story_texte.mjs` (Drehbuch) und `story.mjs` (Bausteine).
  - Neue Karte Map310 „Traum vom Turm“.
- **Name:** Der Spielname wird eine einzige Konstante. Vorschläge stehen in Abschnitt 9, die Wahl trifft der Nutzer separat.

**Prototyp geprüft am 14.12.2026.** Ich habe ihn als Überlagerung auf die aktuellen Projektdaten (mit WeltKlang) gebaut und stumm im Headless-Chrome getestet:
- 52 von 52 Prüfungen OK, keine JS-Fehler.
- Zeiten bei 4-facher Geschwindigkeit: Prolog + Aufwachen 29 s, Gesamtlauf 199 s.
- Bildschirmfotos zeigen Traum, Aufwachen, Berta in der Tür und Fest mit Kinobalken.

Vorlagen (nur Temp, beim Umsetzen ins Projekt übernehmen):
`C:/Users/Administrator/AppData/Local/Temp/claude/bdc49154eb610767/52417e61-7ef4-4fa3-85ae-87c306524aa0/scratchpad/story3/`

| Datei | Inhalt |
|---|---|
| `story_texte.mjs` | Drehbuch, verbindlich, geprüft, SHA-256 b520a427… |
| `js/plugins/WeltSzene.js` | Plugin, geprüft, SHA-256 4dc99fea… |
| `story.mjs` | Referenz der Bausteine |
| `bau.mjs` | Referenz für den Einbau und die Positionen |
| `test.cjs` | Vorlage für `t_szenen.cjs` |
| `t_alt.cjs` | Test für alte Spielstände |
| `lauf1.txt` | Ergebnis des Testlaufs |
| `shots/*.png` | Bildschirmfotos |

## 1. Ablauf aus Sicht des Spielers

1. **Titel:** Bild `Tower1` (grüne Wiese, dunkler Turm am Horizont). Die Titelmusik bleibt `Theme1`, weil check.mjs das verlangt.
2. **Neues Spiel:** Der Bildschirm wird schwarz, die Kinobalken fahren ein. Nur wenn schon ein Spielstand existiert, kommt die Frage „Den Vorspann ansehen?“ mit [Ja, ansehen] und [Nein, gleich aufwachen]. Abbrechen wählt „Nein“, das springt direkt zu Schritt 5.
3. **Vorspann:** Lauftext mit 15 Zeilen Legende, zentriert, Musik `Theme2`. Inhalt: Turm, Bund der sechs Völker, sechs Siegel, das Gras wird grau, Jorin schläft „und er träumt“.
4. **Traum auf Map310:**
   - Einblenden auf den Sternenhimmel, Musik `03_Creeping_Darkness`, Geräusch Wind.
   - Die Kamera fährt 17 Felder hinab in eine Turmkammer mit schwarzem Tor, zwei Fackeln und zwei Irrlichtern.
   - Jorin schaut sich um. „???“ blendet langsam ein und spricht, kommt zwei Schritte näher und sagt „Frag Berta, wer ich bin.“
   - Ausrufezeichen über Jorin, dunkle Animation, violetter Blitz, Beben, Abblende.
5. **Aufwachen in Jorins Elternhaus (Map035):**
   - Jorin liegt im Bett, darüber „Zzz“. Der Raum ist morgendlich gedämpft getönt, Musik `03_Childhood_Memories`.
   - Elsa geht ans Bett: „Jorin? … Jorin!“. Jorin springt aus dem Bett.
   - Gespräch: Traum, Berta hat nach ihm geschickt, Richtung zu Bertas Haus (beim Bauen berechnet, heute „südwestlich“), Grau an den Nordfeldern, Holzschwert.
   - Elsa geht zurück an ihren Platz. Steuerungstipp. Danach ist Schalter 16 (intro) AN und das normale Spiel beginnt.
6. **Dorfmorgen** (Welt, vor dem Haus): Jorin denkt laut, dann der Hinweis „Ziel: Sprich mit der Ältesten Berta.“ mit Richtung.
7. **Berta, erstes Gespräch:** Jorin erzählt den Traum, Berta weicht aus. Danach Auftrag und Geschenke wie bisher: 3 Heiltränke, 100 Gold, Weltkarte. War Jorin schon in der Bienenhöhle, gibt es einen anderen Satz und eine Phönixfeder.
8. **Schattenüberfall** beim Verlassen von Bertas Haus:
   - Ole ruft, ein Schattenfetzen steht drei Felder vor der Tür.
   - Lernkampf gegen 2 Schattenfetzen, ohne Flucht, Verlieren ist erlaubt.
   - Der Schatten zerfasert. Berta erscheint in der Tür: „Weiche, Schatten!“ (Lichtanimation).
   - Morvaks Stimme („Der Junge aus dem Traum …“), der Schatten verblasst, Berta heilt alle.
9. **Unterwegs:**
   - Anwerben der Gefährten (2 Fassungen).
   - Sätze vor und nach dem eigenen Boss.
   - Nachtgespräche nach dem Ausruhen im Gasthaus oder bei Elsa, pro Ausruhen höchstens ein Gespräch.
   - Dank der Ältesten nach „ihrem“ Boss, mit kleinem Geschenk.
10. **Nach jedem Siegel-Boss Wendepunkt k** (k = Anzahl der Siegel): Morvak erscheint an der Stelle des Hüters (Ton gedämpft, Tönung dunkel). Er spricht, der erste anwesende Gefährte antwortet, Morvak verblasst.
    - Nach k=3: „Ziel: Frag Berta in Lindenfeld nach ihrem Bruder.“
    - Bei k=6 formen die Siegel zuerst die Morgenklinge (Waffe 17, sofort angelegt, Fertigkeit 14 Morgenstoß). Danach: „Ziel: Der Schattenturm im Nordosten. Berta möchte dich vorher sehen.“
11. **Bertas Geständnis** (ab Wendepunkt 3): Musik `03_Childhood_Memories`, Gegenstand Sternenbuch. Bei Klinge zusätzlich „Bring meinen Bruder zur Ruhe“.
12. **Turmtor mit 6 Siegeln:**
    - Die Siegel schweben in die Mulden, Licht, das Tor öffnet sich unter Beben. Morvak sagt nur „Endlich.“
    - Jeder anwesende Gefährte sagt einen Satz, Jorin: „Jetzt gibt es kein Zurück mehr.“
    - Wahl [Hinein!] / [Erst mache ich mich bereit.]. Fehlt die Klinge (alte Spielstände), entsteht sie hier.
13. **Finale:**
    - Gespräch, mit eigenem Zweig, wenn Jorin das Sternenbuch hat.
    - Endkampf mit Musik `03_The_Final_Battle`. Bei 50 % Lebensenergie des Gegners: Morvak, alle Gefährten und (mit Klinge) Jorin rufen.
    - Danach Lichtanimation, Morvak wird zum alten Mann (People1/6), Musik `03_Childhood_Memories`, Versöhnung (mit Buch-Zweig), er wird zu Licht.
    - Die Siegel verlassen das Inventar und schließen das Tor. „Zum ersten Mal seit zwanzig Jahren scheint dort wieder die Sonne.“
14. **Fest in Lindenfeld unter der Linde:**
    - Warmes Abendlicht, vier Laternen, Musik `03_A_Hero's_Return`.
    - Elsa (Herz-Sprechblase) und Berta sprechen. Mit Buch übergibt Jorin das Sternenbuch, das unter die Linde gelegt wird.
    - Gefährten in der Gruppe: Selva spricht; Brakka mit Sprechblase; Mira singt (ME Musical1); Fenn spricht.
    - Schlussworte, Applaus, Nacht-Tönung.
    - Abspann als Lauftext mit dem Spielnamen aus `$dataSystem.gameTitle`, Rollen und Rechtevermerk.
    - „Ende – Die Welt noch lange nicht. Du kannst weiterspielen.“ Danach wieder Tag, das Gefolge ist sichtbar.
15. **Nachspiel:** Berta und Elsa mit neuen Sätzen, Linde mit Text, Kerze mit Sternenbuch (wenn übergeben), Ole und die Ältesten danken.

## 2. Regeln für alle Szenen

1. **Rahmen:**
   - `szeneStart({ musik, vol })` schaltet Schalter 30 AN und spielt optional eine BGM.
   - `szeneEnde()` schaltet Schalter 30 AUS. Dazu kommt das Skript OHNE_KLANG, ein Rückfall nur für den Fall, dass WeltKlang fehlt.
   - Schalter 30 ist gleichzeitig der WeltKlang-Pausenschalter. Solange er AN ist, ruhen Gebietsmusik und Geräusche. Geht er AUS, stellt WeltKlang selbst richtig zurück: auf der Welt die Zonenmusik, in Innenräumen und Dungeons die Karten-Musik.
   - Nach Szenen niemals eigene „Musik zurück“-Befehle setzen.
2. **WeltSzene.js**, solange Schalter 30 AN ist:
   - Keine Eigenbewegung von Ereignissen (Zufall, Annähern, eigene Route). Routen aus Befehl 205 laufen weiter.
   - Kinobalken von 40 px oben und unten. Sie liegen über der Karte, aber unter den Textfenstern.
3. **Texte** kommen ausschließlich aus `story_texte.mjs`. Box-Arten:

   | Art | Kennung | Regel |
   |---|---|---|
   | Sprecher mit Gesicht | z. B. `berta` | Namenszeile `\\C[6]Name:\\C[0]` (Morvak und „???“ in `\\C[31]`) + höchstens 3 Zeilen zu 43 Zeichen |
   | Sprecher ohne Gesicht | `ole` | Namenszeile + 3 Zeilen zu 55 Zeichen |
   | Hinweis, Tipp, Ziel, Gegenstand | `info` | normale Box, höchstens 4 Zeilen zu 55 Zeichen |
   | Erzähler | `erz` | abgedunkelte Box (Befehl 101, Parameter [2] = 1), höchstens 4 × 55 |
   | Lauftext | `lauf` | Zeilen zu 55 Zeichen |

   `pruefeTexte()` läuft beim Import und bricht den Bau bei Fehlern ab. `{RICHTUNG}` wird beim Bauen ersetzt.
4. **Ziel-Hinweise** sind immer `info`-Boxen der Form `\\C[6]Ziel:\\C[0] …`.
5. **Figuren in Routen und Animationen** (Befehle 205/212/213):
   - `'@Eventname'` wird beim Schreiben der Karte zur ID aufgelöst. Fehlt der Name oder ist er mehrdeutig, bricht der Bau ab.
   - `0` = dieses Ereignis (in Common Events das aufrufende), `-1` = Spieler.
   - In Common Events gibt es keine `'@'`-Verweise.
6. **Routeneinträge** nur als `{code, parameters}`, ohne `indent`-Feld. check.mjs meldet sonst „null im Befehl“.
7. **Abstand zum Rand:** Story-Ereignisse auf der Welt müssen mindestens 13 Felder vom Kernrand ihrer Teilkarte entfernt sein, sonst entstehen Randkopien. Das prüft der Bau.
8. **Ortswechsel-Ziele** müssen begehbar sein und dürfen nicht auf einem Übergang liegen (check.mjs).
9. **Ereignisnamen bleiben**, weil Tests sie suchen: „Älteste Berta“, „Mutter Elsa“, „Älteste-Wegweiser Ole“, „Schattenturm“, „… Boss“.
10. **Alte Spielstände aus v0.1** laufen weiter: Die Szenen hängen an den neuen Schaltern 17–26 und Variablen 6–11. Ohne Schalter 23 (traum) gibt es keinen Dorfmorgen und keinen Überfall. Wendepunkt 3 wird nachgeholt (Abschnitt 5.9), die Klinge entsteht spätestens am Tor.

## 3. Nummern (ids.mjs)

**Schalter (SW).** Bestehend: 1–16 und klangPause 30. Neu:

| Nr. | Schlüssel | Name |
|---|---|---|
| 17 | epilog | Fest läuft |
| 18 | epilogFertig | Fest vorbei |
| 19 | ueberfall | Überfall vorbei |
| 20 | bertaHonig | Berta: Honig |
| 21 | bertaWahrheit | Berta: Wahrheit |
| 22 | – | frei, reserviert |
| 23 | traum | Traum gesehen |
| 24 | dorfmorgen | Dorfmorgen |
| 25 | klinge | Morgenklinge |
| 26 | buchLinde | Buch unter der Linde |

**Variablen (VAR).** Bestehend: siegel 1, geheimnisse 2. Neu:

| Nr. | Schlüssel | Hinweis |
|---|---|---|
| 3 | diebesgut | nur der Name; Variable 3 benutzt CE 30 Stehlen schon |
| 6 | wendepunkt | |
| 7 | nachtSelva | |
| 8 | nachtBrakka | |
| 9 | nachtMira | |
| 10 | nachtFenn | |
| 11 | szene | Titelzeile für den Abspann |

Variablen 4 und 5 bleiben frei.

**Weitere Nummern:**
- **CE:** `export const CE = { weltkarte: 1, wendepunkt: 2, turmtor: 4, nacht: 5, klinge: 6, stehlen: 30 }`. CE 3 bleibt frei.
- **Datenbank:**
  - `IT.sternenbuch = 31`.
  - `EN = { schattenfetzen: 48 }`.
  - `TR.ueberfall = 68`.
  - Troop 67 bekommt Seite 2.
- **Karte:** `MAP = { prolog: 310 }`, Name „Traum vom Turm“. Sie liegt bewusst nicht in 31–299, denn check.mjs verlangt dort einen Eintrag in WeltKlang.json/innen; 300–307 sind Dungeons mit fester Musik.
- **Name:**
  - `export const SPIELNAME = 'Open-World-RPG'` (Platzhalter bis zur Wahl).
  - `export const FRUEHERE_NAMEN = ['Open-World-RPG']` (bei jeder Umbenennung den alten Namen anhängen).
- **Animationen**, alle vorhanden:

  | Nr. | Wofür |
  |---|---|
  | 41 | Bertas Heilung |
  | 101 | dunkles Traumende |
  | 117 | Licht und Morgenstoß |
  | 120 | Siegel am Tor |

- **Sprechblasen:** 1 Ausruf, 3 Note, 4 Herz, 6 Schweiß, 10 Zzz.
- **Grafiken**, alle im Projekt:

  | Datei | Indizes |
  |---|---|
  | `Evil` | 4 Schattenfetzen, 5 Morvak |
  | `People1` | 5 Elsa, 6 Morvak alt, 7 Berta |
  | `Actor1` | 2 Brakka, 4 Jorin |
  | `Actor2` | 3 Mira |
  | `Actor3` | 2 Fenn, 7 Selva |
  | `!$Gate1` | 0 |
  | `!Flame` | 0 Fackel, 1 Laterne, 5 Irrlicht |

  Gesichter: dieselben Dateien und Indizes.
- **Icon Sternenbuch:** 189 (offenes Buch). Die bisherigen Schlüsselgegenstände nutzen die Kugeln 160–169.

## 4. Neue Dateien

### 4.1 Werkzeuge/world/story_texte.mjs (Drehbuch)

Die Vorlage wird 1:1 übernommen. Exporte:
- `SPRECHER`: jorin Actor1/4, elsa People1/5, berta People1/7, schatten „???“ Evil/5 Farbe 31, morvak Evil/5 Farbe 31, morvakAlt People1/6, selva Actor3/7, brakka Actor1/2, mira Actor2/3, fenn Actor3/2, ole ohne Gesicht.
- `GEFAEHRTEN = ['selva','brakka','mira','fenn']`.
- `T`: das Drehbuch.
- `pruefeTexte()`.

Schlüssel in `T`, in Spielreihenfolge:
- **Prolog und Aufwachen:**
  - vorspann: Lauftext mit 15 Zeilen.
  - vorspannFrage.
  - traum: 4 Boxen, Morvak noch als „???“: „Sechs kleine Steine.“
  - traum2: „Und du wirst sie mir bringen.“ / „Frag Berta, wer ich bin.“
  - aufwachen: 8 Boxen.
  - aufwachenTipp.
  - dorfmorgen: Jorin + Ziel.
- **Berta:**
  - bertaErst: 9 Boxen, Traum, Turm erwacht, sechs Völker, Auftrag, „Darüber reden wir, wenn du zurück bist.“
  - bertaErstBienenNein, bertaErstBienenJa, bertaGeschenk, phoenixErhalten, bertaHonig, bertaAlleSechs, bertaHinweis.
  - bertaGestaendnis: „Morvak. Ja. Er ist mein jüngerer Bruder.“, „Vor zwanzig Jahren ging er zum Turm.“, „Weil ich Angst hatte, Jorin.“
  - sternenbuchErhalten, bertaGestaendnis2, bertaKlinge, bertaKlingeKurz, bertaDanach.
  - regal („Für M., von B.“), regalDanach.
- **Überfall:** ueberfall1 (Ole: „Jorin! Pass auf! Ein Schatten, mitten im Dorf!“), ueberfallTipp, ueberfall2 (Berta: „Weiche, Schatten!“), ueberfall3 (Morvak: „Lauf zu deinen Siegeln. Ich warte.“), ueberfall4 (Berta heilt).
- **Wendepunkte:**
  - wende1: „Ich bin Morvak. Merk dir den Namen.“
  - wende2: Drohung gegen die Mutter.
  - wende3: „Grüß meine Schwester von mir.“, dazu wende3Ziel.
  - wende4: Handel, „Das war nicht ich. Das war …“
  - wende5: „Hinter dem Tor schläft die Nacht selbst. Ich halte sie fest.“
  - wende6: „Ich warte oben im Turm.“, dazu wende6Ziel.
  - wendeG[1..6]: je 4 Gefährtensätze, der erste anwesende spricht.
  - klinge, klingeSkill.
- **Gefährten:**
  - boss: wurzel, mine, grab und insel mit vorher/nachher; tempel und grotte nur mit Jorins nachher.
  - rekrut: selva, brakka, mira und fenn, jeweils erledigt/offen mit {intro, jorin, ja} sowie nein.
  - nacht: je Gefährte 2 Stufen, die zweite mit Bonus-Box.
- **Tor:** tor (3 Boxen, „Endlich.“), torG, torJorin, torNein, torZu.
- **Finale:**
  - finaleVorher, finaleBuch, finaleKampf.
  - kampf50 (morvak, selva, brakka, mira, fenn, jorin).
  - finaleNachher („Ich wollte die Nacht nur verstehen. Aber sie hat mich zuerst verstanden.“; das passt zum Gedenkstein in content.mjs:208).
  - finaleNachherBuch, finaleAbschied, finaleLicht, finaleTor.
- **Fest und Nachspiel:**
  - fest1, festBuch, festOhneBuch, festG, festSchluss.
  - abspann: Lauftext, erste Zeile `\\C[6]\\V[11]\\C[0]` = Spieltitel. Rechtevermerk „©2015 KADOKAWA CORPORATION./YOJI OJIMA“, Grafik, Musik und Klänge aus RPG Maker MV (Standardpaket und BaseResource), wie in README.md:141.
  - ende, linde, kerze, elsa1–4, elsaRuhe.
- **aelteste:**
  - eiba, varga, leyla, brakwa, torvald: jeweils dank, danach und got.
  - miraVater, ole: nur dank.

Falls die Vorlage verloren ist, die Texte nach diesen Stichpunkten neu schreiben. Die Grenzen erzwingt `pruefeTexte()`.

### 4.2 Werkzeuge/world/story.mjs (Bausteine; Referenz: Vorlage story.mjs)

Importe:
```js
import * as E from './events.mjs';
import { SW, VAR, IT, WP, ACT, TR, CE, MAP } from './ids.mjs';
import { T, SPRECHER, GEFAEHRTEN } from './story_texte.mjs';
import { World, A, emptyMap } from './lib.mjs';
import { chunkPos } from './towns.mjs';
import { loadFlags, makePass } from './reach.mjs';
```
`chunkPos` ist eine hoisted function. Der Zyklus towns → town_plans3 → story → towns ist deshalb harmlos, solange nichts beim Laden aufgerufen wird.

Szenenrahmen und Texte:
```js
const OHNE_KLANG = "if (!window.WeltKlang) { if ($dataMap.autoplayBgm || $dataMap.autoplayBgs) $gameMap.autoplay(); if (!$dataMap.autoplayBgm) AudioManager.fadeOutBgm(2); }";
export const szeneStart = ({ musik, vol = 80 } = {}) => [E.setSwitch(SW.klangPause, true), ...(musik ? [E.bgm(musik, vol)] : [])];
export const szeneEnde = () => [E.setSwitch(SW.klangPause, false), E.script(OHNE_KLANG)];
export function szene(boxen, { richtung = 'nördlich' } = {}) {
  const out = [];
  for (const [wer, ...z0] of boxen) {
    const z = z0.map(l => l.replace(/\{RICHTUNG\}/g, richtung));
    if (wer === 'erz') { out.push(...E.text(z, null, 2, 1)); continue; }   // abgedunkelt
    if (wer === 'info') { out.push(...E.text(z)); continue; }
    const s = SPRECHER[wer]; if (!s) throw new Error('Sprecher unbekannt: ' + wer);
    out.push(...E.text([`\\C[${s.farbe || 6}]${s.name}:\\C[0]`, ...z], s.face || null));
  }
  return out;
}
export function ersterGefaehrte(boxen) { if (!boxen.length) return []; const [b, ...rest] = boxen;
  return E.ifActorInParty(ACT[b[0]], szene([b]), rest.length ? ersterGefaehrte(rest) : undefined); }
export const alleGefaehrten = tab => GEFAEHRTEN.flatMap(g => tab[g] ? E.ifActorInParty(ACT[g], szene(tab[g])) : []);
export const ZAEHLEN = '$gameVariables.setValue(1, [21,22,23,24,25,26].filter(function(i){ return $gameParty.hasItem($dataItems[i]); }).length);';
export function himmelsrichtung(dx, dy) { const a = (Math.atan2(-dy, dx) * 180 / Math.PI + 360) % 360;
  return ['östlich','nordöstlich','nördlich','nordwestlich','westlich','südwestlich','südlich','südöstlich'][Math.round(a / 45) % 8]; }
export function loeseNamen(map, label = '') {   // '@Name' in 205/212/213 -> Event-ID derselben Karte
  const ids = new Map(); for (const e of map.events) if (e) ids.set(e.name, ids.has(e.name) ? -1 : e.id);
  for (const e of map.events) if (e) for (const pg of e.pages) for (const c of pg.list) {
    if (![205, 212, 213].includes(c.code) || typeof c.parameters[0] !== 'string') continue;
    const id = ids.get(c.parameters[0].slice(1));
    if (!id || id < 0) throw new Error(`${label}: Namensverweis ${c.parameters[0]} ${id < 0 ? 'mehrdeutig' : 'fehlt'}`);
    c.parameters[0] = id; }
  return map; }
```

Erscheinen und Verschwinden (wirken auf Ereignis 0, das aufrufende):
```js
const ERSCHEINEN = [E.script('$gameTemp._szeneTon = $gameScreen.tone().slice();'),
  E.route(0, [E.R.bild('Evil', 5), E.R.deckkraft(0), E.R.durchAn, E.R.zumSpieler]), E.se('Darkness3', 80), E.tint(-40, -60, -10, 60, 30),
  E.route(0, [E.R.deckkraft(60), E.R.warte(4), E.R.deckkraft(120), E.R.warte(4), E.R.deckkraft(170)])];
const VERSCHWINDEN = [E.route(0, [E.R.deckkraft(110), E.R.warte(4), E.R.deckkraft(50), E.R.warte(4), E.R.deckkraft(0), E.R.bild('', 0), E.R.durchAus, E.R.deckkraft(255)]),
  E.script('$gameScreen.startTint($gameTemp._szeneTon || [0,0,0,0], 30);'), E.wait(30)];
```

Weitere Exporte. Die Befehlsfolgen stehen in Abschnitt 5, die Referenz ist die Vorlage.
- `prologKarte()` gibt die Map310 zurück, `prologListe(ziel)`.
- `aufwachenEvent(pos, { richtung, bett, elsaPfad })`, `elsaPfad(map, von, bett)`.
- `dorfmorgenSeiten(richtung)`.
- `ueberfallEvents(tuer, schatten)` gibt 2 Ereignisse zurück.
- `bertaSeiten()`, `regalEvent(x, y)`, `elsaSeiten()`.
- `festEvents(pos)`.
- `rekrutListe(key, join)`.
- `bossVorher(key)`, `bossNachher(key)`.
- `dankSeite(name, img, key, sw, cmds)`.
- `gateListe(mapId, x, y)`, `finaleListe(ziel)`, `kampfSeite()`.
- `wendepunktCE()`, `turmtorCE()`, `nachtCE()`, `klingeCE()` liefern flache Listen über `E.flat`.

Modul-Haken für gen_world:
- `apply(ctx, maps)`: legt `maps[MAP.prolog] = { map: prologKarte(), name: 'Traum vom Turm' }` an und setzt `ctx.prolog = { mapId: 310, x: 8, y: 25 }`.
- `afterShape(ctx, maps)`, läuft nach allen apply und vor dem Schreiben:
  1. `const st = chunkPos(ctx.start.mx, ctx.start.my)`.
  2. Map310-Notiz: `'<Prolog><Weltstart:' + st.mapId + ',' + st.x + ',' + st.y + '>'` (heute 18,47,145).
  3. Prolog Seite 2: Transfer-Ziel = st.
  4. Prolog Seite 1: Transfer-Ziel `(ctx.story.homeMap, bett.x, bett.y + 1, Richtung 8, Blende 2)`.
  5. Das Aufwachen-Ereignis mit dem Elsa-Pfad in Map(ctx.story.homeMap) einfügen. Erst hier, weil alle Raum-Ereignisse dann stehen.

### 4.3 Projekt/js/plugins/WeltSzene.js (geprüft; die Vorlage 1:1 übernehmen)

```js
/*:
 * @plugindesc Zwischensequenzen: Figuren halten still, Kinobalken, alte Spielstaende nach einer Umbenennung.
 * @author Open-World-RPG
 * @param Szenenschalter
 * @desc Ist dieser Schalter AN, laeuft eine Zwischensequenz. Derselbe Schalter laesst WeltKlang ruhen (Pausenschalter).
 * @default 30
 * @param Balken
 * @desc Hoehe der Kinobalken oben und unten in Pixeln (0 = keine Balken).
 * @default 40
 * @param AlteTitel
 * @desc Fruehere Spieltitel (Komma-Liste). Browser-Spielstaende mit diesen Titeln bleiben ladbar.
 * @default Open-World-RPG
 * @help Solange der Szenenschalter AN ist, bewegen sich Ereignisse nicht von selbst (Routen aus Befehl 205 laufen weiter).
 * Kinobalken blenden in 20 Bildern ein und aus (nur Karte). Browser/Handy: isThisGameFile akzeptiert auch alte Titel. Keine Plugin-Befehle.
 */
var WeltSzene = WeltSzene || {};
(function(WS) {
    'use strict';
    var P = PluginManager.parameters('WeltSzene');
    var SW = Number(P['Szenenschalter'] || 30), H = Number(P['Balken'] || 0);
    var ALT = String(P['AlteTitel'] || '').split(',').map(function(s) { return s.trim(); }).filter(Boolean);
    WS.aktiv = function() { return SW > 0 && !!$gameSwitches && $gameSwitches.value(SW); };
    var _updateSelfMovement = Game_Event.prototype.updateSelfMovement;
    Game_Event.prototype.updateSelfMovement = function() { if (WS.aktiv()) return; _updateSelfMovement.call(this); };
    var _createUpperLayer = Spriteset_Map.prototype.createUpperLayer;
    Spriteset_Map.prototype.createUpperLayer = function() {
        _createUpperLayer.call(this);
        if (H <= 0) return;
        this._wsBalken = [];
        for (var i = 0; i < 2; i++) { var s = new Sprite(new Bitmap(Graphics.width, H)); s.bitmap.fillAll('black'); this.addChild(s); this._wsBalken.push(s); }
        this._wsAnteil = WS.aktiv() ? 1 : 0; this.updateWsBalken();
    };
    var _update = Spriteset_Map.prototype.update;
    Spriteset_Map.prototype.update = function() { _update.call(this); if (this._wsBalken) this.updateWsBalken(); };
    Spriteset_Map.prototype.updateWsBalken = function() {
        var ziel = WS.aktiv() ? 1 : 0, d = ziel - this._wsAnteil;
        this._wsAnteil += Math.max(-0.05, Math.min(0.05, d));
        var h = Math.round(H * this._wsAnteil);
        this._wsBalken[0].y = h - H; this._wsBalken[1].y = Graphics.height - h;
        this._wsBalken[0].visible = this._wsBalken[1].visible = h > 0;
    };
    var _isThisGameFile = DataManager.isThisGameFile;
    DataManager.isThisGameFile = function(savefileId) {
        if (_isThisGameFile.call(this, savefileId)) return true;
        if (StorageManager.isLocalMode() || !ALT.length) return false;
        var info = this.loadGlobalInfo(), s = info && info[savefileId];
        return !!(s && s.globalId === this._globalId && ALT.indexOf(s.title) >= 0);
    };
})(WeltSzene);
```

Eintrag in plugins.js (schreibt gen_world.mjs, Abschnitt 6.9):
```js
{"name":"WeltSzene","status":true,"description":"Zwischensequenzen: Figuren halten still, Kinobalken, alte Spielstaende","parameters":{"Szenenschalter":"30","Balken":"40","AlteTitel":"Open-World-RPG"}}
```
- Der Eintrag steht direkt nach WeltKlang.
- Szenenschalter ist `SW.klangPause`.
- `AlteTitel` = `FRUEHERE_NAMEN` ohne den aktuellen SPIENAME, mit Komma getrennt.

## 5. Szenen im Detail

### 5.1 Map310 „Traum vom Turm“ (`prologKarte`)

- Größe 17×30, `tilesetId` 4, `displayName ''`.
- `parallaxName 'StarlitSky'`, `parallaxLoopX true`, `parallaxSx -2`, `parallaxShow true`.
- `autoplayBgm false`, `autoplayBgs true` mit Wind 40, `disableDashing true`, `encounterList []`.
- **Kacheln** (Ebene 0, über `World(17,30).set(x,y,0,…)` und `shapeAll()`):

  | Kachel | Felder | Bedeutung |
  |---|---|---|
  | A(103) | Zeilen 18 und 27 (x 3..13), Spalten 3 und 13 (y 18..27) | Wand oben |
  | A(111) | Zeilen 28–29 (x 3..13) | Wandfront |
  | A(41) | x 4..12, y 19..26 | Boden |

  Alles andere ist 0, dort sieht man den Sternenhimmel.
- **Ereignisse:**
  1. „Prolog“ (8,26)
     - S1: Autostart, Priorität 0, `prologListe`.
     - S2: Autostart, Bedingung SW 16. Inhalt: Skript `$gameScreen.clear();`, SW 30 AUS, Transfer Weltstart (Blende 0).
     - S2 ist der Überspring-Weg für Tests, die SW 16 vor dem Start setzen.
  2. „Traum: Morvak“ (8,20): Evil/5, Richtung 2, Priorität 1, Tempo 2.
  3. „Traum: Tor“ (8,18): !$Gate1/0, Richtung 8, Muster 1, dirFix, Priorität 1.
  4. „Traum: Fackel“ (5,18) und (11,18): !Flame/0, Richtung 4, stepAnime, dirFix.
  5. „Traum: Irrlicht West“ (4,23) und „Traum: Irrlicht Ost“ (12,23): !Flame/5, stepAnime, dirFix.
- **Start** in System.json: Karte 310, Feld (8,25).

### 5.2 prologListe(ziel)

1. Skript `$gameScreen.startFadeOut(1);`, warten 2, Skript `$gameMap.setDisplayPos(0, 0);`.
2. Routen ohne Warten:
   - '@Traum: Morvak' Deckkraft 0.
   - beide Irrlichter Deckkraft 150.
   - Spieler Blick hoch.
3. `szeneStart()`.
4. Wenn `DataManager.isAnySavefileExists()`: Text vorspannFrage, dann Wahl ['Ja, ansehen', 'Nein, gleich aufwachen'] mit Abbrechen = 2. Zweig 2: Sprung zur Marke 'Aufwachen'.
5. BGM Theme2 80. Lauftext `zentriert(T.vorspann[0].slice(1))` mit Tempo 3, Vorspulen erlaubt.
6. BGM ausblenden in 2 s, warten 60.
7. BGM 03_Creeping_Darkness 70, einblenden, warten 30.
8. Karte 17 nach unten rollen, Tempo 4 (204 [2,17,4]). Auf das Ende warten mit 204 [2,0,4], dann warten 30.
9. Spieler: Blick links, warten 20, Blick rechts, warten 20, Blick hoch.
10. traum[0].
11. SE Darkness3 80. Morvak Deckkraft 60 → 120 → 190 → 255, je 5 Bilder warten.
12. traum[1..3].
13. Morvak zwei Schritte nach unten.
14. traum2[0..1], Sprechblase 1 am Spieler, traum2[2].
15. SE Darkness5 90, Animation 101 am Spieler. Blitz (140,60,255,200) 40 Bilder ohne Warten, Beben 6/6/40 ohne Warten.
16. Ausblenden, BGM und BGS je 2 s ausblenden, warten 60.
17. Marke 'Aufwachen', SW 23 AN.
18. Transfer `(ziel.mapId, ziel.x, ziel.y, 8, Blende 2)`. Das Ziel ist das Feld vor dem Bett, heute (35,1,4). Das Bettfeld (1,3) ist mit Flags 1551 nicht begehbar, darum verbietet check.mjs es als Ziel.

### 5.3 Aufwachen (Map035, Ereignis „Aufwachen“)

Seiten:
- S1: leer.
- S2: Autostart, Bedingung SW 23.
- S3: leer, Bedingung SW 16.

Position: ein freies Feld, z. B. (W−3,H−2). Das Ereignis ist unsichtbar.

Ablauf S2:
1. Skript `$gameScreen.startFadeOut(1); $gamePlayer.locate(bett.x, bett.y); $gamePlayer.setDirection(2);`.
2. `szeneStart({musik:'03_Childhood_Memories', vol:100})`.
3. Tönung (-40,-40,0,40) über 1 Bild, warten 30, einblenden.
4. Sprechblase 10 am Spieler, warten 20.
5. Route '@Mutter Elsa': Pfad zu (bett.x, bett.y+1), Blick hoch.
6. aufwachen[0].
7. SE Jump1 70, Sprechblase 1.
8. aufwachen[1..] mit `{richtung}`.
9. Elsa tritt beiseite auf ein freies Nachbarfeld A von (bett.x, bett.y+1), heute (2,4), und blickt zurück.
10. Spieler-Route: Sprung (0,1), Blick zu Elsa.
11. Tönung zurück auf 0 in 60 Bildern.
12. Elsa geht den Pfad rückwärts zu ihrem Platz, ohne Warten, Blick runter.
13. aufwachenTipp.
14. `szeneEnde()`, SW 16 AN.

`elsaPfad`:
- Sucht per BFS mit Vorgängern auf `makePass(…, loadFlags(map.tilesetId), …)`.
- Gesperrt sind: Ereignisfelder mit Priorität 1, das Bettfeld und das Spielerfeld.
- Ergebnis: Codes 1–4 + Blick.
- Findet die BFS keinen Weg (z. B. nach dem Umbau der Räume in Punkt 4): Elsa wird mit Befehl 203 im Dunkeln neben das Bett gesetzt. Der Bau protokolliert das, bricht aber nicht ab.

Bett und Elsa-Platz kommen aus `home.room.spots.bett` und `.npc` (Abschnitt 6.3).

### 5.4 Dorfmorgen (bestehendes Welt-Ereignis „Einleitung“, heute (50,146))

Neue Seiten:
- S1: leer.
- S2: Autostart, Bedingung SW 23. Inhalt: warten 10, dorfmorgen mit Richtung, SW 24 AN.
- S3: leer, Bedingung SW 24.

SW 16 setzt jetzt das Aufwachen, nicht mehr die Einleitung.

### 5.5 Schattenüberfall (2 Welt-Ereignisse in Lindenfeld)

**„Schattenfetzen“** an (elder.outX, elder.outY+3), heute Map018 (44,154). Seiten:
- S1: leer.
- S2: Bild Evil/4, Richtung 8, Autostart, Bedingungen SW 1 und SW 23.
- S3: leer, Bedingung SW 19.
- S4: leer, Bedingung SW 10 (Sicherheitsnetz).

**„Szene: Berta“** auf dem Türfeld (elder.outX, elder.outY−1), heute (44,150). Das ist dasselbe Feld wie die Tür, darum sind alle Seiten through. Seiten:
- S1: leer.
- S2: Priorität 1, Bedingungen SW 1 und SW 23.
- S3: leer, Bedingung SW 19.

Ablauf S2 des Schattenfetzens:
1. `szeneStart()`, BGM in 1 s ausblenden, BGS Darkness 60.
2. Spieler Blick runter, Sprechblase 1, ueberfall1.
3. Schatten: durch AN, Tempo 2, ein Schritt hoch, durch AUS.
4. ueberfallTipp.
5. Kampf Troop 68: keine Flucht, Verlieren erlaubt (301 [0,68,false,true]).
6. Schatten flackert (Deckkraft 120/255/120). ueberfall2[0].
7. SE Door1. Route '@Szene: Berta': Bild People1/7, Blick runter.
8. Spieler Blick hoch, ueberfall2[1].
9. SE Saint3, Animation 117 am Schatten.
10. Spieler Blick runter, ueberfall3.
11. SE Darkness5, Schatten Deckkraft 80, dann 0. BGS in 2 s ausblenden.
12. Spieler Blick hoch, ueberfall4[0..3].
13. Animation 41 am Spieler, „Alle heilen“, ueberfall4[4].
14. SE Door1, Berta-Bild leer.
15. `szeneEnde()`, SW 19 AN.

### 5.6 Berta (Map032, Ereignis „Älteste Berta“, Bild People1/7)

Seiten in dieser Reihenfolge; in MV gewinnt die letzte erfüllte Seite:
1. **Ohne Bedingung:**
   - bertaErst.
   - Wenn SW 2: bertaErstBienenJa + Phönixfeder + SW 20, sonst bertaErstBienenNein.
   - 3 Heiltränke, 100 Gold, Weltkarte, SE Item3, bertaGeschenk, bei SW 2 phoenixErhalten.
   - SW 1 AN, Selbstschalter A.
2. **Selbstschalter A, Hinweis:**
   - ZAEHLEN. Bei 6 Siegeln bertaAlleSechs, sonst bertaHinweis.
   - Danach Honig: wenn SW 2 und nicht SW 20, dann bertaHonig + Phönixfeder + phoenixErhalten + SW 20.
3. **A und Variable 6 ≥ 3:** Ohne SW 21 kommt das Geständnis, sonst der Hinweis. Das Geständnis:
   - `szeneStart({musik:'03_Childhood_Memories', vol:75})`, bertaGestaendnis.
   - Sternenbuch +1, SE Item3, sternenbuchErhalten.
   - bertaGestaendnis2, SW 21, `szeneEnde()`.
4. **A und SW 25:** Ohne SW 21 erst das Geständnis. Danach bei Selbstschalter B AUS bertaKlinge + B AN, sonst bertaKlingeKurz.
5. **SW 10:** bertaDanach.

„Bücherregal“ an `elder.room.spots.regal`, heute (3,3), Priorität 1, Auslöser Taste:
- S1: regal.
- S2 (Bedingung SW 21): regalDanach.

### 5.7 Elsa (Map035, „Mutter Elsa“, People1/5, Platz `spots.npc`)

Seiten:
1. elsa1.
2. Variable 6 ≥ 2: elsa2.
3. SW 25: elsa3.
4. SW 10: elsa4.

Jede Seite endet mit der Wahl ['Ausruhen','Weiter'] (Abbrechen = 2). Ausruhen: ausblenden, alle heilen, CE 5, warten 30, einblenden, elsaRuhe.

### 5.8 Gasthaus (events.mjs inn)

Nach `recoverAll()` kommt `callCommon(CE.nacht)`, dann wie bisher einblenden. Die Gespräche laufen auf schwarzem Bild; Textfenster bleiben sichtbar.

### 5.9 CE 2 „Wendepunkt“ (wird aus den Bosslisten aufgerufen; Ereignis 0 = Boss-Ereignis)

1. ZAEHLEN. Ist Variable 1 ≤ Variable 6: Befehl 115 (Ende).
2. `szeneStart({musik:'03_Creeping_Darkness', vol:70})`.
3. **Nur alte Spielstände:** Wenn `$gameVariables.value(6) < 3 && $gameVariables.value(1) > 3`, wird Wendepunkt 3 nachgeholt: ERSCHEINEN, wende3, ersterGefaehrte(wendeG[3]), VERSCHWINDEN, wende3Ziel.
4. Für k = 1..6, wenn Variable 1 == k:
   - bei k=6 zuerst `callCommon(CE.klinge)`;
   - ERSCHEINEN, wende k, ersterGefaehrte(wendeG[k]), VERSCHWINDEN;
   - bei k=3 wende3Ziel, bei k=6 wende6Ziel.
5. Variable 6 = Variable 1 (122 mit Variable als Operand), `szeneEnde()`.

### 5.10 Weitere Common Events

**CE 6 „Morgenklinge“:**
1. SE Saint3 90, Animation 117 am Spieler, Blitz (255,255,220,200) 40 Bilder mit Warten, klinge[0].
2. Waffe 17 +1. Befehl 319 [1, 1, 17]: Jorin trägt sie, die alte Waffe kommt ins Inventar.
3. SE Item3, klinge[1].
4. Wenn `!$gameActors.actor(1).isLearnedSkill(14)`: Befehl 318 [0,1,0,14] + klingeSkill.
5. SW 25 AN.

**CE 4 „Turmtor“:**
1. `szeneStart(Creeping_Darkness 70)`.
2. Wenn Waffe 17 fehlt (`!$gameParty.hasItem($dataWeapons[17], true)`): CE 6.
3. tor[0], SE Saint5, Animation 120 am Tor (0), tor[1].
4. SE Open3, Blitz (255,255,255,170) 20 Bilder, Beben 4/6/40 mit Warten.
5. tor[2], alleGefaehrten(torG), torJorin.
6. `szeneEnde()`, SW 9 AN.

**CE 5 „Nachtgespräch“:**
- Für jeden Gefährten in der festen Reihenfolge Selva, Brakka, Mira, Fenn, wenn er in der Gruppe ist:
  - Nacht-Variable 0: Stufe 1, Variable auf 1, dann 115.
  - Nacht-Variable 1 und Story-Schalter AN: Stufe 2, Bonus mit Befehl 317 [0, Figur, Wert, 0, 0, n], Variable auf 2, dann 115.
- Story-Schalter und Boni:

  | Gefährte | Story-Schalter | Bonus |
  |---|---|---|
  | Selva | Wurzel 3 | Magie (Wert 4) +5 |
  | Brakka | Mine 4 | Angriff (2) +5 |
  | Mira | Insel 8 | max. MP (1) +20 |
  | Fenn | Grab 5 | Beweglichkeit (6) +5 |

- Pro Ausruhen gibt es höchstens ein Gespräch.

### 5.11 Turmtor (content.mjs, `D.final`): `gateListe(id, cave.entry.x, cave.entry.y)`

- Mit SW 9: SE Open3, Transfer hinein.
- Sonst ZAEHLEN:
  - Bei 6 Siegeln CE 4 und dann die Wahl ['Hinein!','Erst mache ich mich bereit.'] (Abbrechen = 2). Zweig 1: SE Open3, Transfer. Zweig 2: torNein.
  - Sonst torZu (zeigt `\\V[1]`).

### 5.12 Finale (Boss-Ereignis Map307, Bild Evil/5): `finaleListe(ctx.festPlatz)`

1. `szeneStart(Creeping_Darkness 75)`.
2. finaleVorher. Mit Sternenbuch zusätzlich finaleBuch. finaleKampf.
3. 132 → 03_The_Final_Battle 90. Kampf Troop 67: keine Flucht, Verlieren nicht erlaubt (Game Over). Danach 132 → Battle1 80.
4. Animation 117 am Boss, Blitz weiß 30 Bilder mit Warten. Route: Bild People1/6, Blick zum Spieler.
5. BGM 03_Childhood_Memories 75.
6. finaleNachher. Mit Buch zusätzlich finaleNachherBuch. finaleAbschied.
7. SE Saint5, Deckkraft 170 → 85 → 0, finaleLicht.
8. Gegenstände 21–26 je −1, SE Saint3, Blitz weiß 60 Bilder.
9. finaleTor[0], ausblenden, finaleTor[1].
10. SW 10 AN, SW 17 AN, BGM in 3 s ausblenden, warten 60.
11. Transfer `(festPlatz.mapId, festPlatz.x, festPlatz.y, 8, Blende 2)`. Kein `szeneEnde`: Die Pause trägt über den Ortswechsel, so gibt es keinen Musik-Blitzer.

Die alte Ersetzung „Ende: zurück nach Lindenfeld“ (content.mjs:132–137) entfällt bzw. greift nur ohne `ctx.festPlatz`.

**Troop 67, Seite 2** (`kampfSeite()`):
- Bedingung: Gegner 0 hat höchstens 50 % HP, span 0 (einmal pro Kampf).
- Inhalt: kampf50.morvak, dann alleGefaehrten(kampf50.selva/brakka/mira/fenn).
- Wenn `$gameActors.actor(1).hasWeapon($dataWeapons[17])`: kampf50.jorin.

### 5.13 Fest (Welt Lindenfeld)

Positionen relativ zur Ortsmitte: (0,0) ist die Krone der Linde (`P.tree(0,0,true)`). Heute ist das Map018 (37,154).

| Figur | relativ | heute Map018 |
|---|---|---|
| Fest (Autostart) | (1,5) | 38,159 |
| Jorin (Ankunft) | (0,4) | 37,158 |
| Berta | (0,2) | 37,156 |
| Elsa | (1,2) | 38,156 |
| Selva | (−2,4) | 35,158 |
| Mira | (−2,3) | 35,157 |
| Brakka | (3,4) | 40,158 |
| Fenn | (3,3) | 40,157 |
| Laternen | (−4,2) (5,2) (−4,5) (5,5) | |
| Linde | (0,1) | Stammfeld |
| Kerze | (−1,1) | |

Prüfung beim Bau: Jedes Feld außer der Linde muss `landOk`, ohne Objekt (g(x,y,2)==0) und ohne Ereignis sein, sonst bricht der Bau ab. Dafür nicht `P.spot` verwenden; es soll lieber auffallen. town_plans3 setzt `ctx.festPlatz = chunkPos(P.ox+0, P.oy+4)`.

Ereignisse:
- **„Fest“:** S1 leer, S2 Autostart Bedingung SW 17, S3 leer Bedingung SW 18. Ablauf S2:
  1. Gefolge aus (216 [1]), `szeneStart({musik:"03_A_Hero's_Return", vol:80})`.
  2. Tönung (68,−34,−34,0) über 1 Bild, Spieler Blick hoch, warten 30, einblenden.
  3. Sprechblase 4 an '@Fest: Elsa', fest1.
  4. Mit Sternenbuch: festBuch, Buch −1, SW 26. Sonst festOhneBuch.
  5. Gefährten, jeweils nur wenn in der Gruppe:
     - Selva: festG.selva.
     - Brakka: Sprechblase 1, dann festG.brakka.
     - Mira: festG.mira, Sprechblase 3, ME Musical1 80, warten 150.
     - Fenn: festG.fenn, Sprechblase 6.
  6. festSchluss, SE Applause1, warten 60, Tönung (−136,−136,−102,68) über 60 Bilder.
  7. Skript: Variable 11 = zentrierter `$dataSystem.gameTitle`:
     `var t=$dataSystem.gameTitle; $gameVariables.setValue(11, Array(Math.max(0,Math.floor((55-t.length)/2))+1).join(' ')+t);`
  8. Lauftext abspann (Tempo 3), dann ende.
  9. Ausblenden, Tönung 0, SW 18, Gefolge an, `szeneEnde()`, warten 30, einblenden.
- **Figuren** „Fest: Berta“, „Fest: Elsa“ und je Gefährte:
  - S1 leer.
  - S2 mit Bild und Priorität 1. Bedingung SW 17, bei Gefährten zusätzlich „Figur in der Gruppe“ (actorValid).
  - S3 leer, Bedingung SW 18.
  - Bilder: Berta People1/7, Elsa People1/5, Selva Actor3/7, Mira Actor2/3, Brakka Actor1/2, Fenn Actor3/2.
- **Laternen:** S2 !Flame/1, stepAnime, dirFix.
- **„Linde“:** S1, Priorität 1, Taste, Text linde.
- **„Kerze“:** S1 leer. S2 (Bedingung SW 26): !Flame/1, Text kerze.

### 5.14 Gefährten und Älteste

- **Anwerben:** `recruit(…)` in town_plans2 bekommt den optionalen Parameter `story = { key, bossSw }`. Ist er gesetzt, enthält Seite 1:
  - Wenn Boss-Schalter AN: Variante „erledigt“, sonst „offen“.
  - Jede Variante: intro, jorin, dann die Wahl ['Komm mit uns!','Später vielleicht.'] (Abbrechen = 2).
  - Ja-Zweig: ja-Text + die bisherigen Beitritt-Befehle (addActor, Stufe angleichen, Schalter, Fanfare1, „… schließt sich an“).
  - Nein-Zweig: nein.
  - Zuordnung: Selva = Wurzel (SW 3), Brakka = Mine (SW 4), Mira = Insel (SW 8), Fenn = Grab (SW 5).
- **Bosse** (content.mjs, alle außer Turm):
  - Vor 132/301: `bossVorher(key)`. Bei wurzel, mine, grab und insel spricht der zugehörige Gefährte, wenn er in der Gruppe ist.
  - Nach den Belohnungs- und after-Texten: `bossNachher(key)`. Gefährte wie oben; bei tempel und grotte spricht Jorin immer.
  - Danach bei den 6 Siegel-Dungeons (wurzel, mine, grab, tempel, grotte, insel; nicht bienen): `callCommon(CE.wendepunkt)`.
  - Die Boss-BGM bleibt Battle2.
- **Älteste:** Das homeNpcs-Tupel bekommt als 6. Element `dank = { sw, cmds }` (town_plans3:46–52). Dazu kommt eine weitere Seite mit Bedingung sw:
  - Selbstschalter B AUS: `\\C[6]Name:\\C[0]` + dank, SE Item3, cmds, got-Text, B AN.
  - Sonst: danach.
  - Zuordnung:

    | Älteste | Schalter | Geschenk |
    |---|---|---|
    | Eiba | SW 3 | Manatrank ×2 |
    | Varga | SW 4 | Großer Heiltrank ×2 |
    | Leyla | SW 5 | Phönixfeder |
    | Brakwa | SW 6 | Gegengift ×3 |
    | Torvald | SW 7 | Elixier |

  - Miras Vater: zusätzliche Seite mit den Bedingungen SW 8 und SW 13, nur Text miraVater.dank.
  - Ole: zusätzliche Seite mit Bedingung SW 10, Text ole.dank. Dafür eine Kopie von Seite 0 mit neuer Bedingung und neuer Liste.

## 6. Einbau je Datei (Zeilen = heutiger Stand)

1. **ids.mjs:** Nummern aus Abschnitt 3, `SPIELNAME`, `FRUEHERE_NAMEN`.
2. **events.mjs:**
   1. `indentList` (:18) als `flat` exportieren.
   2. `text(lines, face = null, pos = 2, bg = 0)` (:31): `bg` geht nach Parameter [2].
   3. Neue Bausteine wie in der Vorlage story.mjs:26–55:
      - `R` mit den Routen-Codes 1–4, 14, 15, 16–19, 25, 29, 37, 38, 41, 42 und 44.
      - `route(ziel, schritte, {wait=true, repeat=false, skippable=true})` ohne indent:
        ```js
        const list = schritte.map(s => ({ code: s.code, parameters: s.params || [] }));
        return [{ code: 205, params: [ziel, { list: [...list, { code: 0, parameters: [] }], repeat, skippable, wait }] }, ...list.map(s => ({ code: 505, params: [s] }))];
        ```
      - Weitere Befehle:

        | Baustein | Code |
        |---|---|
        | scrollMap | 204 |
        | flash | 224 |
        | shake | 225 |
        | fadeoutBgm | 242 |
        | bgs | 245 |
        | fadeoutBgs | 246 |
        | followers | 216 |
        | callCommon | 117 |
        | label, jump | 118, 119 |
        | exitEvent | 115 |
        | learnSkill | 318 |
        | equip | 319 |
        | param | 317 |
        | setVarVar | 122 mit Variable als Operand |
        | scrollText | 105/405 |
        | zentriert | – |

   4. `inn()` (:87): `recoverAll(), callCommon(CE.nacht), fadein()`. `import { CE } from './ids.mjs'`.
3. **interiors.mjs:**
   - Zuhause (:57): Gibt `north2(1, Bi(84), Bi(92))` true zurück, dann `res.spots.bett = {x:1, y:3}`.
   - Ältestenhaus (:88): Gibt `north2(3, Bi(69), Bi(77))` true zurück, dann `res.spots.regal = {x:3, y:3}`.
   - So bleiben Bett und Regal robust, wenn Punkt 4 die Räume umbaut.
4. **town_plans3.mjs (Lindenfeld):**
   - :85–98: Berta-Seiten durch `S.bertaSeiten()` ersetzen; Regal-Ereignis.
   - Überfall: `S.ueberfallEvents([P.ox+elder.outX, P.oy+elder.outY−1], [P.ox+elder.outX, P.oy+elder.outY+3])` mit `P.worldEvent`.
   - :101: Elsa mit `P.roomEvent(home, E.ev(spots.npc.x, spots.npc.y, 'Mutter Elsa', S.elsaSeiten()))`.
   - :102–105: Einleitung bekommt `S.dorfmorgenSeiten(richtung)`. Die Richtung ist `S.himmelsrichtung(elder.outX−home.outX, elder.outY−home.outY)`.
   - Kontext setzen:
     - `ctx.story = { homeMap: home.mapId, bett: home.room.spots.bett, elsa: home.room.spots.npc, richtung }`;
     - `ctx.festPlatz`;
     - die Fest-Ereignisse.
   - :109: Ole bekommt die Dank-Seite.
   - homeNpcs (:46–52) mit dank; die Tupel bei :156 (Miras Vater), :198, :226, :252, :278 und :303 ergänzen.
   - Anwerben mit story: Mira :162, Selva :203, Fenn :229, Brakka :281.
5. **town_plans2.mjs** :62–70: `recruit(…, story)` wie in 5.14. Ohne `story` bleibt alles wie bisher.
6. **content.mjs:**
   - :84–88: `entryList = D.final ? S.gateListe(id, cave.entry.x, cave.entry.y) : …`.
   - :117–124: bossList (5.12 bzw. 5.14).
   - :132–137: nur als Rückfall behalten.
7. **db.mjs:**
   - :18 `sys.gameTitle = SPIELNAME; sys.title1Name = 'Tower1';`. titleBgm bleibt Theme1.
   - Schalter- und Variablennamen (Abschnitt 3).
   - :134 ff. `addI(IT.sternenbuch, 'Sternenbuch', { key: true, icon: 189, desc: 'Morvaks altes Buch über die Sterne.\nVorne steht: „Für M., von B.“' })`.
   - :207: Schleife bis 48. EN[48] „Schattenfetzen“:
     - battler Ghost, Farbton 250;
     - Werte [38,26,13,9,12,9,15,12], EXP 12, Gold 4;
     - nur Angriff;
     - Trait {code 11, dataId 8 (Licht), value 2}.
   - Troop 68 „Schattenüberfall“: 2× Gegner 48 bei (300,436) und (516,436).
   - Troop 67: Seite 2 aus `S.kampfSeite()`.
   - CE 2/4/5/6 über `ce(id, name, S.xxxCE())`.
   - :260 CE 30: `'Fenn hat \\V[3] Gold stibitzt!'`. Heute steht dort `\V`, das wird zu „V[3]“.
8. **story.mjs, story_texte.mjs:** neu (Abschnitt 4).
9. **gen_world.mjs:**
   - :24 Modulliste `['towns.mjs','content.mjs','story.mjs']`.
   - :56–63: Vor jedem `writeMap` die Funktion `S.loeseNamen(map, label)` aufrufen, für Teilkarten und Zusatzkarten.
   - Bauprüfung „Story-Ereignis zu nah am Rand“: Namen „Szene:*“, „Schattenfetzen“, „Fest*“, „Linde“, „Kerze“, „Einleitung“ brauchen mindestens 13 Felder Abstand zum Kern.
   - :73–77: nach der Weltstart-Berechnung `if (ctx.prolog) { sys.startMapId = 310; sys.startX = 8; sys.startY = 25; }`. Ausgabe von Prolog und Weltstart.
   - :84–90: WeltSzene-Eintrag idempotent nach WeltKlang einfügen. Parameter jedes Mal neu schreiben, also auch AlteTitel.
10. **Projekt/js/plugins/WeltSzene.js:** neu (4.3).

## 7. Musik und Klang (passt zu WeltKlang)

| Szene | BGM / Klang |
|---|---|
| Vorspann | Theme2 80 (RTP) |
| Traum, Wendepunkte, Turmtor, Finale vor dem Kampf | 03_Creeping_Darkness 70–75 (schon im Projekt, saubere Schleife; 03_Altar_of_Darkness klickt an der Schleifennaht, darum nicht) |
| Aufwachen | 03_Childhood_Memories 100 (BaseResource, leise gemastert, −17 LUFS) |
| Geständnis, Erlösung | 03_Childhood_Memories 75 |
| Endkampf | 03_The_Final_Battle 90 (BaseResource) über 132, danach zurück auf Battle1 |
| Fest und Abspann | 03_A_Hero's_Return 80 (BaseResource, 171 s) |
| Überfall | kein BGM, BGS Darkness 60 |
| Map310 | BGS Wind 40 |

- **SE:** Darkness3, Darkness5, Jump1, Door1, Saint3, Saint5, Open3, Item3, Applause1. **ME:** Musical1, Inn, Fanfare1. Alles RTP und im Projekt.
- **Neue Dateien:** `node Werkzeuge/build/klang_dateien.cjs --kopieren` kopiert sie nach `db.mjs` und `gen_world.mjs` byte-gleich aus `dlc/BaseResource/audio/bgm`, jeweils .ogg und .m4a:
  - 03_Childhood_Memories (2,1 + 1,4 MB)
  - 03_The_Final_Battle (2,8 + 1,7 MB)
  - 03_A_Hero's_Return (10,1 + 6,0 MB)

  Die kompakte HTML nimmt automatisch die komprimierten Fassungen.
- **Größe:** Windows-ZIP etwa +24 MB, HTML mit Originalklang etwa +9 MB, kompakt etwa +2 MB. Falls das zu viel ist: Fest mit 03_Party_at_the_Royal_Palace (m4a 2,3 MB).
- **Zusammenspiel mit WeltKlang:** Schalter 30 AN bedeutet Pause; AUS bedeutet, dass WeltKlang die Zone bzw. das Karten-Autoplay erzwingt. Map310 steht nicht in WeltKlang.json; klang.mjs fasst sie nicht an und behält ihr eigenes Autoplay.
- check.mjs verlangt weiter titleBgm Theme1, battleBgm Battle1, Schiff Ship2/81. Das bleibt so.

## 8. Build und Werkzeuge

1. **build/assets.js:** :65/66 zusätzlich Animationen aus CommonEvents sammeln:
   ```js
   for (const ce of json('data/CommonEvents.json')) if (ce) ce.list.forEach(c => { if (c.code === 212) animIds.add(c.parameters[1]); });
   ```
   Ohne das fehlen 117 und 120 in den CEs. Audio aus CEs und Troops wird schon gesammelt (:49/50). Plugins, characters und Map310 kommen automatisch mit.
2. **build_single.js:15 und build_windows.js:10:** Standard-TITLE = `gameTitle` aus `Projekt/data/System.json`, nicht mehr fest 'Open-World-RPG'.
3. **check.mjs:**
   - null-, Gegenstands- und Kampfprüfungen auch über CommonEvents und Troops-Seiten.
   - Neu: 205/212/213 Parameter[0] muss eine Zahl sein.
   - Neu: Startkarte ≠ Welt verlangt die Notiz `<Weltstart:m,x,y>` mit begehbarem Ziel.
   - Neu: WeltSzene in plugins.js nach WeltKlang, Szenenschalter = 30.
   - Neu: CE 2/4/5/6 nicht leer, Troop 68 mit Mitgliedern, Item 31 ist ein Schlüsselgegenstand.
4. **reach_game.cjs:**
   - Nach :73 die Startkarte als Eingang eintragen: `entries[sys.startMapId].push({x: sys.startX, y: sys.startY, from: 0})`. Sonst meldet die Prüfung bei Map310 „kein Eingang“.
   - Im Weltteil `--welt` (:118): Liegt der Start nicht auf 1–25, kommt der Weltstart aus der Notiz `<Weltstart:…>` der Startkarte.
5. **karte/extract.cjs:348:** Weltstart wie in reach_game. Karten mit `<Prolog>` nicht unter subMaps führen.
   **karte/viewer.html** :6/:113: Titel aus `D.title`.
   Karte und Video selbst erst am Ende von v0.2 neu erzeugen.
6. **walkthrough.cjs:**
   - :589 `mark(await ev('$dataSystem.gameTitle') + ' – kompletter Walkthrough')`.
   - :603 `waitIdle(300000)`.
   - Kapitel 'Lindenfeld' (:339): zuerst `exitRoom()` (Spieler steht in Map035), dann wie bisher. Nach dem ersten `exitRoom()` aus Bertas Haus folgen `mark('Ein Schatten mitten im Dorf!')` und `waitIdle(300000)` (Überfall, Autopilot kämpft).
   - Bei „Zurück nach Lindenfeld: Hanna …“ (:379) zusätzlich Berta besuchen (Honig).
   - Kapitel 'Schattenturm' (:510): vorher Lindenfeld, Berta (Geständnis + Klinge-Sätze).
   - :517/518: Nach dem Endboss warten, bis SW 18 an ist. Prüfen: SW 10, SW 18, Karte 18.
7. **smoke.cjs:38:** Statt 12 Tastendrücken bis zu 600 × 300 ms Enter, solange `$gameMessage.isBusy() || $gameMap.isEventRunning() || $gamePlayer.isTransferring()`. Danach erwartet: Karte 35, (1,4), SW 16. Bildschirmfoto „03-nach-intro“.
8. **t_story.cjs:**
   - `run(n)` bricht ab, sobald nichts mehr läuft. Grenze 400 statt 80; für Finale + Fest 900.
   - Endausgabe mit SW 18. Erwartet: Karte 18, SW 10 und 18.
9. **t_klang.cjs:198 (T2):** Nach `$gameSwitches.setValue(16, true);` zusätzlich `$gamePlayer.reserveTransfer(M, X, Y, 2, 0);` mit dem Weltstart aus der Map310-Notiz, im Node-Teil per fs gelesen. Dann misst T2 wie bisher den Dorfstart.
   compare_game.cjs passt schon (reserveTransfer + SW 16). measure.cjs misst jetzt bis Map310; das wird nur notiert.
10. **Doku:** README (Story-Teil, WeltSzene, Tests), STAND (Punkt 5 erledigt, Namenswahl offen), CHANGELOG.

## 9. Titel und Spielname

- Titelbild Tower1: Turm über grüner Wiese, passt zur Geschichte. Titelmusik bleibt Theme1.
- Der Name steht an einer Stelle: `ids.mjs` `SPIELNAME`. Ihn verwenden:
  - db.mjs (gameTitle);
  - Abspann (über `$dataSystem.gameTitle`);
  - Builds (über System.json);
  - Walkthrough-Marke;
  - Karte (`D.title`).
- Bei einer Umbenennung wird der alte Name in `FRUEHERE_NAMEN` eingetragen. WeltSzene lässt dann Browser- und Handy-Spielstände mit dem alten Titel weiter laden. NW.js vergleicht keine Titel.
- Titel möglichst höchstens 20 Zeichen, sonst wird die 72-px-Schrift gestaucht.
- Vorschläge zur getrennten Wahl:

  | Vorschlag | Bezug |
  |---|---|
  | „Die Morgenklinge“ | die Klinge aus den sechs Siegeln |
  | „Siegel der Grünmark“ | Heimat und Aufgabe |
  | „Die sechs Siegel“ | |
  | „Das Sternenbuch“ | Berta und Morvak |
  | „Morvaks Schatten“ | |

- Bis zur Wahl bleibt „Open-World-RPG“ als Platzhalter.

## 10. Prüfplan (alles stumm, Headless-Chrome, keine Fenster)

Einzeiler für PowerShell:
```
cd "C:\Claude\RPG Maker\RPG Maker MV\Open-World-RPG\Werkzeuge\world"; node db.mjs; node gen_world.mjs; node ..\build\klang_dateien.cjs --kopieren; node check.mjs; node reach_game.cjs; node reach_game.cjs --welt; node t_szenen.cjs; node t_klang.cjs
```

1. `db.mjs`, `gen_world.mjs`:
   - Ausgabe „Start: Karte 310 8 25, Weltstart 18 47 145“.
   - `pruefeTexte` ohne Fehler.
   - Kein Namensverweis-Fehler, kein „Story-Ereignis zu nah am Rand“.
   - Bauprüfung der Fest-Felder ohne Fehler.
2. **Determinismus:** `gen_world.mjs` zweimal laufen lassen. `Get-FileHash Projekt\data\*.json` muss beide Male gleich sein.
3. `check.mjs`: 0 Probleme, einschließlich Klang und der neuen Story-Prüfungen.
4. `reach_game.cjs` und `--welt`: 0 Probleme. Map310 hat einen Eingang, Regal und Linde sind erreichbar.
5. `klang_dateien.cjs --pruefen`: alle Dateien byte-gleich.
6. **Neu `Werkzeuge/world/t_szenen.cjs`.** Vorlage ist test.cjs, aber ohne Überlagerungen:
   - eigener HTTP-Server auf Projekt/ (Port 8477), Chrome mit `--headless=new --mute-audio`, CDP 9377;
   - frisches `--user-data-dir`, `AudioManager.masterVolume = 0`, `wt_auto.js` einspielen, Turbo 4 über `SceneManager._deltaTime`;
   - jede 404 zählt als Fehler; Bildschirmfotos nach `os.tmpdir()/owrpg-szenen`.

   Prüfungen (alle müssen OK sein):

   a) **Neues Spiel:**
      - Karte 310, schwarz, Lauftext läuft (`$gameMessage.scrollMode()`).
      - Text „Wo … bin ich hier?“, Morvak-Deckkraft 255, `$gameMap.displayY() == 17`.
      - Danach Karte 35, Spieler auf dem Bett (1,3), BGM 03_Childhood_Memories, SW 30 AN.
      - Am Ende Spieler (1,4) mit Blick nach rechts, SW 16 AN, SW 30 AUS, BGM = Innenraum-BGM aus WeltKlang.json, Elsa wieder auf ihrem Platz.
      - Prolog + Aufwachen höchstens 40 s bei Turbo 4.

   b) **Dorfmorgen** beim Betreten von Karte 18, SW 24.

   c) **Berta:** erstes Gespräch mit Weltkarte, SW 1. Rausgehen löst den Überfall aus.
      - Kinobalken: `_wsBalken[0].y == 0` und `[1].y == 584`.
      - Alle Ereignisse mit moveType > 0 halten 2,5 s still.
      - Kampf gegen Troop 68.
      - Berta-Bild People1/7 auf dem Türfeld.
      - Danach: Balken unsichtbar, Figuren bewegen sich wieder, alle HP voll, Berta-Bild leer, SW 19.

   d) **CE 2** auf dem Karten-Interpreter mit einem Welt-Ereignis als eventId (wie in der Vorlage):
      - Siegel 21: Text „Merk dir den Namen“, Variable 6 = 1.
      - Siegel 22 + Selva in der Gruppe: wende2 mit Selva-Satz.
      - Erneuter Aufruf ohne neues Siegel: keine Szene.

   e) **Echter Boss:** Wurzelruine. Gruppe auf Stufe 30, Gegner per Skript besiegen. Prüfen:
      - Selva-Satz vorher;
      - Siegel;
      - während der Szene `characterName() == 'Evil'` am Boss-Ereignis;
      - danach Bild leer, Variable 6 erhöht, Dungeon-BGM läuft wieder.

   f) **CE 5:** Selva Stufe 1 (Variable 7 = 1). Mit SW 3 Stufe 2: Magie +5, Variable 7 = 2. Gasthaus „Übernachten“ ruft CE 5 auf.

   g) **Siegel 23–26 + CE 2:** Waffe 17 angelegt bei Figur 1, Fertigkeit 14, SW 25.

   h) **Berta:** Geständnis + Sternenbuch, SW 21, bertaKlinge, Regal danach.

   i) **Turmtor** (Karte 9, Ereignis „Schattenturm“ starten): Text „Endlich.“, Wahl Hinein, Karte 307, SW 9.

   j) **Finale:** `$dataEnemies[47].params[0] = 1`. Prüfen:
      - Text mit „Sternenbuch“;
      - Szene Kampf, in dem die Seite 2 bei 50 % ausgelöst wird (dafür params[0] auf 2 statt 1);
      - „es tut gar nicht weh“.

   k) **Fest:**
      - Karte 18 auf dem Fest-Platz, BGM 03_A_Hero's_Return, SW 30 AN, Abspann (scrollMode).
      - Am Ende: SW 18, BGM Town2, SW 30 AUS, Siegel 21–26 weg, SW 26, Gefolge sichtbar, Fest-Figuren nicht mehr zu sehen.

   l) **Alte Spielstände:**
      - `StorageManager.save(1,'{}')` und globalInfo mit dem Titel 'Open-World-RPG' anlegen. Ohne Spielstand-Datei löscht `loadGlobalInfo` den Eintrag.
      - gameTitle = 'Neuer Name': `isThisGameFile(1)` ist true. Bei fremdem Titel false.

   m) **Spielstand vorhanden, neues Spiel:** Frage erscheint, „Nein“ wählen, nach höchstens 2 s Karte 35, kein Lauftext.

   n) **Statisch:**
      - keine 205 mit null;
      - keine Zeichenkette als Parameter[0] in 205/212/213;
      - kein Story-Welt-Ereignis näher als 13 Felder am Kernrand.

   o) Keine JS-Fehler, keine 404.

7. **Smoke + Geschichte:** `node smoke.cjs <url> <tmp> t_story.cjs`. Start bis Karte 35 (1,4) mit SW 16; Geschichte bis zum Ende mit SW 10 und 18 auf Karte 18; keine Fehler.
8. **Klang:** `t_klang.cjs` 103/103 mit T2-Anpassung. `compare_game.cjs` wie zuvor (5 von 6 Stellen 100 %, Möwenkap nur Wasser).
9. **Builds:**
   - `build_single.js` in beiden KLANG-Fassungen und `build_windows.js`.
   - Die HTML stumm per file:// headless starten: Map310, dann Map035.
   - `walkthrough.cjs <html> - --test` komplett bis SW 18.

Der Prototyp-Lauf vom 14.12. hat a–d und f–m (mit Seite-2-Ersatz) und o schon bestanden. Neu sind e, der 50-%-Teil von j und n.

## 11. Risiken und offene Punkte

1. **Hörprobe durch den Nutzer** für Theme2 (Vorspann), 03_Creeping_Darkness (Morvak), 03_Childhood_Memories (Lautstärke 100 beim Aufwachen), 03_The_Final_Battle und 03_A_Hero's_Return. Abspielen nur vom Nutzer selbst; Tests bleiben stumm.
2. **Punkt 3/4 bauen Räume und Plätze um:** Bett, Regal und Elsa-Pfad laufen über spots, BFS und Rückfall 203. Fest-Felder und Randabstand sind Bauprüfungen, ein Umbau fällt also beim Bauen auf, nicht erst im Spiel.
3. **Alte v0.1-Spielstände:** kein Prolog, kein Überfall. Wendepunkt 3 wird nachgeholt, die Klinge entsteht spätestens am Tor. Bertas Geständnis ist ab Variable 6 ≥ 3 erreichbar.
4. **Walkthrough-Video** wird etwa 10–12 min länger (Prolog etwa 2 min bei 1×, Finale + Fest + Abspann etwa 3 min).
5. **Seitenansicht (Punkt 6):** Ghost gibt es auch in sv_enemies. Die Troop-68-Positionen sind für die Frontansicht gesetzt und müssen dann angepasst werden.
6. **Spielname** ist noch offen (separate Wahl), bis dahin Platzhalter. Browser-Spielstände hängen außerdem am Speicherort der HTML-Datei; das ist unabhängig vom Plugin.
7. **Abweichungen vom Plan „Spielbarkeit zuerst“** (`Planung/v0.2/plan-ausarbeitung-story-2.md`):
   - Das Fest findet draußen unter der Linde statt statt im Gasthaus. Grund: Namensgeber des Dorfs, Platz des Sternenbuchs, alle Figuren sichtbar. Die Welt-Autostarts sind durch Bedingungen und die Randregel abgesichert.
   - Die Morgenklinge kommt beim 6. Siegel statt als Festgeschenk. So hat man sie im Endkampf, mit dem Morgenstoß.
   - Gemeinsam bleiben: Tower1, Kinobalken, Überspringen.


## Betroffene Dateien
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/story_texte.mjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/story.mjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/ids.mjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/events.mjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/interiors.mjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/town_plans3.mjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/town_plans2.mjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/content.mjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/db.mjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/gen_world.mjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/check.mjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/reach_game.cjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/walkthrough.cjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/smoke.cjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/t_story.cjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/t_klang.cjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/t_szenen.cjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/build/assets.js
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/build/build_single.js
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/build/build_windows.js
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/karte/extract.cjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/karte/viewer.html
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/js/plugins/WeltSzene.js
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/js/plugins.js
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/data/Map310.json
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/data/Map018.json
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/data/Map032.json
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/data/Map035.json
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/data/Map009.json
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/data/Map300.json
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/data/Map301.json
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/data/Map302.json
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/data/Map303.json
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/data/Map304.json
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/data/Map305.json
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/data/Map306.json
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/data/Map307.json
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/data/CommonEvents.json
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/data/Enemies.json
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/data/Troops.json
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/data/Items.json
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/data/System.json
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/data/MapInfos.json
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/README.md
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/STAND.md
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/CHANGELOG.md

## Zu kopierende Ressourcen
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_Childhood_Memories.ogg -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/03_Childhood_Memories.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_Childhood_Memories.m4a -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/03_Childhood_Memories.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_The_Final_Battle.ogg -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/03_The_Final_Battle.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_The_Final_Battle.m4a -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/03_The_Final_Battle.m4a
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_A_Hero's_Return.ogg -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/03_A_Hero's_Return.ogg
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource/audio/bgm/03_A_Hero's_Return.m4a -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/audio/bgm/03_A_Hero's_Return.m4a
- C:/Users/Administrator/AppData/Local/Temp/claude/bdc49154eb610767/52417e61-7ef4-4fa3-85ae-87c306524aa0/scratchpad/story3/story_texte.mjs -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/story_texte.mjs
- C:/Users/Administrator/AppData/Local/Temp/claude/bdc49154eb610767/52417e61-7ef4-4fa3-85ae-87c306524aa0/scratchpad/story3/js/plugins/WeltSzene.js -> C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/js/plugins/WeltSzene.js
