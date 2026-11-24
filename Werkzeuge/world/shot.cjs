// Macht ein PNG von einer lokalen HTML-Seite (ganze Seite). Aufruf: node shot.cjs <html> <png> [breite]
const { spawn } = require('child_process');
const path = require('path'); const os = require('os'); const fs = require('fs');
const [html, out, width = '1500'] = process.argv.slice(2);
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9335;
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const proc = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(os.tmpdir(), 'owrpg-shot-' + Date.now())}`,
    '--hide-scrollbars', `--window-size=${width},900`, 'about:blank'], { stdio: 'ignore' });
  let t = null; for (let i = 0; i < 50 && !t; i++) { await sleep(200); try { t = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); } catch (e) {} }
  const ws = new WebSocket(t.find(x => x.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.addEventListener('open', r));
  let id = 0; const pend = new Map(); ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  await send('Page.enable');
  await send('Page.navigate', { url: 'file:///' + path.resolve(html).split(path.sep).join('/') });
  await sleep(1500);
  const m = await send('Runtime.evaluate', { expression: '(function(){var w=document.querySelector(".wrap");var r=w?w.getBoundingClientRect():null;return JSON.stringify(r?[Math.ceil(r.right),Math.ceil(r.bottom)]:[document.documentElement.scrollWidth,document.documentElement.scrollHeight]);})()', returnByValue: true });
  const [w, h] = JSON.parse(m.result.result.value);
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  await sleep(500);
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
  fs.writeFileSync(out, Buffer.from(r.result.data, 'base64'));
  console.log('PNG', out, w + 'x' + h); ws.close(); proc.kill(); process.exit(0);
})();
