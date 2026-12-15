# Ausarbeitung story 2

_Aus dem Planungsablauf vom 24./25.11.2026 (Workflow wf_cacac79f-234, nur gelesen, nichts geändert). Dient als Grundlage für die Umsetzung von Update v0.2._

SPEZIFIKATION – Update v0.2, Punkt 5: Richtiger Anfang, Zwischenszenen, mehr Story, Spielname
(Blickwinkel: Spielbarkeit zuerst. Grundlage: Code im Repo gelesen, Karten Map018/031/032/035 ausgewertet, Engine-Code rpg_*.js geprüft. Nichts im Projekt geändert.)

====================================================================
0. WAS DER SPIELER ERLEBT (Soll-Ablauf)
====================================================================
1. Titelbild: Spielname (separat gewählt) auf titles1 "Tower1" (grüne Wiese, Turm am Horizont, wirbelnder Himmel) statt "Castle"; optional kleiner Untertitel.
2. "Neues Spiel": Start in Jorins Elternhaus (Map035). Prolog "Der Traum": Bildschirm schwarz, die Weltkarte blendet ein, sechs farbige Punkte (die sechs Völker), ein dunkler Punkt (Schattenturm), die Karte wird grau (Graufäule), Morvaks Stimme, weißer Blitz. Jorin wacht neben dem Bett auf (Morgenlicht), Mutter Elsa kommt zu ihm, kurzes Gespräch mit Gesichtern, dann "Ziel" und Steuerungshinweis. Lesezeit ca. 45 s, Autopilot ca. 70 s bei 1x. Jederzeit überspringbar.
3. Älteste Berta (Map032): Auftrag als Szene (Jorin antwortet, Morvak bekommt Namen, Karte mit den sechs Völkern). Nach der Bienenhöhle reagiert Berta (Bericht, +2 Phönixfedern). Danach Hinweise mit Ziel und Tipp. Nach dem Ende eigener Satz.
4. Gefährten: Jorin antwortet mit eigener Zeile (Gesicht). Mira nennt Bente und das Schiff.
5. Ortsälteste (Eiba, Varga, Leyla, Brakwa, Torvald) danken nach "ihrem" Boss, je ein kleines Geschenk.
6. Siegel 1, 3, 5: Morvaks Stimme (kurz, mit Gefährten-Satz). Siegel 6: die Siegel leuchten, Ziel Schattenturm.
7. Turmtor: einmalige Szene (Siegel schweben ins Tor, Gefährten-Sätze), danach öffnet es sofort (Schalter 9 wird endlich benutzt).
8. Morvak: Gespräch vor und nach dem Kampf. Dann Fest im Gasthaus "Zur Linde" (Map031) mit Berta, Elsa und allen Gefährten in der Gruppe, Geschenk Morgenklinge (Waffe 17, bisher unbenutzt), Abspann als Lauftext, "Ende – du kannst weiterspielen".
9. Gegenstand Weltkarte zeigt zusätzlich "Ziel:" und einen Tipp (ersetzt die Tasten-Warteschleife, die den Autopiloten blockierte).
Alle Szenen: Kinobalken oben/unten, Hinweis oben rechts "Enter halten: schneller · Esc 2×: überspringen" (Handy: "Halten: schneller · Zwei Finger 2×: überspringen"). Enter halten beschleunigt Ereignisse (MV-Standard Scene_Map.isFastForward).

====================================================================
1. VERBINDLICHE REGELN FÜR JEDE SZENE
====================================================================
R1 Ort: Szenen nur in Innenräumen/Dungeons (Map035 Elternhaus, Map032 Älteste, Map031 Gasthaus, Map300–307) oder als einmalige Aktion an festen Welt-Ereignissen (Turmtor Map009 ev1 @187,66 = 24 Felder vom Kernrand, keine Randkopie; Gefährten). KEINE neuen Autostart-Ereignisse in der Welt, keine Berührungs-Auslöser an Wegen, kein Karten-Scrollen (204), keine Spieler-Wege (205 auf -1) in der Welt.
R2 Abschnitt (überspringbar) = Kommentar "<Szene>" (Code 108) bis Sprungmarke "Szenenende" (Code 118). Beide gleiche Einrückung, dazwischen kein Befehl mit kleinerer Einrückung. Mehrere Abschnitte je Liste erlaubt.
R3 Im Abschnitt nur Darstellung: 101/401, 105/405, 108, 111/411/412 (nur um Text auszuwählen), 203, 205 (immer skippable), 211, 212, 213, 216, 217, 221–225, 230–236, 241–246, 249, 250, 355/655 (nur lesend oder Darstellung). VERBOTEN im Abschnitt: 102 103 104 117 121–129 201 202 206 301–303 311–322 324 325 351–354. Alles, was den Spielstand ändert (Gegenstände, Gold, Schalter, Ortswechsel, Kampf, Gruppe), steht NACH der Marke. Dann ergibt Überspringen genau denselben Endzustand wie Zuschauen.
R4 Direkt nach der Marke: E.aufraeumen(...) und jede in der Szene bewegte Figur per 203 auf ihren Endplatz.
R5 Kurz: höchstens 8 Textboxen je Abschnitt (Prolog 10), eine Aussage je Box. Breite: 55 Zeichen ohne Gesicht, 43 mit Gesicht (gemessen: M+ 1m 28 px = 14 px je Zeichen, Innenbreite 780, mit Gesicht ab x 168). Der Generator bricht um und bricht bei Überlänge ab. Steuerzeichen im JS-String doppelt: '\\C[6]', '\\V[1]'.
R6 Auswahlen nur außerhalb von Abschnitten; Option 0 führt die Geschichte weiter (Autopilot wählt ohne Vorgabe 0).
R7 Nicht benutzen: 104 (hängt im Autopiloten, geprüft), eigene Tasten-Warteschleifen, 354 Titelbild, 353 Game Over, Filme, 322/133/140/282/284 (Build sammelt deren Dateien nicht).
R8 Bild-IDs 3–20 (1/2 gehören der Weltkarte). Bilder liegen unter der Blende (rpg_sprites.js:2138-2141): wenn Bilder sichtbar bleiben sollen, Schwarz per Tönung (223 [-255,-255,-255,0], 0 Bilder; Tönung wirkt nur auf _baseSprite, nicht auf Bilder), nie per 221.
R9 Fortschritt nur über globale Schalter/Variablen; Selbstschalter nur auf Innenraum-Ereignissen. Gefährten in Szenen nie entfernen/neu aufnehmen (129 initialisiert immer). Darsteller (Figuren nur für eine Szene) sind eigene Ereignisse mit Seiten nach Schaltern, nicht 214 löschen.
R10 Musik: Szenen ändern höchstens BGM (vorher 243 "merken", vor dem Abschnitt), BGS, SE, ME. Danach E.aufraeumen({musik:'zurueck'|'karte', ton:true}) → 244 bzw. Ausblenden, dann $gameMap.autoplay().
R11 Generator: Story-Code ruft nie P.r() auf, ändert keine Kacheln, keine Haus- oder Figurenpositionen (Dorf-Zufall bleibt gleich).
R12 Kacheln: Es werden KEINE Kacheln geändert. Relevante vorhandene: Map035 Bett B(84)/B(92) an x=1, y=2–3 (interiors.mjs north2(1,…)), Gasthaus-Tische B(96) mit Stühlen B(104) bei (5,9),(10,9),(14,9),(9,6), Teppich A(27); Turmtor C(119)/C(127) auf Fels A(119)/Wand A(127) (content.mjs:54-61).

====================================================================
2. NUMMERN (ids.mjs, db.mjs)
====================================================================
Schalter (Namen aus ids.mjs → db.mjs:27):
 1 auftrag (wird jetzt von AE 3 gelesen) · 2–8 Bosse (unverändert) · 9 turmOffen (NEU benutzt: Turmtor-Szene gesehen, Tor öffnet danach sofort) · 10 endBoss · 11–14 Gefährten · 15 boot · 16 intro (= Prolog fertig; Name/ID bleibt, weil compare_game.cjs:18 und test_windows.cjs:30 ihn setzen) · 17 epilog (NEU, gesetzt nach Morvak vor dem Ortswechsel) · 18 epilogFertig (NEU). Frei: 19–100.
Variablen: 1 Siegel · 2 Geheimnisse · 3 Diebesgut (nur Name, AE 30) · 4 Ziel (Text) · 5 Tipp (Text). MV-Variablen dürfen Text enthalten; \V[4] zeigt ihn (convertEscapeCharacters). Frei: 6–50.
Allgemeine Ereignisse: 1 Weltkarte (geändert) · 2 Siegelfund (neu) · 3 Ziel (neu, ein Skript) · 4 Turmtor (neu) · 30 Stehlen (Escape-Fehler behoben: 'Fenn hat \\V[3] Gold stibitzt!').
Bilder: 1 Weltkarte, 2 Markierung (nur AE 1) · 3 Karte in Szenen · 4–9 Völker-Punkte · 10 Turm-Punkt · 11 Szene_Vignette · 12 Szene_Wolken · 13 Szene_Licht · 14–20 frei.
Gesichter (= Figurbild, geprüft): Jorin Actor1:4, Selva Actor3:7, Brakka Actor1:2, Mira Actor2:3, Fenn Actor3:2, Mutter Elsa People1:5, Älteste Berta People1:7, Morvak Evil:5 (gerüsteter Ritter = Figur Evil/5 des Bosses). Morvaks STIMME ohne Gesicht in \C[31] (#c080ff). Namen \C[6], Gegenstände \C[3] (wie bisher).
System.json: versionId fest = 2002 (v0.2). Folge: alte Spielstände laden ihre aktuelle Karte neu (Scene_Load.reloadMapIfUpdated, rpg_scenes.js:1783) und sehen neue Ereignisse.
ids.mjs neu: SW.epilog=17, SW.epilogFertig=18; VAR.diebesgut=3, VAR.ziel=4, VAR.tipp=5; export const CE = { weltkarte:1, siegel:2, ziel:3, turmtor:4, stehlen:30 }; export const PIC = { karte:3, voelker:4, turm:10, vignette:11, wolken:12, licht:13, bis:20 }.

====================================================================
3. PLUGIN Projekt/js/plugins/WeltSzene.js (neu) – vollständiger Entwurf (ES5)
====================================================================
//=============================================================================
// WeltSzene.js
//=============================================================================
/*:
 * @plugindesc Zwischenszenen: überspringen (Esc 2×), Kinobalken, Figuren warten; Untertitel; alte Spielstände.
 * @author Open-World-RPG
 * @param Balken
 * @desc Schwarze Balken oben und unten, solange eine Szene läuft (true/false).
 * @default true
 * @param Untertitel
 * @desc Kleinere zweite Zeile unter dem Spielnamen auf dem Titelbild. Leer = keine.
 * @default
 * @param AlteTitel
 * @desc Frühere Spielnamen, mit | getrennt. Spielstände mit diesen Namen bleiben im Browser ladbar.
 * @default Open-World-RPG
 * @help
 * Szene = Abschnitt einer Ereignisliste vom Kommentar <Szene> bis zur
 * Sprungmarke "Szenenende" (gleiche Einrückung). Im Abschnitt nur Darstellung,
 * alles, was den Spielstand ändert, steht nach der Marke.
 * Esc / Rechtsklick / Zwei-Finger-Tipp zweimal innerhalb 1,5 s: Sprung zur Marke.
 * Für andere Plugins und Tests:
 *   WeltSzene.laeuft()           true, solange eine Szene läuft (z. B. Musik nicht wechseln)
 *   WeltSzene.nachSzene.push(f)  f() läuft, sobald eine Szene endet oder übersprungen wurde
 *   WeltSzene.ueberspringen()    springt sofort zur Marke (Tests), liefert true/false
 *   WeltSzene.stats              { szenen, spruenge }
 */
var WeltSzene = WeltSzene || {};
(function() {
    'use strict';
    var P = PluginManager.parameters('WeltSzene');
    var BALKEN = String(P['Balken'] || 'true') !== 'false';
    var UNTERTITEL = String(P['Untertitel'] || '');
    var ALT = String(P['AlteTitel'] || '').split('|').map(function(s) { return s.trim(); }).filter(Boolean);
    var START = '<Szene>', MARKE = 'Szenenende', HOEHE = 40, FRIST = 90;
    var aktivIt = null, warAktiv = false, scharf = 0;
    WeltSzene.nachSzene = WeltSzene.nachSzene || [];
    WeltSzene.stats = { szenen: 0, spruenge: 0 };

    function tiefster() {
        var it = window.$gameMap && $gameMap._interpreter;
        if (!it || !it.isRunning()) return null;
        while (it._childInterpreter && it._childInterpreter.isRunning()) it = it._childInterpreter;
        return it;
    }
    // Index der Marke, wenn der aktuelle Befehl in einem Abschnitt liegt, sonst -1
    function markeVon(it) {
        var list = it._list; if (!list || !list.length) return -1;
        var i = Math.min(it._index, list.length - 1), k, c;
        for (k = i; k >= 0; k--) {
            c = list[k];
            if (k < i && c.code === 118 && c.parameters[0] === MARKE) return -1;
            if (c.code === 108 && c.parameters[0] === START) break;
        }
        if (k < 0) return -1;
        for (k = i; k < list.length; k++) { c = list[k]; if (c.code === 118 && c.parameters[0] === MARKE) return k; }
        return -1;
    }
    WeltSzene.aktiv = function() { var it = tiefster(); return it && markeVon(it) >= 0 ? it : null; };
    WeltSzene.laeuft = function() { return !!aktivIt; };

    WeltSzene.ueberspringen = function() {
        var it = WeltSzene.aktiv(); if (!it) return false;
        if ($gamePlayer.isTransferring() || SceneManager.isSceneChanging()) return false;
        if ($gameMessage.isChoice() || $gameMessage.isNumberInput() || $gameMessage.isItemChoice()) return false;
        var s = SceneManager._scene, mw = s && s._messageWindow, sw = s && s._scrollTextWindow;
        if (mw && mw.isAnySubWindowActive()) return false;
        var ziel = markeVon(it); if (ziel < 0) return false;
        if (mw) { mw._textState = null; mw.pause = false; mw._showFast = false; mw._lineShowFast = false;
            mw._pauseSkip = false; mw._waitCount = 0; mw._faceBitmap = null; mw.close(); mw._goldWindow.close(); }
        if (sw && sw._text) sw.terminateMessage();
        $gameMessage.clear();
        $gameMap.events().forEach(function(ev) {
            if (!ev.isMoveRouteForcing()) return;
            ev._moveRouteForcing = false; ev.restoreMoveRoute(); ev._waitCount = 0;
            ev.setOpacity(255); ev.setTransparent(false); ev.setBlendMode(0);
            ev._pageIndex = -2; ev.refresh();            // Seite neu einlesen: Durchgehen, Tempo, Bild
        });
        if ($gamePlayer.isMoveRouteForcing()) { $gamePlayer._moveRouteForcing = false; $gamePlayer.restoreMoveRoute(); $gamePlayer._waitCount = 0; }
        $gamePlayer.setThrough(false); $gamePlayer.setMoveSpeed(4); $gamePlayer.setOpacity(255); $gamePlayer.setDirectionFix(false);
        $gameMap._scrollRest = 0;
        it._childInterpreter = null; it._waitCount = 0; it._waitMode = '';
        it.jumpTo(ziel);
        WeltSzene.stats.spruenge++;
        return true;
    };

    var _update = Scene_Map.prototype.update;
    Scene_Map.prototype.update = function() {
        aktivIt = WeltSzene.aktiv();
        if (aktivIt && (Input.isTriggered('cancel') || TouchInput.isCancelled())) {
            if (scharf > 0) { scharf = 0; if (WeltSzene.ueberspringen()) aktivIt = null; }
            else scharf = FRIST;
            Input.clear(); TouchInput.clear();          // Esc blättert in Szenen keinen Text weiter
        } else if (scharf > 0) scharf--;
        if (aktivIt && !warAktiv) WeltSzene.stats.szenen++;
        if (!aktivIt && warAktiv) WeltSzene.nachSzene.forEach(function(f) { try { f(); } catch (e) { console.error(e); } });
        warAktiv = !!aktivIt;
        _update.call(this);
        if (this._weltSzene) this._weltSzene.zeige(!!aktivIt, scharf > 0);
    };
    var _term = Scene_Map.prototype.terminate;
    Scene_Map.prototype.terminate = function() { _term.call(this); aktivIt = null; scharf = 0; };
    // In Szenen bleiben Figuren, Tiere und Gegner stehen (erzwungene Wege laufen weiter)
    var _usm = Game_Event.prototype.updateSelfMovement;
    Game_Event.prototype.updateSelfMovement = function() { if (aktivIt) return; _usm.call(this); };

    function Sprite_WeltSzene() { this.initialize.apply(this, arguments); }
    Sprite_WeltSzene.prototype = Object.create(Sprite.prototype);
    Sprite_WeltSzene.prototype.constructor = Sprite_WeltSzene;
    Sprite_WeltSzene.prototype.initialize = function() {
        Sprite.prototype.initialize.call(this);
        var w = Graphics.width;
        this._oben = new Sprite(new Bitmap(w, HOEHE)); this._oben.bitmap.fillAll('black');
        this._unten = new Sprite(new Bitmap(w, HOEHE)); this._unten.bitmap.fillAll('black');
        this._hinweis = new Sprite(new Bitmap(w, 32));
        this.addChild(this._oben); this.addChild(this._unten); this.addChild(this._hinweis);
        this._t = 0; this._stand = null; this.zeige(false, false);
    };
    Sprite_WeltSzene.prototype.zeige = function(an, sch) {
        this._t = an ? Math.min(1, this._t + 1 / 15) : Math.max(0, this._t - 1 / 15);
        var b = BALKEN ? Math.round(HOEHE * this._t) : 0;
        this._oben.y = b - HOEHE; this._unten.y = Graphics.height - b;
        this._oben.visible = this._unten.visible = b > 0;
        if (this._stand !== sch) { this._stand = sch; this.zeichne(sch); }
        this._hinweis.opacity = Math.round((sch ? 255 : 170) * this._t);
    };
    Sprite_WeltSzene.prototype.zeichne = function(sch) {
        var bm = this._hinweis.bitmap, touch = Utils.isMobileDevice();
        bm.clear(); bm.fontSize = 18; bm.outlineWidth = 3; bm.textColor = sch ? '#ffffa0' : '#ffffff';
        var t = sch ? (touch ? 'Nochmal mit zwei Fingern tippen: überspringen' : 'Nochmal Esc: Szene überspringen')
                    : (touch ? 'Halten: schneller · Zwei Finger 2×: überspringen' : 'Enter halten: schneller · Esc 2×: überspringen');
        bm.drawText(t, 0, 6, Graphics.width - 16, 24, 'right');
    };
    var _cdo = Scene_Map.prototype.createDisplayObjects;
    Scene_Map.prototype.createDisplayObjects = function() {
        _cdo.call(this);
        this._weltSzene = new Sprite_WeltSzene();
        this._spriteset.addChild(this._weltSzene);     // über Bildern und Blende, unter den Textfenstern
    };
    if (UNTERTITEL) {
        var _dgt = Scene_Title.prototype.drawGameTitle;
        Scene_Title.prototype.drawGameTitle = function() {
            _dgt.call(this);
            var bm = this._gameTitleSprite.bitmap; bm.fontSize = 32; bm.outlineWidth = 6;
            bm.drawText(UNTERTITEL, 20, Graphics.height / 4 + 64, Graphics.width - 40, 40, 'center');
        };
    }
    if (ALT.length) {
        var _itgf = DataManager.isThisGameFile;
        DataManager.isThisGameFile = function(id) {
            if (_itgf.call(this, id)) return true;
            if (StorageManager.isLocalMode()) return false;
            var g = this.loadGlobalInfo(), f = g && g[id];
            return !!f && f.globalId === this._globalId && ALT.indexOf(f.title) >= 0;
        };
    }
})();

Eintrag in Projekt/js/plugins.js (nur ergänzen, Datei nicht neu schreiben – die Musik-Gruppe trägt dort WeltKlang ein; Reihenfolge egal):
{"name":"WeltSzene","status":true,"description":"Zwischenszenen überspringen, Kinobalken, Untertitel","parameters":{"Balken":"true","Untertitel":"","AlteTitel":"Open-World-RPG"}}
Hinweise: Hooks berühren WeltNahtlos nicht (das hängt an updateMain/start). Overlay hängt am Spriteset, wird bei jedem Kartenaufbau neu erzeugt. Kosten je Bild: eine Rückwärts-/Vorwärtssuche in der laufenden Liste (< 400 Befehle).

====================================================================
4. events.mjs – neue und geänderte Bausteine (Werkzeuge/world/events.mjs)
====================================================================
Vor dem Anlegen von bgs/fadeoutBgs/fadeoutBgm/musikMerken/musikZurueck prüfen (grep "code: 245", "code: 242", "code: 243"), ob die Musik-Gruppe sie schon angelegt hat; dann deren Namen benutzen.

// Textbreite
export const BREITE = { ohne: 55, gesicht: 43 };
const STEUER = /\\[A-Za-z]+\[\d+\]|\\[.|!><^{}$]/g;
export const sichtbar = s => String(s).replace(STEUER, '').length;
export function umbrechen(absatz, breite) { const out = []; let z = '';
  for (const w of String(absatz).split(/\s+/).filter(Boolean)) { const k = z ? z + ' ' + w : w;
    if (sichtbar(k) <= breite) { z = k; continue; } if (!z) throw new Error(`Wort zu lang (${breite}): ${w}`); out.push(z); z = w; }
  if (z) out.push(z); return out; }
const NAMENSZEILE = /^\\C\[6\][^\\]*:\\C\[0\]$/;
// text(): Signatur bleibt (lines, face, pos), neu optional bg. Zu lange Zeilen werden umbrochen (behebt alle 56 heute zu breiten Zeilen,
// z. B. Heiler-Text house_content.mjs:73). Wird eine Box voll, beginnt die nächste wieder mit der Namenszeile. Leere Zeilen bleiben.
export function text(lines, face = null, pos = 2, bg = 0) {
  if (typeof lines === 'string') lines = lines.split('\n');
  const breite = face ? BREITE.gesicht : BREITE.ohne, name = lines.length && NAMENSZEILE.test(lines[0]) ? lines[0] : null;
  const rest = (name ? lines.slice(1) : lines).flatMap(l => l === '' ? [''] : umbrechen(l, breite)); if (!rest.length) rest.push('');
  const proBox = name ? 3 : 4, out = [];
  for (let i = 0; i < rest.length; i += proBox) { out.push({ code: 101, params: [face ? face.name : '', face ? face.index : 0, bg, pos] });
    for (const l of [...(name ? [name] : []), ...rest.slice(i, i + proBox)]) out.push({ code: 401, params: [l] }); }
  return out; }
// say(): Figur spricht; jeder Absatz = eine Box (Namenszeile + höchstens 3 Zeilen), sonst Fehler beim Erzeugen. Ersetzt das unbenutzte alte say.
export function say(who, face, absaetze, { bg = 0, pos = 2 } = {}) { const out = [], b = face ? BREITE.gesicht : BREITE.ohne;
  for (const a of [].concat(absaetze)) { const z = umbrechen(a, b); if (z.length > 3) throw new Error(`Absatz zu lang für ${who}: ${a}`);
    out.push({ code: 101, params: [face ? face.name : '', face ? face.index : 0, bg, pos] });
    for (const l of [`\\C[6]${who}:\\C[0]`, ...z]) out.push({ code: 401, params: [l] }); } return out; }
// narrate(): Erzähltext ohne Namen, Standard abgedunkelter Hintergrund (1) unten; je Absatz höchstens 4 Zeilen à 55.
export function narrate(absaetze, { bg = 1, pos = 2 } = {}) { /* wie say ohne Namenszeile, Grenze 4 Zeilen, Breite 55 */ }
export const scrollText = (zeilen, speed = 3, noFast = false) => [{ code: 105, params: [speed, noFast] }, ...zeilen.map(l => ({ code: 405, params: [l] }))];
export const mittig = zeilen => zeilen.map(l => ' '.repeat(Math.max(0, Math.floor((BREITE.ohne - sichtbar(l)) / 2))) + l);  // Lauftext zentrieren (Monospace)
// Ablauf
export const label = name => ({ code: 118, params: [name] });
export const jumpTo = name => ({ code: 119, params: [name] });
export const commonEvent = id => ({ code: 117, params: [id] });
export const szeneStart = () => ({ code: 108, params: ['<Szene>'] });
export const szeneEnde = () => label('Szenenende');
export const listOf = cmds => [...indentList(cmds), { code: 0, indent: 0, parameters: [] }];    // für Allgemeine Ereignisse
// script(): mehrzeilig erlaubt (355 + 655); einzeilig weiterhin EIN Objekt (kompatibel)
export const script = js => { const [a, ...b] = String(js).split('\n'); const f = { code: 355, params: [a] }; return b.length ? [f, ...b.map(l => ({ code: 655, params: [l] }))] : f; };
// Bilder (params[1] von 232 ist 0 statt null, sonst meldet check.mjs "null")
export const showPic = (id, name, { origin = 0, x = 0, y = 0, sx = 100, sy = 100, opacity = 255, blend = 0 } = {}) => ({ code: 231, params: [id, name, origin, 0, x, y, sx, sy, opacity, blend] });
export const movePic = (id, { origin = 0, x = 0, y = 0, sx = 100, sy = 100, opacity = 255, blend = 0 } = {}, frames = 30, wait = true) => ({ code: 232, params: [id, 0, origin, 0, x, y, sx, sy, opacity, blend, frames, wait] });
export const tintPic = (id, tone, frames = 0, wait = false) => ({ code: 234, params: [id, tone, frames, wait] });
export const erasePic = id => ({ code: 235, params: [id] });
export const erasePics = (von, bis) => Array.from({ length: bis - von + 1 }, (_, k) => erasePic(von + k));
// Bildschirm (tint bekommt optional wait, Standard wie bisher true)
export const tint = (r, g, b, gray, frames = 30, wait = true) => ({ code: 223, params: [[r, g, b, gray], frames, wait] });
export const flash = (r, g, b, a, frames = 30, wait = true) => ({ code: 224, params: [[r, g, b, a], frames, wait] });
export const shake = (power, speed, frames, wait = true) => ({ code: 225, params: [power, speed, frames, wait] });
export const weather = (type, power, frames = 0, wait = false) => ({ code: 236, params: [type, power, frames, wait] });
// Figuren (Weg-Befehle OHNE "indent"-Feld, sonst meldet check.mjs null; keine 505-Zeilen nötig)
const schritte = code => n => Array.from({ length: n }, () => ({ code, parameters: [] }));
export const R = { down: schritte(1), left: schritte(2), right: schritte(3), up: schritte(4),
  turn: d => ({ code: { 2: 16, 4: 17, 6: 18, 8: 19 }[d], parameters: [] }), toward: () => ({ code: 25, parameters: [] }),
  wait: f => ({ code: 15, parameters: [f] }), speed: s => ({ code: 29, parameters: [s] }),
  through: on => ({ code: on ? 37 : 38, parameters: [] }), transparent: on => ({ code: on ? 39 : 40, parameters: [] }),
  jump: (x, y) => ({ code: 14, parameters: [x, y] }), se: (name, volume = 80) => ({ code: 44, parameters: [{ name, volume, pitch: 100, pan: 0 }] }) };
export const route = (target, steps, { wait = true, repeat = false, skippable = true } = {}) =>
  ({ code: 205, params: [target, { list: [...steps.flat(), { code: 0, parameters: [] }], repeat, skippable, wait }] });   // target: -1 Spieler, 0 dieses Ereignis, n Ereignis-ID
export const setEventPos = (id, x, y, dir = 0) => ({ code: 203, params: [id, 0, x, y, dir] });
export const playerTransparent = on => ({ code: 211, params: [on ? 0 : 1] });
export const followers = show => ({ code: 216, params: [show ? 0 : 1] });
export const gather = () => ({ code: 217, params: [] });
// Ton
export const bgs = (name, vol = 80, pitch = 100) => ({ code: 245, params: [{ name, volume: vol, pitch, pan: 0 }] });
export const fadeoutBgs = sec => ({ code: 246, params: [sec] });
export const fadeoutBgm = sec => ({ code: 242, params: [sec] });
export const musikMerken = () => ({ code: 243, params: [] });
export const musikZurueck = () => ({ code: 244, params: [] });
// Aufräumen nach jeder Szene (ein Skript, läuft auch nach dem Überspringen)
export function aufraeumen({ bildschirm = true, bilder = true, spieler = true, begleiter = true, musik = false, ton = false } = {}) {
  const js = [];
  if (bilder) js.push('for (var i = 3; i <= 20; i++) $gameScreen.erasePicture(i);');
  if (bildschirm) js.push('$gameScreen.startTint([0, 0, 0, 0], 30); $gameScreen.clearFlash(); $gameScreen.clearShake(); $gameScreen.clearWeather();',
    'if ($gameScreen.brightness() < 255) $gameScreen.startFadeIn(30);');      // NICHT startShake(0,..): bleibt sonst verschoben stehen
  if (spieler) js.push('$gamePlayer.setTransparent(false);');
  if (begleiter) js.push('$gamePlayer.showFollowers(); $gamePlayer.refresh();');
  if (musik === 'zurueck') js.push('$gameSystem.replayBgm();');
  if (musik === 'karte') js.push('AudioManager.fadeOutBgm(2);');
  if (ton) js.push('AudioManager.fadeOutBgs(1);');
  if (musik || ton) js.push('$gameMap.autoplay();');
  return script(js.join('\n')); }

====================================================================
5. NEUES MODUL Werkzeuge/world/story.mjs (alle Story-Texte und Szenen an einem Ort)
====================================================================
Importiert nur events.mjs, ids.mjs, fs (für ../spielname.json). Keine Welt-Module (wird auch von db.mjs geladen). Exporte:
- FACE = { jorin:{name:'Actor1',index:4}, selva:{name:'Actor3',index:7}, brakka:{name:'Actor1',index:2}, mira:{name:'Actor2',index:3}, fenn:{name:'Actor3',index:2}, elsa:{name:'People1',index:5}, berta:{name:'People1',index:7}, morvak:{name:'Evil',index:5} }.
- richtung(dx, dy): ['östlich','nordöstlich','nördlich','nordwestlich','westlich','südwestlich','südlich','südöstlich'][((Math.round(Math.atan2(-dy, dx)/(Math.PI/4)) % 8) + 8) % 8].
- kartenMarken(ctx): Weltkarte als Bild 3 mit Ursprung Mitte (408,250) und 75 % → 450×450 von (183,25) bis (633,475); Feld (mx,my inkl. Rand R) → x = round(183 + mx*0.439453125), y = round(25 + my*0.439453125). Völker in Siegel-Reihenfolge mit Ton für 234: Sylvenheim (Wald) [-150,60,-150,0], Felsenhall (Berg) [0,0,0,255], Oase Sahir (Sand) [25,90,-120,0], Moorwinkel (Moor) [-110,-20,-60,60], Frostwacht (Frost) [-200,60,200,0], Möwenkap (Meer) [-200,110,120,0]; Turm = ctx.dungeons 'Schattenturm', Ton [-68,-136,68,68], Größe 160 %. Fehlt ein Ort: Fehler werfen. (Gemessene Weltlage: Lindenfeld 425,744; Sylvenheim 202,469; Felsenhall 514,398; Oase Sahir 812,641; Moorwinkel 217,795; Frostwacht 300,153; Möwenkap 694,833; Schattenturm 775,254; alle Punkte liegen im 450er-Bild und außerhalb des Textfensters ab y 444.)
- zielMeldung() = [E.commonEvent(CE.ziel), ...E.text(['\\C[6]Ziel:\\C[0] \\V[4]', '\\V[5]'])]  (nie mit Gesicht, weil \V bis 55 Zeichen lang sein kann).
- prolog({ elsaId, richtung, karte }) → Ereignis (6.2); bertaSeiten({ karte }) → Seiten (6.3); GEFAEHRTEN (6.4); AELTESTE (6.5); epilog(H) (6.9); morvakVorher(), morvakNachher(ziel) (6.8); turmtorListe(mapId, x, y) (6.7); commonEvents() → {1,2,3,4} (6.6, 6.7, 6.10); ABSPANN (6.9); pruefeRichtungen(ctx) (Abschnitt 7, content.mjs).
- Beim Laden prüfen: alle TIPPS ≤ 55 Zeichen, alle Ziele ≤ 49 (wegen "Ziel: "), sonst throw.

====================================================================
6. SZENEN IM DETAIL (Texte sind Absätze; say/narrate brechen um und prüfen)
====================================================================
6.1 TITEL
db.mjs: sys.title1Name = 'Tower1' (Vorschlag, mit dem Namen final entscheiden; Alternativen Plain, Gates), sys.title2Name = ''; sys.gameTitle aus spielname.json; Titelmusik bleibt (Musik-Gruppe). Untertitel über Plugin-Parameter (Abschnitt 8). assets.js nimmt nur das eingestellte Titelbild mit (bereits so).

6.2 PROLOG "DER TRAUM" – Map035 "Lindenfeld: Jorins Elternhaus" (13×10)
Gemessenes Raster (# gesperrt, E Elsa, A Ausgang):
  y3 ###..#..#####   y4 #...........#   y5 #.......E...#   y6 #.....#.....#   y7/8 ##.........##   y9 ######A######
Start (System.json): Map035 (1,4) = Feld unter dem Bett, Blick nach unten. Elsa = Ereignis aus P.roomNpc(home,'npc',…) an (8,5) (ID zur Erzeugungszeit bekannt).
Ereignis "Prolog" an (10,8) (begehbar, stört nicht), Seite 1: trigger 3, priority 0, ohne Bild; Seite 2: Bedingung Schalter 16, priority 0, leer.
Liste Seite 1:
  E.script('$gameScreen.startTint([-255, -255, -255, 0], 0);')     // sofort schwarz; die Szenen-Einblende beim Kartenstart verdeckt das erste Bild
  E.musikMerken()
  E.szeneStart()
  E.bgs('Darkness', 40)
  E.showPic(3,'Weltkarte',{origin:1,x:408,y:250,sx:75,sy:75,opacity:0}); E.showPic(11,'Szene_Vignette',{origin:1,x:408,y:250,sx:300,sy:300,opacity:0})
  E.movePic(3,{origin:1,x:408,y:250,sx:75,sy:75,opacity:255},60,false); E.movePic(11,{origin:1,x:408,y:250,sx:300,sy:300,opacity:255},60,true)
  narrate 'Vor dreihundert Jahren schlossen die sechs Völker einen Bund.'
  je Volk k=0..5: E.showPic(4+k,'Markierung',{origin:1,x,y}), E.tintPic(4+k, ton, 0), E.se('Bell3',40), E.wait(10)
  narrate 'Mit sechs Siegeln sperrten sie den Schattenweber in seinen Turm. Seitdem hütet jedes Volk ein Siegel.'
  E.showPic(10,'Markierung',{origin:1,x:turm.x,y:turm.y,sx:160,sy:160}); E.tintPic(10,[-68,-136,68,68],0); E.se('Darkness1',60)
  (Kann) E.showPic(12,'Szene_Wolken',{x:0,y:-96,opacity:0}); E.movePic(12,{x:-810,y:-96,opacity:150},600,false)
  E.tintPic(3,[0,0,0,255],120,false)                                 // die Welt wird grau
  narrate 'Doch in diesem Frühjahr wird im Norden das Gras grau. Die Leute nennen es die Graufäule.'
  E.shake(3,5,40,false); E.flash(120,40,200,140,30,false); E.se('Darkness3',70)
  narrate '\\C[31]… Endlich wird der Bann schwach. Und du, kleiner Bauer … du siehst mich?\\C[0]'
  E.se('Flash2',70); E.flash(255,255,255,255,40,true); ...E.erasePics(3,12); E.fadeoutBgs(2)
  (Kann) E.showPic(13,'Szene_Licht',{x:96,y:72,opacity:0,blend:1})  // Raum ist mittig: 96/72 px Versatz
  E.tint(0,0,0,0,60,false); (Kann) E.movePic(13,{x:96,y:72,opacity:140,blend:1},90,true)
  E.balloon(-1,1)
  say Jorin(FACE.jorin): '… Schon wieder dieser Traum.'
  E.route(elsaId,[R.through(true), R.speed(4), R.up(1), R.left(6), R.turn(4), R.through(false)])   // (8,5)→(8,4)→(2,4)
  E.route(-1,[R.turn(6)])
  say Mutter Elsa(FACE.elsa): 'Jorin, du bist ja ganz blass. Wieder der Turm?'
  say Jorin: 'Ein Turm aus Schatten. Und eine Stimme, die mich kennt.'
  say Mutter Elsa: `Ole war vorhin hier. Die Älteste Berta will dich sprechen, sofort. Ihr Haus steht gleich ${richtung} von unserem.`   // richtung = STORY.richtung(elder.outX-home.outX, elder.outY-home.outY), heute "südwestlich"
  say Mutter Elsa: 'Nimm dein Holzschwert mit. Draußen streunen seit Wochen Ungeheuer herum.'
  E.route(elsaId,[R.through(true), R.right(6), R.down(1), R.turn(2), R.through(false)])
  E.szeneEnde()
  E.aufraeumen({ musik:'zurueck', ton:true })
  E.setEventPos(elsaId, 8, 5, 2)
  E.setSwitch(SW.intro)
  ...zielMeldung()                                                   // "Ziel: Sprich mit der Ältesten Berta." / "Ihr Haus steht gleich bei eurem in Lindenfeld."
  ...E.ifScript('Utils.isMobileDevice()', E.text(['Tippen: laufen und sprechen.','Mit zwei Fingern tippen: Menü.']),
       E.text(['Pfeiltasten: laufen · Enter: sprechen · Esc: Menü','Enter halten spielt Szenen schneller ab.']))
Zeitbedarf Autopilot (72 + 2,7×Zeichen + Zeichen je Box, plus Effekte): ca. 4100 Bilder = 68 s bei 1x, 17 s im --test.
Welt: Das alte Welt-Ereignis "Einleitung" (town_plans3.mjs:102-105) entfällt. An GENAU derselben Stelle (gleicher Aufruf P.worldEvent(...P.spot(home.outX + 2, home.outY + 1), …)) steht stattdessen "Übungsplatz": eine Seite, trigger 0, priority 0, ohne Bild, Text ['Ein platt getretener Fleck vor dem Haus.','Hier übt Jorin jeden Morgen mit dem Holzschwert.']. Grund: Das Feld bleibt belegt, decorate() verbraucht dieselben Zufallszahlen, Lindenfeld sieht exakt gleich aus (R11).
Ole (town_plans3.mjs:109) neu: ['Jorin! Die Älteste wartet schon auf dich.', 'Folge den Gassen, es hat ein rotes Dach.'] (Name bleibt, Walkthrough spricht ihn an).

6.3 ÄLTESTE BERTA – Map032 (15×11), Berta (6,4), Eingang (7,9). Ereignis 'Älteste Berta' mit 5 Seiten (MV nimmt die höchste erfüllte):
 S1 ohne Bedingung "Auftrag":
  E.szeneStart()
  say Berta: 'Jorin, gut, dass du kommst. Du hast wieder vom Turm geträumt, nicht wahr?'
  say Jorin: 'Woher weißt du das?'
  say Berta: 'Die alten Lieder sagen: Wenn der Schattenturm erwacht, träumt einer von ihm. Diesmal bist du es.'
  say Berta: 'Der Schatten aus deinem Traum heißt Morvak. Er war ein Gelehrter, bis die Nacht ihn verschluckt hat.'
  say Berta: 'Vor dreihundert Jahren haben ihn die sechs Völker in seinem Turm eingeschlossen. Mit sechs Siegeln.'
  E.tint(-68,-68,-68,0,20,false); Bild 3 Weltkarte 75 % + Bilder 4–9 Völker (wie Prolog, ohne Vignette, ohne Turm); E.se('Book1',70)
  say Berta (Text unten, Karte sichtbar): 'Jetzt hat sein Schatten die Wächter der Siegel verhext. Hier leben die sechs Völker. Jedes weiß, wo sein Siegel liegt.'
  ...E.erasePics(3,9); E.tint(0,0,0,0,20,false)
  say Berta: 'Nur mit allen sechs Siegeln öffnet sich das Tor des Turms. Dann kann ihn jemand aufhalten. Du.'
  say Jorin: 'Ich? Ich bin Bauer.'
  say Berta: 'Gerade deshalb. Morvak hat alles gelesen. Nur nicht, wie stur ein Bauer sein kann.'
  E.script(Siegel zählen → Variable 1)   // nur lesend
  ifVar(1, op 1 "≥", 1) → say Berta 'Und du hast schon Siegel gefunden? Dann bist du weiter, als ich dachte.'
   sonst ifSwitch(2) → say Berta 'In der Bienenhöhle warst du auch schon? Dann kennst du die grauen Fäden ja.'
   sonst → say Berta 'Fang klein an. In der Bienenhöhle östlich, über den Fluss, stimmt etwas nicht. Sieh dort nach.'
  E.szeneEnde()
  E.aufraeumen()
  E.item(1,3), E.gold(100), E.item(28)
  E.text(['\\C[3]3 Heiltränke\\C[0], \\C[3]100 Gold\\C[0] und die \\C[3]Weltkarte\\C[0] erhalten!', 'Die Karte findest du unter „Gegenstand“. Sie zeigt auch dein Ziel.'])
  E.setSwitch(SW.auftrag), E.setSelf('A'), ...zielMeldung()
 S2 Selbstschalter A "Hinweis": commonEvent(CE.ziel); ifVar(1,=,6) → say Berta 'Alle sechs Siegel! Der Schattenturm liegt im Nordosten, im Schattenland. Viel Glück, Jorin!'; sonst E.text(['\\C[6]Älteste Berta:\\C[0]', 'Siegel: \\V[1] von 6.', '\\C[6]Ziel:\\C[0] \\V[4]', '\\V[5]']) (ohne Gesicht).
 S3 Selbstschalter A + Schalter 2 "Bericht" (einmalig):
  say Berta 'Graue Fäden, sagst du? Wie Spinnweben aus Rauch?' · say Jorin 'Sie hingen überall um die Königin. Und sie waren eiskalt.' · say Berta 'Dann reichen Morvaks Schatten schon bis zu uns. Uns bleibt weniger Zeit, als ich dachte.' · say Berta 'Die Leute im Dorf haben etwas für dich zusammengelegt.'
  E.item(5,2), E.se('Item3',80), E.text(['\\C[3]2 Phönixfedern\\C[0] erhalten!']), E.setSelf('B'), ...zielMeldung()   (4 Boxen, ohne Abschnitt)
 S4 Selbstschalter B: wie S2.
 S5 Schalter 10: say Berta 'Jorin! Ganz Lindenfeld spricht von dir. Die Welt steht dir offen.' + zielMeldung().
 Deckt alle Reihenfolgen ab: Bienen vor Berta (S1-Zweig + danach S3), Siegel vor Berta (S1-Zweig), Berta nie besucht (keine Sperre).

6.4 GEFÄHRTEN – recruit() (town_plans2.mjs:62-70) bekommt Option { jorin }: Seite 1 = say(Name, Gesicht, lines) → say('Jorin', FACE.jorin, jorin) → choice(['Komm mit uns!','Später vielleicht.'], …, 1) (Auswahl erscheint mit Jorins Box). Ja-Zweig: say(Name, Gesicht, after), addActor, Stufen-Skript, Schalter, ME Fanfare1, '\\C[3]Name\\C[0] gehört jetzt zur Gruppe!' (unverändert). Nein: say(Name, Gesicht, 'Gut. Du weißt, wo du mich findest.'). Seite 2 unverändert. Kein Abschnitt (Auswahl). Positionen/Schalter unverändert.
 Selva: lines ['Du bist der Junge aus Lindenfeld? Die Bäume haben dich angekündigt. Und den Turm, von dem du träumst.', 'Die Wurzelruine ist krank. Ich will sie heilen.'] · jorin 'Dann haben wir dasselbe Ziel.' · after 'Dann gehen wir zusammen. Meine Flammen gegen den Schatten!'
 Brakka: ['Ha! Ein Bauer, der Siegel sammelt? Der Steinriese in der Mine war mein Freund. Jemand hat ihn verhext.'] · 'Dann lösen wir den Zauber. Zusammen.' · 'Dann hauen wir den Zauber aus ihm raus. Ich bin dabei!'
 Mira: ['Das Meer ist unruhig. Ich spüre es.', 'Das Meersiegel liegt in der Gezeitengrotte auf einer Insel. Bente am Steg leiht euch ein Schiff.'] · 'Wir könnten eine Heilerin gebrauchen.' · 'Dann komme ich mit. Ohne Heilerin kommt ihr sowieso nicht weit.'
 Fenn: ['Pssst. Ich gehe heute Nacht ins Sonnengrab. Da drin liegt mehr Gold als in ganz Lindenfeld.', 'Und angeblich ein Siegel.'] · 'Das Siegel brauche ich. Das Gold nicht.' · 'Na gut, zu zweit ist es sicherer. Aber das Gold teilen wir. Ich krieg mehr.'
 (Behebt die heute zu breiten Zeilen von Fenn 2× und Mira 1×; alle Absätze geprüft: höchstens 3 Zeilen à 43.)

6.5 ORTSÄLTESTE – homeNpcs-Eintrag bekommt 6. Element `after` (shopNpcs in town_plans3.mjs:46-52). Ohne Geschenk + mit after: Seiten [S1 alter Hinweis] [S2 Schalter after.sw: say danke + E.se('Item3',80) + cmds + got-Text + setSelf('A')] [S3 Schalter after.sw + Selbst A: say danach]. Ohne Gesicht (Breite 55).
 Baumhüterin Eiba (Sw 3): ['Die alten Bäume singen wieder. Du hast den Wurzelgeist erlöst.', 'Nimm diesen Tau aus den Kronen. Er stärkt den Geist.'] → item(3,2) '\\C[3]2 Manatränke\\C[0] erhalten!' · danach 'Der Wald vergisst dich nicht, Jorin.'
 Steinrätin Varga (Sw 4): ['Der Steinriese ist frei. Brakka soll geweint haben.', 'Das Bergvolk dankt dir. Nimm das aus unserem Lager.'] → item(2,2) '\\C[3]2 Große Heiltränke\\C[0] erhalten!' · 'Die Mine gehört wieder uns. Dank dir.'
 Sippenmutter Leyla (Sw 5): ['Die Grabwächterin schläft wieder. Und Fenn lebt noch!', 'Das Sandvolk dankt dir. Möge der Wind dich tragen.'] → item(5,1) '\\C[3]Phönixfeder\\C[0] erhalten!' · 'Pass auf Fenn auf. Oder auf dein Gold.'
 Moormutter Brakwa (Sw 6): ['Die Hydra ist fort. Unsere Boote fahren wieder.', 'Nimm das gegen das Gift, das noch im Wasser liegt.'] → item(4,3) '\\C[3]3 Gegengift\\C[0] erhalten!' · 'Das Moor gibt, das Moor nimmt. Diesmal gibt es.'
 Hauptmann Torvald (Sw 7): ['Der Frostdrache schläft für immer. Tausend Jahre Wache …', '… und du schaffst es an einem Tag. Nimm das.'] → item(6,1) '\\C[3]Elixier\\C[0] erhalten!' · 'Frostwacht steht in deiner Schuld.'

6.6 AE 2 "SIEGELFUND" – content.mjs hängt E.commonEvent(CE.siegel) an das Ende der Boss-Liste der sechs Siegel-Dungeons (wurzel, mine, grab, tempel, grotte, insel; nicht bienen, nicht turm). AE-Liste (story.commonEvents, über E.listOf):
  E.script('$gameVariables.setValue(1, [21,22,23,24,25,26].filter(function(i){ return $gameParty.hasItem($dataItems[i]); }).length);')
  ifVar(1,=,1): [ szeneStart, se('Darkness3',60), tint(-60,-90,-10,80,30,true),
     narrate '\\C[31]Ein Siegel. Fünf fehlen dir noch, kleiner Bauer. Ich warte im Turm. Ich habe Zeit. Du nicht.\\C[0]',
     tint(0,0,0,0,30,true), say Jorin 'Diese Stimme … das ist der Schatten aus meinem Traum!',
     erste/r in der Gruppe (verschachtelt ifActorInParty 2→3→4→5): Selva 'Ich habe ihn auch gehört. Die Bäume zittern.' / Brakka 'Soll er sich doch zeigen, der Feigling!' / Mira 'Seine Stimme klingt wie kaltes Wasser.' / Fenn 'Wunderbar. Jetzt redet der Turm auch noch.',
     szeneEnde, aufraeumen() ]
  ifVar(1,=,3): [ szeneStart, se, tint wie oben, narrate '\\C[31]Drei Siegel. Weißt du, was ich einst war, Jorin? Ein Gelehrter wie eure Älteste. Ich wollte die Nacht verstehen.\\C[0]', narrate '\\C[31]Jetzt verstehe ich sie. Bald verstehst du sie auch.\\C[0]', tint zurück, say Jorin 'Er wird stärker. Wir müssen uns beeilen.', szeneEnde, aufraeumen() ]
  ifVar(1,=,5): [ szeneStart, se, tint, narrate '\\C[31]Nur noch eins. Komm zu mir, Jorin. Bring sie alle mit.\\C[0]', tint zurück, erste/r in Reihenfolge 3→5→2→4: Brakka 'Das riecht nach einer Falle.' / Fenn 'Das ist eine Falle. Ganz sicher.' / Selva 'Er will die Siegel. Vergiss das nicht.' / Mira 'Er hat Angst. Ich höre es in seiner Stimme.', say Jorin 'Vielleicht. Aber wir gehen trotzdem.', szeneEnde, aufraeumen() ]
  ifVar(1,=,6): [ szeneStart, anim(-1,120 "Glowing Light"), se('Saint3',80), flash(255,255,255,200,30,true), narrate 'Die sechs Siegel leuchten auf und summen wie ein Bienenschwarm. Im Nordosten, über dem Schattenland, bebt der Himmel.', szeneEnde, aufraeumen(), ...zielMeldung() ]
 Bei 2 und 4 Siegeln passiert nichts (flott). Jede Zahl kommt genau einmal vor (Schlüsselgegenstände sind nicht verkäuflich, Bosse einmalig). Marke und Abschnitt liegen jeweils im selben Zweig (Einrückung 1) – erlaubt nach R2, check.mjs prüft es.

6.7 AE 4 "TURMTOR" + Tor-Ereignis (content.mjs:84-90 ersetzen durch STORY.turmtorListe(id, cave.entry.x, cave.entry.y)):
 Tor-Liste: ifSwitch(9, an, [se('Open3'), transfer(id, ex, ey, 8)], [ Siegel zählen → V1; ifVar(1,=,6, [commonEvent(CE.turmtor), se('Open3'), transfer(id, ex, ey, 8)], text(['Ein schwarzes Tor mit sechs leeren Mulden.', 'Siegel: \\V[1] von 6.', 'Ohne alle sechs Siegel bleibt es verschlossen.'])) ])
 AE 4: szeneStart · route(-1,[R.turn(8)]) · se('Saint3',80) · anim(0,117 "Light Pillar 1") · narrate 'Die sechs Siegel lösen sich aus Jorins Tasche und schweben vor das schwarze Tor.' · anim(0,120) · flash(255,255,255,170,20,true) · shake(6,8,40,true) · narrate 'Eines nach dem anderen sinkt in seine Mulde. Das Tor bebt.' · je wenn in der Gruppe (nicht verschachtelt): Selva 'Der Wald ist bei uns.' / Brakka 'Endlich! Meine Fäuste jucken schon.' / Mira 'Ich bleibe hinter euch. Heute fällt niemand.' / Fenn 'Ich gehe vor. Fallen sind mein Fach.' · say Jorin 'Morvak. Wir kommen.' · szeneEnde · aufraeumen() · setSwitch(9).
 (anim mit Ziel 0 = Tor-Ereignis; AE läuft als Kind-Interpreter mit dessen eventId, rpg_objects.js:9368.) Gegner der Umgebung stehen still (Plugin), danach sofort Ortswechsel.

6.8 MORVAK – content.mjs Boss-Liste für D.final:
 [ ...morvakVorher(), 132 Battle3, battle(TR.endBoss,false,false), 132 Battle1, setSwitch(10), ...morvakNachher(ctx.epilog) ]
 morvakVorher: szeneStart · say Morvak(FACE.morvak) 'Da bist du ja, Jorin. Ich kenne dich aus deinen Träumen.' · say Jorin 'Und ich dich. Jede Nacht. Damit ist jetzt Schluss!' · say Morvak 'Sechs kleine Steine, und ihr glaubt, ihr könnt die Nacht aufhalten? Dann zeigt es mir!' · szeneEnde
 morvakNachher(z): szeneStart · shake(5,5,60,false) · se('Collapse4',80) · say Morvak 'Ich wollte … die Nacht doch nur verstehen …' · flash(255,255,255,255,30,true) · se('Darkness5',80) · fadeoutBgm(3) · fadeout() · narrate 'Morvak zerfällt zu grauem Staub. Über dem Schattenland reißt der Himmel auf. Zum ersten Mal seit Jahren scheint dort die Sonne.' · szeneEnde · aufraeumen({ bildschirm:false }) · script('$gameScreen.startFadeOut(1);') · setSwitch(SW.epilog) · transfer(z.mapId, z.x, z.y, 8, 2)   // ohne Blende, schon schwarz
 Die alte Nachbearbeitung content.mjs:132-137 (Transfer zum Start) entfällt. Fehlt ctx.epilog: throw new Error('Epilog-Bühne fehlt').
 Kein fadein mehr im Boss-Ereignis – das macht der Epilog. Ablauf ohne Lücke: Game_Map.updateInterpreter startet das Autostart-Ereignis im selben Bild, in dem das Boss-Ereignis endet.

6.9 EPILOG + ABSPANN – Map031 "Lindenfeld: Gasthaus „Zur Linde“" (19×13), gemessen:
  y3 ###.##...#...######  y4 #....#............#  y5 #..E..............# (Hilde 3,5)  y6 ######...#...E....# (Tisch 9,6; Ilka 13,6)
  y7 #.................#  y8 #.................#  y9 #....#....#...#...# (Tische 5,9/10,9/14,9)  y10 #..........E......# (Reisender 11,10)  y11 ##...............##  y12 #########A#########
 Bühne (interiors.mjs, Typ inn, doorX=9; als [x,y,Blick]): jorin [9,8,8], berta [9,7,2], elsa [8,7,2], mira [10,7,2], brakka [7,8,6], selva [11,8,4], fenn [12,8,4], ablauf [17,10]. story.epilog() prüft jedes Feld: begehbar (reach.mjs makePass mit loadFlags(3) auf H.room.data) und frei von Ereignissen, sonst throw. Setzt P.ctx.epilog = { mapId: inn.mapId, x: 9, y: 8 }.
 Darsteller (6 Ereignisse, Namen 'Fest: Älteste Berta', 'Fest: Mutter Elsa', 'Fest: Selva', 'Fest: Brakka', 'Fest: Mira', 'Fest: Fenn'): S1 ohne Bedingung: kein Bild, priority 0, leer · S2 Schalter 17 (Gefährten zusätzlich actorValid/actorId = in der Gruppe): Bild wie DB/Figur, Blick laut Bühne, priority 1 · S3 Schalter 18: leer.
 Ereignis 'Epilog' an ablauf: S1 leer (priority 0) · S2 Schalter 17, trigger 3 · S3 Schalter 18 leer.
 Liste S2:
  szeneStart · followers(false) · bgm('Town2',70) (Vorschlag, Musik-Gruppe entscheidet) · fadein()
  say Berta 'Jorin! Da bist du ja. Ganz Lindenfeld hat auf dich gewartet.' · say Berta 'Heute früh war das Gras am Nordhang wieder grün. Die Graufäule weicht zurück.'
  balloon(<ID Fest: Mutter Elsa>,4) · say Elsa 'Mein Junge … Ich wusste, dass du zurückkommst.'
  je wenn in der Gruppe: Selva 'Hörst du? Die Bäume singen wieder.' / Brakka 'Ha! Wer zahlt die erste Runde? Ich nicht.' / Mira 'Das Meer ist ruhig. Zum ersten Mal seit Monaten.' / Fenn 'Kein Gold im Turm. Unglaublich. Aber ein gutes Fest!'
  say Jorin 'Ohne euch hätte ich das nie geschafft.' · say Berta 'Die sechs Völker schicken dir ein Geschenk. Ihre Schmiede haben gemeinsam daran gearbeitet.'
  szeneEnde
  aufraeumen({ begleiter:false }) · weapon(17) · se('Item3',80) · text(['Die \\C[3]Morgenklinge\\C[0] erhalten!', 'Die Klinge der sechs Völker. Sie leuchtet im Dunkeln.'])
  szeneStart · fadeoutBgm(2) · fadeout() · bgm('Theme1',70) · ...scrollText(mittig(ABSPANN), 3) · szeneEnde
  aufraeumen({ musik:'karte', begleiter:true }) · setSwitch(SW.epilogFertig) · commonEvent(CE.ziel)
  text(['\\C[3]Ende.\\C[0] Danke fürs Spielen!', 'Du kannst weiterspielen: Viele Truhen und Geheimnisse', 'warten noch in der Welt.'])
 ABSPANN (Zeilen, '' = Leerzeile; Name aus spielname.json): ['\\C[6]{titel}\\C[0]', '{untertitel}', '', 'Eine Geschichte von Jorin aus Lindenfeld,', 'fünf Gefährten und sechs Siegeln.', '', '\\C[6]Gebaut mit\\C[0]', 'RPG Maker MV', '', '\\C[6]Grafik, Musik und Klänge\\C[0]', 'RPG Maker MV (Standard-Paket)', 'Nah- und Fernbilder: BIT/O', '(parallax Resource Pack)', '', '\\C[6]Welt, Orte und Szenen\\C[0]', 'erzeugt mit eigenen Werkzeugen', '', '\\C[6]Danke fürs Spielen!\\C[0]'] – keine Personennamen. Dauer ca. (624+18×36)/1,5 ≈ 850 Bilder = 14 s; Enter halten = 3-fach.
 Morgenklinge (ATK 80, Licht) kommt erst nach Morvak: Kampfbalance unverändert. Danach steht Jorin im Gasthaus und geht frei hinaus.

6.10 AE 3 "ZIEL" + AE 1 "WELTKARTE"
 AE 3 = ein Skript (355/655), schreibt V1, V4, V5:
  var S = $gameSwitches, has = function(i) { return $gameParty.hasItem($dataItems[i]); };
  var n = [21,22,23,24,25,26].filter(has).length, z, t = '';
  var T = <JSON TIPPS>;
  if (S.value(10)) { z = 'Morvak ist besiegt. Danke fürs Spielen!'; t = 'Viele Truhen und Geheimnisse warten noch.'; }
  else if (n >= 6) { z = 'Öffne den Schattenturm im Nordosten.'; t = 'Mit allen sechs Siegeln öffnet sich sein Tor.'; }
  else if (n > 0) { z = 'Hol die Siegel zurück (' + n + ' von 6).'; t = T.filter(function(e) { return !has(e[0]); })[0][1]; }
  else if (!S.value(1)) { z = 'Sprich mit der Ältesten Berta.'; t = 'Ihr Haus steht gleich bei eurem in Lindenfeld.'; }
  else if (!S.value(2)) { z = 'Sieh in der Bienenhöhle nach.'; t = 'Sie liegt östlich von Lindenfeld, über den Fluss.'; }
  else { z = 'Hol die Siegel zurück (0 von 6).'; t = T[0][1]; }
  $gameVariables.setValue(1, n); $gameVariables.setValue(4, z); $gameVariables.setValue(5, t);
 TIPPS in empfohlener Reihenfolge (passt zu den Stufen im Testdurchlauf 8/10/13/14/15/17; Längen geprüft ≤ 55): [21,'Waldsiegel: Wurzelruine bei Sylvenheim, im Nordwesten.'], [22,'Bergsiegel: Alte Zwergenmine bei Felsenhall, im Norden.'], [23,'Sandsiegel: Sonnengrab bei der Oase Sahir, im Osten.'], [26,'Meersiegel: Gezeitengrotte. Schiff gibt es in Möwenkap.'], [24,'Moorsiegel: Versunkener Tempel bei Moorwinkel, Westen.'], [25,'Frostsiegel: Eisgrotte bei Frostwacht, im hohen Norden.'].
 AE 1 neu: ifScript('WeltNahtlos.isWorldMap($gameMap.mapId())', [ Skript wie bisher (Bild 1 Weltkarte bei 108,12; Bild 2 Markierung), wait(20), commonEvent(CE.ziel), ifScript('WeltNahtlos.worldPos().y < 500', text(['\\C[6]Ziel:\\C[0] \\V[4]','\\V[5]'], null, 2, 1), text([gleich], null, 0, 1)), erasePic(1), erasePic(2) ], [ commonEvent(CE.ziel), text(['Hier drinnen hilft die Weltkarte nicht weiter.', '\\C[6]Ziel:\\C[0] \\V[4]', '\\V[5]']) ]). Das Fenster steht immer auf der Kartenhälfte, auf der Jorin NICHT ist (Markierung bleibt sichtbar). Es schließt mit Enter, Esc oder Tippen wie bisher – die Warteschleife (db.mjs:249-254) entfällt, damit bedient der Autopilot die Karte selbst.
 Item 28 Beschreibung: 'Zeigt, wo du bist, und dein nächstes Ziel.'

====================================================================
7. ÄNDERUNGEN JE DATEI
====================================================================
Werkzeuge/world/ids.mjs – Abschnitt 2.
Werkzeuge/world/events.mjs – Abschnitt 4.
Werkzeuge/world/story.mjs (NEU) – Abschnitt 5/6. Zusätzlich pruefeRichtungen(ctx): Tabelle [['Sylvenheim','Nordwesten'],['Felsenhall','Norden'],['Oase Sahir','Osten'],['Moorwinkel','Westen'],['Frostwacht','Norden'],['Bienenhöhle','Osten'],['Schattenturm','Nordosten']] gegen Lindenfeld (ctx.towns/ctx.dungeons) – bei Abweichung um mehr als einen Achtelsektor "WARNUNG Richtung …" ausgeben (heute alles passend).
Werkzeuge/world/interiors.mjs – nur Daten: home → res.spots.bett = {x:1,y:4}; inn → res.spots.buehne (6.9). Keine Kachel- oder Zufallsänderung.
Werkzeuge/world/town_plans2.mjs – recruit(P,E,dx,dy,actorId,sw,img,name,lines,after,{jorin}) nach 6.4, Texte über say().
Werkzeuge/world/town_plans3.mjs – Lindenfeld: elsaId = P.roomNpc(home,…); Übungsplatz statt Einleitung (6.2); P.roomEvent(home, STORY.prolog({elsaId, richtung, karte: STORY.kartenMarken(P.ctx)})); P.ctx.start bleibt Welt-Vorplatz (content.mjs nutzt ihn für Erreichbarkeit/Gegnerabstand); NEU P.ctx.startMap = { mapId: home.mapId, x: 1, y: 4 }; Berta-Seiten aus STORY.bertaSeiten; Ole-Text; STORY.epilog(P, B_.inn) (wirft ohne Gasthaus). recruit-Aufrufe mit STORY.GEFAEHRTEN (Selva :203, Mira :162-164, Fenn :229, Brakka :281). shopNpcs: 6. Element after (6.5) für Eiba :198, Leyla :226, Torvald :252, Varga :278, Brakwa :303.
Werkzeuge/world/content.mjs – Turmtor (6.7), Siegel-AE-Aufruf (6.6), Morvak (6.8), :132-137 löschen, am Ende STORY.pruefeRichtungen(ctx). Bossbilder/Notizen unverändert.
Werkzeuge/world/gen_world.mjs – nach Zeile 72: if (ctx.startMap) { sys.startMapId = ctx.startMap.mapId; sys.startX = ctx.startMap.x; sys.startY = ctx.startMap.y; }. Bei den Plugin-Parametern (Zeile 78) zusätzlich: .replace(/"Untertitel":"[^"]*"/, '"Untertitel":' + JSON.stringify(NAME.untertitel || '')).replace(/"AlteTitel":"[^"]*"/, '"AlteTitel":' + JSON.stringify((NAME.alteTitel || []).join('|'))) mit NAME aus ../spielname.json. Nie gleichzeitig mit dem gen_world-Lauf der Musik-Gruppe starten.
Werkzeuge/world/db.mjs – gameTitle aus spielname.json; title1Name 'Tower1'; versionId 2002; Variablennamen aus VAR (Siegel, Geheimnisse, Diebesgut, Ziel, Tipp); Schalternamen wie bisher aus SW (neu epilog, epilogFertig); AE 1–4 aus STORY.commonEvents() über E.listOf; AE 30 mit '\\V[3]'; Item-28-Beschreibung.
Werkzeuge/world/check.mjs – zusätzlich (Karten UND CommonEvents.json prüfen):
 a) Zeilenbreite: jede 401 nach 101: sichtbar(z) ≤ 43 mit Gesicht, ≤ 55 ohne; 405 ≤ 55 → PROBLEM "Zeile zu lang".
 b) Steuerzeichen ohne Backslash in 401/405: /(^|[^\\A-Za-z])[CVNPIG]\[\d+\]/ → PROBLEM (fängt den "V[3]"-Fehler).
 c) Szenen: zu jedem 108 '<Szene>' folgt 118 'Szenenende' mit gleicher Einrückung, dazwischen keine kleinere Einrückung und keiner der verbotenen Codes (R3); 118 'Szenenende' ohne vorheriges '<Szene>' → PROBLEM.
 d) Bild 231: Datei img/pictures/<name>.png vorhanden; Gesicht 101: img/faces/<name>.png vorhanden, Index 0–7.
 e) Wie bisher: null-Prüfung (205-Wege ohne indent, 232 mit 0).
Werkzeuge/world/reach_game.cjs – Weltstart (:118): ist sys.startMapId > 25, Startfeld = Ziel des 201 im Ereignis 'Ausgang' dieser Karte (→ Map018 47,145).
Werkzeuge/world/walkthrough.cjs – (1) NAME aus ../spielname.json für mark(`${NAME.titel} – kompletter Walkthrough`) (:589). (2) Neues Spiel (:602-603): sleep 2500, waitIdle(300000); danach if ((await st()).wx === null) { await mark('Jorin verlässt sein Elternhaus'); await exitRoom(); }. (3) Kapitel 1 (:346): manuelles pressOk entfernen → reserveCommonEvent(1); sleep(600); waitIdle(). (4) Kapitel 'Lindenfeld 2' (:378-383): zusätzlich mark('Berta erfährt von den grauen Fäden') + visit('Lindenfeld: Haus der Ältesten'). (5) Kapitel 'Schattenturm' (:516-519): zusätzlich prüfen $gameSwitches.value(18) und $gameParty.hasItem($dataWeapons[17]) → sonst fail. Alte stand*.txt (--from=N) sind nach dem Generatorlauf ungültig.
Werkzeuge/world/wt_auto.js – keine Pflichtänderung (Lauftext, Auswahl 0, Texte laufen; geprüft). Optional status() um szene: !!(window.WeltSzene && WeltSzene.laeuft()) ergänzen.
Werkzeuge/world/smoke.cjs – nach dem Start: sleep 1500, shot '02-prolog.png'; Überspringen testen: key('Escape'), sleep 150, key('Escape'), sleep 800; dann bis zu 40× Enter solange busy; shot '03-nach-prolog.png'; Zustand mit map, x, y, intro (Sw16), ziel ($gameVariables.value(4)), WeltSzene.stats ausgeben; Haus verlassen: $gamePlayer.locate(6, 8); setDirection(2); key('ArrowDown',200); sleep 1500 → muss Map018 47,145 sein; erst dann das Zusatzskript (t_start/t_cross/t_game/t_town/t_enemy erwarten die Welt).
Werkzeuge/world/t_story.cjs – Ende run(60) → run(200) (Abspann); Ausgabe um Schalter 17/18 und Morgenklinge ergänzen.
Werkzeuge/world/t_szenen.cjs (NEU) – Abschnitt 10.
Werkzeuge/build/assets.js – scan(): bei 205 für jeden Weg-Befehl code 44 → audio.se.add(name); 212-Animationen auch aus CommonEvents.json und Map-Listen über dieselbe scan-Funktion sammeln (heute nur Karten/Gruppen, :56-62).
Werkzeuge/build/build_single.js, build_windows.js – Standard-TITLE = NAME.titel; build_windows pkg.name = NAME.dateiname.toLowerCase().
Werkzeuge/build/test_windows.cjs – (NICHT ausführen, startet NW.js) Anpassung: vor locate(14, …) erst nach Map018 47,145 transferieren.
Werkzeuge/karte/extract.cjs – Start (:348): bei Innenraum-Start Ziel des 'Ausgang'-Ereignisses nehmen; 105+405 als msg (who 'Abspann'); 108 '<Szene>' → flow 'Zwischenszene (Esc 2× überspringt)'; 118 'Szenenende' → flow 'Ende der Zwischenszene'.
Werkzeuge/karte/viewer.html + assemble.cjs – Titel als Platzhalter __TITEL__ (Zeile 6, 113), assemble ersetzt ihn mit data.title; Standard-Ausgabename aus NAME.dateiname.
Werkzeuge/spielname.json (NEU) – Abschnitt 8.
Projekt/js/plugins/WeltSzene.js (NEU), Projekt/js/plugins.js (Eintrag) – Abschnitt 3.
Projekt/img/pictures/Szene_Vignette.png, Szene_Licht.png, Szene_Wolken.png (kopiert, siehe assetsToCopy; Namen kollidieren nicht mit Weltkarte/Markierung/_welt_tmp).
README.md (Spielen: "Szenen: Esc zweimal überspringt, Enter halten beschleunigt"), STAND.md (Zeile 11 korrigieren: 79 Innenräume Map031–109, Dungeons Map300–307; Abschnitt Geschichte/Szenen/Spielname; neue Werkzeuge story.mjs, WeltSzene.js, t_szenen.cjs), CHANGELOG.md (v0.2: Prolog, Szenen, Ziel-Anzeige, Morgenklinge, Abspann, Escape-Fehler, Textumbruch).
Projekt/data/* – nur über db.mjs und gen_world.mjs erzeugen, nie von Hand.

====================================================================
8. SPIELNAME (Wahl separat – hier nur die Einbindung)
====================================================================
Eine Quelle: Werkzeuge/spielname.json = { "titel": "Open-World-RPG", "untertitel": "", "dateiname": "Open-World-RPG", "alteTitel": ["Open-World-RPG"] }.
Umbenennen = diese Datei ändern, dann db.mjs, gen_world.mjs, Builds. Wirkung: gameTitle (db.mjs), Plugin-Parameter Untertitel/AlteTitel (gen_world.mjs), Fenstertitel und Dateinamen der Builds, Walkthrough-Titel, Kartenansicht, Abspann.
Grenzen: Titel höchstens 21 Zeichen (72 px, 36 px je Zeichen, maxWidth 776 – sonst gestaucht); Längeres als Untertitel. dateiname nur ASCII mit Bindestrichen. Ordnername "Open-World-RPG" und alle Pfade bleiben.
Spielstände: Im Browser/Handy vergleicht MV den Titel (rpg_managers.js:266-279); mit AlteTitel bleiben alte Stände sichtbar; beim nächsten Speichern steht der neue Titel drin. Windows (NW.js) ist nicht betroffen.
Motive für die Namenswahl aus der Geschichte: Graufäule, sechs Siegel, Schattenweber, Grünmark, Morgenklinge, Lindenfeld.

====================================================================
9. SCHNITTSTELLE ZUR MUSIK-GRUPPE (WeltKlang)
====================================================================
- WeltSzene.laeuft() true → WeltKlang wechselt keine Gebiets-/Ortsmusik und keine BGS. WeltSzene.nachSzene.push(f) → f() nach jeder Szene (auch übersprungen), z. B. Musik neu bestimmen.
- Szenen rufen nach der Marke $gameMap.autoplay() auf (über aufraeumen); wer autoplay überschreibt, bekommt so den Neustart.
- Szenen benutzen nur: BGS Darkness (Prolog), BGM Town2 und Theme1 (Epilog, Vorschlag), ME Fanfare1, SE Bell3, Darkness1/3/5, Flash2, Book1, Saint3, Open3, Collapse4, Item3. Alle im Projekt vorhanden.
- Gemeinsame Dateien: events.mjs (Ton-Helfer nicht doppelt anlegen), gen_world.mjs, plugins.js, interiors/towns (Innenraum-BGM). Vor jeder Änderung neu einlesen, nur eigene Blöcke ändern, gen_world nie parallel laufen lassen.

====================================================================
10. PRÜFPLAN (nur stumm im Headless-Chrome; nie Game.exe/NW.js, keine Desktop-Fotos)
====================================================================
A) Generator: cd Werkzeuge/world; node db.mjs; node gen_world.mjs (keine Fehler aus say/narrate/story, keine "WARNUNG Richtung"); node check.mjs → "Keine Probleme gefunden" (inkl. 0 zu lange Zeilen, Szenenregeln, Bilder/Gesichter); node reach_game.cjs --welt → 0 Probleme (Prolog-Ereignis (10,8) und Epilog (17,10) erreichbar, Darsteller mit leerer Startseite übersprungen).
B) NEU Werkzeuge/world/t_szenen.cjs (Vorbild karte/compare_game.cjs): const { start } = require('../karte/renderer.cjs'); r = await start({ port: 8463, cdp: 9344 }) (lokaler Server + Chrome mit --mute-audio). Je Fall: Page.navigate http://127.0.0.1:8463/index.html, warten auf Scene_Title, AudioManager.masterVolume = 0, wt_auto.js einspielen, SceneManager._deltaTime = 1/240, Textprotokoll einhängen (Window_Message.prototype.startMessage → window.__texte.push($gameMessage.allText())), dann DataManager.setupNewGame(); <Vorbereitung>; SceneManager.goto(Scene_Map). Warten = __auto.idle() 3× hintereinander (120 ms). Ende: r.errors leer. Seiten-Screenshots per CDP in Ausgabeordner (Standard os.tmpdir()/owrpg-szenen).
 Fall 1 Prolog gespielt: nach 400 Bildern Foto 'prolog-traum.png' (Bild 3 'Weltkarte' sichtbar, $gameScreen.tone()[0] = -255, WeltSzene.laeuft() = true). Ende: map 35, Spieler (1,4), Sw16 an, Elsa (8,5) Blick 2 und isThrough() false, $gameScreen.picture(i) leer für 3..20, brightness 255, tone nach 40 Bildern [0,0,0,0], $gameVariables.value(4) = 'Sprich mit der Ältesten Berta.', stats.szenen = 1, stats.spruenge = 0, __auto.f ≤ 4500 (Zeitbudget 1x: 75 s).
 Fall 2 Prolog per Taste übersprungen: Page.bringToFront, window.focus; nach 300 Bildern Input.dispatchKeyEvent Escape (keyDown/keyUp) zweimal im Abstand 100 ms → gleicher Endzustand wie Fall 1, stats.spruenge = 1, __auto.f deutlich kleiner.
 Fall 3 Überspringen während Elsa läuft: warten bis $gameMap.event(elsaId).isMoveRouteForcing(), dann WeltSzene.ueberspringen() → Elsa (8,5), isThrough() false, Endzustand wie Fall 1.
 Fall 4 Berta Auftrag (gespielt und übersprungen): Sw16 an, Transfer Map032 (6,5) Blick 8, $gameMap.events().find(Name 'Älteste Berta').start() → +3 Heiltrank, +100 Gold, Item 28, Sw1, Selbst A, Bilder 3–20 leer, Tönung 0, Ziel 'Sieh in der Bienenhöhle nach.'.
 Fall 5 Bericht: Selbst A + Sw2 vorab → +2 Phönixfeder, Selbst B, Ziel 'Hol die Siegel zurück (0 von 6).'. Fall 5b Sw10 an → Seite 5.
 Fall 6 Siegelfund: für n=1..6 n Siegel geben, auf Map300 $gameTemp.reserveCommonEvent(2) → Texte enthalten bei 1 'Fünf fehlen', 3 'Gelehrter', 5 'Nur noch eins', 6 'leuchten auf'; bei 2/4 keine Texte; danach Tönung 0, keine Bilder.
 Fall 7 Turmtor: 6 Siegel, Sw16, Transfer Map009 (187,67) Blick 8, $gamePlayer.moveStraight(8) → Map307, Sw9 an. Zweiter Lauf mit Sw9: Map307 in < 90 Bildern. Mit 5 Siegeln: Text 'Siegel: 5 von 6' (über \V), Karte bleibt 9.
 Fall 8 Morvak + Epilog gespielt: Gruppe 1–5 (addActor 2–5, alle Stufe 40), 6 Siegel, Sw9; Testhaken Scene_Battle.prototype.start → nach Original alle Gegner addState(1) (sofortiger Sieg); Transfer Map307 vor den Boss, Boss-Ereignis start() → Ende (≤ 9000 Bilder): map 31, Spieler (9,8), Sw10/17/18 an, Waffe 17 im Besitz, $gamePlayer.followers().isVisible(), brightness 255, Darsteller-Seite 3 (pageIndex 2), Bilder leer, Ziel 'Morvak ist besiegt. Danke fürs Spielen!'.
 Fall 9 Morvak + Epilog übersprungen: Esc×2 in morvakVorher, morvakNachher, Fest und Abspann → gleicher Endzustand, stats.spruenge = 4.
 Fall 10 Weltkarte: Sw16, Map018 47,145, reserveCommonEvent(1) → Bild 1 'Weltkarte' sichtbar, Text enthält 'Ziel:'; nach Autopilot Bilder 1/2 leer. In Map035: Text 'Hier drinnen hilft …' + Ziel.
 Fall 11 Figuren stehen still: auf Map018 Positionen aller Ereignisse mit moveType > 0 merken; Test-AE in $dataCommonEvents[29] einsetzen ([108 '<Szene>', 230 180, 118 'Szenenende', 0]) und reservieren → nach 120 Bildern Positionen unverändert, WeltSzene.laeuft() true; danach false und stats.szenen +1.
 Fall 12 Gefährte: Transfer neben 'Selva' (Map011 218,88), start() → Auswahl 0 → Figur 2 in der Gruppe, Sw11 an, Texte enthalten 'Dann haben wir dasselbe Ziel.'.
C) smoke: node serve.cjs ../../Projekt 8400 (im Hintergrund), dann node smoke.cjs http://127.0.0.1:8400/index.html <ausgabe> ./t_start.cjs → Prolog übersprungen (stats.spruenge 1), danach Welt Map018 47,145, keine Fehler/Warnungen. Ebenso t_cross.cjs, t_game.cjs, TOWN=Lindenfeld t_house.cjs.
D) Build + kompletter Lauf: node Werkzeuge/build/build_single.js Builds/<dateiname>.html; Kontrolle per node -e "console.log(require('./Werkzeuge/build/assets.js').collect().img.filter(f=>/Szene_|Light|Holy/.test(f)))" (Szene_*.png und Animationen Light1/Light4 enthalten). Dann cd Werkzeuge/world; node walkthrough.cjs ../../Builds/<dateiname>.html - --test → alle Kapitel, "Spiel-Fehler: keine", Schalter-Log enthält epilog, epilogFertig.
E) Karte: cd Werkzeuge/karte; node extract.cjs (keine "Unbekannte Befehle"), node verify.cjs, node compare_game.cjs (Map031 unverändert, Darsteller unsichtbar).
F) Nicht benutzen: build/test_windows.cjs, build/exe_check.ps1 (starten NW.js/Game.exe).

====================================================================
11. REIHENFOLGE UND ABNAHME
====================================================================
1. ids.mjs, events.mjs (Helfer; kurzer node-Test für umbrechen/say/route). 2. WeltSzene.js + plugins.js-Eintrag. 3. story.mjs. 4. db.mjs → node db.mjs. 5. interiors.mjs, town_plans2/3, content.mjs, gen_world.mjs → node gen_world.mjs (abgestimmt mit der Musik-Gruppe). 6. check.mjs, reach_game.cjs, assets.js, extract/viewer/assemble, Build-Skripte, spielname.json. 7. t_szenen.cjs, smoke.cjs, t_story.cjs, walkthrough.cjs. 8. Prüfplan A–E. 9. Doku.
Abnahme: (a) Neues Spiel startet sofort den Prolog, Autopilot ≤ 75 s, Spieler kann ihn überspringen; danach Ziel + Steuerung. (b) Jede Szene überspringbar, Endzustand gleich (Fälle 1/2/3, 4, 8/9). (c) check.mjs 0 Probleme inkl. 0 zu langen Zeilen; reach_game --welt 0. (d) walkthrough --test komplett. (e) Lindenfeld unverändert (gleiche Kacheln, gleiche Hausnamen/Angebote, Welt-Ereignisse gleich bis auf Einleitung→Übungsplatz). (f) Name ändern = eine JSON-Datei.

====================================================================
12. BEWUSST NICHT TEIL DIESES PUNKTS
====================================================================
Keine Story-Sperren (Bootsschein Item 29, Minenschlüssel Item 30 bleiben unbenutzt → keine Sackgassen), keine neuen Karten, keine Kamerafahrten, keine Welt-Autostarts, keine Brustbilder (DarkFantasyCharacterPack passt stilistisch nicht), keine Musikauswahl über Vorschläge hinaus, kein Action-Kampfsystem, keine Seitenansicht, keine git-Aktionen.

## Betroffene Dateien

- Werkzeuge/world/ids.mjs
- Werkzeuge/world/events.mjs
- Werkzeuge/world/story.mjs (neu)
- Werkzeuge/world/db.mjs
- Werkzeuge/world/interiors.mjs
- Werkzeuge/world/town_plans2.mjs
- Werkzeuge/world/town_plans3.mjs
- Werkzeuge/world/content.mjs
- Werkzeuge/world/gen_world.mjs
- Werkzeuge/world/check.mjs
- Werkzeuge/world/reach_game.cjs
- Werkzeuge/world/walkthrough.cjs
- Werkzeuge/world/smoke.cjs
- Werkzeuge/world/t_story.cjs
- Werkzeuge/world/t_szenen.cjs (neu)
- Werkzeuge/build/assets.js
- Werkzeuge/build/build_single.js
- Werkzeuge/build/build_windows.js
- Werkzeuge/build/test_windows.cjs (nur anpassen, nicht ausführen)
- Werkzeuge/karte/extract.cjs
- Werkzeuge/karte/viewer.html
- Werkzeuge/karte/assemble.cjs
- Werkzeuge/spielname.json (neu)
- Projekt/js/plugins/WeltSzene.js (neu)
- Projekt/js/plugins.js (nur Eintrag WeltSzene ergänzen)
- Projekt/img/pictures/Szene_Vignette.png (neu, kopiert)
- Projekt/img/pictures/Szene_Licht.png (neu, kopiert)
- Projekt/img/pictures/Szene_Wolken.png (neu, kopiert)
- Projekt/data/* (nur über node db.mjs und node gen_world.mjs erzeugen)
- README.md
- STAND.md
- CHANGELOG.md

## Zu kopierende Ressourcen

- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/parallax_Resource_Pack/material/parallaxes/IrisOut.png -> Projekt/img/pictures/Szene_Vignette.png (816x624, 15 KB, Traum-Vignette; Lizenz: offizielles MV-DLC, laut beiliegender Anleitung als Bild in img/pictures nutzbar; Abspann: 'Nah- und Fernbilder: BIT/O (parallax Resource Pack)')
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/parallax_Resource_Pack/material/parallaxes/SunLightWide_LT.png -> Projekt/img/pictures/Szene_Licht.png (816x816, 31 KB, Morgenlicht im Elternhaus, Mischmodus 1)
- E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/parallax_Resource_Pack/material/parallaxes/ShadowClouds.png -> Projekt/img/pictures/Szene_Wolken.png (1626x816, 35 KB, ziehende Wolkenschatten im Traum; optional)
