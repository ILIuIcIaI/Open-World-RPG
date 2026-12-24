// Passt die Kachel-Eigenschaften (Tilesets.json) fuer dieses Projekt an. Wird von gen_world aufgerufen (mehrfach ausfuehrbar).
import fs from 'fs';
import path from 'path';
import { PROJ } from './lib.mjs';
import { dungeonVorsprungFlags } from './tiefe_orte.mjs';   // --- Tiefe (Punkt 3), B3 ---

export function fixTilesets() {
  const f = path.join(PROJ, 'data/Tilesets.json');
  const ts = JSON.parse(fs.readFileSync(f, 'utf8'));
  const out = ts[2].flags, ins = ts[3].flags, dun = ts[4].flags;
  const star = (fl, id) => { fl[id] = (fl[id] & ~0x0f) | 0x10; };
  const block = (fl, id) => { fl[id] = (fl[id] & ~0x10) | 0x0f; };
  // Aussen: Baumkronen, die sonst sperren, als "ueber Figuren" (Stern) zeichnen
  for (const id of [158, 169]) star(out, id);
  // Aussen: Regalwaende und Marktstand-Fronten sperren (waren begehbar)
  for (const id of [212, 213, 214, 215, 220, 221, 222, 223]) block(out, id);
  // Innen: kleiner Tisch sperren (war begehbar)
  block(ins, 106);
  // Innen und Dungeons: Decken/Wandoberseiten (A4 Oberseiten-Arten) immer gesperrt.
  // Im Dungeon-Kachelsatz waren sie begehbar: Man lief mitten durch den Fels.
  for (const fl of [ins, dun]) for (let kind = 80; kind < 128; kind++) {
    if (Math.floor((kind - 80) / 8) % 2 !== 0) continue;
    const base = 5888 + (kind - 80) * 48;
    for (let s = 0; s < 48; s++) fl[base + s] = (fl[base + s] & ~0x10) | 0x0f;
  }
  dungeonVorsprungFlags(dun);   // Tiefe B3: Dungeon-Vorspruenge 116-119 bekommen wieder ihre RTP-Kantenflags
  fs.writeFileSync(f, JSON.stringify(ts));
}
