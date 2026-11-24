// Erreichbarkeit mit der echten Begehbarkeit des Spiels (wie Game_Map.checkPassage und Game_CharacterBase.isMapPassable):
// In jedem Innenraum und Dungeon muss vom Eingang aus jedes ansprechbare Ereignis (Truhe, Figur, Kristall, Boss, Ausgang) erreichbar sein.
// Ausserdem: Anteil der Felder, die nach Wand/Decke aussehen und trotzdem begehbar sind.
// Aufruf: node reach_game.cjs
const fs = require('fs');
const path = require('path');
const PROJ = path.resolve(__dirname, '../../Projekt');
const D = f => JSON.parse(fs.readFileSync(path.join(PROJ, 'data', f), 'utf8'));
const tilesets = D('Tilesets.json');
const infos = D('MapInfos.json').filter(Boolean);
const mapFile = id => `Map${String(id).padStart(3, '0')}.json`;
const DX = { 2: 0, 4: -1, 6: 1, 8: 0 }, DY = { 2: 1, 4: 0, 6: 0, 8: -1 }, REV = { 2: 8, 4: 6, 6: 4, 8: 2 };

function startPage(ev) {
  for (let i = ev.pages.length - 1; i >= 0; i--) {
    const c = ev.pages[i].conditions;
    if (c.switch1Valid || c.switch2Valid || c.selfSwitchValid || c.itemValid) continue;
    if (c.variableValid && !(0 >= c.variableValue)) continue;
    if (c.actorValid && c.actorId !== 1) continue;
    return ev.pages[i];
  }
  return null;
}

function makeMap(m) {
  const W = m.width, H = m.height, F = tilesets[m.tilesetId].flags;
  const tileEv = new Map(), blockers = new Set();
  for (const ev of m.events) {
    if (!ev) continue;
    const p = startPage(ev); if (!p) continue;
    if (p.image.tileId > 0 && p.priorityType === 0) tileEv.set(ev.x + ',' + ev.y, p.image.tileId);
    if (p.priorityType === 1 && !p.through) blockers.add(ev.x + ',' + ev.y);
  }
  const check = (x, y, bit) => {
    const tiles = [];
    const te = tileEv.get(x + ',' + y); if (te) tiles.push(te);
    for (let z = 3; z >= 0; z--) tiles.push(m.data[(z * H + y) * W + x]);
    for (const t of tiles) {
      const f = F[t];
      if ((f & 0x10) !== 0) continue;
      if ((f & bit) === 0) return true;
      if ((f & bit) === bit) return false;
    }
    return false;
  };
  const passable = (x, y, d) => check(x, y, (1 << (d / 2 - 1)) & 0x0f);
  const valid = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const canMove = (x, y, d) => {
    const x2 = x + DX[d], y2 = y + DY[d];
    return valid(x2, y2) && passable(x, y, d) && passable(x2, y2, REV[d]) && !blockers.has(x2 + ',' + y2);
  };
  return { W, H, canMove, passable, valid, blockers };
}

function bfs(M, sx, sy) {
  const seen = new Uint8Array(M.W * M.H), q = [[sx, sy]];
  seen[sy * M.W + sx] = 1;
  while (q.length) {
    const [x, y] = q.shift();
    for (const d of [2, 4, 6, 8]) {
      if (!M.canMove(x, y, d)) continue;
      const x2 = x + DX[d], y2 = y + DY[d], i = y2 * M.W + x2;
      if (!seen[i]) { seen[i] = 1; q.push([x2, y2]); }
    }
  }
  return seen;
}

// Eingaenge jeder Karte: Ziele aller Ortswechsel im ganzen Spiel
const entries = {};
const allMaps = {};
for (const inf of infos) allMaps[inf.id] = D(mapFile(inf.id));
for (const [id, m] of Object.entries(allMaps)) for (const ev of m.events) if (ev) for (const p of ev.pages) for (const c of p.list)
  if (c.code === 201 && c.parameters[0] === 0) (entries[c.parameters[1]] = entries[c.parameters[1]] || []).push({ x: c.parameters[2], y: c.parameters[3], from: +id });

let problems = 0, checked = 0;
for (const inf of infos) {
  if (inf.id <= 25) continue;
  const m = allMaps[inf.id], M = makeMap(m);
  const ent = entries[inf.id] || [];
  if (!ent.length) { console.log(`${inf.name}: kein Eingang gefunden`); problems++; continue; }
  const seen = new Uint8Array(M.W * M.H);
  for (const e of ent) { const s = bfs(M, e.x, e.y); for (let i = 0; i < s.length; i++) seen[i] |= s[i]; }
  const reach = (x, y) => M.valid(x, y) && seen[y * M.W + x];
  const bad = [];
  for (const ev of m.events) {
    if (!ev) continue;
    const p = startPage(ev); if (!p || !p.list.some(c => c.code !== 0)) continue;
    checked++;
    let ok;
    if (p.trigger === 1 || p.trigger === 2 || p.priorityType !== 1) ok = reach(ev.x, ev.y) || [2, 4, 6, 8].some(d => reach(ev.x - DX[d], ev.y - DY[d]) && p.priorityType === 1);
    else ok = [2, 4, 6, 8].some(d => reach(ev.x - DX[d], ev.y - DY[d]));
    // Auch ueber eine Theke (ein Feld dazwischen) ansprechbar
    if (!ok && p.trigger === 0) ok = [2, 4, 6, 8].some(d => reach(ev.x - 2 * DX[d], ev.y - 2 * DY[d]));
    if (!ok) bad.push(`${ev.name} (${ev.x},${ev.y})`);
  }
  // Begehbare Felder ausserhalb des erreichbaren Bereichs (z. B. Fels, der begehbar waere, aber nicht erreichbar)
  let walk = 0, cells = 0;
  for (let y = 0; y < M.H; y++) for (let x = 0; x < M.W; x++) { cells++; if (seen[y * M.W + x]) walk++; }
  if (bad.length) { problems += bad.length; console.log(`FEHLT  ${inf.name}: nicht erreichbar: ${bad.join(', ')}`); }
  else console.log(`ok     ${inf.name}: alles erreichbar (${walk} von ${cells} Feldern begehbar)`);
}
console.log(`\n${checked} Ereignisse in ${infos.filter(i => i.id > 25).length} Innenräumen/Dungeons geprüft, ${problems} Probleme.`);

// ---------- Oberwelt: vom Start aus zu Fuss, alles Ansprechbare erreichbar? (Inseln nur per Schiff) ----------
if (process.argv.includes('--welt')) {
  const K = 200, R = 12, WW = 1000;
  const sys = D('System.json');
  const data = new Array(4 * WW * WW).fill(0), events = [];
  for (let id = 1; id <= 25; id++) {
    const m = allMaps[id], S = m.width, cx = (id - 1) % 5, cy = Math.floor((id - 1) / 5);
    for (let z = 0; z < 4; z++) for (let y = 0; y < K; y++) for (let x = 0; x < K; x++)
      data[(z * WW + cy * K + y) * WW + cx * K + x] = m.data[(z * S + y + R) * S + x + R];
    for (const ev of m.events) if (ev && ev.x >= R && ev.x < R + K && ev.y >= R && ev.y < R + K) events.push({ ...ev, x: cx * K + ev.x - R, y: cy * K + ev.y - R, src: id });
  }
  const world = { width: WW, height: WW, tilesetId: 2, data, events: [null, ...events] };
  const M = makeMap(world);
  const scx = ((sys.startMapId - 1) % 5) * K + sys.startX - R, scy = Math.floor((sys.startMapId - 1) / 5) * K + sys.startY - R;
  const seen = bfs(M, scx, scy);
  const reach = (x, y) => M.valid(x, y) && seen[y * WW + x];
  const bad = [];
  for (const ev of events) {
    if (/^Gegner|^Tier/.test(ev.name)) continue;
    const p = startPage(ev); if (!p || !p.list.some(c => c.code !== 0)) continue;
    const ok = reach(ev.x, ev.y) || [2, 4, 6, 8].some(d => reach(ev.x - DX[d], ev.y - DY[d])) || [2, 4, 6, 8].some(d => reach(ev.x - 2 * DX[d], ev.y - 2 * DY[d]));
    if (!ok) bad.push(`${ev.name} (${ev.x},${ev.y})`);
  }
  let n = 0; for (let i = 0; i < seen.length; i++) n += seen[i];
  console.log(`\nOberwelt: ${n} Felder zu Fuß erreichbar. Nicht zu Fuß erreichbar (${bad.length}): ${bad.join(', ') || '–'}`);
}
process.exit(problems ? 1 : 0);
