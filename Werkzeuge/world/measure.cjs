// Misst Ladezeit, Wechselzeit an Kartengrenzen und Bildrate in einem Headless-Chrome.
// Aufruf: node measure.cjs <url> [cpuDrossel=1] [schritte=60]
// Beispiel: node measure.cjs http://127.0.0.1:8401/index.html 4
const { spawn } = require('child_process');
const path = require('path');
const os = require('os');
const [url, throttle = '1', stepsArg = '60', outShot] = process.argv.slice(2);
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9334;
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const profile = path.join(os.tmpdir(), 'owrpg-cdp-' + Date.now());
  const proc = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--window-size=816,624',
    '--autoplay-policy=no-user-gesture-required', '--mute-audio', '--enable-gpu', '--use-angle=d3d11', 'about:blank'], { stdio: 'ignore' });
  let targets = null;
  for (let i = 0; i < 50 && !targets; i++) { await sleep(200); try { targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); } catch (e) {} }
  const page = targets.find(t => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener('open', r));
  let id = 0; const pending = new Map(); const logs = [];
  ws.addEventListener('message', ev => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
    if (msg.method === 'Runtime.exceptionThrown') logs.push('EXCEPTION: ' + JSON.stringify(msg.params.exceptionDetails).slice(0, 500));
    if (msg.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(msg.params.type))
      logs.push(msg.params.type + ': ' + msg.params.args.map(a => a.value || a.description || '').join(' ').slice(0, 300));
  });
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result && r.result.result ? r.result.result.value : r; };
  await send('Runtime.enable'); await send('Page.enable');
  if (+throttle > 1) await send('Emulation.setCPUThrottlingRate', { rate: +throttle });

  const t0 = Date.now();
  await send('Page.navigate', { url });
  let tTitle = null;
  for (let i = 0; i < 600; i++) { await sleep(100); if (await ev('!!(window.SceneManager && SceneManager._scene && SceneManager._scene.constructor === Scene_Title && SceneManager.isCurrentSceneStarted())')) { tTitle = Date.now() - t0; break; } }
  const t1 = Date.now();
  await ev('SceneManager._scene._commandWindow.processOk(); true');
  let tMap = null;
  for (let i = 0; i < 600; i++) { await sleep(50); if (await ev('!!(SceneManager._scene && SceneManager._scene.constructor === Scene_Map && SceneManager.isCurrentSceneStarted())')) { tMap = Date.now() - t1; break; } }
  await sleep(1500);
  const info0 = await ev(`JSON.stringify({renderer: Graphics.isWebGL() ? 'WebGL' : 'Canvas', map: $gameMap.mapId(), x: $gamePlayer.x, y: $gamePlayer.y, events: $gameMap.events().length,
    cache: Object.keys(WeltNahtlos.cache), gl: (function(){ try { var g = Graphics._renderer.gl; var d = g.getExtension('WEBGL_debug_renderer_info'); return d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : '?'; } catch(e) { return 'n/a'; } })()})`);

  // Frame-Messung einbauen und automatisch laufen: erst nach Osten, dann nach Sueden (durch alles hindurch)
  await ev(`(function(){
    window.__ft = []; var last = performance.now();
    (function loop(t){ window.__ft.push(t - last); last = t; requestAnimationFrame(loop); })(performance.now());
    $gamePlayer.setThrough(true); $gamePlayer.setMoveSpeed(5);
    window.__walk = { dir: 6, left: ${+stepsArg}, phase: 0 };
    var _u = Scene_Map.prototype.updateMain;
    Scene_Map.prototype.updateMain = function() {
      var w = window.__walk;
      if (w.left > 0 && !$gamePlayer.isMoving()) { $gamePlayer.moveStraight(w.dir); w.left--; if (w.left === 0 && w.phase === 0) { w.phase = 1; w.dir = 2; w.left = ${+stepsArg}; } }
      _u.call(this);
    };
    return true; })()`);
  // Startpunkt nahe an die Ost- und Suedgrenze setzen, damit beide Grenzen ueberschritten werden
  await ev(`(function(){ var K = WeltNahtlos.K, R = WeltNahtlos.R; $gamePlayer.locate(R + K - 20, R + K - 20 - ${+stepsArg} + 30); return true; })()`);
  for (let i = 0; i < 400; i++) { await sleep(100); if (await ev('window.__walk.left === 0 && window.__walk.phase === 1 && !$gamePlayer.isMoving()')) break; }
  await sleep(500);
  const res = await ev(`JSON.stringify((function(){
    var ft = window.__ft.slice(5).sort(function(a,b){return a-b;}); var n = ft.length;
    var avg = ft.reduce(function(a,b){return a+b;},0) / n;
    return { frames: n, fpsAvg: Math.round(1000 / avg * 10) / 10, p50: Math.round(ft[Math.floor(n*0.5)]*10)/10, p95: Math.round(ft[Math.floor(n*0.95)]*10)/10,
      p99: Math.round(ft[Math.floor(n*0.99)]*10)/10, worst: Math.round(ft[n-1]*10)/10, over50ms: ft.filter(function(v){return v>50;}).length,
      stats: WeltNahtlos.stats, map: $gameMap.mapId(), x: $gamePlayer.x, y: $gamePlayer.y, heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize/1048576) : null };
  })())`);
  if (outShot) { const r = await send('Page.captureScreenshot', { format: 'png' }); require('fs').writeFileSync(outShot, Buffer.from(r.result.data, 'base64')); }
  console.log(JSON.stringify({ throttle: +throttle, titleMs: tTitle, newGameToMapMs: tMap, start: JSON.parse(info0), walk: JSON.parse(res) }, null, 1));
  console.log('Fehler/Warnungen:', logs.length ? '\n  ' + logs.slice(0, 10).join('\n  ') : 'keine');
  ws.close(); proc.kill(); process.exit(0);
})().catch(e => { console.error('Messfehler:', e); process.exit(1); });
