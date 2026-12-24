// Feste Ereignis-Nummern der Weltkarten (Map001-025) gegenueber dem Bezugsstand decc592 (nie veroeffentlicht; veroeffentlicht
// ist nur v0.1 = Commit bc0bfcf, mit denselben Nummern bis auf die Truhen auf Karte 14, siehe WeltNahtlos.js).
//
// Spielstaende merken sich geoeffnete Truhen, aufgehobene Funde und das Geschenk der ersten Katze eines Ortes als
// Selbstschalter [Karte, Ereignis-Nummer, 'A']. Die Nummern vergibt gen_world.mjs der Reihe nach; jede Gelaendeaenderung
// (Zufallsfolgen in worldgen.mjs, pois.mjs, content.mjs) verschiebt sie. Ohne Zuordnung stuenden in alten Spielstaenden
// geoeffnete Truhen wieder zu und fremde Truhen offen.
//
// Zuordnung: welt_nummern.json haelt je Weltkarte die Ereignisse mit Selbstschalter aus dem Bezugsstand mit Nummer, Name
// und Platz. Bezugsstand ist Commit decc592 (15.12.2026). Der Freeze v0.2-zwischenstand-1 vom selben Tag (nie veroeffentlicht)
// wurde nicht committet; seine Weltkarten gleichen decc592 bis auf einen Fund in Oase Sahir (Karte 20 Nr. 61), den --dazu
// aus einer Kopie jenes Projektstands uebernimmt (Liste "dazu" in der Tabelle, geprueft am 23.12.2026). Beim Schreiben einer Weltkarte bekommt jedes Ereignis
// mit Selbstschalter die Nummer des naechstgelegenen gleichnamigen Ereignisses dieser Karte im Bezugsstand (eins zu eins,
// die naechsten Paare zuerst). Alle anderen Ereignisse behalten ihre Reihenfolge und nehmen die freien Nummern, nie eine
// Nummer, die im Bezugsstand (oder in v0.1, Liste "reserviert") ein Ereignis mit Selbstschalter hatte. Alte Nummern ohne
// Partner bleiben leer (null im Ereignis-Feld, das versteht MV).
//
// Bezugsstand neu schreiben (nur bei einem neuen Release noetig):
//   node welt_nummern.mjs --aus-git <commit> [--reserviere <commit> ...] [--dazu <Projektordner> ...]
//   heute: node welt_nummern.mjs --aus-git decc592 --reserviere 179b8f6 --dazu <Kopie des Projektstands vom 15.12.2026>
//   (--dazu nimmt Ereignisse mit Selbstschalter auf, deren Nummer im Commit frei ist; Nummern, die dort ein anderes
//   Ereignis hat, meldet es und laesst sie aus.)
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execFileSync } from 'child_process';

const DATEI = new URL('./welt_nummern.json', import.meta.url);
export const nutztSelbstschalter = e => !!e && e.pages.some(p => p.conditions.selfSwitchValid || p.list.some(c => c.code === 123));

let REF = null;
const ref = () => (REF ||= JSON.parse(fs.readFileSync(DATEI, 'utf8')));
export const refBezug = () => ref().bezug;

// map.events = [null, e1, e2, ...] in Erzeugungsreihenfolge (e.id = Index). Ordnet neu, setzt e.id, liefert eine kurze Bilanz.
export function stabileNummern(map, mapId) {
  const k = ref().karten[mapId];
  if (!k) return null;
  const evs = map.events.filter(Boolean);
  const alt = k.selbst.map(([id, name, x, y]) => ({ id, name, x, y }));
  const reserviert = new Set([...alt.map(a => a.id), ...(k.reserviert || [])]);
  const index = new Map(evs.map((e, i) => [e, i]));
  // 1. Ereignisse mit Selbstschalter: naechste Paare zuerst (Abstand, dann alte Nummer, dann Erzeugungsreihenfolge)
  const paare = [];
  for (const e of evs) if (nutztSelbstschalter(e)) for (const a of alt) if (a.name === e.name) paare.push([Math.hypot(a.x - e.x, a.y - e.y), a.id, index.get(e), e]);
  paare.sort((p, q) => p[0] - q[0] || p[1] - q[1] || p[2] - q[2]);
  const nr = new Map(), vergeben = new Set();
  let summe = 0;
  for (const [d, id, , e] of paare) { if (vergeben.has(id) || nr.has(e)) continue; vergeben.add(id); nr.set(e, id); summe += d; }
  // 2. alle anderen in ihrer Reihenfolge auf freie Nummern (nie auf eine reservierte)
  let n = 1;
  for (const e of evs) { if (nr.has(e)) continue; while (reserviert.has(n) || vergeben.has(n)) n++; nr.set(e, n); vergeben.add(n); n++; }
  const max = Math.max(0, ...nr.values());
  const neu = Array.from({ length: max + 1 }, () => null);
  for (const [e, id] of nr) { e.id = id; neu[id] = e; }
  map.events = neu;
  const mitSelbst = evs.filter(nutztSelbstschalter), paareN = mitSelbst.filter(e => reserviert.has(e.id)).length;
  return { paare: paareN, ohnePartner: mitSelbst.length - paareN, altOhnePartner: alt.length - paareN, abstand: Math.round(summe) };
}

// Zweiter Schritt ueber alle Weltkarten: Truhen und Funde ohne Partner auf ihrer eigenen Karte (seit dem Bezugsstand ueber eine
// Kartengrenze gerueckt) bekommen den naechsten freien gleichnamigen alten Eintrag einer anderen Karte als Notiz <Altnummer:Karte,Nr>.
// WeltNahtlos.js uebertraegt beim Aufbau der Karte den Selbstschalter A von dort (alte Nummer, auf ihrer Karte jetzt leer).
// karten = [{ id, map }] nach stabileNummern; K/R wie in worldgen.mjs.
export function querNummern(karten, K, R) {
  const welt = (mid, x, y) => [((mid - 1) % 5) * K + x - R, Math.floor((mid - 1) / 5) * K + y - R];
  const alt = [], neu = [];
  for (const { id, map } of karten) {
    const k = ref().karten[id], res = new Set([...(k ? k.selbst.map(s => s[0]) : []), ...((k && k.reserviert) || [])]);
    if (k) for (const [nr, name, x, y] of k.selbst) if (!map.events[nr] && (name === 'Truhe' || name === 'Fund')) alt.push({ mid: id, nr, name, w: welt(id, x, y) });
    for (const e of map.events) if (e && nutztSelbstschalter(e) && !res.has(e.id) && (e.name === 'Truhe' || e.name === 'Fund')) neu.push({ mid: id, e, w: welt(id, e.x, e.y) });
  }
  const paare = [];
  for (const a of alt) for (const n of neu) if (a.name === n.e.name && a.mid !== n.mid) paare.push([Math.hypot(a.w[0] - n.w[0], a.w[1] - n.w[1]), a, n]);
  paare.sort((p, q) => p[0] - q[0] || p[1].mid - q[1].mid || p[1].nr - q[1].nr || p[2].mid - q[2].mid || p[2].e.id - q[2].e.id);
  const ga = new Set(), gn = new Set(), log = [];
  for (const [d, a, n] of paare) {
    if (ga.has(a) || gn.has(n)) continue; ga.add(a); gn.add(n);
    n.e.note = (n.e.note ? n.e.note + ' ' : '') + `<Altnummer:${a.mid},${a.nr}>`;
    log.push(`${a.name} Karte ${a.mid} Nr. ${a.nr} -> Karte ${n.mid} Nr. ${n.e.id} (${Math.round(d)} Felder)`);
  }
  return log;
}

// ---------- Bezugsstand aus git schreiben ----------
function ausGit(commit, reserviereAus, dazuAus = []) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
  const lade = (c, id) => JSON.parse(execFileSync('git', ['show', `${c}:Projekt/data/Map${String(id).padStart(3, '0')}.json`], { cwd: root, maxBuffer: 1 << 28 }).toString('utf8'));
  const karten = {}, dazuLog = [];
  let n = 0, r = 0;
  for (let id = 1; id <= 25; id++) {
    const selbst = lade(commit, id).events.filter(nutztSelbstschalter).map(e => [e.id, e.name, e.x, e.y]);
    const ids = new Set(selbst.map(s => s[0])), extra = new Set();
    for (const c of reserviereAus) for (const e of lade(c, id).events.filter(nutztSelbstschalter)) if (!ids.has(e.id)) extra.add(e.id);
    const dazu = [];
    for (const ordner of dazuAus) {
      const m = JSON.parse(fs.readFileSync(path.join(ordner, 'Projekt/data', `Map${String(id).padStart(3, '0')}.json`), 'utf8'));
      for (const e of m.events.filter(nutztSelbstschalter)) {
        const a = selbst.find(s => s[0] === e.id);
        if (!a && !dazu.some(d => d[0] === e.id)) { dazu.push([e.id, e.name, e.x, e.y]); extra.delete(e.id); dazuLog.push(`Karte ${id} Nr. ${e.id} ${e.name} ${e.x},${e.y}`); }
        else if (a && (a[1] !== e.name || a[2] !== e.x || a[3] !== e.y)) console.log(`  --dazu: Karte ${id} Nr. ${e.id} ist im Commit ein anderes Ereignis (${a.join(',')}), ausgelassen`);
      }
    }
    if (!selbst.length && !extra.size && !dazu.length) continue;
    karten[id] = { selbst: [...selbst, ...dazu], ...(dazu.length ? { dazu: dazu.map(d => d[0]) } : {}), ...(extra.size ? { reserviert: [...extra].sort((a, b) => a - b) } : {}) };
    n += selbst.length; r += extra.size;
  }
  const kopf = { hinweis: 'Ereignisse mit Selbstschalter auf den Weltkarten im Bezugsstand: [Nummer, Name, x, y] (Kartenkoordinaten). Erzeugt mit welt_nummern.mjs, siehe dort.',
    bezug: commit, reserviertAus: reserviereAus,
    ...(dazuLog.length ? { dazuAus: 'Projektstand des Vorab-Release v0.2-zwischenstand-1 (15.12.2026, nicht committet)', dazu: dazuLog } : {}) };
  const zeilen = Object.entries(karten).map(([id, k]) => `  ${JSON.stringify(id)}: ${JSON.stringify(k)}`);
  fs.writeFileSync(DATEI, JSON.stringify(kopf, null, 1).replace(/\n\}$/, ',\n "karten": {\n') + zeilen.join(',\n') + '\n }\n}\n');
  console.log(`welt_nummern.json: ${n} Ereignisse aus ${commit} auf ${Object.keys(karten).length} Weltkarten, ${dazuLog.length} dazu (${dazuLog.join('; ') || '-'}), ${r} weitere Nummern reserviert (${reserviereAus.join(', ') || '-'})`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), i = a.indexOf('--aus-git');
  if (i < 0 || !a[i + 1]) { console.log('Aufruf: node welt_nummern.mjs --aus-git <commit> [--reserviere <commit> ...] [--dazu <Projektordner> ...]'); process.exit(1); }
  const res = [], dazu = []; a.forEach((x, j) => { if (x === '--reserviere' && a[j + 1]) res.push(a[j + 1]); if (x === '--dazu' && a[j + 1]) dazu.push(a[j + 1]); });
  ausGit(a[i + 1], res, dazu);
}
