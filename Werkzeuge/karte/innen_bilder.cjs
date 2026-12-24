// Raumbilder aller Innenraeume (Karten 26-299) und ein Kontaktbogen je Ort, gezeichnet mit dem Original-Tilemap-Code
// des RPG Maker MV (renderer.cjs, stummer Headless-Chrome). Update v0.2 Punkt 4 (plan-schiedsrichter-innen.md 10).
// Aufruf: node innen_bilder.cjs <ordner> [--nur 31,64] [--port 8466] [--cdp 9346] [--skala 0.5] [--ohne-raeume]
//   <ordner>/raum_<id>.png      jeder Raum in Originalgroesse (48 px je Feld)
//   <ordner>/bogen_<Ort>.png    alle Raeume eines Ortes verkleinert nebeneinander, mit Namen
const fs = require('fs');
const path = require('path');
const { start, PROJ } = require('./renderer.cjs');

const args = process.argv.slice(2);
const out = args[0];
if (!out || out.startsWith('--')) { console.log('Aufruf: node innen_bilder.cjs <ordner> [--nur 31,64] [--port 8466] [--cdp 9346] [--skala 0.5]'); process.exit(1); }
const opt = (n, d) => { const i = args.indexOf(n); return i > 0 ? args[i + 1] : d; };
const nur = opt('--nur', null) ? new Set(opt('--nur').split(',').map(Number)) : null;
const PORT = +opt('--port', 8466), CDP = +opt('--cdp', 9346), SKALA = +opt('--skala', 0.5), ohneRaeume = args.includes('--ohne-raeume');
fs.mkdirSync(out, { recursive: true });

const infos = JSON.parse(fs.readFileSync(path.join(PROJ, 'data/MapInfos.json'), 'utf8')).filter(m => m && m.id >= 26 && m.id < 300 && (!nur || nur.has(m.id)));
const karte = id => JSON.parse(fs.readFileSync(path.join(PROJ, 'data', `Map${String(id).padStart(3, '0')}.json`), 'utf8'));
const toBuf = d => Buffer.from(d.slice(d.indexOf(',') + 1), 'base64');

(async () => {
  const r = await start({ port: PORT, cdp: CDP });
  try {
    // WebP aus KARTE.region im Browser in PNG umwandeln (verlustfrei genug fuers Ansehen, PNG fuer alle Bildbetrachter)
    await r.ev(`window.__png = async function(d) { const im = new Image(); await new Promise(function(res) { im.onload = res; im.src = d; });
      const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); return c.toDataURL('image/png'); }; true`);
    const proOrt = {};
    for (const inf of infos) {
      const m = karte(inf.id);
      const d = await r.ev(`(async function(){ return await window.__png(await KARTE.region(${inf.id}, 0, 0, ${m.width}, ${m.height}, 1, 1)); })()`);
      if (!ohneRaeume) fs.writeFileSync(path.join(out, `raum_${inf.id}.png`), toBuf(d));
      const ort = inf.name.split(':')[0];
      (proOrt[ort] = proOrt[ort] || []).push({ id: inf.id, name: inf.name.slice(ort.length + 2), w: m.width, h: m.height, d });
    }
    // Kontaktbogen je Ort: Raeume in Reihen, jede Reihe hoechstens 1900 px breit
    for (const [ort, raeume] of Object.entries(proOrt)) {
      const S = SKALA, rand = 8, kopf = 22, maxB = 1900;
      const lagen = []; let x = rand, y = rand, zeileH = 0, breite = 0;
      for (const rm of raeume) {
        const w = Math.round(rm.w * 48 * S), h = Math.round(rm.h * 48 * S);
        if (x + w + rand > maxB && x > rand) { x = rand; y += zeileH + kopf + rand; zeileH = 0; }
        lagen.push({ ...rm, x, y, bw: w, bh: h }); x += w + rand; zeileH = Math.max(zeileH, h); breite = Math.max(breite, x);
      }
      const hoehe = y + zeileH + kopf + rand;
      const bild = await r.ev(`(async function(){
        const L = ${JSON.stringify(lagen.map(l => ({ id: l.id, name: l.name, x: l.x, y: l.y, bw: l.bw, bh: l.bh })))}, D = window.__bogenDaten;
        const c = document.createElement('canvas'); c.width = ${breite}; c.height = ${hoehe}; const g = c.getContext('2d');
        g.fillStyle = '#202020'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
        for (const l of L) { const im = new Image(); await new Promise(function(res) { im.onload = res; im.src = D[l.id]; });
          g.fillStyle = '#ffffff'; g.font = '15px sans-serif'; g.fillText(l.id + ' ' + l.name, l.x, l.y + 15); g.drawImage(im, l.x, l.y + ${kopf}, l.bw, l.bh); }
        return c.toDataURL('image/png'); })()`.replace('window.__bogenDaten', JSON.stringify(Object.fromEntries(raeume.map(rm => [rm.id, rm.d])))));
      fs.writeFileSync(path.join(out, `bogen_${ort.replace(/[^\wäöüÄÖÜß-]+/g, '_')}.png`), toBuf(bild));
      console.log(`${ort}: ${raeume.length} Räume`);
    }
    if (r.errors.length) console.log('Seitenfehler:', r.errors.slice(0, 5).join('\n'));
  } finally { r.close(); }
})().catch(e => { console.error('Fehler:', e.message); process.exit(1); });
