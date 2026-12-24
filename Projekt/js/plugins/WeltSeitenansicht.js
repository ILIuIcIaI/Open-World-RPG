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
 *
 * Beide Teile haben einen eigenen Fehlerschutz: Geht etwas schief, laeuft das
 * Spiel mit MVs eigenem Verhalten weiter.
 * Spezifikation: Planung/v0.2/plan-spezifikation-seitenansicht.md (3.2)
 */

(function() {
    'use strict';

    function meldung(text, e) {
        try { console.error('WeltSeitenansicht: ' + text, e); } catch (e2) { /* nichts */ }
    }

    // ---- 1. Bilder beim Laden aus der Datenbank ----
    var _extractSaveContents = DataManager.extractSaveContents;
    DataManager.extractSaveContents = function(contents) {
        _extractSaveContents.call(this, contents);
        try {
            $gameActors._data.forEach(function(actor) {
                if (actor && actor.actor()) actor.initImages();
            });
            $gamePlayer.refresh();
        } catch (e) {
            meldung('Figurenbilder nicht erneuert:', e);
        }
    };

    // ---- 2. Bildschirm-Animationen ueber der Zielseite ----
    function seitenMitte(target) {
        var scene = SceneManager._scene;
        var set = scene instanceof Scene_Battle ? scene._spriteset : null;
        if (!set || !target) return null;
        var figur = target.parent instanceof Sprite_Actor;   // Ziel einer Figur ist ihr _mainSprite
        if (!figur && !(target instanceof Sprite_Enemy)) return null;
        var liste = figur ? set._actorSprites : set._enemySprites;
        if (!liste) return null;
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
        try {
            if (this._animation.position === 3 && $gameSystem.isSideView()) {
                var mitte = seitenMitte(this._target);
                if (mitte) {
                    this.x = mitte.x;
                    this.y = mitte.y;
                    this._weltSeite = true;
                }
            }
        } catch (e) {
            this._weltSeite = false;
            _updatePosition.call(this);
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
