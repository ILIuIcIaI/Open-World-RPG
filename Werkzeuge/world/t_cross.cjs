// Grenzuebertritt testen (Laufen mit Tasten ueber die Teilkarten-Grenze), Speichern/Laden, Kampf-Szene.
module.exports = async ({ ev, key, shot, sleep }) => {
  // an die Westgrenze der Start-Teilkarte stellen (Kern beginnt bei x=12) und nach links laufen
  await ev('$gamePlayer.setThrough(true); $gamePlayer.locate(16, $gamePlayer.y); true'); await sleep(600);
  const before = await ev('JSON.stringify({map: $gameMap.mapId(), x: $gamePlayer.x, y: $gamePlayer.y})');
  for (let k = 0; k < 10; k++) await key('ArrowLeft', 260);
  await sleep(600);
  const after = await ev('JSON.stringify({map: $gameMap.mapId(), x: $gamePlayer.x, y: $gamePlayer.y, swaps: WeltNahtlos.stats.swaps, letzterWechselMs: WeltNahtlos.stats.lastSwapMs, cache: Object.keys(WeltNahtlos.cache)})');
  console.log('Grenze vorher:', before, '\n        nachher:', after);
  await shot('20-nach-grenze.png');
  // Speichern und Laden
  console.log('Speichern:', await ev('$gameSystem.onBeforeSave(); DataManager.saveGame(1)'));
  await ev('$gamePlayer.setThrough(false); true');
  // Kampf: Zufallsbegegnung erzwingen
  await ev('BattleManager.setup(1, true, false); $gamePlayer.makeEncounterCount(); SceneManager.push(Scene_Battle); true');
  await sleep(3500); await shot('21-kampf.png');
  console.log('Kampf:', await ev('JSON.stringify({szene: SceneManager._scene.constructor.name, gegner: $gameTroop.members().map(function(e){return e.name();}), hintergrund: [SceneManager._scene._spriteset && SceneManager._scene._spriteset._back1Sprite.bitmap.url, SceneManager._scene._spriteset && SceneManager._scene._spriteset._back2Sprite.bitmap.url]})'));
  await ev('$gameTroop.members().forEach(function(e){ e.setHp(0); e.refresh(); }); true');
  for (let i = 0; i < 20 && await ev('SceneManager._scene.constructor !== Scene_Map'); i++) { await key('Enter'); await sleep(400); }
  console.log('Nach Kampf:', await ev('JSON.stringify({szene: SceneManager._scene.constructor.name, ep: $gameActors.actor(1).currentExp(), gold: $gameParty.gold()})'));
  // Laden
  await ev('DataManager.loadGame(1); $gamePlayer.reserveTransfer($gameMap.mapId(), $gamePlayer.x, $gamePlayer.y); SceneManager.goto(Scene_Map); true'); await sleep(2500);
  console.log('Geladen:', await ev('JSON.stringify({szene: SceneManager._scene.constructor.name, map: $gameMap.mapId(), x: $gamePlayer.x, y: $gamePlayer.y})'));
};
