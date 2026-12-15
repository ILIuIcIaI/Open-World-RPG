# Endgültige Spezifikation Punkt 6: Kampf in Seitenansicht

> **Hinweis (13.12./14.12.2026):** Diese Planung entstand mit einer älteren Vorgabe, nach der auch ExtraAssets, Freebies und andere DLC-Pakete erlaubt waren. Verbindlich ist die Nutzerregel: nur Originaldateien aus dem Standard-RTP (`NewData`) und `dlc/BaseResource`, byte-gleich und per SHA-256 geprüft, nichts selbst erstellen. Ausnahme: Die kompakte Handy-HTML darf die offiziell komprimierten Klänge aus `dlc/BaseResource_Compressed` nutzen. Ob `dlc/parallax_Resource_Pack` für Punkt 3 erlaubt ist, muss der Nutzer noch entscheiden.

# Spezifikation: Kämpfe in Seitenansicht (Update v0.2, Punkt 6), endgültige Fassung

Stand 14.12.2026. Grundlagen: `Planung/v0.2/plan-fakten-seite.md`, der Quelltext des Projekts (MV-Kern 1.6.2) und stumme Proben im Headless-Chrome. Die Proben liefen im Temp-Ordner und setzten alle geplanten Werte nur zur Laufzeit im Browser. Im Projekt wurde nichts geändert.

---------------------------------------------------------------------------------------------------
## 0 Kurzfassung

- **Die Seitenansicht ist in RPG Maker MV eingebaut.** Der Schalter heißt im Editor „Datenbank → System → Seitenansicht verwenden“, in `System.json` heißt er `optSideView`. Ein Workshop-, Yanfly- oder anderes Fremd-Plugin ist nicht nötig.
  - Im Spiel selbst geprüft: alle 67 Gegnergruppen, Figuren mit Waffen, Posen, Schatten und Zustandssymbolen, 13 Bildschirm-Animationen, echtes Speichern und Laden.
  - Fünf ganze Kämpfe liefen automatisch durch, alle mit Sieg.
  - Seitenfehler gab es keine, Ladefehler auch nicht.
- **Ein kleines eigenes Plugin ist trotzdem nötig:** `WeltSeitenansicht.js`, 56 Zeilen Code, kein Kampfsystem.
  1. Pflicht: Es verhindert unsichtbare Figuren in alten Spielständen.
  2. Dringend empfohlen: MV malt Bildschirm-Animationen in die Bildschirmmitte. In der Seitenansicht reichen sie dort über die falsche Seite. Das Plugin setzt sie über die getroffene Seite.
- **Kopiert wird nichts.**
  - In `dlc/BaseResource/img/sv_actors` und `sv_enemies` liegen nur Science-Fiction-Bilder (`SF_*`).
  - Alles Nötige liegt schon in `Projekt/img`, byte-gleich mit dem RTP (`NewData`).
- **Was umgestellt wird** (alles in `db.mjs`):
  - ein Schalter `SEITENANSICHT` und `optSideView`
  - eine Angriffsbewegung je Waffentyp
  - das Kampfbild je Figur, abgeleitet aus dem Laufbild
  - die Aufstellung der Gegner, berechnet aus den Bildgrößen
  - der Plugin-Eintrag
- **Zwei Folgen, die der Nutzer kennen muss** (Vorgaben sind gesetzt, Abschnitt 8):
  1. **Fenn bekommt ein neues Aussehen.** Für sein jetziges Bild (Actor3 Nr. 2, älterer Mann mit Bart) gibt es weder im RTP noch im DLC ein Kampfbild; im Kampf wäre er unsichtbar. Vorgabe ist Actor3 Nr. 6 (Kapuze mit Fuchsohren, passt zu „der Sandfuchs“).
  2. **Gruppe 52 ändert sich.** Zwei Wurzeltrolle (Bild 469×417) passen links nicht nebeneinander; der hintere wäre nur zu 10 % zu sehen. Vorgabe ist Wurzeltroll + Waldspinne, das gibt 13 % weniger LP, EP und Gold.
- **Tests:**
  - neuer stummer Test `Werkzeuge/world/t_seite.cjs`: alle Gruppen, Bildschirmfotos nur der eigenen Headless-Seite
  - neuer Block in `check.mjs`
  - Der Walkthrough-Autopilot bleibt unverändert und funktioniert weiter (Abschnitt 6).

---------------------------------------------------------------------------------------------------
## 1 Ehrliche Bewertung: Braucht es ein Plugin?

### 1.1 Was MV selbst kann
Der Nutzer ging davon aus, MV habe keine Seitenansicht. Das galt für VX Ace, dort brauchte man Skripte. MV hat sie seit Version 1.0 eingebaut; das Projekt nutzt den Kern 1.6.2.

- **Schalter:** `Game_System.isSideView()` liest `$dataSystem.optSideView` (rpg_objects.js:113). Der Wert steht nicht im Spielstand, also kämpfen auch alte Stände sofort in der Seitenansicht.
- **Figuren** (`Sprite_Actor`): 9×6 Einzelbilder zu 64×64 aus `img/sv_actors/<battlerName>.png` (576×384). Eingebaut sind:
  - Warten, Vortreten um 48 px (rpg_sprites.js:884), Angriff als Schwung, Stoß oder Schuss
  - das Waffenbild aus `img/system/Weapons1.png` (Sprite_Weapon, :1810)
  - Zaubern, Treffer, Ausweichen, Sieg und Flucht
  - Zustandsposen: Kampfunfähig liegt, Schlaf schläft, Gift/Blind usw. „abnormal“
  - Zustandssymbole über dem Kopf (`States.png`) und der Schatten (`Shadow2.png`)
- **Feste Plätze:** Figur i steht bei x 600+32i, y 280+48i (Fußpunkt; `setActorHome`, :731).
- **Gegner:** `Sprite_Enemy.loadBitmap` (:971) lädt in der Seitenansicht aus `img/sv_enemies/` statt `img/enemies/`.
  - Jeder Gegner steht an den x/y seiner Gruppe; der Bezugspunkt ist unten in der Mitte.
  - Vorne steht, wer weiter unten steht. Bei gleicher Höhe ist der kleinere Index vorne (`compareEnemySprite`, :2644).
- **Kampfhintergründe:** In der Seitenansicht sitzen sie unten bündig statt mittig (`locateBattleback`). Alle 16 benutzten Hintergründe habe ich mit Seitenansicht angesehen; sie passen.
- Die Datenbank passt schon: Zustand 1 „Kampfunfähig“ hat Pose 3 (liegt), Schlaf Pose 2, Gift bis Betört Pose 1 mit Symbolen 1–7. Geprüft: Fenn liegt, Selva schläft mit Symbol, Brakka zeigt „abnormal“ mit Giftsymbol.

### 1.2 Was MV nicht selbst löst, daher `WeltSeitenansicht.js`
1. **Alte Spielstände (Pflicht).**
   - MV speichert Lauf-, Gesichts- und Kampfbild in jeder Figur (`Game_Actor.initImages`, rpg_objects.js:3515). Gesetzt werden sie nur beim ersten Anlegen.
   - Alle Stände aus v0.1 und die Kapitelstände des Walkthroughs haben `_battlerName: ''`. Ohne Plugin stünde im Kampf nur ein Schatten da.
   - Fenn behielte in alten Ständen außerdem sein altes Gesicht und Laufbild.
   - Das Plugin holt beim Laden die Bilder aller Figuren neu aus der Datenbank. Das geht ohne Verlust, solange kein Ereignis Befehl 322 („Figurenbild ändern“) nutzt. Heute tut das keines, und `check.mjs` meldet es künftig.
   - Geprüft auf beiden Wegen:
     - echtes `DataManager.saveGame(1)` und `loadGame(1)`
     - der Ladeweg des Walkthroughs über `extractSaveContents`
   - Ergebnis: alle Bilder aus der Datenbank, die Spielfigur zeigt Jorin.
2. **Bildschirm-Animationen (dringend empfohlen).**
   - Animationen mit Position „Bildschirm“ malt MV immer in die Bildschirmmitte (408, 312). In der Frontansicht stehen dort die Gegner, in der Seitenansicht liegt dort die Grenze zwischen beiden Seiten.
   - Betroffen sind 13 benutzte Animationen: 25 Wirbelklinge, 32 Feueratem/Eisatem, 33 Schlafstaub, 35 Rauchwolke/Rauchkugel, 37 Bergschrei, 43 Großheilung, 68 Feuersturm/Feuerbombe, 73 Eissturm, 78 Gewitter, 83 Wasserstrudel, 88 Erdbeben, 89 Waldzorn, 103 Schattenwelle.
   - Sie sind 835 bis 1728 px breit. Ein Feuersturm auf die Gegner reicht bis über die eigene Gruppe.
   - Das Plugin setzt sie über die Mitte der getroffenen Seite und verkleinert sie auf 70 %.
   - Gemessen: Feueratem und Großheilung erscheinen bei (648, 320) über der Gruppe, Feuersturm bei (265, 318) über den Gegnern. Der Bildschirmblitz bleibt bildschirmfüllend.

### 1.3 Warum kein Fremd-Plugin
- Es ist nicht nötig (1.1). Laden aus dem Internet oder dem Workshop ist ohnehin ausgeschlossen.
- Große Kampf-Plugins (etwa Yanfly Battle Core) ersetzen viele Kernfunktionen. Das birgt Risiken neben WeltNahtlos, WeltKlang und dem späteren Kampfsystem (AK) und bringt Lizenzpflichten mit.
- `SimpleMsgSideView.js` (Kadokawa) liegt schon in `js/plugins` und bleibt **aus**.
  - Es blendet die Kampfmeldungen aus (Schaden, Zustände) und zeigt nur Fähigkeitsnamen. Kämpfe werden dadurch etwas schneller.
  - Für die Seitenansicht wird es nicht gebraucht; einschalten nur, wenn der Nutzer es will.

### 1.4 Was MV-Standard bleibt (keine Fehler)
- Gegner sind Standbilder, wie überall in MV.
- Die Plätze der Figuren sind fest.
- In zwei Gruppen überlappen große Gegner einander, bleiben aber gut zu erkennen. Gezählt sind deckende Pixel:
  - 35 (zwei Schattendämonen): der hintere zu 75 % sichtbar
  - 29 (Gargyl und Ork): 81 %
- Bildschirm-Animationen sind auf 70 % verkleinert.

### 1.5 Abstimmung mit dem Kampfsystem-Entwurf (`Entwürfe/Kampfsystem/`, AK)
- **Kein Konflikt:** Die Seitenansicht betrifft nur den Rundenkampf (Scene_Battle, Befehl 301). Kämpft AK später auf der Karte, stört `WeltSeitenansicht.js` nicht.
- **Merkposten für den AK-Einbau:** `AK_Effekte.js` lädt Gegner mit `ImageManager.loadEnemy`, also die Frontbilder. Nach dieser Umstellung nimmt `assets.js` nur noch `img/sv_enemies` in die Builds. Beim AK-Einbau muss `img/enemies` wieder in die Build-Liste.
- In `Entwürfe/Kampfsystem/` wird nichts angefasst.

### 1.6 Abhängigkeit zu Punkt 7 (frei skalierbare Browser-Version)
- Figurenplätze und Gegnerpositionen sind in MV feste Pixel für 816×624.
- Punkt 7 muss die logische Kampfauflösung bei 816×624 lassen und nur die Leinwand skalieren.
- Ändert er `Graphics.width/height` oder `boxWidth/boxHeight`, muss die Aufstellung mitwandern. Danach muss `t_seite.cjs` erneut laufen.

---------------------------------------------------------------------------------------------------
## 2 Bilder: was gebraucht wird, was kopiert wird

**Kopiert wird nichts (`assetsToCopy` ist leer).**

| Gebraucht | Dateien | Zustand |
|---|---|---|
| Kampfbilder der 5 Gefährten | `img/sv_actors/Actor1_5, Actor3_8, Actor1_3, Actor2_4, Actor3_7` | vorhanden, 576×384, byte-gleich mit NewData |
| Gegner aller 67 Gruppen | 34 Bilder in `img/sv_enemies/`, darunter `Spider` für Gruppe 52 (alle 70 RTP-Bilder liegen im Projekt) | vorhanden, byte-gleich |
| Waffen, Schatten, Zustände, Schaden | `img/system/Weapons1, Shadow2, States, Damage` | vorhanden; `assets.js` nimmt `img/system` ganz |
| Fenns neues Aussehen | `img/characters/Actor3.png`, `img/faces/Actor3.png`, jeweils Nr. 6 | vorhanden |

- **BaseResource:**
  - `sv_actors` hat 21 Dateien `SF_Actor1_1` bis `SF_Actor3_8`, alles Science-Fiction-Figuren.
  - `sv_enemies` hat 35 Dateien `SF_*` (Roboter, Polizei, Yakuza …).
  - Beides passt nicht in die Fantasy-Welt und wird nicht gebraucht.
- **Kein Kampfbild für Fenns altes Aussehen:** Zu Actor3 Nr. 2 (wäre `Actor3_3`) gibt es keins.
  - Im RTP fehlen Actor3_1 bis _4; auch BaseResource, ExtraAssets, Freebies und DarkFantasy haben keins.
  - `2_DF_Actor5` aus dem DarkFantasy-Paket ist ein Kapuzen-Skelett und passt nicht.
  - Freebies verlangen Namensnennung; selbst zeichnen ist ausgeschlossen (nur RTP).
- **Lizenz:** Benutzt werden nur RTP-Dateien, die schon im Projekt liegen. Eine neue Namensnennung ist nicht nötig.

---------------------------------------------------------------------------------------------------
## 3 Änderungen im Einzelnen

Für alle geteilten Dateien gilt:
- Die Klang-Gruppe hat ungespeicherte Änderungen in `db.mjs` (Z. 31, Schiffsmusik), `gen_world.mjs`, `check.mjs`, `plugins.js`, `build_single.js` und `CHANGELOG.md`.
- Story-, Innen- und Tiefe-Gruppe planen Einträge in `db.mjs`, `town_plans3.mjs`, `plugins.js` und `check.mjs`.
- Daher: jede Datei vor dem Ändern neu einlesen, nur die eigenen Zeilen oder Blöcke ändern, Plugin-Einträge nur anhängen, nichts umsortieren.
- Karten nie von Hand ändern, nur über den Generator.

### 3.1 `Werkzeuge/world/db.mjs`

**a) Schalter** (oben, nach den Imports):
```js
// Update v0.2 Punkt 6: Kampf in Seitenansicht. false = alte Frontansicht (Bilder, Aufstellung und Plugin schalten mit um).
const SEITENANSICHT = true;
```

**b) System** (Z. 32): `sys.optSideView = false` wird zu `sys.optSideView = SEITENANSICHT`. Direkt danach:
```js
// Angriffsbewegung und Waffenbild je Waffentyp (Index = wtypeId; Bilder aus img/system/Weapons1.png).
// type 0 = Stoß, 1 = Schwung, 2 = Schuss. Bild 1 Dolch, 2 Schwert, 6 Stab, 11 Handschuh.
// Ohne diese Liste gelten die 13 Einträge der Vorlage: Stab-Träger schwängen einen Flegel (3), Brakka eine Axt (4).
sys.attackMotions = [[0, 0], [1, 1], [1, 2], [1, 6], [0, 11]].map(([type, weaponImageId]) => ({ type, weaponImageId }));
if (sys.attackMotions.length !== sys.weaponTypes.length) throw new Error('db.mjs: attackMotions passt nicht zu weaponTypes');
```
- Geprüft: Jorin hat Schwert/Schwung, Fenn Dolch/Schwung, Selva und Mira Stab/Schwung, Brakka Handschuh/Stoß.
- Die `animationId` der Waffen und der Fähigkeit 1 („Angriff“, Animation 1) bleiben unverändert. Mit −1 hätten Gegnerangriffe in MV keine Animation mehr, nur noch Ton.

**c) Figuren** (Z. 105 und 112):
```js
const actor = (id, name, nick, classId, ch, idx, equips, profile, level = 1) => {
  // RTP-Regel: Laufbild ActorN Nr. i (0–7) gehört zu Kampfbild ActorN_(i+1)
  const battlerName = SEITENANSICHT ? `${ch}_${idx + 1}` : '';
  if (battlerName && !fs.existsSync(path.join(PROJ, 'img/sv_actors', battlerName + '.png')))
    throw new Error(`db.mjs: Kampfbild img/sv_actors/${battlerName}.png fehlt (${name})`);
  return { id, battlerName, characterIndex: idx, characterName: ch, classId, equips, faceIndex: idx, faceName: ch,
    traits: [], initialLevel: level, maxLevel: 99, name, nickname: nick, note: '', profile };
};
```
- Fenn: `actor(5, 'Fenn', 'der Sandfuchs', 5, 'Actor3', 6, …)` statt `'Actor3', 2`.
- Ergebnis: Jorin Actor1_5, Selva Actor3_8, Brakka Actor1_3, Mira Actor2_4, Fenn Actor3_7.

**d) Gegnergruppen** (Z. 211–227): `troop()` ersetzen und in `TROOPS.wurzel` die dritte Gruppe `[34, 34]` in `[34, 7]` ändern. Kommentar dazu: `// [34, 7] statt [34, 34]: zwei Trolle (469×417) passen in der Seitenansicht nicht nebeneinander`.
```js
// ---- Seitenansicht: Aufstellung aus den Bildgrößen (Spezifikation Seitenansicht, Abschnitt 4) ----
const svGroesse = name => {
  const f = path.join(PROJ, 'img/sv_enemies', name + '.png');
  if (!fs.existsSync(f)) throw new Error(`db.mjs: Gegnerbild img/sv_enemies/${name}.png fehlt`);
  const b = fs.readFileSync(f); return [b.readUInt32BE(16), b.readUInt32BE(20)];   // PNG-Kopf: Breite, Höhe
};
// Figur i steht bei x 600+32i, y 280+48i (Fuß, Bild 64×64) und tritt zum Handeln 48 px vor: Bereich in Ruhe und vorgetreten.
const SV_FIG = [0, 1, 2, 3].map(i => ({ x0: 520 + 32 * i, x1: 632 + 32 * i, y0: 216 + 48 * i, y1: 280 + 48 * i }));
const SV = { M: 12, XL: 16, YMAX: 440, RCAP: 540, CX: 264, GAP: 12, STEP: 48 };
const svRechts = (y0, y1) => { let r = SV.RCAP; for (const a of SV_FIG) if (y0 < a.y1 + SV.M && y1 > a.y0 - SV.M) r = Math.min(r, a.x0 - SV.M); return r; };
function svAufstellung(sizes) {
  const n = sizes.length;
  // Fußlinie: hinten links höher, vorne rechts tiefer; große Bilder so tief wie nötig
  const ys = sizes.map(([w, h], k) => Math.min(SV.YMAX, Math.max(h + 4, n === 1 ? 410 : SV.YMAX - (n - 1 - k) * SV.STEP)));
  const U = sizes.map(([w, h], k) => svRechts(ys[k] - h, ys[k]) - w);   // größte erlaubte linke Kante
  const L = [SV.XL]; for (let k = 1; k < n; k++) L[k] = L[k - 1] + sizes[k - 1][0] + SV.GAP;
  if (L.every((l, k) => l <= U[k])) {   // passt nebeneinander: um x 264 zentrieren, soweit Platz ist
    const want = Math.max(0, SV.CX - (L[0] + L[n - 1] + sizes[n - 1][0]) / 2);
    const s = Math.min(want, ...L.map((l, k) => U[k] - l));
    for (let k = 0; k < n; k++) L[k] += s;
  } else {   // passt nicht: von rechts an die Grenzen setzen, Überlappung gleichmäßig verteilen
    for (let k = n - 1; k >= 0; k--) L[k] = Math.min(U[k], k < n - 1 ? L[k + 1] - sizes[k][0] - SV.GAP : U[k]);
    if (L[0] < SV.XL) { const need = SV.XL - L[0]; for (let k = 0; k < n; k++) L[k] = Math.min(U[k], L[k] + (n > 1 ? need * (n - 1 - k) / (n - 1) : need)); }
  }
  return sizes.map(([w], k) => ({ x: Math.round(L[k] + w / 2), y: ys[k] }));
}
const troop = (id, ids, name) => {
  const n = ids.length;
  const pos = SEITENANSICHT ? svAufstellung(ids.map(e => svGroesse(EN[e].battlerName)))
    : (n === 1 ? [408] : n === 2 ? [300, 516] : n === 3 ? [220, 408, 596] : [160, 330, 490, 660]).map(x => ({ x, y: 436 }));
  return { id, name: name || ids.map(i => EN[i].name).join(', '), members: ids.map((e, k) => ({ enemyId: e, x: pos[k].x, y: pos[k].y, hidden: false })), pages: [tpage()] };
};
```
- Diesen Code habe ich gegen die geprüften Positionen gerechnet: Alle 67 Gruppen stimmen mit 4.3 überein, 0 Abweichungen.
- Gruppe 52 heißt danach automatisch „Wurzeltroll, Waldspinne“.
- `troops.json` (Index) und die Gegner-Ereignisse auf den Karten bleiben gleich. `enemies.mjs` nimmt Anführer und Anzahl, und die sind 34 und 2 wie vorher.

**e) Plugin-Eintrag** (am Ende von `db.mjs`; idempotent, nur anhängen):
```js
// WeltSeitenansicht in js/plugins.js eintragen bzw. an SEITENANSICHT anpassen (nur anhängen, nichts umsortieren)
{
  const pf = path.join(PROJ, 'js/plugins.js');
  let pjs = fs.readFileSync(pf, 'utf8');
  const eintrag = `{"name":"WeltSeitenansicht","status":${SEITENANSICHT},"description":"Seitenansicht: Bilder alter Spielstaende, Bildschirm-Animationen ueber der Zielseite","parameters":{}}`;
  const alt = pjs.match(/\{"name":"WeltSeitenansicht"[^\n]*?\}\}/);
  if (alt) pjs = pjs.replace(alt[0], eintrag);
  else {
    const i = pjs.lastIndexOf('\n];');
    if (i < 0) throw new Error('db.mjs: Ende der Liste in plugins.js nicht gefunden');
    pjs = pjs.slice(0, i) + ',\n' + eintrag + pjs.slice(i);
  }
  fs.writeFileSync(pf, pjs);
}
```
- `plugins.js` endet heute mit `}}\n];\n` und ist reines ASCII. Die Beschreibung bleibt deshalb ohne Umlaute.
- Die Reihenfolge ist egal: Das Plugin hängt sich an `DataManager.extractSaveContents` und `Sprite_Animation`. WeltKlang hängt sich an `DataManager.loadGame`, InnenSicher an `Scene_Map.onMapLoaded`; keines davon kollidiert.

### 3.2 `Projekt/js/plugins/WeltSeitenansicht.js` (neu)
Diese Fassung wurde im Spiel geprüft: Syntax, alte Stände über beide Ladewege, Animationen, ganze Kämpfe, keine Seitenfehler.
```js
//=============================================================================
// WeltSeitenansicht.js
//=============================================================================
/*:
 * @plugindesc Seitenansicht: Bilder alter Spielstaende, Bildschirm-Animationen ueber der Zielseite
 * @author Open-World-RPG
 *
 * @help
 * Die Seitenansicht selbst ist in RPG Maker MV eingebaut (System: optSideView,
 * gesetzt von Werkzeuge/world/db.mjs). Dieses Plugin ist KEIN Kampfsystem.
 * Es behebt nur zwei Dinge, die MV nicht selbst tut:
 *
 * 1. Spielstaende speichern Lauf-, Gesichts- und Kampfbild jeder Figur
 *    (Game_Actor.initImages). Staende aus v0.1 haben einen leeren battlerName,
 *    die Figuren waeren im Kampf unsichtbar (nur ihr Schatten bliebe).
 *    Beim Laden werden deshalb die Bilder aller angelegten Figuren aus der
 *    Datenbank uebernommen. Solange kein Ereignis "Figurenbilder aendern"
 *    (Befehl 322) benutzt, ist das verlustfrei. check.mjs prueft das.
 *
 * 2. Animationen mit der Position "Bildschirm" zeichnet MV immer in der
 *    Bildschirmmitte. In der Seitenansicht stehen die Gegner links und die
 *    Gruppe rechts. Solche Animationen erscheinen hier ueber der Mitte der
 *    getroffenen Seite, auf 70 % verkleinert (sonst ragen Feuersturm
 *    und Co. bis in die eigene Gruppe).
 */

(function() {
    'use strict';

    // ---- 1. Bilder beim Laden aus der Datenbank ----
    var _extractSaveContents = DataManager.extractSaveContents;
    DataManager.extractSaveContents = function(contents) {
        _extractSaveContents.call(this, contents);
        $gameActors._data.forEach(function(actor) {
            if (actor && actor.actor()) actor.initImages();
        });
        $gamePlayer.refresh();
    };

    // ---- 2. Bildschirm-Animationen ueber der Zielseite ----
    function seitenMitte(target) {
        var scene = SceneManager._scene;
        var set = scene instanceof Scene_Battle ? scene._spriteset : null;
        if (!set || !target) return null;
        var figur = target.parent instanceof Sprite_Actor;   // Ziel einer Figur ist ihr _mainSprite
        if (!figur && !(target instanceof Sprite_Enemy)) return null;
        var liste = figur ? set._actorSprites : set._enemySprites;
        var x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
        liste.forEach(function(s) {
            var b = s._battler;
            if (!b || (b.isEnemy() && (b.isHidden() || !b.isAlive()))) return;
            var bild = figur ? s._mainSprite : s;
            var w = figur ? 64 : (bild.bitmap ? bild.bitmap.width : 0);
            var h = figur ? 64 : (bild.bitmap ? bild.bitmap.height : 0);
            if (!w || !h) return;
            x0 = Math.min(x0, s.x - w / 2); x1 = Math.max(x1, s.x + w / 2);
            y0 = Math.min(y0, s.y - h);     y1 = Math.max(y1, s.y);
        });
        if (x0 === Infinity) return null;
        return { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
    }

    var GROESSE = 0.7;   // Bildschirm-Animationen sind fuer 816 px gebaut, eine Seite ist nur gut halb so breit

    var _updatePosition = Sprite_Animation.prototype.updatePosition;
    Sprite_Animation.prototype.updatePosition = function() {
        _updatePosition.call(this);
        this._weltSeite = false;
        if (this._animation.position === 3 && $gameSystem.isSideView()) {
            var mitte = seitenMitte(this._target);
            if (mitte) {
                this.x = mitte.x;
                this.y = mitte.y;
                this._weltSeite = true;
            }
        }
    };

    var _updateCellSprite = Sprite_Animation.prototype.updateCellSprite;
    Sprite_Animation.prototype.updateCellSprite = function(sprite, cell) {
        _updateCellSprite.call(this, sprite, cell);
        if (this._weltSeite && sprite.visible) {
            sprite.x *= GROESSE;
            sprite.y *= GROESSE;
            sprite.scale.x *= GROESSE;
            sprite.scale.y *= GROESSE;
        }
    };
})();
```
Hinweise zur Bauweise:
- MV ruft `updatePosition` in `updateMain` vor `updateFrame` auf; deshalb steht `_weltSeite` rechtzeitig fest.
- Verkleinert werden nur die Zellen. Würde man das ganze Animations-Sprite verkleinern, säße der Bildschirmblitz (ScreenSprite) verschoben.
- Gibt es Animationen auf mehrere Ziele, malt MV sie nur einmal (`_duplicated`); das bleibt so.
- Auf der Karte, etwa bei Befehl 212, ändert sich nichts.

### 3.3 Fenn in den Ortsplänen
- `Werkzeuge/world/town_plans3.mjs:229`: `A3_(2)` wird zu `A3_(6)`. Diese Stelle ist aktiv, weil `NEW_TOWNS` die Oase Sahir überschreibt.
- `Werkzeuge/world/town_plans2.mjs:190`: ebenso. Die Stelle wird überschrieben, wird aber trotzdem geändert, damit das alte Aussehen nicht zurückkommt.
- Wirkung nach `node gen_world.mjs`: Nur in `Map020` ändert sich Ereignis 25 „Fenn“ (Laufbild und 3 Gesichter). Sonst nutzt nichts Actor3/2; geprüft habe ich alle Karten, die Allgemeinen Ereignisse und die Gruppen.
- **Story-Gruppe:** `plan-ausarbeitung-story-2.md` sieht `FACE.fenn = {name:'Actor3', index:2}` und die Anwerbung über `STORY.GEFAEHRTEN` (town_plans3:229) vor. Beides muss auf Actor3/6, sonst meldet `check.mjs` die Abweichung.
- Der Walkthrough findet Fenn über den Ereignisnamen (`talkWorld('Fenn')`, walkthrough.cjs:449), nicht über das Bild.

### 3.4 `Werkzeuge/build/build_single.js`, Z. 37
```js
const LOSSY = /img\/(battlebacks1|battlebacks2|animations|titles1|titles2|enemies|sv_enemies|parallaxes|pictures)\//, LOSSLESS = /img\/(tilesets|characters|faces|sv_actors)\//;
```
- **Warum:** Sonst landen die Kampfbilder als rohe PNG im Handy-HTML: 3,1 MiB PNG, als Base64 etwa 4,2 MB mehr.
- **Gemessen mit dem ffmpeg-Aufruf des Builds:**
  - 34 Gegnerbilder: 2,98 MiB PNG werden 0,54 MiB WebP (Qualität 80); die bisherigen Frontbilder hatten 0,61 MiB.
  - 5 Figurenbilder: 0,14 MiB PNG werden 0,06 MiB WebP verlustfrei.
  - Das Handy-HTML (kompakt und mit Originalklang) bleibt damit praktisch gleich groß.
- Figurenbilder sind Pixelgrafik aus 64×64-Einzelbildern und bleiben deshalb verlustfrei, wie `characters` und `faces`.
- Nur Z. 37 ändern; die Klang-Gruppe hat in der Datei eigene Änderungen (KLANG=kompakt).

### 3.5 Unverändert
- `Werkzeuge/build/assets.js` braucht keine Änderung:
  - Ist `optSideView` an, nimmt es `sv_enemies` statt `enemies` (Z. 59) und die Kampfbilder aus `Actors.battlerName` (Z. 20).
  - Fehlende Dateien überspringt es stumm. Deshalb prüft `check.mjs` die Build-Liste (3.6, Punkt 8).
- `build_windows.js` kopiert die Liste aus `assets.js`. Der Windows-Ordner bleibt etwa gleich groß, weil die Frontbilder wegfallen.
- Unverändert bleiben auch:
  - `WeltKampfhintergrund.js`; die Regionen bleiben, wie in der Musik-Spezifikation festgelegt.
  - `WeltKlang.js`, `WeltNahtlos.js`, die Kampfmusik (Battle1)
  - Fähigkeiten, Gegnerwerte und Zustände
  - die Walkthrough-Dateien (`walkthrough.cjs`, `wt_plan.cjs`, `wt_auto.js`)
- Nicht angefasst werden `../Das Haus am Moor` und `Entwürfe/Kampfsystem/`. Ein Action-Kampfsystem wird nicht eingebaut.

### 3.6 `Werkzeuge/world/check.mjs`: neuer Block „Seitenansicht“
Er kommt hinter den Klang-Block und vor die Schlussausgabe. Punkte 1–6 habe ich auf den heutigen Daten mit den geplanten Änderungen durchgerechnet:
- 0 Fehlalarme bei 1634 Befehlslisten, 6 Ereignisbildern und 18 Gesichtern.
- Gegenproben schlagen an: Fenn noch als Actor3/2 wird gemeldet, die alte Gruppe 52 auch (hinterer Troll zu 10 % sichtbar).
```js
// ---- Seitenansicht (Update v0.2 Punkt 6; Spezifikation Seitenansicht 3.6) ----
{
  const req = createRequire(import.meta.url);
  const { collect } = req('../build/assets.js');
  const sys = D('System.json'), enemies = D('Enemies.json'), states = D('States.json'), ce = D('CommonEvents.json');
  const S = t => problems.push('Seite: ' + t);
  const groesse = f => { const b = fs.readFileSync(f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
  // 1. Seitenansicht an
  if (sys.optSideView !== true) S('optSideView ist aus');
  // 2. Figuren: Kampfbild da (576×384), passt zu Laufbild und Gesicht
  for (const a of actors) if (a) {
    const f = path.join(PROJ, 'img/sv_actors', a.battlerName + '.png');
    if (!a.battlerName || !fs.existsSync(f)) { S(`Kampfbild von ${a.name} fehlt (${a.battlerName || 'leer'})`); continue; }
    const [w, h] = groesse(f);
    if (w !== 576 || h !== 384) S(`${a.battlerName}.png ist ${w}×${h} statt 576×384`);
    if (a.battlerName !== `${a.characterName}_${a.characterIndex + 1}`) S(`${a.name}: Kampfbild ${a.battlerName} passt nicht zum Laufbild ${a.characterName}/${a.characterIndex}`);
    if (a.faceName !== a.characterName || a.faceIndex !== a.characterIndex) S(`${a.name}: Gesicht ${a.faceName}/${a.faceIndex} passt nicht zum Laufbild`);
  }
  // 3. Ereignisse zeigen die Gefährten wie die Datenbank; kein Befehl 322 (Bild ändern) oder 336 (Gegner verwandeln)
  const aussehen = new Set(actors.filter(Boolean).map(a => a.characterName + '/' + a.characterIndex));
  const listen = [];
  for (const [id, m] of Object.entries(maps)) for (const e of m.events) if (e) e.pages.forEach(p => listen.push([`Map${id} ${e.name}`, p.list, p.image]));
  for (const c of ce) if (c) listen.push([`Allg. Ereignis ${c.id}`, c.list, null]);
  for (const t of troops) if (t) t.pages.forEach(p => listen.push([`Gruppe ${t.id}`, p.list, null]));
  for (const [wo, list, img] of listen) {
    if (img && /^Actor[123]$/.test(img.characterName) && !aussehen.has(img.characterName + '/' + img.characterIndex)) S(`${wo}: Bild ${img.characterName}/${img.characterIndex} gehört zu keiner Figur`);
    for (const c of list) {
      if (c.code === 101 && /^Actor[123]$/.test(c.parameters[0]) && !aussehen.has(c.parameters[0] + '/' + c.parameters[1])) S(`${wo}: Gesicht ${c.parameters[0]}/${c.parameters[1]} gehört zu keiner Figur`);
      if (c.code === 322) S(`${wo}: Befehl 322 (Figurenbild ändern) – WeltSeitenansicht setzt Bilder beim Laden zurück`);
      if (c.code === 336) S(`${wo}: Befehl 336 (Gegner verwandeln) – Bild fehlt in der Build-Liste`);
    }
  }
  // 4. Angriffsbewegung je Waffentyp
  const SOLL = [[0, 0], [1, 1], [1, 2], [1, 6], [0, 11]];
  if (sys.attackMotions.length !== sys.weaponTypes.length) S(`${sys.attackMotions.length} Angriffsbewegungen für ${sys.weaponTypes.length} Waffentypen`);
  SOLL.forEach(([t, w], i) => { const m = sys.attackMotions[i]; if (!m || m.type !== t || m.weaponImageId !== w) S(`Waffentyp ${i} (${sys.weaponTypes[i]}): Bewegung ${m?.type}/${m?.weaponImageId} statt ${t}/${w}`); });
  // 5. Posen: Kampfunfähig liegt, Schlaf schläft
  if (states[1]?.motion !== 3) S('Zustand 1 (Kampfunfähig) hat nicht Pose 3 (liegt)');
  if (states[10]?.motion !== 2) S('Zustand 10 (Schlaf) hat nicht Pose 2 (schläft)');
  // 6. Aufstellung: Bild da, im Bild, nicht über den Figuren (Ruhe + Vortreten), mindestens zur Hälfte sichtbar
  //    (Rechtecke; vorne steht, wer weiter unten steht, bei gleicher Höhe der kleinere Index)
  const FIG = [0, 1, 2, 3].map(i => ({ x0: 520 + 32 * i, x1: 632 + 32 * i, y0: 216 + 48 * i, y1: 280 + 48 * i }));
  for (const t of troops) if (t) {
    const r = [];
    t.members.forEach((m, k) => {
      const e = enemies[m.enemyId], f = path.join(PROJ, 'img/sv_enemies', e.battlerName + '.png');
      if (!fs.existsSync(f)) { S(`Gruppe ${t.id}: img/sv_enemies/${e.battlerName}.png fehlt`); return; }
      const [w, h] = groesse(f); r.push({ k, n: e.name, y: m.y, x0: m.x - w / 2, x1: m.x + w / 2, y0: m.y - h, y1: m.y });
    });
    for (const q of r) {
      if (q.x0 < 0 || q.y0 < 0 || q.x1 > 816 || q.y1 > 444) S(`Gruppe ${t.id}: ${q.n} ragt aus dem Bild oder ins Statusfenster`);
      if (FIG.some(a => q.x0 < a.x1 && q.x1 > a.x0 && q.y0 < a.y1 && q.y1 > a.y0)) S(`Gruppe ${t.id}: ${q.n} überdeckt eine Figur`);
      const vorn = r.filter(o => o !== q && (o.y > q.y || (o.y === q.y && o.k < q.k)));
      let n = 0, frei = 0;
      for (let x = q.x0 + 2; x < q.x1; x += 4) for (let y = q.y0 + 2; y < q.y1; y += 4) { n++; if (!vorn.some(o => x >= o.x0 && x < o.x1 && y >= o.y0 && y < o.y1)) frei++; }
      if (frei < 0.5 * n) S(`Gruppe ${t.id}: ${q.n} nur zu ${Math.round(100 * frei / n)} % sichtbar`);
    }
  }
  // 7. Plugin aktiv und vorhanden
  const A = collect();
  if (!A.plugins.some(p => p.name === 'WeltSeitenansicht')) S('WeltSeitenansicht ist in plugins.js nicht aktiv');
  if (!fs.existsSync(path.join(PROJ, 'js/plugins/WeltSeitenansicht.js'))) S('js/plugins/WeltSeitenansicht.js fehlt');
  // 8. Build-Liste: alle Kampfbilder dabei, keine Frontbilder mehr
  const img = new Set(A.img);
  for (const a of actors) if (a && a.battlerName && !img.has(`img/sv_actors/${a.battlerName}.png`)) S(`img/sv_actors/${a.battlerName}.png fehlt in assets.collect()`);
  for (const t of troops) if (t) for (const m of t.members) { const n = enemies[m.enemyId].battlerName; if (!img.has(`img/sv_enemies/${n}.png`)) S(`img/sv_enemies/${n}.png fehlt in assets.collect()`); }
  if (A.img.some(f => f.startsWith('img/enemies/'))) S('Build-Liste enthält noch Frontbilder (img/enemies)');
  console.log(`Seitenansicht: ${troops.filter(Boolean).length} Gruppen, ${actors.filter(Boolean).length} Figuren, ${A.img.filter(f => /^img\/sv_/.test(f)).length} Kampfbilder in der Build-Liste`);
}
```
- Kopfzeile von `check.mjs` ergänzen: „…; dazu Klang (…) und Seitenansicht (Spezifikation Seitenansicht 3.6)“.
- Soll-Ausgabe: `Seitenansicht: 67 Gruppen, 5 Figuren, 39 Kampfbilder in der Build-Liste` und am Ende `Keine Probleme gefunden.`

### 3.7 `Werkzeuge/world/t_seite.cjs` (neu)
Beschrieben in Abschnitt 5.

### 3.8 Doku
- **STAND.md:** Punkt 6 der Liste als erledigt markieren. Dazu ein neuer Abschnitt „## Kampf in Seitenansicht (Update v0.2, Punkt 6)“ mit diesen Punkten:
  - MV-eigene Seitenansicht über den Schalter `SEITENANSICHT` in `world/db.mjs`, kein Fremd-Plugin
  - die RTP-Kampfbilder (Jorin Actor1_5, Selva Actor3_8, Brakka Actor1_3, Mira Actor2_4, Fenn Actor3_7)
  - Fenns neues Aussehen und der Grund dafür
  - Waffen je Waffentyp
  - Aufstellung aus den Bildgrößen; Gruppe 52 ist jetzt Wurzeltroll + Waldspinne
  - `WeltSeitenansicht.js` und seine zwei Aufgaben
  - die Prüfungen (`check.mjs`, `t_seite.cjs`)
  - die Abhängigkeiten zu Punkt 7 (816×624 bleibt) und zum AK-Einbau (`img/enemies` wieder in die Build-Liste)
- **README.md:** In die Plugin-Liste kommt „`WeltSeitenansicht.js`: Seitenansicht im Kampf: Kampfbilder alter Spielstände, Bildschirm-Animationen über der getroffenen Seite.“ Zu den Werkzeugen kommt „`world/t_seite.cjs`: stummer Test der Seitenansicht im Headless-Chrome (alle Gegnergruppen mit Bildern, Animationen, Waffen, alte Spielstände).“
- **CHANGELOG.md:** unter „In Arbeit (v0.2)“ ein Block **Kampf in Seitenansicht**:
  - Die Gruppe steht rechts, die Gegner links. Die Figuren treten vor, schwingen ihre Waffe, zaubern, weichen aus und liegen, wenn sie fallen.
  - Fenn hat ein neues Aussehen.
  - Gegner verdecken die Gruppe nie; Gruppe 52 ist jetzt Wurzeltroll und Waldspinne.
  - Große Zauber erscheinen über der getroffenen Seite.
  - Alte Spielstände funktionieren weiter.
  - Neues Plugin; Prüfungen `check.mjs` und `t_seite.cjs`.

---------------------------------------------------------------------------------------------------
## 4 Aufstellung der Gegner

### 4.1 Geometrie (MV 1.6.2, 816×624)
- Das Statusfenster beginnt bei y 444.
- Figur i hat ihren Fuß bei (600+32i, 280+48i), das Bild ist 64×64, zum Handeln tritt sie 48 px vor. Ihr Bereich ist x 520+32i bis 632+32i, y 216+48i bis 280+48i.
- Gegner haben ihren Bezugspunkt unten in der Mitte, an den x/y der Gruppe. Die Bildgröße steht im PNG-Kopf.
- Gezeichnet wird nach y aufsteigend, weiter unten heißt also vorne; bei gleichem y ist der kleinere Index vorne.

### 4.2 Regeln (umgesetzt in `svAufstellung`, 3.1 d)
- **Fußlinie:**
  - Ein einzelner Gegner steht bei y 410.
  - Mehrere werden gestaffelt: hinten links höher, vorne rechts bei 440, je 48 px Abstand.
  - Große Bilder stehen so tief wie nötig (y mindestens Bildhöhe + 4), höchstens bei 440.
- **Rechts:** nie über x 540 hinaus, und 12 px Abstand zu jedem Figurenbereich in gleicher Höhe.
- **Links:** ab x 16, nebeneinander mit 12 px Lücke; die Gruppe wird um x 264 zentriert, soweit Platz ist.
- Passt es nicht nebeneinander, setzt der Code die Bilder von rechts an die Grenzen und verteilt die Überlappung gleichmäßig.
- Gleiche Bilder ergeben immer gleiche Positionen. Neue Gegner und Gruppen werden automatisch aufgestellt; `check.mjs` und `t_seite.cjs` prüfen das Ergebnis.

### 4.3 Soll-Positionen (x/y je Mitglied, mit Gruppe 52 = [34, 7])
- Wiese 1–5: 1: 207/392 321/440 · 2: 219/392 310/440 · 3: 221/392 321/440 · 4: 264/410 · 5: 207/392 310/440
- Strand 6–9: 6: 192/392 336/440 · 7: 207/392 321/440 · 8: 207/392 336/440 · 9: 150/344 264/392 378/440
- Wald 10–14: 10: 201/392 328/440 · 11: 264/410 · 12: 201/392 371/440 · 13: 210/392 319/440 · 14: 158/392 371/440
- Sumpf 15–18: 15: 203/392 341/440 · 16: 203/392 325/440 · 17: 187/392 376/440 · 18: 87/344 276/392 464/440
- Steppe 19–22: 19: 207/392 317/440 · 20: 207/392 321/440 · 21: 158/344 264/392 370/440 · 22: 264/410
- Wüste 23–26: 23: 200/392 317/440 · 24: 200/392 328/440 · 25: 200/392 321/440 · 26: 264/410
- Berg 27–30: 27: 148/392 376/440 · 28: 264/421 · 29: 227/436 376/440 · 30: 197/392 331/440
- Schnee 31–34: 31: 158/392 371/440 · 32: 158/392 343/440 · 33: 264/419 · 34: 186/392 342/440
- Schatten 35–39: 35: 180/392 344/440 · 36: 264/430 · 37: 122/392 344/440 · 38: 264/422 · 39: 167/392 362/440
- Höhle 40–42: 40: 207/392 321/440 · 41: 207/392 321/440 · 42: 150/344 264/392 378/440
- Bienen 43–46: 43: 264/410 · 44: 207/392 308/440 · 45: 207/392 321/440 · 46: 221/392 308/440
- Gruft 47–49: 47: 165/392 363/440 · 48: 165/392 353/440 · 49: 109/344 262/392 415/440
- Wurzel 50–52: 50: 251/421 479/440 · 51: 201/392 331/440 · 52: 251/421 483/440
- Füllgruppen 53–59: je 264/410
- Bosse 60–67: 60: 221/392 308/440 · 61: 264/410 · 62: 264/419 · 63: 185/392 426/440 · 64: 264/410 · 65: 264/440 · 66: 150/344 264/392 378/440 · 67: 264/410

### 4.4 Sichtbarkeit (geprüft)
- Kein Gegnerbild schneidet einen Figurenbereich, auch wenn alle vier Figuren gleichzeitig vortreten. Alle Bilder liegen im Bild, ihre Unterkante höchstens bei 440.
- **Nach Pixeln** (deckende Pixel, die kein vorderer Gegner verdeckt): 35 zu 75 %, 29 zu 81 %, 37 zu 96 %, 49 zu 99 %, alle anderen zu 100 %.
- **Nach Rechtecken** (so rechnet `check.mjs`): 35 zu 57 %, 29 zu 70 %, 37 zu 77 %, 27 zu 89 %, 49 zu 92 %, alle anderen zu mindestens 97 %.
- **Die alte Gruppe 52 ([34, 34])** käme auf 10 % (Rechteck) bzw. 9 % (Pixel). Deshalb wird sie zu [34, 7].

---------------------------------------------------------------------------------------------------
## 5 Stummer Test `Werkzeuge/world/t_seite.cjs`

### 5.1 Regeln
- Nur im Headless-Chrome über `../karte/renderer.cjs` (`start({ port: 8473, cdp: 9353 })`). Das startet `--headless=new --mute-audio` mit einem Temp-Profil.
  - Niemals Game.exe oder NW.js starten, kein sichtbares Fenster, keine Desktop-Screenshots.
  - `test_windows.cjs` und `build/exe_check.ps1` werden nicht benutzt.
- **Sofort stumm**, wie `t_klang.cjs:120-128`: Vor `Page.navigate` setzt `Page.addScriptToEvaluateOnNewDocument` alle 5 ms `AudioManager.masterVolume = 0`, sobald `AudioManager` existiert. Dazu werden `console.error` und `window.onerror` mitgeschrieben.
- Danach `Emulation.setDeviceMetricsOverride` auf 816×624 und `index.html` laden. Warten auf Scene_Title, `AudioManager.masterVolume = 0` setzen.
- `r.errors` leeren: Die Hilfsseite `__karte.html` des Renderers wirft bekannt einen TypeError (rpg_core.js:5910, ohne pixi-picture); der zählt nicht.
- Bilder nur per CDP `Page.captureScreenshot` der eigenen Headless-Seite.
- Spielstände landen nur im localStorage des Temp-Profils.
- Ausgabe nach `process.argv[2]` oder `os.tmpdir()/owrpg-seitentest`; nichts in `Projekt/`. Ports 8473 und 9353 sind frei; benutzt sind 8461–8464, 8470, 8475, 8479, 8497/8498, 9334–9337, 9341–9345, 9350, 9351, 9355 und 9397.
- Der Test läuft gegen die echten, erzeugten Daten. Zur Laufzeit werden keine Daten verändert, nur Testhaken gesetzt: OK-Taste, Auto-Kampf, Bildzähler.

### 5.2 Hilfen (im Entwurf erprobt)
```js
// Kampf starten; zwischen zwei Gruppen die alte Szene markieren, sonst bleibt goto hängen,
// solange das Kampffenster eine Nachricht zeigt (beobachtet: Gruppe 28/35 zeigte die Bilder der Vorgruppe)
async function kampf(id, erster) {
  await ev(`(function(){ var s = SceneManager._scene; s.__alt = true;
    if (s._messageWindow && $gameMessage.isBusy()) s._messageWindow.terminateMessage();
    BattleManager.setup(${id}, true, false); SceneManager.${erster ? 'push' : 'goto'}(Scene_Battle); return true; })()`);
  return warte(`!SceneManager._scene.__alt && SceneManager._scene instanceof Scene_Battle && SceneManager._sceneStarted
    && $gameTroop._troopId === ${id} && ImageManager.isReady() && $gameMessage.isBusy() && SceneManager._scene._messageWindow.pause`, 20000);
}
// schlimmster Fall: alle Figuren gleichzeitig vorgetreten (im Spiel tritt immer nur eine vor)
`window.__utp = Sprite_Actor.prototype.updateTargetPosition; Sprite_Actor.prototype.updateTargetPosition = function(){};
 SceneManager._scene._spriteset._actorSprites.forEach(function(s){ s._offsetX = -48; s._targetOffsetX = -48; s._movementDuration = 0; }); true`
// danach: Sprite_Actor.prototype.updateTargetPosition = window.__utp;
// Sichtbarkeit nach Pixeln (im Browser; MV 1.6 legt die Leinwand beim Zugriff auf _context an)
`(function(){ var f = SceneManager._scene._spriteset._battleField;
  var info = f.children.filter(function(c){ return c instanceof Sprite_Enemy && c._battler && !c._battler.isHidden(); })   // Zeichenreihenfolge
    .map(function(s){ var b = s.bitmap, w = b.width, h = b.height; return { s: s, w: w, h: h, x0: s.x - w / 2, y0: s.y - h, a: b._context.getImageData(0, 0, w, h).data }; });
  var deckt = function(o, x, y){ var lx = Math.floor(x - o.x0), ly = Math.floor(y - o.y0); return lx >= 0 && ly >= 0 && lx < o.w && ly < o.h && o.a[(ly * o.w + lx) * 4 + 3] > 16; };
  return JSON.stringify(info.map(function(q, i){ var n = 0, frei = 0;
    for (var ly = 0; ly < q.h; ly += 2) for (var lx = 0; lx < q.w; lx += 2) { if (q.a[(ly * q.w + lx) * 4 + 3] <= 16) continue; n++;
      if (!info.slice(i + 1).some(function(o){ return deckt(o, q.x0 + lx, q.y0 + ly); })) frei++; }
    return { name: q.s._battler.name(), anteil: n ? frei / n : 1 }; })); })()`
// Auto-Kampf und OK-Taste wie im Autopiloten (wt_auto.js)
`Game_Actor.prototype.isAutoBattle = function(){ return true; }; window.__ok = 0; window.__bilder = 0;
 var _iu = Input.update; Input.update = function(){ _iu.call(this); if (window.__ok > 0 && --window.__ok === 0) Input._currentState.ok = false; };
 var _sbu = Scene_Battle.prototype.update; Scene_Battle.prototype.update = function(){ _sbu.call(this); window.__bilder++;
   if ($gameMessage.isBusy() && this._messageWindow.pause && window.__ok === 0) { Input._currentState.ok = true; window.__ok = 3; } };`
```
Start auf der Karte:
- `DataManager.setupNewGame(); [5, 2, 3, 4].forEach(id => $gameParty.addActor(id)); $gameSwitches.setValue(16, true)` (Einleitung überspringen), dann `SceneManager.goto(Scene_Map)`.
- Gegen störende Ereignisse während des Tests: `Game_Map.prototype.setupStartingEvent = () => false`.

### 5.3 Prüfungen (Bestehensbedingungen)
- **T1 Daten im Spiel:**
  - `$gameSystem.isSideView()` ist true.
  - Kampfbilder 1–5 sind Actor1_5, Actor3_8, Actor1_3, Actor2_4, Actor3_7; Fenn hat Laufbild und Gesicht Actor3/6.
  - `attackMotions` ist [[0,0],[1,1],[1,2],[1,6],[0,11]].
  - Gruppe 52 hat die Gegner [34, 7].
  - `PluginManager._scripts` enthält `WeltSeitenansicht`.
- **T2 Alte Spielstände:**
  - (a) Echter Weg:
    ```js
    DataManager.setupNewGame(); [5, 2, 3, 4].forEach(id => $gameParty.addActor(id));
    $gameParty.members().forEach(a => { a._battlerName = ''; if (a.actorId() === 5) { a._characterIndex = 2; a._faceIndex = 2; } });   // wie v0.1
    $gameSystem.onBeforeSave(); DataManager.saveGame(1);   // onBeforeSave macht sonst Scene_Save; ohne ihn bricht onAfterLoad ab (BGM null)
    DataManager.setupNewGame(); DataManager.loadGame(1);
    ```
    Danach müssen Kampfbild, Laufbild und Gesicht aller Figuren denen der Datenbank entsprechen, und die Spielfigur muss Actor1/4 zeigen.
  - (b) Ladeweg des Walkthroughs: `DataManager.createGameObjects(); DataManager.extractSaveContents(JsonEx.parse(json)); $gameSystem.onAfterLoad()`. Gleiches Ergebnis wie (a).
  - (c) Im Kampf danach (Gruppe 1) haben alle 4 Figuren-Sprites ein Bild aus `img/sv_actors/` (576×384) und sind sichtbar.
- **T3 Alle 67 Gruppen,** je mit `kampf(id)`:
  - Seitenansicht an.
  - Gegner: Bild-URL ist `img/sv_enemies/<battlerName>.png`, das Bild ist geladen, Breite > 0, Position wie in `$dataTroops`.
  - Figuren: Bilder aus `img/sv_actors/`, 576×384, sichtbar.
  - Kein Gegnerrechteck ragt aus dem Bild (x ≥ 0, y ≥ 0, rechts ≤ 816, unten ≤ 444) oder schneidet einen Figurenbereich (Ruhe und 48 px vor).
  - Sichtbarkeit nach Pixeln mindestens 70 % je Gegner. Soll: 35 bei 75 %, 29 bei 81 %, sonst mindestens 96 %.
  - Bilder `g<id>_ruhe.png` und `g<id>_vor.png` (alle vorgetreten).
- **T4 Bildschirm-Animationen:**
  - Die Liste kommt aus den Daten: Animationen mit `position === 3`, die eine Fähigkeit oder ein Gegenstand nutzt. Soll sind die 13 aus 1.2.
  - Das Ziel richtet sich nach dem Wirkungsbereich des ersten Nutzers: scope 1–6 sind die Gegner der Gruppe 14, 7–10 die Gruppe, 11 der Anwender (Jorin).
  - Ablauf: `startAnimation(id, false, 0)` für alle Ziele, nach 450 ms prüfen.
    - Es gibt genau ein `Sprite_Animation` mit Zellen (`!_duplicated`) und `_weltSeite === true`.
    - Über Gegnern liegt x < 520, über der Gruppe x ≥ 560.
    - Bild `anim_<id>.png`.
  - Gegenprobe: Animation 1 (Hit, nicht „Bildschirm“) auf einen Gegner sitzt am Gegner (x = Gegner-x).
- **T5 Waffen und Posen:**
  - Gruppen [1, 5, 2, 3] und [1, 4, 2, 3], `performAttack()` für alle. Waffenbild: Jorin 2, Fenn 1, Selva 6, Mira 6, Brakka 11. Bewegung: swing, bei Brakka thrust.
  - `addState(1)` ergibt Pose `dead`, `addState(10)` `sleep` mit Symbol 7, `addState(4)` `abnormal` mit Symbol 1.
  - Bild `posen.png`.
- **T6 Ganze Kämpfe:**
  - Alle Figuren auf Stufe 40, Auto-Kampf, `BattleManager.setup(id, true, true)`; mit `canLose = true` endet auch eine Niederlage auf der Karte.
  - Gruppen 3, 29, 52, 65, 67.
  - Bestanden, wenn das Spiel je Kampf nach höchstens 7 min wieder auf Scene_Map ist. Ausgang und Bildzahl werden protokolliert.
  - Probe im Entwurf: 3 Sieg nach 703–746 Bildern, 29 Sieg nach 692–797, 52 Sieg nach 752, 65 Sieg nach 1497–1764, 67 Sieg nach 4621.
- **T7 Fehlerfrei:**
  - keine Seitenfehler (`r.errors` nach dem Laden von index.html, `window.__fehler`)
  - `Graphics._errorShowed === false` (kein „Failed to load“)
  - `SceneManager._stopped` nicht gesetzt
- **T8 Stumm:** am Anfang und am Ende `AudioManager.masterVolume === 0 && WebAudio._masterGainNode.gain.value === 0`.
- **T9 Build-Probe** (Option `--html=<datei>`): Statt `Projekt/index.html` wird die gebaute Einzeldatei per `file://` geladen. Dann laufen T1, T3 (nur Gruppen 1, 18, 52, 65, 67) und T7. Das prüft, dass die eingebetteten WebP-Kampfbilder laden.

### 5.4 Ausgabe
- `ergebnis.json` mit allen Prüfungen, PNG-Bilder und `uebersicht.html` (alle Bilder als Raster, lokal öffnen).
- Konsole: `n/m Prüfungen bestanden in … s. Bilder: <ordner>`. Exit-Code 1, wenn etwas fehlschlägt.
- Laufzeit etwa 6–9 min.

---------------------------------------------------------------------------------------------------
## 6 Walkthrough-Autopilot

- **Der Code bleibt unverändert.** `walkthrough.cjs`, `wt_plan.cjs` und `wt_auto.js` hängen nicht an der Ansicht. Geprüft per Suche: kein `isSideView`, kein `Sprite_Enemy`, kein `battlerName`, keine Koordinaten von Sprites.
  - `wt_auto.js` setzt Auto-Kampf (`isAutoBattle`), zählt Kämpfe in `BattleManager.setup` und drückt OK, wenn eine Kampfnachricht wartet.
  - Das Kampfprotokoll kommt aus `BattleManager.startAction` und `Game_Action.apply`, nicht aus dem Fenster. Das läuft in der Seitenansicht genauso; im Entwurf geprüft mit derselben OK-Logik und fünf ganzen Kämpfen.
- **Fenn** findet der Autopilot über den Ereignisnamen (walkthrough.cjs:449), nicht über das Bild.
- **Kapitelstände** (`--from=N`, `%TEMP%/owrpg-walk/standN.txt`) lädt er über `DataManager.extractSaveContents`. Dort greift `WeltSeitenansicht.js`; auch ältere Stände kämpfen mit sichtbaren Figuren. Der Ordner fehlt derzeit, ein frischer Lauf legt ihn neu an.
- **Was sich ändert:**
  - Jede Aktion hat Vor- und Zurücktreten, daher dauern Kämpfe etwas länger. Im Entwurf gemessen: 3–21 % mehr Kampfbilder, die Werte schwanken durch Zufall.
  - `waitIdle` wartet bis zu 900 s; das reicht weit.
  - In der Aufnahme ist die Seitenansicht zu sehen, und Fenn hat sein neues Aussehen.
- **Aufruf** (stumm: Chrome mit `--mute-audio`; `--test` setzt `masterVolume = 0` und läuft vierfach schnell):
  ```
  cd Werkzeuge/world
  node ../build/build_single.js ../../Builds/Open-World-RPG.html "Open-World-RPG"
  node walkthrough.cjs ../../Builds/Open-World-RPG.html - --test
  ```
  Der Autopilot läuft gegen die gebaute HTML; vorher also neu bauen.
- **Erwartet:**
  - `Durchlauf fertig … Spiel-Fehler: keine`, Titel bis Ende
  - etwa 109 Kämpfe und Endstufe um 20 wie in v0.1. Gruppe 52 bringt 13 % weniger, das macht praktisch keinen Unterschied.

---------------------------------------------------------------------------------------------------
## 7 Reihenfolge und Zusammenarbeit

0. **Abstimmen und neu einlesen:**
   - Klang-Gruppe: ungespeicherte Änderungen in `db.mjs`, `gen_world.mjs`, `check.mjs`, `plugins.js`, `build_single.js`, `CHANGELOG.md`.
   - Story-Gruppe: Fenn auf Actor3/6 in `FACE` und `STORY.GEFAEHRTEN`.
   - Innen- und Tiefe-Gruppe: hängen ebenfalls an `plugins.js` an.
   - Jeweils nur die eigenen Stellen ändern.
1. `Projekt/js/plugins/WeltSeitenansicht.js` anlegen (3.2).
2. `db.mjs` ändern (3.1), dann `cd Werkzeuge/world; node db.mjs`. Es darf kein Fehler kommen; `Troops.json` muss die Positionen aus 4.3 haben, `plugins.js` den Eintrag.
3. `town_plans3.mjs` und `town_plans2.mjs` ändern (3.3), dann `node gen_world.mjs`. In Map020 zeigt Ereignis 25 jetzt Actor3/6.
4. Block in `check.mjs` (3.6), dann `node check.mjs`. Erwartet: `Keine Probleme gefunden.`, auch im Klang-Block.
5. `node reach_game.cjs --welt` wie nach jedem Generatorlauf; erwartet wird keine Änderung.
6. `node t_seite.cjs`: alle Prüfungen bestanden, `uebersicht.html` ansehen.
7. `node t_klang.cjs` muss weiter bestehen (T8 Kampf). Die Seitenansicht berührt keinen Klang.
8. `build_single.js` Z. 37 ändern (3.4). Dann bauen:
   - Handy-HTML in beiden Fassungen (kompakt mit `KLANG=kompakt` und mit Originalklang)
   - den Windows-Ordner
9. `node t_seite.cjs --html=../../Builds/Open-World-RPG.html` (T9).
10. Walkthrough `--test` gegen die neue HTML (Abschnitt 6).
11. Doku (3.8).
    - Die interaktive Karte zeigt die Gruppen samt Mitgliedern (`karte/extract.cjs:342`), also Gruppe 52 mit neuem Namen.
    - Karte und Walkthrough-Video werden wie in STAND.md vorgesehen am Ende von v0.2 neu erzeugt.

In diesem Schritt keine Git-Aktionen. Vor einem späteren Release wie immer den Secret-Guard über alle hochgeladenen Dateien laufen lassen. Die neuen Dateien enthalten keine Schlüssel.

---------------------------------------------------------------------------------------------------
## 8 Entscheidungen des Nutzers (Vorgaben gesetzt)

- **E1 Fenns Aussehen.** Das jetzige Actor3/2 hat kein Kampfbild.
  - **Vorgabe A:** Actor3 Nr. 6, grüne Haare, Kapuze mit Fuchsohren, passt zu „der Sandfuchs“; Kampfbild Actor3_7.
  - **B:** Actor2 Nr. 1, Schurke mit violetten Haaren (Actor2_2).
  - **C:** Actor1 Nr. 5, dunkelrote Haare mit rotem Schal (Actor1_6).
  - Alle drei liegen schon im Projekt und werden sonst nirgends benutzt. Keiner der Texte beschreibt Fenns Aussehen.
  - Vergleichsbild (heute, A, B, C mit Gesicht, Laufbild und Kampfbild): `C:\Users\Administrator\AppData\Local\Temp\claude\bdc49154eb610767\52417e61-7ef4-4fa3-85ae-87c306524aa0\scratchpad\seite\fenn_aussehen.png`
  - Bei B oder C ändern sich `db.mjs` Z. 112, die `A3_(…)`-Aufrufe in 3.3 (dann `A2_(1)` bzw. `A1(5)`) und `FACE.fenn` der Story-Gruppe.
- **E2 Gruppe 52.**
  - **Vorgabe:** [34, 7], Wurzeltroll + Waldspinne. LP 714 werden 624, EP 210 werden 185, Gold 74 wird 65; der Troll ist zu 98 % sichtbar.
  - **Alternative:** [34, 9], Wurzeltroll + Waldwolf. Gleiche Werte wie vorher (der Waldwolf hat dieselben Werte wie der Troll), aber der Troll wäre nur etwa zu 62 % sichtbar. Dann fällt T3 durch (Grenze 70 %), und die Grenze müsste für Gruppe 52 sinken.
  - [34, 8] wäre eine Kopie von Gruppe 50.
- **E3 (optional) SimpleMsgSideView.** Vorgabe: aus (1.3).

---------------------------------------------------------------------------------------------------
## 9 Risiken, Grenzen, Nebenbefunde

- **Befehl 322 später:** Ändert einmal ein Ereignis Figurenbilder (etwa ein Kostüm), setzt das Plugin sie beim Laden zurück. `check.mjs` meldet das. Dann im Plugin nur leere `_battlerName` füllen statt alle Bilder neu zu holen.
- **Neue Gegner oder Gruppen** werden automatisch aufgestellt. Zu große Paare wie zwei Trolle stoppen `db.mjs` nicht, aber `check.mjs` meldet „nur zu x % sichtbar“.
- **Gruppen mit 4 Gegnern** gibt es nicht. Der Code rechnet sie, angesehen sind sie nicht.
- **Punkt 7** (Auflösung) und **AK-Einbau** (`img/enemies`): siehe 1.5 und 1.6.
- **Speichern:** Die Kampfansicht steht nicht im Spielstand. `versionId`-Änderungen anderer Gruppen berühren die Seitenansicht nicht.
- **Nebenbefund** (nicht Teil von Punkt 6): `db.mjs` hat deutsche Texte für die Zustände 1–12, `States.json` hat aber nur 10 Einträge. Die Texte 11 und 12 laufen ins Leere.

---------------------------------------------------------------------------------------------------
## 10 Belege (Temp-Ordner, nicht im Projekt)

Skripte, die gelaufen sind (stumm, Headless-Chrome, Ports 8497/9397):
- Aufstellung: `C:\Users\Administrator\AppData\Local\Temp\claude\bdc49154eb610767\52417e61-7ef4-4fa3-85ae-87c306524aa0\scratchpad\seite\layout.cjs` und `C:\Users\Administrator\AppData\Local\Temp\claude\bdc49154eb610767\52417e61-7ef4-4fa3-85ae-87c306524aa0\scratchpad\seite\pruef.cjs`
- Hauptprobe: `C:\Users\Administrator\AppData\Local\Temp\claude\bdc49154eb610767\52417e61-7ef4-4fa3-85ae-87c306524aa0\scratchpad\seite\sv_pruefung.cjs`
- Animationen, Hintergründe, Waffen: `C:\Users\Administrator\AppData\Local\Temp\claude\bdc49154eb610767\52417e61-7ef4-4fa3-85ae-87c306524aa0\scratchpad\seite\anim_test.cjs`, `C:\Users\Administrator\AppData\Local\Temp\claude\bdc49154eb610767\52417e61-7ef4-4fa3-85ae-87c306524aa0\scratchpad\seite\bb_test.cjs` und `C:\Users\Administrator\AppData\Local\Temp\claude\bdc49154eb610767\52417e61-7ef4-4fa3-85ae-87c306524aa0\scratchpad\seite\waffe_test.cjs`
- Speichern/Laden und Posen: `C:\Users\Administrator\AppData\Local\Temp\claude\bdc49154eb610767\52417e61-7ef4-4fa3-85ae-87c306524aa0\scratchpad\seite\zustand_test.cjs`
- Ganze Kämpfe: `C:\Users\Administrator\AppData\Local\Temp\claude\bdc49154eb610767\52417e61-7ef4-4fa3-85ae-87c306524aa0\scratchpad\seite\kampf_ganz.cjs`
- Code dieser Spezifikation gegen die Proben: `C:\Users\Administrator\AppData\Local\Temp\claude\bdc49154eb610767\52417e61-7ef4-4fa3-85ae-87c306524aa0\scratchpad\seite\spez_code_test.mjs` und `C:\Users\Administrator\AppData\Local\Temp\claude\bdc49154eb610767\52417e61-7ef4-4fa3-85ae-87c306524aa0\scratchpad\seite\check_sim.mjs`
- Plugin-Entwurf, gleich 3.2: `C:\Users\Administrator\AppData\Local\Temp\claude\bdc49154eb610767\52417e61-7ef4-4fa3-85ae-87c306524aa0\scratchpad\seite\WeltSeitenansicht.js`

Ergebnisse:
- Protokoll, alle 67 Gruppen „ok“: `C:\Users\Administrator\AppData\Local\Temp\claude\bdc49154eb610767\52417e61-7ef4-4fa3-85ae-87c306524aa0\scratchpad\seite\out\ergebnis_alle67.txt`
- Übersichtsbilder aller Gruppen: `C:\Users\Administrator\AppData\Local\Temp\claude\bdc49154eb610767\52417e61-7ef4-4fa3-85ae-87c306524aa0\scratchpad\seite\sheet_g1.jpg`, `C:\Users\Administrator\AppData\Local\Temp\claude\bdc49154eb610767\52417e61-7ef4-4fa3-85ae-87c306524aa0\scratchpad\seite\sheet_g2.jpg` und `C:\Users\Administrator\AppData\Local\Temp\claude\bdc49154eb610767\52417e61-7ef4-4fa3-85ae-87c306524aa0\scratchpad\seite\sheet_g3.jpg`
- 16 Kampfhintergründe: `C:\Users\Administrator\AppData\Local\Temp\claude\bdc49154eb610767\52417e61-7ef4-4fa3-85ae-87c306524aa0\scratchpad\seite\sheet_bb.jpg`
- Animationen bei 100 % und 70 %: `C:\Users\Administrator\AppData\Local\Temp\claude\bdc49154eb610767\52417e61-7ef4-4fa3-85ae-87c306524aa0\scratchpad\seite\sheet_anim2.jpg`
- Waffen: `C:\Users\Administrator\AppData\Local\Temp\claude\bdc49154eb610767\52417e61-7ef4-4fa3-85ae-87c306524aa0\scratchpad\seite\out_waffe\waffe_1423.png`
- Posen: `C:\Users\Administrator\AppData\Local\Temp\claude\bdc49154eb610767\52417e61-7ef4-4fa3-85ae-87c306524aa0\scratchpad\seite\out_zustand\zustaende.png`
- Fenns Aussehen: `C:\Users\Administrator\AppData\Local\Temp\claude\bdc49154eb610767\52417e61-7ef4-4fa3-85ae-87c306524aa0\scratchpad\seite\fenn_aussehen.png`


## Betroffene Dateien
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/db.mjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/js/plugins/WeltSeitenansicht.js
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/js/plugins.js
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/town_plans3.mjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/town_plans2.mjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/check.mjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/world/t_seite.cjs
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Werkzeuge/build/build_single.js
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/data/System.json
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/data/Actors.json
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/data/Troops.json
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/data/Map020.json
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/STAND.md
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/README.md
- C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/CHANGELOG.md

## Zu kopierende Ressourcen
- (keine)
