// Hauptgeschichte automatisch: Aelteste, alle Bosse (Siegel), alle Mitstreiter, Laden, Gasthaus, Truhe, Schattenturm, Ende.
const fs = require('fs');
const P = 'C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt/data/';
const mapJ = id => JSON.parse(fs.readFileSync(P + `Map${String(id).padStart(3, '0')}.json`, 'utf8'));
const infos = JSON.parse(fs.readFileSync(P + 'MapInfos.json', 'utf8'));
function whereWorld(pred) { for (let id = 1; id <= 25; id++) { const e = mapJ(id).events.find(e => e && pred(e) && e.x >= 12 && e.y >= 12 && e.x < 212 && e.y < 212); if (e) return { id, x: e.x, y: e.y, name: e.name }; } return null; }
function whereMap(id, pred) { const e = mapJ(id).events.find(e => e && pred(e)); return e ? { id, x: e.x, y: e.y, name: e.name } : null; }
module.exports = async ({ ev, key, shot, sleep }) => {
  const scene = () => ev('SceneManager._scene.constructor.name');
  const busy = () => ev('$gameMessage.isBusy() || $gameMap.isEventRunning() || SceneManager._scene.constructor !== Scene_Map || $gamePlayer.isTransferring()');
  const run = async (n = 80) => { for (let i = 0; i < n && await busy(); i++) {
    const sc = await scene();
    if (sc === 'Scene_Battle') { if (await ev('BattleManager._phase === "input" || BattleManager._phase === "turn"')) await ev('$gameTroop.members().forEach(function(e){ e.setHp(0); e.refresh(); }); true'); }
    if (sc === 'Scene_Shop') { await ev('SceneManager.pop(); true'); await sleep(500); continue; }
    if (sc === 'Scene_Gameover') { console.log('  !!! GAME OVER'); return; }
    await key('Enter'); await sleep(220); } };
  const go = async (m, x, y, d = 2) => { await ev(`$gamePlayer.reserveTransfer(${m}, ${x}, ${y}, ${d}, 2); true`); for (let i = 0; i < 20; i++) { await sleep(300); if (await ev('!$gamePlayer.isTransferring() && SceneManager._scene.constructor === Scene_Map && SceneManager._sceneStarted')) break; } await sleep(300); };
  const talk = async p => { await go(p.id, p.x, p.y + 1, 8); await ev(`$gamePlayer.locate(${p.x}, ${p.y + 1}); $gamePlayer.setDirection(8); true`); await sleep(250); await key('Enter'); await sleep(400); await run(); };
  const state = () => ev('JSON.stringify({gruppe: $gameParty.members().map(function(a){return a.name()+" St"+a.level;}).join(", "), gold: $gameParty.gold(), siegel: [21,22,23,24,25,26].filter(function(i){return $gameParty.hasItem($dataItems[i]);}).length})');
  // Einleitung schon durch. Aelteste
  const elderMap = infos.find(m => m && m.name === 'Lindenfeld: Haus der Ältesten').id;
  await talk(whereMap(elderMap, e => e.name === 'Älteste Berta'));
  console.log('Älteste:', await state(), 'Auftrag:', await ev('$gameSwitches.value(1)'));
  // Laden testen (Krämer)
  const shopMap = infos.find(m => m && m.name === 'Lindenfeld: Krämerladen').id;
  const sk = whereMap(shopMap, e => e.name === 'Krämer Anton');
  await go(shopMap, sk.x, sk.y + 2, 8); await ev(`$gamePlayer.locate(${sk.x}, ${sk.y + 2}); $gamePlayer.setDirection(8); true`); await sleep(250); await key('Enter'); await sleep(400);
  let shopSeen = false; for (let i = 0; i < 15; i++) { if (await scene() === 'Scene_Shop') { shopSeen = true; await sleep(600); await shot('30-laden.png'); break; } await key('Enter'); await sleep(250); }
  await run(); console.log('Laden geöffnet:', shopSeen);
  // Gasthaus (Thekentest: Wirtin hinter der Theke ansprechen)
  const innMap = infos.find(m => m && m.name === 'Lindenfeld: Gasthaus „Zur Linde“').id;
  const wk = whereMap(innMap, e => e.name === 'Wirtin Hilde');
  const g0 = await ev('$gameParty.gold()');
  await ev('$gameActors.actor(1).gainHp(-50); true');
  await go(innMap, wk.x, wk.y + 2, 8); await ev(`$gamePlayer.locate(${wk.x}, ${wk.y + 2}); $gamePlayer.setDirection(8); true`); await sleep(250); await key('Enter'); await sleep(400); await run();
  console.log('Gasthaus über die Theke: Gold', g0, '->', await ev('$gameParty.gold()'), 'LP voll:', await ev('$gameActors.actor(1).hp === $gameActors.actor(1).mhp'));
  // Mitstreiter
  for (const n of ['Selva', 'Brakka', 'Mira', 'Fenn']) { const p = whereWorld(e => e.name === n); if (!p) { console.log('  fehlt:', n); continue; } await talk(p); }
  console.log('Mitstreiter:', await state());
  // Alle Bosse
  const DUN = infos.filter(m => m && m.id >= 300);
  for (const d of DUN) {
    if (d.name === 'Schattenturm') continue;
    const b = whereMap(d.id, e => e.name.endsWith('Boss'));
    await talk(b);
    console.log(`  ${d.name}:`, await state());
  }
  // Truhe in der Welt
  const ch = whereWorld(e => e.name === 'Truhe');
  if (ch) { const g1 = await ev('$gameParty.gold()'); await talk(ch); console.log('Truhe in der Welt geöffnet:', await ev(`$gameSelfSwitches.value([${ch.id}, ${mapJ(ch.id).events.find(e => e && e.name === 'Truhe' && e.x === ch.x && e.y === ch.y).id}, "A"])`), 'Geheimnisse:', await ev('$gameVariables.value(2)')); }
  // Schattenturm: Eingang in der Welt (mit 6 Siegeln)
  const tor = whereWorld(e => e.name === 'Schattenturm');
  await go(tor.id, tor.x, tor.y + 1, 8); await ev(`$gamePlayer.locate(${tor.x}, ${tor.y + 1}); $gamePlayer.setDirection(8); true`); await sleep(300); await key('ArrowUp', 200); await sleep(500); await run();
  console.log('Schattenturm betreten:', await ev('JSON.stringify({karte: $dataMapInfos[$gameMap.mapId()].name})'));
  await shot('31-schattenturm.png');
  const turm = DUN.find(d => d.name === 'Schattenturm');
  await talk(whereMap(turm.id, e => e.name.endsWith('Boss')));
  await sleep(1500); await run(60);
  console.log('Ende:', await ev('JSON.stringify({endboss: $gameSwitches.value(10), karte: $gameMap.mapId(), x: $gamePlayer.x, y: $gamePlayer.y, szene: SceneManager._scene.constructor.name})'), await state());
  await shot('32-ende.png');
};
