// Packt das Spiel in EINE HTML-Datei (Browser und Handy, ohne Server). Kartendaten gepackt (gzip), grosse Bilder als JPEG.
// Aufruf: node build_single.js <out.html> [Titel]
// Vorlage: "Das Haus am Moor"/Werkzeuge/house/build_single.js (Ladekreis- und $-Dateinamen-Korrekturen uebernommen)
const fs = require('fs');
const path = require('path');
const os = require('os');
const zlib = require('zlib');
const { execFileSync } = require('child_process');
const { collect, SRC } = require('./assets');
const OUT = process.argv[2];
const TITLE = process.argv[3] || 'Open-World-RPG';
if (!OUT) throw new Error('Zieldatei fehlt');
const rd = (rel, enc) => fs.readFileSync(path.join(SRC, rel), enc);
const safeScript = code => code.replace(/<\/script/gi, '<\\/script');
const A = collect();

// ---------- Daten (Karten gepackt) ----------
const data = {}, packed = {};
for (const f of A.data) {
  const txt = rd('data/' + f, 'utf8');
  if (/^Map\d{3}\.json$/.test(f) && txt.length > 20000) packed[f] = zlib.gzipSync(Buffer.from(txt), { level: 9 }).toString('base64');
  else data[f] = txt;
}
// ---------- Bilder (WebP: Kacheln/Figuren verlustfrei, grosse Bilder leicht komprimiert) ----------
const CACHE = path.join(__dirname, '.cache'); fs.mkdirSync(CACHE, { recursive: true });
function convert(rel, ext, args) {
  const file = path.join(SRC, rel), st = fs.statSync(file);
  const out = path.join(CACHE, rel.replace(/[\/]/g, '_') + '.' + st.size + '.' + Math.floor(st.mtimeMs) + '.' + args.join('').replace(/[^a-z0-9]/gi, '') + ext);
  if (!fs.existsSync(out)) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', file, ...args, out]);
  return fs.readFileSync(out);
}
const img = {};
const LOSSY = /img\/(battlebacks1|battlebacks2|animations|titles1|titles2|enemies|parallaxes|pictures)\//, LOSSLESS = /img\/(tilesets|characters|faces)\//;
for (const rel of A.img) {
  let uri;
  try {
    if (LOSSY.test(rel)) uri = 'data:image/webp;base64,' + convert(rel, '.webp', ['-c:v', 'libwebp', '-quality', '80']).toString('base64');
    else if (LOSSLESS.test(rel)) uri = 'data:image/webp;base64,' + convert(rel, '.webp', ['-c:v', 'libwebp', '-lossless', '1', '-compression_level', '6']).toString('base64');
  } catch (e) { console.log('Umwandlung fehlgeschlagen, PNG bleibt:', rel); }
  if (!uri) uri = 'data:image/png;base64,' + fs.readFileSync(path.join(SRC, rel)).toString('base64');
  img[rel.replace(/[^\/]+(?=\.png$)/, n => encodeURIComponent(n))] = uri;
}
// ---------- Klaenge (nur .m4a; Musik mit 64 kbit/s) ----------
const audio = {}, missing = [];
for (const [folder, names] of Object.entries(A.audio)) for (const n of names) {
  const rel = 'audio/' + folder + '/' + n + '.m4a';
  if (!fs.existsSync(path.join(SRC, rel))) { missing.push(rel); continue; }
  const buf = folder === 'bgm' || folder === 'bgs' || folder === 'me' ? convert(rel, '.m4a', ['-map_metadata', '0', '-c:a', 'aac', '-b:a', '64k']) : fs.readFileSync(path.join(SRC, rel));
  audio['audio/' + folder + '/' + encodeURIComponent(n) + '.m4a'] = buf.toString('base64');
}
// ---------- Seite ----------
const font = rd('fonts/mplus-1m-regular.ttf').toString('base64');
const fflate = fs.readFileSync('C:/Claude/Referat/.erstellung/node_modules/fflate/umd/index.js', 'utf8');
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
parts.push(`<script>\n${safeScript(fflate)}\n</script>\n`);
for (const f of engine) parts.push(`<script>\n${safeScript(rd(f, 'utf8'))}\n</script>\n`);
parts.push(`<script>\nwindow.__EMBED = ${safeScript(JSON.stringify({ data, packed, img, audio }))};\n</script>\n`);
parts.push(`<script>\n${patch}\n</script>\n`);
parts.push(`<script>\nvar $plugins = ${safeScript(JSON.stringify(A.plugins))};\nPluginManager.setup($plugins);\n</script>\n`);
for (const p of A.plugins) parts.push(`<script>\n${safeScript(rd(`js/plugins/${p.name}.js`, 'utf8'))}\n</script>\n`);
parts.push(`<script>\n${afterPlugins}\n</script>\n`);
parts.push(`<script>\nwindow.onload = function() { SceneManager.run(Scene_Boot); };\n</script>\n</body>\n</html>\n`);
fs.writeFileSync(OUT, parts.join(''));

const mb = n => (n / 1048576).toFixed(1) + ' MB';
const sz = o => Object.values(o).reduce((a, v) => a + v.length, 0);
console.log('Datei:', OUT, mb(fs.statSync(OUT).size));
console.log(`Daten ${Object.keys(data).length} (${mb(sz(data))}), Karten gepackt ${Object.keys(packed).length} (${mb(sz(packed))}), Bilder ${Object.keys(img).length} (${mb(sz(img))}), Klänge ${Object.keys(audio).length} (${mb(sz(audio))})`);
console.log('Plugins:', A.plugins.map(p => p.name).join(', '));
if (missing.length) console.log('FEHLEN:', missing.join(', '));
