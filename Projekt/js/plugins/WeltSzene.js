//=============================================================================
// WeltSzene.js
//=============================================================================
/*:
 * @plugindesc Zwischensequenzen: Figuren halten still, Kinobalken mit Hinweis, Untertitel im Titelbild, alte Spielstaende nach einer Umbenennung.
 * @author Open-World-RPG
 *
 * @param Szenenschalter
 * @desc Ist dieser Schalter AN, laeuft eine Zwischensequenz. Derselbe Schalter laesst WeltKlang ruhen (Pausenschalter).
 * @default 30
 *
 * @param Balken
 * @desc Hoehe der Kinobalken oben und unten in Pixeln (0 = keine Balken).
 * @default 40
 *
 * @param Hinweis
 * @desc Kleiner Text rechts im oberen Balken (leer = keiner).
 * @default Enter oder Finger halten: schneller
 *
 * @param Untertitel
 * @desc Zeile unter dem Spieltitel im Titelbild (leer = keine). Setzt gen_world.mjs aus Werkzeuge/spielname.json.
 * @default
 *
 * @param AlteTitel
 * @desc Fruehere Spieltitel (Komma-Liste). Browser-Spielstaende mit diesen Titeln bleiben ladbar. Setzt gen_world.mjs.
 * @default Open-World-RPG
 *
 * @help
 * - Solange der Szenenschalter AN ist, bewegen sich Ereignisse nicht von selbst
 *   (Zufall, Verfolgen, eigene Route). Bewegungsrouten aus Befehl 205 laufen weiter.
 * - Kinobalken oben und unten blenden in 20 Bildern ein und aus (nur auf der Karte).
 * - Titelbild: optionaler Untertitel unter dem Spieltitel.
 * - Browser und Handy: DataManager.isThisGameFile akzeptiert auch die alten Titel,
 *   damit Spielstaende eine Umbenennung des Spiels ueberleben. NW.js ist nicht betroffen.
 * Keine Plugin-Befehle.
 */
var WeltSzene = WeltSzene || {};

(function(WS) {
    'use strict';
    var P = PluginManager.parameters('WeltSzene');
    var SW = Number(P['Szenenschalter'] || 30);
    var H = Number(P['Balken'] || 0);
    var HINWEIS = String(P['Hinweis'] || '');
    var UNTER = String(P['Untertitel'] || '');
    var ALT = String(P['AlteTitel'] || '').split(',').map(function(s) { return s.trim(); }).filter(Boolean);

    WS.aktiv = function() { return SW > 0 && !!$gameSwitches && $gameSwitches.value(SW); };

    // 1. Ereignisse halten still (erzwungene Routen laufen ueber updateRoutineMove weiter)
    var _updateSelfMovement = Game_Event.prototype.updateSelfMovement;
    Game_Event.prototype.updateSelfMovement = function() {
        if (WS.aktiv()) return;
        _updateSelfMovement.call(this);
    };

    // 2. Kinobalken (oben mit Hinweis)
    var _createUpperLayer = Spriteset_Map.prototype.createUpperLayer;
    Spriteset_Map.prototype.createUpperLayer = function() {
        _createUpperLayer.call(this);
        if (H <= 0) return;
        this._wsBalken = [];
        for (var i = 0; i < 2; i++) {
            var s = new Sprite(new Bitmap(Graphics.width, H));
            s.bitmap.fillAll('black');
            if (i === 0 && HINWEIS) {
                s.bitmap.fontSize = 16;
                s.bitmap.textColor = '#a0a0a0';
                s.bitmap.outlineWidth = 0;
                s.bitmap.drawText(HINWEIS, 0, 0, Graphics.width - 12, H, 'right');
            }
            this.addChild(s);
            this._wsBalken.push(s);
        }
        this._wsAnteil = WS.aktiv() ? 1 : 0;
        this.updateWsBalken();
    };
    var _update = Spriteset_Map.prototype.update;
    Spriteset_Map.prototype.update = function() {
        _update.call(this);
        if (this._wsBalken) this.updateWsBalken();
    };
    Spriteset_Map.prototype.updateWsBalken = function() {
        var ziel = WS.aktiv() ? 1 : 0, d = ziel - this._wsAnteil;
        this._wsAnteil += Math.max(-0.05, Math.min(0.05, d));
        var h = Math.round(H * this._wsAnteil);
        this._wsBalken[0].y = h - H;
        this._wsBalken[1].y = Graphics.height - h;
        this._wsBalken[0].visible = this._wsBalken[1].visible = h > 0;
    };

    // 3. Untertitel im Titelbild
    var _drawGameTitle = Scene_Title.prototype.drawGameTitle;
    Scene_Title.prototype.drawGameTitle = function() {
        _drawGameTitle.call(this);
        if (!UNTER) return;
        var b = this._gameTitleSprite.bitmap;
        b.fontSize = 28;
        b.outlineWidth = 6;
        b.drawText(UNTER, 20, Graphics.height / 4 + 64, Graphics.width - 40, 36, 'center');
    };

    // 4. Alte Spielstaende (Browser): Titelvergleich auch mit frueheren Titeln
    var _isThisGameFile = DataManager.isThisGameFile;
    DataManager.isThisGameFile = function(savefileId) {
        if (_isThisGameFile.call(this, savefileId)) return true;
        if (StorageManager.isLocalMode() || !ALT.length) return false;
        var info = this.loadGlobalInfo(), s = info && info[savefileId];
        return !!(s && s.globalId === this._globalId && ALT.indexOf(s.title) >= 0);
    };
})(WeltSzene);
