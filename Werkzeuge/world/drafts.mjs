// Weltkarten-Entwuerfe: Biom-Raster (1 Pixel = 1 Feld) + Beschriftung. Wird spaeter Eingabe fuer den Weltgenerator.
// Aufruf: node drafts.mjs <ausgabeOrdner>
import fs from 'fs';
import path from 'path';
import { fbm, valueNoise } from './lib.mjs';
import { png } from './mcp.mjs';

// Biome
export const BI = { SEA: 0, SHALLOW: 1, BEACH: 2, MEADOW: 3, FOREST: 4, STEPPE: 5, DESERT: 6, SNOW: 7, TAIGA: 8, SWAMP: 9, MOUNTAIN: 10, LAKE: 11, RIVER: 12, CURSED: 13, ROAD: 14, HILLS: 15 };
const COL = {
  0: [38, 70, 108], 1: [70, 124, 160], 2: [226, 208, 150], 3: [138, 190, 92], 4: [58, 120, 58], 5: [182, 186, 110], 6: [226, 186, 104],
  7: [236, 240, 246], 8: [118, 150, 138], 9: [96, 108, 78], 10: [134, 118, 100], 11: [72, 132, 178], 12: [72, 132, 178], 13: [104, 70, 120],
  14: [214, 186, 140], 15: [160, 170, 96]
};

const dist2seg = (px, py, ax, ay, bx, by) => {
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy || 1;
  let t = ((px - ax) * dx + (py - ay) * dy) / l; t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
};
const distPoly = (x, y, pts) => { let d = Infinity; for (let i = 0; i < pts.length - 1; i++) d = Math.min(d, dist2seg(x, y, ...pts[i], ...pts[i + 1])); return d; };

// ---------- Die drei Entwuerfe ----------
export const DRAFTS = [
  {
    id: 1, title: 'Entwurf 1: Der Kontinent', sub: 'Ein großer Kontinent, rundherum Meer. Alle Wege führen sternförmig zur Mitte. 1000 × 1000 Felder (25 Teilkarten).',
    W: 1000, H: 1000, seed: 101,
    land: (x, y, W, H, n) => { const d = Math.hypot((x - W * 0.5) / (W * 0.47), (y - H * 0.5) / (H * 0.47)); return d + (n - 0.5) * 0.55 < 0.92; },
    seeds: [[480, 740, 'MEADOW', 1.25], [360, 640, 'MEADOW', 1], [620, 760, 'MEADOW', 1], [200, 470, 'FOREST', 1.2], [320, 380, 'FOREST', 0.9],
      [230, 820, 'SWAMP', 1], [790, 640, 'DESERT', 1.25], [700, 560, 'STEPPE', 0.9], [820, 820, 'STEPPE', 0.8], [300, 160, 'SNOW', 1.1],
      [520, 150, 'TAIGA', 1], [160, 240, 'TAIGA', 0.9], [800, 200, 'CURSED', 0.95], [650, 330, 'FOREST', 0.8], [420, 900, 'MEADOW', 0.8]],
    ridges: [{ pts: [[400, 420], [470, 360], [560, 350], [620, 410], [600, 480]], w: 38 }, { pts: [[640, 250], [720, 300], [700, 420]], w: 26 }, { pts: [[110, 300], [180, 360]], w: 22 }],
    lakes: [[520, 560, 34], [150, 600, 18], [700, 470, 14]],
    rivers: [[[470, 400], [430, 520], [470, 640], [500, 760], [480, 930], [470, 990]], [[600, 470], [700, 520], [860, 560], [990, 560]], [[420, 450], [300, 520], [250, 690], [230, 800], [140, 900], [60, 960]]],
    towns: [
      { x: 425, y: 742, name: 'Lindenfeld', folk: 'Grünmärker (Bauern)', start: true },
      { x: 692, y: 846, name: 'Möwenkap', folk: 'Gezeitenvolk (Seefahrer)' },
      { x: 200, y: 470, name: 'Sylvenheim', folk: 'Waldvolk (Baumhäuser)' },
      { x: 515, y: 395, name: 'Felsenhall', folk: 'Bergvolk (Steinmetze)' },
      { x: 815, y: 640, name: 'Oase Sahir', folk: 'Sandvolk (Nomaden)' },
      { x: 300, y: 150, name: 'Frostwacht', folk: 'Nordvolk (Jäger)' },
      { x: 225, y: 815, name: 'Moorwinkel', folk: 'Moorvolk (Pfahlhäuser)' },
      { x: 640, y: 640, name: 'Kreuzweg', folk: 'Händler-Rasthof' }
    ],
    dungeons: [[540, 790, 'Bienenhöhle'], [260, 410, 'Wurzelruine'], [565, 330, 'Alte Zwergenmine'], [880, 720, 'Sonnengrab'], [400, 110, 'Eisgrotte'], [160, 860, 'Versunkener Tempel'], [775, 255, 'Schattenturm']],
    marks: [[520, 560, 'Spiegelsee'], [560, 420, 'Sturmgipfel'], [950, 940, 'Geheime Insel']],
    islands: [[950, 940, 22], [60, 80, 18], [930, 90, 16]]
  },
  {
    id: 2, title: 'Entwurf 2: Das große Flusstal', sub: 'Ein langer Strom fließt von den Bergen im Osten bis zum Meer im Westen. Die Völker leben an seinen Ufern. 2000 × 1000 Felder (50 Teilkarten).',
    W: 2000, H: 1000, seed: 202,
    land: (x, y, W, H, n) => x + (n - 0.5) * 260 > 150 && y + (n - 0.5) * 120 > 40 && y + (n - 0.5) * 120 < H - 40 && x + (n - 0.5) * 120 < W - 30,
    seeds: [[560, 560, 'MEADOW', 1.2], [800, 640, 'MEADOW', 1], [340, 560, 'SWAMP', 1], [700, 280, 'FOREST', 1.2], [1000, 320, 'FOREST', 1], [1150, 700, 'STEPPE', 1],
      [1450, 780, 'DESERT', 1.3], [1250, 860, 'DESERT', 1], [1500, 180, 'SNOW', 1.2], [1200, 120, 'TAIGA', 1], [900, 120, 'TAIGA', 0.9], [1870, 500, 'CURSED', 0.6],
      [420, 820, 'MEADOW', 0.9], [960, 860, 'STEPPE', 0.9], [400, 260, 'FOREST', 0.9]],
    ridges: [{ pts: [[1620, 150], [1700, 400], [1660, 650], [1720, 880]], w: 48 }, { pts: [[600, 120], [900, 200], [1300, 260]], w: 28 }, { pts: [[1100, 560], [1250, 520]], w: 20 }],
    lakes: [[1080, 470, 40], [640, 760, 18]],
    rivers: [[[1780, 500], [1600, 480], [1420, 540], [1250, 470], [1080, 470], [900, 520], [700, 470], [520, 520], [330, 500], [150, 520]], [[1300, 280], [1250, 470]], [[820, 220], [700, 470]]],
    towns: [
      { x: 590, y: 560, name: 'Lindenfeld', folk: 'Grünmärker (Bauern)', start: true },
      { x: 260, y: 460, name: 'Stromhafen', folk: 'Gezeitenvolk (Seefahrer)' },
      { x: 360, y: 610, name: 'Schilfdorf', folk: 'Moorvolk (Pfahlhäuser)' },
      { x: 760, y: 270, name: 'Sylvenheim', folk: 'Waldvolk (Baumhäuser)' },
      { x: 1080, y: 560, name: 'Seetor', folk: 'Händlerstadt am See' },
      { x: 1450, y: 760, name: 'Oase Sahir', folk: 'Sandvolk (Nomaden)' },
      { x: 1560, y: 420, name: 'Felsenhall', folk: 'Bergvolk (Steinmetze)' },
      { x: 1420, y: 160, name: 'Frostwacht', folk: 'Nordvolk (Jäger)' }
    ],
    dungeons: [[660, 620, 'Bienenhöhle'], [900, 330, 'Wurzelruine'], [1640, 560, 'Alte Zwergenmine'], [1300, 880, 'Sonnengrab'], [1200, 90, 'Eisgrotte'], [300, 680, 'Versunkener Tempel'], [1860, 480, 'Schattenturm']],
    marks: [[1080, 470, 'Spiegelsee'], [1700, 380, 'Sturmgipfel'], [200, 880, 'Geheime Bucht']],
    islands: [[90, 300, 24], [80, 760, 20]]
  },
  {
    id: 3, title: 'Entwurf 3: Die sieben Inseln', sub: 'Eine große Mittelinsel und sechs Inseln rundherum, jede mit eigenem Volk. Lange Brücken und Furten verbinden sie. 1400 × 1000 Felder (35 Teilkarten).',
    W: 1400, H: 1000, seed: 303,
    islandsMain: [[700, 520, 230, 'MEADOW'], [700, 120, 150, 'SNOW'], [260, 330, 170, 'FOREST'], [1150, 330, 180, 'DESERT'], [250, 780, 160, 'SWAMP'], [1150, 790, 160, 'MOUNTAIN'], [1290, 90, 75, 'CURSED']],
    land: null,
    seeds: [], ridges: [{ pts: [[1090, 740], [1200, 800], [1180, 880]], w: 52 }, { pts: [[620, 420], [700, 380], [780, 430]], w: 22 }],
    lakes: [[740, 600, 22]],
    rivers: [[[700, 400], [690, 520], [720, 650], [700, 740]]],
    bridges: [[[700, 255], [700, 315]], [[480, 470], [410, 400]], [[920, 470], [1000, 410]], [[520, 650], [390, 720]], [[880, 650], [1010, 730]], [[1230, 190], [1265, 140]]],
    roadPaths: [[[690, 560], [700, 420], [700, 255], [700, 130]], [[690, 560], [480, 470], [410, 400], [250, 320]], [[690, 560], [920, 470], [1000, 410], [1150, 340]],
      [[690, 560], [520, 650], [390, 720], [250, 780]], [[690, 560], [860, 680], [1010, 730], [1150, 870]], [[1150, 340], [1230, 190], [1265, 140], [1300, 80]], [[250, 320], [180, 260]], [[250, 780], [300, 860]]],
    towns: [
      { x: 690, y: 560, name: 'Lindenfeld', folk: 'Grünmärker (Bauern)', start: true },
      { x: 860, y: 680, name: 'Möwenkap', folk: 'Gezeitenvolk (Seefahrer)' },
      { x: 250, y: 320, name: 'Sylvenheim', folk: 'Waldvolk (Baumhäuser)' },
      { x: 1150, y: 870, name: 'Felsenhall', folk: 'Bergvolk (Steinmetze)' },
      { x: 1150, y: 340, name: 'Oase Sahir', folk: 'Sandvolk (Nomaden)' },
      { x: 700, y: 130, name: 'Frostwacht', folk: 'Nordvolk (Jäger)' },
      { x: 250, y: 780, name: 'Moorwinkel', folk: 'Moorvolk (Pfahlhäuser)' }
    ],
    dungeons: [[610, 470, 'Bienenhöhle'], [180, 260, 'Wurzelruine'], [1200, 760, 'Alte Zwergenmine'], [1240, 420, 'Sonnengrab'], [620, 90, 'Eisgrotte'], [300, 860, 'Versunkener Tempel'], [1300, 80, 'Schattenturm']],
    marks: [[740, 600, 'Spiegelsee'], [1180, 800, 'Sturmgipfel'], [470, 960, 'Geheime Sandbank']],
    islands: [[470, 960, 16], [1000, 980, 14], [60, 560, 18]]
  }
];

export function buildBiomes(d) {
  const { W, H } = d;
  const n1 = fbm(d.seed, 5), n2 = fbm(d.seed + 7, 4), wx = fbm(d.seed + 13, 3), wy = fbm(d.seed + 17, 3), hn = fbm(d.seed + 29, 4);
  const map = new Uint8Array(W * H), elev = new Float32Array(W * H);
  const seeds = d.seeds.map(([x, y, b, wgt]) => ({ x, y, b: BI[b], wgt }));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const n = n1(x / 160, y / 160);
    let land, b;
    // verzerrte Koordinaten fuer organische Grenzen
    const qx = x + (wx(x / 120, y / 120) - 0.5) * 170, qy = y + (wy(x / 120, y / 120) - 0.5) * 170;
    if (d.islandsMain) {
      land = false;
      let best = Infinity;
      for (const [ix, iy, r, bb] of d.islandsMain) {
        const dd = Math.hypot(x - ix, (y - iy) * 1.1) / r + (n - 0.5) * 0.7 + (n2(x / 45, y / 45) - 0.5) * 0.45;
        if (dd < 1) { land = true; if (dd < best) { best = dd; b = BI[bb]; } }
      }
    } else {
      land = d.land(x, y, W, H, n);
      let best = Infinity;
      for (const s of seeds) { const dd = Math.hypot(qx - s.x, qy - s.y) / s.wgt; if (dd < best) { best = dd; b = s.b; } }
    }
    for (const [ix, iy, r] of d.islands || []) if (Math.hypot(x - ix, y - iy) / r + (n - 0.5) * 0.8 < 1) { land = true; b = b ?? BI.MEADOW; if (!d.islandsMain) b = BI.MEADOW; }
    if (!land) { map[y * W + x] = BI.SEA; continue; }
    if (b === BI.MOUNTAIN) b = BI.HILLS;
    // Berge
    for (const r of d.ridges) { const dd = distPoly(qx * 0.25 + x * 0.75, qy * 0.25 + y * 0.75, r.pts); const e = (1 - dd / (r.w * 1.3)) + (hn(x / 16, y / 16) - 0.5) * 1.1 + (n2(x / 6, y / 6) - 0.5) * 0.35; if (e > 0.32) { b = BI.MOUNTAIN; elev[y * W + x] = Math.max(elev[y * W + x], e); } }
    if (d.islandsMain && b === BI.HILLS && n2(x / 30, y / 30) > 0.55) b = BI.MOUNTAIN;
    // Seen
    for (const [lx, ly, r] of d.lakes) if (Math.hypot(x - lx, y - ly) / r + (n2(x / 25, y / 25) - 0.5) * 0.8 < 1) b = BI.LAKE;
    // gemischte Raender: Steppe zwischen Wiese und Wueste etc. (leichte Verzahnung)
    if (b === BI.MEADOW && hn(x / 18, y / 18) > 0.72) b = BI.FOREST;
    if (b === BI.FOREST && hn(x / 22, y / 22) < 0.25) b = BI.MEADOW;
    map[y * W + x] = b;
  }
  // Fluesse (gewunden)
  const rw = fbm(d.seed + 41, 3);
  for (const riv of d.rivers) {
    for (let i = 0; i < riv.length - 1; i++) {
      const [ax, ay] = riv[i], [bx, by] = riv[i + 1], len = Math.hypot(bx - ax, by - ay);
      for (let t = 0; t <= len; t += 0.5) {
        const f = t / len, cx = ax + (bx - ax) * f, cy = ay + (by - ay) * f;
        const off = (rw(cx / 60, cy / 60) - 0.5) * 70, nx = -(by - ay) / len, ny = (bx - ax) / len;
        const px = cx + nx * off, py = cy + ny * off, width = 2.5 + (i + f) / (riv.length - 1) * 4;
        for (let yy = Math.floor(py - width); yy <= py + width; yy++) for (let xx = Math.floor(px - width); xx <= px + width; xx++)
          if (xx >= 0 && yy >= 0 && xx < W && yy < H && Math.hypot(xx - px, yy - py) <= width && map[yy * W + xx] !== BI.SEA) map[yy * W + xx] = BI.RIVER;
      }
    }
  }
  // Bruecken (Entwurf 3)
  for (const [[ax, ay], [bx, by]] of d.bridges || []) {
    const len = Math.hypot(bx - ax, by - ay);
    for (let t = 0; t <= len; t += 0.5) { const x = Math.round(ax + (bx - ax) * t / len), y = Math.round(ay + (by - ay) * t / len);
      for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) if (map[(y + j) * W + x + k] === BI.SEA || map[(y + j) * W + x + k] === BI.SHALLOW) map[(y + j) * W + x + k] = BI.ROAD; }
  }
  // Strand und flaches Wasser
  const dist = new Int16Array(W * H).fill(999);
  const q = [];
  for (let i = 0; i < W * H; i++) if (map[i] !== BI.SEA) { dist[i] = 0; q.push(i); }
  for (let h = 0; h < q.length; h++) { const i = q[h], x = i % W, y = (i / W) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const j = ny * W + nx; if (dist[j] > dist[i] + 1) { dist[j] = dist[i] + 1; q.push(j); } } }
  for (let i = 0; i < W * H; i++) if (map[i] === BI.SEA && dist[i] < 14) map[i] = BI.SHALLOW;
  // Strand: Land nahe Meer
  const shore = new Int16Array(W * H).fill(999); const q2 = [];
  for (let i = 0; i < W * H; i++) if (map[i] === BI.SEA || map[i] === BI.SHALLOW) { shore[i] = 0; q2.push(i); }
  for (let h = 0; h < q2.length; h++) { const i = q2[h], x = i % W, y = (i / W) | 0; if (shore[i] > 8) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const j = ny * W + nx; if (shore[j] > shore[i] + 1) { shore[j] = shore[i] + 1; q2.push(j); } } }
  for (let i = 0; i < W * H; i++) if (shore[i] > 0 && shore[i] < 7 && [BI.MEADOW, BI.STEPPE, BI.FOREST, BI.HILLS].includes(map[i])) map[i] = BI.BEACH;
  // Strassen: Orte verbinden (Luftlinie mit Schwung; im Generator spaeter per Wegsuche)
  const roads = [];
  const T = d.towns;
  const used = new Set();
  for (let i = 0; i < T.length; i++) {
    const near = T.map((t, j) => [j, Math.hypot(t.x - T[i].x, t.y - T[i].y)]).filter(([j]) => j !== i).sort((a, b) => a[1] - b[1]).slice(0, 2);
    for (const [j] of near) { const key = [i, j].sort().join('-'); if (used.has(key)) continue; used.add(key); roads.push([T[i], T[j]]); }
  }
  return { map, elev, roads };
}

export function renderBiomes(d, { map, elev }, scale = 1) {
  const { W, H } = d;
  const ow = Math.floor(W / scale), oh = Math.floor(H / scale);
  const out = { width: ow, height: oh, data: new Uint8Array(ow * oh * 4) };
  const tex = valueNoise(d.seed + 99), dots = valueNoise(d.seed + 98);
  for (let y = 0; y < oh; y++) for (let x = 0; x < ow; x++) {
    const sx = Math.floor(x * scale), sy = Math.floor(y * scale), b = map[sy * W + sx];
    let [r, g, bl] = COL[b];
    let f = 0.92 + tex(sx / 6, sy / 6) * 0.16;
    if (b === BI.MOUNTAIN) { const e = elev[sy * W + sx], e2 = elev[Math.max(0, sy - 2) * W + Math.max(0, sx - 2)]; f *= 0.8 + (e2 - e) * 2.2 + Math.min(e, 1.2) * 0.3; }
    if ((b === BI.FOREST || b === BI.TAIGA) && dots(sx / 2.2, sy / 2.2) > 0.62) f *= 0.72;
    if (b === BI.SWAMP && dots(sx / 3, sy / 3) > 0.66) { r = 90; g = 70; bl = 120; }
    if (b === BI.CURSED && dots(sx / 3, sy / 3) > 0.7) f *= 0.6;
    const i = (y * ow + x) * 4;
    out.data[i] = Math.min(255, r * f); out.data[i + 1] = Math.min(255, g * f); out.data[i + 2] = Math.min(255, bl * f); out.data[i + 3] = 255;
  }
  return out;
}

function svgOverlay(d, roads, scale) {
  const s = v => (v / scale).toFixed(1);
  const parts = [];
  // Raster der Teilkarten (200 x 200)
  for (let x = 200; x < d.W; x += 200) parts.push(`<line x1="${s(x)}" y1="0" x2="${s(x)}" y2="${s(d.H)}" class="grid"/>`);
  for (let y = 200; y < d.H; y += 200) parts.push(`<line x1="0" y1="${s(y)}" x2="${s(d.W)}" y2="${s(y)}" class="grid"/>`);
  for (const pts of d.roadPaths || []) parts.push(`<polyline points="${pts.map(([x, y]) => s(x) + ',' + s(y)).join(' ')}" class="road"/>`);
  if (!d.roadPaths) for (const [a, b] of roads) {
    const mx = (a.x + b.x) / 2 + (a.y - b.y) * 0.12, my = (a.y + b.y) / 2 + (b.x - a.x) * 0.12;
    parts.push(`<path d="M${s(a.x)},${s(a.y)} Q${s(mx)},${s(my)} ${s(b.x)},${s(b.y)}" class="road"/>`);
  }
  for (const [x, y, name] of d.marks) parts.push(`<g transform="translate(${s(x)},${s(y)})"><path d="M0,-9 L2.6,-2.8 9,-2.8 3.8,1.2 5.8,8 0,4 -5.8,8 -3.8,1.2 -9,-2.8 -2.6,-2.8Z" class="star"/><text y="22" class="lab small">${name}</text></g>`);
  for (const [x, y, name] of d.dungeons) parts.push(`<g transform="translate(${s(x)},${s(y)})"><path d="M-9,7 L-9,-1 A9,9 0 0 1 9,-1 L9,7 Z" class="dun"/><path d="M-4,7 L-4,1 A4,4 0 0 1 4,1 L4,7Z" fill="#111"/><text y="22" class="lab small dunl">${name}</text></g>`);
  for (const t of d.towns) {
    parts.push(`<g transform="translate(${s(t.x)},${s(t.y)})">${t.start ? '<circle r="17" class="startring"/>' : ''}<rect x="-8" y="-3" width="7" height="8" class="house"/><path d="M-9.5,-3 L-4.5,-8.5 0.5,-3Z" class="roof"/><rect x="1" y="-1" width="7" height="6" class="house"/><path d="M-0.5,-1 L4.5,-6 9.5,-1Z" class="roof"/>
      <text y="-14" class="lab town">${t.name}</text><text y="${t.start ? 30 : 20}" class="lab folk">${t.folk}${t.start ? ' · START' : ''}</text></g>`);
  }
  return parts.join('\n');
}

export function writeDraftHtml(d, roads, imgFile, outHtml, scale) {
  const w = d.W / scale, h = d.H / scale;
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
body{margin:0;background:#1d232b;font-family:"Segoe UI",Arial,sans-serif;color:#eee}
.wrap{padding:22px 26px;display:inline-block} h1{margin:0 0 4px;font-size:30px} .sub{font-size:17px;color:#cdd;margin-bottom:14px;max-width:${w + 300}px}
.row{display:flex;gap:22px;align-items:flex-start} .map{position:relative;width:${w}px;height:${h}px;box-shadow:0 0 0 3px #0008}
.map img{position:absolute;left:0;top:0;width:${w}px;height:${h}px;image-rendering:auto} .map svg{position:absolute;left:0;top:0}
.grid{stroke:#ffffff;stroke-opacity:.16;stroke-width:1;stroke-dasharray:4 4}
.road{fill:none;stroke:#f3dfb4;stroke-width:3.2;stroke-dasharray:7 4;stroke-linecap:round;filter:drop-shadow(0 0 1.5px #000a)}
.lab{text-anchor:middle;font-weight:700;paint-order:stroke;stroke:#000;stroke-width:3.5px;stroke-linejoin:round;fill:#fff}
.town{font-size:16px} .folk{font-size:11.5px;fill:#ffe9a8;font-weight:600} .small{font-size:12px;fill:#e6e6e6} .dunl{fill:#ffb3a8}
.house{fill:#f4ead0;stroke:#000;stroke-width:1} .roof{fill:#c4472e;stroke:#000;stroke-width:1} .star{fill:#ffe14a;stroke:#000;stroke-width:1.2}
.dun{fill:#6b5a4a;stroke:#000;stroke-width:1.2} .startring{fill:none;stroke:#fff35a;stroke-width:3;stroke-dasharray:5 3}
.legend{background:#0003;padding:12px 16px;border-radius:8px;font-size:15px;line-height:1.7;min-width:250px}
.sw{display:inline-block;width:16px;height:16px;vertical-align:-3px;margin-right:8px;border:1px solid #0008}
.legend h3{margin:6px 0 4px;font-size:16px}
</style></head><body><div class="wrap"><h1>${d.title}</h1><div class="sub">${d.sub}</div><div class="row">
<div class="map"><img src="${imgFile}"><svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${svgOverlay(d, roads, scale)}</svg></div>
<div class="legend"><h3>Gebiete</h3>
${[['MEADOW', 'Wiesen und Felder'], ['FOREST', 'Wald'], ['TAIGA', 'Nadelwald im Schnee'], ['SNOW', 'Schnee und Eis'], ['STEPPE', 'Steppe'], ['DESERT', 'Wüste'], ['SWAMP', 'Sumpf'], ['MOUNTAIN', 'Gebirge (Klippen)'], ['HILLS', 'Hügelland'], ['CURSED', 'Schattenland (Endgebiet)'], ['BEACH', 'Strand'], ['LAKE', 'Seen und Flüsse']].filter(([k]) => d.used.has(BI[k])).map(([k, t]) => `<span class="sw" style="background:rgb(${COL[BI[k]].join(',')})"></span>${t}`).join('<br>')}
<h3>Zeichen</h3>
<svg width="22" height="16"><rect x="2" y="5" width="7" height="8" fill="#f4ead0" stroke="#000"/><path d="M0.5,5 L5.5,-0.5 10.5,5Z" fill="#c4472e" stroke="#000"/><rect x="11" y="7" width="7" height="6" fill="#f4ead0" stroke="#000"/></svg> Dorf / Stadt (Volk)<br>
<svg width="22" height="16"><path d="M2,15 L2,8 A8,8 0 0 1 18,8 L18,15 Z" fill="#6b5a4a" stroke="#000"/></svg> Dungeon<br>
<svg width="22" height="18"><path d="M11,1 L13.6,7.2 20,7.2 14.8,11.2 16.8,18 11,14 5.2,18 7.2,11.2 2,7.2 8.4,7.2Z" fill="#ffe14a" stroke="#000"/></svg> Wahrzeichen / Geheimnis<br>
<svg width="22" height="10"><line x1="1" y1="5" x2="21" y2="5" stroke="#f3dfb4" stroke-width="3" stroke-dasharray="6 3"/></svg> Straße<br>
<svg width="22" height="10"><line x1="1" y1="5" x2="21" y2="5" stroke="#fff" stroke-opacity=".5" stroke-dasharray="4 4"/></svg> Teilkarte (200 × 200 Felder)<br>
<h3>Größe</h3>${d.W} × ${d.H} Felder<br>Ein Kästchen: ca. 50 s zu Fuß,<br>ca. 25 s rennend.<br>Ganz durchqueren (rennend):<br>ca. ${Math.round(d.W / 7.5 / 60 * 10) / 10} Min. (Ost–West)
</div></div></div></body></html>`;
  fs.writeFileSync(outHtml, html);
}

if (process.argv[1] && process.argv[1].endsWith('drafts.mjs')) {
  const out = process.argv[2];
  fs.mkdirSync(out, { recursive: true });
  for (const d of DRAFTS) {
    const res = buildBiomes(d);
    d.used = new Set(res.map);
    const scale = d.W > 1400 ? d.W / 1400 : 1;
    const bmp = renderBiomes(d, res, scale);
    const img = `entwurf-${d.id}-gelaende.png`;
    fs.writeFileSync(path.join(out, img), png.encodePng(bmp));
    writeDraftHtml(d, res.roads, img, path.join(out, `entwurf-${d.id}.html`), scale);
    console.log('Entwurf', d.id, 'fertig', d.W + 'x' + d.H);
  }
}
