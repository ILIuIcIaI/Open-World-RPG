//=============================================================================
// WeltKampfhintergrund.js
//=============================================================================
/*:
 * @plugindesc Kampfhintergrund nach Gebiet (Region) auf den Welt-Teilkarten.
 * @author Open-World-RPG
 *
 * @help
 * Auf den Welt-Teilkarten bestimmt die Region unter der Figur den
 * Kampfhintergrund (Region = Gebiet). Auf Strassen, Bruecken, Seen und in
 * Orten zaehlt das Gebiet ringsum. Andere Karten nutzen ihre eigene
 * Einstellung ("Kampfhintergrund festlegen").
 */
(function() {
    'use strict';
    // Region -> [Boden, Wand]
    var BY_REGION = {
        3: ['Grassland', 'Grassland'],   // Strand
        4: ['Grassland', 'Grassland'],   // Wiese
        5: ['Grassland', 'Forest'],      // Wald
        6: ['Wasteland', 'Wasteland'],   // Steppe
        7: ['Desert', 'Desert'],         // Wueste
        8: ['Snowfield', 'Snowfield'],   // Schnee
        9: ['Snowfield', 'Snowfield'],   // Nadelwald im Schnee
        10: ['PoisonSwamp', 'PoisonSwamp'], // Sumpf
        11: ['Wasteland', 'Cliff'],      // Berge
        14: ['DemonicWorld', 'DemonicWorld'] // Schattenland
    };
    // Strassen, Bruecken und Orte haben Region 0, Seen und Fluesse 12/13: dann zaehlt das Gebiet ringsum
    // (naechster Ring mit bekannter Region, dort die haeufigste), sonst Wiese.
    function regionNear(x, y) {
        var r = $gameMap.regionId(x, y);
        if (BY_REGION[r]) return r;
        for (var d = 1; d <= 10; d++) {
            var count = {}, best = 0;
            for (var dy = -d; dy <= d; dy++) {
                for (var dx = -d; dx <= d; dx++) {
                    if (Math.max(Math.abs(dx), Math.abs(dy)) !== d) continue;
                    var q = $gameMap.regionId(x + dx, y + dy);
                    if (!BY_REGION[q]) continue;
                    count[q] = (count[q] || 0) + 1;
                    if (!best || count[q] > count[best]) best = q;
                }
            }
            if (best) return best;
        }
        return 4;
    }
    function worldPair() {
        if (!window.WeltNahtlos || !WeltNahtlos.isWorldMap($gameMap.mapId())) return null;
        return BY_REGION[regionNear($gamePlayer.x, $gamePlayer.y)];
    }
    window.WeltKampfhintergrund = { regionNear: regionNear };
    var _b1 = Spriteset_Battle.prototype.battleback1Name;
    Spriteset_Battle.prototype.battleback1Name = function() {
        var p = worldPair();
        return p ? p[0] : _b1.call(this);
    };
    var _b2 = Spriteset_Battle.prototype.battleback2Name;
    Spriteset_Battle.prototype.battleback2Name = function() {
        var p = worldPair();
        return p ? p[1] : _b2.call(this);
    };
})();
