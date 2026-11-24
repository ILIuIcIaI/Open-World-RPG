// Dorf-Test: Fund durchsuchen (Gegenstand/Gold, danach leer), Tier ansprechen, Bildrate im Dorf.
module.exports = async ({ ev, key, shot, sleep }) => {
  const busy = () => ev('$gameMessage.isBusy() || $gameMap.isEventRunning()');
  const finish = async () => { for (let i = 0; i < 40 && await busy(); i++) { await key('Enter'); await sleep(250); } };
  const near = name => ev(`JSON.stringify((function(){ var p = $gamePlayer, best = null, bd = 1e9; $gameMap.events().forEach(function(e){ if (e.event().name !== '${name}') return; var d = Math.abs(e.x - p.x) + Math.abs(e.y - p.y); if (d < bd) { bd = d; best = e; } }); return best ? {id: best.eventId(), x: best.x, y: best.y, n: $gameMap.events().filter(function(e){return e.event().name === '${name}';}).length} : null; })())`).then(JSON.parse);
  // neben das Event stellen (begehbares Nachbarfeld) und hinschauen
  const standBy = async id => ev(`(function(){ var e = $gameMap.event(${id}); var c = [[0,1,8],[1,0,4],[-1,0,6],[0,-1,2]]; for (var i = 0; i < 4; i++) { var x = e.x + c[i][0], y = e.y + c[i][1]; if ($gameMap.isPassable(x, y, c[i][2]) && !$gameMap.eventsXy(x, y).length) { $gamePlayer.locate(x, y); $gamePlayer.setDirection(c[i][2]); return true; } } return false; })()`);
  const f = await near('Fund');
  console.log('Funde auf dieser Teilkarte:', f && f.n);
  const before = await ev('$gameParty.gold() + "|" + $gameParty.items().map(function(i){ return i.id + "x" + $gameParty.numItems(i); }).join(",")');
  console.log('Neben Fund gestellt:', await standBy(f.id));
  await key('Enter'); await sleep(400); await shot('50-fund.png'); await finish();
  const after = await ev('$gameParty.gold() + "|" + $gameParty.items().map(function(i){ return i.id + "x" + $gameParty.numItems(i); }).join(",")');
  console.log('Vorher:', before, ' Nachher:', after, ' Fund geleert:', await ev(`$gameSelfSwitches.value([$gameMap.mapId(), ${f.id}, 'A'])`));
  await key('Enter'); await sleep(400); await finish();
  console.log('Zweites Mal unveraendert:', (await ev('$gameParty.gold() + "|" + $gameParty.items().map(function(i){ return i.id + "x" + $gameParty.numItems(i); }).join(",")')) === after);
  const t = await near('Tier');
  console.log('Tiere auf dieser Teilkarte:', t && t.n);
  await ev(`$gameMap.event(${t.id}).setMoveSpeed(1); $gameMap.event(${t.id})._moveType = 0; true`);
  console.log('Neben Tier gestellt:', await standBy(t.id));
  await key('Enter'); await sleep(500); await shot('51-tier.png');
  console.log('Tier spricht:', await ev('$gameMessage.isBusy() || $gameMap.isEventRunning()'));
  await finish();
  console.log('Bilder pro Sekunde im Dorf:', await ev(`new Promise(function(res){ var n = 0, t0 = performance.now(); (function f(){ n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else res(Math.round(n / 3)); })(); })`));
};
