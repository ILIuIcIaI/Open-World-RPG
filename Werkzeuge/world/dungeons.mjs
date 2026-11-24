// Hoehlen-/Dungeon-Generator (Tileset 4 "Dungeon"). Waende nach Map-Guide: Oberseite + 2 Reihen Wandflaeche ueber jedem Boden.
import { rng, fbm } from './lib.mjs';
import { tiles } from './mcp.mjs';

const AT = k => tiles.autotileId(k);
export const THEMES = {
  erde: { top: 82, face: 90, floor: 16, rocks: [48, 56, 64], over: 23 },
  moos: { top: 84, face: 92, floor: 17, rocks: [52, 60, 1, 9], over: 39 },
  fels: { top: 81, face: 89, floor: 24, rocks: [49, 57, 96, 97], over: 23 },
  sand: { top: 99, face: 107, floor: 16, rocks: [48, 104, 240, 241], over: 23 },
  see: { top: 87, face: 95, floor: 26, rocks: [49, 52, 1], over: 31, water: true },
  eis: { top: 83, face: 91, floor: 25, rocks: [51, 59, 67], over: 31 },
  schatten: { top: 103, face: 111, floor: 41, rocks: [55, 61, 69, 248], over: 31 }
};

export function genCave({ W = 60, H = 46, seed = 1, theme = 'erde', fill = 0.53, rooms = 0 }) {
  const T = THEMES[theme], r = rng(seed * 104729 + 7), n = fbm(seed + 3, 3);
  let S = new Uint8Array(W * H); // 1 = Fels
  const idx = (x, y) => y * W + x, inb = (x, y) => x > 1 && y > 3 && x < W - 2 && y < H - 2;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) S[idx(x, y)] = !inb(x, y) || r() < fill ? 1 : 0;
  for (let it = 0; it < 5; it++) {
    const N = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!inb(x, y)) { N[idx(x, y)] = 1; continue; }
      let c = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) c += S[idx(x + dx, y + dy)];
      N[idx(x, y)] = c >= 5 ? 1 : 0;
    }
    S = N;
  }
  // Gaenge verbreitern (mindestens 3 Felder, Platz zum Ausweichen): Boden einmal ausdehnen
  { const N2 = S.slice(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!inb(x, y) || !S[idx(x, y)]) continue;
      let f = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!S[idx(x + dx, y + dy)]) f++;
      if (f >= 2) N2[idx(x, y)] = 0; } S = N2; }
  // grosse Raeume einstreuen (Hallen fuer Abwechslung)
  for (let k = 0; k < rooms; k++) { const cx = 6 + Math.floor(r() * (W - 12)), cy = 7 + Math.floor(r() * (H - 13)), rx = 3 + Math.floor(r() * 4), ry = 2 + Math.floor(r() * 3);
    for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if (inb(cx + x, cy + y) && x * x / (rx * rx) + y * y / (ry * ry) <= 1) S[idx(cx + x, cy + y)] = 0; }
  // Eingang unten Mitte: Gang nach oben bis zur Hoehle
  const ex = Math.floor(W / 2);
  for (let y = H - 2; y > H - 9; y--) for (let dx = -1; dx <= 1; dx++) S[idx(ex + dx, y)] = 0;
  S[idx(ex, H - 1)] = 0;
  // groesste zusammenhaengende Flaeche vom Eingang aus behalten, Rest fuellen; zu kleine Flaeche -> Gaenge graben
  const bfs = (sx, sy) => { const d = new Int32Array(W * H).fill(-1); const q = [idx(sx, sy)]; d[q[0]] = 0;
    for (let h = 0; h < q.length; h++) { const i = q[h], x = i % W, y = (i / W) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = idx(x + a, y + b); if (x + a < 0 || y + b < 0 || x + a >= W || y + b >= H || S[j] || d[j] >= 0) continue; d[j] = d[i] + 1; q.push(j); } }
    return d; };
  // Verbinden: alle Floor-Inseln per Gang an die Hauptflaeche
  for (let pass = 0; pass < 30; pass++) {
    const d = bfs(ex, H - 1);
    let lone = -1; for (let i = 0; i < W * H; i++) if (!S[i] && d[i] < 0) { lone = i; break; }
    if (lone < 0) break;
    // kleinste Inseln (<12) einfach fuellen, sonst Gang zur naechsten erreichbaren Zelle graben
    const comp = []; { const q = [lone], seen = new Set([lone]); while (q.length) { const i = q.pop(); comp.push(i); const x = i % W, y = (i / W) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = idx(x + a, y + b); if (!S[j] && !seen.has(j)) { seen.add(j); q.push(j); } } } }
    if (comp.length < 14) { comp.forEach(i => S[i] = 1); continue; }
    let best = null, bd = 1e9; const c0 = comp[Math.floor(comp.length / 2)], cx = c0 % W, cy = (c0 / W) | 0;
    for (let i = 0; i < W * H; i++) if (d[i] >= 0) { const dd = Math.abs(i % W - cx) + Math.abs(((i / W) | 0) - cy); if (dd < bd) { bd = dd; best = i; } }
    let x = cx, y = cy; const tx = best % W, ty = (best / W) | 0;
    while (x !== tx || y !== ty) { if (x !== tx && (y === ty || r() < 0.5)) x += Math.sign(tx - x); else y += Math.sign(ty - y); for (const [a, b] of [[0, 0], [1, 0], [0, 1]]) if (inb(x + a, y + b)) S[idx(x + a, y + b)] = 0; }
  }
  // duenne Felsstreifen (senkrecht < 3) entfernen, damit jede Wand Oberseite + 2 Wandreihen bekommt
  for (let rep = 0; rep < 3; rep++) for (let x = 0; x < W; x++) for (let y = 4; y < H - 1; y++) {
    if (S[idx(x, y)] || !S[idx(x, y - 1)]) continue;            // Boden mit Fels darueber
    let run = 0; while (y - 1 - run >= 0 && S[idx(x, y - 1 - run)]) run++;
    if (run < 3 && y - 1 - run >= 0) for (let k = 1; k <= run; k++) S[idx(x, y - k)] = 0;
  }
  // Abstaende vom Eingang
  const dist = bfs(ex, H - 1);
  let far = 0; for (let i = 0; i < W * H; i++) if (dist[i] > dist[far]) far = i;
  // Bossraum am weitesten Punkt
  const bx = far % W, by = (far / W) | 0;
  for (let y = -3; y <= 3; y++) for (let x = -5; x <= 5; x++) if (inb(bx + x, by + y) && x * x / 25 + y * y / 9 <= 1) S[idx(bx + x, by + y)] = 0;
  for (let rep = 0; rep < 2; rep++) for (let x = 0; x < W; x++) for (let y = 4; y < H - 1; y++) {
    if (S[idx(x, y)] || !S[idx(x, y - 1)]) continue; let run = 0; while (y - 1 - run >= 0 && S[idx(x, y - 1 - run)]) run++;
    if (run < 3 && y - 1 - run >= 0) for (let k = 1; k <= run; k++) S[idx(x, y - k)] = 0;
  }
  const dist2 = bfs(ex, H - 1);
  // Kacheln
  const data = new Array(W * H * 6).fill(0);
  const set = (x, y, z, v) => { data[(z * H + y) * W + x] = v; };
  const FACE = new Uint8Array(W * H);
  for (let x = 0; x < W; x++) for (let y = 2; y < H; y++) if (!S[idx(x, y)] && S[idx(x, y - 1)]) { FACE[idx(x, y - 1)] = 1; if (y >= 2 && S[idx(x, y - 2)]) FACE[idx(x, y - 2)] = 1; }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = idx(x, y);
    set(x, y, 0, !S[i] ? AT(T.floor) : FACE[i] ? AT(T.face) : AT(T.top));
    if (!S[i] && T.over && n(x / 5, y / 5) > 0.68) set(x, y, 1, AT(T.over));
  }
  // Seen/Wasserlachen im Tempel
  if (T.water) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = idx(x, y); if (!S[i] && dist2[i] > 8 && n(x / 7 + 9, y / 7) > 0.66 && Math.hypot(x - bx, y - by) > 7) { set(x, y, 0, AT(0)); set(x, y, 1, 0); S[i] = 2; } }
  // Wasser darf nichts abschneiden: Wasser neben abgetrennten Bodenflaechen wieder zu Boden machen
  if (T.water) for (let pass = 0; pass < 40; pass++) {
    const d = bfs(ex, H - 1); let fixed = 0;
    for (let i = 0; i < W * H; i++) {
      if (S[i] !== 0 || d[i] >= 0) continue;
      const x = i % W, y = (i / W) | 0;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = idx(x + a, y + b); if (S[j] === 2) { S[j] = 0; set(x + a, y + b, 0, AT(T.floor)); fixed++; } }
    }
    if (!fixed) break;
  }
  const dist3 = bfs(ex, H - 1);
  for (let i = 0; i < W * H; i++) if (!S[i] && dist3[i] < 0) S[i] = 3; // trotzdem abgetrennt: nicht fuer Truhen nutzen
  // Deko: Felsen nur dort, wo der Weg nicht abgeschnitten wird (nicht in Engstellen)
  const floorNb = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].filter(([a, b]) => !S[idx(x + a, y + b)]).length;
  const used = new Set();
  for (let y = 4; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
    const i = idx(x, y); if (S[i] || dist2[i] < 4 || Math.hypot(x - bx, y - by) < 6) continue;
    if (floorNb(x, y) === 8 && r() < 0.05) { set(x, y, 2, T.rocks[Math.floor(r() * T.rocks.length)]); used.add(i); }
  }
  // Truhen-Plaetze: Sackgassen (nur 1 Bodennachbar) weit vom Eingang
  const spots = [];
  for (let y = 4; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
    const i = idx(x, y); if (S[i] || used.has(i) || dist2[i] < 15 || Math.hypot(x - bx, y - by) < 8) continue;
    const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => !S[idx(x + a, y + b)]).length;
    if (nb === 1) spots.push({ x, y, d: dist2[i] });
  }
  // Ersatz: Ecken (viel Fels rundherum), falls zu wenige Sackgassen
  if (spots.length < 6) for (let y = 4; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
    const i = idx(x, y); if (S[i] || used.has(i) || dist2[i] < 12 || Math.hypot(x - bx, y - by) < 8) continue;
    if (floorNb(x, y) <= 3 && [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => !S[idx(x + a, y + b)]).length === 2) spots.push({ x, y, d: dist2[i] - 5 });
  }
  spots.sort((a, b) => b.d - a.d);
  const chests = []; for (const s of spots) if (chests.every(c => Math.abs(c.x - s.x) + Math.abs(c.y - s.y) > 12)) chests.push(s);
  // Heilkristall: auf dem Weg zum Boss, ca. 10 Schritte davor
  let heal = null; { let best = 1e9; for (let i = 0; i < W * H; i++) if (!S[i] && !used.has(i)) { const dd = Math.abs(dist2[i] - (dist2[far] - 12)); const x = i % W, y = (i / W) | 0; if (dd < best && Math.hypot(x - bx, y - by) > 6 && floorNb(x, y) >= 6) { best = dd; heal = { x, y }; } } }
  return { width: W, height: H, data, entry: { x: ex, y: H - 2 }, exit: { x: ex, y: H - 1 }, boss: { x: bx, y: by - 1 }, chests: chests.slice(0, 6), heal, solid: S };
}
