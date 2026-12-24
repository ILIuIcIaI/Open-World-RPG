//=============================================================================
// InnenSicher.js
//=============================================================================
/*:
 * @plugindesc Innenräume: Nach dem Laden steht die Figur nie eingeklemmt (Umbau der Innenräume in v0.2).
 * @author Open-World-RPG
 *
 * @help
 * Die Innenräume (Karten 26 bis 299) wurden in v0.2 neu eingerichtet. Lädt man
 * einen alten Spielstand, der in einem solchen Raum gespeichert wurde, kann die
 * Figur auf einem Möbelstück, auf einer anderen Figur oder in einer Ecke ohne
 * Weg zum Ausgang stehen. Dann setzt dieses Plugin sie auf das Feld über dem
 * Ausgang (Blick nach oben).
 *
 * Geprüft wird nur beim Betreten einer Karte (also auch nach dem Laden), nur in
 * Innenräumen und nicht im Fahrzeug. Keine Parameter, keine Befehle.
 */

(function () {
  'use strict';

  var DX = { 2: 0, 4: -1, 6: 1, 8: 0 }, DY = { 2: 1, 4: 0, 6: 0, 8: -1 };

  function exitEvent() {
    return $gameMap.events().filter(function (e) { return e.event() && e.event().name === 'Ausgang'; })[0] || null;
  }
  function blockedByEvent(x, y) {
    return $gameMap.eventsXyNt(x, y).some(function (e) { return e.isNormalPriority(); });
  }
  // Weg von der Figur zum Ausgang (Spielregeln: Kachel-Durchgang beider Felder, Figuren mit normaler Prioritaet sperren)
  function pathToExit(sx, sy, ex, ey) {
    var w = $gameMap.width(), h = $gameMap.height(), seen = {}, q = [[sx, sy]];
    seen[sx + ',' + sy] = true;
    while (q.length) {
      var c = q.shift();
      if (c[0] === ex && c[1] === ey) return true;
      for (var d = 2; d <= 8; d += 2) {
        var nx = c[0] + DX[d], ny = c[1] + DY[d], k = nx + ',' + ny;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h || seen[k]) continue;
        if (!$gameMap.isPassable(c[0], c[1], d) || !$gameMap.isPassable(nx, ny, 10 - d)) continue;
        if (blockedByEvent(nx, ny) && !(nx === ex && ny === ey)) continue;
        seen[k] = true;
        q.push([nx, ny]);
      }
    }
    return false;
  }
  function stuck(ex) {
    var x = $gamePlayer.x, y = $gamePlayer.y;
    if (!$gameMap.isValid(x, y)) return true;
    if (blockedByEvent(x, y)) return true;
    var any = [2, 4, 6, 8].some(function (d) { return $gameMap.isPassable(x, y, d); });
    if (!any) return true;
    return !pathToExit(x, y, ex.x, ex.y);
  }

  var _onMapLoaded = Scene_Map.prototype.onMapLoaded;
  Scene_Map.prototype.onMapLoaded = function () {
    _onMapLoaded.call(this);
    var id = $gameMap.mapId();
    if (id < 26 || id > 299 || $gamePlayer.isInVehicle()) return;
    var ex = exitEvent();
    if (!ex || !stuck(ex)) return;
    $gamePlayer.locate(ex.x, ex.y - 1);
    $gamePlayer.setDirection(8);
  };
})();
