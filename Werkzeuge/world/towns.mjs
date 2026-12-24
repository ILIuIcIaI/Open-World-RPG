// Doerfer: werden in die Gesamtkarte gemalt (nahtlos, ohne eigene Aussenkarte). Innenraeume als eigene Karten.
import { pruneFinds, tiereAufBoden } from './town_cozy.mjs';
import { A, B, C, A5, rng, emptyMap } from './lib.mjs';
import { tiles } from './mcp.mjs';
import { buildInterior, resetInteriors } from './interiors.mjs';
import { finishRooms } from './interior_events.mjs';
import * as E from './events.mjs';
import { R, K, COLS } from './worldgen.mjs';
import { TOWN_SCRIPTS } from './town_plans.mjs';
import { terrasse, terrasseNach, ortKanten, ortRettung } from './tiefe_orte.mjs';   // --- Tiefe (Punkt 3), Orte ---

let nextMapId = 31;
export const interiorIndex = []; // {id, name, town, type, variant}

// Weltkoordinate (Gesamtkarte) -> Teilkarte + lokale Koordinate
export function chunkPos(mx, my) {
  const cx = Math.min(COLS - 1, Math.floor((mx - R) / K)), cy = Math.min(COLS - 1, Math.floor((my - R) / K));
  return { mapId: 1 + cy * COLS + cx, x: mx - cx * K, y: my - cy * K };
}

export class TownPainter {
  constructor(ctx, maps, town, style) {
    this.ctx = ctx; this.maps = maps; this.t = town; this.st = style; this.w = ctx.w;
    this.ox = town.mx; this.oy = town.my;       // lokale (0,0) = Ortsmitte
    this.r = rng(town.mx * 31 + town.my);
    this.occupied = new Set(); this.doorSteps = new Set();
    // Torgang der Gehege (town_cozy.mjs pen): Tor, Feld davor und die Innenspalte dahinter bleiben frei begehbar
    // (Kleinigkeiten vor dem Release, 15.12.2026: Baumstamm, Figur oder Laterne darin sperrte Gärten und Hühnerhöfe)
    this.torGang = new Set(); this.tore = [];
    this.versetzt = [];   // [altes Feld, neues Feld] je Platzwahl (spot), die der Torgang verschoben hat
  }
  i(x, y) { return (this.oy + y) * this.w.w + this.ox + x; }
  g(x, y, z) { return this.w.get(this.ox + x, this.oy + y, z); }
  s(x, y, z, id) { this.w.set(this.ox + x, this.oy + y, z, id); }
  mark(x, y) { const i = this.i(x, y); this.ctx.OCC[i] = 1; this.occupied.add(x + ',' + y); }
  isFree(x, y) { return !this.occupied.has(x + ',' + y) && !this.ctx.WALLK[this.i(x, y)] && this.w.L[0][this.i(x, y)] < 4352 + 0 || false; }
  // Flaeche frei raeumen (Objekte und Wege weg, Boden bleibt)
  clear(rad) {
    for (let y = -rad - 2; y <= rad + 2; y++) for (let x = -rad - 2; x <= rad + 2; x++) {
      const i = this.i(x, y); if (!this.ctx.TOWN[i]) continue;
      this.s(x, y, 2, 0); this.s(x, y, 3, 0); this.ctx.OCC[i] = 0;
      const g1 = this.g(x, y, 1); if (g1 >= 2048 && [17, 18, 34, 41, 42, 43, 36, 23, 39, 20, 31, 47, 44].includes(tiles.autotileKind(g1))) this.s(x, y, 1, 0);
      this.ctx.ROAD[i] = 0;
    }
  }
  ground(x, y, kind) { if (this.wet(x, y) || this.occupied.has(x + ',' + y) || this.ctx.WALLK[this.i(x, y)] || this.ctx.ROAD[this.i(x, y)] === 3) return; this.s(x, y, 1, A(kind)); this.ctx.ROAD[this.i(x, y)] = 1; }
  lane(x0, y0, x1, y1, width = 2, kind = this.st.lane) {
    // Weg mit leichtem Schwung (L-Form, Ecke abgerundet)
    const pts = [];
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let k = 0; k <= steps; k++) { const f = steps ? k / steps : 0; pts.push([Math.round(x0 + (x1 - x0) * f), Math.round(y0 + (y1 - y0) * f)]); }
    for (const [x, y] of pts) for (let a = 0; a < width; a++) for (let b = 0; b < width; b++) this.ground(x + a, y + b, kind);
  }
  path(points, width = 2, kind = this.st.lane) { for (let k = 0; k < points.length - 1; k++) this.lane(...points[k], ...points[k + 1], width, kind); }
  plaza(cx, cy, rx, ry, kind = this.st.plaza) {
    for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x * x) / (rx * rx) + (y * y) / (ry * ry) <= 1.05) this.ground(cx + x, cy + y, kind);
  }
  rectGround(x0, y0, w, h, kind) { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) this.ground(x, y, kind); }
  obj(x, y, id, block = true, z = 2) { if (this.g(x, y, z)) z = 3; this.s(x, y, z, id); if (block) this.mark(x, y); }
  // Torgang (town_cozy.mjs pen): Trifft etwas Sperrendes ihn, entfaellt es; seine sperrenden Felder bleiben fuer die weitere
  // Planung belegt wie bisher, so verschieben sich Zufall und uebrige Ortsgestaltung nicht (Kleinigkeiten vor dem Release)
  imTorGang(x, y, felder) { return felder.some(([a, b]) => this.torGang.has((x + a) + ',' + (y + b))); }
  torFrei(was, x, y, sperrend) { for (const [a, b] of sperrend) this.mark(x + a, y + b); (this.torLog ||= []).push(`${was} ${x},${y}`); }
  baumAus(x, y, krone, stamm) { if (this.imTorGang(x, y, [[0, 0], [0, 1]])) return this.torFrei('Baum', x, y, [[0, 1]]); this.obj(x, y, B(krone), false); this.obj(x, y + 1, B(stamm)); }   // Palme, Tanne
  tree(x, y, big = true) { // Krone (x,y), Stamm darunter
    const stamm = big ? [[0, 1], [1, 1]] : [[0, 1]];
    if (this.imTorGang(x, y, [[0, 0], ...(big ? [[1, 0]] : []), ...stamm])) return this.torFrei('Baum', x, y, stamm);
    if (big) { this.obj(x, y, B(112), false, this.g(x, y, 2) ? 3 : 2); this.obj(x + 1, y, B(113), false, this.g(x + 1, y, 2) ? 3 : 2); this.obj(x, y + 1, B(120)); this.obj(x + 1, y + 1, B(121)); }
    else { this.obj(x, y, B(93), false); this.obj(x, y + 1, B(101)); }
  }
  fence(x0, y0, w, h, gaps = []) { // Holzzaun (A2 22) als Rahmen, Luecken als [x,y]
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
      if (!(x === x0 || x === x0 + w - 1 || y === y0 || y === y0 + h - 1)) continue;
      if (gaps.some(([gx, gy]) => gx === x && gy === y)) continue;
      this.s(x, y, 1, A(this.st.fence || 22)); this.mark(x, y);
    }
  }
  field(x0, y0, w, h, crops = [108, 109, 110, 111]) {
    this.warnWet('Feld', x0, y0, w, h);
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { this.s(x, y, 1, A(17)); if ((y - y0) % 2 === 0) this.obj(x, y, B(crops[Math.floor(((x - x0) / 3) + (y - y0)) % crops.length]), false); }
  }
  flowers(x0, y0, w, h, p = 0.5) { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (this.r() < p && !this.g(x, y, 2)) this.obj(x, y, B([96, 97, 98, 99][Math.floor(this.r() * 4)]), false); }
  water(x0, y0, w, h, kind = 0) {
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
      const ex = (x - x0 - (w - 1) / 2) / (w / 2), ey = (y - y0 - (h - 1) / 2) / (h / 2);
      if (ex * ex + ey * ey <= 1) { this.s(x, y, 0, A(kind)); this.s(x, y, 1, 0); this.mark(x, y); }
    }
  }
  // Haus von aussen + Innenraum + Tuer-Events. type: home/inn/shop/smith/elder/chapel
  wet(x, y) { const g = this.g(x, y, 0); return g >= 2048 && g < 2816; }
  warnWet(what, x0, y0, w, h) {
    if (this.noWetWarn) return false; for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (this.wet(x, y)) { console.log(`  WARNUNG ${this.t.name}: ${what} bei ${x},${y} liegt auf Wasser`); return true; } return false; }
  // key: Schluessel des Gebaeudes aus dem Ortsplan (z. B. 'inn', 'farmE'), fuer Klang-Ausnahmen in klang.mjs
  house({ x, y, w, roof = 3, roofKind = this.st.roof, wallKind = this.st.wall, door = Math.floor(w / 2), type = 'home', name = 'Haus', sign = 0, windows = true, interior = true, locked = null, key = null, theme = null }) {
    const wallY = y + roof;
    this.warnWet(name, x, y, w, roof + 3);
    for (let yy = y; yy < y + roof + 2; yy++) for (let xx = x; xx < x + w; xx++) {
      this.s(xx, yy, 0, A(yy < wallY ? roofKind : wallKind)); this.s(xx, yy, 1, 0); this.s(xx, yy, 2, 0); this.s(xx, yy, 3, 0); this.mark(xx, yy);
    }
    const dx = x + door, dy = wallY + 1;
    this.s(dx, dy, 2, B(this.st.door || 46));
    if (sign) this.s(dx, wallY, 2, B(sign));
    if (windows) for (const wx of [x + 1, x + w - 2, x + door - 2, x + door + 2]) if (wx > x && wx < x + w - 1 && Math.abs(wx - dx) >= 2) this.s(wx, dy, 2, B(this.st.window || 33));
    // Vorplatz
    this.ground(dx, dy + 1, this.st.lane);
    const H = { x: dx, y: dy, outX: dx, outY: dy + 1, name, type };
    this.doorSteps.add(dx + ',' + (dy + 1));
    if (interior) {
      const id = nextMapId++;
      // gemuetliche Innenraeume (v0.2 Punkt 4): Rezept nach Typ, Volk, Ort und Name; theme = Angebot des Bewohners (furnish.peek)
      const room = buildInterior({ type, style: this.st.inside, name, town: this.t.name, key, outerW: w, theme });
      for (const p of room.problems) { console.log(`  FEHLER Innenraum ${this.t.name}: ${name}: ${p}`); process.exitCode = 1; }
      const map = emptyMap({ width: room.width, height: room.height, data: room.data, tilesetId: 3, displayName: name, note: room.note });
      const out = chunkPos(this.ox + dx, this.oy + dy + 1);
      map.events.push(null);
      map.events = [null];
      const exitEv = E.door(room.exit.x, room.exit.y, out.mapId, out.x, out.y, 2, 'Ausgang');
      this.addMapEvent(map, exitEv);
      this.maps[id] = { map, name: `${this.t.name}: ${name}`, parentId: 0 };
      interiorIndex.push({ id, name, town: this.t.name, type, variant: room.variant });
      H.mapId = id; H.room = room; H.map = map;
      (this.rooms ||= []).push(H);
      // fuer klang.mjs: Innenraum, Ort, Typ und das Feld vor der Tuer (Gesamtkarten-Koordinaten)
      (this.ctx.klangHaeuser ||= []).push({ mapId: id, ort: this.t.name, typ: type, key, name, tuer: { x: this.ox + dx, y: this.oy + dy + 1 }, feuer: room.feuer });
      // Tuer aussen: Anstossen = hinein
      const list = locked ? locked : [E.se('Open1', 70), E.transfer(id, room.entry.x, room.entry.y, 8)];
      this.worldEvent(dx, dy, E.ev(0, 0, name + ' Tür', E.page({ trigger: 1, priority: 1, list })));
    }
    return H;
  }
  // Freie Dorfwiese beleben: Blumen, Bueschel, Steine; an Hauswaenden Faesser/Kisten/Toepfe
  decorate(rad) {
    const near = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const g = this.g(x + a, y + b, 0); return g >= 4352 && g < 5888; });
    const style = this.st.inside;
    const flowers = style === 'sand' ? [175, 187, 188] : style === 'nord' ? [152, 153, 163] : style === 'moor' ? [91, 187, 170] : [96, 97, 98, 99, 186];
    const pots = style === 'nord' ? [144, 149, 164] : [77, 80, 81, 116];   // nord: Kasten, Fass, Stamm im Schnee (kein Brunnen 147, kein Grabstein 151)
    for (let y = -rad; y <= rad; y++) for (let x = -rad; x <= rad; x++) {
      const i = this.i(x, y); if (!this.ctx.TOWN[i] || this.ctx.OCC[i] || this.ctx.ROAD[i]) continue;
      if (this.g(x, y, 1) || this.g(x, y, 2) || this.wet(x, y)) continue;
      const g0 = this.g(x, y, 0); if (g0 >= 4352) continue;
      const lanes = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => this.ctx.ROAD[this.i(x + a, y + b)]);
      const r = this.r();
      if (near(x, y) && !lanes && r < 0.3) { const id = B(pots[Math.floor(this.r() * pots.length)]); if (this.imTorGang(x, y, [[0, 0]])) this.torFrei('Topf', x, y, [[0, 0]]); else this.obj(x, y, id); }
      else if (lanes && r < 0.06) this.obj(x, y, B(flowers[Math.floor(this.r() * flowers.length)]), false);
      else if (!lanes && r < 0.07) this.obj(x, y, B(flowers[Math.floor(this.r() * flowers.length)]), false);
      else if (!lanes && r < 0.09) this.obj(x, y, B([88, 89, 90, 107][Math.floor(this.r() * 4)]), false);
      else if (!lanes && r < 0.105 && style !== 'sand' && style !== 'nord' && this.landOk(x, y + 1) && !this.ctx.ROAD[this.i(x, y + 1)] && !this.g(x, y + 1, 2)) this.tree(x, y, false);
      else if (!lanes && r < 0.115) { const id = B([95, 92][Math.floor(this.r() * 2)]); if (this.imTorGang(x, y, [[0, 0]])) this.torFrei('Busch', x, y, [[0, 0]]); else this.obj(x, y, id); }
    }
  }
  // ---------- automatische Platzwahl ----------
  landOk(x, y) { const i = this.i(x, y); return this.ctx.TOWN[i] && !this.wet(x, y) && !this.occupied.has(x + ',' + y) && !this.ctx.WALLK[i] && this.ctx.L[i] === this.t.level && !(this.g(x, y, 0) >= 4352 && this.g(x, y, 0) < 5888); }
  fits(x, y, w, h, m = 1) { for (let yy = y - m; yy < y + h + m + 1; yy++) for (let xx = x - m; xx < x + w + m; xx++) if (!this.landOk(xx, yy) || this.ctx.ROAD[this.i(xx, yy)] && yy < y + h) return false; return true; }
  findSpot(dx, dy, w, h, m = 1, maxR = 26) {
    for (let rad = 0; rad <= maxR; rad++) for (let a = 0; a < Math.max(1, rad * 8); a++) {
      const x = Math.round(dx + Math.cos(a / Math.max(1, rad * 8) * Math.PI * 2) * rad), y = Math.round(dy + Math.sin(a / Math.max(1, rad * 8) * Math.PI * 2) * rad);
      if (Math.hypot(x + w / 2, y + h / 2) > this.t.r - 3) continue;
      if (this.fits(x, y, w, h, m)) return [x, y];
    }
    return null;
  }
  garden(H, side = 1) { // kleiner eingezaeunter Garten neben dem Haus
    const gw = 4, gh = 3; const x0 = side > 0 ? H.x + 3 : H.x - 3 - gw + 1, y0 = H.y - 2;
    for (let y = y0 - 1; y <= y0 + gh; y++) for (let x = x0 - 1; x <= x0 + gw; x++) if (!this.landOk(x, y) || this.ctx.ROAD[this.i(x, y)]) return false;
    this.fence(x0 - 1, y0 - 1, gw + 2, gh + 2, [[side > 0 ? x0 - 1 : x0 + gw, y0 + 1]]);
    for (let y = y0; y < y0 + gh; y++) for (let x = x0; x < x0 + gw; x++) { this.s(x, y, 1, A(17)); if ((y - y0) % 2 === 0) this.obj(x, y, B([108, 109, 110, 111][(x + y) & 3]), false); }
    return true;
  }
  autoHouse(spec) {
    const h = (spec.roof || 3) + 2;
    const p = this.findSpot(spec.at[0] - Math.floor(spec.w / 2), spec.at[1] - h, spec.w, h);
    if (!p) { console.log(`  WARNUNG ${this.t.name}: kein Platz fuer ${spec.name}`); return null; }
    const H = this.house({ ...spec, x: p[0], y: p[1] });
    this.linkToLanes(H.outX, H.outY);
    return H;
  }
  isLaneCell(x, y) { const g = this.g(x, y, 1); return g >= 2048 && [this.st.lane, this.st.plaza].includes(tiles.autotileKind(g)); }
  linkToLanes(sx, sy, width = 2) {
    const prev = new Map([[sx + ',' + sy, null]]); const q = [[sx, sy]]; let hit = null;
    while (q.length && !hit) {
      const [x, y] = q.shift();
      for (const [a, b] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) {
        const nx = x + a, ny = y + b, k = nx + ',' + ny; if (prev.has(k)) continue;
        const i = this.i(nx, ny); if (!this.ctx.TOWN[i] || this.occupied.has(k) || this.wet(nx, ny) || this.ctx.WALLK[i] || this.ctx.L[i] !== this.ctx.L[this.i(sx, sy)]) continue;
        prev.set(k, x + ',' + y);
        if (this.isLaneCell(nx, ny) && (nx !== sx || ny !== sy)) { hit = k; break; }
        q.push([nx, ny]);
      }
    }
    for (let k = hit ? prev.get(hit) : null; k; k = prev.get(k)) { const [x, y] = k.split(',').map(Number); this.ground(x, y, this.st.lane); if (width > 1 && !this.occupied.has((x + 1) + ',' + y) && this.landOk(x + 1, y)) this.ground(x + 1, y, this.st.lane); }
  }
  spot(dx, dy) { // freies begehbares Feld nahe (dx,dy) fuer NPCs - zuerst neben den Wegen (schmale Wege nicht verstellen), dann auch auf Wegen
    let alt = null;   // Feld, das die Suche ohne die Torgang-Regel gewaehlt haette (fuer pruneFinds: Ereignis-IDs alter Spielstaende)
    for (const onRoad of [false, true]) for (let rad = 0; rad < 14; rad++) for (let a = 0; a < Math.max(1, rad * 8); a++) {
      const x = Math.round(dx + Math.cos(a / Math.max(1, rad * 8) * Math.PI * 2) * rad), y = Math.round(dy + Math.sin(a / Math.max(1, rad * 8) * Math.PI * 2) * rad);
      if ((onRoad || !this.ctx.ROAD[this.i(x, y)]) && this.landOk(x, y) && ![[0, 0], [1, 0], [-1, 0], [0, 1], [0, 2]].some(([a, b]) => this.doorSteps.has((x + a) + ',' + (y - b))) && !this.g(x, y, 2) && !this.w.events.some(e => e.x === this.ox + x && e.y === this.oy + y)) {
        if (!this.torGang.has(x + ',' + y)) { if (alt) this.versetzt.push([alt, [x, y]]); return [x, y]; }
        alt ||= [x, y];
      }
    }
    if (alt) this.versetzt.push([alt, [dx, dy]]);
    return [dx, dy];
  }
  npcAt(dx, dy, name, img, lines, opts) { const [x, y] = this.spot(dx, dy); return this.npc(x, y, name, img, lines, opts); }
  // Richtung zum Meer/Wasser (fuer Stege): liefert [dx,dy] der naechsten Wasserzelle
  nearestWater(maxR = 40) { for (let rad = 1; rad < maxR; rad++) for (let a = 0; a < rad * 8; a++) { const x = Math.round(Math.cos(a / (rad * 8) * Math.PI * 2) * rad), y = Math.round(Math.sin(a / (rad * 8) * Math.PI * 2) * rad); if (this.wet(x, y)) return [x, y]; } return null; }
  // Steg aus Holzdielen (A2 43 auf Ebene 1) vom Ufer ins Wasser, liefert Ende
  pier(len = 8) {
    const wpos = this.nearestWater(); if (!wpos) return null;
    const [wx, wy] = wpos, ad = Math.abs(wx) > Math.abs(wy) ? [Math.sign(wx), 0] : [0, Math.sign(wy)];
    let x = wx - ad[0], y = wy - ad[1];             // letztes Landfeld
    const cells = [];
    for (let k = 0; k <= len; k++) { const xx = x + ad[0] * k, yy = y + ad[1] * k; for (const o of [0, 1]) { const px = xx + (ad[1] ? o : 0), py = yy + (ad[0] ? o : 0); this.s(px, py, 1, A(43)); cells.push([px, py]); } }
    this.linkToLanes(x, y);
    return { end: [x + ad[0] * len, y + ad[1] * len], dir: ad, beyond: [x + ad[0] * (len + 1), y + ad[1] * (len + 1)] };
  }
  // Klangquelle fuer klang.mjs merken (lokale Ortskoordinaten -> Gesamtkarte), z. B. 'teich', 'quelle'
  quelle(art, x, y) { (this.ctx.klangQuellen ||= []).push({ art, x: this.ox + x, y: this.oy + y }); }
  addMapEvent(map, e) { e.id = map.events.length; map.events.push(e); return e.id; }
  worldEvent(x, y, e) { e.x = this.ox + x; e.y = this.oy + y; this.w.events.push(e); this.mark(x, y); return e; }
  npc(x, y, name, img, lines, opts = {}) { return this.worldEvent(x, y, E.npc(0, 0, name, img, lines, opts)); }
  roomNpc(H, spot, name, img, lines, opts = {}) {
    let p = H.room.spots[spot];
    if (!p) { console.log(`  WARNUNG ${this.t.name}: ${H.name}: Spot ${spot} fehlt, ${name} auf den Ausweichplatz`); p = H.room.spots.extra; delete H.room.spots.extra; }
    if (!p) { console.log(`  FEHLER Innenraum ${this.t.name}: ${H.name}: kein Platz fuer ${name}`); process.exitCode = 1; p = H.room.entry; }
    const e = E.npc(p.x, p.y, name, img, lines, { dir: p.dir ?? 2, ...opts }); return this.addMapEvent(H.map, e);
  }
  roomEvent(H, e) { return this.addMapEvent(H.map, e); }
  // Verbindet die Welt-Strassen am Ortsrand mit dem naechsten Dorfweg
  connectRoads(rad) {
    const { ctx } = this, Wd = this.w.w;
    const isLane = (x, y) => { const g = this.g(x, y, 1); return g >= 2048 && [this.st.lane, this.st.plaza].includes(tiles.autotileKind(g)) && this.ctx.TOWN[this.i(x, y)]; };
    const entries = [];
    for (let y = -rad - 8; y <= rad + 8; y++) for (let x = -rad - 8; x <= rad + 8; x++) {
      const i = this.i(x, y);
      if (ctx.TOWN[i] || !ctx.ROAD[i]) continue;
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => ctx.TOWN[this.i(x + a, y + b)])) entries.push([x, y]);
    }
    // je Einstieg Breitensuche bis zum naechsten Dorfweg, nur ueber freie Dorffelder
    const done = new Set();
    for (const [sx, sy] of entries) {
      const key = Math.round(sx / 4) + ',' + Math.round(sy / 4); if (done.has(key)) continue; done.add(key);
      const prev = new Map([[sx + ',' + sy, null]]); const q = [[sx, sy]]; let hit = null;
      while (q.length && !hit) {
        const [x, y] = q.shift();
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + a, ny = y + b, k = nx + ',' + ny; if (prev.has(k)) continue;
          const i = this.i(nx, ny); if (!ctx.TOWN[i] || this.occupied.has(k) || this.ctx.WALLK[i] || this.w.L[0][i] < 2816 || ctx.L[i] !== this.t.level) continue;
          prev.set(k, x + ',' + y);
          if (isLane(nx, ny)) { hit = k; break; }
          q.push([nx, ny]);
        }
      }
      for (let k = hit; k; k = prev.get(k)) { const [x, y] = k.split(',').map(Number); if (!isLane(x, y)) { this.ground(x, y, this.st.lane); if (!this.occupied.has((x + 1) + ',' + y)) this.ground(x + 1, y, this.st.lane); } }
    }
  }
}

export async function apply(ctx, maps) {
  nextMapId = 31;
  resetInteriors();
  for (const t of ctx.towns) {
    const script = TOWN_SCRIPTS[t.name];
    if (!script) continue;
    const P = new TownPainter(ctx, maps, t, script.style);
    P.clear(t.r);
    terrasse(P);   // Tiefe B1: Oberstadt (nur Orte aus TERRASSEN)
    script.build(P, E, ctx);
    terrasseNach(P);
    finishRooms(P);               // Innenraeume: Galerie-Truhe, Bruestung, Untersuchen, Deko, Tier (hinten angehaengt)
    P.connectRoads(t.r);
    P.decorate(t.r);
    if (script.dress) script.dress(P, E, ctx);   // dichtere Ausstattung einzelner Orte (town_dress.mjs), eigener Zufall
    if (P.torLog) console.log(`  ${t.name}: Torgang frei gehalten (entfallen): ${P.torLog.join('; ')}`);
    pruneFinds(P);
    tiereAufBoden(P);   // Nachbesserung 1: Tiere nie im Wasser (Moorwinkel), ohne Zufall und ohne andere Ereignisse zu verschieben
  }
}

// Tiefe (A2 in Orten): nach dem Formen Kantenschutz auf A4-Oberseiten in den Orten (tiefe_orte.mjs)
export function afterShape(ctx) {
  const k = ortKanten(ctx);
  if (k.n) console.log('  Tiefe Orte: Kantenschutz, ' + k.n + ' Kacheln entfernt (' + Object.entries(k.log).map(([id, n]) => id + ' ' + n + 'x').join(', ') + ')');
  const rett = ortRettung(ctx, K, R);
  if (rett.length) console.log('  Tiefe Orte: Feldrettung für alte Spielstände bei ' + rett.join('; '));
}
