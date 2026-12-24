// Klang der Welt (Update v0.2, Punkt 2): einzige Quelle aller Klangentscheidungen.
// - Tabellen: Musik und Grundgeraeusch je Gebiet und Ort, Raumklang je Raumart, Klangquellen, Wasser, Regeln.
// - baueKlang(ctx, maps): Zonenraster (8 x 8 Felder je Zelle), Klangquellen in Weltkoordinaten, Innenraum-Klang
//   (als MV-Autoplay in die Innenkarten), Dungeon-BGS aus, Testpunkte, Klangliste -> Projekt/data/WeltKlang.json.
// Das Plugin Projekt/js/plugins/WeltKlang.js liest die JSON und spielt alles ab.
// Regel des Nutzers: nur vorhandene RTP-/BaseResource-Klaenge, unveraendert (Kopieren: Werkzeuge/build/klang_dateien.cjs).
// Austausch eines Stuecks nur hier, danach: node gen_world.mjs und node ../build/klang_dateien.cjs --kopieren / --pruefen.
import fs from 'fs';
import path from 'path';
import { PROJ } from './lib.mjs';
import { BI } from './drafts.mjs';
import { R, MW, WW, WH } from './worldgen.mjs';

const A = (name, volume) => ({ name, volume, pitch: 100, pan: 0 });
const L = (se, vol, abstand, ton, serie) => ({ se, vol, abstand, ton, ...(serie ? { serie, serieAbstand: 0.5 } : {}) });

// ---------- Gebiete (Zonen-Nr. 2-10, Reihenfolge = Nummer) ----------
export const GEBIETE = [
  { key: 'wiese', name: 'Grünmark', bio: ['MEADOW', 'HILLS'], bgm: A('Field2', 87), bgs: A('Night', 45), laute: [] },
  { key: 'wald', name: 'Wald', bio: ['FOREST'], bgm: A('03_Fantasy_Forest', 89), bgs: A('Wind4', 22), laute: [] },
  { key: 'steppe', name: 'Steppe', bio: ['STEPPE'], bgm: A('Field1', 81), bgs: A('Wind1', 70), laute: [] },
  { key: 'wueste', name: 'Wüste', bio: ['DESERT'], bgm: A('03_Passage_of_Eternal_Times', 99), bgs: A('Wind4', 40), laute: [] },
  { key: 'schnee', name: 'Schneefeld', bio: ['SNOW'], bgm: A('03_Ice_Labyrinth', 82), bgs: A('Wind2', 70), laute: [L('Wolf', [10, 16], [80, 160], [90, 100])] },
  { key: 'taiga', name: 'Nadelwald', bio: ['TAIGA'], bgm: A('Theme5', 100), bgs: A('Wind2', 45), laute: [L('Wolf', [10, 16], [90, 180], [90, 100])] },
  { key: 'sumpf', name: 'Sumpf', bio: ['SWAMP'], bgm: A('03_The_Calm', 100), bgs: A('Night', 70), laute: [L('Frog', [16, 24], [12, 25], [90, 110]), L('Crow', [12, 18], [45, 90], [85, 100])] },
  { key: 'berg', name: 'Gebirge', bio: ['MOUNTAIN'], bgm: A('03_Adventurers', 100), bgs: A('Wind3', 50), laute: [] },
  { key: 'schatten', name: 'Schattenland', bio: ['CURSED'], bgm: A('03_Creeping_Darkness', 79), bgs: A('Darkness', 20), laute: [L('Crow', [14, 20], [30, 60], [85, 100])] }
];
// ---------- Orte (Zonen-Nr. 11-18 in der Reihenfolge von ctx.towns) ----------
export const ORTE = {
  'Lindenfeld': { bgm: A('Town2', 92), bgs: A('Night', 35), laute: [] },
  'Möwenkap': { bgm: A('Town3', 100), bgs: A('Wind1', 40), laute: [] },        // leiser, tiefer Seewind (Brandung kommt als Kuestenschicht dazu)
  'Sylvenheim': { bgm: A('Town8', 100), bgs: A('Wind4', 15), laute: [] },
  'Felsenhall': { bgm: A('Town7', 89), bgs: A('Wind3', 30), laute: [] },
  'Oase Sahir': { bgm: A('Town5', 100), bgs: A('Wind4', 18), laute: [] },
  'Frostwacht': { bgm: A('03_Snow_Town', 89), bgs: A('Wind2', 55), laute: [] },
  'Moorwinkel': { bgm: A('Town1', 100), bgs: A('Night', 55), laute: [L('Frog', [16, 24], [12, 28], [90, 110])] },
  'Kreuzweg': { bgm: A('Town4', 100), bgs: A('People1', 50), laute: [] }
};
// ---------- Innenraeume: Ortsmusik leiser (Faktor) + Raumton ----------
// kamin: [Datei, Lautstaerke] an jeder Feuerstelle im Raum (Feuer-Anker des Raums, sonst Kachel Inside_B 139)
export const RAUM = {
  gasthaus: { faktor: 0.6, bgs: A('People2', 45), kamin: ['Fire1', 55], laute: [] },
  laden: { faktor: 0.55, bgs: A('People1', 35), kamin: null, laute: [L('Coin', [18, 24], [30, 60], [95, 105])] },
  schmiede: { faktor: 0.55, bgs: A('Fire3', 28), kamin: null, laute: [L('Hammer', [30, 40], [6, 12], [96, 104], [2, 3])] },
  aeltester: { faktor: 0.5, bgs: A('Clock', 40), kamin: ['Fire1', 50], laute: [] },
  wohnhaus: { faktor: 0.5, bgs: null, kamin: ['Fire1', 50], laute: [] },
  zelt: { faktor: 0.5, bgs: A('Wind4', 18), kamin: null, laute: [] }
};
export const RAUM_VON_TYP = { inn: 'gasthaus', shop: 'laden', smith: 'schmiede', elder: 'aeltester', home: 'wohnhaus', chapel: 'wohnhaus', big: 'wohnhaus' };
// 'Ort/typ' gilt fuer alle Haeuser dieses Typs, 'Ort#key' fuer ein Schluesselgebaeude (key aus town_plans3.mjs).
// Felder ueberschreiben die Raumart feldweise; raum waehlt eine andere Raumart als Grundlage.
export const RAUM_AUSNAHMEN = {
  'Kreuzweg/inn': { bgs: A('People2', 55) },                 // vielbesucht
  'Sylvenheim/inn': { bgs: A('People1', 60) },
  'Moorwinkel/inn': { bgs: A('People1', 60) },
  'Frostwacht/inn': { kamin: ['Fire3', 25] },                // grosses Herdfeuer im Langhaus
  'Möwenkap/shop': { bgs: A('People1', 50) },
  'Oase Sahir/shop': { bgs: A('People1', 50) },
  'Kreuzweg/shop': { bgs: A('People1', 50) },
  'Felsenhall/smith': { bgs: A('Fire3', 35), laute: [L('Hammer', [35, 45], [5, 10], [96, 104], [2, 3])] },
  'Kreuzweg/smith': { raum: 'laden' },                       // Waffenhaendler
  'Oase Sahir/smith': { raum: 'laden' },                     // Klingenzelt
  'Sylvenheim/smith': { raum: 'wohnhaus' },                  // Stabschnitzer, keine Esse
  'Moorwinkel/smith': { raum: 'wohnhaus' },                  // Reusenmacher, keine Esse
  'Sylvenheim/elder': { raum: 'wohnhaus' },                  // Baumhaus, keine Uhr
  'Moorwinkel/elder': { raum: 'wohnhaus' },
  'Oase Sahir/elder': { raum: 'zelt' },
  'Frostwacht/home': { kamin: ['Fire1', 60] },
  'Lindenfeld#farmE': { laute: [L('Chicken', [12, 18], [25, 50], [92, 108])] },
  'Kreuzweg#stall': { laute: [L('Horse', [16, 22], [30, 60], [95, 105])] }
};
// ---------- Klangquellen in der Welt ----------
export const QUELL_ARTEN = {
  lagerfeuer: { typ: 'schleife', datei: 'Fire1', vol: 65, kern: 1, radius: 7 },
  brunnen: { typ: 'schleife', datei: 'Drips', vol: 100, kern: 1, radius: 4 },
  quelle: { typ: 'schleife', datei: 'River', vol: 40, kern: 4, radius: 8 },
  gasthaus: { typ: 'schleife', datei: 'People1', vol: 40, kern: 1, radius: 5 },
  huhn: { typ: 'laut', se: 'Chicken', vol: [20, 28], abstand: [12, 30], radius: 8, artAbstand: 8, ton: [92, 108] },
  hund: { typ: 'laut', se: 'Dog', vol: [20, 28], abstand: [20, 45], radius: 9, artAbstand: 5, ton: [95, 108], serie: [1, 2], serieAbstand: 0.35 },   // artAbstand 5 statt 10 (Kleinigkeiten vor dem Release): in Frostwacht hielten drei andere Hunde die Sperre, der Hund an der Eisschmiede kam im Vorbeigehen kaum dran
  katze: { typ: 'laut', se: 'Cat', vol: [16, 24], abstand: [25, 55], radius: 7, artAbstand: 12, ton: [95, 110] },
  pferd: { typ: 'laut', se: 'Horse', vol: [20, 28], abstand: [30, 60], radius: 10, artAbstand: 20, ton: [95, 105] },
  teich: { typ: 'laut', se: 'Frog', vol: [16, 24], abstand: [12, 25], radius: 9, artAbstand: 8, ton: [90, 110] },
  schmiede: { typ: 'laut', se: 'Hammer', vol: [28, 36], abstand: [10, 20], radius: 10, artAbstand: 8, ton: [96, 104], serie: [2, 3], serieAbstand: 0.5 },
  hafen: { typ: 'laut', se: 'Bell1', vol: [14, 20], abstand: [60, 120], radius: 14, artAbstand: 60, ton: [90, 95] }
};
export const WASSER = {
  fluss: { datei: 'River', vol: 65, kern: 1, radius: 8, norm: 10, regionen: [13] },
  kueste: { datei: 'Wave2', vol: 60, kern: 1, radius: 8, norm: 12, regionen: [1, 2], nurUfer: true }
};
export const FAHRZEUG = { bgs: A('Wave2', 45) };
export const NOTBETRIEB = { bgm: A('Field1', 80) };   // wie v0.1, falls das Plugin ausfaellt
// Titel aus frueheren Fassungen, die nicht mehr mitgeliefert werden. Das Plugin ersetzt sie in alten Spielstaenden beim Laden
// (sonst bricht MV am fehlenden Titel ab). Nie einen hier genannten Titel wieder benutzen (check.mjs prueft das).
export const VERALTET = { bgm: ['Ship1'], bgs: [], me: [] };   // Ship1: bis v0.1 Musik aller Fahrzeuge
export const REGELN = {
  schritteGebiet: 8, schritteOrtRein: 3, schritteOrtRaus: 6, mindestSek: 10, rueckkehrSek: 30, pruefBilder: 30, stilleBilder: 120,
  // [aus, ein, rampe] in Sekunden je Anlass
  blende: {
    gebiet: { bgm: [2.0, 2.5, 1.5], bgs: [1.5, 2.0, 1.5] },
    ort: { bgm: [1.2, 1.5, 1.0], bgs: [1.0, 1.5, 1.0] },
    tuer: { bgm: [0, 1.0, 0.8], bgs: [0.4, 0.8, 0.8] },
    abgleich: { bgm: [1.0, 1.0, 0.5], bgs: [1.0, 1.0, 0.5] },
    fahrzeug: { bgm: [1.5, 1.5, 1.0], bgs: [1.5, 1.5, 1.0] }
  },
  maxSchichten: 3, schichtEin: 0.8, schichtNach: 0.15, schichtAus: 0.5, schichtWegSek: 2,
  schichtSchwelle: 0.003,   // bestehende Schicht: neue Rampe nur, wenn das Ziel (Gain) mehr als das von der letzten abweicht (15.12.2026)
  lautPause: 2.5, mindestVol: 5, lautKern: 1.5, duckMe: 0.35, duckSek: 0.3,
  erstLaut: [1, 2],   // Punktquellen: erster Laut 1-2 s nach dem Auftauchen (danach eigener Abstand); Zonen- und Raumlaute nicht.
                      // Bis zu den Kleinigkeiten vor dem Release 1-5 s: Wer an einem Tier vorbeiging (etwa 4,7 s im Radius), war oft schon weiter.
  panSchleife: 0.6, panLaut: 0.7, panWasser: 0.5, panRaum: 0.4, panZone: 0.7, scanRadius: 8
};

// ---------- Hilfen ----------
const ZELLE = 8, RB = WW / ZELLE, RH = WH / ZELLE;             // 125 x 125 Zellen
const NR_NEUTRAL = 0, NR_MEER = 1, NR_GEBIET0 = 2;
const sortiere = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

// Raumart und Klang eines Hauses aufloesen (Ort#key, dann Ort/typ, dann Typ, dann Wohnhaus)
export function raumVon(h) {
  const eTyp = RAUM_AUSNAHMEN[`${h.ort}/${h.typ}`] || {}, eKey = h.key ? RAUM_AUSNAHMEN[`${h.ort}#${h.key}`] || {} : {};
  const art = eKey.raum || eTyp.raum || RAUM_VON_TYP[h.typ] || 'wohnhaus';
  const s = { ...RAUM[art] };
  for (const e of [eTyp, eKey]) for (const [k, v] of Object.entries(e)) if (k !== 'raum') s[k] = v;
  return { art, s };
}

// alte Suche: jede Kachel Inside_B 139 (Kaminoeffnung) auf Ebene 2/3
function suche139(m) {
  const out = [];
  for (let y = 0; y < m.height; y++) for (let x = 0; x < m.width; x++)
    for (const z of [2, 3]) if (m.data[(z * m.height + y) * m.width + x] === 139) { out.push([x, y]); break; }
  return out;
}
export function baueKlang(ctx, maps) {
  const { w, BIO, TOWN, ROAD, towns } = ctx;
  const gebietVonBio = {};
  GEBIETE.forEach((g, k) => g.bio.forEach(b => { gebietVonBio[BI[b]] = NR_GEBIET0 + k; }));
  const ortNr = {};
  towns.forEach((t, k) => { ortNr[t.name] = NR_GEBIET0 + GEBIETE.length + k; });
  const NZ = NR_GEBIET0 + GEBIETE.length + towns.length;          // Anzahl Zonen
  for (const t of towns) if (!ORTE[t.name]) throw new Error(`klang.mjs: Ort ohne Eintrag in ORTE: ${t.name}`);
  const istLand = nr => nr >= NR_GEBIET0 && nr < NR_GEBIET0 + GEBIETE.length;
  const istOrt = nr => nr >= NR_GEBIET0 + GEBIETE.length && nr < NZ;
  const gi = (wx, wy) => (wy + R) * MW + wx + R;                  // Index der Gesamtkarte

  // ---------- 1. Zonenraster ----------
  const OFFEN = 255;
  let Z = new Uint8Array(RB * RH);
  for (let cy = 0; cy < RH; cy++) for (let cx = 0; cx < RB; cx++) {
    let town = 0, strand = 0, meer = 0, binnen = 0; const land = new Array(NZ).fill(0);
    for (let y = 0; y < ZELLE; y++) for (let x = 0; x < ZELLE; x++) {
      const i = gi(cx * ZELLE + x, cy * ZELLE + y), b = BIO[i];
      if (TOWN[i]) town++;
      if (b === BI.SEA || b === BI.SHALLOW) meer++;
      else if (b === BI.LAKE || b === BI.RIVER) binnen++;
      else if (b === BI.BEACH) strand++;
      else if (gebietVonBio[b] !== undefined) land[gebietVonBio[b]]++;
    }
    let nr;
    if (town >= 16) {
      const mx = cx * ZELLE + ZELLE / 2, my = cy * ZELLE + ZELLE / 2;
      let best = null, bd = Infinity;
      for (const t of towns) { const d = Math.hypot(t.mx - R - mx, t.my - R - my); if (d < bd) { bd = d; best = t; } }
      nr = ortNr[best.name];
    } else {
      let bn = -1, bc = 0; for (let k = 0; k < NZ; k++) if (land[k] > bc) { bc = land[k]; bn = k; }
      if (bc > 0) nr = bn;
      else if (strand > 0) nr = OFFEN;
      else nr = meer >= binnen ? NR_MEER : NR_NEUTRAL;
    }
    Z[cy * RB + cx] = nr;
  }
  const at = (G, cx, cy) => (cx < 0 || cy < 0 || cx >= RB || cy >= RH) ? -1 : G[cy * RB + cx];
  // Glaetten: zwei Durchgaenge, Landzonen uebernehmen die haeufigste Landzone im 3 x 3-Umfeld
  for (let pass = 0; pass < 2; pass++) {
    const N = Z.slice();
    for (let cy = 0; cy < RH; cy++) for (let cx = 0; cx < RB; cx++) {
      const own = Z[cy * RB + cx]; if (!istLand(own)) continue;
      const cnt = new Array(NZ).fill(0);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const v = at(Z, cx + dx, cy + dy); if (istLand(v)) cnt[v]++; }
      let best = own, bc = cnt[own];
      for (let k = 0; k < NZ; k++) if (cnt[k] > bc) { bc = cnt[k]; best = k; }
      N[cy * RB + cx] = best;
    }
    Z = N;
  }
  // Fuellen: offene Zellen (nur Strand) uebernehmen die haeufigste Landzone im 5 x 5-Umfeld
  for (let round = 0; round < 6; round++) {
    const N = Z.slice(); let rest = 0;
    for (let cy = 0; cy < RH; cy++) for (let cx = 0; cx < RB; cx++) {
      if (Z[cy * RB + cx] !== OFFEN) continue;
      const cnt = new Array(NZ).fill(0);
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const v = at(Z, cx + dx, cy + dy); if (istLand(v)) cnt[v]++; }
      let best = -1, bc = 0; for (let k = 0; k < NZ; k++) if (cnt[k] > bc) { bc = cnt[k]; best = k; }
      if (best >= 0) N[cy * RB + cx] = best; else rest++;
    }
    Z = N; if (!rest) break;
  }
  for (let i = 0; i < Z.length; i++) if (Z[i] === OFFEN) Z[i] = NR_GEBIET0;   // Rest (kleine Inseln): Gruenmark
  // Orte wachsen um eine Zelle (4 Nachbarn), nur ueber Landzellen
  {
    const N = Z.slice();
    for (let cy = 0; cy < RH; cy++) for (let cx = 0; cx < RB; cx++) {
      const v = Z[cy * RB + cx]; if (!istOrt(v)) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx, ny = cy + dy, j = ny * RB + nx;
        if (nx < 0 || ny < 0 || nx >= RB || ny >= RH) continue;
        if (istLand(Z[j]) && istLand(N[j])) N[j] = v;              // erster Ort gewinnt
      }
    }
    Z = N;
  }
  const daten = Array.from(Z, v => String.fromCharCode(48 + v)).join('');

  // ---------- Zonen ----------
  const zonen = [{ key: 'neutral' }, { key: 'meer' }];
  GEBIETE.forEach(g => zonen.push({ key: g.key, name: g.name, art: 'gebiet', bgm: g.bgm, bgs: g.bgs, laute: g.laute }));
  towns.forEach(t => { const o = ORTE[t.name]; zonen.push({ key: 'ort:' + t.name, name: t.name, art: 'ort', bgm: o.bgm, bgs: o.bgs, laute: o.laute }); });

  // ---------- 2./3. Innenraeume und Quellen ----------
  const quellen = [];
  const welt = (x, y) => [x - R, y - R];                            // Gesamtkarte -> Weltkoordinate
  for (const e of w.events) if (e && e.name === 'Tier') {
    const ci = e.pages[0].image.characterIndex, art = ['hund', 'katze', 'huhn', 'pferd'][ci];
    if (art) quellen.push([art, ...welt(e.x, e.y)]);
  }
  for (const q of ctx.klangQuellen || []) quellen.push([q.art, ...welt(q.x, q.y)]);
  for (let wy = 0; wy < WH; wy++) for (let wx = 0; wx < WW; wx++) {           // Brunnen: Kacheln Outside_B 75 und 147
    const i = gi(wx, wy);
    if ([w.L[2][i], w.L[3][i]].some(t => t === 75 || t === 147)) quellen.push(['brunnen', wx, wy]);
  }
  if (ctx.shipHome) quellen.push(['hafen', ...welt(ctx.shipHome.mx, ctx.shipHome.my)]);
  const innen = {}, raumZahl = {};
  for (const h of ctx.klangHaeuser || []) {
    const m = maps[h.mapId] && maps[h.mapId].map;
    if (!m) throw new Error(`klang.mjs: Innenraum ${h.mapId} (${h.ort}: ${h.name}) fehlt`);
    if (!ORTE[h.ort]) throw new Error(`klang.mjs: Ort ohne Eintrag in ORTE: ${h.ort}`);
    const { art, s } = raumVon(h);
    raumZahl[art] = (raumZahl[art] || 0) + 1;
    const o = ORTE[h.ort].bgm;
    const bgm = { ...o, volume: Math.round(o.volume * s.faktor) };
    const bgs = s.bgs ? { ...s.bgs } : A('', 90);                    // leerer Name stoppt das Aussen-BGS
    Object.assign(m, { autoplayBgm: true, bgm, autoplayBgs: true, bgs });
    const schichten = [];
    // Feuer-Anker aus dem Innenraum (interiors.mjs, v0.2 Punkt 4), sonst die alte Suche nach Kachel 139
    const orte = h.feuer && h.feuer.length ? h.feuer : suche139(m);
    if (s.kamin) for (const [x, y] of orte) schichten.push([s.kamin[0], s.kamin[1], x, y]);
    innen[h.mapId] = { ort: h.ort, typ: h.typ, art, name: h.name, bgm, bgs: s.bgs ? bgs : null, schichten, laute: s.laute || [] };
    if (art === 'gasthaus') quellen.push(['gasthaus', ...welt(h.tuer.x, h.tuer.y)]);
    if (art === 'schmiede') quellen.push(['schmiede', ...welt(h.tuer.x, h.tuer.y)]);
  }
  quellen.sort((a, b) => sortiere(a[0], b[0]) || a[1] - b[1] || a[2] - b[2]);
  for (const q of quellen) if (!QUELL_ARTEN[q[0]]) throw new Error(`klang.mjs: unbekannte Quellenart ${q[0]}`);
  const quellArten = {};
  for (const q of quellen) quellArten[q[0]] = QUELL_ARTEN[q[0]];

  // ---------- 4. Dungeons: Aussen-BGS beim Betreten stoppen, Musik bleibt ----------
  let dungeons = 0;
  const dNamen = new Set((ctx.DUNGEONS || []).map(D => D.name));
  for (const id of Object.keys(maps).sort((a, b) => a - b)) if (dNamen.has(maps[id].name)) { Object.assign(maps[id].map, { autoplayBgs: true, bgs: A('', 90) }); dungeons++; }

  // ---------- 5. Testpunkte ----------
  const testpunkte = {};
  {
    // je Gebiet die Zelle mit einheitlichem 5 x 5-Umfeld, die am weitesten von anderen Zonen entfernt liegt
    for (let k = 0; k < GEBIETE.length; k++) {
      const nr = NR_GEBIET0 + k; let best = null;
      for (let cy = 2; cy < RH - 2; cy++) for (let cx = 2; cx < RB - 2; cx++) {
        if (Z[cy * RB + cx] !== nr) continue;
        let ok = true; for (let dy = -2; dy <= 2 && ok; dy++) for (let dx = -2; dx <= 2; dx++) if (Z[(cy + dy) * RB + cx + dx] !== nr) { ok = false; break; }
        if (!ok) continue;
        let tiefe = 3; for (; tiefe < 40; tiefe++) { let anders = false;
          for (let dy = -tiefe; dy <= tiefe && !anders; dy++) for (let dx = -tiefe; dx <= tiefe; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== tiefe) continue; if (at(Z, cx + dx, cy + dy) !== nr) { anders = true; break; } }
          if (anders) break; }
        if (!best || tiefe > best.t) best = { t: tiefe, cx, cy };
      }
      if (best) testpunkte[GEBIETE[k].key] = [best.cx * ZELLE + ZELLE / 2, best.cy * ZELLE + ZELLE / 2];
    }
    for (const t of towns) testpunkte['ort:' + t.name] = [t.mx - R, t.my - R];
    // Abstand zu den Grenzen der Teilkarten (Kern 200), damit Tests keinen Wechsel ausloesen
    const innenKern = (wx, wy) => { const a = wx % 200, b = wy % 200; return a >= 15 && a <= 184 && b >= 15 && b <= 184; };
    // Fluss: erstes Brückenfeld direkt am Flusswasser (Region 13 daneben). Seit der Tiefe (Klammbrücken) beginnt eine Brücke schon an
    // der Klammkante, zwei Felder vor dem Wasser; dort wäre der Fluss leiser als mitten auf der Brücke (T12 in t_klang.cjs)
    const amFluss = (wx, wy) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => w.L[5][gi(wx + dx, wy + dy)] === 13);
    for (let wy = 0; wy < WH && !testpunkte.fluss; wy++) for (let wx = 0; wx < WW; wx++) if (ROAD[gi(wx, wy)] === 2 && innenKern(wx, wy) && amFluss(wx, wy)) { testpunkte.fluss = [wx, wy]; break; }
    const meerNah = (wx, wy) => { for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const b = BIO[gi(wx + dx, wy + dy)]; if (b === BI.SEA || b === BI.SHALLOW) return true; } return false; };
    for (let wy = 0; wy < WH && !testpunkte.kueste; wy++) for (let wx = 0; wx < WW; wx++) { const i = gi(wx, wy); if (BIO[i] === BI.BEACH && !ROAD[i] && !TOWN[i] && innenKern(wx, wy) && meerNah(wx, wy)) { testpunkte.kueste = [wx, wy]; break; } }
    for (const art of ['lagerfeuer', 'brunnen', 'quelle', 'teich', 'hafen', 'schmiede', 'gasthaus']) { const q = quellen.find(q => q[0] === art); if (q) testpunkte[art] = [q[1], q[2]]; }
    // kaltes Lager (Feuerstelle B 83 ohne Reisenden), weit weg von Orten und anderen Quellen
    const feuer = quellen.filter(q => q[0] === 'lagerfeuer');
    for (let wy = 0; wy < WH && !testpunkte.lagerfeuerKalt; wy++) for (let wx = 0; wx < WW; wx++) {
      const i = gi(wx, wy); if (w.L[2][i] !== 83 || TOWN[i]) continue;
      if (feuer.some(q => Math.hypot(q[1] - wx, q[2] - wy) < 12) || towns.some(t => Math.hypot(t.mx - R - wx, t.my - R - wy) < t.r + 12)) continue;
      testpunkte.lagerfeuerKalt = [wx, wy]; break;
    }
  }

  // ---------- 6. Klangliste: alles, was Plugin und Karten wirklich abspielen ----------
  const bgm = new Set([NOTBETRIEB.bgm.name]), bgs = new Set(), se = new Set();
  const addL = l => { se.add(l.se); };
  for (const z of zonen) { if (z.bgm) bgm.add(z.bgm.name); if (z.bgs) bgs.add(z.bgs.name); (z.laute || []).forEach(addL); }
  for (const r of Object.values(innen)) { bgm.add(r.bgm.name); if (r.bgs) bgs.add(r.bgs.name); r.schichten.forEach(s => bgs.add(s[0])); r.laute.forEach(addL); }
  for (const a of Object.values(quellArten)) { if (a.typ === 'schleife') bgs.add(a.datei); else se.add(a.se); }
  for (const wd of Object.values(WASSER)) bgs.add(wd.datei);
  bgs.add(FAHRZEUG.bgs.name);
  const audio = { bgm: [...bgm].filter(Boolean).sort(), bgs: [...bgs].filter(Boolean).sort(), me: [], se: [...se].filter(Boolean).sort() };

  // ---------- 7. WeltKlang.json schreiben ----------
  const out = {
    version: 1,
    raster: { zelle: ZELLE, breite: RB, hoehe: RH, daten },
    zonen, quellen, quellArten, wasser: WASSER, fahrzeug: FAHRZEUG, notbetrieb: NOTBETRIEB, veraltet: VERALTET, regeln: REGELN,
    innen, testpunkte, audio
  };
  const file = path.join(PROJ, 'data', 'WeltKlang.json');
  const txt = JSON.stringify(out);
  fs.writeFileSync(file, txt);

  // ---------- 8. Zusammenfassung ----------
  const cnt = new Array(NZ).fill(0); for (const v of Z) cnt[v]++;
  const qz = {}; for (const q of quellen) qz[q[0]] = (qz[q[0]] || 0) + 1;
  console.log('  Klang: Zellen je Zone: ' + zonen.map((z, k) => `${z.key} ${cnt[k]}`).join(', '));
  console.log('  Klang: Quellen: ' + Object.entries(qz).map(([k, v]) => `${k} ${v}`).join(', ') + `. Innenräume: ${Object.entries(raumZahl).map(([k, v]) => `${k} ${v}`).join(', ')}. Dungeons ohne Außen-BGS: ${dungeons}.`);
  console.log(`  Klang: WeltKlang.json ${(txt.length / 1024).toFixed(1)} KB, Klänge: ${audio.bgm.length} BGM, ${audio.bgs.length} BGS, ${audio.se.length} SE. Testpunkte: ${Object.keys(testpunkte).length}.`);
  return out;
}
