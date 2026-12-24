// Stummer Klangtest fuer WeltKlang im echten Spiel (Update v0.2, Punkt 2).
// Headless-Chrome mit --mute-audio (Werkzeuge/karte/renderer.cjs), im Spiel sofort AudioManager.masterVolume = 0.
// Spielt ein neues Spiel und prueft nach jedem Schritt Musik (BGM), Grundgeraeusch (BGS), Schleifen und Einzellaute
// gegen die Erwartungswerte der Spezifikation (T1 bis T18, dazu T16b/c: Szenen und Kampf mitten in einer Szene im Notbetrieb,
// T10b: alter Spielstand an Bord mit Ship1, T10c: Spielstand aus
// einem anderen Datenstand auf inzwischen gesperrtem Feld und in einem Innenraum mit Raumton,
// T19: berechnete Lautstaerke-Huellkurve der Schleifen sowie von BGM und BGS ueber eine Schattenspur mit AudioWorklet, dazu
// abtastgenau jeder einzelne Wert gegen seine Nachbarn; T19 a2: Laden eines Spielstands aus einem anderen Datenstand im Gasthaus;
// seit den Kleinigkeiten vor dem Release T19 e2: Startblitz bei leerer Zeitleiste, T19 g2: Regler waehrend einer Einblendung
// mit Ziel 0, T19 h in einem eigenen, frischen Audio-Kontext mit mindestens 25 kritischen Neuplanungen).
// Aufruf: node t_klang.cjs [ausgabeordner]      (Port 8470, CDP 9350; änderbar über TK_PORT und TK_CDP)
//         TK_NUR=T19 node t_klang.cjs [ordner]  nur T19 nach einem neuen Spiel (z. B. Gegenprobe mit einer alten Plugin-Kopie)
//         TK_NUR=T15 node t_klang.cjs [ordner]  nur T15 auf der Messstrecke nach einem neuen Spiel (Serien, Gegenprobe)
//         TK_NUR=T10c node t_klang.cjs [ordner] nur T10c (alter Spielstand auf gesperrtem Feld und im Innenraum) nach einem neuen Spiel
//         TK_NUR=T17 node t_klang.cjs [ordner]  nur T17 (Handy-Pfad, auch mit Menue und stillem Neuaufbau kurz nach dem Wechsel)
// Schreibt nur Protokolle in den Ausgabeordner (Spielstaende landen im Temp-Browserprofil).
const fs = require('fs');
const path = require('path');
const os = require('os');
const { start } = require('../karte/renderer.cjs');

const PROJ = path.resolve(__dirname, '../../Projekt');
const OUT = process.argv[2] || path.join(os.tmpdir(), 'owrpg-klangtest');
fs.mkdirSync(OUT, { recursive: true });
const rdData = f => JSON.parse(fs.readFileSync(path.join(PROJ, 'data', f), 'utf8'));
const D = rdData('WeltKlang.json');
const K = 200, R = 12;

// ---------- Erwartungswerte (aus der Spezifikation 3.2/3.3/3.6, bewusst nicht aus klang.mjs) ----------
const A = (name, volume) => ({ name, volume });
const GEBIET_SOLL = {
  wiese: [A('Field2', 87), A('Night', 45)], wald: [A('03_Fantasy_Forest', 89), A('Wind4', 22)], steppe: [A('Field1', 81), A('Wind1', 70)],
  wueste: [A('03_Passage_of_Eternal_Times', 99), A('Wind4', 40)], schnee: [A('03_Ice_Labyrinth', 82), A('Wind2', 70)], taiga: [A('Theme5', 100), A('Wind2', 45)],
  sumpf: [A('03_The_Calm', 100), A('Night', 70)], berg: [A('03_Adventurers', 100), A('Wind3', 50)], schatten: [A('03_Creeping_Darkness', 79), A('Darkness', 20)],
  'ort:Lindenfeld': [A('Town2', 92), A('Night', 35)], 'ort:Möwenkap': [A('Town3', 100), A('Wind1', 40)], 'ort:Sylvenheim': [A('Town8', 100), A('Wind4', 15)],
  'ort:Felsenhall': [A('Town7', 89), A('Wind3', 30)], 'ort:Oase Sahir': [A('Town5', 100), A('Wind4', 18)], 'ort:Frostwacht': [A('03_Snow_Town', 89), A('Wind2', 55)],
  'ort:Moorwinkel': [A('Town1', 100), A('Night', 55)], 'ort:Kreuzweg': [A('Town4', 100), A('People1', 50)]
};
const DUNGEON_SOLL = { 300: 'Dungeon1', 301: 'Dungeon2', 302: 'Dungeon3', 303: 'Dungeon1', 304: 'Dungeon2', 305: 'Dungeon3', 306: 'Dungeon2', 307: 'Dungeon3' };

// ---------- Ergebnisse ----------
const ergebnisse = [];
let tkEv = null;      // ev() der Testseite: die letzte Pruefung steht in TK.schritt (Kontext der T15-Spitze)
const NUR = process.env.TK_NUR || '';
function ok(name, bed, detail = '') {
  ergebnisse.push({ name, ok: !!bed, detail });
  if (tkEv) { try { tkEv(`window.TK && (TK.schritt = ${JSON.stringify(name)}, 1)`).catch(() => {}); } catch (e) { /* Seite weg */ } }
  console.log((bed ? 'OK      ' : 'FEHLER  ') + name + (detail ? '  ' + detail : ''));
  return !!bed;
}
const fmt = a => a && a.name ? `${a.name}/${a.volume}` : '-';
const gleich = (a, b) => (!a || !a.name) && (!b || !b.name) ? true : !!(a && b && a.name === b.name && a.volume === b.volume);

// ---------- Vorab aus den Projektdaten ----------
const karten = {};
const karte = id => karten[id] || (karten[id] = rdData(`Map${String(id).padStart(3, '0')}.json`));
const kern = (x, y) => x >= R && y >= R && x < R + K && y < R + K;
const zuWelt = (mapId, x, y) => { const i = mapId - 1; return { x: (i % 5) * K + x - R, y: Math.floor(i / 5) * K + y - R }; };
const zuKarte = (wx, wy) => { const cx = Math.min(4, Math.floor(wx / K)), cy = Math.min(4, Math.floor(wy / K)); return { mapId: 1 + cy * 5 + cx, x: wx - cx * K + R, y: wy - cy * K + R }; };
const region = (wx, wy) => { const p = zuKarte(wx, wy), m = karte(p.mapId); return m.data[(5 * m.height + p.y) * m.width + p.x]; };
const zoneNr = (wx, wy) => D.raster.daten.charCodeAt(Math.floor(wy / 8) * 125 + Math.floor(wx / 8)) - 48;
const zoneKey = (wx, wy) => D.zonen[zoneNr(wx, wy)].key;
// Tueren der Welt zu Innenraeumen und Dungeons (erste im Kern), Ausgaenge zurueck auf die Welt
const tueren = {}, ausgaenge = {};
for (let id = 1; id <= 25; id++) for (const e of karte(id).events) if (e) for (const pg of e.pages) for (const c of pg.list)
  if (c.code === 201 && c.parameters[0] === 0 && c.parameters[1] >= 31 && kern(e.x, e.y) && !tueren[c.parameters[1]])
    tueren[c.parameters[1]] = { welt: zuWelt(id, e.x, e.y), x: c.parameters[2], y: c.parameters[3] };
for (const id of [...Object.keys(D.innen).map(Number), ...Object.keys(DUNGEON_SOLL).map(Number)]) {
  for (const e of karte(id).events) if (e && !ausgaenge[id]) for (const pg of e.pages) for (const c of pg.list)
    if (c.code === 201 && c.parameters[0] === 0 && c.parameters[1] >= 1 && c.parameters[1] <= 25 && !ausgaenge[id]) ausgaenge[id] = zuWelt(c.parameters[1], c.parameters[2], c.parameters[3]);
}
// Schiffsplatz: Befehl 202 (Fahrzeug setzen) der Hafenmeisterin
let schiffsplatz = null;
for (let id = 1; id <= 25 && !schiffsplatz; id++) for (const e of karte(id).events) if (e) for (const pg of e.pages) for (const c of pg.list)
  if (c.code === 202 && c.parameters[0] === 1 && c.parameters[1] === 0) schiffsplatz = zuWelt(c.parameters[2], c.parameters[3], c.parameters[4]);
// gerade Strecke ueber eine Teilkartengrenze mit gleicher Landzone auf beiden Seiten
function grenzeGleicheZone() {
  for (let k = 1; k <= 4; k++) for (let wy = 40; wy < 960; wy++) {
    if (wy % K < 20 || wy % K > 180) continue;
    const z0 = zoneNr(K * k - 12, wy); let gut = z0 >= 2 && z0 <= 10;
    for (let wx = K * k - 12; wx <= K * k + 12 && gut; wx++) if (zoneNr(wx, wy) !== z0 || [1, 2, 12, 13].includes(region(wx, wy))) gut = false;
    if (gut) return { x0: K * k - 8, y: wy, zone: D.zonen[z0].key };
  }
  return null;
}
// gerade Strecke nach Osten: 24 Felder Gebiet A, dann 16 Felder Gebiet B (oder Ort), innerhalb einer Teilkarte
function grenzeZonen(zuOrt) {
  for (let wy = 30; wy < 970; wy += 3) {
    if (wy % K < 20 || wy % K > 180) continue;
    for (let cx = 4; cx < 122; cx++) {
      const x = cx * 8, a = zoneNr(x - 24, wy), b = zoneNr(x, wy);
      if (a === b || a < 2 || a > 10) continue;
      if (zuOrt ? !(b >= 11) : !(b >= 2 && b <= 10)) continue;
      if (Math.floor((x - 24) / K) !== Math.floor((x + 16) / K) || (x - 24) % K < 20 || (x + 16) % K > 180) continue;
      let gut = true;
      for (let wx = x - 24; wx < x && gut; wx++) if (zoneNr(wx, wy) !== a) gut = false;
      for (let wx = x; wx < x + 16 && gut; wx++) if (zoneNr(wx, wy) !== b) gut = false;
      if (gut) return { start: x - 12, grenze: x, y: wy, a: D.zonen[a].key, b: D.zonen[b].key };
    }
  }
  return null;
}
// Meeresstrecke ueber eine Teilkartengrenze (Region 1 = tiefes Meer)
function meerGrenze() {
  for (let k = 1; k <= 4; k++) for (let wy = 30; wy < 970; wy++) {
    if (wy % K < 20 || wy % K > 180) continue;
    let gut = true;
    for (let wx = K * k - 14; wx <= K * k + 14 && gut; wx++) if (region(wx, wy) !== 1) gut = false;
    if (gut) return { x0: K * k - 10, y: wy };
  }
  return null;
}
const ortVon = (wx, wy) => { const z = zoneKey(wx, wy); return z.startsWith('ort:') ? z.slice(4) : null; };
const median = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };

(async () => {
  const t0 = Date.now();
  const B = await start({ port: +process.env.TK_PORT || 8470, cdp: +process.env.TK_CDP || 9350 });
  const { ev, send, sleep, errors } = B;
  tkEv = ev;
  const evG = async expr => {   // mit Nutzergeste (fuer AudioContext.resume)
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true, userGesture: true });
    if (r.result && r.result.exceptionDetails) throw new Error('Seitenfehler: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 600));
    return r.result.result.value;
  };
  const warte = async (expr, ms = 20000, takt = 50) => {
    const bis = Date.now() + ms;
    while (Date.now() < bis) { try { if (await ev(expr)) return true; } catch (e) { /* Szene im Wechsel */ } await sleep(takt); }
    throw new Error('Zeitueberschreitung beim Warten auf: ' + expr.slice(0, 160));
  };
  const J = async expr => JSON.parse(await ev(`JSON.stringify(${expr})`));
  try {
    // ---------- Spiel laden, sofort stumm ----------
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `
      window.__fehler = [];
      (function(){ var ce = console.error; console.error = function() { try { window.__fehler.push(Array.prototype.map.call(arguments, function(a){ return a && a.stack ? a.stack : String(a); }).join(' ')); } catch (e) {} return ce.apply(console, arguments); }; })();
      window.addEventListener('error', function(e) { window.__fehler.push('error: ' + e.message); });
      (function stumm() { if (window.AudioManager && window.WebAudio && window.Graphics) { AudioManager.masterVolume = 0; } if (!window.__stummFertig) setTimeout(stumm, 5); })();` });
    errors.length = 0;   // Ausnahmen der Hilfsseite des Kartenrenderers (ohne pixi-picture) zaehlen nicht, nur das Spiel
    await send('Page.navigate', { url: `http://127.0.0.1:${B.port}/index.html` });
    await warte('!!(window.SceneManager && SceneManager._scene && SceneManager._scene.constructor === Scene_Title && SceneManager._sceneStarted)', 60000, 100);
    await ev('AudioManager.masterVolume = 0; window.__stummFertig = true; true');
    const ctxStatus = await evG('WebAudio._context ? WebAudio._context.resume().then(function(){ return WebAudio._context.state; }) : "kein AudioContext"');
    ok('Start: AudioContext laeuft (stumm)', ctxStatus === 'running', ctxStatus);
    ok('Start: Master-Lautstaerke 0', await ev('AudioManager.masterVolume === 0 && WebAudio._masterGainNode.gain.value === 0'));

    // ---------- Hilfen im Spiel ----------
    await ev(`(function(){
      var T = window.TK = { spy: [], proto: [], seMark: 0, maxAktiv: 0, ruhig: false };
      var am = AudioManager;
      function wrap(fn, auf) { var o = am[fn]; am[fn] = function(a, b) { try { auf(a, b); } catch (e) {} return o.apply(this, arguments); }; }
      ['playBgm', 'playBgs', 'playMe', 'playSe', 'playStaticSe'].forEach(function(fn) { wrap(fn, function(a, pos) { T.spy.push({ f: Graphics.frameCount, fn: fn, name: a && a.name, vol: a && a.volume, pan: a && a.pan, pos: pos }); }); });
      wrap('createBuffer', function(ordner, name) { T.spy.push({ f: Graphics.frameCount, fn: 'createBuffer', ordner: ordner, name: name }); });
      ['stopBgm', 'stopBgs', 'fadeOutBgm', 'fadeOutBgs'].forEach(function(fn) { wrap(fn, function() { T.spy.push({ f: Graphics.frameCount, fn: fn }); }); });
      // vollstaendiger Mitschnitt des WeltKlang-Protokolls (das Plugin haelt nur die letzten Eintraege)
      var pr = WeltKlang.protokoll, pp = pr.push; pr.push = function(e) { T.proto.push(e); return pp.apply(pr, arguments); };
      // Ruhe: Gegner weg, keine Eigenbewegung, beim Testlaufen keine Ereignisse
      T.gegnerWeg = function() { if (!$gameMap) return; $gameMap.events().forEach(function(e) { if (e.event().name === 'Gegner') e.erase(); }); };
      Game_Event.prototype.updateSelfMovement = function() {};
      var sme = Game_Player.prototype.startMapEvent; Game_Player.prototype.startMapEvent = function() { if (!T.ruhig) sme.apply(this, arguments); };
      // Szenenstart merken (Echtzeit und Audiozeit): dort plant WeltKlang Blenden und Rampen
      var st = Scene_Map.prototype.start; Scene_Map.prototype.start = function() { st.call(this); T.gegnerWeg(); T.startW = performance.now(); T.startC = WebAudio._context ? WebAudio._context.currentTime : 0; };
      WeltNahtlos.afterSwap.push(function() { T.gegnerWeg(); });
      setInterval(function() { var S = WeltKlang._zustandIntern(); if (!S) return; var n = 0; for (var k in S.schichten) if (S.schichten[k].weg < 0) n++; if (n > T.maxAktiv) T.maxAktiv = n; }, 50);
      T.welt = function(wx, wy, d) { var p = WeltNahtlos.chunkPosOf(wx, wy); $gamePlayer.reserveTransfer(p.mapId, p.x, p.y, d || 2, 2); return p; };
      T.bereit = function(mapId, x, y) { var s = SceneManager._scene; return !!(s && s.constructor === Scene_Map && SceneManager._sceneStarted && s.isActive() && !SceneManager.isSceneChanging() &&
        !$gamePlayer.isTransferring() && (!mapId || $gameMap.mapId() === mapId) && (x === undefined || ($gamePlayer.x === x && $gamePlayer.y === y))); };
      T.gehe = function(d, n, speed) { return new Promise(function(res) { var i = 0, p = $gamePlayer; p.setThrough(true); p.setMoveSpeed(speed || 4); T.ruhig = true;
        var t = setInterval(function() { var s = SceneManager._scene; if (!(s && s.constructor === Scene_Map && s.isActive())) return; if (p.isMoving()) return;
          if (i >= n) { clearInterval(t); p.setThrough(false); p.setMoveSpeed(4); T.ruhig = false; res(i); return; } p.moveStraight(d); i++; }, 8); }); };
      T.lage = function() { var z = WeltKlang.zustand(), w = WeltNahtlos.isWorldMap($gameMap.mapId()) ? WeltNahtlos.worldPos() : null;
        var b = am._bgmBuffer, g = b && b._gainNode ? b._gainNode.gain.value : null;
        return { map: $gameMap.mapId(), w: w, zone: z.zone, bgm: z.bgm, bgs: z.bgs, schichten: z.schichten, raum: z.raum, ausl: z.auslaeufer, gain: g, soll: b ? b._volume : null, spielt: !!(b && b.isPlaying()) }; };
      T.mark = function() { T.m = { spy: T.spy.length, proto: T.proto.length }; return true; };
      T.seit = function(fn) { return T.spy.slice(T.m.spy).filter(function(e) { return !fn || e.fn === fn; }); };
      T.protoSeit = function(art) { return T.proto.slice(T.m.proto).filter(function(e) { return !art || e.art === art; }); };
      T.seSeit = function() { var out = {}; for (var i = T.seMark; i < T.spy.length; i++) { var e = T.spy[i]; if (e.fn === 'playStaticSe' || e.fn === 'playSe') out[e.name] = (out[e.name] || 0) + 1; }
        T.seMark = T.spy.length; return Object.keys(out).map(function(k) { return k + ' x' + out[k]; }).join(', ') || '-'; };
      T.blendeFertig = function() { var b = am._bgmBuffer; return !!(b && b.isPlaying() && b._gainNode && Math.abs(b._gainNode.gain.value - b._volume) < 0.01); };
      // T15: Rechenzeit von WeltKlang je Bild (WeltKlang.messung.letzteMs), dazu Zeit, Bildnummer, letzte Pruefung und Protokoll der Spitze
      T.bz = { n: 0, ms: [], max: null, ueber: [] };
      var smu = Scene_Map.prototype.update;
      Scene_Map.prototype.update = function() { var M0 = WeltKlang.messung, n0 = M0.bilder; smu.call(this); var M = WeltKlang.messung;
        if (M !== M0 || M.bilder === n0 || typeof M.letzteMs !== 'number') return;
        var ms = M.letzteMs, B = T.bz, jetzt = new Date().toISOString().slice(11, 23) + ' UTC'; B.n++; B.ms.push(ms);
        if (!B.max || ms > B.max.ms) B.max = { ms: Math.round(ms * 1000) / 1000, perf: Math.round(performance.now()), uhr: jetzt, bild: Graphics.frameCount, wkBild: WeltKlang._zustandIntern().bild, karte: $gameMap.mapId(),
          nach: T.schritt || '-', proto: T.proto.slice(-4).map(function(e) { return e.art + (e.name ? ' ' + e.name : '') + (e.info ? ' (' + e.info + ')' : ''); }) };
        if (ms > 1.05) B.ueber.push({ ms: Math.round(ms * 100) / 100, bild: Graphics.frameCount, uhr: jetzt, nach: T.schritt || '-' }); };   // performance.now() misst in Schritten von 0,1 ms
      return true; })()`);

    const lage = () => J('TK.lage()');
    // Protokollzeile je Schritt: Karte, Weltfeld, Zone, BGM, BGS, Schichten, gespielte SE seit dem letzten Schritt
    const schritt = async titel => {
      const l = await lage(), se = await ev('TK.seSeit()');
      console.log(`    [${titel}] Karte ${l.map}${l.w ? ` (${l.w.x},${l.w.y})` : ''}, Zone ${l.zone || '-'}, BGM ${fmt(l.bgm)}, BGS ${fmt(l.bgs)}, Schichten ${l.schichten.map(s => s.name + (s.weg ? '(aus)' : '')).join('+') || '-'}, SE ${se}`);
      return l;
    };
    // Testpunkte koennen auf gesperrten Feldern liegen (berg 572,348 steht seit der Tiefe auf einem Fels): waehrend des Wechsels
    // durchlaessig, sonst setzt die Feldrettung der Orte (Tiefe B1, paralleles Ereignis in den Teilkarten von Felsenhall und
    // Lindenfeld) die Figur auf ein freies Feld. Die Feldrettung loescht sich nach ihrem ersten Lauf bis zum naechsten Kartenstart.
    const nachWelt = async (wx, wy, d = 2) => {
      await ev('$gamePlayer.setThrough(true)');
      const p = await J(`TK.welt(${wx}, ${wy}, ${d})`);
      await warte(`TK.bereit(${p.mapId}, ${p.x}, ${p.y}) && !$gameMap.events().some(function(e) { return !e._erased && e.event() && e.event().name === 'Feldrettung'; })`); await ev('$gamePlayer.setThrough(false)'); await sleep(120);
      return p;
    };
    const nachKarte = async (mapId, x, y, d = 2) => {
      await ev(`$gamePlayer.reserveTransfer(${mapId}, ${x}, ${y}, ${d}, 2); true`);
      await warte(`TK.bereit(${mapId}, ${x}, ${y})`); await sleep(120);
    };
    const gehe = (d, n, speed = 4) => ev(`TK.gehe(${d}, ${n}, ${speed})`);
    const setze = async (wx, wy) => { const p = await J(`WeltNahtlos.chunkPosOf(${wx}, ${wy})`); if (p.mapId !== await ev('$gameMap.mapId()')) return nachWelt(wx, wy); await ev(`$gamePlayer.locate(${p.x}, ${p.y}); true`); await sleep(200); return p; };
    const blende = async (ms = 6000) => { const t = Date.now(); try { await warte('TK.blendeFertig()', ms, 30); return Date.now() - t; } catch (e) { return null; } };
    const schicht = (l, name) => (l.schichten || []).find(s => s.name === name && !s.weg);
    const zr = n => ev(`WeltKlang.zeitraffer = ${n}; true`);
    // Spielstand 1 ueber den Ladebildschirm laden (wie ein Spieler)
    const lade = async () => {
      await ev('SceneManager.push(Scene_Load); true');
      await warte('SceneManager._scene.constructor === Scene_Load && SceneManager._sceneStarted', 10000); await sleep(300);
      await ev('TK.mark(); var s = SceneManager._scene; s._listWindow.select(0); s.onSavefileOk(); true');
      await warte('TK.bereit()', 15000); await sleep(1500);
      await ev('AudioManager.masterVolume = 0; true');
    };
    let stegT11 = null;   // Steg neben dem Schiff (aus T11, fuer T10b)

    // ---------- T19 Huellkurven (Nachbesserungen vom 15.12.2026) ----------
    // Schattenspur je Gain-Knoten der Schleifen und der Kanalpuffer (BGM, BGS): Legt MV in _createNodes den Gain-Knoten an,
    // entsteht daneben ConstantSource 1 -> Gain -> AudioWorklet (kleinster und groesster Wert je Renderquantum, lueckenlos)
    // -> Gain 0. Jeder Automationsaufruf und jede value-Zuweisung an der echten Spur geht 1:1 auch auf die Schattenspur, die
    // Quelle wird mit _connectNodes verbunden. Die Schattenspur zeigt so die wirklich berechnete Lautstaerke, auch kurze Einbrueche.
    // (Bis 15.12.2026 fielen Kamin- und Lagerfeuerschleifen mit cancelAndHoldAtTime im Stillstand immer wieder auf 0.)
    const t19 = async () => {
      await ev(`(async function(){ var ctx = WebAudio._context, SR = ctx.sampleRate, H = TK.huelle = { alt: {}, spuren: [], auto: 0, probe: [], szene: null, verz: 0, id: 0 };
        // Je Renderquantum kleinster und groesster Wert; dazu jeder einzelne Wert gegen seine Nachbarn (auch ueber Blockgrenzen):
        // Ausreisser = ausserhalb [min(Nachbarn) - 0,0015, max(Nachbarn) + 0,0015]. Eine Rampe aendert sich je Wert hoechstens um
        // 1/960 (kuerzeste Rampe 0,02 s), ein Sprung liegt immer an einem Nachbarn; nur ein einzelner abweichender Wert faellt auf.
        var code = "class Rec extends AudioWorkletProcessor{constructor(){super();this.k=0;this.f0=0;this.mn=new Float32Array(32);this.mx=new Float32Array(32);this.halt=false;" +
          "this.p1=NaN;this.p2=NaN;this.lf=-1;this.aus=[];this.w=0;" +
          "this.port.onmessage=e=>{if(e.data==='halt')this.halt=true;if(e.data==='f')this.f();};}" +
          "f(){if(this.k||this.aus.length){this.port.postMessage({f:this.f0,mn:this.mn.slice(0,this.k),mx:this.mx.slice(0,this.k),aus:this.aus,w:this.w});this.k=0;this.aus=[];}}" +
          "process(inp){const i=inp[0],F=currentFrame;let mn=0,mx=0;if(i&&i.length&&i[0]){const c=i[0];mn=c[0];mx=c[0];if(this.lf!==F-1){this.p1=NaN;this.p2=NaN;}" +
          "for(let j=0;j<c.length;j++){const v=c[j];if(v<mn)mn=v;if(v>mx)mx=v;const a=this.p2,x=this.p1;" +
          "if(a===a&&x===x){const lo=a<v?a:v,hi=a<v?v:a;if((x<lo-0.0015||x>hi+0.0015)&&this.aus.length<64)this.aus.push([F+j-1,x,a,v]);}this.p2=this.p1;this.p1=v;}" +
          "this.lf=F+c.length-1;this.w+=c.length;}else{this.p1=NaN;this.p2=NaN;this.lf=-1;}" +
          "if(this.k===0)this.f0=currentFrame;this.mn[this.k]=mn;this.mx[this.k]=mx;if(++this.k===32)this.f();return !this.halt;}}registerProcessor('tk-huelle',Rec);";
        H.recUrl = URL.createObjectURL(new Blob([code], { type: 'application/javascript' }));   // auch fuer den eigenen Kontext in h)
        await ctx.audioWorklet.addModule(H.recUrl);
        ['setValueAtTime', 'linearRampToValueAtTime', 'exponentialRampToValueAtTime', 'setTargetAtTime', 'setValueCurveAtTime', 'cancelScheduledValues', 'cancelAndHoldAtTime'].forEach(function(fn) {
          var o = AudioParam.prototype[fn]; if (!o) return; H.alt[fn] = o;
          AudioParam.prototype[fn] = function() { var sp = this.__tk; if (fn === 'cancelScheduledValues' && sp && !sp.aus) H.neuplanung(sp, arguments[0]);
            var r = o.apply(this, arguments); if (sp && !sp.aus) { o.apply(sp.shp, arguments); if (H.szene && sp.ordner === 'bgs') H.auto++; } return r; };
        });
        // Neuplanung: laeuft die alte Rampe noch, und liegt t * Abtastrate knapp ueber der Blockgrenze F (kritischer Fall bis Nachbesserung 4)?
        H.np = []; H.quelle = null;
        H.neuplanung = function(sp, t) { var b = sp.buf, p = b._wkPlan, ts = t * SR, F = Math.round(ts), e = { id: sp.id, t: t, F: F, ab: ts - F, q: H.quelle, sz: H.szene };
          if (p && p.g === b._gainNode) { e.laeuft = p.t1 > t; e.v0 = p.v0; e.von = t >= p.t1 ? p.v1 : t <= p.t0 ? p.v0 : p.v0 + (p.v1 - p.v0) * (t - p.t0) / (p.t1 - p.t0); }
          H.np.push(e); };
        H.dv = Object.getOwnPropertyDescriptor(AudioParam.prototype, 'value');
        Object.defineProperty(AudioParam.prototype, 'value', { configurable: true, enumerable: H.dv.enumerable, get: H.dv.get,
          set: function(v) { H.dv.set.call(this, v); var sp = this.__tk; if (sp && !sp.aus) { H.dv.set.call(sp.shp, v); if (H.szene && sp.ordner === 'bgs') H.auto++; } } });
        var BACP = (window.BaseAudioContext || window.AudioContext).prototype; H.cg = BACP.createGain;
        BACP.createGain = function() { var g = H.cg.apply(this, arguments), b = H.aktuell; if (b && this === ctx && /audio\\/(bgm|bgs)\\//.test(b._url || '')) H.neu(g, b); return g; };
        // Vorrat laufender Aufzeichner: Ein neuer AudioWorkletNode beginnt erst nach einigen Renderquanten (unter Last laenger);
        // der Start einer Spur waere dann nicht aufgezeichnet. Darum bekommt jede neue Spur einen schon laufenden Aufzeichner.
        H.pool = []; H.zu = false;
        H.neuRec = function() {
          var rec = new AudioWorkletNode(ctx, 'tk-huelle', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1] }), sink = H.cg.call(ctx);
          H.alt.setValueAtTime.call(sink.gain, 0, 0); rec.connect(sink); sink.connect(WebAudio._masterGainNode);
          var e = { rec: rec, sink: sink, sp: null };
          rec.port.onmessage = function(m) { if (e.sp) e.sp.ch.push(m.data); };
          return e;
        };
        for (var i = 0; i < 8; i++) H.pool.push(H.neuRec());
        H.nimm = function() { var e = H.pool.shift() || H.neuRec(); setTimeout(function() { if (!H.zu) H.pool.push(H.neuRec()); }, 0); return e; };
        H.neu = function(g, b) {
          var src = ctx.createConstantSource(), sg = H.cg.call(ctx), e = H.nimm();
          sg.connect(e.rec); src.start();
          var sp = { id: ++H.id, ordner: /audio\\/bgm\\//.test(b._url) ? 'bgm' : 'bgs', name: decodeURIComponent(String(b._url).replace(/^.*\\/|\\.[^.]*$/g, '')), buf: b, shp: sg.gain,
            src: src, sg: sg, rec: e.rec, sink: e.sink, tVerb: null, ende: null, aus: false, ch: [], fadeT: null, fadeVol: null };
          e.sp = sp;
          g.gain.__tk = sp; H.spuren.push(sp);
        };
        H.cn = WebAudio.prototype._createNodes;
        WebAudio.prototype._createNodes = function() { H.aktuell = this; try { return H.cn.apply(this, arguments); } finally { H.aktuell = null; } };
        H.co = WebAudio.prototype._connectNodes;
        WebAudio.prototype._connectNodes = function() { var r = H.co.apply(this, arguments), sp = this._gainNode && this._gainNode.gain.__tk; if (sp && sp.tVerb === null) { sp.tVerb = ctx.currentTime; sp.src.connect(sp.sg); } return r; };
        H.weg = function(sp) { sp.aus = true; try { sp.rec.port.postMessage('halt'); sp.src.stop(); sp.src.disconnect(); sp.sg.disconnect(); sp.rec.disconnect(); sp.sink.disconnect(); } catch (e) { /* schon weg */ } };
        H.rn = WebAudio.prototype._removeNodes;
        WebAudio.prototype._removeNodes = function() { var sp = this._gainNode && this._gainNode.gain.__tk;
          if (sp && sp.ende === null) { sp.ende = ctx.currentTime; setTimeout(function() { try { sp.rec.port.postMessage('f'); } catch (e) { /* weg */ } setTimeout(function() { H.weg(sp); }, 150); }, 400); }
          return H.rn.apply(this, arguments); };
        // Belastungsprobe (Fall e): Verzoegerung zwischen MVs Start und dem folgenden fadeIn, damit sicher ein Renderblock dazwischen faellt
        H.sp = WebAudio.prototype._startPlaying;
        WebAudio.prototype._startPlaying = function() { var r = H.sp.apply(this, arguments); if (H.verz > 0 && this._gainNode && this._gainNode.gain.__tk) { var bis = performance.now() + H.verz; while (performance.now() < bis) { /* warten */ } } return r; };
        H.meStopp = null; H.sm = AudioManager.stopMe;   // ME-Ende in Audiozeit (erster stopMe-Aufruf mit laufendem ME)
        AudioManager.stopMe = function() { if (this._meBuffer && H.meStopp === null) H.meStopp = ctx.currentTime; return H.sm.apply(this, arguments); };
        H.fi = WebAudio.prototype.fadeIn;
        WebAudio.prototype.fadeIn = function(d) { var sp = this._gainNode && this._gainNode.gain.__tk; if (sp && this.isReady() && sp.fadeT === null) { sp.fadeT = ctx.currentTime; sp.fadeVol = this._volume; } return H.fi.apply(this, arguments); };
        H.iv = setInterval(function() { if (!H.szene) return; var S = WeltKlang._zustandIntern(), ct = ctx.currentTime;
          for (var k in S.schichten) { var s = S.schichten[k], sp = s.buf._gainNode && s.buf._gainNode.gain.__tk; if (!sp) continue;
            H.probe.push({ sz: H.szene, ct: ct, k: k, id: sp.id, ziel: s.ziel, weg: s.weg >= 0, ein: s.einAb === null ? null : ct - s.einAb }); } }, 40);
        H.flush = function() { H.spuren.forEach(function(sp) { if (!sp.aus) try { sp.rec.port.postMessage('f'); } catch (e) { /* weg */ } }); return true; };
        H.mm = function(id, t0, t1) { var sp = H.spuren.filter(function(x) { return x.id === id; })[0]; if (!sp) return { n: 0, mn: null, mx: null };
          var f0 = t0 * SR, f1 = t1 * SR, mn = Infinity, mx = -Infinity, n = 0;
          for (var i = 0; i < sp.ch.length; i++) { var c = sp.ch[i]; if (c.f + c.mn.length * 128 <= f0 || c.f >= f1) continue;
            for (var j = 0; j < c.mn.length; j++) { var f = c.f + j * 128; if (f + 128 <= f0 || f >= f1) continue; n++; if (c.mn[j] < mn) mn = c.mn[j]; if (c.mx[j] > mx) mx = c.mx[j]; } }
          return { n: n, mn: n ? mn : null, mx: n ? mx : null }; };
        // Wie mm, aber ohne fuehrende Renderquanten, die ganz 0 sind (hoechstens 4; fuer T19 a und a2, Nachbesserung 5): Der
        // Aufzeichner haengt ab dem Anlegen des Knotens an der Schattenspur, deren Quelle erst ab _connectNodes. Faellt dazwischen
        // eine Blockgrenze, stehen am Anfang des Fensters Bloecke ohne Signal (0), obwohl der echte Knoten nie 0 war; der Ton
        // beginnt erst danach (gesehen bei 3 ms zwischen Anlegen und Verbinden). Eine Einblendung bleibt sichtbar (nach dem ersten
        // Block nicht mehr ganz 0), ein Einbruch ebenso (er folgt auf einen hoerbaren Wert); 5 und mehr Bloecke 0 zaehlen voll.
        H.mmAb = function(id, t0, t1) { var sp = H.spuren.filter(function(x) { return x.id === id; })[0]; if (!sp) return { n: 0, mn: null, mx: null, null0: 0 };
          var f0 = t0 * SR, f1 = t1 * SR, q = [];
          for (var i = 0; i < sp.ch.length; i++) { var c = sp.ch[i]; if (c.f + c.mn.length * 128 <= f0 || c.f >= f1) continue;
            for (var j = 0; j < c.mn.length; j++) { var f = c.f + j * 128; if (f + 128 <= f0 || f >= f1) continue; q.push([f, c.mn[j], c.mx[j]]); } }
          q.sort(function(a, b) { return a[0] - b[0]; });
          var s = 0; while (s < q.length && s < 4 && q[s][1] === 0 && q[s][2] === 0) s++;
          if (s === 4 && q.length > 4 && q[4][1] === 0 && q[4][2] === 0) s = 0;
          var mn = Infinity, mx = -Infinity; for (var k = s; k < q.length; k++) { if (q[k][1] < mn) mn = q[k][1]; if (q[k][2] > mx) mx = q[k][2]; }
          var n = q.length - s; return { n: n, mn: n ? mn : null, mx: n ? mx : null, null0: s }; };
        // Erste nb Renderquanten ab t0, fuehrende Quanten ganz 0 (hoechstens 4, wie mmAb) nicht mitgezaehlt (T19 e, e2;
        // Kleinigkeiten vor dem Release): Faellt eine Blockgrenze zwischen Anlegen und Verbinden der Schattenspur, rutscht das
        // Fenster um diese Quanten nach hinten und deckt trotzdem nb Quanten mit Signal ab. Ein Blitz ist nie ganz 0.
        H.mmN = function(id, t0, nb) { var sp = H.spuren.filter(function(x) { return x.id === id; })[0]; if (!sp) return { n: 0, mn: null, mx: null, null0: 0 };
          var f0 = t0 * SR, q = [];
          for (var i = 0; i < sp.ch.length; i++) { var c = sp.ch[i]; for (var j = 0; j < c.mn.length; j++) { var f = c.f + j * 128; if (f + 128 > f0) q.push([f, c.mn[j], c.mx[j]]); } }
          q.sort(function(a, b) { return a[0] - b[0]; });
          var s = 0; while (s < q.length && s < 4 && q[s][1] === 0 && q[s][2] === 0) s++;
          var w = q.slice(s, s + nb), mn = Infinity, mx = -Infinity; w.forEach(function(e) { if (e[1] < mn) mn = e[1]; if (e[2] > mx) mx = e[2]; });
          return { n: w.length, mn: w.length ? mn : null, mx: w.length ? mx : null, null0: s }; };
        H.fertigProbe = function() { var out = []; H.probe.forEach(function(e) { var m = H.mm(e.id, e.ct - 2048 / SR, e.ct); if (m.n < 8) return;
          out.push({ sz: e.sz, ct: e.ct, k: e.k, ziel: e.ziel, weg: e.weg, ein: e.ein, mn: m.mn, mx: m.mx }); }); return out; };
        H.spurVon = function(b) { var sp = b && b._gainNode && b._gainNode.gain.__tk; return sp ? sp.id : null; };
        // alle Ein-Wert-Ausreisser (wahlweise einer Spur) mit der Neuplanung am selben Blockanfang, dazu geprueft Werte
        H.ausreisser = function(id) { var out = { werte: 0, aus: [] }; H.spuren.forEach(function(sp) { if (id && sp.id !== id) return;
          sp.ch.forEach(function(c) { (c.aus || []).forEach(function(a) {
            var np = H.np.filter(function(e) { return e.id === sp.id && e.F === a[0]; })[0];
            out.aus.push({ spur: sp.ordner + '/' + sp.name, f: a[0], wert: a[1], davor: a[2], danach: a[3], np: np ? { q: np.q || 'rampe', ab: np.ab, v0: np.v0 } : null }); }); });
          var letzte = sp.ch.filter(function(c) { return c.w !== undefined; }).pop(); if (letzte) out.werte += letzte.w; }); return out; };
        H.ende = function() { clearInterval(H.iv); for (var fn in H.alt) AudioParam.prototype[fn] = H.alt[fn]; Object.defineProperty(AudioParam.prototype, 'value', H.dv); BACP.createGain = H.cg;
          WebAudio.prototype._createNodes = H.cn; WebAudio.prototype._connectNodes = H.co; WebAudio.prototype._removeNodes = H.rn; WebAudio.prototype._startPlaying = H.sp; WebAudio.prototype.fadeIn = H.fi; AudioManager.stopMe = H.sm;
          H.zu = true; H.spuren.forEach(H.weg);
          H.pool.forEach(function(e) { try { e.rec.port.postMessage('halt'); e.rec.disconnect(); e.sink.disconnect(); } catch (x) { /* weg */ } }); H.pool = [];
          return true; };
        return true; })()`);
      const ct = () => ev('WebAudio._context.currentTime');
      const tun = js => ev(`(function(){ var t = WebAudio._context.currentTime; ${js}; return t; })()`);   // Audiozeit und Aktion in einem Aufruf
      const flush = async () => { await ev('TK.huelle.flush()'); await sleep(250); };
      const mm = (id, t0, t1) => J(`TK.huelle.mm(${id}, ${t0}, ${t1})`);
      const meEnde = async () => { await warte('!AudioManager._meBuffer', 25000, 50); return ev('TK.huelle.meStopp'); };   // liefert das ME-Ende in Audiozeit
      const ME = '{ name: "Inn", volume: 90, pitch: 100, pan: 0 }';
      const spieleMe = () => ev(`TK.huelle.meStopp = null; AudioManager.playMe(${ME}); true`);
      const duckMe = D.regeln.duckMe;
      const p3 = v => v === null || v === undefined ? '-' : Number(v).toFixed(3);
      const pr = (v, z) => v === null || v === undefined || !z ? '-' : (100 * v / z).toFixed(1) + ' %';
      const szene = async (name, fn) => { await ev(`TK.huelle.szene = ${JSON.stringify(name)}; TK.huelle.auto = 0; true`); await fn(); return ev('(function(){ var H = TK.huelle, a = H.auto; H.szene = null; return a; })()'); };
      // BGS-Spur mit Schatten sicherstellen (ein vor T19 gestarteter Puffer hat keine): sonst das Grundgeraeusch neu starten
      const bgsSpur = async () => {
        let id = await ev('TK.huelle.spurVon(AudioManager._bgsBuffer)');
        if (id === null) { await ev('AudioManager.stopBgs(); WeltKlang._zustandIntern().erzwingen = true; true'); await sleep(2500); id = await ev('TK.huelle.spurVon(AudioManager._bgsBuffer)'); }
        return id;
      };
      const lfInn = Object.entries(D.innen).find(([, r]) => r.ort === 'Lindenfeld' && r.art === 'gasthaus');
      const lp = D.testpunkte['ort:Lindenfeld'], lf = D.testpunkte.lagerfeuer;
      // Schleifen: a) Gasthaus von Lindenfeld (Kaminschicht) nach der Einblendung, b) Lagerfeuer mit Reisendem, beides stehend
      await nachKarte(+lfInn[0], tueren[lfInn[0]].x, tueren[lfInn[0]].y, 8); await sleep(1500);
      const autoGast = await szene('gasthaus', () => sleep(6000));
      await nachWelt(lf[0] - 1, lf[1]); await sleep(1500);
      const autoFeuer = await szene('lagerfeuer', () => sleep(6000));
      // c) gleiche Stelle, aber neue Rampe in jedem Pflegetakt (Schwelle aus): prueft rampe() selbst bei Dauerpflege
      const schwelle = await ev('$dataWeltKlang.regeln.schichtSchwelle');
      const autoDauer = await szene('dauerpflege', async () => { await ev('$dataWeltKlang.regeln.schichtSchwelle = -1; true'); await sleep(5000); });
      await ev(`$dataWeltKlang.regeln.schichtSchwelle = ${schwelle === null || schwelle === undefined ? 'undefined' : schwelle}; true`);
      // d) zweimal am Lagerfeuer vorbeigehen: neue Schicht, Ziel aendert sich staendig
      await szene('gehen', async () => { for (let i = 0; i < 2; i++) { await nachWelt(lf[0] - 12, lf[1], 6); await sleep(2600); await gehe(6, 24, 4); await sleep(2600); } });
      await flush();
      const probe = await J('TK.huelle.fertigProbe()');
      fs.writeFileSync(path.join(OUT, 'klang_huelle.json'), JSON.stringify(probe));
      // Stehen: jedes Fenster (2048 Werte) nach der Einblendung innerhalb von 5 % um das Ziel (genauer: nie unter 0,95 * Ziel - 0,005).
      // Gehen: nie unter der Haelfte des kleinsten Ziels der letzten 0,35 s (- 0,01; Rampen laufen dem Ziel nach) und nie ueber dem
      // groessten Ziel der letzten Sekunde (+ 0,02), auch waehrend der Einblendung.
      const bewerte = (name, gehen) => {
        const proK = {}; let n = 0, einbruch = 0, ueber = 0, tief = Infinity, hoch = 0; const beisp = [];
        for (const e of probe.filter(x => x.sz === name)) (proK[e.k] = proK[e.k] || []).push(e);
        for (const [k, a] of Object.entries(proK)) for (let i = 1; i < a.length; i++) {
          const e = a[i]; if (e.weg) continue;
          const hi = Math.max(...a.filter(x => x.ct <= e.ct && x.ct >= e.ct - 1).map(x => x.ziel));
          if (e.mx > hi + 0.02) { ueber++; if (beisp.length < 3) beisp.push(`${k} bei ${e.ct.toFixed(2)} s: ${e.mx.toFixed(3)} > Ziel ${hi.toFixed(3)}`); }
          if (e.ein === null || e.ein < 1.2) continue;
          if (!gehen && Math.abs(e.ziel - a[i - 1].ziel) > 0.0005) continue;
          n++;
          const lo = Math.min(...a.filter(x => x.ct <= e.ct && x.ct >= e.ct - 0.35).map(x => x.ziel));
          const grenze = gehen ? 0.5 * lo - 0.01 : 0.95 * e.ziel - 0.005;
          if (e.mn < grenze) { einbruch++; if (beisp.length < 3) beisp.push(`${k} bei ${e.ct.toFixed(2)} s: ${e.mn.toFixed(3)} < ${grenze.toFixed(3)} (Ziel ${e.ziel.toFixed(3)})`); }
          if (!gehen && e.ziel > 0) { tief = Math.min(tief, e.mn / e.ziel); hoch = Math.max(hoch, e.mx / e.ziel); }
        }
        return { n, einbruch, ueber, beisp, dateien: Object.keys(proK),
          text: `${n} Fenster (${Object.keys(proK).join('+') || 'keine Schicht'}), Einbrueche ${einbruch}, Ueberschiessen ${ueber}` +
            (gehen || !n ? '' : `, berechnet ${(tief * 100).toFixed(1)}-${(hoch * 100).toFixed(1)} % des Ziels`) + (beisp.length ? '; ' + beisp.join('; ') : '') };
      };
      const kamin = [...new Set(D.innen[lfInn[0]].schichten.map(s => s[0]))].filter(d => !(D.innen[lfInn[0]].bgs && d === D.innen[lfInn[0]].bgs.name));
      const rG = bewerte('gasthaus', false), rF = bewerte('lagerfeuer', false), rD = bewerte('dauerpflege', false), rW = bewerte('gehen', true);
      ok('T19 Gasthaus stehen: Kaminschicht ohne Einbruch, Spur im Stillstand unberuehrt', rG.n >= 50 && rG.einbruch === 0 && rG.ueber === 0 && kamin.length > 0 && kamin.every(d => rG.dateien.includes(d)) && autoGast === 0,
        `${rG.text}; Automationsaufrufe im Stillstand ${autoGast}`);
      ok('T19 Lagerfeuer stehen: ohne Einbruch, Spur im Stillstand unberuehrt', rF.n >= 50 && rF.einbruch === 0 && rF.ueber === 0 && rF.dateien.includes('Fire1') && autoFeuer === 0, `${rF.text}; Automationsaufrufe im Stillstand ${autoFeuer}`);
      ok('T19 neue Rampe in jedem Pflegetakt (Schwelle aus): ohne Einbruch', rD.n >= 50 && rD.einbruch === 0 && rD.ueber === 0 && autoDauer > 0, `${rD.text}; Automationsaufrufe ${autoDauer}`);
      ok('T19 am Lagerfeuer vorbeigehen: ohne Einbruch und ohne Ueberschiessen', rW.n >= 20 && rW.einbruch === 0 && rW.ueber === 0 && rW.dateien.includes('Fire1'), rW.text);

      // a) Laden: die Dekodierung von BGM und BGS endet kurz vor Scene_Map.start (erzwungen: Puffer gehalten und 30 ms bzw.
      //    ein Bild vor dem Start freigegeben). MV startet sie ohne Einblendung; WeltKlang darf sie nicht herunterziehen.
      await nachWelt(lp[0], lp[1]); await sleep(3000);
      await ev('$gameSystem.onBeforeSave(); DataManager.saveGame(1); true');
      await ev(`(function(){ var H = TK.huelle; H.hold = false; H.gehalten = []; H.freiAb = 0; H.vorlauf = 30; H.oL = WebAudio.prototype._onLoad; H.oR = Scene_Map.prototype.isReady;
        WebAudio.prototype._onLoad = function() { if (H.hold && (this === AudioManager._bgmBuffer || this === AudioManager._bgsBuffer) && H.gehalten.indexOf(this) < 0) { H.gehalten.push(this); return; } return H.oL.call(this); };
        Scene_Map.prototype.isReady = function() { var r = H.oR.call(this); if (!r || !H.hold) return r;
          var kan = [AudioManager._bgmBuffer, AudioManager._bgsBuffer].filter(Boolean);
          if (kan.some(function(b) { return H.gehalten.indexOf(b) < 0; })) return false;
          if (!H.freiAb) { H.freiAb = performance.now(); H.gehalten.forEach(function(b) { H.oL.call(b); }); return false; }
          if (performance.now() - H.freiAb < H.vorlauf) return false;
          H.hold = false; return true; };
        return true; })()`);
      const kanalSpuren = ab => J(`TK.huelle.spuren.filter(function(sp) { return sp.id > ${ab} && sp.tVerb !== null && (sp.buf === AudioManager._bgmBuffer || sp.buf === AudioManager._bgsBuffer); }).map(function(sp) {
          var m = TK.huelle.mmAb(sp.id, sp.tVerb, sp.tVerb + 2); return { k: sp.ordner + ' ' + sp.name, ziel: sp.buf._volume, mn: m.mn, mx: m.mx, n: m.n, null0: m.null0 }; })`);
      const spurText = s => `${s.k} min ${pr(s.mn, s.ziel)}, max ${pr(s.mx, s.ziel)}${s.null0 ? ` (Anfang ohne Signal: ${s.null0} Block${s.null0 > 1 ? 'e' : ''})` : ''}`;
      const halten = vorlauf => ev(`(function(){ var H = TK.huelle; H.hold = true; H.gehalten = []; H.freiAb = 0; H.vorlauf = ${vorlauf}; return true; })()`);
      const ladeErg = [];
      for (const vorlauf of [30, 0]) {
        const ab = await ev('TK.huelle.id');
        await halten(vorlauf);
        await lade(); await sleep(1000); await flush();
        ladeErg.push({ vorlauf, r: await kanalSpuren(ab) });
      }
      // a2) Spielstand aus einem anderen Datenstand (Versions-ID verschieden) im Gasthaus mit Raumton (Nachbesserung 5): MV laedt
      //     die Karte neu, ueber einen Transfer an dieselbe Stelle. Das zaehlt wie das Laden selbst; den Raumton, den MV beim Laden
      //     startet, darf WeltKlang nicht wie nach einer Tuer neu einblenden (bis Nachbesserung 5 fiel er dabei auf 0 und kam erst
      //     nach 0,8 s zurueck). Dekodierung gehalten und 30 bzw. 100 ms vor Scene_Map.start freigegeben, dazu einmal ohne Halten
      //     (dann laedt der Raumton beim Kartenstart meist noch). Die Markierung eines Ereignisses zeigt, dass MV neu geladen hat.
      const ti19 = tueren[lfInn[0]];
      await nachKarte(+lfInn[0], ti19.x, ti19.y, 8); await sleep(2500);
      const altId19 = await ev('$dataSystem.versionId === 58569641 ? 12345 : 58569641');   // 58569641: Versions-ID bis zur Nachbesserung 4
      await ev(`(function(){ var e = $gameMap.events().filter(function(e) { return !e._erased; })[0]; if (e) e._tkMarke = 1;
        $gameSystem.onBeforeSave(); $gameSystem._versionId = ${altId19}; DataManager.saveGame(1); if (e) delete e._tkMarke; return true; })()`);
      const ladeAlt = [];
      for (const vorlauf of [30, 100, null]) {
        const ab = await ev('TK.huelle.id');
        if (vorlauf !== null) await halten(vorlauf);
        await lade(); await sleep(1000); await flush();
        ladeAlt.push({ vorlauf, r: await kanalSpuren(ab), karte: await J('TK.protoSeit("karte").map(function(e) { return e.info; })'),
          neu: await ev('!$gameMap.events().some(function(e) { return e._tkMarke; })') });
      }
      await ev('(function(){ var H = TK.huelle; H.hold = false; WebAudio.prototype._onLoad = H.oL; Scene_Map.prototype.isReady = H.oR; return true; })()');
      ok('T19 a) Laden, Dekodierung endet kurz vor Scene_Map.start: BGM und BGS nie unter 90 % des Ziels',
        ladeErg.every(x => x.r.length >= 2 && x.r.every(s => s.n > 300 && s.mn >= 0.9 * s.ziel && s.mx <= 1.02 * s.ziel + 0.002)),
        ladeErg.map(x => `Vorlauf ${x.vorlauf} ms: ` + (x.r.map(spurText).join(', ') || 'keine Spur')).join('; '));
      ok('T19 a2) Laden eines Spielstands aus einem anderen Datenstand im Gasthaus (Karte neu geladen): BGM und Raumton nie unter 90 % des Ziels, wie ein Laden behandelt',
        ladeAlt.every(x => x.neu && x.karte.length === 1 && /^zurueck/.test(x.karte[0]) && x.r.length >= 2 && x.r.every(s => s.n > 300 && s.mn >= 0.9 * s.ziel && s.mx <= 1.02 * s.ziel + 0.002)),
        `Versions-ID im Spielstand ${altId19}; ` + ladeAlt.map(x => `${x.vorlauf === null ? 'ohne Halten' : 'Vorlauf ' + x.vorlauf + ' ms'}: Karte neu geladen ${x.neu}, Protokoll ${x.karte.join(' | ') || '-'}, ` +
          (x.r.map(spurText).join(', ') || 'keine Spur')).join('; '));

      // b) Pause (Schalter 30), Ereignis blendet das BGS aus, dann ein ME: das BGS bleibt still
      {
        await nachWelt(lp[0], lp[1]); await sleep(2000);
        const id = await bgsSpur();
        await ev(`$gameSwitches.setValue(${30}, true); true`); await sleep(400);
        const tF = await tun('AudioManager.fadeOutBgs(1)'); await sleep(1300);
        await spieleMe(); await meEnde(); await sleep(1000);
        const tE = await ct(); await flush();
        const m = await mm(id, tF + 1.05, tE);
        await ev('$gameSwitches.setValue(30, false); true'); await sleep(2500);
        ok('T19 b) Pause, fadeOutBgs und ME: das ausgeblendete BGS bleibt still', id !== null && m.n > 300 && m.mx <= 0.005, `BGS-Spur ${id === null ? 'fehlt' : ''} max ${p3(m.mx)} ueber ${(tE - tF - 1.05).toFixed(1)} s`);
      }
      // c) ME laeuft (BGS gedaempft), dann fadeOutBgs: kein Sprung nach oben, nach dem ME kein Zurueckholen
      {
        await nachWelt(lp[0], lp[1]); await sleep(1500);
        const id = await bgsSpur(), vol = await ev('AudioManager._bgsBuffer ? AudioManager._bgsBuffer._volume : 0');
        await spieleMe(); await sleep(900);
        const tF = await tun('AudioManager.fadeOutBgs(1)');
        await meEnde(); await sleep(1200); const tE = await ct(); await flush();
        const m1 = await mm(id, tF, tF + 1.1), m2 = await mm(id, tF + 1.05, tE);
        await ev('WeltKlang._zustandIntern().erzwingen = true; true'); await sleep(2500);
        ok('T19 c) ME und fadeOutBgs: Ausblendung vom gedaempften Wert, danach still', id !== null && m1.n > 100 && m1.mx <= vol * duckMe + 0.005 && m2.n > 100 && m2.mx <= 0.005,
          `gedaempft ${p3(vol * duckMe)}: Ausblendung max ${p3(m1.mx)}, nach dem Ausblenden bis 1,2 s nach dem ME max ${p3(m2.mx)}`);
      }
      // d) Rampe im selben Bild wie das Anlegen des Knotens (b.play): Start beim geplanten Wert, kein Sprung auf 0 oder 1
      {
        await nachWelt(lp[0], lp[1]); await sleep(2000);
        const hat = await ev('typeof WeltKlang._rampe === "function"');
        const r = !hat ? [] : await J(`(function(){ var out = []; ['_bgsBuffer', '_bgmBuffer'].forEach(function(k) { var b = AudioManager[k]; if (!b || !b.isReady()) return;
          b.play(true, 0); WeltKlang._rampe(b, b._volume * 0.8, 0.3, false); out.push({ k: k, id: TK.huelle.spurVon(b), vol: b._volume }); }); return out; })()`);
        await sleep(900); await flush();
        const teile = []; let gut = r.length === 2;
        for (const x of r) {
          const tv = await ev(`(function(){ var sp = TK.huelle.spuren.filter(function(s) { return s.id === ${x.id}; })[0]; return sp ? sp.tVerb : null; })()`);
          // ohne fuehrende Quanten ganz 0 (Blockgrenze zwischen Anlegen und Verbinden der Schattenspur, Kleinigkeiten vor dem Release)
          const m = tv === null ? { n: 0 } : await J(`TK.huelle.mmAb(${x.id}, ${tv}, ${tv + 0.6})`);
          if (!(m.n > 100 && m.mn >= 0.8 * x.vol - 0.01 && m.mx <= x.vol + 0.01)) gut = false;
          teile.push(`${x.k.replace(/^_|Buffer$/g, '')} ${p3(x.vol)} -> ${p3(0.8 * x.vol)}: min ${p3(m.mn)}, max ${p3(m.mx)}${m.null0 ? ` (Anfang ohne Signal: ${m.null0} Block${m.null0 > 1 ? 'e' : ''})` : ''}`);
        }
        await ev('(function(){ ["_bgsBuffer", "_bgmBuffer"].forEach(function(k) { var b = AudioManager[k]; if (b && WeltKlang._rampe) WeltKlang._rampe(b, b._volume, 0.2, false); }); return true; })()'); await sleep(400);
        ok('T19 d) Rampe gleich nach dem Anlegen des Knotens: kein Sprung auf 0 oder 1', hat && gut, hat ? teile.join('; ') : 'WeltKlang._rampe fehlt');
      }
      // e) Startblitz: Starts mit Einblendung, erste 4 Renderquanten (10,7 ms) nach dem Verbinden hoechstens 10 % des Ziels.
      //    Belastungsprobe: 3 ms zwischen MVs Start und dem fadeIn, damit sicher ein Renderblock dazwischen faellt.
      {
        await nachWelt(lp[0], lp[1]); await sleep(1500);
        const ab = await ev('TK.huelle.id');
        await ev('TK.huelle.verz = 3; true');
        for (let i = 0; i < 10; i++) {   // ME anspielen und abbrechen: MV setzt die Musik mit play + fadeIn fort (Puffer geladen)
          await ev('AudioManager.playMe({ name: "Shock1", volume: 90, pitch: 100, pan: 0 }); true'); await sleep(600);
          await ev('AudioManager.stopMe(); true'); await sleep(700);
        }
        const ti = tueren[lfInn[0]];
        for (let i = 0; i < 8; i++) { await nachKarte(+lfInn[0], ti.x, ti.y, 8); await sleep(1400); await nachWelt(ti.welt.x, ti.welt.y + 1, 2); await sleep(1600); }
        await ev('TK.huelle.verz = 0; true'); await sleep(400); await flush();
        const st = await J(`TK.huelle.spuren.filter(function(sp) { return sp.id > ${ab} && sp.fadeT !== null && sp.tVerb !== null && sp.fadeT - sp.tVerb < 0.05; }).map(function(sp) {
          var m = TK.huelle.mmN(sp.id, sp.tVerb, 4); return { k: sp.ordner + '/' + sp.name, ziel: sp.fadeVol, mx: m.mx, n: m.n, null0: m.null0 }; })`);
        const messbar = st.filter(s => s.n >= 3), ohne = st.length - messbar.length;   // ohne Werte im Fenster: nicht wertbar, gesondert gezaehlt
        const versetzt = messbar.filter(s => s.null0 > 0).length;
        const blitze = messbar.filter(s => s.mx > 0.1 * s.ziel), arten = {};
        messbar.forEach(s => { arten[s.k] = (arten[s.k] || 0) + 1; });
        ok('T19 e) Startblitz: erste 4 Renderquanten nach dem Start hoechstens 10 % des Ziels (mind. 30 Starts mit Einblendung)', messbar.length >= 30 && blitze.length === 0,
          `${messbar.length} Starts${ohne ? ` (dazu ${ohne} ohne Messwerte im Fenster)` : ''} (${Object.entries(arten).map(([k, n]) => k + ' x' + n).join(', ')}), mit Blitz ${blitze.length}` + (blitze.length ? ': ' + blitze.slice(0, 4).map(s => `${s.k} ${pr(s.mx, s.ziel)}`).join(', ') : '') +
          (versetzt ? `; Fenster nach Quanten ohne Signal versetzt: ${versetzt}` : ''));
      }
      // e2) Startblitz bei leerer Zeitleiste (Kleinigkeiten vor dem Release, Befunde 1 und 9 der Runden 4 und 5): Direkt nach dem
      //     ersten cancelScheduledValues eines frisch verbundenen Knotens 12 ms warten. Die Zeitleiste ist dann einige Renderquanten
      //     leer, wie im seltenen Fall, in dem der Audio-Thread sie im ersten Block wegen des Try-Locks nicht lesen kann (einmal bei
      //     einem gewoehnlichen Zonensprung gemessen). Chrome rechnet dann mit dem Grundwert des Knotens (gain.value): bis zu dieser
      //     Runde 1, weil MVs _createNodes nur setValueAtTime nutzt; jetzt setzt WeltKlang ihn auf den Startwert (0 bei Einblendungen).
      //     Gegenprobe mit dem Plugin davor: 62 von 63 Starts mit Blitz (erste Bloecke 1,0). Bewertet: erste 8 Renderquanten.
      {
        await nachWelt(lp[0], lp[1]); await sleep(1500);
        const ab = await ev('TK.huelle.id');
        await ev(`(function(){ var H = TK.huelle; H.luecken = 0; H.co2 = WebAudio.prototype._connectNodes; H.cs2 = AudioParam.prototype.cancelScheduledValues;
          WebAudio.prototype._connectNodes = function() { var r = H.co2.apply(this, arguments), sp = this._gainNode && this._gainNode.gain.__tk;
            if (sp) { sp.frisch = true; Promise.resolve().then(function() { Promise.resolve().then(function() { sp.frisch = false; }); }); } return r; };
          AudioParam.prototype.cancelScheduledValues = function() { var r = H.cs2.apply(this, arguments), sp = this.__tk;
            if (sp && sp.frisch) { sp.frisch = false; sp.luecke = true; H.luecken++; var bis = performance.now() + 12; while (performance.now() < bis) { /* Zeitleiste leer */ } } return r; };
          return true; })()`);
        for (let i = 0; i < 8; i++) {   // ME anspielen und abbrechen: MV setzt die Musik mit play + fadeIn fort
          await ev('AudioManager.playMe({ name: "Shock1", volume: 90, pitch: 100, pan: 0 }); true'); await sleep(600);
          await ev('AudioManager.stopMe(); true'); await sleep(800);
        }
        const zonen = ['wiese', 'wald', 'steppe', 'schnee', 'wueste'];   // Zonenspruenge: BGM und BGS starten mit Einblendung
        for (let i = 0; i < 8; i++) { const tp = D.testpunkte[zonen[i % zonen.length]]; await nachWelt(tp[0], tp[1]); await sleep(2600); }
        await ev('(function(){ var H = TK.huelle; WebAudio.prototype._connectNodes = H.co2; AudioParam.prototype.cancelScheduledValues = H.cs2; return true; })()');
        await sleep(400); await flush();
        const st = await J(`TK.huelle.spuren.filter(function(sp) { return sp.id > ${ab} && sp.luecke && sp.fadeT !== null && sp.tVerb !== null && sp.fadeT - sp.tVerb < 0.05; }).map(function(sp) {
          var m = TK.huelle.mmN(sp.id, sp.tVerb, 8); return { k: sp.ordner + '/' + sp.name, ziel: sp.fadeVol, mx: m.mx, n: m.n }; })`);
        const luecken = await ev('TK.huelle.luecken'), messbar = st.filter(s => s.n >= 6), blitze = messbar.filter(s => s.mx > 0.1 * s.ziel), arten = {};
        messbar.forEach(s => { arten[s.k] = (arten[s.k] || 0) + 1; });
        ok('T19 e2) Startblitz bei 12 ms leerer Zeitleiste nach dem ersten Neuplanen: erste 8 Renderquanten hoechstens 10 % des Ziels (mind. 20 Starts)',
          messbar.length >= 20 && blitze.length === 0,
          `${luecken} Luecken, ${messbar.length} Starts mit Einblendung (${Object.entries(arten).map(([k, n]) => k + ' x' + n).join(', ')}), mit Blitz ${blitze.length}` +
          (blitze.length ? ': ' + blitze.slice(0, 4).map(s => `${s.k} ${pr(s.mx, s.ziel)}`).join(', ') : ''));
      }
      // f) BGS-Start waehrend eines ME (Tuer ins Gasthaus, Sprung in eine Zone mit anderem Grundgeraeusch): gedaempft
      {
        const ti = tueren[lfInn[0]];
        await nachWelt(ti.welt.x, ti.welt.y + 1, 8); await sleep(2500);
        let ab = await ev('TK.huelle.id');
        await spieleMe(); await sleep(300);
        await nachKarte(+lfInn[0], ti.x, ti.y, 8);
        const tE1 = (await meEnde()) || await ct(); await sleep(300); await flush();
        const raum = await J(`TK.huelle.spuren.filter(function(sp) { return sp.id > ${ab} && sp.ordner === 'bgs' && sp.name === ${JSON.stringify(D.innen[lfInn[0]].bgs.name)} && sp.tVerb !== null; }).map(function(sp) {
          var m = TK.huelle.mm(sp.id, sp.tVerb, ${tE1} - 0.02); return { ziel: sp.fadeVol || sp.buf._volume, mx: m.mx, n: m.n }; })[0] || null`);
        const wd = D.testpunkte.wald;
        await nachWelt(lp[0], lp[1]); await sleep(2500);
        ab = await ev('TK.huelle.id');
        await spieleMe(); await sleep(300);
        await nachWelt(wd[0], wd[1]);
        const tE2 = (await meEnde()) || await ct(); await sleep(300); await flush();
        const wald = await J(`TK.huelle.spuren.filter(function(sp) { return sp.id > ${ab} && sp.buf === AudioManager._bgsBuffer && sp.tVerb !== null; }).map(function(sp) {
          var m = TK.huelle.mm(sp.id, sp.tVerb, ${tE2} - 0.02); return { name: sp.name, ziel: sp.fadeVol || sp.buf._volume, mx: m.mx, n: m.n }; })[0] || null`);
        const gut = x => !!(x && x.n > 30 && x.mx <= x.ziel * duckMe + 0.003);
        ok('T19 f) BGS-Start waehrend eines ME: gedaempft (Gasthaustuer, neue Zone)', gut(raum) && gut(wald),
          `Raumton ${raum ? `MV-Ziel ${p3(raum.ziel)}, max ${p3(raum.mx)} (${pr(raum.mx, raum.ziel)})` : 'fehlt'}; Zone ${wald ? `${wald.name} MV-Ziel ${p3(wald.ziel)}, max ${p3(wald.mx)} (${pr(wald.mx, wald.ziel)})` : 'fehlt'}; erlaubt ${Math.round(duckMe * 100)} %`);
      }
      // g) BGS-Regler im Optionsmenue (die Kartenszene ruht dort): Schleifen folgen innerhalb von 0,5 s
      {
        await nachWelt(lf[0] - 1, lf[1]); await sleep(4000);
        const id = await ev('(function(){ var s = WeltKlang._zustandIntern().schichten.Fire1; return s ? TK.huelle.spurVon(s.buf) : null; })()');
        const t0 = await ct(); await flush();
        const v0 = id === null ? null : (await mm(id, t0 - 0.4, t0)).mx;
        await ev('SceneManager.push(Scene_Options); true'); await warte('SceneManager._scene.constructor === Scene_Options && SceneManager._sceneStarted', 8000); await sleep(400);
        const tA = await tun('ConfigManager.bgsVolume = 50'); await sleep(800);
        const tB = await tun('ConfigManager.bgsVolume = 100'); await sleep(800); await flush();
        const mA = id === null ? { n: 0 } : await mm(id, tA + 0.5, tA + 0.7), mB = id === null ? { n: 0 } : await mm(id, tB + 0.5, tB + 0.7);
        await ev('SceneManager.pop(); true'); await warte('TK.bereit()', 8000); await sleep(500);
        const nah = (v, soll) => v !== null && v !== undefined && v0 > 0 && Math.abs(v / v0 - soll) <= 0.03;
        ok('T19 g) BGS-Regler im Optionsmenue: Schleifen folgen innerhalb von 0,5 s', id !== null && mA.n > 20 && nah(mA.mn, 0.5) && nah(mA.mx, 0.5) && mB.n > 20 && nah(mB.mn, 1) && nah(mB.mx, 1),
          `Fire1 vorher ${p3(v0)}; 0,5 s nach Regler 50: ${pr(mA.mn, v0)}-${pr(mA.mx, v0)}; 0,5 s nach Regler 100: ${pr(mB.mn, v0)}-${pr(mB.mx, v0)}`);
      }
      // g2) Musik- und Umgebungsregler waehrend einer Einblendung mit Ziel 0 von 0 auf 100 (Kleinigkeiten vor dem Release, Befund 2
      //     der Runde 4): Bis dahin galt jeder Plan mit Endwert 0 als Ausblendung, der Regler wirkte erst nach dem Schliessen des
      //     Menues. Jetzt endet die Einblendung beim neuen Ziel; nur eine echte Ausblendung (fadeOut) laeuft weiter auf 0.
      //     Ablauf: Regler 0, Sprung in die Steppe, sobald Field1 einblendet beide Regler 100 (wie im Optionsmenue). Gegenprobe:
      //     fadeOutBgm in der Pause (Schalter 30, wie bei einem Ereignis), Regler 100 -> 60: die Musik blendet weiter aus.
      {
        const lpg = D.testpunkte['ort:Lindenfeld'], st = D.testpunkte.steppe;
        await nachWelt(lpg[0], lpg[1]); await sleep(3000);
        await ev('ConfigManager.bgmVolume = 0; ConfigManager.bgsVolume = 0; true'); await sleep(1500);
        await ev(`(function(){ var alt = AudioManager._bgmBuffer, t0 = performance.now();
          TK.sonde = new Promise(function(res) { var iv = setInterval(function() {
            var b = AudioManager._bgmBuffer, s = AudioManager._bgsBuffer, ctx = WebAudio._context;
            if (performance.now() - t0 > 20000) { clearInterval(iv); res({ fehler: 'keine Einblendung auf 0 gesehen' }); return; }
            if (!b || b === alt || !b._gainNode || !b._wkPlan || b._wkPlan.g !== b._gainNode) return;
            var p = b._wkPlan, t = ctx.currentTime;
            if (p.t1 > t && p.v1 === 0) { clearInterval(iv); ConfigManager.bgmVolume = 100; ConfigManager.bgsVolume = 100;
              res({ t: t, bis: Math.max(p.t1, s && s._wkPlan ? s._wkPlan.t1 : 0), bgm: { id: TK.huelle.spurVon(b), name: AudioManager._currentBgm && AudioManager._currentBgm.name, vol: b._volume },
                bgs: s && s._gainNode ? { id: TK.huelle.spurVon(s), name: AudioManager._currentBgs && AudioManager._currentBgs.name, vol: s._volume } : null }); }
          }, 2); }); return true; })()`);
        await ev(`TK.welt(${st[0]}, ${st[1]}, 2); true`);
        const so = JSON.parse(await ev('TK.sonde.then(function(r) { return JSON.stringify(r); })'));
        await sleep(3500); await flush();
        let mB = null, mS = null;
        if (!so.fehler) { mB = await mm(so.bgm.id, so.bis + 0.3, so.bis + 1.5); if (so.bgs && so.bgs.id !== null) mS = await mm(so.bgs.id, so.bis + 0.3, so.bis + 1.5); }
        await ev('ConfigManager.bgmVolume = 100; ConfigManager.bgsVolume = 100; true');
        // Gegenprobe
        await nachWelt(lpg[0], lpg[1]); await sleep(3500);
        await ev('$gameSwitches.setValue(30, true); true'); await sleep(400);
        const gp = await J(`(function(){ var b = AudioManager._bgmBuffer, r = { id: TK.huelle.spurVon(b), t: WebAudio._context.currentTime }; AudioManager.fadeOutBgm(2); return r; })()`);
        await sleep(500); await ev('ConfigManager.bgmVolume = 60; true'); await sleep(2600); await flush();
        const mG = gp.id === null ? { n: 0 } : await mm(gp.id, gp.t + 2.1, gp.t + 2.9);
        await ev('$gameSwitches.setValue(30, false); ConfigManager.bgmVolume = 100; true'); await sleep(2500);
        const gutB = !!(mB && mB.n > 50 && mB.mn >= 0.95 * so.bgm.vol && mB.mx <= 1.02 * so.bgm.vol + 0.002);
        const gutS = !!(so.bgs && mS && mS.n > 50 && mS.mn >= 0.9 * so.bgs.vol && mS.mx <= 1.02 * so.bgs.vol + 0.002);
        ok('T19 g2) Regler 0 -> 100 waehrend einer Einblendung mit Ziel 0: BGM und BGS erreichen das neue Ziel; echte Ausblendung bleibt still',
          !so.fehler && gutB && gutS && mG.n > 30 && mG.mx <= 0.005,
          so.fehler ? so.fehler : `Regler bei ${so.t.toFixed(2)} s auf 100 (Einblendung bis ${so.bis.toFixed(2)} s); 0,3-1,5 s danach BGM ${so.bgm.name} ${pr(mB && mB.mn, so.bgm.vol)}-${pr(mB && mB.mx, so.bgm.vol)} von ${p3(so.bgm.vol)}, ` +
            `BGS ${so.bgs ? so.bgs.name : '-'} ${so.bgs ? `${pr(mS && mS.mn, so.bgs.vol)}-${pr(mS && mS.mx, so.bgs.vol)} von ${p3(so.bgs.vol)}` : 'fehlt'}; Gegenprobe fadeOutBgm mit Regler 60: danach max ${p3(mG.mx)}`);
      }
      // h) Neuplanung laufender Rampen, abtastgenau (Nachbesserung 4): Alle 25-45 ms WeltKlang._rampe, dazwischen volume-Setter,
      //    fadeOut oder fadeIn mitten in der laufenden Rampe, bis 25 kritische Neuplanungen (alte Rampe laeuft, t * Abtastrate knapp
      //    ueber der Blockgrenze, sichtbarer Unterschied) protokolliert sind, mindestens 8 s, hoechstens 30 s. Bis Nachbesserung 4
      //    fiel dabei genau der erste Wert des Blocks auf den Start der vorigen Rampe zurueck. Kritische Blockanfaenge gibt es nur
      //    in etwa zwei Dritteln jeder Zweierpotenz der Audiozeit (z. B. keine von 699 bis 1024 s); im Gesamtlauf lag die Reihe bis
      //    zu den Kleinigkeiten vor dem Release in so einem Bereich (0 kritische Neuplanungen, trotzdem gruen). Darum laeuft sie
      //    jetzt in einem eigenen, frischen Echtzeit-Kontext (Audiozeit ab 0, dort liegen kritische Blockanfaenge dicht): ein
      //    MV-WebAudio-Objekt mit Gleichspannung 1 als Quelle, dessen Knoten MVs _createNodes (mit WeltKlangs Hook) dort anlegt;
      //    WebAudio._context zeigt nur waehrend jedes einzelnen Aufrufs auf diesen Kontext. Aufgezeichnet wird der echte Gain-Ausgang
      //    (tk-huelle). Bestanden nur mit mindestens 25 kritischen Neuplanungen, ohne einzelnen Ausreisser in der Reihe und in allen
      //    anderen T19-Aufnahmen (Gasthaus, Lagerfeuer, Dauerpflege, Gehen, a bis g2). Dazu h2 im OfflineAudioContext.
      {
        await nachWelt(D.testpunkte.wiese[0], D.testpunkte.wiese[1]); await sleep(1000);
        const id = await evG(`(async function(){ var H = TK.huelle, wc = WebAudio._context, SR = wc.sampleRate;
          var ctx = H.ctxH = new AudioContext({ sampleRate: SR }); await ctx.resume(); await ctx.audioWorklet.addModule(H.recUrl);
          var b = H.tb = Object.create(WebAudio.prototype); b.clear();
          var q = ctx.createBuffer(1, SR, SR); q.getChannelData(0).fill(1); b._buffer = q; b._volume = 0.5;
          H.tunH = function(fn) { WebAudio._context = ctx; try { fn(); } finally { WebAudio._context = wc; } };
          H.tunH(function() { b._createNodes(); });
          var rec = new AudioWorkletNode(ctx, 'tk-huelle', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1] }), sink = H.cg.call(ctx), leer = H.cg.call(ctx);
          H.alt.setValueAtTime.call(sink.gain, 0, 0); rec.connect(sink); sink.connect(ctx.destination);
          var sp = H.spH = { id: ++H.id, ordner: 'test', name: 'eigener Kontext', buf: b, shp: leer.gain, src: b._sourceNode, sg: leer, rec: rec, sink: sink,
            tVerb: ctx.currentTime, ende: null, aus: false, ch: [], fadeT: null, fadeVol: null };
          rec.port.onmessage = function(m) { sp.ch.push(m.data); };
          b._gainNode.gain.__tk = sp; H.spuren.push(sp);
          b._sourceNode.loop = true; b._sourceNode.connect(b._gainNode); b._gainNode.connect(rec); b._sourceNode.start(0);
          return ctx.state === 'running' ? sp.id : null; })()`);
        await sleep(300);
        const reihe = id === null ? { n: 0, krit: 0, sek: 0, ct0: null, ct1: null } : await ev(`new Promise(function(res){ var H = TK.huelle, b = H.tb, tun = H.tunH, n = 0, t0 = performance.now(), ct0 = H.ctxH.currentTime,
          krit = function() { return H.np.filter(function(e) { return e.id === ${id} && e.laeuft && e.ab > 0 && Math.abs(e.v0 - e.von) > 0.003; }).length; };
          (function los(){ var k = krit(); if (performance.now() - t0 > 30000 || (k >= 25 && performance.now() - t0 > 8000)) { res({ n: n, krit: k, sek: (performance.now() - t0) / 1000, ct0: ct0, ct1: H.ctxH.currentTime }); return; }
            var art = n % 4, dt = 25 + Math.random() * 20;
            H.quelle = 'rampe'; tun(function() { WeltKlang._rampe(b, n % 2 ? 0.15 + Math.random() * 0.2 : 0.7 + Math.random() * 0.25, 0.3, true); }); H.quelle = null;
            setTimeout(function(){ tun(function() { if (art === 1) { H.quelle = 'volume'; b.volume = 0.3 + Math.random() * 0.5; }
              else if (art === 2) { H.quelle = 'fadeOut'; b.fadeOut(0.3); } else if (art === 3) { H.quelle = 'fadeIn'; b.fadeIn(0.2); } }); H.quelle = null; }, dt / 2);
            n++; setTimeout(los, dt); })(); })`);
        await sleep(300); await flush();
        await ev('(function(){ var H = TK.huelle; if (H.spH) { H.spH.aus = true; try { H.tb._sourceNode.stop(); } catch (e) { /* schon aus */ } } if (H.ctxH) H.ctxH.close(); return true; })()');
        const np = await J(`(function(){ var a = TK.huelle.np.filter(function(e) { return e.id === ${id}; }), q = {};
          a.forEach(function(e) { var k = e.q || 'rampe', x = q[k] = q[k] || { n: 0, laufend: 0, krit: 0 }; x.n++; if (e.laeuft) { x.laufend++; if (e.ab > 0 && Math.abs(e.v0 - e.von) > 0.003) x.krit++; } });
          return q; })()`);
        const aR = await J(`TK.huelle.ausreisser(${id})`), aAlle = await J('TK.huelle.ausreisser(0)');
        fs.writeFileSync(path.join(OUT, 'klang_ausreisser.json'), JSON.stringify({ reihe, np, reiheAus: aR, alle: aAlle }));
        const andere = aAlle.aus.length - aR.aus.length;
        const z = a => a.slice(0, 3).map(x => `${x.spur} Wert ${x.f} (Stelle ${x.f % 128} im Block): ${x.wert.toFixed(4)} zwischen ${x.davor.toFixed(4)} und ${x.danach.toFixed(4)}${x.np ? ', Neuplanung ' + x.np.q + ', alter Rampenstart ' + (x.np.v0 === undefined ? '-' : x.np.v0.toFixed(4)) : ''}`).join('; ');
        ok('T19 h) Neuplanung laufender Rampen abtastgenau (eigener Kontext, mind. 25 kritische Neuplanungen): kein einzelner Ausreisser, auch in keiner anderen T19-Aufnahme',
          id !== null && reihe.n >= 150 && reihe.krit >= 25 && aR.aus.length === 0 && andere === 0,
          `${id === null ? 'eigener Kontext laeuft nicht; ' : `eigener Kontext, Audiozeit ${p3(reihe.ct0)}-${p3(reihe.ct1)} s; `}${reihe.n} Rampen in ${reihe.sek.toFixed(0)} s, kritisch ${reihe.krit}${reihe.krit < 25 ? ' (zu wenige: nicht pruefbar)' : ''}, Neuplanungen ${Object.entries(np).map(([k, v]) => `${k} ${v.n} (laufend ${v.laufend}, kritisch ${v.krit})`).join(', ')}; ` +
          `Ausreisser in der Reihe ${aR.aus.length}${aR.aus.length ? ': ' + z(aR.aus) : ''}; in allen anderen T19-Aufnahmen ${andere}${andere ? ': ' + z(aAlle.aus.filter(x => !aR.aus.some(y => y.f === x.f && y.spur === x.spur))) : ''}; ` +
          `gepruefte Werte ${aAlle.werte}`);
      }
      // h2) Dieselben Wege an kritischen Blockanfaengen, unabhaengig von der Audiouhr: OfflineAudioContext (48 kHz, 12 s, Gleichspannung
      //     1 als Quelle), ein MV-WebAudio-Objekt, dessen Knoten MVs _createNodes (mit WeltKlangs Hook) im Offline-Kontext anlegt.
      //     An Blockanfaengen F mit F/48000*48000 > F (Abstand mind. 50 ms) haelt der Kontext an (suspend rundet auf den Blockanfang
      //     auf, darum (F - 64)/48000); 40 ms vorher startet WeltKlang._rampe eine Rampe, bei F folgt reihum rampe, fadeOut,
      //     volume-Setter oder fadeIn. WebAudio._context zeigt nur innerhalb der Haltepunkte auf den Offline-Kontext (synchron, das
      //     Spiel laeuft dazwischen nicht). Danach jeder Wert gegen seine Nachbarn wie oben.
      {
        const r2 = await ev(`(async function(){
          var SR = 48000, N = SR * 12, ctx = new OfflineAudioContext(1, N, SR), wc = WebAudio._context, b = Object.create(WebAudio.prototype);
          b.clear(); var q = ctx.createBuffer(1, N, SR); q.getChannelData(0).fill(1); b._buffer = q; b._volume = 0.5;
          var tun = function(fn) { WebAudio._context = ctx; try { fn(); } finally { WebAudio._context = wc; } };
          tun(function() { b._createNodes(); });
          b._sourceNode.connect(b._gainNode); b._gainNode.connect(ctx.destination); b._sourceNode.start(0);
          var arten = ['rampe', 'fadeOut', 'volume', 'fadeIn'], plan = [], letzte = -1e9, k = 0, i;
          for (var F = 128 * 40; F < N - SR / 2; F += 128) if ((F / SR) * SR > F && F - letzte >= 2400 && F - 1920 > letzte + 128) { plan.push({ F: F - 1920, art: 'vor', z: k % 2 ? 0.2 : 0.85 }); plan.push({ F: F, art: arten[k % 4], z: k % 2 ? 0.8 : 0.25 }); letzte = F; k++; }
          var log = [];
          plan.forEach(function(e) { ctx.suspend((e.F - 64) / SR).then(function() {
            var t = ctx.currentTime, p = b._wkPlan, laeuft = !!(p && p.g === b._gainNode && p.t1 > t), von = !p ? null : t >= p.t1 ? p.v1 : t <= p.t0 ? p.v0 : p.v0 + (p.v1 - p.v0) * (t - p.t0) / (p.t1 - p.t0);
            log.push({ F: Math.round(t * SR), soll: e.F, art: e.art, krit: (t * SR) > Math.round(t * SR) && laeuft && Math.abs(p.v0 - von) > 0.003 });
            tun(function() { if (e.art === 'vor' || e.art === 'rampe') WeltKlang._rampe(b, e.z, 0.3, true); else if (e.art === 'fadeOut') b.fadeOut(0.3); else if (e.art === 'volume') b.volume = e.z; else b.fadeIn(0.2); });
            ctx.resume(); }); });
          var d = (await ctx.startRendering()).getChannelData(0), aus = [];
          for (i = 1; i < N - 1; i++) { var a = d[i - 1], x = d[i], c = d[i + 1], lo = a < c ? a : c, hi = a < c ? c : a; if (x < lo - 0.0015 || x > hi + 0.0015) aus.push([i, x, a, c]); }
          var proArt = {}; log.forEach(function(e) { var x = proArt[e.art] = proArt[e.art] || { n: 0, krit: 0, aus: 0 }; x.n++; if (e.krit) x.krit++; if (aus.some(function(a) { return a[0] === e.F; })) x.aus++; });
          return { haltepunkte: log.length, verschoben: log.filter(function(e) { return e.F !== e.soll; }).length, krit: log.filter(function(e) { return e.krit; }).length, proArt: proArt, aus: aus.length,
            beisp: aus.slice(0, 3).map(function(a) { var e = log.filter(function(l) { return l.F === a[0]; })[0]; return 'Wert ' + a[0] + ': ' + a[1].toFixed(4) + ' zwischen ' + a[2].toFixed(4) + ' und ' + a[3].toFixed(4) + (e ? ' (' + e.art + ')' : ''); }) };
        })()`);
        const wege = ['rampe', 'fadeOut', 'volume', 'fadeIn'];
        ok('T19 h2) dieselben Wege an kritischen Blockanfaengen (OfflineAudioContext, je Weg mind. 10 kritische Neuplanungen): kein Ausreisser',
          r2.verschoben === 0 && wege.every(w => r2.proArt[w] && r2.proArt[w].krit >= 10) && r2.aus === 0,
          `${r2.haltepunkte} Haltepunkte${r2.verschoben ? ` (${r2.verschoben} nicht am geplanten Blockanfang)` : ''}, kritisch ${r2.krit} (${Object.entries(r2.proArt).map(([k, v]) => `${k} ${v.krit}/${v.n}`).join(', ')}); ` +
          `Ausreisser ${r2.aus}${r2.aus ? ': ' + r2.beisp.join('; ') : ''}`);
      }
      await ev('TK.huelle.ende()');
    };

    // ---------- T10c Spielstand aus einem anderen Datenstand auf inzwischen gesperrtem Feld (Nachbesserung 4) ----------
    // Seit der Orte-Nachbesserung steht in Frostwacht Deko, wo vorher Weg war (z. B. eine Laterne bei 304,157). gen_world.mjs
    // setzt die Versions-ID als Pruefsumme der Karten: Ein Spielstand mit anderer ID laedt die Karte neu (MV), und WeltKlang
    // setzt den Spieler auf das naechste freie Feld, wenn von seiner Stelle kein Weg hinausfuehrt. Gesucht wird ein gesperrtes
    // Feld ohne Ereignis neben einem freien, ab 304,157. Danach derselbe Ablauf mit gleicher ID: kein Neuladen, kein Versetzen.
    const t10c = async () => {
      const fw = D.testpunkte['ort:Frostwacht']; await nachWelt(fw[0], fw[1]); await sleep(300);
      const hilfe = `var m = $gameMap, p = $gamePlayer, ausg = function(x, y) { var n = 0; for (var d = 2; d <= 8; d += 2) { var x2 = m.roundXWithDirection(x, d), y2 = m.roundYWithDirection(y, d);
          if (m.isValid(x2, y2) && p.isMapPassable(x, y, d)) n++; } return n; },
        raum = function(x0, y0) { var g = {}, l = [[x0, y0]], n = 0; g[x0 + ',' + y0] = 1; while (l.length && n < 30) { var f = l.shift(); n++; for (var d = 2; d <= 8; d += 2) {
          var x2 = m.roundXWithDirection(f[0], d), y2 = m.roundYWithDirection(f[1], d), k = x2 + ',' + y2; if (g[k] || !m.isValid(x2, y2) || !p.isMapPassable(f[0], f[1], d)) continue; g[k] = 1; l.push([x2, y2]); } } return n; },
        lage = function() { var w = WeltNahtlos.worldPos(); return { map: m.mapId(), wx: w.x, wy: w.y, ausg: ausg(p.x, p.y), ev: m.eventsXy(p.x, p.y).length, raum: raum(p.x, p.y),
          marke: m.events().some(function(e) { return e._tkMarke; }), befreit: TK.protoSeit('befreit').map(function(e) { return e.info; }),
          karte: TK.protoSeit('karte').map(function(e) { return e.info; }), kan: TK.protoSeit().filter(function(e) { return /^bg[ms]/.test(e.art); }).map(function(e) { return e.art + ' ' + e.name + ' (' + e.info + ')'; }) }; };`;
      const T = await J(`(function(){ ${hilfe} var c = WeltNahtlos.chunkPosOf(304, 157);
        if (c.mapId !== m.mapId()) return null;
        for (var r = 0; r <= 10; r++) for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          var x = c.x + dx, y = c.y + dy; if (!m.isValid(x, y) || m.eventsXy(x, y).length || ausg(x, y) > 0) continue;
          if ([[0, 1], [0, -1], [1, 0], [-1, 0]].some(function(o) { var x2 = x + o[0], y2 = y + o[1]; return m.isValid(x2, y2) && !m.eventsXy(x2, y2).length && ausg(x2, y2) > 0; }))
            return { map: m.mapId(), x: x, y: y, wx: 304 + dx, wy: 157 + dy }; }
        return null; })()`);
      if (ok('T10c gesperrtes Feld neben einem freien in Frostwacht gefunden', !!T, T ? `Weltfeld ${T.wx},${T.wy} (Karte ${T.map} ${T.x},${T.y})` : 'keins im Umkreis von 10 Feldern um 304,157')) {
        const altId = await ev('$dataSystem.versionId === 58569641 ? 12345 : 58569641');   // 58569641: Versions-ID bis zur Nachbesserung 4
        await ev(`(function(){ $gamePlayer.locate(${T.x}, ${T.y}); var e = $gameMap.events().filter(function(e) { return !e._erased; })[0]; if (e) e._tkMarke = 1;
          $gameSystem.onBeforeSave(); $gameSystem._versionId = ${altId}; DataManager.saveGame(1); return true; })()`);
        await lade();
        const r1 = await J(`(function(){ ${hilfe} return lage(); })()`);
        const weit = Math.abs(r1.wx - T.wx) + Math.abs(r1.wy - T.wy);
        ok('T10c Spielstand aus anderem Datenstand auf gesperrtem Feld: Karte neu geladen, Spieler auf freiem Feld (hoechstens 12 Schritte, mind. 30 Felder Bewegungsraum)',
          !r1.marke && weit > 0 && weit <= 12 && r1.ausg > 0 && r1.ev === 0 && r1.raum >= 30 && r1.befreit.length === 1,
          `Versions-ID Spielstand ${altId} / Daten ${await ev('$dataSystem.versionId')}; Karte neu geladen ${!r1.marke}; Spieler ${T.wx},${T.wy} -> ${r1.wx},${r1.wy} (${weit} Felder), ` +
          `Ausgaenge ${r1.ausg}, Ereignisse am Feld ${r1.ev}, Bewegungsraum ${r1.raum >= 30 ? '30+' : r1.raum}; Protokoll ${r1.befreit.join('; ') || '-'}`);
        // Nachbesserung 5: Das Neuladen zaehlt wie das Laden (auf der Welt 'abgleich' statt 'tuer'), nicht wie eine Tuer
        ok('T10c Welt: Neuladen nach dem Laden wie ein Laden behandelt (Protokoll zurueck, Kanaele mit abgleich statt tuer)',
          r1.karte.length === 1 && /^zurueck/.test(r1.karte[0]) && r1.kan.every(k => !/\(tuer\)/.test(k)),
          `Protokoll karte ${r1.karte.join(' | ') || '-'}; Kanaele ${r1.kan.join(', ') || 'unveraendert'}`);
        await ev(`(function(){ var e = $gameMap.events().filter(function(e) { return !e._erased; })[0]; if (e) e._tkMarke = 1; $gameSystem.onBeforeSave(); DataManager.saveGame(1); return true; })()`);
        await lade();
        const r2 = await J(`(function(){ ${hilfe} return lage(); })()`);
        ok('T10c Spielstand aus dem jetzigen Datenstand: kein Neuladen, kein Versetzen', r2.marke && r2.wx === r1.wx && r2.wy === r1.wy && r2.befreit.length === 0,
          `Karte neu geladen ${!r2.marke}; Spieler ${r1.wx},${r1.wy} -> ${r2.wx},${r2.wy}; Protokoll ${r2.befreit.join('; ') || '-'}`);
      }
      // Innenraum mit Raumton (Nachbesserung 5): Auch hier laedt MV bei abweichender ID die Karte neu (Transfer an dieselbe Stelle).
      // WeltKlang behandelt das wie ein Laden (Protokoll "zurueck"), der Raumton aus dem Spielstand laeuft ohne neues Einblenden
      // weiter. Bis Nachbesserung 5 galt es als Tuer: fadeIn auf den laufenden Raumton (Einbruch auf 0, die Huellkurve misst T19 a2).
      {
        const raumId = Object.keys(D.innen).find(k => D.innen[k].ort === 'Frostwacht' && D.innen[k].bgs && D.innen[k].bgs.name && tueren[k]) ||
          Object.keys(D.innen).find(k => D.innen[k].bgs && D.innen[k].bgs.name && tueren[k]);
        const raum = D.innen[raumId], tr = tueren[raumId];
        await nachKarte(+raumId, tr.x, tr.y, 8); await sleep(2500);
        const altId = await ev('$dataSystem.versionId === 58569641 ? 12345 : 58569641');
        await ev(`(function(){ TK.fiBgs = []; TK.fiAlt = WebAudio.prototype.fadeIn;
          WebAudio.prototype.fadeIn = function(d) { if (this === AudioManager._bgsBuffer) TK.fiBgs.push({ d: d, spielt: this.isPlaying() }); return TK.fiAlt.apply(this, arguments); };
          var e = $gameMap.events().filter(function(e) { return !e._erased; })[0]; if (e) e._tkMarke = 1;
          $gameSystem.onBeforeSave(); $gameSystem._versionId = ${altId}; DataManager.saveGame(1); if (e) delete e._tkMarke; return true; })()`);
        await lade();
        const r3 = await J(`{ neu: !$gameMap.events().some(function(e) { return e._tkMarke; }), karte: TK.protoSeit('karte').map(function(e) { return e.info; }), fi: TK.fiBgs,
          map: $gameMap.mapId(), bgs: AudioManager._currentBgs && AudioManager._currentBgs.name, spielt: !!(AudioManager._bgsBuffer && AudioManager._bgsBuffer.isPlaying()) }`);
        await ev('WebAudio.prototype.fadeIn = TK.fiAlt; true');
        ok('T10c Innenraum mit Raumton, Spielstand aus anderem Datenstand: Karte neu geladen, wie ein Laden behandelt (Protokoll zurueck), kein neues Einblenden des Raumtons',
          r3.neu && r3.map === +raumId && r3.karte.length === 1 && /^zurueck/.test(r3.karte[0]) && r3.fi.length === 0 && r3.bgs === raum.bgs.name && r3.spielt,
          `${raum.ort} ${raum.art} (Karte ${raumId}, Raumton ${raum.bgs.name}), Versions-ID im Spielstand ${altId}; Karte neu geladen ${r3.neu}; Protokoll ${r3.karte.join(' | ') || '-'}; ` +
          `fadeIn auf den Raumton ${r3.fi.length}${r3.fi.length ? ' (' + r3.fi.map(f => `${f.d} s, spielte ${f.spielt}`).join('; ') + ')' : ''}; BGS ${r3.bgs || '-'}, spielt ${r3.spielt}`);
      }
    };

    // ---------- T15 Leistung (gemeinsam fuer den ganzen Lauf und TK_NUR=T15) ----------
    // T15 umschliesst bild() mit performance.now() und misst so alles mit, was der Hauptthread in dieser Zeit tut, auch
    // GC-Pausen und Unterbrechungen durch das System. Solche Ausreisser kommen zufaellig und selten (etwa 3 von 100 Laeufen
    // hatten zwei davon). Darum (Restliste 15.12.2026): Faellt eine Messung nur durch wenige Ausreisser (2 bis 4 Bilder ueber
    // 1 ms, Mittel im Budget) durch, wird die Messstrecke wiederholt, hoechstens zweimal. Gruen, sobald eine Messung das Budget
    // einhaelt; rot, wenn auch die Wiederholungen durchfallen oder die Messung klar daneben liegt (Mittel ueber 0,2 ms oder
    // 5 und mehr Bilder ueber 1 ms). Kostet WeltKlang auf einem Weg der Messstrecke selbst zu viel, faellt jede Wiederholung
    // wieder durch. Seit den Kleinigkeiten vor dem Release enthaelt die Messstrecke auch die Wege, auf denen WeltKlang beim
    // Zurueckkommen abgleicht (ME, Menue, Pause, Kampf, Speichern und Laden, je ein Raum jeder Art, Dungeon, Schiff, Handy-Pfad);
    // vorher mass eine Wiederholung im ganzen Lauf nur Ort, Gasthaus, Grenzen, Kueste, Fluss und Kreuzweg, eine Spitze etwa nach
    // jedem Dungeon oder in jedem Laden waere durchgerutscht. Nicht auf der Messstrecke: Notbetrieb (T16, nach T15), Spielstand aus
    // einem anderen Datenstand (T10c).
    // Messstrecke (T15 einzeln und Nachmessung, rund 7 500 Bilder, etwa 2,5 min): Ort mit Tieren, Brunnen und Schmiede, Gasthaus
    // hinein und hinaus, Gebiets- und Ortsgrenze zu Fuss, Teilkartenwechsel, Kueste, Fluss, Kreuzweg, dann zweimal die Wege oben.
    const messStrecke = async () => {
      const lp = D.testpunkte['ort:Lindenfeld'];
      await nachWelt(lp[0], lp[1]); await sleep(1500);
      for (const [d, n] of [[6, 8], [2, 8], [4, 8], [8, 8]]) await gehe(d, n, 4);
      const inn = Object.keys(D.innen).find(k => D.innen[k].ort === 'Lindenfeld' && D.innen[k].art === 'gasthaus');
      if (inn && tueren[inn]) { await nachKarte(Number(inn), tueren[inn].x, tueren[inn].y); await sleep(1200); await gehe(8, 3, 4); await nachWelt(lp[0], lp[1]); await sleep(1000); }
      const g = grenzeZonen(false), o = grenzeZonen(true), gz = grenzeGleicheZone();
      if (g) { await zr(10); await nachWelt(g.start, g.y); await sleep(1000); await gehe(6, 22, 5); await zr(1); }
      if (o) { await zr(10); await nachWelt(o.start, o.y); await sleep(1000); await gehe(6, 18, 5); await zr(1); }
      if (gz) { await nachWelt(gz.x0 - 6, gz.y); await sleep(800); await gehe(6, 16, 5); }
      for (const key of ['kueste', 'fluss', 'ort:Kreuzweg']) { const tp = D.testpunkte[key]; await nachWelt(tp[0], tp[1]); await sleep(1200); await gehe(6, 6, 4); await gehe(4, 6, 4); }
      // Wege mit Abgleich beim Zurueckkommen, zweimal: Eine wegabhaengige Spitze (etwa bei jeder Rueckkehr aus dem Kampf) liegt
      // so in jeder Messung mindestens zweimal ueber 1 ms und faellt auch in den Wiederholungen durch (erlaubt ist ein Bild).
      for (let runde = 1; runde <= 2; runde++) {
        // ME, Menue, Pause, Kampf, Speichern und Laden (am Brunnen-Testpunkt, Dorfplatz Frostwacht)
        const bp = D.testpunkte.brunnen; await nachWelt(bp[0], bp[1] + 1); await sleep(1000);
        await ev('AudioManager.playMe({ name: "Shock1", volume: 90, pitch: 100, pan: 0 }); true');
        try { await warte('!AudioManager._meBuffer', 6000, 50); } catch (e) { await ev('AudioManager.stopMe(); true'); }
        await sleep(800);
        await ev('SceneManager.push(Scene_Menu); true'); await warte('SceneManager._scene.constructor === Scene_Menu && SceneManager._sceneStarted', 10000); await sleep(300);
        await ev('SceneManager.pop(); true'); await warte('TK.bereit()', 10000); await sleep(600);
        await ev('$gameSwitches.setValue(30, true); true'); await sleep(1200); await gehe(6, 3, 4);
        await ev('$gameSwitches.setValue(30, false); true'); await sleep(1500);
        await ev('BattleManager.setup(1, true, true); SceneManager.push(Scene_Battle); true');
        await warte('SceneManager._scene.constructor === Scene_Battle && SceneManager._sceneStarted', 15000); await sleep(500);
        await ev('$gameMessage.clear(); BattleManager.abort(); true');
        try { await warte('TK.bereit()', 10000); } catch (e) { await ev('BattleManager.replayBgmAndBgs(); SceneManager.pop(); true'); await warte('TK.bereit()', 10000); }
        await sleep(1200);
        await ev('$gameSystem.onBeforeSave(); DataManager.saveGame(1); true'); await nachWelt(bp[0] + 3, bp[1] + 1); await sleep(500);
        await lade(); await sleep(1200);
        // Je ein Raum jeder weiteren Art hinein und hinaus (das Gasthaus kommt oben): Pruefrunde 5 fand die hoechste Bildzeit des
        // ganzen Laufs gleich nach "T13 Laden", als T6 alle Innenraeume betrat; nur Gasthaus und Dungeon lagen auf der Messstrecke
        for (const art of ['laden', 'schmiede', 'aeltester', 'wohnhaus', 'zelt']) {
          const id = Object.keys(D.innen).find(k => D.innen[k].art === art && tueren[k] && ausgaenge[k]);
          if (!id) continue;
          await nachWelt(ausgaenge[id].x, ausgaenge[id].y, 8); await sleep(400);
          await nachKarte(Number(id), tueren[id].x, tueren[id].y, 8); await sleep(1500);
          await nachWelt(ausgaenge[id].x, ausgaenge[id].y, 2); await sleep(800);
        }
        // Dungeon hinein und hinaus (Musik setzt danach fort)
        const dg = Object.keys(DUNGEON_SOLL).map(Number).find(id => tueren[id] && ausgaenge[id]);
        if (dg) {
          await nachWelt(ausgaenge[dg].x, ausgaenge[dg].y, 8); await sleep(1000);
          await nachKarte(dg, tueren[dg].x, tueren[dg].y, 8); await sleep(1200); await gehe(8, 2, 4);
          await nachWelt(ausgaenge[dg].x, ausgaenge[dg].y, 2); await sleep(1500);
        }
        // Schiff: am Liegeplatz ein- und wieder aussteigen
        if (schiffsplatz) {
          const sp = schiffsplatz;
          await nachWelt(sp.x, sp.y - 3); await sleep(300);
          const steg = await J(`(function(){ var p = WeltNahtlos.chunkPosOf(${sp.x}, ${sp.y}); $gameMap.ship().setLocation(p.mapId, p.x, p.y);
            var d = [[0,-1,2],[0,1,8],[-1,0,6],[1,0,4]]; for (var i = 0; i < 4; i++) { var x = p.x + d[i][0], y = p.y + d[i][1];
              if ($gameMap.isPassable(x, y, d[i][2]) && !$gameMap.isShipPassable(x, y) && $gameMap.eventsXy(x, y).length === 0) return { x: x, y: y, dir: d[i][2], map: p.mapId }; } return null; })()`);
          if (steg) {
            await nachKarte(steg.map, steg.x, steg.y, steg.dir); await sleep(800);
            await ev('$gamePlayer.setDirection(' + steg.dir + '); $gamePlayer.getOnVehicle(); true');
            await warte('$gamePlayer.isInShip() && !$gamePlayer._vehicleGettingOn', 8000); await sleep(1500);
            await ev('$gamePlayer.setDirection(' + { 2: 8, 8: 2, 4: 6, 6: 4 }[steg.dir] + '); $gamePlayer.getOffVehicle(); true');
            await warte('!$gamePlayer.isInVehicle()', 8000); await sleep(1500);
          }
        }
        // Handy-Pfad: Gebietsgrenze mit Utils.isMobileDevice (neuer Titel erst nach dem Ausblenden)
        if (g) {
          await ev('TK.mobilMess = Utils.isMobileDevice; Utils.isMobileDevice = function() { return true; }; true'); await zr(10);
          await nachWelt(g.start, g.y); await sleep(1000); await gehe(6, 22, 5); await sleep(1500);
          await ev('Utils.isMobileDevice = TK.mobilMess; true'); await zr(1);
        }
      }
    };
    const bzNeu = () => ev('TK.bz = { n: 0, ms: [], max: null, ueber: [] }; WeltKlang.messung = { bilder: 0, summeMs: 0, maxMs: 0 }; true');
    const bzLesen = async () => {
      const m = await J('WeltKlang.messung');
      const bz = await J(`(function(){ var B = TK.bz, s = B.ms.slice().sort(function(x, y) { return x - y; }), q = function(p) { return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * p))] : 0; };
        return { n: B.n, p50: q(0.5), p99: q(0.99), p999: q(0.999), ueber1: B.ueber.length, ueber: B.ueber.slice(0, 20), max: B.max }; })()`);
      const mittel = m.summeMs / Math.max(1, m.bilder);
      return Object.assign(bz, { mittel, bilder: m.bilder, ok: mittel <= 0.2 && bz.n >= 1000 && bz.p999 <= 1 && bz.ueber1 <= 1, rauschen: mittel <= 0.2 && bz.n >= 1000 && bz.ueber1 <= 4 });
    };
    const t15 = async einzeln => {
      ok('T15 stumm: Master-Gain 0, alle WeltKlang-Puffer sind MV-WebAudio', await ev('WebAudio._masterGainNode.gain.value === 0 && AudioManager.masterVolume === 0 && (function(){ var S = WeltKlang._zustandIntern(); return Object.keys(S.schichten).every(function(k){ return S.schichten[k].buf instanceof WebAudio; }) && [S.auslaeufer.bgm, S.auslaeufer.bgs].every(function(b){ return !b || b instanceof WebAudio; }); })()'));
      if (einzeln) { await bzNeu(); await messStrecke(); }
      const versuche = [await bzLesen()];
      while (!versuche[versuche.length - 1].ok && versuche[versuche.length - 1].rauschen && versuche.length < 3) { await bzNeu(); await messStrecke(); versuche.push(await bzLesen()); }
      fs.writeFileSync(path.join(OUT, 'klang_bildzeit.json'), JSON.stringify(versuche, null, 1));
      const text = (v, i) => `${i === 0 ? (einzeln ? 'Messstrecke' : 'ganzer Lauf') : 'Wiederholung ' + i}: Mittel ${v.mittel.toFixed(3)} ms, 99,9-Perzentil ${v.p999.toFixed(3)} ms, ueber 1 ms ${v.ueber1} von ${v.n} Bildern` +
        (v.ueber.length ? ' (' + v.ueber.slice(0, 3).map(u => `${u.ms.toFixed(2)} ms um ${u.uhr}, Bild ${u.bild}, nach "${u.nach}"`).join('; ') + ')' : '') + (v.ok ? ' -> im Budget' : v.rauschen ? ' -> Ausreisser, Messstrecke wiederholt' : ' -> klar ueber dem Budget');
      const sp = versuche[0].max, spitze = sp ? `Spitze ${sp.ms.toFixed(2)} ms um ${sp.uhr} (Bild ${sp.bild}, Karte ${sp.karte}, nach "${sp.nach}", Protokoll: ${sp.proto.join(' | ') || '-'})` : 'keine Bilder';
      ok('T15 Leistung: im Mittel <= 0,2 ms, 99,9 % der Bilder <= 1 ms, hoechstens ein Bild ueber 1 ms (nach Ausreissern Messstrecke bis zu zweimal wiederholt)', versuche.some(v => v.ok),
        versuche.map(text).join(' | ') + '; ' + spitze);
      const g = grenzeGleicheZone();
      await nachWelt(g.x0 - 20, g.y); await sleep(1000);
      await send('Emulation.setCPUThrottlingRate', { rate: 4 });
      await ev('WeltKlang.messung = { bilder: 0, summeMs: 0, maxMs: 0 }; true');
      await gehe(6, 30, 5);
      const m4 = await J('WeltKlang.messung');
      await send('Emulation.setCPUThrottlingRate', { rate: 1 });
      const mittel4 = m4.summeMs / Math.max(1, m4.bilder);
      ok('T15 Leistung bei 4-facher CPU-Drosselung: im Mittel <= 0,8 ms', mittel4 <= 0.8, `Mittel ${mittel4.toFixed(3)} ms, Spitze ${m4.maxMs.toFixed(2)} ms, ${m4.bilder} Bilder`);
      // Teilkartenwechsel mit und ohne den WeltKlang-Hook (gleiche Strecke, je 5 Wechsel, Median)
      await ev(`TK.wkHook = WeltNahtlos.afterSwap.filter(function(f){ return String(f).indexOf('swapBild') >= 0; })[0]; TK.hookMs = 0; TK.hookN = 0;
        (function(){ var i = WeltNahtlos.afterSwap.indexOf(TK.wkHook); WeltNahtlos.afterSwap[i] = TK.wkMess = function(){ var t = performance.now(); TK.wkHook.apply(this, arguments); TK.hookMs = Math.max(TK.hookMs, performance.now() - t); TK.hookN++; }; })(); true`);
      const swapZeit = async () => { const ms = []; for (let i = 0; i < 5; i++) { await nachWelt(g.x0, g.y); await sleep(300); await gehe(6, 14, 6); ms.push(await ev('WeltNahtlos.stats.lastSwapMs')); } return ms; };
      const mit = await swapZeit();
      await ev('(function(){ var i = WeltNahtlos.afterSwap.indexOf(TK.wkMess); WeltNahtlos.afterSwap.splice(i, 1); })(); true');
      const ohne = await swapZeit();
      await ev('WeltNahtlos.afterSwap.push(TK.wkHook); true');
      const hook = await J('{ ms: TK.hookMs, n: TK.hookN }');
      ok('T15 Teilkartenwechsel nicht teurer (Median <= ohne WeltKlang-Hook + 0,5 ms)', median(mit) <= median(ohne) + 0.5,
        `mit ${mit.join('/')} ms (Median ${median(mit)}), ohne ${ohne.join('/')} ms (Median ${median(ohne)}), WeltKlang-Hook selbst hoechstens ${hook.ms.toFixed(3)} ms bei ${hook.n} Wechseln`);
    };

    // Nur T15 (TK_NUR=T15): neues Spiel, T15 auf der Messstrecke (fuer Serien und Gegenproben), Ende
    if (NUR === 'T15') {
      await ev('(function(){ var s = SceneManager._scene; DataManager.setupNewGame(); ' + require('./teststart.cjs').ohneProlog() + ' s._commandWindow.close(); s.fadeOutAll(); SceneManager.goto(Scene_Map); return true; })()');
      await warte('TK.bereit()', 30000); await ev('$gameSystem.disableEncounter(); true'); await sleep(2500);
      await t15(true);
      ok('Keine Ausnahmen im Spiel (nur T15)', errors.length === 0, errors.slice(0, 3).join(' | '));
      return;
    }

    // Nur T10c (TK_NUR=T10c, z. B. fuer die Gegenprobe mit einer alten Plugin-Kopie): neues Spiel, T10c, Ende
    if (NUR === 'T10c') {
      await ev('(function(){ var s = SceneManager._scene; DataManager.setupNewGame(); ' + require('./teststart.cjs').ohneProlog() + ' s._commandWindow.close(); s.fadeOutAll(); SceneManager.goto(Scene_Map); return true; })()');
      await warte('TK.bereit()', 30000); await ev('$gameSystem.disableEncounter(); true'); await sleep(2500);
      await t10c();
      ok('Keine Ausnahmen im Spiel (nur T10c)', errors.length === 0, errors.slice(0, 3).join(' | '));
      return;
    }

    // ---------- T17 Handy-Pfad (gemeinsam fuer den ganzen Lauf und TK_NUR=T17) ----------
    // Handy (Utils.isMobileDevice): Beim Gebietswechsel klingt der alte Titel allein aus, der neue startet erst danach.
    // Seit Nachbesserung 1 (23.12.2026) dazu zwei Unterbrechungen kurz nach dem Wechsel, die einen Kartenstart ohne Transfer
    // (Abgleich) ausloesen: Menue 0,15 s nach dem Wechsel auf und 0,6 s danach wieder zu, und ein stiller Neuaufbau der
    // Kartenszene 0,1 s nach dem Wechsel, genau wie WeltSkalierung.js der Handy-HTML ihn beim Drehen macht (neue Scene_Map
    // direkt als naechste Szene, ohne stop()). Vorher stoppte der alte Titel dabei mitten im Ausblenden (Pegel bis 0,3) und
    // der neue blendete nur 1 s statt 2,5 s ein. Erwartet je Fall: alter Titel beim Stopp hoechstens 1 % seines Pegels,
    // nie zwei BGM-Puffer gleichzeitig, neuer Titel mit 2,5 s Einblendung (Spezifikation: Gebietswechsel BGM 2 s aus, 2,5 s ein).
    const t17 = async () => {
      const g = grenzeZonen(false);
      const altTitel = GEBIET_SOLL[g.a][0].name, neuTitel = GEBIET_SOLL[g.b][0].name;
      await ev(`WeltKlang.zeitraffer = 10; TK.mobilAlt = Utils.isMobileDevice; Utils.isMobileDevice = function() { return true; };
        TK.m17 = { stops: [], ein: [], zwei: 0, aktion: null };
        function bgmName(b) { var m = (b && b._url || '').match(/audio\\/bgm\\/([^.\\/]+)\\./); return m ? decodeURIComponent(m[1]) : null; }
        TK.stopAlt = WebAudio.prototype.stop; TK.einAlt = WebAudio.prototype.fadeIn;
        WebAudio.prototype.stop = function() { try { var n = bgmName(this), c = WebAudio._context;
          if (n && this.isPlaying() && this._gainNode && c) { var p = this._wkPlan, t = c.currentTime;
            var v = p && p.g === this._gainNode ? (t >= p.t1 ? p.v1 : t <= p.t0 ? p.v0 : p.v0 + (p.v1 - p.v0) * (t - p.t0) / (p.t1 - p.t0)) : this._gainNode.gain.value;
            TK.m17.stops.push({ name: n, rel: this._volume > 0 ? Math.round(v / this._volume * 10000) / 10000 : 0 }); } } catch (e) {}
          return TK.stopAlt.apply(this, arguments); };
        WebAudio.prototype.fadeIn = function(d) { try { var n = bgmName(this); if (n) TK.m17.ein.push({ name: n, d: d }); } catch (e) {} return TK.einAlt.apply(this, arguments); };
        TK.m17T = setInterval(function() { var S = WeltKlang._zustandIntern(), a = S && S.auslaeufer.bgm, b = AudioManager._bgmBuffer;
          if (a && a.isPlaying() && b && b !== a && (b.isPlaying() || b._autoPlay)) TK.m17.zwei++; }, 4);
        var pr = WeltKlang.protokoll; TK.m17pp = pr.push;
        pr.push = function(e) { var r = TK.m17pp.apply(pr, arguments); try { var a = TK.m17.aktion; if (a && e.art === 'zone' && e.name === a.key) { TK.m17.aktion = null; a.fn(); } } catch (x) {} return r; };
        true`);
      const AKTION = {
        ohne: 'null',
        menue: 'function() { setTimeout(function() { SceneManager.push(Scene_Menu); }, 150); setTimeout(function() { SceneManager.pop(); }, 600); }',
        neuaufbau: 'function() { setTimeout(function() { var n = new Scene_Map(); n._weltStill = true; SceneManager._nextScene = n; }, 100); }',
      };
      const TITEL = { ohne: 'ohne Unterbrechung', menue: 'Menue 0,15 s nach dem Wechsel auf, 0,6 s danach zu', neuaufbau: 'stiller Neuaufbau 0,1 s nach dem Wechsel (wie beim Drehen)' };
      for (const fall of ['ohne', 'menue', 'neuaufbau']) {
        await nachWelt(g.start, g.y); await sleep(3000);
        await ev(`TK.m17.stops = []; TK.m17.ein = []; TK.m17.zwei = 0; TK.m17.aktion = ${fall === 'ohne' ? 'null' : `{ key: ${JSON.stringify(g.b)}, fn: ${AKTION[fall]} }`}; TK.mark(); true`);
        for (let i = 0; i < 30 && await ev('WeltKlang.zustand().zone') !== g.b; i++) await gehe(6, 1, 5);
        await warte('TK.bereit()', 10000); await sleep(4500);
        const r = await J('{ m: TK.m17, bgm: AudioManager._currentBgm && AudioManager._currentBgm.name, protokoll: TK.protoSeit("bgm").map(function(e){ return e.name + " (" + e.info + ")"; }), karte: TK.protoSeit("karte").map(function(e){ return e.info; }) }');
        const stopp = r.m.stops.find(s => s.name === altTitel), ein = r.m.ein.find(e => e.name === neuTitel);
        const det = `${g.a} -> ${g.b}: ${altTitel} gestoppt bei ${stopp ? (stopp.rel * 100).toFixed(1) + ' %' : '-'} seines Pegels, ${neuTitel} eingeblendet in ${ein ? ein.d + ' s' : '-'}, zwei Puffer ${r.m.zwei}x, BGM jetzt ${r.bgm}, Kartenstarts ${r.karte.join('/') || '-'}, Protokoll ${r.protokoll.join('; ')}`;
        const gutTitel = r.bgm === neuTitel && r.protokoll.some(i => /handy/.test(i));
        if (fall === 'ohne') ok('T17 Handy: neuer Titel erst nach dem Ausblenden, nie zwei BGM-Puffer', r.m.zwei === 0 && gutTitel && !!stopp && stopp.rel <= 0.01, det);
        else ok(`T17 Handy, ${TITEL[fall]}: alter Titel beim Stopp <= 1 %, nie zwei Puffer, neuer Titel mit 2,5 s`,
          r.m.zwei === 0 && gutTitel && !!stopp && stopp.rel <= 0.01 && !!ein && Math.abs(ein.d - 2.5) < 0.01 && r.karte.length >= 1, det);
      }
      await ev('clearInterval(TK.m17T); WebAudio.prototype.stop = TK.stopAlt; WebAudio.prototype.fadeIn = TK.einAlt; WeltKlang.protokoll.push = TK.m17pp; Utils.isMobileDevice = TK.mobilAlt; WeltKlang.zeitraffer = 1; true');
    };

    // Nur T17 (TK_NUR=T17, z. B. fuer die Gegenprobe mit einer alten Plugin-Kopie): neues Spiel, T17, Ende
    if (NUR === 'T17') {
      await ev('(function(){ var s = SceneManager._scene; DataManager.setupNewGame(); ' + require('./teststart.cjs').ohneProlog() + ' s._commandWindow.close(); s.fadeOutAll(); SceneManager.goto(Scene_Map); return true; })()');
      await warte('TK.bereit()', 30000); await ev('$gameSystem.disableEncounter(); true'); await sleep(2500);
      await t17();
      ok('Keine Ausnahmen im Spiel (nur T17)', errors.length === 0, errors.slice(0, 3).join(' | '));
      return;
    }

    // Nur T19 (TK_NUR=T19, z. B. fuer die Gegenprobe mit einer alten Plugin-Kopie): neues Spiel, T19, Ende
    if (NUR === 'T19') {
      await ev('(function(){ var s = SceneManager._scene; DataManager.setupNewGame(); ' + require('./teststart.cjs').ohneProlog() + ' s._commandWindow.close(); s.fadeOutAll(); SceneManager.goto(Scene_Map); return true; })()');
      await warte('TK.bereit()', 30000); await ev('$gameSystem.disableEncounter(); true'); await sleep(2500);
      await t19();
      ok('Keine Ausnahmen im Spiel (nur T19)', errors.length === 0, errors.slice(0, 3).join(' | '));
      return;
    }

    // ---------- T1 Daten und Dateien ----------
    ok('T1 WeltKlang.json geladen', await ev('!!($dataWeltKlang && $dataWeltKlang.version === 1 && $dataWeltKlang.raster.daten.length === 15625)'));
    const fehlend = await ev(`(async function(){ var a = $dataWeltKlang.audio, out = [];
      for (var k in a) for (var i = 0; i < a[k].length; i++) for (var e of ['.ogg', '.m4a']) { var u = 'audio/' + k + '/' + encodeURIComponent(a[k][i]) + e; var r = await fetch(u, { method: 'HEAD' }); if (r.status !== 200) out.push(u + ' ' + r.status); }
      return out; })()`);
    ok('T1 alle Klangdateien abrufbar (.ogg und .m4a)', fehlend.length === 0, fehlend.length ? fehlend.join(', ') : `${Object.values(D.audio).flat().length * 2} Dateien`);

    // ---------- T2 Neues Spiel ----------
    await ev('TK.mark(); true');
    await ev('(function(){ var s = SceneManager._scene; DataManager.setupNewGame(); ' + require('./teststart.cjs').ohneProlog() + ' s._commandWindow.close(); s.fadeOutAll(); SceneManager.goto(Scene_Map); return true; })()');
    await warte('TK.bereit()', 30000);
    const bl2 = await blende();
    let l = await schritt('T2 neues Spiel');
    const bgmStarts = (await J('TK.seit("createBuffer")')).filter(e => e.ordner === 'bgm');
    ok('T2 neues Spiel: Lindenfeld, Town2/92, Night/35', l.zone === 'ort:Lindenfeld' && gleich(l.bgm, A('Town2', 92)) && gleich(l.bgs, A('Night', 35)), `Zone ${l.zone}, BGM ${fmt(l.bgm)}, BGS ${fmt(l.bgs)}`);
    ok('T2 genau ein BGM-Start', bgmStarts.length === 1, bgmStarts.map(e => e.name).join(','));
    ok('T2 Blende fertig (Gain = Ziel)', bl2 !== null, bl2 !== null ? `nach ${bl2} ms` : `gain ${l.gain} soll ${l.soll}`);

    // ---------- T3 Zonen-Stichproben ----------
    for (const key of Object.keys(GEBIET_SOLL)) {
      const tp = D.testpunkte[key];
      if (!ok(`T3 Testpunkt ${key} vorhanden`, !!tp)) continue;
      await nachWelt(tp[0], tp[1]);
      const bl = await blende();
      l = await schritt(`T3 ${key}`);
      const [sb, ss] = GEBIET_SOLL[key];
      ok(`T3 ${key} (${tp})`, l.zone === key && gleich(l.bgm, sb) && gleich(l.bgs, ss) && l.spielt && bl !== null,
        `Zone ${l.zone}, BGM ${fmt(l.bgm)}, BGS ${fmt(l.bgs)}, Endlautstaerke ${bl !== null ? 'nach ' + bl + ' ms' : 'nicht erreicht'}`);
    }

    // ---------- T4 Hysterese ----------
    {
      const g = grenzeZonen(false);
      if (ok('T4 Gebietsgrenze gefunden', !!g, g ? `${g.a} -> ${g.b} bei ${g.grenze},${g.y}` : '')) {
        await zr(10);
        await nachWelt(g.start, g.y); await sleep(1500);
        await ev('TK.mark(); true');
        let wechselBei = null;
        for (let i = 1; i <= 22; i++) {
          await gehe(6, 1, 5);
          if (wechselBei === null && await ev('WeltKlang.zustand().zone') === g.b) wechselBei = i;
        }
        const feldB = wechselBei === null ? null : g.start + wechselBei - g.grenze + 1;
        const zw = await J('TK.protoSeit("zone")');
        ok('T4 Wechsel genau am 8. Feld der neuen Zone, nur einmal', feldB === 8 && zw.length === 1, `Feld ${feldB}, Wechsel ${zw.length}`);
        await schritt('T4 nach dem Wechsel');
        // sofort zurueck: Rueckkehrsperre (16 Felder) und Mindestdauer 10 s (Zeitraffer 1)
        await zr(1);
        await sleep(2800);   // Blende abwarten (waehrend der Blende zaehlen Schritte nicht)
        await ev('TK.mark(); true');
        let zurueckBei = null, felderA = 0;
        for (let i = 1; i <= 34 && zurueckBei === null; i++) {
          await gehe(4, 1, 4);
          if (zoneKey((await lage()).w.x, g.y) === g.a) felderA++;
          if (await ev('WeltKlang.zustand().zone') === g.a) zurueckBei = felderA;
        }
        if (zurueckBei === null) { try { await warte(`WeltKlang.zustand().zone === ${JSON.stringify(g.a)}`, 12000); zurueckBei = felderA; } catch (e) { /* bleibt null */ } }
        const zback = (await J('TK.protoSeit("zone")'))[0];
        const sek = zback && zw[0] ? (zback.b - zw[0].b) / 60 : null;
        ok('T4 Rueckkehr erst nach 16 Feldern und nicht vor der Mindestdauer', zurueckBei >= 16 && sek !== null && sek >= 10, `Felder in alter Zone: ${zurueckBei}, ${sek !== null ? sek.toFixed(1) : '?'} s nach dem ersten Wechsel`);
      }
      const o = grenzeZonen(true);
      if (ok('T4 Ortsgrenze gefunden', !!o, o ? `${o.a} -> ${o.b} bei ${o.grenze},${o.y}` : '')) {
        await zr(10);
        await nachWelt(o.start, o.y); await sleep(1500);
        let rein = null;
        for (let i = 1; i <= 18 && rein === null; i++) { await gehe(6, 1, 5); if (await ev('WeltKlang.zustand().zone') === o.b) rein = (await lage()).w.x - o.grenze + 1; }
        ok('T4 Ort betreten nach 3 Feldern', rein === 3, `Feld ${rein}`);
        await sleep(3500);   // Rueckkehrsperre (30 s / Zeitraffer 10) und Blende abwarten
        let raus = null, fa = 0;
        for (let i = 1; i <= 20 && raus === null; i++) { await gehe(4, 1, 5); const w = (await lage()).w.x; if (zoneKey(w, o.y) === o.a) fa++; if (await ev('WeltKlang.zustand().zone') === o.a) raus = fa; }
        ok('T4 Ort verlassen nach 6 Feldern', raus === 6, `Feld ${raus}`);
        await zr(1);
      }
    }

    // ---------- T5 Teilkartenwechsel ----------
    {
      const g = grenzeGleicheZone();
      if (ok('T5 Strecke ueber Teilkartengrenze gefunden', !!g, g ? `${g.zone} bei x=${g.x0 + 8}, y=${g.y}` : '')) {
        await nachWelt(g.x0, g.y); await blende(); await sleep(300);
        await ev('TK.mark(); TK.buf = AudioManager._bgmBuffer; TK.bufS = AudioManager._bgsBuffer; TK.seek0 = TK.buf.seek(); TK.swaps0 = WeltNahtlos.stats.swaps; true');
        await gehe(6, 14, 5);
        await sleep(300);
        const r = await J('{ swaps: WeltNahtlos.stats.swaps - TK.swaps0, gleich: AudioManager._bgmBuffer === TK.buf, gleichBgs: AudioManager._bgsBuffer === TK.bufS, seek: AudioManager._bgmBuffer.seek() - TK.seek0, ms: WeltNahtlos.stats.lastSwapMs }');
        const pe = (await J('TK.protoSeit()')).filter(e => e.art === 'zone' || e.art === 'bgm' || e.art === 'bgs');
        ok('T5 Wechsel ohne Neustart', r.swaps === 1 && r.gleich && r.gleichBgs && r.seek > 0.5 && pe.length === 0, `Swaps +${r.swaps}, gleicher Puffer ${r.gleich}/${r.gleichBgs}, seek +${r.seek.toFixed(2)} s, Protokoll ${pe.length}, Swap ${r.ms} ms`);
        await schritt('T5 nach dem Teilkartenwechsel');
      }
    }

    // ---------- T12 Wasser und Punktquellen ----------
    {
      const br = D.testpunkte.fluss;
      await nachWelt(br[0], br[1]); await sleep(400);
      // Herangehen ueber die Strasse: die Richtung (auch schraeg) mit den meisten Strassenfeldern (Region 0) neben der Bruecke
      const richtungen = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
      const ax = richtungen.map(([dx, dy]) => ({ dx, dy, n: [1, 2, 3, 4, 5, 6].filter(k => region(br[0] + dx * k, br[1] + dy * k) === 0).length })).sort((a, b) => b.n - a.n)[0];
      const werte = [];
      for (const k of [12, 8, 4, 0]) { await setze(br[0] + ax.dx * k, br[1] + ax.dy * k); await sleep(250); const s = schicht(await lage(), 'River'); werte.push(s ? s.ziel : 0); }
      await schritt('T12 Bruecke');
      ok('T12 Fluss: lauter beim Herangehen (ueber die Strasse), auf der Bruecke am lautesten', werte[3] > 0 && werte[3] >= Math.max(...werte) && werte[0] <= werte[1] + 1e-9 && werte[1] <= werte[2] + 1e-9 && werte[0] < werte[3],
        `Richtung ${ax.dx},${ax.dy}, Abstand 12/8/4/0: ` + werte.map(v => v.toFixed(2)).join(' -> '));
      const kp = D.testpunkte.kueste; await nachWelt(kp[0], kp[1]); await sleep(400); l = await schritt('T12 Kueste');
      ok('T12 Kueste: Wave2', !!schicht(l, 'Wave2'), l.schichten.map(s => `${s.name} ${s.ziel}`).join(', '));
      const lf = D.testpunkte.lagerfeuer; await nachWelt(lf[0] - 1, lf[1]); await sleep(400); l = await schritt('T12 Lager');
      const feuer = schicht(l, 'Fire1');
      ok('T12 Lager mit Reisendem: Fire1', !!feuer, feuer ? `Ziel ${feuer.ziel}, Pan ${feuer.pan}` : l.schichten.map(s => s.name).join(','));
      ok('T12 Quelle rechts: Pan > 0', !!(feuer && feuer.pan > 0), feuer ? `Pan ${feuer.pan}` : '');
      await setze(lf[0] - 11, lf[1]); await sleep(400); l = await lage();
      ok('T12 10 Felder weg: Fire1 aus', !schicht(l, 'Fire1'), l.schichten.map(s => s.name + (s.weg ? '(aus)' : '')).join(',') || 'keine Schicht');
      const kalt = D.testpunkte.lagerfeuerKalt;
      if (kalt) { await nachWelt(kalt[0], kalt[1] + 1); await sleep(400); l = await schritt('T12 Lager ohne Reisenden'); ok('T12 Lager ohne Reisenden bleibt still', !schicht(l, 'Fire1'), l.schichten.map(s => s.name).join(',') || 'keine Schicht'); }
      const bp = D.testpunkte.brunnen; await nachWelt(bp[0], bp[1] + 1); await sleep(400); l = await schritt('T12 Brunnen');
      ok('T12 Brunnen: Drips', !!schicht(l, 'Drips'), l.schichten.map(s => `${s.name} ${s.ziel}`).join(', '));
      const qp = D.testpunkte.quelle; await nachWelt(qp[0] - 2, qp[1] + 5); await sleep(400); l = await schritt('T12 Oase');
      const rv = schicht(l, 'River');
      ok('T12 Oase: River leise', !!(rv && rv.ziel > 0 && rv.ziel <= 0.4), rv ? `Ziel ${rv.ziel}, Pan ${rv.pan}` : l.schichten.map(s => s.name).join(','));
      const kwInn = Object.entries(D.innen).find(([, r]) => r.ort === 'Kreuzweg' && r.art === 'gasthaus');
      const kt = tueren[kwInn[0]].welt; await nachWelt(kt.x, kt.y + 1); await sleep(500); l = await schritt('T12 Kreuzweg Gasthaustuer');
      ok('T12 Kreuzweg: keine People1-Schicht an der Gasthaustuer (gleiche Datei wie der Grundklang)', !!(l.bgs && l.bgs.name === 'People1' && !schicht(l, 'People1')), `BGS ${fmt(l.bgs)}, Schichten ${l.schichten.map(s => s.name).join(',') || '-'}`);
      const lfInn = Object.entries(D.innen).find(([, r]) => r.ort === 'Lindenfeld' && r.art === 'gasthaus');
      const lt = tueren[lfInn[0]].welt; await nachWelt(lt.x, lt.y + 1); await sleep(500); l = await schritt('T12 Lindenfeld Gasthaustuer');
      ok('T12 Lindenfeld: People1 an der Gasthaustuer', !!schicht(l, 'People1'), l.schichten.map(s => `${s.name} ${s.ziel}`).join(', '));
    }

    // ---------- T19 Huellkurven (Definition oben bei den Hilfen) ----------
    await t19();

    // ---------- T13 Einzellaute ----------
    {
      const huhn = D.quellen.find(q => q[0] === 'huhn' && ortVon(q[1], q[2]) === 'Lindenfeld');
      // erster Laut einer Punktquelle bald nach dem Auftauchen, sonst hoert man Tiere im Vorbeigehen nie (Zeitraffer 1):
      // erstLaut 1-2 s (bis zu den Kleinigkeiten vor dem Release 1-5 s, hier galt bis dahin "hoechstens 5 s"). Gezaehlt in
      // Spielbildern ab der Ankunft (Protokoll b), damit ein langsamer Rechner nicht zaehlt: hoechstens 150 Bilder (2 s,
      // dazu der Pflegetakt von 10 Bildern und die Zeit bis zum ersten Pflegetakt nach der Ankunft)
      const wz = D.testpunkte.wald; await nachWelt(wz[0], wz[1]); await sleep(3000);   // weit weg von allen Quellen, globale Pause frei
      await nachWelt(huhn[1] - 2, huhn[2] + 1);
      const b0 = await ev('TK.mark(); WeltKlang._zustandIntern().bild'); await sleep(6000);
      const frueh = (await J('TK.protoSeit("laut")')).filter(e => e.d !== undefined && e.d !== null && e.info !== 'serie');
      const erstB = frueh.length ? frueh[0].b - b0 : null;
      ok('T13 erster Laut einer Punktquelle nach hoechstens 2 s (150 Bilder, Zeitraffer 1)', frueh.length >= 1 && erstB <= 150,
        frueh.length ? `${frueh[0].name}/${frueh[0].vol} in ${frueh[0].d} Feldern nach ${erstB} Bildern, ${frueh.length} Laute in 6 s` : 'kein Laut in 6 s');
      await zr(10);   // vor dem Teleport, damit schon die erste Planung im Zeitraffer laeuft
      await nachWelt(huhn[1] - 2, huhn[2] + 1);
      await ev('TK.mark(); TK.seSeit(); true');
      await sleep(30000);
      const laute = await J('TK.protoSeit("laut")');
      await schritt('T13 Huehnerhof (30 s, Zeitraffer 10)');
      // zweite Stelle weiter weg (4 Felder links vom Huhn): leiser, innerhalb des Radius aber nie unter Vol 5
      await setze(huhn[1] - 4, huhn[2] + 1); await ev('TK.mark(); true'); await sleep(15000);
      const weiter = await J('TK.protoSeit("laut")');
      await zr(1);
      const mittelVol = (liste, f) => { const a = liste.filter(e => e.info === 'huhn' && f(e.d)); return a.length ? a.reduce((s, e) => s + e.vol, 0) / a.length : null; };
      const nah = mittelVol([...laute, ...weiter], d => d <= 2.5), fern = mittelVol([...laute, ...weiter], d => d >= 3.5);
      ok('T13 Huhn: nah lauter als fern (mittlere Lautstaerke)', nah !== null && fern !== null && nah > fern, `nah (bis 2,5 Felder) ${nah && nah.toFixed(1)}, fern (ab 3,5 Feldern) ${fern && fern.toFixed(1)}`);
      const chicken = laute.filter(e => e.name === 'Chicken');
      const erste = laute.filter(e => e.info !== 'serie');
      let minAbstand = 1e9;
      for (let i = 1; i < erste.length; i++) minAbstand = Math.min(minAbstand, erste[i].b - erste[i - 1].b);
      let lautOk = true, panOk = true; const mitOrt = erste.filter(e => e.d !== undefined && e.d !== null);
      for (const e of mitOrt) {
        const a = D.quellArten[e.info]; if (!a) continue;
        // Spezifikation 3.7/3.8: Vol = 5 + (Zufall im Bereich - 5) * f(d), kern 1,5; innerhalb des Radius mindestens 5
        const f = e.d <= 1.5 ? 1 : e.d >= a.radius ? 0 : Math.pow(1 - (e.d - 1.5) / (a.radius - 1.5), 2);
        if (e.d > a.radius || e.vol > Math.ceil(5 + (a.vol[1] - 5) * f) + 1 || e.vol < Math.max(5, Math.floor(5 + (a.vol[0] - 5) * f) - 1)) lautOk = false;
        if (Math.abs(e.dx) >= 0.5 && Math.sign(e.pan) !== Math.sign(e.dx)) panOk = false;
      }
      ok('T13 Huehner in Lindenfeld (30 s, Zeitraffer 10)', chicken.length >= 1, `${chicken.length} Chicken, insgesamt ${laute.length} Laute: ${[...new Set(laute.map(e => e.name))].join(',')}`);
      ok('T13 Abstand >= 2,5 s / Zeitraffer (15 Bilder)', minAbstand >= 15, `kleinster Abstand ${minAbstand} Bilder`);
      ok('T13 Lautstaerke faellt mit der Entfernung (nie unter 5 im Radius), Pan-Vorzeichen stimmt', lautOk && panOk && mitOrt.length > 0, `${mitOrt.length} Laute mit Ort, Lautstaerke ${lautOk ? 'ok' : 'ausserhalb der Formel'}, Pan ${panOk ? 'ok' : 'falsch'}`);
      // Textfenster offen: keine Laute
      await zr(10);
      await ev('$gameMessage.add("Klangtest"); TK.mark(); true'); await sleep(4000);
      const beiText = await J('TK.protoSeit("laut")');
      await ev('$gameMessage.clear(); (function(){ var w = SceneManager._scene._messageWindow; if (w) { w.pause = false; w._textState = null; w.close(); } })(); true'); await sleep(500);
      ok('T13 keine Laute bei offenem Textfenster', beiText.length === 0, `${beiText.length} Laute`);
      // Wald: keine Tierlaute
      const wp = D.testpunkte.wald; await nachWelt(wp[0], wp[1]); await ev('TK.mark(); true'); await sleep(5000);
      const wald = (await J('TK.protoSeit("laut")')).filter(e => ['Chicken', 'Dog', 'Cat', 'Horse'].includes(e.name));
      await schritt('T13 Wald (5 s, Zeitraffer 10)');
      ok('T13 im Wald keine Tierlaute', wald.length === 0, `${wald.length}`);
      // Schmiede innen: Hammer in Serien von 2-3 (Zeitraffer 2, damit sich Serien nicht ueberlappen)
      const sm = Object.entries(D.innen).find(([, r]) => r.art === 'schmiede' && r.ort === 'Lindenfeld');
      await zr(2);
      await nachKarte(+sm[0], tueren[sm[0]].x, tueren[sm[0]].y, 8); await ev('TK.mark(); true'); await sleep(14000);
      const bildEnde = await ev('WeltKlang.zustand().bild');
      await sleep(1300);   // laufende Serien (hoechstens 1 s) zu Ende; nur Serien zaehlen, die vor bildEnde begannen
      const ham = (await J('TK.protoSeit("laut")')).filter(e => e.name === 'Hammer');
      await zr(1);
      const gruppen = []; let offen = false;
      for (const e of ham) { if (e.info !== 'serie') { offen = e.b <= bildEnde; if (offen) gruppen.push(1); } else if (offen && gruppen.length) gruppen[gruppen.length - 1]++; }
      await schritt('T13 Schmiede innen');
      ok('T13 Schmiede innen: Hammer in Serien von 2-3', gruppen.length >= 1 && gruppen.every(n => n >= 2 && n <= 3), `Serien: ${gruppen.join(', ')}`);
      const ld = Object.entries(D.innen).find(([, r]) => r.art === 'laden' && r.ort === 'Lindenfeld');
      await zr(10);
      await nachKarte(+ld[0], tueren[ld[0]].x, tueren[ld[0]].y, 8); await ev('TK.mark(); true'); await sleep(11000);
      const coin = (await J('TK.protoSeit("laut")')).filter(e => e.name === 'Coin');
      await zr(1);
      await schritt('T13 Laden');
      ok('T13 Laden: Coin', coin.length >= 1, `${coin.length} Coin`);
    }

    // ---------- T6 alle Innenraeume ----------
    {
      const ids = Object.keys(D.innen).map(Number).sort((a, b) => a - b);
      const fehler = []; let gepr = 0, gleicherPuffer = 0, gleicherTitel = 0, titelWechsel = 0, minUhr = 9;
      for (const id of ids) {
        const r = D.innen[id], t = tueren[id], aus = ausgaenge[id];
        if (!t || !aus) { fehler.push(`${id}: Tuer/Ausgang fehlt`); continue; }
        await nachWelt(aus.x, aus.y, 8); await sleep(150);
        // Vorbedingung: die Ortsmusik spielt schon. Im Gesamtlauf vom 22.12.2026 (Rechner stark belastet) kam Raum 43, der erste
        // Raum in Moewenkap, 150 ms nach dem Ortswechsel dran; Town3 lud noch, als T6 das Gasthaus wieder verliess. MV legt den
        // Knoten erst nach dem Laden an, WeltKlang blendet von dort in 1 s auf das Ziel ein, und 1 s nach dem Szenenstart stand die
        // Musik mitten in dieser Einblendung (0,699 statt 1). Nachgestellt mit um 1,3 s verzoegerter Dekodierung: 0,309 und 0,229,
        // danach jeweils voll; das Spiel macht dabei nichts falsch. Geprueft wird hier der Weg mit laufender Ortsmusik.
        try { await warte('!!(AudioManager._bgmBuffer && AudioManager._bgmBuffer.isPlaying())', 10000, 20); } catch (e) { /* unten als Fehler sichtbar */ }
        const vorher = await ev('AudioManager._currentBgm && AudioManager._currentBgm.name');
        await ev('TK.bufVor = AudioManager._bgmBuffer; TK.mark(); true');
        await nachKarte(id, t.x, t.y, 8); await sleep(250);
        l = await lage();
        const gleichT = vorher === r.bgm.name, puf = await ev('AudioManager._bgmBuffer === TK.bufVor');
        if (gleichT) { gleicherTitel++; if (puf) gleicherPuffer++; }
        const bgsOk = r.bgs ? gleich(l.bgs, r.bgs) : (!l.bgs || !l.bgs.name);
        const sollDateien = [...new Set(r.schichten.map(s => s[0]))].filter(d => !(r.bgs && d === r.bgs.name)).slice(0, 3).sort();
        const istDateien = l.schichten.filter(s => !s.weg).map(s => s.name).sort();
        const schOk = JSON.stringify(sollDateien) === JSON.stringify(istDateien);
        if (!(gleich(l.bgm, r.bgm) && bgsOk && schOk && l.raum === r.art && (!gleichT || puf)))
          fehler.push(`${id} ${r.ort}: ${r.name}: BGM ${fmt(l.bgm)} (soll ${fmt(r.bgm)}), BGS ${fmt(l.bgs)} (soll ${fmt(r.bgs)}), Schichten ${istDateien.join('+') || '-'} (soll ${sollDateien.join('+') || '-'}), Raum ${l.raum}, gleicher Puffer ${puf}`);
        await ev('TK.raumBufs = Object.keys(WeltKlang._zustandIntern().schichten).map(function(k){ return WeltKlang._zustandIntern().schichten[k].buf; }); true');
        // zurueck auf die Welt: nach hoechstens 1 s Aussenlautstaerke, Zonen-BGS, Raumschichten weg.
        // Die Sekunde zaehlt in Audiozeit ab dem Szenenstart (dort plant WeltKlang die Rampe, MV-WebAudio rechnet in
        // AudioContext-Zeit, und die hoert der Spieler). Die Audiouhr des Headless-Chrome lief im Lauf vom 14.12.2026
        // zeitweise langsamer als die Echtzeit; eine feste Sekunde Echtzeit meldete dann eine noch laufende Rampe.
        await nachWelt(aus.x, aus.y, 2);
        let uhr = null;
        try { await warte('WebAudio._context.currentTime >= TK.startC + 1.0', 8000, 20); } catch (e) { /* Audiouhr steht: unten als Fehler */ }
        uhr = await J('{ audio: WebAudio._context.currentTime - TK.startC, echt: (performance.now() - TK.startW) / 1000 }');
        const rate = uhr.echt > 0 ? uhr.audio / uhr.echt : 0; minUhr = Math.min(minUhr, rate);
        let w = await lage();
        const zs = GEBIET_SOLL[w.zone];
        if (!(w.bgm && w.bgm.name === r.bgm.name)) { titelWechsel++; await blende(4000); w = await lage(); }
        const raumWeg = await ev('TK.raumBufs.every(function(b){ var S = WeltKlang._zustandIntern().schichten; return !b.isPlaying() && !Object.keys(S).some(function(k){ return S[k].buf === b; }); })');
        const zurueckOk = zs && gleich(w.bgm, zs[0]) && gleich(w.bgs, zs[1]) && w.spielt && w.gain !== null && Math.abs(w.gain - w.soll) < 0.02 && raumWeg && uhr.audio >= 1.0;
        if (!zurueckOk) fehler.push(`${id} zurueck: Zone ${w.zone}, BGM ${fmt(w.bgm)} gain ${w.gain !== null ? w.gain.toFixed(3) : '-'}/${w.soll}, BGS ${fmt(w.bgs)}, Raumschichten weg ${raumWeg}, nach ${uhr.audio.toFixed(2)} s Audiozeit / ${uhr.echt.toFixed(2)} s Echtzeit`);
        gepr++;
      }
      ok(`T6 alle ${ids.length} Innenraeume: BGM, BGS, Schichten, zurueck`, fehler.length === 0 && gepr === ids.length,
        (fehler.length ? `${fehler.length} Fehler: ` + fehler.slice(0, 8).join(' | ') : `${gepr} geprueft`) + `; Audiouhr mindestens ${minUhr.toFixed(2)} s je s Echtzeit`);
      ok('T6 gleicher Ortstitel ohne Neustart', gleicherTitel > 0 && gleicherPuffer === gleicherTitel, `${gleicherPuffer} von ${gleicherTitel} Raeumen mit gleichem Titel ohne Neustart, ${titelWechsel} Tueren in einer Nachbarzone`);
    }

    // ---------- T7 Dungeons ----------
    {
      const fehler = [];
      for (const id of Object.keys(DUNGEON_SOLL).map(Number)) {
        const t = tueren[id], aus = ausgaenge[id];
        if (!t || !aus) { fehler.push(`${id}: Eingang/Ausgang fehlt`); continue; }
        await nachWelt(aus.x, aus.y, 8); await blende(4000);
        const vor = await J('{ zone: WeltKlang.zustand().zone, bgm: AudioManager._currentBgm && AudioManager._currentBgm.name }');
        await ev('TK.mark(); true');
        await nachKarte(id, t.x, t.y, 8); await sleep(500);
        l = await lage();
        const merk = await J('WeltKlang._zustandIntern().merk');
        const wkBgm = (await J('TK.protoSeit("bgm")')).length;
        if (!(l.bgm && l.bgm.name === DUNGEON_SOLL[id] && l.bgm.volume === 75 && (!l.bgs || !l.bgs.name) && l.schichten.length === 0 && wkBgm === 0))
          fehler.push(`${id}: BGM ${fmt(l.bgm)}, BGS ${fmt(l.bgs)}, Schichten ${l.schichten.length}, WeltKlang-BGM ${wkBgm}`);
        console.log(`    [T7 Dungeon ${id}] BGM ${fmt(l.bgm)}, BGS ${fmt(l.bgs)}, Schichten ${l.schichten.length}`);
        await sleep(1500);
        await nachWelt(aus.x, aus.y, 2);
        await warte('AudioManager._bgmBuffer && AudioManager._bgmBuffer.isPlaying()', 8000, 20);
        const nach = await J('{ zone: WeltKlang.zustand().zone, bgm: AudioManager._currentBgm && AudioManager._currentBgm.name, seek: AudioManager._bgmBuffer.seek() }');
        const fort = merk && merk.name === nach.bgm ? Math.abs(nach.seek - merk.pos) : null;
        if (!(nach.zone === vor.zone && nach.bgm === vor.bgm && fort !== null && fort <= 1.5)) fehler.push(`${id} zurueck: ${vor.bgm} -> ${nach.bgm}, Abweichung ${fort}`);
      }
      ok('T7 alle 8 Dungeons: Musik unveraendert, kein BGS, keine Schicht, Fortsetzen', fehler.length === 0, fehler.join(' | '));
    }

    // ---------- T8 Kampf ----------
    {
      const lf = D.testpunkte.lagerfeuer;
      await nachWelt(lf[0] - 2, lf[1]); await blende(); await sleep(800);
      const vor = await J('{ bgm: AudioManager._currentBgm.name, seek: AudioManager._bgmBuffer.seek(), schichten: WeltKlang.zustand().schichten.length, zone: WeltKlang.zustand().zone }');
      await ev('TK.mark(); BattleManager.setup(1, true, true); SceneManager.push(Scene_Battle); true');
      await warte('SceneManager._scene.constructor === Scene_Battle && SceneManager._sceneStarted', 15000);
      const imK = await J('{ z: WeltKlang.zustand(), bgm: AudioManager._currentBgm && AudioManager._currentBgm.name, gesichert: BattleManager._mapBgm && BattleManager._mapBgm.name }');
      ok('T8 Kampfbeginn: 0 Schichten, 0 Auslaeufer, Battle1', imK.z.schichten.length === 0 && !imK.z.auslaeufer.bgm && !imK.z.auslaeufer.bgs && imK.bgm === 'Battle1' && imK.gesichert === vor.bgm,
        `Zone ${vor.zone}, vorher ${vor.schichten} Schichten, BGM im Kampf ${imK.bgm}, gesichert ${imK.gesichert}`);
      await sleep(800);
      const beenden = async () => {
        await ev('$gameMessage.clear(); BattleManager.abort(); true');
        try { await warte('TK.bereit()', 10000); } catch (e) { await ev('BattleManager.replayBgmAndBgs(); SceneManager.pop(); true'); await warte('TK.bereit()', 10000); }
      };
      await beenden();
      await sleep(1000);
      const nach = await J('{ bgm: AudioManager._currentBgm.name, seek: AudioManager._bgmBuffer.seek(), z: WeltKlang.zustand() }');
      await schritt('T8 nach dem Kampf');
      ok('T8 nach dem Kampf: gleicher Titel weiter, Schichten nach 1 s zurueck', nach.bgm === vor.bgm && nach.seek >= vor.seek && nach.z.schichten.length >= 1, `${nach.bgm} seek ${vor.seek.toFixed(1)} -> ${nach.seek.toFixed(1)}, Schichten ${nach.z.schichten.length}`);
      await sleep(2000);
      ok('T8 Auslaeufer nach 3 s leer', !(await ev('WeltKlang.zustand().auslaeufer.bgm || WeltKlang.zustand().auslaeufer.bgs')));
      // Kampf waehrend einer Blende: MV sichert den neuen Titel
      const g = grenzeZonen(false);
      await zr(10);
      await nachWelt(g.start, g.y); await sleep(3500);
      for (let i = 0; i < 30 && await ev('WeltKlang.zustand().zone') !== g.b; i++) await gehe(6, 1, 5);
      await ev('BattleManager.setup(1, true, true); SceneManager.push(Scene_Battle); true');
      await warte('SceneManager._scene.constructor === Scene_Battle && SceneManager._sceneStarted', 15000);
      const ges = await J('BattleManager._mapBgm');
      ok('T8 Kampf waehrend der Blende: neuer Titel gesichert', !!(ges && ges.name === GEBIET_SOLL[g.b][0].name), `gesichert ${ges && ges.name}, Zone ${g.b}`);
      await beenden();
      await zr(1); await sleep(1500);
      l = await schritt('T8 nach dem zweiten Kampf');
      ok('T8 danach Zonentitel', gleich(l.bgm, GEBIET_SOLL[g.b][0]), fmt(l.bgm));
    }

    // ---------- T9 Menue ----------
    {
      const bp = D.testpunkte.brunnen; await nachWelt(bp[0], bp[1] + 1); await blende(); await sleep(500);
      await ev('TK.mark(); TK.b1 = AudioManager._bgmBuffer; TK.b2 = AudioManager._bgsBuffer; TK.sch = Object.keys(WeltKlang._zustandIntern().schichten).map(function(k){ return WeltKlang._zustandIntern().schichten[k].buf; }); true');
      await ev('SceneManager.push(Scene_Menu); true');
      await warte('SceneManager._scene.constructor === Scene_Menu && SceneManager._sceneStarted', 10000); await sleep(500);
      await ev('SceneManager.pop(); true');
      await warte('TK.bereit()', 10000); await sleep(500);
      const r = await J(`{ b: AudioManager._bgmBuffer === TK.b1 && AudioManager._bgsBuffer === TK.b2, sch: TK.sch.length > 0 && TK.sch.every(function(b){ var S = WeltKlang._zustandIntern().schichten; return Object.keys(S).some(function(k){ return S[k].buf === b; }); }),
        neu: TK.seit('createBuffer').filter(function(e){ return e.ordner === 'bgm' || e.ordner === 'bgs'; }).length }`);
      ok('T9 Menue: gleiche Puffer, Schichten unveraendert, keine neuen Puffer', r.b && r.sch && r.neu === 0, `gleiche Puffer ${r.b}, Schichten gleich ${r.sch}, neue Puffer ${r.neu}`);
    }

    // ---------- T10 Speichern und Laden ----------
    {
      const bp = D.testpunkte.brunnen; await nachWelt(bp[0], bp[1] + 1); await blende(); await sleep(500);
      const gespeichert = await lage();
      await ev('$gameSystem.onBeforeSave(); DataManager.saveGame(1); true');
      const wp = D.testpunkte.wueste; await nachWelt(wp[0], wp[1]); await sleep(1500);
      await lade();
      l = await schritt('T10 nach dem Laden');
      const starts = (await J('TK.seit("createBuffer")')).filter(e => e.ordner === 'bgm');
      ok('T10 Laden: Zone der gespeicherten Stelle, hoechstens ein BGM-Start, Schichten neu',
        l.zone === gespeichert.zone && gleich(l.bgm, gespeichert.bgm) && gleich(l.bgs, gespeichert.bgs) && starts.length <= 1 && !!schicht(l, 'Drips') && (await ev('AudioManager.masterVolume === 0')),
        `Zone ${l.zone}, BGM ${fmt(l.bgm)}, BGS ${fmt(l.bgs)}, BGM-Starts ${starts.length}, Schichten ${l.schichten.map(s => s.name).join('+')}`);
      // alter Spielstand (v0.1): im Gasthaus laeuft Field1
      const inn = Object.entries(D.innen).find(([, r]) => r.art === 'gasthaus' && r.ort === 'Lindenfeld');
      await nachKarte(+inn[0], tueren[inn[0]].x, tueren[inn[0]].y, 8); await sleep(300);
      await ev('AudioManager.playBgm({ name: "Field1", volume: 80, pitch: 100, pan: 0 }); AudioManager.stopBgs(); $gameSystem.onBeforeSave(); DataManager.saveGame(1); true');
      await lade(); await sleep(800);
      l = await schritt('T10 alter Spielstand im Gasthaus');
      ok('T10 alter Spielstand: danach der Innenraum-Titel', gleich(l.bgm, inn[1].bgm) && gleich(l.bgs, inn[1].bgs), `BGM ${fmt(l.bgm)}, BGS ${fmt(l.bgs)}`);
    }

    // ---------- T11 Schiff ----------
    {
      if (ok('T11 Schiffsplatz gefunden (Befehl 202)', !!schiffsplatz, JSON.stringify(schiffsplatz))) {
        const sp = schiffsplatz;
        await nachWelt(sp.x, sp.y - 3); await sleep(300);
        const steg = await J(`(function(){ var p = WeltNahtlos.chunkPosOf(${sp.x}, ${sp.y}); $gameMap.ship().setLocation(p.mapId, p.x, p.y);
          var d = [[0,-1,2],[0,1,8],[-1,0,6],[1,0,4]]; for (var i = 0; i < 4; i++) { var x = p.x + d[i][0], y = p.y + d[i][1];
            if ($gameMap.isPassable(x, y, d[i][2]) && !$gameMap.isShipPassable(x, y) && $gameMap.eventsXy(x, y).length === 0) return { x: x, y: y, dir: d[i][2], map: p.mapId }; } return null; })()`);
        if (ok('T11 Steg neben dem Schiff', !!steg, JSON.stringify(steg))) {
          stegT11 = steg;
          await nachKarte(steg.map, steg.x, steg.y, steg.dir); await blende(); await sleep(800);
          const vorher = await J('{ bgm: AudioManager._currentBgm.name, zone: WeltKlang.zustand().zone }');
          await ev('TK.mark(); $gamePlayer.setDirection(' + steg.dir + '); $gamePlayer.getOnVehicle(); true');
          await warte('$gamePlayer.isInShip() && !$gamePlayer._vehicleGettingOn', 8000); await sleep(1800);
          l = await schritt('T11 an Bord');
          ok('T11 an Bord: Ship2/81 und Wave2/45', gleich(l.bgm, A('Ship2', 81)) && gleich(l.bgs, A('Wave2', 45)) && !schicht(l, 'Wave2'), `BGM ${fmt(l.bgm)}, BGS ${fmt(l.bgs)}, vorher ${vorher.bgm} (${vorher.zone})`);
          const mg = meerGrenze();
          if (ok('T11 Meeresstrecke ueber Teilkartengrenze gefunden', !!mg, mg ? `x=${mg.x0 + 10}, y=${mg.y}` : '')) {
            const p = await J(`WeltNahtlos.chunkPosOf(${mg.x0}, ${mg.y})`);
            await nachKarte(p.mapId, p.x, p.y, 6); await sleep(800);
            await ev('TK.mark(); TK.buf = AudioManager._bgmBuffer; TK.swaps0 = WeltNahtlos.stats.swaps; true');
            await gehe(6, 16, 5); await sleep(300);
            const r = await J('{ swaps: WeltNahtlos.stats.swaps - TK.swaps0, gleich: AudioManager._bgmBuffer === TK.buf, bgm: AudioManager._currentBgm.name, schiff: $gamePlayer.isInShip() }');
            const zw = (await J('TK.protoSeit()')).filter(e => e.art === 'zone' || e.art === 'bgm');
            ok('T11 Fahrt ueber Teilkartengrenze: gleicher Puffer, kein Zonenwechsel', r.swaps === 1 && r.gleich && r.schiff && zw.length === 0, `Swaps +${r.swaps}, gleicher Puffer ${r.gleich}, BGM ${r.bgm}, Protokoll ${zw.length}`);
          }
          // zurueck zum Steg und aussteigen: Ortstitel setzt fort
          const sp2 = await J(`WeltNahtlos.chunkPosOf(${sp.x}, ${sp.y})`);
          const rueck = { 2: 8, 8: 2, 4: 6, 6: 4 }[steg.dir];
          await nachKarte(sp2.mapId, sp2.x, sp2.y, rueck); await sleep(600);
          await ev('TK.mark(); $gamePlayer.setDirection(' + rueck + '); $gamePlayer.getOffVehicle(); true');
          await warte('!$gamePlayer.isInVehicle()', 8000);
          await warte('AudioManager._currentBgm && AudioManager._currentBgm.name !== "Ship2" && AudioManager._bgmBuffer && AudioManager._bgmBuffer.isPlaying()', 8000, 20);
          await sleep(200);
          const land = await J('{ bgm: AudioManager._currentBgm.name, seek: AudioManager._bgmBuffer.seek(), zone: WeltKlang.zustand().zone, bgs: AudioManager._currentBgs }');
          await schritt('T11 am Steg ausgestiegen');
          ok('T11 Aussteigen am Steg: Ortstitel setzt fort', land.bgm === vorher.bgm && land.seek > 0.5 && land.zone === vorher.zone, `${land.bgm} ab ${land.seek.toFixed(1)} s, Zone ${land.zone}, BGS ${fmt(land.bgs)}`);
          // an eine andere Kueste fahren und dort aussteigen
          const kp = D.testpunkte.kueste;
          await nachKarte(steg.map, steg.x, steg.y, steg.dir); await sleep(300);
          await ev('$gamePlayer.setDirection(' + steg.dir + '); $gamePlayer.getOnVehicle(); true');
          await warte('$gamePlayer.isInShip() && !$gamePlayer._vehicleGettingOn', 8000); await sleep(500);
          const kueste = await J(`WeltNahtlos.chunkPosOf(${kp[0]}, ${kp[1]})`);
          await nachKarte(kueste.mapId, kueste.x, kueste.y, 2); await sleep(200);
          const anl = await J(`(function(){ var px = $gamePlayer.x, py = $gamePlayer.y, d = [[0,1,2],[0,-1,8],[1,0,6],[-1,0,4]];
            for (var r = 1; r <= 6; r++) for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) { var x = px + dx, y = py + dy; if (!$gameMap.isShipPassable(x, y)) continue;
              for (var i = 0; i < 4; i++) { var lx = x + d[i][0], ly = y + d[i][1]; if ($gameMap.isPassable(lx, ly, 10 - d[i][2]) && !$gameMap.isShipPassable(lx, ly) && $gameMap.eventsXy(lx, ly).length === 0) return { x: x, y: y, dir: d[i][2], lx: lx, ly: ly }; } }
            return null; })()`);
          if (ok('T11 Anlegestelle an anderer Kueste gefunden', !!anl, JSON.stringify(anl))) {
            await nachKarte(kueste.mapId, anl.x, anl.y, anl.dir); await sleep(400);
            await ev('$gamePlayer.setDirection(' + anl.dir + '); $gamePlayer.getOffVehicle(); true');
            await warte('!$gamePlayer.isInVehicle()', 8000); await sleep(2600);
            l = await schritt('T11 an anderer Kueste ausgestiegen');
            const zn = await ev(`$dataWeltKlang.zonen[WeltKlang.zoneOderNahe($dataWeltKlang, ${l.w.x}, ${l.w.y})].key`);
            ok('T11 Aussteigen an anderer Kueste: Titel der Landezone', l.zone === zn && gleich(l.bgm, GEBIET_SOLL[zn][0]) && gleich(l.bgs, GEBIET_SOLL[zn][1]), `Zone ${l.zone}, BGM ${fmt(l.bgm)}, BGS ${fmt(l.bgs)}`);
          }
        }
      }
    }

    // ---------- T10b alter Spielstand an Bord (bis v0.1 lief an Bord Ship1, das es nicht mehr gibt) ----------
    if (ok('T10b Steg aus T11 vorhanden', !!stegT11)) {
      const steg = stegT11, sp = schiffsplatz;
      await nachWelt(sp.x, sp.y - 3); await sleep(300);
      await ev(`(function(){ var p = WeltNahtlos.chunkPosOf(${sp.x}, ${sp.y}); $gameMap.ship().setLocation(p.mapId, p.x, p.y); return true; })()`);
      await nachKarte(steg.map, steg.x, steg.y, steg.dir); await sleep(300);
      await ev('$gamePlayer.setDirection(' + steg.dir + '); $gamePlayer.getOnVehicle(); true');
      await warte('$gamePlayer.isInShip() && !$gamePlayer._vehicleGettingOn', 8000); await sleep(1800);
      // Spielstand wie aus v0.1: an Bord lief Ship1 (mit Position)
      await ev('$gameSystem.onBeforeSave(); $gameSystem._bgmOnSave = { name: "Ship1", volume: 80, pitch: 100, pan: 0, pos: 12.5 }; DataManager.saveGame(1); true');
      // Ship1 fehlt in den Builds. Die Anfrage bricht ab wie eine fehlende Datei in der Windows-Version (Netzfehler, nicht 404).
      await ev(`TK.ship1 = []; TK.xhrOpen = XMLHttpRequest.prototype.open; XMLHttpRequest.prototype.open = function(m, url) { var a = Array.prototype.slice.call(arguments);
        if (/audio\\/bgm\\/Ship1\\./.test(String(url))) { TK.ship1.push(String(url)); a[1] = 'http://127.0.0.1:1/fehlt'; } return TK.xhrOpen.apply(this, a); }; true`);
      await lade();
      await sleep(6500);   // MV versucht nach 0,5, 1 und 3 s erneut und haelt danach das Spiel an
      const r = await J('{ f: Graphics.frameCount, stop: !!SceneManager._stopped, wdh: ResourceHandler._reloaders.length, text: Graphics._errorPrinter ? Graphics._errorPrinter.innerHTML : "", ship1: TK.ship1.length, alt: TK.protoSeit("altstand").map(function(e){ return e.info; }) }');
      await sleep(400);
      const f2 = await ev('Graphics.frameCount');
      l = await schritt('T10b alter Spielstand an Bord geladen');
      await ev('XMLHttpRequest.prototype.open = TK.xhrOpen; true');
      ok('T10b alter Spielstand an Bord (Ship1 fehlt): Spiel laeuft weiter mit Ship2/81 und Wave2/45',
        !r.stop && f2 > r.f && r.wdh === 0 && !/Failed to load/.test(r.text) && r.ship1 === 0 && gleich(l.bgm, A('Ship2', 81)) && gleich(l.bgs, A('Wave2', 45)) && r.alt.some(i => /Ship1 > Ship2/.test(i)),
        `angehalten ${r.stop}, Bilder laufen ${f2 > r.f}, Wiederholungen ${r.wdh}, Ship1-Anfragen ${r.ship1}, BGM ${fmt(l.bgm)}, BGS ${fmt(l.bgs)}, Protokoll ${r.alt.join('; ') || '-'}`);
      // am Steg aussteigen (die folgenden Tests laufen zu Fuss)
      const sp2 = await J(`WeltNahtlos.chunkPosOf(${sp.x}, ${sp.y})`);
      const rueck = { 2: 8, 8: 2, 4: 6, 6: 4 }[steg.dir];
      await nachKarte(sp2.mapId, sp2.x, sp2.y, rueck); await sleep(600);
      await ev('$gamePlayer.setDirection(' + rueck + '); $gamePlayer.getOffVehicle(); true');
      await warte('!$gamePlayer.isInVehicle()', 8000); await sleep(1500);
    }

    await t10c();

    // ---------- T14 Pause ----------
    {
      const bp = D.testpunkte.brunnen; await nachWelt(bp[0], bp[1] + 1); await blende(); await sleep(500);
      await ev('$gameSwitches.setValue(30, true); TK.mark(); true'); await sleep(2600);
      l = await lage();
      ok('T14 Schalter 30 AN: Schichten ausgeblendet', l.schichten.length === 0 && await ev('WeltKlang.zustand().pausiert'), `Schichten ${l.schichten.length}`);
      await ev('AudioManager.playBgm({ name: "Theme1", volume: 70, pitch: 100, pan: 0 }); true');
      const g = grenzeZonen(false); await zr(10);
      const p = await J(`WeltNahtlos.chunkPosOf(${g.start}, ${g.y})`); await nachKarte(p.mapId, p.x, p.y, 6); await sleep(500);
      await ev('TK.mark(); true'); await gehe(6, 22, 5); await sleep(500);
      l = await schritt('T14 in der Pause ueber eine Gebietsgrenze');
      const zw = (await J('TK.protoSeit()')).filter(e => e.art === 'zone' || e.art === 'bgm');
      ok('T14 in der Pause: kein Zonenwechsel, fremde Musik bleibt', zw.length === 0 && !!(l.bgm && l.bgm.name === 'Theme1'), `BGM ${fmt(l.bgm)}, Protokoll ${zw.length}`);
      await ev('$gameSwitches.setValue(30, false); true'); await sleep(2600);
      l = await lage();
      const zn = zoneKey(l.w.x, l.w.y);
      ok('T14 Schalter AUS: Abgleich zur Zonenmusik', l.zone === zn && gleich(l.bgm, GEBIET_SOLL[zn][0]), `Zone ${l.zone}, BGM ${fmt(l.bgm)}`);
      await ev('$gameMap._interpreter.pluginCommand("WeltKlang", ["aus"]); true'); await sleep(200);
      const aus = await ev('WeltKlang.zustand().pausiert');
      await ev('$gameMap._interpreter.pluginCommand("WeltKlang", ["an"]); true'); await sleep(200);
      const an = await ev('WeltKlang.zustand().pausiert');
      await ev('AudioManager.playBgm({ name: "Theme1", volume: 70, pitch: 100, pan: 0 }); $gameMap._interpreter.pluginCommand("WeltKlang", ["neu"]); true'); await sleep(2500);
      l = await lage();
      ok('T14 Plugin-Befehle aus / an / neu', aus === true && an === false && gleich(l.bgm, GEBIET_SOLL[zn][0]), `aus ${aus}, an ${an}, nach neu ${fmt(l.bgm)}`);
      await ev('window.AK = { inCombat: true }; true'); await sleep(300);
      const ak = await ev('WeltKlang.zustand().pausiert');
      await ev('delete window.AK; true'); await sleep(300);
      ok('T14 Action-Kampfsystem (AK.inCombat) pausiert', ak === true && !(await ev('WeltKlang.zustand().pausiert')));
      await zr(1);
    }

    // ---------- T18 Optionen ----------
    {
      const huhn = D.quellen.find(q => q[0] === 'huhn' && ortVon(q[1], q[2]) === 'Lindenfeld');
      const bp = D.testpunkte.brunnen; await nachWelt(bp[0], bp[1] + 1); await blende(); await sleep(800);
      const bgmVor = (await lage()).bgm;
      await ev('ConfigManager.bgsVolume = 0; true'); await sleep(2800);
      l = await lage();
      ok('T18 BGS-Regler 0: keine Schichten, Musik unveraendert', l.schichten.length === 0 && gleich(l.bgm, bgmVor), `Schichten ${l.schichten.length}, BGM ${fmt(l.bgm)}`);
      await ev('ConfigManager.bgsVolume = 100; true');
      await nachWelt(huhn[1] - 2, huhn[2] + 1); await sleep(300);
      await ev('ConfigManager.seVolume = 0; WeltKlang.zeitraffer = 10; TK.mark(); true'); await sleep(6000);
      const laute = await J('TK.protoSeit("laut")');
      ok('T18 SE-Regler 0: keine Einzellaute', laute.length === 0, `${laute.length}`);
      await ev('ConfigManager.seVolume = 100; WeltKlang.zeitraffer = 1; true');
    }

    // ---------- T17 Handy-Pfad ----------
    await t17();

    const maxAktiv = await ev('TK.maxAktiv');
    ok('T12 hoechstens 3 aktive Schichten (ganzer Lauf)', maxAktiv <= 3, `hoechstens ${maxAktiv}`);

    // ---------- T15 Stumm und Leistung ----------
    await t15(false);

    // ---------- Fehler bis hier ----------
    const seitenFehler = (await J('window.__fehler')).filter(e => !/WeltKlang abgeschaltet/.test(e));
    ok('Keine Seitenfehler und Ausnahmen (vor T16)', errors.length === 0 && seitenFehler.length === 0, [...errors, ...seitenFehler].slice(0, 5).join(' | '));

    // ---------- T16 Fehlerfall (zuletzt: WeltKlang bleibt danach aus) ----------
    {
      const wp = D.testpunkte.wiese; await nachWelt(wp[0], wp[1]); await blende(); await sleep(500);
      await ev('TK.mark(); WeltKlang._testFehler = true; true'); await sleep(800);
      const r = await J('{ kaputt: WeltKlang.zustand().kaputt, bgm: AudioManager._currentBgm && AudioManager._currentBgm.name, not: TK.protoSeit("notbetrieb").length, f: Graphics.frameCount }');
      await sleep(500);
      const f2 = await ev('Graphics.frameCount');
      const st = (await J('window.__fehler')).filter(e => /WeltKlang abgeschaltet/.test(e)).length;
      ok('T16 Fehlerfall: Notbetrieb mit Field1, Spiel laeuft weiter', r.kaputt && r.bgm === 'Field1' && r.not === 1 && f2 > r.f && st === 1, `kaputt ${r.kaputt}, BGM ${r.bgm}, Protokoll notbetrieb ${r.not}, Bilder laufen ${f2 > r.f}, Meldungen ${st}`);
      const wk = D.testpunkte.wald; await nachWelt(wk[0], wk[1]); await sleep(800);
      l = await schritt('T16 Notbetrieb nach Transfer');
      ok('T16 Notbetrieb auch nach Transfer: Field1', !!(l.bgm && l.bgm.name === 'Field1'), fmt(l.bgm));
      // T16b/c (Nachbesserung 1): Szenen im Notbetrieb. Szenenschalter 30 an mit eigener Musik, danach aus (wie szeneStart/szeneEnde,
      // samt Rueckfall-Skript, das nur ohne WeltKlang wirkt): danach muss wieder Field1 laufen (vorher lief die Szenenmusik weiter).
      // Kampf mitten in der Szene (wie im Ueberfall): nach dem Kampf darf kein Field1 einsetzen und der Szenenklang (BGS) bleibt.
      const SZ = { an: { code: 121, indent: 0, parameters: [30, 30, 0] }, aus: { code: 121, indent: 0, parameters: [30, 30, 1] }, ende: { code: 0, indent: 0, parameters: [] },
        rueck: { code: 355, indent: 0, parameters: ['if (!window.WeltKlang) { if ($dataMap.autoplayBgm || $dataMap.autoplayBgs) $gameMap.autoplay(); if (!$dataMap.autoplayBgm) AudioManager.fadeOutBgm(2); }'] } };
      const lauf = async liste => { await ev(`(function(l){ $gameMap._interpreter.setup(l, 0); return true; })(${JSON.stringify(liste)})`); };
      const klang = () => J('({ bgm: AudioManager._currentBgm && AudioManager._currentBgm.name || "", bgs: AudioManager._currentBgs && AudioManager._currentBgs.name || "", sw: $gameSwitches.value(30) })');
      await lauf([SZ.an, { code: 241, indent: 0, parameters: [{ name: 'Theme2', volume: 80, pitch: 100, pan: 0 }] }, { code: 230, indent: 0, parameters: [60] }, SZ.aus, SZ.rueck, SZ.ende]);
      await sleep(500); const s1 = await klang();
      await warte('!$gameMap.isEventRunning()', 15000); await sleep(2500); const s2 = await klang();
      ok('T16b Notbetrieb: nach einer Szene mit eigener Musik wieder Field1', s1.bgm === 'Theme2' && s1.sw && !s2.sw && s2.bgm === 'Field1', `waehrend ${JSON.stringify(s1)}, danach ${JSON.stringify(s2)}`);
      await ev('$gameSystem.disableEncounter(); $gameMap.events().forEach(function(e){ if (e.event().name === "Gegner") e.erase(); }); true');
      await lauf([SZ.an, { code: 242, indent: 0, parameters: [1] }, { code: 245, indent: 0, parameters: [{ name: 'Darkness', volume: 60, pitch: 100, pan: 0 }] },
        { code: 301, indent: 0, parameters: [0, 68, false, true] }, { code: 230, indent: 0, parameters: [150] }, { code: 246, indent: 0, parameters: [2] }, SZ.aus, SZ.rueck, SZ.ende]);
      const kampf = await warte('SceneManager._scene && SceneManager._scene.constructor === Scene_Battle && SceneManager._sceneStarted', 20000);
      await sleep(600);
      await ev('(function(){ $gameTroop._interpreter.clear(); $gameMessage.clear(); BattleManager.processAbort(); return true; })()');
      const zurueck = await warte('SceneManager._scene.constructor === Scene_Map && SceneManager._scene.isActive()', 20000);
      await sleep(1200); const k1 = await klang();
      await warte('!$gameMap.isEventRunning()', 15000); await sleep(2500); const k2 = await klang();
      ok('T16c Notbetrieb: Kampf mitten in der Szene, danach kein Field1 und der Szenenklang bleibt; nach der Szene Field1',
        kampf && zurueck && k1.sw && k1.bgm !== 'Field1' && k1.bgs === 'Darkness' && !k2.sw && k2.bgm === 'Field1', `Kampf ${kampf}, zurueck ${zurueck}, nach dem Kampf ${JSON.stringify(k1)}, nach der Szene ${JSON.stringify(k2)}`);
    }
    ok('Keine Ausnahmen im Spiel (ganzer Lauf)', errors.length === 0, errors.slice(0, 3).join(' | '));
  } catch (e) {
    ok('Testablauf', false, String(e && e.stack || e).slice(0, 800));
  } finally {
    try {
      fs.writeFileSync(path.join(OUT, 'klang_spion.json'), await ev('JSON.stringify(window.TK ? TK.spy : [])'));
      fs.writeFileSync(path.join(OUT, 'klang_protokoll.json'), await ev('JSON.stringify(window.TK ? TK.proto : WeltKlang.protokoll)'));
    } catch (e) { /* Seite weg */ }
    fs.writeFileSync(path.join(OUT, 'klang_ergebnis.json'), JSON.stringify(ergebnisse, null, 1));
    B.close();
    const bad = ergebnisse.filter(e => !e.ok);
    console.log(`\n${ergebnisse.length - bad.length}/${ergebnisse.length} Pruefungen bestanden in ${((Date.now() - t0) / 1000).toFixed(0)} s. Protokolle: ${OUT}`);
    process.exit(bad.length ? 1 : 0);
  }
})();
