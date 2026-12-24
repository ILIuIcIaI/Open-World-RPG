// Kontaktbogen: alle Figuren (Vorderansicht) der RTP-Charakterdateien. node charsheet.mjs <out>
import fs from 'fs'; import { png } from './mcp.mjs';
const P = new URL('../../Projekt/img/characters/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1').replace(/%20/g, ' ');
const files = ['Actor1', 'Actor2', 'Actor3', 'People1', 'People2', 'People3', 'People4', 'Evil', 'Monster'];
const S = 2, cw = 48, ch = 48, W = 8 * cw * S, H = files.length * ch * S;
const o = { width: W, height: H, data: new Uint8Array(W * H * 4).fill(60) };
files.forEach((f, r) => {
  const b = png.decodePng(fs.readFileSync(P + f + '.png'));
  for (let i = 0; i < 8; i++) {
    const sx = (i % 4) * 3 * cw + cw, sy = Math.floor(i / 4) * 4 * ch;
    for (let y = 0; y < ch * S; y++) for (let x = 0; x < cw * S; x++) {
      const si = ((sy + (y / S | 0)) * b.width + sx + (x / S | 0)) * 4, di = ((r * ch * S + y) * W + i * cw * S + x) * 4;
      if (b.data[si + 3] > 0) for (let k = 0; k < 3; k++) o.data[di + k] = b.data[si + k];
      o.data[di + 3] = 255;
    }
  }
});
fs.writeFileSync(process.argv[2], png.encodePng(o));
