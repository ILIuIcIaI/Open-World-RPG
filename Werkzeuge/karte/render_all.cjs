// Rendert alle Bilder fuer die interaktive Karte nach <Cache-Ordner>/img (WebP), Cache-Ordner siehe cache.cjs
// (Umgebungsvariable KARTE_CACHE, sonst Builds/karte-cache).
// Welt (8 px je Feld, 25 Teile), Uebersicht (2 px), Orte (48 px), Nahaufnahmen der Orte in der Wildnis (24 px),
// Innenraeume (48 px, Originalgroesse) und Dungeons (24 px).
// Aufruf: node render_all.cjs [--neu] [--port 8461] [--cdp 9341]   (ohne --neu werden vorhandene Bilder behalten)
const fs = require('fs');
const path = require('path');
const { start } = require('./renderer.cjs');
const data = require('./extract.cjs');

const OUT = path.join(require('./cache.cjs'), 'img');
const NEU = process.argv.includes('--neu');
const opt = (n, d) => { const i = process.argv.indexOf(n); return i > 1 ? +process.argv[i + 1] : d; };
const PORT = opt('--port', 8461), CDP = opt('--cdp', 9341);   // Server- und Chrome-Port (bei parallelen Laeufen eigene Ports)
const K = 200, R = 12, COLS = 5;
const WORLD_PX = 8, TOWN_PX = 48, CROP_PX = 24, INNER_PX = 48, DUNGEON_PX = 24, OVER_PX = 2;
const Q = 0.8;
fs.mkdirSync(OUT, { recursive: true });
const have = n => !NEU && fs.existsSync(path.join(OUT, n + '.webp'));
const save = (n, buf) => fs.writeFileSync(path.join(OUT, n + '.webp'), buf);

// Weltausschnitt in Stuecke zerlegen, die jeweils in genau einem Kartenkern liegen (hoechstens 50 x 50 Felder)
function pieces(x, y, w, h) {
  const out = [];
  for (let py = y; py < y + h;) {
    const ph = Math.min(50, y + h - py, K - (py % K));
    for (let px = x; px < x + w;) {
      const pw = Math.min(50, x + w - px, K - (px % K));
      const cx = Math.floor(px / K), cy = Math.floor(py / K);
      out.push({ map: 1 + cy * COLS + cx, mx: px - cx * K + R, my: py - cy * K + R, wx: px, wy: py, w: pw, h: ph });
      px += pw;
    }
    py += ph;
  }
  return out;
}

(async () => {
  const r = await start({ port: PORT, cdp: CDP });
  const t0 = Date.now();
  const log = s => console.log(`[${((Date.now() - t0) / 1000).toFixed(0)} s] ${s}`);
  async function worldImage(name, x, y, w, h, px) {
    const s = px / 48;
    x = Math.max(0, x); y = Math.max(0, y); w = Math.min(w, 1000 - x); h = Math.min(h, 1000 - y);
    await r.ev(`KARTE.newTarget(${JSON.stringify(name)}, ${Math.round(w * px)}, ${Math.round(h * px)})`);
    for (const p of pieces(x, y, w, h))
      await r.ev(`KARTE.blit(${JSON.stringify(name)}, ${p.map}, ${p.mx}, ${p.my}, ${p.w}, ${p.h}, ${(p.wx - x) * px}, ${(p.wy - y) * px}, ${s})`);
    return { x, y, w, h };
  }

  // Welt in 25 Teilen + Uebersicht
  const needWorld = [...Array(25).keys()].some(i => !have('w' + i)) || !have('overview');
  if (needWorld) {
    await r.ev(`KARTE.newTarget('overview', ${1000 * OVER_PX}, ${1000 * OVER_PX})`);
    for (let i = 0; i < 25; i++) {
      const cx = i % COLS, cy = Math.floor(i / COLS);
      await worldImage('w' + i, cx * K, cy * K, K, K, WORLD_PX);
      await r.ev(`KARTE.blitTarget('w${i}', 'overview', ${cx * K * OVER_PX}, ${cy * K * OVER_PX}, ${K * OVER_PX}, ${K * OVER_PX})`);
      save('w' + i, await r.exportTarget('w' + i, Q));
      log('Welt ' + (i + 1) + '/25');
    }
    save('overview', await r.exportTarget('overview', 0.85));
  }

  // Orte
  for (const t of data.towns) {
    const n = 'town_' + t.name.replace(/[^A-Za-z]/g, '');
    if (have(n)) continue;
    await worldImage(n, t.box.x, t.box.y, t.box.w, t.box.h, TOWN_PX);
    save(n, await r.exportTarget(n, Q));
    log('Ort ' + t.name);
  }

  // Nahaufnahmen fuer alles Ansprechbare in der Wildnis (ohne Gegner und Tiere)
  const crops = data.worldEvents.filter(e => !e.town && !['enemy', 'animal'].includes(e.k));
  let nc = 0;
  for (const e of crops) {
    const n = `crop_${e.x}_${e.y}`;
    if (have(n)) continue;
    await worldImage(n, e.x - 7, e.y - 5, 15, 10, CROP_PX);
    save(n, await r.exportTarget(n, Q));
    if (++nc % 25 === 0) log('Nahaufnahmen ' + nc);
  }

  // Innenraeume und Dungeons
  for (const m of Object.values(data.maps)) {
    const n = 'map' + m.id;
    if (have(n)) continue;
    const px = m.kind === 'dungeon' ? DUNGEON_PX : INNER_PX;
    save(n, await r.region(m.id, 0, 0, m.w, m.h, px / 48, Q));
  }
  log('Innenräume und Dungeons fertig');
  if (r.errors.length) console.log('Seitenfehler:', r.errors.slice(0, 5));
  const files = fs.readdirSync(OUT);
  const total = files.reduce((s, f) => s + fs.statSync(path.join(OUT, f)).size, 0);
  console.log(`${files.length} Bilder, ${(total / 1e6).toFixed(1)} MB`);
  r.close();
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
