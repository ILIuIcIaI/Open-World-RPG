// Tiefe (Update v0.2 Punkt 3, Teil Oberwelt): Kachel-Arten und Begehbarkeit wie im Spiel (Game_Map.checkPassage).
// Gemeinsam fuer den Generator (tiefe_welt.mjs) und die statische Pruefung (tiefe_welt_pruefung.mjs). Keine Abhaengigkeiten.
export const artVon = id => id >= 2048 ? ((id - 2048) / 48) | 0 : -1;          // Autotile-Art (A1 0-15, A2 16-47, A3 48-79, A4 80-127)
export const istA4Oben = id => { const k = artVon(id); return k >= 80 && ((k - 80) >> 3) % 2 === 0; };
export const istA4Wand = id => { const k = artVon(id); return k >= 80 && ((k - 80) >> 3) % 2 === 1; };
export const istA3 = id => { const k = artVon(id); return k >= 48 && k < 80; };
export const WASSERFALL_ARTEN = new Set([5, 7, 9, 11, 13]);
export const istWasserfall = id => WASSERFALL_ARTEN.has(artVon(id));
export const istWasserA1 = id => { const k = artVon(id); return k >= 0 && k < 16 && [0, 1, 4, 6, 8, 10, 12].includes(k); };
export const istA5 = id => id >= 1536 && id < 1664;
export const A5_BRUECKE = new Set([2, 3, 4, 5, 6, 7, 10, 11, 12, 13, 14, 15]);
export const istA5Bruecke = id => istA5(id) && A5_BRUECKE.has(id - 1536);
export const istA5Treppe = id => istA5(id) && [24, 25, 26, 27, 28, 29, 30, 31, 40, 41, 42, 43, 44, 45, 46, 47, 56, 57, 58, 59, 60, 61, 62, 63].includes(id - 1536);
export const istBrueckenKachel = id => istA5Bruecke(id) || (id >= 16 && id <= 23);   // Outside-A5-Bruecken oder B 16-23 (Brueckendecks)
export const STUETZEN = new Set([24, 25, 26, 27, 28, 29, 30, 31]);                    // Outside B: Brueckenstuetzen Holz/Stein (X)
export const BIT = { 2: 0x1, 4: 0x2, 6: 0x4, 8: 0x8 };
export const REV = { 2: 8, 4: 6, 6: 4, 8: 2 };
export const DX = { 2: 0, 4: -1, 6: 1, 8: 0 }, DY = { 2: 1, 4: 0, 6: 0, 8: -1 };

// Gitter-Zugriff: get(i, z) liefert die Kachel der Ebene z am Feld i (i = y * W + x)
// entscheidende Kachel: Ebenen 3 bis 0, Kacheln mit Stern (0x10) und leere Felder uebersprungen (wie checkPassage)
export function entscheidend(get, F, i) {
  for (let z = 3; z >= 0; z--) { const t = get(i, z); if (!t || (F[t] & 0x10)) continue; return t; }
  return 0;
}
// Feld i laesst die Richtung d zu (eigene Kachel, ohne Nachbarn)
export function laesst(get, F, i, d) {
  const t = entscheidend(get, F, i);
  return !!t && (F[t] & BIT[d]) === 0;
}
export const hatBruecke = (get, i) => { for (let z = 0; z < 4; z++) if (istBrueckenKachel(get(i, z))) return true; return false; };
export const istLeiter = (get, F, i) => { const t = entscheidend(get, F, i); return !!t && (F[t] & 0x20) !== 0; };

// Kantenlecks: A4-Oberseite auf Ebene 0, deren Form in Richtung d (W/O/N) sperrt, waehrend die entscheidende Kachel
// durchlaesst und das Nachbarfeld von dieser Seite betretbar ist. Sueden sperrt eine A4-Oberseite nie (dort steht die Wand).
// Ausnahmen (Spezifikation 10.2): Nachbarfeld mit Brueckenkachel, Leiter-Flag. Dazu nach Norden: Treppe (A5) oder Grubentor (C 127)
// als Nachbar, das ist der Treppenfuss bzw. der Platz vor dem Hoehleneingang, beide auf derselben Hoehe wie die Treppe/das Tor.
export function kantenLecks(get, F, W, H, { innen = null, hoehe = null } = {}) {
  const out = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, t0 = get(i, 0);
    if (!istA4Oben(t0)) continue;
    if (innen && !innen(x, y)) continue;
    for (const d of [4, 6, 8]) {
      if (!(F[t0] & BIT[d])) continue;                       // Form sperrt hier nicht
      const nx = x + DX[d], ny = y + DY[d];
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const j = ny * W + nx;
      if (hoehe && hoehe[i] === hoehe[j]) continue;            // gleiche Laufhoehe (z. B. Brueckenkopf): gewollt
      if (!laesst(get, F, i, d) || !laesst(get, F, j, REV[d])) continue;
      if (hatBruecke(get, j) || istLeiter(get, F, i) || istLeiter(get, F, j)) continue;
      if (d === 8) { const tn = entscheidend(get, F, j); if (istA5Treppe(tn) || tn === 256 + 127) continue; }
      out.push({ x, y, d, t: entscheidend(get, F, i) });
    }
  }
  return out;
}
