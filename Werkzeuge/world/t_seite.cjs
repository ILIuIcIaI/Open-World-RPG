// Stummer Test der Kampf-Seitenansicht im Headless-Chrome (Update v0.2 Punkt 6; Spezifikation Seitenansicht Abschnitt 5).
// Aufruf (im Ordner Werkzeuge/world):
//   node t_seite.cjs [ausgabeordner] [--html=<spiel.html>] [--nur=T1,T3,...] [--gruppen=1,2,3] [--altstand=<datei.json>]
//   ausgabeordner   Vorgabe: <TEMP>/owrpg-seitentest (ergebnis.json, PNG-Bilder, uebersicht.html)
//   --html=...      Build-Probe (T9): die gebaute Einzeldatei per file:// statt Projekt/index.html; dann laufen T1, T3
//                   (Gruppen 1, 18, 52, 65, 67), T7 und T8
//   --nur=...       nur diese Pruefungen (T1 Daten, T2 Spielstaende, T3 Aufstellung, T4 Animationen, T5 Waffen/Posen,
//                   T6 ganze Kaempfe: Sieg aller Gruppen, Flucht, Niederlage; T7 Fehler und T8 Stumm laufen immer)
//   --gruppen=...   nur diese Gegnergruppen in T3 und T6
//   --altstand=...  T2d: echter Spielstand eines aelteren Stands (JSON { file, global, slot } aus localStorage) ueber Scene_Load
// Ports ueber SEITE_PORT (Vorgabe 8473) und SEITE_CDP (Vorgabe 9353).
// Regeln: nur Headless-Chrome mit --mute-audio (../karte/renderer.cjs), im Spiel sofort AudioManager.masterVolume = 0;
// niemals Game.exe oder NW.js; Bildschirmfotos nur von der eigenen Headless-Seite; Spielstaende nur im localStorage des
// Temp-Profils; zur Laufzeit werden keine Daten veraendert, nur Testhaken gesetzt (OK-Taste, Auto-Kampf, Zaehler).
'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');
const { start, PROJ } = require('../karte/renderer.cjs');

const argv = process.argv.slice(2);
const opt = n => { const a = argv.find(x => x.startsWith('--' + n + '=')); return a ? a.slice(n.length + 3) : null; };
const OUT = path.resolve(argv.find(a => !a.startsWith('--')) || path.join(os.tmpdir(), 'owrpg-seitentest'));
const HTML = opt('html') ? path.resolve(opt('html')) : null;
const NUR = opt('nur') ? new Set(opt('nur').split(',')) : HTML ? new Set(['T1', 'T3']) : null;
const laeuft = t => !NUR || NUR.has(t);
// stumm: Master-Lautstaerke 0 und der Master-Gain-Knoten mit 0 angelegt bzw. auf 0 gesetzt (Wert oder geplanter Wert)
const STUMM = 'AudioManager.masterVolume === 0 && WebAudio._masterVolume === 0 && (!WebAudio._masterGainNode || WebAudio._masterGainNode.gain.value === 0)';
const STUMM_INFO = '({ master: AudioManager.masterVolume, intern: WebAudio._masterVolume, gain: WebAudio._masterGainNode ? WebAudio._masterGainNode.gain.value : null, kontext: WebAudio._context ? WebAudio._context.state : null })';
const ALTSTAND = opt('altstand') ? path.resolve(opt('altstand')) : null;
fs.mkdirSync(OUT, { recursive: true });

// ---------- Daten von der Platte (Erwartungswerte) ----------
const D = f => JSON.parse(fs.readFileSync(path.join(PROJ, 'data', f), 'utf8'));
const troops = D('Troops.json'), enemies = D('Enemies.json'), actors = D('Actors.json'), sys = D('System.json');
const animations = D('Animations.json'), skills = D('Skills.json'), items = D('Items.json'), weapons = D('Weapons.json');
const GRUPPEN_ALLE = troops.filter(Boolean).map(t => t.id);
const GRUPPEN = opt('gruppen') ? opt('gruppen').split(',').map(Number) : HTML ? [1, 18, 52, 65, 67] : GRUPPEN_ALLE;
// Figurenbereiche (Ruhe und 48 px vorgetreten), wie seite.mjs / check_seite.mjs
const FIG = [0, 1, 2, 3].map(i => ({ x0: 520 + 32 * i, x1: 632 + 32 * i, y0: 216 + 48 * i, y1: 280 + 48 * i }));
// Kampfhintergrund je Gruppe wie im Spiel: Welt-Gegner nach Region (WeltKampfhintergrund.js), Dungeons nach ihrer Karte
function hintergruende() {
  const quelle = fs.readFileSync(path.join(PROJ, 'js/plugins/WeltKampfhintergrund.js'), 'utf8');
  const proRegion = {}; for (const m of quelle.matchAll(/(\d+): \['(\w+)', '(\w+)'\]/g)) proRegion[+m[1]] = [m[2], m[3]];
  const infos = D('MapInfos.json'), bb = {};
  for (const mi of infos) if (mi) {
    const m = D(`Map${String(mi.id).padStart(3, '0')}.json`), welt = /<Welt:/.test(m.note || '');
    for (const e of m.events) if (e) for (const p of e.pages) for (const c of p.list) if (c.code === 301 && c.parameters[0] === 0 && !bb[c.parameters[1]]) {
      const r = m.data[(5 * m.height + e.y) * m.width + e.x];
      bb[c.parameters[1]] = welt ? (proRegion[r] || ['Grassland', 'Grassland']) : m.specifyBattleback ? [m.battleback1Name, m.battleback2Name] : ['', ''];
    }
  }
  return bb;
}
const BB = hintergruende();
// Bildschirm-Animationen (Position 3), die eine Faehigkeit, ein Gegenstand oder eine Waffe nutzt, mit Wirkungsbereich des ersten Nutzers
const benutzt = new Map();
for (const [liste, art] of [[skills, 'F'], [items, 'G'], [weapons, 'W']]) for (const x of liste) if (x && x.name && x.animationId > 0 && !benutzt.has(x.animationId)) benutzt.set(x.animationId, { scope: art === 'W' ? 1 : x.scope, von: art + x.id + ' ' + x.name });
const ANIM3 = [...benutzt.keys()].filter(id => animations[id] && animations[id].position === 3).sort((a, b) => a - b);
const ANIM_ALLE = [...benutzt.keys()].sort((a, b) => a - b);

// ---------- Ergebnisse ----------
const ergebnisse = [], bilder = [];
function pruefe(name, ok, detail) {
  ergebnisse.push({ name, ok: !!ok, detail: detail === undefined ? '' : detail });
  console.log((ok ? 'ok    ' : 'FEHLER') + ' ' + name + (detail !== undefined && detail !== '' ? ': ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 400) : ''));
}

(async () => {
  const t0 = Date.now();
  const r = await start({ port: +process.env.SEITE_PORT || 8473, cdp: +process.env.SEITE_CDP || 9353 });
  const { ev, send, sleep, errors } = r;
  const J = async expr => JSON.parse(await ev(`JSON.stringify(${expr})`));
  const warte = async (expr, ms = 20000, takt = 50) => {
    const bis = Date.now() + ms;
    while (Date.now() < bis) { try { if (await ev(expr)) return true; } catch (e) { /* Szene im Wechsel */ } await sleep(takt); }
    throw new Error('Zeitueberschreitung beim Warten auf: ' + expr.slice(0, 160));
  };
  const bild = async (name, titel) => {
    const x = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUT, name), Buffer.from(x.result.data, 'base64'));
    bilder.push({ name, titel: titel || name });
  };
  const frames = async n => ev(`new Promise(function(res){ var k = ${n}; (function f(){ if (--k <= 0) res(true); else requestAnimationFrame(f); })(); })`);
  try {
    // ---------- Spiel laden, sofort stumm ----------
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `
      window.__fehler = []; window.__ladefehler = [];
      (function(){ var ce = console.error; console.error = function() { try { window.__fehler.push(Array.prototype.map.call(arguments, function(a){ return a && a.stack ? a.stack : String(a); }).join(' ')); } catch (e) {} return ce.apply(console, arguments); }; })();
      window.addEventListener('error', function(e) { window.__fehler.push('error: ' + e.message); });
      (function() { var C = window.AudioContext || window.webkitAudioContext; if (C) { var cg = C.prototype.createGain; C.prototype.createGain = function() { if (window.WebAudio && !WebAudio._masterGainNode) WebAudio._masterVolume = 0; return cg.apply(this, arguments); }; } })();
      (function stumm() { if (window.AudioManager && window.WebAudio && window.Graphics) { AudioManager.masterVolume = 0; if (WebAudio._masterGainNode) WebAudio._masterGainNode.gain.value = 0; } if (!window.__stummFertig) setTimeout(stumm, 5); })();
      (function ladehaken() { if (window.Graphics && Graphics.printLoadingError && !Graphics.__seite) { Graphics.__seite = true; var pl = Graphics.printLoadingError; Graphics.printLoadingError = function(url) { window.__ladefehler.push(String(url)); return pl.apply(this, arguments); }; return; } setTimeout(ladehaken, 5); })();` });
    await send('Emulation.setDeviceMetricsOverride', { width: 816, height: 624, deviceScaleFactor: 1, mobile: false });
    errors.length = 0;   // Ausnahmen der Hilfsseite des Kartenrenderers (ohne pixi-picture) zaehlen nicht, nur das Spiel
    await send('Page.navigate', { url: HTML ? 'file:///' + HTML.split(path.sep).join('/') : `http://127.0.0.1:${r.port}/index.html` });
    await warte('!!(window.SceneManager && SceneManager._scene && SceneManager._scene.constructor === Scene_Title && SceneManager._sceneStarted)', 90000, 100);
    await ev('AudioManager.masterVolume = 0; if (WebAudio._masterGainNode) WebAudio._masterGainNode.gain.value = 0; window.__stummFertig = true; true');
    pruefe('T8 stumm am Anfang (Master-Lautstaerke und Master-Gain 0)', await ev(STUMM), await J(STUMM_INFO));
    pruefe('T1 logische Kampfaufloesung 816x624 (Aufstellung gilt dafuer, Spezifikation 1.6)', await ev('Graphics.boxWidth === 816 && Graphics.boxHeight === 624'), await ev('Graphics.boxWidth + "x" + Graphics.boxHeight'));

    // ---------- Testhaken (keine Datenaenderung) ----------
    await ev(`(function(){
      Game_Map.prototype.setupStartingEvent = function(){ return false; };      // keine stoerenden Ereignisse im Test
      window.__bb = null;                                                         // Kampfhintergrund je Gruppe wie im Spiel
      var b1 = Spriteset_Battle.prototype.battleback1Name, b2 = Spriteset_Battle.prototype.battleback2Name;
      Spriteset_Battle.prototype.battleback1Name = function(){ return window.__bb ? window.__bb[0] : b1.call(this); };
      Spriteset_Battle.prototype.battleback2Name = function(){ return window.__bb ? window.__bb[1] : b2.call(this); };
      window.__auto = false; var iab = Game_Actor.prototype.isAutoBattle;       // Auto-Kampf wie im Autopiloten (wt_auto.js)
      Game_Actor.prototype.isAutoBattle = function(){ return window.__auto ? true : iab.call(this); };
      window.__ok = 0; window.__okAn = false; window.__bilder = 0; window.__halt = null;   // OK-Taste, wenn eine Kampfnachricht wartet (__halt: vorher anhalten)
      var iu = Input.update; Input.update = function(){ iu.call(this); if (window.__ok > 0 && --window.__ok === 0) Input._currentState.ok = false; };
      window.__k = null;                                                          // Kampfprotokoll: Posen, Waffen, Animationen, Ausgang
      var sbu = Scene_Battle.prototype.update; Scene_Battle.prototype.update = function(){ sbu.call(this); window.__bilder++;
        if (window.__okAn && !(window.__halt && window.__halt()) && $gameMessage.isBusy() && this._messageWindow.pause && window.__ok === 0) { Input._currentState.ok = true; window.__ok = 3; }
        var k = window.__k, set = this._spriteset; if (!k || !set) return;
        set._battleField.children.forEach(function(s){
          if (!(s instanceof Sprite_Animation) || !s._weltSeite || s.__gezaehlt || s._duplicated) return;
          s.__gezaehlt = true; var figur = s._target && s._target.parent instanceof Sprite_Actor;
          k.seite.push({ id: s._animation.id, x: Math.round(s.x), y: Math.round(s.y), ziel: figur ? 'gruppe' : 'gegner' });
        });
        if (window.__bilder > 30) set._actorSprites.forEach(function(s){ if (s._battler && (!s._mainSprite.bitmap || !s._mainSprite.bitmap.isReady() || !s._mainSprite.bitmap.width)) k.ohneBild++; });
      };
      var sm = Sprite_Actor.prototype.startMotion; Sprite_Actor.prototype.startMotion = function(t){ var k = window.__k; if (k) k.posen[t] = (k.posen[t] || 0) + 1; if (window.__posenLog && this._actor) window.__posenLog.push([this._actor.name(), t]); return sm.call(this, t); };
      var ws = Sprite_Weapon.prototype.setup; Sprite_Weapon.prototype.setup = function(id){ var k = window.__k; if (k && id) k.waffen[id] = (k.waffen[id] || 0) + 1; if (window.__waffenLog && id && this.parent && this.parent._actor) window.__waffenLog.push([this.parent._actor.name(), id]); return ws.call(this, id); };
      var as = Sprite_Animation.prototype.setup; Sprite_Animation.prototype.setup = function(t, a){ var k = window.__k; if (k && a) k.anims[a.id] = (k.anims[a.id] || 0) + 1; return as.apply(this, arguments); };
      var eb = BattleManager.endBattle; BattleManager.endBattle = function(res){ if (window.__k) window.__k.ende = res; return eb.call(this, res); };
      // Pruefhilfen
      window.__quelle = function(bitmap, ordner, name) {                        // 'datei' oder Art des eingebetteten Bilds, sonst null
        if (!bitmap) return null;
        var p = 'img/' + ordner + '/' + name + '.png', e = window.__EMBED && (__EMBED.img[p] || __EMBED.img['img/' + ordner + '/' + encodeURIComponent(name) + '.png']);
        if (e) return bitmap._url === e ? e.slice(5, e.indexOf(';')) : null;
        return bitmap._url === p ? 'datei' : null;
      };
      window.__kampfInfo = function() {
        var set = SceneManager._scene._spriteset;
        return {
          seite: $gameSystem.isSideView(), troop: $gameTroop._troopId,
          gegner: set._enemySprites.map(function(s){ var b = s.bitmap, e = s._battler; return { name: e.name(), idx: e.index(), bild: e.battlerName(), quelle: __quelle(b, 'sv_enemies', e.battlerName()),
            bereit: !!(b && b.isReady()), w: b ? b.width : 0, h: b ? b.height : 0, x: s.x, y: s.y, sichtbar: s.visible && s.opacity > 0 && !e.isHidden() }; }),
          figuren: set._actorSprites.filter(function(s){ return s._battler; }).map(function(s){ var b = s._mainSprite.bitmap, a = s._battler; return { name: a.name(), bild: a.battlerName(),
            quelle: __quelle(b, 'sv_actors', a.battlerName()), bereit: !!(b && b.isReady()), w: b ? b.width : 0, h: b ? b.height : 0, x: s.x, y: s.y, hx: s._homeX, hy: s._homeY,
            sichtbar: s.visible && s._mainSprite.visible && s.opacity > 0, bewegt: s.isMoving(), schatten: !!(s._shadowSprite && s._shadowSprite.bitmap && s._shadowSprite.bitmap.isReady()) }; })
        };
      };
      // Sichtbarkeit nach Pixeln (deckende Pixel, die kein vorderer Gegner verdeckt; MV 1.6 legt die Leinwand beim Zugriff auf _context an)
      window.__sichtbar = function() {
        var f = SceneManager._scene._spriteset._battleField;
        var info = f.children.filter(function(c){ return c instanceof Sprite_Enemy && c._battler && !c._battler.isHidden(); })   // Zeichenreihenfolge
          .map(function(s){ var b = s.bitmap, w = b.width, h = b.height; return { s: s, w: w, h: h, x0: s.x - w / 2, y0: s.y - h, a: b._context.getImageData(0, 0, w, h).data }; });
        var deckt = function(o, x, y){ var lx = Math.floor(x - o.x0), ly = Math.floor(y - o.y0); return lx >= 0 && ly >= 0 && lx < o.w && ly < o.h && o.a[(ly * o.w + lx) * 4 + 3] > 16; };
        return info.map(function(q, i){ var n = 0, frei = 0;
          for (var ly = 0; ly < q.h; ly += 2) for (var lx = 0; lx < q.w; lx += 2) { if (q.a[(ly * q.w + lx) * 4 + 3] <= 16) continue; n++;
            if (!info.slice(i + 1).some(function(o){ return deckt(o, q.x0 + lx, q.y0 + ly); })) frei++; }
          return { name: q.s._battler.name(), anteil: n ? frei / n : 1 }; });
      };
      return true; })()`);

    // Spielstart auf der Karte mit Gruppe; Party: Jorin + angegebene Figuren
    const neuesSpiel = async (party, stufe) => {
      await ev(`(function(){ DataManager.setupNewGame(); ${JSON.stringify(party)}.forEach(function(id){ $gameParty.addActor(id); }); $gameSwitches.setValue(16, true);
        $gameParty.members().forEach(function(a){ a.changeLevel(${stufe}, false); a.recoverAll(); }); SceneManager.goto(Scene_Map); return true; })()`);
      await warte('SceneManager._scene instanceof Scene_Map && SceneManager._sceneStarted && $gameMap.mapId() > 0 && !$gamePlayer.isTransferring()', 30000);
      await sleep(300);
    };
    // Kampf starten und an der Startnachricht anhalten; zwischen zwei Gruppen die alte Szene markieren, sonst bleibt goto
    // haengen, solange das Kampffenster eine Nachricht zeigt
    const kampf = async (id, erster) => {
      await ev(`(function(){ var s = SceneManager._scene; s.__alt = true; window.__bb = ${JSON.stringify(BB[id] || null)};
        if (s._messageWindow && $gameMessage.isBusy()) s._messageWindow.terminateMessage();
        BattleManager.setup(${id}, true, false); SceneManager.${erster ? 'push' : 'goto'}(Scene_Battle); return true; })()`);
      await warte(`!SceneManager._scene.__alt && SceneManager._scene instanceof Scene_Battle && SceneManager._sceneStarted
        && $gameTroop._troopId === ${id} && ImageManager.isReady() && $gameMessage.isBusy() && SceneManager._scene._messageWindow.pause
        && SceneManager._scene._spriteset._actorSprites.every(function(s){ return !s._battler || !s.isMoving(); })`, 30000);
      await frames(3);
    };
    const zurKarte = async () => {
      await ev(`(function(){ var s = SceneManager._scene; s.__alt = true; if (s._messageWindow && $gameMessage.isBusy()) s._messageWindow.terminateMessage();
        $gameParty.onBattleEnd(); $gameTroop.onBattleEnd(); BattleManager._phase = null; window.__bb = null;
        var st = SceneManager._stack; if (st.length && st[st.length - 1] === Scene_Map) SceneManager.pop(); else SceneManager.goto(Scene_Map); return true; })()`);
      await warte('!SceneManager._scene.__alt && SceneManager._scene instanceof Scene_Map && SceneManager._sceneStarted', 30000);
    };
    const bildpruefung = (a, db) => a.characterName === db.characterName && a.characterIndex === db.characterIndex && a.faceName === db.faceName && a.faceIndex === db.faceIndex && a.battlerName === db.battlerName;
    const figurenBilder = () => J(`$gameActors._data.filter(Boolean).map(function(a){ return { id: a.actorId(), characterName: a.characterName(), characterIndex: a.characterIndex(), faceName: a.faceName(), faceIndex: a.faceIndex(), battlerName: a.battlerName() }; })`);

    // ---------- T1 Daten im Spiel ----------
    if (laeuft('T1')) {
      const d = await J(`({ seite: $gameSystem.isSideView(), bilder: $dataActors.filter(Boolean).map(function(a){ return a.battlerName; }),
        fenn: [$dataActors[5].characterName, $dataActors[5].characterIndex, $dataActors[5].faceName, $dataActors[5].faceIndex],
        motions: $dataSystem.attackMotions.map(function(m){ return [m.type, m.weaponImageId]; }), g52: $dataTroops[52].members.map(function(m){ return m.enemyId; }),
        plugin: !!PluginManager._scripts && PluginManager._scripts.indexOf('WeltSeitenansicht') >= 0, msv: PluginManager._scripts.indexOf('SimpleMsgSideView') >= 0 })`);
      pruefe('T1 Seitenansicht an ($gameSystem.isSideView())', d.seite === true);
      pruefe('T1 Kampfbilder Jorin, Selva, Brakka, Mira, Fenn', JSON.stringify(d.bilder) === JSON.stringify(['Actor1_5', 'Actor3_8', 'Actor1_3', 'Actor2_4', 'Actor3_7']), d.bilder.join(' '));
      pruefe('T1 Fenn: Laufbild und Gesicht Actor3/6', JSON.stringify(d.fenn) === JSON.stringify(['Actor3', 6, 'Actor3', 6]), d.fenn.join('/'));
      pruefe('T1 Angriffsbewegungen je Waffentyp', JSON.stringify(d.motions) === JSON.stringify([[0, 0], [1, 1], [1, 2], [1, 6], [0, 11]]), JSON.stringify(d.motions));
      pruefe('T1 Gruppe 52 = Wurzeltroll + Waldspinne [34, 7]', JSON.stringify(d.g52) === '[34,7]', JSON.stringify(d.g52));
      pruefe('T1 Plugin WeltSeitenansicht geladen, SimpleMsgSideView aus', d.plugin && !d.msv);
    }

    // ---------- T2 Alte Spielstaende ----------
    if (laeuft('T2')) {
      const db = actors.filter(Boolean).map(a => ({ id: a.id, characterName: a.characterName, characterIndex: a.characterIndex, faceName: a.faceName, faceIndex: a.faceIndex, battlerName: a.battlerName }));
      // jede angelegte Figur hat die Bilder der Datenbank (n: so viele Figuren muessen angelegt sein)
      const alleWieDb = (liste, n = 1) => liste.length >= n && liste.every(a => { const d = db.find(x => x.id === a.id); return d && bildpruefung(a, d); });
      // (a) echter Weg: Stand wie v0.1 (leere Kampfbilder, Fenn mit altem Aussehen) speichern und laden
      await ev(`(function(){ DataManager.setupNewGame(); [5, 2, 3, 4].forEach(function(id){ $gameParty.addActor(id); });
        $gameParty.members().forEach(function(a){ a._battlerName = ''; if (a.actorId() === 5) { a._characterIndex = 2; a._faceIndex = 2; } });
        $gameSystem.onBeforeSave(); return DataManager.saveGame(1); })()`);
      const vorher = await J(`JsonEx.parse(StorageManager.load(1)).actors._data.filter(Boolean).map(function(a){ return a._battlerName + '|' + a._characterName + '/' + a._characterIndex; })`);
      await ev('DataManager.setupNewGame(); DataManager.loadGame(1)');
      const a = await figurenBilder(), spieler = await J('[$gamePlayer.characterName(), $gamePlayer.characterIndex()]');
      pruefe('T2a gespeicherter Stand hat leere Kampfbilder und Fenn als Actor3/2 (wie v0.1)', vorher.every(x => x.startsWith('|')) && vorher.includes('|Actor3/2'), vorher.join(' '));
      pruefe('T2a nach DataManager.loadGame: alle Bilder aus der Datenbank, Spielfigur Actor1/4', alleWieDb(a, 5) && spieler[0] === 'Actor1' && spieler[1] === 4, { figuren: a.map(x => x.battlerName + ' ' + x.characterName + '/' + x.characterIndex), spieler });
      // (b) Ladeweg des Walkthroughs (Kapitelstaende)
      await ev(`(function(){ var json = StorageManager.load(1); DataManager.createGameObjects(); DataManager.extractSaveContents(JsonEx.parse(json)); $gameSystem.onAfterLoad(); return true; })()`);
      const b = await figurenBilder();
      pruefe('T2b Ladeweg des Walkthroughs (extractSaveContents): alle Bilder aus der Datenbank', alleWieDb(b, 5), b.map(x => x.battlerName + ' ' + x.characterName + '/' + x.characterIndex).join(' '));
      // (c) Kampf danach
      await ev('SceneManager.goto(Scene_Map); true');
      await warte('SceneManager._scene instanceof Scene_Map && SceneManager._sceneStarted && $gameMap.mapId() > 0 && !$gamePlayer.isTransferring()', 30000);
      await kampf(1, true);
      const k = await J('__kampfInfo()');
      pruefe('T2c Kampf nach dem Laden: 4 Figuren mit Kampfbild aus img/sv_actors (576x384), sichtbar', k.figuren.length === 4 && k.figuren.every(f => f.quelle && f.bereit && f.w === 576 && f.h === 384 && f.sichtbar), k.figuren.map(f => `${f.name} ${f.bild} ${f.quelle} ${f.w}x${f.h} ${f.sichtbar ? 'sichtbar' : 'UNSICHTBAR'}`).join(' | '));
      await bild('t2_alter_stand_kampf.png', 'T2c Kampf nach dem Laden eines Stands wie v0.1');
      await zurKarte();
      // (d) echter Spielstand eines aelteren Stands ueber Scene_Load (Datei aus localStorage des alten Spiels)
      if (ALTSTAND) {
        const alt = JSON.parse(fs.readFileSync(ALTSTAND, 'utf8'));
        for (const st of alt.staende) {
          await ev(`(function(){ localStorage.setItem('RPG Global', ${JSON.stringify(alt.global)}); localStorage.setItem('RPG File' + ${st.slot}, ${JSON.stringify(st.file)}); SceneManager.goto(Scene_Title); return true; })()`);
          await warte('SceneManager._scene instanceof Scene_Title && SceneManager._sceneStarted', 20000);
          await ev('SceneManager.push(Scene_Load); true');
          await warte('SceneManager._scene instanceof Scene_Load && SceneManager._sceneStarted && SceneManager._scene._listWindow && SceneManager._scene._listWindow.active', 20000);
          const gueltig = await ev(`DataManager.isThisGameFile(${st.slot})`);
          pruefe(`T2d alter Stand "${st.name}": im Ladebildschirm gueltig (Titel und Spiel-ID passen)`, gueltig);
          if (!gueltig) continue;
          await ev(`(function(){ var s = SceneManager._scene; s._listWindow.select(${st.slot - 1}); s.onSavefileOk(); return true; })()`);
          await warte('SceneManager._scene instanceof Scene_Map && SceneManager._sceneStarted && $gameMap.mapId() > 0 && !$gamePlayer.isTransferring()', 30000);
          await sleep(1500);
          const f = await figurenBilder(), sp = await J('{ map: $gameMap.mapId(), x: $gamePlayer.x, y: $gamePlayer.y, bild: $gamePlayer.characterName() + "/" + $gamePlayer.characterIndex(), frei: [2,4,6,8].some(function(d){ return $gamePlayer.canPass($gamePlayer.x, $gamePlayer.y, d); }), party: $gameParty.members().map(function(a){ return a.name(); }) }');
          pruefe(`T2d alter Stand "${st.name}": nach Scene_Load alle Bilder aus der Datenbank, Spieler steht frei`, alleWieDb(f, sp.party.length) && sp.frei, { spieler: sp, figuren: f.map(x => x.battlerName + ' ' + x.characterName + '/' + x.characterIndex) });
          if (st.fennKarte) {
            const fe = await J(`(function(){ var e = $gameMap.events().filter(function(e){ return e.event().name === 'Fenn'; })[0]; return e ? [e.characterName(), e.characterIndex(), e._erased] : null; })()`);
            pruefe(`T2d alter Stand "${st.name}": Fenn in der Oase zeigt das neue Aussehen`, fe && fe[0] === 'Actor3' && fe[1] === 6, fe);
            await bild(`t2_altstand_${st.slot}_karte.png`, `T2d alter Stand ${st.name}: Karte nach dem Laden`);
          }
          await kampf(1, true);
          const k2 = await J('__kampfInfo()');
          pruefe(`T2d alter Stand "${st.name}": Kampf mit sichtbaren Figuren (${k2.figuren.length})`, k2.figuren.length > 0 && k2.figuren.every(x => x.quelle && x.bereit && x.w === 576 && x.sichtbar), k2.figuren.map(x => `${x.name} ${x.bild}`).join(' | '));
          await bild(`t2_altstand_${st.slot}_kampf.png`, `T2d alter Stand ${st.name}: Kampf`);
          await zurKarte();
        }
      }
    }

    // ---------- Spielstand fuer T3-T6 ----------
    await neuesSpiel([5, 2, 3, 4], 40);

    // ---------- T3 Aufstellung aller Gruppen ----------
    if (laeuft('T3')) {
      let erster = true; const fehlerT3 = []; const sicht = {};
      for (const id of GRUPPEN) {
        await kampf(id, erster); erster = false;
        const k = await J('__kampfInfo()'), t = troops[id], probleme = [];
        if (!k.seite) probleme.push('Seitenansicht aus');
        if (k.gegner.length !== t.members.length) probleme.push(`${k.gegner.length} Gegnerbilder statt ${t.members.length}`);
        // Gegner: Bild aus sv_enemies, geladen, an der Position der Gruppe
        const rect = [];
        k.gegner.forEach(g => {
          const mm = t.members[g.idx], m = mm && enemies[mm.enemyId].battlerName === g.bild && mm.x === g.x && mm.y === g.y;
          if (!g.quelle) probleme.push(`${g.name}: Bild nicht aus img/sv_enemies/${g.bild}.png`);
          if (!g.bereit || !(g.w > 0)) probleme.push(`${g.name}: Bild nicht geladen`);
          if (!m) probleme.push(`${g.name}: Position ${g.x}/${g.y} nicht wie in $dataTroops`);
          if (!g.sichtbar) probleme.push(`${g.name}: unsichtbar`);
          rect.push({ n: g.name, x0: g.x - g.w / 2, x1: g.x + g.w / 2, y0: g.y - g.h, y1: g.y });
        });
        for (const q of rect) {
          if (q.x0 < 0 || q.y0 < 0 || q.x1 > 816 || q.y1 > 444) probleme.push(`${q.n} ragt aus dem Bild oder ins Statusfenster`);
          if (FIG.some(a => q.x0 < a.x1 && q.x1 > a.x0 && q.y0 < a.y1 && q.y1 > a.y0)) probleme.push(`${q.n} ueberdeckt einen Figurenbereich`);
        }
        // Figuren: Bild aus sv_actors 576x384, sichtbar, an ihrem Platz
        if (k.figuren.length !== 4) probleme.push(`${k.figuren.length} Figuren statt 4`);
        k.figuren.forEach(f => {
          if (!f.quelle || !f.bereit || f.w !== 576 || f.h !== 384) probleme.push(`${f.name}: Kampfbild ${f.bild} fehlt oder falsche Groesse (${f.w}x${f.h})`);
          if (!f.sichtbar) probleme.push(`${f.name}: unsichtbar`);
          if (f.x !== f.hx || f.y !== f.hy) probleme.push(`${f.name}: steht bei ${f.x}/${f.y} statt ${f.hx}/${f.hy}`);
          if (!f.schatten) probleme.push(`${f.name}: kein Schatten`);
        });
        // Sichtbarkeit nach Pixeln
        const s = await J('__sichtbar()');
        sicht[id] = s.map(x => `${x.name} ${Math.round(100 * x.anteil)} %`).join(', ');
        for (const x of s) if (x.anteil < 0.7) probleme.push(`${x.name} nur zu ${Math.round(100 * x.anteil)} % sichtbar`);
        await bild(`g${id}_ruhe.png`, `Gruppe ${id}: ${t.name} (${(BB[id] || ['Standard']).filter(Boolean).join('/') || 'Standard'})`);
        // schlimmster Fall: alle Figuren gleichzeitig vorgetreten (im Spiel tritt immer nur eine vor)
        await ev(`(function(){ window.__utp = Sprite_Actor.prototype.updateTargetPosition; Sprite_Actor.prototype.updateTargetPosition = function(){};
          SceneManager._scene._spriteset._actorSprites.forEach(function(s){ s._offsetX = -48; s._targetOffsetX = -48; s._movementDuration = 0; }); return true; })()`);
        await frames(3);
        await bild(`g${id}_vor.png`, `Gruppe ${id}: alle Figuren vorgetreten`);
        await ev(`(function(){ Sprite_Actor.prototype.updateTargetPosition = window.__utp; SceneManager._scene._spriteset._actorSprites.forEach(function(s){ s._offsetX = 0; s._targetOffsetX = 0; s._movementDuration = 0; }); return true; })()`);
        if (probleme.length) fehlerT3.push(`Gruppe ${id}: ${probleme.join('; ')}`);
      }
      await zurKarte();
      pruefe(`T3 Aufstellung, Bilder und Sichtbarkeit in ${GRUPPEN.length} Gruppen`, fehlerT3.length === 0, fehlerT3.length ? fehlerT3.join(' || ') : `alle ${GRUPPEN.length} ok`);
      fs.writeFileSync(path.join(OUT, 'sichtbarkeit.txt'), Object.entries(sicht).map(([id, s]) => `Gruppe ${id}: ${s}`).join('\n'));
      const unter96 = Object.entries(sicht).filter(([, s]) => /\b([0-8]?\d|9[0-5]) %/.test(s)).map(([id, s]) => `${id}: ${s}`);
      if (unter96.length) console.log('       Sichtbarkeit unter 96 %:', unter96.join(' | '));
    }

    // ---------- T4 Bildschirm-Animationen ----------
    if (laeuft('T4')) {
      await kampf(14, true);
      const liste = [], fehlerT4 = [];
      const zieleVon = scope => scope >= 1 && scope <= 6 ? 'gegner' : scope >= 7 && scope <= 10 ? 'gruppe' : 'anwender';
      const spiele = async (id, ziel) => {
        await ev(`(function(){ SceneManager._scene._spriteset._battleField.children.forEach(function(s){ if (s instanceof Sprite_Animation) s._duration = 0; }); return true; })()`);
        await frames(3);
        await ev(`(function(){ var z = ${JSON.stringify(ziel)} === 'gegner' ? $gameTroop.aliveMembers() : ${JSON.stringify(ziel)} === 'gruppe' ? $gameParty.battleMembers() : [$gameParty.leader()];
          z.forEach(function(b){ b.startAnimation(${id}, false, 0); }); return true; })()`);
        await ev(`new Promise(function(res){ var k = 0; (function f(){ var set = SceneManager._scene._spriteset;
          var da = set._battleField.children.some(function(s){ return s instanceof Sprite_Animation && s._animation && s._animation.id === ${id} && s.isReady() && s._cellSprites.some(function(c){ return c.visible && c.bitmap; }); });
          if (da || ++k > 120) res(da); else requestAnimationFrame(f); })(); })`);
        return J(`(function(){ var set = SceneManager._scene._spriteset, alle = set._battleField.children.filter(function(s){ return s instanceof Sprite_Animation && s._animation && s._animation.id === ${id}; });
          var mitZellen = alle.filter(function(s){ return !s._duplicated && s.isReady() && s._cellSprites.some(function(c){ return c.visible && c.bitmap; }); });
          var g = set._enemySprites.filter(function(s){ return s._battler.isAlive(); }).map(function(s){ return s.x; });
          return { anzahl: alle.length, mitZellen: mitZellen.length, seite: mitZellen.map(function(s){ return !!s._weltSeite; }), x: mitZellen.map(function(s){ return Math.round(s.x); }), y: mitZellen.map(function(s){ return Math.round(s.y); }),
            bereit: alle.every(function(s){ return s.isReady(); }), gegnerX: g }; })()`);
      };
      for (const id of ANIM3) {
        const ziel = zieleVon(benutzt.get(id).scope);
        const e = await spiele(id, ziel);
        const ok = e.mitZellen === 1 && e.seite[0] === true && e.bereit && (ziel === 'gegner' ? e.x[0] < 520 : e.x[0] >= 560);
        liste.push(`${id} ${animations[id].name} (${benutzt.get(id).von}) -> ${ziel}: x ${e.x[0]}, y ${e.y[0]}${ok ? '' : ' FEHLER ' + JSON.stringify(e)}`);
        if (!ok) fehlerT4.push(`${id}: ${JSON.stringify(e)}`);
        await sleep(350);
        await bild(`anim_${id}.png`, `Animation ${id} ${animations[id].name} ueber ${ziel === 'gegner' ? 'den Gegnern' : 'der Gruppe'}`);
      }
      pruefe(`T4 ${ANIM3.length} Bildschirm-Animationen ueber der getroffenen Seite (Soll 13)`, fehlerT4.length === 0 && ANIM3.length === 13, liste.join(' | '));
      const g = await spiele(1, 'gegner');
      pruefe('T4 Gegenprobe: Animation 1 (nicht "Bildschirm") sitzt am Gegner', g.mitZellen >= 1 && !g.seite.some(Boolean) && g.gegnerX.includes(g.x[0]), g);
      // T4b alle benutzten Animationen spielen und laden in der Seitenansicht (Ziel nach Wirkungsbereich)
      const fehlerT4b = [];
      for (const id of ANIM_ALLE) {
        const e = await spiele(id, zieleVon(benutzt.get(id).scope));
        if (!(e.anzahl >= 1 && e.mitZellen >= 1 && e.bereit)) fehlerT4b.push(`${id} ${animations[id].name}: ${JSON.stringify(e)}`);
      }
      pruefe(`T4b alle ${ANIM_ALLE.length} benutzten Animationen laden und spielen in der Seitenansicht`, fehlerT4b.length === 0, fehlerT4b.join(' | ') || ANIM_ALLE.join(' '));
      await zurKarte();
    }

    // ---------- T5 Waffen und Posen ----------
    if (laeuft('T5')) {
      const soll = { Jorin: [2, 'swing'], Fenn: [1, 'swing'], Selva: [6, 'swing'], Mira: [6, 'swing'], Brakka: [11, 'thrust'] };
      const gesehen = {};
      for (const party of [[1, 5, 2, 3], [1, 4, 2, 3]]) {
        await ev(`(function(){ $gameParty._actors = ${JSON.stringify(party)}; $gamePlayer.refresh(); return true; })()`);
        await kampf(1, true);
        await ev('window.__waffenLog = []; window.__posenLog = []; $gameParty.battleMembers().forEach(function(a){ a.performAttack(); }); true');
        await frames(8);
        const w = await J('window.__waffenLog'), p = await J('window.__posenLog');
        for (const [n, id] of w) (gesehen[n] ||= {}).waffe = id;
        for (const [n, t] of p) if (t === 'swing' || t === 'thrust' || t === 'missile') (gesehen[n] ||= {}).bewegung = t;
        await bild(`waffen_${party.join('')}.png`, `Angriff mit Waffen: ${party.map(i => actors[i].name).join(', ')}`);
        await ev('window.__waffenLog = null; window.__posenLog = null; true');
        await zurKarte();
      }
      const abw = Object.entries(soll).filter(([n, [w, b]]) => !gesehen[n] || gesehen[n].waffe !== w || gesehen[n].bewegung !== b);
      pruefe('T5 Waffenbild und Angriffsbewegung je Figur (Jorin 2, Fenn 1, Selva 6, Mira 6 Schwung; Brakka 11 Stoss)', abw.length === 0, JSON.stringify(gesehen));
      // Posen: kampfunfaehig liegt, Schlaf schlaeft mit Symbol 7, Gift "abnormal" mit Symbol 1
      await ev(`(function(){ $gameParty._actors = [1, 5, 2, 3, 4]; $gamePlayer.refresh(); return true; })()`);
      await kampf(1, true);
      await ev(`(function(){ var m = $gameParty.battleMembers(); m[1].addState(1); m[2].addState(10); m[3].addState(4); m.forEach(function(a){ a.requestMotionRefresh(); }); return true; })()`);
      await frames(20);
      const posen = await J(`SceneManager._scene._spriteset._actorSprites.filter(function(s){ return s._battler; }).map(function(s){
        var name = Object.keys(Sprite_Actor.MOTIONS).filter(function(k){ return Sprite_Actor.MOTIONS[k] === s._motion; })[0];
        return [s._battler.name(), name, s._stateSprite ? s._stateSprite._overlayIndex : -1]; })`);
      const pz = Object.fromEntries(posen.map(([n, m, o]) => [n, [m, o]]));
      pruefe('T5 Posen: Fenn liegt (dead), Selva schlaeft (sleep, Symbol 7), Brakka vergiftet (abnormal, Symbol 1)',
        pz.Fenn?.[0] === 'dead' && pz.Selva?.[0] === 'sleep' && pz.Selva?.[1] === 7 && pz.Brakka?.[0] === 'abnormal' && pz.Brakka?.[1] === 1, JSON.stringify(pz));
      await bild('posen.png', 'Posen: Fenn kampfunfaehig, Selva schlaeft, Brakka vergiftet');
      await ev('$gameParty.battleMembers().forEach(function(a){ a.removeState(1); a.removeState(10); a.removeState(4); a.recoverAll(); }); true');
      await zurKarte();
    }

    // ---------- T6 Ganze Kaempfe: Sieg in allen Gruppen, Flucht, Niederlage ----------
    if (laeuft('T6')) {
      const TEMPO = 6;   // wie der Walkthrough-Schnelltest (dort 4-fach): mehrere Spielbilder je Bildschirmbild
      const ganz = async (id, party, stufe, kannFliehen, kannVerlieren, vorher) => {
        await ev(`(function(){ $gameParty._actors = ${JSON.stringify(party)}; $gameParty.members().forEach(function(a){ a.changeLevel(${stufe}, false); a.recoverAll(); }); $gamePlayer.refresh(); return true; })()`);
        await ev(`(function(){ window.__k = { posen: {}, waffen: {}, anims: {}, seite: [], ende: null, ohneBild: 0 }; window.__bilder = 0; window.__okAn = true;
          window.__bb = ${JSON.stringify(BB[id] || null)}; SceneManager._deltaTime = 1 / (60 * ${TEMPO});
          BattleManager.setup(${id}, ${kannFliehen}, ${kannVerlieren}); ${vorher || ''} SceneManager.push(Scene_Battle); return true; })()`);
        const tS = Date.now();
        await warte('SceneManager._scene instanceof Scene_Battle', 20000);
        return { tS };
      };
      const ende = async (tS, ziel, maxMs) => {
        try { await warte(ziel, maxMs, 100); } catch (e) { return { zeit: Math.round((Date.now() - tS) / 1000), fertig: false }; }
        const k = await J('window.__k'); const bilderN = await ev('window.__bilder');
        await ev('window.__k = null; window.__okAn = false; SceneManager._deltaTime = 1 / 60; true');
        return { zeit: Math.round((Date.now() - tS) / 1000), fertig: true, k, bilder: bilderN };
      };
      const aufKarte = 'SceneManager._scene instanceof Scene_Map && SceneManager._sceneStarted && !$gameParty.inBattle()';
      // Sieg: alle Gruppen, Auto-Kampf auf Stufe 50; abwechselnd mit Fenn oder Mira
      await ev('window.__auto = true; true');
      const protokoll = [], fehlerT6 = [];
      for (const id of GRUPPEN) {
        const party = id % 2 ? [1, 4, 2, 3, 5] : [1, 5, 2, 3, 4];
        const { tS } = await ganz(id, party, 50, true, true);
        const e = await ende(tS, aufKarte, 7 * 60000);
        const k = e.k || {}, posen = k.posen || {};
        const seiteFalsch = (k.seite || []).filter(s => s.ziel === 'gegner' ? s.x >= 520 : s.x < 560);
        const angriff = ['swing', 'thrust', 'missile', 'skill', 'spell', 'item', 'chant'].some(p => posen[p]);
        const ok = e.fertig && k.ende === 0 && posen.walk > 0 && angriff && posen.victory > 0 && !seiteFalsch.length && !k.ohneBild;
        protokoll.push(`Gruppe ${id} ${troops[id].name}: ${e.fertig ? (k.ende === 0 ? 'Sieg' : k.ende === 1 ? 'Flucht' : k.ende === 2 ? 'Niederlage' : 'Ende ' + k.ende) : 'NICHT FERTIG'} nach ${e.bilder} Bildern (${e.zeit} s); Posen ${Object.entries(posen).map(([p, n]) => p + ' ' + n).join(', ')}; Waffen ${Object.keys(k.waffen || {}).join('/') || '-'}; Animationen ${Object.keys(k.anims || {}).join('/') || '-'}; Bildschirm-Animationen ${(k.seite || []).map(s => s.id + '@' + s.x + ' ' + s.ziel).join(', ') || '-'}`);
        if (!ok) fehlerT6.push(`Gruppe ${id}: ${JSON.stringify({ fertig: e.fertig, ende: k.ende, posen, seiteFalsch, ohneBild: k.ohneBild })}`);
        if (!e.fertig) { await zurKarte(); }
        if ([3, 29, 52, 65, 67].includes(id)) console.log('       ' + protokoll[protokoll.length - 1].slice(0, 300));
      }
      fs.writeFileSync(path.join(OUT, 'kaempfe.txt'), protokoll.join('\n'));
      pruefe(`T6 ganze Kaempfe: Sieg in ${GRUPPEN.length} Gruppen (vortreten, angreifen, Siegespose, Animationen auf der richtigen Seite, je hoechstens 7 min)`, fehlerT6.length === 0, fehlerT6.join(' || ') || `alle ${GRUPPEN.length} Siege, Protokoll kaempfe.txt`);
      // Flucht: Eingabe von Hand (kein Auto-Kampf), Fluchtchance 1; Figuren drehen um und laufen nach rechts hinaus
      await ev('window.__auto = false; true');
      const fluchtGruppen = GRUPPEN.filter(id => [1, 18, 35, 49].includes(id));
      for (const id of fluchtGruppen.length ? fluchtGruppen : [GRUPPEN[0]]) {
        const { tS } = await ganz(id, [1, 5, 2, 3, 4], 30, true, false);
        await warte('BattleManager.isInputting() && SceneManager._scene._partyCommandWindow && SceneManager._scene._partyCommandWindow.active', 30000);
        await ev('window.__halt = function(){ return BattleManager.isEscaped(); }; BattleManager._escapeRatio = 1; SceneManager._scene.commandEscape(); true');
        await warte('BattleManager.isEscaped() && $gameMessage.isBusy() && SceneManager._scene._messageWindow.pause', 30000);
        await ev('SceneManager._deltaTime = 1 / 60; true');
        await frames(12);
        const weg = await J('SceneManager._scene instanceof Scene_Battle ? SceneManager._scene._spriteset._actorSprites.filter(function(s){ return s._battler; }).map(function(s){ return [s._battler.name(), Math.round(s._targetOffsetX), s._motion === Sprite_Actor.MOTIONS.escape]; }) : []');
        await bild(`flucht_g${id}.png`, `Flucht aus Gruppe ${id}`);
        await ev('window.__halt = null; true');
        const e = await ende(tS, aufKarte, 120000);
        const k = e.k || {};
        pruefe(`T6 Flucht aus Gruppe ${id}: Fluchtpose, Figuren laufen nach rechts, zurueck auf der Karte`, e.fertig && k.ende === 1 && (k.posen || {}).escape > 0 && weg.length > 0 && weg.every(w => w[1] >= 300 && w[2]), { ende: k.ende, posen: k.posen, figuren: weg });
      }
      // Niederlage: Stufe 1 mit 1 LP gegen den Endgegner; kann verlieren -> zurueck auf die Karte, sonst Game Over
      await ev('window.__auto = true; true');
      const niederlageGruppe = GRUPPEN.includes(67) ? 67 : GRUPPEN[GRUPPEN.length - 1];
      {
        const { tS } = await ganz(niederlageGruppe, [1, 5, 2, 3, 4], 1, true, true, '$gameParty.members().forEach(function(a){ a.setHp(1); }); window.__halt = function(){ return $gameParty.isAllDead(); };');
        await warte('$gameParty.isAllDead() && $gameMessage.isBusy() && SceneManager._scene._messageWindow.pause', 120000, 50);
        await ev('SceneManager._deltaTime = 1 / 60; true');
        await frames(40);
        const liegen = await J('SceneManager._scene._spriteset._actorSprites.filter(function(s){ return s._battler; }).map(function(s){ return [s._battler.name(), s._motion === Sprite_Actor.MOTIONS.dead]; })');
        await bild(`niederlage_g${niederlageGruppe}.png`, `Niederlage gegen Gruppe ${niederlageGruppe}: gefallene Figuren liegen`);
        await ev('window.__halt = null; true');
        const e = await ende(tS, aufKarte, 180000);
        const k = e.k || {};
        pruefe(`T6 Niederlage (kann verlieren) gegen Gruppe ${niederlageGruppe}: gefallene Figuren liegen, zurueck auf der Karte`, e.fertig && k.ende === 2 && (k.posen || {}).dead > 0 && liegen.length === 4 && liegen.every(x => x[1]), { ende: k.ende, posen: k.posen, liegen, zeit: e.zeit });
      }
      {
        const { tS } = await ganz(niederlageGruppe, [1, 5, 2, 3, 4], 1, true, false, '$gameParty.members().forEach(function(a){ a.setHp(1); });');
        const e = await ende(tS, 'SceneManager._scene instanceof Scene_Gameover && SceneManager._sceneStarted', 180000);
        await sleep(500);
        await bild('gameover.png', 'Niederlage ohne "kann verlieren": Game Over');
        pruefe(`T6 Niederlage (Kampf ohne "kann verlieren") gegen Gruppe ${niederlageGruppe}: Game Over`, e.fertig && (e.k || {}).ende === 2, { ende: (e.k || {}).ende, zeit: e.zeit });
      }
    }

    // ---------- T7 Fehlerfrei, T8 stumm ----------
    const fehler = await J('window.__fehler'), lade = await J('window.__ladefehler');
    const zustand = await J('{ gezeigt: !!Graphics._errorShowed, drucker: Graphics._errorPrinter ? Graphics._errorPrinter.innerHTML.replace(/<[^>]+>/g, " ").trim().slice(0, 200) : "", gestoppt: !!SceneManager._stopped }');
    pruefe('T7 keine Seitenfehler (Ausnahmen, console.error)', errors.length === 0 && fehler.length === 0, [...errors, ...fehler].slice(0, 5).join(' | '));
    pruefe('T7 kein "Failed to load", keine Fehlermeldung, Spiel laeuft', lade.length === 0 && !zustand.gezeigt && !/Failed to load/.test(zustand.drucker) && !zustand.gestoppt, { lade, zustand });
    pruefe('T8 stumm am Ende (Master-Lautstaerke und Master-Gain 0)', await ev(STUMM), await J(STUMM_INFO));
  } catch (e) {
    pruefe('Ablauf ohne Abbruch', false, e.message);
    try { await bild('abbruch.png', 'Bild beim Abbruch'); } catch (x) { /* nichts */ }
  } finally {
    r.close();
  }
  const ok = ergebnisse.filter(x => x.ok).length;
  fs.writeFileSync(path.join(OUT, 'ergebnis.json'), JSON.stringify({ quelle: HTML || 'Projekt/index.html', gruppen: GRUPPEN, ergebnisse, bilder: bilder.map(b => b.name), sekunden: Math.round((Date.now() - t0) / 1000) }, null, 1));
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  fs.writeFileSync(path.join(OUT, 'uebersicht.html'), `<!doctype html><meta charset="utf-8"><title>Seitenansicht: Testbilder</title>
<style>body{background:#222;color:#eee;font:13px sans-serif;margin:12px} .r{display:flex;flex-wrap:wrap;gap:10px} figure{margin:0;width:408px} img{width:408px;height:312px;display:block} figcaption{padding:3px 0 8px} .f{color:#f88} .o{color:#8f8}</style>
<h1>Seitenansicht: ${ok}/${ergebnisse.length} Prüfungen bestanden</h1><ul>${ergebnisse.map(x => `<li class="${x.ok ? 'o' : 'f'}">${x.ok ? 'ok' : 'FEHLER'} ${esc(x.name)}${x.ok ? '' : ': ' + esc(typeof x.detail === 'string' ? x.detail : JSON.stringify(x.detail)).slice(0, 600)}</li>`).join('')}</ul>
<div class="r">${bilder.map(b => `<figure><img src="${b.name}" loading="lazy"><figcaption>${esc(b.titel)}</figcaption></figure>`).join('')}</div>`);
  console.log(`${ok}/${ergebnisse.length} Prüfungen bestanden in ${Math.round((Date.now() - t0) / 1000)} s. Bilder: ${OUT}`);
  process.exit(ok === ergebnisse.length ? 0 : 1);
})();
