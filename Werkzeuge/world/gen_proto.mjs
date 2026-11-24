// Mess-Prototyp: erzeugt eine Testwelt aus COLS x ROWS Teilkarten (Kern K, Rand R) und schreibt sie ins Projekt.
// Aufruf: node gen_proto.mjs [cols] [rows] [K]
import fs from 'fs';
import path from 'path';
import { World, A, B, C, fbm, rng, sliceWorld, emptyMap, writeMap, setMapInfos, renderPng, PROJ } from './lib.mjs';

const COLS = +(process.argv[2] || 3), ROWS = +(process.argv[3] || 3), K = +(process.argv[4] || 200), R = 12;
const W = COLS * K + 2 * R, H = ROWS * K + 2 * R;
const w = new World(W, H);
const rand = rng(4711);
const elev = fbm(11, 5), moist = fbm(23, 4), temp = fbm(37, 3), jit = fbm(51, 3);

// ---------- Biome ----------
const BIO = new Uint8Array(W * H); // 0 Meer 1 Strand 2 Wiese 3 Wald 4 Wueste 5 Schnee 6 Sumpf 7 Berg(Plateau) 8 See
const E = new Float32Array(W * H);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const nx = x / 90, ny = y / 90;
  const dEdge = Math.min(x, y, W - 1 - x, H - 1 - y) / 40;
  let e = elev(nx, ny) * 1.25 - 0.1 - Math.max(0, 1 - dEdge) * 0.6;
  E[y * W + x] = e;
  const m = moist(nx * 0.8, ny * 0.8), t = (1 - y / H) * 0.15 + (y / H) * 0.85 + (temp(nx, ny) - 0.5) * 0.5; // Norden kalt
  let b;
  if (e < 0.30) b = 0;
  else if (e < 0.33) b = 1;
  else if (e > 0.70) b = 7;
  else if (t < 0.28) b = 5;
  else if (t > 0.72 && m < 0.5) b = 4;
  else if (m > 0.66 && e < 0.45) b = 6;
  else if (m > 0.52) b = 3;
  else b = 2;
  BIO[y * W + x] = b;
}
const bio = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? 0 : BIO[y * W + x];

// ---------- Boden ----------
const GROUND = { 0: A(32), 1: A(32), 2: A(16), 3: A(16), 4: A(32), 5: A(40), 6: A(16), 7: A(16), 8: A(16) };
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) w.set(x, y, 0, GROUND[bio(x, y)]);
// Wasser: Meer mit Sandufer (A1 8), tiefes Wasser als Ebene 1 (A1 1)
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (bio(x, y) === 0) {
  w.set(x, y, 0, A(8));
  if (E[y * W + x] < 0.24) w.set(x, y, 1, A(1));
}
// Gras auf Sand am Uebergang Wiese <-> Wueste/Strand: Gras-Flecken (A2 39 Overlay) fuer weiche Kanten
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const b = bio(x, y);
  if ((b === 4 || b === 1) && jit(x / 6, y / 6) > 0.55) {
    for (const [dx, dy] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) if ([2, 3].includes(bio(x + dx, y + dy))) { w.set(x, y, 1, A(39)); break; }
  }
  if (b === 2 && jit(x / 9, y / 9) < 0.33) w.set(x, y, 1, A(36));   // trockenes Gras
  if (b === 6 && jit(x / 4, y / 4) > 0.5) w.set(x, y, 1, A(47));    // Giftsumpf-Lachen
  if (b === 5 && jit(x / 5, y / 5) > 0.62) w.set(x, y, 1, A(44));   // Schneegebuesch
}
// Seen im Gras (A1 0) aus zweitem Rauschen
const lake = fbm(77, 3);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const b = bio(x, y);
  if ((b === 2 || b === 3) && lake(x / 40, y / 40) > 0.72) { w.set(x, y, 0, A(0)); w.set(x, y, 1, 0); BIO[y * W + x] = 8; }
}

// ---------- Berge: Plateau (A4-Oberseite) mit 2 Reihen Felswand nach Sueden ----------
const TOP = { 2: 112, 3: 112, 4: 114, 5: 115 }, WALL = { 112: 120, 114: 122, 115: 123 };
const plateauKind = (x, y) => { // Umgebung bestimmt die Felsart
  for (const [dx, dy] of [[0, 4], [0, -4], [4, 0], [-4, 0]]) { const b = bio(x + dx, y + dy); if (TOP[b]) return TOP[b]; }
  return 112;
};
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (bio(x, y) === 7) { w.set(x, y, 0, A(plateauKind(x, y))); w.set(x, y, 1, 0); }
let ladders = 0;
for (let y = 0; y < H - 2; y++) for (let x = 0; x < W; x++) {
  if (bio(x, y) === 7 && bio(x, y + 1) !== 7) {
    const top = plateauKind(x, y);
    for (let k = 1; k <= 2; k++) if (bio(x, y + k) !== 7) { w.set(x, y + k, 0, A(WALL[top])); w.set(x, y + k, 1, 0); BIO[(y + k) * W + x] = 9; }
    // Leiter alle ~25 Felder
    if ((x * 7 + y * 13) % 29 === 0 && bio(x - 1, y) === 7 && bio(x + 1, y) === 7) {
      w.set(x, y + 1, 2, B(229)); w.set(x, y + 2, 2, B(237)); ladders++;
    }
  }
}

// ---------- Wege: Strassen-Netz zwischen Orten ----------
const towns = [];
for (let i = 0; i < COLS * ROWS * 2; i++) {
  for (let t = 0; t < 200; t++) {
    const x = R + 20 + Math.floor(rand() * (W - 2 * R - 40)), y = R + 20 + Math.floor(rand() * (H - 2 * R - 40));
    if ([2, 3, 4, 5].includes(bio(x, y)) && towns.every(o => Math.hypot(o.x - x, o.y - y) > 90)) { towns.push({ x, y }); break; }
  }
}
function astar(a, b) {
  const cost = (x, y) => { const v = bio(x, y); return v === 0 || v === 7 || v === 8 || v === 9 ? 0 : v === 3 ? 4 : v === 6 ? 6 : 1; };
  const N = W * H, g = new Float32Array(N).fill(Infinity), from = new Int32Array(N).fill(-1);
  const heap = [[0, a.y * W + a.x]]; g[a.y * W + a.x] = 0;
  const push = (f, i) => { heap.push([f, i]); let c = heap.length - 1; while (c > 0) { const p = (c - 1) >> 1; if (heap[p][0] <= heap[c][0]) break; [heap[p], heap[c]] = [heap[c], heap[p]]; c = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let c = 0; for (;;) { let l = c * 2 + 1, r = l + 1, m = c; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === c) break; [heap[m], heap[c]] = [heap[c], heap[m]]; c = m; } } return top; };
  const goal = b.y * W + b.x;
  while (heap.length) {
    const [, i] = pop();
    if (i === goal) break;
    const x = i % W, y = (i / W) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy; if (nx < R || ny < R || nx >= W - R || ny >= H - R) continue;
      const c = cost(nx, ny); if (!c) continue;
      const j = ny * W + nx, ng = g[i] + c + (jit(nx / 3, ny / 3) * 0.6);
      if (ng < g[j]) { g[j] = ng; from[j] = i; push(ng + Math.abs(nx - b.x) + Math.abs(ny - b.y), j); }
    }
  }
  const out = []; for (let i = goal; i >= 0; i = from[i]) out.push(i); return from[goal] >= 0 ? out : [];
}
const road = new Uint8Array(W * H);
towns.sort((p, q) => p.x - q.x);
for (let i = 0; i < towns.length; i++) {
  const others = towns.filter((_, j) => j !== i).sort((p, q) => Math.hypot(p.x - towns[i].x, p.y - towns[i].y) - Math.hypot(q.x - towns[i].x, q.y - towns[i].y));
  for (const o of others.slice(0, 2)) for (const c of astar(towns[i], o)) { road[c] = 1; road[c + 1] = 1; road[c + W] = 1; }
}
const PATH = { 2: 17, 3: 17, 6: 17, 4: 24, 1: 24, 5: 41 };
for (let i = 0; i < W * H; i++) if (road[i] && PATH[BIO[i]]) { w.L[0][i] = A(PATH[BIO[i]]); w.L[1][i] = 0; }

// ---------- Plaetze (Dorf-Platzhalter: Pflasterplatz) ----------
for (const t of towns) for (let y = -6; y <= 6; y++) for (let x = -8; x <= 8; x++)
  if (x * x / 64 + y * y / 36 < 1 && ![0, 7, 8, 9].includes(bio(t.x + x, t.y + y))) { w.set(t.x + x, t.y + y, 0, A(bio(t.x + x, t.y + y) === 5 ? 42 : 18)); w.set(t.x + x, t.y + y, 1, 0); road[(t.y + y) * W + t.x + x] = 2; }

// ---------- Objekte: Baeume, Felsen, Blumen ----------
const occ = new Uint8Array(W * H);
const free = (x, y) => w.in(x, y) && !road[y * W + x] && !occ[y * W + x] && [1, 2, 3, 4, 5, 6].includes(bio(x, y)) && !w.get(x, y, 1);
function tree2(x, y, top) { const bottom = top + 8; // 2x2-Baum: Krone (Stern) oben, Stamm unten
  if (![0, 1].every(dx => free(x + dx, y + 1))) return false;
  for (const dx of [0, 1]) {
    const zc = w.get(x + dx, y, 2) ? 3 : 2; w.set(x + dx, y, zc, B(top + dx));
    w.set(x + dx, y + 1, 2, B(bottom + dx)); occ[(y + 1) * W + x + dx] = 1; occ[y * W + x + dx] = occ[y * W + x + dx] || 2;
  }
  return true;
}
function tree1(x, y, top, bottom) {
  if (!free(x, y + 1)) return false;
  const zc = w.get(x, y, 2) ? 3 : 2; w.set(x, y, zc, B(top)); w.set(x, y + 1, 2, B(bottom));
  occ[(y + 1) * W + x] = 1; occ[y * W + x] = occ[y * W + x] || 2; return true;
}
function deco(x, y, id) { if (!free(x, y)) return; w.set(x, y, 2, B(id)); occ[y * W + x] = 1; }
const pick = arr => arr[Math.floor(rand() * arr.length)];
let trees = 0;
for (let y = R; y < H - R - 2; y++) for (let x = R; x < W - R - 2; x++) {
  const b = bio(x, y), d = jit(x / 7, y / 7), r = rand();
  if (b === 3) { // Wald: dicht, Kronen ueberlappen
    if (d > 0.35 && r < 0.42) { if (r < 0.30 ? tree2(x, y, pick([112, 114])) : tree1(x, y, 93, 101)) trees++; }
    else if (r < 0.03) deco(x, y, pick([88, 89, 91, 87, 92, 170, 171]));
  } else if (b === 2) {
    if (r < 0.012) { if (tree2(x, y, pick([112, 114]))) trees++; }
    else if (r < 0.02) { if (tree1(x, y, 93, 101)) trees++; }
    else if (r < 0.05) deco(x, y, pick([88, 89, 90, 96, 97, 98, 99, 95, 107, 103, 186]));
  } else if (b === 4) {
    if (r < 0.006) tree1(x, y, 172, 180); else if (r < 0.014) deco(x, y, pick([174, 103, 107, 175, 187]));
    else if (r < 0.017) tree1(x, y, 168, 176);
  } else if (b === 5) {
    if (d > 0.45 && r < 0.18) { if (tree2(x, y, 128)) trees++; }
    else if (r < 0.01) tree1(x, y, 157, 165); else if (r < 0.02) deco(x, y, pick([152, 153, 159, 167, 163, 164]));
  } else if (b === 6) {
    if (r < 0.04) tree1(x, y, pick([168, 169]), 0); else if (r < 0.08) deco(x, y, pick([170, 171, 188, 91, 87]));
  }
}
// tree1 mit bottom 0 korrigieren (tote Baeume: 168/176, 169/177)
for (let i = 0; i < W * H; i++) for (const z of [2, 3]) {
  if (w.L[z][i] === 168 || w.L[z][i] === 169) { const j = i + W; if (j < W * H && !w.L[2][j]) { w.L[2][j] = w.L[z][i] + 8; occ[j] = 1; } }
}
// Lilien auf Seen
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (bio(x, y) === 8 && rand() < 0.02) w.set(x, y, 2, B(pick([189, 190, 191])));

// Regionen: Biom-Nummer + 1
for (let i = 0; i < W * H; i++) w.L[5][i] = BIO[i] + 1;

w.shapeAll();

// ---------- Events fuer den Belastungstest: Wanderer + Truhen ----------
const chars = ['People1', 'People2', 'People3', 'Actor1', 'Actor2', 'Actor3', 'People4', 'Monster'];
function npc(x, y, i) {
  return { name: 'Wanderer' + i, note: '', x, y, pages: [{
    conditions: { actorId: 1, actorValid: false, itemId: 1, itemValid: false, selfSwitchCh: 'A', selfSwitchValid: false, switch1Id: 1, switch1Valid: false, switch2Id: 1, switch2Valid: false, variableId: 1, variableValid: false, variableValue: 0 },
    directionFix: false, image: { tileId: 0, characterName: chars[i % chars.length], direction: 2, pattern: 1, characterIndex: i % 8 },
    list: [{ code: 101, indent: 0, parameters: ['', 0, 0, 2] }, { code: 401, indent: 0, parameters: ['Hallo! Ich wandere durch die Testwelt.'] }, { code: 0, indent: 0, parameters: [] }],
    moveFrequency: 3, moveRoute: { list: [{ code: 0, parameters: [] }], repeat: true, skippable: false, wait: false }, moveSpeed: 3, moveType: 1,
    priorityType: 1, stepAnime: false, through: false, trigger: 0, walkAnime: true }] };
}
const chunks = sliceWorld(w, { K, R, cols: COLS, rows: ROWS });
const infos = [];
let total = 0;
chunks.forEach((c, i) => {
  const id = 1 + i;
  const map = emptyMap({ width: c.width, height: c.height, data: c.data, displayName: '', note: `<Welt:${c.cx},${c.cy}>`,
    bgm: { name: 'Field1', pan: 0, pitch: 100, volume: 80 } });
  // ~80 Events, nicht naeher als 14 Felder an der Kerngrenze
  let n = 0;
  for (let t = 0; t < 4000 && n < 80; t++) {
    const x = R + 14 + Math.floor(rand() * (K - 28)), y = R + 14 + Math.floor(rand() * (K - 28));
    const gi = (c.cy * K + y) * W + c.cx * K + x;
    if (!free(c.cx * K + x, c.cy * K + y)) continue;
    occ[gi] = 1;
    const ev = npc(x, y, n); ev.id = map.events.length; map.events.push(ev); n++;
  }
  total += n;
  writeMap(id, map);
  infos.push({ id, name: `Welt ${c.cx}-${c.cy}`, order: id });
});
setMapInfos(infos);

// Startposition: Mitte der Welt, auf freiem Feld
const sysF = path.join(PROJ, 'data/System.json');
const sys = JSON.parse(fs.readFileSync(sysF, 'utf8'));
const t0 = towns.reduce((p, q) => Math.hypot(q.x - W / 2, q.y - H / 2) < Math.hypot(p.x - W / 2, p.y - H / 2) ? q : p);
const scx = Math.min(COLS - 1, Math.floor((t0.x - R) / K)), scy = Math.min(ROWS - 1, Math.floor((t0.y - R) / K));
sys.startMapId = 1 + scy * COLS + scx; sys.startX = t0.x - scx * K; sys.startY = t0.y - scy * K;
fs.writeFileSync(sysF, JSON.stringify(sys));

const sizes = infos.map(m => fs.statSync(path.join(PROJ, 'data', `Map${String(m.id).padStart(3, '0')}.json`)).size);
console.log(`Welt ${W}x${H} (${COLS}x${ROWS} Teilkarten, Kern ${K}, Rand ${R}), Baeume ${trees}, Leitern ${ladders}, Orte ${towns.length}, Events ${total}`);
console.log('Kartendateien:', sizes.map(s => (s / 1048576).toFixed(2) + ' MB').join(', '), 'zusammen', (sizes.reduce((a, b) => a + b) / 1048576).toFixed(1), 'MB');
console.log('Start: Karte', sys.startMapId, sys.startX, sys.startY);
if (process.env.SCR) renderPng(process.env.SCR + '/proto_world.png', w, { tileSize: 2 });
