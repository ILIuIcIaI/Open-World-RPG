// Statische Pruefung der Innenraeume (Update v0.2 Punkt 4, plan-schiedsrichter-innen.md Abschnitt 10).
// Aufruf: node check_innen.mjs                Karten 26-299 aus Projekt/data
//         node check_innen.mjs --zeige 31      Grundriss als Text
//         node check_innen.mjs --synth 500     500 zufaellige Raeume aus buildInterior (Stresstest)
//         node check_innen.mjs --vorher <dir>  zusaetzlich Vergleich mit gesicherten alten Karten (R14)
// Auch in gen_world.mjs: auditMaps(maps). Exitcode 1 bei FEHLER.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { PROJ } from './lib.mjs';
import { flags, kindOf, isA4, isTischA2, kennzahlen, hashSeed } from './interior_kit.mjs';
import { PAIRS_V, PAIRS_H, AVOID, STERN_OBEN, RUESTUNG, BARREN, WAFFENGESTELL } from './interior_parts.mjs';

const K = (x, y) => x + ',' + y;
const DX = { 2: 0, 4: -1, 6: 1, 8: 0 }, DY = { 2: 1, 4: 0, 6: 0, 8: -1 }, BIT = { 2: 1, 4: 2, 6: 4, 8: 8 };
const RUG = new Set([18, 19, 26, 27, 34, 35, 42, 43]), OVERLAY = new Set([22, 30, 38, 46, 21, 29, 37, 45]);
const WINDOW_TOP = new Set([16, 17, 18, 32, 33, 34, 35]), WALL2_TOP = new Set([...WINDOW_TOP, 134, 144, 145, 146, 147]);
const TABLE_B = new Set([96, 97, 98, 100, 107, 108]);
const PAIR_BOTTOM = new Map([...PAIRS_V].map(([a, b]) => [b, a]));

function parseNote(note = '') {
  const o = {};
  const r = note.match(/<Raum:([^/>]+)\/([^>]*)>/); if (r) { o.type = r[1]; o.variant = r[2]; }
  const v = note.match(/<Volk:([^>]+)>/); if (v) o.volk = v[1];
  const e = note.match(/<Empore:(\d+),(\d+),(\d+),(\d+),(\w+)>/); if (e) o.empore = { x0: +e[1], x1: +e[2], y0: +e[3], edge: +e[4], typ: e[5] };
  const t = note.match(/<Treppen:([^>]+)>/); if (t) o.treppen = t[1].split(';').map(s => s.split(',').map(Number)).map(([sx, edge, foot]) => ({ sx, edge, foot }));
  const f = note.match(/<Feuer:([^>]+)>/); if (f) o.feuer = f[1].split(';').map(s => s.split(',').map(Number));
  return o;
}
const hasCode = (e, code) => e.pages.some(p => p.list.some(c => c.code === code));
const imgOf = e => e.pages[0] && e.pages[0].image && e.pages[0].image.characterName;
// Nennt ein Text die Figur? Vorname („Hilde“) oder Rolle als Wortstamm: „Händlerin“ -> „Händl“, „Reisender“ -> „Reisend“,
// „Barde“ -> „Bard“; „-mann“ auch in der Mehrzahl („Bergmann“ -> „Bergleut“, „Bergmänn“). Für G8 (Brüstung).
export function figurGenannt(name, text) {
  const [rolle, ...rest] = name.split(' '), vor = rest.join(' ');
  if (vor && text.includes(vor)) return true;
  const ohneIn = rolle.replace(/in$/, ''), kurz = ohneIn.replace(/(er|en|e)$/, '');
  const staemme = [[rolle, ohneIn, kurz].filter(s => s.length >= 4).sort((a, b) => a.length - b.length)[0] || rolle];
  if (/mann$/.test(rolle)) staemme.push(rolle.replace(/mann$/, 'leut'), rolle.replace(/mann$/, 'männ'));
  return staemme.some(s => text.includes(s));
}

// Ein Raum: { id, name, map } -> { level: 'ok'|'WARNUNG'|'FEHLER', errors: [], warns: [], stats, thekenpaare }
export function auditRoom({ id, name, map }) {
  const F = flags(), W = map.width, H = map.height, data = map.data, note = parseNote(map.note);
  const get = (x, y, z) => data[(z * H + y) * W + x];
  const errors = [], warns = [], E = msg => errors.push(msg), Wn = msg => warns.push(msg);
  const events = map.events.filter(Boolean);
  const evAt = new Map(); for (const e of events) { const k = K(e.x, e.y); if (!evAt.has(k)) evAt.set(k, []); evAt.get(k).push(e); }
  const blocksEv = (x, y) => (evAt.get(K(x, y)) || []).some(e => e.pages[0].priorityType === 1 && !e.pages[0].through);
  const pass = (x, y, d) => { for (let z = 3; z >= 0; z--) { const f = F[get(x, y, z)]; if (f & 0x10) continue; return (f & BIT[d]) === 0; } return false; };
  const anyPass = (x, y) => [2, 4, 6, 8].some(d => pass(x, y, d));
  const isCounter = (x, y) => [0, 1, 2, 3].some(z => get(x, y, z) && (F[get(x, y, z)] & 0x80));
  const inMap = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  if (!note.type) E('R13 Notiz <Raum:…> fehlt');
  const type = note.type || 'home';
  // R1 Tuergang
  const doorX = (W - 1) >> 1, ex = events.find(e => e.name === 'Ausgang');
  if (!ex) E('R1 kein Ausgang'); else if (ex.x !== doorX || ex.y !== H - 1) E(`R1 Ausgang auf ${ex.x},${ex.y} statt ${doorX},${H - 1}`);
  const entry = { x: doorX, y: H - 2 };
  // Breitensuche ab Ankunft
  const seen = new Set([K(entry.x, entry.y)]), q = [[entry.x, entry.y]];
  while (q.length) {
    const [x, y] = q.shift();
    for (const d of [2, 4, 6, 8]) {
      const nx = x + DX[d], ny = y + DY[d], k = K(nx, ny);
      if (!inMap(nx, ny) || seen.has(k) || !pass(x, y, d) || !pass(nx, ny, 10 - d) || blocksEv(nx, ny)) continue;
      seen.add(k); q.push([nx, ny]);
    }
  }
  const reach = (x, y) => seen.has(K(x, y));
  for (const [x, y] of [[doorX, H - 2], [doorX, H - 3]]) if (!reach(x, y) || blocksEv(x, y)) E(`R1 Türgang ${x},${y} nicht frei`);
  if (!reach(doorX - 1, H - 3) && !reach(doorX + 1, H - 3)) E('R1 kein freier Nachbar neben dem Türgang');
  // R2 tote Flaechen, R9 A4 begehbar
  let dead = 0, a4 = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!reach(x, y) && !blocksEv(x, y) && anyPass(x, y) && y < H - 1) dead++;
    if (reach(x, y) && isA4(get(x, y, 0))) a4++;
  }
  if (dead) E(`R2 ${dead} tote Felder`);
  if (a4) E(`R9 ${a4} begehbare A4-Zellen`);
  // R3/R11 Ereignisse: Ansprechfeld erreichbar, keine zwei auf einem Feld, nichts auf der Ankunft
  for (const [k, list] of evAt) if (list.length > 1) E(`R11 zwei Ereignisse auf ${k}: ${list.map(e => e.name).join(', ')}`);
  if (blocksEv(entry.x, entry.y)) E('R11 Ereignis auf dem Ankunftsfeld');
  const talkable = e => [2, 4, 6, 8].some(d => reach(e.x + DX[d], e.y + DY[d]) && !blocksEv(e.x + DX[d], e.y + DY[d]))
    || [2, 4, 6, 8].some(d => isCounter(e.x + DX[d], e.y + DY[d]) && reach(e.x + 2 * DX[d], e.y + 2 * DY[d]) && e.pages[0].priorityType === 1);
  const thekenpaare = [];
  for (const e of events) {
    if (e.name === 'Ausgang' || /^Deko:/.test(e.name)) continue;
    const hasContent = e.pages.some(p => p.list.length > 1);
    if (!hasContent) continue;
    if (!talkable(e)) E(`R3 ${e.name} (${e.x},${e.y}) nicht ansprechbar`);
    if (/^Untersuchen:/.test(e.name)) {
      if (anyPass(e.x, e.y) && !blocksEv(e.x, e.y)) E(`R11 ${e.name} liegt nicht auf einer gesperrten Zelle`);
      if (hasCode(e, 314) || hasCode(e, 126) || hasCode(e, 127) || hasCode(e, 128)) E(`R11 ${e.name} gibt etwas (nur Text erlaubt)`);
    }
    const isFig = imgOf(e) && !/^(Untersuchen|Deko):|^Truhe$|^Tier$/.test(e.name);
    if (isFig) {
      if (!anyPass(e.x, e.y) && !isCounter(e.x, e.y)) E(`R3 ${e.name} steht auf einer Sperre (${e.x},${e.y})`);
    }
    // R4 Theke
    if (hasCode(e, 302) || hasCode(e, 314)) {
      const cx = e.x, cy = e.y + 1;
      const counter = isTischA2(get(cx, cy, 1)) && isCounter(cx, cy);
      if (counter) {
        if (!reach(cx, cy + 1) || blocksEv(cx, cy + 1)) E(`R4 ${e.name}: Thekenplatz ${cx},${cy + 1} nicht frei`);
        if (get(cx, cy, 2) || get(cx, cy, 3) || blocksEv(cx, cy)) E(`R4 ${e.name}: Aufsatz vor dem Wirt`);
        const foot = [2, 4, 6, 8].some(d => reach(e.x + DX[d], e.y + DY[d]) && !blocksEv(e.x + DX[d], e.y + DY[d]));
        if (!foot) E(`R4 ${e.name}: nicht zu Fuß erreichbar`);
        thekenpaare.push({ name: e.name, x: e.x, y: e.y });
      } else if (type !== 'home') Wn(`R4 ${e.name}: keine Theke südlich`);
    }
  }
  // R5 Mehrteiler, R6 Wand, R7 Meiden, R8 Ebenen
  const isFaceCell = (x, y) => isA4(get(x, y, 0)) && y > 0 && y < H - 1 && x > 0 && x < W - 1;
  const lowerFace = y => y === 2 || (note.empore && note.empore.typ === 'galerie' && y === note.empore.edge + 2);
  let armor = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    for (const z of [2, 3]) {
      const id = get(x, y, z); if (!id) continue;
      if (AVOID.has(id)) E(`R7 Kachel ${id < 256 ? 'B' + id : 'C' + (id - 256)} auf ${x},${y}`);
      if (RUESTUNG.has(id)) armor++;
      if (BARREN.has(id) && !/kontor|grossschmiede/.test(note.variant || '')) E(`R7 Barren nur im Kontor und in der Großen Schmiede (${x},${y})`);
      if (PAIRS_V.has(id)) { const b = PAIRS_V.get(id); if (get(x, y + 1, 2) !== b && get(x, y + 1, 3) !== b) E(`R5 Oberteil ${id} ohne Unterteil auf ${x},${y}`); }
      if (PAIR_BOTTOM.has(id)) { const t = PAIR_BOTTOM.get(id); if (get(x, y - 1, 2) !== t && get(x, y - 1, 3) !== t) E(`R5 Unterteil ${id} ohne Oberteil auf ${x},${y}`); }
      for (const grp of PAIRS_H) { const i = grp.indexOf(id); if (i < 0) continue; const ok = grp.every((g, j) => get(x - i + j, y, 2) === g || get(x - i + j, y, 3) === g); if (!ok) E(`R5 Paar ${grp.join('+')} unvollständig bei ${x},${y}`); }
      if (isFaceCell(x, y)) {
        if (PAIRS_V.has(id) && !WALL2_TOP.has(id) && !lowerFace(y)) E(`R6 Oberteil ${id} nicht auf der unteren Frontreihe (${x},${y})`);
        if (WINDOW_TOP.has(id) && y !== 1) E(`R6 Fenster nicht auf der Nordwand (${x},${y})`);
      } else {
        if (STERN_OBEN.has(id) && !isFaceCell(x, y)) E(`R6 Stern-Oberteil ${id} nicht an einer Wandlinie (${x},${y})`);
        if (WAFFENGESTELL.has(id) && PAIRS_V.has(id)) E(`R7 Waffengestell nicht an der Wand (${x},${y})`);
      }
    }
    if (isFaceCell(x, y)) {
      const n = (get(x, y, 2) ? 1 : 0) + (get(x, y, 3) ? 1 : 0) + (evAt.get(K(x, y)) || []).filter(e => imgOf(e)).length;
      if (n > 1) E(`R6 Frontzelle ${x},${y} mehrfach belegt`);
    }
    const k1 = kindOf(get(x, y, 1)), k0 = kindOf(get(x, y, 0));
    if (RUG.has(k1)) E(`R8 Teppich auf Ebene 1 (${x},${y})`);
    if (isTischA2(get(x, y, 0)) || isTischA2(get(x, y, 2))) E(`R8 A2-Tisch nicht auf Ebene 1 (${x},${y})`);
    if (OVERLAY.has(k0) || OVERLAY.has(kindOf(get(x, y, 2)))) E(`R8 Überlagerung nicht auf Ebene 1 (${x},${y})`);
    if (get(x, y, 5)) E(`R8 Ebene 5 belegt (${x},${y})`);
  }
  if (armor > 2) E(`R7 ${armor} Rüstungsständer (höchstens 2)`);
  if (armor && !['smith', 'elder'].includes(type)) E('R7 Rüstungsständer nur in Schmiede, Waffenhändler und Wachthauptmann');
  // Fenster nie ueber einem Oberteil (y1 Fenster, y2 muss das Fenster-Unterteil sein)
  for (let x = 1; x < W - 1; x++) { const t = get(x, 1, 2); if (WINDOW_TOP.has(t) && get(x, 2, 2) !== PAIRS_V.get(t)) E(`R6 Fenster über anderem Teil (${x},1)`); }
  // R10 Zeltwand
  if (note.volk === 'zelt' && kindOf(get(0, 0, 0)) !== 118) E('R10 Zelt ohne Zeltwand');
  // R12 Feuer
  if (['inn', 'home'].includes(type) && !(note.feuer && note.feuer.length)) E('R12 kein Feuer-Anker');
  for (const [fx, fy] of note.feuer || []) {
    const fe = (evAt.get(K(fx, fy)) || []).find(e => imgOf(e) && /Flame|Other2/.test(imgOf(e)));
    if (!fe) E(`R12 Feuer-Anker ${fx},${fy} ohne Flamme`);
  }
  // G1-G7 Galerie und Podest
  if (note.empore) {
    const g = note.empore, st = note.treppen || [];
    if (!st.length) E('G7 <Treppen> fehlt in der Notiz');
    const gal = (x, y) => x >= g.x0 && x <= g.x1 && y >= g.y0 && y <= g.edge;
    const stair = (x, y) => st.some(s => x >= s.sx && x <= s.sx + 2 && y >= s.edge && y <= s.foot);
    let edges = 0;
    for (let y = g.y0; y <= g.edge; y++) for (let x = g.x0; x <= g.x1; x++) {
      if (!reach(x, y)) continue;
      for (const d of [2, 4, 6, 8]) {
        const nx = x + DX[d], ny = y + DY[d];
        if (!pass(x, y, d) || !pass(nx, ny, 10 - d)) continue;
        if (!gal(nx, ny) && !stair(nx, ny)) edges++;
      }
    }
    if (edges) E(`G2 ${edges} Schritte von der Galerie nach draußen`);
    for (const s of st) {
      for (let y = s.edge; y <= s.foot; y++) if (!reach(s.sx + 1, y)) E(`G3 Treppenmitte ${s.sx + 1},${y} nicht begehbar`);
      if (g.typ === 'galerie') for (let y = s.edge + 1; y <= s.foot; y++) for (const xx of [s.sx, s.sx + 2]) if (reach(xx, y)) E(`G3 Treppenrand ${xx},${y} begehbar`);
    }
    if (g.typ === 'galerie') {
      for (let x = g.x0; x <= g.x1; x++) if (!stair(x, g.edge) && !get(x, g.edge, 3)) E(`G4 Lücke in der Brüstung bei ${x},${g.edge}`);
    } else for (let x = g.x0; x <= g.x1; x++) if (!stair(x, g.edge + 1) && reach(x, g.edge + 1)) E(`G4 Front unter dem Podest begehbar bei ${x},${g.edge + 1}`);
    for (let x = g.x0; x <= g.x1; x++) { const t = get(x, g.edge, 2); if (t && (WINDOW_TOP.has(t) || PAIRS_V.has(t))) E(`G5 Teil auf der Brüstung bei ${x},${g.edge}`); }
    // G1: Galerie nur ueber eine Treppe: ohne Treppenzellen ist keine Galeriezelle erreichbar
    const seen2 = new Set([K(entry.x, entry.y)]), q2 = [[entry.x, entry.y]];
    while (q2.length) {
      const [x, y] = q2.shift();
      for (const d of [2, 4, 6, 8]) {
        const nx = x + DX[d], ny = y + DY[d], k = K(nx, ny);
        if (!inMap(nx, ny) || seen2.has(k) || stair(nx, ny) || !pass(x, y, d) || !pass(nx, ny, 10 - d) || blocksEv(nx, ny)) continue;
        seen2.add(k); q2.push([nx, ny]);
      }
    }
    for (let y = g.y0; y <= g.edge; y++) for (let x = g.x0; x <= g.x1; x++) if (seen2.has(K(x, y))) { E(`G1 Galerie ohne Treppe erreichbar (${x},${y})`); y = 1e9; break; }
    if (gal(entry.x, entry.y)) E('G7 Ankunft auf der Galerie');
    // G8 Brüstung: Der Text beschreibt den Blick nach unten. Jede Figur, die er nennt, steht unten, nicht oben auf der Galerie.
    const br = events.find(e => e.name === 'Untersuchen: Brüstung');
    if (br) {
      const text = br.pages.flatMap(p => p.list.filter(c => c.code === 401).map(c => c.parameters[0])).join(' ');
      for (const e of events) {
        const bild = imgOf(e);
        if (!bild || /^[!$]|^Nature$/.test(bild) || /^(Untersuchen|Deko):|^(Truhe|Tier|Ausgang)$/.test(e.name)) continue;
        if (figurGenannt(e.name, text) && gal(e.x, e.y)) E(`G8 Brüstungstext nennt ${e.name}, die Figur steht oben auf der Galerie (${e.x},${e.y})`);
      }
    }
  }
  // D Dichte (WARNUNG)
  const zone = type === 'inn' ? (note.empore && note.empore.typ === 'galerie' ? { x0: 1, x1: W - 2, y0: note.empore.edge + 4, y1: H - 2 } : { x0: 1, x1: W - 2, y0: 3, y1: H - 2 }) : null;
  const evImg = events.filter(e => imgOf(e) && e.name !== 'Ausgang').map(e => ({ x: e.x, y: e.y, bild: true }));
  const kz = kennzahlen({ W, H, data, typ: null, doorX, events: evImg, zone });
  const target = { home: [0.65, 2], shop: [0.65, 2], smith: [0.65, 2], elder: [0.70, 3], inn: [0.72, 3] }[type] || [0.65, 2];
  if (kz.center > target[0] + 1e-9) Wn(`D Mitte ${Math.round(kz.center * 100)} % objektfrei (Ziel höchstens ${Math.round(target[0] * 100)} %)`);
  if (kz.maxSq > target[1]) Wn(`D leeres Quadrat ${kz.maxSq}x${kz.maxSq} (Ziel ${target[1]}x${target[1]})`);
  if (kz.wall < 0.6) Wn(`D Nordwand nur ${Math.round(kz.wall * 100)} % belegt`);
  const objAt = (x, y) => kz.obj(x, y);
  const cy = H - 2;
  if (!objAt(1, cy) || !objAt(W - 2, cy)) Wn('D untere Ecken nicht beide belegt');
  let group = false;
  for (let y = 4; y < H - 1 && !group; y++) for (let x = 1; x < W - 1; x++) if (isTischA2(get(x, y, 1)) || TABLE_B.has(get(x, y, 2)) || kindOf(get(x, y, 0)) === 10) { group = true; break; }
  if (!group) Wn('D keine Mittelgruppe');
  const looks = events.filter(e => /^Untersuchen:/.test(e.name) && e.name !== 'Untersuchen: Brüstung').length;
  if (looks < 1 || looks > 3) E(`Untersuchen ${looks} (1–3 verlangt)`);
  const lights = events.filter(e => /^Deko:/.test(e.name) || (/^Untersuchen:/.test(e.name) && /Flame/.test(imgOf(e) || ''))).length;
  if (!lights) E('kein Licht');
  const hash = hashSeed(JSON.stringify(data.slice(W * H, 4 * W * H)));
  const stats = { reach: seen.size, dead, a4, center: +kz.center.toFixed(2), maxSq: kz.maxSq, wall: +kz.wall.toFixed(2), looks, lights };
  return { id, name, type, variant: note.variant, volk: note.volk, level: errors.length ? 'FEHLER' : warns.length ? 'WARNUNG' : 'ok', errors, warns, stats, thekenpaare, hash, empore: note.empore || null };
}

// Alle Innenraeume einer Kartensammlung { id: { map, name } }
export function auditMaps(maps, { vorher = null } = {}) {
  const res = [];
  for (const [id, m] of Object.entries(maps)) if (+id >= 26 && +id < 300) res.push(auditRoom({ id: +id, name: m.name, map: m.map }));
  // R10 Vielfalt: keine zwei Raeume mit gleichen Ebenen 1-3; im Ort keine zwei Wohnhaeuser mit gleicher (Vorlage, Spiegel)
  const byHash = new Map();
  for (const r of res) { if (byHash.has(r.hash)) { r.errors.push(`R10 gleich wie ${byHash.get(r.hash)}`); r.level = 'FEHLER'; } else byHash.set(r.hash, r.name); }
  const byTpl = new Map();
  for (const r of res) if (r.type === 'home') {
    const town = (r.name || '').split(':')[0], key = town + '|' + r.variant;
    if (byTpl.has(key)) { r.errors.push(`R10 gleiche Vorlage ${r.variant} wie ${byTpl.get(key)}`); r.level = 'FEHLER'; } else byTpl.set(key, r.name);
  }
  // R14 Invarianten gegen alte Karten
  if (vorher) for (const r of res) {
    const f = path.join(vorher, `Map${String(r.id).padStart(3, '0')}.json`);
    if (!fs.existsSync(f)) { r.errors.push('R14 Karte fehlt im alten Stand'); r.level = 'FEHLER'; continue; }
    const old = JSON.parse(fs.readFileSync(f, 'utf8')), now = maps[r.id].map;
    if ((old.displayName || '') !== (now.displayName || '')) { r.errors.push(`R14 Name geändert: ${old.displayName} -> ${now.displayName}`); r.level = 'FEHLER'; }
    const oe = old.events.filter(Boolean), ne = now.events;
    for (const e of oe) { const n = ne[e.id]; if (!n || n.name !== e.name) { r.errors.push(`R14 Ereignis ${e.id} (${e.name}) fehlt oder heißt anders`); r.level = 'FEHLER'; } }
    const maxOld = Math.max(0, ...oe.map(e => e.id));
    const newOnes = ne.filter(e => e && !oe.some(o => o.id === e.id));
    if (newOnes.some(e => e.id <= maxOld)) { r.errors.push('R14 neue Ereignisse nicht hinten'); r.level = 'FEHLER'; }
  }
  if (vorher) {
    const infosOld = path.join(vorher, 'MapInfos.json');
    if (fs.existsSync(infosOld)) {
      const old = JSON.parse(fs.readFileSync(infosOld, 'utf8')).filter(m => m && m.id >= 26 && m.id < 300);
      for (const m of old) if (!maps[m.id] || maps[m.id].name !== m.name) res.push({ id: m.id, name: m.name, level: 'FEHLER', errors: ['R14 Karte fehlt oder Name geändert'], warns: [], stats: {} });
      for (const r of res) if (!old.some(m => m.id === r.id)) { r.errors.push('R14 neue Karten-ID'); r.level = 'FEHLER'; }
    }
  }
  const errors = res.filter(r => r.level === 'FEHLER').length, warns = res.filter(r => r.level === 'WARNUNG').length;
  const lines = res.map(r => `${String(r.id).padStart(3)} ${r.level === 'ok' ? 'ok' : r.level} ${r.name} [${r.type}/${r.variant}] ${JSON.stringify(r.stats)}${r.errors.length ? ' | ' + r.errors.join('; ') : ''}${r.warns.length ? ' | ' + r.warns.join('; ') : ''}`);
  const theken = res.flatMap(r => (r.thekenpaare || []).map(t => ({ id: r.id, ...t })));
  return { res, errors, warns, lines, theken, summary: `Innenräume: ${res.length}, FEHLER ${errors}, WARNUNG ${warns}, Theken ${theken.length}` };
}

// Textgrundriss
export function zeige(map) {
  const F = flags(), W = map.width, H = map.height, d = map.data, get = (x, y, z) => d[(z * H + y) * W + x];
  const ev = new Map(map.events.filter(Boolean).map(e => [K(e.x, e.y), e]));
  const out = [];
  for (let y = 0; y < H; y++) {
    let s = String(y).padStart(2) + ' ';
    for (let x = 0; x < W; x++) {
      const e = ev.get(K(x, y)); let ch;
      const top = [3, 2, 1, 0].find(z => get(x, y, z) && !(F[get(x, y, z)] & 0x10));
      const blocked = top === undefined ? true : (F[get(x, y, top)] & 15) === 15;
      if (isA4(get(x, y, 0))) ch = get(x, y, 2) || get(x, y, 3) ? 'o' : (y === 0 || y === H - 1 || x === 0 || x === W - 1 ? '#' : '=');
      else if (get(x, y, 0) >= 1536 && get(x, y, 0) < 2048 && get(x, y, 0) !== 1536 + 53) ch = 'S';
      else if (isTischA2(get(x, y, 1))) ch = 'T';
      else if (get(x, y, 2) || get(x, y, 3)) ch = blocked ? 'x' : 'h';
      else if (RUG.has(kindOf(get(x, y, 0)))) ch = '~';
      else ch = '.';
      if (get(x, y, 3) && (F[get(x, y, 3)] & 15) === 15 && !get(x, y, 2) && !isTischA2(get(x, y, 1))) ch = '-';
      if (e) ch = e.name === 'Ausgang' ? 'A' : /^Deko:/.test(e.name) ? '*' : /^Untersuchen:/.test(e.name) ? '?' : e.name === 'Truhe' ? 'C' : e.name === 'Tier' ? 'c' : 'N';
      s += ch;
    }
    out.push(s);
  }
  return out.join('\n');
}

// Raum aus buildInterior als Karte mit Ereignissen (fuer --synth)
function roomToMap(room, name) {
  const ev = [null], add = (x, y, nm, page) => ev.push({ id: ev.length, name: nm, note: '', x, y, pages: [page] });
  const pg = (o = {}) => ({ conditions: {}, directionFix: false, image: { tileId: 0, characterName: o.img || '', direction: o.dir || 2, pattern: 1, characterIndex: 0 },
    list: [...(o.list || []), { code: 0, indent: 0, parameters: [] }], priorityType: o.prio ?? 1, trigger: o.trig ?? 0, through: false });
  const txt = [{ code: 101, indent: 0, parameters: ['', 0, 0, 2] }, { code: 401, indent: 0, parameters: ['…'] }];
  add(room.exit.x, room.exit.y, 'Ausgang', pg({ prio: 0, trig: 1, list: [{ code: 201, indent: 0, parameters: [0, 1, 0, 0, 0, 0] }] }));
  for (const [k, s] of Object.entries(room.spots)) {
    if (k === 'extra' || (k === 'chest' && room.theme !== 'truhe')) continue;
    const isKeeper = k === 'keeper';
    add(s.x, s.y, k.startsWith('chest') ? 'Truhe' : k, pg({ img: k.startsWith('chest') ? '!Chest' : 'People1', dir: s.dir, list: isKeeper ? [...txt, { code: room.type === 'inn' ? 314 : 302, indent: 0, parameters: [0, 0] }] : txt }));
  }
  if (room.bruestung) add(room.bruestung.x, room.bruestung.y, 'Untersuchen: Brüstung', pg({ list: txt }));
  for (const l of room.looks) add(l.x, l.y, 'Untersuchen: ' + l.titel, pg({ img: l.image ? l.image.name : '', list: txt }));
  for (const d of room.deko) add(d.x, d.y, 'Deko: ' + d.name, pg({ img: d.image.name }));
  if (room.tier) add(room.tier.x, room.tier.y, 'Tier', pg({ img: 'Nature', list: txt }));
  return { width: room.width, height: room.height, data: room.data, note: room.note, displayName: name, events: ev };
}

// ---------- Kommandozeile ----------
const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  const args = process.argv.slice(2), opt = n => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
  const DATA = path.join(PROJ, 'data');
  const loadMaps = () => {
    const infos = JSON.parse(fs.readFileSync(path.join(DATA, 'MapInfos.json'), 'utf8')), maps = {};
    for (const m of infos) if (m && m.id >= 26 && m.id < 300) maps[m.id] = { name: m.name, map: JSON.parse(fs.readFileSync(path.join(DATA, `Map${String(m.id).padStart(3, '0')}.json`), 'utf8')) };
    return maps;
  };
  if (opt('--zeige')) {
    const id = +opt('--zeige'), maps = loadMaps(), m = maps[id];
    if (!m) { console.log('Karte fehlt:', id); process.exit(1); }
    console.log(`${id} ${m.name} ${m.map.width}x${m.map.height} ${m.map.note}`);
    console.log(zeige(m.map));
    const r = auditRoom({ id, name: m.name, map: m.map });
    console.log(r.level, JSON.stringify(r.stats), r.errors.join('; '), r.warns.join('; '));
  } else if (opt('--synth')) {
    const N = +opt('--synth') || 100;
    const { buildInterior, resetInteriors } = await import('./interiors.mjs');
    const { rng } = await import('./lib.mjs');
    const r = rng(12345), pick = a => a[Math.floor(r() * a.length)];
    const styles = ['gruen', 'meer', 'wald', 'berg', 'sand', 'nord', 'moor', 'kreuz'];
    const towns = ['Lindenfeld', 'Möwenkap', 'Sylvenheim', 'Felsenhall', 'Oase Sahir', 'Frostwacht', 'Moorwinkel', 'Kreuzweg', 'Testdorf'];
    const themes = [null, 'auftrag:27', 'auftrag:4', 'auftrag:9', 'auftrag:3', 'auftrag:8', 'auftrag:1', 'truhe', 'hinweis', 'heilen', 'lehre', 'tausch', 'koch', 'familie', 'hof', 'heilerin', 'stall'];
    const shopNames = ['Krämerladen', 'Fischmarkt und Vorräte', 'Kräuterhütte', 'Basarzelt', 'Pelzhandel', 'Vorratslager', 'Sumpfkräuter', 'Handelskontor', 'Laden'];
    const smithNames = ['Schmiede', 'Werft und Waffen', 'Stabschnitzer', 'Große Schmiede', 'Klingenzelt', 'Eisschmiede', 'Reusenmacher', 'Waffenhändler'];
    const elderNames = ['Haus der Ältesten', 'Haus der Baumhüterin', 'Zelt der Sippenmutter', 'Haus des Wachthauptmanns', 'Halle des Steinrats', 'Hütte der Moormutter'];
    let fehler = 0, warn = 0, n = 0; const t0 = Date.now(); const fails = [];
    for (let i = 0; i < N; i++) {
      if (i % 40 === 0) resetInteriors();
      const type = pick(['home', 'home', 'home', 'home', 'shop', 'smith', 'elder', 'inn']);
      const town = pick(towns), style = pick(styles);
      const name = type === 'home' ? `Haus Test${i}` : type === 'shop' ? pick(shopNames) : type === 'smith' ? pick(smithNames) : type === 'elder' ? pick(elderNames) : `Gasthaus Test${i}`;
      const room = buildInterior({ type, style, name: name + (type !== 'home' ? '' : ''), town: type === 'home' ? town + (i % 7) : town, outerW: pick([3, 4, 5, 6, 7]), theme: type === 'home' ? pick(themes) : null });
      const res = auditRoom({ id: 900 + i, name: `${town}: ${name}`, map: roomToMap(room, name) });
      n++;
      if (room.problems.length || res.level === 'FEHLER') { fehler++; fails.push(`${type} ${town} ${name} ${style}: ${[...room.problems, ...res.errors].join('; ')}`); }
      else if (res.level === 'WARNUNG') warn++;
    }
    for (const f of fails.slice(0, 30)) console.log('FEHLER', f);
    console.log(`Synth: ${n} Räume, FEHLER ${fehler}, WARNUNG ${warn}, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
    if (fehler) process.exitCode = 1;
  } else {
    const maps = loadMaps(), vorher = opt('--vorher');
    const au = auditMaps(maps, { vorher });
    for (const l of au.lines) console.log(l);
    console.log('Theken:', au.theken.map(t => `${t.id}:${t.name}@${t.x},${t.y}`).join(' '));
    console.log(au.summary);
    if (au.errors) process.exitCode = 1;
  }
}
