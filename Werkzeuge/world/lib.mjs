// Grundbausteine fuer den Weltgenerator: Welt-Raster, Autotiles, Rendern, Teilkarten schreiben.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { tiles, png, render } from './mcp.mjs';

export const PROJ = decodeURIComponent(new URL('../../Projekt', import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, '$1');   // relativ zum Werkzeug-Ordner
export const TS_OUTSIDE = 2;

// ---------- Kachel-Kurzschreibweisen ----------
export const A = kind => tiles.autotileId(kind);          // Autotile-Art (A1 0-15, A2 16-47, A3 48-79, A4 80-127)
export const B = i => i;                                  // Blatt B 0-255
export const C = i => 256 + i;                            // Blatt C
export const A5 = i => 1536 + i;
export const isAuto = id => id >= 2048;
export const kindOf = id => tiles.autotileKind(id);

// ---------- Zufall und Rauschen (wiederholbar) ----------
export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
function hash2(x, y, seed) {
  let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function valueNoise(seed) {
  const sm = t => t * t * (3 - 2 * t);
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = sm(x - xi), yf = sm(y - yi);
    const a = hash2(xi, yi, seed), b = hash2(xi + 1, yi, seed), c = hash2(xi, yi + 1, seed), d = hash2(xi + 1, yi + 1, seed);
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
  };
}
export function fbm(seed, octaves = 4) {
  const ns = Array.from({ length: octaves }, (_, i) => valueNoise(seed + i * 101));
  return (x, y) => {
    let v = 0, amp = 1, f = 1, sum = 0;
    for (const n of ns) { v += n(x * f, y * f) * amp; sum += amp; amp *= 0.5; f *= 2; }
    return v / sum;
  };
}

// ---------- Welt-Raster ----------
export class World {
  constructor(w, h) {
    this.w = w; this.h = h;
    this.L = Array.from({ length: 6 }, () => new Uint16Array(w * h));
    this.events = []; // {x, y, ...MV-Event ohne id}
  }
  in(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  get(x, y, z) { return this.in(x, y) ? this.L[z][y * this.w + x] : 0; }
  set(x, y, z, id) { if (this.in(x, y)) this.L[z][y * this.w + x] = id; }
  // Autotile-Formen fuer alles neu berechnen (wie der Editor)
  // group(z, i, kind) -> Schluessel; Nachbarn mit gleichem Schluessel gelten als verbunden (Standard: gleiche Art)
  shapeAll(group = null) {
    const { w, h } = this;
    for (let z = 0; z < 4; z++) {
      const L = this.L[z];
      const kinds = new Int32Array(w * h).fill(-1), keys = new Int32Array(w * h).fill(-1);
      for (let i = 0; i < w * h; i++) if (L[i] >= 2048) { kinds[i] = tiles.autotileKind(L[i]); keys[i] = group ? group(z, i, kinds[i]) : kinds[i]; }
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const k = kinds[y * w + x];
        if (k < 0) continue;
        const key = keys[y * w + x];
        const same = (dx, dy) => {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) return true;
          return keys[ny * w + nx] === key;
        };
        L[y * w + x] = tiles.autotileId(k, tiles.computeShape(tiles.tableType(k), same));
      }
    }
  }
}

// ---------- Tileset laden ----------
const sheetCache = {};
export function loadTileset(tsId = TS_OUTSIDE) {
  if (sheetCache[tsId]) return sheetCache[tsId];
  const ts = JSON.parse(fs.readFileSync(path.join(PROJ, 'data/Tilesets.json'), 'utf8'))[tsId];
  const names = ['A1', 'A2', 'A3', 'A4', 'A5', 'B', 'C', 'D', 'E'];
  const sheets = {};
  ts.tilesetNames.forEach((n, i) => {
    if (!n) return;
    const f = path.join(PROJ, 'img/tilesets', n + '.png');
    if (fs.existsSync(f)) sheets[names[i]] = png.decodePng(fs.readFileSync(f));
  });
  return (sheetCache[tsId] = { sheets, flags: ts.flags });
}

// Ausschnitt einer Welt (oder Karte) als PNG schreiben
export function renderPng(out, src, { x = 0, y = 0, width, height, tileSize = 8, tsId = TS_OUTSIDE, passability = false, sprites = [] } = {}) {
  const W = src.w ?? src.width, H = src.h ?? src.height;
  let data = src.data;
  if (!data) { data = new Array(W * H * 6); for (let z = 0; z < 6; z++) for (let i = 0; i < W * H; i++) data[z * W * H + i] = src.L[z][i]; }
  width = width ?? W - x; height = height ?? H - y;
  const { sheets, flags } = loadTileset(tsId);
  const { bitmap } = render.renderMapBitmap({ width: W, height: H, data, sheets, flags, region: { x, y, width, height }, tileSize,
    tileEvents: [], sprites, markers: [], passability });
  fs.writeFileSync(out, png.encodePng(bitmap));
  return out;
}

// ---------- Teilkarten ----------
// Welt (mit Rand R rundherum) in Teilkarten zerlegen: Kern K x K, jede Karte (K+2R) x (K+2R)
export function sliceWorld(world, { K, R, cols, rows }) {
  const S = K + 2 * R, maps = [];
  for (let cy = 0; cy < rows; cy++) for (let cx = 0; cx < cols; cx++) {
    const data = new Array(S * S * 6).fill(0);
    for (let z = 0; z < 6; z++) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++)
      data[(z * S + y) * S + x] = world.get(cx * K + x, cy * K + y, z);
    maps.push({ cx, cy, width: S, height: S, data });
  }
  return maps;
}

export function emptyMap({ width, height, data, tilesetId = TS_OUTSIDE, displayName = '', note = '', bgm, encounterList = [], encounterStep = 30 }) {
  return {
    autoplayBgm: !!bgm, autoplayBgs: false, battleback1Name: '', battleback2Name: '', bgm: bgm || { name: '', pan: 0, pitch: 100, volume: 90 },
    bgs: { name: '', pan: 0, pitch: 100, volume: 90 }, disableDashing: false, displayName, encounterList, encounterStep,
    height, note, parallaxLoopX: false, parallaxLoopY: false, parallaxName: '', parallaxShow: true, parallaxSx: 0, parallaxSy: 0,
    scrollType: 0, specifyBattleback: false, tilesetId, width, data, events: [null]
  };
}

// Kompakte JSON-Ausgabe wie der Editor (Zahlenreihe ohne Leerzeichen)
// FNV-1a (32 Bit) ueber alle Kartendateien data/MapNNN.json in Nummernfolge, auf 8 Stellen, nie 0.
// gen_world.mjs schreibt sie als System.json versionId, check.mjs prueft sie.
export function kartenPruefsumme(dataDir = path.join(PROJ, 'data')) {
  let h = 0x811c9dc5;
  for (const f of fs.readdirSync(dataDir).filter(n => /^Map\d{3}\.json$/.test(n)).sort()) {
    const b = fs.readFileSync(path.join(dataDir, f));
    for (let i = 0; i < b.length; i++) { h ^= b[i]; h = Math.imul(h, 0x01000193) >>> 0; }
  }
  return (h % 100000000) || 1;
}

export function writeMap(id, map) {
  const f = path.join(PROJ, 'data', `Map${String(id).padStart(3, '0')}.json`);
  fs.writeFileSync(f, JSON.stringify(map));
  return f;
}

export function setMapInfos(list) {
  // list: [{id, name, parentId, order}]
  const arr = [null];
  for (const m of list) arr[m.id] = { id: m.id, expanded: false, name: m.name, order: m.order ?? m.id, parentId: m.parentId ?? 0, scrollX: 0, scrollY: 0 };
  for (let i = 0; i < arr.length; i++) if (arr[i] === undefined) arr[i] = null;
  fs.writeFileSync(path.join(PROJ, 'data/MapInfos.json'), '[\n' + arr.map(e => JSON.stringify(e)).join(',\n') + '\n]');
}
