// Gemuetliche, verwinkelte Doerfer (kuschelig): Haeuser dicht an dicht mit schmalen Gassen, angebaute Schuppen,
// gewundene Trampelpfade mit Rundwegen, begehbare Gaerten, Tiere, versteckte Funde in Faessern und Kisten,
// Baumkranz rundherum wie eine Lichtung im Wald.
import { A, B, valueNoise } from './lib.mjs';
import * as E0 from './events.mjs';
import { makeFurnisher } from './house_content.mjs';
import { terrasseSpaet } from './tiefe_orte.mjs';

const pickR = (r, a) => a[Math.floor(r() * a.length)];
import { anzahl, liegt } from './woerter.mjs';
import { makePass, loadFlags } from './reach.mjs';   // Tiere auf festem Boden (Nachbesserung 1)
import { TS_OUTSIDE } from './lib.mjs';
import { K as KERN, R as RAND } from './worldgen.mjs';   // Fundstücke: Mehrzahl in Fundmeldungen
const ITEM_NAME = { 1: 'Heiltrank', 2: 'Großer Heiltrank', 3: 'Manatrank', 4: 'Gegengift', 7: 'Rauchkugel', 8: 'Feuerbombe', 9: 'Wanderbrot' };
const LOOT = [{ item: 1 }, { gold: 30 }, { item: 9 }, { item: 3 }, { item: 4 }, { gold: 50 }, { item: 8 }, { item: 1, n: 2 }, { item: 7 }, { item: 2 }, { gold: 80 }];
// Ein Fund: einmal durchsuchen (Selbstschalter A), danach leer. FUND merkt sich die Beute, damit pruneFinds den Fund umlegen kann.
const FUND = new WeakMap();
function fundEreignis(L, where) {
  const give = L.gold ? E0.gold(L.gold) : E0.item(L.item, L.n || 1);
  const label = L.gold ? `${L.gold} Gold` : anzahl(L.n || 1, ITEM_NAME[L.item]);
  const e = E0.ev(0, 0, 'Fund', [
    E0.page({ priority: 1, list: [E0.se('Item3', 70), give, ...E0.text([`${where} ${liegt(L.n || 1)} \\C[3]${label}\\C[0]!`]), E0.setSelf('A')] }),
    E0.page({ priority: 1, conditions: { selfSwitchValid: true, selfSwitchCh: 'A' }, list: [] })
  ]);
  FUND.set(e, L);
  return e;
}
// Anfang der Fundmeldung nach der Kachel (Blatt B), auf der der Fund liegt. Vorher hiess alles ausser Fass, Kiste, Schnee-Heu und
// Schnee-Holz "Im Topf", auch Steine, Pilze, Schilf, Eimer und Heuballen (Zusammenfuehren 2).
const FUNDORT = { 77: 'Im Fass', 149: 'Im Fass', 116: 'In der Kiste', 117: 'In der Kiste', 124: 'In der Kiste', 125: 'In der Kiste', 126: 'In der Kiste',
  127: 'In der Kiste', 135: 'In der Kiste', 144: 'In der Kiste', 80: 'Im Topf', 133: 'Im Topf', 81: 'Im Eimer', 82: 'Im Eimer', 134: 'Im Eimer',
  184: 'Im Heu', 185: 'Im Heu', 106: 'Unter dem Holz', 162: 'Unter dem Holz', 164: 'Unter dem Holz', 100: 'Am Baumstamm', 92: 'Am Baumstumpf', 156: 'Am Baumstumpf',
  85: 'Im Holzgestell', 95: 'Unter dem Stein', 103: 'Unter dem Stein', 159: 'Unter dem Stein', 167: 'Unter dem Stein', 107: 'Zwischen den Kieseln',
  175: 'Zwischen den Kieseln', 170: 'Bei den Pilzen', 171: 'Bei den Pilzen', 87: 'Unter den Blättern', 90: 'Unter den Blättern', 91: 'Unter den Blättern',
  187: 'Im Schilf', 188: 'Unter dem Laub' };
const fundOrt = t => FUNDORT[t] || 'Gut versteckt';
// Behaelter, in die pruneFinds einen unerreichbaren Fund umlegt oder einen fehlenden nachlegt
const BEHAELTER = new Set([77, 149, 116, 117, 124, 125, 126, 127, 135, 144, 80, 133, 184, 185, 106, 162, 164]);

export function cozyTown(P, E, cfg) {
  const r = P.r, st = P.st, R0 = P.t.r - 4;
  const water = !!cfg.water;
  const pathKind = water ? 43 : st.lane;
  const noise = valueNoise(P.t.mx * 7 + P.t.my);
  const spread = Math.round(R0 * (cfg.spread ?? 0.55));   // Haeuser liegen innerhalb dieses Radius, aussen herum Wald
  P.noWetWarn = water;
  const B_ = {};
  // ---------- Untergrund (Pfahldorf: Wasser) ----------
  if (water) for (let y = -R0; y <= R0; y++) for (let x = -R0; x <= R0; x++) {
    const i = P.i(x, y); if (!P.ctx.TOWN[i] || Math.hypot(x, y * 1.1) + (noise(x / 5, y / 5) - 0.5) * 6 > R0 - 3) continue;
    if (Math.abs(x) < 3 && Math.abs(y) < 3) continue;
    P.s(x, y, 0, A(0)); P.s(x, y, 1, 0); P.s(x, y, 2, 0);
  }
  // ---------- Mitte ----------
  if (cfg.center) cfg.center(P);
  const free = (x, y, lv = P.t.level) => { const i = P.i(x, y); return P.ctx.TOWN[i] && !P.occupied.has(x + ',' + y) && !P.ctx.WALLK[i] && !P.ctx.ROAD[i] && P.ctx.L[i] === lv && !(P.g(x, y, 0) >= 4352 && P.g(x, y, 0) < 5888) && (water || !P.wet(x, y)); };
  // Haus (h Reihen hoch): 1 Feld Gasse an den Seiten und hinten, vorne 2 Reihen frei (Tuerplatz + Weg)
  const fits = (x, y, w, h, lv) => {
    for (let yy = y - 1; yy < y + h + 2; yy++) for (let xx = x - 1; xx < x + w + 1; xx++) if (!free(xx, yy, lv)) return false;
    return true;
  };
  const homes = cfg.homes || [];
  let homeIdx = 0;
  const built = [], sheds = [];
  const inRad = (x, y, w, h, rad) => Math.hypot(x + w / 2, (y + h / 2) * 1.05) <= rad;
  // Kandidat: meist direkt neben einem schon gebauten Haus (Gasse 1-2 Felder, leicht versetzt), sonst irgendwo im Radius
  const candidate = (w, h, rad) => {
    if (built.length && r() < (cfg.cluster ?? 0.75)) {
      const b = pickR(r, built), bh = b.roof + 2, k = r();
      if (k < 0.55) { const gap = r() < 0.65 ? 1 : 2; return [r() < 0.5 ? b.x + b.w + gap : b.x - gap - w, b.y + Math.floor(r() * 7) - 3]; }
      if (k < 0.8) return [b.x + Math.floor(r() * 7) - 3, b.y + bh + 2 + (r() < 0.5 ? 0 : 1)];
      return [b.x + Math.floor(r() * 7) - 3, b.y - h - 2 - (r() < 0.5 ? 0 : 1)];
    }
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * rad;
    return [Math.round(Math.cos(a) * d - w / 2), Math.round(Math.sin(a) * d * 0.95 - h / 2)];
  };
  const furnish = cfg.tier !== undefined ? makeFurnisher(P, E, { tier: cfg.tier, honey: cfg.honey }) : null, offers = [];
  const place = (spec, maxRad, obenOk = true) => {
    const oben = obenOk && !!P.terrasse && P.terrasse.oben.includes(spec.key);   // Tiefe B1: Platz nur auf der Terrasse (Oberstadt)
    for (let t = 0; t < 700; t++) {
      const w = spec.w, roof = spec.roof || (oben ? 3 : pickR(r, cfg.roofH || [2, 3, 3, 3, 4]));
      const [x, y] = oben ? P.terrasse.platz(w, roof + 2, t) : candidate(w, roof + 2, maxRad);
      if (oben ? !fits(x, y, w, roof + 2, P.terrasse.lv) : !inRad(x, y, w, roof + 2, maxRad) || !fits(x, y, w, roof + 2)) continue;
      const roofKind = spec.roofKind || pickR(r, cfg.roofs || [st.roof]), wallKind = spec.wallKind || pickR(r, cfg.walls || [st.wall]);
      const theme = furnish && (spec.type || 'home') === 'home' && spec.npc ? furnish.peek() : null;   // Einrichtung passend zum Angebot
      const H = P.house({ x, y, w, roof, door: spec.door ?? Math.floor(w / 2) + (r() < 0.4 ? (r() < 0.5 ? -1 : 1) : 0), roofKind,
        wallKind, type: spec.type || 'home', name: spec.name, sign: spec.sign || 0, windows: true, key: spec.key || null, theme });
      if (water) for (let yy = y - 1; yy <= y + roof + 2; yy++) for (let xx = x - 1; xx <= x + w; xx++) if (P.wet(xx, yy) && !(yy > y - 1 && yy < y + roof + 2 && xx >= x && xx < x + w)) P.s(xx, yy, 1, A(43));
      built.push({ H, x, y, w, roof, spec, roofKind, wallKind, oben });
      if (spec.key) B_[spec.key] = H;
      if (spec.npc) { if (furnish && (spec.type || 'home') === 'home') offers.push(furnish(H, spec)); else P.roomNpc(H, 'npc', spec.npc[0], spec.npc[1], spec.npc[2]); }
      return H;
    }
    if (oben) { console.log(`  WARNUNG ${P.t.name}: kein Platz fuer ${spec.name} auf der Terrasse, normale Platzierung`); return place(spec, maxRad, false); }
    return null;
  };
  for (const k of cfg.key) if (!place(k, 11 + (k.far || 0))) { if (!place(k, spread + 2)) console.log(`  WARNUNG ${P.t.name}: kein Platz fuer ${k.name}`); }
  for (let n = 0; n < (cfg.maxHomes ?? 10); n++) {
    const f = homes[homeIdx++ % Math.max(1, homes.length)] || { name: 'Wohnhaus' };
    place({ ...f, type: 'home', w: pickR(r, cfg.widths || [3, 4, 5, 5, 6]) }, spread);
  }
  terrasseSpaet(P, built);   // Tiefe C1: Terrasse erst nach den Haeusern (Lindenfeld), das Haus zieht hinauf; Haeuser bleiben gleich
  // ---------- Schuppen und Staelle (ohne Tuer), oft direkt angebaut ----------
  const shedAt = (x, y, w, roof, roofKind, wallKind) => {
    for (let yy = y; yy < y + roof + 2; yy++) for (let xx = x; xx < x + w; xx++) { P.s(xx, yy, 0, A(yy < y + roof ? roofKind : wallKind)); P.s(xx, yy, 1, 0); P.s(xx, yy, 2, 0); P.s(xx, yy, 3, 0); P.mark(xx, yy); }
    if (w >= 3 && r() < 0.6) P.s(x + 1 + Math.floor(r() * (w - 2)), y + roof + 1, 2, B(st.window || 33));
    sheds.push({ x, y, w, roof });
  };
  const nSheds = cfg.sheds ?? Math.round(built.length * 0.9);
  for (let n = 0; n < nSheds && !water; n++) {
    for (let t = 0; t < 120; t++) {
      const b = pickR(r, built), w = 2 + Math.floor(r() * 3), roof = 2;
      const rk = pickR(r, cfg.roofs || [st.roof]), wk = pickR(r, cfg.walls || [st.wall]);
      // angebaut nur an Wohnhaeuser und nur in anderer Farbe (sonst verschmelzen sie zu langen Reihen)
      const attached = !b.spec.key && rk !== b.roofKind && wk !== b.wallKind && r() < 0.45, right = r() < 0.5;
      const x = attached ? (right ? b.x + b.w : b.x - w) : (right ? b.x + b.w + 1 + Math.floor(r() * 3) : b.x - w - 1 - Math.floor(r() * 3));
      const y = attached ? b.y + b.roof - roof : b.y + b.roof - roof + Math.floor(r() * 3) - 1;
      let ok = true;
      for (let yy = y - (attached ? 0 : 1); yy < y + roof + 3 && ok; yy++) for (let xx = x - (attached ? 0 : 1); xx < x + w + (attached ? 0 : 1); xx++) {
        if (attached && (xx < x || xx >= x + w)) continue;
        if (!free(xx, yy)) { ok = false; break; }
      }
      if (ok && attached) { const ox = right ? x + w : x - 1; for (let yy = y - 1; yy < y + roof + 3; yy++) if (!free(ox, yy)) ok = false; }
      if (!ok || !inRad(x, y, w, roof + 2, spread + 2)) continue;
      shedAt(x, y, w, roof, rk, wk); break;
    }
  }
  // ---------- Trampelpfade: Tueren -> Mitte (Baum aus kuerzesten Verbindungen) + Rundwege, gewunden ----------
  const nodes = [{ x: 0, y: 0, main: true }, ...built.filter(b => !b.oben).map(b => ({ x: b.H.outX, y: b.H.outY, key: !!b.spec.key }))];
  if (P.terrasse) nodes.push({ x: P.terrasse.fuss[0], y: P.terrasse.fuss[1], key: true });   // Tiefe B1: Treppenfuss
  const inTree = [nodes[0]], rest = nodes.slice(1), edges = [];
  while (rest.length) { let best = null; for (const a of inTree) for (const b of rest) { const d = Math.hypot(a.x - b.x, a.y - b.y); if (!best || d < best.d) best = { a, b, d }; } edges.push(best); inTree.push(best.b); rest.splice(rest.indexOf(best.b), 1); }
  // Rundwege: zusaetzliche Verbindung zum zweitnaechsten Nachbarn (keine Sackgassen)
  for (const a of nodes.slice(1)) {
    if (r() > (cfg.loops ?? 0.5)) continue;
    const others = nodes.filter(b => b !== a && !edges.some(e => (e.a === a && e.b === b) || (e.a === b && e.b === a))).sort((p, q) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(a.x - q.x, a.y - q.y));
    if (others[0] && Math.hypot(a.x - others[0].x, a.y - others[0].y) < 16) edges.push({ a, b: others[0], loop: true });
  }
  if (P.terrasse) {   // Tiefe B1: Wegebaum der Oberstadt ab Treppenkopf
    const on = [{ x: P.terrasse.kopf[0], y: P.terrasse.kopf[1], main: true }, ...built.filter(b => b.oben).map(b => ({ x: b.H.outX, y: b.H.outY, key: true }))], inT = [on[0]], rest2 = on.slice(1);
    while (rest2.length) { let best = null; for (const a of inT) for (const b of rest2) { const d = Math.hypot(a.x - b.x, a.y - b.y); if (!best || d < best.d) best = { a, b, d }; } edges.push(best); inT.push(best.b); rest2.splice(rest2.indexOf(best.b), 1); }
  }
  const isPath = new Set();
  const route = (a, b, width) => {
    const key = (x, y) => x + ',' + y, open = [[0, a.x, a.y]], g = new Map([[key(a.x, a.y), 0]]), prev = new Map(), lvA = P.ctx.L[P.i(a.x, a.y)];
    let found = false;
    while (open.length) {
      open.sort((p, q) => p[0] - q[0]); const [, x, y] = open.shift();
      if (x === b.x && y === b.y) { found = true; break; }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, k = key(nx, ny); if (Math.abs(nx) > R0 + 2 || Math.abs(ny) > R0 + 2) continue;
        const i = P.i(nx, ny); if (!P.ctx.TOWN[i] || P.ctx.WALLK[i] || P.ctx.L[i] !== lvA) continue;
        if (P.occupied.has(k) && !(nx === b.x && ny === b.y)) continue;
        if (!water && P.wet(nx, ny)) continue;
        const c = isPath.has(k) || P.ctx.ROAD[i] ? 0.4 : 1 + noise(nx / 3, ny / 3) * 3.2;
        const ng = g.get(key(x, y)) + c;
        if (!g.has(k) || ng < g.get(k)) { g.set(k, ng); prev.set(k, key(x, y)); open.push([ng + Math.abs(nx - b.x) + Math.abs(ny - b.y), nx, ny]); }
      }
    }
    if (!found) return false;
    for (let k = key(b.x, b.y); k; k = prev.get(k)) {
      const [x, y] = k.split(',').map(Number);
      for (let wx = 0; wx < width; wx++) { const xx = x + wx; if (P.occupied.has(xx + ',' + y) && wx) continue; if (wx && !free(xx, y) && !isPath.has(xx + ',' + y)) continue; if (water) { if (!P.occupied.has(xx + ',' + y)) { P.s(xx, y, 1, A(43)); P.ctx.ROAD[P.i(xx, y)] = 1; } } else P.ground(xx, y, pathKind); isPath.add(xx + ',' + y); }
    }
    return true;
  };
  for (const e of edges) route(e.a, e.b, e.loop ? 1 : e.a.main || e.b.key ? 2 : 1);
  // Pfahldorf: Stege vom Dorf ans Ufer (zur naechsten Strasse und zum naechsten Land)
  if (water) {
    const causeway = pred => {
      const prev = new Map(), q = []; for (const k of isPath) { prev.set(k, null); q.push(k.split(',').map(Number)); }
      let hit = null;
      for (let h = 0; h < q.length && !hit; h++) { const [x, y] = q[h];
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + a, ny = y + b, k = nx + ',' + ny; if (prev.has(k) || Math.abs(nx) > R0 + 14 || Math.abs(ny) > R0 + 14) continue;
          const i = P.i(nx, ny); if (P.occupied.has(k) || P.ctx.WALLK[i] || P.ctx.L[i] !== P.t.level) continue;
          prev.set(k, x + ',' + y);
          if (!P.wet(nx, ny)) { if (pred(nx, ny)) { hit = k; break; } continue; }
          q.push([nx, ny]); } }
      if (!hit) return false;
      for (let k = prev.get(hit); k && !isPath.has(k); k = prev.get(k)) { const [x, y] = k.split(',').map(Number); P.s(x, y, 1, A(43)); P.ctx.ROAD[P.i(x, y)] = 1; isPath.add(k); }
      return true;
    };
    causeway((x, y) => P.ctx.ROAD[P.i(x, y)] && !P.ctx.TOWN[P.i(x, y)]);
    causeway(() => true);
  }
  P.connectRoads(P.t.r);
  const nearestPath = (x, y) => { let best = null, bd = 1e9; for (const k of isPath) { const [px, py] = k.split(',').map(Number), d = Math.abs(px - x) + Math.abs(py - y); if (P.ctx.L[P.i(px, py)] !== P.t.level) continue; if (d < bd) { bd = d; best = { x: px, y: py }; } } return best; };

  // ---------- kleine Events: Funde, Tiere ----------
  const tName = P.t.name; let lootIdx = (tName.length * 7) % LOOT.length, finds = 0;
  const maxFinds = cfg.finds ?? 6;
  const addFind = (x, y, where) => {
    if (finds >= maxFinds) return false;
    const L = LOOT[lootIdx++ % LOOT.length]; finds++;
    P.worldEvent(x, y, fundEreignis(L, where));
    return true;
  };
  const ANIMAL = {
    hund: { index: 0, speed: 3, list: [E0.se('Dog', 60), E0.balloon(0, 4), ...E0.text(['Wuff! Der Hund wedelt mit dem Schwanz.'])] },
    katze: { index: 1, speed: 2, list: [E0.se('Cat', 60), E0.balloon(0, 4), ...E0.text(['Miau. Die Katze schnurrt und streicht dir um die Beine.'])] },
    huhn: { index: 2, speed: 3, list: [E0.se('Chicken', 60), E0.balloon(0, 3), ...E0.text(['Gack, gack! Das Huhn pickt nach deinen Schuhen.'])] },
    pferd: { index: 3, speed: 2, list: [E0.se('Horse', 60), ...E0.text(['Das Pferd schnaubt zufrieden.'])] }
  };
  let catGift = false;
  // frei laufende Tiere (Hund, Katze ausserhalb von Gehegen) bleiben an ihrem Platz: umschauen und huepfen,
  // damit sie nie eine schmale Gasse oder einen Steg versperren
  const LEASH = [{ code: 24, parameters: [] }, { code: 15, parameters: [50] }, { code: 24, parameters: [] }, { code: 15, parameters: [80] }, { code: 14, parameters: [0, 0] }, { code: 15, parameters: [60] }];
  const animal = (x, y, kind, leash = false) => {
    const a = ANIMAL[kind], mv = leash ? { moveList: LEASH } : { move: 1 };
    const pages = [E.page({ image: { name: 'Nature', index: a.index, dir: 2 }, ...mv, speed: a.speed, freq: 3, list: a.list })];
    // die erste Katze im Ort bringt einmal ein Geschenk
    if (kind === 'katze' && !catGift) {
      catGift = true; const L = LOOT[(lootIdx + 3) % LOOT.length];
      const give = L.gold ? E.gold(L.gold) : E.item(L.item, L.n || 1), label = L.gold ? `${L.gold} Gold` : anzahl(L.n || 1, ITEM_NAME[L.item]);
      pages[0] = E.page({ image: { name: 'Nature', index: a.index, dir: 2 }, ...mv, speed: a.speed, freq: 3,
        list: [E0.se('Cat', 60), E0.balloon(0, 4), ...E0.text(['Miau! Die Katze legt dir etwas vor die Füße.']), E.se('Item3', 70), give, ...E0.text([`\\C[3]${label}\\C[0] erhalten!`]), E.setSelf('A')] });
      pages.push(E.page({ image: { name: 'Nature', index: a.index, dir: 2 }, ...mv, speed: a.speed, freq: 3, conditions: { selfSwitchValid: true, selfSwitchCh: 'A' }, list: a.list }));
    }
    P.worldEvent(x, y, E.ev(0, 0, 'Tier', pages));
    if (P.ctx.ROAD[P.i(x, y)]) { P.occupied.delete(x + ',' + y); P.ctx.OCC[P.i(x, y)] = 0; }   // Wege bleiben frei
  };
  const deco = cfg.deco || {};
  const fenceKind = cfg.fence || st.fence || 22;
  // eingezaeuntes Gehege/Garten, begehbar durch ein Tor; Tor wird an den naechsten Weg angeschlossen
  const pen = (gx, gy, gw, gh, fill) => {
    for (let yy = gy; yy < gy + gh + 2; yy++) for (let xx = gx; xx < gx + gw + 2; xx++) if (!free(xx, yy) || isPath.has(xx + ',' + yy)) return false;
    const gate = [gx + 1 + Math.floor(r() * gw), gy + gh + 1];
    if (!free(gate[0], gate[1] + 1)) return false;
    const inner = [];
    for (let yy = gy; yy < gy + gh + 2; yy++) for (let xx = gx; xx < gx + gw + 2; xx++) {
      const edge = yy === gy || yy === gy + gh + 1 || xx === gx || xx === gx + gw + 1;
      if (edge) { if (xx === gate[0] && yy === gate[1]) continue; P.s(xx, yy, 1, A(fenceKind)); P.mark(xx, yy); }
      else inner.push([xx, yy]);
    }
    // Torgang (Tor, Innenspalte dahinter, Feld davor) bleibt frei: Bäume, Figuren und Ausstattung meiden ihn (towns.mjs)
    P.tore.push([gate[0], gate[1]]);
    for (let yy = gy + 1; yy <= gate[1] + 1; yy++) P.torGang.add(gate[0] + ',' + yy);
    const to = nearestPath(gate[0], gate[1] + 1);
    if (to) route({ x: gate[0], y: gate[1] + 1 }, to, 1); else { P.ground(gate[0], gate[1] + 1, pathKind); isPath.add(gate[0] + ',' + (gate[1] + 1)); }
    isPath.add(gate[0] + ',' + gate[1]);
    fill(inner, gate);
    return true;
  };
  // ---------- Hoefe: Gaerten (begehbar), Blumen vor der Tuer, Kleinkram ----------
  for (const b of built) {
    const { x, y, w, roof } = b, dy = y + roof + 1; // Tuerreihe
    for (const fx of [x - 1, x + w]) if (free(fx, dy) && r() < 0.8) P.obj(fx, dy, B(pickR(r, deco.flowers || [96, 97, 98, 99])), false);
    if (!water && r() < (cfg.yards ?? 0.75)) {
      const gw = 3 + Math.floor(r() * 4), gh = 2 + Math.floor(r() * 3);
      const opts = [[x + w + 1, y], [x - gw - 3, y], [x + Math.floor((w - gw) / 2) - 1, y - gh - 3], [x + w + 1, y + 2], [x - gw - 3, y + 2]];
      for (const [gx, gy] of opts) {
        const ok = pen(gx, gy, gw, gh, (inner, gate) => {
          let basket = false;
          for (const [xx, yy] of inner) {
            P.s(xx, yy, 1, A(17));
            if (xx === gate[0]) continue;                          // Gang vom Tor frei lassen
            const k = r();
            if (k < 0.7) P.obj(xx, yy, B(pickR(r, deco.crops || [108, 109, 110, 111, 97, 96])), false);
            else if (!basket && k < 0.8) { basket = true; const tk = pickR(r, [81, 82, 80, 116]); P.obj(xx, yy, B(tk)); if (r() < 0.5) addFind(xx, yy, fundOrt(tk)); }
          }
          if (r() < 0.4) { const c = inner.filter(([xx, yy]) => !P.occupied.has(xx + ',' + yy)); for (let n = 0; n < 1 + Math.floor(r() * 2) && c.length; n++) { const [xx, yy] = c.splice(Math.floor(r() * c.length), 1)[0]; animal(xx, yy, 'huhn'); } }
        });
        if (ok) break;
      }
    }
    // Kleinkram an der Hauswand (Faesser, Toepfe, Kisten) - manches kann man durchsuchen
    for (const fx of [x - 1, x + w]) {
      const fy = y + roof; if (!free(fx, fy) || r() > 0.6) continue;
      const t = pickR(r, deco.wall || [77, 116, 80, 81]); P.obj(fx, fy, B(t));
      if (r() < 0.3) addFind(fx, fy, fundOrt(t));
    }
    // hinter dem Haus: Holzstapel, Kisten, Gestruepp - und manchmal ein Fund
    for (let xx = x; xx < x + w; xx++) { const yy = y - 1; if (!free(xx, yy) || isPath.has(xx + ',' + yy) || r() > 0.22) continue;
      const t = pickR(r, deco.back || [100, 92, 116, 77, 90, 184]); P.obj(xx, yy, B(t), t !== 90);
      if (t !== 90 && r() < 0.25) addFind(xx, yy, 'Hinter dem Haus'); }
  }
  // ---------- Gehege: Huehnerhof und Pferdekoppel ----------
  const penSomewhere = (gw, gh, fill) => { for (let t = 0; t < 200; t++) { const a = r() * Math.PI * 2, d = spread * (0.5 + r() * 0.55); const gx = Math.round(Math.cos(a) * d - gw / 2), gy = Math.round(Math.sin(a) * d - gh / 2); if (pen(gx, gy, gw, gh, fill)) return true; } return false; };
  if (!water) {
    for (let k = 0; k < (cfg.coops ?? 1); k++) penSomewhere(4 + Math.floor(r() * 2), 3, (inner, gate) => {
      const c = inner.filter(([xx]) => xx !== gate[0]); const [hx, hy] = c.splice(0, 1)[0]; P.obj(hx, hy, B(184));
      for (let n = 0; n < 3 && c.length; n++) { const [xx, yy] = c.splice(Math.floor(r() * c.length), 1)[0]; animal(xx, yy, 'huhn'); }
      if (c.length) { const [xx, yy] = c.splice(Math.floor(r() * c.length), 1)[0]; P.obj(xx, yy, B(184)); addFind(xx, yy, 'Im Heu'); }
    });
    for (let k = 0; k < (cfg.paddocks ?? 0); k++) penSomewhere(7, 4, (inner, gate) => {
      const c = inner.filter(([xx]) => xx !== gate[0]);
      for (let n = 0; n < 2 && c.length; n++) { const [xx, yy] = c.splice(Math.floor(r() * c.length), 1)[0]; P.obj(xx, yy, B(184)); }
      for (let n = 0; n < 2 && c.length; n++) { const [xx, yy] = c.splice(Math.floor(r() * c.length), 1)[0]; animal(xx, yy, 'pferd'); }
      const [tx, ty] = c.splice(Math.floor(r() * c.length), 1)[0]; P.obj(tx, ty, B(82));
    });
  }
  // ---------- Teich(e) ----------
  for (let k = 0; k < (cfg.ponds ?? 1) && !water; k++) {
    for (let t = 0; t < 120; t++) {
      const px = Math.round((r() - 0.5) * (spread * 1.8)), py = Math.round((r() - 0.5) * (spread * 1.8)), pw = 5 + Math.floor(r() * 4), ph = 3 + Math.floor(r() * 3);
      let ok = true; for (let yy = py - 1; yy < py + ph + 1; yy++) for (let xx = px - 1; xx < px + pw + 1; xx++) if (!free(xx, yy) || isPath.has(xx + ',' + yy)) ok = false;
      if (!ok) continue;
      P.water(px, py, pw, ph, cfg.pondKind ?? 0);
      P.quelle('teich', px + Math.floor(pw / 2), py + Math.floor(ph / 2));   // Froesche am Teich (klang.mjs)
      for (let n = 0; n < 3; n++) { const lx = px + 1 + Math.floor(r() * (pw - 2)), ly = py + 1 + Math.floor(r() * (ph - 2)); if (P.wet(lx, ly)) P.s(lx, ly, 2, B(pickR(r, [189, 190, 191]))); }
      // Schilf und Steine am Ufer
      for (let n = 0; n < 6; n++) { const xx = px - 1 + Math.floor(r() * (pw + 2)), yy = py - 1 + Math.floor(r() * (ph + 2)); if (free(xx, yy) && !isPath.has(xx + ',' + yy) && !P.g(xx, yy, 2)) P.obj(xx, yy, B(pickR(r, [88, 89, 91, 107])), false); }
      break;
    }
  }
  // ---------- Marktstaende ----------
  for (let k = 0; k < (cfg.stalls || 0); k++) for (let t = 0; t < 80; t++) {
    const sx = Math.round((r() - 0.5) * spread * 1.4), sy = Math.round((r() - 0.5) * spread * 1.2);
    if (![0, 1, 2, 3].every(a => free(sx + a, sy) && free(sx + a, sy + 1) && free(sx + a, sy + 2) && !isPath.has((sx + a) + ',' + sy) && !isPath.has((sx + a) + ',' + (sy + 1)))) continue;
    [212, 213, 214, 215].forEach((tt, a) => { P.obj(sx + a, sy, B(tt)); P.obj(sx + a, sy + 1, B(tt + 8)); }); break;
  }
  // ---------- Umfassung: Palisade/Mauer ----------
  const ringR = spread + 5;
  if (cfg.wall) {
    for (let a = 0; a < 720; a++) { const ang = a / 720 * Math.PI * 2, x = Math.round(Math.cos(ang) * ringR), y = Math.round(Math.sin(ang) * (ringR - 1));
      if (free(x, y) && !isPath.has(x + ',' + y) && !P.ctx.ROAD[P.i(x, y)]) { P.s(x, y, 1, A(cfg.wall)); P.mark(x, y); } }
  }
  // ---------- Baumkranz: dichter Waldrand rund um das Dorf (Lichtung) ----------
  if (cfg.treeRing !== false && !water) {
    for (let y = -R0 - 4; y <= R0 + 4; y++) for (let x = -R0 - 4; x <= R0 + 4; x++) {
      const d = Math.hypot(x, y) + (noise(x / 4 + 30, y / 4) - 0.5) * 6;
      if (d < ringR - 2 || d > R0 + 4) continue;
      if (!free(x, y) || !free(x, y + 1) || isPath.has(x + ',' + (y + 1)) || isPath.has(x + ',' + y) || P.ctx.ROAD[P.i(x, y + 1)]) continue;
      const p = d < ringR ? 0.35 : 0.6;
      if (r() < p) { if (cfg.ringTree) cfg.ringTree(P, x, y); else if (r() < 0.6 && free(x + 1, y) && free(x + 1, y + 1) && !P.ctx.ROAD[P.i(x + 1, y + 1)] && !isPath.has((x + 1) + ',' + y)) P.tree(x, y, true); else P.tree(x, y, false); }
      else if (r() < 0.25 && !P.g(x, y, 2)) P.obj(x, y, B(pickR(r, [88, 89, 90, 91])), false);
    }
  }
  // ---------- Baeume, Bueschel und Bluetenflecken zwischen den Haeusern ----------
  for (let k = 0; k < (cfg.innerTrees ?? 14); k++) { const x = Math.round((r() - 0.5) * spread * 2), y = Math.round((r() - 0.5) * spread * 2);
    if (free(x, y) && free(x, y + 1) && !isPath.has(x + ',' + y) && !isPath.has(x + ',' + (y + 1))) { if (cfg.ringTree) cfg.ringTree(P, x, y); else P.tree(x, y, false); } }
  for (let k = 0; k < (cfg.flowerPatches ?? 10); k++) { const x = Math.round((r() - 0.5) * spread * 2), y = Math.round((r() - 0.5) * spread * 2);
    for (let a = 0; a < 7; a++) { const fx = x + Math.floor(r() * 4), fy = y + Math.floor(r() * 3); if (free(fx, fy) && !isPath.has(fx + ',' + fy) && !P.g(fx, fy, 2)) P.obj(fx, fy, B(pickR(r, deco.flowers || [96, 97, 98, 99, 186])), false); } }
  // Bueschel und Steinchen am Wegrand
  for (const k of isPath) { const [x, y] = k.split(',').map(Number); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + a, yy = y + b; if (free(xx, yy) && !isPath.has(xx + ',' + yy) && !P.g(xx, yy, 2) && r() < 0.05) P.obj(xx, yy, B(pickR(r, deco.flowers || [88, 89, 96, 97, 107])), false); } }
  // ---------- Tiere im Dorf ----------
  const roam = cfg.animals || (water ? { katze: 2 } : { hund: 2, katze: 2 });
  for (const [kind, n] of Object.entries(roam)) for (let k = 0; k < n; k++) for (let t = 0; t < 60; t++) {
    const b = pickR(r, built); const x = b.H.outX + Math.floor(r() * 7) - 3, y = b.H.outY + Math.floor(r() * 3);
    const open = (xx, yy) => free(xx, yy) || isPath.has(xx + ',' + yy) || (water && !P.occupied.has(xx + ',' + yy) && P.ctx.ROAD[P.i(xx, yy)]);
    // nur auf offener Flaeche (alle 8 Nachbarn begehbar), nie auf einem Weg selbst
    // (im Pfahldorf zaehlt hier auch Wasser als offen; Tiere im Wasser setzt tiereAufBoden nach dem Ausstatten um, Nachbesserung 1)
    const wide = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].every(([a2, b2]) => open(x + a2, y + b2) && !P.g(x + a2, y + b2, 2));
    if (wide && !isPath.has(x + ',' + y) && !P.ctx.ROAD[P.i(x, y)] && open(x, y) && !P.g(x, y, 2) && !(x === b.H.outX && y === b.H.outY) && !P.w.events.some(e => e.x === P.ox + x && e.y === P.oy + y)) { animal(x, y, kind, true); break; }
  }
  if (cfg.extra) cfg.extra(P, B_, { built, isPath });
  P.cozy = { B_, built, isPath,   // fuer die Nachausstattung (town_dress.mjs): Hauptgebaeude, Haeuser, Wege
    naechsteBeute: () => LOOT[lootIdx++ % LOOT.length], findsMin: cfg.findsMin ?? 0 };   // fuer pruneFinds: Funde nachlegen
  console.log(`  ${tName}: ${built.length} Häuser, ${sheds.length} Schuppen, ${finds} Funde, Angebote: ${offers.join(' ')}`);
  return B_;
}

// Nach dem Dekorieren: Funde, an die man nicht herankommt, wieder entfernen (Breitensuche ueber begehbare Felder)
const tiles_kind = id => Math.floor((id - 2048) / 48);

// ---------- Tiere auf festem Boden (Nachbesserung 1, 23.12.2026) ----------
// Bei der Platzwahl (cozyTown, Tiere im Dorf) zaehlt im Pfahldorf auch Wasser als offen: zwei Katzen in Moorwinkel standen im
// Moorwasser. Nach dem Ausstatten kommt darum jedes Tier dieses Orts, dessen Feld man von keinem Nachbarfeld aus betreten kann
// (Wasser, Wand), auf das naechste Feld, das
//   - von einem Nachbarfeld aus betretbar ist (MV-Begehbarkeit der Kacheln) und keine Engstelle teilt (die betretbaren Nachbarn
//     bleiben um das Tier herum verbunden; feste Tiere sperren wie eine Kiste),
//   - frei ist (kein Ereignis darauf oder daneben, keine Gasse, kein Weg, keine Tuerstufe, kein Gegenstand),
//   - genau auf denselben Teilkarten liegt (Kern und Rand), damit die Ereignisnummern aller Teilkarten gleich bleiben (alte Spielstaende).
// Feste Suchreihenfolge ohne Zufall: alle anderen Ereignisse und Kacheln bleiben, wie sie waren. Rueckgabe: Liste der Umzuege.
export function tiereAufBoden(P) {
  const w = P.w, W = w.w, H = w.h || w.w, pass = makePass((x, y, z) => w.get(x, y, z), loadFlags(TS_OUTSIDE), W, H);
  const N4 = [[0, -1, 2], [1, 0, 4], [0, 1, 8], [-1, 0, 6]];   // Nachbar und die Richtung von dort zum Feld
  const betretbar = (x, y) => N4.some(([dx, dy, d]) => pass(x + dx, y + dy, d));
  const teilkarten = (x, y) => { const out = []; for (let cy = 0; cy * KERN < H; cy++) for (let cx = 0; cx * KERN < W; cx++)
    if (x >= cx * KERN && x < cx * KERN + KERN + 2 * RAND && y >= cy * KERN && y < cy * KERN + KERN + 2 * RAND) out.push(cy * 100 + cx); return out.join(','); };
  const evAn = new Map(); for (const e of w.events) if (e) evAn.set(e.x + ',' + e.y, (evAn.get(e.x + ',' + e.y) || 0) + 1);
  const tueren = new Set(((P.cozy && P.cozy.built) || []).map(b => (P.ox + b.H.outX) + ',' + (P.oy + b.H.outY)));
  const pfad = (P.cozy && P.cozy.isPath) || new Set();
  const N8R = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];   // Ring im Uhrzeigersinn
  const frei = (x, y) => { const lx = x - P.ox, ly = y - P.oy, i = P.i(lx, ly);
    if (!P.ctx.TOWN[i] || P.ctx.ROAD[i] || P.ctx.WALLK[i] || pfad.has(lx + ',' + ly) || tueren.has(x + ',' + y) || P.occupied.has(lx + ',' + ly)) return false;
    if (P.g(lx, ly, 2) || P.g(lx, ly, 3)) return false;
    for (const [a, b] of [[0, 0], ...N8R]) if (evAn.has((x + a) + ',' + (y + b))) return false;
    return betretbar(x, y);
  };
  const keineEngstelle = (x, y) => {   // betretbare Ringfelder: genau ein zusammenhaengender Lauf mit einem Nachbarfeld (N/O/S/W)
    const ring = N8R.map(([a, b]) => betretbar(x + a, y + b) && !evAn.has((x + a) + ',' + (y + b)));
    if (![1, 3, 5, 7].some(k => ring[k])) return false;
    const start = ring.findIndex(v => !v); if (start < 0) return true;
    let n = 0; for (let k = 1, im = false, mitN4 = false; k <= 8; k++) { const j = (start + k) % 8;
      if (ring[j]) { im = true; if (j % 2 === 1) mitN4 = true; } else { if (im && mitN4) n++; im = false; mitN4 = false; } }
    return n === 1;
  };
  const umzug = [];
  for (const e of w.events) {
    if (!e || e.name !== 'Tier' || Math.abs(e.x - P.ox) > P.t.r + 8 || Math.abs(e.y - P.oy) > P.t.r + 8 || betretbar(e.x, e.y)) continue;
    const karten = teilkarten(e.x, e.y); let ziel = null;
    for (let d = 1; d <= 8 && !ziel; d++) for (let dy = -d; dy <= d && !ziel; dy++) for (let dx = -d; dx <= d && !ziel; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== d) continue;
      const x = e.x + dx, y = e.y + dy;
      if (teilkarten(x, y) === karten && frei(x, y) && keineEngstelle(x, y)) ziel = [x, y];
    }
    if (!ziel) { umzug.push(`Tier (${e.x - RAND},${e.y - RAND}) WARNUNG: kein Platz auf festem Boden gefunden`); continue; }
    const k0 = e.x + ',' + e.y; evAn.set(k0, evAn.get(k0) - 1); if (!evAn.get(k0)) evAn.delete(k0);
    P.occupied.delete((e.x - P.ox) + ',' + (e.y - P.oy)); P.ctx.OCC[P.i(e.x - P.ox, e.y - P.oy)] = 0;
    umzug.push(`Tier (${e.x - RAND},${e.y - RAND}) -> (${ziel[0] - RAND},${ziel[1] - RAND})`);
    e.x = ziel[0]; e.y = ziel[1]; P.mark(e.x - P.ox, e.y - P.oy); evAn.set(e.x + ',' + e.y, 1);
  }
  if (umzug.length) console.log(`  ${P.t.name}: Tiere auf festen Boden gesetzt: ${umzug.join('; ')}`);
  return umzug;
}

export function pruneFinds(P) {
  const rad = P.t.r + 6;
  const evAt = new Map(); for (const e of P.w.events) if (e) evAt.set((e.x - P.ox) + ',' + (e.y - P.oy), e.name);
  const why = new Map();
  // zu/frei nur fuer den alten Stand (s. u.): Felder, die dort belegt bzw. frei waren
  // Treppen der Oberstadt (ROAD 3 im Ort, Tiefe B1/C1) sind begehbar, obwohl sie in den Wandreihen (WALLK) liegen
  const pass = (x, y, zu, frei) => { const i = P.i(x, y), k = x + ',' + y; if (!P.ctx.TOWN[i] && !P.ctx.ROAD[i] || P.ctx.WALLK[i] && !(P.ctx.ROAD[i] === 3 && P.ctx.TOWN[i]) || zu && zu.has(k)) return false;
    if (P.occupied.has(k) && !(frei && frei.has(k))) { const n = evAt.get(k); if (n && !/Tür$|Fund/.test(n)) { if (!zu) why.set(k, n); return false; } if (!n) return false; return false; }
    const g0 = P.g(x, y, 0); if (g0 >= 4352 && g0 < 5888) return false; if (!P.wet(x, y)) return true; const g1 = P.g(x, y, 1); return P.ctx.ROAD[i] || (g1 >= 2048 && tiles_kind(g1) === 43); };
  const erreichbar = (zu, frei) => { const seen = new Set(), q = [];
    for (let y = -rad; y <= rad; y++) for (let x = -rad; x <= rad; x++) if (P.ctx.ROAD[P.i(x, y)] && !P.ctx.TOWN[P.i(x, y)]) { seen.add(x + ',' + y); q.push([x, y]); }
    while (q.length) { const [x, y] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + a, ny = y + b, k = nx + ',' + ny; if (seen.has(k) || Math.abs(nx) > rad || Math.abs(ny) > rad || !pass(nx, ny, zu, frei)) continue; seen.add(k); q.push([nx, ny]); } }
    return seen; };
  const seen = erreichbar();
  // Ereignis-IDs alter Spielstaende (Kleinigkeiten vor dem Release, 15.12.2026): Ein Fund, an den man erst herankommt, seit
  // keine Figur mehr im Torgang steht (towns.mjs spot), war bisher entfernt. Er kommt ans Ende der Ereignisliste seiner
  // Teilkarte (gen_world.mjs, _spaet), so behalten alle bisherigen Ereignisse ihre ID (Selbstschalter in Spielstaenden).
  const zu = new Set(), frei = new Set();
  for (const [[ax, ay], [nx, ny]] of P.versetzt || []) if (P.occupied.has(nx + ',' + ny)) { zu.add(ax + ',' + ay); frei.add(nx + ',' + ny); }
  const seenAlt = zu.size ? erreichbar(zu, frei) : seen;
  const nah = (s, x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => s.has((x + a) + ',' + (y + b)));
  // Zusammenfuehren 2: Ein Fund, an den man nicht herankommt, wird nicht mehr entfernt, sondern kommt in den naechsten Behaelter
  // (Fass, Kiste, Topf, Heu, Holzstapel), der von einem begehbaren Nachbarfeld aus erreichbar ist und noch kein Ereignis hat.
  const behaelter = [];
  for (let y = -rad; y <= rad; y++) for (let x = -rad; x <= rad; x++) {
    const k = x + ',' + y;
    if (!P.ctx.TOWN[P.i(x, y)] || evAt.has(k) || !P.occupied.has(k) || !nah(seen, x, y)) continue;
    const t = BEHAELTER.has(P.g(x, y, 3)) ? P.g(x, y, 3) : BEHAELTER.has(P.g(x, y, 2)) ? P.g(x, y, 2) : 0;
    if (t) behaelter.push({ x, y, wo: fundOrt(t) });
  }
  const nimm = (x0, y0) => { let j = -1, bd = Infinity; behaelter.forEach((b, i) => { const d = Math.hypot(b.x - x0, b.y - y0); if (d < bd) { bd = d; j = i; } }); return j < 0 ? null : behaelter.splice(j, 1)[0]; };
  let n = 0; const spaet = [], um = [];
  P.w.events = P.w.events.filter(e => { if (!e || e.name !== 'Fund') return true; const x = e.x - P.ox, y = e.y - P.oy; if (Math.abs(x) > rad || Math.abs(y) > rad) return true;
    if (!nah(seen, x, y)) {
      const b = FUND.has(e) ? nimm(x, y) : null;
      if (!b) { n++; return false; }
      e.pages = fundEreignis(FUND.get(e), b.wo).pages; e.x = P.ox + b.x; e.y = P.oy + b.y;
      evAt.delete(x + ',' + y); evAt.set(b.x + ',' + b.y, 'Fund'); um.push(`${x},${y} -> ${b.x},${b.y} (${b.wo})`);
      return true;
    }
    if (!nah(seenAlt, x, y)) { e._spaet = true; spaet.push(x + ',' + y); }
    return true; });
  if (um.length) console.log(`  ${P.t.name}: ${um.length} unerreichbare(r) Fund(e) in erreichbare Behälter umgelegt: ${um.join('; ')}`);
  if (n) console.log(`  WARNUNG ${P.t.name}: ${n} unerreichbare Funde entfernt (kein erreichbarer Behälter frei)`);
  // Mindestzahl (cfg.findsMin = Zahl im veroeffentlichten Stand): fehlende Funde in freie erreichbare Behaelter, jeweils moeglichst
  // weit weg von den anderen Funden des Ortes; die Beute setzt die Reihe des Ortes fort (LOOT)
  const funde = () => P.w.events.filter(e => e && e.name === 'Fund' && Math.abs(e.x - P.ox) <= rad && Math.abs(e.y - P.oy) <= rad);
  const min = (P.cozy && P.cozy.findsMin) || 0, neu = [];
  while (funde().length < min && behaelter.length) {
    const da = funde().map(e => [e.x - P.ox, e.y - P.oy]);
    let j = 0, bd = -1;
    behaelter.forEach((b, i) => { const d = da.reduce((m, [fx, fy]) => Math.min(m, Math.hypot(b.x - fx, b.y - fy)), 1e9); if (d > bd) { bd = d; j = i; } });
    const b = behaelter.splice(j, 1)[0];
    P.worldEvent(b.x, b.y, fundEreignis(P.cozy.naechsteBeute(), b.wo));
    evAt.set(b.x + ',' + b.y, 'Fund'); neu.push(`${b.x},${b.y} (${b.wo})`);
  }
  if (neu.length) console.log(`  ${P.t.name}: ${neu.length} Fund(e) nachgelegt (mindestens ${min} wie im veröffentlichten Stand): ${neu.join('; ')}`);
  if (funde().length < min) console.log(`  WARNUNG ${P.t.name}: nur ${funde().length} von mindestens ${min} Funden (kein erreichbarer Behälter frei)`);
  if (spaet.length) console.log(`  ${P.t.name}: ${spaet.length} Fund(e) erst durch den freien Torgang erreichbar, ans Ende der Ereignisliste: ${spaet.join('; ')}`);
  // Tueren pruefen
  for (const e of P.w.events) if (e && / Tür$/.test(e.name)) { const x = e.x - P.ox, y = e.y - P.oy; if (Math.abs(x) <= rad && Math.abs(y) <= rad && !seen.has(x + ',' + (y + 1))) console.log(`  WARNUNG ${P.t.name}: ${e.name} nicht erreichbar (${x},${y + 1}); Events in der Naehe: ${[...why].filter(([k]) => { const [a, b] = k.split(',').map(Number); return Math.abs(a - x) + Math.abs(b - y) < 8; }).map(([k, n]) => k + ' ' + n).join('; ')}`); }
}
