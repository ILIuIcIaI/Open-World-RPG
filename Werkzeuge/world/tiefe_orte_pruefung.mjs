// Statische Pruefung zu Update v0.2 Punkt 3 "Tiefe", Teil Orte und Dungeons (liest nur Projekt/data, schreibt nichts).
//   node tiefe_orte_pruefung.mjs          Pruefung, Exit 1 bei Verstoss
//   node tiefe_orte_pruefung.mjs --ist    nur Messwerte (bricht nie ab)
// Geprueft:
//   1. Kantenlecks in den acht Orten (Umkreis 38) und in den Dungeons: Jede A4-Oberseite, deren Form eine Richtung W/O/N
//      sperrt, sperrt sie auch mit der entscheidenden Kachel (Ebene 3 -> 0, Sternkacheln uebersprungen), sofern das
//      Nachbarfeld von dort betretbar ist (Ausnahmen: Brueckenkachel nebenan, Leiter-Flag, Schritt nach Norden auf eine Treppe).
//   2. Wandlecks: Auf jeder A4-Wand sperrt die entscheidende Kachel alle vier Richtungen (Ausnahmen: Treppe, Leiter,
//      Eingang mit Ortswechsel wie der Minen-Eingang des Versunkenen Tempels).
//   3. Wandspalten ungerader Laenge in den Orten (A4-Wand, Wasserfall, A5-Treppe in der Wand). Verstoss nur fuer die
//      Wand (Paved) 124 der Oberstadt; die uebrigen Waende kommen aus worldgen (Teil Oberwelt) und werden nur gezaehlt.
//   4. Dungeons: Autotile-Formen der Ebenen 0-1 = Neuberechnung; Schatten (mind. 1 je Dungeon, nie auf A3/A4/leer, <= 15).
//   5. Dungeon-Hoehen (aus den Kacheln erkannt): Vorsprung (A4 116-119) ganz erreichbar, ohne Treppe nicht, mit Truhe;
//      Grube (alle Ebenen leer) gesperrt, Bruecke (B 35) begehbar, Karten-Parallaxe gesetzt und Bild vorhanden;
//      Feldrettung als letztes Ereignis auf dem Eingangsfeld. Dungeons ohne vorgesehene Hoehen haben keine.
//   6. Kachelsatz: Dungeon-A4 116-119 tragen das RTP-Kantenmuster, alle anderen Dungeon-Oberseiten sperren ringsum.
//   7. Felsenhall-Oberstadt: Halle des Steinrats oben, erreichbar, mit gesperrter Treppe nicht erreichbar; Wand mit
//      2 Reihen, Treppe A5 56/57/58 (6 Felder), 2 Laternen, Wache.
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { PROJ } from './lib.mjs';
import { tiles } from './mcp.mjs';
import { HOEHEN_DUNGEONS, TERRASSEN, VORSPRUNG_KANTEN } from './tiefe_orte.mjs';
import { MAP } from './ids.mjs';

const IST = process.argv.includes('--ist');
const D = f => JSON.parse(fs.readFileSync(path.join(PROJ, 'data', f), 'utf8'));
const TS = D('Tilesets.json');
const K = 200, R = 12, COLS = 5, MW = 1024, MH = 1024;
const DX = { 2: 0, 4: -1, 6: 1, 8: 0 }, DY = { 2: 1, 4: 0, 6: 0, 8: -1 }, REV = { 2: 8, 4: 6, 6: 4, 8: 2 }, BIT = { 2: 1, 4: 2, 6: 4, 8: 8 };
const kindOf = id => (id >= 2048 && id < 8192 ? Math.floor((id - 2048) / 48) : -1);
const isA4 = id => id >= 5888 && id < 8192;
const isA3 = id => id >= 4352 && id < 5888;
const a4Top = id => isA4(id) && Math.floor((kindOf(id) - 80) / 8) % 2 === 0;
const a4Wall = id => isA4(id) && Math.floor((kindOf(id) - 80) / 8) % 2 === 1;
const isA5 = id => id >= 1536 && id < 1664;
const DUNGEON_TREPPEN = new Set([24, 25, 26, 28, 29, 30, 40, 41, 42, 44, 45, 46].map(i => 1536 + i));
const fehler = [];
const fehl = s => fehler.push(s), info = s => console.log(s);
const mapName = id => `Map${String(id).padStart(3, '0')}.json`;

function karte(m) {
  const W = m.width, H = m.height, data = m.data, flags = TS[m.tilesetId].flags;
  return { W, H, data, flags, m, d: (z, x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? 0 : data[(z * H + y) * W + x] };
}
// entscheidende Kachel fuer Richtung dir (wie Game_Map.checkPassage): true = begehbar
function frei(k, x, y, dir) {
  if (x < 0 || y < 0 || x >= k.W || y >= k.H) return false;
  const bit = BIT[dir];
  for (let z = 3; z >= 0; z--) { const t = k.d(z, x, y), f = k.flags[t] || 0; if (f & 0x10) continue; if ((f & bit) === 0) return true; if ((f & bit) === bit) return false; }
  return false;
}
function entscheidend(k, x, y, dir) {
  const bit = BIT[dir];
  for (let z = 3; z >= 0; z--) { const t = k.d(z, x, y), f = k.flags[t] || 0; if (f & 0x10) continue; if ((f & bit) === 0 || (f & bit) === bit) return t; }
  return 0;
}
const geht = (k, x, y, dir) => frei(k, x, y, dir) && frei(k, x + DX[dir], y + DY[dir], REV[dir]);
const BRUECKE_AUSSEN = id => (isA5(id) && [2, 3, 4, 5, 6, 7, 10, 11, 12, 13, 14, 15].includes(id - 1536)) || (id >= 16 && id <= 23);
const BRUECKE_DUNGEON = id => id >= 32 && id <= 39;   // Dungeon B: Holz-, Stamm- und Steinbruecken
function brueckeBei(k, x, y, aussen) { for (let z = 0; z < 4; z++) { const t = k.d(z, x, y); if (aussen ? BRUECKE_AUSSEN(t) : BRUECKE_DUNGEON(t)) return true; } return false; }
// Treppen (A5, je Wandart 3 Kacheln und die Einzeltreppe): Der Schritt nach Norden vom Fuß auf die Treppe ist der
// vorgesehene Weg zwischen den Stufen, kein Leck (Teil Oberwelt baut Treppen auch schräg an Straßen in die Wände)
const TREPPE = new Set([24, 25, 26, 27, 28, 29, 30, 31, 40, 41, 42, 43, 44, 45, 46, 47, 56, 57, 58, 59, 60, 61, 62, 63]);
function treppeBei(k, x, y) { for (let z = 0; z < 4; z++) { const t = k.d(z, x, y); if (isA5(t) && TREPPE.has(t - 1536)) return true; } return false; }

// 1./2. Kanten- und Wandlecks im Bereich; eingang(x, y) = Feld mit Ortswechsel (Wand dort absichtlich betretbar)
function lecks(k, bereich, aussen, eingang = () => false) {
  const kante = [], wand = [];
  for (let y = 0; y < k.H; y++) for (let x = 0; x < k.W; x++) {
    if (!bereich(x, y)) continue;
    const g0 = k.d(0, x, y);
    if (a4Top(g0)) {
      for (const dir of [4, 6, 8]) {
        if (!((k.flags[g0] || 0) & BIT[dir]) || !frei(k, x, y, dir)) continue;   // Form sperrt nicht / Kachel sperrt: gut
        const t = entscheidend(k, x, y, dir); if ((k.flags[t] || 0) & 0x20) continue;   // Leiter
        const nx = x + DX[dir], ny = y + DY[dir];
        if (!frei(k, nx, ny, REV[dir]) || brueckeBei(k, nx, ny, aussen) || (dir === 8 && treppeBei(k, nx, ny))) continue;
        kante.push([x, y, dir, t]);
      }
    } else if (a4Wall(g0)) {
      if ([1, 2, 3].some(z => isA5(k.d(z, x, y))) || eingang(x, y)) continue;
      for (const dir of [2, 4, 6, 8]) {
        if (!frei(k, x, y, dir)) continue;
        const t = entscheidend(k, x, y, dir); if (((k.flags[t] || 0) & 0x20) || brueckeBei(k, x, y, aussen)) continue;
        wand.push([x, y, dir, t]); break;
      }
    }
  }
  return { kante, wand };
}
// 3. Wandspalten ungerader Laenge (A4-Wand, Wasserfall A1 5/7/9/11/13/15, A5-Treppe in der Wand).
// Eine A5-Kachel beginnt eine Spalte, wenn neben ihr Wand/Treppe liegt und darueber/darunter Wand, Treppe oder Oberseite;
// sie setzt eine Spalte fort, wenn direkt darueber Wand oder Treppe liegt (einzelne Treppenkachel am Fuss einer Wand).
const WASSERFALL = new Set([5, 7, 9, 11, 13, 15]);
function wandSpalten(k, bereich) {
  const wandArt = (x, y) => { const g0 = k.d(0, x, y); return a4Wall(g0) || (kindOf(g0) >= 0 && kindOf(g0) < 16 && WASSERFALL.has(kindOf(g0))); };
  const treppeInWand = (x, y) => [-1, 1].some(a => { const n = k.d(0, x + a, y); return a4Wall(n) || isA5(n); }) &&
    [k.d(0, x, y - 1), k.d(0, x, y + 1)].some(n => a4Wall(n) || isA5(n) || a4Top(n));
  const istWand = (x, y, weiter) => wandArt(x, y) || (isA5(k.d(0, x, y)) && (treppeInWand(x, y) || (weiter && (a4Wall(k.d(0, x, y - 1)) || isA5(k.d(0, x, y - 1))))));
  const out = [];
  for (let x = 0; x < k.W; x++) {
    let y = 0;
    while (y < k.H) {
      if (!istWand(x, y, false)) { y++; continue; }
      const y0 = y; let art = 0;
      while (y < k.H && istWand(x, y, y > y0)) { if (a4Wall(k.d(0, x, y))) art = kindOf(k.d(0, x, y)); y++; }
      const n = y - y0;
      if (!bereich(x, y0) || y0 === 0 || y === k.H) continue;                      // ausserhalb / am Kartenrand
      if (n % 2) out.push([x, y0, n, art]);
    }
  }
  return out;
}
// Breitensuche ueber Kachel-Begehbarkeit; zu/block = gesperrte Felder (Set "x,y"), box = Suchbereich
function bfs(k, starts, { zu = null, block = null, box = null } = {}) {
  const seen = new Uint8Array(k.W * k.H), q = [];
  for (const [x, y] of starts) { seen[y * k.W + x] = 1; q.push(x, y); }
  for (let h = 0; h < q.length; h += 2) {
    const x = q[h], y = q[h + 1];
    for (const dir of [2, 4, 6, 8]) {
      const nx = x + DX[dir], ny = y + DY[dir], kk = nx + ',' + ny;
      if (nx < 0 || ny < 0 || nx >= k.W || ny >= k.H || seen[ny * k.W + nx] || (box && !box(nx, ny)) || (zu && zu.has(kk)) || (block && block.has(kk)) || !geht(k, x, y, dir)) continue;
      seen[ny * k.W + nx] = 1; q.push(nx, ny);
    }
  }
  return seen;
}

// ---------------- Kachelsatz ----------------
{
  const dun = TS[4].flags;
  let abw = 0, offen = 0;
  for (let kind = 80; kind < 128; kind++) {
    if (Math.floor((kind - 80) / 8) % 2) continue;
    for (let s = 0; s < 48; s++) {
      const f = dun[2048 + kind * 48 + s];
      if (kind >= 116 && kind < 120) { if (f !== (0xe00 | VORSPRUNG_KANTEN[s])) abw++; }
      else if ((f & 0x0f) !== 0x0f) offen++;
    }
  }
  info(`Kachelsatz Dungeon: Vorsprünge 116-119 mit RTP-Kantenmuster (Abweichungen ${abw}), übrige Oberseiten begehbar: ${offen}`);
  if (abw) fehl(`Kachelsatz: ${abw} Flags der Dungeon-Vorsprünge weichen vom RTP-Muster ab`);
  if (offen) fehl(`Kachelsatz: ${offen} Dungeon-Oberseiten sind begehbar`);
}

// ---------------- Orte (Weltkarte) ----------------
const kl = D('WeltKlang.json');
const weltEvents = [];
const WK = karte((() => {
  const data = new Array(6 * MW * MH).fill(0);
  for (let id = 1; id <= 25; id++) {
    const m = D(mapName(id)), S = m.width, cx = (id - 1) % COLS, cy = Math.floor((id - 1) / COLS);
    for (let z = 0; z < 6; z++) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const wx = cx * K + x, wy = cy * K + y; if (wx < MW && wy < MH) data[(z * MH + wy) * MW + wx] = m.data[(z * S + y) * S + x]; }
    for (const e of m.events) if (e && e.x >= R && e.x < R + K && e.y >= R && e.y < R + K) weltEvents.push({ ...e, wx: cx * K + e.x, wy: cy * K + e.y });
  }
  return { width: MW, height: MH, data, tilesetId: 2 };
})());
const transferBei = new Set(weltEvents.filter(e => e.pages.some(p => p.list.some(c => c.code === 201))).map(e => e.wx + ',' + e.wy));
const orte = Object.entries(kl.testpunkte).filter(([k]) => k.startsWith('ort:')).map(([k, [x, y]]) => ({ name: k.slice(4), mx: x + R, my: y + R }));
let sK = 0, sW = 0, sS = 0, sS124 = 0;
for (const o of orte) {
  const nah = (x, y) => Math.hypot(x - o.mx, y - o.my) <= 38;
  const { kante, wand } = lecks(WK, nah, true, (x, y) => transferBei.has(x + ',' + y));
  const sp = wandSpalten(WK, nah), sp124 = sp.filter(s => s[3] === 124);
  sK += kante.length; sW += wand.length; sS += sp.length; sS124 += sp124.length;
  info(`Ort ${o.name}: Kantenlecks ${kante.length}, Wandlecks ${wand.length}, ungerade Wandspalten ${sp.length} (davon Wand 124: ${sp124.length})` +
    (sp.length ? ' bei ' + sp.slice(0, 4).map(([x, y, n, a]) => `${x - R},${y - R}:${n}(${a})`).join(' ') : ''));
  for (const [x, y, dir, t] of kante.slice(0, 6)) fehl(`Kantenleck ${o.name} (${x - R},${y - R}) Richtung ${dir}, Kachel ${t}`);
  for (const [x, y, dir, t] of wand.slice(0, 6)) fehl(`Wandleck ${o.name} (${x - R},${y - R}) Richtung ${dir}, Kachel ${t}`);
  for (const [x, y, n] of sp124.slice(0, 6)) fehl(`Wandspalte (Oberstadt) ${o.name} (${x - R},${y - R}) Länge ${n}`);
}
info(`Orte gesamt: Kantenlecks ${sK}, Wandlecks ${sW}, ungerade Wandspalten ${sS} (Wand 124: ${sS124}; übrige aus worldgen, Teil Oberwelt)`);

// ---------------- Oberstadt ----------------
for (const [name, T] of Object.entries(TERRASSEN)) {
  const o = orte.find(p => p.name === name); if (!o) { fehl(`Oberstadt: Ort ${name} fehlt`); continue; }
  const tuer = weltEvents.find(e => e.name === T.halle + ' Tür');
  if (!tuer) { fehl(`Oberstadt ${name}: Tür „${T.halle}“ fehlt`); continue; }
  const vorTuer = [tuer.wx, tuer.wy + 1], g0 = WK.d(0, vorTuer[0], vorTuer[1]);
  const box = (x, y) => Math.abs(x - o.mx) <= 60 && Math.abs(y - o.my) <= 60;
  const block = new Set(weltEvents.filter(e => { const p = e.pages[0]; return p && p.priorityType === 1 && !p.through && !(p.moveType >= 1 && p.moveType <= 3); }).map(e => e.wx + ',' + e.wy));
  let s = null;   // Start: freies Feld nahe der Ortsmitte
  for (let r = 0; r < 12 && !s; r++) for (let a = -r; a <= r && !s; a++) for (const [x, y] of [[o.mx + a, o.my + r], [o.mx + a, o.my - r], [o.mx + r, o.my + a], [o.mx - r, o.my + a]])
    if (!s && !block.has(x + ',' + y) && [2, 4, 6, 8].some(dd => geht(WK, x, y, dd))) s = [x, y];
  // Terrasse = zusammenhaengende Oberseiten der Art T.oberseite ab dem Feld vor der Tuer (natuerliche Klippen gleicher Art zaehlen nicht);
  // Treppe = A5-Treppenfelder der Terrasse in den zwei Reihen unter ihr (Huegeltreppen der Welt zaehlen nicht)
  const istOben = (x, y) => { const t = WK.d(0, x, y); return a4Top(t) && kindOf(t) === T.oberseite; };
  const terr = new Set(), tl = [];
  if (istOben(vorTuer[0], vorTuer[1])) { terr.add(vorTuer[0] + ',' + vorTuer[1]); tl.push(vorTuer); }
  for (let h = 0; h < tl.length; h++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const x = tl[h][0] + a, y = tl[h][1] + b, kk = x + ',' + y;
    if (terr.has(kk) || !box(x, y) || !istOben(x, y)) continue; terr.add(kk); tl.push([x, y]);
  }
  const treppe = new Set();
  for (const [x, y] of tl) for (const yy of [y + 1, y + 2]) { const t = WK.d(0, x, yy); if (isA5(t) && T.treppe.includes(t - 1536)) treppe.add(x + ',' + yy); }
  const mit = bfs(WK, [s], { block, box }), ohne = bfs(WK, [s], { block, box, zu: treppe });
  const i = vorTuer[1] * MW + vorTuer[0];
  const oben = a4Top(g0) && kindOf(g0) === T.oberseite;
  let zellen = 0, wandFehlt = 0, laternen = 0;
  for (const [x, y] of tl) {
    zellen++;
    if ([2, 3].some(z => WK.d(z, x, y) === 227)) laternen++;
    const u = WK.d(0, x, y + 1); if (terr.has(x + ',' + (y + 1)) || isA3(u)) continue;   // Terrasse oder Haus (Halle) darunter
    for (const yy of [y + 1, y + 2]) { const w = WK.d(0, x, yy); if (!((a4Wall(w) && kindOf(w) === T.wand) || (isA5(w) && T.treppe.includes(w - 1536)))) wandFehlt++; }
    const w3 = WK.d(0, x, y + 3); if (a4Wall(w3) && kindOf(w3) === T.wand) wandFehlt++;
  }
  const wache = T.wache ? weltEvents.find(e => e.name === T.wache.name && terr.has(e.wx + ',' + e.wy)) : null;
  const rett = weltEvents.filter(e => e.name === 'Feldrettung' && Math.hypot(e.wx - o.mx, e.wy - o.my) <= 40);
  const rettOk = rett.filter(e => mit[e.wy * MW + e.wx] && e.pages[0].trigger === 4 && e.pages[0].priorityType === 0);
  const teile = new Set(); for (let y = o.my - 32; y <= o.my + 32; y++) for (let x = o.mx - 32; x <= o.mx + 32; x++) if (Math.hypot(x - o.mx, y - o.my) <= 32) teile.add(Math.floor((x - R) / K) + ',' + Math.floor((y - R) / K));
  const rettTeile = new Set(rettOk.map(e => Math.floor((e.wx - R) / K) + ',' + Math.floor((e.wy - R) / K)));
  info(`Oberstadt ${name}: ${zellen} Terrassenfelder, Treppe ${treppe.size} Felder, Wand fehlt ${wandFehlt}; ${T.halle}: Tür bei ${tuer.wx - o.mx},${tuer.wy - o.my}, ` +
    `davor ${oben ? 'Oberseite ' + kindOf(g0) : 'Kachel ' + g0}, erreichbar ${!!mit[i]}, ohne Treppe erreichbar ${!!ohne[i]}; Laternen ${laternen}, Wache ${wache ? wache.wx - o.mx + ',' + (wache.wy - o.my) : 'nein'}; Feldrettung ${rettOk.length}/${rett.length} in Kartenteilen ${[...rettTeile].join(' ')} (Ort liegt in ${[...teile].join(' ')})`);
  if (!oben) fehl(`Oberstadt ${name}: ${T.halle} steht nicht auf der Terrasse`);
  if (!mit[i]) fehl(`Oberstadt ${name}: ${T.halle} nicht erreichbar`);
  if (ohne[i]) fehl(`Oberstadt ${name}: ${T.halle} auch ohne Treppe erreichbar`);
  if (treppe.size !== 6) fehl(`Oberstadt ${name}: Treppe hat ${treppe.size} statt 6 Felder`);
  if (wandFehlt) fehl(`Oberstadt ${name}: Wand unvollständig (${wandFehlt})`);
  if (T.laternen !== false && laternen < 2) fehl(`Oberstadt ${name}: ${laternen} statt 2 Laternen`);
  if (T.wache && !wache) fehl(`Oberstadt ${name}: ${T.wache.name} fehlt auf der Terrasse`);
  if (T.hinweis) { const ev = weltEvents.find(e => e.name === T.hinweis.name), txt = ev ? ev.pages.flatMap(p => p.list.filter(c => c.code === 401).map(c => c.parameters[0])) : [];
    info(`Oberstadt ${name}: Wegbeschreibung ${T.hinweis.name}: ${txt.join(' / ')}`);
    if (!txt.includes(T.hinweis.neu)) fehl(`Oberstadt ${name}: Wegbeschreibung von ${T.hinweis.name} nicht angepasst`); }
  if (rettOk.length !== rett.length || [...teile].some(k => !rettTeile.has(k))) fehl(`Oberstadt ${name}: Feldrettung fehlt in einem Kartenteil oder ist nicht erreichbar`);
}

// ---------------- Dungeons ----------------
const infos = D('MapInfos.json').filter(Boolean);
const alleKarten = Object.fromEntries(infos.map(i => [i.id, D(mapName(i.id))]));
const eingaenge = {};
for (const m of Object.values(alleKarten)) for (const e of m.events) if (e) for (const p of e.pages) for (const c of p.list)
  if (c.code === 201 && c.parameters[0] === 0) (eingaenge[c.parameters[1]] ||= []).push([c.parameters[2], c.parameters[3]]);
let formAbw = 0, nDungeons = 0;
for (const inf of infos) {
  const m = alleKarten[inf.id];
  if (m.tilesetId !== 4) continue;
  if (inf.id === MAP.traum) continue;   // v0.2: Traum vom Turm (Startkarte der Geschichte) nutzt den Dungeon-Kachelsatz, ist aber kein Dungeon: kein Eingang, keine Schatten
  nDungeons++;
  const k = karte(m);
  const { kante, wand } = lecks(k, () => true, false);
  let abw = 0, auto = 0;
  for (let z = 0; z < 2; z++) for (let y = 0; y < k.H; y++) for (let x = 0; x < k.W; x++) {
    const t = k.d(z, x, y); if (t < 2048) continue; auto++;
    const kd = kindOf(t), same = (dx, dy) => { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= k.W || ny >= k.H) return true; const n = k.d(z, nx, ny); return n >= 2048 && kindOf(n) === kd; };
    if (tiles.autotileId(kd, tiles.computeShape(tiles.tableType(kd), same)) !== t) abw++;
  }
  let schatten = 0, falsch = 0;
  for (let y = 0; y < k.H; y++) for (let x = 0; x < k.W; x++) { const s = k.d(4, x, y); if (!s) continue; schatten++; const g0 = k.d(0, x, y); if (s > 15 || isA3(g0) || isA4(g0) || !g0) falsch++; }
  formAbw += abw;
  info(`Dungeon ${inf.name} (Map${inf.id}): ${auto} Autotiles, Formabweichungen ${abw}; Schatten ${schatten} (falsch ${falsch}); Kantenlecks ${kante.length}, Wandlecks ${wand.length}; Parallaxe ${m.parallaxName || '-'}`);
  if (abw) fehl(`Dungeon ${inf.name}: ${abw} Autotiles weichen von der Neuberechnung ab`);
  if (!schatten) fehl(`Dungeon ${inf.name}: keine Schatten`);
  if (falsch) fehl(`Dungeon ${inf.name}: ${falsch} falsche Schattenfelder`);
  for (const [x, y, dir, t] of kante.slice(0, 6)) fehl(`Kantenleck ${inf.name} (${x},${y}) Richtung ${dir}, Kachel ${t}`);
  for (const [x, y, dir, t] of wand.slice(0, 6)) fehl(`Wandleck ${inf.name} (${x},${y}) Richtung ${dir}, Kachel ${t}`);
  const H = HOEHEN_DUNGEONS[inf.name];
  const ein = eingaenge[inf.id] || [];
  if (!ein.length) { fehl(`Dungeon ${inf.name}: kein Eingang`); continue; }
  const alle = bfs(k, ein);
  const vor = [], tr = new Set(), grube = [], bruecke = [];
  for (let y = 0; y < k.H; y++) for (let x = 0; x < k.W; x++) {
    const g0 = k.d(0, x, y), g2 = k.d(2, x, y);
    if (a4Top(g0) && kindOf(g0) >= 116 && kindOf(g0) < 120) vor.push([x, y]);
    if (DUNGEON_TREPPEN.has(g0)) tr.add(x + ',' + y);
    if (!g0 && g2 === 35) bruecke.push([x, y]); else if (!g0) grube.push([x, y]);
  }
  const rettung = m.events.filter(e => e && e.name === 'Feldrettung');
  if (!H) {
    if (vor.length || grube.length || bruecke.length || rettung.length) fehl(`Dungeon ${inf.name}: Höhen, obwohl keine vorgesehen sind`);
    continue;
  }
  if (H.vorsprung) {
    if (!vor.length || !tr.size) fehl(`Dungeon ${inf.name}: Vorsprung fehlt`);
    else {
      const ohne = bfs(k, ein, { zu: tr });
      const erreicht = vor.filter(([x, y]) => alle[y * k.W + x]).length, ohneN = vor.filter(([x, y]) => ohne[y * k.W + x]).length;
      const arten = [...new Set(vor.map(([x, y]) => kindOf(k.d(0, x, y))))];
      const truhe = m.events.find(e => e && e.name === 'Truhe' && vor.some(([x, y]) => x === e.x && y === e.y));
      info(`  Vorsprung: ${vor.length} Felder (Art ${arten.join('/')}), erreichbar ${erreicht}, ohne Treppe erreichbar ${ohneN}, Treppe ${tr.size} Felder, Truhe oben ${truhe ? truhe.x + ',' + truhe.y : 'nein'}`);
      if (erreicht !== vor.length) fehl(`Dungeon ${inf.name}: Vorsprung nicht ganz erreichbar (${erreicht}/${vor.length})`);
      if (ohneN) fehl(`Dungeon ${inf.name}: Vorsprung ohne Treppe erreichbar (${ohneN})`);
      if (arten.length !== 1 || arten[0] !== H.vorsprung) fehl(`Dungeon ${inf.name}: Vorsprung hat Art ${arten.join('/')}, erwartet ${H.vorsprung}`);
      if (!truhe) fehl(`Dungeon ${inf.name}: keine Truhe auf dem Vorsprung`);
    }
  }
  if (H.abgrund) {
    if (!grube.length || !bruecke.length) fehl(`Dungeon ${inf.name}: Abgrund oder Brücke fehlt`);
    else {
      const offen = grube.filter(([x, y]) => [2, 4, 6, 8].some(dir => frei(k, x, y, dir))).length;
      const ueber = bruecke.filter(([x, y]) => alle[y * k.W + x]).length;
      const bild = m.parallaxName ? path.join(PROJ, 'img/parallaxes', m.parallaxName + '.png') : '';
      const sha = bild && fs.existsSync(bild) ? crypto.createHash('sha256').update(fs.readFileSync(bild)).digest('hex').slice(0, 16) : '-';
      info(`  Abgrund: ${grube.length} Grubenfelder (begehbar ${offen}), Brücke ${bruecke.length} Felder (erreichbar ${ueber}), Parallaxe ${m.parallaxName} Schleife ${m.parallaxLoopX}/${m.parallaxLoopY}, Bild ${sha}`);
      if (offen) fehl(`Dungeon ${inf.name}: ${offen} Grubenfelder begehbar`);
      if (ueber !== bruecke.length) fehl(`Dungeon ${inf.name}: Brücke nicht ganz begehbar (${ueber}/${bruecke.length})`);
      if (!m.parallaxName || !m.parallaxLoopX || !m.parallaxLoopY || m.parallaxName !== H.parallax) fehl(`Dungeon ${inf.name}: Karten-Parallaxe fehlt oder falsch`);
      if (sha === '-') fehl(`Dungeon ${inf.name}: Bild img/parallaxes/${m.parallaxName}.png fehlt`);
    }
  } else if (grube.length || bruecke.length) fehl(`Dungeon ${inf.name}: Abgrund, obwohl keiner vorgesehen ist`);
  const r0 = rettung[0], letzte = m.events[m.events.length - 1];
  if (rettung.length !== 1 || r0 !== letzte || r0.pages[0].trigger !== 4 || !ein.some(([x, y]) => x === r0.x && y === r0.y)) fehl(`Dungeon ${inf.name}: Feldrettung fehlt oder falsch`);
  else info(`  Feldrettung: Ereignis ${r0.id} bei ${r0.x},${r0.y}`);
}
info(`Dungeons: ${nDungeons} Karten, Formabweichungen gesamt ${formAbw}`);

if (fehler.length) { console.log(`\n${fehler.length} Befunde:`); for (const f of fehler.slice(0, 80)) console.log('  ' + f); }
else console.log('\nTiefe Orte und Dungeons: alles in Ordnung.');
if (!IST && fehler.length) process.exitCode = 1;
