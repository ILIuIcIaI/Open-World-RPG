// Feste Ereignis-Nummern der Weltkarten (Zusammenführen 2, ins Projekt übernommen mit Nachbesserung 1 am 23.12.2026):
// Alte Spielstände aus testdaten/nummern_spielstaende.json werden im echten Projekt über den echten Ladebildschirm geladen,
// danach wird jede Weltkarte betreten. Geprüft wird jedes Ereignis mit Selbstschalter (Truhen, Funde, Geschenk-Katzen):
// hat es einen Partner im alten Stand (gleiche Nummer oder Notiz <Altnummer:Karte,Nr>, Tabelle welt_nummern.json) und war
// der Partner geöffnet, steht es offen (Schalter an, letzte Seite), sonst zu (Schalter aus, erste Seite).
// Veröffentlicht ist nur v0.1 (Commit bc0bfcf). Bezugsstand der Tabelle ist Commit decc592 (nie veröffentlicht, gleiche Versions-ID
// 58569641 wie v0.1, auf Karte 14 aber schon die neuen Nummern).
//   alle     Commit decc592: alle Truhen, Funde und Geschenk-Katzen der Weltkarten geöffnet
//   teil     Commit decc592: nur 13/28 (über die Kartengrenze nach 18/52), 7/3 (gleiche Nummer) und 8/19 (Geschenk-Katze)
//   zs1      Zwischenstand 1 (nie veröffentlicht): alle samt Fund 20/61 (Eintrag „dazu“ in welt_nummern.json)
//   v01      v0.1: alle geöffnet. Auf Karte 14 trugen die sechs Truhen dort die Nummern 3–8 (heute 4–9); WeltNahtlos.js rückt die
//            Schalter beim Laden um eins (Versions-ID 58569641 und Truhe 14/9 zu). Zuordnung im Test über Karte, Name und Platz.
//   v01teil  v0.1: Truhen 14/3, 14/5, 14/8 (heute 14/4, 14/6, 14/9), dazu 13/28, 7/3 und 8/19; auf Karte 14 gespeichert
//   dazu ein neues Spiel: alles zu.
// Die Spielstände sind einmal im jeweiligen alten Stand angelegt worden (neues Spiel, Selbstschalter A gesetzt, gespeichert; v01 und
// v01teil mit der veröffentlichten v0.1-HTML) und liegen im MV-Format bei, so braucht der Test keinen alten Projektordner. Lautlos: Headless-Chrome mit --mute-audio, im Spiel
// sofort AudioManager.masterVolume = 0. Chrome-Profil im TEMP-Ordner, wird am Ende gelöscht.
// Aufruf: node t_nummern.cjs [ausgabeordner]      (Port 8541, CDP 9441; TN_PORT / TN_CDP)
const fs = require('fs'), path = require('path'), http = require('http'), os = require('os'), { spawn } = require('child_process');
const OUT = path.resolve(process.argv[2] || path.join(os.tmpdir(), 'owrpg-nummern-aus'));
const PROJ = path.resolve(__dirname, '../../Projekt');
const PORT = +(process.env.TN_PORT || 8541), CDP = +(process.env.TN_CDP || 9441);
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
fs.mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ergebnisse = [];
const pruefe = (name, ok, info = '') => { ergebnisse.push({ name, ok: !!ok, info }); console.log(`${ok ? 'OK    ' : 'FEHLER'} ${name}${info ? ' - ' + info : ''}`); return !!ok; };
const mapF = id => `Map${String(id).padStart(3, '0')}.json`;
const selbst = e => !!e && e.pages.some(p => p.conditions.selfSwitchValid || p.list.some(c => c.code === 123));
const SP = JSON.parse(fs.readFileSync(path.join(__dirname, 'testdaten/nummern_spielstaende.json'), 'utf8')).staende;
const REF = JSON.parse(fs.readFileSync(path.join(__dirname, 'welt_nummern.json'), 'utf8'));

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.ttf': 'font/ttf', '.woff': 'font/woff', '.css': 'text/css' };
function server() {
  const srv = http.createServer((req, res) => {
    const url = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html';
    const f = path.join(PROJ, url);
    if (!f.startsWith(PROJ) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise(r => srv.listen(PORT, '127.0.0.1', () => r(srv)));
}
const HELFER = `window.__T = {
  warte: function (f, ms) { return new Promise(function (res) { var t0 = Date.now(); (function p() { var ok = false; try { ok = f(); } catch (e) {} if (ok) return res(true); if (Date.now() - t0 > ms) return res(false); setTimeout(p, 30); })(); }); },
  bereit: function () { var s = SceneManager._scene; return !!(s && s.constructor === Scene_Map && s._mapLoaded && SceneManager._sceneStarted && s.isActive() && !SceneManager.isSceneChanging() && !$gamePlayer.isTransferring()); },
  ohneGegner: function () { $gameMap.events().forEach(function (e) { if (e.event().name === 'Gegner') e.erase(); }); $gameSystem.disableEncounter(); },
  neuesSpiel: function (mapId, x, y) { DataManager.setupNewGame(); $gameSystem.disableEncounter(); $gameSwitches.setValue(16, true); $gamePlayer.reserveTransfer(mapId, x, y, 2, 0); SceneManager.goto(Scene_Map);
    return __T.warte(function () { return $gameMap.mapId() === mapId && __T.bereit(); }, 30000).then(function (ok) { __T.ohneGegner(); return ok; }); },
  // echter Ladebildschirm: Scene_Load, Platz 1, onSavefileOk (MV laedt die Karte bei anderer Versions-ID neu, onAfterLoad beim Verlassen)
  ladeEcht: function () { SceneManager.push(Scene_Load);
    return __T.warte(function () { var s = SceneManager._scene; return s && s.constructor === Scene_Load && SceneManager._sceneStarted && s._listWindow; }, 15000).then(function (ok) {
      if (!ok) return false; var s = SceneManager._scene; s._listWindow.select(0); s.onSavefileOk(); return s._loadSuccess; }); }
};`;

(async () => {
  // ---- Spielstände gegen die Tabelle welt_nummern.json ----
  const istDazu = (m, id) => ((REF.karten[m] || {}).dazu || []).includes(id);
  const inRef = ([m, id, n]) => (REF.karten[m] || { selbst: [] }).selbst.some(s => s[0] === id && s[1] === n);
  const refN = Object.values(REF.karten).reduce((s, k) => s + k.selbst.length - (k.dazu || []).length, 0);
  const refAlle = Object.values(REF.karten).reduce((s, k) => s + k.selbst.length, 0);
  pruefe('Spielstand „alle“ (decc592) = Bezugsstand von welt_nummern.json', SP.alle.schalter.length === refN && SP.alle.schalter.every(s => !istDazu(s[0], s[1]) && inRef(s)), `${SP.alle.schalter.length} Ereignisse mit Selbstschalter, Tabelle ${refN}`);
  pruefe('Spielstand „zs1“ (Zwischenstand 1) = Tabelle samt „dazu“', SP.zs1.schalter.length === refAlle && SP.zs1.schalter.every(inRef), `${SP.zs1.schalter.length} Ereignisse, Tabelle ${refAlle}`);
  // v0.1: Nummer im Bezugsstand über Karte, Name und Platz ([Karte, Nr, Name, x, y] -> "Karte,Nr" in decc592)
  const heute = ([m, , name, x, y]) => { const r = (REF.karten[m] || { selbst: [] }).selbst.find(s => s[1] === name && s[2] === x && s[3] === y); return r ? m + ',' + r[0] : null; };
  const v01Heute = SP.v01.schalter.map(heute);
  const verschoben = SP.v01.schalter.map((s, i) => [s, v01Heute[i]]).filter(([s, h]) => h && h !== s[0] + ',' + s[1]).map(([s, h]) => `${s[0]}/${s[1]} -> ${h.replace(',', '/')}`);
  pruefe('Spielstand „v01“ (v0.1) = Bezugsstand ohne „dazu“, nur über den Platz zugeordnet', SP.v01.versionId === 58569641 && v01Heute.every(Boolean) && new Set(v01Heute).size === refN,
    `${SP.v01.schalter.length} Ereignisse, Versions-ID ${SP.v01.versionId}, andere Nummer als heute: ${verschoben.join(', ') || '-'}`);
  pruefe('v0.1 weicht nur auf Karte 14 ab: Nr. 3–8 sind heute 4–9', verschoben.join() === [3, 4, 5, 6, 7, 8].map(n => `14/${n} -> 14/${n + 1}`).join(), verschoben.join(', '));
  const neuVersion = JSON.parse(fs.readFileSync(path.join(PROJ, 'data/System.json'), 'utf8')).versionId;
  pruefe('Alte Spielstände haben eine andere Versions-ID als das Projekt', [SP.alle, SP.teil, SP.zs1, SP.v01, SP.v01teil].every(s => s.versionId !== neuVersion), `alt ${SP.alle.versionId}/${SP.zs1.versionId}, Projekt ${neuVersion}`);
  // ---- Erwartung aus den Karten des Projekts ----
  const erwartung = {};   // mapId -> [{ id, name, partner: [m, id] | null }]
  for (let m = 1; m <= 25; m++) {
    const d = JSON.parse(fs.readFileSync(path.join(PROJ, 'data', mapF(m)), 'utf8')), k = REF.karten[m] || { selbst: [] };
    erwartung[m] = d.events.filter(selbst).map(e => { const q = /<Altnummer:(\d+),(\d+)>/.exec(e.note || '');
      return { id: e.id, name: e.name, partner: q ? [+q[1], +q[2]] : k.selbst.some(s => s[0] === e.id && s[1] === e.name) ? [m, e.id] : null }; });
  }
  // ---- Spiel starten ----
  const srv = await server();
  const profil = path.join(os.tmpdir(), `owrpg-nummern-${Date.now()}`);
  const proc = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${CDP}`, `--user-data-dir=${profil}`, '--mute-audio', '--disable-background-timer-throttling',
    '--autoplay-policy=no-user-gesture-required', '--window-size=816,624', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
  let t = null; for (let i = 0; i < 75 && !t; i++) { await sleep(200); try { t = await (await fetch(`http://127.0.0.1:${CDP}/json/list`)).json(); } catch (e) {} }
  if (!t) throw new Error('Chrome antwortet nicht');
  const ws = new WebSocket(t.find(x => x.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.addEventListener('open', r));
  let id = 0; const pend = new Map(), errors = [];
  ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
    if (m.method === 'Runtime.exceptionThrown') errors.push(JSON.stringify(m.params.exceptionDetails).slice(0, 400)); });
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.result && r.result.exceptionDetails) throw new Error('Seitenfehler: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 600)); return r.result.result.value; };
  const close = async () => { try { ws.close(); } catch (e) {} proc.kill(); srv.close(); await sleep(2500); try { fs.rmSync(profil, { recursive: true, force: true }); } catch (e) {} };
  try {
    await send('Runtime.enable'); await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 816, height: 624, deviceScaleFactor: 1, mobile: false });
    // stumm schon vor dem ersten Ton: Lautstaerke 0, sobald der AudioManager da ist
    await send('Page.addScriptToEvaluateOnNewDocument', { source: '(function s(){ if (window.AudioManager) AudioManager.masterVolume = 0; if (!window.__stumm) setTimeout(s, 5); })();' });
    await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/index.html` });
    let ok = false;
    for (let i = 0; i < 300 && !ok; i++) { await sleep(200); try { ok = await ev('!!(window.SceneManager && SceneManager._scene && SceneManager._scene.constructor === Scene_Title && SceneManager._sceneStarted)'); } catch (e) {} }
    if (!ok) throw new Error('Titelbild nicht erreicht');
    await ev('AudioManager.masterVolume = 0; window.__stumm = true; true');
    await ev(HELFER);
    const pruefLauf = async (titel, key, gesetzt) => {
      if (key) { await ev(`(function(s, g){ localStorage.setItem('RPG File1', s); localStorage.setItem('RPG Global', g); return true; })(${JSON.stringify(SP[key].save)}, ${JSON.stringify(SP[key].global)})`);
        const geladen = await ev('__T.ladeEcht()'); const bereit = await ev('__T.warte(function(){ return __T.bereit(); }, 20000)');
        pruefe(`${titel}: alter Spielstand geladen`, geladen && bereit); }
      else { const okN = await ev('__T.neuesSpiel(18, 100, 100)'); pruefe(`${titel}: neues Spiel gestartet`, okN); }
      let offen = 0, zu = 0; const falsch = [];
      for (let m = 1; m <= 25; m++) {
        const da = await ev(`(function(){ $gamePlayer.reserveTransfer(${m}, 100, 100, 2, 2); return __T.warte(function(){ return $gameMap.mapId() === ${m} && __T.bereit(); }, 30000).then(function (ok) { __T.ohneGegner(); return ok; }); })()`);
        if (!da) { falsch.push(`Karte ${m} nicht betreten`); continue; }
        const ist = await ev(`(function(){ var o = {}; $gameMap.events().forEach(function(e){ var d = e.event(); if (!d) return; o[e.eventId()] = { an: $gameSelfSwitches.value([${m}, e.eventId(), 'A']), seite: e._pageIndex, seiten: d.pages.length }; }); return o; })()`);
        for (const w of erwartung[m]) {
          const soll = !!(w.partner && gesetzt(w.partner[0], w.partner[1])), i = ist[w.id];
          if (!i) { falsch.push(`Karte ${m} Nr. ${w.id} ${w.name} fehlt im Spiel`); continue; }
          const istOffen = i.an && i.seite === i.seiten - 1, istZu = !i.an && i.seite === 0;   // offen: letzte Seite; zu: erste Seite
          if (soll ? istOffen : istZu) { soll ? offen++ : zu++; } else falsch.push(`Karte ${m} Nr. ${w.id} ${w.name}: soll ${soll ? 'offen' : 'zu'}, Schalter ${i.an}, Seite ${i.seite + 1}/${i.seiten}`);
        }
      }
      return { offen, zu, falsch };
    };
    const nGesamt = Object.values(erwartung).flat().length;
    const karte14 = "[3, 4, 5, 6, 7, 8, 9].map(function (n) { return $gameSelfSwitches.value([14, n, 'A']); })";   // Selbstschalter A 14/3-9
    const alle = new Set(SP.alle.schalter.map(([m, id]) => m + ',' + id));
    const a = await pruefLauf('alle geöffnet', 'alle', (m, id) => alle.has(m + ',' + id));
    const nPartner = Object.values(erwartung).flat().filter(w => w.partner && alle.has(w.partner.join(','))).length;
    pruefe('decc592 mit allen Truhen/Funden/Katzen: jedes Ereignis mit Partner offen, die übrigen zu', !a.falsch.length && a.offen === nPartner && a.zu === nGesamt - nPartner,
      `${a.offen} offen (Soll ${nPartner}), ${a.zu} zu (Soll ${nGesamt - nPartner})${a.falsch.length ? '; ' + a.falsch.slice(0, 8).join('; ') : ''}`);
    const k0 = await ev(karte14);
    pruefe('decc592 alle: Karte 14 nicht verschoben (Truhe 14/9 offen = Stand aus decc592)', JSON.stringify(k0) === JSON.stringify([false, true, true, true, true, true, true]), 'Nr. 3–9: ' + JSON.stringify(k0));
    const teil = new Set(SP.teil.schalter.map(([m, id]) => m + ',' + id));
    const tl = await pruefLauf('Teilstand', 'teil', (m, id) => teil.has(m + ',' + id));
    pruefe('decc592 mit 3 Schaltern (quer 13/28 -> 18/52, Truhe 7/3, Katze 8/19): genau diese offen', !tl.falsch.length && tl.offen === 3, `${tl.offen} offen, ${tl.zu} zu${tl.falsch.length ? '; ' + tl.falsch.slice(0, 6).join('; ') : ''}`);
    const quer = await ev("[$gameSelfSwitches.value([13, 28, 'A']), $gameSelfSwitches.value([18, 52, 'A'])]");
    pruefe('Übernahme über die Kartengrenze: alter Schalter 13/28 gelöscht, neuer 18/52 an', quer[0] === false && quer[1] === true, JSON.stringify(quer));
    const zs = new Set(SP.zs1.schalter.map(([m, id]) => m + ',' + id));
    const z = await pruefLauf('Zwischenstand 1', 'zs1', (m, id) => zs.has(m + ',' + id));
    const zPartner = Object.values(erwartung).flat().filter(w => w.partner && zs.has(w.partner.join(','))).length;
    pruefe('Zwischenstand 1 (alle samt Fund 20/61): jedes Ereignis mit Partner offen, die übrigen zu', !z.falsch.length && z.offen === zPartner && z.zu === nGesamt - zPartner,
      `${z.offen} offen (Soll ${zPartner}), ${z.zu} zu (Soll ${nGesamt - zPartner})${z.falsch.length ? '; ' + z.falsch.slice(0, 6).join('; ') : ''}`);
    const fund61 = await ev("$gameSelfSwitches.value([20, 61, 'A'])");
    pruefe('Fund 20/61 aus Zwischenstand 1 bleibt aufgehoben', fund61 === true, String(fund61));
    // v0.1: Truhen 14/3-8 heißen heute 14/4-9 (Anpassung beim Laden in WeltNahtlos.js)
    const v1 = new Set(SP.v01.schalter.map(heute));
    const v = await pruefLauf('v0.1 alle geöffnet', 'v01', (m, id) => v1.has(m + ',' + id));
    const vPartner = Object.values(erwartung).flat().filter(w => w.partner && v1.has(w.partner.join(','))).length;
    pruefe('v0.1 mit allen Truhen/Funden/Katzen: jedes Ereignis mit Partner offen, die übrigen zu', !v.falsch.length && v.offen === vPartner && v.zu === nGesamt - vPartner,
      `${v.offen} offen (Soll ${vPartner}), ${v.zu} zu (Soll ${nGesamt - vPartner})${v.falsch.length ? '; ' + v.falsch.slice(0, 8).join('; ') : ''}`);
    const k1 = await ev(karte14);
    pruefe('v0.1 alle: Karte 14 Nr. 4–9 offen, Nr. 3 (heute leer) gelöscht', JSON.stringify(k1) === JSON.stringify([false, true, true, true, true, true, true]), 'Nr. 3–9: ' + JSON.stringify(k1));
    const vt = new Set(SP.v01teil.schalter.map(heute));
    const t1 = await pruefLauf('v0.1 Teilstand', 'v01teil', (m, id) => vt.has(m + ',' + id));
    pruefe('v0.1 mit 6 Schaltern (14/3, 14/5, 14/8 = heute 14/4, 14/6, 14/9; quer 13/28 -> 18/52; 7/3; 8/19): genau diese offen', !t1.falsch.length && t1.offen === 6,
      `${t1.offen} offen, ${t1.zu} zu${t1.falsch.length ? '; ' + t1.falsch.slice(0, 6).join('; ') : ''}`);
    const k2 = await ev(karte14);
    pruefe('v0.1 Teilstand: auf Karte 14 offen genau Nr. 4, 6 und 9, keine Nachbartruhe', JSON.stringify(k2) === JSON.stringify([false, true, false, true, false, false, true]), 'Nr. 3–9: ' + JSON.stringify(k2));
    const n = await pruefLauf('neues Spiel', null, () => false);
    pruefe('Neues Spiel: alle Truhen, Funde und Katzen zu', !n.falsch.length && n.offen === 0 && n.zu === nGesamt, `${n.zu} zu (Soll ${nGesamt})${n.falsch.length ? '; ' + n.falsch.slice(0, 6).join('; ') : ''}`);
    pruefe('Keine Skriptfehler im Spiel', !errors.length, errors.slice(0, 3).join(' | '));
  } catch (e) {
    pruefe('Testablauf', false, String(e && e.stack || e).slice(0, 600));
  } finally { await close(); }
  const fehler = ergebnisse.filter(e => !e.ok);
  fs.writeFileSync(path.join(OUT, 'nummern_ergebnis.json'), JSON.stringify(ergebnisse, null, 1));
  console.log(`\n${ergebnisse.length - fehler.length} von ${ergebnisse.length} Prüfungen bestanden. Ergebnis: ${OUT}`);
  process.exitCode = fehler.length ? 1 : 0;
})().catch(e => { console.error('ABBRUCH', e); process.exitCode = 2; });
