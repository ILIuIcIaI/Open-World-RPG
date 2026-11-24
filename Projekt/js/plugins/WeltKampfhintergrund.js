//=============================================================================
// WeltKampfhintergrund.js
//=============================================================================
/*:
 * @plugindesc Kampfhintergrund nach Gebiet (Region) auf den Welt-Teilkarten.
 * @author Open-World-RPG
 *
 * @help
 * Auf den Welt-Teilkarten bestimmt die Region unter der Figur den
 * Kampfhintergrund (Region = Gebiet). Andere Karten nutzen ihre eigene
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
    function worldPair() {
        if (!window.WeltNahtlos || !WeltNahtlos.isWorldMap($gameMap.mapId())) return null;
        var r = $gameMap.regionId($gamePlayer.x, $gamePlayer.y);
        return BY_REGION[r] || BY_REGION[4];
    }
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
