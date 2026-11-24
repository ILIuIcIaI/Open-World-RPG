// Sichtbare Gegner: verfolgt er, startet der Kampf bei Beruehrung, verschwindet er danach? Keine Zufallskaempfe mehr?
module.exports = async ({ ev, key, shot, sleep }) => {
  // Zufallsbegegnungen: 200 Schritte laufen ohne Kampf (Wiese um Lindenfeld)
  console.log('Begegnungsliste der Karte:', await ev('$gameMap.encounterList().length'));
  // naechsten Gegner auf dieser Teilkarte suchen und 3 Felder daneben stellen
  const g = JSON.parse(await ev(`JSON.stringify((function(){ var p = $gamePlayer, best = null, bd = 1e9; $gameMap.events().forEach(function(e){ if (e.event().name !== 'Gegner') return; var d = Math.abs(e.x - p.x) + Math.abs(e.y - p.y); if (d < bd) { bd = d; best = e; } }); return best ? {id: best.eventId(), x: best.x, y: best.y, note: best.event().note, anzahl: $gameMap.events().filter(function(e){return e.event().name === 'Gegner';}).length} : null; })())`));
  console.log('Gegner auf der Karte:', g && g.anzahl, 'Kennzeichen:', g && g.note);
  await ev(`(function(){ var e = $gameMap.event(${g.id}); for (var d = 1; d < 8; d++) { var c = [[d,0],[-d,0],[0,d],[0,-d]]; for (var i = 0; i < 4; i++) { var x = e.x + c[i][0], y = e.y + c[i][1]; if ($gameMap.isPassable(x, y, 2) && !$gameMap.eventsXy(x, y).length) { $gamePlayer.locate(x, y); return; } } } })(); true`);
  await ev(`(function(){ var e = $gameMap.event(${g.id}); var p = $gamePlayer; p.setDirection(e.x > p.x ? 6 : e.x < p.x ? 4 : e.y > p.y ? 2 : 8); })(); true`);
  const dirKey = await ev(`(function(){ var d = $gamePlayer.direction(); return d === 6 ? 'ArrowRight' : d === 4 ? 'ArrowLeft' : d === 2 ? 'ArrowDown' : 'ArrowUp'; })()`);
  await key(dirKey, 300);
  let battle = false;
  for (let i = 0; i < 60; i++) { await sleep(250); if (await ev('SceneManager._scene.constructor === Scene_Battle')) { battle = true; break; } }
  await sleep(1500); await shot('40-gegner-kampf.png');
  console.log('Gegner hat angegriffen (Kampf):', battle);
  if (battle) { await ev('$gameTroop.members().forEach(function(e){ e.setHp(0); e.refresh(); }); true');
    for (let i = 0; i < 25 && await ev('SceneManager._scene.constructor !== Scene_Map'); i++) { await key('Enter'); await sleep(350); }
    await sleep(800);
    console.log('Nach dem Kampf verschwunden:', await ev(`$gameMap.event(${g.id})._erased`)); }
  // Weglaufen: Gegner langsamer als Figur?
  console.log('Tempo Gegner/Figur:', await ev(`$gameMap.events().find(function(e){return e.event().name === 'Gegner';}).moveSpeed() + ' / ' + $gamePlayer.moveSpeed()`));
  // Bildrate grob: 3 s messen
  console.log('Bilder pro Sekunde:', await ev(`new Promise(function(res){ var n = 0, t0 = performance.now(); (function f(){ n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else res(Math.round(n / 3)); })(); })`));
};
