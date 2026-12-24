// Stummer Spieltest im Headless-Chrome: Start, Einleitung, Karte, Bildschirmfotos, Fehler.
// Aufruf: node smoke.cjs <url> <outDir> [script.js] [--ohne-prolog]   (script.js: zusaetzliche Testschritte, bekommt {ev, key, shot, sleep})
// Neues Spiel (v0.2): Traum, Aufwachen im Elternhaus und Dorfmorgen werden durchgeklickt (hoechstens 300 s); --ohne-prolog setzt
// Einleitung, Traum und Dorfmorgen als gesehen und springt direkt zum Weltstart (teststart.cjs).
const { spawn } = require('child_process');
const path = require('path'); const os = require('os'); const fs = require('fs');
const [url, outDir, extra] = process.argv.slice(2).filter(a => !a.startsWith('--'));
const OHNE_PROLOG = process.argv.includes('--ohne-prolog'), START = require('./teststart.cjs');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = +process.env.SMOKE_CDP || 9336;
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
  if (OHNE_PROLOG) await ev(`(function(){ var s = SceneManager._scene; DataManager.setupNewGame(); ${START.ohneProlog()} s._commandWindow.close(); s.fadeOutAll(); SceneManager.goto(Scene_Map); return true; })()`);
  else { await key('Enter'); await sleep(600); }
  if (!OHNE_PROLOG && await ev('SceneManager._scene.constructor === Scene_Title')) { console.log('(Taste kam nicht an, starte direkt)'); await ev('SceneManager._scene._commandWindow.processOk(); true'); }
  for (let i = 0; i < 100; i++) { await sleep(200); if (await ev('!!(SceneManager._scene.constructor === Scene_Map && SceneManager._sceneStarted)')) break; }
  await sleep(1500);
  await shot('02-start.png');
  let msg = await ev('$gameMessage.allText()');
  // Anfang wegklicken: Nachrichten bestaetigen, bis Jorin auf der Weltkarte steht und keine Szene mehr laeuft. Steht er nach dem
  // Aufwachen frei im Elternhaus, geht es per Ortswechsel zum Weltstart (dort laeuft der Dorfmorgen).
  { const ws = START.weltStart(), t0 = Date.now(); let gewechselt = false;
    while (Date.now() - t0 < 300000) {
      const z = JSON.parse(await ev('JSON.stringify({ busy: $gameMessage.isBusy(), lauf: $gameMap.isEventRunning() || $gamePlayer.isTransferring() || SceneManager.isSceneChanging() || SceneManager._scene.constructor !== Scene_Map, welt: $gameMap.mapId() <= 25, intro: $gameSwitches.value(16), text: $gameMessage.allText() })'));
      if (!msg && z.text) msg = z.text;
      if (z.busy) { await key('Enter'); await sleep(250); continue; }
      if (z.lauf) { await sleep(250); continue; }
      if (z.welt) break;
      if (z.intro && !gewechselt) { gewechselt = true; await ev(`$gamePlayer.reserveTransfer(${ws.mapId}, ${ws.x}, ${ws.y}, 2, 0); true`); }
      await sleep(250);
    }
    console.log(`Anfang: ${((Date.now() - t0) / 1000).toFixed(0)} s` + (gewechselt ? ' (Elternhaus per Ortswechsel verlassen)' : '')); }
  await sleep(800);
  await shot('03-nach-intro.png');
  const st = await ev('JSON.stringify({map: $gameMap.mapId(), x: $gamePlayer.x, y: $gamePlayer.y, intro: $gameSwitches.value(16), traum: $gameSwitches.value(23), dorfmorgen: $gameSwitches.value(24), szene: $gameSwitches.value(30), events: $gameMap.events().length})');
  console.log('Einleitung:', msg.slice(0, 120).replace(/\n/g, ' | '));
  console.log('Zustand:', st);
  if (extra) await require(path.resolve(extra))({ ev, key, shot, sleep, send });
  console.log('Fehler/Warnungen:', logs.length ? '\n  ' + logs.slice(0, 12).join('\n  ') : 'keine');
  ws.close(); proc.kill(); process.exit(0);
})().catch(e => { console.error('Testfehler:', e); process.exit(1); });
