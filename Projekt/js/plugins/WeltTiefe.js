//=============================================================================
// WeltTiefe.js
//=============================================================================
/*:
 * @plugindesc Tiefe: Wolkenschatten, Nebel, Höhenschleier, Licht und Rand (v0.2 Punkt 3)
 * @author Open-World-RPG
 *
 * @help
 * Legt weiche Ebenen über die Karte: über Boden und Figuren, unter Wetter, Bildern und Fenstern, im Bildschirmton.
 *  - Welt: Wolkenschatten ziehen immer über das Land. Je Gebiet kommt eine Ebene dazu: Waldlicht im Wald, Nebel im Sumpf,
 *    violetter Dunst im Schattenland, ein Höhenschleier im Gebirge und im Schnee (er läuft schneller als der Boden und wirkt
 *    dadurch näher an der Kamera). Wechselt das Gebiet, blenden die Ebenen in 2 Sekunden über.
 *  - Innenräume: Lichtbahnen an den Fenstern der Gasthäuser.
 *  - Dungeons: ein weicher dunkler Rand, je Thema Nebel oder Dunst.
 * Daten: data/WeltTiefe.json (erzeugt von Werkzeuge/world/gen_world.mjs). Fehlt die Datei, bleibt das Plugin aus.
 * Option "Tiefeneffekte" im Optionsmenü (Standard an). Aus: Ebenen unsichtbar, die Kachelschatten bleiben.
 *
 * Feldrettung, nur beim ersten Kartenstart nach dem Laden eines Spielstands: Führt vom Feld des Spielers keine Richtung weg,
 * kommt er auf das nächste freie Feld (Umkreis 20). Stammt der Spielstand aus einem älteren Datenstand und steht der Spieler
 * auf der Welt auf einem Feld, das vom Weltstart aus weder zu Fuß noch per Schiff erreichbar ist (Erreichbarkeit in
 * data/WeltTiefe.json), kommt er auf das nächste freie, zu Fuß erreichbare Feld (bis 120 Felder). Feste Figuren und
 * Gegenstände (etwa Kisten) zählen dabei wie Wände. Fehlt die Erreichbarkeit, gilt die alte Regel: Ein geschlossenes Gebiet (höchstens
 * 6000 Felder) wird verlassen. Nach einer Übertragung ohne Laden prüft das Plugin nichts; Oberstädte und Dungeons mit neuen
 * Höhen haben dafür ein eigenes unsichtbares Ereignis "Feldrettung".
 * Läuft nach der Befreiung von WeltKlang (Plugin-Reihenfolge: WeltTiefe nach WeltKlang).
 * Das Plugin spielt keinen Ton. Bei einem Fehler schaltet es sich ab, das Spiel läuft weiter.
 *
 * Bilder: Parallax Resource Pack (Bilder: BIT/O; RPG Maker MV DLC, KADOKAWA), unverändert.
 *
 * Für Tests: WeltTiefe.zustand() und WeltTiefe.aus(true/false) (ändert die Option nicht).
 */
var WeltTiefe = WeltTiefe || {};

(function() {
    'use strict';
    var root = window;
    var WT = root.WeltTiefe;
    var D = null;                 // geprueftes $dataWeltTiefe
    var kaputt = false, testAus = false;
    var fehler = [], gerettet = [];
    var altstand = false;         // Spielstand aus einem anderen Datenstand geladen (wie WeltKlang)
    var geladen = false;          // erster Kartenstart nach dem Laden eines Spielstands
    var TASCHE_MAX = 6000;        // groesstes geschlossenes Gebiet, das die Feldrettung noch als Tasche erkennt (Welt: hoechstens etwa 1600)
    // Hoechstens 4 Welt-Ebenen gleichzeitig: Wolken, die zwei ausblendenden der Taiga und die neue des Schattenlands (und
    // umgekehrt). Mit 3 verschwand dort eine Ebene sofort bei voller Deckkraft (Nachbesserung 1, 23.12.2026). Reicht der Platz
    // trotzdem nicht (drei Gebiete in kurzer Folge), blendet die schwaechste ausblendende Ebene in SCHNELL Bildern aus und die
    // neue kommt danach; sofort weg darf eine Ebene nur unter Deckkraft WEG_SOFORT.
    var MAX_WELT = 4, SCHNELL = 15, WEG_SOFORT = 5;
    var mess = { n: 0, summe: 0, max: 0 };
    // Takt: zaehlt Aktualisierungen der Karte (60 je Sekunde, unabhaengig von der Bildwiederholrate des Bildschirms und vom
    // Laden eines Spielstands, das Graphics.frameCount zuruecksetzt); laeuft ueber Kartenwechsel weiter, damit die Wolken nicht springen
    var takt = 0;

    function notiere(e) {
        var t = String((e && e.message) || e);
        if (fehler.length < 20) fehler.push(t);
        try { console.error('WeltTiefe:', e); } catch (e1) { /* nichts */ }
    }
    function abschalten(e) {
        notiere(e);
        kaputt = true;
        try { var s = SceneManager._scene && SceneManager._scene._spriteset; if (s && s._weltTiefe) s._weltTiefe.box.visible = false; } catch (e2) { /* nichts */ }
    }

    //-------------------------------------------------------------------------
    // Daten (data/WeltTiefe.json): fehlt die Datei, bleibt das Plugin aus (kein Abbruch)
    //-------------------------------------------------------------------------
    var _ldb = DataManager.loadDatabase;
    DataManager.loadDatabase = function() {
        _ldb.call(this);
        try { this.loadDataFile('$dataWeltTiefe', 'WeltTiefe.json'); } catch (e) { root.$dataWeltTiefe = { fehlt: true }; notiere(e); }
    };
    var _checkError = DataManager.checkError;
    DataManager.checkError = function() {
        var u = DataManager._errorUrl;
        if (u && /(^|\/)WeltTiefe\.json$/.test(u)) { DataManager._errorUrl = null; root.$dataWeltTiefe = { fehlt: true }; notiere('data/WeltTiefe.json fehlt'); }
        _checkError.call(this);
    };
    function daten() {
        if (D) return D;
        var d = root.$dataWeltTiefe;
        if (!d || d.fehlt) return null;
        if (d.version !== 1 || !d.welt || !d.regeln) { root.$dataWeltTiefe = { fehlt: true }; notiere('data/WeltTiefe.json passt nicht'); return null; }
        D = d;
        return D;
    }

    //-------------------------------------------------------------------------
    // Option "Tiefeneffekte"
    //-------------------------------------------------------------------------
    ConfigManager.weltTiefe = true;
    var _makeData = ConfigManager.makeData;
    ConfigManager.makeData = function() { var c = _makeData.call(this); c.weltTiefe = this.weltTiefe; return c; };
    var _applyData = ConfigManager.applyData;
    ConfigManager.applyData = function(c) { _applyData.call(this, c); this.weltTiefe = c.weltTiefe === undefined ? true : !!c.weltTiefe; };
    var _addGeneral = Window_Options.prototype.addGeneralOptions;
    Window_Options.prototype.addGeneralOptions = function() { _addGeneral.call(this); this.addCommand('Tiefeneffekte', 'weltTiefe'); };
    function sichtbar() { return !kaputt && !testAus && ConfigManager.weltTiefe !== false; }

    //-------------------------------------------------------------------------
    // Karte einordnen
    //-------------------------------------------------------------------------
    function nahtlos() { return root.WeltNahtlos && WeltNahtlos.isWorldMap ? WeltNahtlos : null; }
    function istWelt() { var N = nahtlos(); return !!(N && $gameMap && N.isWorldMap($gameMap.mapId())); }
    function zoneJetzt() {
        if (!istWelt() || !root.WeltKlang || !WeltKlang.zoneBei) return null;
        var p = WeltNahtlos.worldPos(), z = WeltKlang.zoneBei(p.x, p.y);
        if (!z) return null;
        return z.indexOf('ort:') === 0 ? 'ort' : z;
    }
    // Welt-Pixel der linken oberen Bildschirmecke (stetig ueber Teilkartengrenzen)
    function weltPixel() {
        var tw = $gameMap.tileWidth(), th = $gameMap.tileHeight();
        if (istWelt()) {
            var c = WeltNahtlos.chunkOf($gameMap.mapId()), K = WeltNahtlos.K, R = WeltNahtlos.R;
            return { x: (c.cx * K - R + $gameMap.displayX()) * tw, y: (c.cy * K - R + $gameMap.displayY()) * th };
        }
        return { x: $gameMap.displayX() * tw, y: $gameMap.displayY() * th };
    }

    //-------------------------------------------------------------------------
    // Ebenen
    //-------------------------------------------------------------------------
    function mischung(m) { return m === 'add' ? Graphics.BLEND_ADD : Graphics.BLEND_NORMAL; }
    function neueEbene(box, def, art) {
        var bmp = ImageManager.loadParallax(def.bild), sp;
        if (art === 'welt') {
            sp = new TilingSprite(bmp);
            sp.move(0, 0, Graphics.width, Graphics.height);
        } else {
            sp = new Sprite(bmp);
            if (art === 'bildschirm') { sp.anchor.x = 0.5; sp.anchor.y = 0.5; }
            sp.scale.x = sp.scale.y = def.skala || 1;
        }
        sp.blendMode = mischung(def.mischung);
        if (def.toenung && Graphics.isWebGL()) sp.tint = parseInt(String(def.toenung).replace('#', ''), 16);   // Canvas: ohne Toenung
        sp.opacity = 0;
        box.addChild(sp);
        return { name: def.name, bild: def.bild, art: art, def: def, sp: sp, bmp: bmp, ziel: 0, von: 0, t: 1, o: 0 };
    }
    function setzeZiel(e, ziel, sofort) {
        if (sofort) { e.o = e.von = e.ziel = ziel; e.t = 1; e.schritte = 0; e.weicht = false; return; }
        if (ziel === e.ziel) return;
        e.von = e.o; e.ziel = ziel; e.t = 0; e.schritte = 0; e.weicht = false;
    }
    // Welt: Zieldeckkraft je Ebene fuer eine Zone (Wolken immer, Zonen-Ebenen nur in ihrer Zone)
    function weltZiele(zone) {
        var z = {}, w = D.welt, i;
        for (i = 0; i < (w.immer || []).length; i++) {
            var wd = w.immer[i], o = wd.deckkraft;
            if (w.wolkenJeZone && zone && w.wolkenJeZone[zone] !== undefined) o = w.wolkenJeZone[zone];
            z[wd.name] = { def: wd, o: o };
        }
        var liste = (zone && w.zonen && w.zonen[zone]) || [];
        for (i = 0; i < liste.length; i++) z[liste[i].name] = { def: liste[i], o: liste[i].deckkraft };
        return z;
    }
    function weltEbenen(T, zone, sofort) {
        var ziele = weltZiele(zone), k, e, i;
        for (i = 0; i < T.ebenen.length; i++) {           // vorhandene Ebenen: Ziel setzen oder ausblenden
            e = T.ebenen[i];
            if (e.art !== 'welt') continue;
            if (ziele[e.name] && ziele[e.name].def.bild === e.bild) { setzeZiel(e, ziele[e.name].o, sofort); ziele[e.name].da = true; }
            else setzeZiel(e, 0, sofort);
        }
        T.nachholen = false;
        for (k in ziele) {
            if (!ziele.hasOwnProperty(k) || ziele[k].da) continue;
            var welt = T.ebenen.filter(function(x) { return x.art === 'welt'; });
            if (welt.length >= MAX_WELT) {                  // Platz schaffen (siehe MAX_WELT)
                var weg = null, frei = false;
                for (i = 0; i < welt.length; i++) if (welt[i].ziel === 0 && !welt[i].weicht && (!weg || welt[i].o < weg.o)) weg = welt[i];
                if (weg && (sofort || weg.o < WEG_SOFORT)) { entferne(T, weg); frei = true; }
                else if (weg) { weg.weicht = true; weg.von = weg.o; weg.t = 0; weg.schritte = SCHNELL; }
                if (!frei) { T.nachholen = true; continue; }   // neue Ebene, sobald eine weichende entfernt ist
            }
            e = neueEbene(T.box, ziele[k].def, 'welt');
            T.ebenen.push(e);
            setzeZiel(e, ziele[k].o, sofort);
        }
    }
    function entferne(T, e) {
        T.box.removeChild(e.sp);
        T.ebenen.splice(T.ebenen.indexOf(e), 1);
    }
    function erstelle(spriteset) {
        var d = daten();
        if (!d || kaputt || !$gameMap) return;
        var box = new Sprite();
        var base = spriteset._baseSprite, tm = spriteset._tilemap;
        base.addChildAt(box, Math.max(0, base.children.indexOf(tm)) + 1);
        var T = { box: box, ebenen: [], zone: null, kandidat: null, kandidatSeit: 0, letztePruefung: -9999, mapId: $gameMap.mapId() };
        spriteset._weltTiefe = T;
        var id = $gameMap.mapId(), i, liste;
        if (istWelt()) {
            T.zone = zoneJetzt();
            weltEbenen(T, T.zone, true);
        } else if (d.innen && d.innen[id]) {
            liste = d.innen[id];
            for (i = 0; i < liste.length; i++) { var a = neueEbene(box, liste[i], 'anker'); setzeZiel(a, liste[i].deckkraft, true); T.ebenen.push(a); }
        } else if (d.dungeon && d.dungeon[id]) {
            liste = d.dungeon[id];
            for (i = 0; i < liste.length; i++) {
                var art = liste[i].art === 'bildschirm' ? 'bildschirm' : 'welt';
                var e = neueEbene(box, liste[i], art); setzeZiel(e, liste[i].deckkraft, true); T.ebenen.push(e);
            }
        }
        box.visible = sichtbar();
        aktualisiere(T, true);
    }
    // Zone alle pruefBilder Bilder; eine neue Zone gilt erst nach halteBilder Bildern
    function pruefeZone(T, zwingen) {
        var r = D.regeln, f = takt;
        if (!zwingen && f - T.letztePruefung < (r.pruefBilder || 15)) return;
        T.letztePruefung = f;
        var z = zoneJetzt();
        if (z === T.zone) { T.kandidat = null; return; }
        if (z !== T.kandidat) { T.kandidat = z; T.kandidatSeit = f; return; }
        if (f - T.kandidatSeit >= (r.halteBilder || 60)) { T.zone = z; T.kandidat = null; weltEbenen(T, z, false); }
    }
    function aktualisiere(T, erst) {
        var t0 = root.performance ? performance.now() : 0;
        T.box.visible = sichtbar();
        if (!T.box.visible) return;
        if (istWelt()) {
            if (T.zwingen) { T.zwingen = false; pruefeZone(T, true); } else if (!erst) pruefeZone(T, false);
        }
        var schritte = Math.max(1, (D.regeln.blendeSek || 2) * 60), entfernt = false;
        var p = weltPixel(), f = takt, tw = $gameMap.tileWidth(), th = $gameMap.tileHeight();
        for (var i = T.ebenen.length - 1; i >= 0; i--) {
            var e = T.ebenen[i], d = e.def, sp = e.sp;
            if (e.t < 1) { e.t = Math.min(1, e.t + 1 / (e.schritte || schritte)); e.o = e.von + (e.ziel - e.von) * e.t; }
            if (e.t >= 1 && e.ziel === 0 && e.art === 'welt' && istWelt()) { entferne(T, e); entfernt = true; continue; }
            sp.opacity = Math.round(e.o);
            if (e.art === 'welt') {
                if (sp._width !== Graphics.width || sp._height !== Graphics.height) sp.move(0, 0, Graphics.width, Graphics.height);
                var fk = d.faktor || 1, dr = d.drift || [0, 0];
                sp.origin.x = p.x * fk + f * dr[0];
                sp.origin.y = d.festY ? 0 : p.y * fk + f * dr[1];
            } else if (e.art === 'anker') {
                var s = d.skala || 1;
                sp.x = Math.round($gameMap.adjustX(d.x) * tw + tw / 2 - (d.mitteOben || 0) * s);
                sp.y = Math.round($gameMap.adjustY(d.y) * th + th / 2);
            } else if (e.art === 'bildschirm') {
                sp.x = Graphics.width / 2; sp.y = Graphics.height / 2;
                // Browser-Fassung (WeltSkalierung): Die Spielflaeche kann groesser sein als die Menueflaeche 816 x 624 (bis 1110,
                // auch hochkant). Das Randbild waechst mit ihr, sonst bliebe oben und unten ein heller Streifen. Bei 816 x 624 wie bisher.
                var sk = d.skala || 1, sx = sk * Graphics.width / Graphics.boxWidth, sy = sk * Graphics.height / Graphics.boxHeight;
                if (sp.scale.x !== sx || sp.scale.y !== sy) sp.scale.set(sx, sy);
            }
        }
        if (entfernt && T.nachholen && istWelt()) weltEbenen(T, T.zone, false);   // Platz frei: fehlende Ebene der Zone anlegen
        if (t0) { var ms = performance.now() - t0; mess.n++; mess.summe += ms; if (ms > mess.max && !erst) mess.max = ms; }
    }

    var _createLowerLayer = Spriteset_Map.prototype.createLowerLayer;
    Spriteset_Map.prototype.createLowerLayer = function() {
        _createLowerLayer.call(this);
        try { erstelle(this); } catch (e) { abschalten(e); }
    };
    var _ssUpdate = Spriteset_Map.prototype.update;
    Spriteset_Map.prototype.update = function() {
        _ssUpdate.call(this);
        if (kaputt) return;
        takt++;
        try {
            if (!this._weltTiefe) { if (daten() && $gameMap && takt % 30 === 0) erstelle(this); return; }   // Daten kamen spaeter
            aktualisiere(this._weltTiefe, false);
        } catch (e) { abschalten(e); }
    };
    // Teilkartenwechsel: Zone neu pruefen (die Ebenen bleiben, ihr Weltpixel laeuft stetig weiter)
    function nachWechsel() {
        try { var s = SceneManager._scene && SceneManager._scene._spriteset; if (s && s._weltTiefe) s._weltTiefe.zwingen = true; } catch (e) { notiere(e); }
    }
    if (root.WeltNahtlos && WeltNahtlos.afterSwap) WeltNahtlos.afterSwap.push(nachWechsel);

    //-------------------------------------------------------------------------
    // Feldrettung (nach WeltKlang.befreien, darum hier am Ende von Scene_Map.start)
    //-------------------------------------------------------------------------
    var _onAfterLoad = Game_System.prototype.onAfterLoad;
    Game_System.prototype.onAfterLoad = function() {
        _onAfterLoad.call(this);
        geladen = true;
        try { altstand = this.versionId() !== $dataSystem.versionId; } catch (e) { altstand = false; }
    };
    // Dauerhaft feste Ereignisse sperren wie Waende (Nachbesserung 1, 23.12.2026; vorher setzte die Rettung den Spieler etwa
    // zwischen eine Figur und eine Kiste): Prioritaet "wie Figuren", nicht durchlaessig, und auf keiner Seite durchlaessig,
    // wandernd oder mit "Ereignis loeschen". Gegner, Mitstreiter und Tore machen den Weg wieder frei und zaehlen nicht.
    // Dasselbe Modell nutzt gen_world.mjs fuer die Erreichbarkeit der Welt (tiefe_welt.mjs, erreichbarkeit).
    var wand = null;
    function seiteGeht(pg) {
        if (pg.moveType === 1 || pg.moveType === 2) return true;
        if (pg.moveType !== 3) return false;
        var l = (pg.moveRoute && pg.moveRoute.list) || [];
        for (var i = 0; i < l.length; i++) if (l[i].code >= 1 && l[i].code <= 13) return true;
        return false;
    }
    function dauerhaftFest(e) {
        var d = e.event(), ps = (d && d.pages) || [];
        if (!ps.length || !e.isNormalPriority() || e.isThrough() || e._moveType === 1 || e._moveType === 2) return false;
        for (var i = 0; i < ps.length; i++) {
            var pg = ps[i];
            if (pg.priorityType !== 1 || pg.through || seiteGeht(pg)) return false;
            for (var j = 0; j < pg.list.length; j++) if (pg.list[j].code === 214) return false;
        }
        return true;
    }
    function waendeSammeln() {
        var w = {}, es = $gameMap.events();
        for (var i = 0; i < es.length; i++) if (es[i] && !es[i]._erased && dauerhaftFest(es[i])) w[es[i].x + es[i].y * 100000] = true;
        return w;
    }
    function imWeg(x, y) { return !!(wand && wand[x + y * 100000]); }
    function ausgaenge(x, y) {
        var n = 0;
        for (var d = 2; d <= 8; d += 2) {
            var x2 = $gameMap.roundXWithDirection(x, d), y2 = $gameMap.roundYWithDirection(y, d);
            if ($gameMap.isValid(x2, y2) && $gamePlayer.isMapPassable(x, y, d) && !imWeg(x2, y2)) n++;
        }
        return n;
    }
    function feldFrei(x, y) {
        if (!$gameMap.isValid(x, y) || $gameMap.eventsXy(x, y).length) return false;
        var vs = $gameMap.vehicles();
        for (var i = 0; i < vs.length; i++) if (vs[i] && vs[i]._mapId === $gameMap.mapId() && vs[i].pos(x, y)) return false;
        return ausgaenge(x, y) > 0;
    }
    // Meer (Weltkarten): A1-Art 8 auf Ebene 0 (Seen und Fluesse haben die Arten 0, 4 und 10)
    function meer(x, y) { var t = $gameMap.tileId(x, y, 0); return t >= 2048 && Math.floor((t - 2048) / 48) === 8; }
    // Gebiet ab (x0, y0) zu Fuss: { n, offen, gesehen } - offen = Meer daneben (per Schiff; nicht bei streng), Kartenrand erreicht
    // (die Welt geht auf der Nachbarkarte weiter) oder mehr als grenze Felder. Strassen und Orte zaehlen nicht als offen: ein
    // abgeschnittenes Wegstueck ist auch eine Tasche.
    function gebiet(x0, y0, grenze, streng) {
        var gesehen = {}, liste = [x0 + y0 * 100000], n = 0, welt = istWelt();
        gesehen[liste[0]] = true;
        for (var h = 0; h < liste.length; h++) {
            var x = liste[h] % 100000, y = Math.floor(liste[h] / 100000);
            n++;
            if (n > grenze) return { n: n, offen: true, gesehen: gesehen };
            for (var d = 2; d <= 8; d += 2) {
                var x2 = $gameMap.roundXWithDirection(x, d), y2 = $gameMap.roundYWithDirection(y, d);
                if (!$gameMap.isValid(x2, y2)) return { n: n, offen: true, gesehen: gesehen };
                if (welt && !streng && meer(x2, y2)) return { n: n, offen: true, gesehen: gesehen };
                var k = x2 + y2 * 100000;
                if (gesehen[k] || !$gamePlayer.isMapPassable(x, y, d) || imWeg(x2, y2)) continue;
                gesehen[k] = true; liste.push(k);
            }
        }
        return { n: n, offen: false, gesehen: gesehen };
    }
    // naechstes Feld (Ringe um den Spieler, ohne Ruecksicht auf Wege), das bed(x, y) erfuellt
    function naechstes(x0, y0, radius, bed) {
        for (var r = 1; r <= radius; r++) {
            for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) {
                if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
                var x = x0 + dx, y = y0 + dy;
                if (bed(x, y)) return { x: x, y: y };
            }
        }
        return null;
    }
    function raum(x, y) { var g = gebiet(x, y, 30); return g.offen || g.n >= 30; }
    // Erreichbarkeit der Welt (data/WeltTiefe.json, von gen_world.mjs aus den fertigen Weltkarten berechnet; Nachbesserung 1,
    // 23.12.2026): je Weltfeld 1 = zu Fuss vom Weltstart erreichbar, 2 = nur per Schiff (Land am Meer), 0 = sonst.
    // Vorher galt ein Gebiet am Rand der geladenen Teilkarte als offen, auch wenn es auf der Nachbarkarte geschlossen war.
    // LZString-Base64, erst beim Laden eines alten Spielstands auf der Welt entpackt.
    var erreichbar = null;
    function erreichbarkeit() {
        if (erreichbar === null) {
            erreichbar = false;
            var e = daten() && D.erreichbar;
            if (e && e.daten && root.LZString) {
                var s = LZString.decompressFromBase64(e.daten);
                if (s && s.length === e.breite * e.hoehe) erreichbar = { s: s, b: e.breite, h: e.hoehe };
                else notiere('data/WeltTiefe.json: Erreichbarkeit passt nicht');
            }
        }
        return erreichbar || null;
    }
    function erreichbarBei(E, x, y) {                     // x, y: Felder der geladenen Teilkarte
        var c = WeltNahtlos.chunkOf($gameMap.mapId()), wx = c.cx * WeltNahtlos.K - WeltNahtlos.R + x, wy = c.cy * WeltNahtlos.K - WeltNahtlos.R + y;
        if (wx < 0 || wy < 0 || wx >= E.b || wy >= E.h) return 0;
        return E.s.charCodeAt(wy * E.b + wx) - 48;
    }
    function rette() {
        var p = root.$gamePlayer;
        if (!p || !$gameMap || p.isInVehicle() || p.isThrough() || p.isTransparent()) return;
        var vx = p.x, vy = p.y, ziel = null, gruende = [];
        wand = waendeSammeln();
        try {
            if (geladen && ausgaenge(p.x, p.y) === 0) {    // Fall A (nach dem Laden): vom eigenen Feld fuehrt keine Richtung weg
                ziel = naechstes(vx, vy, 20, function(x, y) { return feldFrei(x, y) && raum(x, y); }) || naechstes(vx, vy, 20, feldFrei);
                if (ziel) { p.locate(ziel.x, ziel.y); gruende.push('kein Ausgang'); }
            }
            var E = altstand && istWelt() ? erreichbarkeit() : null;
            if (E) {                                       // Fall B: alter Spielstand auf der Welt abseits aller Wege
                if (erreichbarBei(E, p.x, p.y) === 0) {
                    // Ziel: naechstes freies Feld mit Bewegungsraum, das zu Fuss vom Weltstart erreichbar ist (bis 120 Felder)
                    var z1 = naechstes(p.x, p.y, 120, function(x, y) { return $gameMap.isValid(x, y) && erreichbarBei(E, x, y) === 1 && feldFrei(x, y) && raum(x, y); });
                    if (z1) { gruende.push('nicht erreichbar (' + p.x + ',' + p.y + ')'); p.locate(z1.x, z1.y); ziel = z1; }
                }
            } else if (altstand && istWelt()) {            // ohne Erreichbarkeit (alte Daten): rundum geschlossenes Gebiet
                var g = gebiet(p.x, p.y, TASCHE_MAX);
                if (!g.offen) {
                    // Ziel: naechstes freies Feld ausserhalb der Tasche in einem offenen Gebiet (streng: eine Insel am Meer zaehlt nicht,
                    // der Spieler hat dort kein Schiff); erst im Umkreis 20, dann Strasse/Ort (Region 0) bis 120, dann jedes Feld bis 60.
                    // Felder anderer geschlossener Taschen (etwa zwischen Haeusern und Zaeunen) merken und ueberspringen.
                    var zu = g.gesehen, versuche = 0;
                    var gut = function(strasse) {
                        return function(x, y) {
                            if (versuche >= 60 || !$gameMap.isValid(x, y) || zu[x + y * 100000]) return false;
                            if (strasse && $gameMap.regionId(x, y) !== 0) return false;
                            if (!feldFrei(x, y)) return false;
                            versuche++;
                            var g2 = gebiet(x, y, TASCHE_MAX, true);
                            if (!g2.offen) for (var k in g2.gesehen) if (g2.gesehen.hasOwnProperty(k)) zu[k] = true;
                            return g2.offen;
                        };
                    };
                    var z2 = naechstes(p.x, p.y, 20, gut(false));
                    if (!z2) { versuche = 0; z2 = naechstes(p.x, p.y, 120, gut(true)); }
                    if (!z2) { versuche = 0; z2 = naechstes(p.x, p.y, 60, gut(false)); }
                    if (z2) { p.locate(z2.x, z2.y); ziel = z2; gruende.push('geschlossenes Gebiet (' + g.n + ' Felder)'); }
                }
            }
        } finally { wand = null; }
        if (gruende.length) gerettet.push({ karte: $gameMap.mapId(), von: [vx, vy], nach: [ziel.x, ziel.y], grund: gruende.join(', ') });
    }
    var _smStart = Scene_Map.prototype.start;
    Scene_Map.prototype.start = function() {
        _smStart.call(this);                               // enthaelt WeltKlang.befreien (Plugin davor)
        try { rette(); } catch (e) { notiere(e); }
        altstand = geladen = false;                        // Feldrettung nur beim ersten Kartenstart nach dem Laden
    };

    //-------------------------------------------------------------------------
    // Test-Schnittstelle
    //-------------------------------------------------------------------------
    WT.zustand = function() {
        var s = SceneManager._scene && SceneManager._scene._spriteset, T = s && s._weltTiefe;
        return {
            aktiv: !!(T && T.box.visible && sichtbar()),
            zone: T ? T.zone : null,
            ebenen: T ? T.ebenen.map(function(e) {
                return { name: e.name, bild: e.bild, art: e.art, geladen: !!(e.bmp && e.bmp.isReady()), deckkraft: Math.round(e.o), ziel: e.ziel,
                         ox: e.sp.origin ? e.sp.origin.x : e.sp.x, oy: e.sp.origin ? e.sp.origin.y : e.sp.y };
            }) : [],
            gerettet: gerettet.slice(),
            fehler: fehler.slice(),
            daten: !!daten(),
            messung: { bilder: mess.n, mittelMs: mess.n ? mess.summe / mess.n : 0, maxMs: mess.max }
        };
    };
    WT.aus = function(b) { testAus = !!b; };
})();
