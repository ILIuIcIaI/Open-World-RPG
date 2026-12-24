//=============================================================================
// WeltNahtlos.js
//=============================================================================
/*:
 * @plugindesc Setzt die offene Welt aus Teilkarten zusammen und wechselt ohne Ladezone.
 * @author Open-World-RPG
 *
 * @param Kern
 * @desc Kantenlaenge des eigenen Bereichs jeder Teilkarte in Feldern.
 * @default 200
 *
 * @param Rand
 * @desc Breite des Randes, der die Nachbarkarten zeigt (Felder).
 * @default 12
 *
 * @param Schwelle
 * @desc So viele Felder hinter der Kerngrenze wird gewechselt.
 * @default 3
 *
 * @param Spalten
 * @default 3
 *
 * @param Zeilen
 * @default 3
 *
 * @param ErsteKarte
 * @desc Karten-ID der Teilkarte oben links. Die anderen folgen zeilenweise.
 * @default 1
 *
 * @help
 * Jede Teilkarte ist (Kern + 2 * Rand) Felder gross. Der Rand enthaelt eine
 * Kopie der Nachbarkarten. Geht die Figur mehr als "Schwelle" Felder ueber die
 * Kerngrenze, wird die Nachbarkarte ohne Blende und ohne Szenenwechsel
 * eingesetzt. Die Nachbarkarten werden im Voraus geladen.
 *
 * Welt-Koordinaten fuer Events/Plugins: WeltNahtlos.worldPos() -> {x, y}.
 */

var WeltNahtlos = WeltNahtlos || {};

(function() {
    'use strict';
    var P = PluginManager.parameters('WeltNahtlos');
    var K = Number(P['Kern'] || 200);
    var R = Number(P['Rand'] || 12);
    var T = Number(P['Schwelle'] || 3);
    var COLS = Number(P['Spalten'] || 3);
    var ROWS = Number(P['Zeilen'] || 3);
    var FIRST = Number(P['ErsteKarte'] || 1);

    WeltNahtlos.K = K; WeltNahtlos.R = R;
    WeltNahtlos.cache = {};      // mapId -> Kartendaten
    WeltNahtlos.loading = {};
    WeltNahtlos.stats = { swaps: 0, lastSwapMs: 0, maxSwapMs: 0, loads: 0, lastLoadMs: 0, maxParseMs: 0 };

    WeltNahtlos.isWorldMap = function(mapId) {
        return mapId >= FIRST && mapId < FIRST + COLS * ROWS;
    };
    WeltNahtlos.chunkOf = function(mapId) {
        var i = mapId - FIRST;
        return { cx: i % COLS, cy: Math.floor(i / COLS) };
    };
    WeltNahtlos.mapIdOf = function(cx, cy) {
        if (cx < 0 || cy < 0 || cx >= COLS || cy >= ROWS) return 0;
        return FIRST + cy * COLS + cx;
    };
    // Welt-Feld (0..Spalten*Kern-1) -> Teilkarte und Feld darauf (fuer andere Plugins, z. B. ein Kampfsystem)
    WeltNahtlos.chunkPosOf = function(wx, wy) {
        var cx = Math.max(0, Math.min(COLS - 1, Math.floor(wx / K))), cy = Math.max(0, Math.min(ROWS - 1, Math.floor(wy / K)));
        return { mapId: WeltNahtlos.mapIdOf(cx, cy), x: wx - cx * K + R, y: wy - cy * K + R };
    };
    // Funktionen, die nach jedem Kartenwechsel aufgerufen werden: f(alteKarte, neueKarte, verschiebungX, verschiebungY)
    WeltNahtlos.afterSwap = [];
    WeltNahtlos.worldPos = function() {
        var c = WeltNahtlos.chunkOf($gameMap.mapId());
        return { x: c.cx * K + $gamePlayer.x - R, y: c.cy * K + $gamePlayer.y - R };
    };

    // Kartendatei holen (die Ein-Datei-Version ersetzt diese Funktion)
    WeltNahtlos.fetchJson = function(src, onLoad, onError) {
        var xhr = new XMLHttpRequest();
        xhr.open('GET', 'data/' + src);
        xhr.overrideMimeType('application/json');
        xhr.onload = function() {
            if (xhr.status < 400) onLoad(xhr.responseText); else onError();
        };
        xhr.onerror = onError;
        xhr.send();
    };

    WeltNahtlos.preload = function(mapId) {
        if (!mapId || WeltNahtlos.cache[mapId] || WeltNahtlos.loading[mapId]) return;
        WeltNahtlos.loading[mapId] = true;
        var t0 = performance.now();
        WeltNahtlos.fetchJson('Map%1.json'.format(mapId.padZero(3)), function(text) {
            var t1 = performance.now();
            var data = JSON.parse(text);
            var t2 = performance.now();
            if (DataManager.onLoad) {
                // Notizen auswerten wie beim normalen Laden
                DataManager.extractMetadata(data);
                for (var i = 0; i < data.events.length; i++) if (data.events[i]) DataManager.extractMetadata(data.events[i]);
            }
            WeltNahtlos.cache[mapId] = data;
            delete WeltNahtlos.loading[mapId];
            var s = WeltNahtlos.stats;
            s.loads++; s.lastLoadMs = Math.round(t2 - t0); s.maxParseMs = Math.max(s.maxParseMs, Math.round(t2 - t1));
        }, function() {
            delete WeltNahtlos.loading[mapId];
        });
    };

    // Nur die aktuelle Karte und ihre 8 Nachbarn im Speicher halten
    WeltNahtlos.updateCache = function() {
        var id = $gameMap.mapId();
        if (!WeltNahtlos.isWorldMap(id)) return;
        var c = WeltNahtlos.chunkOf(id), keep = {};
        for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
            var n = WeltNahtlos.mapIdOf(c.cx + dx, c.cy + dy);
            if (n) { keep[n] = true; WeltNahtlos.preload(n); }
        }
        if (!WeltNahtlos.cache[id] && $dataMap) WeltNahtlos.cache[id] = $dataMap;
        Object.keys(WeltNahtlos.cache).forEach(function(k) { if (!keep[k]) delete WeltNahtlos.cache[k]; });
    };

    // Beim normalen Laden (Menue zu, Spielstand) zuerst den Speicher fragen
    var _loadMapData = DataManager.loadMapData;
    DataManager.loadMapData = function(mapId) {
        var c = WeltNahtlos.cache[mapId];
        if (c) { $dataMap = null; setTimeout(function() { $dataMap = c; }, 0); return; }
        _loadMapData.call(this, mapId);
    };

    function shiftChar(ch, sx, sy) {
        ch._x += sx; ch._y += sy; ch._realX += sx; ch._realY += sy;
    }

    // Der eigentliche Wechsel: neue Karte einsetzen, alles um (sx, sy) verschieben
    WeltNahtlos.swap = function(newId, sx, sy) {
        var t0 = performance.now();
        var scene = SceneManager._scene;
        var dispX = $gameMap._displayX + sx, dispY = $gameMap._displayY + sy;
        var parX = $gameMap._parallaxX, parY = $gameMap._parallaxY;
        var oldId = $gameMap.mapId();
        var vehicle = $gamePlayer.vehicle();

        $dataMap = WeltNahtlos.cache[newId];
        $gameMap.setup(newId);
        shiftChar($gamePlayer, sx, sy);
        $gamePlayer.followers().forEach(function(f) { shiftChar(f, sx, sy); });
        $gameMap.vehicles().forEach(function(v) {
            if (v === vehicle) { v._mapId = newId; shiftChar(v, sx, sy); }
            else if (v._mapId === oldId) { /* bleibt auf der alten Teilkarte */ }
        });
        $gameMap._displayX = dispX; $gameMap._displayY = dispY;
        $gameMap._parallaxX = parX; $gameMap._parallaxY = parY;
        $gameMap.autoplay();
        $gameMap.refreshIfNeeded();

        var ss = scene && scene._spriteset;
        if (ss) {
            ss._characterSprites.forEach(function(s) { ss._tilemap.removeChild(s); });
            ss.createCharacters();
            ss._tilemap.setData($gameMap.width(), $gameMap.height(), $gameMap.data());
            ss._tilemap.refresh();
            ss.update();
        }
        var ms = performance.now() - t0, s = WeltNahtlos.stats;
        s.swaps++; s.lastSwapMs = Math.round(ms * 10) / 10; s.maxSwapMs = Math.max(s.maxSwapMs, s.lastSwapMs);
        WeltNahtlos.updateCache();
        WeltNahtlos.afterSwap.forEach(function(f) { try { f(oldId, newId, sx, sy); } catch (e) { console.error(e); } });
    };

    WeltNahtlos.check = function() {
        var id = $gameMap.mapId();
        if (!WeltNahtlos.isWorldMap(id) || $gamePlayer.isTransferring() || $gameMap.isEventRunning()) return;
        var x = $gamePlayer.x, y = $gamePlayer.y, dcx = 0, dcy = 0;
        if (x <= R - T) dcx = -1; else if (x >= R + K - 1 + T) dcx = 1;
        if (y <= R - T) dcy = -1; else if (y >= R + K - 1 + T) dcy = 1;
        if (!dcx && !dcy) return;
        var c = WeltNahtlos.chunkOf(id);
        var n = WeltNahtlos.mapIdOf(c.cx + dcx, c.cy + dcy);
        if (!n) return;
        if (!WeltNahtlos.cache[n]) { WeltNahtlos.preload(n); return; } // noch nicht geladen: weiterlaufen, gleich nochmal
        WeltNahtlos.swap(n, -dcx * K, -dcy * K);
    };

    // Alte Spielstaende: Truhen und Funde, die seit v0.1 bzw. Commit decc592 (Bezugsstand von welt_nummern.json) auf eine andere
    // Teilkarte gerueckt sind, tragen die Notiz <Altnummer:Karte,Nr> (gen_world.mjs, welt_nummern.mjs). War dort im Spielstand der
    // Selbstschalter A an (geoeffnet, aufgehoben), gilt das jetzt fuer das neue Ereignis. Die alte Nummer bleibt auf ihrer Karte
    // leer, ein neues Spiel setzt sie nie.
    var _setupEvents = Game_Map.prototype.setupEvents;
    Game_Map.prototype.setupEvents = function() {
        if (WeltNahtlos.isWorldMap(this._mapId) && $dataMap && $dataMap.events) {
            for (var i = 0; i < $dataMap.events.length; i++) {
                var e = $dataMap.events[i], a = e && e.meta && e.meta.Altnummer;
                if (typeof a !== 'string') continue;
                var p = a.split(','), alt = [Number(p[0]), Number(p[1]), 'A'];
                if ($gameSelfSwitches.value(alt)) {
                    $gameSelfSwitches.setValue([this._mapId, i, 'A'], true);
                    $gameSelfSwitches.setValue(alt, false);
                }
            }
        }
        _setupEvents.call(this);
    };

    // Alte Spielstaende aus v0.1 (veroeffentlicht, Commit bc0bfcf): Auf Karte 14 trugen die sechs Truhen die Nummern 3-8, seit
    // Commit decc592 tragen sie 4-9 (Nr. 9 war in v0.1 ein Gegnernest ohne Selbstschalter, Nr. 3 ist heute leer). Beim Laden
    // ruecken ihre Selbstschalter A um eins nach hinten, von hinten her, damit nichts ueberschrieben wird.
    // Erkennung: Versions-ID 58569641 und Truhe 14/9 zu. Dieselbe Versions-ID tragen auch die nie veroeffentlichten Staende bis
    // decc592 und die Testfassungen von Zwischenstand 1, dort aber schon mit den neuen Nummern; ist 14/9 offen, bleibt alles, wie
    // es ist. Grenzfall: Ein solcher nie veroeffentlichter Stand mit geschlossener Truhe 14/9 wird wie v0.1 behandelt.
    // Nach dem naechsten Speichern traegt der Stand die neue Versions-ID und wird nicht noch einmal verschoben.
    var V01_VERSION = 58569641;
    var _extractSaveContents = DataManager.extractSaveContents;
    DataManager.extractSaveContents = function(contents) {
        _extractSaveContents.apply(this, arguments);
        try {
            if ($gameSystem.versionId() === V01_VERSION && !$gameSelfSwitches.value([14, 9, 'A'])) {
                for (var n = 9; n >= 4; n--) {
                    $gameSelfSwitches.setValue([14, n, 'A'], $gameSelfSwitches.value([14, n - 1, 'A']));
                }
                $gameSelfSwitches.setValue([14, 3, 'A'], false);
            }
        } catch (e) {
            console.error(e);
        }
    };

    var _Scene_Map_start = Scene_Map.prototype.start;
    Scene_Map.prototype.start = function() {
        _Scene_Map_start.call(this);
        WeltNahtlos.updateCache();
    };

    var _Scene_Map_updateMain = Scene_Map.prototype.updateMain;
    Scene_Map.prototype.updateMain = function() {
        _Scene_Map_updateMain.call(this);
        WeltNahtlos.check();
    };
})();
