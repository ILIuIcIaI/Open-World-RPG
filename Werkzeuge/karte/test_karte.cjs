// Stummer Test der fertigen Karten-HTML im Headless-Chrome: laden, Fehler sammeln, Ansichten fotografieren.
// Aufruf: node test_karte.cjs <karte.html> <outDir> [breite hoehe [schritte.cjs]] [--cdp 9342]
const { spawn } = require('child_process');
const path = require('path'); const os = require('os'); const fs = require('fs');
const args = process.argv.slice(2), ci = args.indexOf('--cdp');
const PORT = ci >= 0 ? +args.splice(ci, 2)[1] : 9342;   // Chrome-Port (bei parallelen Laeufen einen eigenen waehlen)
const [html, outDir, W = '1400', H = '860', STEPS] = args;
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.mkdirSync(outDir, { recursive: true });
let proc = null;   // eigener Chrome: wird auch bei einem Fehler beendet
(async () => {
  proc = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(os.tmpdir(), 'owrpg-kt-' + Date.now())}`,
    '--mute-audio', `--window-size=${W},${H}`, 'about:blank'], { stdio: 'ignore' });
  let t = null; for (let i = 0; i < 60 && !t; i++) { await sleep(200); try { t = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); } catch (e) {} }
  const ws = new WebSocket(t.find(x => x.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.addEventListener('open', r));
  let id = 0; const pend = new Map(); const logs = [];
  ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
    if (m.method === 'Runtime.exceptionThrown') logs.push('EXCEPTION: ' + JSON.stringify(m.params.exceptionDetails).slice(0, 700));
    if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) logs.push(m.params.type + ': ' + m.params.args.map(a => a.value || a.description || '').join(' ').slice(0, 300)); });
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) logs.push('EVAL: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 500)); return r.result.result && r.result.result.value; };
  const shot = async name => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(outDir, name), Buffer.from(r.result.data, 'base64')); };
  const click = async (x, y) => { for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }); await sleep(400); };
  await send('Runtime.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: +W, height: +H, deviceScaleFactor: 1, mobile: +W < 800 });
  const t0 = Date.now();
  await send('Page.navigate', { url: 'file:///' + path.resolve(html).split(path.sep).join('/') });
  for (let i = 0; i < 300; i++) { await sleep(200); if (await ev('document.readyState === "complete" && !!document.querySelector("#panel h2")')) break; }
  console.log('geladen in', ((Date.now() - t0) / 1000).toFixed(1), 's');
  await sleep(2500); await shot('01-welt.png');
  const steps = require(path.resolve(STEPS || path.join(__dirname, 'test_steps.cjs')));
  await steps({ ev, shot, click, sleep, send });
  console.log('Fehler:', logs.length ? '\n  ' + logs.join('\n  ') : 'keine');
  ws.close(); proc.kill(); process.exit(0);
})().catch(e => { console.error(e); if (proc) proc.kill(); process.exit(1); });
