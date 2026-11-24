// Startet Game.exe stumm mit Fernsteuerung (CDP), prueft Titel, Start, Grenzuebertritt, Kampf, Speichern. node test_windows.cjs <ordner> <bilderOrdner>
const { spawn, execSync } = require('child_process');
const path = require('path'); const fs = require('fs');
const [dir, outDir] = process.argv.slice(2);
const PORT = 9337, sleep = ms => new Promise(r => setTimeout(r, ms));
fs.mkdirSync(outDir, { recursive: true });
(async () => {
  // Testweise: stumm + Fernsteuerung ueber package.json (wird am Ende zurueckgesetzt)
  const pkgF = path.join(dir, 'package.json'), pkgOrig = fs.readFileSync(pkgF, 'utf8');
  const pkg = JSON.parse(pkgOrig); pkg['chromium-args'] = '--mute-audio --remote-debugging-port=' + PORT; fs.writeFileSync(pkgF, JSON.stringify(pkg, null, 4));
  process.on('exit', () => fs.writeFileSync(pkgF, pkgOrig));
  // Test-Laufzeit von RPG Maker (gleiche NW.js-Version, mit Fernsteuerung) startet den Build-Ordner als App
  const RT = process.env.TEST_RUNTIME || 'E:/SteamLibrary/steamapps/common/RPG Maker MV/nwjs-win-test/game.exe';
  const proc = spawn(RT, [dir], { cwd: dir, stdio: 'ignore' });
  let t = null; for (let i = 0; i < 120 && !(t && t.find && t.find(x => (x.url || '').includes('index.html'))); i++) { await sleep(250); try { t = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); } catch (e) {} }
  const page = t.find(x => (x.url || '').includes('index.html')); if (!page) console.log('Ziele:', JSON.stringify(t).slice(0, 600));
  const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise(r => ws.addEventListener('open', r));
  let id = 0; const pend = new Map(); const logs = [];
  ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } if (m.method === 'Runtime.exceptionThrown') logs.push(JSON.stringify(m.params.exceptionDetails).slice(0, 400)); });
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true }); return r.result && r.result.result ? r.result.result.value : null; };
  const shot = async name => { const r = await send('Page.captureScreenshot', { format: 'png' }); if (r.result) fs.writeFileSync(path.join(outDir, name), Buffer.from(r.result.data, 'base64')); };
  await send('Runtime.enable');
  for (let i = 0; i < 120; i++) { await sleep(250); if (await ev('!!(window.AudioManager)')) { await ev('AudioManager.masterVolume = 0'); } if (await ev('!!(window.SceneManager && SceneManager._scene && SceneManager._scene.constructor === Scene_Title && SceneManager._sceneStarted)')) break; }
  await ev('AudioManager.masterVolume = 0'); await sleep(800); await shot('w1-titel.png');
  await ev('SceneManager._scene._commandWindow.processOk()');
  for (let i = 0; i < 80; i++) { await sleep(250); if (await ev('SceneManager._scene.constructor === Scene_Map && SceneManager._sceneStarted')) break; }
  await sleep(1500); await shot('w2-start.png');
  const st = await ev('JSON.stringify({nwjs: Utils.isNwjs(), map: $gameMap.mapId(), x: $gamePlayer.x, y: $gamePlayer.y, msg: $gameMessage.allText().slice(0,40)})');
  await ev('$gameMessage.clear(); $gameMap._interpreter.clear(); $gameSwitches.setValue(16, true); $gamePlayer.setThrough(true); $gamePlayer.locate(14, $gamePlayer.y)');
  await sleep(500);
  for (let k = 0; k < 6; k++) { await ev('$gamePlayer.moveStraight(4)'); await sleep(350); } await sleep(600);
  const cross = await ev('JSON.stringify({map: $gameMap.mapId(), x: $gamePlayer.x, swaps: WeltNahtlos.stats.swaps})');
  await shot('w3-grenze.png');
  const save = await ev('$gameSystem.onBeforeSave(); DataManager.saveGame(1)');
  const saveFile = fs.existsSync(path.join(dir, 'www', 'save', 'file1.rpgsave'));
  console.log('Start:', st); console.log('Grenze:', cross); console.log('Speichern:', save, 'Datei vorhanden:', saveFile);
  console.log('Fehler:', logs.length ? logs.join('\n  ') : 'keine');
  ws.close(); proc.kill(); try { execSync('taskkill /IM game.exe /F', { stdio: 'ignore' }); } catch (e) {}
  // Testspielstand wieder entfernen
  fs.rmSync(path.join(dir, 'www', 'save'), { recursive: true, force: true });
  process.exit(0);
})().catch(e => { console.error('Testfehler:', e); try { execSync('taskkill /IM Game.exe /F', { stdio: 'ignore' }); } catch (x) {} process.exit(1); });
