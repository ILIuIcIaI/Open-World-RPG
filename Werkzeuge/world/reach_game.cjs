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
  const isCounter = (x, y) => valid(x, y) && [0, 1, 2, 3].some(z => { const t = m.data[(z * H + y) * W + x]; return t && (F[t] & 0x80); });
  return { W, H, canMove, passable, valid, blockers, isCounter };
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

// Innenraeume (v0.2 Punkt 4): Figur auf voll gesperrtem Feld, Figur oder Truhe auf einem Ankunftsfeld, tote Felder,
// begehbare A4-Zellen, Schritte von der Galerie nach draussen (ausser auf Treppenzellen, Notiz <Empore>/<Treppen>)
function innenPruefung(m, M, ent, reach) {
  const out = [], W = M.W, H = M.H;
  const arrive = new Set(ent.map(e => e.x + ',' + e.y));
  for (const ev of m.events) {
    if (!ev) continue;
    const p = startPage(ev); if (!p || p.priorityType !== 1 || p.through) continue;
    if (arrive.has(ev.x + ',' + ev.y)) out.push(`${ev.name} auf dem Ankunftsfeld (${ev.x},${ev.y})`);
    const fig = p.image.characterName && !/^(Untersuchen|Deko):|^Truhe$|^Tier$/.test(ev.name) && !/^!/.test(p.image.characterName);
    if (fig && ![2, 4, 6, 8].some(d => M.passable(ev.x, ev.y, d))) out.push(`${ev.name} steht auf einem gesperrten Feld (${ev.x},${ev.y})`);
  }
  let dead = 0, a4 = 0;
  for (let y = 0; y < H - 1; y++) for (let x = 0; x < W; x++) {
    const t0 = m.data[y * W + x];
    if (reach(x, y) && t0 >= 5888 && t0 < 8192) a4++;
    if (!reach(x, y) && !M.blockers.has(x + ',' + y) && [2, 4, 6, 8].some(d => M.passable(x, y, d))) dead++;
  }
  if (dead) out.push(`${dead} tote Felder`);
  if (a4) out.push(`${a4} begehbare A4-Zellen`);
  const e = (m.note || '').match(/<Empore:(\d+),(\d+),(\d+),(\d+),(\w+)>/), t = (m.note || '').match(/<Treppen:([^>]+)>/);
  if (e) {
    const [x0, x1, y0, edge] = e.slice(1, 5).map(Number), st = t ? t[1].split(';').map(s => s.split(',').map(Number)) : [];
    const gal = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= edge, stair = (x, y) => st.some(([sx, se, sf]) => x >= sx && x <= sx + 2 && y >= se && y <= sf);
    let n = 0;
    for (let y = y0; y <= edge; y++) for (let x = x0; x <= x1; x++) if (reach(x, y)) for (const d of [2, 4, 6, 8]) {
      const nx = x + DX[d], ny = y + DY[d];
      if (M.passable(x, y, d) && M.valid(nx, ny) && M.passable(nx, ny, REV[d]) && !gal(nx, ny) && !stair(nx, ny)) n++;
    }
    if (n) out.push(`${n} Schritte von der Galerie nach draußen`);
  }
  return out;
}

// Eingaenge jeder Karte: Ziele aller Ortswechsel im ganzen Spiel
const entries = {};
const allMaps = {};
for (const inf of infos) allMaps[inf.id] = D(mapFile(inf.id));
for (const [id, m] of Object.entries(allMaps)) for (const ev of m.events) if (ev) for (const p of ev.pages) for (const c of p.list)
  if (c.code === 201 && c.parameters[0] === 0) (entries[c.parameters[1]] = entries[c.parameters[1]] || []).push({ x: c.parameters[2], y: c.parameters[3], from: +id });
{ const s = D('System.json'); (entries[s.startMapId] = entries[s.startMapId] || []).push({ x: s.startX, y: s.startY, from: 0 }); }   // Startkarte (v0.2: Traum, Karte 310)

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
    // Auch ueber eine Theke (ein Feld dazwischen) ansprechbar: nur wenn das Mittelfeld das Theke-Flag 0x80 hat und das Ereignis Prioritaet 1 (wie im Spiel)
    if (!ok && p.trigger === 0) ok = [2, 4, 6, 8].some(d => reach(ev.x - 2 * DX[d], ev.y - 2 * DY[d]) && M.isCounter(ev.x - DX[d], ev.y - DY[d]) && p.priorityType === 1);
    if (!ok) bad.push(`${ev.name} (${ev.x},${ev.y})`);
  }
  // Begehbare Felder ausserhalb des erreichbaren Bereichs (z. B. Fels, der begehbar waere, aber nicht erreichbar)
  let walk = 0, cells = 0;
  for (let y = 0; y < M.H; y++) for (let x = 0; x < M.W; x++) { cells++; if (seen[y * M.W + x]) walk++; }
  if (bad.length) { problems += bad.length; console.log(`FEHLT  ${inf.name}: nicht erreichbar: ${bad.join(', ')}`); }
  else console.log(`ok     ${inf.name}: alles erreichbar (${walk} von ${cells} Feldern begehbar)`);
  if (inf.id < 300) { const extra = innenPruefung(m, M, ent, reach); if (extra.length) { problems += extra.length; console.log(`INNEN  ${inf.name}: ${extra.join('; ')}`); } }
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
  const ws = require('./teststart.cjs').weltStart(D);   // Weltstart (v0.2: aus der Notiz der Startkarte)
  const scx = ((ws.mapId - 1) % 5) * K + ws.x - R, scy = Math.floor((ws.mapId - 1) / 5) * K + ws.y - R;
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
  // Tiefe (Punkt 3): unerreichbar duerfen nur Ereignisse der Insel sein (Umkreis 40 um 950,936, nur per Schiff)
  const ausserhalb = bad.filter(b => { const m = b.match(/\((\d+),(\d+)\)$/); return !m || Math.hypot(+m[1] - 950, +m[2] - 936) > 40; });
  if (ausserhalb.length) { problems += ausserhalb.length; console.log(`FEHLT  Oberwelt: unerreichbar außerhalb der Insel: ${ausserhalb.join(', ')}`); }

  // ---------- Tiere (Kleinigkeiten vor dem Release, 15.12.2026): eingesperrt oder nicht ansprechbar? ----------
  // MV loest ein Ereignis auf dem Feld vor dem Spieler aus, ohne die Begehbarkeit dazwischen zu pruefen (ueber eine Theke auch
  // eins weiter). Ein Tier ist darum ansprechbar, wenn ein zu Fuss erreichbares Feld an ein Feld grenzt, auf dem es stehen kann.
  // Fuer den Spieler sperren dabei nur feste Ereignisse (laufende Tiere und Figuren gehen aus dem Weg). Tiere mit
  // Zufallsbewegung bewegen sich nach derselben Begehbarkeit; feste Tiere (auch an der Leine: Bewegungsroute ohne Schritte)
  // bleiben auf ihrem Feld. Gemeldet wird je Ort:
  //   nicht ansprechbar  kein Feld des Bewegungsraums grenzt an ein erreichbares Feld
  //   eingesperrt        Zufallsbewegung, aber kein einziger Schritt moeglich, oder ein Bewegungsraum, in den der Spieler
  //                      nicht hineinkommt (z. B. Gehege, dessen Tor zugestellt ist)
  //   ohne Richtung      das Feld des Tiers selbst ist in keiner Richtung begehbar (Wasser, Wand; Nachbesserung 1)
  const flags = tilesets[world.tilesetId].flags;
  const theke = (x, y) => M.valid(x, y) && [0, 1, 2, 3].some(z => (flags[data[(z * WW + y) * WW + x]] & 0x80) !== 0);
  const bewegt = p => p.moveType === 1 || p.moveType === 2 || (p.moveType === 3 && p.moveRoute.list.some(c => c.code >= 1 && c.code <= 13));
  const fest = new Set();
  for (const ev of events) { const p = startPage(ev); if (p && p.priorityType === 1 && !p.through && !bewegt(p)) fest.add(ev.x + ',' + ev.y); }
  const gehtMit = blk => (x, y, d) => { const x2 = x + DX[d], y2 = y + DY[d];
    return M.valid(x2, y2) && M.passable(x, y, d) && M.passable(x2, y2, REV[d]) && !blk.has(x2 + ',' + y2); };
  const spielerGeht = gehtMit(fest);
  const frei = new Uint8Array(WW * WW), q0 = [[scx, scy]]; frei[scy * WW + scx] = 1;
  while (q0.length) { const [x, y] = q0.pop(); for (const d of [2, 4, 6, 8]) { if (!spielerGeht(x, y, d)) continue;
    const i = (y + DY[d]) * WW + x + DX[d]; if (!frei[i]) { frei[i] = 1; q0.push([x + DX[d], y + DY[d]]); } } }
  const imSpielerbereich = (x, y) => M.valid(x, y) && frei[y * WW + x] === 1;
  const kl = (() => { try { return D('WeltKlang.json'); } catch (e) { return null; } })();
  const ortVon = (x, y) => { if (!kl) return '?'; const z = kl.zonen[kl.raster.daten.charCodeAt(Math.floor(y / 8) * 125 + Math.floor(x / 8)) - 48]; return z && z.key.startsWith('ort:') ? z.key.slice(4) : 'Wildnis'; };
  const ART = ['Hund', 'Katze', 'Huhn', 'Pferd'];
  const proOrt = {}, tierFehler = [];
  for (const ev of events) {
    if (!/^Tier/.test(ev.name)) continue;
    const p = startPage(ev); if (!p) continue;
    const ort = ortVon(ev.x, ev.y), o = proOrt[ort] = proOrt[ort] || { n: 0, fehler: 0 }; o.n++;
    const art = (p.image && p.image.characterName === 'Nature' && ART[p.image.characterIndex]) || ev.name;
    // Bewegungsraum (hoechstens 400 Felder; groesser ist nie eingesperrt)
    const raum = [[ev.x, ev.y]], drin = new Set([ev.x + ',' + ev.y]);
    if (bewegt(p)) {
      const blk = new Set(fest); blk.delete(ev.x + ',' + ev.y); const geht = gehtMit(blk);
      for (let k = 0; k < raum.length && raum.length < 400; k++) { const [x, y] = raum[k];
        for (const d of [2, 4, 6, 8]) { if (!geht(x, y, d)) continue; const x2 = x + DX[d], y2 = y + DY[d], key = x2 + ',' + y2;
          if (!drin.has(key)) { drin.add(key); raum.push([x2, y2]); } } }
    }
    const ansprechbar = raum.some(([x, y]) => [2, 4, 6, 8].some(d => imSpielerbereich(x - DX[d], y - DY[d]) ||
      (theke(x - DX[d], y - DY[d]) && imSpielerbereich(x - 2 * DX[d], y - 2 * DY[d]))));
    const gruende = [];
    // Nachbesserung 1: ein Tier auf einem Feld ohne begehbare Richtung steht im Wasser oder in der Wand (zwei Katzen in Moorwinkel)
    if (![2, 4, 6, 8].some(d => M.passable(ev.x, ev.y, d))) gruende.push('steht auf einem Feld ohne begehbare Richtung (Wasser oder Wand)');
    if (!ansprechbar) gruende.push('nicht ansprechbar');
    if (bewegt(p) && raum.length === 1) gruende.push('eingesperrt (kein Schritt möglich)');
    else if (bewegt(p) && raum.length < 400 && !raum.some(([x, y]) => imSpielerbereich(x, y))) gruende.push(`eingesperrt (${raum.length} Felder, Spieler kommt nicht hinein)`);
    if (gruende.length) { o.fehler++; tierFehler.push(`${ort}: ${art} (${ev.x},${ev.y}) ${gruende.join(', ')}`); }
  }
  const orte = Object.keys(proOrt).sort();
  console.log(`\nTiere: ${orte.map(k => `${k} ${proOrt[k].n}${proOrt[k].fehler ? ` (${proOrt[k].fehler} mit Problem)` : ''}`).join(', ') || 'keine'}`);
  if (tierFehler.length) { problems += tierFehler.length; for (const f of tierFehler) console.log(`TIER   ${f}`); }
  else console.log('Alle Tiere ansprechbar, keins eingesperrt.');
}
process.exit(problems ? 1 : 0);
