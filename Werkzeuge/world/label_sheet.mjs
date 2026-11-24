// Zeichnet ein Tileset-Blatt mit Index-Nummern pro Kachel (zum Nachschlagen). node label_sheet.mjs <png> <out> [cols8split]
import fs from 'fs';
import { png } from './mcp.mjs';
const [src, out, mode] = process.argv.slice(2);
const b = png.decodePng(fs.readFileSync(src));
const D = ["111101101101111","010110010010111","111001111100111","111001111001111","101101111001001","111100111001111","111100111101111","111001001001001","111101111101111","111101111001111"];
const S = 2; // Bild 2x vergroessert? nein: Original, Ziffern klein
const o = { width: b.width, height: b.height, data: new Uint8Array(b.data) };
const put = (x, y, c) => { if (x < 0 || y < 0 || x >= o.width || y >= o.height) return; const i = (y * o.width + x) * 4; o.data[i] = c[0]; o.data[i+1] = c[1]; o.data[i+2] = c[2]; o.data[i+3] = 255; };
const cols = b.width / 48, rows = b.height / 48;
for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
  for (let k = 0; k < 48; k++) { put(c*48+k, r*48, [255,0,0]); put(c*48, r*48+k, [255,0,0]); }
  const idx = mode === 'a5' ? r * 8 + c : (c >= 8 ? 128 : 0) + r * 8 + (c % 8);
  const t = String(idx);
  for (let y = 0; y < 13; y++) for (let x = 0; x < t.length * 8 + 2; x++) put(c*48+1+x, r*48+1+y, [0,0,0]);
  [...t].forEach((ch, i) => { const g = D[+ch]; for (let gy = 0; gy < 5; gy++) for (let gx = 0; gx < 3; gx++) if (g[gy*3+gx] === '1')
    for (let a = 0; a < 2; a++) for (let bb = 0; bb < 2; bb++) put(c*48+3+i*8+gx*2+a, r*48+2+gy*2+bb, [255,255,0]); });
}
fs.writeFileSync(out, png.encodePng(o));
