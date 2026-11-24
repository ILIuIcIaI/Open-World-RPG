// Baut die interaktive Karte als eine einzige HTML-Datei: viewer.html + Spieldaten + alle Bilder (WebP, eingebettet).
// Aufruf: node assemble.cjs <out.html>   (vorher: node render_all.cjs)
const fs = require('fs');
const path = require('path');
const out = process.argv[2] || path.join(__dirname, '../../Builds/Open-World-RPG-Karte.html');
const data = require('./extract.cjs');
const dir = path.join(__dirname, '../../Builds/karte-cache/img');
const img = {};
for (const f of fs.readdirSync(dir).sort()) if (f.endsWith('.webp')) img[f.slice(0, -5)] = fs.readFileSync(path.join(dir, f)).toString('base64');
// Pruefen: jedes Bild, das die Karte braucht, ist da
const need = ['overview', ...Array.from({ length: 25 }, (_, i) => 'w' + i), ...data.towns.map(t => 'town_' + t.name.replace(/[^A-Za-z]/g, '')),
  ...Object.keys(data.maps).map(id => 'map' + id)];
const missing = need.filter(n => !img[n]);
if (missing.length) { console.error('Fehlende Bilder:', missing.join(', ')); process.exit(1); }
let html = fs.readFileSync(path.join(__dirname, 'viewer.html'), 'utf8');
const json = s => JSON.stringify(s).replace(/</g, '\u003c');
html = html.replace('/*__DATA__*/null', () => json(data)).replace('/*__IMG__*/null', () => json(img));
fs.writeFileSync(out, html);
console.log('Karte:', out, (fs.statSync(out).size / 1e6).toFixed(1), 'MB,', Object.keys(img).length, 'Bilder');
