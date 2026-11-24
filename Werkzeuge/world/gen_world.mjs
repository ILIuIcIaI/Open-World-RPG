// Erzeugt die ganze Welt und schreibt die 25 Teilkarten ins Projekt.
// Aufruf: node gen_world.mjs [--png <ordner>]
import fs from 'fs';
import path from 'path';
import { sliceWorld, emptyMap, writeMap, renderPng, PROJ } from './lib.mjs';
import { buildWorld, K, R, COLS, ROWS, MW, MH } from './worldgen.mjs';
import { fixTilesets } from './tileset_fix.mjs';
fixTilesets();
// Begegnungen je Gebiet (Region = Biom + 1)
const TRP = JSON.parse(fs.readFileSync(new URL('./troops.json', import.meta.url), 'utf8'));
const REG = { 3: 'strand', 4: 'wiese', 5: 'wald', 6: 'steppe', 7: 'wueste', 8: 'schnee', 9: 'schnee', 10: 'sumpf', 11: 'berg', 14: 'schatten' };
const encounterList = [];
for (const [r, key] of Object.entries(REG)) for (const t of TRP[key]) encounterList.push({ regionSet: [+r], troopId: t, weight: 5 });

const t0 = Date.now();
const ctx = buildWorld();
const { w } = ctx;

// Orte, Gebaeude, Events aus den Modulen (falls vorhanden)
const extra = [];
for (const mod of ['towns.mjs', 'content.mjs']) {
  const f = new URL('./' + mod, import.meta.url);
  if (fs.existsSync(f)) extra.push(await import(f.href));
}
const maps = {};          // zusaetzliche Karten (Innenraeume, Dungeons): id -> map
for (const m of extra) if (m.apply) await m.apply(ctx, maps);

w.shapeAll(ctx.groupKey);
for (const m of extra) if (m.afterShape) await m.afterShape(ctx, maps);

// ---------- Teilkarten schreiben ----------
const chunks = sliceWorld(w, { K, R, cols: COLS, rows: ROWS });
const infos = [];
const evCount = [];
chunks.forEach((c, idx) => {
  const id = 1 + idx;
  const map = emptyMap({ width: c.width, height: c.height, data: c.data, note: `<Welt:${c.cx},${c.cy}>`,
    bgm: { name: 'Field1', pan: 0, pitch: 100, volume: 80 }, encounterStep: 40 });
  // Events dieser Teilkarte (Weltkoordinaten -> Kartenkoordinaten)
  const x0 = c.cx * K, y0 = c.cy * K;
  for (const ev of w.events) {
    const lx = ev.x - x0, ly = ev.y - y0;   // ev.x/y in Gesamtkarten-Koordinaten
    if (lx < 0 || ly < 0 || lx >= c.width || ly >= c.height) continue;
    const inCore = lx >= R && ly >= R && lx < R + K && ly < R + K;
    // im Rand: Kopie (Nachbar sieht das Event auch); Kopien und grenznahe Originale bleiben stehen
    const nearBorder = Math.min(lx - R, ly - R, R + K - 1 - lx, R + K - 1 - ly) < R;
    if (!inCore && (ev.name === 'Truhe' || ev.name === 'Gegner' || ev.name === 'Fund')) { if (ev.name === 'Truhe') console.log('  WARNUNG: Truhe an Kartengrenze', ev.x, ev.y); continue; }
    const e = JSON.parse(JSON.stringify(ev)); e.x = lx; e.y = ly; e.id = map.events.length;
    if (!inCore || nearBorder) for (const pg of e.pages) { pg.moveType = 0; }
    map.events.push(e);
  }
  map.encounterList = [];   // sichtbare Gegner statt Zufallsbegegnungen (siehe enemies.mjs)
  evCount.push(map.events.length - 1);
  writeMap(id, map);
  infos.push({ id, name: `Welt ${c.cx}-${c.cy}`, order: id });
});
// zusaetzliche Karten
for (const [id, m] of Object.entries(maps)) { writeMap(+id, m.map); infos.push({ id: +id, name: m.name, parentId: m.parentId || 0, order: +id }); }
// MapInfos
const arr = [null];
for (const m of infos) arr[m.id] = { id: m.id, expanded: false, name: m.name, order: m.order, parentId: m.parentId || 0, scrollX: 0, scrollY: 0 };
for (let i = 0; i < arr.length; i++) if (arr[i] === undefined) arr[i] = null;
fs.writeFileSync(path.join(PROJ, 'data/MapInfos.json'), '[\n' + arr.map(e => JSON.stringify(e)).join(',\n') + '\n]');
// alte Kartendateien ohne Eintrag entfernen
for (const f of fs.readdirSync(path.join(PROJ, 'data'))) { const m = f.match(/^Map(\d{3})\.json$/); if (m && !arr[+m[1]]) fs.rmSync(path.join(PROJ, 'data', f)); }

// Start: Lindenfeld (oder Vorgabe aus Modul)
const sysF = path.join(PROJ, 'data/System.json');
const sys = JSON.parse(fs.readFileSync(sysF, 'utf8'));
const start = ctx.start || (() => { const t = ctx.towns.find(t => t.start); return { mx: t.mx, my: t.my + 4 }; })();
const scx = Math.floor((start.mx - R) / K), scy = Math.floor((start.my - R) / K);
sys.startMapId = 1 + scy * COLS + scx; sys.startX = start.mx - scx * K; sys.startY = start.my - scy * K;
fs.writeFileSync(sysF, JSON.stringify(sys));

// Plugin-Parameter anpassen
const pf = path.join(PROJ, 'js/plugins.js');
let pjs = fs.readFileSync(pf, 'utf8');
pjs = pjs.replace(/"Spalten":"\d+"/, `"Spalten":"${COLS}"`).replace(/"Zeilen":"\d+"/, `"Zeilen":"${ROWS}"`).replace(/"Kern":"\d+"/, `"Kern":"${K}"`).replace(/"Rand":"\d+"/, `"Rand":"${R}"`);
fs.writeFileSync(pf, pjs);

console.log(`Welt ${MW}x${MH} fertig in ${((Date.now() - t0) / 1000).toFixed(1)} s. Baeume/Deko: ${ctx.stats.trees}. Events je Teilkarte: ${evCount.join(',')}. Zusatzkarten: ${Object.keys(maps).length}`);
console.log('Start: Karte', sys.startMapId, sys.startX, sys.startY);
// Bilder fuer die Weltkarte im Spiel (600 x 600) und die Markierung
{
  const { png } = await import('./mcp.mjs');
  const tmp = path.join(PROJ, 'img/pictures/_welt_tmp.png');
  fs.mkdirSync(path.join(PROJ, 'img/pictures'), { recursive: true });
  renderPng(tmp, w, { tileSize: 1 });
  const big = png.decodePng(fs.readFileSync(tmp)); fs.rmSync(tmp);
  const S = 600, o = { width: S, height: S, data: new Uint8Array(S * S * 4) };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let rr = 0, gg = 0, bb = 0, n = 0; const x0 = Math.floor(x * big.width / S), x1 = Math.floor((x + 1) * big.width / S), y0 = Math.floor(y * big.height / S), y1 = Math.floor((y + 1) * big.height / S);
    for (let yy = y0; yy < Math.max(y1, y0 + 1); yy++) for (let xx = x0; xx < Math.max(x1, x0 + 1); xx++) { const i = (yy * big.width + xx) * 4; rr += big.data[i]; gg += big.data[i + 1]; bb += big.data[i + 2]; n++; }
    const i = (y * S + x) * 4, edge = x < 4 || y < 4 || x >= S - 4 || y >= S - 4;
    o.data[i] = edge ? 90 : rr / n; o.data[i + 1] = edge ? 60 : gg / n; o.data[i + 2] = edge ? 30 : bb / n; o.data[i + 3] = 255;
  }
  fs.writeFileSync(path.join(PROJ, 'img/pictures/Weltkarte.png'), png.encodePng(o));
  const M = 18, m = { width: M, height: M, data: new Uint8Array(M * M * 4) };
  for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) { const d = Math.hypot(x - 8.5, y - 8.5), i = (y * M + x) * 4; if (d < 8.5) { const ring = d > 6; m.data[i] = ring ? 255 : 230; m.data[i + 1] = ring ? 255 : 30; m.data[i + 2] = ring ? 255 : 30; m.data[i + 3] = 255; } }
  fs.writeFileSync(path.join(PROJ, 'img/pictures/Markierung.png'), png.encodePng(m));
}
const pi = process.argv.indexOf('--png');
if (pi > 0) {
  const out = process.argv[pi + 1];
  fs.mkdirSync(out, { recursive: true });
  renderPng(path.join(out, 'welt-gesamt.png'), w, { tileSize: 1 });
  console.log('Uebersicht:', path.join(out, 'welt-gesamt.png'));
}
export { ctx };
