// Abläufe testen: Boss Bienenhoehle (Kampf per Skript gewinnen), Selva anwerben, Schiff holen und fahren.
const fs = require('fs');
const P = 'C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/data/';
function where(name) { for (let id = 1; id <= 25; id++) { const m = JSON.parse(fs.readFileSync(P + `Map${String(id).padStart(3, '0')}.json`, 'utf8')); const e = m.events.find(e => e && e.name === name && e.x >= 12 && e.y >= 12 && e.x < 212 && e.y < 212); if (e) return { id, x: e.x, y: e.y }; } return null; }
module.exports = async ({ ev, key, shot, sleep }) => {
  const busy = () => ev('$gameMessage.isBusy() || $gameMap.isEventRunning() || SceneManager._scene.constructor !== Scene_Map');
  const clickAll = async (n = 40) => { for (let i = 0; i < n && await busy(); i++) {
    if (await ev('SceneManager._scene.constructor === Scene_Battle && BattleManager._phase === "input"')) { await ev('$gameTroop.members().forEach(function(e){ e.setHp(0); e.refresh(); }); true'); await sleep(300); }
    await key('Enter'); await sleep(250); } };
  const go = async (mapId, x, y, d = 2) => { await ev(`$gamePlayer.reserveTransfer(${mapId}, ${x}, ${y}, ${d}, 2); true`); await sleep(1800); };
  const talkAt = async (x, y) => { await ev(`$gamePlayer.locate(${x}, ${y + 1}); $gamePlayer.setDirection(8); true`); await sleep(400); await key('Enter'); await sleep(500); };
  // 1) Bienenhoehle: Boss
  const m = JSON.parse(fs.readFileSync(P + 'Map300.json', 'utf8'));
  const boss = m.events.find(e => e && e.name.endsWith('Boss')), exit = m.events.find(e => e && e.name === 'Ausgang');
  await go(300, exit.x, exit.y - 1, 8);
  await shot('10-hoehle.png');
  await go(300, boss.x, boss.y + 1, 8); await talkAt(boss.x, boss.y);
  await sleep(800); await shot('11-boss.png');
  await clickAll(80);
  console.log('Boss Bienenhöhle:', await ev('JSON.stringify({besiegt: $gameSwitches.value(2), honig: $gameParty.hasItem($dataItems[27]), gold: $gameParty.gold(), stufe: $gameActors.actor(1).level, karte: $gameMap.mapId()})'));
  // 2) Selva anwerben
  const s = where('Selva');
  if (s) { await go(s.id, s.x, s.y + 1, 8); await talkAt(s.x, s.y); await shot('12-selva.png');
    for (let i = 0; i < 12 && await busy(); i++) { await key('Enter'); await sleep(300); }
    console.log('Selva:', await ev('JSON.stringify({gruppe: $gameParty.members().map(function(a){return a.name();}), schalter: $gameSwitches.value(11)})')); }
  // 3) Schiff in Moewenkap
  const h = where('Hafenmeisterin Bente');
  if (h) { await go(h.id, h.x, h.y + 1, 8); await talkAt(h.x, h.y); for (let i = 0; i < 12 && await busy(); i++) { await key('Enter'); await sleep(300); }
    const ship = JSON.parse(await ev('JSON.stringify({map: $gameMap.ship()._mapId, x: $gameMap.ship().x, y: $gameMap.ship().y, hier: $gameMap.mapId()})'));
    console.log('Schiff:', JSON.stringify(ship));
    // aufs Schiff: daneben stellen und einsteigen
    await ev(`(function(){ var s = $gameMap.ship(); var d = [[0,1,8],[0,-1,2],[1,0,4],[-1,0,6]]; for (var i = 0; i < 4; i++) { var x = s.x + d[i][0], y = s.y + d[i][1]; if ($gameMap.isPassable(x, y, d[i][2])) { $gamePlayer.locate(x, y); $gamePlayer.setDirection(d[i][2]); return; } } $gamePlayer.locate(s.x, s.y - 1); $gamePlayer.setDirection(2); })(); true`);
    await sleep(400); await key('Enter'); await sleep(1500);
    console.log('An Bord:', await ev('JSON.stringify({imSchiff: $gamePlayer.isInShip(), x: $gamePlayer.x, y: $gamePlayer.y})'));
    await shot('13-schiff.png');
    // ein Stück fahren (Richtung Meer)
    for (let k = 0; k < 6; k++) { await key('ArrowDown', 400); }
    await sleep(500); await shot('14-fahrt.png');
    console.log('Fahrt:', await ev('JSON.stringify({imSchiff: $gamePlayer.isInShip(), karte: $gameMap.mapId(), x: $gamePlayer.x, y: $gamePlayer.y})'));
  }
};
