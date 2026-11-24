// Innenraeume (Tileset 3 "Inside"): Wohnhaus, Gasthaus, Laden, Schmiede, Aeltester, Kapelle, Hoehlenwohnung.
// Regeln aus dem Map-Guide: Nordwand = Decke + 2 Reihen Wandflaeche; Seiten/Sued nur Decke; Moebel an der Nordwand
// mit Oberteil auf der unteren Wandreihe; zweiteilige Fenster oben+unten auf der Wandflaeche; Wanddeko nur auf Wandflaeche.
import { tiles } from './mcp.mjs';
import { rng } from './lib.mjs';

const AT = k => tiles.autotileId(k);
const Bi = i => i, Ci = i => 256 + i;

export const ISTYLE = {
  gruen: { floor: 24, face: 109, top: 99, rug: 27 },
  meer: { floor: 16, face: 120, top: 99, rug: 34 },
  wald: { floor: 24, face: 104, top: 99, rug: 27 },
  berg: { floor: 25, face: 88, top: 80, rug: 35 },
  sand: { floor: 32, face: 91, top: 82, rug: 42 },
  nord: { floor: 24, face: 104, top: 99, rug: 35 },
  moor: { floor: 24, face: 104, top: 99, rug: 27 },
  kreuz: { floor: 16, face: 90, top: 82, rug: 42 }
};

const SIZES = { home: [13, 10], inn: [19, 13], shop: [13, 10], smith: [13, 10], elder: [15, 11], chapel: [15, 13], big: [17, 12] };

export function buildInterior(type, styleName, seed = 1) {
  const st = ISTYLE[styleName] || ISTYLE.gruen;
  const r = rng(seed * 7919 + 13);
  const [W, H] = SIZES[type] || SIZES.home;
  const data = new Array(W * H * 6).fill(0);
  const at = (x, y, z) => (z * H + y) * W + x;
  const set = (x, y, z, id) => { if (x >= 0 && y >= 0 && x < W && y < H) data[at(x, y, z)] = id; };
  const get = (x, y, z) => data[at(x, y, z)];
  const doorX = Math.floor(W / 2);
  // Grundriss
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const edge = x === 0 || x === W - 1 || y === 0 || y === H - 1;
    if (edge) set(x, y, 0, AT(st.top));
    else if (y === 1 || y === 2) set(x, y, 0, AT(st.face));
    else set(x, y, 0, AT(st.floor));
  }
  set(doorX, H - 1, 0, AT(st.floor));            // Tueroeffnung im Sueden
  const used = new Set();                         // belegte Bodenfelder
  const mark = (x, y) => used.add(x + ',' + y);
  const free = (x, y) => x > 0 && x < W - 1 && y >= 3 && y < H - 1 && !used.has(x + ',' + y) && !(x === doorX && y >= H - 3);
  const wallUsed = new Set();
  // Moebel an der Nordwand (2 hoch: oben auf Wandreihe 2, unten auf Bodenreihe 3)
  const north2 = (x, top, bottom) => { if (!free(x, 3) || wallUsed.has(x)) return false; set(x, 2, 2, top); set(x, 3, 2, bottom); mark(x, 3); wallUsed.add(x); return true; };
  const north1 = (x, id) => { if (!free(x, 3)) return false; set(x, 3, 2, id); mark(x, 3); return true; };
  const put = (x, y, id, z = 2) => { if (!free(x, y)) return false; set(x, y, z, id); mark(x, y); return true; };
  const window2 = x => { if (wallUsed.has(x)) return false; set(x, 1, 2, Bi(32)); set(x, 2, 2, Bi(40)); wallUsed.add(x); return true; };
  const wallDeco = (x, id) => { if (get(x, 1, 2)) return false; set(x, 1, 2, id); return true; };
  const rug = (x0, y0, w, h) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) set(x, y, 1, AT(st.rug)); };
  const counterRow = (x0, x1, y) => { for (let x = x0; x <= x1; x++) { set(x, y, 1, AT(23)); mark(x, y); } };
  const table = (cx, cy) => { if (!free(cx, cy) || !free(cx - 1, cy) || !free(cx + 1, cy)) return false; put(cx, cy, Bi(96)); put(cx - 1, cy, Bi(104)); put(cx + 1, cy, Bi(104)); return true; };
  const corners = (ids) => { const c = [[1, 3], [W - 2, 3], [1, H - 2], [W - 2, H - 2]]; c.forEach(([x, y], i) => put(x, y, ids[i % ids.length])); };
  const res = { type, width: W, height: H, data, entry: { x: doorX, y: H - 2 }, exit: { x: doorX, y: H - 1 }, spots: {} };
  const pick = a => a[Math.floor(r() * a.length)];

  if (type === 'home') {
    north2(1, Bi(84), Bi(92)); north2(2, Bi(pick([80, 83, 86])), Bi(0)) && set(2, 3, 2, get(2, 2, 2) + 8);
    north2(W - 2, Bi(131), Bi(139));                         // Ofen
    north1(W - 3, Bi(112)); north1(W - 4, Bi(113)); north1(W - 5, Bi(115));
    north2(5, Bi(pick([64, 65, 66])), 0) && set(5, 3, 2, get(5, 2, 2) + 8);
    window2(3); window2(W - 6); wallDeco(4, Bi(174));
    table(doorX, Math.floor(H / 2) + 1); rug(doorX - 2, Math.floor(H / 2), 5, 3);
    put(W - 2, H - 2, Bi(209)); put(1, H - 2, Ci(86)); put(W - 2, H - 3, Bi(200)); put(1, H - 3, Bi(224));
    res.spots.npc = { x: doorX + 2, y: Math.floor(H / 2) };
    res.spots.chest = { x: W - 3, y: 4 };
  } else if (type === 'inn') {
    // Theke links, Wirt dahinter; Gaststube Mitte; Betten rechts an der Nordwand
    counterRow(1, 5, 6); north2(1, Bi(53), Bi(61)); north2(2, Bi(54), Bi(62)); north2(4, Bi(53), Bi(61)); put(5, 4, Bi(209)); put(5, 3, Bi(209));
    res.spots.keeper = { x: 3, y: 5 };
    for (const x of [W - 2, W - 4, W - 6]) north2(x, Bi(84), Bi(92));
    put(W - 3, 3, Bi(106)); put(W - 5, 3, Bi(106));
    window2(7); window2(10); wallDeco(8, Bi(175)); wallDeco(W - 3, Bi(174));
    north2(9, Bi(131), Bi(139));  // Steinofen
    table(5, 9); table(10, 9); table(14, 9); table(9, 6);
    rug(8, 8, 9, 3);
    corners([Ci(86), Bi(209), Ci(86), Bi(219)]);
    res.spots.guest1 = { x: 11, y: 10 }; res.spots.guest2 = { x: 13, y: 6 };
  } else if (type === 'shop' || type === 'smith') {
    counterRow(3, W - 4, 6);
    res.spots.keeper = { x: doorX, y: 5 };
    if (type === 'shop') { [1, 2, 3, W - 4, W - 3, W - 2].forEach((x, i) => north2(x, Bi(64 + (i % 5)), Bi(72 + (i % 5)))); put(1, 5, Bi(248)); put(W - 2, 5, Bi(249)); }
    else { [1, 2, W - 3, W - 2].forEach((x, i) => north2(x, Bi([67, 68, 67, 68][i]), Bi([75, 76, 75, 76][i]))); wallDeco(4, Bi(193)); wallDeco(W - 5, Bi(194)); wallDeco(doorX, Bi(192)); put(1, 5, Bi(209)); put(W - 2, 5, Bi(219)); }
    window2(4); window2(W - 5);
    corners([Bi(224), Bi(225), Ci(86), Bi(226)]);
    put(2, H - 2, Bi(240)); put(W - 3, H - 2, Bi(241));
  } else if (type === 'elder') {
    north2(1, Bi(69), Bi(77)); north2(2, Bi(70), Bi(78)); north2(3, Bi(69), Bi(77));
    // Doppelbett rechts oben
    if (free(W - 3, 3) && free(W - 2, 3)) { set(W - 3, 2, 2, Bi(81)); set(W - 2, 2, 2, Bi(82)); set(W - 3, 3, 2, Bi(89)); set(W - 2, 3, 2, Bi(90)); mark(W - 3, 3); mark(W - 2, 3); wallUsed.add(W - 3); wallUsed.add(W - 2); }
    window2(5); window2(9); wallDeco(7, Bi(164)); wallDeco(8, Bi(165)); wallDeco(4, Bi(172));
    put(doorX, 4, Bi(100)); put(doorX, 3, Bi(177)) || put(doorX + 1, 4, Bi(104));
    res.spots.npc = { x: doorX - 1, y: 4 };
    rug(doorX - 3, 6, 7, 3); table(doorX, 7);
    corners([Ci(86), Ci(86), Bi(200), Bi(209)]);
  } else if (type === 'chapel') {
    // Mittelgang, Baenke als Tische, Altar oben
    window2(3); window2(W - 4); window2(6); window2(W - 7);
    north2(doorX - 1, Bi(117), Bi(125)); north2(doorX, Bi(118), Bi(126)); north2(doorX + 1, Bi(119), Bi(127)); // Orgel
    for (let y = 6; y < H - 3; y += 2) for (const x0 of [2, doorX + 2]) for (let x = x0; x < x0 + 4 && x < W - 1; x++) if (x !== doorX) { set(x, y, 1, AT(31)); mark(x, y); }
    for (let y = 4; y < H - 1; y++) set(doorX, y, 1, AT(43));
    put(1, 3, Ci(184)); put(W - 2, 3, Ci(184));
    res.spots.npc = { x: doorX - 2, y: 4 };
  }
  return res;
}
