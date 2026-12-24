// --- Tiefe (Punkt 3) --- Orte und Dungeons (Update v0.2, Planung/v0.2/plan-schiedsrichter-tiefe.md, Stufe A und B)
// Nur Kartenmittel: Kacheln, Autotile-Formen, Schatten (Ebene 4), Begehbarkeit aus vorhandenen Kachel-Flags, Karten-Parallaxe.
//   A1  raumFertig: Formen und Schatten in den Dungeons (Innenraeume macht der Teil "Innenraeume")
//   A2  ortKanten: Kantenschutz in den Orten (nach dem Formen, towns.mjs afterShape)
//   B1  terrasse/terrasseNach: Felsenhall-Oberstadt (Terrasse mit Wand und Treppe, Halle des Steinrats oben)
//   B3  dungeonTiefe: Vorspruenge mit Treppe, Abgruende mit Holzbruecke und Karten-Parallaxe; feldRettung fuer alte Spielstaende
// Alles deterministisch (eigener Zufall je Karte bzw. feste Suchreihenfolge).
import { tiles } from './mcp.mjs';
import { A, B, A5, rng } from './lib.mjs';
import { loadFlags } from './reach.mjs';
import * as E from './events.mjs';
import { THEMES } from './dungeons.mjs';
import { K as WK, R as WR, COLS } from './worldgen.mjs';

const AT = k => tiles.autotileId(k);
const kindOf = id => (id >= 2048 && id < 8192 ? Math.floor((id - 2048) / 48) : -1);
const istA3A4 = id => id >= 4352 && id < 8192;
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const DX = { 2: 0, 4: -1, 6: 1, 8: 0 }, DY = { 2: 1, 4: 0, 6: 0, 8: -1 }, REV = { 2: 8, 4: 6, 6: 4, 8: 2 }, BIT = { 2: 1, 4: 2, 6: 4, 8: 8 };

// B1: Terrassen in Orten (Oberstadt). Terrasse fuer lokale Reihen dy < y (unterste Reihe y-1), Wand in den Reihen y und y+1,
// 3 Felder breite Treppe mit Mitte treppeX. breite/tiefe: halbe Breite und Tiefe der Terrasse (abgerundete Ecken oben).
export const TERRASSEN = {
  Felsenhall: { y: -13, treppeX: 0, breite: 10, tiefe: 8, halle: 'Halle des Steinrats', oben: ['elder'], oberseite: 116, wand: 124, treppe: [56, 57, 58],
    wache: { name: 'Wache Hagen', bild: { name: 'People3', index: 7 }, text: ['Hier oben tagt der Steinrat.', 'Die Treppe hat mein Urgroßvater gehauen.', 'Tritt ein, die Rätin hört jeden an.'] } },
  // C1 (optional): Lindenfeld-Ältestenhügel mit Grasoberseite 112, Wand 120 und Treppe A5 24-26. Lage wird gesucht, nachdem die
  // Häuser stehen (spaet, siehe terrasseSpaet), damit alle Häuser und Innenraum-Nummern gleich bleiben. Keine Laternen
  // (das Dorf hat keine), der Weg oben bleibt Gasse; Ole beschreibt den Weg neu, die Einleitung sagt schon „nördlich vom Dorfplatz“.
  Lindenfeld: { spaet: true, breite: 9, tiefe: 8, halle: 'Haus der Ältesten', oben: ['elder'], oberseite: 112, wand: 120, treppe: [24, 25, 26],
    pflaster: false, laternen: false, kram: [77, 116, 184, 81],
    wache: { name: 'Opa Hinnerk', bild: { name: 'People1', index: 6 }, text: ['Von hier oben sieht man jedes Feld.', 'Seit das Gras im Norden grau wird,', 'schaue ich jeden Morgen nach.'] },
    hinweis: { name: 'Ole', alt: 'Folge den Gassen, es hat ein rotes Dach.', neu: 'Oben auf dem Hügel, die Treppe hinauf.' } }
};

// B3: Dungeon-Hoehen (Vorsprung = A4-Art der Oberseite; Abgrund mit Holzbruecke und Karten-Parallaxe)
export const HOEHEN_DUNGEONS = {
  'Wurzelruine': { vorsprung: 116 },
  'Alte Zwergenmine': { vorsprung: 117, abgrund: true, parallax: 'DarkSpace2' },
  'Eisgrotte': { vorsprung: 119, abgrund: true, parallax: 'DarkSpace2' },
  'Schattenturm': { vorsprung: 118, abgrund: true, parallax: 'DarkSpace1' }
};
// Dungeon-A4 116-119 (Ledge A-D) mit Wand 124-127 und passender A5-Treppe (L, M, R)
const VORSPRUNG = { 116: { wand: 124, treppe: [24, 25, 26] }, 117: { wand: 125, treppe: [28, 29, 30] }, 118: { wand: 126, treppe: [40, 41, 42] }, 119: { wand: 127, treppe: [44, 45, 46] } };
const BRUECKE_H = 35, STUETZE = { mitteA: 40, links: 41, mitteB: 42, rechts: 43 };   // Dungeon B: Holzbruecke waagerecht, Brueckenstuetzen (Holz)

// ---------------------------------------------------------------------------------------------------------------
// B3 (tileset_fix.mjs): Dungeon-A4 116-119 (Ledge A-D) bekommen wieder ihre RTP-Kantenflags. Das RTP-Muster je Form:
// gesperrt wird jede Seite (W/N/O) ohne gleiche Nachbarn, Sueden nie (dort sperrt die Wand darunter); 0xe00 = Boot, Schiff und
// Luftschiff wie im RTP (NewData/data/Tilesets.json, Dungeon, gleich Outside-A4 112). Alle anderen Oberseiten bleiben gesperrt.
export const VORSPRUNG_KANTEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 2, 2, 8, 8, 8, 8, 4, 4, 4, 4, 0, 0, 0, 0,
  6, 8, 0xa, 0xa, 0xc, 0xc, 4, 4, 2, 2, 0xe, 0xa, 6, 0xc, 0xe, 0xf];
export function dungeonVorsprungFlags(dun) {
  for (let kind = 116; kind < 120; kind++) for (let s = 0; s < 48; s++) dun[2048 + kind * 48 + s] = 0xe00 | VORSPRUNG_KANTEN[s];
}

// ---------------------------------------------------------------------------------------------------------------
// A1: Autotile-Formen der Ebenen 0-1 (gleiche Art verbindet, ausserhalb der Karte gilt als gleich) und Schatten nach der
// Editor-Regel: Feld ohne A3/A4 und nicht leer, links daneben A3/A4 -> Ebene 4 = 5 (links oben ebenfalls A3/A4) bzw. 4.
export function raumFertig(data, W, H) {
  const N = W * H;
  for (let z = 0; z < 2; z++) {
    const kinds = new Int32Array(N).fill(-1);
    for (let i = 0; i < N; i++) { const t = data[z * N + i]; if (t >= 2048) kinds[i] = tiles.autotileKind(t); }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const k = kinds[y * W + x]; if (k < 0) continue;
      const same = (dx, dy) => { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) return true; return kinds[ny * W + nx] === k; };
      data[z * N + y * W + x] = tiles.autotileId(k, tiles.computeShape(tiles.tableType(k), same));
    }
  }
  let schatten = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, g0 = data[i];
    data[4 * N + i] = 0;
    if (!g0 || istA3A4(g0) || x === 0 || !istA3A4(data[i - 1])) continue;
    data[4 * N + i] = y > 0 && istA3A4(data[i - 1 - W]) ? 5 : 4; schatten++;
  }
  return schatten;
}

// Begehbarkeit einer Karte wie im Spiel (Game_Map.checkPassage, Ebenen 3..0, Sternkacheln uebersprungen)
function passierbar(data, W, H, flags) {
  const N = W * H;
  const frei = (x, y, dir) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return false;
    const bit = BIT[dir];
    for (let z = 3; z >= 0; z--) { const t = data[z * N + y * W + x], f = flags[t] || 0; if (f & 0x10) continue; if ((f & bit) === 0) return true; if ((f & bit) === bit) return false; }
    return false;
  };
  return (x, y, dir) => frei(x, y, dir) && frei(x + DX[dir], y + DY[dir], REV[dir]);
}
function erreichbar(geht, W, H, starts, zu = null) {
  const seen = new Uint8Array(W * H), q = [];
  for (const [x, y] of starts) { seen[y * W + x] = 1; q.push(x, y); }
  for (let h = 0; h < q.length; h += 2) {
    const x = q[h], y = q[h + 1];
    for (const dir of [2, 4, 6, 8]) {
      const nx = x + DX[dir], ny = y + DY[dir], j = ny * W + nx;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H || seen[j] || (zu && zu.has(j)) || !geht(x, y, dir)) continue;
      seen[j] = 1; q.push(nx, ny);
    }
  }
  return seen;
}

// ---------------------------------------------------------------------------------------------------------------
// B3: Vorsprung und Abgrund in einer fertigen Hoehle (genCave-Ergebnis). Aendert cave.data, cave.solid (4 Vorsprung,
// 5 Treppe, 6 Grube, 7 Bruecke: keine Gegner), cave.chests (eine Truhe wandert hinauf) und die Karte (Parallaxe).
// Rueckgabe { log, rettung }: rettung = true, wenn Felder gesperrt wurden, die vorher begehbar waren (Feldrettung noetig).
export function dungeonTiefe(cave, D, map) {
  const H = HOEHEN_DUNGEONS[D.name], theme = THEMES[D.theme], log = [];
  let rettung = false;
  if (H) {
    const flags = loadFlags(4);
    if (H.vorsprung) {
      const v = vorsprung(cave, theme, H.vorsprung, flags);
      if (v) { rettung = true; log.push(`Vorsprung ${v.felder} Felder bei ${v.x},${v.y} (Treppe ${v.tx},${v.ty})${v.truhe ? ', Truhe hinauf: ' + v.truhe : ''}`); cave.vorsprung = v; }
      else log.push('WARNUNG: kein Platz für einen Vorsprung');
    }
    if (H.abgrund) {
      const a = abgrund(cave, theme, flags);
      if (a) {
        rettung = true; cave.abgrund = a;
        Object.assign(map, { parallaxName: H.parallax, parallaxLoopX: true, parallaxLoopY: true, parallaxShow: true, parallaxSx: 0, parallaxSy: 0 });
        log.push(`Abgrund ${a.felder} Felder bei ${a.x},${a.y}, Brücke ${a.bruecke} Felder, Parallaxe ${H.parallax}`);
      } else log.push('WARNUNG: kein Platz für einen Abgrund');
    }
  }
  const schatten = raumFertig(cave.data, cave.width, cave.height);
  log.push(`Formen und ${schatten} Schattenfelder`);
  return { log, rettung };
}

// Kandidaten in fester Reihenfolge pruefen; jeder Versuch wird auf einer Kopie geformt und mit den echten Flags begangen.
function pruefeAuf(cave, flags, aendern, extraZiele = []) {
  const { width: W, height: Hh } = cave, N = W * Hh;
  const data = cave.data.slice();
  const info = aendern(data);
  if (!info) return null;
  raumFertig(data, W, Hh);
  const geht = passierbar(data, W, Hh, flags);
  const start = [[cave.entry.x, cave.entry.y]];
  const seen = erreichbar(geht, W, Hh, start);
  // vorher erreichbare Bodenfelder, die Boden bleiben, muessen erreichbar bleiben; dazu alle Ziele (Truhen, Kristall, Boss)
  for (let i = 0; i < N; i++) if (cave.solid[i] === 0 && cave._vorher[i] && !info.belegt.has(i) && !seen[i]) return null;
  for (const [x, y] of [...cave.chests.map(c => [c.x, c.y]), ...(cave.heal ? [[cave.heal.x, cave.heal.y]] : []), [cave.boss.x, cave.boss.y], ...extraZiele]) {
    if (!seen[y * W + x] && !N4.some(([a, b]) => seen[(y + b) * W + x + a])) return null;
  }
  for (const i of info.begehbar || []) if (!seen[i]) return null;
  if (neueEngstelle(cave, geht, seen, info.belegt)) return null;
  if (info.ohne) { const ohne = erreichbar(geht, W, Hh, start, info.ohne); for (const i of info.oben || []) if (ohne[i]) return null; }
  info.data = data;
  return info;
}
function vorherErreichbar(cave, flags) {
  if (cave._vorher) return;
  const { width: W, height: Hh } = cave, data = cave.data.slice();
  raumFertig(data, W, Hh);
  cave._geht0 = passierbar(data, W, Hh, flags);
  cave._vorher = erreichbar(cave._geht0, W, Hh, [[cave.entry.x, cave.entry.y]]);
}
// Keine neuen Engstellen: Wird ein erreichbares Feld bis 2 Felder neben der Aenderung zum Gang von einem Feld Breite (nur zwei
// gegenueberliegende Ausgaenge) oder zur Sackgasse, das es vorher nicht war, darf es den Weg nicht allein tragen: Mit diesem Feld
// gesperrt (ein sichtbarer Gegner oder eine Truhe darauf) muss alles andere erreichbar bleiben.
const ausgaenge = (geht, W, x, y) => [2, 4, 6, 8].filter(d => geht(x, y, d));
const eng = a => a.length <= 1 || (a.length === 2 && DX[a[0]] + DX[a[1]] === 0 && DY[a[0]] + DY[a[1]] === 0);
function neueEngstelle(cave, geht, seen, belegt) {
  const { width: W, height: Hh } = cave, nah = new Set(), start = [[cave.entry.x, cave.entry.y]];
  for (const i of belegt) { const x = i % W, y = (i / W) | 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const nx = x + a, ny = y + b; if (nx >= 0 && ny >= 0 && nx < W && ny < Hh) nah.add(ny * W + nx); } }
  let n0 = 0; for (let i = 0; i < W * Hh; i++) n0 += seen[i];
  for (const i of nah) {
    if (belegt.has(i) || !seen[i] || !cave._vorher[i]) continue;
    const x = i % W, y = (i / W) | 0;
    if (!eng(ausgaenge(geht, W, x, y)) || eng(ausgaenge(cave._geht0, W, x, y))) continue;
    if (x === cave.entry.x && y === cave.entry.y) return true;
    const ohne = erreichbar(geht, W, Hh, start, new Set([i]));
    let n = 0; for (let j = 0; j < W * Hh; j++) n += ohne[j];
    if (n < n0 - 1) return true;                                                     // Feld trennt etwas ab
  }
  return false;
}
// Felder rund um Vorsprung und Grube (und der Brueckenanlauf) bekommen solid 8: kein sichtbarer Gegner (content.mjs) dort
function ohneGegner(cave, belegt, extra = []) {
  const { width: W, height: Hh, solid: S } = cave;
  for (const i of belegt) { const x = i % W, y = (i / W) | 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const nx = x + a, ny = y + b, j = ny * W + nx; if (nx >= 0 && ny >= 0 && nx < W && ny < Hh && S[j] === 0) S[j] = 8; } }
  for (const [x, y] of extra) { const j = y * W + x; if (S[j] === 0) S[j] = 8; }
}
const geschuetzt = (cave, x, y, r) => Math.hypot(x - cave.boss.x, y - cave.boss.y) < 8 || Math.hypot(x - cave.entry.x, y - cave.entry.y) < r ||
  (cave.heal && Math.abs(x - cave.heal.x) <= 1 && Math.abs(y - cave.heal.y) <= 1);

function vorsprung(cave, T, art, flags) {
  const { width: W, height: Hh, solid: S } = cave, N = W * Hh, V = VORSPRUNG[art];
  vorherErreichbar(cave, flags);
  const idx = (x, y) => y * W + x, boden = (x, y) => x >= 0 && y >= 0 && x < W && y < Hh && S[idx(x, y)] === 0;
  const kand = [];
  // Der Nordteil einer Halle wird angehoben: je Spalte vom Fels oben bis zur Unterkante yb (Ecken eine Reihe hoeher, wie eine
  // flache Ellipse), 7-9 breit, innen 2-4 tief, Ecken 1-4 tief. Darunter 2 Wandreihen, in der Mitte eine 3 Felder breite Treppe.
  for (const w of [9, 8, 7]) for (let yb = 6; yb < Hh - 8; yb++) for (let x0 = 2; x0 + w <= W - 2; x0++) {
    const x1 = x0 + w - 1, xm = x0 + Math.floor(w / 2);
    const unten = x => (x === x0 || x === x1 ? yb - 1 : yb);
    const oben = {};
    let ok = true, offen = 0, rauh = 0;
    for (let x = x0; x <= x1 && ok; x++) {
      const u = unten(x);
      let y = u; while (y > 0 && boden(x, y - 1)) y--;
      const tiefe = u - y + 1, min = x === x0 || x === x1 ? 1 : 2;
      if (!boden(x, u) || S[idx(x, y - 1)] !== 1 || tiefe < min || tiefe > 4) { ok = false; break; }   // oben Fels (kein Wasser)
      oben[x] = y;
      for (let yy = y; yy <= u + 2 + (x >= xm - 1 && x <= xm + 1 ? 1 : 0) && ok; yy++)
        if (!boden(x, yy) || geschuetzt(cave, x, yy, 10) || cave.chests.some(c => c.x === x && c.y === yy)) ok = false;
      if (x > x0) rauh += Math.abs(oben[x] - oben[x - 1]);
    }
    if (!ok) continue;
    for (let y = yb - 4; y <= yb + 8; y++) for (let x = x0 - 3; x <= x1 + 3; x++) if (boden(x, y)) offen++;
    if (offen < 60) continue;                                                            // nur in einer Halle
    kand.push({ x0, x1, yb, xm, w, unten, oben, offen, rauh, d: Math.hypot(xm - cave.entry.x, yb - cave.entry.y) });
  }
  // grosse offene Hallen zuerst, ruhige Oberkante, weiter weg vom Eingang
  kand.sort((a, b) => b.offen - a.offen || a.rauh - b.rauh || b.w - a.w || b.d - a.d || a.yb - b.yb || a.x0 - b.x0);
  for (const c of kand.slice(0, 600)) {
    const anwenden = data => {
      const belegt = new Set(), oben = [], treppe = [], wand = [];
      for (let x = c.x0; x <= c.x1; x++) {
        const u = c.unten(x);
        for (let y = c.oben[x]; y <= u + 2; y++) {
          const i = idx(x, y);
          for (let z = 0; z < 4; z++) data[z * N + i] = 0;                           // kein Belag, keine Felsen
          belegt.add(i);
          if (y <= u) { data[i] = AT(art); oben.push(i); }
          else if (x >= c.xm - 1 && x <= c.xm + 1) { data[i] = A5(V.treppe[x - c.xm + 1]); treppe.push(i); }
          else { data[i] = AT(V.wand); wand.push(i); }
        }
      }
      for (let x = c.xm - 1; x <= c.xm + 1; x++) { const i = idx(x, c.yb + 3), t = data[2 * N + i]; if (t && (flags[t] & 0x0f)) data[2 * N + i] = 0; }   // Treppenfuss frei
      return { belegt, oben, treppe, wand };
    };
    const res = pruefeAuf(cave, flags, data => { const a = anwenden(data); return { ...a, ohne: new Set(a.treppe), begehbar: [...a.oben, ...a.treppe] }; });
    if (!res) continue;
    const echt = anwenden(cave.data);
    for (const i of echt.oben) S[i] = 4;
    for (const i of echt.treppe) S[i] = 5;
    for (const i of echt.wand) S[i] = 1;
    ohneGegner(cave, echt.belegt, [c.xm - 1, c.xm, c.xm + 1].map(x => [x, c.yb + 4]));   // Ring und Treppenvorplatz
    // eine Truhe wandert auf den Vorsprung (die naechstgelegene), ganz nach hinten ueber die Treppe
    const ziel = { x: c.xm, y: c.oben[c.xm] };
    let truhe = null;
    if (cave.chests.length) {
      let bi = 0, bd = Infinity;
      cave.chests.forEach((ch, k) => { const d = Math.hypot(ch.x - ziel.x, ch.y - ziel.y); if (d < bd) { bd = d; bi = k; } });
      truhe = `${cave.chests[bi].x},${cave.chests[bi].y} -> ${ziel.x},${ziel.y}`;
      cave.chests[bi] = { ...cave.chests[bi], x: ziel.x, y: ziel.y };
    }
    return { x: c.x0, y: Math.min(...Object.values(c.oben)), w: c.w, yb: c.yb, felder: echt.oben.length, tx: c.xm, ty: c.yb + 1, truhe, oben: echt.oben, treppe: echt.treppe };
  }
  return null;
}

function abgrund(cave, T, flags) {
  const { width: W, height: Hh, solid: S } = cave, N = W * Hh;
  vorherErreichbar(cave, flags);
  const idx = (x, y) => y * W + x, boden = (x, y) => x >= 0 && y >= 0 && x < W && y < Hh && S[idx(x, y)] === 0;
  const v = cave.vorsprung;
  const kand = [];
  // Grube als flache Ellipse (halbe Breite rx, halbe Hoehe ry, Ecken abgerundet), Bruecke in der Mittelreihe
  for (const [rx, ry] of [[4, 2], [3, 2]]) for (let cy = 6 + ry; cy < Hh - 6 - ry; cy++) for (let cx = 4 + rx; cx < W - 4 - rx; cx++) {
    const hw = dy => rx - (Math.abs(dy) === ry ? 1 : 0);
    let ok = true;
    // Grube samt Rand (ein Feld rundherum) und Brueckenanlauf (zwei Felder) nur auf Boden
    for (let dy = -ry - 1; dy <= ry + 1 && ok; dy++) for (let dx = -rx - 2; dx <= rx + 2 && ok; dx++) {
      const inG = Math.abs(dy) <= ry && Math.abs(dx) <= hw(dy);
      const rand = !inG && ((Math.abs(dy) <= ry + 1 && Math.abs(dx) <= rx + 1) || (dy === 0 && Math.abs(dx) <= rx + 2));
      if (!inG && !rand) continue;
      const x = cx + dx, y = cy + dy;
      if (!boden(x, y) || geschuetzt(cave, x, y, 11) || cave.chests.some(c => c.x === x && c.y === y)) ok = false;
    }
    if (!ok) continue;
    if (v && Math.hypot(cx - (v.x + v.w / 2), cy - v.yb) < 14) continue;                 // nicht in der Vorsprung-Halle
    let offen = 0; for (let y = cy - ry - 4; y <= cy + ry + 4; y++) for (let x = cx - rx - 5; x <= cx + rx + 5; x++) if (boden(x, y)) offen++;
    if (offen < 70) continue;
    kand.push({ cx, cy, rx, ry, hw, offen, d: Math.hypot(cx - cave.entry.x, cy - cave.entry.y) });
  }
  kand.sort((a, b) => b.rx - a.rx || b.offen - a.offen || b.d - a.d || a.cy - b.cy || a.cx - b.cx);
  for (const c of kand.slice(0, 400)) {
    const anwenden = data => {
      const belegt = new Set(), bruecke = [], grube = [];
      const inG = (dx, dy) => Math.abs(dy) <= c.ry && Math.abs(dx) <= c.hw(dy);
      for (let dy = -c.ry; dy <= c.ry; dy++) for (let dx = -c.hw(dy); dx <= c.hw(dy); dx++) {
        const x = c.cx + dx, y = c.cy + dy, i = idx(x, y);
        for (let z = 0; z < 4; z++) data[z * N + i] = 0;                               // leer: hier ist die Parallaxe zu sehen
        belegt.add(i);
        if (dy === 0) { data[2 * N + i] = B(BRUECKE_H); bruecke.push(i); continue; }      // Holzbruecke quer darueber
        grube.push(i);
        if (!inG(dx, dy - 1)) data[i] = AT(T.face);                                      // oberste Grubenreihe: Felswand
        else if (dy === 1) {                                                             // Stuetzen unter der Bruecke
          const n = 2 * c.hw(1) + 1, k = dx + c.hw(1);
          data[2 * N + i] = B(k === 0 ? STUETZE.links : k === n - 1 ? STUETZE.rechts : k % 2 ? STUETZE.mitteA : STUETZE.mitteB);
        }
      }
      for (const s of [-1, 1]) for (const k of [1, 2]) { const i = idx(c.cx + s * (c.rx + k), c.cy), t = data[2 * N + i]; if (t && (flags[t] & 0x0f)) data[2 * N + i] = 0; }   // Anlauf frei
      return { belegt, bruecke, grube };
    };
    const res = pruefeAuf(cave, flags, data => { const a = anwenden(data); return { ...a, begehbar: a.bruecke }; }, [[c.cx - c.rx - 1, c.cy], [c.cx + c.rx + 1, c.cy]]);
    if (!res) continue;
    const geht = passierbar(res.data, W, Hh, flags);
    if (res.grube.some(i => [2, 4, 6, 8].some(dir => geht(i % W, (i / W) | 0, dir)))) continue;   // Grube muss sperren
    const echt = anwenden(cave.data);
    for (const i of echt.belegt) S[i] = 6;
    for (const i of echt.bruecke) S[i] = 7;
    ohneGegner(cave, echt.belegt, [-1, 1].flatMap(s => [2, 3].map(k => [c.cx + s * (c.rx + k), c.cy])));   // Ring und Brueckenanlauf
    return { x: c.cx, y: c.cy, felder: echt.grube.length, bruecke: echt.bruecke.length, grube: echt.grube, brueckeFelder: echt.bruecke };
  }
  return null;
}

// Feldrettung (alter Spielstand auf einem Feld, das jetzt Wand, Grube oder Vorsprungwand ist): Paralleles Ereignis, das beim
// Kartenstart einmal prueft, ob der Spieler einen Ausgang hat; sonst setzt es ihn auf das naechste freie Feld (Bewegungsraum
// mindestens 30 Felder, hoechstens 20 Schritte) und loescht sich bis zum naechsten Kartenstart. Kein Ton, kein Text.
// Seit Nachbesserung 1 (23.12.2026) zaehlen feste Figuren und Gegenstaende als Wand, wie in WeltTiefe.js und WeltKlang.js
// (dauerhaft fest: jede Seite Prioritaet 1, nicht durchlaessig, ohne Schritte und ohne „Ereignis loeschen“; Gegner, laufende
// Figuren und Gefaehrten, die spaeter gehen, nicht). Vorher sass ein Spieler zwischen zwei Kisten fest, weil die Kacheln frei waren.
const RETTUNG_JS = '(function(){var p=$gamePlayer,m=$gameMap;if(!p||p.isInVehicle()||p.isThrough())return;' +
  'var W={};m.events().forEach(function(e){var d=e.event(),ps=(d&&d.pages)||[];if(e._erased||!ps.length||!e.isNormalPriority()||e.isThrough()||e._moveType===1||e._moveType===2)return;' +
  'for(var i=0;i<ps.length;i++){var g=ps[i];if(g.priorityType!==1||g.through||g.moveType===1||g.moveType===2)return;' +
  'if(g.moveType===3&&g.moveRoute.list.some(function(c){return c.code>=1&&c.code<=13;}))return;if(g.list.some(function(c){return c.code===214;}))return;}W[e.x+","+e.y]=1;});' +
  'function aus(x,y){var n=0;for(var d=2;d<=8;d+=2){var a=m.roundXWithDirection(x,d),b=m.roundYWithDirection(y,d);if(m.isValid(a,b)&&p.isMapPassable(x,y,d)&&!W[a+","+b])n++;}return n;}' +
  'function raum(x0,y0){var g={},l=[[x0,y0]],n=0;g[x0+","+y0]=1;while(l.length&&n<30){var f=l.shift();n++;for(var d=2;d<=8;d+=2){var a=m.roundXWithDirection(f[0],d),b=m.roundYWithDirection(f[1],d),k=a+","+b;if(g[k]||W[k]||!m.isValid(a,b)||!p.isMapPassable(f[0],f[1],d))continue;g[k]=1;l.push([a,b]);}}return n;}' +
  'if(aus(p.x,p.y))return;var g={},l=[[p.x,p.y,0]];g[p.x+","+p.y]=1;' +
  'while(l.length){var f=l.shift();if(f[2]>0&&!m.eventsXy(f[0],f[1]).length&&aus(f[0],f[1])&&raum(f[0],f[1])>=30){p.locate(f[0],f[1]);return;}if(f[2]>=20)continue;' +
  'for(var d=2;d<=8;d+=2){var a=f[0]+(d===6?1:d===4?-1:0),b=f[1]+(d===2?1:d===8?-1:0),k=a+","+b;if(g[k]||!m.isValid(a,b))continue;g[k]=1;l.push([a,b,f[2]+1]);}}})();';
export function feldRettung(x, y) {
  return E.ev(x, y, 'Feldrettung', E.page({ trigger: 4, priority: 0, list: [E.script(RETTUNG_JS), E.erase()] }));
}

// ---------------------------------------------------------------------------------------------------------------
// B1: Terrasse im Ort (nach P.clear, vor dem Ortsplan). Die Terrasse liegt innen im Ort (mindestens 3 Felder Abstand zu allem,
// was nicht Ortsboden auf Ortshoehe ist), damit sie nur ueber die Treppe erreichbar ist. Ergebnis: P.terrasse.
// Orte mit spaet: true (C1 Lindenfeld) bauen ihre Terrasse erst nach den Haeusern (terrasseSpaet), siehe dort.
export function terrasse(P) {
  const T = TERRASSEN[P.t.name]; if (!T || T.spaet) return null;
  const ctx = P.ctx, lv = P.t.level;
  const geeignet0 = (x, y) => { const i = P.i(x, y); return ctx.TOWN[i] && ctx.L[i] === lv && !ctx.WALLK[i] && !P.wet(x, y); };
  const geeignet = (x, y) => { for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) if (!geeignet0(x + a, y + b)) return false; return true; };
  let hw = 0, tiefe = 0, zellen = null;
  for (let h = T.breite; h >= 6 && !zellen; h--) for (let tf = T.tiefe; tf >= 7 && !zellen; tf--) {
    const z = terrasseZellen(T.treppeX, T.y, h, tf);
    let ok = z.every(([x, y]) => geeignet(x, y));
    for (let dx = T.treppeX - h; dx <= T.treppeX + h && ok; dx++) for (const dy of [T.y, T.y + 1]) if (!geeignet0(dx, dy)) ok = false;   // Wandreihen
    for (let dx = T.treppeX - 2; dx <= T.treppeX + 2 && ok; dx++) for (let dy = T.y + 2; dy <= T.y + 4; dy++) if (!geeignet0(dx, dy)) ok = false;   // Platz vor der Treppe
    if (ok) { zellen = z; hw = h; tiefe = tf; }
  }
  if (!zellen) { console.log(`  WARNUNG ${P.t.name}: kein Platz für die Terrasse (Oberstadt)`); return null; }
  return malTerrasse(P, T, T.treppeX, T.y, hw, tiefe, zellen);
}

// Terrassenfelder: unterste Reihe ty-1, tf Reihen hoch, halbe Breite h um tx, obere Ecken abgerundet (Reihenfolge wie bisher)
function terrasseZellen(tx, ty, h, tf) {
  const z = [], unten = ty - 1, top = unten - tf + 1;
  for (let dy = top; dy <= unten; dy++) {
    const rund = dy === top ? 2 : dy === top + 1 ? 1 : 0;
    for (let dx = tx - h + rund; dx <= tx + h - rund; dx++) z.push([dx, dy]);
  }
  return z;
}

// Terrasse malen: Oberseite auf Stufe lv+1, 2 Wandreihen (WALLK) unter jeder Randzelle, 3 Felder breite Treppe (ROAD 3) bei tx,
// kleiner Platz vor der Treppe. Setzt P.terrasse (T mit der tatsaechlichen Lage).
function malTerrasse(P, T0, tx, ty, hw, tiefe, zellen) {
  const T = { ...T0, treppeX: tx, y: ty };
  const ctx = P.ctx, lv = P.t.level, unten = ty - 1;
  const menge = new Set(zellen.map(([x, y]) => x + ',' + y));
  for (const [x, y] of zellen) {
    const i = P.i(x, y);
    ctx.L[i] = lv + 1; ctx.ROAD[i] = 0; ctx.OCC[i] = 0;
    P.s(x, y, 0, A(T.oberseite)); P.s(x, y, 1, 0); P.s(x, y, 2, 0); P.s(x, y, 3, 0);
  }
  // 2 Wandreihen unter jeder Terrassenzelle ohne Terrasse darunter (WALLK wie in der Welt), Treppe (ROAD 3) in der Mitte
  const wand = [], treppe = [];
  for (const [x, y] of zellen) {
    if (menge.has(x + ',' + (y + 1))) continue;
    for (let k = 1; k <= 2; k++) {
      const yy = y + k, i = P.i(x, yy);
      ctx.WALLK[i] = T.wand; ctx.ROAD[i] = 0; ctx.OCC[i] = 0;
      P.s(x, yy, 1, 0); P.s(x, yy, 2, 0); P.s(x, yy, 3, 0);
      if (y === unten && Math.abs(x - tx) <= 1) { P.s(x, yy, 0, A5(T.treppe[x - tx + 1])); ctx.ROAD[i] = 3; treppe.push([x, yy]); }
      else { P.s(x, yy, 0, A(T.wand)); wand.push([x, yy]); }
    }
  }
  // kleiner Platz vor der Treppe (Weg, haelt Haeuser, Gehege und Baeume fern)
  for (let dx = tx - 2; dx <= tx + 2; dx++) for (let dy = ty + 2; dy <= ty + 3; dy++) P.ground(dx, dy, P.st.lane);
  const kopf = [tx, unten], fuss = [tx, ty + 2];
  // Platzwahl fuer die Gebaeude oben: Tuer moeglichst ueber der Treppe, so weit unten wie moeglich
  const platz = (bw, bh, t) => {
    const l = (platz[bw + 'x' + bh] ||= zellen.map(p => p.slice()).sort((p, q) =>
      (Math.abs(p[0] + Math.floor(bw / 2) - tx) - Math.abs(q[0] + Math.floor(bw / 2) - tx)) || (q[1] - p[1]) || (p[0] - q[0])));
    return t < l.length ? l[t] : [9999, 9999];
  };
  P.terrasse = { T, lv: lv + 1, zellen, menge, wand, treppe, kopf, fuss, oben: T.oben, platz, hw, tiefe };
  console.log(`  ${P.t.name}: Oberstadt ${zellen.length} Felder (halbe Breite ${hw}, Tiefe ${tiefe}${T0.spaet ? ', Treppe bei ' + tx + ',' + ty : ''}), Wand ${wand.length}, Treppe ${treppe.length}`);
  return P.terrasse;
}

// C1 (Orte mit spaet: true, Lindenfeld): Die Haeuser entstehen erst genau wie ohne Terrasse (gleicher Zufall, gleiche Haeuser,
// gleiche Innenraum-Nummern). Danach (town_cozy.mjs, direkt nach den Wohnhaeusern) sucht diese Funktion eine freie Flaeche
// noerdlich der Ortsmitte, baut dort die Terrasse und versetzt die Haeuser aus T.oben hinauf (Tuer, Innenraum-Ausgang und
// Klang ziehen mit). Der alte Bauplatz wird wieder Wiese. Erst danach folgen Schuppen, Wege, Gehege und Baeume.
export function terrasseSpaet(P, built) {
  const T = TERRASSEN[P.t.name]; if (!T || !T.spaet || P.terrasse) return null;
  const ctx = P.ctx, lv = P.t.level, R0 = P.t.r;
  const umzug = built.filter(b => T.oben.includes(b.spec.key));
  if (!umzug.length) { console.log(`  WARNUNG ${P.t.name}: ${T.halle} wurde nicht gebaut, keine Terrasse`); return null; }
  const key = (x, y) => x + ',' + y;
  const alt = new Set();   // wird beim Umzug frei: altes Haus und sein Vorplatz
  for (const b of umzug) { for (let yy = b.y; yy < b.y + b.roof + 2; yy++) for (let xx = b.x; xx < b.x + b.w; xx++) alt.add(key(xx, yy)); alt.add(key(b.H.outX, b.H.outY)); }
  const rand = (x, y) => { const i = P.i(x, y); return ctx.TOWN[i] && ctx.L[i] === lv && !ctx.WALLK[i] && !P.wet(x, y); };
  const leer = (x, y) => {
    if (!rand(x, y)) return false;
    if (alt.has(key(x, y))) return true;
    const i = P.i(x, y), g0 = P.g(x, y, 0);
    return !P.occupied.has(key(x, y)) && !ctx.OCC[i] && !ctx.ROAD[i] && !P.g(x, y, 1) && !P.g(x, y, 2) && !P.g(x, y, 3) && !(g0 >= 4352 && g0 < 5888);
  };
  // Raster: leer und Randabstand (Zahl der Ringe um das Feld, die ganz Ortsboden auf Ortshoehe sind, hoechstens 3)
  const M = R0 + 6, S = 2 * M + 1, idx = (x, y) => (y + M) * S + x + M, inG = (x, y) => Math.abs(x) <= M && Math.abs(y) <= M;
  const L0 = new Uint8Array(S * S), RA = new Uint8Array(S * S);
  for (let y = -M; y <= M; y++) for (let x = -M; x <= M; x++) L0[idx(x, y)] = leer(x, y) ? 1 : 0;
  for (let y = -M + 3; y <= M - 3; y++) for (let x = -M + 3; x <= M - 3; x++) {
    let m = 0;
    for (let d = 1; d <= 3; d++) { let ok = true; for (let b = -d; b <= d && ok; b++) for (let a = -d; a <= d; a++) if ((Math.abs(a) === d || Math.abs(b) === d) && !rand(x + a, y + b)) { ok = false; break; } if (!ok) break; m = d; }
    RA[idx(x, y)] = rand(x, y) ? m : 0;
  }
  const istLeer = (x, y) => inG(x, y) && L0[idx(x, y)] === 1, randAb = (x, y) => inG(x, y) ? RA[idx(x, y)] : 0;
  const hoch = Math.max(...umzug.map(b => b.roof + 2)), tiefe = Math.max(T.tiefe, hoch + 3);
  // Kandidaten fuer die Treppenmitte: noerdlich der Ortsmitte, nach Abstand sortiert (feste Reihenfolge)
  const kand = [];
  for (let ty = -4; ty >= -(R0 - 4); ty--) for (let tx = -(R0 - 6); tx <= R0 - 6; tx++) kand.push([tx, ty]);
  kand.sort((a, b) => Math.hypot(a[0] * 1.3, a[1]) - Math.hypot(b[0] * 1.3, b[1]) || Math.abs(a[0]) - Math.abs(b[0]) || a[0] - b[0] || b[1] - a[1]);
  // passt ein Haus (w x h) mit Rand (1 Feld seitlich und hinten, 2 Reihen vorne) bei (x, y) auf die Terrassenfelder?
  const passtAuf = (menge, x, y, w, h) => { for (let yy = y - 1; yy < y + h + 2; yy++) for (let xx = x - 1; xx < x + w + 1; xx++) if (!menge.has(key(xx, yy))) return false; return true; };
  const sortiert = (zellen, tx, bw) => zellen.map(p => p.slice()).sort((p, q) =>
    (Math.abs(p[0] + Math.floor(bw / 2) - tx) - Math.abs(q[0] + Math.floor(bw / 2) - tx)) || (q[1] - p[1]) || (p[0] - q[0]));
  // Randabstand der Terrasse zum Ortsrand: moeglichst 3 Felder, sonst 2 oder 1 (die Kanten sperren auch so; 1 Feld Ortsboden
  // trennt die Terrasse von gleich hohem Gelaende ausserhalb)
  let wahl = null;
  for (const rm of [3, 2, 1]) for (let h = T.breite; h >= 6 && !wahl; h--) for (const [tx, ty] of kand) {
    if (wahl) break;
    const z = terrasseZellen(tx, ty, h, tiefe);
    if (!z.every(([x, y]) => istLeer(x, y) && randAb(x, y) >= rm)) continue;
    let ok = true;
    for (let dx = tx - h; dx <= tx + h && ok; dx++) for (const dy of [ty, ty + 1]) if (!istLeer(dx, dy)) ok = false;   // Wandreihen
    for (let dx = tx - 2; dx <= tx + 2 && ok; dx++) for (let dy = ty + 2; dy <= ty + 4; dy++) if (!istLeer(dx, dy)) ok = false;   // Platz vor der Treppe
    if (!ok) continue;
    // alle Umzugshaeuser muessen nebeneinander oben Platz finden (Probe ohne Malen)
    const menge = new Set(z.map(([x, y]) => key(x, y))), probe = [];
    for (const b of umzug) {
      const p = sortiert(z, tx, b.w).find(([x, y]) => passtAuf(menge, x, y, b.w, b.roof + 2));
      if (!p) { ok = false; break; }
      probe.push(p);
      for (let yy = p[1] - 1; yy < p[1] + b.roof + 4; yy++) for (let xx = p[0] - 1; xx < p[0] + b.w + 1; xx++) menge.delete(key(xx, yy));
    }
    if (ok) wahl = { tx, ty, h, z, probe, rm };
  }
  if (!wahl) { console.log(`  WARNUNG ${P.t.name}: kein Platz für die Terrasse nach den Häusern (${T.halle} bleibt unten)`); return null; }
  // alte Bauplaetze raeumen (Boden wie ringsum), dann Terrasse malen, dann die Haeuser oben neu malen und alles Zugehoerige mitnehmen
  for (const b of umzug) hausWeg(P, b);
  const Tr = malTerrasse(P, T, wahl.tx, wahl.ty, wahl.h, tiefe, wahl.z);
  umzug.forEach((b, k) => verlegeHaus(P, b, wahl.probe[k][0], wahl.probe[k][1]));
  // Ring um die Terrasse (seitlich und hinten, 1 Feld) frei halten: dort keine Baeume, Funde oder Gehege, damit keine
  // abgeschlossenen Taschen zwischen Hang und Wald entstehen
  let ring = 0;
  for (const [x, y] of Tr.zellen) for (const [a2, b2] of [[1, 0], [-1, 0], [0, -1], [1, -1], [-1, -1]]) {
    const nx = x + a2, ny = y + b2; if (ny > wahl.ty - 1 || Tr.menge.has(key(nx, ny)) || P.occupied.has(key(nx, ny)) || !rand(nx, ny)) continue;
    P.mark(nx, ny); ring++;
  }
  console.log(`  ${P.t.name}: ${umzug.map(b => b.spec.name).join(', ')} auf die Terrasse versetzt (Tür jetzt ${umzug.map(b => b.H.x + ',' + b.H.y).join(' ')}, Randabstand ${wahl.rm}, Ring frei ${ring} Felder)`);
  return Tr;
}

// Haus vom alten Bauplatz entfernen: Kacheln, Belegung und Vorplatz; Boden = haeufigste Bodenkachel rings um das Haus
function hausWeg(P, b) {
  const ctx = P.ctx, zahl = new Map();
  for (let yy = b.y - 1; yy <= b.y + b.roof + 2; yy++) for (let xx = b.x - 1; xx <= b.x + b.w; xx++) {
    if (yy >= b.y && yy < b.y + b.roof + 2 && xx >= b.x && xx < b.x + b.w) continue;
    const g = P.g(xx, yy, 0); if (g >= 2048 && g < 2816) continue;   // kein Wasser
    if (g >= 4352 || g < 2048) continue;                               // nur A2-Boden (keine Haeuser, Klippen, A5)
    zahl.set(g, (zahl.get(g) || 0) + 1);
  }
  const boden = [...zahl.entries()].sort((p, q) => q[1] - p[1] || p[0] - q[0])[0]?.[0] ?? A(P.st.ground || 16);
  for (let yy = b.y; yy < b.y + b.roof + 2; yy++) for (let xx = b.x; xx < b.x + b.w; xx++) {
    P.s(xx, yy, 0, boden); P.s(xx, yy, 1, 0); P.s(xx, yy, 2, 0); P.s(xx, yy, 3, 0);
    P.occupied.delete(xx + ',' + yy); ctx.OCC[P.i(xx, yy)] = 0;
  }
  const H = b.H;
  if (ctx.ROAD[P.i(H.outX, H.outY)] === 1) { P.s(H.outX, H.outY, 1, 0); ctx.ROAD[P.i(H.outX, H.outY)] = 0; }
  P.doorSteps.delete(H.outX + ',' + H.outY);
}

// Haus am neuen Platz malen wie TownPainter.house (Dach, Wand, Tuer, Schild, Fenster, Vorplatz) und Tuer-Ereignis,
// Innenraum-Ausgang und Klang-Eintrag mitnehmen
function verlegeHaus(P, b, nx, ny) {
  const H = b.H, ctx = P.ctx, door = H.x - b.x, roof = b.roof, w = b.w, wallY = ny + roof;
  for (let yy = ny; yy < ny + roof + 2; yy++) for (let xx = nx; xx < nx + w; xx++) {
    P.s(xx, yy, 0, A(yy < wallY ? b.roofKind : b.wallKind)); P.s(xx, yy, 1, 0); P.s(xx, yy, 2, 0); P.s(xx, yy, 3, 0); P.mark(xx, yy);
  }
  const dx = nx + door, dy = wallY + 1;
  P.s(dx, dy, 2, B(P.st.door || 46));
  if (b.spec.sign) P.s(dx, wallY, 2, B(b.spec.sign));
  for (const wx of [nx + 1, nx + w - 2, nx + door - 2, nx + door + 2]) if (wx > nx && wx < nx + w - 1 && Math.abs(wx - dx) >= 2) P.s(wx, dy, 2, B(P.st.window || 33));
  P.ground(dx, dy + 1, P.st.lane); P.doorSteps.add(dx + ',' + (dy + 1));
  const altAussen = chunkPos(P.ox + H.outX, P.oy + H.outY), neuAussen = chunkPos(P.ox + dx, P.oy + dy + 1);
  const ev = P.w.events.find(e => e && e.name === H.name + ' Tür' && e.x === P.ox + H.x && e.y === P.oy + H.y);
  if (ev) { ev.x = P.ox + dx; ev.y = P.oy + dy; } else console.log(`  WARNUNG ${P.t.name}: Tür von ${H.name} nicht gefunden`);
  let aus = 0;
  if (H.map) for (const e of H.map.events) if (e) for (const pg of e.pages) for (const c of pg.list)
    if (c.code === 201 && c.parameters[0] === 0 && c.parameters[1] === altAussen.mapId && c.parameters[2] === altAussen.x && c.parameters[3] === altAussen.y) {
      c.parameters[1] = neuAussen.mapId; c.parameters[2] = neuAussen.x; c.parameters[3] = neuAussen.y; aus++;
    }
  if (H.map && !aus) console.log(`  WARNUNG ${P.t.name}: Ausgang von ${H.name} nicht gefunden`);
  const kh = (ctx.klangHaeuser || []).find(k => k.mapId === H.mapId); if (kh) kh.tuer = { x: P.ox + dx, y: P.oy + dy + 1 };
  Object.assign(H, { x: dx, y: dy, outX: dx, outY: dy + 1 });
  b.x = nx; b.y = ny; b.oben = true;
}
const chunkPos = (mx, my) => {
  const cx = Math.min(COLS - 1, Math.floor((mx - WR) / WK)), cy = Math.min(COLS - 1, Math.floor((my - WR) / WK));
  return { mapId: 1 + cy * COLS + cx, x: mx - cx * WK, y: my - cy * WK };
};
// B1 nach dem Ortsplan: Wache am Treppenkopf, zwei Laternen und etwas Kram an der Halle (nur auf der Terrasse)
export function terrasseNach(P) {
  const Tr = P.terrasse; if (!Tr) return;
  const { T } = Tr;
  const kopfFeld = (x, y) => y === Tr.kopf[1] && Math.abs(x - T.treppeX) <= 1;
  const leer = (x, y) => Tr.menge.has(x + ',' + y) && !P.occupied.has(x + ',' + y) && !P.ctx.ROAD[P.i(x, y)] && !kopfFeld(x, y) &&
    !P.g(x, y, 1) && !P.g(x, y, 2) && !P.g(x, y, 3) && P.g(x, y, 0) >= 5888 && !P.w.events.some(e => e.x === P.ox + x && e.y === P.oy + y);
  const halle = P.cozy && P.cozy.built.find(b => b.oben);
  const tuerX = halle ? halle.H.outX : T.treppeX;
  // Wache neben dem Treppenkopf, auf der Seite ohne Tuer
  const seite = tuerX > T.treppeX ? -1 : 1;
  let wache = null;
  for (const dx of [2 * seite, 3 * seite, -2 * seite, -3 * seite]) { const x = T.treppeX + dx, y = Tr.kopf[1]; if (leer(x, y)) { wache = [x, y]; break; } }
  if (wache && T.wache) P.npc(wache[0], wache[1], T.wache.name, T.wache.bild, T.wache.text);
  // zwei Laternen (Fuss B 227 sperrt, Mast 219 und Kopf 211 als Stern) links und rechts in der untersten Reihe
  const laternen = [];
  if (T.laternen !== false) for (const s of [-1, 1]) for (let d = 4; d <= Tr.hw - 1; d++) {
    const x = T.treppeX + s * d, y = Tr.kopf[1];
    if (!leer(x, y) || !leer(x, y - 1) || !leer(x, y - 2) || (!leer(x - 1, y) && !leer(x + 1, y))) continue;
    P.obj(x, y, B(227)); P.s(x, y - 1, 2, B(219)); P.s(x, y - 2, 2, B(211)); laternen.push([x, y]); break;
  }
  // Kram an den Seitenwaenden der Halle (Faesser, Toepfe, Kisten; sperren), nur wo aussen daneben frei bleibt
  let kram = 0;
  if (halle) {
    const r = rng(P.t.mx * 131 + P.t.my * 17 + 3), ids = T.kram || [77, 80, 81, 116];
    for (const x of [halle.x - 1, halle.x + halle.w]) for (let y = halle.y + halle.roof; y <= halle.y + halle.roof + 1; y++) {
      const aussen = x < halle.x ? x - 1 : x + 1;
      if (!leer(x, y) || !leer(aussen, y) || r() > 0.6) continue;
      P.obj(x, y, B(ids[Math.floor(r() * ids.length)])); kram++;
    }
  }
  // Wege der Oberstadt: Der Pflasterboden ist selbst der Weg; die Gassen-Kachel (mit Grasrand) wieder entfernen (nur bei Pflaster)
  let wege = 0;
  for (const [x, y] of Tr.zellen) { const i = P.i(x, y); if (P.ctx.L[i] !== Tr.lv || !P.g(x, y, 1)) continue; wege++; if (T.pflaster !== false) { P.s(x, y, 1, 0); P.ctx.ROAD[i] = 0; } }
  // Wegbeschreibung einer Figur an die neue Lage anpassen (nur wenn das Haus wirklich oben steht)
  let hinweis = '';
  if (T.hinweis && halle) {
    let n = 0;
    for (const e of P.w.events) if (e && e.name === T.hinweis.name) for (const pg of e.pages) for (const c of pg.list) if (c.code === 401 && c.parameters[0] === T.hinweis.alt) { c.parameters[0] = T.hinweis.neu; n++; }
    hinweis = n ? ', Hinweis ' + T.hinweis.name + ' angepasst' : '';
    if (!n) console.log('  WARNUNG ' + P.t.name + ': Wegbeschreibung von ' + T.hinweis.name + ' nicht gefunden');
  }
  console.log(`  ${P.t.name}: Oberstadt: ${halle ? halle.spec.name + ' oben' : 'keine Halle oben'}, Weg oben ${wege} Felder (${T.pflaster !== false ? 'Pflaster' : 'Gasse'}), ${T.wache ? T.wache.name.split(' ')[0] : 'Wache'} ${wache && T.wache ? wache.join(',') : '-'}, Laternen ${laternen.map(l => l.join(',')).join(' ') || '-'}, Kram ${kram}${hinweis}`);
}

// ---------------------------------------------------------------------------------------------------------------
// A2 in den Orten: Kantenschutz nach dem Formen. Auf A4-Oberseiten (Ebene 0) in Ortsflaechen wird in jeder Richtung W/O/N,
// die die Form sperrt, die oberste begehbare Nicht-Stern-Kachel der Ebenen 1-3 entfernt, solange das Nachbarfeld von dort
// betretbar ist (Sueden nie, dort sperrt die Wand). Rueckgabe: Zahl je Kachel.
export function ortKanten(ctx, { nurZaehlen = false } = {}) {
  const { w, TOWN } = ctx, MWw = w.w, MHh = w.h, flags = loadFlags(2);
  const get = (x, y, z) => w.L[z][y * MWw + x];
  const frei = (x, y, dir) => {
    if (x < 0 || y < 0 || x >= MWw || y >= MHh) return false;
    const bit = BIT[dir];
    for (let z = 3; z >= 0; z--) { const t = get(x, y, z), f = flags[t] || 0; if (f & 0x10) continue; if ((f & bit) === 0) return true; if ((f & bit) === bit) return false; }
    return false;
  };
  const log = {};
  let n = 0;
  for (const t of ctx.towns) {
    const rad = t.r + 6;
    for (let y = t.my - rad; y <= t.my + rad; y++) for (let x = t.mx - rad; x <= t.mx + rad; x++) {
      const i = y * MWw + x; if (!TOWN[i]) continue;
      const g0 = w.L[0][i]; if (!(g0 >= 5888 && g0 < 8192) || Math.floor((kindOf(g0) - 80) / 8) % 2) continue;
      for (const dir of [4, 6, 8]) {
        if (!((flags[g0] || 0) & BIT[dir])) continue;
        for (let guard = 0; guard < 3 && frei(x, y, dir) && frei(x + DX[dir], y + DY[dir], REV[dir]); guard++) {
          let weg = -1;
          for (let z = 3; z >= 1; z--) { const id = w.L[z][i], f = flags[id] || 0; if (!id || (f & 0x10)) continue; if ((f & BIT[dir]) === 0) { weg = z; } break; }
          if (weg < 0) break;
          const id = w.L[weg][i]; log[id] = (log[id] || 0) + 1; n++;
          if (nurZaehlen) break;
          w.L[weg][i] = 0;
        }
      }
    }
  }
  return { n, log };
}

// ---------------------------------------------------------------------------------------------------------------
// Alte Spielstaende in Orten mit Terrasse: Die Oberstadt ordnet den Ort neu (Haeuser, Waende, Baeume stehen anders).
// Wer auf einem jetzt gesperrten Feld gespeichert hat, kommt mit der Feldrettung frei: ein unsichtbares paralleles
// Ereignis je Kartenteil (Kern 200x200) des Ortes, auf einem offenen Wegfeld auf Ortshoehe (nach dem Formen, towns.mjs).
export function ortRettung(ctx, K = 200, R = 12) {
  const { w, TOWN, ROAD, L } = ctx, MWw = w.w;
  const evAt = new Set(w.events.map(e => e.y * MWw + e.x));
  const out = [];
  for (const t of ctx.towns) {
    if (!TERRASSEN[t.name]) continue;
    const cxs = new Set(), cys = new Set();
    for (const d of [-t.r, 0, t.r]) { cxs.add(Math.floor((t.mx + d - R) / K)); cys.add(Math.floor((t.my + d - R) / K)); }
    for (const cx of cxs) for (const cy of cys) {
      const x0 = cx * K + R, y0 = cy * K + R;
      let best = null, bd = 1e9;
      for (let y = Math.max(y0 + 2, t.my - t.r); y <= Math.min(y0 + K - 3, t.my + t.r); y++) for (let x = Math.max(x0 + 2, t.mx - t.r); x <= Math.min(x0 + K - 3, t.mx + t.r); x++) {
        const i = y * MWw + x;
        if (!TOWN[i] || L[i] !== t.level || ROAD[i] !== 1 || w.L[2][i] || w.L[3][i]) continue;
        if ([[0, 0], ...N4].some(([a, b]) => { const j = i + a + b * MWw; return evAt.has(j) || ROAD[j] !== 1 || L[j] !== t.level || w.L[2][j] || w.L[3][j]; })) continue;
        const d = Math.hypot(x - t.mx, y - t.my); if (d < bd) { bd = d; best = [x, y]; }
      }
      // kein Wegfeld des Ortes in diesem Kartenteil (Ort ragt nur mit dem Waldrand hinein): naechstes Wegfeld der Welt am Ort
      // (Strasse, ROAD 1, mindestens 2 Wegnachbarn), damit auch dort ein alter Spielstand frei kommt
      if (!best) for (let y = Math.max(y0 + 2, t.my - t.r - 10); y <= Math.min(y0 + K - 3, t.my + t.r + 10); y++) for (let x = Math.max(x0 + 2, t.mx - t.r - 10); x <= Math.min(x0 + K - 3, t.mx + t.r + 10); x++) {
        const i = y * MWw + x;
        if (ROAD[i] !== 1 || L[i] !== t.level || w.L[2][i] || w.L[3][i] || evAt.has(i)) continue;
        if (N4.filter(([a, b]) => ROAD[i + a + b * MWw] === 1).length < 2) continue;
        const d = Math.hypot(x - t.mx, y - t.my); if (d < bd) { bd = d; best = [x, y]; }
      }
      if (!best) continue;
      const ev = feldRettung(best[0], best[1]); w.events.push(ev); evAt.add(best[1] * MWw + best[0]);
      out.push(`${t.name} ${best[0] - t.mx},${best[1] - t.my}`);
    }
  }
  return out;
}
