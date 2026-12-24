// Packt das Spiel in EINE HTML-Datei (Browser und Handy, ohne Server). Kartendaten gepackt (gzip), Bilder als WebP oder PNG.
// Klaenge werden unveraendert eingebettet (Original-.m4a aus Projekt/audio, keine Neukodierung, Loop-Tags bleiben).
// KLANG=kompakt: BGM, BGS und ME aus dlc/BaseResource_Compressed, falls vorhanden (kleinere Handy-Fassung).
//   Vom Nutzer am 13.12.2026 freigegeben: Jeder Release bekommt beide Fassungen (kompakt und Originalklang).
// Aufruf: node build_single.js <out.html> [Titel]      (fehlt ein Klang, ein benutztes Bild oder data/WeltKlang.json, bricht der Build mit FEHLEN ab)
// Vorlage: "Das Haus am Moor"/Werkzeuge/house/build_single.js (Ladekreis- und $-Dateinamen-Korrekturen uebernommen)
const fs = require('fs');
const path = require('path');
const os = require('os');
const zlib = require('zlib');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
const { collect, SRC } = require('./assets');
const NAME = JSON.parse(fs.readFileSync(path.join(__dirname, '../spielname.json'), 'utf8')); const OUT = process.argv[2] || path.join(__dirname, '../../Builds', `${NAME.dateiname}-${NAME.version}.html`);   // Spielname und Standard-Ausgabename: Werkzeuge/spielname.json
const TITLE = process.argv[3] || NAME.titel;
if (!OUT) throw new Error('Zieldatei fehlt');
const rd = (rel, enc) => fs.readFileSync(path.join(SRC, rel), enc);
const safeScript = code => code.replace(/<\/script/gi, '<\\/script');
const A = collect();
if (A.fehlen.length) { console.log('FEHLEN:', A.fehlen.join(', ')); if (A.fehlen.hinweis) console.log(A.fehlen.hinweis); process.exit(1); }

// ---------- Daten (Karten gepackt) ----------
const data = {}, packed = {};
for (const f of A.data) {
  const txt = rd('data/' + f, 'utf8');
  if (/^Map\d{3}\.json$/.test(f) && txt.length > 20000) packed[f] = zlib.gzipSync(Buffer.from(txt), { level: 9 }).toString('base64');
  else data[f] = txt;
}
// ---------- Bilder (WebP: Kacheln, Figuren, Gegner und Bilder verlustfrei, grosse Hintergruende leicht komprimiert) ----------
// Verlustfrei auch pictures (Markierung der Weltkarte: verlustbehaftet war ihr Rand dunkler) und enemies (Gegner mit Transparenz,
// verlustbehaftet nur 27-33 dB). Ist das WebP nicht kleiner als das PNG, bleibt das PNG unveraendert (Restliste, 15.12.2026).
const CACHE = path.join(__dirname, '.cache'); fs.mkdirSync(CACHE, { recursive: true });
function convert(rel, ext, args) {
  const file = path.join(SRC, rel), st = fs.statSync(file);
  const out = path.join(CACHE, rel.replace(/[\/]/g, '_') + '.' + st.size + '.' + Math.floor(st.mtimeMs) + '.' + args.join('').replace(/[^a-z0-9]/gi, '') + ext);
  // Erst unter eigenem Namen schreiben, dann umbenennen. Sonst liest ein zweiter Build, der gleichzeitig laeuft, das noch leere Bild
  // (24.12.2026: Bild "Markierung" der Weltkarte mit 0 Bytes in der Handy-HTML). Nur ein vollstaendiges WebP zaehlt.
  const ganz = f => { if (!fs.existsSync(f)) return null; const b = fs.readFileSync(f); return b.length > 12 && b.toString('latin1', 0, 4) === 'RIFF' && b.readUInt32LE(4) + 8 === b.length ? b : null; };
  const fertig = ganz(out); if (fertig) return fertig;
  const halb = path.join(CACHE, `halb_${process.pid}_${path.basename(out)}`);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', file, ...args, halb]);
  const buf = ganz(halb); if (!buf) throw new Error('WebP unvollstaendig: ' + rel);
  try { fs.renameSync(halb, out); } catch (e) { fs.rmSync(halb, { force: true }); }   // ein anderer Build war schneller: sein Bild ist gleich
  return buf;
}
const img = {}, bildArt = { verlustbehaftet: 0, verlustfrei: 0, png: 0 };
// Bilder der Tiefe (data/WeltTiefe.json, Parallax Resource Pack) bleiben unveraendert: byte-gleiches PNG, keine Umwandlung
const UNVERAENDERT = new Set(fs.existsSync(path.join(SRC, 'data/WeltTiefe.json')) ? Object.keys(JSON.parse(rd('data/WeltTiefe.json', 'utf8')).bilder || {}).map(n => 'img/parallaxes/' + n + '.png') : []);
// Parallaxen: verlustbehaftet nur die beiden grossen Abgrund-Hintergruende DarkSpace1/2, alle anderen (der Sternenhimmel StarlitSky
// im Traum) verlustfrei. Bis Nachbesserung 1 (23.12.2026) galt verlustbehaftet fuer alle Parallaxen, StarlitSky kam entgegen der Doku mit q80.
const LOSSY = /img\/(battlebacks1|battlebacks2|animations|titles1|titles2)\/|img\/parallaxes\/DarkSpace[12]\.png$/;
const LOSSLESS = /img\/(tilesets|characters|faces|enemies|sv_enemies|sv_actors|pictures|parallaxes)\//;   // sv_*: Seitenansicht (v0.2 Punkt 6), wie enemies verlustfrei
for (const rel of A.img) {
  const png = fs.readFileSync(path.join(SRC, rel));
  let uri, art = 'png';
  try {
    let webp = null;
    if (UNVERAENDERT.has(rel)) { /* PNG bleibt */ }
    else if (LOSSY.test(rel)) { webp = convert(rel, '.webp', ['-c:v', 'libwebp', '-quality', '80']); art = 'verlustbehaftet'; }
    else if (LOSSLESS.test(rel)) { webp = convert(rel, '.webp', ['-c:v', 'libwebp', '-lossless', '1', '-compression_level', '6']); art = 'verlustfrei'; }
    if (webp && webp.length < png.length) uri = 'data:image/webp;base64,' + webp.toString('base64'); else art = 'png';
  } catch (e) { console.log('Umwandlung fehlgeschlagen, PNG bleibt:', rel); art = 'png'; }
  if (!uri) uri = 'data:image/png;base64,' + png.toString('base64');
  bildArt[art]++;
  img[rel.replace(/[^\/]+(?=\.png$)/, n => encodeURIComponent(n))] = uri;
}
// ---------- Klaenge: unveraendert eingebettet (nur .m4a) ----------
const KOMPAKT = process.env.KLANG === 'kompakt';
const COMPRESSED = 'E:/SteamLibrary/steamapps/common/RPG Maker MV/dlc/BaseResource_Compressed/audio';
const audio = {}, missing = [], herkunft = [];
for (const [folder, names] of Object.entries(A.audio)) for (const n of names) {
  const rel = 'audio/' + folder + '/' + n + '.m4a';
  let datei = path.join(SRC, rel);
  if (KOMPAKT && folder !== 'se') {
    const k = path.join(COMPRESSED, folder, n + '.m4a');
    if (fs.existsSync(k)) datei = k; else console.log('Hinweis: keine komprimierte Fassung, Original bleibt:', rel);
  }
  if (!fs.existsSync(datei)) { missing.push(rel); continue; }
  const buf = fs.readFileSync(datei);
  audio['audio/' + folder + '/' + encodeURIComponent(n) + '.m4a'] = buf.toString('base64');
  herkunft.push({ rel, datei, sha: crypto.createHash('sha256').update(buf).digest('hex').slice(0, 16), groesse: buf.length });
}
if (missing.length) { console.log('FEHLEN:', missing.join(', ')); process.exit(1); }
console.log('Klang-Herkunft (unveraendert eingebettet' + (KOMPAKT ? ', KLANG=kompakt' : '') + '):');
for (const h of herkunft) console.log(`  ${h.rel.padEnd(44)} ${h.sha}  ${(h.groesse / 1048576).toFixed(2).padStart(6)} MiB  ${h.datei}`);
// ---------- Seite ----------
const font = rd('fonts/mplus-1m-regular.ttf').toString('base64');
// fflate (entpackt die Karten im Browser): liegt im Repo unter vendor/ (MIT, siehe vendor/fflate-LICENSE.txt),
// byte-gleich mit der Fassung in der v0.1-HTML. Ein anderer Pfad geht per Umgebungsvariable FFLATE.
const FFLATE = process.env.FFLATE || path.join(__dirname, 'vendor', 'fflate.umd.js');
if (!fs.existsSync(FFLATE)) { console.log('FEHLEN: fflate nicht gefunden: ' + FFLATE + ' (Pfad mit FFLATE=... angeben)'); process.exit(1); }
const fflate = fs.readFileSync(FFLATE, 'utf8');
// Die MIT-Lizenz verlangt, dass ihr Text jeder Kopie beiliegt: er steht als Kommentar vor der Bibliothek in der HTML.
const fflateLizenz = (t => t.slice(t.indexOf('MIT License')).trim())(fs.readFileSync(path.join(__dirname, 'vendor', 'fflate-LICENSE.txt'), 'utf8').replace(/\r\n/g, '\n'));
if (!/^MIT License\n\nCopyright \(c\)/.test(fflateLizenz) || fflateLizenz.includes('*/')) { console.log('FEHLER: Lizenztext von fflate nicht erkannt'); process.exit(1); }
const engine = ['js/libs/pixi.js', 'js/libs/pixi-tilemap.js', 'js/libs/pixi-picture.js', 'js/libs/fpsmeter.js', 'js/libs/lz-string.js',
  'js/libs/iphone-inline-video.browser.js', 'js/rpg_core.js', 'js/rpg_managers.js', 'js/rpg_objects.js', 'js/rpg_scenes.js', 'js/rpg_sprites.js', 'js/rpg_windows.js'];
const patch = `
// Alles kommt aus der Datei selbst statt aus einzelnen Dateien (laeuft so ohne Server).
(function() {
    var E = window.__EMBED;
    function b64bytes(b64) { var bin = atob(b64), len = bin.length, bytes = new Uint8Array(len); for (var i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i); return bytes; }
    var cache = {};
    function text(src) {
        if (E.data[src] !== undefined) return E.data[src];
        if (E.packed[src] !== undefined) { if (!cache[src]) cache[src] = fflate.strFromU8(fflate.gunzipSync(b64bytes(E.packed[src]))); return cache[src]; }
        return undefined;
    }
    window.__embedText = text;
    DataManager.loadDataFile = function(name, src) {
        window[name] = null;
        var t = text(src);
        if (t === undefined) { DataManager._errorUrl = DataManager._errorUrl || ('data/' + src); return; }
        setTimeout(function() { window[name] = JSON.parse(t); DataManager.onLoad(window[name]); }, 0);
    };
    // Ladekreis (erscheint bei langsamem Laden): sonst fehlt das Bild und das Spiel bricht ab
    var _setLoadingImage = Graphics.setLoadingImage;
    Graphics.setLoadingImage = function(src) { _setLoadingImage.call(this, E.img[src] || src); };
    var _requestImage = Bitmap.prototype._requestImage;
    Bitmap.prototype._requestImage = function(url) {
        // MV entschluesselt den Pfad vorher (aus %24 wird wieder $), darum beide Schreibweisen pruefen
        var enc = url.replace(/[^\\/]+(?=\\.png$)/, function(n) { return encodeURIComponent(n); });
        return _requestImage.call(this, E.img[url] || E.img[enc] || url);
    };
    AudioManager.audioFileExt = function() { return '.m4a'; };
    AudioManager.shouldUseHtml5Audio = function() { return false; };
    WebAudio.prototype._load = function(url) {
        if (!WebAudio._context) return;
        var b64 = E.audio[url];
        if (!b64) { this._hasError = true; return; }
        var self = this;
        setTimeout(function() { self._onXhrLoad({ response: b64bytes(b64).buffer }); }, 0);
    };
    PluginManager.loadScript = function() { /* Plugins sind unten eingebettet */ };
    Utils.canReadGameFiles = function() { return true; };
})();
`;
const afterPlugins = `
// Nahtlose Welt: Nachbarkarten ebenfalls aus der Datei
if (window.WeltNahtlos) WeltNahtlos.fetchJson = function(src, onLoad, onError) {
    var t = window.__embedText(src);
    if (t === undefined) { onError(); return; }
    setTimeout(function() { onLoad(t); }, 0);
};
`;
const parts = [];
parts.push(`<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="theme-color" content="#000000">
<title>${TITLE}</title>
<style>
@font-face { font-family: GameFont; src: url(data:font/ttf;base64,${font}) format("truetype"); }
html, body { background: #000; color: #f3e6c8; height: 100%; margin: 0; overflow: hidden; overscroll-behavior: none; }
body { -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent; }
</style>
</head>
<body>
`);
parts.push(`<script>\n/*! fflate (https://github.com/101arrowz/fflate)\n${fflateLizenz}\n*/\n${safeScript(fflate)}\n</script>\n`);
for (const f of engine) parts.push(`<script>\n${safeScript(rd(f, 'utf8'))}\n</script>\n`);
parts.push(`<script>\nwindow.__EMBED = ${safeScript(JSON.stringify({ data, packed, img, audio }))};\n</script>\n`);
parts.push(`<script>\n${patch}\n</script>\n`);
parts.push(`<script>\nvar $plugins = ${safeScript(JSON.stringify(A.plugins))};\nPluginManager.setup($plugins);\n</script>\n`);
for (const p of A.plugins) parts.push(`<script>\n${safeScript(rd(`js/plugins/${p.name}.js`, 'utf8'))}\n</script>\n`);
parts.push(`<script>\n${afterPlugins}\n</script>\n`);
parts.push(`<script>\n${safeScript(fs.readFileSync(path.join(__dirname, 'WeltSkalierung.js'), 'utf8'))}\n</script>\n`);   // Bild füllt jedes Fenster, Touch-Tasten (nur Browser/Handy)
parts.push(`<script>\nwindow.onload = function() { SceneManager.run(Scene_Boot); };\n</script>\n</body>\n</html>\n`);
fs.writeFileSync(OUT, parts.join(''));

const mb = n => (n / 1048576).toFixed(1) + ' MB';
const sz = o => Object.values(o).reduce((a, v) => a + v.length, 0);
console.log('Datei:', OUT, mb(fs.statSync(OUT).size));
console.log(`Daten ${Object.keys(data).length} (${mb(sz(data))}), Karten gepackt ${Object.keys(packed).length} (${mb(sz(packed))}), Bilder ${Object.keys(img).length} (${mb(sz(img))}), Klänge ${Object.keys(audio).length} (${mb(sz(audio))})`);
console.log(`Bilder: ${bildArt.verlustbehaftet} WebP verlustbehaftet, ${bildArt.verlustfrei} WebP verlustfrei, ${bildArt.png} PNG unverändert.`);
console.log('Plugins:', A.plugins.map(p => p.name).join(', '));
console.log('Klänge: ' + herkunft.length + ' Dateien unverändert eingebettet' + (KOMPAKT ? ' (KLANG=kompakt)' : ' (Originale aus Projekt/audio)') + '.');
