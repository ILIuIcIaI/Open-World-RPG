// Rendert einen Ausschnitt der fertigen Welt aus den Teilkarten im Projekt (inkl. Event-Grafiken).
// Aufruf: node crop.mjs <weltX> <weltY> <breite> <hoehe> <tileSize> <out.png> [pass]
// Koordinaten sind Weltkoordinaten (0..999); pass = Begehbarkeit einblenden
import fs from 'fs';
import path from 'path';
import { World, renderPng, PROJ } from './lib.mjs';
import { png } from './mcp.mjs';

const K = 200, R = 12, COLS = 5, ROWS = 5;
export function loadMaster() {
  const MW = COLS * K + 2 * R, w = new World(MW, MW);
  for (let cy = 0; cy < ROWS; cy++) for (let cx = 0; cx < COLS; cx++) {
    const m = JSON.parse(fs.readFileSync(path.join(PROJ, 'data', `Map${String(1 + cy * COLS + cx).padStart(3, '0')}.json`), 'utf8'));
    const S = m.width;
    const x0 = cx === 0 ? 0 : R, y0 = cy === 0 ? 0 : R, x1 = cx === COLS - 1 ? S : R + K, y1 = cy === ROWS - 1 ? S : R + K;
    for (let z = 0; z < 6; z++) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) w.set(cx * K + x, cy * K + y, z, m.data[(z * S + y) * S + x]);
    for (const e of m.events) if (e) w.events.push({ ...e, x: cx * K + e.x, y: cy * K + e.y });
  }
  return w;
}
const imgCache = {};
export function eventSprites(w) {
  const out = [];
  for (const e of w.events) {
    const im = e.pages[0].image; if (!im.characterName) continue;
    const f = path.join(PROJ, 'img/characters', im.characterName + '.png');
    if (!fs.existsSync(f)) continue;
    const bmp = imgCache[f] || (imgCache[f] = png.decodePng(fs.readFileSync(f)));
    const big = im.characterName.startsWith('$') || im.characterName.startsWith('!$');
    const cw = big ? bmp.width / 3 : bmp.width / 12, ch = big ? bmp.height / 4 : bmp.height / 8;
    const bx = big ? 0 : (im.characterIndex % 4) * 3 * cw, by = big ? 0 : Math.floor(im.characterIndex / 4) * 4 * ch;
    const dirRow = { 2: 0, 4: 1, 6: 2, 8: 3 }[im.direction] || 0;
    out.push({ x: e.x, y: e.y, bitmap: bmp, sx: bx + (im.pattern ?? 1) * cw, sy: by + dirRow * ch, sw: cw, sh: ch });
  }
  return out;
}
if (process.argv[1] && process.argv[1].endsWith('crop.mjs')) {
  const [x, y, wd, ht, ts, out, pass] = process.argv.slice(2);
  const w = loadMaster();
  renderPng(out, w, { x: +x + R, y: +y + R, width: +wd, height: +ht, tileSize: +ts, passability: pass === 'pass', sprites: eventSprites(w) });
  console.log('PNG', out);
}
