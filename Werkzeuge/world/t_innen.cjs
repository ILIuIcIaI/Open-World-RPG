// Innenraum-Test im echten Spiel (Update v0.2 Punkt 4, plan-schiedsrichter-innen.md Abschnitt 10/12), stumm im Headless-Chrome.
// Je Innenraum: Ankunft ueber dem Ausgang, Breitensuche mit den Bewegungsregeln des Spiels ($gamePlayer.canPass),
// jedes Ereignis mit Inhalt wird so ausgeloest, wie ein Spieler es kann (Taste vor dem Ereignis, ueber eine Theke zwei Felder),
// Thekentest fuer Wirte und Haendler, tote Felder, begehbare Wand (A4), Galerie: Weg hinauf und keine Schritte ueber die Kante,
// Bruestung: Kamera 4 Felder hinunter und zurueck, Text oben.
// --speicher: alte Spielstaende (andere Versions-ID) auf gesperrtem Feld, auf einer Figur, auf freiem Feld, auf der Oberwelt
// und im Schiff laden wie ein Spieler (Ladebildschirm).
// Aufruf: node t_innen.cjs [--nur 31,64] [--bilder <ordner>] [--speicher] [--port 8531] [--cdp 9431]
'use strict';
const fs = require('fs'), path = require('path');
const { start } = require('../karte/renderer.cjs');
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const PORT = +opt('--port', process.env.TI_PORT || 8531), CDP = +opt('--cdp', process.env.TI_CDP || 9431);
const NUR = opt('--nur', null) ? opt('--nur').split(',').map(Number) : null;
const BILDER = opt('--bilder', null), SPEICHER = args.includes('--speicher');
const ALT_VERSION = 59615210;                       // Versions-ID von basis_v02 (Stand vor den neuen Innenraeumen)
const harmlos = e => /rpg_core\.js/.test(e) && /"lineNumber":5909/.test(e);   // bekannter harmloser Fehler beim Start (Seitenfehler 5910)

let fehler = 0, gut = 0;
const ok = (name, cond, info = '') => { if (cond) gut++; else fehler++; console.log(`${cond ? 'ok    ' : 'FEHLER'} ${name}${info ? ' | ' + info : ''}`); return cond; };

// Hilfen im Spiel (einmal einsetzen)
const HILFE = `window.TI = (function () {
  var DX = { 2: 0, 4: -1, 6: 1, 8: 0 }, DY = { 2: 1, 4: 0, 6: 0, 8: -1 }, REV = { 2: 8, 4: 6, 6: 4, 8: 2 };
  function k(x, y) { return x + ',' + y; }
  function ausgang() { return $gameMap.events().filter(function (e) { return e.event().name === 'Ausgang'; })[0] || null; }
  function bfs(sx, sy) {
    var seen = {}, par = {}, q = [[sx, sy]]; seen[k(sx, sy)] = 1;
    while (q.length) { var c = q.shift();
      for (var d = 2; d <= 8; d += 2) { var nx = c[0] + DX[d], ny = c[1] + DY[d], kk = k(nx, ny);
        if (seen[kk] || !$gamePlayer.canPass(c[0], c[1], d)) continue; seen[kk] = 1; par[kk] = [c[0], c[1], d]; q.push([nx, ny]); } }
    return { seen: seen, par: par };
  }
  function weg(B, x, y) { var out = [], kk = k(x, y); while (B.par[kk]) { var p = B.par[kk]; out.unshift(p[2]); kk = k(p[0], p[1]); } return out; }
  function notiz() {
    var n = $dataMap.note || '', o = {};
    var e = n.match(/<Empore:(\\d+),(\\d+),(\\d+),(\\d+),(\\w+)>/); if (e) o.empore = { x0: +e[1], x1: +e[2], y0: +e[3], edge: +e[4], typ: e[5] };
    var t = n.match(/<Treppen:([^>]+)>/); if (t) o.treppen = t[1].split(';').map(function (s) { var a = s.split(',').map(Number); return { sx: a[0], edge: a[1], foot: a[2] }; });
    var r = n.match(/<Raum:([^/>]+)\\/([^>]*)>/); if (r) { o.typ = r[1]; o.variante = r[2]; }
    return o;
  }
  function inhalt(e) { var p = e.page(); return p && p.list && p.list.length > 1; }
  function codes(e, c) { return e.event().pages.some(function (p) { return p.list.some(function (x) { return x.code === c; }); }); }
  function aufraeumen() { $gameMap.events().forEach(function (e) { if (e._starting) { e._starting = false; e.unlock(); } }); }
  // Spieler auf (px,py) mit Blick d: startet die Taste genau dieses Ereignis?
  function taste(e, px, py, d, triggers) {
    aufraeumen(); $gamePlayer.locate(px, py); $gamePlayer.setDirection(d);
    $gamePlayer.checkEventTriggerThere(triggers || [0]);
    var s = !!e._starting; aufraeumen(); return s;
  }
  function raum() {
    var W = $gameMap.width(), H = $gameMap.height(), a = ausgang(), out = { id: $gameMap.mapId(), W: W, H: H, fehler: [], info: {} };
    if (!a) { out.fehler.push('kein Ausgang'); return out; }
    var ax = a.x, ay = a.y - 1; out.ankunft = [ax, ay];
    if ($gameMap.eventsXyNt(ax, ay).some(function (e) { return e.isNormalPriority(); })) out.fehler.push('Ereignis auf dem Ankunftsfeld');
    var B = bfs(ax, ay), reach = function (x, y) { return !!B.seen[k(x, y)]; };
    out.info.felder = Object.keys(B.seen).length;
    var no = notiz(); out.typ = no.typ; out.variante = no.variante;
    if (!reach(a.x, a.y)) out.fehler.push('Ausgang nicht betretbar');
    // tote Felder und begehbare Wand
    var tot = 0, a4 = 0;
    for (var y = 0; y < H - 1; y++) for (var x = 0; x < W; x++) {
      var frei = [2, 4, 6, 8].some(function (d) { return $gameMap.isPassable(x, y, d); });
      var fig = $gameMap.eventsXyNt(x, y).some(function (e) { return e.isNormalPriority(); });
      if (frei && !fig && !reach(x, y)) tot++;
      if (reach(x, y) && Tilemap.isTileA4($gameMap.tileId(x, y, 0))) a4++;
    }
    if (tot) out.fehler.push(tot + ' tote Felder');
    if (a4) out.fehler.push(a4 + ' begehbare Wandzellen');
    // jedes Ereignis mit Inhalt ausloesen
    var n = 0, theke = 0, gesehen = [];
    $gameMap.events().forEach(function (e) {
      var nm = e.event().name; if (nm === 'Ausgang' || /^Deko:/.test(nm) || !inhalt(e) || e.page().trigger > 2) return;
      n++;
      var geht = false, wie = '';
      for (var d = 2; d <= 8 && !geht; d += 2) {             // Spieler steht auf der Gegenseite von d und blickt in Richtung d
        var px = e.x - DX[d], py = e.y - DY[d];
        if (reach(px, py) && taste(e, px, py, d)) { geht = true; wie = 'Taste'; }
        var mx = e.x - DX[d], my = e.y - DY[d], qx = e.x - 2 * DX[d], qy = e.y - 2 * DY[d];
        if (!geht && $gameMap.isCounter(mx, my) && reach(qx, qy) && taste(e, qx, qy, d)) { geht = true; wie = 'Theke'; }
      }
      if (!geht && e.page().trigger !== 0 && reach(e.x, e.y)) { geht = true; wie = 'Beruehren'; }
      if (!geht) out.fehler.push(nm + ' (' + e.x + ',' + e.y + ') nicht ausloesbar');
      // Figur (Bild ohne "!", nicht Untersuchen) nie auf einer Sperre
      var pg = e.page(), bild = pg.image && pg.image.characterName;
      if (pg.priorityType === 1 && bild && bild.charAt(0) !== '!' && !/^Untersuchen:/.test(nm) && ![2, 4, 6, 8].some(function (d) { return $gameMap.isPassable(e.x, e.y, d); }))
        out.fehler.push(nm + ' (' + e.x + ',' + e.y + ') steht auf einer Sperre');
      gesehen.push(nm + (wie === 'Theke' ? ' [Theke]' : ''));
      // Thekentest: Laden (302) und Gasthaus (314) von 2 Feldern suedlich ueber die Theke
      if (codes(e, 302) || codes(e, 314)) {
        if ($gameMap.isCounter(e.x, e.y + 1)) { theke++;
          if (!reach(e.x, e.y + 2)) out.fehler.push(nm + ': Thekenplatz (' + e.x + ',' + (e.y + 2) + ') nicht erreichbar');
          else if (!taste(e, e.x, e.y + 2, 8, [0, 1, 2])) out.fehler.push(nm + ': ueber die Theke nicht ansprechbar');
        } else if (out.typ !== 'home') out.info.ohneTheke = (out.info.ohneTheke || []).concat(nm);
        if (![2, 4, 6, 8].some(function (d) { return reach(e.x + DX[d], e.y + DY[d]); })) out.fehler.push(nm + ': nicht zu Fuss erreichbar');
      }
    });
    out.info.ereignisse = n; out.info.theken = theke; out.liste = gesehen;
    // Galerie und Podest
    if (no.empore) {
      var g = no.empore, st = no.treppen || [];
      var gal = function (x, y) { return x >= g.x0 && x <= g.x1 && y >= g.y0 && y <= g.edge; };
      var stair = function (x, y) { return st.some(function (s) { return x >= s.sx && x <= s.sx + 2 && y >= s.edge && y <= s.foot; }); };
      var ziel = null;
      for (var yy = g.y0; yy <= g.edge && !ziel; yy++) for (var xx = g.x0; xx <= g.x1; xx++) if (reach(xx, yy) && !stair(xx, yy)) { ziel = [xx, yy]; break; }
      if (!ziel) out.fehler.push('Galerie nicht erreichbar');
      else {
        // echter Weg hinauf: Schritt fuer Schritt mit den Bewegungsregeln des Spiels
        var w = weg(B, ziel[0], ziel[1]); $gamePlayer.locate(ax, ay); var gegangen = 0;
        for (var i = 0; i < w.length; i++) { $gamePlayer.moveStraight(w[i]); if (!$gamePlayer.isMovementSucceeded()) break; gegangen++; }
        if (gegangen !== w.length || $gamePlayer.x !== ziel[0] || $gamePlayer.y !== ziel[1]) out.fehler.push('Weg auf die Galerie bricht ab nach ' + gegangen + ' von ' + w.length + ' Schritten');
        out.info.galerieWeg = w.length;
        // keine Schritte von der Galerie nach draussen (ausser auf die Treppe)
        var kanten = 0, versuche = 0;
        for (var y2 = g.y0; y2 <= g.edge; y2++) for (var x2 = g.x0; x2 <= g.x1; x2++) {
          if (!reach(x2, y2)) continue;
          for (var d2 = 2; d2 <= 8; d2 += 2) { var nx = x2 + DX[d2], ny = y2 + DY[d2]; if (gal(nx, ny) || stair(nx, ny)) continue;
            versuche++; $gamePlayer.locate(x2, y2); $gamePlayer.moveStraight(d2); if ($gamePlayer.x !== x2 || $gamePlayer.y !== y2) kanten++; }
        }
        if (kanten) out.fehler.push(kanten + ' Schritte ueber die Galeriekante');
        out.info.kantenVersuche = versuche;
        // seitlicher Schritt aus der Treppe in die Pfosten: die Position bleibt
        if (g.typ === 'galerie') st.forEach(function (s) { for (var y3 = s.edge + 1; y3 <= s.foot; y3++) [4, 6].forEach(function (d3) {
          if (!reach(s.sx + 1, y3)) return; $gamePlayer.locate(s.sx + 1, y3); $gamePlayer.moveStraight(d3);
          if ($gamePlayer.x !== s.sx + 1 || $gamePlayer.y !== y3) out.fehler.push('seitlicher Schritt aus der Treppe bei ' + (s.sx + 1) + ',' + y3); }); });
        out.treppen = st; out.empore = g;
      }
    }
    $gamePlayer.locate(ax, ay); $gamePlayer.setDirection(8);
    return out;
  }
  function bruestung() {
    var b = $gameMap.events().filter(function (e) { return e.event().name === 'Untersuchen: Brüstung'; })[0];
    if (!b) return null;
    $gamePlayer.locate(b.x, b.y - 1); $gamePlayer.setDirection(2);
    var y0 = $gameMap.displayY();
    $gamePlayer.checkEventTriggerThere([0]);
    return { x: b.x, y: b.y, y0: y0, soll: Math.min(y0 + 4, $gameMap.height() - $gameMap.screenTileY()), start: !!b._starting };
  }
  function lage() {
    var a = ausgang(), x = $gamePlayer.x, y = $gamePlayer.y;
    var frei = [2, 4, 6, 8].some(function (d) { return $gameMap.isPassable(x, y, d); });
    var fig = $gameMap.eventsXyNt(x, y).some(function (e) { return e.isNormalPriority(); });
    var weg = a ? !!bfs(x, y).seen[k(a.x, a.y)] : null;
    return { map: $gameMap.mapId(), x: x, y: y, frei: frei, fig: fig, zumAusgang: weg, schiff: $gamePlayer.isInShip(), ausgang: a ? [a.x, a.y] : null };
  }
  return { raum: raum, bruestung: bruestung, lage: lage, ausgang: ausgang, bfs: bfs, k: k };
})(); true`;

(async () => {
  const r = await start({ port: PORT, cdp: CDP });
  const { ev, sleep } = r;
  const J = async e => JSON.parse(await ev(`JSON.stringify(${e})`));
  const warte = async (cond, ms = 15000, step = 100) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await ev(cond)) return true; } catch (e) {} await sleep(step); } throw new Error('Zeitueberschreitung: ' + cond); };
  const taste = async (code = 13, key = 'Enter') => { await r.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', windowsVirtualKeyCode: code, key, code: key }); await sleep(90); await r.send('Input.dispatchKeyEvent', { type: 'keyUp', windowsVirtualKeyCode: code, key, code: key }); await sleep(90); };
  const bereit = id => `SceneManager._scene.constructor === Scene_Map && SceneManager._sceneStarted && SceneManager._scene._mapLoaded && !$gamePlayer.isTransferring() && $gameMap.mapId() === ${id}`;
  const ruhig = async () => { for (let i = 0; i < 40 && await ev('$gameMap.isEventRunning() || $gameMessage.isBusy()'); i++) { await taste(); await sleep(150); } if (await ev('$gameMap.isEventRunning()')) await ev('$gameMap._interpreter.clear(); $gameMessage.clear(); true'); };
  const t0 = Date.now();
  try {
    await r.send('Emulation.setDeviceMetricsOverride', { width: 816, height: 624, deviceScaleFactor: 1, mobile: false });
    await r.send('Page.navigate', { url: `http://127.0.0.1:${r.port}/index.html` });
    await warte('!!(window.SceneManager && SceneManager._scene && SceneManager._scene.constructor === Scene_Title && SceneManager._sceneStarted)', 90000, 200);
    await ev('AudioManager.masterVolume = 0; Game_Event.prototype.updateSelfMovement = function () {}; DataManager.setupNewGame(); $gameSwitches.setValue(16, true); SceneManager.goto(Scene_Map); true');
    await warte('SceneManager._scene.constructor === Scene_Map && SceneManager._sceneStarted', 30000);
    await sleep(800); await ev('AudioManager.masterVolume = 0; true'); await ruhig();
    await ev(HILFE);
    ok('Plugin InnenSicher geladen', await ev("$plugins.some(function (p) { return p.name === 'InnenSicher' && p.status; })"));
    const raeume = (await J('$dataMapInfos.filter(function (m) { return m && m.id >= 26 && m.id < 300; }).map(function (m) { return [m.id, m.name]; })')).filter(([id]) => !NUR || NUR.includes(id));
    console.log(`Innenräume: ${raeume.length}`);
    if (BILDER) fs.mkdirSync(BILDER, { recursive: true });
    let summeEreignisse = 0, summeTheken = 0, galerien = 0, bruestungen = 0;
    for (const [id, name] of raeume) {
      await ev(`$gamePlayer.reserveTransfer(${id}, 1, 1, 8, 2); true`);
      await warte(bereit(id), 20000); await sleep(250); await ruhig();
      const a = await J('TI.lage()');
      // InnenSicher: (1,1) ist Wand, der Spieler muss ueber dem Ausgang stehen
      ok(`${id} ${name}: Ankunft auf der Wand wird ueber den Ausgang gesetzt`, a.ausgang && a.x === a.ausgang[0] && a.y === a.ausgang[1] - 1, `Spieler ${a.x},${a.y}`);
      const R = await J('TI.raum()');
      summeEreignisse += R.info.ereignisse || 0; summeTheken += R.info.theken || 0;
      ok(`${id} ${name} [${R.typ}/${R.variante}]`, !R.fehler.length, R.fehler.length ? R.fehler.join('; ') : `${R.info.felder} Felder, ${R.info.ereignisse} Ereignisse ausgelöst, Theken ${R.info.theken}` + (R.info.galerieWeg ? `, Galerie: Weg ${R.info.galerieWeg} Schritte, ${R.info.kantenVersuche} Kantenversuche` : ''));
      if (R.info.galerieWeg) galerien++;
      // Gehtest G6: vom Treppenfuss Schritt fuer Schritt hinauf (jeweils Bewegung abwarten)
      for (const s of R.treppen || []) {
        await ev(`$gamePlayer.locate(${s.sx + 1}, ${s.foot + 1}); $gamePlayer.setDirection(8); true`);
        let gut6 = true, bei = '';
        for (let y = s.foot + 1; y > s.edge - 1; y--) {
          await ev('$gamePlayer.moveStraight(8); true'); await warte('!$gamePlayer.isMoving()', 3000, 30);
          const p = await J('[$gamePlayer.x, $gamePlayer.y]');
          if (p[0] !== s.sx + 1 || p[1] !== y - 1) { gut6 = false; bei = `bei ${p}`; break; }
        }
        ok(`${id} ${name}: Gehtest Treppe x=${s.sx + 1} von y=${s.foot + 1} bis y=${s.edge - 1}`, gut6, bei);
        if (BILDER) { await sleep(300); const sh = await r.send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(BILDER, `spiel_${id}_treppe.png`), Buffer.from(sh.result.data, 'base64')); }
        await ev('$gamePlayer.locate(TI.ausgang().x, TI.ausgang().y - 1); $gamePlayer.setDirection(8); true'); await sleep(150);
      }
      if (R.info.ohneTheke && R.typ !== 'home') ok(`${id} ${name}: Händler/Wirt hinter einer Theke`, false, R.info.ohneTheke.join(', '));
      // Bruestung: Kamera hinunter, Text oben, zurueck
      const b = await J('TI.bruestung()');
      if (b) {
        bruestungen++;
        ok(`${id} ${name}: Brüstung startet`, b.start);
        await warte('$gameMessage.isBusy()', 8000); await sleep(1600);
        const m = await J('{ y: $gameMap.displayY(), pos: $gameMessage.positionType(), scroll: $gameMap.isScrolling() }');
        if (BILDER) { const sh = await r.send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(BILDER, `spiel_${id}_bruestung.png`), Buffer.from(sh.result.data, 'base64')); }
        ok(`${id} ${name}: Brüstung schaut hinunter (Kamera +4, Text oben)`, Math.abs(m.y - b.soll) < 0.01 && m.pos === 0 && !m.scroll, `displayY ${b.y0} -> ${m.y} (soll ${b.soll}), Textposition ${m.pos}`);
        for (let i = 0; i < 10 && await ev('$gameMessage.isBusy()'); i++) { await taste(); await sleep(250); }
        await warte('!$gameMap.isEventRunning()', 8000); await sleep(200);
        const y1 = await ev('$gameMap.displayY()');
        ok(`${id} ${name}: Brüstung: Kamera wieder beim Spieler`, Math.abs(y1 - b.y0) < 0.01, `displayY ${y1} (vorher ${b.y0})`);
        await ev('$gamePlayer.locate(TI.ausgang().x, TI.ausgang().y - 1); true');
      }
      if (BILDER) {
        await sleep(400);
        const s = await r.send('Page.captureScreenshot', { format: 'png' });
        fs.writeFileSync(path.join(BILDER, `spiel_${id}.png`), Buffer.from(s.result.data, 'base64'));
      }
    }
    console.log(`Summe: ${summeEreignisse} Ereignisse ausgelöst, ${summeTheken} Thekenpaare, ${galerien} Galerien/Podeste begangen, ${bruestungen} Brüstungen`);

    if (SPEICHER) {
      // Ladebildschirm wie ein Spieler; Spielstand 1
      const lade = async () => {
        await ev('SceneManager.push(Scene_Load); true');
        await warte('SceneManager._scene.constructor === Scene_Load && SceneManager._sceneStarted', 10000); await sleep(300);
        await ev('var s = SceneManager._scene; s._listWindow.select(0); s.onSavefileOk(); true');
        await warte('SceneManager._scene.constructor === Scene_Map && SceneManager._sceneStarted && SceneManager._scene._mapLoaded && !$gamePlayer.isTransferring()', 20000);
        await sleep(1200); await ev('AudioManager.masterVolume = 0; true');
      };
      const speichere = async (alt) => ev(`$gameSystem.onBeforeSave(); ${alt ? `$gameSystem._versionId = ${ALT_VERSION};` : ''} DataManager.saveGame(1)`);
      const nach = async (id, x, y) => { await ev(`$gamePlayer.reserveTransfer(${id}, ${x}, ${y}, 2, 0); true`); await warte(bereit(id), 20000); await sleep(400); await ruhig(); };
      ok('Speicher: Versions-ID der Daten ist neu', (await ev('$dataSystem.versionId')) !== ALT_VERSION, `Daten ${await ev('$dataSystem.versionId')}, alt ${ALT_VERSION}`);
      // 1. Gasthaus Lindenfeld (31) auf einer Tafel (gesperrtes Feld)
      await nach(31, 10, 14);
      const tafel = await J(`(function(){ for (var y = 4; y < $gameMap.height() - 1; y++) for (var x = 1; x < $gameMap.width() - 1; x++) {
        if ($gameMap.eventsXy(x, y).length) continue; if ([2,4,6,8].some(function(d){ return $gameMap.isPassable(x, y, d); })) continue;
        if (Tilemap.isTileA4($gameMap.tileId(x, y, 0))) continue; if ($gameMap.tileId(x, y, 1) || $gameMap.tileId(x, y, 2)) return [x, y]; } return null; })()`);
      if (ok('Speicher: gesperrtes Möbelfeld im Gasthaus gefunden', !!tafel, JSON.stringify(tafel))) {
        await ev(`$gamePlayer.locate(${tafel[0]}, ${tafel[1]}); $gameMap.events().forEach(function (e) { e.locate(1, 1); }); true`); await speichere(true); await lade();
        const l = await J('TI.lage()');
        ok('Speicher: alter Spielstand -> Ereignisse auf den neuen Plätzen (nicht auf den alten aus dem Spielstand)', await ev('$gameMap.events().length > 5 && $gameMap.events().every(function (e) { var d = $dataMap.events[e.eventId()]; return d && e.x === d.x && e.y === d.y; })'));
        ok('Speicher: alter Spielstand auf gesperrtem Feld (Gasthaus) -> Spieler frei über dem Ausgang', l.map === 31 && l.frei && !l.fig && l.zumAusgang && l.x === l.ausgang[0] && l.y === l.ausgang[1] - 1, JSON.stringify(l));
      }
      // 2. auf einer Figur (Wirtin Hilde)
      await nach(31, 10, 14);
      const hilde = await J(`(function(){ var e = $gameMap.events().filter(function(e){ return /^Wirtin/.test(e.event().name); })[0]; return e ? [e.x, e.y] : null; })()`);
      if (ok('Speicher: Wirtin im Gasthaus gefunden', !!hilde, JSON.stringify(hilde))) {
        await ev(`$gamePlayer.locate(${hilde[0]}, ${hilde[1]}); true`); await speichere(true); await lade();
        const l = await J('TI.lage()');
        ok('Speicher: alter Spielstand auf einer Figur -> Spieler frei', l.map === 31 && l.frei && !l.fig && l.zumAusgang, JSON.stringify(l));
      }
      // 3. freies Feld im Haus Weber (37): bleibt stehen
      await nach(37, 1, 1);
      const frei = await J(`(function(){ var a = TI.ausgang(); var B = TI.bfs(a.x, a.y - 1); var best = null; for (var kk in B.seen) { var p = kk.split(',').map(Number); if (p[1] < a.y - 2 && (!best || p[1] < best[1])) best = p; } return best; })()`);
      if (ok('Speicher: freies Feld im Haus Weber gefunden', !!frei, JSON.stringify(frei))) {
        await ev(`$gamePlayer.locate(${frei[0]}, ${frei[1]}); true`); await speichere(true); await lade();
        const l = await J('TI.lage()');
        ok('Speicher: alter Spielstand auf freiem Feld -> Spieler bleibt stehen', l.map === 37 && l.x === frei[0] && l.y === frei[1], JSON.stringify(l));
      }
      // 4. jetziger Datenstand: kein Versetzen (auch auf gesperrtem Feld wird nicht neu geladen; Plugin prueft trotzdem beim Betreten)
      await ev(`$gamePlayer.locate(${frei[0]}, ${frei[1]}); true`); await speichere(false); await lade();
      const l4 = await J('TI.lage()');
      ok('Speicher: Spielstand aus dem jetzigen Datenstand -> unverändert', l4.map === 37 && l4.x === frei[0] && l4.y === frei[1], JSON.stringify(l4));
      // 5. Oberwelt (Start Lindenfeld)
      const ws0 = require('./teststart.cjs').weltStart(), sys = { m: ws0.mapId, x: ws0.x, y: ws0.y };   // v0.2: Systemstart ist der Traum (Karte 310), Weltstart aus dessen Notiz
      await nach(sys.m, sys.x, sys.y); await speichere(true); await lade();
      const l5 = await J('TI.lage()');
      ok('Speicher: alter Spielstand auf der Oberwelt -> unverändert', l5.map === sys.m && l5.x === sys.x && l5.y === sys.y, JSON.stringify(l5));
      // 6. im Schiff (am Liegeplatz einsteigen wie ein Spieler)
      // Liegeplatz aus dem Befehl 202 (Schiff, direkt) in den Weltkarten, wie t_klang.cjs
      let sp = { m: 0, x: 0, y: 0 };
      for (let id = 1; id <= 25 && !sp.m; id++) { const m = JSON.parse(fs.readFileSync(path.join(__dirname, '../../Projekt/data', `Map${String(id).padStart(3, '0')}.json`), 'utf8'));
        for (const e of m.events) if (e) for (const pg of e.pages) for (const c of pg.list) if (c.code === 202 && c.parameters[0] === 1 && c.parameters[1] === 0) sp = { m: c.parameters[2], x: c.parameters[3], y: c.parameters[4] }; }
      if (sp.m > 0) {
        await nach(sp.m, sp.x, sp.y);
        await ev(`$gameMap.ship().setLocation(${sp.m}, ${sp.x}, ${sp.y}); true`);
        const steg = await J(`(function(){ var s = $gameMap.ship(); var d = [[0,1,8],[0,-1,2],[1,0,4],[-1,0,6]]; for (var i = 0; i < 4; i++) { var x = s.x + d[i][0], y = s.y + d[i][1];
          if ($gameMap.isPassable(x, y, d[i][2]) && !$gameMap.isShipPassable(x, y) && !$gameMap.eventsXy(x, y).length) return { x: x, y: y, dir: d[i][2] }; } return null; })()`);
        if (ok('Speicher: Steg neben dem Schiff', !!steg, JSON.stringify(steg))) {
          await ev(`$gamePlayer.locate(${steg.x}, ${steg.y}); $gamePlayer.setDirection(${steg.dir}); $gamePlayer.getOnVehicle(); true`);
          await warte('$gamePlayer.isInShip() && !$gamePlayer._vehicleGettingOn', 10000); await sleep(500);
          const vor = await J('TI.lage()');
          await speichere(true); await lade();
          const l6 = await J('TI.lage()');
          ok('Speicher: alter Spielstand im Schiff -> weiter im Schiff an derselben Stelle', l6.schiff && l6.map === vor.map && l6.x === vor.x && l6.y === vor.y, `vorher ${JSON.stringify(vor)}, nachher ${JSON.stringify(l6)}`);
        }
      } else ok('Speicher: Schiff auf einer Karte', false, JSON.stringify(sp));
    }
    const echte = r.errors.filter(e => !harmlos(e));
    ok('keine Seitenfehler', !echte.length, echte.slice(0, 3).join(' || '));
  } catch (e) {
    fehler++; console.log('FEHLER Abbruch: ' + (e && e.stack || e));
  } finally {
    console.log(`\nt_innen: ${gut} ok, ${fehler} FEHLER, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
    r.close();
    process.exit(fehler ? 1 : 0);
  }
})();
