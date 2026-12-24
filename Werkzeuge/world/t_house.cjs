// Haeuser-Test: alle Wohnhaeuser eines Ortes betreten, Bewohner ansprechen (erste Wahl), Truhe oeffnen; zeigt, was jedes Haus gebracht hat.
const TOWN = process.env.TOWN || 'Lindenfeld';
module.exports = async ({ ev, key, shot, sleep }) => {
  const busy = () => ev('$gameMessage.isBusy() || $gameMap.isEventRunning() || $gamePlayer.isTransferring() || SceneManager._scene.constructor !== Scene_Map || !SceneManager._scene._mapLoaded');
  const finish = async () => { await sleep(200); for (let i = 0; i < 60 && await busy(); i++) { const sc = await ev('SceneManager._scene.constructor.name'); await key(sc === 'Scene_Shop' || sc === 'Scene_Menu' ? 'Escape' : 'Enter'); await sleep(220); } };
  const state = () => ev('JSON.stringify({ g: $gameParty.gold(), xp: $gameActors.actor(1).currentExp(), inv: $gameParty.allItems().map(function(i){ return i.name + "x" + $gameParty.numItems(i); }).join(", ") })').then(JSON.parse);
  // Vorrat fuer Auftraege
  await ev(`[1,1,1,3,4,8,9,9,27].forEach(function(i){ $gameParty.gainItem($dataItems[i], 1); }); true`);
  const homes = JSON.parse(await ev(`JSON.stringify($dataMapInfos.filter(function(m){ return m && m.name.indexOf('${TOWN}: ') === 0; }).map(function(m){ return [m.id, m.name]; }))`));
  console.log('Häuser in', TOWN + ':', homes.length);
  for (const [id, name] of homes) {
    await ev(`$gamePlayer.reserveTransfer(${id}, 6, 8, 8, 2); true`);
    for (let i = 0; i < 40 && await busy(); i++) await sleep(150);
    await sleep(300);
    // Ankunft wie durch die Tuer: ueber dem Ausgang (Innenraeume v0.2)
    await ev(`(function(){ var a = $gameMap.events().filter(function(e){ return e.event().name === 'Ausgang'; })[0]; if (a) { $gamePlayer.locate(a.x, a.y - 1); $gamePlayer.setDirection(8); } return true; })()`);
    const evs = JSON.parse(await ev(`JSON.stringify($gameMap.events().filter(function(e){ return e.event().name !== 'Ausgang' && !/^Deko:/.test(e.event().name); }).map(function(e){ return { id: e.eventId(), n: e.event().name, x: e.x, y: e.y }; }))`));
    const before = await state();
    const talked = [];
    for (const e of evs) {
      const ok = await ev(`(function(){ var c = [[0,1,8],[1,0,4],[-1,0,6],[0,-1,2]]; for (var i = 0; i < 4; i++) { var x = ${e.x} + c[i][0], y = ${e.y} + c[i][1]; if ($gameMap.isPassable(x, y, c[i][2]) && !$gameMap.eventsXy(x, y).length) { $gamePlayer.locate(x, y); $gamePlayer.setDirection(c[i][2]); return true; } } return false; })()`);
      if (!ok) { talked.push(e.n + ' (nicht erreichbar!)'); continue; }
      await key('Enter'); await finish(); talked.push(e.n);
    }
    const after = await state();
    const diff = [];
    if (after.g !== before.g) diff.push(`Gold ${before.g}->${after.g}`);
    if (after.xp !== before.xp) diff.push(`EP ${before.xp}->${after.xp}`);
    if (after.inv !== before.inv) diff.push(`Inventar: ${after.inv}`);
    console.log(`  ${name}: ${talked.join(', ')} | ${diff.join(' | ') || 'nichts Greifbares (Dienst oder Text)'}`);
  }
  await shot('60-haus.png');
};
