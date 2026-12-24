// Kampf in Seitenansicht (Update v0.2 Punkt 6; Spezifikation Planung/v0.2/plan-spezifikation-seitenansicht.md).
// Aufstellung der Gegner aus den Bildgroessen (Abschnitt 4) und der Plugin-Eintrag fuer WeltSeitenansicht.js.
// Benutzt von db.mjs (Schalter SEITENANSICHT dort); check_seite.mjs und t_seite.cjs pruefen das Ergebnis.
import fs from 'fs';
import path from 'path';
import { PROJ } from './lib.mjs';

// Bildgroesse aus dem PNG-Kopf: [Breite, Hoehe]
export const pngGroesse = f => { const b = fs.readFileSync(f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };

export const svGroesse = name => {
  const f = path.join(PROJ, 'img/sv_enemies', name + '.png');
  if (!fs.existsSync(f)) throw new Error(`seite.mjs: Gegnerbild img/sv_enemies/${name}.png fehlt`);
  return pngGroesse(f);
};

// Figur i steht bei x 600+32i, y 280+48i (Fuss, Bild 64x64; MV 1.6.2 Sprite_Actor.setActorHome) und tritt zum Handeln
// 48 px vor: Bereich in Ruhe und vorgetreten. Gilt fuer die logische Kampfaufloesung 816x624 (Statusfenster ab y 444).
export const SV_FIG = [0, 1, 2, 3].map(i => ({ x0: 520 + 32 * i, x1: 632 + 32 * i, y0: 216 + 48 * i, y1: 280 + 48 * i }));
const SV = { M: 12, XL: 16, YMAX: 440, RCAP: 540, CX: 264, GAP: 12, STEP: 48 };
const svRechts = (y0, y1) => { let r = SV.RCAP; for (const a of SV_FIG) if (y0 < a.y1 + SV.M && y1 > a.y0 - SV.M) r = Math.min(r, a.x0 - SV.M); return r; };

// sizes = [[Breite, Hoehe], ...] in Gruppenreihenfolge -> [{ x, y }] (Bezugspunkt unten in der Mitte, wie MV ihn nutzt)
export function svAufstellung(sizes) {
  const n = sizes.length;
  // Fusslinie: hinten links hoeher, vorne rechts tiefer; grosse Bilder so tief wie noetig
  const ys = sizes.map(([w, h], k) => Math.min(SV.YMAX, Math.max(h + 4, n === 1 ? 410 : SV.YMAX - (n - 1 - k) * SV.STEP)));
  const U = sizes.map(([w, h], k) => svRechts(ys[k] - h, ys[k]) - w);   // groesste erlaubte linke Kante
  const L = [SV.XL]; for (let k = 1; k < n; k++) L[k] = L[k - 1] + sizes[k - 1][0] + SV.GAP;
  if (L.every((l, k) => l <= U[k])) {   // passt nebeneinander: um x 264 zentrieren, soweit Platz ist
    const want = Math.max(0, SV.CX - (L[0] + L[n - 1] + sizes[n - 1][0]) / 2);
    const s = Math.min(want, ...L.map((l, k) => U[k] - l));
    for (let k = 0; k < n; k++) L[k] += s;
  } else {   // passt nicht: von rechts an die Grenzen setzen, Ueberlappung gleichmaessig verteilen
    for (let k = n - 1; k >= 0; k--) L[k] = Math.min(U[k], k < n - 1 ? L[k + 1] - sizes[k][0] - SV.GAP : U[k]);
    if (L[0] < SV.XL) { const need = SV.XL - L[0]; for (let k = 0; k < n; k++) L[k] = Math.min(U[k], L[k] + (n > 1 ? need * (n - 1 - k) / (n - 1) : need)); }
  }
  return sizes.map(([w], k) => ({ x: Math.round(L[k] + w / 2), y: ys[k] }));
}

// WeltSeitenansicht in js/plugins.js eintragen bzw. den Status an den Schalter anpassen (nur anhaengen, nichts umsortieren)
export function seitenPluginEintragen(an) {
  const pf = path.join(PROJ, 'js/plugins.js');
  let pjs = fs.readFileSync(pf, 'utf8');
  const eintrag = `{"name":"WeltSeitenansicht","status":${!!an},"description":"Seitenansicht: Bilder alter Spielstaende, Bildschirm-Animationen ueber der Zielseite","parameters":{}}`;
  const alt = pjs.match(/\{"name":"WeltSeitenansicht"[^\n]*?\}\}/);
  if (alt) pjs = pjs.replace(alt[0], () => eintrag);
  else {
    const ende = pjs.match(/(\r?\n)\];\s*$/);
    if (!ende) throw new Error('seite.mjs: Ende der Liste in plugins.js nicht gefunden');
    pjs = pjs.slice(0, ende.index) + ',' + ende[1] + eintrag + pjs.slice(ende.index);
  }
  fs.writeFileSync(pf, pjs);
}
