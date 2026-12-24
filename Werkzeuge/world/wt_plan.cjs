// Wegplaner fuer die ganze Welt (5 x 5 Teilkarten, Kern 200): Dijkstra ueber (Feld, Blickrichtung),
// bevorzugt Strassen, wenige Ecken und Abstand zu Waenden. Laufen und Schiff.
const fs = require('fs');
const path = require('path');
const DATA = path.join(__dirname, '../../Projekt/data/');
const K = 200, R = 12, COLS = 5, ROWS = 5, MW = K * COLS, MH = K * ROWS, N = MW * MH;
const mapJ = id => JSON.parse(fs.readFileSync(path.join(DATA, `Map${String(id).padStart(3, '0')}.json`), 'utf8'));
const flags = JSON.parse(fs.readFileSync(path.join(DATA, 'Tilesets.json'), 'utf8'))[2].flags;
const infos = JSON.parse(fs.readFileSync(path.join(DATA, 'MapInfos.json'), 'utf8'));

const L = [0, 1, 2, 3].map(() => new Uint16Array(N));
const block = new Uint8Array(N);      // feste Ereignisse, die den Weg sperren
const road = new Uint8Array(N);
const events = [];                    // Welt-Ereignisse mit Weltkoordinaten
const ROADK = new Set([17, 18, 34, 41, 42, 43]);
const kindOf = id => id >= 2048 ? Math.floor((id - 2048) / 48) : -1;
for (let cy = 0; cy < ROWS; cy++) for (let cx = 0; cx < COLS; cx++) {
  const id = 1 + cy * COLS + cx, m = mapJ(id), W = m.width, H = m.height;
  for (let y = 0; y < K; y++) for (let x = 0; x < K; x++) {
    const wi = (cy * K + y) * MW + cx * K + x;
    for (let z = 0; z < 4; z++) L[z][wi] = m.data[(z * H + y + R) * W + x + R];
    if (ROADK.has(kindOf(L[1][wi])) || (L[2][wi] >= 1536 && L[2][wi] < 1664) || (L[0][wi] >= 1536 && L[0][wi] < 1664)) road[wi] = 1;
  }
  for (const e of m.events) {
    if (!e || e.x < R || e.y < R || e.x >= R + K || e.y >= R + K) continue;
    const wx = cx * K + e.x - R, wy = cy * K + e.y - R, p = e.pages[0];
    const t = p.list.find(c => c.code === 201), kampf = p.list.find(c => c.code === 301);
    events.push({ name: e.name, id: e.id, mapId: id, wx, wy, troop: kampf ? kampf.parameters[1] : 0, prio: p.priorityType, trigger: p.trigger, dest: t ? t.parameters[1] : 0, destName: t ? (infos[t.parameters[1]] || {}).name : '', gift: JSON.stringify(e.pages).includes('"code":126') });
    if (p.priorityType === 1 && !p.through && p.moveType === 0 && !/^(Gegner|Tier)$/.test(e.name)) block[wy * MW + wx] = 1;
  }
}
const bitOf = { 2: 0x1, 4: 0x2, 6: 0x4, 8: 0x8 };
function check(i, bit) {
  for (let z = 3; z >= 0; z--) {
    const id = L[z][i]; if (!id) continue;
    const f = flags[id] || 0;
    if ((f & 0x10) !== 0) continue;
    if ((f & bit) === 0) return true;
    if ((f & bit) === bit) return false;
  }
  return false;
}
const DX = { 2: 0, 4: -1, 6: 1, 8: 0 }, DY = { 2: 1, 4: 0, 6: 0, 8: -1 }, REV = { 2: 8, 8: 2, 4: 6, 6: 4 };
function walkPass(i, d) {
  const x = i % MW, y = (i / MW) | 0, nx = x + DX[d], ny = y + DY[d];
  if (nx < 0 || ny < 0 || nx >= MW || ny >= MH) return -1;
  const j = ny * MW + nx;
  if (!check(i, bitOf[d]) || !check(j, bitOf[REV[d]]) || block[j]) return -1;
  return j;
}
const shipOk = j => check(j, 0x400) && !block[j];
function shipPass(i, d) {
  const x = i % MW, y = (i / MW) | 0, nx = x + DX[d], ny = y + DY[d];
  if (nx < 0 || ny < 0 || nx >= MW || ny >= MH) return -1;
  const j = ny * MW + nx;
  return shipOk(j) ? j : -1;
}
const DIRS = [2, 4, 6, 8];
const wallPen = new Int8Array(N).fill(-1);
function pen(j) { if (wallPen[j] < 0) { let n = 0; for (const d of DIRS) if (walkPass(j, d) < 0) n++; wallPen[j] = Math.min(n, 2); } return wallPen[j]; }

// Dijkstra; goal(i) -> true am Ziel. Liefert Liste von Feld-Indizes (Welt) oder null.
function plan(start, goal, mode = 'walk', maxCost = 4e6, extra = null) {
  const step = mode === 'ship' ? shipPass : walkPass;
  const best = new Int32Array(N * 5).fill(0x3fffffff), prev = new Int32Array(N * 5).fill(-1);
  const s0 = start * 5 + 4; best[s0] = 0;
  const buckets = [[s0]];
  for (let c = 0; c < buckets.length && c < maxCost; c++) {
    const b = buckets[c]; if (!b) continue;
    for (let bi = 0; bi < b.length; bi++) {
      const st = b[bi]; if (best[st] !== c) continue;
      const i = (st / 5) | 0, di = st % 5;
      if (goal(i)) { const cells = []; let t = st; while (t >= 0) { cells.unshift((t / 5) | 0); t = prev[t]; } return cells.filter((v, k, a) => k === 0 || a[k - 1] !== v); }
      for (let k = 0; k < 4; k++) {
        const j = step(i, DIRS[k]); if (j < 0) continue;
        const base = mode === 'ship' ? 20 : (road[j] ? 12 : 20) + pen(j) * 3 + (extra ? extra[j] : 0);
        const nc = c + base + (di !== 4 && di !== k ? 9 : 0), ns = j * 5 + k;
        if (nc < best[ns]) { best[ns] = nc; prev[ns] = st; (buckets[nc] || (buckets[nc] = [])).push(ns); }
      }
    }
    buckets[c] = null;
  }
  return null;
}
// Gefahrenkarte (Zusammenfuehren 2): Zusatzkosten um die Startplaetze von Gegnergruppen, die die Gruppe nach ihren Werten nicht
// sicher besiegt (Schaetzung mit der Angriffsformel a.atk*4 - b.def*2). Gegner jagen ab weniger als 6 Feldern (enemies.mjs CHASE);
// der Weg haelt darum Abstand, wo es geht. party = [{ mhp, atk, def, mat, mdf }]
const TROOPS = JSON.parse(fs.readFileSync(path.join(DATA, 'Troops.json'), 'utf8')), ENEMIES = JSON.parse(fs.readFileSync(path.join(DATA, 'Enemies.json'), 'utf8'));
function gefaehrlich(troopId, party) {
  const t = TROOPS[troopId]; if (!t || !party.length) return false;
  const foes = t.members.map(m => ENEMIES[m.enemyId].params);   // [mhp, mmp, atk, def, mat, mdf, agi, luk]
  let dp = 0, df = 0, hp = 0, hf = 0;
  for (const a of party) { hp += a.mhp; let s = 0; for (const e of foes) s += Math.max(1, a.atk * 4 - e[3] * 2, a.mat * 4 - e[5] * 2); dp += s / foes.length; }
  for (const e of foes) { hf += e[0]; let s = 0; for (const a of party) s += Math.max(1, e[2] * 4 - a.def * 2); df += s / party.length; }
  return hp / df < 1.5 * (hf / dp);
}
function gefahrKarte(party) {
  const extra = new Uint16Array(N), nester = [];
  for (const e of events) {
    if (e.name !== 'Gegner' || !gefaehrlich(e.troop, party)) continue;
    nester.push(e);
    for (let dy = -7; dy <= 7; dy++) for (let dx = -7; dx <= 7; dx++) {
      const x = e.wx + dx, y = e.wy + dy; if (x < 0 || y < 0 || x >= MW || y >= MH) continue;
      const d = Math.max(Math.abs(dx), Math.abs(dy)), j = y * MW + x; extra[j] = Math.max(extra[j], (8 - d) * 12);
    }
  }
  return { extra, nester };
}
// Landfelder, von denen aus man (zu Fuss) das Ziel erreicht (Umkreis)
function landReach(target, radius = 80) {
  const tx = target % MW, ty = (target / MW) | 0, seen = new Set(), q = [];
  const add = j => { if (!seen.has(j)) { seen.add(j); q.push(j); } };
  // Startfelder: Ziel selbst (falls begehbar) und seine Nachbarn
  add(target);
  for (const d of DIRS) { const j = (ty + DY[d]) * MW + tx + DX[d]; if (!block[j]) add(j); }
  for (let h = 0; h < q.length; h++) {
    const i = q[h];
    for (const d of DIRS) {
      const j = walkPass(i, d); if (j < 0) continue;
      const x = j % MW, y = (j / MW) | 0;
      if (Math.abs(x - tx) > radius || Math.abs(y - ty) > radius) continue;
      add(j);
    }
  }
  return seen;
}
// Schiff: Wasserfelder, von denen man auf ein Landfeld aus `land` aussteigen kann
function landingGoal(land) {
  return i => {
    if (!shipOk(i)) return false;
    const x = i % MW, y = (i / MW) | 0;
    for (const d of DIRS) { const j = (y + DY[d]) * MW + x + DX[d]; if (land.has(j) && !shipOk(j) && check(j, bitOf[REV[d]]) && !block[j]) return true; }
    return false;
  };
}
module.exports = { K, R, COLS, ROWS, MW, MH, events, plan, gefaehrlich, gefahrKarte, walkPass, shipPass, shipOk, check, block, landReach, landingGoal, DIRS, DX, DY, infos };
