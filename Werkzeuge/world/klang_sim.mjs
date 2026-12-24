// Simulation der Gebietsmusik-Hysterese (Spezifikation 7.3). Schreibt nichts.
// Laedt data/WeltKlang.json und die reinen Funktionen aus js/plugins/WeltKlang.js (Node vm, MV-Teil wird uebersprungen),
// baut die Welt nur im Speicher (fuer die Strassen) und laeuft Strecken mit 16 Bildern je Schritt ab:
//   - alle Strassen in beide Richtungen
//   - 3 000 gerade Strecken querfeldein (fester Seed, 150 Felder, Abbruch am Meer)
// Abnahme: Strassen 0 schnelle Rueckwechsel (zurueck in die vorige Zone innerhalb von 60 Schritten), querfeldein hoechstens 0,1 % der Schritte.
// Aufruf: node klang_sim.mjs
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { PROJ, rng } from './lib.mjs';
import { buildWorld, R, MW, WW, WH } from './worldgen.mjs';
import { BI } from './drafts.mjs';

const D = JSON.parse(fs.readFileSync(path.join(PROJ, 'data', 'WeltKlang.json'), 'utf8'));
const sandbox = {};
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(PROJ, 'js', 'plugins', 'WeltKlang.js'), 'utf8'), sandbox, { filename: 'WeltKlang.js' });
const WK = sandbox.WeltKlang;
if (!WK || !WK.entscheide || !WK.zoneNrBei) throw new Error('WeltKlang.js: reine Funktionen nicht gefunden');
const REG = D.regeln, INFO = WK.info(D, 1);
const SCHRITT = 16, SCHNELL = 60;

const t0 = Date.now();
const ctx = buildWorld();
console.log(`Welt im Speicher gebaut (${((Date.now() - t0) / 1000).toFixed(1)} s), ${ctx.paths.length} Strassen.`);
const meer = (wx, wy) => { if (wx < 0 || wy < 0 || wx >= WW || wy >= WH) return true; const b = ctx.BIO[(wy + R) * MW + wx + R]; return b === BI.SEA || b === BI.SHALLOW; };

// Eine Strecke (Liste von Weltfeldern, 4er-Nachbarschaft) ablaufen wie das Plugin:
// je Feldwechsel entscheide(..., true); zwischen den Schritten alle 30 Bilder die Pruefung ohne Schritt;
// waehrend einer Blende (nach jedem Wechsel) zaehlen Schritte nicht.
function laufe(felder, stat) {
  const z = { zone: WK.zoneOderNahe(D, felder[0][0], felder[0][1]), kand: -1, n: 0, seit: -1e6, vorher: -1 };
  let bild = 1000, blendeBis = 0;
  const wechsel = [];   // { schritt, von, nach }
  for (let s = 1; s < felder.length; s++) {
    const [wx, wy] = felder[s];
    for (let f = 0; f < SCHRITT; f++) {
      bild++;
      if (bild < blendeBis) continue;
      const neu = WK.zoneNrBei(D, wx, wy);
      const istSchritt = f === 0;
      if (!istSchritt && !(z.kand >= 0 && bild % REG.pruefBilder === 0)) continue;
      const alt = z.zone;
      if (WK.entscheide(z, neu, istSchritt, bild, REG, INFO)) {
        const art = (INFO.istOrt(alt) || INFO.istOrt(z.zone)) ? 'ort' : 'gebiet';
        blendeBis = bild + Math.ceil(Math.max(REG.blende[art].bgm[1], 0.5) * 60);
        wechsel.push({ schritt: s, von: alt, nach: z.zone });
      }
    }
  }
  stat.schritte += felder.length - 1;
  stat.wechsel += wechsel.length;
  for (let i = 1; i < wechsel.length; i++) {
    if (wechsel[i].nach === wechsel[i - 1].von && wechsel[i].schritt - wechsel[i - 1].schritt <= SCHNELL) {
      stat.schnell++;
      if (stat.beispiele.length < 8) stat.beispiele.push(`${D.zonen[wechsel[i - 1].von].key} -> ${D.zonen[wechsel[i].von].key} -> zurueck nach ${wechsel[i].schritt - wechsel[i - 1].schritt} Schritten bei ${felder[wechsel[i].schritt]}`);
    }
  }
}
// Zellenfolge (8er-Nachbarschaft, Gesamtkarten-Index) in Weltfelder mit 4er-Schritten umsetzen
function alsFelder(cells) {
  const out = [];
  for (const c of cells) {
    const wx = c % MW - R, wy = Math.floor(c / MW) - R;
    const last = out[out.length - 1];
    if (last && last[0] !== wx && last[1] !== wy) out.push([wx, last[1]]);
    if (!last || last[0] !== wx || last[1] !== wy) out.push([wx, wy]);
  }
  return out;
}

// ---- Strassen ----
const strasse = { schritte: 0, wechsel: 0, schnell: 0, beispiele: [] };
for (const p of ctx.paths) {
  if (!p.cells.length) continue;
  const f = alsFelder(p.cells);
  laufe(f, strasse);
  laufe([...f].reverse(), strasse);
}
// ---- querfeldein ----
const feld = { schritte: 0, wechsel: 0, schnell: 0, beispiele: [] };
const zufall = rng(7301);
let strecken = 0;
while (strecken < 3000) {
  const sx = Math.floor(zufall() * WW), sy = Math.floor(zufall() * WH);
  if (meer(sx, sy)) continue;
  const winkel = zufall() * Math.PI * 2, dx = Math.cos(winkel), dy = Math.sin(winkel);
  const f = [[sx, sy]];
  let x = sx, y = sy, ax = sx + 0.5, ay = sy + 0.5;
  for (let k = 1; k <= 150; k++) {
    ax += dx; ay += dy;
    const nx = Math.floor(ax), ny = Math.floor(ay);
    if (nx !== x && ny !== y) { if (meer(nx, y)) break; f.push([nx, y]); x = nx; }
    if (nx !== x || ny !== y) { if (meer(nx, ny)) break; f.push([nx, ny]); x = nx; y = ny; }
  }
  if (f.length < 2) continue;
  laufe(f, feld);
  strecken++;
}

// ---- Ausgabe ----
const zellen = new Array(D.zonen.length).fill(0);
for (let i = 0; i < D.raster.daten.length; i++) zellen[D.raster.daten.charCodeAt(i) - 48]++;
console.log('Zellen je Zone: ' + D.zonen.map((z, i) => `${z.key} ${zellen[i]}`).join(', '));
const bericht = (name, s) => console.log(`${name}: ${s.schritte} Schritte, ${s.wechsel} Wechsel (${(s.wechsel / s.schritte * 1000).toFixed(2)} je 1000 Schritte), schnelle Rueckwechsel ${s.schnell} (${(s.schnell / s.schritte * 100).toFixed(3)} % der Schritte)`);
bericht('Strassen (beide Richtungen)', strasse);
for (const b of strasse.beispiele) console.log('  ' + b);
bericht(`Querfeldein (${strecken} Strecken)`, feld);
for (const b of feld.beispiele) console.log('  ' + b);
const probleme = [];
if (strasse.schnell > 0) probleme.push(`Strassen: ${strasse.schnell} schnelle Rueckwechsel (erlaubt 0)`);
if (feld.schnell / feld.schritte > 0.001) probleme.push(`Querfeldein: ${(feld.schnell / feld.schritte * 100).toFixed(3)} % schnelle Rueckwechsel (erlaubt 0,1 %)`);
console.log(probleme.length ? 'PROBLEME:\n  ' + probleme.join('\n  ') : 'Abnahme erfuellt.');
process.exit(probleme.length ? 1 : 0);
