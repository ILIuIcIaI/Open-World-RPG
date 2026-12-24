// Gemuetliche Innenraeume (Update v0.2 Punkt 4, Planung/v0.2/plan-schiedsrichter-innen.md Abschnitt 7): nur Rezepte.
// Baukasten (Plan, tryPut, Galerie, Formen, Schatten) in interior_kit.mjs, Daten (Voelker, Teile, Texte) in interior_parts.mjs.
// Jedes Teil geht ueber tryPut: Pflichtfelder bleiben erreichbar, keine toten Flaechen, Galerie nur ueber die Treppe.
import { Plan, AT, B, C, A5, hashSeed, flags, kindOf, isA4, isTischA2, kennzahlen, shapeRoom, shadows, DX, DY } from './interior_kit.mjs';
import {
  VOLK, DOPPELBETT, GROSSKAMIN, KLAVIER, UHR, SPIEGEL, WANDTEPPICH, SCHRANK, WELTKARTE, GEMAELDE, NACHTTISCH, ESSE,
  LIGHTS, ENSEMBLES, NAME_THEME, THEMES, LOOKS, AUSHANG, BRUESTUNG, LOOK_TITEL, GALERIE_TRUHE, GEDECK_TOP, GEDECK_BOTTOM,
  MITTELSTUECK, RAIL, TREPPE, SITZ
} from './interior_parts.mjs';

const K = (x, y) => x + ',' + y;
const isPair = p => p && !Array.isArray(p) && p.w;
const asPiece = p => isPair(p) ? p : [B(p[0]), B(p[1])];      // VOLK-Eintraege [oben, unten] sind B-Kacheln
const widthOf = p => isPair(p) ? p.w : 1;

// ---------- Vorlagen der Wohnhaeuser (7.2) ----------
const MODW = { B: 1, D: 2, n: 1, F: 1, w: 1, T: 1, K: 1, G: 3, R: 1, S: 1, U: 1, k: 3, t: 1, P: 1, '-': 1, A: 1 };
const TPL = {
  H1: 'B n B w R K F k R', H2: 'k F G R B n B', H3: 'D n F K A F S R t P', H4: 'S k F K A B n B -',
  H5: 'B n B F R G F k R', H6: 'D n F A K w F k S t', H7: 'S R F k K F A B n B P', H8: 'k F R G w D n t'
};
const TPL_BY_SIZE = { 13: ['H1', 'H2', 'H3', 'H4'], 15: ['H5', 'H6', 'H7', 'H8'] };
const REG = new Map();     // je Ort: laufende Nummer je Groesse und vergebene (Vorlage, Spiegel)
export function resetInteriors() { REG.clear(); }
function chooseTemplate(town, size, theme) {
  if (!REG.has(town)) REG.set(town, { n: {}, used: new Set() });
  const reg = REG.get(town), n = reg.n[size] = (reg.n[size] ?? -1) + 1, s = hashSeed(town) % 4, names = TPL_BY_SIZE[size];
  for (const onlyD of theme === 'familie' ? [true, false] : [false]) for (let j = 0; j < 8; j++) {
    const i = n + s + j, tpl = names[i % 4], mirror = ((Math.floor(i / 4) + s) % 2) === 1;
    if (onlyD && !TPL[tpl].includes('D')) continue;
    const key = tpl + (mirror ? 'm' : '');
    if (reg.used.has(key)) continue;
    reg.used.add(key); return { tpl, mirror, n, warn: null };
  }
  const i = n + s;   // mehr als 8 gleich grosse Haeuser: Wiederholung (R10 meldet das)
  return { tpl: names[i % 4], mirror: ((Math.floor(i / 4) + s) % 2) === 1, n, warn: 'mehr als 8 gleich große Wohnhäuser im Ort' };
}

// ---------- Groessen (3.8) ----------
const INN_VARIANT = {
  Lindenfeld: 'linde', Kreuzweg: 'kreuz', Frostwacht: 'frost', Sylvenheim: 'moos', Felsenhall: 'amboss', 'Möwenkap': 'anker', 'Oase Sahir': 'oase', Moorwinkel: 'pfahl'
};
const INN_SIZE = { linde: [21, 17], kreuz: [23, 17], frost: [21, 17], moos: [21, 17], amboss: [21, 17], anker: [19, 14], oase: [19, 14], pfahl: [19, 13] };
const INN_HULL = { linde: [99, 107, 24], kreuz: [113, 121, 16], frost: [97, 105, 33], moos: [96, 104, 24], amboss: [80, 88, 25], anker: [98, 106, 24], oase: [115, 123, 17], pfahl: [119, 127, 24] };
const INN_VOLK = { linde: 'gruen', kreuz: 'kreuz', frost: 'nord', moos: 'wald', amboss: 'berg', anker: 'meer', oase: 'sand', pfahl: 'moor' };

// ---------- Einstieg (7.1) ----------
export function buildInterior({ type, style, name, town, key = null, outerW = 5, theme = null }) {
  const warn = [];
  let volk = /zelt/i.test(name) ? 'zelt' : (VOLK[style] ? style : 'gruen');
  if (!VOLK[style] && !/zelt/i.test(name)) warn.push(`unbekannter Stil ${style}`);
  let kind = type;
  if (!['home', 'inn', 'shop', 'smith', 'elder'].includes(type)) { warn.push(`unbekannter Typ ${type}, gebaut wie Wohnhaus`); kind = 'home'; outerW = 6; }
  const seed = hashSeed(`${town}|${name}`), V = VOLK[volk];
  let W, H, hull, variant = '';
  if (kind === 'inn') {
    variant = INN_VARIANT[town] || 'pfahl';
    [W, H] = INN_SIZE[variant];
    const h = INN_HULL[variant]; hull = { top: h[0], face: h[1], floor: h[2] };
    if (!INN_VARIANT[town]) warn.push(`kein Gasthaus-Plan fuer ${town}, kompakte Variante`);
  } else {
    [W, H] = kind === 'home' ? (outerW <= 5 ? [13, 10] : [15, 11]) : [15, 11];
    const hs = V.huellen, h = hs[seed % hs.length];
    hull = { top: h[0], face: h[1], floor: h[2] };
  }
  const P = new Plan({ W, H, hull, volk, V, type: kind, variant, seed, name, town });
  P.notes.push(...warn);
  P.shell();
  const o = { type: kind, name, town, key, theme: theme || NAME_THEME[name] || null, outerW };
  if (kind === 'home') buildHome(P, o);
  else if (kind === 'shop' || kind === 'smith') buildShop(P, o);
  else if (kind === 'elder') buildElder(P, o);
  else buildInn(P, o);
  return finishRoom(P, o);
}

// ---------- kleine Helfer ----------
function lookAt(P, x, y, key, talk = { x, y: y + 1 }) { return { x, y, key, talk }; }
function windowPiece(P) { const f = P.V.fenster || []; return f.length ? P.rnd(f).map(B) : null; }
function singlePictures(P) { return [...(P.V.bilder || []).filter(b => !isPair(b)), ...(P.V.wand || [])]; }
// Bild auf y1 (oder Wanddeko auf y2, dann untersuchbar), sonst nichts
function picture(P, x, row = 1) {
  const pics = singlePictures(P); if (!pics.length) return false;
  return P.wallDeco(x, row, P.rnd(pics), { tag: 'Bild' });
}
function wallTapestry(P, x) { return P.tryPut([[x, 1, 2, B(WANDTEPPICH[0])], [x, 2, 2, B(WANDTEPPICH[1])]], { tag: 'Wandteppich' }); }
function light(P, x, y, art) { const name = (P.V.licht || {})[art] || art; if (!LIGHTS[name]) return false; return P.addDeko(x, y, name); }
function pickLook(piece) {
  const top = isPair(piece) ? piece.oben[0] : piece[0];
  if ([64, 65].includes(top)) return 'regal_brot';
  if ([68].includes(top)) return 'arznei';
  if ([69, 70].includes(top)) return 'buecher';
  if ([50, 51].includes(top)) return 'schrank';
  if ([53, 54].includes(top)) return 'weinregal';
  return 'regal';
}
// Ein Ensemble in der Ecke links (1, H-2) oder rechts (W-2, H-2) setzen; dy0 verschiebt nach oben (Gasthaus-Galerie egal)
function ensemble(P, name, side, { y = P.H - 2 } = {}) {
  const e = ENSEMBLES[name]; if (!e) return false;
  if (name === 'kontor' && !['kontor', 'grossschmiede'].includes(P.variant)) return false;   // Barren C200-203 nur dort (6.4)
  const cells = e.map(([dx, dy, id]) => [side === 'links' ? 1 + dx : P.W - 2 - dx, y + dy, 2, id]);
  if (!P.tryPut(cells, { tag: 'Ensemble ' + name })) return false;
  const fass = cells.find(c => c[3] === B(209));     // Fass: Untersuchen-Kandidat, Ansprechfeld seitlich oder oben
  if (fass) for (const t of [{ x: fass[0], y: fass[1] - 1 }, { x: fass[0] + 1, y: fass[1] }, { x: fass[0] - 1, y: fass[1] }]) lookCand(P, fass[0], fass[1], 'fass', t);
  return true;
}
// Untersuchen-Kandidat ohne reserviertes Ansprechfeld (wird am Ende geprueft)
function lookCand(P, x, y, key, talk = { x, y: y + 1 }) { P.looks.push({ x, y, key, talk }); }

// ---------- Wohnhaus (7.2) ----------
function buildHome(P, o) {
  const { W, H, V } = P, size = W;
  const theme = o.theme, T = THEMES[theme] || {};
  const ch = chooseTemplate(o.town, size, theme);
  if (ch.warn) P.notes.push('WARNUNG ' + ch.warn);
  P.mirror = ch.mirror; P.variant = ch.tpl + (ch.mirror ? 'm' : ''); P.variantNo = ch.n; P.theme = theme;
  const mods = TPL[ch.tpl].split(' ');
  if (!mods.includes('A')) { const i = mods.indexOf('R'); if (i >= 0) mods[i] = 'A'; }
  let x = 1; const placed = [];
  for (let i = 0; i < mods.length; i++) { const m = mods[i], w = MODW[m]; placed.push({ m, x: P.mx(x, w), w, next: mods[i + 1] || null }); x += w; }
  if (x - 1 !== W - 2) P.problems.push(`Vorlage ${ch.tpl} hat Breite ${x - 1}, erwartet ${W - 2}`);
  const ctx = { fire: null, herd: null, niches: [], aX: null, pairDone: new Set() };
  // 1. Feuer zuerst (Pflicht), dann die anderen Module der Nordwand
  for (const p of placed) if (p.m === 'K' || p.m === 'G') homeModule(P, p, ctx, T, theme);
  if (ctx.fire === null) {             // Ersatz: Feuerschale vor der Wand
    for (const p of placed) if (ctx.fire === null && P.tryPut([], { block: [{ x: p.x, y: 3 }], deko: [{ x: p.x, y: 3, name: 'feuerschale', image: img('feuerschale'), anim: true }], tag: 'Feuerschale' })) { ctx.fire = p.x; P.feuer.push([p.x, 3]); }
    if (ctx.fire === null) P.problems.push('kein Feuer');
  }
  for (const p of placed) if (p.m !== 'K' && p.m !== 'G') homeModule(P, p, ctx, T, theme);
  // 2. Kaminplatz: Ansprechfeld (fx,4) frei, Teppich 3x2, Katze mit 40 %
  const fx = ctx.fire;
  if (fx !== null) {
    P.reserve(fx, 4, 'Kamin');
    P.rug(fx - 1, 4, 3, 2, P.rnd(V.teppiche));
    if (P.chance(0.4)) for (const cx of P.chance(0.5) ? [fx - 1, fx + 1] : [fx + 1, fx - 1]) if (tier(P, cx, 4, cx < fx ? 6 : 4)) break;
  }
  // 3. Truhe in der ersten freien Nische (x,3) unter F, w oder -
  let chestOk = false;
  for (const nx of ctx.niches) if (!chestOk && P.spot('chest', { x: nx, y: 3, talk: { x: nx, y: 4 } })) chestOk = true;
  if (!chestOk) for (const c of [{ x: 1, y: 5, t: { x: 2, y: 5 } }, { x: W - 2, y: 5, t: { x: W - 3, y: 5 } }, { x: 1, y: 6, t: { x: 2, y: 6 } }, { x: W - 2, y: 6, t: { x: W - 3, y: 6 } }])
    if (!chestOk && P.spot('chest', { x: c.x, y: c.y, talk: c.t, dir: 2 })) chestOk = true;
  if (!chestOk) P.problems.push('kein Platz fuer die Truhe');
  else if (theme !== 'truhe') P.phantom.add(K(P.spots.chest.x, P.spots.chest.y));
  // 4. Bewohner am Herd oder vor dem Regal (Themen), sonst spaeter an der Mittelgruppe
  const herdTheme = ['auftrag:27', 'koch', 'familie'].includes(theme);
  if (herdTheme && ctx.herd !== null) P.spot('npc', { x: ctx.herd, y: 4, dir: 8, talk: { x: ctx.herd, y: 5 } });
  if (theme === 'heilen' && ctx.aX !== null) P.spot('npc', { x: ctx.aX, y: 4, dir: 8, talk: { x: ctx.aX, y: 5 } });
  // 5. Mittelgruppe (Pflicht)
  const lang = ['koch', 'familie', 'hof', 'auftrag:27'].includes(theme) || P.variantNo % 3 === 2;
  const grp = middleGroup(P, lang ? 'lang' : 'rund', T);
  if (!grp) P.problems.push('keine Mittelgruppe');
  // 6. Bewohner an der Mittelgruppe (stehend, Blick 2, Suedfeld frei)
  if (!P.spots.npc) placeNearGroup(P, 'npc', grp);
  if (!P.spots.npc) P.problems.push('kein Platz fuer den Bewohner');
  // 7. Hof: zweite Truhe in einer Ecke mit seitlichem Ansprechfeld
  if (T.chest2 || theme === 'hof') {
    const ok = P.spot('chest2', { x: 1, y: H - 3, dir: 2, talk: { x: 2, y: H - 3 } }) || P.spot('chest2', { x: W - 2, y: H - 3, dir: 2, talk: { x: W - 3, y: H - 3 } });
    if (!ok) P.problems.push('kein Platz fuer die zweite Truhe');
  }
  // 8. Zweite Insel (nur 15x11) auf der Gegenseite
  if (W === 15) secondIsland(P, grp, T, theme);
  // 9. Thema: Ensembles, Kleinteile, Spielecke, viele Pflanzen
  const ens = [...(T.ens || [])];
  for (const e of V.ensembles) if (ens.length < 2 && !ens.includes(e)) ens.push(e);
  if (theme === 'hof') { ens.length = 0; ens.push('ernte', 'vorrat'); }
  corners(P, ens);
  if (theme === 'hof') extraEnsemble(P, 'ernte');
  if (T.spielecke) spielecke(P);
  for (const id of T.klein || []) smallNear(P, id);
  if (T.vielePflanzen) for (let i = 0; i < 4; i++) smallNear(P, P.rnd(V.pflanzen));
  if (T.teppich && grp) P.rug(grp.x0 - 1, grp.y1 + 1, grp.x1 - grp.x0 + 3, 1, T.teppich);
  // 10. Fuell-Durchgaenge
  fillPasses(P, { maxSq: 2, sideFrom: 4 });
  extraSpot(P);
}

// Ein Modul der Nordwand (7.2)
function homeModule(P, p, ctx, T, theme) {
  const { V } = P, x = p.x;
  switch (p.m) {
    case 'B': {
      const beds = V.betten.filter(b => b !== 'doppel');
      if (P.north(x, asPiece(P.rnd(beds)), { tag: 'Bett' })) lookCand(P, x, 3, 'bett');
      if (P.chance(0.5)) picture(P, x, 1);
      break;
    }
    case 'D': {
      if (P.north(x, DOPPELBETT, { tag: 'Doppelbett' })) lookCand(P, x, 3, theme === 'familie' ? 'jorinbett' : 'bett');
      if (theme === 'familie') P.wallDeco(x + 1, 1, C(128), { tag: 'Schwert' });
      else if (P.chance(0.5)) { const pair = (V.bilder || []).find(isPair); if (pair) P.tryPut([[x, 1, 2, pair.oben[0]], [x + 1, 1, 2, pair.oben[1]]], { tag: 'Bild' }); }
      break;
    }
    case 'n': {
      if (P.low(x, 3, P.rnd(NACHTTISCH), { tag: 'Nachttisch' }) && P.chance(0.5)) light(P, x, 3, 'kerzenstaender');
      const wp = windowPiece(P); if (wp) P.window(x, wp); else picture(P, x, 1);
      break;
    }
    case 'F': {
      const wp = windowPiece(P); if (!(wp && P.window(x, wp))) picture(P, x, 1);
      ctx.niches.push(x);
      break;
    }
    case 'T': if (['berg', 'nord', 'sand', 'kreuz', 'zelt'].includes(P.volk) && wallTapestry(P, x)) { ctx.niches.push(x); break; }
    // sonst wie w
    // falls through
    case 'w': {
      const pics = singlePictures(P);
      if (pics.length && P.chance(0.5)) P.wallDeco(x, 1, P.rnd(pics), { tag: 'Bild' });
      else if ((V.wand || []).length && P.wallDeco(x, 2, P.rnd(V.wand), { tag: 'Wanddeko' })) lookCand(P, x, 2, P.get(x, 2, 2) === C(137) ? 'kraeuter' : 'regal', { x, y: 3 });
      ctx.niches.push(x);
      break;
    }
    case 'K': {
      const k = V.kamin;
      if (k && P.north(x, [B(k[0]), B(k[1])], { tag: 'Kamin' })) {
        P.fire(x, 3, { name: 'kaminfeuer', look: 'kamin' }); ctx.fire = x;
        if (P.chance(0.5)) P.wallDeco(x, 1, C(137), { tag: 'Kräuter' });
      }
      break;
    }
    case 'G': {
      if (P.north(x, { w: 3, oben: GROSSKAMIN.oben, unten: GROSSKAMIN.unten }, { tag: 'Großer Kamin' })) { P.fire(x + 1, 3, { name: 'kaminfeuer', look: 'kamin' }); ctx.fire = x + 1; }
      break;
    }
    case 'R': {
      if (ctx.pairDone.has(x)) break;
      const regale = V.regale, pairOk = p.next === 'R';
      const opts = regale.filter(r => !isPair(r) || pairOk);
      const piece = asPiece(P.rnd(opts));
      const ax = isPair(piece) ? (P.mirror ? x - 1 : x) : x;      // Paar: linke Zelle, innere Reihenfolge bleibt
      if (P.north(ax, piece, { tag: 'Regal' })) { lookCand(P, ax, 3, pickLook(piece)); if (isPair(piece)) ctx.pairDone.add(P.mirror ? x - 1 : x + 1); }
      else if (isPair(piece)) { const s = asPiece(regale.find(r => !isPair(r))); if (P.north(x, s, { tag: 'Regal' })) lookCand(P, x, 3, pickLook(s)); }
      break;
    }
    case 'S': { const s = P.rnd(SCHRANK); if (P.north(x, [B(s[0]), B(s[1])], { tag: 'Schrank' })) lookCand(P, x, 3, s[0] === 52 ? 'regal' : 'schrank'); break; }
    case 'U': { if (P.north(x, [B(UHR[0]), B(UHR[1])], { tag: 'Uhr' })) lookCand(P, x, 3, 'uhr'); break; }
    case 'k': {   // Kueche: B115, B113, B112 auf y3 (innere Reihenfolge bleibt), Pfannen C136, Kraeuter C137
      if (P.tryPut([[x, 3, 2, B(115)], [x + 1, 3, 2, B(113)], [x + 2, 3, 2, B(112)]], { tag: 'Küche' })) {
        ctx.herd = x + 2; lookCand(P, x + 2, 3, 'herd');
        P.wallDeco(x, 2, C(136), { tag: 'Pfannen' });
        if (P.chance(0.5)) P.wallDeco(x + 2, 1, C(137), { tag: 'Kräuter' });
        const wp = windowPiece(P); if (wp && P.chance(0.5)) P.window(x + 1, wp);
      }
      break;
    }
    case 't': { const id = P.rnd(V.seite); if (P.low(x, 3, id, { tag: 'Seitenteil' }) && [B(48), B(49), B(56), B(57), B(116), B(120), B(121)].includes(id) && P.chance(0.4)) light(P, x, 3, 'kerzenstaender'); break; }
    case 'P': { P.low(x, 3, P.rnd(V.pflanzen), { tag: 'Pflanze' }); if (P.chance(0.5)) picture(P, x, 1); break; }
    case '-': ctx.niches.push(x); break;
    case 'A': themeModule(P, x, ctx, T, theme); break;
  }
}
// Thema-Modul (6.6)
function themeModule(P, x, ctx, T, theme) {
  const a = T.a || null; ctx.aX = x;
  const done = (ok, key, lx = x, ly = 3) => { if (ok && key) lookCand(P, lx, ly, key); return ok; };
  if (!a) { const r = asPiece(P.V.regale.find(q => !isPair(q))); done(P.north(x, r, { tag: 'Regal' }), pickLook(r)); return; }
  if (a.wand) { done(P.north(x, [B(a.wand[0]), B(a.wand[1])], { tag: 'Themenmöbel' }), T.look || pickLook([a.wand[0]])); return; }
  if (a.boden) { done(P.low(x, 3, a.boden, { tag: 'Themenstück' }), T.look); P.wallDeco(x, 1, B(192), { tag: 'Schild' }); return; }
  if (a.truhe) { P.wallDeco(x, 1, B(192), { tag: 'Schild' }); done(P.low(x, 3, B(57), { tag: 'Truhe B57' }), 'schild'); return; }
  if (a.waffen) { done(P.wallDeco(x, 2, a.waffen, { tag: 'Wandwaffen' }), 'waffen', x, 2); return; }
  if (a.karte) {
    for (const kx of [x, x - 1]) if (P.tryPut([[kx, 2, 2, WELTKARTE[0]], [kx + 1, 2, 2, WELTKARTE[1]]], { tag: 'Weltkarte' })) { lookCand(P, kx, 2, 'karte', { x: kx, y: 3 }); return; }
    done(P.wallDeco(x, 2, B(162), { tag: 'Karte (Zettel)' }), 'karte', x, 2);
  }
}
// Mittelgruppe rund oder lang (7.2), mit Rundweg
function middleGroup(P, art, T) {
  const { W, H, V, doorX } = P;
  if (art === 'rund') {
    const xs = [doorX - 3, doorX + 3, doorX - 2, doorX + 2], ys = [5, 6];
    const cand = []; for (const cy of ys) for (const cx of xs) cand.push([cx, cy]);
    for (const [cx, cy] of shuffle(P, cand)) {
      const ok = P.attempt(() => {
        if (!P.tryPut([[cx, cy, 2, V.rund], [cx - 1, cy, 2, V.hocker], [cx + 1, cy, 2, V.hocker]], { tag: 'Gruppe rund' })) return false;
        return ringOk(P, cx - 1, cy, cx + 1, cy);
      });
      if (!ok) continue;
      const dish = (T.tisch && T.tisch[0]) || P.rnd(V.geschirr);
      P.tryPut([[cx, cy, 3, dish]], { tag: 'Geschirr' });
      light(P, cx, cy, 'tisch');
      if (!P.rug(cx - 2, cy - 1, 5, 3, P.rnd(V.teppiche))) P.rug(cx - 1, cy - 1, 3, 3, P.rnd(V.teppiche));
      const g = { art, x0: cx - 1, x1: cx + 1, y0: cy, y1: cy, cx, cy };
      P.groups.push(g); return g;
    }
    return middleGroup(P, 'lang', T);
  }
  for (const y of [6, 5]) {
    const xs = [doorX - 4, doorX + 2, doorX - 3, doorX + 1, 2, W - 5, 1, W - 4];
    for (const x0 of shuffle(P, xs)) {
      if (x0 < 1 || x0 + 2 > W - 2) continue;
      const ok = P.attempt(() => {
        const cells = [];
        for (let i = 0; i < 3; i++) cells.push([x0 + i, y, 1, AT(V.lang)]);
        for (const cx of [x0, x0 + 2]) {
          if (V.stuhl) { cells.push([cx, y - 2, 2, V.stuhl[0]], [cx, y - 1, 2, V.stuhl[1]]); }
          else cells.push([cx, y - 1, 2, V.hocker]);
        }
        for (let i = 0; i < 3; i++) cells.push([x0 + i, y + 1, 2, V.hocker]);
        if (!P.tryPut(cells, { tag: 'Gruppe lang' })) return false;
        return ringOk(P, x0, y - (V.stuhl ? 2 : 1), x0 + 2, y + 1);
      });
      if (!ok) continue;
      const r = Math.floor(P.r() * 3);
      P.tryPut([[x0, y, 2, GEDECK_TOP[r]], [x0, y, 3, GEDECK_BOTTOM[r]], [x0 + 2, y, 2, GEDECK_TOP[(r + 1) % 3]], [x0 + 2, y, 3, GEDECK_BOTTOM[(r + 1) % 3]],
        [x0 + 1, y, 2, (T.tisch && T.tisch[0]) || P.rnd(MITTELSTUECK)]], { tag: 'Gedeck' });
      light(P, x0 + 1, y, 'tisch');
      P.rug(x0 - 1, y - 1, 5, 3, P.rnd(V.teppiche));
      const g = { art: 'lang', x0, x1: x0 + 2, y0: y - (V.stuhl ? 2 : 1), y1: y + 1, cx: x0 + 1, cy: y };
      P.groups.push(g); return g;
    }
  }
  return null;
}
// Rundweg: auf jeder Seite der Gruppe ein erreichbares begehbares Feld, aussen am Rand der Gruppe
// oder auf der aeussersten begehbaren Reihe/Spalte der Gruppe selbst (Sitze, Hocker)
function ringOk(P, x0, y0, x1, y1) {
  const seen = P._seen || P.bfs(), walk = (x, y) => seen.has(K(x, y));
  const any = cells => cells.some(([x, y]) => walk(x, y));
  const n = [], s = [], w = [], e = [];
  for (let x = x0; x <= x1; x++) { n.push([x, y0 - 1], [x, y0], [x, y0 + 1]); s.push([x, y1 + 1], [x, y1]); }
  for (let y = y0; y <= y1; y++) { w.push([x0 - 1, y], [x0, y]); e.push([x1 + 1, y], [x1, y]); }
  return any(n) && any(s) && any(w) && any(e);
}
function shuffle(P, a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(P.r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }
// Spot neben der Gruppe: stehend mit Blick 2, Suedfeld frei
function placeNearGroup(P, name, g, { dir = 2 } = {}) {
  const cand = [];
  if (g) {
    for (let y = g.y0 - 1; y <= g.y1 + 1; y++) for (let x = g.x0 - 2; x <= g.x1 + 2; x++) cand.push([x, y]);
    cand.sort((a, b) => Math.abs(a[1] - g.cy) - Math.abs(b[1] - g.cy) || Math.abs(a[0] - g.cx) - Math.abs(b[0] - g.cx));
  }
  for (let y = 4; y < P.H - 2; y++) for (let x = 1; x < P.W - 1; x++) cand.push([x, y]);
  for (const [x, y] of cand) if (P.spot(name, { x, y, dir, talk: { x, y: y + 1 } })) return true;
  return false;
}
function tier(P, x, y, dir) {
  if (P.extra.tier) return false;
  if (!P.tryPut([], { block: [{ x, y }], tag: 'Katze' })) return false;
  P.extra.tier = { x, y, dir };
  return true;
}
function img(name) { const L = LIGHTS[name]; return { name: L.name, index: L.index, dir: L.dir, pattern: L.pattern ?? 1 }; }
// Zweite Insel: Lesecke (Sessel, Tischchen, Kerzenstaender) oder Insel des Themas, auf der Gegenseite der Gruppe
function secondIsland(P, g, T, theme) {
  const { W, V } = P, left = g ? g.cx > P.doorX : P.chance(0.5);
  const xs = left ? [2, 3, 1, 4] : [W - 4, W - 5, W - 3, W - 6];
  const kind = T.insel || (theme === 'lehre' ? 'lesecke' : 'lesecke');
  for (const y of [5, 6, 4]) for (const x of xs) {
    if (x < 1 || x + 1 > W - 2) continue;
    let ok;
    if (kind === 'zauber') {
      ok = P.attempt(() => P.tryPut([[x, y, 2, B(100)], [x, y, 3, C(60)], [x + 1, y, 2, V.hocker]], { tag: 'Insel Zauber' }));
      if (ok) { light(P, x, y, 'kerzenstaender'); }
    } else {
      const sessel = V.stuhl || [B(176), B(184)];
      ok = P.attempt(() => P.tryPut([[x, y - 1, 2, sessel[0]], [x, y, 2, sessel[1]], [x + 1, y, 2, P.rnd(NACHTTISCH)]], { tag: 'Lesecke' }));
      if (ok) { P.tryPut([[x + 1, y, 3, C(64)]], { tag: 'Buch' }); light(P, x + 1, y, 'kerzenstaender'); }
    }
    if (ok) {
      if (theme === 'lehre' && !P.spots.npc) P.spot('npc', { x: x + 2, y, dir: 2, talk: { x: x + 2, y: y + 1 } });
      P.groups.push({ art: kind, x0: x, x1: x + 1, y0: y - 1, y1: y, cx: x, cy: y });
      return true;
    }
  }
  return false;
}
function spielecke(P) {
  for (const side of shuffle(P, ['links', 'rechts'])) { const x = side === 'links' ? 2 : P.W - 4; if (P.rug(x, P.H - 4, 3, 2, 19)) return true; }
  return false;
}
// Kleinteil an einer Stelle mit mindestens 2 gesperrten Nachbarn (nicht im Tuergang +-1)
function smallNear(P, id, zone = null) {
  const cand = [];
  for (let y = 3; y < P.H - 1; y++) for (let x = 1; x < P.W - 1; x++) {
    if (zone && !(x >= zone.x0 && x <= zone.x1 && y >= zone.y0 && y <= zone.y1)) continue;
    if (!P.free(x, y) || Math.abs(x - P.doorX) <= 1 && y >= P.H - 4) continue;
    const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => { const t = P.t(x + a, y + b); return t === 'T' || t === 'F' || P.hasObj(x + a, y + b) || P.blockers.has(K(x + a, y + b)); }).length;
    if (nb >= 2) cand.push([x, y]);
  }
  for (const [x, y] of shuffle(P, cand)) if (P.low(x, y, id, { tag: 'Kleinteil' })) return true;
  return false;
}
function extraEnsemble(P, name) {
  const e = ENSEMBLES[name];
  for (let y = P.H - 3; y >= 4; y--) for (const x of [1, P.W - 3]) {
    if (P.tryPut(e.map(([dx, dy, id]) => [x + dx, y + dy, 2, id]).filter(c => c[1] >= 3), { tag: 'Ensemble ' + name })) return true;
  }
  return false;
}
// Ecken unten: zwei verschiedene Ensembles
function corners(P, names, { y = P.H - 2 } = {}) {
  const sides = P.chance(0.5) ? ['links', 'rechts'] : ['rechts', 'links'];
  let i = 0;
  for (const side of sides) {
    let ok = false;
    for (let k = 0; k < names.length && !ok; k++) ok = ensemble(P, names[(i + k) % names.length], side, { y });
    if (!ok) for (const id of [B(209), B(224), ...P.V.pflanzen]) if (!ok) ok = P.low(side === 'links' ? 1 : P.W - 2, y, id, { tag: 'Ecke' });
    i++;
  }
}
// Fuell-Durchgaenge (7.6)
function fillPasses(P, { maxSq = 2, sideFrom = 4, zone = null, minWallDeco = 0, noNiches = false } = {}) {
  const { W, H, V } = P;
  // 1. Nischen y3: freies Feld zwischen zwei belegten, mit 60 % ein niedriges Teil
  if (!noNiches) for (let x = 2; x < W - 2; x++) {
    if (!P.free(x, 3) || !P.hasObj(x - 1, 3) || !P.hasObj(x + 1, 3)) continue;
    if (P.chance(0.6)) P.low(x, 3, P.rnd([...V.seite, ...V.pflanzen, ...V.klein]), { tag: 'Nische' });
  }
  // 2. Seitenwaende x 1 und x W-2: jede zweite Zeile ein Teil, hoechstens ein zweihohes (Uhr oder Spiegel)
  let tall = false;
  const hasUhr = () => { for (let i = 0; i < W * H; i++) if (P.data[2 * W * H + i] === B(UHR[0])) return true; return false; };
  for (const x of [1, W - 2]) for (let y = sideFrom + (P.chance(0.5) ? 0 : 1); y <= H - 4; y += 2) {
    if (zone && (y < zone.y0 || y > zone.y1)) continue;
    if (!tall && y + 1 <= H - 4 && P.isFloor(x, y) && P.isFloor(x, y + 1) && P.chance(P.type === 'elder' ? 0.4 : 0.25)) {
      const piece = (P.name === 'Haus der Baumhüterin' || hasUhr() || P.chance(0.5)) ? SPIEGEL : UHR;   // Baumhueterin: keine Uhr (Klang)
      if (P.tryPut([[x, y, 2, B(piece[0])], [x, y + 1, 2, B(piece[1])]], { tag: 'zweihoch' })) { tall = true; lookCand(P, x, y + 1, piece === UHR ? 'uhr' : 'schrank', { x: x === 1 ? 2 : W - 3, y: y + 1 }); continue; }
    }
    P.low(x, y, P.rnd([...V.seite, ...V.pflanzen]), { tag: 'Seite' });
  }
  // 4. Kleinkram: bis zu 3 Teile auf Feldern mit mindestens 2 gesperrten Nachbarn
  for (let i = 0; i < 3; i++) smallNear(P, P.rnd(V.klein), zone);
  // 5. Wanddeko: freie Wandspalten mit 50 % Bild oder Wanddeko; Fenster nur wo y1 und y2 frei
  let wd = 0;
  const wallRows = P.wallRowsFor();
  for (const [x, r1, r2] of wallRows) {
    if (P.wall.has(K(x, r1)) || P.wall.has(K(x, r2))) { wd++; continue; }
    if (!P.chance(0.5) && wd >= minWallDeco) continue;
    if (r1 === 1 && P.chance(0.3)) { const wp = windowPiece(P); if (wp && P.window(x, wp)) { wd++; continue; } }
    const pics = singlePictures(P);
    if (pics.length && P.wallDeco(x, P.chance(0.5) ? r1 : r2, P.rnd(pics), { tag: 'Wanddeko' })) wd++;
  }
  // 6. Luecken fuellen, bis kein leeres Quadrat groesser als maxSq bleibt
  fill(P, maxSq, zone);
  // 7. Dichte der Mitte (7.6): kleine Teile neben vorhandene Objekte, bis die Mitte hoechstens zum Zielwert leer ist
  fillCenter(P, CENTER_ZIEL[P.type] ?? 0.65, zone);
}
const CENTER_ZIEL = { home: 0.65, shop: 0.65, smith: 0.65, elder: 0.70, inn: 0.72 };
function fillCenter(P, target, zone = null) {
  const { V, W, H } = P;
  const mz = zone || { x0: 3, x1: W - 4, y0: 4, y1: H - 3 };
  const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const isTable = (x, y) => isTischA2(P.get(x, y, 1)) || [96, 97, 98, 100, 107, 108].includes(P.get(x, y, 2));
  const kleine = [...(V.pflanzen || []), ...(V.klein || []), ...(V.seite || []), B(209)].filter(Boolean);
  const tried = new Set();
  for (let n = 0; n < 60; n++) {
    const kz = P.kennzahlen(zone);
    if (kz.center <= target + 1e-9) return true;
    const cand = [];
    for (let y = mz.y0; y <= mz.y1; y++) for (let x = mz.x0; x <= mz.x1; x++) {
      const k = K(x, y);
      if (tried.has(k) || !P.isFloor(x, y) || kz.obj(x, y) || P.reserved.has(k) || P.used.has(k) || P.blockers.has(k) || P.struct.has(k)) continue;
      if (Math.abs(x - P.doorX) <= 1 && y >= H - 4) continue;              // Tuergang +-1 frei
      const nb = N4.filter(([dx, dy]) => kz.obj(x + dx, y + dy)).length;
      cand.push({ x, y, nb, tisch: N4.some(([dx, dy]) => isTable(x + dx, y + dy)) });   // nb = 0 nur, wenn sonst nichts geht (Sortierung)
    }
    if (!cand.length) return false;
    cand.sort((a, b) => (b.tisch - a.tisch) || (b.nb - a.nb));
    const top = cand.filter(c => c.tisch === cand[0].tisch && c.nb === cand[0].nb);
    const c = P.rnd(top);
    tried.add(K(c.x, c.y));
    const pieces = c.tisch && V.hocker ? [V.hocker, ...shuffle(P, kleine).slice(0, 3)] : shuffle(P, kleine).slice(0, 4);
    for (const id of pieces) if (P.tryPut([[c.x, c.y, 2, id]], { tag: 'Füller Mitte', sitzOk: SITZ.has(id) })) break;
  }
  return P.kennzahlen(zone).center <= target + 1e-9;
}
// Wandreihen [x, obere Reihe, untere Reihe]: Nordwand y1/y2 und die unteren Galeriefronten
Plan.prototype.wallRowsFor = function () {
  const out = [];
  for (let x = 1; x < this.W - 1; x++) if (this.isFace(x, 1) && this.isFace(x, 2)) out.push([x, 1, 2]);
  for (const g of this.zones.galleries) if (g.face.length === 2) for (let x = g.x0; x <= g.x1; x++) if (this.isFace(x, g.face[0]) && this.isFace(x, g.face[1])) out.push([x, g.face[0], g.face[1]]);
  return out;
};
// Lueckenfueller: kleine Gruppen in das groesste leere Quadrat, je 5 Verschiebungen, hoechstens 40 Versuche
function fill(P, maxSq, zone = null) {
  const { V } = P;
  const groups = [
    (x, y) => [[x, y, 2, V.hocker], [x + 1, y, 2, P.rnd(NACHTTISCH)]],
    (x, y) => [[x, y, 2, P.rnd(V.pflanzen)]],
    (x, y) => [[x, y, 2, B(224)], [x + 1, y, 2, B(225)]],
    (x, y) => [[x, y, 2, P.rnd(V.klein)]],
    (x, y) => [[x, y, 2, V.rund], [x + 1, y, 2, V.hocker]],
    (x, y) => [[x, y, 2, B(209)]],
    (x, y) => [[x, y, 2, P.rnd(V.seite)]]
  ];
  const tried = new Set();
  for (let n = 0; n < 40; n++) {
    const kz = P.kennzahlen(zone);
    if (kz.maxSq <= maxSq) return true;
    // Quadrat suchen, das noch nicht ausprobiert wurde
    const sq = P.biggestSquare(zone, tried);
    if (!sq || sq.n <= maxSq) return false;
    const cx = sq.x + (sq.n >> 1), cy = sq.y + (sq.n >> 1);
    let ok = false;
    const shifts = [[0, 0], [-1, 0], [0, -1], [1, 0], [0, 1]];
    for (const g of shuffle(P, groups)) {
      for (const [dx, dy] of shifts) {
        const cells = g(cx + dx, cy + dy);
        if (P.tryPut(cells, { tag: 'Füller' })) { ok = true; break; }
      }
      if (ok) break;
    }
    if (!ok) tried.add(K(sq.x, sq.y) + ':' + sq.n);
  }
  return P.kennzahlen(zone).maxSq <= maxSq;
}
Plan.prototype.kennzahlen = function (zone = null) {
  const ev = [];
  for (const k of this.blockers) { if (this.phantom.has(k)) continue; const [x, y] = k.split(',').map(Number); ev.push({ x, y, bild: true }); }
  for (const d of this.deko) ev.push({ x: d.x, y: d.y, bild: true });
  return kennzahlen({ W: this.W, H: this.H, data: this.data, typ: this.typ, doorX: this.doorX, events: ev, zone });
};
Plan.prototype.biggestSquare = function (zone, tried) {
  const kz = this.kennzahlen(zone), { W, H } = this, sq = new Array(W * H).fill(0);
  let best = null;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!kz.leer(x, y)) continue;
    const v = (x && y) ? 1 + Math.min(sq[(y - 1) * W + x], sq[y * W + x - 1], sq[(y - 1) * W + x - 1]) : 1;
    sq[y * W + x] = v;
    const s = { x: x - v + 1, y: y - v + 1, n: v };
    if (tried.has(K(s.x, s.y) + ':' + s.n)) continue;
    if (!best || v > best.n) best = s;
  }
  return best;
};
// Ausweichplatz fuer spaetere Figuren
function extraSpot(P, zone = null) {
  for (let y = P.H - 3; y >= 3; y--) for (let x = 1; x < P.W - 1; x++) {
    if (zone && !(x >= zone.x0 && x <= zone.x1 && y >= zone.y0 && y <= zone.y1)) continue;
    if (P.spot('extra', { x, y, dir: 2, talk: { x, y: y + 1 } })) { P.phantom.add(K(x, y)); return true; }
  }
  return false;
}

// ---------- Laden und Schmiede (7.3) ----------
const PAAR = (o, u) => ({ w: 2, oben: o, unten: u });
const LADEN = {
  kraemer: { wand: [[64, 72], PAAR([B(65), B(66)], [B(73), B(74)]), [67, 75]], boden: [B(232), B(233), B(240), B(241), B(248), B(249), C(104), C(105), C(106)], theke: [C(105), C(107), C(106)], auslage: [C(35), C(44)], ens: ['ernte', 'vorrat'], look: 'regal_brot' },
  kontor: { wand: [[51, 59], [52, 60], { stern: [226, 234] }, [48, 56]], boden: [B(224), B(225), B(48), B(56), B(57)], gross: [[243, 251]], theke: [C(111), C(80)], ens: ['kontor', 'ware'], karte: true, look: 'regal' },
  fisch: { wand: [[52, 60], [64, 72], [52, 60]], boden: [B(209), B(217), B(218), C(122), C(123)], gross: [[208, 216]], theke: [C(32), C(39), C(107)], auslage: [C(32), C(39)], ens: ['fischer', 'netz'], look: 'fass' },
  kraeuter: { wand: [[68, 76], [68, 76], [69, 77]], boden: [C(104), C(105), C(86), C(87)], theke: [C(99), C(100), C(101), C(102), C(103)], wanddeko: [C(137)], kamin: true, ens: ['kraeuter', 'gewuerz'], look: 'arznei' },
  basar: { wand: [PAAR([B(65), B(66)], [B(73), B(74)]), [52, 60]], boden: [C(108), C(109), C(110), B(200), B(201), C(104)], teppiche: [42, 43], theke: [C(124), C(125), C(126), C(127)], feuerschale: true, ens: ['basar', 'krug'], look: 'regal' },
  pelz: { wand: [[50, 58], [51, 59]], wanddeko: [C(140), C(141), C(142), C(143)], boden: [C(164), C(165), C(166), C(167), B(48), B(57)], theke: [C(155), C(156), C(157)], ens: ['jagd', 'vorrat'], look: 'schrank' },
  lager: { wand: [{ stern: [226, 234] }, { stern: [227, 235] }, [67, 75]], boden: [B(209), C(120), C(121), C(107)], gross: [[243, 251], [242, 250]], theke: [C(107), C(105)], ens: ['bier', 'ware'], look: 'fass' },
  hexe: { wand: [[68, 76], [64, 72]], boden: [B(200), B(201), C(104), C(105)], gross: [[208, 216]], theke: [C(99), C(100), C(101), C(102), C(103)], wanddeko: [C(137)], kamin: true, ens: ['bottich', 'kraeuter'], look: 'arznei' }
};
const SCHMIEDE = {
  schmiede: { esse: 1, amboss: [C(148)], trog: true, haemmer: true, gestelle: [C(144), C(145)], wand: [C(128), C(129), C(138)], ens: ['holz', 'bergbau'] },
  werft: { esse: 1, amboss: [C(149)], trog: true, holz: true, werkbank: true, seile: true, wand: [C(132), C(133)], ens: ['fischer', 'netz'] },
  grossschmiede: { esse: 2, amboss: [C(148), C(149)], trog: true, schrott: true, barren: true, haemmer: true, wand: [C(128), C(131), C(138)], ens: ['bergbau', 'holz'] },
  eisschmiede: { esse: 1, eis: true, amboss: [C(149)], trog: true, ruestung: [C(160), C(162)], helme: [C(152), C(153), C(154)], wand: [C(129), C(138)], ens: ['jagd', 'holz'] },
  waffen: { esse: 0, gestellWand: true, ruestung: [C(161), C(163)], helme: [C(152), C(154)], wand: [C(128), C(129), C(130), C(131), B(193), B(194), C(138), C(139), B(192)], ens: ['ware', 'vorrat'] },
  klingen: { esse: 0, wand: [C(128), C(129), C(130), C(131)], gestellWand: true, teppich: 43, boden: [B(200), B(201)], ens: ['krug', 'basar'] },
  schnitzer: { esse: 0, werkbank: true, holz: true, paar: PAAR([B(70), B(71)], [B(78), B(79)]), boegen: true, kamin: true, ens: ['holz', 'kraeuter'] },
  reusen: { esse: 0, seile: true, wand: [C(132)], gross: [[208, 216]], kamin: true, boden: [B(209), C(104), C(105)], ens: ['netz', 'bottich'] }
};
function buildShop(P, o) {
  const { W, H, V } = P, theme = o.theme || (o.type === 'shop' ? 'kraemer' : 'schmiede');
  P.theme = theme; P.variant = theme;
  const isSmith = o.type === 'smith';
  const Lp = isSmith ? null : (LADEN[theme] || LADEN.kraemer), Sp = isSmith ? (SCHMIEDE[theme] || SCHMIEDE.schmiede) : null;
  // Theke (3..11, 6), Haendler (7,5) Blick 2, Thekenplatz (7,7)
  if (!P.counter(3, 11, 6, V.theke, { tag: 'Theke' })) P.problems.push('Theke passt nicht');
  if (!P.spot('keeper', { x: 7, y: 5, dir: 2, talk: { x: 7, y: 7 }, theke: true, foot: { x: 6, y: 5 } })) P.problems.push('kein Platz fuer den Händler');
  P.reserve(7, 4, 'Gang hinter dem Händler');
  // Feuerstelle (Kamin) bei Kraeuterhuette, Sumpfkraeuter, Stabschnitzer, Reusenmacher: an der Nordwand
  const wantKamin = (Lp && Lp.kamin) || (Sp && Sp.kamin);
  const used = new Set();
  if (wantKamin && V.kamin) for (const x of [12, 2, 11, 3]) if (P.north(x, [B(V.kamin[0]), B(V.kamin[1])], { tag: 'Kamin' })) { P.fire(x, 3, { name: 'kaminfeuer', look: 'kamin', talk: { x, y: 4 } }); used.add(x); break; }
  if (Lp && Lp.feuerschale) for (const [x, y] of [[13, 7], [1, 7], [13, 8]]) if (P.addDeko(x, y, 'feuerschale')) break;
  // Schmiede: Esse(n) mit Glut, Amboss im Gang (y4) mit Ansprechfeld y5, Loeschtrog, Haemmer, Schrott
  if (Sp && Sp.esse) {
    const essen = Sp.esse === 2 ? [2, 12] : [2];
    for (const ex of essen) {
      if (!P.north(ex, [B(ESSE[0]), B(ESSE[1])], { tag: 'Esse' })) continue;
      P.fire(ex, 3, { name: Sp.eis ? 'eisfeuer' : 'glut', look: Sp.eis ? 'esse_eis' : null }); used.add(ex);
      const amb = Sp.amboss[essen.indexOf(ex) % Sp.amboss.length];
      const ax = ex === 2 ? 3 : 11;
      if (P.low(ax, 4, amb, { tag: 'Amboss', access: [{ x: ax, y: 5 }] })) lookCand(P, ax, 4, 'amboss', { x: ax, y: 5 });
    }
    if (Sp.trog) P.low(1, 4, C(150), { tag: 'Löschtrog' }) || P.low(4, 4, C(150), { tag: 'Löschtrog' });
    if (Sp.haemmer) P.wallDeco(3, 2, C(146), { tag: 'Hämmer' }) || P.wallDeco(4, 2, C(146), { tag: 'Hämmer' });
    if (Sp.schrott) P.low(13, 4, C(151), { tag: 'Schrott' });
  }
  // Wandregale y2/3 (Laden) bzw. Wandwaffen und Gestelle (Schmiede)
  const fenster = windowPiece(P);
  for (let x = 1; x <= 13; x++) {
    if (used.has(x) || P.wall.has(K(x, 2))) continue;
    if (Lp) {
      if ((x === 4 || x === 10) && fenster && P.window(x, fenster)) continue;
      const pieces = Lp.wand.slice();
      for (const pc of shuffle(P, pieces)) {
        if (pc.stern) { if (P.north(x, [B(pc.stern[0]), B(pc.stern[1])], { tag: 'Kistenstapel' })) break; continue; }
        const piece = asPiece(pc);
        if (P.north(x, piece, { tag: 'Wandregal' })) { lookCand(P, x, 3, pickLook(piece)); if (isPair(piece)) x++; break; }
      }
    } else {
      if ((x === 5 || x === 9) && fenster && P.window(x, fenster)) continue;
      if (Sp.gestellWand && (x === 6 || x === 10) && P.tryPut([[x, 2, 2, C(174)], [x, 3, 2, C(182)]], { tag: 'Waffengestell' })) { lookCand(P, x, 3, 'waffen'); continue; }
      if (Sp.paar && x === 8 && P.north(x, Sp.paar, { tag: 'Regalpaar' })) { lookCand(P, x, 3, 'buecher'); x++; continue; }
      const wand = Sp.wand || [C(128), C(129)];
      if (P.chance(0.75) && P.wallDeco(x, 2, P.rnd(wand), { tag: 'Wandwaffe' })) lookCand(P, x, 2, 'waffen', { x, y: 3 });
    }
  }
  // Auslage auf der Theke (Ebene 2/3), nie vor dem Haendler (7,6)
  const ware = Lp ? Lp.theke : (Sp.helme || [C(146), C(121)]);
  for (const x of shuffle(P, [3, 4, 5, 9, 10, 11]).slice(0, 4)) P.tryPut([[x, 6, 2, P.rnd(ware)]], { tag: 'Ware' });
  if (Lp && theme === 'kontor') { P.tryPut([[4, 6, 3, C(111)]], { tag: 'Waage' }); P.tryPut([[10, 6, 3, C(80)]], { tag: 'Briefe' }); }
  // Ladenraum y 7..9: Seitenstuecke, Ecken, Auslage
  if (Lp && Lp.teppiche) P.rug(4, 7, 7, 2, P.rnd(Lp.teppiche));
  else if (Sp && Sp.teppich) P.rug(4, 7, 7, 2, Sp.teppich);
  if (Lp && Lp.karte) { for (const kx of [5, 8, 2]) if (P.tryPut([[kx, 2, 2, WELTKARTE[0]], [kx + 1, 2, 2, WELTKARTE[1]]], { tag: 'Weltkarte' })) { lookCand(P, kx, 2, 'karte', { x: kx, y: 3 }); break; } }
  if (Lp && Lp.wanddeko) for (const x of shuffle(P, [1, 4, 10, 13])) P.wallDeco(x, 1, P.rnd(Lp.wanddeko), { tag: 'Wanddeko' });
  if (Sp) {
    if (Sp.ruestung) { let n = 0; for (const [x, y] of [[1, 7], [13, 7], [12, 7]]) if (n < 2 && P.low(x, y, Sp.ruestung[n % Sp.ruestung.length], { tag: 'Rüstung' })) { lookCand(P, x, y, 'ruestung', { x: x === 1 ? 2 : x - 1, y }); n++; } }
    if (Sp.gestelle) for (const [x, y] of [[1, 8], [13, 8]]) P.low(x, y, P.rnd(Sp.gestelle), { tag: 'Schwertgestell' });
    if (Sp.werkbank) for (const x of [9, 3]) if (P.attempt(() => P.tryPut([[x, 8, 1, AT(39)], [x + 1, 8, 1, AT(39)], [x, 8, 2, C(121)]], { tag: 'Werkbank' }))) break;
    if (Sp.holz) P.low(13, 7, B(223), { tag: 'Holzreste' }) || P.low(1, 7, B(223), { tag: 'Holzreste' });
    if (Sp.seile) { P.low(1, 8, C(122), { tag: 'Seil' }); P.low(13, 8, C(123), { tag: 'Seil' }); }
    if (Sp.barren) P.tryPut([[12, 4, 2, C(202)], [13, 5, 2, C(203)]], { tag: 'Barren' });
    if (Sp.boegen) P.wallDeco(1, 2, C(147), { tag: 'Bögen' }) || P.wallDeco(13, 2, C(147), { tag: 'Bögen' });
    if (Sp.boden) for (let i = 0; i < 2; i++) smallNear(P, P.rnd(Sp.boden), { x0: 1, x1: 13, y0: 7, y1: 9 });
    if (Sp.gross) for (const g of Sp.gross) for (const x of [1, 13]) if (P.tryPut([[x, 7, 2, B(g[0])], [x, 8, 2, B(g[1])]], { tag: 'großes Teil' })) break;
  }
  if (Lp) {
    for (const g of Lp.gross || []) for (const x of [1, 13]) if (P.tryPut([[x, 7, 2, B(g[0])], [x, 8, 2, B(g[1])]], { tag: 'großes Teil' })) break;
    for (const id of shuffle(P, Lp.boden).slice(0, 3)) smallNear(P, id, { x0: 1, x1: 13, y0: 7, y1: 9 });
    // Auslage: A2-Tisch 2 breit mit Ware, sonst Tisch mit Kleinkram
    for (const x of shuffle(P, [3, 9, 2, 10])) {
      if (Lp.auslage && P.attempt(() => P.tryPut([[x, 8, 1, AT(V.theke)], [x + 1, 8, 1, AT(V.theke)], [x, 8, 2, Lp.auslage[0]], [x + 1, 8, 2, Lp.auslage[1] || Lp.auslage[0]]], { tag: 'Auslage' }))) break;
      if (!Lp.auslage && P.attempt(() => P.tryPut([[x, 8, 2, V.rund], [x, 8, 3, P.rnd(V.klein)]], { tag: 'Tisch mit Kleinkram' }))) break;
    }
  }
  corners(P, (Lp || Sp).ens || V.ensembles);
  // Licht: Wandlampe oder Leuchter
  let lit = false;
  for (const x of [5, 9, 3, 11, 1, 13]) if (!lit && !P.wall.has(K(x, 2)) && light(P, x, 2, 'wand')) lit = true;
  if (!lit) for (const x of [4, 10]) if (!lit && light(P, x, 6, 'tisch')) lit = true;
  fillPasses(P, { maxSq: 2, sideFrom: 7, noNiches: false });
  extraSpot(P, { x0: 1, x1: 13, y0: 7, y1: 9 });
}

// ---------- Aeltestenhaus (7.4) ----------
function buildElder(P, o) {
  const { W, H, V } = P, theme = o.theme || 'aelteste';
  P.theme = theme; P.variant = theme;
  const fire = (x, piece = V.kamin) => { if (piece && P.north(x, [B(piece[0]), B(piece[1])], { tag: 'Kamin' })) { P.fire(x, 3, { name: 'kaminfeuer', look: 'kamin' }); return true; } return false; };
  const npc = (x, y) => P.spot('npc', { x, y, dir: 2, talk: { x, y: y + 1 } });
  const uhr = x => { if (P.north(x, [B(UHR[0]), B(UHR[1])], { tag: 'Uhr' })) lookCand(P, x, 3, 'uhr'); };
  if (theme === 'aelteste') {
    fire(12);
    P.north(1, [B(69), B(77)], { tag: 'Bücherregal' }) && lookCand(P, 1, 3, 'buecher');
    P.north(2, PAAR([B(70), B(71)], [B(78), B(79)]), { tag: 'Bücherpaar' }) && lookCand(P, 2, 3, 'chronik');
    if (P.tryPut([[5, 2, 2, WELTKARTE[0]], [6, 2, 2, WELTKARTE[1]]], { tag: 'Weltkarte' })) lookCand(P, 5, 2, 'karte', { x: 5, y: 3 });
    uhr(8);
    P.north(10, DOPPELBETT, { tag: 'Doppelbett' }) && lookCand(P, 10, 3, 'bett');
    P.low(9, 3, B(100), { tag: 'Nachttisch' }) && light(P, 9, 3, 'kerzenstaender');
    const wp = windowPiece(P); if (wp) { P.window(4, wp); P.window(13, wp); }
    npc(7, 5);
    // Schreibtisch A2 23 (2 breit) mit C61 und C73, Stuhl noerdlich
    P.attempt(() => P.tryPut([[2, 6, 1, AT(23)], [3, 6, 1, AT(23)], [2, 6, 2, C(61)], [3, 6, 2, C(73)], [2, 4, 2, B(176)], [2, 5, 2, B(184)]], { tag: 'Schreibtisch' }));
    // Teetisch B98 mit Hockern B105 auf Teppich 42
    P.attempt(() => { if (!P.tryPut([[10, 7, 2, B(98)], [9, 7, 2, B(105)], [11, 7, 2, B(105)], [10, 7, 3, C(0)]], { tag: 'Teetisch' })) return false; P.rug(8, 6, 5, 3, 42); return true; });
  } else if (theme === 'baumhueterin') {
    fire(7);
    P.north(1, PAAR([B(70), B(71)], [B(78), B(79)]), { tag: 'Bücherpaar' }) && lookCand(P, 1, 3, 'buecher');
    P.north(12, [B(84), B(92)], { tag: 'Bett' }) && lookCand(P, 12, 3, 'bett');
    P.low(13, 3, B(108), { tag: 'Blumentisch' });
    for (const x of [4, 10]) { const wp = windowPiece(P); if (wp) P.window(x, wp); }
    for (const x of [5, 9]) P.wallDeco(x, 2, C(137), { tag: 'Trockenblumen' }) && lookCand(P, x, 2, 'kraeuter', { x, y: 3 });
    npc(7, 5);
    P.rug(5, 6, 5, 2, 19);
    P.attempt(() => P.tryPut([[7, 7, 2, B(96)], [6, 7, 2, B(104)], [8, 7, 2, B(104)], [7, 7, 3, C(46)]], { tag: 'Tisch' }));
    for (const id of [C(85), C(86), C(87), C(84), B(108), C(86), C(85), C(87)]) smallNear(P, id);
  } else if (theme === 'sippenmutter') {
    for (const [x, y] of [[2, 6], [12, 6]]) P.addDeko(x, y, 'feuerschale');
    P.north(1, [B(144), B(152)], { tag: 'Vorhang' }); P.north(13, [B(144), B(152)], { tag: 'Vorhang' });
    P.north(3, PAAR([B(65), B(66)], [B(73), B(74)]), { tag: 'Regalpaar' }) && lookCand(P, 3, 3, 'regal');
    P.north(10, [B(84), B(92)], { tag: 'Bett' }) && lookCand(P, 10, 3, 'bett');
    P.low(11, 3, B(100), { tag: 'Tischchen' }) && light(P, 11, 3, 'kerzenstaender');
    wallTapestry(P, 6); wallTapestry(P, 8);
    npc(7, 4);
    P.rug(4, 5, 7, 4, 42);
    if (P.low(7, 6, B(107), { tag: 'Kristallkugel' })) lookCand(P, 7, 6, 'kristall', { x: 7, y: 7 });
    P.tryPut([[6, 6, 2, B(105)], [8, 6, 2, B(105)]], { tag: 'Kissen' });
    for (const [x, y] of [[4, 7], [10, 7]]) P.tryPut([[x, y, 2, P.rnd(NACHTTISCH)]], { tag: 'Mini-Tisch' });
    for (const id of [B(200), B(201)]) smallNear(P, id);
  } else if (theme === 'wache') {
    fire(12, [133, 141]);
    for (const x of [1, 2, 3]) P.wallDeco(x, 2, [C(128), C(132), C(133)][x - 1], { tag: 'Wandwaffe' }) && lookCand(P, x, 2, 'waffen', { x, y: 3 });
    for (const x of [1, 3]) P.wallDeco(x, 1, P.chance(0.5) ? C(138) : C(139), { tag: 'Schild' });
    wallTapestry(P, 5);
    uhr(7);
    P.north(9, [B(80), B(88)], { tag: 'Bett' }) && lookCand(P, 9, 3, 'bett');
    P.north(13, [B(51), B(59)], { tag: 'Kommode' });
    for (const [x, id] of [[4, C(160)], [10, C(162)]]) if (P.low(x, 3, id, { tag: 'Rüstung' })) lookCand(P, x, 3, 'ruestung');
    npc(7, 5);
    // Kartentisch A2 39, 3 breit, mit Karten C76-C79
    P.attempt(() => P.tryPut([[6, 7, 1, AT(39)], [7, 7, 1, AT(39)], [8, 7, 1, AT(39)], [6, 7, 2, C(76)], [7, 7, 2, C(77)], [8, 7, 2, C(78)], [6, 8, 2, B(104)], [8, 8, 2, B(104)]], { tag: 'Kartentisch' }));
  } else if (theme === 'steinrat') {
    P.north(6, { w: 3, oben: GROSSKAMIN.oben, unten: GROSSKAMIN.unten }, { tag: 'Großer Kamin' }) && P.fire(7, 3, { name: 'kaminfeuer', look: 'kamin' });
    wallTapestry(P, 3); wallTapestry(P, 11);
    uhr(1);
    P.north(13, [B(67), B(75)], { tag: 'Regal' }) && lookCand(P, 13, 3, 'buecher');
    for (const [x, y] of [[2, 5], [12, 5]]) P.addDeko(x, y, 'feuerschale');
    npc(9, 4);
    // Ratstafel A2 31, 4 breit, Steinstuehle noerdlich, Hocker suedlich
    P.attempt(() => {
      const c = []; for (let x = 5; x <= 8; x++) c.push([x, 7, 1, AT(31)]);
      for (const x of [5, 8]) c.push([x, 5, 2, B(177)], [x, 6, 2, B(185)]);
      for (const x of [5, 6, 7, 8]) c.push([x, 8, 2, B(104)]);
      c.push([6, 7, 2, C(36)], [7, 7, 2, C(20)]);
      return P.tryPut(c, { tag: 'Ratstafel' });
    });
  } else {   // moormutter
    fire(2);
    P.north(4, [B(68), B(76)], { tag: 'Arzneiregal' }) && lookCand(P, 4, 3, 'arznei');
    P.north(12, [B(83), B(91)], { tag: 'Bett' }) && lookCand(P, 12, 3, 'bett');
    for (const x of [6, 9]) P.wallDeco(x, 2, C(137), { tag: 'Kräuter' }) && lookCand(P, x, 2, 'kraeuter', { x, y: 3 });
    const wp = windowPiece(P); if (wp) P.window(8, wp);
    npc(8, 5);
    P.attempt(() => P.tryPut([[6, 7, 1, AT(V.lang)], [7, 7, 1, AT(V.lang)], [6, 7, 2, C(99)], [7, 7, 2, C(102)], [6, 8, 2, B(104)], [7, 8, 2, B(104)]], { tag: 'Tisch mit Flaschen' }));
    for (const id of [B(200), B(201), B(217)]) smallNear(P, id);
    light(P, 7, 7, 'kerzenstaender');
  }
  if (!P.spots.npc) placeNearGroup(P, 'npc', null);
  if (!P.spots.npc) P.problems.push('kein Platz fuer die Figur');
  if (!P.groups.length) P.groups.push({ art: 'tafel', x0: 5, x1: 9, y0: 6, y1: 8, cx: 7, cy: 7 });
  corners(P, V.ensembles);
  let lit = P.deko.some(d => !d.feuer);
  for (const x of [5, 9, 3, 11]) if (!lit && !P.wall.has(K(x, 2)) && light(P, x, 2, 'wand')) lit = true;
  fillPasses(P, { maxSq: 3, sideFrom: 4 });
  extraSpot(P);
}

// ---------- Gasthaeuser (7.5) ----------
function buildInn(P, o) {
  const v = P.variant;
  P.volk = INN_VOLK[v]; P.V = VOLK[P.volk];
  const R = INN[v] || INN.pfahl;
  R(P, o);
  innCommon(P, o);
}
const G_ZONE = P => ({ x0: 1, x1: P.W - 2, y0: 10, y1: P.H - 2 });
// Ruckwand der Galerie: Muster aus b (Bett), n (Nachttisch), w (Fenster), S (Schrank), U (Uhr), K (Kommode), - (frei)
function galleryBack(P, g, pattern, { bed = [84, 92] } = {}) {
  let x = g.x0;
  for (const m of pattern.split('')) {
    if (x > g.x1) break;
    if (m === 'b') { P.north(x, [B(bed[0]), B(bed[1])], { tag: 'Bett' }) && lookCand(P, x, 3, 'bett'); }
    else if (m === 'n') { P.low(x, 3, B(100), { tag: 'Nachttisch' }) && P.chance(0.5) && light(P, x, 3, 'kerzenstaender'); const wp = windowPiece(P); if (wp) P.window(x, wp); }
    else if (m === 'w') { const wp = windowPiece(P); if (wp) P.window(x, wp); }
    else if (m === 'S') { P.north(x, [B(50), B(58)], { tag: 'Schrank' }) && lookCand(P, x, 3, 'schrank'); }
    else if (m === 'U') { P.north(x, [B(UHR[0]), B(UHR[1])], { tag: 'Uhr' }) && lookCand(P, x, 3, 'uhr'); }
    else if (m === 'K') { P.north(x, [B(51), B(59)], { tag: 'Kommode' }); }
    else if (m === 'T') { wallTapestry(P, x); }
    x++;
  }
}
function innCommon(P, o) {
  const { V } = P;
  const zone = P.zones.galleries.length && P.zones.galleries[0].typ === 'galerie' && P.zones.galleries[0].x1 - P.zones.galleries[0].x0 > 12 ? G_ZONE(P) : P.groundZone();
  P.zones.ground = zone;
  // Katze am Feuer (immer im Gasthaus)
  if (!P.extra.tier && P.feuer.length) {
    const [fx, fy] = P.feuer[0];
    const cand = [[fx - 1, fy + 1], [fx + 1, fy + 1], [fx - 2, fy + 1], [fx + 2, fy + 1], [fx - 1, fy + 2], [fx + 1, fy + 2], [fx, fy + 2]];
    for (const [x, y] of cand) if (tier(P, x, y, x < fx ? 6 : x > fx ? 4 : 8)) break;
  }
  if (!P.extra.tier) P.problems.push('keine Katze am Feuer');
  // Wanddeko: mindestens 4 im Gasthaus, Licht
  let lit = P.deko.filter(d => !d.feuer).length;
  for (const [x, r1, r2] of P.wallRowsFor()) { if (lit >= 3) break; if (!P.wall.has(K(x, r2)) && x % 3 === 0 && light(P, x, r2, 'wand')) lit++; }
  fillPasses(P, { maxSq: 3, sideFrom: zone.y0, zone, minWallDeco: 4, noNiches: false });
  extraSpot(P, zone);
}
Plan.prototype.groundZone = function () {
  const g = this.zones.galleries[0];
  if (!g || g.typ === 'podest') return { x0: 1, x1: this.W - 2, y0: 3, y1: this.H - 2 };   // Podest: Erdgeschoss reicht bis an die Nordwand
  return { x0: 1, x1: this.W - 2, y0: g.foot + 1, y1: this.H - 2 };
};
// Gemeinsame Schritte: Bar an der Front (Lindenfeld, Kreuzweg, Frostwacht, Sylvenheim) bzw. an der Nordwand
function brustung(P, x, edge) { P.extra.bruestung = { x, y: edge, lines: BRUESTUNG[P.volk] || BRUESTUNG.gruen }; P.reserve(x, edge - 1, 'Brüstung'); }
function chestUp(P, x, y, town) {
  const c = GALERIE_TRUHE[town]; if (!c) return false;
  if (!P.spot('chestUp', { x, y, dir: 2, talk: { x, y: y + 1 } })) return false;
  P.extra.chestUp = { x, y, ...c };
  return true;
}
const INN = {
  // Referenz Lindenfeld „Zur Linde“ (Abschnitt 7.5, gebaut und geprueft)
  linde(P, o) {
    const g = P.gallery({ x0: 1, x1: 19, y0: 3, depth: 4, floor: 16, face: 104, stairs: TREPPE.holz, rail: RAIL.holz, stairX: [16] });
    for (const x of [3, 7, 11]) P.window(x, [B(32), B(40)]);
    for (const x of [2, 4, 9, 12]) P.north(x, [B(84), B(92)], { tag: 'Bett' }) && lookCand(P, x, 3, 'bett');
    P.low(3, 3, B(100), { tag: 'Nachttisch' }); P.low(10, 3, B(100), { tag: 'Nachttisch' });
    P.north(5, [B(50), B(58)], { tag: 'Schrank' }) && lookCand(P, 5, 3, 'schrank');
    P.north(13, [B(160), B(168)], { tag: 'Uhr' }) && lookCand(P, 13, 3, 'uhr');
    P.north(19, [B(51), B(59)], { tag: 'Kommode' });
    P.rug(2, 4, 13, 1, 26);
    P.spot('guest2', { x: 6, y: 5, dir: 2, talk: { x: 6, y: 4 } });
    chestUp(P, 7, 3, o.town);
    brustung(P, 8, g.edge);
    // Bar an der Front
    P.north(1, [B(53), B(61)], { row: 8, tag: 'Weinregal' }) && lookCand(P, 1, 9, 'weinregal', { x: 1, y: 10 });
    P.north(2, PAAR([B(54), B(55)], [B(62), B(63)]), { row: 8, tag: 'Flaschenregal' });
    P.north(4, [B(52), B(60)], { row: 8, tag: 'Geschirrschrank' });
    P.low(5, 9, B(209), { tag: 'Fass' });
    P.counter(1, 5, 11, 23, { tag: 'Theke' });
    P.tryPut([[2, 11, 2, C(16)], [4, 11, 2, C(20)]], { tag: 'Krüge' });
    P.spot('keeper', { x: 1, y: 10, dir: 2, talk: { x: 1, y: 12 }, theke: true, foot: { x: 2, y: 10 } });
    P.tryPut([[3, 12, 2, B(104)], [5, 12, 2, B(104)]], { tag: 'Barhocker', sitzOk: true });
    // grosser Kamin an der Front, Feuer = Untersuchen
    if (P.north(8, { w: 3, oben: GROSSKAMIN.oben, unten: GROSSKAMIN.unten }, { row: 8, tag: 'Großer Kamin' })) P.fire(9, 9, { name: 'kaminfeuer', look: 'kamin', talk: { x: 9, y: 10 } });
    P.reserve(9, 10, 'Kamin');
    P.low(7, 9, C(86), { tag: 'Pflanze' }); P.low(11, 9, B(223), { tag: 'Brennholz' });
    if (P.wallDeco(6, 8, B(162), { tag: 'Aushang' })) { P.looks.push({ x: 6, y: 8, key: 'aushang', talk: { x: 6, y: 9 }, pflicht: true }); P.reserve(6, 9, 'Aushang'); }
    P.addDeko(11, 8, 'wandlampe'); P.addDeko(15, 8, 'wandlampe');
    P.north(12, KLAVIER, { row: 8, tag: 'Klavier' }) && lookCand(P, 13, 9, 'klavier', { x: 13, y: 10 });
    // Tafel auf Teppich 27
    P.rug(7, 11, 5, 4, 27);
    P.attempt(() => P.tryPut([[8, 12, 1, AT(23)], [9, 12, 1, AT(23)], [10, 12, 1, AT(23)], [8, 10, 2, B(176)], [10, 10, 2, B(176)], [8, 11, 2, B(184)], [10, 11, 2, B(184)],
      [8, 13, 2, B(104)], [9, 13, 2, B(104)], [10, 13, 2, B(104)]], { tag: 'Tafel' }));
    P.tryPut([[8, 12, 2, C(41)], [8, 12, 3, C(40)], [10, 12, 2, C(41)], [10, 12, 3, C(40)], [9, 12, 2, C(35)]], { tag: 'Gedeck' });
    P.addDeko(9, 12, 'leuchter');
    P.groups.push({ art: 'tafel', x0: 8, x1: 10, y0: 10, y1: 13, cx: 9, cy: 12 });
    P.spot('guest1', { x: 10, y: 13, dir: 8, talk: { x: 11, y: 13 }, sitz: true });
    // runde Gruppe
    P.attempt(() => P.tryPut([[15, 13, 2, B(96)], [14, 13, 2, B(104)], [16, 13, 2, B(104)], [15, 13, 3, C(24)]], { tag: 'Gruppe rund' }));
    P.groups.push({ art: 'rund', x0: 14, x1: 16, y0: 13, y1: 13, cx: 15, cy: 13 });
    // Ecken
    P.low(1, 14, B(48), { tag: 'Ecke' }); P.low(1, 15, C(86), { tag: 'Ecke' }); P.low(19, 14, B(224), { tag: 'Ecke' }); P.low(19, 15, B(209), { tag: 'Ecke' }) && lookCand(P, 19, 15, 'fass', { x: 18, y: 15 });
    // Katze vor dem Kamin
    tier(P, 7, 10, 6) || tier(P, 11, 10, 4);
    // zweite Gruppe rechts (x 12..19, y 10..12)
    for (const [x, y] of [[15, 11], [16, 11], [14, 11], [17, 11]]) if (P.attempt(() => P.tryPut([[x, y, 2, B(96)], [x - 1, y, 2, B(104)], [x + 1, y, 2, B(104)], [x, y, 3, C(20)]], { tag: 'zweite Gruppe' }))) { P.groups.push({ art: 'rund', x0: x - 1, x1: x + 1, y0: y, y1: y, cx: x, cy: y }); break; }
  },
  // Kreuzweg „Großes Rasthaus“: Galerie voll mit zwei Treppen (Rundweg)
  kreuz(P, o) {
    const g = P.gallery({ x0: 1, x1: 21, y0: 3, depth: 4, floor: 24, face: 104, stairs: TREPPE.rot, rail: RAIL.holz, stairX: [2, 18] });
    galleryBack(P, g, '-bnbwS-bnbU-bnbwKb-n-', { bed: [84, 92] });
    P.rug(6, 4, 11, 1, 42);
    chestUp(P, 6, 3, o.town) || chestUp(P, 13, 3, o.town) || chestUp(P, 7, 3, o.town);
    brustung(P, 11, g.edge);
    // Bar mittig unter der Galerie: Regale x 8..12 an der Front, Wirtin (10,10), Theke (8..12, 11), offene Enden x 7 und 13
    const regale = [[53, 61], PAAR([B(54), B(55)], [B(62), B(63)]), [52, 60], [53, 61]];
    P.north(8, [B(53), B(61)], { row: 8, tag: 'Weinregal' }) && lookCand(P, 8, 9, 'weinregal', { x: 8, y: 10 });
    P.north(9, PAAR([B(54), B(55)], [B(62), B(63)]), { row: 8, tag: 'Flaschenregal' });
    P.north(11, [B(52), B(60)], { row: 8, tag: 'Geschirrschrank' }); P.north(12, [B(53), B(61)], { row: 8, tag: 'Weinregal' });
    void regale;
    P.counter(8, 12, 11, 23, { tag: 'Theke' });
    P.tryPut([[8, 11, 2, C(16)], [12, 11, 2, C(20)], [9, 11, 2, C(17)]], { tag: 'Krüge' });
    P.spot('keeper', { x: 10, y: 10, dir: 2, talk: { x: 10, y: 12 }, theke: true, foot: { x: 11, y: 10 } });
    P.tryPut([[9, 12, 2, B(105)], [11, 12, 2, B(105)]], { tag: 'Barhocker', sitzOk: true });
    // grosser Kamin x 14..16, Klavier x 5..7 an der Front
    if (P.north(14, { w: 3, oben: GROSSKAMIN.oben, unten: GROSSKAMIN.unten }, { row: 8, tag: 'Großer Kamin' })) P.fire(15, 9, { name: 'kaminfeuer', look: 'kamin', talk: { x: 15, y: 10 } });
    P.reserve(15, 10, 'Kamin');
    P.north(5, KLAVIER, { row: 8, tag: 'Klavier' }) && lookCand(P, 7, 9, 'klavier', { x: 7, y: 10 });
    P.spot('guest2', { x: 6, y: 10, dir: 8, talk: { x: 6, y: 11 } });
    if (P.wallDeco(13, 8, B(162), { tag: 'Aushang' })) { P.looks.push({ x: 13, y: 8, key: 'aushang', talk: { x: 13, y: 9 }, pflicht: true }); P.reserve(13, 9, 'Aushang'); }
    P.addDeko(17, 8, 'wandlampe'); P.addDeko(4, 8, 'wandlampe');
    // 2 runde Tische und eine Tafel A2 39 auf Teppichen 42
    P.rug(13, 12, 7, 3, 42);
    P.attempt(() => P.tryPut([[15, 13, 1, AT(39)], [16, 13, 1, AT(39)], [17, 13, 1, AT(39)], [15, 12, 2, B(105)], [17, 12, 2, B(105)], [15, 14, 2, B(105)], [16, 14, 2, B(105)], [17, 14, 2, B(105)],
      [15, 13, 2, C(41)], [15, 13, 3, C(40)], [17, 13, 2, C(49)], [17, 13, 3, C(48)], [16, 13, 2, C(46)]], { tag: 'Tafel' }));
    P.addDeko(16, 13, 'leuchter');
    P.groups.push({ art: 'tafel', x0: 15, x1: 17, y0: 12, y1: 14, cx: 16, cy: 13 });
    P.spot('guest1', { x: 16, y: 14, dir: 8, talk: { x: 16, y: 15 }, sitz: true }) || P.spot('guest1', { x: 18, y: 13, dir: 4, talk: { x: 19, y: 13 } });
    P.rug(2, 12, 5, 3, 42);
    for (const [x, y] of [[4, 13], [8, 14]]) if (P.attempt(() => P.tryPut([[x, y, 2, B(98)], [x - 1, y, 2, B(105)], [x + 1, y, 2, B(105)], [x, y, 3, P.rnd(VOLK.kreuz.geschirr)]], { tag: 'Gruppe rund' }))) P.groups.push({ art: 'rund', x0: x - 1, x1: x + 1, y0: y, y1: y, cx: x, cy: y });
    tier(P, 14, 10, 6) || tier(P, 16, 10, 4);
    P.low(1, 15, C(84), { tag: 'Ecke' }); P.low(21, 15, B(209), { tag: 'Ecke' }) && lookCand(P, 21, 15, 'fass', { x: 20, y: 15 });
    P.low(1, 14, B(224), { tag: 'Ecke' }); P.low(21, 14, C(87), { tag: 'Ecke' });
  },
  // Frostwacht Langhaus „Zum Baeren“: Galerie voll (Schlafboden), Feuergrube in der Mitte
  frost(P, o) {
    const g = P.gallery({ x0: 1, x1: 19, y0: 3, depth: 4, floor: 24, face: 105, stairs: TREPPE.holz, rail: RAIL.holz, stairX: [2] });
    galleryBack(P, g, '--bnbTbnb-UbnbTbnbK', { bed: [80, 88] });
    P.rug(6, 4, 12, 1, 43);
    chestUp(P, 10, 3, o.town) || chestUp(P, 2, 3, o.town) || chestUp(P, 1, 3, o.town);
    brustung(P, 10, g.edge);
    // Bar rechts: Regale x 15..18 an der Front, Wirtin (19,10), Theke A2 31 (15..19, 11), Thekenplatz (19,12), offenes Ende x 14
    P.north(15, [B(53), B(61)], { row: 8, tag: 'Weinregal' }) && lookCand(P, 15, 9, 'weinregal', { x: 15, y: 10 });
    P.north(16, PAAR([B(54), B(55)], [B(62), B(63)]), { row: 8, tag: 'Flaschenregal' });
    P.north(18, [B(67), B(75)], { row: 8, tag: 'Regal' });
    P.low(19, 9, B(209), { tag: 'Fass' });   // sonst waere (19,9) hinter der Wirtin eingeschlossen
    P.counter(15, 19, 11, 31, { tag: 'Theke' });
    P.tryPut([[15, 11, 2, C(20)], [17, 11, 2, C(16)]], { tag: 'Krüge' });
    P.spot('keeper', { x: 19, y: 10, dir: 2, talk: { x: 19, y: 12 }, theke: true, foot: { x: 18, y: 10 } });
    P.tryPut([[16, 12, 2, B(104)], [18, 12, 2, B(104)]], { tag: 'Barhocker', sitzOk: true });
    // Feuergrube: A2 29 (9..11, 11..13), grosses Feuer (10,12), Ansprechfeld (10,13)
    for (let y = 11; y <= 13; y++) for (let x = 9; x <= 11; x++) { P.set(x, y, 1, AT(29)); if (!(x === 10 && y === 13)) P.used.add(K(x, y)); }
    P.blockers.add('10,12');
    P.fire(10, 12, { name: 'grossfeuer', look: 'feuerstelle', talk: { x: 10, y: 13 } });
    // zwei Tafeln A2 31 links und rechts mit Hockern
    for (const x0 of [4, 14]) {
      if (P.attempt(() => P.tryPut([[x0, 14, 1, AT(31)], [x0 + 1, 14, 1, AT(31)], [x0 + 2, 14, 1, AT(31)], [x0, 13, 2, B(104)], [x0 + 2, 13, 2, B(104)], [x0, 15, 2, B(104)], [x0 + 2, 15, 2, B(104)],
        [x0, 14, 2, C(41)], [x0, 14, 3, C(40)], [x0 + 2, 14, 2, C(49)], [x0 + 2, 14, 3, C(48)], [x0 + 1, 14, 2, C(36)]], { tag: 'Tafel' }))) { P.groups.push({ art: 'tafel', x0, x1: x0 + 2, y0: 13, y1: 15, cx: x0 + 1, cy: 14 }); P.addDeko(x0 + 1, 14, 'leuchter'); }
    }
    P.spot('guest1', { x: 5, y: 13, dir: 2, talk: { x: 5, y: 12 } }) || P.spot('guest1', { x: 4, y: 13, dir: 2, talk: { x: 4, y: 12 }, sitz: true });
    if (P.wallDeco(6, 8, B(162), { tag: 'Aushang' })) { P.looks.push({ x: 6, y: 8, key: 'aushang', talk: { x: 6, y: 9 }, pflicht: true }); P.reserve(6, 9, 'Aushang'); }
    for (const x of [8, 12]) P.addDeko(x, 8, 'wandfackel');
    P.wallDeco(10, 8, C(147), { tag: 'Bögen' }); P.wallDeco(9, 8, C(138), { tag: 'Schild' }); P.wallDeco(11, 8, C(139), { tag: 'Schild' });
    P.low(1, 15, B(209), { tag: 'Ecke' }) && lookCand(P, 1, 15, 'fass', { x: 2, y: 15 }); P.low(19, 15, B(224), { tag: 'Ecke' }); P.low(1, 14, C(147), { tag: 'Ecke' });
    P.low(5, 9, B(223), { tag: 'Brennholz' });
  },
  // Sylvenheim Rasthaus „Moosbett“: Galerie voll, Treppe in der Mitte
  moos(P, o) {
    const g = P.gallery({ x0: 1, x1: 19, y0: 3, depth: 4, floor: 19, face: 104, stairs: TREPPE.holz, rail: RAIL.holz, stairX: [9] });
    galleryBack(P, g, '-bnbwb-S-w-Ub-nbwb-', { bed: [83, 91] });
    P.rug(2, 4, 6, 1, 18); P.rug(13, 4, 6, 1, 18);
    chestUp(P, 7, 3, o.town) || chestUp(P, 13, 3, o.town);
    P.spot('guest1', { x: 14, y: 5, dir: 2, talk: { x: 14, y: 4 } });   // Jäger Birk an der Brüstung
    brustung(P, 5, g.edge);
    // Bar rechts wie Frostwacht, Wirtin Farna (19,10), Theke A2 23
    P.north(15, [B(68), B(76)], { row: 8, tag: 'Arzneiregal' }) && lookCand(P, 15, 9, 'arznei', { x: 15, y: 10 });
    P.north(16, [B(53), B(61)], { row: 8, tag: 'Weinregal' }) && lookCand(P, 16, 9, 'weinregal', { x: 16, y: 10 });
    P.north(17, PAAR([B(70), B(71)], [B(78), B(79)]), { row: 8, tag: 'Bücherpaar' });
    P.low(19, 9, B(209), { tag: 'Fass' });
    P.counter(15, 19, 11, 23, { tag: 'Theke' });
    P.tryPut([[15, 11, 2, C(46)], [17, 11, 2, C(24)]], { tag: 'Krüge' });
    P.spot('keeper', { x: 19, y: 10, dir: 2, talk: { x: 19, y: 12 }, theke: true, foot: { x: 18, y: 10 } });
    P.tryPut([[16, 12, 2, B(104)], [18, 12, 2, B(104)]], { tag: 'Barhocker', sitzOk: true });
    // Kamin an der Front x 3 (Anker)
    if (P.north(3, [B(131), B(139)], { row: 8, tag: 'Kamin' })) P.fire(3, 9, { name: 'kaminfeuer', look: 'kamin', talk: { x: 3, y: 10 } });
    P.reserve(3, 10, 'Kamin');
    if (P.wallDeco(6, 8, B(162), { tag: 'Aushang' })) { P.looks.push({ x: 6, y: 8, key: 'aushang', talk: { x: 6, y: 9 }, pflicht: true }); P.reserve(6, 9, 'Aushang'); }
    for (const x of [5, 13]) P.wallDeco(x, 8, C(137), { tag: 'Trockenblumen' });
    P.rug(2, 11, 5, 3, 19); P.rug(7, 13, 7, 3, 18);
    for (const [x, y] of [[4, 12], [12, 12]]) if (P.attempt(() => P.tryPut([[x, y, 2, B(96)], [x - 1, y, 2, B(104)], [x + 1, y, 2, B(104)], [x, y, 3, P.rnd(VOLK.wald.geschirr)]], { tag: 'Gruppe rund' }))) { P.groups.push({ art: 'rund', x0: x - 1, x1: x + 1, y0: y, y1: y, cx: x, cy: y }); light(P, x, y, 'tisch'); }
    if (P.attempt(() => P.tryPut([[8, 14, 1, AT(23)], [9, 14, 1, AT(23)], [10, 14, 1, AT(23)], [8, 13, 2, B(104)], [10, 13, 2, B(104)], [8, 15, 2, B(104)], [9, 15, 2, B(104)],
      [8, 14, 2, C(41)], [8, 14, 3, C(40)], [10, 14, 2, C(41)], [10, 14, 3, C(40)], [9, 14, 2, C(35)]], { tag: 'Tafel' }))) P.groups.push({ art: 'tafel', x0: 8, x1: 10, y0: 13, y1: 15, cx: 9, cy: 14 });
    for (const [x, y] of [[1, 11], [13, 10], [19, 14]]) P.addDeko(x, y, 'standlaterne');
    for (const [x, y, id] of [[1, 15, C(86)], [19, 15, C(85)], [7, 10, C(87)], [11, 10, C(84)], [1, 13, C(86)]]) P.low(x, y, id, { tag: 'Pflanze' });
    tier(P, 4, 10, 4) || tier(P, 2, 10, 6);
  },
  // Felsenhall Bergschaenke „Zum Amboss“: Teilgalerie links mit Seitenbruestung
  amboss(P, o) {
    const g = P.gallery({ x0: 1, x1: 11, y0: 3, depth: 4, floor: 24, face: 104, stairs: TREPPE.holz, rail: RAIL.holz, stairX: [6], side: 'ost' });
    galleryBack(P, g, '-bnb-w-Sb-', { bed: [83, 91] });
    P.spot('guest1', { x: 4, y: 5, dir: 2, talk: { x: 4, y: 4 } });
    chestUp(P, 9, 3, o.town) || chestUp(P, 5, 3, o.town) || chestUp(P, 1, 3, o.town);
    brustung(P, 3, g.edge);
    // Bar rechts an der Nordwand: Regale y2/3 x 13..17, Wirt Gorm (15,4), Theke A2 31 (13..17, 5), Thekenplatz (15,6), Faesser (19,3), (19,4)
    P.north(13, [B(53), B(61)], { tag: 'Weinregal' }) && lookCand(P, 13, 3, 'weinregal', { x: 13, y: 4 });
    P.north(14, PAAR([B(54), B(55)], [B(62), B(63)]), { tag: 'Flaschenregal' });
    P.north(16, [B(52), B(60)], { tag: 'Geschirrschrank' }); P.north(17, [B(67), B(75)], { tag: 'Regal' });
    P.counter(13, 17, 5, 31, { tag: 'Theke' });
    P.tryPut([[13, 5, 2, C(20)], [17, 5, 2, C(16)], [14, 5, 2, C(21)]], { tag: 'Krüge' });
    P.spot('keeper', { x: 15, y: 4, dir: 2, talk: { x: 15, y: 6 }, theke: true, foot: { x: 14, y: 4 } });
    P.low(19, 3, B(209), { tag: 'Fass' }) && lookCand(P, 19, 3, 'fass', { x: 18, y: 3 }); P.low(19, 4, B(209), { tag: 'Fass' });
    for (const x of [12, 18]) { const wp = windowPiece(P); if (wp) P.window(x, wp); }
    // Kamin an der Front x 2 (Anker), Feuerschalen (12,9) und (19,9)
    if (P.north(2, [B(131), B(139)], { row: 8, tag: 'Kamin' })) P.fire(2, 9, { name: 'kaminfeuer', look: 'kamin', talk: { x: 2, y: 10 } });
    P.reserve(2, 10, 'Kamin');
    P.addDeko(12, 9, 'feuerschale'); P.addDeko(19, 9, 'feuerschale');
    if (P.wallDeco(4, 8, B(162), { tag: 'Aushang' })) { P.looks.push({ x: 4, y: 8, key: 'aushang', talk: { x: 4, y: 9 }, pflicht: true }); P.reserve(4, 9, 'Aushang'); }
    P.wallDeco(9, 8, C(131), { tag: 'Axt' }); P.wallDeco(10, 8, C(138), { tag: 'Schild' }); P.addDeko(3, 8, 'wandfackel'); P.addDeko(8, 8, 'wandfackel');
    // Tafel A2 31 auf Teppich 35 mit Steinstuehlen und Braten C36; runder Steintisch B97
    P.rug(4, 11, 6, 4, 35);
    if (P.attempt(() => P.tryPut([[5, 12, 1, AT(31)], [6, 12, 1, AT(31)], [7, 12, 1, AT(31)], [8, 12, 1, AT(31)], [5, 10, 2, B(177)], [8, 10, 2, B(177)], [5, 11, 2, B(185)], [8, 11, 2, B(185)],
      [5, 13, 2, B(104)], [6, 13, 2, B(104)], [7, 13, 2, B(104)], [8, 13, 2, B(104)], [5, 12, 2, C(41)], [5, 12, 3, C(40)], [8, 12, 2, C(41)], [8, 12, 3, C(40)], [6, 12, 2, C(36)], [7, 12, 2, C(17)]], { tag: 'Tafel' }))) {
      P.groups.push({ art: 'tafel', x0: 5, x1: 8, y0: 10, y1: 13, cx: 6, cy: 12 }); P.addDeko(7, 12, 'leuchter');
    }
    if (P.attempt(() => P.tryPut([[15, 12, 2, B(97)], [14, 12, 2, B(104)], [16, 12, 2, B(104)], [15, 12, 3, C(20)]], { tag: 'Steintisch' }))) P.groups.push({ art: 'rund', x0: 14, x1: 16, y0: 12, y1: 12, cx: 15, cy: 12 });
    P.low(1, 15, B(209), { tag: 'Ecke' }); P.low(19, 15, B(224), { tag: 'Ecke' }); P.low(19, 14, B(209), { tag: 'Ecke' });
    tier(P, 3, 10, 4) || tier(P, 1, 10, 6);
  },
  // Moewenkap „Zum Anker“: Podest als Shanty-Buehne rechts
  anker(P, o) {
    P.gallery({ x0: 13, x1: 17, y0: 3, depth: 3, faceRows: 1, floor: 16, face: 127, stairs: TREPPE.holz, rail: RAIL.holz, stairX: [14], side: 'west', posts: false, frontRail: false, typ: 'podest' });
    P.tryPut([[13, 1, 2, B(146)], [13, 2, 2, B(154)]], { tag: 'Vorhang' }); P.tryPut([[17, 1, 2, B(147)], [17, 2, 2, B(155)]], { tag: 'Vorhang' });
    P.spot('guest1', { x: 16, y: 4, dir: 2, talk: { x: 16, y: 5 } });
    // Bar links an der Nordwand: Regale y2/3 x 1..4, Wirt Kalle (1,4), Theke A2 39 (1..4, 5), Thekenplatz (1,6), offenes Ende x 5
    P.north(1, [B(53), B(61)], { tag: 'Weinregal' }) && lookCand(P, 1, 3, 'weinregal');
    P.north(2, PAAR([B(54), B(55)], [B(62), B(63)]), { tag: 'Flaschenregal' });
    P.north(4, [B(52), B(60)], { tag: 'Geschirrschrank' });
    P.counter(1, 4, 5, 39, { tag: 'Theke' });
    P.tryPut([[2, 5, 2, C(16)], [4, 5, 2, C(20)]], { tag: 'Krüge' });
    P.spot('keeper', { x: 1, y: 4, dir: 2, talk: { x: 1, y: 6 }, theke: true, foot: { x: 2, y: 4 } });
    P.tryPut([[3, 6, 2, B(104)]], { tag: 'Barhocker', sitzOk: true });
    // Seekarte B164+B165 (6..7, 2), untersuchbar; Ziegelkamin an der Nordwand (Anker)
    if (P.tryPut([[6, 2, 2, WELTKARTE[0]], [7, 2, 2, WELTKARTE[1]]], { tag: 'Seekarte' })) { lookCand(P, 6, 2, 'karte', { x: 6, y: 3 }); P.reserve(6, 3, 'Seekarte'); }
    if (P.north(10, [B(132), B(140)], { tag: 'Ziegelkamin' })) P.fire(10, 3, { name: 'kaminfeuer', look: 'kamin' });
    P.reserve(10, 4, 'Kamin');
    if (P.wallDeco(8, 2, B(162), { tag: 'Aushang' })) { P.looks.push({ x: 8, y: 2, key: 'aushang', talk: { x: 8, y: 3 }, pflicht: true }); P.reserve(8, 3, 'Aushang'); }
    for (const x of [5, 12]) { const wp = windowPiece(P); if (wp) P.window(x, wp); }
    P.addDeko(11, 2, 'wandlampe');
    // runde Tische B97 mit Fisch
    for (const [x, y] of [[6, 8], [12, 9], [4, 10]]) if (P.attempt(() => P.tryPut([[x, y, 2, B(97)], [x - 1, y, 2, B(104)], [x + 1, y, 2, B(104)], [x, y, 3, P.chance(0.5) ? C(32) : C(39)]], { tag: 'Gruppe rund' }))) P.groups.push({ art: 'rund', x0: x - 1, x1: x + 1, y0: y, y1: y, cx: x, cy: y });
    if (!P.spot('guest2', { x: 7, y: 9, dir: 8, talk: { x: 7, y: 10 } })) placeNearGroup(P, 'guest2', P.groups[0]);
    P.low(1, 12, B(209), { tag: 'Fass' }) && lookCand(P, 1, 12, 'fass', { x: 2, y: 12 }); P.low(17, 12, C(123), { tag: 'Seil' }); P.low(1, 11, B(209), { tag: 'Fass' }); P.low(17, 11, B(217), { tag: 'Wanne' });
  },
  // Oase Sahir Karawanserei: Podest als Diwan links
  oase(P, o) {
    P.gallery({ x0: 1, x1: 6, y0: 3, depth: 3, faceRows: 1, floor: 42, face: 123, stairs: TREPPE.rot, rail: RAIL.stein, stairX: [2], side: 'ost', posts: false, frontRail: false, typ: 'podest' });
    P.spot('guest1', { x: 4, y: 4, dir: 2, talk: { x: 4, y: 5 } });
    chestUp(P, 1, 3, o.town) || chestUp(P, 5, 3, o.town);
    P.tryPut([[2, 3, 2, B(105)], [3, 3, 2, B(100)]], { tag: 'Kissen' });
    P.low(5, 4, B(105), { tag: 'Kissen' });
    wallTapestry(P, 3); wallTapestry(P, 5);
    // Bar rechts an der Nordwand: Regale y2/3 x 13..17, Wirt Hamid (17,4) am geschlossenen Ende, Theke A2 39 (13..17, 5), Thekenplatz (17,6), offenes Ende x 12
    P.north(13, PAAR([B(65), B(66)], [B(73), B(74)]), { tag: 'Regalpaar' }) && lookCand(P, 13, 3, 'regal', { x: 13, y: 4 });
    P.north(15, [B(53), B(61)], { tag: 'Weinregal' }) && lookCand(P, 15, 3, 'weinregal', { x: 15, y: 4 });
    P.north(16, [B(52), B(60)], { tag: 'Geschirrschrank' }); P.north(17, [B(53), B(61)], { tag: 'Weinregal' });
    P.counter(13, 17, 5, 39, { tag: 'Theke' });
    P.tryPut([[13, 5, 2, C(46)], [15, 5, 2, C(24)]], { tag: 'Krüge' });
    P.spot('keeper', { x: 17, y: 4, dir: 2, talk: { x: 17, y: 6 }, theke: true, foot: { x: 16, y: 4 } });
    P.tryPut([[14, 6, 2, B(105)]], { tag: 'Barhocker', sitzOk: true });
    // Lehmofen an der Nordwand (Anker)
    if (P.north(9, [B(132), B(140)], { tag: 'Lehmofen' })) P.fire(9, 3, { name: 'kaminfeuer', look: 'kamin' });
    P.reserve(9, 4, 'Kamin');
    if (P.wallDeco(11, 2, B(162), { tag: 'Aushang' })) { P.looks.push({ x: 11, y: 2, key: 'aushang', talk: { x: 11, y: 3 }, pflicht: true }); P.reserve(11, 3, 'Aushang'); }
    for (const x of [7, 12]) { const wp = windowPiece(P); if (wp) P.window(x, wp); }
    // Wasserbecken A1 10 (2x2) mit Pflanzen, sonst Pflanzeninsel
    const becken = P.attempt(() => {
      for (let y = 8; y <= 9; y++) for (let x = 9; x <= 10; x++) { if (!P.free(x, y)) return false; }
      for (let y = 8; y <= 9; y++) for (let x = 9; x <= 10; x++) { P.set(x, y, 0, AT(10)); P.used.add(K(x, y)); }
      P.tryPut([[8, 8, 2, C(87)], [11, 9, 2, C(87)]], { tag: 'Pflanzen am Becken' });
      return true;
    });
    if (becken) { lookCand(P, 9, 8, 'becken', { x: 9, y: 7 }); P.becken = true; }
    for (const [x, y] of [[6, 10], [13, 10]]) if (P.attempt(() => P.tryPut([[x, y, 2, B(98)], [x - 1, y, 2, B(105)], [x + 1, y, 2, B(105)], [x, y, 3, P.rnd(VOLK.sand.geschirr)]], { tag: 'Gruppe rund' }))) { P.groups.push({ art: 'rund', x0: x - 1, x1: x + 1, y0: y, y1: y, cx: x, cy: y }); light(P, x, y, 'tisch'); }
    P.rug(4, 9, 3, 3, 43); P.rug(12, 9, 3, 3, 42);
    for (const [x, y] of [[1, 8], [17, 8]]) P.addDeko(x, y, 'feuerschale');
    P.low(1, 12, B(200), { tag: 'Krug' }); P.low(17, 12, B(201), { tag: 'Krug' });
  },
  // Moorwinkel Pfahlschaenke: kompakt, ohne Erhoehung
  pfahl(P, o) {
    P.north(1, [B(53), B(61)], { tag: 'Weinregal' }) && lookCand(P, 1, 3, 'weinregal');
    P.north(2, [B(52), B(60)], { tag: 'Geschirrschrank' }); P.north(3, [B(64), B(72)], { tag: 'Brotregal' }); P.north(4, [B(53), B(61)], { tag: 'Weinregal' });
    P.counter(1, 4, 5, 31, { tag: 'Theke' });
    P.tryPut([[2, 5, 2, C(20)], [4, 5, 2, C(16)]], { tag: 'Krüge' });
    P.spot('keeper', { x: 1, y: 4, dir: 2, talk: { x: 1, y: 6 }, theke: true, foot: { x: 2, y: 4 } });
    P.tryPut([[3, 6, 2, B(104)]], { tag: 'Barhocker', sitzOk: true });
    // Kaminecke rechts: Kamin bei x 15 (Anker), 2 Sessel und B100, Teppich 18
    if (P.north(15, [B(131), B(139)], { tag: 'Kamin' })) P.fire(15, 3, { name: 'kaminfeuer', look: 'kamin' });
    P.reserve(15, 4, 'Kamin');
    P.rug(13, 4, 5, 3, 18);
    P.attempt(() => P.tryPut([[13, 4, 2, B(176)], [13, 5, 2, B(184)], [17, 4, 2, B(176)], [17, 5, 2, B(184)], [16, 6, 2, B(100)]], { tag: 'Sessel' }));
    P.spot('guest1', { x: 14, y: 6, dir: 8, talk: { x: 14, y: 7 } }) || placeNearGroup(P, 'guest1', null);
    if (P.wallDeco(7, 2, B(162), { tag: 'Aushang' })) { P.looks.push({ x: 7, y: 2, key: 'aushang', talk: { x: 7, y: 3 }, pflicht: true }); P.reserve(7, 3, 'Aushang'); }
    for (const x of [6, 11]) P.wallDeco(x, 2, C(137), { tag: 'Trockenblumen' });
    for (const x of [9, 12]) { const wp = windowPiece(P); if (wp) P.window(x, wp); }
    for (const [x, y] of [[6, 7], [11, 9], [5, 10]]) if (P.attempt(() => P.tryPut([[x, y, 2, B(96)], [x - 1, y, 2, B(104)], [x + 1, y, 2, B(104)]], { tag: 'Gruppe rund' }))) { P.groups.push({ art: 'rund', x0: x - 1, x1: x + 1, y0: y, y1: y, cx: x, cy: y }); light(P, x, y, 'kerzenstaender'); }
    P.low(1, 11, C(104), { tag: 'Korb' }); P.low(17, 11, B(217), { tag: 'Wanne' }); P.low(17, 10, B(218), { tag: 'Wanne' }); P.low(1, 10, C(105), { tag: 'Korb' });
    tier(P, 14, 4, 6) || tier(P, 16, 4, 4);
  }
};

// ---------- Abschluss (Formen, Schatten, Pruefung, Untersuchen, Notiz) ----------
function finishRoom(P, o) {
  const { W, H } = P;
  shapeRoom(P.data, W, H);
  shadows(P.data, W, H);
  // Formen aendern keine Begehbarkeit, trotzdem neu pruefen
  const okNow = P.ok();
  if (!okNow) P.problems.push('Regelbruch nach dem Formschritt');
  const seen = P._seen;
  let dead = 0, a4walk = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = K(x, y), anyPass = [2, 4, 6, 8].some(d => P.pass(x, y, d));
    if (!seen.has(k) && !P.blockers.has(k) && anyPass) dead++;
    if (isA4(P.get(x, y, 0)) && seen.has(k)) a4walk++;
  }
  // Untersuchen: 1-3, verschiedene Schluessel, Ansprechfeld erreichbar und frei, kein Spot
  const spotCells = new Set(Object.values(P.spots).map(s => K(s.x, s.y)));
  const evCells = new Set([...spotCells, ...(P.extra.tier ? [K(P.extra.tier.x, P.extra.tier.y)] : [])]);
  const valid = P.looks.filter(l => {
    if (!l.talk || !seen.has(K(l.talk.x, l.talk.y))) return false;
    if (spotCells.has(K(l.talk.x, l.talk.y)) || P.blockers.has(K(l.talk.x, l.talk.y))) return false;
    if (evCells.has(K(l.x, l.y))) return false;
    if (!l.fire && [2, 4, 6, 8].some(d => P.pass(l.x, l.y, d))) return false;     // nur auf gesperrten Zellen
    if (P.extra.bruestung && P.extra.bruestung.x === l.x && P.extra.bruestung.y === l.y) return false;
    return LOOK_TEXT(P, l.key) !== null;
  });
  const need = { inn: ['aushang', 'weinregal'], elder: ['karte', 'chronik', 'buecher'], smith: ['amboss', 'waffen'] }[P.type] || null;
  const chosen = [], keys = new Set(), cells = new Set();
  const take = l => { if (keys.has(l.key) || cells.has(K(l.x, l.y))) return false; chosen.push(l); keys.add(l.key); cells.add(K(l.x, l.y)); return true; };
  for (const l of valid) if (l.pflicht) take(l);
  if (P.type === 'inn') for (const l of valid) if (l.fire) take(l);
  if (need && !chosen.some(l => need.includes(l.key))) { const l = shuffle(P, valid).find(l => need.includes(l.key)); if (l) take(l); }
  if (P.theme && THEMES[P.theme] && THEMES[P.theme].look) { const l = valid.find(l => l.key === THEMES[P.theme].look); if (l) take(l); }
  const want = 1 + Math.floor(P.r() * 3);
  for (const l of shuffle(P, valid)) { if (chosen.length >= Math.max(want, 1)) break; take(l); }
  while (chosen.length > 3) chosen.pop();
  if (!chosen.length) P.problems.push('kein Untersuchen möglich');
  const looks = chosen.map(l => ({ x: l.x, y: l.y, key: l.key, talk: l.talk, titel: LOOK_TITEL[l.key] || l.key, lines: LOOK_TEXT(P, l.key), fire: !!l.fire }));
  // Feuerstelle als Untersuchen: Flammenbild auf das Untersuchen-Ereignis, Deko entfaellt
  for (const l of looks) if (l.fire) { const i = P.deko.findIndex(d => d.x === l.x && d.y === l.y); if (i >= 0) { l.image = P.deko[i].image; l.anim = true; P.deko.splice(i, 1); } }
  // Deko auf einem Untersuchen-Feld entfaellt (je Feld nur ein Ereignis)
  const lookCells = new Set(looks.map(l => K(l.x, l.y)));
  const deko = P.deko.filter(d => !lookCells.has(K(d.x, d.y)) && !evCells.has(K(d.x, d.y)) && !(P.extra.bruestung && d.x === P.extra.bruestung.x && d.y === P.extra.bruestung.y))
    .sort((a, b) => a.y - b.y || a.x - b.x);
  const lights = deko.filter(d => !d.feuer).length;
  if (!lights && !P.deko.some(d => d.name === 'feuerschale')) P.notes.push('WARNUNG kein Licht ausser dem Feuer');
  // Kennzahlen (7.6)
  const zone = P.type === 'inn' ? P.zones.ground : null;
  const kz = P.kennzahlen(zone);
  const target = { home: [0.65, 2], shop: [0.65, 2], smith: [0.65, 2], elder: [0.70, 3], inn: [0.72, 3] }[P.type];
  const stats = { reach: seen.size, dead, a4walk, center: +kz.center.toFixed(2), maxSq: kz.maxSq, wall: +kz.wall.toFixed(2) };
  // Pflicht-Spots
  const needSpots = { home: ['npc', 'chest'], inn: ['keeper'], shop: ['keeper'], smith: ['keeper'], elder: ['npc'] }[P.type];
  for (const s of needSpots) if (!P.spots[s]) P.problems.push(`Spot ${s} fehlt`);
  if (P.type === 'inn' && P.feuer.length === 0) P.problems.push('Gasthaus ohne Feuer');
  if (P.type === 'home' && P.feuer.length === 0) P.problems.push('Wohnhaus ohne Feuer');
  if (dead) P.problems.push(`${dead} tote Felder`);
  if (a4walk) P.problems.push(`${a4walk} begehbare A4-Zellen`);
  // Notiz
  let note = `<Raum:${P.type}/${P.variant || 'std'}><Volk:${P.volk}>`;
  if (P.zones.galleries.length) {
    const g0 = P.zones.galleries[0];
    note += `<Empore:${g0.x0},${g0.x1},${g0.y0},${g0.edge},${g0.typ}>`;
    note += `<Treppen:${P.zones.galleries.flatMap(g => g.stairs.map(sx => `${sx},${g.edge},${g.foot}`)).join(';')}>`;
  }
  if (P.feuer.length) note += `<Feuer:${P.feuer.map(([x, y]) => x + ',' + y).join(';')}>`;
  const spots = {};
  for (const [k, s] of Object.entries(P.spots)) spots[k] = { x: s.x, y: s.y, dir: s.dir, talk: s.talk, sitz: !!s.sitz, theke: !!s.theke };
  const warnungen = [];
  if (kz.center > target[0]) warnungen.push(`Mitte ${Math.round(kz.center * 100)} % leer`);
  if (kz.maxSq > target[1]) warnungen.push(`leeres Quadrat ${kz.maxSq}x${kz.maxSq}`);
  if (kz.wall < 0.6) warnungen.push(`Nordwand nur ${Math.round(kz.wall * 100)} %`);
  return {
    type: P.type, variant: P.variant, volk: P.volk, width: W, height: H, data: P.data, entry: P.entry, exit: P.exit, spots,
    feuer: P.feuer.slice(0, 2), deko, looks, tier: P.extra.tier || null, chestUp: P.extra.chestUp || null, bruestung: P.extra.bruestung || null,
    note, zones: P.zones, stats, problems: P.problems, notes: P.notes, warnungen, theme: P.theme || null, typ: P.typ.slice(), groups: P.groups.slice()
  };
}
// Text eines Untersuchen-Schluessels; karte wird in towns.mjs mit dem Dungeon-Hinweis gefuellt
function LOOK_TEXT(P, key) {
  if (key === 'aushang') return AUSHANG[P.volk] || AUSHANG.gruen;
  if (key === 'karte') return ['@karte'];
  const L = LOOKS[key]; if (!L) return null;
  return L[P.volk] || L.default;
}
