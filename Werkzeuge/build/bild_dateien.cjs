// Bilder fuer die Tiefe (Update v0.2 Punkt 3): nur Originale aus dem offiziellen RPG-Maker-MV-DLC "Parallax Resource Pack"
// (dlc/parallax_Resource_Pack/material/parallaxes, Bilder von BIT/O), unveraendert (byte-gleich). Sonst nichts.
//
//   node bild_dateien.cjs --kopieren   fehlende Bilder nach Projekt/img/parallaxes kopieren (ueberschreibt nie)
//   node bild_dateien.cjs --pruefen    jedes Bild per SHA-256 gegen data/WeltTiefe.json und gegen das DLC-Original pruefen
//
// Welche Bilder: die Liste "bilder" in data/WeltTiefe.json (schreibt gen_world.mjs); fehlt die Datei, die Grundliste unten.
// Exit-Code 1 bei jeder Abweichung. Fehlt Laufwerk E:, wird nur gegen data/WeltTiefe.json geprueft (mit Warnung).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const SRC = path.resolve(__dirname, '../../Projekt');
const DLC = 'E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/parallax_Resource_Pack/material/parallaxes';
const ZIEL = path.join(SRC, 'img/parallaxes');
const GRUNDLISTE = ['ShadowClouds', 'Smog', 'SunLight_T', 'SunLightThin_LT', 'IrisOut'];   // ohne SunLightWide_LT (keine Kapellen, Nachbesserung 1)

const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
function liste() {
  const f = path.join(SRC, 'data/WeltTiefe.json');
  if (!fs.existsSync(f)) return { namen: GRUNDLISTE, soll: {} };
  const j = JSON.parse(fs.readFileSync(f, 'utf8'));
  return { namen: Object.keys(j.bilder || {}), soll: j.bilder || {} };
}

function kopieren() {
  const fehler = [], kopiert = [];
  if (!fs.existsSync(DLC)) { console.log('WARNUNG: DLC-Ordner fehlt (Laufwerk E:?), nichts kopiert.'); return { fehler, kopiert }; }
  const { namen } = liste();
  for (const n of new Set([...GRUNDLISTE, ...namen])) {
    const ziel = path.join(ZIEL, n + '.png'), quelle = path.join(DLC, n + '.png');
    if (fs.existsSync(ziel)) continue;
    if (!fs.existsSync(quelle)) { fehler.push(`${n}.png: kein Original im Parallax Resource Pack`); continue; }
    fs.mkdirSync(ZIEL, { recursive: true });
    fs.copyFileSync(quelle, ziel, fs.constants.COPYFILE_EXCL);   // byte-gleiche Kopie, ueberschreibt nie
    kopiert.push({ datei: n + '.png', groesse: fs.statSync(ziel).size });
  }
  for (const c of kopiert) console.log(`kopiert  img/parallaxes/${c.datei.padEnd(24)} ${c.groesse} Bytes`);
  console.log(`${kopiert.length} Bilder kopiert.`);
  for (const f of fehler) console.log('FEHLER: ' + f);
  return { fehler, kopiert };
}

// Rueckgabe { fehler[], warnungen[], dateien[] }
function pruefe({ leise = false } = {}) {
  const fehler = [], warnungen = [], dateien = [];
  const { namen, soll } = liste();
  const dlcDa = fs.existsSync(DLC);
  if (!dlcDa) warnungen.push('DLC-Ordner fehlt (Laufwerk E:?): Herkunft nicht gegen das Original geprueft');
  for (const n of namen) {
    const p = path.join(ZIEL, n + '.png');
    if (!fs.existsSync(p)) { fehler.push(`img/parallaxes/${n}.png fehlt (node Werkzeuge/build/bild_dateien.cjs --kopieren)`); continue; }
    const ist = sha(p);
    if (soll[n] && soll[n] !== ist) fehler.push(`img/parallaxes/${n}.png: SHA-256 passt nicht zu data/WeltTiefe.json`);
    let herkunft = '-';
    if (dlcDa) {
      const o = path.join(DLC, n + '.png');
      if (!fs.existsSync(o)) fehler.push(`img/parallaxes/${n}.png: kein Original im Parallax Resource Pack`);
      else if (sha(o) !== ist) fehler.push(`img/parallaxes/${n}.png: nicht byte-gleich mit dem DLC-Original`);
      else herkunft = 'Parallax Resource Pack';
    }
    dateien.push({ datei: `img/parallaxes/${n}.png`, groesse: fs.statSync(p).size, sha: ist, herkunft });
  }
  if (!leise) {
    for (const d of dateien) console.log(`${d.datei.padEnd(36)} ${String(d.groesse).padStart(7)}  ${d.sha.slice(0, 16)}  ${d.herkunft}`);
    console.log(`${dateien.length} Bilder geprueft, ${fehler.length} Fehler.`);
    for (const w of warnungen) console.log('WARNUNG: ' + w);
    for (const f of fehler) console.log('FEHLER: ' + f);
  }
  return { fehler, warnungen, dateien };
}

module.exports = { pruefe, kopieren, DLC, GRUNDLISTE };

if (require.main === module) {
  const arg = process.argv[2];
  if (arg === '--kopieren') { const r = kopieren(); process.exit(r.fehler.length ? 1 : 0); }
  else if (arg === '--pruefen') { const r = pruefe(); process.exit(r.fehler.length ? 1 : 0); }
  else { console.log('Aufruf: node bild_dateien.cjs --kopieren | --pruefen'); process.exit(2); }
}
