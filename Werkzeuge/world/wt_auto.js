// Autopilot im Spiel (wird per CDP eingespielt). Alles laeuft in Spiel-Bildern, damit der Schnelltest (Turbo)
// und die Aufnahme dasselbe Verhalten haben.
(function() {
  if (window.__auto) return 'schon da';
  var A = window.__auto = { log: [], f: 0, err: null, route: null, ri: 0, mode: 'local', dash: false, choices: [], t0: performance.now(),
    arrived: false, shop: null, shopLog: [], still: 0, lastPos: -1, repairs: 0, battles: 0, gameover: false, menuUntil: 0, notes: [] };
  A.mark = function(t) { A.log.push({ t: (performance.now() - A.t0) / 1000, text: t }); };
  var okHold = 0;
  A.pressOk = function() { Input._currentState.ok = true; okHold = 3; };
  var _iu = Input.update;
  Input.update = function() { _iu.call(this); if (okHold > 0 && --okHold === 0) Input._currentState.ok = false; };
  var _gid = Game_Player.prototype.getInputDirection;
  Game_Player.prototype.getInputDirection = function() { return walkDir() || _gid.call(this); };
  var _dash = Game_Player.prototype.isDashButtonPressed;
  Game_Player.prototype.isDashButtonPressed = function() { return (A.route && A.dash && A.route.length - A.ri > 5) || _dash.call(this); };
  // Kaempfe: die Figuren handeln selbst (Auto-Kampf), so wie ein Spieler sinnvoll waehlen wuerde
  Game_Actor.prototype.isAutoBattle = function() { return true; };
  var _bs = BattleManager.setup;
  BattleManager.setup = function(t, e, l) { A.battles++; A.lastTroop = $dataTroops[t] && $dataTroops[t].name; return _bs.apply(this, arguments); };
  // Fliehen wie ein Spieler (Zusammenfuehren 2): Laeuft ein Kampf aussichtslos und darf man fliehen, waehlt der Autopilot zu
  // Beginn der Runde "Fliehen" (MV: processEscape, Erfolg nach Gewandtheit, jeder Fehlversuch +10 %). Aussichtslos: Nach dem
  // bisherigen Verlauf faellt die Gruppe vor den Gegnern und in hoechstens drei Runden; vor der ersten Runde nur bei klarer
  // Uebermacht nach den Werten (Angriff a.atk*4 - b.def*2). Ein Gegner auf der Karte verschwindet nach der Flucht wie nach einem Sieg.
  A.fluchten = 0; A.fluchtLog = [];
  function summeHp(l) { return l.reduce(function(s, b) { return s + b.hp; }, 0); }
  A.aussichtslos = function() {
    var p = $gameParty.aliveMembers(), f = $gameTroop.aliveMembers(), k = A.kampf;
    if (!p.length || !f.length || !k) return false;
    var hp = summeHp(p), hf = summeHp(f);
    if (k.runden > 0) {
      var vp = Math.max(1, (k.hpP - hp) / k.runden), vf = Math.max(1, (k.hpF - hf) / k.runden);
      return hp / vp < hf / vf && hp / vp <= 3;
    }
    var dmg = function(a, b) { return Math.max(1, a.atk * 4 - b.def * 2, a.mat * 4 - b.mdf * 2); }, dp = 0, df = 0;
    p.forEach(function(a) { var s = 0; f.forEach(function(e) { s += dmg(a, e); }); dp += s / f.length; });
    f.forEach(function(e) { var s = 0; p.forEach(function(a) { s += Math.max(1, e.atk * 4 - a.def * 2); }); df += s / p.length; });
    return (hp / df) * 2 < hf / dp;
  };
  var _si = BattleManager.startInput;
  BattleManager.startInput = function() {
    var k = A.kampf;
    if (!k || k.nr !== A.battles) k = A.kampf = { nr: A.battles, hpP: summeHp($gameParty.aliveMembers()), hpF: summeHp($gameTroop.aliveMembers()), runden: 0 };
    else k.runden++;
    if (!this._surprise && this.canEscape() && A.aussichtslos()) {
      this._phase = 'input'; $gameParty.makeActions(); $gameTroop.makeActions(); this.clearActor();
      var ok = this.processEscape();
      A.fluchtLog.push(A.lastTroop + ' Runde ' + (k.runden + 1) + (ok ? ': geflohen' : ': Flucht misslungen'));
      if (ok) A.fluchten++;
      return;
    }
    _si.call(this);
  };

  function scene() { return SceneManager._scene; }
  function isWorld() { return window.WeltNahtlos && WeltNahtlos.isWorldMap($gameMap.mapId()); }
  function origin() { var c = WeltNahtlos.chunkOf($gameMap.mapId()); return { x: c.cx * 200 - 12, y: c.cy * 200 - 12 }; }
  function pIdx() {
    var p = $gamePlayer;
    if (A.mode === 'world') { var o = origin(); return (p.y + o.y) * 1000 + p.x + o.x; }
    return p.y * $gameMap.width() + p.x;
  }
  function toLocal(i) {
    if (A.mode === 'world') { var o = origin(); return { x: i % 1000 - o.x, y: Math.floor(i / 1000) - o.y }; }
    var W = $gameMap.width(); return { x: i % W, y: (i / W) | 0 };
  }
  function fromLocal(x, y) {
    if (A.mode === 'world') { var o = origin(); return (y + o.y) * 1000 + x + o.x; }
    return y * $gameMap.width() + x;
  }
  A.worldPos = function() { var o = origin(); return { x: $gamePlayer.x + o.x, y: $gamePlayer.y + o.y }; };
  function dirTo(fx, fy, tx, ty) { var ax = Math.abs(tx - fx), ay = Math.abs(ty - fy); if (ax >= ay && ax > 0) return tx > fx ? 6 : 4; return ty > fy ? 2 : 8; }
  A.dirTo = dirTo;

  function walkDir() {
    if (!A.route || A.hold) return 0;
    var cur = pIdx(), i = A.route.indexOf(cur, Math.max(0, A.ri - 3));
    if (i < 0) i = A.route.indexOf(cur);
    if (i < 0) { A.off = true; return 0; }
    A.off = false; A.ri = i;
    if (i >= A.route.length - 1) return 0;
    var n = toLocal(A.route[i + 1]), p = $gamePlayer;
    return dirTo(p.x, p.y, n.x, n.y);
  }

  // Uebergaenge (Tueren, Ausgaenge) nur betreten, wenn sie das Ziel sind
  function isTrap(x, y) {
    var l = $gameMap.eventsXyNt(x, y);
    for (var i = 0; i < l.length; i++) { var e = l[i]; if (!e.isNormalPriority() && (e._trigger === 1 || e._trigger === 2) && e.page() && e.page().list.some(function(c) { return c.code === 201; })) return true; }
    return false;
  }
  function wallNear(x, y) { var n = 0; [2, 4, 6, 8].forEach(function(d) { if (!$gameMap.isPassable(x, y, d)) n++; }); return Math.min(n, 2); }
  var DIRS = [[2, 0, 1], [4, -1, 0], [6, 1, 0], [8, 0, -1]];
  // Dijkstra ueber (Feld, Richtung) auf der aktuellen Karte. goalFn(x, y); maxR begrenzt den Umkreis
  A.localRoute = function(goalFn, maxR, avoidEvents) {
    var p = $gamePlayer, W = $gameMap.width(), H = $gameMap.height(), N = W * H, ch = p.isInVehicle() ? p.vehicle() : p;
    var best = new Int32Array(N * 5).fill(0x3fffffff), prev = new Int32Array(N * 5).fill(-1), pen = new Int8Array(N).fill(-1), buckets = [];
    var s0 = (p.y * W + p.x) * 5 + 4; best[s0] = 0; buckets[0] = [s0];
    for (var c = 0; c < buckets.length && c < 40000; c++) {
      var b = buckets[c]; if (!b) continue;
      for (var bi = 0; bi < b.length; bi++) {
        var st = b[bi]; if (best[st] !== c) continue;
        var cell = (st / 5) | 0, di = st % 5, cx = cell % W, cy = (cell / W) | 0;
        if (c > 0 && goalFn(cx, cy)) { var cells = [], t = st; while (t >= 0) { cells.unshift((t / 5) | 0); t = prev[t]; } return cells; }
        for (var k = 0; k < 4; k++) {
          var D = DIRS[k], nx = cx + D[1], ny = cy + D[2];
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          if (maxR && (Math.abs(nx - p.x) > maxR || Math.abs(ny - p.y) > maxR)) continue;
          if (p.isInVehicle()) { if (!ch.isMapPassable(cx, cy, D[0])) continue; }
          else if (!$gameMap.isPassable(cx, cy, D[0]) || !$gameMap.isPassable(nx, ny, 10 - D[0])) continue;
          if ($gameMap.eventsXyNt(nx, ny).some(function(e) { return e.isNormalPriority() && (avoidEvents || !(e._moveType > 0)); })) continue;
          if (isTrap(nx, ny) && !goalFn(nx, ny)) continue;
          var n = ny * W + nx; if (pen[n] < 0) pen[n] = p.isInVehicle() ? 0 : wallNear(nx, ny);
          var nc = c + 20 + (di !== 4 && di !== k ? 9 : 0) + pen[n] * 3, ns = n * 5 + k;
          if (nc < best[ns]) { best[ns] = nc; prev[ns] = st; (buckets[nc] || (buckets[nc] = [])).push(ns); }
        }
      }
    }
    return null;
  };
  A.go = function(route, mode, dash) { A.mode = mode; A.route = route; A.ri = 0; A.dash = !!dash; A.arrived = false; A.still = 0; A.err = null; A.off = false; A.repairs = 0; A.goMap = $gameMap.mapId(); return route.length; };
  // Lokales Ziel: Feld (x, y) oder Nachbarfeld davon
  A.goLocal = function(x, y, adj, dash) {
    var r = A.localRoute(function(cx, cy) { return adj ? Math.abs(cx - x) + Math.abs(cy - y) === 1 : cx === x && cy === y; }, 0, false);
    if (!r) { r = A.localRoute(function(cx, cy) { return Math.abs(cx - x) + Math.abs(cy - y) === (adj ? 1 : 0); }, 0, false); }
    if (!r) return -1;
    if (r.length <= 1) { A.arrived = true; A.route = null; return 0; }
    A.mode = 'local'; return A.go(r, 'local', dash);
  };
  // Umweg, wenn etwas im Weg steht oder die Figur abgekommen ist
  function repair() {
    var p = $gamePlayer, set = {}, any = false;
    for (var k = A.ri + 1; k < Math.min(A.route.length, A.ri + 45); k++) { var l = toLocal(A.route[k]); set[l.y * 100000 + l.x] = k; any = true; }
    if (!any) return false;
    var r = A.localRoute(function(x, y) { return set[y * 100000 + x] !== undefined; }, 30, true);
    if (!r) return false;
    var W = $gameMap.width(), last = r[r.length - 1], k2 = set[((last / W) | 0) * 100000 + last % W];
    var cells = r.map(function(c) { return fromLocal(c % W, (c / W) | 0); });
    A.route = cells.concat(A.route.slice(k2 + 1)); A.ri = 0; A.repairs++;
    return true;
  }

  // Texte, Auswahl, Laeden und Kaempfe bedienen
  var waitUntil = 0;
  function textLen() { return $gameMessage.allText().replace(/\\[A-Z]\[\d+\]/g, '').length; }
  function handleUi() {
    var s = scene(), f = A.f; if (!s) return true;
    if (s instanceof Scene_Gameover) { A.gameover = true; A.err = 'GAME OVER (Gegner: ' + A.lastTroop + ')'; return true; }
    if (s instanceof Scene_Battle) {
      var bw = s._messageWindow;
      if ($gameMessage.isBusy() && bw && bw.pause) { if (!waitUntil) waitUntil = f + 40 + textLen() * 1.6; if (f >= waitUntil) { waitUntil = 0; A.pressOk(); } }
      else waitUntil = 0;
      return true;
    }
    if (s instanceof Scene_Shop) {
      if (!A.shopAt) A.shopAt = f + 170;
      if (f >= A.shopAt) { A.shopAt = 0; try { A.shopLog.push(A.buyBest(s)); } catch (e) { A.notes.push('Laden: ' + e); } SceneManager.pop(); }
      return true;
    }
    if (s instanceof Scene_Save) {
      if (s._listWindow && s._listWindow.active) { if (!A.saveAt) A.saveAt = f + 90; if (f >= A.saveAt) { A.saveAt = 0; A.pressOk(); } }
      return true;
    }
    if (s instanceof Scene_MenuBase) { if (!A.menuUntil) A.menuUntil = f + 150; if (f >= A.menuUntil) { A.menuUntil = 0; SceneManager.pop(); } return true; }
    if (!(s instanceof Scene_Map)) return true;
    var mw = s._messageWindow; if (!mw) return false;
    var cw = mw._choiceWindow, nw = mw._numberWindow;
    if (cw && cw.active) {
      if (!waitUntil) { waitUntil = f + 80; var want = A.choices.length ? A.choices[0] : 0; cw.select(Math.min(want, cw.maxItems() - 1)); }
      if (f >= waitUntil) { waitUntil = 0; A.choices.shift(); A.pressOk(); }
      return true;
    }
    if (nw && nw.active) { if (!waitUntil) waitUntil = f + 60; if (f >= waitUntil) { waitUntil = 0; A.pressOk(); } return true; }
    if ($gameMessage.isBusy()) {
      if (mw.pause && !mw._showFast) { if (!waitUntil) waitUntil = f + 72 + textLen() * 2.7 * (A.textSpeed || 1); if (f >= waitUntil) { waitUntil = 0; A.pressOk(); } }
      return true;
    }
    waitUntil = 0;
    return false;
  }
  function busy() { return $gamePlayer.isMoving() || $gamePlayer.isTransferring() || $gameMap.isEventRunning() || $gameMessage.isBusy(); }
  A.idle = function() { var s = scene(); return s instanceof Scene_Map && s.isActive() && !busy() && !SceneManager.isSceneChanging() && $gameMap.mapId() > 0; };

  function tick() {
    try {
      A.f++;
      if (handleUi()) return;
      var s = scene(); if (!(s instanceof Scene_Map) || !s.isActive()) return;
      if (!A.route) return;
      if ($gameMap.mapId() !== A.goMap && !(A.mode === 'world' && isWorld())) { A.route = null; A.mapChanged = true; return; }
      if (busy()) { A.still = 0; return; }
      var cur = pIdx();
      if (cur === A.route[A.route.length - 1]) { A.route = null; A.arrived = true; return; }
      if (cur === A.lastPos) A.still++; else { A.still = 0; A.lastPos = cur; }
      if (A.off || A.still > 24) {
        if (A.still % 25 === 0 || A.off) { if (repair()) { A.off = false; A.still = 1; } else if (A.still > 3600) A.err = 'festgesteckt bei ' + JSON.stringify(A.worldPos ? (isWorld() ? A.worldPos() : { x: $gamePlayer.x, y: $gamePlayer.y }) : 0); }
        if (A.off && A.still++ > 3600) A.err = 'vom Weg abgekommen';
      }
    } catch (e) { A.err = String(e && e.stack || e); }
  }
  var _us = SceneManager.updateScene;
  SceneManager.updateScene = function() { _us.call(this); tick(); };

  // Laden: bessere Ausruestung fuer jede Figur kaufen und anlegen, dazu Heiltraenke
  A.buyBest = function(s) {
    var goods = s._goods || [], out = [];
    var magic = function(a) { return a.currentClass().params[4][10] > a.currentClass().params[2][10]; };
    var cur = null;
    var score = function(it) { if (!it) return 0; var p = it.params, m = magic(cur); return (m ? p[4] * 2 + p[2] * 0.3 : p[2] * 2 + p[4] * 0.3) + p[3] + p[5] + p[6] / 2 + p[0] / 10 + p[1] / 10; };
    var price = function(g, it) { return g[2] === 0 ? it.price : g[3]; };
    goods.forEach(function(g) {
      if (g[0] !== 0) return; var it = $dataItems[g[1]], want = g[1] === 1 ? 6 : g[1] === 5 ? 2 : g[1] === 4 ? 3 : 0;
      while (want && $gameParty.numItems(it) < want && $gameParty.gold() - price(g, it) >= 60) { $gameParty.loseGold(price(g, it)); $gameParty.gainItem(it, 1); out.push(it.name); }
    });
    $gameParty.members().forEach(function(a) {
      cur = a;
      goods.forEach(function(g) {
        if (g[0] === 0) return;
        var it = g[0] === 1 ? $dataWeapons[g[1]] : $dataArmors[g[1]];
        if (!it || !a.canEquip(it)) return;
        var slot = a.equipSlots().indexOf(it.etypeId); if (slot < 0) return;
        var now = a.equips()[slot], pr = price(g, it);
        if (score(it) > score(now) + 1 && $gameParty.gold() - pr >= 60) { $gameParty.loseGold(pr); $gameParty.gainItem(it, 1); a.changeEquip(slot, it); out.push(a.name() + ': ' + it.name); }
      });
    });
    return out;
  };
  // Nach Kaempfen: wie im Menue Heiltraenke / Phoenixfedern benutzen
  A.patchUp = function() {
    var used = [];
    $gameParty.members().forEach(function(a) {
      if (a.isDead() && $gameParty.numItems($dataItems[5]) > 0) { var act = new Game_Action(a); act.setItemObject($dataItems[5]); act.apply(a); $gameParty.consumeItem($dataItems[5]); used.push('Phönixfeder'); }
      if (a.isStateAffected(4) && $gameParty.numItems($dataItems[4]) > 0) { var g = new Game_Action(a); g.setItemObject($dataItems[4]); g.apply(a); $gameParty.consumeItem($dataItems[4]); used.push('Gegengift'); }
      var n = 0;
      while (!a.isDead() && a.hp < a.mhp * 0.6 && $gameParty.numItems($dataItems[1]) > 0 && n++ < 4) { var b = new Game_Action(a); b.setItemObject($dataItems[1]); b.apply(a); $gameParty.consumeItem($dataItems[1]); used.push('Heiltrank'); }
    });
    return used;
  };
  A.status = function() {
    var s = scene(), w = isWorld() && $gameMap.mapId() ? A.worldPos() : null;
    return { scene: s && s.constructor.name, map: $gameMap.mapId(), x: $gamePlayer.x, y: $gamePlayer.y, wx: w && w.x, wy: w && w.y, idle: A.idle(), route: !!A.route, ri: A.ri,
      len: A.route ? A.route.length : 0, arrived: A.arrived, err: A.err, vehicle: $gamePlayer.isInVehicle(), battles: A.battles, repairs: A.repairs, mapChanged: A.mapChanged, fluchten: A.fluchten };
  };
  return 'ok';
})();
// Kampfprotokoll (letzte 60 Aktionen)
(function() {
  var A = window.__auto; A.blog = [];
  var _sa = BattleManager.startAction;
  BattleManager.startAction = function() {
    var s = this._subject, a = s && s.currentAction(), it = a && a.item();
    try { A.blog.push((s.isActor() ? s.name() : s.originalName()) + ' ' + s.hp + 'HP ' + (it ? it.name : '?') + (s.states().length ? ' [' + s.states().map(function(x){ return x.name; }).join(',') + ']' : '')); if (A.blog.length > 60) A.blog.shift(); } catch (e) {}
    return _sa.call(this);
  };
})();
(function() {
  var A = window.__auto;
  var _ap = Game_Action.prototype.apply;
  Game_Action.prototype.apply = function(target) {
    _ap.call(this, target);
    try { var r = target.result(), it = this.item(); A.blog.push('  -> ' + (target.isActor() ? target.name() : target.originalName()) + ': ' + (it ? it.name : '') + ' ' + (r.missed ? 'verfehlt' : r.evaded ? 'ausgewichen' : (r.hpDamage + ' Schaden')) + (r.critical ? ' krit' : '')); if (A.blog.length > 80) A.blog.shift(); } catch (e) {}
  };
})();

(function() {
  // Rundenprotokoll (Balance-Messung v0.2): je Kampf Gruppe, Runden und Ausgang in A.kampfLog (A.log bleibt fuer Marken)
  var A = window.__auto; if (!A || A.kampfLog) return;
  A.kampfLog = [];
  var _eb = BattleManager.endBattle;
  BattleManager.endBattle = function(result) {
    try { var id = $gameTroop._troopId; A.kampfLog.push({ truppe: id, name: $dataTroops[id] && $dataTroops[id].name, runden: $gameTroop.turnCount(), sieg: result === 0 }); if (A.kampfLog.length > 400) A.kampfLog.shift(); } catch (e) {}
    return _eb.call(this, result);
  };
})();
