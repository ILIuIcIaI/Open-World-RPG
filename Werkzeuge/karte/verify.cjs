// Vollstaendigkeit: Jedes Ereignis jeder Karte steckt in den Kartendaten, jedes Ziel und jedes Bild ist vorhanden.
// Aufruf: node verify.cjs
const fs = require('fs'); const path = require('path');
const PROJ = path.resolve(__dirname, '../../Projekt');
const data = require('./extract.cjs');
const K = 200, R = 12;
const infos = JSON.parse(fs.readFileSync(path.join(PROJ, 'data/MapInfos.json'), 'utf8')).filter(Boolean);
const problems = []; let total = 0, inMargin = 0;
const worldKey = new Set(data.worldEvents.map(e => `${e.x},${e.y},${e.n}`));
for (const inf of infos) {
  const m = JSON.parse(fs.readFileSync(path.join(PROJ, 'data', `Map${String(inf.id).padStart(3, '0')}.json`), 'utf8'));
  for (const ev of m.events) {
    if (!ev || /^Deko:/.test(ev.name)) continue; total++;   // Deko (Innenraeume v0.2): absichtlich ohne Marker, im Kartenbild sichtbar
    if (inf.id <= 25) {
      const cx = (inf.id - 1) % 5, cy = Math.floor((inf.id - 1) / 5), wx = cx * K + ev.x - R, wy = cy * K + ev.y - R;
      const core = ev.x >= R && ev.x < R + K && ev.y >= R && ev.y < R + K;
      if (!core) inMargin++;
      if (!worldKey.has(`${wx},${wy},${ev.name}`)) problems.push(`Welt ${inf.id} Ereignis ${ev.id} „${ev.name}“ (${wx},${wy}) fehlt${core ? '' : ' (Rand ohne Gegenstück im Nachbarkern)'}`);
    } else {
      const sm = data.maps[inf.id];
      if (!sm) { problems.push(`Karte ${inf.id} fehlt`); continue; }
      const o = sm.events.find(e => e.id === ev.id);
      if (!o) problems.push(`Karte ${inf.id} Ereignis ${ev.id} fehlt`);
      else if (o.pages.length !== ev.pages.length) problems.push(`Karte ${inf.id} Ereignis ${ev.id}: Seitenzahl`);
      else ev.pages.forEach((p, i) => { const real = p.list.filter(c => c.code !== 0).length; if (real && !o.pages[i].lines.length) problems.push(`Karte ${inf.id} Ereignis ${ev.id} Seite ${i + 1} leer übersetzt`); });
    }
  }
}
// Ziele
const all = [...data.worldEvents.map(e => ({ e, where: 'Welt' })), ...Object.values(data.maps).flatMap(m => m.events.map(e => ({ e, where: m.full })))];
for (const { e, where } of all) for (const p of e.pages) for (const l of p.lines) if (l[1] === 'go' && l[2].to && l[2].to.map && !data.maps[l[2].to.map]) problems.push(`${where}: Ziel ${l[2].to.map} fehlt`);
// Bilder
const img = new Set(fs.readdirSync(path.join(__dirname, '../../Builds/karte-cache/img')).map(f => f.replace('.webp', '')));
for (const m of Object.values(data.maps)) if (!img.has('map' + m.id)) problems.push('Bild fehlt: map' + m.id);
for (const t of data.towns) if (!img.has('town_' + t.name.replace(/[^A-Za-z]/g, ''))) problems.push('Bild fehlt: ' + t.name);
for (const e of data.worldEvents) if (!e.town && !['enemy', 'animal'].includes(e.k) && !img.has(`crop_${e.x}_${e.y}`)) problems.push(`Nahaufnahme fehlt: ${e.n} ${e.x},${e.y}`);
const subEv = Object.values(data.maps).reduce((s, m) => s + m.events.length, 0);
console.log(`Ereignisse in den Spieldaten: ${total} (davon ${inMargin} doppelt im Rand der Welt-Teilkarten)`);
console.log(`In der Karte: ${data.worldEvents.length} in der Welt + ${subEv} in ${Object.keys(data.maps).length} Innenräumen/Dungeons = ${data.worldEvents.length + subEv}`);
console.log(`Erwartet: ${total - inMargin}`);
console.log(problems.length ? 'PROBLEME:\n  ' + problems.slice(0, 40).join('\n  ') : 'Keine Probleme: alles vollständig.');
process.exit(problems.length ? 1 : 0);
