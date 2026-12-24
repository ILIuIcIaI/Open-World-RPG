// Statische Pruefung "Tiefe" fuer die Oberwelt (Update v0.2 Punkt 3, Spezifikation 10.2 Teil Welt). Liest Projekt/data.
// Setzt die Welt aus den 25 Teilkarten zusammen (Kern 1000 x 1000, Ebenen 0-5) und prueft:
//   Kantenlecks 0, Wandlecks 0, keine Wandspalten ungerader Laenge, Wasserfaelle (mind. 30, Wasser darunter),
//   Schatten (jede Teilkarte mit Land, nie auf Haus/Wand/Wasserfall, Werte <= 15), Stuetzen unter waagrechten Bruecken,
//   Bilder (SHA-256 in img/parallaxes = data/WeltTiefe.json), dazu Messwerte (erreichbare Felder, Treppen, Klammbruecken, Bewuchs).
// Aufruf: node tiefe_welt_pruefung.mjs [--ist] [--liste <datei.json> [--basis <Projekt-Ordner des alten Stands>]]
//   --ist    nur Messwerte, kein Abbruch (Ausgangsmessung)
//   --liste  Stichproben fuer den Spieltest t_tiefe_welt.cjs schreiben (Kanten, Treppen, Bruecken, Wasserfaelle, geschlossene
//            Taschen, erreichbare Felder als Bitfeld); mit --basis dazu Felder, die im alten Stand zu Fuss erreichbar waren und jetzt
//            gesperrt (kein Ausgang) oder eingeschlossen sind (alte Spielstaende, Feldrettung)
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { PROJ } from './lib.mjs';
import { artVon, istA4Oben, istA4Wand, istA3, istWasserfall, istWasserA1, istA5Treppe, istA5Bruecke, istBrueckenKachel, STUETZEN,
  entscheidend, laesst, istLeiter, kantenLecks, BIT, REV, DX, DY } from './tiefe_kachel.mjs';

const IST = process.argv.includes('--ist');
const li = process.argv.indexOf('--liste'), LISTE = li > 0 ? process.argv[li + 1] : null;
const bi = process.argv.indexOf('--basis'), BASIS = bi > 0 ? process.argv[bi + 1] : null;
const D = f => JSON.parse(fs.readFileSync(path.join(PROJ, 'data', f), 'utf8'));
const K = 200, R = 12, WW = 1000, N = WW * WW;
const F = D('Tilesets.json')[2].flags;
const sys = D('System.json');

// ---------- Welt zusammensetzen ----------
const L = Array.from({ length: 6 }, () => new Uint16Array(N));
for (let id = 1; id <= 25; id++) {
  const m = D(`Map${String(id).padStart(3, '0')}.json`), S = m.width, cx = (id - 1) % 5, cy = Math.floor((id - 1) / 5);
  for (let z = 0; z < 6; z++) for (let y = 0; y < K; y++) for (let x = 0; x < K; x++)
    L[z][(cy * K + y) * WW + cx * K + x] = m.data[(z * S + y + R) * S + x + R];
}
const get = (i, z) => L[z][i];
const fehler = [], mess = [];
const pruef = (name, bed, detail) => { (bed ? mess : fehler).push(`${bed ? 'ok    ' : 'FEHLER'} ${name}${detail ? ': ' + detail : ''}`); };
const xy = i => `${i % WW},${(i / WW) | 0}`;

// ---------- 1. Kantenlecks ----------
const lecks = kantenLecks(get, F, WW, WW);
const lecksJe = {}; for (const l of lecks) { const k = l.t >= 2048 ? 'A' + artVon(l.t) : l.t >= 1536 ? 'A5 ' + (l.t - 1536) : l.t >= 256 ? 'C ' + (l.t - 256) : 'B ' + l.t; lecksJe[k] = (lecksJe[k] || 0) + 1; }
pruef('Kantenlecks', lecks.length === 0, `${lecks.length}` + (lecks.length ? ` (${Object.entries(lecksJe).map(([k, v]) => k + ' ' + v).join(', ')}; z. B. ${lecks.slice(0, 5).map(l => `${l.x},${l.y} ${l.d}`).join('; ')})` : ''));

// ---------- 2. Wandlecks: auf jeder A4-Wand sperrt die entscheidende Kachel alle 4 Richtungen ----------
// Ausnahmen: Leiter, Brueckendeck (Klammbruecke), Grubentor des Hoehleneingangs (C 127, Eingang von Sueden)
const wandLecks = [];
for (let i = 0; i < N; i++) {
  if (!istA4Wand(L[0][i])) continue;
  const t = entscheidend(get, F, i);
  if (!t || (F[t] & 0x20) || istBrueckenKachel(t) || t === 256 + 127) continue;
  if ([2, 4, 6, 8].some(d => laesst(get, F, i, d))) wandLecks.push(i);
}
pruef('Wandlecks', wandLecks.length === 0, `${wandLecks.length}` + (wandLecks.length ? ` (z. B. ${wandLecks.slice(0, 5).map(xy).join('; ')})` : ''));

// ---------- 3. Wandspalten ungerader Laenge ----------
// Als Wand zaehlen A4-Wand, A1-Wasserfall, A5-Treppe (nur in Wandreihen) und Leiter. Ausgenommen: Waldkante 125/126, Weltrand.
const istWandZelle = i => { const t0 = L[0][i]; return (istA4Wand(t0) && artVon(t0) !== 125 && artVon(t0) !== 126) || istWasserfall(t0) || istA5Treppe(t0) || istLeiter(get, F, i); };
const ungerade = [];
for (let x = 0; x < WW; x++) {
  let y = 0;
  while (y < WW) {
    if (!istWandZelle(y * WW + x)) { y++; continue; }
    const y0 = y; while (y < WW && istWandZelle(y * WW + x)) y++;
    const len = y - y0;
    if (len % 2 && y0 > 0 && y < WW) ungerade.push(`${x},${y0} (${len})`);
  }
}
pruef('Wandspalten ungerader Länge', ungerade.length === 0, `${ungerade.length}` + (ungerade.length ? ` (z. B. ${ungerade.slice(0, 6).join('; ')})` : ''));

// ---------- 4. Wasserfaelle ----------
// Lauf = waagrechte Folge von Wasserfall-Feldern, deren Reihe darueber kein Wasserfall ist (Oberkante eines Falls)
let faelle = 0, fallSpalten = 0; const ohneWasser = [], fallListe = [];
for (let y = 1; y < WW - 1; y++) {
  let x = 0;
  while (x < WW) {
    const i = y * WW + x;
    if (!istWasserfall(L[0][i]) || istWasserfall(L[0][i - WW])) { x++; continue; }
    const x0 = x; while (x < WW && istWasserfall(L[0][y * WW + x]) && !istWasserfall(L[0][(y - 1) * WW + x])) x++;
    faelle++; fallListe.push({ x: x0, y, b: x - x0 });
    for (let xx = x0; xx < x; xx++) { fallSpalten++; let yy = y; while (yy < WW && istWasserfall(L[0][yy * WW + xx])) yy++; if (yy >= WW || !istWasserA1(L[0][yy * WW + xx])) ohneWasser.push(`${xx},${yy}`); }
  }
}
pruef('Wasserfälle (mind. 30 Läufe)', IST || faelle >= 30, `${faelle} Läufe, ${fallSpalten} Spalten`);
pruef('Unter jeder Fallspalte Wasser', ohneWasser.length === 0, ohneWasser.length ? `${ohneWasser.length} ohne Wasser (z. B. ${ohneWasser.slice(0, 5).join('; ')})` : '');

// ---------- 5. Schatten ----------
// Relief = Wand, Haus oder Bruecke: nur dort gibt es Hoehenunterschiede (ganz flache Teilkarten haben keine Schatten)
let schatten = 0, schattenFalsch = [], schattenGross = 0; const schattenJe = new Array(25).fill(0), landJe = new Array(25).fill(0), reliefJe = new Array(25).fill(0);
for (let i = 0; i < N; i++) {
  const s = L[4][i], x = i % WW, y = (i / WW) | 0, c = Math.floor(y / K) * 5 + Math.floor(x / K);
  if (!istWasserA1(L[0][i]) && L[0][i]) landJe[c]++;
  if (istA4Wand(L[0][i]) || istA3(L[0][i]) || istA5Bruecke(L[2][i])) reliefJe[c]++;
  if (!s) continue;
  schatten++; schattenJe[c]++;
  if (s > 15) schattenGross++;
  const t0 = L[0][i]; if (istA3(t0) || istA4Wand(t0) || istWasserfall(t0) || !t0) schattenFalsch.push(xy(i));
}
const ohneSchatten = [], flach = [];
for (let c = 0; c < 25; c++) { if (landJe[c] > 200 && reliefJe[c] >= 4 && !schattenJe[c]) ohneSchatten.push(1 + c); if (landJe[c] > 200 && reliefJe[c] < 4) flach.push(1 + c); }
pruef('Schattenfelder', IST || schatten > 0, `${schatten}`);
pruef('Jede Teilkarte mit Relief hat Schatten', IST || ohneSchatten.length === 0,
  (ohneSchatten.length ? 'ohne: Karte ' + ohneSchatten.join(', ') : '') + (flach.length ? `(ganz flach, ohne Wand/Haus/Brücke: Karte ${flach.join(', ')})` : ''));
pruef('Keine Schattenbits auf Haus, Wand oder Wasserfall', schattenFalsch.length === 0, schattenFalsch.length ? `${schattenFalsch.length} (z. B. ${schattenFalsch.slice(0, 5).join('; ')})` : '');
pruef('Schattenwerte <= 15', schattenGross === 0, schattenGross ? `${schattenGross} Werte > 15` : '');

// ---------- 6. Bruecken: Stuetzen unter waagrechten Decks, Schneebruecken, Klammbruecken ----------
let deckUnten = 0; const ohneStuetze = []; let schneeDeck = 0, klammDeck = 0;
const brueckenListe = [];
for (let i = WW; i < N - WW; i++) {
  const t2 = L[2][i];
  if (!istA5Bruecke(t2)) continue;
  const a = t2 - 1536;
  if ([7, 10, 11, 12, 14, 15].includes(a)) schneeDeck++;
  if (istA4Wand(L[0][i])) klammDeck++;
  if (a === 13 || a === 15) {                                // untere Reihe eines waagrechten Decks
    const j = i + WW;
    if (istWasserA1(L[0][j]) && !istA5Bruecke(L[2][j])) { deckUnten++; if (!STUETZEN.has(L[2][j]) && !STUETZEN.has(L[3][j])) ohneStuetze.push(xy(j)); }
  }
  if ((a === 2 || a === 10) && !istA5Bruecke(L[2][i - WW])) brueckenListe.push({ x: i % WW, y: (i / WW) | 0, art: 'senkrecht' });
  if ((a === 5 || a === 7) && !istA5Bruecke(L[2][i - 1])) brueckenListe.push({ x: i % WW, y: (i / WW) | 0, art: 'waagrecht' });
}
pruef('Stützen unter jedem waagrechten Deckfeld über Wasser', ohneStuetze.length === 0, `${deckUnten} Deckfelder` + (ohneStuetze.length ? `, ${ohneStuetze.length} ohne Stütze (z. B. ${ohneStuetze.slice(0, 5).join('; ')})` : ''));
mess.push(`info   Brücken: ${brueckenListe.length} (Schnee-Deckfelder ${schneeDeck}, Deckfelder über Klammwand ${klammDeck})`);

// ---------- 7. Klippenbewuchs und Risse: nur auf Wandzellen ----------
let bewuchs = 0; const bewuchsFalsch = [];
for (let i = 0; i < N; i++) { const t = L[2][i]; if (t >= 192 && t <= 207) { bewuchs++; if (!istA4Wand(L[0][i])) bewuchsFalsch.push(xy(i)); } }
let wandSpalten = 0, bewuchsSpalten = 0;
for (let i = WW; i < N; i++) if (istA4Wand(L[0][i]) && !istA4Wand(L[0][i - WW])) { wandSpalten++; let j = i, b = false; while (j < N && istA4Wand(L[0][j])) { if (L[2][j] >= 192 && L[2][j] <= 207) b = true; j += WW; } if (b) bewuchsSpalten++; }
pruef('Bewuchs und Risse nur auf Wänden', bewuchsFalsch.length === 0, `${bewuchs} Felder, ${bewuchsSpalten} von ${wandSpalten} Wandspalten (${(100 * bewuchsSpalten / Math.max(1, wandSpalten)).toFixed(1)} %)` + (bewuchsFalsch.length ? `; falsch: ${bewuchsFalsch.slice(0, 5).join('; ')}` : ''));

// ---------- 8. Treppen und Erreichbarkeit ----------
let treppen = 0; for (let i = WW; i < N; i++) if (istA5Treppe(L[0][i]) && !istA5Treppe(L[0][i - WW])) treppen++;
// v0.2: Ein neues Spiel beginnt im Traum (Karte 310). Liegt der Start nicht auf der Oberwelt, steht der Weltstart in der Notiz der
// Startkarte als <Weltstart:karte,x,y> (wie teststart.cjs).
const WS = (() => {
  if (sys.startMapId <= 25) return { m: sys.startMapId, x: sys.startX, y: sys.startY };
  const w = (D(`Map${String(sys.startMapId).padStart(3, '0')}.json`).note || '').match(/<Weltstart:(\d+),(\d+),(\d+)>/);
  if (!w) throw new Error(`Startkarte ${sys.startMapId} ohne <Weltstart:karte,x,y>`);
  return { m: +w[1], x: +w[2], y: +w[3] };
})();
const sx = ((WS.m - 1) % 5) * K + WS.x - R, sy = Math.floor((WS.m - 1) / 5) * K + WS.y - R;
const seen = new Uint8Array(N); { const q = [sy * WW + sx]; seen[q[0]] = 1;
  for (let h = 0; h < q.length; h++) { const i = q[h], x = i % WW, y = (i / WW) | 0;
    for (const d of [2, 4, 6, 8]) { const nx = x + DX[d], ny = y + DY[d]; if (nx < 0 || ny < 0 || nx >= WW || ny >= WW) continue; const j = ny * WW + nx;
      if (seen[j] || !laesst(get, F, i, d) || !laesst(get, F, j, REV[d])) continue; seen[j] = 1; q.push(j); } } }
let erreichbar = 0; for (let i = 0; i < N; i++) erreichbar += seen[i];
mess.push(`info   Treppen (Läufe): ${treppen}; zu Fuß erreichbare Felder (ohne Ereignisse): ${erreichbar}`);

// ---------- 8b. Geschlossene Taschen (Feldrettung in WeltTiefe.js, Fall B) ----------
// Begehbare Gebiete, die vom Start aus nicht erreichbar sind, ohne Meer daneben und ohne Weltrand. Die Feldrettung erkennt sie
// bis TASCHE_MAX Felder (WeltTiefe.js); Strassen und Orte darin zaehlen nicht als offen.
const ausg = (g, i) => { const x = i % WW, y = (i / WW) | 0; let n = 0; for (const d of [2, 4, 6, 8]) { const nx = x + DX[d], ny = y + DY[d];
  if (nx < 0 || ny < 0 || nx >= WW || ny >= WW) continue; if (laesst(g, F, i, d) && laesst(g, F, ny * WW + nx, REV[d])) n++; } return n; };
const meer = i => artVon(L[0][i]) === 8;
const taschen = [];
{ const komp = new Uint8Array(N);
  for (let s0 = 0; s0 < N; s0++) {
    if (komp[s0] || seen[s0] || !ausg(get, s0)) continue;
    const q = [s0]; komp[s0] = 1; let offen = false, strasse = 0;
    for (let h = 0; h < q.length; h++) { const i = q[h], x = i % WW, y = (i / WW) | 0;
      if (L[5][i] === 0) strasse++;
      for (const d of [2, 4, 6, 8]) { const nx = x + DX[d], ny = y + DY[d]; if (nx < 0 || ny < 0 || nx >= WW || ny >= WW) { offen = true; continue; }
        const j = ny * WW + nx; if (meer(j)) offen = true;
        if (komp[j] || !laesst(get, F, i, d) || !laesst(get, F, j, REV[d])) continue; komp[j] = 1; q.push(j); } }
    if (!offen) taschen.push({ x: s0 % WW, y: (s0 / WW) | 0, n: q.length, strasse });
  } }
const pjsTiefe = fs.existsSync(path.join(PROJ, 'js/plugins/WeltTiefe.js')) ? fs.readFileSync(path.join(PROJ, 'js/plugins/WeltTiefe.js'), 'utf8') : '';
const TASCHE_MAX = +((pjsTiefe.match(/var TASCHE_MAX = (\d+)/) || [])[1] || 0);
const groessteTasche = taschen.reduce((m, t) => Math.max(m, t.n), 0);
pruef('Geschlossene Taschen kleiner als die Grenze der Feldrettung', TASCHE_MAX > 0 && groessteTasche < TASCHE_MAX,
  `${taschen.length} Taschen mit ${taschen.reduce((a, t) => a + t.n, 0)} Feldern, größte ${groessteTasche}, Grenze ${TASCHE_MAX || 'fehlt'}` +
  `; mit Straße/Ort-Feldern ${taschen.filter(t => t.strasse).length} (größte: ${taschen.filter(t => t.strasse).sort((p, q) => q.n - p.n).slice(0, 5).map(t => `${t.x},${t.y} (${t.n})`).join(', ') || '-'})`);

// ---------- 9. Bilder (WeltTiefe) ----------
const wtF = path.join(PROJ, 'data/WeltTiefe.json');
if (fs.existsSync(wtF)) {
  const wt = JSON.parse(fs.readFileSync(wtF, 'utf8')); const falsch = [];
  for (const [n, sha] of Object.entries(wt.bilder || {})) {
    const f = path.join(PROJ, 'img/parallaxes', n + '.png');
    if (!fs.existsSync(f)) { falsch.push(n + ' fehlt'); continue; }
    const h = crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'); if (h !== sha) falsch.push(n + ' SHA ' + h.slice(0, 12));
  }
  pruef('Bilder in img/parallaxes = WeltTiefe.json', falsch.length === 0, `${Object.keys(wt.bilder || {}).length} Bilder` + (falsch.length ? ': ' + falsch.join(', ') : ''));
} else pruef('data/WeltTiefe.json vorhanden', IST, 'fehlt');

// ---------- Stichproben fuer den Spieltest ----------
if (LISTE) {
  const rnd = (() => { let s = 12345; return () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; })();
  // Kanten: A4-Oberseite sperrt d, Nachbar tiefer und von dort betretbar (also echte Kante), nicht am Kartenrand der Teilkarten
  const kanten = [];
  for (let y = 20; y < WW - 20; y++) for (let x = 20; x < WW - 20; x++) {
    const i = y * WW + x, t0 = L[0][i]; if (!istA4Oben(t0) || !seen[i]) continue;
    for (const d of [4, 6, 8]) { if (!(F[t0] & BIT[d])) continue; const j = (y + DY[d]) * WW + x + DX[d];
      if (!laesst(get, F, j, REV[d]) || !seen[j] || istA4Oben(L[0][j])) continue;
      // dieselben Ausnahmen wie kantenLecks (tiefe_kachel.mjs): Brücke, Leiter, nach Norden auf eine Treppe (Treppenabsatz) ist gewollt
      if (istLeiter(get, F, i) || istLeiter(get, F, j) || [0, 1, 2, 3].some(z => istBrueckenKachel(get(j, z)))) continue;
      if (d === 8) { const tn = entscheidend(get, F, j); if (istA5Treppe(tn) || tn === 256 + 127) continue; }
      kanten.push({ x, y, d }); }
  }
  const zieh = (arr, n) => { const out = [], a = arr.slice(); while (out.length < n && a.length) out.push(a.splice(Math.floor(rnd() * a.length), 1)[0]); return out; };
  const treppenListe = [];
  for (let i = WW; i < N - WW; i++) if (istA5Treppe(L[0][i]) && !istA5Treppe(L[0][i - WW]) && seen[i - WW]) { let j = i; while (istA5Treppe(L[0][j])) j += WW; if (seen[j]) treppenListe.push({ x: i % WW, y: (i / WW) | 0, h: (j - i) / WW }); }
  const out = { kanten: zieh(kanten, 30), treppen: zieh(treppenListe, 10), bruecken: brueckenListe, wasserfaelle: zieh(fallListe, 10), start: { x: sx, y: sy } };
  // erreichbare Felder (Bitfeld, Bit i = Feld y * 1000 + x)
  const bits = new Uint8Array(N >> 3); for (let i = 0; i < N; i++) if (seen[i]) bits[i >> 3] |= 1 << (i & 7);
  out.erreichbar = Buffer.from(bits).toString('base64');
  out.taschen = taschen.filter(t => t.n >= 30);
  if (BASIS) {
    const LB = Array.from({ length: 6 }, () => new Uint16Array(N));
    for (let id = 1; id <= 25; id++) {
      const m = JSON.parse(fs.readFileSync(path.join(BASIS, 'data', `Map${String(id).padStart(3, '0')}.json`), 'utf8')), S = m.width, cx = (id - 1) % 5, cy = Math.floor((id - 1) / 5);
      for (let z = 0; z < 6; z++) for (let y = 0; y < K; y++) for (let x = 0; x < K; x++) LB[z][(cy * K + y) * WW + cx * K + x] = m.data[(z * S + y + R) * S + x + R];
    }
    const getB = (i, z) => LB[z][i];
    const sysB = JSON.parse(fs.readFileSync(path.join(BASIS, 'data/System.json'), 'utf8'));
    const bx = ((sysB.startMapId - 1) % 5) * K + sysB.startX - R, by = Math.floor((sysB.startMapId - 1) / 5) * K + sysB.startY - R;
    const seenB = new Uint8Array(N); { const q = [by * WW + bx]; seenB[q[0]] = 1;
      for (let h = 0; h < q.length; h++) { const i = q[h], x = i % WW, y = (i / WW) | 0;
        for (const d of [2, 4, 6, 8]) { const nx = x + DX[d], ny = y + DY[d]; if (nx < 0 || ny < 0 || nx >= WW || ny >= WW) continue; const j = ny * WW + nx;
          if (seenB[j] || !laesst(getB, F, i, d) || !laesst(getB, F, j, REV[d])) continue; seenB[j] = 1; q.push(j); } } }
    const gesperrt = [], eingeschlossen = [];
    for (let i = 0; i < N; i++) { if (!seenB[i] || seen[i]) continue; if (!ausg(get, i)) gesperrt.push(i); else eingeschlossen.push(i); }
    const alsXY = i => ({ x: i % WW, y: (i / WW) | 0 });
    out.basis = { erreichbarAlt: seenB.reduce((a, b) => a + b, 0), gesperrtAnzahl: gesperrt.length, eingeschlossenAnzahl: eingeschlossen.length,
      gesperrt: zieh(gesperrt, 12).map(alsXY), eingeschlossen: zieh(eingeschlossen, 8).map(alsXY) };
    mess.push(`info   alter Stand: ${out.basis.erreichbarAlt} Felder erreichbar; davon jetzt gesperrt ${gesperrt.length}, eingeschlossen ${eingeschlossen.length}`);
  }
  fs.writeFileSync(LISTE, JSON.stringify(out, null, 1));
  mess.push(`info   Stichproben geschrieben: ${LISTE} (Kanten ${out.kanten.length} von ${kanten.length}, Treppen ${out.treppen.length}, Brücken ${out.bruecken.length}, Wasserfälle ${out.wasserfaelle.length}, geschlossene Taschen ${out.taschen.length})`);
}

console.log('Tiefe Oberwelt (statisch):');
for (const m of mess) console.log('  ' + m);
for (const f of fehler) console.log('  ' + f);
console.log(fehler.length ? `${fehler.length} Prüfung(en) nicht erfüllt.` : 'Alle Prüfungen erfüllt.');
if (!IST && fehler.length) process.exitCode = 1;
