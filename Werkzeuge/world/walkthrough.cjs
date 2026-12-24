// Kompletter Walkthrough des Open-World-RPG: spielt die ganze Geschichte ohne Teleport durch (laufen, kaempfen,
// Schiff fahren) und nimmt dabei Bild und Spielton auf. Lautlos: Chrome laeuft mit --mute-audio, der Ton wird intern
// ueber WebAudio abgegriffen (Vorbild: Walkthrough von "Das Haus am Moor").
//
// Aufruf:
//   node walkthrough.cjs <spiel.html> <ausgabe.mp4>            Aufnahme in Echtzeit
//   node walkthrough.cjs <spiel.html> - --test [--from=N]      Schnelltest ohne Aufnahme (4-fach), speichert nach jedem Kapitel
const { spawn, execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const P = require('./wt_plan.cjs');

const argv = process.argv.slice(2);
const html = argv[0], outMp4 = argv[1];
const TEST = argv.includes('--test');
const FROM = Number((argv.find(a => a.startsWith('--from=')) || '--from=0').slice(7));
const ONLY = Number((argv.find(a => a.startsWith('--until=')) || '--until=99').slice(8));
if (!html) throw new Error('Aufruf: node walkthrough.cjs <spiel.html> <ausgabe.mp4|-> [--test] [--from=N]');
const WORK = path.join(os.tmpdir(), 'owrpg-walk');
fs.mkdirSync(WORK, { recursive: true });
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = +process.env.WALK_CDP || 9351;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TURBO = TEST ? 4 : 1;
const wait = ms => sleep(ms / TURBO);

let send, ev, logs = [];
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

// ---------------- Grundbausteine ----------------
// Zeitraffer fuer lange Wege und Training (nur in der Aufnahme; der Schnelltest laeuft ohnehin schneller)
let speedNow = 1;
async function speed(f) { if (TEST || f === speedNow) return; speedNow = f; await ev(`SceneManager._deltaTime = 1 / (60 * ${f}); true`); }
async function st() { return JSON.parse(await ev('JSON.stringify(__auto.status())')); }
async function mark(text) { log('##', text); await ev(`__auto.mark(${JSON.stringify(text)}); true`); }
function fail(msg) { throw new Error(msg); }
async function checkErr(s) { if (s.err) fail('Autopilot: ' + s.err + ' @ ' + JSON.stringify(s)); }
// warten, bis nichts mehr laeuft (Text, Ereignis, Kampf, Kartenwechsel)
async function waitIdle(maxMs = 900000, need = 3) {
  const t0 = Date.now(); let ok = 0;
  while (Date.now() - t0 < maxMs) {
    const s = await st(); await checkErr(s);
    if (s.idle && !s.route) { if (++ok >= need) return s; } else ok = 0;
    await sleep(120);
  }
  fail('waitIdle Zeit abgelaufen: ' + JSON.stringify(await st()));
}
async function waitWalk(maxMs) {
  const t0 = Date.now();
  while (Date.now() - t0 < maxMs) {
    const s = await st(); await checkErr(s);
    if (s.arrived || s.mapChanged) return s;
    if (!s.route && s.idle) return s;
    await sleep(200);
  }
  fail('Laufen dauert zu lange: ' + JSON.stringify(await st()));
}
const adjOf = (wx, wy) => new Set(P.DIRS.map(d => (wy + P.DY[d]) * P.MW + wx + P.DX[d]));
// Gefahrenkarte fuer die aktuelle Gruppe (wt_plan.cjs gefahrKarte): neu, sobald sich Stufe, Ausruestung oder Gruppe aendern
let gefahr = { key: '', extra: null, nester: [] };
async function gefahrNow() {
  const party = JSON.parse(await ev('JSON.stringify($gameParty.members().map(function(a){ return { mhp: a.mhp, atk: a.atk, def: a.def, mat: a.mat, mdf: a.mdf }; }))'));
  const key = JSON.stringify(party);
  if (key !== gefahr.key) { gefahr = { key, ...P.gefahrKarte(party) }; log(`  Wege meiden ${gefahr.nester.length} starke Gegnergruppen (${[...new Set(gefahr.nester.map(e => e.troop))].length} Arten)`); }
  return gefahr.extra;
}
// In der Welt zu einem Feld laufen (Nachbarfeld oder genau darauf)
async function walkWorld(wx, wy, { adj = true, dash = true, goal = null } = {}) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const s = await waitIdle();
    if (s.wx === null) fail('walkWorld ausserhalb der Welt');
    const start = s.wy * P.MW + s.wx;
    const g = goal || (adj ? (A => i => A.has(i))(adjOf(wx, wy)) : i => i === wy * P.MW + wx);
    if (g(start)) return s;
    const r = P.plan(start, g, 'walk', 4e6, await gefahrNow());
    if (!r) fail(`Kein Weg von ${s.wx},${s.wy} nach ${wx},${wy}`);
    const long = r.length > 120;
    if (long) { if (!walkWorld.noted) await mark('Zeitraffer: lange Wege laufen schneller'); walkWorld.noted = true; await speed(3); }
    await ev(`__auto.mapChanged = false; __auto.go(${JSON.stringify(r)}, 'world', ${dash}); true`);
    const e = await waitWalk(60000 + r.length * 1500 / TURBO * 4);
    if (long) await speed(1);
    const s2 = await waitIdle();
    if (s2.wx !== null && g(s2.wy * P.MW + s2.wx)) return s2;
    if (e.mapChanged) return s2;
    log('  neuer Versuch', attempt + 1, JSON.stringify(s2));
  }
  fail(`Ziel ${wx},${wy} nicht erreicht`);
}
// Welt-Ereignis suchen (naechstes zum Punkt near)
function worldEvent(pred, near) {
  const list = P.events.filter(pred);
  if (!list.length) fail('Welt-Ereignis fehlt');
  if (!near) return list[0];
  return list.sort((a, b) => Math.hypot(a.wx - near[0], a.wy - near[1]) - Math.hypot(b.wx - near[0], b.wy - near[1]))[0];
}
async function face(dir) { await ev(`$gamePlayer.setDirection(${dir}); true`); await wait(200); }
async function faceWorld(wx, wy) { const s = await st(); const d = (s.wx === wx) ? (wy > s.wy ? 2 : 8) : (wx > s.wx ? 6 : 4); await face(d); return d; }
async function pressOk() { await ev('__auto.pressOk(); true'); }
async function okAndWait(maxMs) { await pressOk(); await sleep(300); await waitIdle(maxMs); }
// Welt: mit Person/Objekt sprechen
async function talkWorld(name, near, choices = []) {
  const s0 = await st();
  const e = typeof name === 'object' ? name : worldEvent(x => x.name === name, near || [s0.wx, s0.wy]);
  await walkWorld(e.wx, e.wy);
  await ev(`__auto.choices = ${JSON.stringify(choices)}; true`);
  await faceWorld(e.wx, e.wy); await wait(250);
  await okAndWait();
  return e;
}
// Welt: Tuer, Hoehleneingang, Tor beruehren
async function enterWorld(e, expectChange = true) {
  const s0 = await st();
  await walkWorld(e.wx, e.wy, { goal: e.prio === 1 ? null : i => adjOf(e.wx, e.wy).has(i) });
  const d = await faceWorld(e.wx, e.wy);
  if (e.trigger === 0) await pressOk(); else await ev(`$gamePlayer.moveStraight(${d}); true`);
  await sleep(400);
  const s = await waitIdle();
  if (expectChange && s.map === s0.map && s.wx !== null) fail('Eingang hat nicht reagiert: ' + e.name);
  return s;
}
async function enterDoor(destName, near) {
  const s0 = await st();
  const e = worldEvent(x => x.destName === destName, near || [s0.wx, s0.wy]);
  return enterWorld(e);
}
// Auf der aktuellen Karte (Innenraum, Dungeon, oder bewegliches Ziel in der Welt)
async function localEvents() { return JSON.parse(await ev(`JSON.stringify($gameMap.events().filter(function(e){ return e.event() && !e._erased; }).map(function(e){ var p = e.page(); return { id: e.eventId(), n: e.event().name, x: e.x, y: e.y, prio: p ? e._priorityType : -1, trig: p ? e._trigger : -1, on: !!p && (p.list.length > 1 || !!e._characterName || e._tileId > 0), img: e._characterName, idx: e._characterIndex, self: $gameSelfSwitches.value([$gameMap.mapId(), e.eventId(), 'A']) }; }))`)); }
async function goLocal(x, y, adj, dash = false) {
  for (let attempt = 0; attempt < 5; attempt++) {
    await waitIdle();
    const n = await ev(`__auto.mapChanged = false; __auto.goLocal(${x}, ${y}, ${adj}, ${dash})`);
    if (n === -1) fail(`Kein lokaler Weg nach ${x},${y}`);
    if (n === 0) return;
    await waitWalk(900000);
    const s = await waitIdle();
    if (s.mapChanged) return;
    if (adj ? Math.abs(s.x - x) + Math.abs(s.y - y) === 1 : s.x === x && s.y === y) return;
  }
  fail(`lokales Ziel ${x},${y} nicht erreicht`);
}
async function talkLocal(pred, choices = [], { optional = false } = {}) {
  for (let k = 0; k < 6; k++) {
    const evs = await localEvents(), s = await st();
    const list = evs.filter(e => typeof pred === 'string' ? e.n === pred : pred(e));
    if (!list.length) { if (optional) return null; fail('Ereignis fehlt: ' + pred + ' auf Karte ' + s.map + ' (' + evs.map(e => e.n).join(', ') + ')'); }
    const e = list.sort((a, b) => Math.abs(a.x - s.x) + Math.abs(a.y - s.y) - Math.abs(b.x - s.x) - Math.abs(b.y - s.y))[0];
    await goLocal(e.x, e.y, true, Math.abs(e.x - s.x) + Math.abs(e.y - s.y) > 12);
    const now = JSON.parse(await ev(`JSON.stringify({x: $gameMap.event(${e.id}).x, y: $gameMap.event(${e.id}).y, px: $gamePlayer.x, py: $gamePlayer.y})`));
    if (Math.abs(now.x - now.px) + Math.abs(now.y - now.py) !== 1) continue; // bewegliches Ziel ist weitergelaufen
    await ev(`__auto.choices = ${JSON.stringify(choices)}; true`);
    await face(now.x > now.px ? 6 : now.x < now.px ? 4 : now.y > now.py ? 2 : 8);
    await okAndWait();
    return e;
  }
  fail('Ziel laeuft immer weg: ' + pred);
}
async function exitRoom() {
  const evs = await localEvents(), ex = evs.find(e => e.n === 'Ausgang');
  if (!ex) fail('Kein Ausgang');
  const s0 = await st();
  await goLocal(ex.x, ex.y, false, true);
  const s = await waitIdle();
  if (s.map === s0.map) fail('Ausgang hat nicht funktioniert');
  return s;
}
async function optimize() { await ev('$gameParty.members().forEach(function(a){ a.optimizeEquipments(); }); true'); }
async function patchUp() { const u = await ev('JSON.stringify(__auto.patchUp())'); if (u !== '[]') log('  Heilung:', u); }
async function party() { return ev('$gameParty.members().map(function(a){ return a.name() + " St" + a.level + " " + a.hp + "/" + a.mhp; }).join(", ") + " | Gold " + $gameParty.gold()'); }
// Haus besuchen: alle Personen ansprechen, Truhe oeffnen
async function visit(destName, { choices = [], talk = null } = {}) {
  await enterDoor(destName);
  const evs = await localEvents();
  for (const e of evs) {
    if (e.n === 'Ausgang' || e.n === 'Tier' || /^(Untersuchen|Deko):/.test(e.n)) continue;   // Innenraeume v0.2: Moebeltexte, Licht und Katze auslassen
    if (talk && !talk.includes(e.n)) continue;
    if (e.n === 'Truhe' && e.self) continue;
    await talkLocal(x => x.id === e.id, choices);
  }
  await optimize();
  return exitRoom();
}
// Gegner jagen (sichtbare Gegner auf der aktuellen Karte), wie ein Spieler, der Erfahrung sammelt
async function healthy() { return ev('$gameParty.aliveMembers().length === $gameParty.members().length && $gameParty.members().every(function(a){ return a.hp >= a.mhp * 0.6; })'); }
async function leaderLevel() { return ev('$gameParty.leader().level'); }
async function hunt(maxBattles, radius = 45, untilLevel = 0) {
  let won = 0, fails = 0;
  while (won < maxBattles && fails < 4) {
    if (untilLevel && await leaderLevel() >= untilLevel) break;
    if (!(await healthy())) {
      await patchUp();
      if (!(await healthy())) {
        const crystal = (await localEvents()).find(e => e.n === 'Heilkristall');
        if (crystal) await talkLocal('Heilkristall', [1]);
        else if ((await st()).wx !== null) { await restIfWeak(); if (!(await healthy())) { log('  Training abgebrochen: Gruppe geschwächt'); break; } }
        else { log('  Training abgebrochen: Gruppe geschwächt'); break; }
      }
    }
    const s = await waitIdle();
    const foes = (await localEvents()).filter(e => e.n === 'Gegner' && e.on && Math.abs(e.x - s.x) + Math.abs(e.y - s.y) <= radius);
    if (!foes.length) break;
    foes.sort((a, b) => Math.abs(a.x - s.x) + Math.abs(a.y - s.y) - Math.abs(b.x - s.x) - Math.abs(b.y - s.y));
    const f = foes[0], b0 = s.battles;
    try { await goLocal(f.x, f.y, true, true); } catch (e) { fails++; continue; }
    let s2 = await waitIdle();
    if (s2.battles === b0) {
      const now = JSON.parse(await ev(`JSON.stringify({x: $gameMap.event(${f.id}).x, y: $gameMap.event(${f.id}).y})`));
      if (Math.abs(now.x - s2.x) + Math.abs(now.y - s2.y) === 1) { await ev(`$gamePlayer.moveStraight(${now.x > s2.x ? 6 : now.x < s2.x ? 4 : now.y > s2.y ? 2 : 8}); true`); await sleep(500); s2 = await waitIdle(300000); }
    }
    if (s2.battles > b0) { won++; fails = 0; await patchUp(); } else fails++;
  }
  return won;
}
// Training bis zur Zielstufe (Nachbesserung 1, 23.12.2026): Ein Lauf mit der Handy-HTML (Originalklang) ging mit Stufe 6 statt 7 in
// die Wurzelruine, weil das Training nach einer Runde endete (keine Gegner mehr im Umkreis), und endete dort mit GAME OVER.
// Jetzt bis zu 6 Runden mit wachsendem Umkreis; zwischen den Runden ausruhen (der Weg ins Gasthaus laedt die Weltkarte neu, besiegte
// Gegner stehen wieder da) und zurueck zum Trainingsplatz. Weiter geht es erst mit erreichter Stufe, sonst bricht der Lauf mit
// klarer Meldung ab, statt zu schwach in den Dungeon zu gehen.
async function grind(level, why) {
  if (await leaderLevel() >= level) return;
  await mark(`Erst etwas Erfahrung sammeln (Ziel: Stufe ${level})`);
  await speed(3);
  const platz = await st();
  let n = 0;
  for (let runde = 0; runde < 6 && await leaderLevel() < level; runde++) {
    if (runde) {
      log(`  Training Runde ${runde + 1}: Stufe ${await leaderLevel()}, ausruhen und weiter`);
      await restIfWeak(true);
      if (platz.wx !== null) { try { await walkWorld(platz.wx, platz.wy, { adj: true }); } catch (e) { log('  zurück zum Trainingsplatz nicht möglich:', e.message); } }
    }
    n += await hunt(30, [60, 80, 100, 120, 140, 160][runde], level);
  }
  await speed(1);
  const lv = await leaderLevel();
  log(`  Training: ${n} Kämpfe, jetzt Stufe ${lv} (Ziel ${level}${why ? ', ' + why : ''})`);
  if (lv < level) fail(`Training: Zielstufe ${level} nicht erreicht (Stufe ${lv} nach ${n} Kämpfen)`);
}
// Heiler und Gasthaeuser (Innenraeume mit "Alle heilen"), fuer den Weg zurueck, wenn die Gruppe geschwaecht ist
const HEALERS = (() => {
  const out = [];
  for (const mi of P.infos) {
    if (!mi || mi.id < 26 || mi.id >= 300) continue;
    const m = JSON.parse(fs.readFileSync(path.join(__dirname, '../../Projekt/data', `Map${String(mi.id).padStart(3, '0')}.json`), 'utf8'));
    for (const e of m.events) if (e && JSON.stringify(e.pages[0].list).includes('"code":314')) {
      const d = P.events.find(x => x.dest === mi.id && / Tür$/.test(x.name));
      if (d) out.push({ door: d, npc: e.name, inn: JSON.stringify(e.pages[0].list).includes('"code":125') });
    }
  }
  return out;
})();
async function restIfWeak(force = false) {
  if (!force && await healthy()) return;
  await patchUp();
  if (!force && await healthy()) return;
  const s = await waitIdle(); if (s.wx === null) return;
  const gold = await ev('$gameParty.gold()');
  const h = HEALERS.filter(x => !x.inn || gold >= 120).sort((a, b) => Math.hypot(a.door.wx - s.wx, a.door.wy - s.wy) - Math.hypot(b.door.wx - s.wx, b.door.wy - s.wy))[0];
  if (!h) return;
  await mark('Die Gruppe ist angeschlagen – erst einmal ausruhen');
  await enterWorld(h.door);
  await talkLocal(h.npc, [0]);
  await exitRoom();
  log('  ausgeruht bei', h.npc, '|', await party());
}
// Abstecher abseits der Wege: versteckte Truhe, Gedenkstein, Reisende, alte Graeber
const seenSide = new Set();
const SIDE = { Truhe: 'Abseits der Wege: eine versteckte Truhe', Gedenkstein: 'Ein Gedenkstein erzählt von früher', Reisender: 'Ein Lager mit einem Reisenden', 'Gräber': 'Alte Gräber am Wegesrand' };
async function explore(kinds, maxDist = 60) {
  for (const kind of kinds) {
    await restIfWeak();
    const s = await waitIdle(); if (s.wx === null) return;
    const list = P.events.filter(e => e.name === kind && !seenSide.has(e.mapId + ':' + e.id) && Math.hypot(e.wx - s.wx, e.wy - s.wy) < maxDist)
      .sort((a, b) => Math.hypot(a.wx - s.wx, a.wy - s.wy) - Math.hypot(b.wx - s.wx, b.wy - s.wy));
    for (const e of list.slice(0, 2)) {
      seenSide.add(e.mapId + ':' + e.id);
      try { await mark(SIDE[kind]); await talkWorld(e); await optimize(); log('  Abstecher', kind, e.wx, e.wy, '| Geheimnisse', await ev('$gameVariables.value(2)')); break; }
      catch (err) { log('  Abstecher nicht möglich:', kind, e.wx, e.wy, err.message); }
    }
  }
}
// Dungeon: Truhen einsammeln, am Kristall heilen (und speichern), Boss besiegen, wieder hinaus
async function dungeon(name, { save = true, level = 0 } = {}) {
  await mark(`${name}: Die Gegner hier drin geben gute Erfahrung`);
  await speed(2);
  const fought = await hunt(14, 200);
  await speed(1);
  log(`  ${fought} Kämpfe im Dungeon, Stufe ${await leaderLevel()}`);
  let evs = await localEvents();
  const chests = evs.filter(e => e.n === 'Truhe' && !e.self);
  let s = await st();
  // Truhen der Reihe nach (naechste zuerst)
  const left = chests.slice(); let n = 0;
  while (left.length) {
    left.sort((a, b) => Math.abs(a.x - s.x) + Math.abs(a.y - s.y) - Math.abs(b.x - s.x) - Math.abs(b.y - s.y));
    const c = left.shift();
    if (n === 0) await mark(`${name}: Truhen einsammeln`);
    try { await talkLocal(x => x.id === c.id); n++; } catch (e) { log('  Truhe nicht erreichbar:', c.x, c.y, e.message); throw e; }
    await patchUp(); s = await st();
  }
  await optimize();
  await mark(`${name}: Am Heilkristall ausruhen${save && !TEST ? ' und speichern' : ''}`);
  if (level) { await speed(2); await hunt(20, 200, level); await speed(1); }
  await talkLocal('Heilkristall', [save && !TEST ? 0 : 1]);
  log('  vor dem Boss:', await party());
  const boss = (await localEvents()).find(e => /Boss$/.test(e.n));
  await mark(`${name}: Der Wächter des Siegels`);
  await talkLocal(x => x.id === boss.id);
  await waitIdle(600000);
  log('  nach dem Boss:', await party(), 'Siegel:', await ev('[21,22,23,24,25,26].filter(function(i){return $gameParty.hasItem($dataItems[i]);}).length'));
  await patchUp();
}
async function leaveDungeon(name) {
  const s = await st();
  if (s.wx !== null) return s;
  await mark(`${name}: Zurück zum Ausgang`);
  return exitRoom();
}
async function inn(destName, keeper) {
  await enterDoor(destName);
  await talkLocal(keeper, [0]);
  return exitRoom();
}
async function shop(destName, keeper) {
  await enterDoor(destName);
  await talkLocal(keeper);
  const bought = await ev('JSON.stringify(__auto.shopLog[__auto.shopLog.length - 1] || [])');
  log('  gekauft:', bought);
  return exitRoom();
}
// Schiff: einsteigen, zum Landeplatz am Ziel fahren, aussteigen
async function board() {
  const s = await waitIdle();
  const sp = JSON.parse(await ev('JSON.stringify((function(){ var v = $gameMap.ship(); var o = WeltNahtlos.chunkOf(v._mapId); return { map: v._mapId, x: v.x + o.cx * 200 - 12, y: v.y + o.cy * 200 - 12 }; })())'));
  await walkWorld(sp.x, sp.y);
  await faceWorld(sp.x, sp.y); await wait(200);
  await pressOk(); await sleep(1500);
  await waitIdle();
  if (!(await st()).vehicle) fail('Einsteigen ins Schiff hat nicht geklappt');
}
async function sail(wx, wy) {
  const s = await waitIdle();
  const land = P.landReach(wy * P.MW + wx);
  const r = P.plan(s.wy * P.MW + s.wx, P.landingGoal(land), 'ship');
  if (!r) fail('Kein Seeweg');
  await speed(2);
  await ev(`__auto.mapChanged = false; __auto.go(${JSON.stringify(r)}, 'world', false); true`);
  await waitWalk(60000 + r.length * 2000 / TURBO);
  await speed(1);
  const s2 = await waitIdle();
  const here = s2.wy * P.MW + s2.wx;
  const d = P.DIRS.find(d => land.has(here + P.DY[d] * P.MW + P.DX[d]) && !P.shipOk(here + P.DY[d] * P.MW + P.DX[d]));
  if (!d) fail('Kein Landeplatz neben dem Schiff');
  await face(d); await pressOk(); await sleep(1500);
  await waitIdle();
  if ((await st()).vehicle) fail('Aussteigen hat nicht geklappt');
}
const door = n => P.events.find(e => e.destName === n);
const dun = n => P.events.find(e => e.name === n && e.dest >= 300);

// ---------------- Der Durchlauf ----------------
const CHAPTERS = [
  ['Lindenfeld', async () => {
    await mark('Lindenfeld – hier beginnt Jorins Reise');
    await talkWorld('Ole');
    await mark('Die Älteste Berta wohnt im Haus mit dem roten Dach');
    await enterDoor('Lindenfeld: Haus der Ältesten');
    await talkLocal('Älteste Berta');
    await mark('Vor Bertas Tür lauert ein Schatten');
    await exitRoom();   // draussen: Schattenueberfall (Lernkampf), Berta vertreibt den Schatten
    await waitIdle(300000);
    await mark('Die Weltkarte zeigt, wo Jorin steht, dazu Ziel und Tipp');
    await ev('$gameTemp.reserveCommonEvent(1); true'); await sleep(600); await waitIdle();
    await mark('Jedes Dorf steckt voller Funde: Fässer, Kisten, Körbe');
    const s = await st();
    const finds = P.events.filter(e => e.name === 'Fund' && Math.hypot(e.wx - s.wx, e.wy - s.wy) < 30);
    for (const f of finds.slice(0, 2)) await talkWorld(f);
    await mark('Die Dorfkatze hat ein Geschenk');
    const cat = P.events.find(e => e.name === 'Tier' && e.gift && Math.hypot(e.wx - s.wx, e.wy - s.wy) < 30);
    if (cat) await talkLocal(e => e.n === 'Tier' && e.id === cat.id);
    await mark('Hof Sonnenfeld: Oma Sonnenfeld gibt Proviant mit');
    await visit('Lindenfeld: Hof Sonnenfeld');
    await mark('Haus Weber: Hanna wünscht sich Königshonig aus der Bienenhöhle');
    await visit('Lindenfeld: Haus Weber');
    await mark('Haus Müller: eine Truhe mit Großvaters Ausrüstung');
    await visit('Lindenfeld: Haus Müller');
    await mark('Haus Lindner: Kurt sucht ein Gegengift für seinen Bruder');
    await visit('Lindenfeld: Haus Lindner');
    await mark('In der Schmiede: bessere Ausrüstung kaufen');
    await shop('Lindenfeld: Schmiede', 'Schmied Bodo');
    await mark('Beim Krämer: Heiltränke auffüllen');
    await shop('Lindenfeld: Krämerladen', 'Krämer Anton');
  }],
  ['Bienenhöhle', async () => {
    await grind(3);
    await restIfWeak();
    await explore(['Gedenkstein', 'Truhe']);
    await restIfWeak();
    await mark('Auf zur Bienenhöhle im Südosten – unterwegs lauern sichtbare Gegner');
    await enterWorld(dun('Bienenhöhle'));
    await mark('Bienenhöhle');
    await dungeon('Bienenhöhle', { level: 4 });
    await leaveDungeon('Bienenhöhle');
  }],
  ['Lindenfeld 2', async () => {
    await mark('Zurück nach Lindenfeld: Hanna bekommt den Königshonig');
    await visit('Lindenfeld: Haus Weber', { choices: [0] });
    await mark('Im Gasthaus „Zur Linde“ ausruhen');
    await inn('Lindenfeld: Gasthaus „Zur Linde“', 'Wirtin Hilde');
  }],
  ['Möwenkap', async () => {
    await mark('Nach Möwenkap, dem Hafen des Gezeitenvolks');
    const mira = P.events.find(e => e.name === 'Mira');
    await walkWorld(mira.wx - 4, mira.wy - 6, { adj: false });
    await mark('Mira, die Heilerin, schließt sich an');
    await talkWorld('Mira');
    await explore(['Reisender', 'Truhe', 'Gedenkstein']);
    await mark('Miras Vater gibt Tränke mit');
    await visit('Möwenkap: Miras Haus');
    await mark('Haus Strand: noch eine Truhe');
    await visit('Möwenkap: Haus Strand');
    await mark('Werft und Waffen');
    await shop('Möwenkap: Werft und Waffen', 'Bootsbauer Jaan');
    await mark('Hafenmeisterin Bente leiht uns die „Seeschwalbe“');
    await talkWorld('Hafenmeisterin Bente');
    await inn('Möwenkap: Gasthaus „Zum Anker“', 'Wirt Kalle');
  }],
  ['Kreuzweg', async () => {
    await mark('Nach Norden, nach Kreuzweg');
    await mark('Kreuzweg: Der Stallmeister hat etwas für uns');
    await visit('Kreuzweg: Stallmeisterhaus');
    await mark('Haus Krämer: Truhe');
    await visit('Kreuzweg: Haus Krämer');
    await shop('Kreuzweg: Waffenhändler', 'Waffenhändler Gregor');
    await inn('Kreuzweg: Großes Rasthaus „Kreuzweg“', 'Wirtin Martha');
  }],
  ['Sylvenheim', async () => {
    await mark('Weit im Westen liegt Sylvenheim, das Dorf des Waldvolks');
    await mark('Selva, die Magierin, schließt sich an');
    await talkWorld('Selva');
    await explore(['Truhe', 'Gedenkstein', 'Reisender']);
    await mark('Haus Farn: Truhe');
    await visit('Sylvenheim: Haus Farn');
    await shop('Sylvenheim: Stabschnitzer', 'Schnitzer Lorin');
    await inn('Sylvenheim: Rasthaus „Moosbett“', 'Wirtin Farna');
  }],
  ['Wurzelruine', async () => {
    await mark('Die Wurzelruine – hier liegt das Waldsiegel');
    await grind(7);
    await restIfWeak();
    await enterWorld(dun('Wurzelruine'));
    await dungeon('Wurzelruine', { level: 8 });
    await leaveDungeon('Wurzelruine');
  }],
  ['Felsenhall', async () => {
    await mark('Felsenhall, die Stadt des Bergvolks');
    await mark('Brakka, die Kämpferin, schließt sich an');
    await talkWorld('Brakka');
    await explore(['Truhe', 'Reisender', 'Gräber']);
    await mark('Haus Grat: Truhe');
    await visit('Felsenhall: Haus Grat');
    await shop('Felsenhall: Große Schmiede', 'Meisterschmied Durin');
    await inn('Felsenhall: Bergschänke „Zum Amboss“', 'Wirt Gorm');
  }],
  ['Alte Zwergenmine', async () => {
    await mark('Die Alte Zwergenmine – Bergsiegel');
    await grind(10);
    await restIfWeak();
    await enterWorld(dun('Alte Zwergenmine'));
    await dungeon('Alte Zwergenmine', { level: 11 });
    await leaveDungeon('Alte Zwergenmine');
  }],
  ['Oase Sahir', async () => {
    await mark('Durch die Steppe nach Osten, zur Oase Sahir');
    await mark('Fenn, der Schurke, schließt sich an');
    await talkWorld('Fenn');
    await explore(['Truhe', 'Gräber', 'Gedenkstein']);
    await mark('Haus Sonne: Truhe');
    await visit('Oase Sahir: Haus Sonne');
    await shop('Oase Sahir: Klingenzelt', 'Klingenmeister Rasim');
    await inn('Oase Sahir: Karawanserei', 'Wirt Hamid');
  }],
  ['Sonnengrab', async () => {
    await mark('Das Sonnengrab in der Wüste – Sandsiegel');
    await grind(11);
    await restIfWeak();
    await enterWorld(dun('Sonnengrab'));
    await dungeon('Sonnengrab', { level: 12 });
    await leaveDungeon('Sonnengrab');
  }],
  ['Gezeitengrotte', async () => {
    await mark('Zurück zum Hafen von Möwenkap und an Bord der „Seeschwalbe“');
    await board();
    await mark('Über das Meer zur Insel im Südosten');
    const g = dun('Gezeitengrotte');
    await sail(g.wx, g.wy);
    await enterWorld(g);
    await dungeon('Gezeitengrotte', { level: 14 });
    await leaveDungeon('Gezeitengrotte');
    await mark('Zurück zum Festland');
    await board();
    const b = P.events.find(e => e.name === 'Hafenmeisterin Bente');
    await sail(b.wx, b.wy);
  }],
  ['Bertas Geheimnis', async () => {
    // Geschichte S8: nach dem dritten Wendepunkt erzaehlt Berta ihr Geheimnis und gibt das Sternenbuch (fuer Finale und Fest)
    await mark('Zurück nach Lindenfeld: Berta hat etwas zu erzählen');
    await enterDoor('Lindenfeld: Haus der Ältesten');
    await talkLocal('Älteste Berta');
    if (!(await ev('$gameParty.hasItem($dataItems[31]) && $gameSwitches.value(21)'))) fail('Bertas Geständnis fehlt (Sternenbuch, Schalter 21)');
    await mark('Im Regal fehlt jetzt ein Buch');
    await talkLocal('Bücherregal');
    await exitRoom();
  }],
  ['Moorwinkel', async () => {
    await mark('Nach Westen ins Moor: Moorwinkel, das Pfahldorf');
    await mark('Haus Torf: Truhe');
    await visit('Moorwinkel: Haus Torf');
    await shop('Moorwinkel: Reusenmacher', 'Reusenmacher Kröt');
    await explore(['Truhe', 'Reisender', 'Gedenkstein']);
    await inn('Moorwinkel: Pfahlschänke', 'Wirt Unke');
  }],
  ['Versunkener Tempel', async () => {
    await mark('Der Versunkene Tempel – Moorsiegel');
    await grind(13);
    await restIfWeak();
    await enterWorld(dun('Versunkener Tempel'));
    await dungeon('Versunkener Tempel', { level: 14 });
    await leaveDungeon('Versunkener Tempel');
  }],
  ['Frostwacht', async () => {
    await mark('Der lange Weg nach Norden, ins Schneeland');
    await mark('Frostwacht: Haus Eis');
    await visit('Frostwacht: Haus Eis');
    await shop('Frostwacht: Eisschmiede', 'Eisschmied Ragnar');
    await explore(['Truhe', 'Gräber', 'Reisender']);
    await inn('Frostwacht: Langhaus „Zum Bären“', 'Wirtin Sigrun');
  }],
  ['Eisgrotte', async () => {
    await mark('Die Eisgrotte – Frostsiegel');
    await grind(15);
    await restIfWeak();
    await enterWorld(dun('Eisgrotte'));
    await dungeon('Eisgrotte', { level: 16 });
    await leaveDungeon('Eisgrotte');
  }],
  ['Schattenturm', async () => {
    await mark('Alle sechs Siegel – auf zum Schattenturm');
    const t = P.events.find(e => e.name === 'Schattenturm');
    await ev('__auto.choices = [0]; true');   // Torszene (S11): „Hinein!“
    await enterWorld(t);
    if (!(await ev('$gameSwitches.value(9)'))) fail('Turmtor hat sich nicht geöffnet');
    await mark('Der Schattenturm');
    // Abspann mitzaehlen (Lauftext im Fest, S13)
    await ev('if (!window.__abspann) { window.__abspann = { n: 0, zeilen: 0 }; var _sm = Window_ScrollText.prototype.startMessage; Window_ScrollText.prototype.startMessage = function() { window.__abspann.n++; window.__abspann.zeilen = $gameMessage.allText().split("\\n").length; return _sm.call(this); }; } true');
    await dungeon('Schattenturm', { level: 18 });
    const s = await waitIdle(900000);
    const ende = JSON.parse(await ev('JSON.stringify({ karte: $gameMap.mapId(), endboss: $gameSwitches.value(10), fest: $gameSwitches.value(17), festFertig: $gameSwitches.value(18), szene: $gameSwitches.value(30), klinge: $gameActors.actor(1).hasWeapon($dataWeapons[17]), wendepunkte: $gameVariables.value(6), kerze: $gameSwitches.value(26), gefolge: $gamePlayer.followers().isVisible(), abspann: window.__abspann })'));
    log('Ende:', JSON.stringify(s), JSON.stringify(ende));
    const endkampf = JSON.parse(await ev('JSON.stringify((__auto.kampfLog || []).filter(function(k){ return k.truppe === 67; }))'));
    log('  Endkampf gegen Morvak:', JSON.stringify(endkampf));
    if (!ende.endboss) fail('Endboss-Schalter nicht gesetzt');
    if (!ende.fest || !ende.festFertig || ende.karte !== 18) fail('Fest in Lindenfeld nicht vollständig: ' + JSON.stringify(ende));
    if (!ende.abspann || ende.abspann.n < 1) fail('Abspann wurde nicht gezeigt');
    if (ende.szene || !ende.gefolge) fail('Szene nach dem Abspann nicht sauber beendet: ' + JSON.stringify(ende));
    if (!ende.klinge || ende.wendepunkte !== 6) fail('Morgenklinge oder Wendepunkte fehlen: ' + JSON.stringify(ende));
    await mark('Geschafft – Morvak ist erlöst, Lindenfeld feiert');
  }]
];

// ---------------- Aufnahme ----------------
const RECORDER = String.raw`
(function() {
  var R = window.__rec = { chunks: [], seq: Promise.resolve(), stopped: false };
  var tracks = Graphics._canvas.captureStream(30).getVideoTracks();
  if (WebAudio._context && WebAudio._masterGainNode) {
    var dest = WebAudio._context.createMediaStreamDestination();
    WebAudio._masterGainNode.connect(dest);
    tracks = tracks.concat(dest.stream.getAudioTracks());
  }
  var mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus') ? 'video/webm;codecs=vp9,opus' : 'video/webm;codecs=vp8,opus';
  var mr = R.mr = new MediaRecorder(new MediaStream(tracks), { mimeType: mime, videoBitsPerSecond: 4000000, audioBitsPerSecond: 160000 });
  mr.ondataavailable = function(e) {
    if (!e.data || !e.data.size) return;
    R.seq = R.seq.then(function() { return e.data.arrayBuffer(); }).then(function(buf) {
      var b = new Uint8Array(buf), s = '', CH = 0x8000;
      for (var i = 0; i < b.length; i += CH) s += String.fromCharCode.apply(null, b.subarray(i, i + CH));
      R.chunks.push(btoa(s));
    });
  };
  mr.onstop = function() { R.seq.then(function() { R.stopped = true; }); };
  mr.start(1000);
  window.__auto.t0 = performance.now(); window.__auto.log = [];
  return mime;
})()
`;

(async () => {
  const profile = path.join(WORK, TEST ? 'profil-test' : 'profil-aufnahme');
  const proc = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--window-size=816,624',
    '--autoplay-policy=no-user-gesture-required', '--mute-audio', '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows', '--enable-gpu', '--use-angle=d3d11', 'about:blank'], { stdio: 'ignore' });
  let targets = null;
  for (let i = 0; i < 50 && !targets; i++) { await sleep(200); try { targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); } catch (e) { } }
  const ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener('open', r));
  let id = 0; const pending = new Map();
  ws.addEventListener('message', m => {
    const msg = JSON.parse(m.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
    if (msg.method === 'Runtime.exceptionThrown') logs.push('EXCEPTION: ' + JSON.stringify(msg.params.exceptionDetails).slice(0, 500));
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') logs.push('console.error: ' + msg.params.args.map(a => a.value || a.description || '').join(' ').slice(0, 300));
  });
  send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  ev = async expr => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.result && r.result.exceptionDetails) throw new Error('JS: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 500));
    return r.result && r.result.result ? r.result.result.value : undefined;
  };
  await send('Runtime.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 816, height: 624, deviceScaleFactor: 1, mobile: false });
  // Schnelltest ganz ohne Ton, schon ab dem Seitenstart (nicht erst nach dem Titelbild): MVs Master-Gain entsteht mit 0
  // (Haken an createGain, solange WebAudio noch keinen Master-Knoten hat), dazu AudioManager.masterVolume = 0, sobald es ihn gibt
  if (TEST) await send('Page.addScriptToEvaluateOnNewDocument', { source: '(function() { var C = window.AudioContext || window.webkitAudioContext; if (C) { var cg = C.prototype.createGain; C.prototype.createGain = function() { if (window.WebAudio && !WebAudio._masterGainNode) WebAudio._masterVolume = 0; return cg.apply(this, arguments); }; } (function stumm() { if (window.AudioManager && window.WebAudio && window.Graphics) { AudioManager.masterVolume = 0; if (WebAudio._masterGainNode) return; } if (!window.__stummFertig) setTimeout(stumm, 5); })(); })();' });
  await send('Page.navigate', { url: 'file:///' + path.resolve(html).split(path.sep).join('/') });
  for (let i = 0; i < 120; i++) { await sleep(1000); if (await ev('window.SceneManager && SceneManager._scene && SceneManager._scene.constructor.name') === 'Scene_Title') break; }
  log('Titel geladen');
  if (TEST) await ev('AudioManager.masterVolume = 0; window.__stummFertig = true; true'); // Schnelltest ganz ohne Ton
  await ev(fs.readFileSync(path.join(__dirname, 'wt_auto.js'), 'utf8'));
  if (TEST) await ev(`SceneManager._deltaTime = 1 / (60 * ${TURBO}); true`);

  const webm = path.join(WORK, 'walkthrough.webm');
  let pullTimer = null;
  if (!TEST) {
    fs.writeFileSync(webm, Buffer.alloc(0));
    const pull = async () => { const c = await ev('JSON.stringify(window.__rec ? window.__rec.chunks.splice(0) : [])'); for (const x of JSON.parse(c || '[]')) fs.appendFileSync(webm, Buffer.from(x, 'base64')); };
    log('Aufnahme:', await ev(RECORDER));
    pullTimer = setInterval(() => pull().catch(() => {}), 4000);
    module.exports.pull = pull;
    await mark(JSON.parse(fs.readFileSync(path.join(__dirname, '../spielname.json'), 'utf8')).titel + ' – kompletter Walkthrough');
    await sleep(5000);
  }
  const startT = Date.now();
  try {
    if (FROM > 0) {
      log('Lade Spielstand', FROM);
      const data = fs.readFileSync(path.join(WORK, `stand${FROM}.txt`), 'utf8');
      await ev(`DataManager.createGameObjects(); DataManager.extractSaveContents(JsonEx.parse(${JSON.stringify(data)})); $gameSystem.onAfterLoad(); SceneManager.goto(Scene_Map); true`);
      await sleep(3000); await waitIdle();
    } else {
      for (let i = 0; i < 50 && !(await ev('!!(SceneManager._scene._commandWindow && SceneManager._scene._commandWindow.active && SceneManager._scene._commandWindow.isOpen())')); i++) await sleep(200);
      await ev('SceneManager._scene._commandWindow.selectSymbol("newGame"); SceneManager._scene._commandWindow.processOk(); true');
      await sleep(2500);
      await mark('Ein Traum vom Schattenturm, dann wacht Jorin im Elternhaus auf');
      await waitIdle(600000);   // v0.2: Vorspann und Traum (Karte 310), Aufwachen im Elternhaus
      if ((await st()).wx === null) { await exitRoom(); await waitIdle(300000); }   // hinaus nach Lindenfeld; dort laeuft der Dorfmorgen
    }
    for (let c = FROM; c < CHAPTERS.length && c < ONLY; c++) {
      const [name, fn] = CHAPTERS[c];
      log(`=== Kapitel ${c + 1}: ${name}`);
      const t0 = Date.now();
      await fn();
      await waitIdle();
      const s = await st();
      const flucht = JSON.parse(await ev('JSON.stringify(__auto.fluchtLog.splice(0))'));   // Fluchtversuche in diesem Kapitel (wt_auto.js)
      log(`    fertig in ${Math.round((Date.now() - t0) / 1000)} s | ${await party()} | Kämpfe ${s.battles}${flucht.length ? ` | Flucht: ${flucht.join('; ')}` : ''}`);
      log('    Inventar:', await ev('$gameParty.allItems().map(function(i){ return i.name + (i.itypeId === 2 ? "*" : "") + "x" + $gameParty.numItems(i); }).join(", ")'));
      log('    Schalter an:', await ev('$dataSystem.switches.map(function(n, i){ return i && $gameSwitches.value(i) ? n : ""; }).filter(Boolean).join(", ")'), '| Geheimnisse', await ev('$gameVariables.value(2)'));
      if (TEST) {
        await ev(`$gameSystem.onBeforeSave(); DataManager.saveGame(${c + 1}); true`);
        fs.writeFileSync(path.join(WORK, `stand${c + 1}.txt`), await ev(`StorageManager.loadFromWebStorage(${c + 1})`));
      }
    }
  } catch (e) {
    log('FEHLER:', e.message);
    try { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(WORK, 'fehler.png'), Buffer.from(r.result.data, 'base64')); log('Bild:', path.join(WORK, 'fehler.png')); } catch (x) { }
    try { log('Kampf:', await ev('JSON.stringify(__auto.blog)')); } catch (x) { }
    log('Spiel-Fehler:', logs.length ? logs.join('\n') : 'keine');
    if (pullTimer) clearInterval(pullTimer);
    ws.close(); proc.kill(); process.exit(1);
  }
  log('Durchlauf fertig in', Math.round((Date.now() - startT) / 60000), 'min. Spiel-Fehler:', logs.length ? logs : 'keine');
  if (TEST) { ws.close(); proc.kill(); process.exit(0); }

  await sleep(5000);
  await mark('Ende – danke fürs Zuschauen!');
  await sleep(6000);
  clearInterval(pullTimer);
  await ev('__rec.mr.stop(); true');
  for (let i = 0; i < 60; i++) { await sleep(500); await module.exports.pull(); if (await ev('__rec.stopped && __rec.chunks.length === 0')) break; }
  await module.exports.pull();
  const marks = JSON.parse(await ev('JSON.stringify(__auto.log)'));
  fs.writeFileSync(path.join(WORK, 'marks.json'), JSON.stringify(marks, null, 2));
  ws.close(); proc.kill();
  log('webm:', (fs.statSync(webm).size / 1048576).toFixed(1) + ' MB');
  const ts = t => { const ms = Math.max(0, Math.round(t * 1000)); const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`; };
  const srt = marks.map((mk, i) => { const end = i + 1 < marks.length ? Math.min(marks[i + 1].t, mk.t + 8) : mk.t + 6; return `${i + 1}\n${ts(mk.t)} --> ${ts(end)}\n{\\an8}${mk.text}\n`; }).join('\n');
  fs.writeFileSync(path.join(WORK, 'untertitel.srt'), srt, 'utf8');
  // Kapitelmarken fuer die Release-Notizen
  fs.writeFileSync(path.join(WORK, 'kapitel.txt'), marks.map(m => ts(m.t).slice(0, 8) + '  ' + m.text).join('\n'), 'utf8');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', 'walkthrough.webm',
    '-vf', "scale=1224:936:flags=neighbor,subtitles=untertitel.srt:force_style='FontName=Arial,FontSize=20,PrimaryColour=&H00E8F0F4,OutlineColour=&H00000000,BorderStyle=1,Outline=2,Shadow=1,MarginV=14'",
    '-r', '30', '-c:v', 'libx264', '-preset', 'medium', '-crf', '25', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', path.resolve(outMp4)], { cwd: WORK, stdio: 'inherit' });
  log('Video:', outMp4, (fs.statSync(outMp4).size / 1048576).toFixed(1) + ' MB');
  process.exit(0);
})().catch(e => { console.error('FEHLER:', e.message); process.exit(1); });
