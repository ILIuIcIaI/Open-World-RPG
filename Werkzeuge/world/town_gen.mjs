// Dorf-Generator mit Gassen: parallele Gassen, Haeuser dicht entlang (Tuer zur Gasse), Durchgaenge, Gaerten, Deko.
// Jeder Ort waehlt einen Typ (cfg) und bekommt damit einen eigenen Grundriss.
import { A, B, C } from './lib.mjs';
import { tiles } from './mcp.mjs';

const pickR = (r, a) => a[Math.floor(r() * a.length)];

export function blockTown(P, E, cfg) {
  const r = P.r, st = P.st;
  const R0 = P.t.r - 3;
  const B_ = {};
  // ---------- Untergrund je Typ ----------
  P.noWetWarn = !!cfg.water;
  if (cfg.water) { // Pfahldorf: Ortsflaeche wird Wasser (Bohlenstege kommen danach)
    for (let y = -R0; y <= R0; y++) for (let x = -R0; x <= R0; x++) {
      const i = P.i(x, y); if (!P.ctx.TOWN[i] || Math.hypot(x, y) > R0 - 2) continue;
      if (Math.abs(x) < 3 && Math.abs(y) < 3) continue;
      P.s(x, y, 0, A(0)); P.s(x, y, 1, 0); P.s(x, y, 2, 0);
    }
  }
  // ---------- Gassen ----------
  const lanes = []; // {y0, xa, xb, amp, ph, w}
  const ys = cfg.rows;
  for (const y0 of ys) {
    const half = Math.floor(Math.sqrt(Math.max(0, R0 * R0 - y0 * y0))) - 1;
    const xa = -half + (cfg.ragged ? Math.floor(r() * 4) : 0), xb = half - (cfg.ragged ? Math.floor(r() * 4) : 0);
    lanes.push({ y0, xa, xb, amp: cfg.wiggle || 0, ph: r() * 6, w: y0 === 0 ? (cfg.mainWidth || 3) : (cfg.laneWidth || 2) });
  }
  const baseY = (L, x) => L.y0 + Math.round(L.amp * Math.sin(x / 7 + L.ph));
  // Slots (Hausplaetze) je Gasse vorab; unter jedem Slot verlaeuft die Gasse gerade
  const slots = [];
  for (const L of lanes) {
    L.yAt = {};
    for (let x = L.xa; x <= L.xb; x++) L.yAt[x] = baseY(L, x);
    let x = L.xa + 1;
    while (x < L.xb - 4) {
      const w = pickR(r, cfg.widths || [5, 6, 6, 7]);
      const yy = baseY(L, x + Math.floor(w / 2));
      for (let k = -1; k <= w; k++) if (L.yAt[x + k] !== undefined) L.yAt[x + k] = yy;
      slots.push({ L, x, w, d: Math.abs(x + w / 2) + Math.abs(L.y0) * 0.6 });
      x += w + pickR(r, cfg.gaps || [1, 1, 2, 3]);
    }
  }
  const laneY = (L, x) => L.yAt[x] !== undefined ? L.yAt[x] : baseY(L, x);
  const laneKind = cfg.water ? 43 : st.lane;
  const paintLane = (x, y) => { if (cfg.water) { P.s(x, y, 1, A(43)); P.ctx.ROAD[P.i(x, y)] = 1; } else P.ground(x, y, laneKind); };
  for (const L of lanes) for (let x = L.xa; x <= L.xb; x++) {
    const y = laneY(L, x), yp = x > L.xa ? laneY(L, x - 1) : y;
    for (let yy = Math.min(y, yp); yy <= Math.max(y, yp); yy++) for (let k = 0; k < L.w; k++) paintLane(x, yy + k);
  }
  // Querverbindungen (Hauptachse) zwischen den Gassen
  const cross = cfg.cross || [0];
  for (const cx of cross) for (let y = Math.min(...ys); y <= Math.max(...ys) + 1; y++) for (let k = 0; k < (cfg.mainWidth || 3); k++) {
    const x = cx + k - 1; if (cfg.water) { P.s(x, y, 1, A(43)); P.ctx.ROAD[P.i(x, y)] = 1; } else P.ground(x, y, st.plaza);
  }
  // Mittelpunkt
  if (cfg.center) cfg.center(P);
  // ---------- Haeuser entlang der Gassen ----------
  const queue = [...cfg.key]; // Pflichtgebaeude zuerst (nahe der Mitte)
  const homes = cfg.homes || [];
  let homeIdx = 0;
  slots.sort((a, b) => a.d - b.d);
  const built = [];
  for (const s of slots) {
    // erst Pflichtgebaeude (in Reihenfolge), dann Wohnhaus: das erste, das auf diesen Platz passt
    const cands = [...queue.map((q, qi) => ({ q, qi })), { q: null, qi: -1 }];
    let spec = null, w = 0, roof = 0, door = 0, top = 0, ly = 0;
    for (const c of cands) {
      if (!c.q && homeIdx >= (cfg.maxHomes ?? 99)) continue;
      const cw = c.q ? c.q.w : s.w, croof = c.q ? (c.q.roof || 3) : (cfg.roofH ? pickR(r, cfg.roofH) : 3);
      if (cw > s.w + (c.q ? 3 : 0)) continue;
      const cdoor = Math.floor(cw / 2), cly = laneY(s.L, s.x + cdoor), ctop = cly - croof - 2;
      if (!fitsHouse(P, s.x, ctop, cw, croof + 2, !!cfg.water)) continue;
      if (c.q) { spec = c.q; queue.splice(c.qi, 1); }
      else { const f = homes[homeIdx % Math.max(1, homes.length)] || { name: 'Wohnhaus' }; spec = { ...f, type: 'home' }; homeIdx++; }
      w = cw; roof = croof; door = cdoor; top = ctop; ly = cly; break;
    }
    if (!spec) continue;
    const roofs = cfg.roofs || [st.roof], walls = cfg.walls || [st.wall];
    const H = P.house({ x: s.x, y: top, w, roof, door, roofKind: spec.roofKind || pickR(r, roofs), wallKind: spec.wallKind || pickR(r, walls),
      type: spec.type, name: spec.name, sign: spec.sign || 0 });
    if (cfg.water) { // Plattform um das Pfahlhaus
      for (let xx = s.x - 1; xx <= s.x + w; xx++) for (const yy of [top - 1, top + roof + 2]) if (P.wet(xx, yy)) { P.s(xx, yy, 1, A(43)); }
      for (let yy = top; yy < top + roof + 2; yy++) for (const xx of [s.x - 1, s.x + w]) if (P.wet(xx, yy)) P.s(xx, yy, 1, A(43));
    }
    if (spec.key) B_[spec.key] = H;
    if (spec.npc) P.roomNpc(H, 'npc', spec.npc[0], spec.npc[1], spec.npc[2]);
    built.push({ H, x: s.x, top, w, roof, L: s.L });
  }
  if (queue.length) console.log(`  WARNUNG ${P.t.name}: ${queue.length} Pflichtgebaeude ohne Platz: ${queue.map(q => q.name).join(', ')}`);
  // ---------- Durchgaenge (Gassen zwischen den Haeusern, nach oben zur naechsten Gasse) ----------
  for (const b of built) {
    const gx = b.x + b.w; // Luecke rechts vom Haus
    if (r() < (cfg.alleys ?? 0.5)) {
      for (let y = b.top - 2; y <= laneY(b.L, gx); y++) {
        if (P.landOk(gx, y) || cfg.water) { if (cfg.water) { if (P.wet(gx, y) || !P.occupied.has(gx + ',' + y)) { P.s(gx, y, 1, A(43)); } } else P.ground(gx, y, st.lane); }
      }
    }
  }
  // ---------- Deko: hinter/neben Haeusern ----------
  const deco = cfg.deco || {};
  for (const b of built) {
    // an der Hauswand: Faesser, Kisten, Blumen
    for (const xx of [b.x - 1, b.x + b.w]) { const yy = b.top + b.roof + 1; if (P.landOk(xx, yy) && !P.g(xx, yy, 2) && !P.ctx.ROAD[P.i(xx, yy)] && r() < 0.6) P.obj(xx, yy, B(pickR(r, deco.wall || [77, 116, 80, 81]))); }
    // hinter dem Haus (oberhalb): Garten oder Baum
    const gy = b.top - 2;
    if (cfg.gardens && r() < cfg.gardens && !cfg.water) {
      const gw = Math.min(5, b.w - 1), x0 = b.x;
      let ok = true; for (let y = gy - 1; y <= gy; y++) for (let x = x0; x < x0 + gw; x++) if (!P.landOk(x, y) || P.ctx.ROAD[P.i(x, y)]) ok = false;
      if (ok) for (let x = x0; x < x0 + gw; x++) { P.s(x, gy, 1, A(17)); P.obj(x, gy, B(pickR(r, deco.crops || [108, 109, 110, 111])), false); if (P.landOk(x, gy - 1)) { P.s(x, gy - 1, 1, A(st.fence || 22)); P.mark(x, gy - 1); } }
    } else if (deco.backTree && r() < 0.5) { const tx = b.x + Math.floor(r() * (b.w - 1)); if (P.landOk(tx, gy - 1) && P.landOk(tx + 1, gy - 1) && P.landOk(tx, gy) && P.landOk(tx + 1, gy)) deco.backTree(P, tx, gy - 1); }
  }
  // Marktstaende an der Hauptgasse
  if (cfg.stalls) { const L = lanes.find(l => l.y0 === 0) || lanes[0]; let n = 0;
    for (let x = L.xa + 3; x < L.xb - 3 && n < cfg.stalls; x += 7) { const y = laneY(L, x) + L.w; if ([0, 1, 2, 3].every(k => P.landOk(x + k, y) && P.landOk(x + k, y + 1) && !P.ctx.ROAD[P.i(x + k, y)])) {
      [212, 213, 214, 215].forEach((t, k) => { P.obj(x + k, y, B(t)); P.obj(x + k, y + 1, B(t + 8)); }); n++; } } }
  // Laternen entlang der Hauptachse
  if (cfg.lamps) for (const L of lanes) for (let x = L.xa + 4; x < L.xb - 2; x += 11) { const y = laneY(L, x) - 1; if (P.landOk(x, y) && !P.g(x, y, 2) && P.landOk(x, y - 1)) { P.obj(x, y - 1, B(cfg.lamps), false); P.obj(x, y, B(cfg.lamps + 8)); } }
  // Umfassung
  if (cfg.wall) {
    const yTop = Math.min(...ys) - 9, yBot = Math.max(...ys) + 4, half = R0 - 2;
    for (let x = -half; x <= half; x++) for (const y of [yTop, yBot]) if (Math.abs(x) > 2 && P.landOk(x, y) && !P.ctx.ROAD[P.i(x, y)]) { P.s(x, y, 1, A(cfg.wall)); P.mark(x, y); }
    for (let y = yTop; y <= yBot; y++) for (const x of [-half, half]) if (!lanes.some(L => Math.abs(laneY(L, x) - y) <= 1 || Math.abs(laneY(L, x) + 1 - y) <= 0) && P.landOk(x, y)) { P.s(x, y, 1, A(cfg.wall)); P.mark(x, y); }
  }
  if (cfg.extra) cfg.extra(P, B_, { lanes, laneY, built });
  return B_;
}

function fitsHouse(P, x, y, w, h, water) {
  for (let yy = y - 1; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) {
    const i = P.i(xx, yy);
    if (!P.ctx.TOWN[i] || P.occupied.has(xx + ',' + yy) || P.ctx.WALLK[i] || P.ctx.ROAD[i] || P.ctx.L[i] !== P.t.level) return false;
    if (!water && P.wet(xx, yy)) return false;
    const g = P.g(xx, yy, 0); if (g >= 4352 && g < 5888) return false;
  }
  return true;
}
