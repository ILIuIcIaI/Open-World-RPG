// Startet einen lokalen Server fuer das Projekt und einen stummen Headless-Chrome mit render_page.js.
// start() -> { ev(expr), region(...), close() }
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');

const PROJ = path.resolve(__dirname, '../../Projekt');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png' };
const sleep = ms => new Promise(r => setTimeout(r, ms));

function serve(port) {
  const page = '<!doctype html><meta charset="utf-8"><body><script src="js/libs/pixi.js"></script>' +
    '<script src="js/libs/pixi-tilemap.js"></script><script src="js/rpg_core.js"></script><script src="js/rpg_managers.js"></script><script src="__render_page.js"></script></body>';
  const srv = http.createServer((req, res) => {
    const url = decodeURIComponent(req.url.split('?')[0]);
    if (url === '/__karte.html') { res.writeHead(200, { 'Content-Type': TYPES['.html'] }); res.end(page); return; }
    const file = url === '/__render_page.js' ? path.join(__dirname, 'render_page.js') : path.join(PROJ, url);
    if (!file.startsWith(__dirname) && !file.startsWith(PROJ) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(r => srv.listen(port, '127.0.0.1', () => r(srv)));
}

async function start({ port = 8461, cdp = 9341 } = {}) {
  const srv = await serve(port);
  const proc = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${cdp}`, `--user-data-dir=${path.join(os.tmpdir(), 'owrpg-karte-' + Date.now())}`,
    '--mute-audio', '--disable-background-timer-throttling', '--window-size=800,600', 'about:blank'], { stdio: 'ignore' });
  let t = null; for (let i = 0; i < 60 && !t; i++) { await sleep(200); try { t = await (await fetch(`http://127.0.0.1:${cdp}/json/list`)).json(); } catch (e) {} }
  const ws = new WebSocket(t.find(x => x.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.addEventListener('open', r));
  let id = 0; const pend = new Map(); const errors = [];
  ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
    if (m.method === 'Runtime.exceptionThrown') errors.push(JSON.stringify(m.params.exceptionDetails).slice(0, 500)); });
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.result && r.result.exceptionDetails) throw new Error('Seitenfehler: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 800));
    return r.result.result.value;
  };
  await send('Runtime.enable'); await send('Page.enable');
  await send('Page.navigate', { url: `http://127.0.0.1:${port}/__karte.html` });
  for (let i = 0; i < 100; i++) { await sleep(100); try { if (await ev('!!window.KARTE')) break; } catch (e) {} }
  const toBuf = d => Buffer.from(d.slice(d.indexOf(',') + 1), 'base64');
  return {
    ev, errors, send, sleep, port,
    async region(mapId, ox, oy, w, h, scale, q = 0.82) { return toBuf(await ev(`KARTE.region(${mapId},${ox},${oy},${w},${h},${scale},${q})`)); },
    async exportTarget(name, q = 0.82) { return toBuf(await ev(`KARTE.exportTarget(${JSON.stringify(name)},${q})`)); },
    close() { try { ws.close(); } catch (e) {} proc.kill(); srv.close(); },
  };
}
module.exports = { start, PROJ };
