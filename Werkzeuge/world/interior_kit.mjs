// Baukasten fuer die gemuetlichen Innenraeume (Update v0.2 Punkt 4, plan-schiedsrichter-innen.md Abschnitt 5):
// Autotile-Formen wie im Editor (shapeRoom), Wandschatten (shadows), Plan mit Sofortpruefung (tryPut) und Galerie nach RTP-Muster.
// Jedes Teil wird ueber tryPut gesetzt; danach prueft eine Breitensuche nach den Spielregeln (wie Game_Map.checkPassage):
// Pflichtfelder erreichbar, keine toten Flaechen, Galerie nur ueber die Treppe. Bricht ein Teil eine Regel, wird es zurueckgerollt.
import fs from 'fs';
import path from 'path';
import { tiles } from './mcp.mjs';
import { PROJ, rng } from './lib.mjs';
import { SITZ, LIGHTS, RAIL } from './interior_parts.mjs';

export const AT = (k, s = 0) => tiles.autotileId(k, s), B = i => i, C = i => 256 + i, A5 = i => 1536 + i;
export const kindOf = id => id >= 2048 ? Math.floor((id - 2048) / 48) : -1;
export const isA4 = id => { const k = kindOf(id); return k >= 80 && k < 128; };
export const isFaceId = id => { const k = kindOf(id); return k >= 80 && k < 128 && Math.floor((k - 80) / 8) % 2 === 1; };
export const isA2 = id => { const k = kindOf(id); return k >= 16 && k < 48; };
export const TISCH_A2 = new Set([23, 31, 39, 47]);
export const isTischA2 = id => TISCH_A2.has(kindOf(id));
const DX = { 2: 0, 4: -1, 6: 1, 8: 0 }, DY = { 2: 1, 4: 0, 6: 0, 8: -1 }, BIT = { 2: 1, 4: 2, 6: 4, 8: 8 };
export { DX, DY };
let FL = null;   // erst beim ersten Gebrauch lesen: gen_world ruft vorher fixTilesets()
export const flags = () => FL || (FL = JSON.parse(fs.readFileSync(path.join(PROJ, 'data/Tilesets.json'), 'utf8'))[3].flags);
export function hashSeed(s) { let h = 2166136261; for (const ch of s) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

// Formen wie der Editor fuer die Ebenen 0..3: verbunden ist, was dieselbe Art hat; ausserhalb der Karte zaehlt als verbunden
export function shapeRoom(data, W, H) {
  for (let z = 0; z < 4; z++) {
    const o = z * W * H, kind = new Int32Array(W * H).fill(-1);
    for (let i = 0; i < W * H; i++) if (data[o + i] >= 2048) kind[i] = tiles.autotileKind(data[o + i]);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const k = kind[y * W + x]; if (k < 0) continue;
      const same = (dx, dy) => { const nx = x + dx, ny = y + dy; return nx < 0 || ny < 0 || nx >= W || ny >= H || kind[ny * W + nx] === k; };
      data[o + y * W + x] = tiles.autotileId(k, tiles.computeShape(tiles.tableType(k), same));
    }
  }
}
// Wandschatten nach der Editorregel (Ebene 4): Wert 5 auf eine Nicht-Wand-Zelle, deren linker und oberer linker Nachbar A4 sind
export function shadows(data, W, H) {
  const o4 = 4 * W * H, wall = (x, y) => isA4(data[y * W + x]);
  for (let i = 0; i < W * H; i++) data[o4 + i] = 0;
  for (let y = 1; y < H; y++) for (let x = 1; x < W; x++)
    data[o4 + y * W + x] = (!wall(x, y) && wall(x - 1, y) && wall(x - 1, y - 1)) ? 5 : 0;
}

const K = (x, y) => x + ',' + y;
const P2 = k => k.split(',').map(Number);

export class Plan {
  // hull: { top, face, floor } (floor: A2-Art oder { a5: n }); V: Volksdaten aus interior_parts.mjs
  constructor({ W, H, hull, volk, V, type, variant = '', mirror = false, seed = 1, name = '', town = '' }) {
    Object.assign(this, { W, H, hull, volk, V, type, variant, mirror, name, town });
    this.r = rng(seed);
    this.data = new Array(W * H * 6).fill(0);
    this.typ = new Array(W * H).fill('');            // T Decke, F Front, G Boden, O Galerieboden, S Treppe
    this.doorX = (W - 1) >> 1;
    this.entry = { x: this.doorX, y: H - 2 }; this.exit = { x: this.doorX, y: H - 1 };
    this.used = new Set(); this.wall = new Set(); this.struct = new Set(); this.blockers = new Set();
    this.reserved = new Map(); this.must = new Map();
    this.spots = {}; this.looks = []; this.deko = []; this.feuer = [];
    this.zones = { ground: null, galleries: [] };
    this.notes = []; this.problems = []; this.log = [];
    this.groups = [];          // Mittelgruppen {art, x0, y0, x1, y1}
    this.extra = {};           // chestUp, bruestung, tier
    this.tx = 0;               // offene tryPut-Ebene
    this.noTop = new Set();    // Thekenzellen vor dem Wirt: kein Aufsatz (R4)
    this.phantom = new Set();  // Spots ohne spaeteres Ereignis (Ausweichplatz, Truhenplatz ohne Truhe)
  }
  // ---------- Grundzugriff ----------
  i(x, y, z) { return (z * this.H + y) * this.W + x; }
  get(x, y, z) { return this.data[this.i(x, y, z)]; }
  set(x, y, z, id) { if (x >= 0 && y >= 0 && x < this.W && y < this.H) this.data[this.i(x, y, z)] = id; }
  t(x, y) { return x >= 0 && y >= 0 && x < this.W && y < this.H ? this.typ[y * this.W + x] : ''; }
  setT(x, y, t) { this.typ[y * this.W + x] = t; }
  rnd(a) { return a[Math.floor(this.r() * a.length)]; }
  chance(p) { return this.r() < p; }
  mx(x, w = 1) { return this.mirror ? this.W - 1 - x - (w - 1) : x; }
  isFloor(x, y) { const t = this.t(x, y); return t === 'G' || t === 'O'; }
  isFace(x, y) { return this.t(x, y) === 'F'; }
  doorZone(x, y) { return x === this.doorX && y >= this.H - 3; }
  hasObj(x, y) { return !!(this.get(x, y, 2) || this.get(x, y, 3) || (this.get(x, y, 1) && isTischA2(this.get(x, y, 1)))); }
  free(x, y) {
    const k = K(x, y);
    return this.isFloor(x, y) && !this.used.has(k) && !this.reserved.has(k) && !this.struct.has(k) && !this.blockers.has(k) && !this.doorZone(x, y) && !this.hasObj(x, y);
  }
  floorFree(x, y) { const k = K(x, y); return this.isFloor(x, y) && !this.used.has(k) && !this.struct.has(k) && !this.blockers.has(k) && !this.hasObj(x, y); }
  reserve(x, y, why = '', must = true) { const k = K(x, y); if (!this.reserved.has(k)) this.reserved.set(k, why); if (must) this.must.set(k, (this.must.get(k) || 0) + 1); }
  // ---------- Zustand sichern / zuruecksetzen ----------
  snap() {
    return { data: this.data.slice(), used: new Set(this.used), wall: new Set(this.wall), struct: new Set(this.struct), blockers: new Set(this.blockers),
      reserved: new Map(this.reserved), must: new Map(this.must), noTop: new Set(this.noTop), spots: JSON.stringify(this.spots), looks: this.looks.length, deko: this.deko.length,
      feuer: this.feuer.length, groups: this.groups.length, extra: JSON.stringify(this.extra) };
  }
  restore(s) {
    this.data = s.data; this.used = s.used; this.wall = s.wall; this.struct = s.struct; this.blockers = s.blockers; this.reserved = s.reserved; this.must = s.must; this.noTop = s.noTop;
    this.spots = JSON.parse(s.spots); this.looks.length = s.looks; this.deko.length = s.deko; this.feuer.length = s.feuer; this.groups.length = s.groups; this.extra = JSON.parse(s.extra);
  }
  // Mehrere Schritte als Einheit: fn() liefert true/false; bei false oder Regelbruch alles zurueck
  attempt(fn) { const s = this.snap(); this.tx++; let ok = false; try { ok = !!fn() && this.ok(); } finally { this.tx--; } if (!ok) this.restore(s); return ok; }
  // ---------- Spielregeln ----------
  pass(x, y, d) {          // wie Game_Map.checkPassage: Ebene 3 -> 0, Stern (und leere Kachel, flags[0] = 0x10) ueberspringen
    const F = flags(), bit = BIT[d];
    for (let z = 3; z >= 0; z--) { const f = F[this.get(x, y, z)]; if (f & 0x10) continue; return (f & bit) === 0; }
    return false;
  }
  canMove(x, y, d) {
    const nx = x + DX[d], ny = y + DY[d];
    if (nx < 0 || ny < 0 || nx >= this.W || ny >= this.H) return false;
    return this.pass(x, y, d) && this.pass(nx, ny, 10 - d) && !this.blockers.has(K(nx, ny));
  }
  bfs(from = this.entry) {
    const seen = new Set([K(from.x, from.y)]), q = [[from.x, from.y]];
    while (q.length) {
      const [x, y] = q.shift();
      for (const d of [2, 4, 6, 8]) if (this.canMove(x, y, d)) { const k = K(x + DX[d], y + DY[d]); if (!seen.has(k)) { seen.add(k); q.push([x + DX[d], y + DY[d]]); } }
    }
    return seen;
  }
  galleryCell(g, x, y) { return x >= g.x0 && x <= g.x1 && y >= g.y0 && y <= g.edge; }
  stairCell(g, x, y) { return g.stairs.some(sx => x >= sx && x <= sx + 2 && y >= g.edge && y <= g.foot); }
  edgesOk(seen) {          // G2: kein Schritt fuehrt von der Galerie nach draussen, ausser auf Treppenzellen
    for (const g of this.zones.galleries) for (let y = g.y0; y <= g.edge; y++) for (let x = g.x0; x <= g.x1; x++) {
      if (!seen.has(K(x, y))) continue;
      for (const d of [2, 4, 6, 8]) {
        if (!this.canMove(x, y, d)) continue;
        const nx = x + DX[d], ny = y + DY[d];
        if (!this.galleryCell(g, nx, ny) && !this.stairCell(g, nx, ny)) return false;
      }
    }
    return true;
  }
  ok() {
    const seen = this.bfs();
    this._seen = seen;
    for (const k of this.must.keys()) if (!seen.has(k)) return false;                 // Ansprechfelder, Tuergang, Treppenabsaetze
    for (let y = 0; y < this.H; y++) for (let x = 0; x < this.W; x++) {               // R2: keine toten Flaechen
      const k = K(x, y); if (seen.has(k) || this.blockers.has(k)) continue;
      if ([2, 4, 6, 8].some(d => this.pass(x, y, d))) return false;
    }
    return this.edgesOk(seen);
  }
  // ---------- Setzen mit Sofortpruefung ----------
  // cells: [x, y, z, id]; access: Felder, die frei und erreichbar bleiben muessen; block: Ereignisfelder auf dem Boden
  // look: Untersuchen-Kandidat {x, y, key, talk:{x,y}}; deko: [{x, y, name}] Licht-/Tier-Ereignisse; wall: Frontzellen buchen
  tryPut(cells, { access = [], block = [], tag = '', look = null, deko = [], feuer = null, sitzOk = false } = {}) {
    const s = this.snap(), mine = new Set();
    const fail = why => { this.restore(s); if (tag && this.debug) this.log.push(`- ${tag}: ${why}`); return false; };
    const t1 = new Set(), t2 = new Set();   // in diesem Schritt neu gesetzte Tische (A2 auf Ebene 1, B-Tisch mit Thekenflag auf Ebene 2)
    for (const [x, y, z, id] of cells) { if (z === 1 && isTischA2(id)) t1.add(K(x, y)); if (z === 2 && (flags()[id] & 0x80)) t2.add(K(x, y)); }
    for (const [x, y, z, id] of cells) {
      if (x < 1 || y < 1 || x > this.W - 2 || y > this.H - 2 || !id) return fail('Rand');
      const k = K(x, y);
      if (this.get(x, y, z) && !mine.has(k + '#' + z)) return fail('Ebene belegt ' + k);
      if (this.isFace(x, y)) {
        if (z < 2) return fail('Front Ebene');
        if (this.wall.has(k) && !mine.has(k + '#w')) return fail('Front belegt');
        mine.add(k + '#w'); this.wall.add(k);
      } else if (this.isFloor(x, y)) {
        const aufsatz = (z >= 2 && (t1.has(k) || isTischA2(this.get(x, y, 1)))) || (z === 3 && (t2.has(k) || (this.get(x, y, 2) && (flags()[this.get(x, y, 2)] & 0x80))));
        if (aufsatz && this.noTop.has(k)) return fail('Theke vor dem Wirt ' + k);
        if (!aufsatz) {
          if (this.struct.has(k) || this.blockers.has(k) || this.doorZone(x, y)) return fail('gesperrt ' + k);
          if (this.reserved.has(k) && !(sitzOk && SITZ.has(id))) return fail('reserviert ' + k);
          if (this.used.has(k) && !mine.has(k + '#u')) return fail('belegt ' + k);
        }
        mine.add(k + '#u'); this.used.add(k);
      } else return fail('kein Boden ' + k);
      mine.add(k + '#' + z);
      this.set(x, y, z, id);
    }
    for (const a of access) {
      const k = K(a.x, a.y);
      if (!this.isFloor(a.x, a.y) || this.blockers.has(k) || (this.used.has(k) && !SITZ.has(this.get(a.x, a.y, 2))) || (this.struct.has(k) && !this.reserved.has(k))) return fail('Zugang ' + k);
      this.reserve(a.x, a.y, tag || 'Zugang');
    }
    for (const b of block) {
      const k = K(b.x, b.y);
      if (this.isFloor(b.x, b.y)) {
        if (this.blockers.has(k) || this.reserved.has(k) || this.doorZone(b.x, b.y) || this.struct.has(k)) return fail('Ereignisfeld ' + k);
        if (this.used.has(k) && !mine.has(k + '#u')) return fail('Ereignisfeld belegt ' + k);
        this.blockers.add(k);
      }
    }
    for (const d of deko) {
      if (this.deko.some(o => o.x === d.x && o.y === d.y)) return fail('Deko doppelt');
      this.deko.push({ ...d });
    }
    if (look) this.looks.push({ ...look });
    if (feuer) this.feuer.push(feuer);
    if (!this.ok()) return fail('Regel');
    if (tag) this.log.push(tag);
    return true;
  }
  // Spot: Figur (oder Truhe) auf Feld (x,y). talk: Ansprechfeld (Nachbar) oder bei theke das Feld 2 suedlich hinter der Theke;
  // foot: zusaetzliches Nachbarfeld, das zu Fuss erreichbar bleibt (Wirte). sitz: Figur sitzt auf einer Sitzkachel.
  spot(name, { x, y, dir = 2, talk = null, sitz = false, theke = false, foot = null }) {
    const k = K(x, y);
    if (!this.isFloor(x, y) || this.doorZone(x, y) || this.blockers.has(k) || this.struct.has(k)) return false;
    if (sitz) { if (!SITZ.has(this.get(x, y, 2))) return false; }
    else if (this.used.has(k) || this.reserved.has(k) || this.hasObj(x, y)) return false;
    if (talk) {
      const d = Math.abs(talk.x - x) + Math.abs(talk.y - y);
      if (!this.isFloor(talk.x, talk.y)) return false;
      if (theke) { const mx = (x + talk.x) / 2, my = (y + talk.y) / 2; if (d !== 2 || !Number.isInteger(mx) || !Number.isInteger(my) || !this.isCounterCell(mx, my) || this.get(mx, my, 2) || this.get(mx, my, 3)) return false; }
      else if (d !== 1) return false;
    }
    const s = this.snap();
    this.blockers.add(k); if (!sitz) this.used.add(k);
    for (const t of [talk, foot]) {
      if (!t) continue;
      const tk = K(t.x, t.y);
      if (this.blockers.has(tk) || (this.struct.has(tk) && !this.reserved.has(tk)) || (this.used.has(tk) && !SITZ.has(this.get(t.x, t.y, 2)))) { this.restore(s); return false; }
      this.reserve(t.x, t.y, 'Ansprechfeld ' + name);
    }
    if (theke) this.noTop.add(K((x + talk.x) / 2, (y + talk.y) / 2));
    this.spots[name] = { x, y, dir, talk, sitz, theke, foot };
    if (!this.ok()) { this.restore(s); return false; }
    this.log.push('Spot ' + name);
    return true;
  }
  isCounterCell(x, y) { const F = flags(); return [0, 1, 2, 3].some(z => this.get(x, y, z) && (F[this.get(x, y, z)] & 0x80)); }
  // Huelle: Rand = A4-Oberseite, y = 1..2 = A4-Front (Nordwand), sonst Boden; Tuerluecke (doorX, H-1) = Boden
  floorId() { return this.hull.floor.a5 ? A5(this.hull.floor.a5) : AT(this.hull.floor); }
  shell() {
    const { W, H } = this, top = AT(this.hull.top), face = AT(this.hull.face), fl = this.floorId();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (x === 0 || y === 0 || x === W - 1 || y === H - 1) { this.set(x, y, 0, top); this.setT(x, y, 'T'); }
      else if (y <= 2) { this.set(x, y, 0, face); this.setT(x, y, 'F'); }
      else { this.set(x, y, 0, fl); this.setT(x, y, 'G'); }
    }
    this.set(this.doorX, H - 1, 0, fl); this.setT(this.doorX, H - 1, 'G');
    this.reserve(this.entry.x, this.entry.y, 'Eingang'); this.reserve(this.doorX, H - 3, 'Türgang'); this.reserve(this.doorX, H - 1, 'Ausgang');
  }
  // ---------- Bauteile ----------
  // Wandmoebel: Oberteil (Ebene 2) auf der unteren Frontreihe row, Unterteil auf row+1; piece = [oben, unten] oder { w, oben:[...], unten:[...] }
  north(x, piece, { row = 2, tag = 'Wandmoebel', look = null, access = [], deko = [], feuer = null } = {}) {
    const w = piece.w || 1, ob = piece.w ? piece.oben : [piece[0]], un = piece.w ? piece.unten : [piece[1]];
    const cells = [];
    for (let i = 0; i < w; i++) { if (ob[i]) cells.push([x + i, row, 2, ob[i]]); if (un && un[i]) cells.push([x + i, row + 1, 2, un[i]]); }
    return this.tryPut(cells, { tag, look, access, deko, feuer });
  }
  low(x, y, id, opts = {}) { if (!this.isFloor(x, y)) return false; return this.tryPut([[x, y, 2, id]], { tag: 'Teil', ...opts }); }   // nur auf Boden, nie auf eine Front
  counter(x0, x1, y, kind, opts = {}) { const c = []; for (let x = x0; x <= x1; x++) c.push([x, y, 1, AT(kind)]); return this.tryPut(c, { tag: 'Theke', ...opts }); }
  rug(x0, y0, w, h, kind) {       // Ebene 0, nur auf Boden (nie Front, Treppe, struct), aendert keine Begehbarkeit
    // Teppiche beruehren sich nie (auch nicht schraeg), sonst verschmelzen sie zu einer Form; notfalls eine Reihe/Spalte kuerzer
    const fits = (x0, y0, w, h) => {
      if (w < 1 || h < 1) return false;
      for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
        if (!this.isFloor(x, y) || this.struct.has(K(x, y)) || this.doorZone(x, y)) return false;
        if (kindOf(this.get(x, y, 0)) !== this.floorKind(x, y)) return false;                 // schon Teppich
      }
      for (let y = y0 - 1; y <= y0 + h; y++) for (let x = x0 - 1; x <= x0 + w; x++) {
        if (x >= x0 && x < x0 + w && y >= y0 && y < y0 + h) continue;
        if (x < 0 || y < 0 || x >= this.W || y >= this.H || !this.isFloor(x, y)) continue;
        if (kindOf(this.get(x, y, 0)) !== this.floorKind(x, y)) return false;                 // Nachbar ist Teppich oder Becken
      }
      return true;
    };
    const mw = Math.min(w, 2), mh = Math.min(h, 2);
    const cand = [[x0, y0, w, h], [x0 + 1, y0, w - 1, h], [x0, y0, w - 1, h], [x0, y0 + 1, w, h - 1], [x0, y0, w, h - 1],
      [x0 + 1, y0, w - 2, h], [x0, y0 + 1, w, h - 2], [x0 + 1, y0 + 1, w - 1, h - 1], [x0, y0, w - 1, h - 1], [x0 + 1, y0, w - 1, h - 1], [x0, y0 + 1, w - 1, h - 1]]
      .filter(([, , cw, ch]) => cw >= mw && ch >= mh);
    const c = cand.find(r => fits(...r));
    if (!c) return false;
    [x0, y0, w, h] = c;
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) this.set(x, y, 0, AT(kind));
    this.log.push(`Teppich ${kind} ${x0},${y0} ${w}x${h}`);
    return true;
  }
  floorKind(x, y) { return this.t(x, y) === 'O' && this._oFloor ? this._oFloor[K(x, y)] : (this.hull.floor.a5 ? -1 : this.hull.floor); }
  window(x, piece, { row = 1 } = {}) {        // nur Nordwand y=1/2, beide Zellen frei; nie auf einer Galeriefront
    if (row !== 1 || !this.isFace(x, 1) || !this.isFace(x, 2)) return false;
    return this.tryPut([[x, 1, 2, piece[0]], [x, 2, 2, piece[1]]], { tag: 'Fenster' });
  }
  lowerFaceRow(y) { if (y === 2) return true; return this.zones.galleries.some(g => g.face.length && g.face[g.face.length - 1] === y); }
  wallDeco(x, y, id, { look = null, tag = 'Wanddeko' } = {}) {
    if (!this.isFace(x, y)) return false;
    if (look && !this.lowerFaceRow(y)) look = null;            // untersuchbar nur auf der unteren Frontreihe
    return this.tryPut([[x, y, 2, id]], { tag, look });
  }
  // Licht-/Tier-Ereignis vormerken; auf Boden immer als Hindernis
  addDeko(x, y, name, { image = null } = {}) {
    const L = LIGHTS[name] || {}, d = { x, y, name, image: image || { name: L.name, index: L.index, dir: L.dir, pattern: L.pattern ?? 1 }, anim: L.anim !== false };
    if (this.isFloor(x, y) && !this.used.has(K(x, y))) return this.tryPut([], { block: [{ x, y }], deko: [d], tag: 'Deko ' + name });
    if (this.deko.some(o => o.x === x && o.y === y)) return false;
    if (this.isFace(x, y)) { if (this.wall.has(K(x, y))) return false; this.wall.add(K(x, y)); }
    this.deko.push(d); return true;
  }
  // Feuerstelle: Flammenbild auf der (gesperrten) Kaminzelle, Anker fuer klang.mjs, Untersuchen-Kandidat mit Ansprechfeld darunter
  fire(x, y, { name = 'kaminfeuer', look = 'kamin', talk = { x, y: y + 1 } } = {}) {
    const L = LIGHTS[name];
    if (this.deko.some(o => o.x === x && o.y === y)) return false;
    this.deko.push({ x, y, name, image: { name: L.name, index: L.index, dir: L.dir, pattern: 1 }, anim: true, feuer: true });
    if (this.feuer.length < 2) this.feuer.push([x, y]);
    if (look && talk) { this.looks.push({ x, y, key: look, talk, fire: true }); if (this.isFloor(talk.x, talk.y) && !this.used.has(K(talk.x, talk.y))) this.reserve(talk.x, talk.y, 'Feuer'); }
    return true;
  }
  // ---------- Galerie und Podest (verifiziertes RTP-Muster) ----------
  gallery(o) {   // o = { x0, x1, y0, depth = 4, faceRows = 2, floor, face, stairs: [l,m,r], rail, posts = true, frontRail = true, side = null|'west'|'ost', stairX: [sx…], typ }
    const depth = o.depth ?? 4, faceRows = o.faceRows ?? 2, posts = o.posts ?? true, frontRail = o.frontRail ?? true;
    const edge = o.y0 + depth - 1, face = [...Array(faceRows)].map((_, i) => edge + 1 + i), foot = edge + faceRows + 1;
    this._oFloor ||= {};
    for (let y = o.y0; y <= edge; y++) for (let x = o.x0; x <= o.x1; x++) { this.set(x, y, 0, AT(o.floor)); this.setT(x, y, 'O'); this._oFloor[K(x, y)] = o.floor; }
    for (const y of face) for (let x = o.x0; x <= o.x1; x++) { this.set(x, y, 0, AT(o.face)); this.setT(x, y, 'F'); this.struct.add(K(x, y)); }
    const R = o.rail;
    for (const sx of o.stairX) {
      for (const y of [...face, foot]) for (let i = 0; i < 3; i++) { this.set(sx + i, y, 0, A5(o.stairs[i])); this.setT(sx + i, y, 'S'); this.struct.add(K(sx + i, y)); }
      if (posts) [edge, ...face, foot].forEach((y, j, a) => { const p = j === 0 ? 0 : j === a.length - 1 ? 2 : 1;
        this.set(sx, y, 3, R.postL[p]); this.set(sx + 2, y, 3, R.postR[p]); this.struct.add(K(sx, y)); this.struct.add(K(sx + 2, y)); });
      this.reserve(sx + 1, edge - 1, 'Treppe oben'); this.reserve(sx + 1, foot + 1, 'Treppe unten');
      (posts ? [1] : [0, 1, 2]).forEach(i => { this.reserve(sx + i, edge, 'Treppenkopf'); this.struct.add(K(sx + i, edge)); });
    }
    const onStair = x => o.stairX.some(sx => x >= sx && x <= sx + 2);
    if (frontRail) for (let x = o.x0; x <= o.x1; x++) if (!onStair(x)) { this.set(x, edge, 3, R.M); this.struct.add(K(x, edge)); }
    if (o.side) {
      const x = o.side === 'ost' ? o.x1 : o.x0, post = o.side === 'ost' ? R.postR : R.postL, end = o.side === 'ost' ? R.R : R.L;
      for (let y = o.y0; y <= edge; y++) { this.set(x, y, 3, y === o.y0 ? post[0] : y < edge ? post[1] : (frontRail ? end : post[2])); this.struct.add(K(x, y)); }
    }
    const g = { x0: o.x0, x1: o.x1, y0: o.y0, edge, face, foot, stairs: o.stairX.slice(), typ: o.typ || 'galerie', side: o.side || null, posts, frontRail };
    this.zones.galleries.push(g);
    return g;
  }
  // ---------- Zusammenfassung ----------
  cellsWithObj() { const s = new Set(); for (let y = 0; y < this.H; y++) for (let x = 0; x < this.W; x++) if (this.hasObj(x, y) || this.blockers.has(K(x, y))) s.add(K(x, y)); return s; }
}

// Gemeinsame Kennzahlen fuer Plan.finish und check_innen: groesstes leeres Quadrat, Anteil objektfreier Mitte, Nordwand
export function kennzahlen({ W, H, data, typ, doorX, events = [], zone = null, flagsArr = flags() }) {
  const get = (x, y, z) => data[(z * H + y) * W + x];
  const ev = new Set(events.filter(e => e.bild).map(e => K(e.x, e.y)));
  const isFloor = (x, y) => typ ? (typ[y * W + x] === 'G' || typ[y * W + x] === 'O') : (() => { const id = get(x, y, 0); const k = kindOf(id); return (k >= 16 && k < 48) || (id >= 2048 && k < 16) || (id >= 1536 && id < 2048 && !(id >= 1536 + 64 && id < 1536 + 88)); })();   // A1-Becken zaehlt als Boden mit Objekt
  const obj = (x, y) => !!(get(x, y, 2) || get(x, y, 3) || isTischA2(get(x, y, 1)) || ev.has(K(x, y)) || (get(x, y, 0) >= 2048 && kindOf(get(x, y, 0)) < 16));   // A1-Becken zaehlt als Objekt
  const door = (x, y) => x === doorX && y >= H - 3;
  // leeres Quadrat: begehbarer Boden ohne Objekt, Tuergang ausgenommen; nur innerhalb der Zone (Gasthaus: Erdgeschoss)
  const inZone = (x, y) => !zone || (x >= zone.x0 && x <= zone.x1 && y >= zone.y0 && y <= zone.y1);
  const leer = (x, y) => x >= 0 && y >= 0 && x < W && y < H && inZone(x, y) && isFloor(x, y) && !obj(x, y) && !door(x, y);
  let maxSq = 0, wo = null;
  const sq = new Array(W * H).fill(0);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!leer(x, y)) { sq[y * W + x] = 0; continue; }
    const v = (x && y) ? 1 + Math.min(sq[(y - 1) * W + x], sq[y * W + x - 1], sq[(y - 1) * W + x - 1]) : 1;
    sq[y * W + x] = v; if (v > maxSq) { maxSq = v; wo = { x: x - v + 1, y: y - v + 1 }; }
  }
  const mz = zone || { x0: 3, x1: W - 4, y0: 4, y1: H - 3 };
  let n = 0, f = 0;
  for (let y = mz.y0; y <= mz.y1; y++) for (let x = mz.x0; x <= mz.x1; x++) { if (!isFloor(x, y) || door(x, y)) continue; n++; if (!obj(x, y)) f++; }
  let wb = 0, wn = 0;
  for (let x = 1; x < W - 1; x++) { wn++; if ([1, 2].some(y => get(x, y, 2) || get(x, y, 3) || ev.has(K(x, y))) || obj(x, 3)) wb++; }
  return { maxSq, wo, center: n ? f / n : 0, wall: wn ? wb / wn : 0, leer, obj };
}
