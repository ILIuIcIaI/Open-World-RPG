// Pruefungen nach Map-Guide 14.2: leere Nummern, Uebergaenge (Ziel gueltig, begehbar, nicht auf Uebergangs-Event), Datenbank-Verweise; dazu Klang (WeltKlang, Spezifikation 7.2).
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { pruefeAnfang } from './check_anfang.mjs';   // Geschichte S1-S6: Texte, Szenenschalter, Start im Traum, Spielname
import { PROJ, kartenPruefsumme } from './lib.mjs';
import { makePass } from './reach.mjs';
import { pruefeSzenen } from './check_szenen.mjs';
import { pruefeSeitenansicht } from './check_seite.mjs';

const D = f => JSON.parse(fs.readFileSync(path.join(PROJ, 'data', f), 'utf8'));
const infos = D('MapInfos.json'), ts = D('Tilesets.json');
const items = D('Items.json'), weapons = D('Weapons.json'), armors = D('Armors.json'), troops = D('Troops.json'), actors = D('Actors.json');
const maps = {};
for (const m of infos) if (m) maps[m.id] = D(`Map${String(m.id).padStart(3, '0')}.json`);
const problems = [];
const skip = new Set([0, 401, 405, 408, 505, 655]);
const isPassableAt = (m, x, y) => {
  const W = m.width, H = m.height, f = ts[m.tilesetId].flags;
  const get = (xx, yy, z) => m.data[(z * H + yy) * W + xx];
  const pass = makePass(get, f, W, H);
  return [2, 4, 6, 8].some(d => pass(x, y, d)) || [2, 4, 6, 8].some(d => { const nx = x + (d === 6 ? 1 : d === 4 ? -1 : 0), ny = y + (d === 2 ? 1 : d === 8 ? -1 : 0); return nx >= 0 && ny >= 0 && nx < W && ny < H && pass(nx, ny, 10 - d); });
};
let transfers = 0, cmds = 0;
for (const [id, m] of Object.entries(maps)) {
  for (const e of m.events) if (e) e.pages.forEach((p, pi) => p.list.forEach((c, i) => {
    cmds++;
    const where = `Karte ${id} "${infos[id].name}" Event ${e.id} "${e.name}" Seite ${pi + 1}`;
    if (!skip.has(c.code) && JSON.stringify(c.parameters).includes('null') && c.code !== 403) problems.push(`null im Befehl ${c.code}: ${where}`);
    if (c.code === 201 && c.parameters[0] === 0) {
      transfers++;
      const [, mid, x, y] = c.parameters, t = maps[mid];
      if (!t) { problems.push(`Ziel-Karte ${mid} fehlt: ${where}`); return; }
      if (x < 0 || y < 0 || x >= t.width || y >= t.height) { problems.push(`Ziel außerhalb ${mid} ${x},${y}: ${where}`); return; }
      if (!isPassableAt(t, x, y)) problems.push(`Ziel nicht begehbar ${mid} ${x},${y}: ${where}`);
      const hit = t.events.find(o => o && o.x === x && o.y === y && o.pages.some(pg => pg.list.some(cc => cc.code === 201)));
      if (hit) problems.push(`Ankunft auf Übergang (${hit.name}) ${mid} ${x},${y}: ${where}`);
      const fig = t.events.find(o => o && o.x === x && o.y === y && o.pages.some(pg => pg.priorityType === 1 && !pg.through));   // v0.2: Ankunft nie auf einer Figur
      if (fig) problems.push(`Ankunft auf Figur (${fig.name}) ${mid} ${x},${y}: ${where}`);
    }
    if (c.code === 126 && !items[c.parameters[0]]?.name) problems.push(`Gegenstand ${c.parameters[0]} fehlt: ${where}`);
    if (c.code === 127 && !weapons[c.parameters[0]]?.name) problems.push(`Waffe ${c.parameters[0]} fehlt: ${where}`);
    if (c.code === 128 && !armors[c.parameters[0]]?.name) problems.push(`Rüstung ${c.parameters[0]} fehlt: ${where}`);
    if (c.code === 301 && c.parameters[0] === 0 && !troops[c.parameters[1]]?.members?.length) problems.push(`Gruppe ${c.parameters[1]} fehlt: ${where}`);
    if (c.code === 129 && !actors[c.parameters[0]]) problems.push(`Figur ${c.parameters[0]} fehlt: ${where}`);
    if ((c.code === 302 || c.code === 605)) { const [t2, gid] = c.parameters; const db = [items, weapons, armors][t2]; if (!db[gid]?.name) problems.push(`Ladenware ${t2}/${gid} fehlt: ${where}`); }
  }));
  for (const t of m.encounterList || []) if (!troops[t.troopId]?.members?.length) problems.push(`Begegnung mit fehlender Gruppe ${t.troopId} auf Karte ${id}`);
}

// ---- Klang (WeltKlang, Update v0.2 Punkt 2; Spezifikation 7.2) ----
{
  const req = createRequire(import.meta.url);
  const { collect } = req('../build/assets.js');
  const { pruefe } = req('../build/klang_dateien.cjs');
  const WK = D('WeltKlang.json'), sys = D('System.json');
  const audio = collect().audio;
  const hinweise = [];
  // 1. jeder benutzte Name liegt als .ogg und .m4a vor, keiner beginnt mit 2000_
  for (const [k, set] of Object.entries(audio)) for (const n of set) {
    if (/^2000_/.test(n)) problems.push(`Klang: ${k}/${n} beginnt mit 2000_ (nicht erlaubt)`);
    for (const e of ['.ogg', '.m4a']) if (!fs.existsSync(path.join(PROJ, 'audio', k, n + e))) problems.push(`Klang: ${k}/${n}${e} fehlt`);
  }
  // 2. Herkunft: jede Datei in Projekt/audio ist byte-gleich mit ihrem Original (SHA-256)
  const pr = pruefe({ leise: true });
  for (const f of pr.fehler) problems.push('Klang-Herkunft: ' + f);
  for (const w of pr.warnungen) hinweise.push(w);
  // 3. Teilkarten der Welt ohne Autoplay (WeltKlang waehlt dort)
  for (let id = 1; id <= 25; id++) if (maps[id] && (maps[id].autoplayBgm || maps[id].autoplayBgs)) problems.push(`Klang: Weltkarte ${id} hat Autoplay`);
  // 4. Innenraeume wie WeltKlang.json/innen; Gasthaus und Wohnhaus (Typ inn/home) mit Kaminschicht
  const gl = (a, b) => !!(a && b && a.name === b.name && a.volume === b.volume && (a.pitch ?? 100) === (b.pitch ?? 100) && (a.pan ?? 0) === (b.pan ?? 0));
  const ohneKamin = [];
  for (const [id, r] of Object.entries(WK.innen)) {
    const m = maps[id];
    if (!m) { problems.push(`Klang: Innenraum ${id} fehlt`); continue; }
    if (!m.autoplayBgm || !gl(m.bgm, r.bgm)) problems.push(`Klang: Innenraum ${id} BGM ${m.bgm?.name}/${m.bgm?.volume} statt ${r.bgm.name}/${r.bgm.volume}`);
    const sollBgs = r.bgs || { name: '', volume: 90, pitch: 100, pan: 0 };
    if (!m.autoplayBgs || m.bgs?.name !== sollBgs.name || (sollBgs.name && !gl(m.bgs, sollBgs))) problems.push(`Klang: Innenraum ${id} BGS ${m.bgs?.name || '-'} statt ${sollBgs.name || '-'}`);
    if ((r.typ === 'inn' || r.typ === 'home') && !r.schichten.some(s => /^Fire/.test(s[0]))) problems.push(`Klang: Innenraum ${id} (${r.typ}) ohne Kaminschicht`);
    if (r.art === 'wohnhaus' && !r.schichten.length) ohneKamin.push(`${id} ${r.name}`);
  }
  for (const id of Object.keys(maps).map(Number)) if (id >= 31 && id < 300 && !WK.innen[id]) problems.push(`Klang: Innenraum ${id} fehlt in WeltKlang.json`);
  if (ohneKamin.length) hinweise.push(`Wohnräume ohne Kamin im Grundriss (ohne Kaminschicht): ${ohneKamin.join(', ')}`);
  // 5. Dungeons: Musik genau wie bisher, Aussen-BGS wird gestoppt
  const DUNGEON = { 300: 'Dungeon1', 301: 'Dungeon2', 302: 'Dungeon3', 303: 'Dungeon1', 304: 'Dungeon2', 305: 'Dungeon3', 306: 'Dungeon2', 307: 'Dungeon3' };
  for (const [id, n] of Object.entries(DUNGEON)) {
    const m = maps[id]; if (!m) { problems.push(`Klang: Dungeon ${id} fehlt`); continue; }
    if (!m.autoplayBgm || !gl(m.bgm, { name: n, volume: 75, pitch: 100, pan: 0 })) problems.push(`Klang: Dungeon ${id} BGM ${m.bgm?.name}/${m.bgm?.volume} statt ${n}/75`);
    if (!m.autoplayBgs || m.bgs?.name !== '') problems.push(`Klang: Dungeon ${id} stoppt das Außen-BGS nicht (autoplayBgs mit leerem Namen)`);
  }
  // 6. WeltKlang.json
  if (WK.version !== 1 || WK.raster?.daten?.length !== 15625) problems.push('Klang: WeltKlang.json Version oder Raster falsch');
  else {
    const zellen = new Array(WK.zonen.length).fill(0);
    for (let i = 0; i < WK.raster.daten.length; i++) { const z = WK.raster.daten.charCodeAt(i) - 48; if (z < 0 || z >= WK.zonen.length) { problems.push(`Klang: Rasterzahl ${z} ohne Zone (Zelle ${i})`); break; } zellen[z]++; }
    WK.zonen.forEach((z, i) => {
      if (z.art !== 'ort') return;
      if (zellen[i] < 30) problems.push(`Klang: Ortszone ${z.key} hat nur ${zellen[i]} Zellen`);
      const tp = WK.testpunkte[z.key];
      if (!tp) problems.push(`Klang: Ortsmitte ${z.key} fehlt in den Testpunkten`);
      else if (WK.raster.daten.charCodeAt(Math.floor(tp[1] / 8) * 125 + Math.floor(tp[0] / 8)) - 48 !== i) problems.push(`Klang: Ortsmitte ${z.key} liegt nicht in der eigenen Zone`);
    });
  }
  const anzahl = {};
  for (const [art, x, y] of WK.quellen) { anzahl[art] = (anzahl[art] || 0) + 1; if (!(x >= 0 && y >= 0 && x <= 999 && y <= 999)) problems.push(`Klang: Quelle ${art} außerhalb der Welt (${x},${y})`); if (!WK.quellArten[art]) problems.push(`Klang: Quellart ${art} unbekannt`); }
  // brunnen 4 seit den Kleinigkeiten vor dem Release (15.12.2026): Frostwacht hat nur noch den Brunnen am Platz (der zweite stand als Kleinkram an einer Hauswand)
  // lagerfeuer 12 seit der Tiefe (v0.2 Punkt 3): das neue Gelaende verschiebt die Lager (pois.mjs), 2 Lager haben keinen Reisenden mehr
  // huhn 28 seit der Felsenhall-Oberstadt (v0.2, Tiefe B1): der Ort ist neu geordnet, ein Huhn mehr im Gehege;
  // katze 17, pferd 4 seit dem Lindenfeld-Hügel (Tiefe C1): Gehege und Tiere nach den Häusern anders verteilt
  const SOLL = { huhn: 28, hund: 11, katze: 17, pferd: 4, lagerfeuer: 12, brunnen: 4, schmiede: 4, gasthaus: 8, hafen: 1 };
  for (const [art, n] of Object.entries(SOLL)) if ((anzahl[art] || 0) !== n) problems.push(`Klang: ${anzahl[art] || 0} Quellen ${art} statt ${n}`);
  const tpSoll = [...WK.zonen.filter(z => z.art === 'gebiet' || z.art === 'ort').map(z => z.key), 'fluss', 'kueste', 'lagerfeuer', 'brunnen', 'quelle', 'teich', 'hafen', 'schmiede', 'gasthaus'];
  for (const k of tpSoll) if (!WK.testpunkte[k]) problems.push(`Klang: Testpunkt ${k} fehlt`);
  // 6b. Jedes Gebiet und jeder Ort hat einen eigenen Titel (Wunsch des Nutzers: jede Gegend klingt anders)
  const titel = {};
  for (const z of WK.zonen) if ((z.art === 'gebiet' || z.art === 'ort') && z.bgm?.name) (titel[z.bgm.name] ||= []).push(z.key);
  for (const [n, keys] of Object.entries(titel)) if (keys.length > 1) problems.push(`Klang: ${keys.join(' und ')} teilen den Titel ${n}`);
  // 7. System: Fahrzeugmusik Ship2/81, Titel- und Kampfmusik unveraendert
  for (const v of ['boat', 'ship', 'airship']) if (!gl(sys[v].bgm, { name: 'Ship2', volume: 81, pitch: 100, pan: 0 })) problems.push(`Klang: Fahrzeug ${v} spielt ${sys[v].bgm.name}/${sys[v].bgm.volume} statt Ship2/81`);
  if (sys.titleBgm.name !== 'Theme1') problems.push(`Klang: Titelmusik ${sys.titleBgm.name} statt Theme1`);
  if (sys.battleBgm.name !== 'Battle1') problems.push(`Klang: Kampfmusik ${sys.battleBgm.name} statt Battle1`);
  // 8. Build-Liste enthaelt alles aus WeltKlang.json, aber nicht mehr Ship1
  for (const [k, liste] of Object.entries(WK.audio)) for (const n of liste) if (!audio[k]?.has(n)) problems.push(`Klang: ${k}/${n} fehlt in assets.collect()`);
  if (audio.bgm.has('Ship1')) problems.push('Klang: Ship1 ist noch in der Build-Liste');
  // 8b. Veraltete Titel (alte Spielstaende, das Plugin ersetzt sie beim Laden) werden nirgends mehr benutzt; Ship1 steht in der Liste
  if (!(WK.veraltet?.bgm || []).includes('Ship1')) problems.push('Klang: WeltKlang.json veraltet.bgm nennt Ship1 nicht (alte Spielstaende an Bord)');
  for (const [k, liste] of Object.entries(WK.veraltet || {})) for (const n of liste) if (audio[k]?.has(n)) problems.push(`Klang: veralteter Titel ${k}/${n} wird noch benutzt`);
  // 9. WeltKlang.js baut keine eigenen Web-Audio-Knoten (nur MV-WebAudio)
  const quelltext = fs.readFileSync(path.join(PROJ, 'js/plugins/WeltKlang.js'), 'utf8');
  for (const w of ['AudioContext', 'createGain', 'createBiquadFilter', 'createConvolver']) if (quelltext.includes(w)) problems.push(`Klang: WeltKlang.js benutzt ${w}`);
  console.log(`Klang: ${Object.values(audio).reduce((s, x) => s + x.size, 0)} Namen benutzt, ${pr.dateien.length} Dateien geprüft (davon ${pr.dateien.filter(d => d.quelle === 'BaseResource').length} aus BaseResource), ${Object.keys(WK.innen).length} Innenräume, ${WK.quellen.length} Quellen.`);
  for (const h of hinweise) console.log('Hinweis: ' + h);
}

// Tiefe (v0.2 Punkt 3): data/WeltTiefe.json, Bilder byte-gleich, WeltTiefe nach WeltKlang, kein Ton im Plugin
problems.push(...await (await import('./tiefe_welt.mjs')).pruefeTiefeDaten());
// Szenenregeln (Geschichte v0.2, Abschnitt 5): SW 30 paarweise, Namensverweise, Routen, Schalter, Steuerzeichen (check_szenen.mjs)
pruefeSzenen({ maps, infos, D, problems });
// ---- Seitenansicht (Update v0.2 Punkt 6; Spezifikation Seitenansicht 3.6, Pruefungen in check_seite.mjs) ----
pruefeSeitenansicht({ problems, maps, actors, troops });

// Versions-ID = Pruefsumme der Karten (gen_world.mjs): nur dann laedt MV bei alten Spielstaenden die Karte neu
{
  const versionId = D('System.json').versionId, soll = kartenPruefsumme();
  if (versionId !== soll) problems.push(`System.json versionId ${versionId} passt nicht zu den Karten (Prüfsumme ${soll}): node gen_world.mjs ausführen`);
}
pruefeAnfang({ maps, infos, D, ts, problems });   // Geschichte, Teil Anfang (check_anfang.mjs)

// Zusammenfuehren 2: feste Ereignis-Nummern der Weltkarten (welt_nummern.mjs). Eine Nummer, die im Bezugsstand eine Truhe, ein Fund
// oder eine Geschenk-Katze hatte, gehoert jetzt einem gleichnamigen Ereignis mit Selbstschalter oder bleibt leer; sonst stuenden in
// alten Spielstaenden fremde Truhen offen oder geoeffnete wieder zu.
{
  const { nutztSelbstschalter } = await import('./welt_nummern.mjs');
  const ref = JSON.parse(fs.readFileSync(new URL('./welt_nummern.json', import.meta.url), 'utf8'));
  let n = 0, leer = 0;
  for (const [mid, k] of Object.entries(ref.karten)) {
    const evs = maps[mid] ? maps[mid].events : [];
    for (const [id, name] of k.selbst) { const e = evs[id]; n++;
      if (!e) leer++;
      else if (e.name !== name || !nutztSelbstschalter(e)) problems.push(`Feste Nummern: Karte ${mid} Ereignis ${id} war im Bezugsstand „${name}“, jetzt „${e.name}“${nutztSelbstschalter(e) ? '' : ' ohne Selbstschalter'}`); }
    for (const id of k.reserviert || []) if (evs[id]) problems.push(`Feste Nummern: Karte ${mid} Ereignis ${id} ist reserviert (frühere Truhe), jetzt „${evs[id].name}“`);
    evs.forEach((e, i) => { if (e && e.id !== i) problems.push(`Feste Nummern: Karte ${mid} Ereignis an Stelle ${i} hat die Nummer ${e.id}`); });
  }
  // ueber eine Kartengrenze gerueckt: <Altnummer:Karte,Nr> zeigt auf einen gleichnamigen alten Eintrag, dessen Nummer dort leer ist
  const quer = new Set();
  for (let mid = 1; mid <= 25; mid++) for (const e of (maps[mid] ? maps[mid].events : [])) {
    const a = e && /<Altnummer:(\d+),(\d+)>/.exec(e.note || ''); if (!a) continue;
    const k = ref.karten[a[1]], eintrag = k && k.selbst.find(s => s[0] === +a[2]);
    if (!eintrag || eintrag[1] !== e.name) problems.push(`Feste Nummern: Karte ${mid} „${e.name}“ Nr. ${e.id} verweist auf Karte ${a[1]} Nr. ${a[2]}, dort war kein „${e.name}“`);
    else if (maps[a[1]].events[+a[2]]) problems.push(`Feste Nummern: Karte ${a[1]} Nr. ${a[2]} ist belegt, obwohl Karte ${mid} Nr. ${e.id} sie übernimmt`);
    if (quer.has(a[1] + ',' + a[2])) problems.push(`Feste Nummern: Karte ${a[1]} Nr. ${a[2]} wird mehrfach übernommen`);
    quer.add(a[1] + ',' + a[2]);
  }
  console.log(`Feste Ereignis-Nummern (Bezug ${ref.bezug}${ref.dazu ? ' und ' + ref.dazu.length + ' aus Zwischenstand 1' : ''}): ${n - leer} von ${n} Nummern mit gleichnamigem Ereignis, ${quer.size} über Kartengrenzen übernommen, ${leer - quer.size} leer`);
}
// Zusammenfuehren 2: Lebenspunkte der sichtbaren Gegner je Dungeon hoechstens 5 % ueber dem Stand vor der neuen Dungeon-Form
// (Commit decc592 mit dessen Datenbank: Summe der Gruppen-Lebenspunkte aller Gegner-Ereignisse)
{
  const enemies = D('Enemies.json'), ALT = { 'Bienenhöhle': 1666, 'Wurzelruine': 7704, 'Alte Zwergenmine': 11095, 'Sonnengrab': 15531,
    'Versunkener Tempel': 12687, 'Eisgrotte': 17996, 'Gezeitengrotte': 3942, 'Schattenturm': 28160 };
  const hp = t => troops[t].members.reduce((s, m) => s + enemies[m.enemyId].params[0], 0), zeilen = [];
  for (const [id, m] of Object.entries(maps)) {
    if (+id < 300 || !(m.displayName in ALT)) continue;
    let sum = 0; for (const e of m.events) if (e && e.name === 'Gegner') { const c = e.pages[0].list.find(c => c.code === 301); if (c) sum += hp(c.parameters[1]); }
    const alt = ALT[m.displayName], pz = Math.round((sum / alt - 1) * 1000) / 10;
    zeilen.push(`${m.displayName} ${sum} (${pz >= 0 ? '+' : ''}${pz} %)`);
    if (sum > alt * 1.05) problems.push(`Dungeon ${m.displayName}: Lebenspunkte der Gegner ${sum}, mehr als 5 % über dem alten Stand ${alt}`);
  }
  console.log('Gegner-Lebenspunkte je Dungeon gegenüber decc592: ' + zeilen.join(', '));
}

console.log(`Karten: ${Object.keys(maps).length}, Befehle: ${cmds}, Übergänge: ${transfers}`);
console.log(problems.length ? `PROBLEME (${problems.length}):\n  ` + problems.slice(0, 40).join('\n  ') : 'Keine Probleme gefunden.');
