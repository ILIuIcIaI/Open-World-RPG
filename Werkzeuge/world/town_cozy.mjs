// Gemuetliche, verwinkelte Doerfer (kuschelig): Haeuser dicht an dicht mit schmalen Gassen, angebaute Schuppen,
// gewundene Trampelpfade mit Rundwegen, begehbare Gaerten, Tiere, versteckte Funde in Faessern und Kisten,
// Baumkranz rundherum wie eine Lichtung im Wald.
import { A, B, valueNoise } from './lib.mjs';
import * as E0 from './events.mjs';
import { makeFurnisher } from './house_content.mjs';

const pickR = (r, a) => a[Math.floor(r() * a.length)];
const ITEM_NAME = { 1: 'Heiltrank', 2: 'Großer Heiltrank', 3: 'Manatrank', 4: 'Gegengift', 7: 'Rauchkugel', 8: 'Feuerbombe', 9: 'Wanderbrot' };
const LOOT = [{ item: 1 }, { gold: 30 }, { item: 9 }, { item: 3 }, { item: 4 }, { gold: 50 }, { item: 8 }, { item: 1, n: 2 }, { item: 7 }, { item: 2 }, { gold: 80 }];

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
  const free = (x, y) => { const i = P.i(x, y); return P.ctx.TOWN[i] && !P.occupied.has(x + ',' + y) && !P.ctx.WALLK[i] && !P.ctx.ROAD[i] && P.ctx.L[i] === P.t.level && !(P.g(x, y, 0) >= 4352 && P.g(x, y, 0) < 5888) && (water || !P.wet(x, y)); };
  // Haus (h Reihen hoch): 1 Feld Gasse an den Seiten und hinten, vorne 2 Reihen frei (Tuerplatz + Weg)
  const fits = (x, y, w, h) => {
    for (let yy = y - 1; yy < y + h + 2; yy++) for (let xx = x - 1; xx < x + w + 1; xx++) if (!free(xx, yy)) return false;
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
  const place = (spec, maxRad) => {
    for (let t = 0; t < 700; t++) {
      const w = spec.w, roof = spec.roof || pickR(r, cfg.roofH || [2, 3, 3, 3, 4]);
      const [x, y] = candidate(w, roof + 2, maxRad);
      if (!inRad(x, y, w, roof + 2, maxRad) || !fits(x, y, w, roof + 2)) continue;
      const roofKind = spec.roofKind || pickR(r, cfg.roofs || [st.roof]), wallKind = spec.wallKind || pickR(r, cfg.walls || [st.wall]);
      const H = P.house({ x, y, w, roof, door: spec.door ?? Math.floor(w / 2) + (r() < 0.4 ? (r() < 0.5 ? -1 : 1) : 0), roofKind,
        wallKind, type: spec.type || 'home', name: spec.name, sign: spec.sign || 0, windows: true });
      if (water) for (let yy = y - 1; yy <= y + roof + 2; yy++) for (let xx = x - 1; xx <= x + w; xx++) if (P.wet(xx, yy) && !(yy > y - 1 && yy < y + roof + 2 && xx >= x && xx < x + w)) P.s(xx, yy, 1, A(43));
      built.push({ H, x, y, w, roof, spec, roofKind, wallKind });
      if (spec.key) B_[spec.key] = H;
      if (spec.npc) { if (furnish && (spec.type || 'home') === 'home') offers.push(furnish(H, spec)); else P.roomNpc(H, 'npc', spec.npc[0], spec.npc[1], spec.npc[2]); }
      return H;
    }
    return null;
  };
  for (const k of cfg.key) if (!place(k, 11 + (k.far || 0))) { if (!place(k, spread + 2)) console.log(`  WARNUNG ${P.t.name}: kein Platz fuer ${k.name}`); }
  for (let n = 0; n < (cfg.maxHomes ?? 10); n++) {
    const f = homes[homeIdx++ % Math.max(1, homes.length)] || { name: 'Wohnhaus' };
    place({ ...f, type: 'home', w: pickR(r, cfg.widths || [3, 4, 5, 5, 6]) }, spread);
  }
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
  const nodes = [{ x: 0, y: 0, main: true }, ...built.map(b => ({ x: b.H.outX, y: b.H.outY, key: !!b.spec.key }))];
  const inTree = [nodes[0]], rest = nodes.slice(1), edges = [];
  while (rest.length) { let best = null; for (const a of inTree) for (const b of rest) { const d = Math.hypot(a.x - b.x, a.y - b.y); if (!best || d < best.d) best = { a, b, d }; } edges.push(best); inTree.push(best.b); rest.splice(rest.indexOf(best.b), 1); }
  // Rundwege: zusaetzliche Verbindung zum zweitnaechsten Nachbarn (keine Sackgassen)
  for (const a of nodes.slice(1)) {
    if (r() > (cfg.loops ?? 0.5)) continue;
    const others = nodes.filter(b => b !== a && !edges.some(e => (e.a === a && e.b === b) || (e.a === b && e.b === a))).sort((p, q) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(a.x - q.x, a.y - q.y));
    if (others[0] && Math.hypot(a.x - others[0].x, a.y - others[0].y) < 16) edges.push({ a, b: others[0], loop: true });
  }
  const isPath = new Set();
  const route = (a, b, width) => {
    const key = (x, y) => x + ',' + y, open = [[0, a.x, a.y]], g = new Map([[key(a.x, a.y), 0]]), prev = new Map();
    let found = false;
    while (open.length) {
      open.sort((p, q) => p[0] - q[0]); const [, x, y] = open.shift();
      if (x === b.x && y === b.y) { found = true; break; }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, k = key(nx, ny); if (Math.abs(nx) > R0 + 2 || Math.abs(ny) > R0 + 2) continue;
        const i = P.i(nx, ny); if (!P.ctx.TOWN[i] || P.ctx.WALLK[i]) continue;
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
  const nearestPath = (x, y) => { let best = null, bd = 1e9; for (const k of isPath) { const [px, py] = k.split(',').map(Number), d = Math.abs(px - x) + Math.abs(py - y); if (d < bd) { bd = d; best = { x: px, y: py }; } } return best; };

  // ---------- kleine Events: Funde, Tiere ----------
  const tName = P.t.name; let lootIdx = (tName.length * 7) % LOOT.length, finds = 0;
  const maxFinds = cfg.finds ?? 6;
  const addFind = (x, y, where) => {
    if (finds >= maxFinds) return false;
    const L = LOOT[lootIdx++ % LOOT.length]; finds++;
    const give = L.gold ? E.gold(L.gold) : E.item(L.item, L.n || 1);
    const label = L.gold ? `${L.gold} Gold` : `${L.n > 1 ? L.n + ' × ' : ''}${ITEM_NAME[L.item]}`;
    P.worldEvent(x, y, E.ev(0, 0, 'Fund', [
      E.page({ priority: 1, list: [E.se('Item3', 70), give, ...E.text([`${where} liegt \\C[3]${label}\\C[0]!`]), E.setSelf('A')] }),
      E.page({ priority: 1, conditions: { selfSwitchValid: true, selfSwitchCh: 'A' }, list: [] })
    ]));
    return true;
  };
  const ANIMAL = {
    hund: { index: 0, speed: 3, list: [E0.se('Dog', 60), E0.balloon(0, 4), ...E0.text(['Wuff! Der Hund wedelt mit dem Schwanz.'])] },
    katze: { index: 1, speed: 2, list: [E0.se('Cat', 60), E0.balloon(0, 4), ...E0.text(['Miau. Die Katze schnurrt und streicht dir um die Beine.'])] },
    huhn: { index: 2, speed: 3, list: [E0.balloon(0, 3), ...E0.text(['Gack, gack! Das Huhn pickt nach deinen Schuhen.'])] },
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
      const give = L.gold ? E.gold(L.gold) : E.item(L.item, L.n || 1), label = L.gold ? `${L.gold} Gold` : ITEM_NAME[L.item];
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
            else if (!basket && k < 0.8) { basket = true; P.obj(xx, yy, B(pickR(r, [81, 82, 80, 116]))); if (r() < 0.5) addFind(xx, yy, 'Im Gartenkorb'); }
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
      if (r() < 0.3) addFind(fx, fy, t === 77 ? 'Im Fass' : t === 116 ? 'In der Kiste' : 'Im Topf');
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
    const wide = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].every(([a2, b2]) => open(x + a2, y + b2) && !P.g(x + a2, y + b2, 2));
    if (wide && !isPath.has(x + ',' + y) && !P.ctx.ROAD[P.i(x, y)] && open(x, y) && !P.g(x, y, 2) && !(x === b.H.outX && y === b.H.outY) && !P.w.events.some(e => e.x === P.ox + x && e.y === P.oy + y)) { animal(x, y, kind, true); break; }
  }
  if (cfg.extra) cfg.extra(P, B_, { built, isPath });
  console.log(`  ${tName}: ${built.length} Häuser, ${sheds.length} Schuppen, ${finds} Funde, Angebote: ${offers.join(' ')}`);
  return B_;
}

// Nach dem Dekorieren: Funde, an die man nicht herankommt, wieder entfernen (Breitensuche ueber begehbare Felder)
const tiles_kind = id => Math.floor((id - 2048) / 48);
export function pruneFinds(P) {
  const rad = P.t.r + 6, seen = new Set(), q = [];
  const evAt = new Map(); for (const e of P.w.events) if (e) evAt.set((e.x - P.ox) + ',' + (e.y - P.oy), e.name);
  const why = new Map();
  const pass = (x, y) => { const i = P.i(x, y), k = x + ',' + y; if (!P.ctx.TOWN[i] && !P.ctx.ROAD[i] || P.ctx.WALLK[i]) return false;
    if (P.occupied.has(k)) { const n = evAt.get(k); if (n && !/Tür$|Fund/.test(n)) { why.set(k, n); return false; } if (!n) return false; return false; }
    const g0 = P.g(x, y, 0); if (g0 >= 4352 && g0 < 5888) return false; if (!P.wet(x, y)) return true; const g1 = P.g(x, y, 1); return P.ctx.ROAD[i] || (g1 >= 2048 && tiles_kind(g1) === 43); };
  for (let y = -rad; y <= rad; y++) for (let x = -rad; x <= rad; x++) if (P.ctx.ROAD[P.i(x, y)] && !P.ctx.TOWN[P.i(x, y)]) { seen.add(x + ',' + y); q.push([x, y]); }
  while (q.length) { const [x, y] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + a, ny = y + b, k = nx + ',' + ny; if (seen.has(k) || Math.abs(nx) > rad || Math.abs(ny) > rad || !pass(nx, ny)) continue; seen.add(k); q.push([nx, ny]); } }
  let n = 0;
  P.w.events = P.w.events.filter(e => { if (!e || e.name !== 'Fund') return true; const x = e.x - P.ox, y = e.y - P.oy; if (Math.abs(x) > rad || Math.abs(y) > rad) return true;
    const ok = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => seen.has((x + a) + ',' + (y + b))); if (!ok) n++; return ok; });
  if (n) console.log(`  ${P.t.name}: ${n} unerreichbare Funde entfernt`);
  // Tueren pruefen
  for (const e of P.w.events) if (e && / Tür$/.test(e.name)) { const x = e.x - P.ox, y = e.y - P.oy; if (Math.abs(x) <= rad && Math.abs(y) <= rad && !seen.has(x + ',' + (y + 1))) console.log(`  WARNUNG ${P.t.name}: ${e.name} nicht erreichbar (${x},${y + 1}); Events in der Naehe: ${[...why].filter(([k]) => { const [a, b] = k.split(',').map(Number); return Math.abs(a - x) + Math.abs(b - y) < 8; }).map(([k, n]) => k + ' ' + n).join('; ')}`); }
}
