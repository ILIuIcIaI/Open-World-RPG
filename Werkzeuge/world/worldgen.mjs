// Weltgenerator: baut aus Entwurf 1 die ganze Welt (1000 x 1000 Felder + Rand) als Gelaende.
// Exportiert buildWorld(); Orte, Events usw. kommen aus eigenen Modulen (towns.mjs, events.mjs).
import { World, A, B, C, A5, fbm, rng, valueNoise } from './lib.mjs';
import { DRAFTS, BI, buildBiomes } from './drafts.mjs';
import { fuelleTaeler, kuerzeBachWaende, markiereWasserfaelle, klammBruecken, brueckenStuetzen, klippenDeko, STAIRS_BY_WALL } from './tiefe_welt.mjs';   // --- Tiefe (Punkt 3) ---

export const K = 200, R = 12, COLS = 5, ROWS = 5;
export const WW = COLS * K, WH = ROWS * K;          // Weltgroesse ohne Rand
export const MW = WW + 2 * R, MH = WH + 2 * R;      // Gesamtkarte mit Rand

// Ebenen-/Kachel-Tabellen (Tileset Outside)
const TOP = { grass: 112, dirt: 113, sand: 114, snow: 115, cursed: 119 };
const WALL_OF = { 112: 120, 113: 121, 114: 122, 115: 123, 119: 127 };
const STAIRS = { 112: [24, 25, 26], 113: [28, 29, 30], 114: [40, 41, 42], 115: [44, 45, 46], 119: [28, 29, 30] };

export function buildWorld({ seed = 1 } = {}) {
  const d = DRAFTS[0];
  const { map: bio0 } = buildBiomes(d);
  const w = new World(MW, MH);
  const N = MW * MH;
  const rand = rng(9000 + seed);
  const nA = fbm(501, 4), nB = fbm(502, 3), nC = valueNoise(503), nD = fbm(504, 4), nE = fbm(505, 3);

  // ---------- Biome auf Gesamtkarte ----------
  const BIO = new Uint8Array(N);
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const wx = x - R, wy = y - R;
    BIO[y * MW + x] = (wx < 0 || wy < 0 || wx >= WW || wy >= WH) ? BI.SEA : bio0[wy * WW + wx];
  }
  const bio = (x, y) => (x < 0 || y < 0 || x >= MW || y >= MH) ? BI.SEA : BIO[y * MW + x];
  const isWater = b => b === BI.SEA || b === BI.SHALLOW || b === BI.LAKE || b === BI.RIVER;
  const isCold = b => b === BI.SNOW || b === BI.TAIGA;

  // ---------- Orte (Weltkoordinaten -> Gesamtkarte) ----------
  const towns = d.towns.map(t => ({ ...t, mx: t.x + R, my: t.y + R, r: t.r || 32 }));
  const dungeons = d.dungeons.map(([x, y, name]) => ({ name, mx: x + R, my: y + R }));
  const TOWN = new Uint8Array(N);   // 1 = Dorfflaeche (frei halten)
  // Orte und Dungeons aufs Land ruecken (Entwurf liegt manchmal im Fluss/Meer)
  const landScore = (x, y, r) => { let c = 0; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (!isWater(bio(x + dx, y + dy))) c++; return c / ((2 * r + 1) ** 2); };
  for (const p of [...towns, ...dungeons]) {
    const r = p.r ? 8 : 3;
    if (landScore(p.mx, p.my, r) >= 0.97) continue;
    let best = null;
    for (let rad = 1; rad < 60 && !best; rad++) for (let a = 0; a < 64 && !best; a++) {
      const x = Math.round(p.mx + Math.cos(a / 64 * Math.PI * 2) * rad), y = Math.round(p.my + Math.sin(a / 64 * Math.PI * 2) * rad);
      if (landScore(x, y, r) >= 0.97) best = [x, y];
    }
    if (best) { p.mx = best[0]; p.my = best[1]; }
  }

  // ---------- Baeche mit Furten (gewundene Linien durch Wiese, Wald, Steppe, Sumpf) ----------
  const nK = fbm(611, 3), nK2 = valueNoise(612), nHed = fbm(613, 3), nH = fbm(614, 4), nH2 = fbm(615, 2);
  const nearTown = (x, y, pad) => towns.some(t => Math.hypot(t.mx - x, t.my - y) < t.r + pad);
  for (let y = R + 4; y < MH - R - 4; y++) for (let x = R + 4; x < MW - R - 4; x++) {
    const i = y * MW + x, b = BIO[i];
    if (![BI.MEADOW, BI.FOREST, BI.STEPPE, BI.SWAMP].includes(b)) continue;
    if (Math.abs(nK(x / 55, y / 55) - 0.5) >= 0.0065) continue;
    if (nK2(x / 8, y / 8) > 0.8) continue;                 // Furt
    if (nearTown(x, y, 6) || dungeons.some(d => Math.hypot(d.mx - x, d.my - y) < 9)) continue;
    BIO[i] = BI.RIVER;
  }

  // ---------- Hoehenstufen ----------
  const L = new Uint8Array(N);
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const i = y * MW + x, b = BIO[i];
    if (isWater(b)) continue;
    if (isCold(b) || b === BI.CURSED) L[i] = 1;
    if ((b === BI.MEADOW || b === BI.STEPPE) && nH(x / 24, y / 24) > 0.7 && nH2(x / 120, y / 120) > 0.42 && !nearTown(x, y, 12)) L[i] = 1;
    if (b === BI.MOUNTAIN) {
      const e = nA(x / 34, y / 34) + nB(x / 11, y / 11) * 0.35;
      L[i] = e > 0.78 ? 3 : e > 0.62 ? 2 : 1;
      if (L[i] < 2 && isColdNear(x, y)) L[i] = 2;
    }
  }
  function isColdNear(x, y) { for (const [dx, dy] of [[0, -30], [30, 0], [-30, 0]]) if (isCold(bio(x + dx, y + dy))) return true; return false; }
  // glaetten: je Stufe Maske oeffnen/schliessen, damit keine duennen Streifen entstehen
  const smooth = (k) => {
    for (let pass = 0; pass < 3; pass++) {
      const M = new Uint8Array(N);
      for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) {
        let c = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (L[(y + dy) * MW + x + dx] >= k) c++;
        M[y * MW + x] = c >= 5 ? 1 : 0;
      }
      for (let i = 0; i < N; i++) { if (M[i] && L[i] < k && !isWater(BIO[i])) L[i] = k; else if (!M[i] && L[i] >= k) L[i] = k - 1; }
    }
  };
  for (let k = 1; k <= 3; k++) smooth(k);
  // duenne senkrechte Stuecke entfernen (Plateau muss mind. 3 Felder tief sein, sonst haengt die Wand in der Luft)
  for (let k = 3; k >= 1; k--) for (let y = 0; y < MH - 3; y++) for (let x = 0; x < MW; x++) {
    const i = y * MW + x;
    if (L[i] >= k && L[i - MW] < k && (L[i + MW] < k || L[i + 2 * MW] < k)) L[i] = k - 1;
  }
  // Orte einebnen
  for (const t of towns) {
    const lv = L[t.my * MW + t.mx];
    t.level = lv;
    for (let y = -t.r - 6; y <= t.r + 6; y++) for (let x = -t.r - 6; x <= t.r + 6; x++) {
      const xx = t.mx + x, yy = t.my + y, dd = Math.hypot(x, y * 1.15) + (nE(xx / 9, yy / 9) - 0.5) * 8;
      if (!w.in(xx, yy) || dd > t.r) continue;
      const i = yy * MW + xx;
      if (isWater(BIO[i])) continue;
      L[i] = lv; TOWN[i] = 1;
      if (BIO[i] === BI.FOREST || BIO[i] === BI.MOUNTAIN) BIO[i] = lv ? (isCold(bio(t.mx, t.my)) ? BI.SNOW : BI.MOUNTAIN) : BI.MEADOW;
    }
  }
  // --- Tiefe (Punkt 3) --- Taeler auffuellen (A3): sonst enden Waende nach 1/3/5 Reihen auf der naechsten Hochflaeche
  // TALQ (Nachbesserung 1): Quelle der aufgefuellten Talfelder, fuer die Farbe der Oberseite beim Bodenmalen (talKind)
  const TALQ = new Int32Array(N);
  const tiefeLog = { taeler: fuelleTaeler({ L, BIO, TOWN, MW, MH, isWater, quelle: TALQ }) };

  // ---------- Kachel der Oberseite je Feld ----------
  const topKind = (x, y) => topKindVon(BIO[y * MW + x], L[y * MW + x], x, y);
  // aufgefuelltes Talfeld: Art der Hochflaeche, aus der es aufgefuellt wurde, mit der eigenen Hoehe (nur fuers Malen der Oberseite;
  // BIO und alles, was davon abhaengt, bleiben unveraendert, damit Bewuchs, Ereignisse und Zufallsfolge gleich bleiben)
  const talKind = (x, y) => { let j = y * MW + x, n = 0; while (TALQ[j] && n++ < 12) j = TALQ[j] - 1; return topKindVon(BIO[j], L[y * MW + x], x, y); };
  function topKindVon(b, lv, x, y) {
    if (b === BI.CURSED) return TOP.cursed;
    if (isCold(b)) return TOP.snow;
    if (b === BI.MOUNTAIN) {
      if (lv >= 3) return TOP.snow;
      const desert = [BI.DESERT, BI.STEPPE].includes(bio(x, y + 25)) || [BI.DESERT].includes(bio(x + 25, y));
      if (lv === 2) return desert ? TOP.sand : TOP.dirt;
      return desert ? TOP.sand : TOP.grass;
    }
    return TOP.grass;
  };

  // ---------- Waende (Klippen) nach Sueden ----------
  const WALLK = new Uint8Array(N); // Art der Wand (0 = keine)
  for (let x = 0; x < MW; x++) for (let y = 0; y < MH - 1; y++) {
    const i = y * MW + x, a = L[i];
    if (!a || WALLK[i]) continue;
    const below = L[i + MW];
    if (below >= a) continue;
    const kind = WALL_OF[topKind(x, y)];
    const rows = 2 * (a - below);
    for (let k = 1; k <= rows && y + k < MH; k++) {
      const j = i + k * MW;
      if (L[j] >= a) break;
      WALLK[j] = kind;
    }
  }
  tiefeLog.bachwaende = kuerzeBachWaende({ WALLK, BIO, MW, MH });   // --- Tiefe (Punkt 3) --- keine 1-Reihen-Waende ueber Baechen (A3)
  // ---------- Huegel: Treppe an der Suedseite ----------
  const HILLSTAIR = [];
  {
    const seen = new Uint8Array(N);
    for (let s0 = 0; s0 < N; s0++) {
      if (seen[s0] || L[s0] !== 1 || !(BIO[s0] === BI.MEADOW || BIO[s0] === BI.STEPPE)) continue;
      const comp = [s0]; seen[s0] = 1;
      for (let h = 0; h < comp.length; h++) { const i = comp[h], x = i % MW, y = (i / MW) | 0;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = (y + dy) * MW + x + dx; if (!seen[j] && L[j] === 1 && (BIO[j] === BI.MEADOW || BIO[j] === BI.STEPPE)) { seen[j] = 1; comp.push(j); } } }
      if (comp.length < 16) continue;
      // Wandspalten unterhalb des Huegels: 2 Wandfelder, darunter begehbares Tiefland, links/rechts ebenfalls Wand
      const opts = comp.filter(i => WALLK[i + MW] && WALLK[i + 2 * MW] && !WALLK[i + 3 * MW] && L[i + 3 * MW] === 0 && !isWater(BIO[i + 3 * MW]) && WALLK[i + MW - 1] && WALLK[i + MW + 1] && !isWater(BIO[i + MW]) && !isWater(BIO[i + 2 * MW]));   // Tiefe: nie im Wasser
      if (!opts.length) continue;
      const c = opts[Math.floor(opts.length / 2)];
      HILLSTAIR.push(c + MW, c + 2 * MW);
    }
  }

  // ---------- Strassen (Wegsuche ueber Stufen und Fluesse) ----------
  const ROAD = new Uint8Array(N);     // 1 Strasse, 2 Bruecke, 3 Treppe
  const roadDir = new Int8Array(N);  // fuer Bruecken: 1 = N-S, 2 = O-W
  function cellCost(x, y, dx, dy) {
    const i = y * MW + x, b = BIO[i];
    if (b === BI.SEA || b === BI.SHALLOW) return 0;
    if (b === BI.LAKE) return 0;
    if (b === BI.RIVER) return 14;
    const pi = (y - dy) * MW + x - dx;
    if (WALLK[i]) return dx === 0 && dy !== 0 ? 6 : 0;          // Treppe nur senkrecht durch die Wand
    if (WALLK[pi] && dx !== 0) return 0;
    if (L[i] !== L[pi] && !WALLK[pi]) return 0;                 // Plateaurand seitlich: gesperrt
    let c = { [BI.FOREST]: 3, [BI.SWAMP]: 4, [BI.DESERT]: 2, [BI.MOUNTAIN]: 3, [BI.SNOW]: 2, [BI.TAIGA]: 3, [BI.CURSED]: 3 }[b] || 1;
    if (TOWN[i]) c = 0.6;
    return c + nD(x / 28, y / 28) * 2.2 + nC(x / 5, y / 5) * 0.3;
  }
  function astar(a, b) {
    const g = new Float32Array(N).fill(Infinity), from = new Int32Array(N).fill(-1), dirOf = new Int8Array(N);
    const heap = []; const push = (f, i) => { heap.push([f, i]); let c = heap.length - 1; while (c > 0) { const p = (c - 1) >> 1; if (heap[p][0] <= heap[c][0]) break; [heap[p], heap[c]] = [heap[c], heap[p]]; c = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let c = 0; for (;;) { const l = 2 * c + 1, r = l + 1; let m = c; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === c) break; [heap[m], heap[c]] = [heap[c], heap[m]]; c = m; } } return top; };
    const s = a.my * MW + a.mx, goal = b.my * MW + b.mx; g[s] = 0; push(0, s);
    const D = [[0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1]];
    const plain = j => !WALLK[j] && !isWater(BIO[j]);
    while (heap.length) {
      const [, i] = pop(); if (i === goal) break;
      const x = i % MW, y = (i / MW) | 0;
      for (let k = 0; k < 8; k++) {
        const [dx, dy] = D[k], nx = x + dx, ny = y + dy;
        if (nx < R + 4 || ny < R + 4 || nx >= MW - R - 4 || ny >= MH - R - 4) continue;
        const j = ny * MW + nx;
        let c;
        if (k >= 4) { // schraeg: nur im flachen Gelaende ohne Ecken abzuschneiden
          const a = y * MW + nx, b2 = ny * MW + x;
          if (!plain(i) || !plain(j) || !plain(a) || !plain(b2) || L[j] !== L[i] || L[a] !== L[i] || L[b2] !== L[i]) continue;
          c = cellCost(nx, ny, 0, 0) * 1.41;
        } else c = cellCost(nx, ny, dx, dy);
        if (!c) continue;
        if (BIO[j] === BI.RIVER && dirOf[i] && dirOf[i] !== k + 1 && BIO[i] === BI.RIVER) continue; // Bruecken gerade
        if (BIO[i] === BI.RIVER && dirOf[i] !== k + 1) continue;
        if (dirOf[i] && dirOf[i] !== k + 1) c += 0.15;
        const ng = g[i] + c;
        if (ng < g[j]) { g[j] = ng; from[j] = i; dirOf[j] = k + 1; const hx = Math.abs(nx - b.mx), hy = Math.abs(ny - b.my); push(ng + (Math.max(hx, hy) + 0.41 * Math.min(hx, hy)) * 0.95, j); }
      }
    }
    const path = []; for (let i = goal; i >= 0 && i !== s; i = from[i]) path.push(i); path.push(s);
    return from[goal] >= 0 ? path.reverse() : [];
  }
  // Netz: jeder Ort mit den 2 naechsten verbunden -> Rundwege
  const links = new Set(), roadLinks = [];
  towns.forEach((t, i) => {
    towns.map((o, j) => [j, Math.hypot(o.mx - t.mx, o.my - t.my)]).filter(([j]) => j !== i).sort((p, q) => p[1] - q[1]).slice(0, 2)
      .forEach(([j]) => { const k = [i, j].sort((p, q) => p - q).join('-'); if (!links.has(k)) { links.add(k); roadLinks.push([i, j]); } });
  });
  // Abzweige zu den Dungeons (vom naechsten Ort)
  const spurs = dungeons.map(dg => { let best = 0, bd = Infinity; towns.forEach((t, i) => { const dd = Math.hypot(t.mx - dg.mx, t.my - dg.my); if (dd < bd) { bd = dd; best = i; } }); return [best, dg]; });
  const paths = [];
  for (const [i, j] of roadLinks) { const cells = astar(towns[i], towns[j]); if (!cells.length) console.log('  Keine Strasse:', towns[i].name, '->', towns[j].name); paths.push({ cells, width: 3 }); }
  for (const [i, dg] of spurs) { const cells = astar(towns[i], dg); if (!cells.length) console.log('  Kein Weg:', towns[i].name, '->', dg.name); paths.push({ cells, width: 2, spur: true }); }
  for (const p of paths) {
    const rad = p.width === 3 ? 1.9 : 1.2;
    for (let n = 0; n < p.cells.length; n++) {
      const c = p.cells[n], x = c % MW, y = (c / MW) | 0;
      const prev = p.cells[n - 1] ?? p.cells[n + 1] ?? c;
      const vertical = Math.abs(prev - c) === MW;
      const half = p.width === 3 ? 1 : 0;
      if (WALLK[c]) { // Treppe: waagrecht so breit wie die Strasse
        for (let k = -half; k <= half + (p.width === 2 ? 1 : 0); k++) { const j = c + k; if (WALLK[j]) ROAD[j] = 3; }
        continue;
      }
      if (BIO[c] === BI.RIVER) { // Bruecke quer zur Fahrtrichtung
        for (let k = -half; k <= half + (p.width === 2 ? 1 : 0); k++) { const j = vertical ? c + k : c + k * MW; if (BIO[j] === BI.RIVER) { ROAD[j] = 2; roadDir[j] = vertical ? 1 : 2; } else if (!isWater(BIO[j]) && !WALLK[j]) ROAD[j] = ROAD[j] || 1; }
        continue;
      }
      const ri = Math.ceil(rad);
      for (let dy = -ri; dy <= ri; dy++) for (let dx = -ri; dx <= ri; dx++) {
        if (dx * dx + dy * dy > rad * rad + 0.3) continue;
        const j = (y + dy) * MW + x + dx;
        if (isWater(BIO[j]) || WALLK[j] || L[j] !== L[c]) continue;
        if (!ROAD[j]) ROAD[j] = 1;
      }
    }
  }

  // --- Tiefe (Punkt 3) --- Wasserfaelle (A4, Strassentreppen bleiben Treppen) und Klammbruecken (B2), BRLV = Laufhoehe der Klammdecks
  const BRLV = new Uint8Array(N);
  const { WF, ...wfLog } = markiereWasserfaelle({ WALLK, BIO, ROAD, MW, MH }); tiefeLog.wasserfaelle = wfLog;
  tiefeLog.klamm = klammBruecken({ paths, L, WALLK, WF, BIO, ROAD, roadDir, TOWN, towns, topKind, WALL_OF, BRLV, MW, MH, K, R, isWater });

  for (const i of HILLSTAIR) ROAD[i] = 3;

  // ---------- Wasserarten: Seen und Fluesse je nach Ufer ----------
  const WKIND = new Uint8Array(N).fill(255);
  {
    const seen = new Uint8Array(N);
    for (let s = 0; s < N; s++) {
      if (seen[s] || !(BIO[s] === BI.LAKE || BIO[s] === BI.RIVER)) continue;
      const comp = [s]; seen[s] = 1; let grass = 0, sand = 0, snow = 0;
      for (let h = 0; h < comp.length; h++) {
        const i = comp[h], x = i % MW, y = (i / MW) | 0;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const j = (y + dy) * MW + x + dx, b = BIO[j];
          if (b === BI.LAKE || b === BI.RIVER) { if (!seen[j]) { seen[j] = 1; comp.push(j); } }
          else if (b === BI.DESERT || b === BI.BEACH) sand++; else if (isCold(b)) snow++; else if (b !== BI.SEA && b !== BI.SHALLOW) grass++;
        }
      }
      const k = snow > grass && snow > sand ? 4 : sand > grass ? 10 : 0;   // Tiefe (A3): Schnee A1 4, Sand A1 10
      for (const i of comp) WKIND[i] = k;
    }
  }
  // Abstand zum Land fuer tiefes Wasser
  const landDist = new Int16Array(N).fill(999);
  { const q = []; for (let i = 0; i < N; i++) if (!(BIO[i] === BI.SEA || BIO[i] === BI.SHALLOW)) { landDist[i] = 0; q.push(i); }
    for (let h = 0; h < q.length; h++) { const i = q[h], x = i % MW, y = (i / MW) | 0; if (landDist[i] > 12) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= MW || ny >= MH) continue;
        const j = ny * MW + nx; if (landDist[j] > landDist[i] + 1) { landDist[j] = landDist[i] + 1; q.push(j); } } } }
  // Abstand zu Gras-Boden (fuer weiche Uebergaenge Sand -> Gras)
  const grassBase = i => [BI.MEADOW, BI.FOREST, BI.STEPPE, BI.SWAMP].includes(BIO[i]) && L[i] === 0 && !WALLK[i];
  const gDist = new Int16Array(N).fill(99);
  { const q = []; for (let i = 0; i < N; i++) if (grassBase(i)) { gDist[i] = 0; q.push(i); }
    for (let h = 0; h < q.length; h++) { const i = q[h], x = i % MW, y = (i / MW) | 0; if (gDist[i] > 5) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= MW || ny >= MH) continue;
        const j = ny * MW + nx; if (gDist[j] > gDist[i] + 1) { gDist[j] = gDist[i] + 1; q.push(j); } } } }

  // Aufgefuelltes Talfeld (Nachbesserung 1): Art der Oberseite nach der Mehrheit der gleich hohen, nicht aufgefuellten Oberseiten
  // in der Naehe (Fenster 7x7, notfalls 11x11 und 17x17), damit kein fremdfarbiger Fleck in der Hochflaeche bleibt (die Quelle
  // allein liegt oft auf einer anders gefaerbten Hochflaeche darueber oder darunter). Kein kleineres Fenster: sonst wachsen die
  // einzelnen Gras- und Schneefelder der Biomgrenzen, die es schon vorher gab, in das aufgefuellte Tal hinein. Bei Gleichstand
  // gewinnt die Art der Quelle (talKind), ohne solche Nachbarn ebenso. Nur die Kachel aendert sich; BIO, Bewuchs, Ereignisse und
  // die Zufallsfolge bleiben gleich.
  const talMehrheit = (x, y) => {
    const lv = L[y * MW + x], quelle = talKind(x, y);
    for (const r of [3, 5, 8]) {
      const zahl = new Map();
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= MW || yy >= MH) continue;
        const j = yy * MW + xx; if (L[j] !== lv || TALQ[j] || WALLK[j] || isWater(BIO[j])) continue;
        const k = topKind(xx, yy); zahl.set(k, (zahl.get(k) || 0) + 1);
      }
      let best = -1, bn = 0; for (const [k, n] of zahl) if (n > bn || (n === bn && k === quelle)) { best = k; bn = n; }
      if (bn) return best;
    }
    return quelle;
  };
  // ---------- Boden malen ----------
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const i = y * MW + x, b = BIO[i];
    let g0 = 0, g1 = 0;
    if (WALLK[i]) g0 = A(WF[i] || WALLK[i]);   // Tiefe (A4): Wasserfall statt Wand
    else if (b === BI.SEA || b === BI.SHALLOW) { g0 = A(8); if (landDist[i] > 5 + nC(x / 7, y / 7) * 3) g1 = A(1); }
    else if (b === BI.LAKE || b === BI.RIVER) { g0 = A(WKIND[i]); if (b === BI.LAKE && nearCount(x, y, 4, j => BIO[j] === BI.LAKE) === 81) g1 = A(1); }
    else if (L[i] > 0) g0 = A(TALQ[i] ? talMehrheit(x, y) : topKind(x, y));
    else if (b === BI.DESERT || b === BI.BEACH) g0 = A(32);
    else g0 = A(16);
    // Ueberlagerungen
    if (!WALLK[i] && !isWater(b)) {
      const n = nD(x / 8, y / 8);
      if ((b === BI.DESERT || b === BI.BEACH) && L[i] === 0 && gDist[i] <= 3 && n + (3 - gDist[i]) * 0.18 > 0.62) g1 = A(39);
      if (b === BI.STEPPE && n > 0.38) g1 = A(36);
      if (b === BI.MEADOW && n < 0.24) g1 = A(36);
      if (b === BI.SWAMP) { if (n > 0.62) g1 = A(20); if (nE(x / 5, y / 5) > 0.76) g1 = A(47); }
      if (b === BI.CURSED && L[i] && nE(x / 6, y / 6) > 0.68) g1 = A(47);
      if (isCold(b) && L[i] && nE(x / 6, y / 6) > 0.7) g1 = A(44);
      if (b === BI.MEADOW && L[i] === 0 && nE(x / 4, y / 4) > 0.8) g1 = A(23); // Risse/Erde im Gras (selten)
      if (b === BI.MEADOW && L[i] === 0 && Math.abs(nHed(x / 30, y / 30) - 0.5) < 0.0035 && nK2(x / 6 + 50, y / 6) < 0.72 && !nearTown(x, y, 3)) g1 = A(20); // Hecke
    }
    w.L[0][i] = g0; w.L[1][i] = g1;
  }
  function nearCount(x, y, r, f) { let c = 0; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < MW && yy < MH && f(yy * MW + xx)) c++; } return c; }
  // Sumpf-Tuempel (A1 0) in Senken
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const i = y * MW + x;
    if (BIO[i] === BI.SWAMP && !ROAD[i] && !TOWN[i] && nB(x / 14, y / 14) > 0.66) { w.L[0][i] = A(0); w.L[1][i] = 0; BIO[i] = BI.LAKE; }
  }

  // ---------- Strassen malen ----------
  const roadKind = (i) => {
    const b = BIO[i];
    if (TOWN[i]) return L[i] && isCold(b) ? 42 : 18;
    if (b === BI.DESERT || b === BI.BEACH) return 34;
    if (L[i] && (isCold(b))) return 41;
    if (b === BI.SWAMP) return 43;  // Bohlenweg
    return 17;
  };
  for (let i = 0; i < N; i++) {
    const x = i % MW, y = (i / MW) | 0;
    if (ROAD[i] === 1) { w.L[1][i] = A(roadKind(i)); }
    else if (ROAD[i] === 3) {
      // Treppe in der Wand: links/mitte/rechts je nach Nachbarn; Tiefe (A3): Treppenart = Wandart
      const st = STAIRS_BY_WALL[WALLK[i]] || STAIRS_BY_WALL[120];
      const l = ROAD[i - 1] === 3, r = ROAD[i + 1] === 3;
      w.L[0][i] = A5(l && r ? st[1] : !l && r ? st[0] : l && !r ? st[2] : st[2] + 1);
      w.L[1][i] = 0;
    } else if (ROAD[i] === 2) {
      // Bruecke auf Ebene 2 ueber durchgehendem Wasser
      const ns = roadDir[i] === 1;
      if (ns) { const l = ROAD[i - 1] === 2, r = ROAD[i + 1] === 2; w.L[2][i] = A5(!l ? 2 : !r ? 4 : 3); }
      else { const u = ROAD[i - MW] === 2, dn = ROAD[i + MW] === 2; w.L[2][i] = A5(!u ? 5 : !dn ? 13 : 6); }
    }
  }
  // --- Tiefe (Punkt 3) --- Brueckenstuetzen und Schneebruecken (A5)
  tiefeLog.stuetzen = brueckenStuetzen({ w, ROAD, roadDir, BIO, L, MW, MH, isWater });

  // ---------- Pflanzen und Deko ----------
  const OCC = new Uint8Array(N);
  const blockedCell = i => isWater(BIO[i]) || WALLK[i] || ROAD[i] || TOWN[i] || OCC[i];
  const canStand = (x, y) => w.in(x, y) && !blockedCell(y * MW + x);
  const crownOk = (x, y) => w.in(x, y) && !TOWN[y * MW + x] && !WALLK[y * MW + x] && !ROAD[y * MW + x];
  const putUpper = (x, y, id) => { const i = y * MW + x; if (!w.L[2][i]) w.L[2][i] = id; else if (!w.L[3][i]) w.L[3][i] = id; };
  const tree2 = (x, y, top) => { // Krone (Stern) oben, Stamm unten (2 breit)
    if (!(canStand(x, y + 1) && canStand(x + 1, y + 1))) return false;
    if (TOWN[y * MW + x] || TOWN[y * MW + x + 1] || WALLK[y * MW + x] || WALLK[y * MW + x + 1]) return false;
    for (const dx of [0, 1]) { putUpper(x + dx, y, B(top + dx)); w.L[2][(y + 1) * MW + x + dx] = B(top + 8 + dx); OCC[(y + 1) * MW + x + dx] = 1; OCC[y * MW + x + dx] |= 2; }
    return true;
  };
  const tree1 = (x, y, top, bottom = top + 8) => {
    if (!canStand(x, y + 1) || TOWN[y * MW + x] || WALLK[y * MW + x]) return false;
    putUpper(x, y, B(top)); w.L[2][(y + 1) * MW + x] = B(bottom); OCC[(y + 1) * MW + x] = 1; OCC[y * MW + x] |= 2; return true;
  };
  const deco = (x, y, id, block = true) => { if (!canStand(x, y) || OCC[y * MW + x]) return false; w.L[2][y * MW + x] = B(id); OCC[y * MW + x] = block ? 1 : 3; return true; };
  const pick = arr => arr[Math.floor(rand() * arr.length)];
  const stats = { trees: 0, deco: 0, canopy: 0 };
  // Dichter Kern: geschlossenes Blaetterdach im 2x2-Raster, nur wo rundherum Wald ist
  const forestish = i => !isWater(BIO[i]) && !WALLK[i] && !ROAD[i] && !TOWN[i];
  const fdist = new Int16Array(N).fill(0);
  { const q = []; for (let i = 0; i < N; i++) { const b = BIO[i]; const f = forestish(i) && ((b === BI.FOREST && L[i] === 0) || (b === BI.TAIGA && L[i] === 1)); if (!f) { fdist[i] = 0; q.push(i); } else fdist[i] = 999; }
    for (let h = 0; h < q.length; h++) { const i = q[h], x = i % MW, y = (i / MW) | 0; if (fdist[i] > 12) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= MW || ny >= MH) continue;
        const j = ny * MW + nx; if (fdist[j] > fdist[i] + 1) { fdist[j] = fdist[i] + 1; q.push(j); } } } }
  const CANOPY = new Uint8Array(N);
  for (let y = 0; y < MH - 1; y += 2) for (let x = 0; x < MW - 1; x += 2) {
    const cells = [y * MW + x, y * MW + x + 1, (y + 1) * MW + x, (y + 1) * MW + x + 1];
    const edge = 3 + Math.floor(nC(x / 6, y / 6) * 4);           // unregelmaessiger Rand
    const clearing = nB(x / 26, y / 26) > 0.66;                  // Lichtungen bleiben frei
    if (clearing || !cells.every(i => fdist[i] >= edge)) continue;
    const taiga = BIO[cells[0]] === BI.TAIGA, base = taiga ? 130 : 114;
    [base, base + 1, base + 8, base + 9].forEach((t, k) => { w.L[2][cells[k]] = B(t); OCC[cells[k]] = 1; CANOPY[cells[k]] = 1; });
    stats.canopy++;
  }
  // --- Tiefe (Punkt 3) --- Klippenbewuchs und Risse (A7)
  tiefeLog.bewuchs = klippenDeko({ w, WALLK, WF, ROAD, TOWN, BIO, MW, MH });
  for (let y = R; y < MH - R - 2; y++) for (let x = R; x < MW - R - 2; x++) {
    const i = y * MW + x; if (((OCC[i] & 1) && !CANOPY[i]) || ROAD[i] || TOWN[i] || WALLK[i]) continue;
    const b = BIO[i], dens = nD(x / 9, y / 9), r = rand(), lv = L[i];
    const nearRoad = ROAD[i + 1] || ROAD[i - 1] || ROAD[i + MW] || ROAD[i - MW];
    if (nearRoad) { if (r < 0.03) deco(x, y, pick([88, 89, 96, 97, 107]), false); continue; }
    let ok = false;
    if (b === BI.FOREST && lv === 0) {
      const clear = nB(x / 26, y / 26) > 0.64; // Lichtungen
      if (!clear && r < 0.42 + dens * 0.25) ok = r < 0.24 ? tree2(x, y, 112) : tree1(x, y, 93);
      else if (r < 0.05) ok = deco(x, y, pick([88, 89, 91, 91, 87, 92, 170, 171, 100, 98]), r < 0.02);
    } else if ((b === BI.MEADOW || b === BI.STEPPE) && lv === 1) {
      if (r < 0.03) ok = tree1(x, y, 93); else if (r < 0.045) ok = tree2(x, y, 112);
      else if (r < 0.09) ok = deco(x, y, pick([96, 97, 98, 99, 88, 89, 95, 103, 107]), false);
    } else if (b === BI.MEADOW && lv === 0) {
      const grove = nA(x / 16, y / 16) > 0.55;
      if (grove && r < 0.22) ok = r < 0.14 ? tree2(x, y, 112) : tree1(x, y, 93);
      else if (r < 0.009) ok = tree2(x, y, 112); else if (r < 0.013) ok = tree1(x, y, 93);
      else if (nE(x / 7, y / 7) > 0.72 && r < 0.25) ok = deco(x, y, pick([96, 97, 98, 99, 186]), false); // Blumenwiese
      else if (r < 0.035) ok = deco(x, y, pick([88, 89, 90, 91, 95, 103, 107, 87, 92]), false);
    } else if (b === BI.STEPPE) {
      if (r < 0.004) ok = tree1(x, y, 93);
      else if (r < 0.04) ok = deco(x, y, pick([88, 89, 90, 187, 188, 107, 103, 95]), false);
    } else if (b === BI.DESERT) {
      if (r < 0.004) ok = deco(x, y, 174);
      else if (r < 0.007) ok = tree1(x, y, 168, 176);
      else if (r < 0.018) ok = deco(x, y, pick([103, 107, 175, 187, 188]), false);
      else if (r < 0.0195) ok = deco(x, y, 256 + 24); // Knochen (Blatt C)
    } else if (b === BI.BEACH) {
      if (r < 0.006) ok = tree1(x, y, 172, 180);
      else if (r < 0.014) ok = deco(x, y, pick([107, 103, 100, 175]), false);
    } else if (isCold(b) && lv) {
      if (b === BI.TAIGA && r < 0.17 + dens * 0.15) ok = r < 0.12 ? tree2(x, y, 128) : tree1(x, y, pick([157, 158]));
      else if (b === BI.SNOW && r < 0.012) ok = tree1(x, y, pick([157, 158]));
      else if (r < 0.03) ok = deco(x, y, pick([152, 153, 159, 167, 163, 164, 156]), false);
    } else if (b === BI.SWAMP) {
      if (r < 0.035) ok = tree1(x, y, pick([168, 169]), undefined);
      else if (r < 0.09) ok = deco(x, y, pick([170, 171, 188, 91, 91, 89, 187]), false);
    } else if (b === BI.CURSED) {
      if (r < 0.03) ok = tree1(x, y, pick([168, 169]));
      else if (r < 0.05) ok = deco(x, y, pick([256 + 24, 256 + 25, 256 + 26, 107, 103]), false);
    } else if (b === BI.MOUNTAIN && lv) {
      const tk = topKind(x, y);
      if (tk === TOP.grass && r < 0.03) ok = tree1(x, y, 93);
      else if (tk === TOP.snow && r < 0.01) ok = tree1(x, y, 157);
      else if (r < 0.03) ok = deco(x, y, pick(tk === TOP.snow ? [159, 167, 156] : [95, 103, 107, 256 + 19, 256 + 20]), false);
    }
    if (ok) stats.trees++;
  }
  // Lilien auf Seen, Steine im Fluss
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const i = y * MW + x;
    if ((BIO[i] === BI.LAKE) && !w.L[1][i] && !w.L[2][i] && rand() < 0.012) w.L[2][i] = B(pick([189, 190, 191]));
  }

  // ---------- Regionen (Begegnungen): Biom + 1, Strassen/Orte 0 ----------
  for (let i = 0; i < N; i++) w.L[5][i] = (ROAD[i] || TOWN[i]) ? 0 : (BIO[i] + 1);

  // gleich hohe Plateau-Oberseiten verbinden; alle Wasserarten verbinden
  const groupKey = (z, i, kind) => {
    if (z === 0 && kind >= 80 && Math.floor((kind - 80) / 8) % 2 === 0) return 1000 + L[i];
    if (z === 0 && kind < 16 && kind !== 5 && kind !== 7 && kind !== 9 && kind !== 11 && kind !== 13 && kind !== 15) return 2000;
    return kind;
  };
  return { w, BIO, L, ROAD, TOWN, OCC, WALLK, towns, dungeons, topKind, stats, paths, groupKey, roadDir, WF, BRLV, tiefeLog };   // Tiefe: roadDir, WF, BRLV, tiefeLog
}
