// Tiefe (Update v0.2 Punkt 3), Teil Oberwelt. Spezifikation: Planung/v0.2/plan-schiedsrichter-tiefe.md (A2-A8, A10, B2).
// Alles deterministisch, aufgerufen ueber kurze, markierte Haken ("// --- Tiefe (Punkt 3) ---") in worldgen.mjs und gen_world.mjs:
//   worldgen.mjs   fuelleTaeler, markiereWasserfaelle, klammBruecken, brueckenStuetzen (mit Schneebruecken), klippenDeko,
//                  STAIRS_BY_WALL (Treppenart = Wandart)
//   gen_world.mjs  vorFormen (Hoehleneingaenge ins Hoehenmodell), vorAfterShape (Kantenschutz, Zugangstreppen, Graeber),
//                  nachAfterShape (Kantenpruefung, Schlagschatten, data/WeltTiefe.json), pluginEintragen (js/plugins.js)
// Begehbarkeit bleibt reine Kachelsache (keine Ueber- oder Unterfuehrungen), Ebene 5 (Regionen) bleibt unangetastet.
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { createRequire } from 'module';
import { A, A5, B, fbm, valueNoise, PROJ } from './lib.mjs';
import { BI } from './drafts.mjs';
import { makePass, bfsReach, loadFlags } from './reach.mjs';
import { VOLK } from './interior_parts.mjs';   // Fensterarten der Innenräume (Punkt 4)
import { artVon, istA4Oben, istA4Wand, istA3, istWasserfall, istA5Bruecke, BIT, REV, DX, DY, laesst, kantenLecks } from './tiefe_kachel.mjs';

// Obere Fensterkacheln in Innenräumen (Inside B): 32 und alle Fensterarten der Völker aus interior_parts.mjs (16, 17, 18, 33, 34 ...),
// seit Punkt 4 haben die Gasthäuser je nach Volk andere Fenster
export const FENSTER_OBEN = new Set([32, ...Object.values(VOLK).flatMap(v => (v.fenster || []).map(f => f[0]))]);

// ---------- Tabellen (Outside, gegen die RTP-Namenslisten geprueft) ----------
// Treppe passend zur Wand: [links, mitte, rechts], Einzeltreppe = [2] + 1 (27/31/43/47/59/63)
export const STAIRS_BY_WALL = { 120: [24, 25, 26], 121: [28, 29, 30], 122: [40, 41, 42], 123: [44, 45, 46], 124: [56, 57, 58], 127: [60, 61, 62] };
// Wasserfall je Wandart: A1 9 Cliff, 7 Dirt Wall, 11 Boulder, 5 Stone Wall, 13 Stone Wall E
// Absatz unter einer Treppe auf einer tieferen Hochflaeche: Wegstueck je Oberseite (Gras/Erde Erdweg, Sand Sandweg, Schnee Schneeweg)
const ABSATZ = { 112: 17, 113: 17, 114: 34, 115: 41, 116: 18, 119: 17 };
export const WATERFALL_OF = { 120: 9, 121: 7, 122: 11, 123: 5, 124: 13, 127: 13 };
const nass = b => b === BI.RIVER || b === BI.LAKE;
const wasserBio = b => b === BI.SEA || b === BI.SHALLOW || b === BI.LAKE || b === BI.RIVER;
const nurDeko = t => !t || (t >= 192 && t <= 207);   // leer oder Klippenbewuchs

// ---------- A3 Taeler auffuellen (worldgen nach "Orte einebnen") ----------
// Fuer k = 3..1: Laeufe tieferer Zellen in einer Spalte zwischen L >= k oben und L >= k unten, Luecke < 2 (k - min L) + 1,
// ohne Wasser und Ort, werden auf k angehoben. Sonst endet die Wand nach 1/3/5 Reihen auf der naechsten Hochflaeche.
// quelle (Nachbesserung 1, optional): Int32Array; je aufgefuelltem Feld der Index + 1 des Hochflaechenfelds, aus dem es aufgefuellt
// wurde (obere Haelfte des Laufs: Feld darueber, untere: Feld darunter). worldgen.mjs malt damit die Oberseite der Hochflaeche
// statt der Art des Tals (vorher fremde Farbflecken, z. B. Wiese mitten auf Fels bei 619,343).
export function fuelleTaeler({ L, BIO, TOWN, MW, MH, isWater, quelle = null }) {
  let n = 0;
  for (let pass = 0; pass < 3; pass++) {
    let geaendert = 0;
    for (let k = 3; k >= 1; k--) for (let x = 0; x < MW; x++) {
      let y = 1;
      while (y < MH - 1) {
        const i = y * MW + x;
        if (L[i] >= k || L[i - MW] < k) { y++; continue; }
        let y1 = y, mn = 9, ok = true;
        while (y1 < MH && L[y1 * MW + x] < k) { const j = y1 * MW + x; if (L[j] < mn) mn = L[j]; if (isWater(BIO[j]) || TOWN[j]) ok = false; y1++; }
        const g = y1 - y;
        if (y1 < MH && ok && g < 2 * (k - mn) + 1) {
          for (let yy = y; yy < y1; yy++) { L[yy * MW + x] = k; if (quelle) quelle[yy * MW + x] = 1 + (yy - y < g / 2 ? (y - 1) * MW + x : y1 * MW + x); }
          geaendert += g;
        }
        y = y1;
      }
    }
    n += geaendert;
    if (!geaendert) break;
  }
  return n;
}

// ---------- A3 Bachwaende kuerzen (worldgen direkt nach der Wandschleife) ----------
// Ein Bach quer durch eine Hochflaeche bekommt Wandfelder, die schon nach 1 (3, 5) Reihen auf derselben Hochflaeche enden.
// Ist ein Wandlauf ungerade lang und seine unterste Zelle Fluss oder See, bleibt diese Zelle Wasser (keine Wand darueber).
export function kuerzeBachWaende({ WALLK, BIO, MW, MH }) {
  let n = 0;
  for (let x = 0; x < MW; x++) {
    let y = 1;
    while (y < MH) {
      const i = y * MW + x;
      if (!WALLK[i] || WALLK[i - MW]) { y++; continue; }
      let y1 = y; while (y1 < MH && WALLK[y1 * MW + x]) y1++;
      const unten = (y1 - 1) * MW + x;
      if ((y1 - y) % 2 && y1 < MH && nass(BIO[unten])) { WALLK[unten] = 0; n++; }
      y = y1;
    }
  }
  return n;
}

// ---------- A4 Wasserfaelle (worldgen nach den Strassen) ----------
// Je Zeile Laeufe aus Wand-im-Fluss/See-Zellen (Oberkante), hoechstens 8 breit. Spalten, unter deren Wand wieder Wasser ohne
// Wand liegt, werden Wasserfall (mind. die Haelfte der Spalten). WALLK bleibt gesetzt (gesperrt wie die Wand). Meer bleibt Klippe.
export function markiereWasserfaelle({ WALLK, BIO, ROAD, MW, MH }) {
  const WF = new Uint8Array(MW * MH);
  const wiw = i => WALLK[i] && nass(BIO[i]) && !(ROAD && ROAD[i]);
  // Zusammenhaengende Wand-im-Wasser-Gebiete (8 Nachbarn): nur kompakte (hoechstens 10 breit und 8 hoch) werden Wasserfall.
  // Laeuft ein Fluss am Fuss einer schraegen Klippe entlang, bildet die Uferwand ein langes Band - das bleibt Wand.
  const kompakt = new Uint8Array(MW * MH), gesehen = new Uint8Array(MW * MH);
  for (let s0 = 0; s0 < MW * MH; s0++) {
    if (gesehen[s0] || !wiw(s0)) continue;
    const q = [s0]; gesehen[s0] = 1; let x0 = MW, x1 = 0, y0 = MH, y1 = 0;
    for (let h = 0; h < q.length; h++) { const i = q[h], x = i % MW, y = (i / MW) | 0;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= MW || ny >= MH) continue;
        const j = ny * MW + nx; if (!gesehen[j] && wiw(j)) { gesehen[j] = 1; q.push(j); } } }
    if (x1 - x0 + 1 <= 10 && y1 - y0 + 1 <= 8) for (const i of q) kompakt[i] = 1;
  }
  let laeufe = 0, zellen = 0;
  for (let y = 1; y < MH - 1; y++) {
    let x = 0;
    while (x < MW) {
      const i = y * MW + x;
      if (!wiw(i) || wiw(i - MW)) { x++; continue; }
      const x0 = x;
      while (x < MW && wiw(y * MW + x) && !wiw((y - 1) * MW + x)) x++;
      const b = x - x0;
      if (b > 8) continue;
      if (!kompakt[y * MW + x0]) continue;
      const spalten = [];
      for (let xx = x0; xx < x; xx++) {
        let yy = y; while (yy < MH && wiw(yy * MW + xx)) yy++;
        const j = yy * MW + xx;
        if (yy < MH && nass(BIO[j]) && !WALLK[j]) spalten.push([xx, yy]);
      }
      if (!spalten.length || spalten.length * 2 < b) continue;
      const art = WATERFALL_OF[WALLK[y * MW + spalten[0][0]]] || 9;
      for (const [xx, yy] of spalten) for (let y2 = y; y2 < yy; y2++) { WF[y2 * MW + xx] = art; zellen++; }
      laeufe++;
    }
  }
  return { WF, laeufe, zellen };
}

// ---------- B2 Klammbruecken (worldgen nach den Strassen, vor den Huegeltreppen und Wasserarten) ----------
// Unter einem geraden Nord-Sued-Stueck einer Hauptstrasse auf einer Hochflaeche (Stufe a >= 1, mind. 20 Felder) wird eine Schlucht
// geschnitten: 2a Wandreihen, darunter 4 Reihen Wasser (BIO = RIVER: Region 13, WeltKlang hoert dort Flussrauschen).
// Die Strassenspalten werden Bruecke (ROAD 2, N-S), das Deck A5 2/3/4 liegt auf Ebene 2 ueber Wand und Wasser, Laufhoehe a (BRLV).
// Am Westende 2 Wasserfall-Spalten speisen das Wasser.
export function klammBruecken(o, { max = 2 } = {}) {
  const { paths, L, WALLK, WF, BIO, ROAD, roadDir, TOWN, towns, topKind, WALL_OF, BRLV, MW, MH, K, R, isWater } = o;
  const kand = [];
  for (const p of paths) {
    if (p.spur || !p.cells.length) continue;
    const cs = p.cells; let s = 0;
    for (let n = 1; n <= cs.length; n++) {
      const weiter = n < cs.length && Math.abs(cs[n] - cs[n - 1]) === MW && L[cs[n]] === L[cs[s]] && !WALLK[cs[n]] && !isWater(BIO[cs[n]]);
      if (weiter) continue;
      const len = n - s;
      if (len >= 20 && L[cs[s]] >= 1 && !WALLK[cs[s]] && !isWater(BIO[cs[s]])) {
        const ys = cs.slice(s, n).map(c => (c / MW) | 0);
        kand.push({ x: cs[s] % MW, ya: Math.min(...ys), yb: Math.max(...ys), len, a: L[cs[s]] });
      }
      s = n;
    }
  }
  kand.sort((p, q) => q.len - p.len || p.x - q.x || p.ya - q.ya);
  const randOk = (x, y) => { const a = (x - R) % K, b = (y - R) % K; return x >= R && y >= R && a >= 15 && a <= K - 16 && b >= 15 && b <= K - 16; };
  const fertig = [], log = [];
  for (const c of kand) {
    if (fertig.length >= max) break;
    const { x, a } = c, yc = (c.ya + c.yb) >> 1, y0 = yc - 3, rows = 2 * a + 4, y1 = y0 + rows - 1;
    if (towns.some(t => Math.hypot(t.mx - x, t.my - yc) < t.r + 12)) { log.push(`(${x - R},${yc - R}) Ort zu nah`); continue; }
    if (fertig.some(f => Math.hypot(f.x - x, f.yc - yc) < 40)) continue;
    const strasse = new Set([x - 1, x, x + 1]);
    let hw = 0;
    for (let h = 9; h >= 5 && !hw; h--) {
      if (!randOk(x - h - 1, y0 - 2) || !randOk(x + h + 1, y1 + 2)) continue;
      let ok = true;
      for (let yy = y0 - 2; yy <= y1 + 2 && ok; yy++) for (let xx = x - h - 1; xx <= x + h + 1 && ok; xx++) {
        const i = yy * MW + xx;
        if (L[i] !== a || WALLK[i] || isWater(BIO[i]) || TOWN[i]) ok = false;
        else if (ROAD[i] && (!strasse.has(xx) || ROAD[i] !== 1)) ok = false;
      }
      for (let yy = y0 - 1; yy <= y1 + 1 && ok; yy++) for (const xx of strasse) if (ROAD[yy * MW + xx] !== 1) ok = false;
      if (ok) hw = h;
    }
    if (!hw) { log.push(`(${x - R},${yc - R}) kein Platz`); continue; }
    // Wandart nach dem Boden neben der Strasse (haeufigste Oberseite der Reihe ueber der Schlucht, ohne Strassenspalten)
    const zaehl = {};
    for (let xx = x - hw; xx <= x + hw; xx++) if (!strasse.has(xx)) { const tk = topKind(xx, y0 - 1); zaehl[tk] = (zaehl[tk] || 0) + 1; }
    const boden = +Object.entries(zaehl).sort((p, q) => q[1] - p[1])[0][0];
    const wk = WALL_OF[boden] || 120;
    for (let yy = y0; yy <= y1; yy++) for (let xx = x - hw; xx <= x + hw; xx++) {
      const i = yy * MW + xx;
      if (yy < y0 + 2 * a) { WALLK[i] = wk; L[i] = 0; }
      else { BIO[i] = BI.RIVER; L[i] = 0; }
      if (strasse.has(xx)) { ROAD[i] = 2; roadDir[i] = 1; BRLV[i] = a; } else ROAD[i] = 0;
    }
    // Quelle: 2 Wasserfall-Spalten am Westende (unter ihnen liegt das Schluchtwasser)
    for (let xx = x - hw; xx <= x - hw + 1; xx++) for (let yy = y0; yy < y0 + 2 * a; yy++) WF[yy * MW + xx] = WATERFALL_OF[wk] || 9;
    fertig.push({ x, yc, y0, y1, hw, a, wk });
    log.push(`(${x - R},${y0 - R}) Stufe ${a}, ${2 * hw + 1} breit, ${rows} Reihen`);
  }
  return { anzahl: fertig.length, klammen: fertig, log };
}

// ---------- A5 Bruecken mit Stuetzen und Schneebruecken (worldgen nach dem Strassenmalen) ----------
// Je Bruecke (zusammenhaengende ROAD-2-Felder gleicher Richtung): Liegt ein Ende in Schnee oder Nadelwald, Schnee-Deck
// (A5 10/11/12 statt 2/3/4, 7/14/15 statt 5/6/13). Waagrechte Bruecken (Strasse O-W) bekommen in der Reihe unter dem Deck auf
// Wasserfeldern Stuetzen auf Ebene 2: Holz 25/26/24/27 (links/Mitte B/Mitte A/rechts), Stein 29/30/28/31 im Gebirge, Schnee,
// Nadelwald, in der Wueste, im Schattenland und ab Stufe 2. Die Stuetzen sind X und liegen auf ohnehin gesperrtem Wasser.
export function brueckenStuetzen({ w, ROAD, roadDir, BIO, L, MW, MH, isWater }) {
  const gesehen = new Uint8Array(MW * MH);
  const SCHNEE = { 2: 10, 3: 11, 4: 12, 5: 7, 6: 14, 13: 15 };
  const STEIN_BIOM = new Set([BI.MOUNTAIN, BI.SNOW, BI.TAIGA, BI.DESERT, BI.CURSED]);
  let bruecken = 0, stuetzen = 0, schnee = 0;
  for (let s = 0; s < MW * MH; s++) {
    if (ROAD[s] !== 2 || gesehen[s]) continue;
    const dir = roadDir[s], teil = [s]; gesehen[s] = 1;
    for (let h = 0; h < teil.length; h++) {
      const i = teil[h];
      for (const d of [1, -1, MW, -MW]) { const j = i + d; if (j >= 0 && j < MW * MH && !gesehen[j] && ROAD[j] === 2 && roadDir[j] === dir) { gesehen[j] = 1; teil.push(j); } }
    }
    bruecken++;
    // Enden: Landfelder neben der Bruecke in Fahrtrichtung
    const enden = [];
    const schritt = dir === 1 ? [MW, -MW] : [1, -1];
    for (const i of teil) for (const d of schritt) { const j = i + d; if (ROAD[j] !== 2 && !isWater(BIO[j])) enden.push(j); }
    const kalt = enden.some(j => BIO[j] === BI.SNOW || BIO[j] === BI.TAIGA);
    const stein = enden.some(j => STEIN_BIOM.has(BIO[j]) || L[j] >= 2);
    if (kalt) for (const i of teil) { const t = w.L[2][i]; if (istA5Bruecke(t) && SCHNEE[t - 1536]) { w.L[2][i] = A5(SCHNEE[t - 1536]); schnee++; } }
    if (dir !== 2) continue;
    // Stuetzenreihe: unter jeder untersten Deckzelle, nur Wasser ohne Strasse
    const reihe = teil.filter(i => ROAD[i + MW] !== 2).map(i => i + MW).filter(j => isWater(BIO[j]) && !ROAD[j]).sort((p, q) => p - q);
    let k = 0;
    while (k < reihe.length) {
      let e = k; while (e + 1 < reihe.length && reihe[e + 1] === reihe[e] + 1) e++;
      const n = e - k + 1;
      for (let m = 0; m < n; m++) {
        const [li, mA, mB, re] = stein ? [29, 28, 30, 31] : [25, 24, 26, 27];
        const id = n === 1 ? mA : m === 0 ? li : m === n - 1 ? re : (m % 3 === 0 ? mA : mB);
        w.L[2][reihe[k + m]] = B(id); stuetzen++;
      }
      k = e + 1;
    }
  }
  return { bruecken, stuetzen, schnee };
}

// ---------- A7 Klippenbewuchs und Risse (worldgen nach dem Blaetterdach) ----------
// Auf Wandspalten (120-124, 127; keine Treppe, kein Wasserfall, kein Ort, Ebene 2 leer) je eine 2-Reihen-Wandstufe:
// Ranken 192/193/194 oben mit 200/201/202 unten, Farn 195 (obere Reihe), Moos 203 (untere Reihe) im Gruenen;
// feine Risse 196 oben mit 204 unten im Fels (Gebirge, Wueste, Steppe, Schnee, Schattenland). Gruppen von 1-3 Spalten,
// eigenes Rauschen, Ziel 6-8 % der Wandspalten. Alles X auf X: die Begehbarkeit aendert sich nicht.
export function klippenDeko({ w, WALLK, WF, ROAD, TOWN, BIO, MW, MH, ziel = 0.07 }) {
  const nV = fbm(7301, 3), nH = valueNoise(7302);
  const GRUEN = new Set([BI.MEADOW, BI.FOREST, BI.SWAMP, BI.TAIGA, BI.HILLS]);
  const FELS = new Set([BI.MOUNTAIN, BI.DESERT, BI.STEPPE, BI.SNOW, BI.CURSED]);
  const WAND = new Set([120, 121, 122, 123, 124, 127]);
  // Wandlaeufe je Spalte (Oberkante -> Laenge), nur geeignete
  const laeufe = [];
  for (let x = 1; x < MW - 1; x++) {
    let y = 1;
    while (y < MH) {
      const i = y * MW + x;
      if (!WALLK[i] || WALLK[i - MW]) { y++; continue; }
      let y1 = y, ok = true;
      while (y1 < MH && WALLK[y1 * MW + x]) { const j = y1 * MW + x; if (!WAND.has(WALLK[j]) || WF[j] || ROAD[j] || TOWN[j] || w.L[2][j] || w.L[3][j]) ok = false; y1++; }
      const len = y1 - y;
      if (ok && len >= 2 && len % 2 === 0) laeufe.push({ x, y, len, b: BIO[(y - 1) * MW + x] });
      y = y1;
    }
  }
  // Schwelle so waehlen, dass etwa ziel aller Laeufe (Wandspalten) etwas bekommen: Gruppenkerne aus dem Rauschen
  const wert = l => nV(l.x / 5, l.y / 5) * 0.8 + nH(l.x * 1.7, l.y * 1.3) * 0.2;
  const sortiert = laeufe.map(wert).sort((p, q) => q - p);
  const schwelle = sortiert[Math.min(sortiert.length - 1, Math.floor(sortiert.length * ziel * 0.9))] ?? 1;
  const istLauf = new Map(laeufe.map(l => [l.y * MW + l.x, l]));
  const belegt = new Set();
  let n = 0, spalten = 0;
  const setze = (l, stufe, art, g) => {
    const y = l.y + 2 * stufe, i = y * MW + l.x, j = i + MW;
    if (GRUEN.has(l.b)) {
      if (art < 0.7) { const v = g % 3; w.L[2][i] = B(192 + v); w.L[2][j] = B(200 + v); n += 2; }
      else if (art < 0.85) { w.L[2][i] = B(195); n++; }
      else { w.L[2][j] = B(203); n++; }
    } else if (FELS.has(l.b)) { w.L[2][i] = B(196); w.L[2][j] = B(204); n += 2; }
    else return false;
    spalten++; return true;
  };
  for (const l of laeufe) {
    const k = l.y * MW + l.x;
    if (belegt.has(k) || wert(l) < schwelle) continue;
    // Gruppe: 1-3 nebeneinanderliegende Laeufe mit gleicher Oberkante, gleiche Wandstufe
    const breite = 1 + Math.floor(nH(l.x * 3.1, l.y * 2.3) * 3);
    const stufe = Math.floor(nH(l.x * 0.7 + 11, l.y * 0.9) * (l.len / 2)) % (l.len / 2);
    const art = nH(l.x * 0.37 + 5, l.y * 0.41);
    for (let m = 0; m < breite; m++) {
      const lm = istLauf.get(l.y * MW + l.x + m);
      if (!lm || lm.len !== l.len || belegt.has(l.y * MW + l.x + m)) break;
      belegt.add(l.y * MW + l.x + m);
      setze(lm, stufe, art, l.x + m);
    }
    // Abstand zur naechsten Gruppe
    for (let m = breite; m < breite + 2; m++) belegt.add(l.y * MW + l.x + m);
  }
  return { felder: n, spalten, wandspalten: laeufe.length, anteil: laeufe.length ? spalten / laeufe.length : 0 };
}

// ---------- Hoehen ----------
// Stufe der Oberkante jeder Wandzelle (WTOP): erstes Nicht-Wand-Feld darueber
export function wandOben(ctx) {
  const { L, WALLK, w } = ctx, MW = w.w, MH = w.h, WTOP = new Uint8Array(MW * MH);
  for (let x = 0; x < MW; x++) { let top = 0; for (let y = 0; y < MH; y++) { const i = y * MW + x; if (WALLK[i]) WTOP[i] = top; else top = L[i]; } }
  return WTOP;
}
// Laufhoehe LW: L, auf Brueckenfeldern die Deckhoehe (BRLV; Flussbruecken: Stufe der Ufer)
export function laufhoehe(ctx) {
  const { L, ROAD, roadDir, BIO, w } = ctx, MW = w.w, N = MW * w.h;
  const BRLV = ctx.BRLV || (ctx.BRLV = new Uint8Array(N));
  const LW = L.slice();
  for (let i = 0; i < N; i++) {
    if (ROAD[i] !== 2) continue;
    if (!BRLV[i]) {             // Flussbruecke: Ufer in Fahrtrichtung suchen
      const st = roadDir[i] === 1 ? MW : 1; let lv = 0;
      for (const s of [st, -st]) { let j = i; for (let k = 0; k < 40 && ROAD[j] === 2; k++) j += s; if (ROAD[j] !== 2 && BIO[j] !== BI.RIVER && BIO[j] !== BI.LAKE) lv = Math.max(lv, L[j]); }
      BRLV[i] = lv;
    }
    LW[i] = BRLV[i];
  }
  return (ctx.LW = LW);
}

// ---------- A2 Kantenschutz ----------
// Jede A4-Oberseite (Ebene 0), deren Form in W/O/N sperrt: Ist das Nachbarfeld anders hoch (LW) und von dieser Seite betretbar,
// wird auf der Zelle die oberste begehbare Nicht-Stern-Kachel der Ebenen 1-3 entfernt, bis die Richtung sperrt. Sueden nie.
export function kantenFix(ctx, F, { nurZaehlen = false } = {}) {
  const { w, LW } = ctx, MW = w.w, MH = w.h;
  const get = (i, z) => w.L[z][i];
  const lecks = kantenLecks(get, F, MW, MH, { hoehe: LW });
  if (nurZaehlen) return { n: lecks.length, lecks, grund: {} };
  let n = 0; const grund = {};
  for (const l of lecks) {
    const i = l.y * MW + l.x;
    while (laesst(get, F, i, l.d)) {
      let z = 3; while (z >= 1 && (!w.L[z][i] || (F[w.L[z][i]] & 0x10))) z--;
      if (z < 1) break;
      const t = w.L[z][i], k = t >= 2048 ? 'A2 ' + artVon(t) : t >= 1536 ? 'A5 ' + (t - 1536) : t >= 256 ? 'C ' + (t - 256) : 'B ' + t;
      grund[k] = (grund[k] || 0) + 1; w.L[z][i] = 0; n++;
      if (ctx.OCC && z >= 2) ctx.OCC[i] = 0;
    }
  }
  return { n, lecks, grund };
}

// ---------- A2 Zugangstreppen ----------
// Begehbare, aber vom Start unerreichbare Flaechen ab min Feldern bekommen eine Einzeltreppe (passend zur Wand) in einer
// eingebetteten Wandspalte (2/4/6 Reihen, links und rechts Wand, kein Wasser, kein Wasserfall, kein Ort). Unter mehreren Plaetzen
// der mit dem kuerzesten Abstand zur naechsten Strasse, bei Gleichstand der westlichste. Hoechstens max Treppen; Flaechen ab
// 5000 Feldern duerfen 2 bekommen.
export function zugangsTreppen(ctx, F, { min = 150, max = 60 } = {}) {
  const { w, WALLK, ROAD, TOWN, BIO } = ctx, MW = w.w, MH = w.h, N = MW * MH;
  const WF = ctx.WF || new Uint8Array(N);
  const get = (x, y, z) => w.L[z][y * MW + x];
  const pass = makePass(get, F, MW, MH);
  const st = ctx.start || ctx.towns[0];
  const reach = bfsReach(pass, MW, MH, st.mx, st.my);
  const begehbar = i => { const x = i % MW, y = (i / MW) | 0; return [2, 4, 6, 8].some(d => pass(x, y, d)); };
  // Komponenten der begehbaren, unerreichbaren Felder
  const komp = new Int32Array(N).fill(-1), groesse = [];
  for (let s = 0; s < N; s++) {
    if (reach[s] || komp[s] >= 0 || !begehbar(s)) continue;
    const id = groesse.length, q = [s]; komp[s] = id;
    for (let h = 0; h < q.length; h++) {
      const i = q[h], x = i % MW, y = (i / MW) | 0;
      for (const d of [2, 4, 6, 8]) { if (!pass(x, y, d)) continue; const j = (y + DY[d]) * MW + x + DX[d]; if (komp[j] < 0 && !reach[j]) { komp[j] = id; q.push(j); } }
    }
    groesse.push(q.length);
  }
  // Abstand zur naechsten Strasse (ohne Ruecksicht auf Begehbarkeit, bis 400)
  const dist = new Uint16Array(N).fill(65535);
  { const q = []; for (let i = 0; i < N; i++) if (ROAD[i] === 1 || ROAD[i] === 2) { dist[i] = 0; q.push(i); }
    for (let h = 0; h < q.length; h++) { const i = q[h], x = i % MW, y = (i / MW) | 0; if (dist[i] >= 400) continue;
      for (const d of [2, 4, 6, 8]) { const nx = x + DX[d], ny = y + DY[d]; if (nx < 0 || ny < 0 || nx >= MW || ny >= MH) continue; const j = ny * MW + nx; if (dist[j] > dist[i] + 1) { dist[j] = dist[i] + 1; q.push(j); } } } }
  // Treppenplaetze: Wandlaeufe 2/4/6 Reihen, eingebettet
  const plaetze = [], get1 = (k, z) => w.L[z][k];
  const absatzFuer = unten => (!laesst(get1, F, unten, 8) && istA4Oben(w.L[0][unten]) && !w.L[1][unten] && !w.L[2][unten] && !w.L[3][unten] &&
    [unten - 1, unten + 1].every(j => istA4Oben(w.L[0][j]) && artVon(w.L[0][j]) === artVon(w.L[0][unten]) && ctx.L[j] === ctx.L[unten] && !WALLK[j]))
    ? (ABSATZ[artVon(w.L[0][unten])] || 17) : 0;
  for (let x = 2; x < MW - 2; x++) {
    let y = 1;
    while (y < MH - 1) {
      const i0 = y * MW + x;
      if (!WALLK[i0] || WALLK[i0 - MW]) { y++; continue; }
      let y1 = y, ok = true;
      while (y1 < MH && WALLK[y1 * MW + x]) {
        const j = y1 * MW + x;
        if (WF[j] || ROAD[j] || TOWN[j] || wasserBio(BIO[j]) || !WALLK[j - 1] || !WALLK[j + 1] || ROAD[j - 1] === 3 || ROAD[j + 1] === 3 || !nurDeko(w.L[2][j]) || !nurDeko(w.L[3][j])) ok = false;
        y1++;
      }
      const h = y1 - y;
      if (ok && (h === 2 || h === 4 || h === 6) && y1 < MH) {
        const oben = (y - 1) * MW + x, unten = y1 * MW + x;
        // Fuss auf einer tieferen Hochflaeche: deren Nordkante sperrt; dann ein Wegstueck (A2 auf Ebene 1) als Absatz,
        // nur wenn links und rechts gleich hohe Oberseite liegt (sonst wuerde der Absatz eine Seitenkante oeffnen)
        const absatz = absatzFuer(unten);
        if (!TOWN[oben] && !TOWN[unten] && laesst(get1, F, oben, 2) && (absatz || laesst(get1, F, unten, 8)) && begehbar(oben) && begehbar(unten))
          plaetze.push({ x, y, h, oben, unten, absatz });
      }
      y = y1;
    }
  }
  const treppen = [], proKomp = {};
  let angeschlossen = 0;
  const markiere = s => { const q = [s]; reach[s] = 1; let n = 0;
    for (let h = 0; h < q.length; h++) { const i = q[h], x = i % MW, y = (i / MW) | 0; n++;
      for (const d of [2, 4, 6, 8]) { if (!pass(x, y, d)) continue; const j = (y + DY[d]) * MW + x + DX[d]; if (!reach[j]) { reach[j] = 1; q.push(j); } } }
    return n; };
  while (treppen.length < max) {
    // je Komponente der beste Platz unter den aktuellen Bedingungen
    let best = null;
    for (const p of plaetze) {
      if (p.benutzt) continue;
      const ko = komp[p.oben], ku = komp[p.unten];
      let seite = -1, kid = -1;
      if (reach[p.oben] && !reach[p.unten] && ku >= 0) { seite = p.oben; kid = ku; }
      else if (reach[p.unten] && !reach[p.oben] && ko >= 0) { seite = p.unten; kid = ko; }
      else if (reach[p.oben] && reach[p.unten] && ko >= 0 && groesse[ko] >= 5000 && proKomp[ko] === 1) { seite = p.unten; kid = ko; }   // zweite Treppe
      if (kid < 0 || groesse[kid] < min || (proKomp[kid] || 0) >= (groesse[kid] >= 5000 ? 2 : 1)) continue;
      if (proKomp[kid] === 1 && treppen.some(t => t.komp === kid && Math.hypot(t.x - p.x, t.y - p.y) < 60)) continue;
      const wert = [-(proKomp[kid] ? 0 : groesse[kid]), dist[seite], p.x, p.y];
      if (!best || wert[0] < best.wert[0] || (wert[0] === best.wert[0] && (wert[1] < best.wert[1] || (wert[1] === best.wert[1] && (wert[2] < best.wert[2] || (wert[2] === best.wert[2] && wert[3] < best.wert[3])))))) best = { p, kid, wert };
    }
    if (!best) break;
    const { p, kid } = best;
    for (let k = 0; k < p.h; k++) {
      const j = (p.y + k) * MW + p.x;
      const s = STAIRS_BY_WALL[WALLK[j]] || STAIRS_BY_WALL[120];
      w.L[0][j] = A5(s[2] + 1); w.L[1][j] = 0; w.L[2][j] = 0; w.L[3][j] = 0; ROAD[j] = 3;
      if (ctx.OCC) ctx.OCC[j] = 0;
    }
    if (p.absatz) w.L[1][p.unten] = A(p.absatz);
    p.benutzt = true;
    const vorher = proKomp[kid] || 0; proKomp[kid] = vorher + 1;
    if (!vorher) angeschlossen += markiere(reach[p.oben] ? p.unten : p.oben) ? groesse[kid] : 0;
    treppen.push({ x: p.x, y: p.y, h: p.h, komp: kid, groesse: groesse[kid] });
  }
  const rest = [];
  for (let k = 0; k < groesse.length; k++) if (groesse[k] >= min && !proKomp[k]) {
    let s = komp.indexOf(k); rest.push({ groesse: groesse[k], x: s % MW, y: (s / MW) | 0 });
  }
  if (process.env.TIEFE_DIAG) {   // Fehlersuche: warum bekommt eine Flaeche keine Treppe?
    const offen = new Set(rest.map(r => komp[r.y * MW + r.x]));
    const info = {};
    for (const k of offen) info[k] = { plaetze: 0, andere: {}, waende: 0, gruende: {} };
    // alle Wandlaeufe, die an eine offene Flaeche grenzen (oben oder unten), mit Grund fuer die Ablehnung
    for (let x = 2; x < MW - 2; x++) for (let y = 1; y < MH - 1; y++) {
      const i0 = y * MW + x; if (!WALLK[i0] || WALLK[i0 - MW]) continue;
      let y1 = y; while (y1 < MH && WALLK[y1 * MW + x]) y1++;
      const oben = (y - 1) * MW + x, unten = y1 * MW + x;
      for (const [a, b] of [[oben, unten], [unten, oben]]) {
        const k = komp[a]; if (!offen.has(k)) continue;
        const I = info[k]; I.waende++;
        const g = [];
        if (!(reach[b] || (komp[b] >= 0 && komp[b] !== k))) g.push(komp[b] === k ? 'gleich' : 'andereSeiteNichtBegehbar');
        const h = y1 - y; if (h % 2 || h > 6) g.push('hoehe' + h);
        for (let yy = y; yy < y1; yy++) { const j = yy * MW + x;
          if (WF[j]) g.push('wf'); if (ROAD[j]) g.push('road'); if (TOWN[j]) g.push('town'); if (wasserBio(BIO[j])) g.push('wasser');
          if (!WALLK[j - 1] || !WALLK[j + 1]) g.push('rand'); if (!nurDeko(w.L[2][j]) || !nurDeko(w.L[3][j])) g.push('deko'); }
        if (!laesst((kk, z) => w.L[z][kk], F, oben, 2)) g.push('obenSperrt'); if (!laesst((kk, z) => w.L[z][kk], F, unten, 8) && !absatzFuer(unten)) g.push('untenSperrt');
        for (const s of new Set(g)) I.gruende[s] = (I.gruende[s] || 0) + 1;
        if (!g.length) I.plaetze++;
      }
      y = y1;
    }
    for (const r of rest.slice(0, 40)) { const k = komp[r.y * MW + r.x]; const I = info[k];
      console.log(`  DIAG ${r.groesse}@${r.x - 12},${r.y - 12}: Waende ${I.waende}, frei ${I.plaetze}, Gruende ${JSON.stringify(I.gruende)}`); }
  }
  return { treppen, angeschlossen, rest, reach, komponenten: groesse.length };
}

// ---------- A8 Hoehleneingaenge im Hoehenmodell (gen_world vor dem Formen) ----------
// content.mjs stempelt den Felsen (Oberseite 3 Reihen, Wand 2 Reihen, x +-3). Hier wird er eingetragen: Oberseite L = Boden + 1,
// Wand WALLK = Wandart (aus der Kachel), L der Wand bleibt Boden. So hat der Felsen auf Hochflaechen eigene Kanten und Schatten.
export function eingaengeInsHoehenmodell(ctx) {
  const { w, L, WALLK } = ctx, MW = w.w; let n = 0;
  for (const D of ctx.DUNGEONS || []) {
    if (!D.pos) continue;
    const { mx, my } = D.pos, g = L[my * MW + mx];
    const wand = artVon(w.L[0][(my - 1) * MW + mx - 1]);
    if (!(wand >= 88 && ((wand - 80) >> 3) % 2 === 1)) continue;
    for (let y = my - 5; y <= my - 3; y++) for (let x = mx - 3; x <= mx + 3; x++) L[y * MW + x] = g + 1;
    for (let y = my - 2; y <= my - 1; y++) for (let x = mx - 3; x <= mx + 3; x++) { WALLK[y * MW + x] = wand; L[y * MW + x] = g; }
    n++;
  }
  return n;
}

// ---------- A6 Schlagschatten in der Welt (Ebene 4, nur Bits 0-3) ----------
// Hoehe H: Haus (A3 auf Ebene 0) LW + 2, Wand WTOP, sonst LW. Ziel: jedes Feld, dessen Ebene 0 weder Haus noch A4-Wand noch
// Wasserfall noch leer ist. Ist das linke Nachbarfeld hoeher: linke Haelfte (5), wenn auch links oben hoeher, sonst Viertel (4).
// Dazu: Wasser rechts neben senkrechten Bruecken 5, Stuetzenreihe waagrechter Bruecken 3, Wasser unter Stegen (A2 43) 3.
export function schattenWelt(ctx) {
  const { w, LW, WALLK, ROAD, roadDir } = ctx, MW = w.w, MH = w.h, N = MW * MH, L4 = w.L[4], L0 = w.L[0];
  const WTOP = wandOben(ctx);
  const H = new Uint8Array(N);
  for (let i = 0; i < N; i++) H[i] = istA3(L0[i]) ? LW[i] + 2 : WALLK[i] ? WTOP[i] : LW[i];
  const ziel = i => { const t = L0[i]; return t && !istA3(t) && !istA4Wand(t) && !istWasserfall(t); };
  let n = 0;
  for (let y = 1; y < MH; y++) for (let x = 1; x < MW; x++) {
    const i = y * MW + x;
    if (!ziel(i) || H[i - 1] <= H[i]) continue;
    L4[i] |= H[i - 1 - MW] > H[i] ? 5 : 4; n++;
  }
  const wasser = i => { const k = artVon(L0[i]); return k >= 0 && k < 16 && !istWasserfall(L0[i]) && !ROAD[i]; };
  let b = 0;
  for (let i = MW; i < N - MW; i++) {
    if (ROAD[i] === 2 && roadDir[i] === 1 && ROAD[i + 1] !== 2 && wasser(i + 1)) { L4[i + 1] |= 5; b++; }
    const t2 = w.L[2][i]; if (t2 >= 24 && t2 <= 31 && !ROAD[i]) { L4[i] |= 3; b++; }
    if (artVon(w.L[1][i]) === 43 && wasser(i) && artVon(w.L[1][i + MW]) !== 43 && wasser(i + MW)) { L4[i + MW] |= 3; b++; }
  }
  return { felder: n, bruecken: b };
}

// ---------- Hilfen ----------
export function regionHash(w) { let h = 0x811c9dc5; const L5 = w.L[5]; for (let i = 0; i < L5.length; i++) { h ^= L5[i]; h = Math.imul(h, 0x01000193) >>> 0; } return h; }

// Graeber ohne erreichbares Feld im Abstand <= 2 entfernen (Spezifikation A2, content.afterShape)
export function graeberPruefen(ctx, reach) {
  const { w } = ctx, MW = w.w, weg = [];
  w.events = w.events.filter(e => {
    if (e.name !== 'Gräber') return true;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (Math.abs(dx) + Math.abs(dy) <= 2 && reach[(e.y + dy) * MW + e.x + dx]) return true;
    weg.push(`${e.x - 12},${e.y - 12}`); return false;
  });
  return weg;
}

// ---------- Ablauf in gen_world.mjs ----------
let F2 = null, regionen = 0;
const ergebnis = { fehler: [] };
export function vorFormen(ctx) {
  ergebnis.eingaenge = eingaengeInsHoehenmodell(ctx);
}
export function vorAfterShape(ctx) {
  const t0 = Date.now();
  F2 = loadFlags(2);
  regionen = regionHash(ctx.w);
  laufhoehe(ctx);
  const f1 = kantenFix(ctx, F2);
  const zt = zugangsTreppen(ctx, F2, { min: 150, max: 60 });
  ctx.w.shapeAll(ctx.groupKey);
  laufhoehe(ctx);
  const f2 = kantenFix(ctx, F2);
  const pass = makePass((x, y, z) => ctx.w.L[z][y * ctx.w.w + x], F2, ctx.w.w, ctx.w.h);
  const st = ctx.start || ctx.towns[0];
  const reach = bfsReach(pass, ctx.w.w, ctx.w.h, st.mx, st.my);
  const graeber = graeberPruefen(ctx, reach);
  let erreichbar = 0; for (let i = 0; i < reach.length; i++) erreichbar += reach[i];
  Object.assign(ergebnis, { f1, f2, zt, graeber, erreichbar, msVor: Date.now() - t0 });
  const gr = Object.entries(f1.grund).sort((p, q) => q[1] - p[1]).map(([k, v]) => `${k} ${v}x`).join(', ');
  console.log(`  Tiefe: Kantenlecks ${f1.lecks.length} geschlossen (${f1.n} Kacheln entfernt: ${gr || '-'}), zweiter Durchgang ${f2.lecks.length}`);
  console.log(`  Tiefe: Zugangstreppen ${zt.treppen.length}, angeschlossen ${zt.angeschlossen} Felder, weiter unerreichbar (>=150): ${zt.rest.length}` +
    (zt.rest.length ? ` (${zt.rest.slice(0, 12).map(r => `${r.groesse}@${r.x - 12},${r.y - 12}`).join(', ')}${zt.rest.length > 12 ? ', ...' : ''})` : ''));
  console.log(`  Tiefe: Treppen bei ${zt.treppen.map(t => `${t.x - 12},${t.y - 12}(${t.h})`).join(' ')}`);
  if (graeber.length) console.log(`  Tiefe: ${graeber.length} unerreichbare Gräber entfernt: ${graeber.join(' ')}`);
  if (regionHash(ctx.w) !== regionen) ergebnis.fehler.push('Ebene 5 (Regionen) verändert');
}
export function nachAfterShape(ctx, maps) {
  const t0 = Date.now();
  if (process.env.TIEFE_ZEIG) for (const p of process.env.TIEFE_ZEIG.split(';')) {   // Fehlersuche: Hoehe/Biom/Wand um Weltpunkte
    const [px, py] = p.split(',').map(Number), MW = ctx.w.w; console.log('  ZEIG ' + p + '  (Stufe Biom Wand Strasse Ort)');
    for (let y = py - 4; y <= py + 4; y++) { let z = '  ' + String(y).padStart(4);
      for (let x = px - 4; x <= px + 4; x++) { const i = (y + 12) * MW + x + 12; z += (x === px && y === py ? ' *' : '  ') + ctx.L[i] + '/' + String(ctx.BIO[i]).padStart(2) + '/' + String(ctx.WALLK[i] || 0).padStart(3) + '/' + ctx.ROAD[i] + (ctx.TOWN[i] ? 'T' : ' '); }
      console.log(z); }
  }
  laufhoehe(ctx);
  const rest = kantenFix(ctx, F2 || loadFlags(2), { nurZaehlen: true });
  if (rest.n) ergebnis.fehler.push(`Kantenlecks nach afterShape: ${rest.n} (z. B. ${rest.lecks.slice(0, 5).map(l => `${l.x - 12},${l.y - 12} ${l.d}`).join('; ')})`);
  const sch = schattenWelt(ctx);
  if (regionHash(ctx.w) !== regionen) ergebnis.fehler.push('Ebene 5 (Regionen) verändert');
  const wt = schreibeTiefe(ctx, maps);
  const tl = ctx.tiefeLog || {};
  console.log(`  Tiefe: Täler aufgefüllt ${tl.taeler ?? '?'} Felder, Wasserfälle ${tl.wasserfaelle?.laeufe ?? '?'} Läufe (${tl.wasserfaelle?.zellen ?? '?'} Felder), ` +
    `Brücken ${tl.stuetzen?.bruecken ?? '?'} (Stützen ${tl.stuetzen?.stuetzen ?? '?'}, Schnee-Deck ${tl.stuetzen?.schnee ?? '?'}), Klammbrücken ${tl.klamm?.anzahl ?? '?'} ${(tl.klamm?.log || []).join('; ')}`);
  console.log(`  Tiefe: Klippenbewuchs ${tl.bewuchs?.spalten ?? '?'} von ${tl.bewuchs?.wandspalten ?? '?'} Wandspalten (${((tl.bewuchs?.anteil || 0) * 100).toFixed(1)} %), ` +
    `Höhleneingänge ${ergebnis.eingaenge ?? 0}, Schattenfelder ${sch.felder} (+${sch.bruecken} an Brücken und Stegen), erreichbar ${ergebnis.erreichbar} Felder`);
  console.log(`  Tiefe: data/WeltTiefe.json (${wt.innen} Innenräume, ${wt.dungeons} Dungeons, ${wt.bilder} Bilder), ${((ergebnis.msVor + Date.now() - t0) / 1000).toFixed(1)} s`);
  for (const f of ergebnis.fehler) console.log('FEHLER Tiefe: ' + f);
  if (ergebnis.fehler.length) process.exitCode = 1;
}

// ---------- A10 data/WeltTiefe.json ----------
// Deckkraft 0-255; mischung normal|add; faktor 1 = am Boden, > 1 = naeher an der Kamera; drift Pixel je Bild.
export const TIEFE = {
  bilder: {
    ShadowClouds: '70912d13e31f7affde29587a4231a6ba1c4f72bd0c21994d476e40f6de93a3c3',
    Smog: '44b94f7bdcd30d29efb2fa5d45f2b026a0aa53cdb4ce85f1e2e00225891b028d',
    SunLight_T: 'b31b86e93fc88402680e4e996e3f44451194c7af6fbac7244cf5e4b84f2720fb',
    SunLightThin_LT: '3bcfbe377cd4caef8ff7236fee0925d072cd77bbd0cdf69c3bd9658c3439bf2a',
    IrisOut: '92553ea46b73e414af03c382085c50f428064d3774789cf2c256153224be62dd'
  },
  regeln: { blendeSek: 2.0, pruefBilder: 15, halteBilder: 60 },
  welt: {
    immer: [{ name: 'wolken', bild: 'ShadowClouds', mischung: 'normal', deckkraft: 255, faktor: 1.0, drift: [0.25, 0.08] }],
    wolkenJeZone: { ort: 150, wueste: 120, meer: 200 },
    zonen: {
      wald: [{ name: 'waldlicht', bild: 'SunLight_T', mischung: 'add', deckkraft: 60, faktor: 1.0, festY: true }],
      taiga: [{ name: 'waldlicht', bild: 'SunLight_T', mischung: 'add', deckkraft: 40, faktor: 1.0, festY: true },
        { name: 'schleier', bild: 'Smog', mischung: 'normal', deckkraft: 35, faktor: 1.35, drift: [0.3, 0] }],
      sumpf: [{ name: 'nebel', bild: 'Smog', mischung: 'normal', deckkraft: 80, faktor: 1.15, drift: [0.15, 0.05] }],
      schatten: [{ name: 'dunst', bild: 'Smog', mischung: 'normal', deckkraft: 100, toenung: '#8070b0', faktor: 1.1, drift: [0.2, 0.06] }],
      berg: [{ name: 'schleier', bild: 'Smog', mischung: 'normal', deckkraft: 50, faktor: 1.35, drift: [0.3, 0] }],
      schnee: [{ name: 'schleier', bild: 'Smog', mischung: 'normal', deckkraft: 50, faktor: 1.35, drift: [0.3, 0] }]
    }
  },
  // Lichtbahnen an Fenstern (Fenster = obere Fensterkachel aus Inside B auf Ebene 2 in Reihe 1, siehe FENSTER_OBEN); fenster: welche Fenster (nach x sortiert);
  // mitteOben: Mitte der Lichtbahn am oberen Bildrand in Bildpixeln (sie beginnt dort in der Fenstermitte).
  // Nur Gasthaeuser: Kapellen gibt es in keinem Ort (der Eintrag und sein Bild SunLightWide_LT sind seit Nachbesserung 1 entfernt).
  innen: {
    inn: { bild: 'SunLightThin_LT', mischung: 'add', deckkraft: 70, fenster: [0, 1], skala: 0.75, mitteOben: 90 }
  },
  dungeon: {
    alle: [{ name: 'rand', bild: 'IrisOut', art: 'bildschirm', skala: 1.6, deckkraft: 80 }],
    eis: [{ name: 'nebel', bild: 'Smog', mischung: 'normal', deckkraft: 50, faktor: 1.2, drift: [0.2, 0.05] }],
    see: [{ name: 'nebel', bild: 'Smog', mischung: 'normal', deckkraft: 40, faktor: 1.15, drift: [0.15, 0.05] }],
    schatten: [{ name: 'dunst', bild: 'Smog', mischung: 'normal', deckkraft: 80, toenung: '#8070b0', faktor: 1.1, drift: [0.2, 0.06] }]
  }
};
const sha256 = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
export function schreibeTiefe(ctx, maps) {
  const out = { version: 1, bilder: {}, regeln: TIEFE.regeln, welt: TIEFE.welt, innen: {}, dungeon: {} };
  // Bilder: SHA-256 der Projektdateien (byte-gleich mit dem DLC, Werkzeuge/build/bild_dateien.cjs --kopieren/--pruefen)
  for (const [n, soll] of Object.entries(TIEFE.bilder)) {
    const f = path.join(PROJ, 'img/parallaxes', n + '.png');
    // Fehlt das Bild (frischer Klon: die DLC-Bilder liegen nicht im Repository), bleibt sein bekannter Wert in der Liste. Bis zum
    // 24.12.2026 fehlte dann auch der Eintrag, und die Builds liessen das Bild ohne Meldung weg.
    if (!fs.existsSync(f)) { ergebnis.fehler.push(`Bild img/parallaxes/${n}.png fehlt (node ../build/bild_dateien.cjs --kopieren)`); out.bilder[n] = soll; continue; }
    const ist = sha256(f);
    if (soll.length === 64 && ist !== soll) ergebnis.fehler.push(`Bild ${n}.png weicht vom DLC-Original ab (SHA-256 ${ist.slice(0, 12)})`);
    out.bilder[n] = ist;
  }
  // Innenraeume: Gasthaeuser mit Lichtbahnen an den Fenstern
  for (const h of ctx.klangHaeuser || []) {
    const def = TIEFE.innen[h.typ], m = maps[h.mapId] && maps[h.mapId].map;
    if (!def || !m) continue;
    const W = m.width, Hh = m.height, fenster = [];
    for (let x = 0; x < W; x++) if (FENSTER_OBEN.has(m.data[(2 * Hh + 1) * W + x])) fenster.push(x);
    const wahl = def.fenster.map(k => fenster[k]).filter(x => x !== undefined);
    if (!wahl.length) continue;
    out.innen[h.mapId] = wahl.map((x, k) => ({ name: 'licht' + (k + 1), bild: def.bild, art: 'anker', x, y: 1, mischung: def.mischung, deckkraft: def.deckkraft, skala: def.skala, mitteOben: def.mitteOben }));
  }
  // Dungeons: weicher Rand, je Thema Nebel oder Dunst
  for (const D of ctx.DUNGEONS || []) {
    if (!D.mapId) continue;
    out.dungeon[D.mapId] = [...TIEFE.dungeon.alle, ...(TIEFE.dungeon[D.theme] || [])];
  }
  fs.writeFileSync(path.join(PROJ, 'data/WeltTiefe.json'), JSON.stringify(out, null, 1));
  return { innen: Object.keys(out.innen).length, dungeons: Object.keys(out.dungeon).length, bilder: Object.keys(out.bilder).length };
}

// ---------- Erreichbarkeit der Welt fuer die Feldrettung (Nachbesserung 1, 23.12.2026) ----------
// Aus den fertigen Weltkarten (Kerne 200 x 200, wie reach_game.cjs --welt): je Weltfeld 1 = zu Fuss vom Weltstart erreichbar,
// 2 = nur per Schiff (begehbares Land am Meer, A1-Art 8, und was von dort zu Fuss erreichbar ist), 0 = sonst.
// Begehbarkeit wie im Spiel: Kacheln der Ebenen 3..0 und Kachel-Ereignisse mit Prioritaet "unter Figuren" (Startseite).
// Wie Waende sperren nur dauerhaft feste Ereignisse: Startseite und jede andere Seite mit Prioritaet "wie Figuren", nicht
// durchlaessig, nicht wandernd und ohne "Ereignis loeschen" (Gegner, Mitstreiter und Tore oeffnen den Weg spaeter; mit ihnen
// als Wand galten 693 Felder hinter Gegnern in Engstellen faelschlich als unerreichbar). WeltTiefe.js und WeltKlang.js nutzen
// zur Laufzeit dasselbe Modell. Gespeichert als Ziffernfolge '0'/'1'/'2' (Zeile fuer Zeile), LZString-Base64 (etwa 50 KB).
export function weltErreichbarkeit(weltKarten, weltStart, { K, R, COLS, ROWS }) {
  const WW = COLS * K, WH = ROWS * K;
  const flags = loadFlags(weltKarten[0].map.tilesetId);
  const lagen = [0, 1, 2, 3].map(() => new Uint16Array(WW * WH)), tileEv = new Map(), wand = new Set();
  const startSeite = ev => { for (let i = ev.pages.length - 1; i >= 0; i--) { const c = ev.pages[i].conditions;
    if (c.switch1Valid || c.switch2Valid || c.selfSwitchValid || c.itemValid) continue; if (c.variableValid && !(0 >= c.variableValue)) continue;
    if (c.actorValid && c.actorId !== 1) continue; return ev.pages[i]; } return null; };
  const geht = p => p.moveType === 1 || p.moveType === 2 || (p.moveType === 3 && (p.moveRoute.list || []).some(c => c.code >= 1 && c.code <= 13));
  const sperrt = p => p.priorityType === 1 && !p.through && !geht(p);
  for (const { id, map } of weltKarten) {
    const S = map.width, cx = (id - 1) % COLS, cy = Math.floor((id - 1) / COLS);
    for (let z = 0; z < 4; z++) for (let y = 0; y < K; y++) for (let x = 0; x < K; x++) lagen[z][(cy * K + y) * WW + cx * K + x] = map.data[(z * map.height + y + R) * S + x + R];
    for (const ev of map.events) {
      if (!ev || ev.x < R || ev.y < R || ev.x >= R + K || ev.y >= R + K) continue;
      const p = startSeite(ev); if (!p) continue;
      const i = (cy * K + ev.y - R) * WW + cx * K + ev.x - R;
      if (p.image.tileId > 0 && p.priorityType === 0) tileEv.set(i, p.image.tileId);
      if (sperrt(p) && ev.pages.every(sperrt) && !ev.pages.some(pg => pg.list.some(c => c.code === 214))) wand.add(i);
    }
  }
  // Kachel-Ereignis wie in MV vor allen Ebenen pruefen (Game_Map.allTiles)
  const pruef = (x, y, bit) => {
    const i = y * WW + x, liste = [];
    if (tileEv.has(i)) liste.push(tileEv.get(i));
    for (let z = 3; z >= 0; z--) liste.push(lagen[z][i]);
    for (const t of liste) { if (!t) continue; const f = flags[t] || 0; if (f & 0x10) continue; if ((f & bit) === 0) return true; if ((f & bit) === bit) return false; }
    return false;
  };
  const BITD = { 2: 1, 4: 2, 6: 4, 8: 8 };
  const kachelGeht = (x, y, d) => { const x2 = x + DX[d], y2 = y + DY[d]; return x2 >= 0 && y2 >= 0 && x2 < WW && y2 < WH && pruef(x, y, BITD[d]) && pruef(x2, y2, BITD[REV[d]]); };
  const code = new Uint8Array(WW * WH);
  const bfs = (saat, wert) => { const q = []; for (const i of saat) if (!code[i] && !wand.has(i)) { code[i] = wert; q.push(i); }
    for (let h = 0; h < q.length; h++) { const i = q[h], x = i % WW, y = (i / WW) | 0;
      for (const d of [2, 4, 6, 8]) { if (!kachelGeht(x, y, d)) continue; const j = (y + DY[d]) * WW + x + DX[d]; if (!code[j] && !wand.has(j)) { code[j] = wert; q.push(j); } } }
    return q.length; };
  const [wm, wx, wy] = weltStart, sx = ((wm - 1) % COLS) * K + wx - R, sy = Math.floor((wm - 1) / COLS) * K + wy - R;
  const zuFuss = bfs([sy * WW + sx], 1);
  const meer = i => { const t = lagen[0][i]; return t >= 2048 && Math.floor((t - 2048) / 48) === 8; };
  const saat = [];
  for (let y = 0; y < WH; y++) for (let x = 0; x < WW; x++) {
    const i = y * WW + x; if (code[i] || meer(i) || wand.has(i)) continue;
    if (![2, 4, 6, 8].some(d => kachelGeht(x, y, d))) continue;
    if ([2, 4, 6, 8].some(d => { const x2 = x + DX[d], y2 = y + DY[d]; return x2 >= 0 && y2 >= 0 && x2 < WW && y2 < WH && meer(y2 * WW + x2); })) saat.push(i);
  }
  const perSchiff = bfs(saat, 2);
  let taschen = 0;
  for (let y = 0; y < WH; y++) for (let x = 0; x < WW; x++) if (!code[y * WW + x] && !wand.has(y * WW + x) && [2, 4, 6, 8].some(d => kachelGeht(x, y, d))) taschen++;
  let s = ''; for (let i = 0; i < code.length; i++) s += code[i];
  return { breite: WW, hoehe: WH, start: [sx, sy], zuFuss, perSchiff, taschen, waende: wand.size, ziffern: s };
}
// in data/WeltTiefe.json eintragen (die Datei schreibt schreibeTiefe vorher; die Versions-ID haengt nur an den Karten)
export function schreibeErreichbarkeit(weltKarten, weltStart, masse) {
  const LZ = createRequire(import.meta.url)(path.join(PROJ, 'js/libs/lz-string.js'));
  const e = weltErreichbarkeit(weltKarten, weltStart, masse);
  const f = path.join(PROJ, 'data/WeltTiefe.json'), d = JSON.parse(fs.readFileSync(f, 'utf8'));
  d.erreichbar = { breite: e.breite, hoehe: e.hoehe, start: e.start, zuFuss: e.zuFuss, perSchiff: e.perSchiff, daten: LZ.compressToBase64(e.ziffern) };
  fs.writeFileSync(f, JSON.stringify(d, null, 1));
  console.log(`  Tiefe: Erreichbarkeit für die Feldrettung: ${e.zuFuss} Felder zu Fuß, ${e.perSchiff} nur per Schiff, ${e.taschen} begehbare Felder abseits ` +
    `(${e.waende} dauerhaft feste Ereignisse als Wand), ${d.erreichbar.daten.length} Zeichen`);
  return e;
}

// ---------- A10 Eintrag in js/plugins.js (idempotent, direkt nach WeltKlang) ----------
export function pluginEintragen(pjs) {
  if (pjs.includes('"name":"WeltTiefe"')) return pjs;
  const eintrag = '{"name":"WeltTiefe","status":true,"description":"Tiefe: Wolkenschatten, Nebel, Höhenschleier, Licht","parameters":{}}';
  const m = pjs.match(/\{"name":"WeltKlang"[^\n]*?\}\}/);
  if (!m) throw new Error('plugins.js: Eintrag WeltKlang nicht gefunden');
  return pjs.replace(m[0], m[0] + ',\n' + eintrag);
}

// ---------- Pruefung fuer check.mjs (A10): Daten, Bilder byte-gleich, Plugin-Reihenfolge, kein Ton im Plugin ----------
// Rueckgabe: Liste von Problemen (leer = in Ordnung)
export async function pruefeTiefeDaten() {
  const p = [], f = path.join(PROJ, 'data/WeltTiefe.json');
  if (!fs.existsSync(f)) return ['Tiefe: data/WeltTiefe.json fehlt (node gen_world.mjs)'];
  let d; try { d = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return ['Tiefe: data/WeltTiefe.json ist kein gültiges JSON']; }
  if (d.version !== 1) p.push('Tiefe: WeltTiefe.json version ist nicht 1');
  for (const n of Object.keys(TIEFE.bilder)) if (!/^[0-9a-f]{64}$/.test((d.bilder || {})[n] || '')) p.push(`Tiefe: WeltTiefe.json nennt ${n} ohne SHA-256`);
  const { createRequire } = await import('module');
  const require = createRequire(import.meta.url);
  const bd = require('../build/bild_dateien.cjs').pruefe({ leise: true });
  for (const e of bd.fehler) p.push('Tiefe: ' + e);
  const img = new Set(require('../build/assets.js').collect().img);
  for (const n of Object.keys(d.bilder || {})) if (!img.has(`img/parallaxes/${n}.png`)) p.push(`Tiefe: img/parallaxes/${n}.png fehlt in assets.collect()`);
  const pjs = fs.readFileSync(path.join(PROJ, 'js/plugins.js'), 'utf8');
  const liste = JSON.parse(pjs.slice(pjs.indexOf('['), pjs.lastIndexOf(']') + 1));
  const iT = liste.findIndex(x => x.name === 'WeltTiefe'), iK = liste.findIndex(x => x.name === 'WeltKlang');
  if (iT < 0 || !liste[iT].status) p.push('Tiefe: Plugin WeltTiefe fehlt oder ist aus');
  else if (iK >= 0 && iT < iK) p.push('Tiefe: WeltTiefe steht vor WeltKlang (Feldrettung muss danach laufen)');
  const js = path.join(PROJ, 'js/plugins/WeltTiefe.js');
  if (!fs.existsSync(js)) p.push('Tiefe: js/plugins/WeltTiefe.js fehlt');
  else { const q = fs.readFileSync(js, 'utf8'); for (const w of ['AudioContext', 'createGain', 'AudioManager']) if (q.includes(w)) p.push(`Tiefe: WeltTiefe.js enthält ${w} (das Plugin spielt keinen Ton)`); }
  const infos = JSON.parse(fs.readFileSync(path.join(PROJ, 'data/MapInfos.json'), 'utf8'));
  for (const k of [...Object.keys(d.innen || {}), ...Object.keys(d.dungeon || {})]) if (!infos[+k]) p.push(`Tiefe: WeltTiefe.json nennt Karte ${k}, die es nicht gibt`);
  return p;
}
