// Erreichbarkeit wie im Spiel (MV checkPassage je Richtung, Ebenen 3..0, Stern-Kacheln uebersprungen).
import fs from 'fs';
import path from 'path';
import { PROJ } from './lib.mjs';

export function loadFlags(tsId) { return JSON.parse(fs.readFileSync(path.join(PROJ, 'data/Tilesets.json'), 'utf8'))[tsId].flags; }

// layers: Array von 4 Uint16Array (oder Funktion get(x,y,z)); blockedExtra(x,y) -> true wenn Event/Objekt sperrt
export function makePass(get, flags, W, H, blockedExtra = () => false) {
  const bitOf = { 2: 0x1, 4: 0x2, 6: 0x4, 8: 0x8 };
  const check = (x, y, bit) => {
    for (let z = 3; z >= 0; z--) {
      const id = get(x, y, z); if (!id) continue;
      const f = flags[id] || 0;
      if ((f & 0x10) !== 0) continue;
      if ((f & bit) === 0) return true;
      if ((f & bit) === bit) return false;
    }
    return false;
  };
  const rev = { 2: 8, 8: 2, 4: 6, 6: 4 };
  return (x, y, d) => {
    const nx = x + (d === 6 ? 1 : d === 4 ? -1 : 0), ny = y + (d === 2 ? 1 : d === 8 ? -1 : 0);
    if (nx < 0 || ny < 0 || nx >= W || ny >= H) return false;
    if (!check(x, y, bitOf[d]) || !check(nx, ny, bitOf[rev[d]])) return false;
    return !blockedExtra(nx, ny);
  };
}

export function bfsReach(pass, W, H, sx, sy) {
  const seen = new Uint8Array(W * H); const q = [sy * W + sx]; seen[q[0]] = 1;
  for (let h = 0; h < q.length; h++) {
    const i = q[h], x = i % W, y = (i / W) | 0;
    for (const d of [2, 4, 6, 8]) {
      if (!pass(x, y, d)) continue;
      const nx = x + (d === 6 ? 1 : d === 4 ? -1 : 0), ny = y + (d === 2 ? 1 : d === 8 ? -1 : 0), j = ny * W + nx;
      if (!seen[j]) { seen[j] = 1; q.push(j); }
    }
  }
  return seen;
}
