// Genauigkeitstest: echtes Spiel (stumm) an mehreren Stellen fotografieren und mit der gerenderten Karte vergleichen.
// Aufruf: node compare_game.cjs <outDir>
const fs = require('fs'); const path = require('path');
const { start } = require('./renderer.cjs');
const out = process.argv[2] || path.join(__dirname, '../../Builds/karte-test/vergleich');
fs.mkdirSync(out, { recursive: true });
// [Name, Karte, x, y]  (Karte 1-25 = Welt-Teilkarte, sonst Innenraum/Dungeon)
const SPOTS = [['lindenfeld-start', 18, 47, 145], ['haus-weber', 37, 6, 8], ['gasthaus-linde', 31, 10, 12], ['gasthaus-galerie', 31, 10, 5], ['bienenhoehle', 300, 24, 30], ['moewenkap-hafen', 24, 107, 60], ['frostwacht', 2, 104, 162]];
(async () => {
  const r = await start({ port: 8462, cdp: 9343 });
  await r.send('Emulation.setDeviceMetricsOverride', { width: 816, height: 624, deviceScaleFactor: 1, mobile: false });
  const results = [];
  for (const [name, mapId, x, y] of SPOTS) {
    await r.send('Page.navigate', { url: `http://127.0.0.1:${r.port}/index.html` });
    for (let i = 0; i < 150; i++) { await r.sleep(200); try { if (await r.ev('!!(window.SceneManager && SceneManager._scene && SceneManager._scene.constructor === Scene_Title && SceneManager._sceneStarted)')) break; } catch (e) {} }
    await r.ev(`AudioManager.masterVolume = 0;
      Game_Event.prototype.updateSelfMovement = function () {};          // Figuren bleiben stehen
      Game_CharacterBase.prototype.updateAnimation = function () {};     // Flammen und Lampen (Innenraeume v0.2) auf ihrem Bild wie in der Karte
      if (window.WeltTiefe && WeltTiefe.aus) WeltTiefe.aus(true);       // Ebenen der Tiefe (Wolken, Nebel, Licht, dunkler Rand) aus: die Karte zeigt nur Kacheln und Figuren
      DataManager.setupNewGame(); $gameSwitches.setValue(16, true);       // Einleitung ueberspringen
      $gamePlayer.reserveTransfer(${mapId}, ${x}, ${y}, 2, 2); $gamePlayer.setTransparent(true);
      SceneManager.goto(Scene_Map); true`);
    for (let i = 0; i < 100; i++) { await r.sleep(200); if (await r.ev(`!!(SceneManager._scene.constructor === Scene_Map && SceneManager._sceneStarted && $gameMap.mapId() === ${mapId})`)) break; }
    await r.sleep(2500);
    // Wasser-Animation auf Bild 0 wie in der Karte
    await r.ev(`SceneManager._scene._spriteset._tilemap.animationFrame = 0; SceneManager._scene._spriteset._tilemap.refresh(); $gameMap.events().forEach(function (e) { e._pattern = e._originalPattern; }); true`);
    await r.sleep(300);
    const st = JSON.parse(await r.ev(`JSON.stringify({dx: $gameMap.displayX(), dy: $gameMap.displayY(), w: $gameMap.width(), h: $gameMap.height()})`));
    const shot = await r.send('Page.captureScreenshot', { format: 'png' });
    const png = 'data:image/png;base64,' + shot.result.data;
    await r.send('Page.navigate', { url: `http://127.0.0.1:${r.port}/__karte.html` });
    for (let i = 0; i < 100; i++) { await r.sleep(100); try { if (await r.ev('!!window.KARTE')) break; } catch (e) {} }
    const ox = Math.floor(st.dx), oy = Math.floor(st.dy), sx = Math.round((st.dx - ox) * 48), sy = Math.round((st.dy - oy) * 48);
    const w = Math.min(19, st.w - ox), h = Math.min(15, st.h - oy);
    const c = await r.ev(`KARTE.compare(${JSON.stringify(png)}, ${mapId}, ${ox}, ${oy}, ${w}, ${h}, ${sx}, ${sy})`);
    const save = (f, d) => fs.writeFileSync(path.join(out, f), Buffer.from(d.slice(d.indexOf(',') + 1), 'base64'));
    save(name + '-spiel.png', png); save(name + '-karte.png', c.mine); save(name + '-unterschied.png', c.diff);
    results.push(`${name}: ${(c.same * 100).toFixed(2)} % gleich, ${(c.near * 100).toFixed(2)} % fast gleich (Anzeige ab ${st.dx}, ${st.dy})`);
    console.log(results[results.length - 1]);
  }
  fs.writeFileSync(path.join(out, 'ergebnis.txt'), results.join('\n') + '\n');
  r.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
