// Stummer Spieltest im Headless-Chrome: Start, Einleitung, Karte, Bildschirmfotos, Fehler.
// Aufruf: node smoke.cjs <url> <outDir> [script.js]   (script.js: zusaetzliche Testschritte, bekommt {ev, key, shot, sleep})
const { spawn } = require('child_process');
const path = require('path'); const os = require('os'); const fs = require('fs');
const [url, outDir, extra] = process.argv.slice(2);
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9336;
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.mkdirSync(outDir, { recursive: true });
(async () => {
  const proc = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(os.tmpdir(), 'owrpg-smoke-' + Date.now())}`,
    '--window-size=816,624', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--enable-gpu', '--use-angle=d3d11', 'about:blank'], { stdio: 'ignore' });
  let t = null; for (let i = 0; i < 50 && !t; i++) { await sleep(200); try { t = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); } catch (e) {} }
  const ws = new WebSocket(t.find(x => x.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.addEventListener('open', r));
  let id = 0; const pend = new Map(); const logs = [];
  ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
    if (m.method === 'Runtime.exceptionThrown') logs.push('EXCEPTION: ' + JSON.stringify(m.params.exceptionDetails).slice(0, 600));
    if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) logs.push(m.params.type + ': ' + m.params.args.map(a => a.value || a.description || '').join(' ').slice(0, 300)); });
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result && r.result.result ? r.result.result.value : JSON.stringify(r.result); };
  const keyMap = { Enter: 13, Escape: 27, ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39 };
  const key = async (k, hold = 60) => { await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: k, code: k, windowsVirtualKeyCode: keyMap[k], nativeVirtualKeyCode: keyMap[k] }); await sleep(hold); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code: k, windowsVirtualKeyCode: keyMap[k], nativeVirtualKeyCode: keyMap[k] }); await sleep(80); };
  const shot = async name => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(outDir, name), Buffer.from(r.result.data, 'base64')); };
  await send('Runtime.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 816, height: 624, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url });
  for (let i = 0; i < 200; i++) { await sleep(200); if (await ev('!!(window.SceneManager && SceneManager._scene && SceneManager._scene.constructor === Scene_Title && SceneManager._sceneStarted)')) break; }
  await ev('AudioManager.masterVolume = 0; true');
  await send('Page.bringToFront'); await ev('window.focus(); document.body.focus(); true');
  await sleep(1200);
  await shot('01-titel.png');
  await key('Enter'); await sleep(600);
  if (await ev('SceneManager._scene.constructor === Scene_Title')) { console.log('(Taste kam nicht an, starte direkt)'); await ev('SceneManager._scene._commandWindow.processOk(); true'); }
  for (let i = 0; i < 100; i++) { await sleep(200); if (await ev('!!(SceneManager._scene.constructor === Scene_Map && SceneManager._sceneStarted)')) break; }
  await sleep(1500);
  await shot('02-start.png');
  const msg = await ev('$gameMessage.allText()');
  // Einleitung wegklicken
  for (let i = 0; i < 12 && await ev('$gameMessage.isBusy() || $gameMap.isEventRunning()'); i++) { await key('Enter'); await sleep(300); }
  await shot('03-nach-intro.png');
  const st = await ev('JSON.stringify({map: $gameMap.mapId(), x: $gamePlayer.x, y: $gamePlayer.y, intro: $gameSwitches.value(16), events: $gameMap.events().length})');
  console.log('Einleitung:', msg.slice(0, 120).replace(/\n/g, ' | '));
  console.log('Zustand:', st);
  if (extra) await require(path.resolve(extra))({ ev, key, shot, sleep, send });
  console.log('Fehler/Warnungen:', logs.length ? '\n  ' + logs.slice(0, 12).join('\n  ') : 'keine');
  ws.close(); proc.kill(); process.exit(0);
})().catch(e => { console.error('Testfehler:', e); process.exit(1); });
