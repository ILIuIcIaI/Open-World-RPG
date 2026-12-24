// Klangdateien des Spiels: nur Originale aus dem RPG Maker MV, unveraendert (byte-gleich).
// Erlaubte Quellen: Standard-RTP (NewData/audio, = Projekt/audio) und dlc/BaseResource/audio. Sonst nichts.
//
//   node klang_dateien.cjs --kopieren   fehlende benutzte Dateien (.ogg und .m4a) ins Projekt kopieren
//   node klang_dateien.cjs --pruefen    jede Datei in Projekt/audio per SHA-256 gegen ihr Original pruefen
//
// "Benutzt" heisst: in assets.collect().audio (Karten, Ereignisse, Datenbank, System und data/WeltKlang.json).
// Exit-Code 1 bei jeder Abweichung. Fehlt Laufwerk E:, gibt es nur eine Warnung (dann ist keine Pruefung moeglich).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { collect, SRC } = require('./assets.js');

const MV = 'E:/SteamLibrary/steamapps/common/RPG Maker MV';
const QUELLEN = [
  { name: 'RTP', dir: path.join(MV, 'NewData/audio') },
  { name: 'BaseResource', dir: path.join(MV, 'dlc/BaseResource/audio') }
];
const ORDNER = ['bgm', 'bgs', 'me', 'se'];
const ENDUNGEN = ['.ogg', '.m4a'];
const ZIEL = path.join(SRC, 'audio');

const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const mib = n => (n / 1048576).toFixed(1) + ' MiB';
const quellenDa = () => QUELLEN.every(q => fs.existsSync(q.dir));

// benutzte Namen je Ordner
function benutzt() {
  const a = collect().audio, out = {};
  for (const k of ORDNER) out[k] = [...(a[k] || [])].sort();
  return out;
}

// Original zu einer Datei suchen: erst RTP, dann BaseResource
function original(ordner, datei) {
  for (const q of QUELLEN) { const f = path.join(q.dir, ordner, datei); if (fs.existsSync(f)) return { quelle: q.name, pfad: f }; }
  return null;
}

function kopieren() {
  const fehler = [], kopiert = [];
  if (!quellenDa()) { console.log('WARNUNG: Quellordner fehlen (Laufwerk E:?), nichts kopiert.'); return { fehler, kopiert }; }
  const u = benutzt();
  for (const k of ORDNER) for (const n of u[k]) {
    if (/^2000_/.test(n)) { fehler.push(`${k}/${n}: Namen mit 2000_ sind nicht erlaubt`); continue; }
    for (const e of ENDUNGEN) {
      const ziel = path.join(ZIEL, k, n + e);
      if (fs.existsSync(ziel)) continue;
      const o = original(k, n + e);
      if (!o) { fehler.push(`${k}/${n}${e}: kein Original in RTP oder BaseResource`); continue; }
      fs.mkdirSync(path.dirname(ziel), { recursive: true });
      fs.copyFileSync(o.pfad, ziel, fs.constants.COPYFILE_EXCL);   // byte-gleiche Kopie, ueberschreibt nie
      kopiert.push({ datei: `${k}/${n}${e}`, quelle: o.quelle, groesse: fs.statSync(ziel).size });
    }
  }
  for (const c of kopiert) console.log(`kopiert  ${c.datei.padEnd(42)} ${c.quelle.padEnd(13)} ${mib(c.groesse)}`);
  console.log(`${kopiert.length} Dateien kopiert (${mib(kopiert.reduce((s, c) => s + c.groesse, 0))}).`);
  for (const f of fehler) console.log('FEHLER: ' + f);
  return { fehler, kopiert };
}

// Prueft alle Dateien in Projekt/audio. Rueckgabe { fehler[], warnungen[], dateien[] }; leise = keine Tabelle
function pruefe({ leise = false } = {}) {
  const fehler = [], warnungen = [], dateien = [];
  const u = benutzt();
  // 1. jede benutzte Datei ist da
  for (const k of ORDNER) for (const n of u[k]) {
    if (/^2000_/.test(n)) fehler.push(`${k}/${n}: Namen mit 2000_ sind nicht erlaubt`);
    for (const e of ENDUNGEN) if (!fs.existsSync(path.join(ZIEL, k, n + e))) fehler.push(`${k}/${n}${e} fehlt in Projekt/audio`);
  }
  if (!quellenDa()) {
    warnungen.push('Quellordner fehlen (Laufwerk E:?): Herkunft nicht geprueft');
  } else {
    // 2. jede Datei in Projekt/audio ist byte-gleich mit ihrem Original
    for (const k of ORDNER) {
      const dir = path.join(ZIEL, k); if (!fs.existsSync(dir)) continue;
      const benutzteNamen = new Set(u[k]);
      for (const f of fs.readdirSync(dir).sort()) {
        const p = path.join(dir, f); if (!fs.statSync(p).isFile()) continue;
        const name = f.replace(/\.(ogg|m4a)$/, '');
        const h = sha(p), groesse = fs.statSync(p).size;
        let treffer = null;
        for (const q of QUELLEN) { const o = path.join(q.dir, k, f); if (fs.existsSync(o) && sha(o) === h) { treffer = q.name; break; } }
        if (!treffer) { fehler.push(`${k}/${f}: keinem Original gleich (SHA-256 ${h.slice(0, 12)})`); continue; }
        const istBenutzt = benutzteNamen.has(name);
        if (treffer === 'BaseResource' && !istBenutzt) warnungen.push(`${k}/${f}: aus BaseResource kopiert, aber nicht mehr benutzt (entfernen)`);
        dateien.push({ datei: `${k}/${f}`, quelle: treffer, sha: h, groesse, benutzt: istBenutzt });
      }
    }
  }
  if (!leise) {
    const ben = dateien.filter(d => d.benutzt);
    for (const d of ben) console.log(`${d.datei.padEnd(42)} ${d.quelle.padEnd(13)} ${d.sha.slice(0, 16)}  ${mib(d.groesse)}`);
    const br = dateien.filter(d => d.quelle === 'BaseResource');
    console.log(`Geprueft: ${dateien.length} Dateien (${mib(dateien.reduce((s, d) => s + d.groesse, 0))}), davon benutzt ${ben.length} (${mib(ben.reduce((s, d) => s + d.groesse, 0))}), aus BaseResource ${br.length} (${mib(br.reduce((s, d) => s + d.groesse, 0))}).`);
    for (const w of warnungen) console.log('WARNUNG: ' + w);
    for (const f of fehler) console.log('FEHLER: ' + f);
    console.log(fehler.length ? `ABWEICHUNGEN: ${fehler.length}` : 'Alle Klangdateien sind byte-gleich mit ihren Originalen.');
  }
  return { fehler, warnungen, dateien };
}

module.exports = { pruefe, kopieren, benutzt, QUELLEN };

if (require.main === module) {
  const arg = process.argv[2];
  if (arg === '--kopieren') { const r = kopieren(); const p = pruefe(); process.exit(r.fehler.length || p.fehler.length ? 1 : 0); }
  else if (arg === '--pruefen') { const p = pruefe(); process.exit(p.fehler.length ? 1 : 0); }
  else { console.log('Aufruf: node klang_dateien.cjs --kopieren | --pruefen'); process.exit(2); }
}
