// Zusatztest Startregion: zur Aeltesten gehen (per Teleport), reden, Weltkarte oeffnen, Bienenhoehle betreten.
module.exports = async ({ ev, key, shot, sleep }) => {
  const clickAll = async () => { for (let i = 0; i < 30 && await ev('$gameMessage.isBusy() || $gameMap.isEventRunning()'); i++) { await key('Enter'); await sleep(250); } };
  // Haus der Aeltesten: Tuer-Event suchen und davor stellen
  const door = await ev(`JSON.stringify((function(){ var e = $gameMap.events().find(function(e){ return e.event().name.indexOf('Haus der Ältesten') === 0; }); return e ? {x: e.x, y: e.y} : null; })())`);
  console.log('Tür Älteste:', door);
  const d = JSON.parse(door);
  await ev(`$gamePlayer.locate(${d.x}, ${d.y + 1}); $gamePlayer.setDirection(8); true`);
  await sleep(400); await key('ArrowUp', 200); await sleep(1500);
  console.log('Nach Tür:', await ev('JSON.stringify({map: $gameMap.mapId(), name: $dataMapInfos[$gameMap.mapId()].name, x: $gamePlayer.x, y: $gamePlayer.y})'));
  await shot('04-aelteste-innen.png');
  // zur Aeltesten laufen: neben sie stellen und reden
  const npc = JSON.parse(await ev(`JSON.stringify((function(){ var e = $gameMap.events().find(function(e){ return e.event().name === 'Älteste Berta'; }); return {x: e.x, y: e.y}; })())`));
  await ev(`$gamePlayer.locate(${npc.x}, ${npc.y + 1}); $gamePlayer.setDirection(8); true`);
  await sleep(300); await key('Enter'); await sleep(500);
  await shot('05-gespraech.png');
  await clickAll();
  console.log('Nach Gespräch:', await ev('JSON.stringify({gold: $gameParty.gold(), karte: $gameParty.hasItem($dataItems[28]), auftrag: $gameSwitches.value(1), traenke: $gameParty.numItems($dataItems[1])})'));
  // raus
  const ex = JSON.parse(await ev(`JSON.stringify((function(){ var e = $gameMap.events().find(function(e){ return e.event().name === 'Ausgang'; }); return {x: e.x, y: e.y}; })())`));
  await ev(`$gamePlayer.locate(${ex.x}, ${ex.y - 1}); true`); await sleep(300); await key('ArrowDown', 200); await sleep(1500);
  console.log('Wieder draußen:', await ev('JSON.stringify({map: $gameMap.mapId(), x: $gamePlayer.x, y: $gamePlayer.y})'));
  // Weltkarte (Allgemeines Ereignis 1)
  await ev('$gameTemp.reserveCommonEvent(1); true'); await sleep(1200); await shot('06-weltkarte.png'); await key('Enter'); await sleep(500);
  // Bienenhoehle: Eingang suchen (auf Nachbarkarten moeglich) -> per Transfer hin
  const all = await ev(`JSON.stringify((function(){ return 1; })())`);
  await ev('$gamePlayer.reserveTransfer(18, 172, 192, 2, 2); true');
  await sleep(2000); await shot('07-unterwegs.png');
};
