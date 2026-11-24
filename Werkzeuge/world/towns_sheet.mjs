// Uebersichtsbogen aller Orte (Gitter), node towns_sheet.mjs <out.png> [tileSize]
import fs from 'fs'; import { loadMaster, eventSprites } from './crop.mjs'; import { renderPng } from './lib.mjs'; import { png } from './mcp.mjs';
import { DRAFTS } from './drafts.mjs'; import { buildWorld } from './worldgen.mjs';
const out = process.argv[2], ts = +(process.argv[3] || 6), R = 12, SZ = 72;
const w = loadMaster(); const spr = eventSprites(w);
const ctx = buildWorld(); // nur fuer die (verschobenen) Ortsmitten
const tiles = [];
for (const t of ctx.towns) { const f = out + '.' + t.name.replace(/\W/g, '') + '.png'; renderPng(f, w, { x: t.mx - SZ / 2, y: t.my - SZ / 2, width: SZ, height: SZ, tileSize: ts, sprites: spr }); tiles.push(png.decodePng(fs.readFileSync(f))); fs.rmSync(f); console.log(t.name, t.mx - R, t.my - R); }
const cw = tiles[0].width, ch = tiles[0].height, cols = 4, rows = Math.ceil(tiles.length / cols), o = { width: cw * cols + (cols - 1) * 4, height: ch * rows + (rows - 1) * 4, data: new Uint8Array((cw * cols + (cols - 1) * 4) * (ch * rows + (rows - 1) * 4) * 4).fill(255) };
tiles.forEach((b, k) => { const ox = (k % cols) * (cw + 4), oy = Math.floor(k / cols) * (ch + 4); for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const si = (y * cw + x) * 4, di = ((oy + y) * o.width + ox + x) * 4; for (let c = 0; c < 4; c++) o.data[di + c] = b.data[si + c]; } });
fs.writeFileSync(out, png.encodePng(o));
