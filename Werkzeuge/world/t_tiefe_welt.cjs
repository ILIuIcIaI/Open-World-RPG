// Spieltest "Tiefe" (Update v0.2 Punkt 3: Oberwelt und Plugin WeltTiefe), stumm im Headless-Chrome (--mute-audio, Lautstaerke 0).
// Prueft im echten Spiel:
//   T1  Start stumm, Plugin und Daten geladen
//   T2  Kanten sperren (Stichproben aus tiefe_welt_pruefung.mjs --liste: isMapPassable und echter Schritt)
//   T3  Treppen hinab und hinauf (echtes Gehen), T4 Bruecken hin und zurueck, T5 Wasserfaelle und Bewuchs gesperrt
//   T6  Ebenen je Gebiet (Wolken, Waldlicht, Nebel, Schleier, Dunst) mit Deckkraft aus data/WeltTiefe.json, Bilder geladen
//   T7  Gebietswechsel: neue Zone erst nach halteBilder, Einblenden gleichmaessig ueber blendeSek, Ausblenden beim Rueckweg
//   T7b Wechsel Schattenland <-> Taiga (vier Welt-Ebenen) und schnelle Folge ueber drei Gebiete: keine Ebene verschwindet sichtbar
//   T8  Wolken nahtlos ueber eine Teilkartengrenze (Wechsel ohne Ladezone, kein Sprung)
//   T9  Option "Tiefeneffekte" (Menue, aus/an, Speichern in der Konfiguration)
//   T10 Lichtbahnen in den Gasthaeusern (Lage am Fenster; Kapellen gibt es nicht), T11 Rand und Nebel in Dungeons
//   T12 Feldrettung: alter Spielstand auf jetzt gesperrtem Feld und in einem jetzt geschlossenen Gebiet; Gegenproben
//   T13 Rechenzeit je Bild, T14 keine Fehler, T15 ohne data/WeltTiefe.json startet das Spiel ohne Ebenen
// Aufruf: node t_tiefe_welt.cjs <stichproben.json> [ausgabeordner] [bildordner]   (Port 8512, CDP 9412; TT_PORT, TT_CDP)
// Die Stichproben schreibt: node tiefe_welt_pruefung.mjs --liste <stichproben.json> --basis <Projekt-Ordner des alten Stands>
// Spielstaende landen nur im Temp-Browserprofil.
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { start } = require('../karte/renderer.cjs');

const PROJ = path.resolve(__dirname, '../../Projekt');
const LISTE = process.argv[2];
if (!LISTE || !fs.existsSync(LISTE)) { console.error('Aufruf: node t_tiefe_welt.cjs <stichproben.json> [ausgabeordner] [bildordner]'); process.exit(2); }
const OUT = process.argv[3] || path.join(os.tmpdir(), 'owrpg-tiefetest');
const BILDER = process.argv[4] || OUT;
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(BILDER, { recursive: true });
const S = JSON.parse(fs.readFileSync(LISTE, 'utf8'));
const rd = f => JSON.parse(fs.readFileSync(path.join(PROJ, 'data', f), 'utf8'));
const WT = rd('WeltTiefe.json'), WK = rd('WeltKlang.json');
const K = 200, R = 12, WW = 1000;
const NUR = process.env.TT_NUR || '';
const soll = t => !NUR || NUR.split(',').includes(t);

// erreichbare Felder des jetzigen Stands (Bitfeld aus den Stichproben)
const erreichbarBits = Buffer.from(S.erreichbar || '', 'base64');
const erreichbar = (x, y) => x >= 0 && y >= 0 && x < WW && y < WW && !!(erreichbarBits[(y * WW + x) >> 3] & (1 << ((y * WW + x) & 7)));

// Weltkarten und Kachel an einem Weltfeld
const welt = {};
for (let id = 1; id <= 25; id++) welt[id] = rd(`Map${String(id).padStart(3, '0')}.json`);
const kachel = (wx, wy, z) => { const cx = Math.floor(wx / K), cy = Math.floor(wy / K), m = welt[1 + cy * 5 + cx], S2 = m.width; return m.data[(z * S2 + wy - cy * K + R) * S2 + wx - cx * K + R]; };
const BRUECKE = new Set([2, 3, 4, 5, 6, 7, 10, 11, 12, 13, 14, 15]);
const istBr = (wx, wy) => { for (let z = 0; z < 4; z++) { const t = kachel(wx, wy, z); if (t >= 1536 && t < 1664 && BRUECKE.has(t - 1536)) return true; } return false; };
// Tueren der Welt (erste Uebertragung im Kern je Zielkarte)
const tueren = {};
for (let id = 1; id <= 25; id++) {
  const m = welt[id];
  for (const e of m.events) if (e && e.x >= R && e.y >= R && e.x < R + K && e.y < R + K) for (const pg of e.pages) for (const c of pg.list)
    if (c.code === 201 && c.parameters[0] === 0 && c.parameters[1] >= 31 && !tueren[c.parameters[1]]) tueren[c.parameters[1]] = { x: c.parameters[2], y: c.parameters[3] };
}

const ergebnisse = [];
function ok(name, bed, detail = '') {
  ergebnisse.push({ name, ok: !!bed, detail });
  console.log((bed ? 'OK      ' : 'FEHLER  ') + name + (detail ? '  ' + detail : ''));
  return !!bed;
}
// erwartete Welt-Ebenen einer Zone aus den Daten (nicht aus dem Plugin)
function weltSoll(zone) {
  const out = {};
  for (const e of WT.welt.immer || []) out[e.name] = { bild: e.bild, o: (WT.welt.wolkenJeZone || {})[zone] ?? e.deckkraft };
  for (const e of (WT.welt.zonen || {})[zone] || []) out[e.name] = { bild: e.bild, o: e.deckkraft };
  return out;
}

(async () => {
  const B = await start({ port: +(process.env.TT_PORT || 8512), cdp: +(process.env.TT_CDP || 9412) });
  const { ev, send, sleep, errors } = B;
  const J = async expr => JSON.parse(await ev(`JSON.stringify(${expr})`));
  const warte = async (expr, ms = 20000, takt = 50) => {
    const t = Date.now();
    while (Date.now() - t < ms) { try { if (await ev(expr)) return true; } catch (e) { /* Seite laedt */ } await sleep(takt); }
    throw new Error('Zeitueberschreitung: ' + expr.slice(0, 120));
  };
  const bild = async name => {
    const r = await send('Page.captureScreenshot', { format: 'png' });
    if (r.result && r.result.data) fs.writeFileSync(path.join(BILDER, `spiel_${name}.png`), Buffer.from(r.result.data, 'base64'));
  };
  const t0 = Date.now();
  try {
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `
      window.__fehler = [];
      (function(){ var ce = console.error; console.error = function() { try { window.__fehler.push(Array.prototype.map.call(arguments, function(a){ return a && a.stack ? a.stack : String(a); }).join(' ')); } catch (e) {} return ce.apply(console, arguments); }; })();
      window.addEventListener('error', function(e) { window.__fehler.push('error: ' + e.message); });
      (function stumm() { if (window.AudioManager && window.WebAudio && window.Graphics) { AudioManager.masterVolume = 0; } if (!window.__stummFertig) setTimeout(stumm, 5); })();` });
    errors.length = 0;
    await send('Emulation.setDeviceMetricsOverride', { width: 816, height: 624, deviceScaleFactor: 1, mobile: false });
    await send('Page.navigate', { url: `http://127.0.0.1:${B.port}/index.html` });
    await warte('!!(window.SceneManager && SceneManager._scene && SceneManager._scene.constructor === Scene_Title && SceneManager._sceneStarted)', 60000, 100);
    await ev('AudioManager.masterVolume = 0; window.__stummFertig = true; true');

    // ---------- T1 Start ----------
    ok('T1 Master-Lautstaerke 0 (stumm)', await ev('AudioManager.masterVolume === 0'));
    ok('T1 Plugin WeltTiefe geladen, Daten gueltig', await ev('!!(window.WeltTiefe && WeltTiefe.zustand && WeltTiefe.zustand().daten && $dataWeltTiefe.version === 1)'));

    // ---------- Hilfen im Spiel ----------
    await ev(`(function(){
      var T = window.TT = {};
      T.welt = function(wx, wy, d) { var p = WeltNahtlos.chunkPosOf(wx, wy); $gamePlayer.reserveTransfer(p.mapId, p.x, p.y, d || 2, 2); return p; };
      T.karte = function(id, x, y, d) { $gamePlayer.reserveTransfer(id, x, y, d || 2, 2); return true; };
      T.bereit = function(mapId, x, y) { var s = SceneManager._scene; return !!(s && s.constructor === Scene_Map && SceneManager._sceneStarted && s.isActive() && !SceneManager.isSceneChanging() &&
        !$gamePlayer.isTransferring() && (!mapId || $gameMap.mapId() === mapId) && (x === undefined || ($gamePlayer.x === x && $gamePlayer.y === y))); };
      // Ruhe: keine Zufallskaempfe, Gegner-Ereignisse weg (Kampf wuerde den Test unterbrechen)
      T.ruhe = function() { $gameSystem.disableEncounter(); $gameMap.events().forEach(function(e) { var n = e.event() && e.event().name; if (n === 'Gegner') e.erase(); }); return true; };
      T.wp = function() { return WeltNahtlos.isWorldMap($gameMap.mapId()) ? WeltNahtlos.worldPos() : null; };
      T.lokal = function(wx, wy) { return WeltNahtlos.chunkPosOf(wx, wy); };
      // echtes Gehen ohne Durchlaufen: n Schritte in Richtung d, Rueckgabe Anzahl gelungener Schritte
      T.gehe = function(d, n, speed, durch) { return new Promise(function(res) { var i = 0, gut = 0, p = $gamePlayer; p.setMoveSpeed(speed || 5); if (durch) p.setThrough(true);
        var t = setInterval(function() { var s = SceneManager._scene; if (!(s && s.constructor === Scene_Map && s.isActive())) return; if (p.isMoving()) return;
          if (i >= n) { clearInterval(t); p.setMoveSpeed(4); if (durch) p.setThrough(false); res(gut); return; } p.moveStraight(d); if (p.isMovementSucceeded()) gut++; i++; }, 4); }); };
      T.ausg = function(x, y) { var n = 0, m = $gameMap, p = $gamePlayer; for (var d = 2; d <= 8; d += 2) { var x2 = m.roundXWithDirection(x, d), y2 = m.roundYWithDirection(y, d); if (m.isValid(x2, y2) && p.isMapPassable(x, y, d)) n++; } return n; };
      T.raum = function(x0, y0, grenze) { var m = $gameMap, p = $gamePlayer, g = {}, l = [[x0, y0]], n = 0; g[x0 + ',' + y0] = 1;
        while (l.length && n < grenze) { var f = l.shift(); n++; for (var d = 2; d <= 8; d += 2) { var x2 = m.roundXWithDirection(f[0], d), y2 = m.roundYWithDirection(f[1], d), k = x2 + ',' + y2;
          if (g[k] || !m.isValid(x2, y2) || !p.isMapPassable(f[0], f[1], d)) continue; g[k] = 1; l.push([x2, y2]); } } return n; };
      // Aufzeichnung je Bild (fuer Einblenden und nahtlose Wolken)
      T.rec = null;
      var _u = Scene_Map.prototype.update;
      Scene_Map.prototype.update = function() { _u.call(this); if (T.rec) { try { var z = WeltTiefe.zustand(), w = T.wp(); T.rec.push({ f: Graphics.frameCount, zone: z.zone, w: w, map: $gameMap.mapId(), sw: WeltNahtlos.stats.swaps,
        e: z.ebenen.map(function(e) { return { n: e.name, o: e.deckkraft, z: e.ziel, ox: e.ox, oy: e.oy }; }) }); } catch (e) { T.rec.push({ fehler: String(e) }); } } };
      return true; })()`);
    // Ziele koennen gesperrt sein (Wasserfall, Wasser, Kante): waehrend des Wechsels durchlaessig, sonst setzt die Feldrettung der
    // Orte und Dungeons (Tiefe B1/B3, paralleles Ereignis beim Kartenstart) die Figur sofort auf ein freies Feld; gewartet wird,
    // bis sich die Feldrettung nach ihrem ersten Lauf geloescht hat
    const nachWelt = async (wx, wy, d = 2) => {
      await ev('$gamePlayer.setThrough(true)');
      const p = await J(`TT.welt(${wx}, ${wy}, ${d})`);
      await warte(`TT.bereit(${p.mapId}, ${p.x}, ${p.y}) && !$gameMap.events().some(function(e) { return !e._erased && e.event() && e.event().name === 'Feldrettung'; })`); await ev('TT.ruhe()'); await ev('$gamePlayer.setThrough(false)'); await sleep(80);
      return p;
    };
    const nachKarte = async (id, x, y, d = 2) => { await ev('$gamePlayer.setThrough(true)'); await ev(`TT.karte(${id}, ${x}, ${y}, ${d})`); await warte(`TT.bereit(${id}, ${x}, ${y}) && !$gameMap.events().some(function(e) { return !e._erased && e.event() && e.event().name === 'Feldrettung'; })`); await ev('TT.ruhe()'); await ev('$gamePlayer.setThrough(false)'); await sleep(80); };
    const bilderGeladen = async (ms = 8000) => { try { await warte('WeltTiefe.zustand().ebenen.every(function(e) { return e.geladen; })', ms, 50); return true; } catch (e) { return false; } };
    const lade = async () => {
      await ev('SceneManager.push(Scene_Load); true');
      await warte('SceneManager._scene.constructor === Scene_Load && SceneManager._sceneStarted', 10000); await sleep(200);
      await ev('var s = SceneManager._scene; s._listWindow.select(0); s.onSavefileOk(); true');
      await warte('TT.bereit()', 15000); await sleep(300);
      await ev('AudioManager.masterVolume = 0; TT.ruhe(); true');
    };

    // ---------- Neues Spiel ----------
    await ev('(function(){ var s = SceneManager._scene; DataManager.setupNewGame(); $gameSwitches.setValue(16, true); s._commandWindow.close(); s.fadeOutAll(); SceneManager.goto(Scene_Map); return true; })()');
    await warte('TT.bereit()', 30000); await ev('TT.ruhe()'); await sleep(500);
    ok('T1 Neues Spiel auf der Weltkarte, Ebenen aktiv', await ev('WeltNahtlos.isWorldMap($gameMap.mapId()) && WeltTiefe.zustand().aktiv'));

    // ---------- T2 Kanten ----------
    if (soll('T2')) {
      const jeKarte = {};
      for (const k of S.kanten) { const cx = Math.floor(k.x / K), cy = Math.floor(k.y / K), id = 1 + cy * 5 + cx; (jeKarte[id] ||= []).push({ ...k, lx: k.x - cx * K + R, ly: k.y - cy * K + R }); }
      const falsch = []; let n = 0;
      for (const [id, liste] of Object.entries(jeKarte)) {
        await nachWelt(liste[0].x, liste[0].y);
        const r = await J(`(function(){ var p = $gamePlayer, out = []; ${JSON.stringify(liste)}.forEach(function(k) {
          p.locate(k.lx, k.ly); var pass = p.isMapPassable(k.lx, k.ly, k.d); p.moveStraight(k.d); var ging = p.isMovementSucceeded(); p.locate(k.lx, k.ly);
          out.push({ x: k.x, y: k.y, d: k.d, pass: pass, ging: ging }); }); return out; })()`);
        for (const k of r) { n++; if (k.pass || k.ging) falsch.push(`${k.x},${k.y} Richtung ${k.d}${k.pass ? ' passierbar' : ''}${k.ging ? ' Schritt gelang' : ''}`); }
      }
      ok('T2 Klippenkanten sperren im Spiel (isMapPassable und echter Schritt)', falsch.length === 0 && n === S.kanten.length, `${n} Kanten auf ${Object.keys(jeKarte).length} Teilkarten` + (falsch.length ? '; offen: ' + falsch.join('; ') : ''));
    }

    // ---------- T3 Treppen, T4 Bruecken, T5 Wasserfaelle und Bewuchs ----------
    if (soll('T3')) {
      const falsch = []; let n = 0;
      for (const t of S.treppen) {
        await nachWelt(t.x, t.y - 1, 2);
        const runter = await ev(`TT.gehe(2, ${t.h + 1}, 5)`); const w1 = await J('TT.wp()');
        const rauf = await ev(`TT.gehe(8, ${t.h + 1}, 5)`); const w2 = await J('TT.wp()');
        n++;
        if (!(runter === t.h + 1 && w1.x === t.x && w1.y === t.y + t.h && rauf === t.h + 1 && w2.x === t.x && w2.y === t.y - 1))
          falsch.push(`${t.x},${t.y} (${t.h} Stufen): hinab ${runter} -> ${w1.x},${w1.y}, hinauf ${rauf} -> ${w2.x},${w2.y}`);
      }
      ok('T3 Treppen hinab und hinauf begehbar (echtes Gehen)', falsch.length === 0 && n > 0, `${n} Treppen` + (falsch.length ? '; ' + falsch.join('; ') : ''));
    }
    if (soll('T4')) {
      const falsch = []; let n = 0;
      for (const b of S.bruecken) {
        // Gehlinie: eine Spur des Decks, die vor und hinter der Bruecke begehbar ist (eine Randspur kann an Wasser grenzen, wo ein
        // Bach die Strasse schraeg kreuzt); im Spiel per isMapPassable gewaehlt, dann echt gegangen
        const senk = b.art === 'senkrecht', d = senk ? 2 : 6, rd2 = senk ? 8 : 4;
        let breite = 0; while (breite < 20 && istBr(b.x + (senk ? breite : 0), b.y + (senk ? 0 : breite))) breite++;
        const spuren = [];
        for (let k = 0; k < breite; k++) {
          const lx = senk ? b.x + k : b.x, ly = senk ? b.y : b.y + k;
          let len = 0; while (len < 60 && istBr(lx + (senk ? 0 : len), ly + (senk ? len : 0))) len++;
          spuren.push({ sx: senk ? lx : lx - 1, sy: senk ? ly - 1 : ly, len });
        }
        await nachWelt(spuren[0].sx, spuren[0].sy, d);   // Anlauf kann Wasser sein, die Spur wird danach aus den Kartendaten gewaehlt
        const wahl = await J(`(function(){ var sp = ${JSON.stringify(spuren)}, p = $gamePlayer;
          for (var k = 0; k < sp.length; k++) { var c = WeltNahtlos.chunkPosOf(sp[k].sx, sp[k].sy), gut = true;
            for (var n = 0; n <= sp[k].len && gut; n++) { var x = c.x + ${senk ? 0 : 1} * n, y = c.y + ${senk ? 1 : 0} * n; if (!p.isMapPassable(x, y, ${d})) gut = false; }
            if (gut) return k; } return -1; })()`);
        n++;
        if (wahl < 0) { falsch.push(`${b.art} ${b.x},${b.y}: keine Spur des Decks (${breite} breit) durchgehend begehbar`); continue; }
        const { sx, sy, len } = spuren[wahl];
        if (wahl > 0) await nachWelt(sx, sy, d);
        const hin = await ev(`TT.gehe(${d}, ${len + 1}, 5)`); const w1 = await J('TT.wp()');
        const zur = await ev(`TT.gehe(${rd2}, ${len + 1}, 5)`); const w2 = await J('TT.wp()');
        const ex = senk ? sx : sx + len + 1, ey = senk ? sy + len + 1 : sy;
        if (!(len > 0 && hin === len + 1 && w1.x === ex && w1.y === ey && zur === len + 1 && w2.x === sx && w2.y === sy))
          falsch.push(`${b.art} ${b.x},${b.y} (Spur ${wahl + 1} von ${breite}, Deck ${len}): hin ${hin} -> ${w1.x},${w1.y}, zurueck ${zur} -> ${w2.x},${w2.y}`);
      }
      ok('T4 Bruecken (auch Klamm- und Schneebruecken) hin und zurueck begehbar', falsch.length === 0 && n > 0, `${n} Bruecken` + (falsch.length ? '; ' + falsch.join('; ') : ''));
    }
    if (soll('T5')) {
      const falsch = []; let n = 0, bew = 0;
      for (const w of S.wasserfaelle) {
        await nachWelt(w.x, w.y - 1 >= 0 ? w.y : w.y);
        const r = await J(`(function(){ var c = WeltNahtlos.chunkPosOf(${w.x}, ${w.y}), out = [];
          for (var k = 0; k < ${w.b}; k++) { var x = c.x + k, y = c.y, t0 = $gameMap.tileId(x, y, 0), art = t0 >= 2048 ? Math.floor((t0 - 2048) / 48) : -1, offen = [];
            for (var d = 2; d <= 8; d += 2) if ($gameMap.isPassable(x, y, d)) offen.push(d);
            out.push({ x: ${w.x} + k, y: ${w.y}, fall: [5, 7, 9, 11, 13].indexOf(art) >= 0, offen: offen }); }
          // Bewuchs und Risse (B 192-207) auf dieser Teilkarte: alle 4 Richtungen gesperrt
          var bw = [], W = $dataMap.width, H = $dataMap.height;
          for (var y = 0; y < H && bw.length < 20; y++) for (var x = 0; x < W && bw.length < 20; x++) { var t2 = $gameMap.tileId(x, y, 2); if (t2 >= 192 && t2 <= 207) {
            var of = []; for (var d2 = 2; d2 <= 8; d2 += 2) if ($gameMap.isPassable(x, y, d2)) of.push(d2); bw.push({ x: x, y: y, offen: of }); } }
          return { fall: out, bewuchs: bw }; })()`);
        for (const c of r.fall) { n++; if (!c.fall || c.offen.length) falsch.push(`${c.x},${c.y}${c.fall ? '' : ' kein Wasserfall'}${c.offen.length ? ' offen ' + c.offen.join('/') : ''}`); }
        for (const c of r.bewuchs) { bew++; if (c.offen.length) falsch.push(`Bewuchs Karte ${await ev('$gameMap.mapId()')} ${c.x},${c.y} offen ${c.offen.join('/')}`); }
      }
      ok('T5 Wasserfaelle und Klippenbewuchs gesperrt', falsch.length === 0 && n > 0, `${n} Fallfelder, ${bew} Bewuchsfelder` + (falsch.length ? '; ' + falsch.slice(0, 10).join('; ') : ''));
    }

    // ---------- T6 Ebenen je Gebiet ----------
    if (soll('T6')) {
      const punkte = [['wiese', WK.testpunkte.wiese], ['wald', WK.testpunkte.wald], ['steppe', WK.testpunkte.steppe], ['wueste', WK.testpunkte.wueste],
        ['schnee', WK.testpunkte.schnee], ['taiga', WK.testpunkte.taiga], ['sumpf', WK.testpunkte.sumpf], ['berg', WK.testpunkte.berg],
        ['schatten', WK.testpunkte.schatten], ['ort', WK.testpunkte['ort:Lindenfeld']], ['kueste', WK.testpunkte.kueste]];
      for (const [name, p] of punkte) {
        if (!p) { ok(`T6 ${name}: Testpunkt vorhanden`, false); continue; }
        await nachWelt(p[0], p[1]);
        const geladen = await bilderGeladen();
        await sleep(300);
        const z = await J('WeltTiefe.zustand()');
        const zk = await ev(`WeltKlang.zoneBei(${p[0]}, ${p[1]})`), zone = /^ort:/.test(zk) ? 'ort' : zk;
        const s = weltSoll(zone), ist = {};
        for (const e of z.ebenen) ist[e.name] = e;
        const abw = [];
        for (const [n, e] of Object.entries(s)) { const i = ist[n]; if (!i) abw.push(`${n} fehlt`); else if (i.bild !== e.bild || Math.abs(i.deckkraft - e.o) > 1) abw.push(`${n} ${i.bild}/${i.deckkraft} statt ${e.bild}/${e.o}`); }
        for (const n of Object.keys(ist)) if (!s[n]) abw.push(`${n} zu viel`);
        ok(`T6 ${name} (${p[0]},${p[1]}, Zone ${zone}): Ebenen wie data/WeltTiefe.json, Bilder geladen`, z.aktiv && z.zone === zone && geladen && abw.length === 0,
          z.ebenen.map(e => `${e.name}=${e.bild}/${e.deckkraft}`).join(', ') + (abw.length ? '; Abweichung: ' + abw.join(', ') : '') + (geladen ? '' : '; Bilder nicht geladen'));
        if (['wald', 'sumpf', 'berg', 'schatten', 'schnee', 'taiga', 'ort', 'wueste'].includes(name)) await bild('zone_' + name);
      }
    }

    // ---------- T7 Gebietswechsel mit Einblenden ----------
    if (soll('T7')) {
      // Rand des Sumpfs suchen: vom Sumpf-Testpunkt nach Osten, bis die Zone wechselt (Land, nicht Ort)
      const sp = WK.testpunkte.sumpf;
      const rand = await J(`(function(){ for (var dx = 1; dx < 200; dx++) { var z = WeltKlang.zoneBei(${sp[0]} + dx, ${sp[1]}); if (z !== 'sumpf') return { x: ${sp[0]} + dx, zone: z }; } return null; })()`);
      if (ok('T7 Sumpfrand gefunden', !!rand, rand ? `${rand.x},${sp[1]} (${rand.zone})` : '')) {
        const schritte = 12 + Math.min(12, rand.x - sp[0]), draussen = rand.x + 12;
        await nachWelt(draussen, sp[1], 4);
        await sleep(300);
        const r = (await J('WeltTiefe.zustand()'));
        const nebelVorher = r.ebenen.find(e => e.name === 'nebel');
        await ev('TT.rec = []; true');
        await ev(`TT.gehe(4, ${schritte}, 5, true)`);   // nach Westen in den Sumpf (durchlaufend, nur der Weg zaehlt)
        await sleep(4500);
        const rec = await J('TT.rec'); await ev('TT.rec = null; true');
        const eintritt = rec.findIndex(x => x.w && WKzone(x.w.x, x.w.y) === 'sumpf');
        const zoneAb = rec.findIndex(x => x.zone === 'sumpf');
        const nebel = rec.map(x => { const e = (x.e || []).find(y => y.n === 'nebel'); return e ? e.o : 0; });
        let sprung = 0; for (let i = 1; i < nebel.length; i++) sprung = Math.max(sprung, Math.abs(nebel[i] - nebel[i - 1]));
        const ersteVoll = nebel.findIndex(o => o >= 80);
        const ersteSicht = nebel.findIndex(o => o > 0);
        const dauer = ersteVoll - ersteSicht;
        const halte = zoneAb - eintritt;
        ok('T7 Zone gilt erst nach halteBilder (60) Bildern im neuen Gebiet, Nebel vorher aus',
          !nebelVorher && eintritt >= 0 && zoneAb > eintritt && halte >= WT.regeln.halteBilder && halte <= WT.regeln.halteBilder + WT.regeln.pruefBilder * 2 + 2,
          `Gebietsgrenze bei Bild ${eintritt}, Zone sumpf ab Bild ${zoneAb} (${halte} Bilder)`);
        ok('T7 Nebel blendet gleichmaessig ueber blendeSek ein (kein Sprung)', ersteVoll > 0 && Math.abs(dauer - WT.regeln.blendeSek * 60) <= 3 && sprung <= 2,
          `sichtbar ab Bild ${ersteSicht}, volle Deckkraft 80 ab Bild ${ersteVoll} (${dauer} Bilder, Soll ${WT.regeln.blendeSek * 60}), groesster Schritt ${sprung}`);
        // Rueckweg: Nebel blendet aus und die Ebene verschwindet
        await ev('TT.rec = []; true');
        await ev(`TT.gehe(6, ${schritte}, 5, true)`);
        await sleep(4500);
        const rec2 = await J('TT.rec'); await ev('TT.rec = null; true');
        const nebel2 = rec2.map(x => { const e = (x.e || []).find(y => y.n === 'nebel'); return e ? e.o : -1; });
        let sprung2 = 0; for (let i = 1; i < nebel2.length; i++) if (nebel2[i] >= 0 && nebel2[i - 1] >= 0) sprung2 = Math.max(sprung2, Math.abs(nebel2[i] - nebel2[i - 1]));
        ok('T7 Rueckweg: Nebel blendet gleichmaessig aus, Ebene danach entfernt', nebel2[nebel2.length - 1] === -1 && sprung2 <= 2 && rec2[rec2.length - 1].zone !== 'sumpf',
          `letzte Zone ${rec2[rec2.length - 1].zone}, groesster Schritt ${sprung2}, Ebenen am Ende ${rec2[rec2.length - 1].e.map(e => e.n).join(', ')}`);
      }
    }
    function WKzone(x, y) { const n = WK.raster.daten.charCodeAt(Math.floor(y / 8) * 125 + Math.floor(x / 8)) - 48; return WK.zonen[n].key; }

    // ---------- T7b Wechsel mit vier Welt-Ebenen (Nachbesserung 1, 23.12.2026) ----------
    // Schattenland (Wolken + Dunst) <-> Taiga (Wolken + Waldlicht + Schleier): beim Wechsel sind kurz vier Welt-Ebenen da.
    // Bis zur Nachbesserung durften es nur drei sein, und eine Ebene verschwand sofort bei voller Deckkraft (Dunst 100, Schleier 35).
    // Dazu eine schnelle Folge Taiga -> Schattenland -> Sumpf (Zone ueber WeltKlang.zoneBei vorgegeben, je etwa 80 Bilder):
    // dann waeren fuenf Ebenen noetig, die schwaechste ausblendende muss weich in etwa 15 Bildern weichen.
    // Erwartet: keine Ebene verschwindet ueber Deckkraft 5, hoechstens 4 Welt-Ebenen, Schritt je Bild hoechstens 8, am Ende genau
    // die Ebenen der Zielzone mit ihrer Deckkraft aus data/WeltTiefe.json.
    if (soll('T7b')) {
      const pruefeFolge = rec => {
        let weg = [], maxN = 0, maxSchritt = 0;
        for (let i = 1; i < rec.length; i++) {
          const a = Object.fromEntries((rec[i - 1].e || []).map(e => [e.n, e.o])), b = Object.fromEntries((rec[i].e || []).map(e => [e.n, e.o]));
          for (const [n, o] of Object.entries(a)) { if (!(n in b) && o > 5) weg.push(`${n} bei ${o} (Bild ${i})`); else if (n in b) maxSchritt = Math.max(maxSchritt, Math.abs(b[n] - o)); }
          maxN = Math.max(maxN, (rec[i].e || []).length);
        }
        return { weg, maxN, maxSchritt };
      };
      const endeWieSoll = (rec, zone) => {
        const s = weltSoll(zone), ende = rec[rec.length - 1].e || [], abw = [];
        for (const [n, e] of Object.entries(s)) { const i = ende.find(x => x.n === n); if (!i) abw.push(`${n} fehlt`); else if (Math.abs(i.o - e.o) > 1) abw.push(`${n} ${i.o} statt ${e.o}`); }
        for (const i of ende) if (!s[i.n]) abw.push(`${i.n} zu viel`);
        return abw;
      };
      // Schattenland und Taiga nah beieinander in derselben Teilkarte (Kern), Punkte mindestens 12 Felder von der Grenze
      let paar = null;
      for (let wy = 20; wy < 980 && !paar; wy += 2) {
        if (wy % K < 20 || wy % K > 180) continue;
        for (let x = 20; x < 980 && !paar; x++) {
          if (x % K < 20 || x % K > 180 || WKzone(x, wy) !== 'schatten') continue;
          for (let d = 20; d <= 40; d++) { const x2 = x - d; if (Math.floor(x2 / K) !== Math.floor(x / K) || x2 % K < 20) break;
            if (WKzone(x2, wy) === 'taiga' && WKzone(x2 + 4, wy) === 'taiga' && WKzone(x - 4, wy) === 'schatten') { paar = { s: [x, wy], t: [x2, wy] }; break; } }
        }
      }
      if (ok('T7b Schattenland und Taiga nah beieinander gefunden', !!paar, paar ? `Schattenland ${paar.s.join(',')}, Taiga ${paar.t.join(',')}` : '')) {
        for (const [von, nach, vonZ, nachZ] of [[paar.s, paar.t, 'schatten', 'taiga'], [paar.t, paar.s, 'taiga', 'schatten']]) {
          const p = await nachWelt(von[0], von[1]);
          await bilderGeladen(); await sleep(2600);
          const q = await J(`TT.lokal(${nach[0]}, ${nach[1]})`);
          await ev(`TT.rec = []; $gamePlayer.locate(${q.x}, ${q.y}); true`);
          await sleep(5200);
          const rec = await J('TT.rec'); await ev('TT.rec = null; true');
          const f = pruefeFolge(rec), abw = endeWieSoll(rec, nachZ), zonen = [...new Set(rec.map(r => r.zone))];
          ok(`T7b ${vonZ} -> ${nachZ}: alle Ebenen weich, hoechstens 4 Welt-Ebenen, am Ende wie data/WeltTiefe.json`, q.mapId === p.mapId && f.weg.length === 0 && f.maxN <= 4 && f.maxSchritt <= 8 && abw.length === 0 && zonen.includes(nachZ),
            `Zonen ${zonen.join(' > ')}, hoechstens ${f.maxN} Ebenen, groesster Schritt ${f.maxSchritt}` + (f.weg.length ? `; verschwindet sichtbar: ${f.weg.join(', ')}` : '') + (abw.length ? `; Ende: ${abw.join(', ')}` : ''));
        }
        // schnelle Folge ueber drei Gebiete (Zone vorgegeben), dann Rueckkehr zur echten Zone
        await nachWelt(paar.t[0], paar.t[1]); await bilderGeladen(); await sleep(2600);
        await ev(`TT.zoneAlt = WeltKlang.zoneBei; TT.folge = [[0, 'taiga'], [80, 'schatten'], [160, 'sumpf']]; TT.folgeBild = 0; TT.zoneVor = 'taiga';
          WeltKlang.zoneBei = function(x, y) { return TT.zoneVor || TT.zoneAlt(x, y); };
          TT.rec = [];
          var u = Scene_Map.prototype.update; TT.updAlt = u;
          Scene_Map.prototype.update = function() { u.call(this); if (TT.folge) { TT.folgeBild++; for (var i = 0; i < TT.folge.length; i++) if (TT.folge[i][0] === TT.folgeBild) TT.zoneVor = TT.folge[i][1]; } };
          true`);
        await sleep(7800);
        const rec = await J('TT.rec');
        await ev('TT.rec = null; TT.folge = null; Scene_Map.prototype.update = TT.updAlt; WeltKlang.zoneBei = TT.zoneAlt; TT.zoneVor = null; true');
        const f = pruefeFolge(rec), abw = endeWieSoll(rec, 'sumpf'), zonen = [];
        for (const r of rec) if (zonen[zonen.length - 1] !== r.zone) zonen.push(r.zone);
        ok('T7b schnelle Folge Taiga -> Schattenland -> Sumpf: keine Ebene verschwindet sichtbar, hoechstens 4, am Ende Sumpf', f.weg.length === 0 && f.maxN <= 4 && f.maxSchritt <= 8 && abw.length === 0 && zonen.join('>') === 'taiga>schatten>sumpf',
          `Zonen ${zonen.join(' > ')}, hoechstens ${f.maxN} Ebenen, groesster Schritt ${f.maxSchritt}` + (f.weg.length ? `; verschwindet sichtbar: ${f.weg.join(', ')}` : '') + (abw.length ? `; Ende: ${abw.join(', ')}` : ''));
        await nachWelt(paar.t[0], paar.t[1]); await sleep(300);
      }
    }

    // ---------- T8 Wolken nahtlos ueber eine Teilkartengrenze ----------
    if (soll('T8')) {
      // Grenze Karte 18 | 19 (Welt-x 600): Zeile mit gleicher Zone links und rechts
      let wy = null;
      for (let y = 630; y < 780 && wy === null; y++) { const z = WKzone(588, y); let gleich = true; for (let x = 588; x <= 612; x++) if (WKzone(x, y) !== z || /^ort/.test(WKzone(x, y))) gleich = false; if (gleich) wy = y; }
      if (ok('T8 Zeile ueber die Grenze 18|19 mit gleicher Zone gefunden', wy !== null, `y ${wy}`)) {
        await nachWelt(590, wy, 6);
        await sleep(300);
        const swaps0 = await ev('WeltNahtlos.stats.swaps');
        await ev('TT.rec = []; true');
        await ev('TT.gehe(6, 20, 4, true)');
        await sleep(300);
        const rec = await J('TT.rec'); await ev('TT.rec = null; true');
        const swaps1 = await ev('WeltNahtlos.stats.swaps');
        const wolken = rec.map(x => (x.e || []).find(e => e.n === 'wolken')).filter(Boolean);
        let maxD = 0, maxDy = 0;
        for (let i = 1; i < wolken.length; i++) { maxD = Math.max(maxD, Math.abs(wolken[i].ox - wolken[i - 1].ox)); maxDy = Math.max(maxDy, Math.abs(wolken[i].oy - wolken[i - 1].oy)); }
        const karten = [...new Set(rec.map(x => x.map))];
        ok('T8 Wolken laufen ueber den Teilkartenwechsel ohne Sprung (hoechstens 6 Pixel je Bild)', swaps1 > swaps0 && karten.includes(18) && karten.includes(19) && wolken.length > 20 && maxD <= 6 && maxDy <= 6,
          `Wechsel ${swaps0} -> ${swaps1}, Karten ${karten.join('/')}, ${wolken.length} Bilder, groesster Schritt x ${maxD.toFixed(2)} / y ${maxDy.toFixed(2)} Pixel`);
      }
    }

    // ---------- T9 Option ----------
    if (soll('T9')) {
      const r = await J(`(function(){ var w = new Window_Options(), cmd = w._list.filter(function(c) { return c.symbol === 'weltTiefe'; })[0];
        var vorher = WeltTiefe.zustand().aktiv; ConfigManager.weltTiefe = false; return { cmd: cmd ? cmd.name : null, vorher: vorher, text: w.statusText(w._list.indexOf(cmd)) }; })()`);
      await sleep(200);
      const aus = await J('{ aktiv: WeltTiefe.zustand().aktiv, sichtbar: SceneManager._scene._spriteset._weltTiefe.box.visible }');
      await bild('option_aus');
      await ev('ConfigManager.weltTiefe = true; true'); await sleep(200);
      const an = await J('{ aktiv: WeltTiefe.zustand().aktiv, sichtbar: SceneManager._scene._spriteset._weltTiefe.box.visible }');
      const konf = await J(`(function(){ var d = ConfigManager.makeData(); var a = d.weltTiefe; ConfigManager.applyData({}); var b = ConfigManager.weltTiefe; ConfigManager.applyData({ weltTiefe: false });
        var c = ConfigManager.weltTiefe; ConfigManager.weltTiefe = true; return { gespeichert: a, ohneEintrag: b, aus: c }; })()`);
      ok('T9 Option "Tiefeneffekte" im Menue, aus blendet alle Ebenen aus, an wieder ein', r.cmd === 'Tiefeneffekte' && r.vorher && !aus.aktiv && !aus.sichtbar && an.aktiv && an.sichtbar,
        `Befehl ${r.cmd} (${r.text}); aus: aktiv ${aus.aktiv}, sichtbar ${aus.sichtbar}; an: aktiv ${an.aktiv}, sichtbar ${an.sichtbar}`);
      ok('T9 Konfiguration: Option gespeichert, fehlender Eintrag (alte config) = an', konf.gespeichert === true && konf.ohneEintrag === true && konf.aus === false, JSON.stringify(konf));
    }

    // ---------- T10 Innenraeume, T11 Dungeons ----------
    if (soll('T10')) {
      // obere Fensterkacheln wie im Generator (tiefe_welt.mjs FENSTER_OBEN: 32 und die Fensterarten der Völker aus Punkt 4)
      const FENSTER = (await import(require('url').pathToFileURL(path.join(__dirname, 'tiefe_welt.mjs')).href)).FENSTER_OBEN;
      let erstes = false;
      for (const [id, liste] of Object.entries(WT.innen || {})) {
        const t = tueren[id];
        if (!ok(`T10 Karte ${id}: Tuer auf der Welt gefunden`, !!t)) continue;
        await nachKarte(+id, t.x, t.y, 8);
        const geladen = await bilderGeladen(); await sleep(200);
        const r = await J(`(function(){ var s = SceneManager._scene._spriteset, T = s._weltTiefe, tw = $gameMap.tileWidth(), th = $gameMap.tileHeight();
          return { z: WeltTiefe.zustand(), sp: T.ebenen.map(function(e) { var d = e.def, sk = d.skala || 1;
            return { name: e.name, x: e.sp.x, y: e.sp.y, sollX: Math.round($gameMap.adjustX(d.x) * tw + tw / 2 - (d.mitteOben || 0) * sk), sollY: Math.round($gameMap.adjustY(d.y) * th + th / 2),
              fenster: $gameMap.tileId(d.x, 1, 2), blend: e.sp.blendMode, sichtbar: e.sp.visible && e.sp.opacity > 0 }; }) }; })()`);
        const abw = [];
        for (const e of liste) { const i = r.z.ebenen.find(x => x.name === e.name), s = r.sp.find(x => x.name === e.name);
          if (!i || !s) { abw.push(e.name + ' fehlt'); continue; }
          if (i.bild !== e.bild || i.deckkraft !== e.deckkraft || i.art !== 'anker') abw.push(`${e.name} ${i.bild}/${i.deckkraft}/${i.art}`);
          if (s.x !== s.sollX || s.y !== s.sollY) abw.push(`${e.name} Lage ${s.x},${s.y} statt ${s.sollX},${s.sollY}`);
          if (!FENSTER.has(s.fenster)) abw.push(`${e.name} kein Fenster ueber x ${e.x} (Kachel ${s.fenster})`);
          if (!s.sichtbar) abw.push(`${e.name} unsichtbar`); }
        if (r.z.ebenen.length !== liste.length) abw.push(`${r.z.ebenen.length} Ebenen statt ${liste.length}`);
        ok(`T10 Karte ${id} (Gasthaus): Lichtbahnen am Fenster, Bilder geladen`, geladen && abw.length === 0 && r.z.aktiv, r.z.ebenen.map(e => `${e.name}=${e.bild}/${e.deckkraft}`).join(', ') + (abw.length ? '; ' + abw.join(', ') : ''));
        if (!erstes) { erstes = true; await bild('innen_inn_' + id); }
      }
    }
    if (soll('T11')) {
      let bilderNr = 0;
      for (const [id, liste] of Object.entries(WT.dungeon || {})) {
        const t = tueren[id];
        if (!ok(`T11 Dungeon ${id}: Eingang auf der Welt gefunden`, !!t)) continue;
        await nachKarte(+id, t.x, t.y, 8);
        const geladen = await bilderGeladen(); await sleep(200);
        const z = await J('WeltTiefe.zustand()');
        const abw = [];
        for (const e of liste) { const i = z.ebenen.find(x => x.name === e.name); if (!i) { abw.push(e.name + ' fehlt'); continue; }
          if (i.bild !== e.bild || i.deckkraft !== e.deckkraft || i.art !== (e.art === 'bildschirm' ? 'bildschirm' : 'welt')) abw.push(`${e.name} ${i.bild}/${i.deckkraft}/${i.art}`); }
        if (z.ebenen.length !== liste.length) abw.push(`${z.ebenen.length} Ebenen statt ${liste.length}`);
        ok(`T11 Dungeon ${id}: ${liste.map(e => e.name).join(' + ')}, Bilder geladen`, geladen && abw.length === 0 && z.aktiv, z.ebenen.map(e => `${e.name}=${e.bild}/${e.deckkraft}`).join(', ') + (abw.length ? '; ' + abw.join(', ') : ''));
        if (bilderNr < 2 && (bilderNr === 0 || liste.length > 1)) { bilderNr++; await bild('dungeon_' + id); }
      }
      // zurueck auf die Welt: keine Dungeon-Ebenen mehr
      const st = WK.testpunkte.wiese; await nachWelt(st[0], st[1]); await sleep(200);
      const z = await J('WeltTiefe.zustand()');
      ok('T11 zurueck auf der Welt: nur Welt-Ebenen', z.ebenen.every(e => e.art === 'welt') && !z.ebenen.some(e => e.name === 'rand'), z.ebenen.map(e => e.name).join(', '));
    }

    // ---------- T12 Feldrettung ----------
    if (soll('T12')) {
      const altId = await ev('$dataSystem.versionId === 12345 ? 54321 : 12345');
      const speichere = async (wx, wy, alt) => {
        const p = await nachWelt(wx, wy);
        await ev(`(function(){ $gamePlayer.locate(${p.x}, ${p.y}); $gameSystem.onBeforeSave(); ${alt ? `$gameSystem._versionId = ${altId};` : ''} DataManager.saveGame(1); return true; })()`);
        return p;
      };
      const nachher = async () => J(`(function(){ var w = TT.wp(), p = $gamePlayer; return { w: w, ausg: TT.ausg(p.x, p.y), raum: TT.raum(p.x, p.y, 40), ev: $gameMap.eventsXy(p.x, p.y).length, gerettet: WeltTiefe.zustand().gerettet }; })()`);
      // a) alter Spielstand auf jetzt gesperrtem Feld (im alten Stand zu Fuss erreichbar)
      const gesperrt = (S.basis && S.basis.gesperrt || []).slice(0, 6);
      const fa = [];
      for (const c of gesperrt) {
        const vorher = (await J('WeltTiefe.zustand()')).gerettet.length;
        await speichere(c.x, c.y, true); await lade();
        const r = await nachher(); const weit = Math.abs(r.w.x - c.x) + Math.abs(r.w.y - c.y);
        if (!(weit > 0 && weit <= 30 && r.ausg > 0 && r.ev === 0 && r.raum >= 30 && erreichbar(r.w.x, r.w.y)))
          fa.push(`${c.x},${c.y} -> ${r.w.x},${r.w.y} (${weit} Felder, Ausgaenge ${r.ausg}, Raum ${r.raum}, erreichbar ${erreichbar(r.w.x, r.w.y)})`);
        else fa.push(`ok ${c.x},${c.y} -> ${r.w.x},${r.w.y} (${weit})` + (r.gerettet.length > vorher ? ' WeltTiefe: ' + r.gerettet[r.gerettet.length - 1].grund : ' WeltKlang'));
      }
      ok('T12 alter Spielstand auf jetzt gesperrtem Feld: Spieler auf freiem, erreichbarem Feld (hoechstens 30 Felder entfernt)', gesperrt.length > 0 && fa.every(x => /^ok/.test(x)), fa.join('; '));
      // b) alter Spielstand in einem jetzt geschlossenen Gebiet (im alten Stand erreichbar)
      const zu = (S.basis && S.basis.eingeschlossen || []).slice(0, 5);
      const fb = [];
      for (const c of zu) {
        const vorher = (await J('WeltTiefe.zustand()')).gerettet.length;
        await speichere(c.x, c.y, true); await lade();
        const r = await nachher(); const g = r.gerettet.slice(vorher);
        if (!(erreichbar(r.w.x, r.w.y) && r.ausg > 0 && r.ev === 0)) fb.push(`${c.x},${c.y} -> ${r.w.x},${r.w.y} (erreichbar ${erreichbar(r.w.x, r.w.y)}, ${g.map(x => x.grund).join(', ') || 'nicht versetzt'})`);
        else fb.push(`ok ${c.x},${c.y} -> ${r.w.x},${r.w.y} (${g.map(x => x.grund).join(', ') || 'WeltKlang'})`);
      }
      ok('T12 alter Spielstand in jetzt geschlossenem Gebiet: Spieler auf erreichbarem Feld', zu.length > 0 && fb.every(x => /^ok/.test(x)), fb.join('; '));
      // c) groesste geschlossene Tasche mit Strassen-/Ortsfeldern (abgeschnittenes Wegstueck): ebenfalls gerettet
      const tasche = (S.taschen || []).slice().sort((a, b) => b.n - a.n)[0];
      if (tasche) {
        await speichere(tasche.x, tasche.y, true); await lade();
        const r = await nachher();
        ok('T12 alter Spielstand in der groessten geschlossenen Tasche: Spieler auf erreichbarem Feld', erreichbar(r.w.x, r.w.y) && r.ausg > 0,
          `${tasche.x},${tasche.y} (${tasche.n} Felder) -> ${r.w.x},${r.w.y}, erreichbar ${erreichbar(r.w.x, r.w.y)}`);
        // d) Gegenprobe: derselbe Ort mit jetzigem Datenstand -> nicht versetzt (Fall B nur fuer alte Spielstaende)
        const vorher = r.gerettet.length;
        await speichere(tasche.x, tasche.y, false); await lade();
        const r2 = await nachher();
        ok('T12 Gegenprobe: Spielstand aus dem jetzigen Datenstand in der Tasche wird nicht versetzt', r2.w.x === tasche.x && r2.w.y === tasche.y && r2.gerettet.length === vorher, `${r2.w.x},${r2.w.y}`);
      }
      // e) Gegenprobe: Uebertragung (kein Laden) auf ein gesperrtes Feld versetzt nicht
      if (gesperrt[0]) {
        const vorher = (await J('WeltTiefe.zustand()')).gerettet.length;
        const p = await nachWelt(gesperrt[0].x, gesperrt[0].y);
        const r = await nachher();
        ok('T12 Gegenprobe: Uebertragung ohne Laden auf ein gesperrtes Feld versetzt nicht', r.w.x === gesperrt[0].x && r.w.y === gesperrt[0].y && r.gerettet.length === vorher, `${r.w.x},${r.w.y} (Karte ${p.mapId} ${p.x},${p.y})`);
      }
      // f) alter Spielstand auf freiem, erreichbarem Feld: nicht versetzt
      const st = S.start;
      await speichere(st.x, st.y, true); await lade();
      const r3 = await nachher();
      ok('T12 Gegenprobe: alter Spielstand auf freiem Feld bleibt stehen', r3.w.x === st.x && r3.w.y === st.y, `${st.x},${st.y} -> ${r3.w.x},${r3.w.y}`);
    }

    // ---------- T13 Rechenzeit, T14 Fehler ----------
    {
      const z = await J('WeltTiefe.zustand()');
      ok('T13 Rechenzeit von WeltTiefe je Bild im Mittel unter 0,2 ms, hoechstens 2 ms', z.messung.bilder > (NUR ? 100 : 1000) && z.messung.mittelMs < 0.2 && z.messung.maxMs < 2,
        `${z.messung.bilder} Bilder, Mittel ${z.messung.mittelMs.toFixed(4)} ms, Spitze ${z.messung.maxMs.toFixed(3)} ms`);
      const f = await J('window.__fehler');
      ok('T14 keine Fehler (Seite, Konsole, WeltTiefe)', f.length === 0 && errors.length === 0 && z.fehler.length === 0, [...f, ...errors, ...z.fehler].slice(0, 5).join(' | '));
    }

    // ---------- T15 ohne data/WeltTiefe.json ----------
    if (soll('T15')) {
      // Netzfehler beim Laden von data/WeltTiefe.json nachstellen (XMLHttpRequest meldet onerror, wie ohne Datei im Spiel ohne Server)
      await send('Page.addScriptToEvaluateOnNewDocument', { source: `(function(){ window.__abgefangen = 0; var o = XMLHttpRequest.prototype.open;
        XMLHttpRequest.prototype.open = function(m, u) { if (/WeltTiefe\\.json/.test(String(u))) { var x = this; window.__abgefangen++;
          x.send = function() { setTimeout(function() { if (x.onerror) x.onerror(); }, 10); }; } return o.apply(this, arguments); }; })();` });
      errors.length = 0;
      await send('Page.reload', { ignoreCache: true });
      try {
        await warte('!!(window.SceneManager && SceneManager._scene && SceneManager._scene.constructor === Scene_Title && SceneManager._sceneStarted)', 60000, 100);
        await ev('AudioManager.masterVolume = 0; window.__stummFertig = true; true');
        await ev('(function(){ var s = SceneManager._scene; DataManager.setupNewGame(); $gameSwitches.setValue(16, true); s._commandWindow.close(); s.fadeOutAll(); SceneManager.goto(Scene_Map); return true; })()');
        await warte('!!(SceneManager._scene && SceneManager._scene.constructor === Scene_Map && SceneManager._sceneStarted && SceneManager._scene.isActive())', 30000);
        await sleep(1000);
        const z = await J('WeltTiefe.zustand()');
        const abgefangen = await ev('window.__abgefangen');
        ok('T15 ohne data/WeltTiefe.json: Spiel startet, keine Ebenen, kein Abbruch', abgefangen > 0 && !z.daten && !z.aktiv && z.ebenen.length === 0 && await ev('SceneManager._scene.constructor === Scene_Map'),
          `Anfragen abgefangen ${abgefangen}, Daten ${z.daten}, Ebenen ${z.ebenen.length}, Hinweis ${z.fehler.join(' | ') || '-'}`);
      } catch (e) { ok('T15 ohne data/WeltTiefe.json: Spiel startet', false, String(e.message || e).slice(0, 200)); }
    }
  } catch (e) {
    ok('Ablauf ohne Ausnahme', false, String(e && e.stack || e).slice(0, 600));
  } finally {
    const gut = ergebnisse.filter(e => e.ok).length;
    const text = ergebnisse.map(e => (e.ok ? 'OK      ' : 'FEHLER  ') + e.name + (e.detail ? '  ' + e.detail : '')).join('\n');
    fs.writeFileSync(path.join(OUT, 't_tiefe_welt.txt'), text + `\n\n${gut} von ${ergebnisse.length} Pruefungen erfuellt, ${((Date.now() - t0) / 1000).toFixed(0)} s\n`);
    fs.writeFileSync(path.join(OUT, 't_tiefe_welt.json'), JSON.stringify(ergebnisse, null, 1));
    console.log(`\n${gut} von ${ergebnisse.length} Pruefungen erfuellt (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
    B.close();
    process.exitCode = gut === ergebnisse.length ? 0 : 1;
  }
})();
