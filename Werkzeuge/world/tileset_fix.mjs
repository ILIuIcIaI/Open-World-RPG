// Passt die Kachel-Eigenschaften (Tilesets.json) fuer dieses Projekt an. Wird von gen_world aufgerufen (mehrfach ausfuehrbar).
import fs from 'fs';
import path from 'path';
import { PROJ } from './lib.mjs';

export function fixTilesets() {
  const f = path.join(PROJ, 'data/Tilesets.json');
  const ts = JSON.parse(fs.readFileSync(f, 'utf8'));
  const out = ts[2].flags, ins = ts[3].flags;
  const star = (fl, id) => { fl[id] = (fl[id] & ~0x0f) | 0x10; };
  // Aussen: Baumkronen, die sonst sperren, als "ueber Figuren" (Stern) zeichnen
  for (const id of [158, 169]) star(out, id);
  // Innen: Decken/Wandoberseiten (A4 Oberseiten-Arten) immer gesperrt
  for (let kind = 80; kind < 128; kind++) {
    if (Math.floor((kind - 80) / 8) % 2 !== 0) continue;
    const base = 5888 + (kind - 80) * 48;
    for (let s = 0; s < 48; s++) ins[base + s] |= 0x0f;
  }
  fs.writeFileSync(f, JSON.stringify(ts));
}
