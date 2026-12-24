// Vollstaendigkeit: Jedes Ereignis jeder Karte und jedes Kampfereignis jeder Truppe steckt in den Kartendaten,
// jedes Ziel und jedes Bild ist vorhanden. Die Suche findet jede Nachricht und jeden Auswahlpunkt beim richtigen Ereignis, auch ueber
// Zeilenumbrueche. Jede Textzeile der Allgemeinen Ereignisse („Zwischenszenen“) findet sie ebenso, und der angeklickte Treffer zeigt sie an.
// Aufruf: node verify.cjs [karte.html] [--gegenprobe]   (Bilder im Cache-Ordner, siehe cache.cjs / KARTE_CACHE)
//   karte.html     prueft die fertige Karte: Daten auf dem Stand der Spieldaten, Suche und Zwischenszenen in dieser Datei (sonst in viewer.html)
//   --gegenprobe   baut Fehler in eine Kopie der Kartendaten ein; die Pruefung der Zwischenszenen muss jeden melden
const fs = require('fs'); const path = require('path');
const PROJ = path.resolve(__dirname, '../../Projekt');
const data = require('./extract.cjs');
const { oeffne } = require('./viewer_node.cjs');
const K = 200, R = 12;
const infos = JSON.parse(fs.readFileSync(path.join(PROJ, 'data/MapInfos.json'), 'utf8')).filter(Boolean);
const problems = []; let total = 0, inMargin = 0;
const rufe = list => list.filter(c => c.code === 117).map(c => c.parameters[0]);   // Allgemeine Ereignisse, die eine Befehlsliste aufruft
const ereignisse = [];  // alle Ereignisse der Karte mit ihren Befehlslisten: { sel: wo in der Karte, listen, wo: fuer die Meldung }
const ausloeser = [];   // Ereignisse und Gegenstaende, die Allgemeine Ereignisse aufrufen: { klick: wo in der Karte, ces: welche, wo: fuer die Meldung }
const worldKey = new Set(data.worldEvents.map(e => `${e.x},${e.y},${e.n}`));
for (const inf of infos) {
  const m = JSON.parse(fs.readFileSync(path.join(PROJ, 'data', `Map${String(inf.id).padStart(3, '0')}.json`), 'utf8'));
  for (const ev of m.events) {
    if (!ev || /^Deko:/.test(ev.name)) continue; total++;   // Deko (Innenraeume v0.2): absichtlich ohne Marker, im Kartenbild sichtbar
    const ces = ev.pages.flatMap(p => rufe(p.list));
    const merke = (map, x, y) => {
      const sel = JSON.stringify({ map, id: ev.id, x, y }), wo = `Karte ${inf.id} Ereignis ${ev.id} „${ev.name}“`;
      ereignisse.push({ sel, listen: ev.pages.map(p => p.list), wo }); if (ces.length) ausloeser.push({ klick: ['sel', sel], ces, wo });
    };
    if (inf.id <= 25) {
      const cx = (inf.id - 1) % 5, cy = Math.floor((inf.id - 1) / 5), wx = cx * K + ev.x - R, wy = cy * K + ev.y - R;
      const core = ev.x >= R && ev.x < R + K && ev.y >= R && ev.y < R + K;
      if (core) merke(0, wx, wy); else inMargin++;
      if (!worldKey.has(`${wx},${wy},${ev.name}`)) problems.push(`Welt ${inf.id} Ereignis ${ev.id} „${ev.name}“ (${wx},${wy}) fehlt${core ? '' : ' (Rand ohne Gegenstück im Nachbarkern)'}`);
    } else {
      merke(inf.id, ev.x, ev.y);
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
// Kampfereignisse: jede Truppenseite mit Befehlen steckt uebersetzt in db.t[id].ev, mit jeder Textzeile und jeder Auswahl
const troops = JSON.parse(fs.readFileSync(path.join(PROJ, 'data/Troops.json'), 'utf8')).filter(Boolean);
let troopPages = 0, troopLines = 0;
for (const t of troops) {
  const pages = t.pages.map((p, i) => ({ p, i })).filter(({ p }) => p.list.some(c => c.code !== 0));
  if (!pages.length) continue;
  troopPages += pages.length;
  const ev = (data.db.t[t.id] && data.db.t[t.id].ev) || [];
  if (ev.length !== pages.length) problems.push(`Truppe ${t.id} „${t.name}“: ${pages.length} Kampfseiten, in der Karte ${ev.length}`);
  for (const { p, i } of pages) {
    const o = ev.find(e => e.p === i + 1);
    if (!o || !o.lines.length) { problems.push(`Truppe ${t.id} Seite ${i + 1} fehlt oder leer übersetzt`); continue; }
    const texts = new Set();
    for (const l of o.lines) { if (l[1] === 'msg') { if (l[2].who) texts.add(l[2].who); l[2].lines.forEach(s => texts.add(s)); } if (l[1] === 'choice') l[2].forEach(s => texts.add(s)); }
    for (const c of p.list) {
      const want = c.code === 401 ? [c.parameters[0]] : c.code === 102 ? c.parameters[0] : [];
      for (const s of want) {
        troopLines++;
        const m = c.code === 401 && s.match(/^\\C\[\d+\](.+?):\\C\[0\]$/);   // Sprecherzeile steht als Kopf der Nachricht
        if (!texts.has(s) && !(m && texts.has(m[1]))) problems.push(`Truppe ${t.id} Seite ${i + 1}: Text fehlt „${s}“`);
      }
    }
  }
}
// Allgemeine Ereignisse (Zwischenszenen): Jede Zeile wird gesucht, wie sie im Spiel steht, der Treffer angeklickt und die Zeile in der Szene
// nachgelesen. Jeder Ausloeser muss seine Szenen zeigen. Es laeuft der echte Code der Karte (viewer_node.cjs), das Soll kommt aus den Spieldaten.
const lies = f => JSON.parse(fs.readFileSync(path.join(PROJ, 'data', f), 'utf8'));
const sys = lies('System.json'), actors = lies('Actors.json');
const commons = lies('CommonEvents.json').filter(ce => ce && ce.list.some(c => c.code !== 0));
const wirkung = x => x ? x.effects.filter(e => e.code === 44).map(e => e.dataId) : [];   // Wirkung „Allgemeines Ereignis“ (Gegenstand, Technik)
for (const x of lies('Items.json')) if (wirkung(x).length) ausloeser.push({ klick: ['ref', 'i' + x.id], ces: wirkung(x), wo: `Gegenstand ${x.id} „${x.name}“` });
// Was ein Ereignis, Kampf, Gegenstand oder eine Technik ausloest (auch ueber andere Szenen), muss der Treffer beim Ausloeser zeigen.
// Nur was von selbst laeuft, darf allein in der Uebersicht „Zwischenszenen“ stehen.
const gerufen = new Set([...ausloeser.flatMap(a => a.ces), ...troops.flatMap(t => t.pages.flatMap(p => rufe(p.list))), ...lies('Skills.json').flatMap(wirkung)]);
for (const id of gerufen) for (const ce of commons) if (ce.id === id) rufe(ce.list).forEach(n => gerufen.add(n));
const sichtbar = s => s.replace(/\\[CI]\[\d+\]|\\[{}!.|^<>$]/gi, '').replace(/\\G/gi, 'Gold')   // ohne Steuerzeichen, Variablen und Figuren mit Namen
  .replace(/\\V\[(\d+)\]/gi, (_, n) => `[${sys.variables[n] || 'Variable ' + n}]`).replace(/\\N\[(\d+)\]/gi, (_, n) => actors[n].name).replace(/\\P\[(\d+)\]/gi, 'Gruppenmitglied $1').trim();
const sprecher = (list, i) => list[i].code === 401 && list[i - 1].code === 101 && (list[i].parameters[0].match(/^\\C\[\d+\](.+?):\\C\[0\]$/) || [])[1];   // erste Zeile „\C[n]Name:\C[0]“
// Wortlaut einer Befehlsliste, wie der Spieler ihn liest: jede Nachricht am Stueck (ohne Sprecher), jeder Auswahlpunkt
function wortlaut(list) {
  const out = [];
  list.forEach(({ code, parameters: p }, i) => {
    if (code === 101 || code === 105) out.push(''); else if (code === 102) out.push(...p[0]);
    else if (code === 405 || (code === 401 && !sprecher(list, i))) out[out.length - 1] += ' ' + p[0];
  });
  return out.map(t => sichtbar(t).replace(/\s+/g, ' ')).filter(Boolean);
}
// Suche: Jede Nachricht und jeder Auswahlpunkt fuehrt zum richtigen Ereignis (Gespraeche im Kampf zu dem, das den Kampf beginnt)
function pruefeSuche(karte) {
  const gesucht = new Map(), fehlt = [];
  for (const { sel, listen, wo } of ereignisse) {
    const kampf = listen.flat().filter(c => c.code === 301 && c.parameters[0] === 0).map(c => troops.find(t => t.id === c.parameters[1]));
    for (const text of new Set([...listen, ...kampf.flatMap(t => t.pages.map(p => p.list))].flatMap(wortlaut))) {
      if (!gesucht.has(text)) gesucht.set(text, karte.suche(text));
      if (!gesucht.get(text).includes(`data-sel='${sel}'`)) fehlt.push(`${wo}: Suche findet „${text}“ nicht`);
    }
  }
  return { anzahl: gesucht.size, fehlt };
}
// Soll: Sprecher (Namensfeld von 101 oder erste Zeile), Text (401), Lauftext (405), Auswahl (102) und ihre Zweige (402),
// dazu Saetze, die ein Skript (355, 655) anzeigt (Ziel und Tipp der Weltkarte). Sie stehen als Teil einer Zeile da (teil).
function sollZeilen(list) {
  const out = [], dazu = (art, text, zeile = text, teil = false) => { if (sichtbar(text)) out.push({ art, text: sichtbar(text), zeile: sichtbar(zeile), teil }); };
  list.forEach(({ code, parameters: p }, i) => {
    const name = code === 101 ? p[4] : sprecher(list, i);
    if (name) dazu('Sprecher', name);
    else if (code === 401 || code === 405) dazu(code === 401 ? 'Text' : 'Lauftext', p[0]);
    else if (code === 102) p[0].forEach(t => dazu('Auswahl', t));
    else if (code === 402) dazu('Zweig', p[1], `Wahl „${p[1]}“:`);
    else if (code === 355 || code === 655) for (const [satz] of p[0].matchAll(/"(?:[^"\\]|\\.)*"/g)) if (/\S \S/.test(satz)) dazu('Skripttext', JSON.parse(satz), undefined, true);
  });
  return out;
}
// Ist: Zeilen einer Szene aus dem HTML der Seitenleiste, ohne die Szenen darin; die Auswahl in einzelne Punkte zerlegt.
// Eine Szene, die nur mit „Technische Details“ erscheint (Klasse technik), gilt als nicht gezeigt.
function istZeilen(html, id) {
  const a = html.indexOf(`data-szene="${id}"`); if (a < 0 || html.slice(0, a).endsWith('technik" ')) return [];
  let tiefe = 1, text = '';
  for (const t of html.slice(html.indexOf('>', a) + 1).split(/(<\/?details[^>]*>)/)) {
    if (t.startsWith('<details')) tiefe++; else if (t === '</details>') { if (!--tiefe) break; } else if (tiefe === 1) text += t;
  }
  return text.replace(/<br>|<\/(div|summary)>/g, '\n').replace(/<[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&')
    .split('\n').map(z => z.trim()).filter(Boolean).flatMap(z => z.startsWith('Auswahl: „') ? z.slice(10, -1).split('“ · „') : [z]);
}
function pruefeSzenen(karte) {
  const zeilen = [], ohneSzene = []; let gelesen = 0;   // Meldungen: Zeilen, die fehlen; Ausloeser, die ihre Szene nicht zeigen
  const oft = (liste, z, teil) => liste.filter(t => teil ? t.includes(z) : t === z).length;
  for (const ce of commons) {
    const soll = sollZeilen(ce.list);
    for (const { art, text, zeile, teil } of soll) {
      gelesen++;
      const treffer = karte.suche(text), sel = [...treffer.matchAll(/data-sel='([^']*)'/g)].map(m => m[1]).find(o => JSON.parse(o).sz === ce.id);
      const seite = sel ? karte.klick('sel', sel) : !gerufen.has(ce.id) && treffer.includes(`data-sz="${ce.id}"`) ? karte.klick('tab', 'szenen') : '';
      const n = oft(istZeilen(seite, ce.id), zeile, teil), m = teil ? 1 : oft(soll.filter(z => !z.teil).map(z => z.zeile), zeile);
      if (n < m) zeilen.push(`Allgemeines Ereignis ${ce.id} „${ce.name}“: ${art} „${text}“ ${seite ? `steht ${n}× statt ${m}× in der Szene` : 'wird nicht gefunden'}`);
    }
  }
  for (const { klick, ces, wo } of ausloeser) {
    const html = karte.klick(...klick), kurz = commons.filter(ce => html.split(`data-szene="${ce.id}"`).length - 1 < oft(ces, ce.id));
    if (kurz.length) ohneSzene.push(`${wo} zeigt nicht jeden Aufruf: ${kurz.map(ce => `„${ce.name}“`).join(', ')}`);
  }
  return { gelesen, zeilen, ohneSzene };
}
const vorlage = fs.readFileSync(path.join(__dirname, 'viewer.html'), 'utf8'), fertig = process.argv.slice(2).find(a => a.endsWith('.html'));
const karte = fertig ? oeffne(fs.readFileSync(fertig, 'utf8')) : oeffne(vorlage, data);
if (fertig) for (const teil of ['start', 'towns', 'worldEvents', 'maps', 'db'])
  if (JSON.stringify(karte.daten[teil]) !== JSON.stringify(data[teil])) problems.push(`${path.basename(fertig)}: „${teil}“ ist nicht auf dem Stand der Spieldaten, Karte neu bauen`);
const suche = pruefeSuche(karte), szenen = pruefeSzenen(karte);
problems.push(...suche.fehlt, ...new Set(szenen.zeilen), ...szenen.ohneSzene);
// Bilder
const img = new Set(fs.readdirSync(path.join(require('./cache.cjs'), 'img')).map(f => f.replace('.webp', '')));
for (const m of Object.values(data.maps)) if (!img.has('map' + m.id)) problems.push('Bild fehlt: map' + m.id);
for (const t of data.towns) if (!img.has('town_' + t.name.replace(/[^A-Za-z]/g, ''))) problems.push('Bild fehlt: ' + t.name);
for (const e of data.worldEvents) if (!e.town && !['enemy', 'animal'].includes(e.k) && !img.has(`crop_${e.x}_${e.y}`)) problems.push(`Nahaufnahme fehlt: ${e.n} ${e.x},${e.y}`);
const subEv = Object.values(data.maps).reduce((s, m) => s + m.events.length, 0);
console.log(`Ereignisse in den Spieldaten: ${total} (davon ${inMargin} doppelt im Rand der Welt-Teilkarten)`);
console.log(`In der Karte: ${data.worldEvents.length} in der Welt + ${subEv} in ${Object.keys(data.maps).length} Innenräumen/Dungeons = ${data.worldEvents.length + subEv}`);
console.log(`Erwartet: ${total - inMargin}`);
console.log(`Kampfereignisse: ${troopPages} ${troopPages === 1 ? 'Seite' : 'Seiten'} mit Befehlen in ${troops.length} Truppen, ${troopLines} Textzeilen und Auswahlpunkte geprüft`);
console.log(`Suche: ${suche.anzahl} verschiedene Nachrichten und Auswahlpunkte im ganzen Wortlaut gesucht, ${suche.fehlt.length} nicht beim richtigen Ereignis gefunden`);
console.log(`Zwischenszenen${fertig ? ' in ' + path.basename(fertig) : ''}: ${commons.length} Allgemeine Ereignisse, ${szenen.gelesen} Zeilen (Text, Sprecher, Auswahl, Ziel und Tipp) gesucht, angeklickt und nachgelesen, ${ausloeser.length} Auslöser geprüft`);
if (process.argv.includes('--gegenprobe')) {
  const nachrichten = d => Object.values(d.db.common).flatMap(c => c.lines).filter(l => l[1] === 'msg').map(l => l[2]);
  const fehler = {
    'eine Textzeile fehlt': d => { nachrichten(d).find(m => m.who && m.lines.length > 1).lines.pop(); },
    'ein Sprecher fehlt': d => { nachrichten(d).find(m => m.who).who = null; },
    'nur der Name statt der Szene': d => {
      for (const e of [...d.worldEvents, ...Object.values(d.maps).flatMap(m => m.events)]) for (const p of e.pages) p.lines = p.lines.map(l => l[1] === 'szene' ? [l[0], 'act', 'Allgemeines Ereignis „' + d.db.common[l[2]].n + '“'] : l);
      for (const x of Object.values(d.db.i)) delete x.ce;
      d.db.s = {};
    },
  };
  for (const [name, baueEin] of Object.entries(fehler)) {
    const d = structuredClone(data); baueEin(d);
    const { gelesen, zeilen, ohneSzene } = pruefeSzenen(oeffne(vorlage, d));
    console.log(`Gegenprobe „${name}“: ${zeilen.length} von ${gelesen} Zeilen und ${ohneSzene.length} von ${ausloeser.length} Auslösern gemeldet${zeilen.length ? ', zuerst: ' + zeilen[0] : ''}`);
    if (!zeilen.length) problems.push(`Gegenprobe „${name}“ wurde nicht gemeldet`);
  }
}
console.log(problems.length ? `PROBLEME: ${problems.length}${problems.length > 40 ? ', die ersten 40' : ''}\n  ` + problems.slice(0, 40).join('\n  ') : 'Keine Probleme: alles vollständig.');
process.exit(problems.length ? 1 : 0);
