//=============================================================================
// WeltKlang.js
//=============================================================================
/*:
 * @plugindesc Gebietsmusik, Raumklang und Umgebungsgeraeusche fuer die offene Welt (braucht WeltNahtlos).
 * @author Open-World-RPG
 *
 * @param Pausenschalter
 * @desc Ist dieser Schalter AN, ruhen Gebietsmusik, Schleifen und Laute (fuer Zwischensequenzen). 0 = keiner.
 * @default 30
 *
 * @param Protokoll
 * @desc Laenge des Test-Protokolls (Eintraege).
 * @default 300
 *
 * @help
 * Alle Daten kommen aus data/WeltKlang.json (erzeugt von Werkzeuge/world/klang.mjs):
 * Zonenraster (8 x 8 Felder je Zelle), Musik und Grundgeraeusch je Gebiet und Ort,
 * Klangquellen (Lagerfeuer, Brunnen, Tiere, Schmiede ...), Wasser, Raumklang.
 *
 * - Auf den Teilkarten der Welt waehlt das Plugin Musik (BGM) und Grundgeraeusch
 *   (BGS) nach der Zone der Figur und blendet weich ueber (mit Hysterese).
 * - Innenraeume und Dungeons spielen ihr Karten-Autoplay (leiser Ortstitel,
 *   Raumton). Das Plugin legt dort nur Kaminfeuer und Raumlaute darueber.
 * - Schleifen (Feuer, Brunnen, Fluss, Kueste) laufen als eigene MV-WebAudio-
 *   Puffer und folgen dem BGS-Regler; Einzellaute folgen dem SE-Regler.
 * - Es werden nur vorhandene Klangdateien unveraendert abgespielt.
 * - Alte Spielstaende: Titel, die nicht mehr mitgeliefert werden (WeltKlang.json
 *   "veraltet", z. B. Ship1 aus v0.1), ersetzt das Plugin beim Laden. Stammt der
 *   Spielstand aus einem anderen Datenstand (Versions-ID), und fuehrt auf einer
 *   Weltkarte von der Stelle des Spielers kein Weg mehr hinaus, setzt es ihn auf
 *   das naechste freie Feld. Das Neuladen der Karte zaehlt dabei wie das Laden
 *   selbst: Musik und Raumton laufen ohne neue Blende weiter.
 *
 * Plugin-Befehle:
 *   WeltKlang aus    Gebietsmusik, Schleifen und Laute ruhen
 *   WeltKlang an     wieder an (gleicht sofort ab)
 *   WeltKlang neu    sofort neu auswerten
 *
 * Fuer andere Plugins: WeltKlang.pausenPruefer (Liste von Funktionen; liefert
 * eine true, ruht WeltKlang). Standard: Action-Kampfsystem kaempft (AK.inCombat).
 * Faellt das Plugin aus, spielt die Welt wie in v0.1 "Field1".
 */

var WeltKlang = WeltKlang || {};

(function(root) {
    'use strict';
    var WK = root.WeltKlang || (root.WeltKlang = {});

    //-------------------------------------------------------------------------
    // 1. Reine Funktionen (ohne MV, laufen auch in Node fuer klang_sim.mjs)
    //-------------------------------------------------------------------------
    // Abfall mit der Entfernung: 1 bis kern, 0 ab radius, dazwischen quadratisch
    WK.abfall = function(d, kern, radius) {
        if (d <= kern) return 1;
        if (d >= radius) return 0;
        var t = 1 - (d - kern) / (radius - kern);
        return t * t;
    };
    // Lautstaerke eines Einzellauts an einer Punktquelle: innerhalb des Radius nie unter "mindest"
    // (am Rand genau mindest, bis kern voll); ausserhalb des Radius 0
    WK.lautStaerke = function(v, d, kern, radius, mindest) {
        if (d > radius) return 0;
        var f = WK.abfall(d, kern, radius);
        return v > mindest ? mindest + (v - mindest) * f : v * f;
    };
    // Zonen-Nr. an einem Weltfeld (0 Binnenwasser, 1 Meer, 2.. Gebiete, danach Orte)
    WK.zoneNrBei = function(D, wx, wy) {
        var r = D.raster;
        var cx = Math.max(0, Math.min(r.breite - 1, Math.floor(wx / r.zelle)));
        var cy = Math.max(0, Math.min(r.hoehe - 1, Math.floor(wy / r.zelle)));
        return r.daten.charCodeAt(cy * r.breite + cx) - 48;
    };
    // wie zoneNrBei, aber in einer Wasserzelle die haeufigste Landzone in Ringen bis 4 Zellen (sonst Gruenmark)
    WK.zoneOderNahe = function(D, wx, wy) {
        var nr = WK.zoneNrBei(D, wx, wy);
        if (nr >= 2) return nr;
        var r = D.raster, cx = Math.floor(wx / r.zelle), cy = Math.floor(wy / r.zelle);
        for (var ring = 1; ring <= 4; ring++) {
            var zahl = {}, best = -1, bz = 0;
            for (var dy = -ring; dy <= ring; dy++) for (var dx = -ring; dx <= ring; dx++) {
                if (Math.max(Math.abs(dx), Math.abs(dy)) !== ring) continue;
                var x = cx + dx, y = cy + dy;
                if (x < 0 || y < 0 || x >= r.breite || y >= r.hoehe) continue;
                var z = r.daten.charCodeAt(y * r.breite + x) - 48;
                if (z < 2) continue;
                zahl[z] = (zahl[z] || 0) + 1;
            }
            for (var k in zahl) {
                var n = Number(k);
                if (zahl[k] > bz || (zahl[k] === bz && n < best)) { bz = zahl[k]; best = n; }
            }
            if (best >= 2) return best;
        }
        return 2;
    };
    // Entscheidung je neuem Feld. z = {zone, kand, n, seit, vorher}; neu = Zonen-Nr. am neuen Feld.
    // Liefert true, wenn die Zone jetzt wechselt (z ist dann schon umgestellt).
    WK.entscheide = function(z, neu, istSchritt, bild, R, info) {
        if (info.neutral(neu)) return false;                                   // Wasser: Zaehler ruht
        if (neu === z.zone) { z.kand = -1; z.n = 0; return false; }
        if (istSchritt) { if (neu === z.kand) z.n++; else { z.kand = neu; z.n = 1; } }
        else if (neu !== z.kand) return false;
        var rein = info.istOrt(neu), raus = info.istOrt(z.zone);
        var noetig = rein ? R.schritteOrtRein : raus ? R.schritteOrtRaus : R.schritteGebiet;
        if (neu === z.vorher && bild - z.seit < R.rueckkehrSek * 60 / info.zeitraffer) noetig *= 2;   // Rueckkehrsperre
        if (z.n < noetig) return false;
        if (!rein && bild - z.seit < R.mindestSek * 60 / info.zeitraffer) return false;              // Mindestdauer, Ort betreten ausgenommen
        z.vorher = z.zone; z.zone = neu; z.kand = -1; z.n = 0; z.seit = bild;
        return true;
    };
    // Hilfsobjekt fuer entscheide
    WK.info = function(D, zeitraffer) {
        return {
            neutral: function(nr) { return nr < 2; },
            istOrt: function(nr) { var z = D.zonen[nr]; return !!(z && z.art === 'ort'); },
            zeitraffer: zeitraffer || 1
        };
    };

    if (typeof Scene_Map === 'undefined') return;   // ab hier nur im Spiel

    //-------------------------------------------------------------------------
    // 2. Im Spiel
    //-------------------------------------------------------------------------
    var P = PluginManager.parameters('WeltKlang');
    var PAUSE_SW = Number(P['Pausenschalter'] || 0);
    var PROTO_MAX = Number(P['Protokoll'] || 300);
    var NOT_BGM = { name: 'Field1', volume: 80, pitch: 100, pan: 0 };   // Notbetrieb wie v0.1

    var D = null;            // gepruefte Daten
    var kaputt = false;      // Notbetrieb fuer die Sitzung
    var S = null;            // fluechtiger Zustand (steht nicht im Spielstand)

    WK.zeitraffer = 1;
    WK.protokoll = [];
    WK.messung = { bilder: 0, summeMs: 0, maxMs: 0 };
    WK.pausenPruefer = [function() { return !!(root.AK && root.AK.inCombat); }];
    WK._testFehler = false;

    function neuerZustand() {
        return {
            bild: 0, zone: -1, kand: -1, n: 0, seit: -100000, vorher: -1, feld: -1, swapBild: -100, blendeBis: 0,
            merk: null, landen: false, nachLaden: false, erzwingen: false, aus: false, pausiert: false,
            wasser: [], schichten: {}, auslaeufer: { bgm: null, bgs: null }, wartet: { bgm: null },
            faellig: {}, lautFrei: 0, artFrei: {}, serie: [], raum: null, karte: 0, welt: false, duck: 1, geduckt: null, bgsVorher: null
        };
    }
    S = neuerZustand();

    function protokoll(e) {
        e.b = S ? S.bild : 0;
        e.f = Graphics.frameCount;
        WK.protokoll.push(e);
        if (WK.protokoll.length > PROTO_MAX) WK.protokoll.shift();
    }
    function zufall(ab) { return ab[0] + Math.random() * (ab[1] - ab[0]); }
    function klemme(v) { return v < -1 ? -1 : v > 1 ? 1 : v; }
    function mobil() { return !!(Utils.isMobileDevice && Utils.isMobileDevice()); }
    function welt() { return !!(root.WeltNahtlos && $gameMap && WeltNahtlos.isWorldMap($gameMap.mapId())); }
    function weltReal() {
        var c = WeltNahtlos.chunkOf($gameMap.mapId());
        return { x: c.cx * WeltNahtlos.K + $gamePlayer._realX - WeltNahtlos.R, y: c.cy * WeltNahtlos.K + $gamePlayer._realY - WeltNahtlos.R };
    }
    function istOrt(nr) { var z = D && D.zonen[nr]; return !!(z && z.art === 'ort'); }
    function fahrtAktiv() { return $gamePlayer.isInVehicle() && !$gamePlayer._vehicleGettingOff; }

    // Fehlerschutz: jeder Hook laeuft hier durch; der erste Fehler schaltet auf Notbetrieb
    function sicher(fn, self, a) {
        if (kaputt) return undefined;
        try { return fn.call(self, a); } catch (e) { abschalten(e); return undefined; }
    }
    function abschalten(e) {
        if (kaputt) return;
        kaputt = true;
        try { console.error('WeltKlang abgeschaltet:', e); } catch (e1) { /* nichts */ }
        try { duckLoesen(true); } catch (e4) { /* nichts */ }
        try { allesStoppen(0.5); } catch (e2) { /* nichts */ }
        protokoll({ art: 'notbetrieb', info: String((e && e.message) || e) });
        try { if (welt()) notbetriebWelt(true); } catch (e3) { /* nichts */ }
    }
    function notbetriebWelt(weich, zuFuss) {
        // an Bord bleibt die Fahrzeugmusik, Field1 erst zu Fuss. zuFuss: Aufruf beim Aussteigen (Game_Vehicle.getOff ruft
        // replayWalkingBgm, bevor MV _vehicleGettingOff setzt; isInVehicle() ist dort noch true)
        if (!zuFuss && root.$gamePlayer && $gamePlayer.isInVehicle() && !$gamePlayer._vehicleGettingOff) return;
        AudioManager.playBgm(NOT_BGM);
        if (AudioManager._currentBgs && AudioManager._currentBgs.name) { if (weich) AudioManager.fadeOutBgs(1); else AudioManager.stopBgs(); }
    }
    // Notbetrieb und Szenen (Nachbesserung 1, 23.12.2026): Eine Szene schaltet den Pausenschalter an und spielt ihre eigene Musik.
    // Bisher spielte ihre Musik im Notbetrieb nach dem Ende weiter bis zum naechsten Kartenwechsel (der Rueckfall in den Szenen
    // laeuft nur ohne WeltKlang), und nach einem Kampf mitten in der Szene (Ueberfall) setzte der Kartenstart Field1 ein und
    // stoppte ihren Hintergrundklang. Jetzt: waehrend der Szene laesst der Notbetrieb die Musik in Ruhe; endet sie (Schalter aus),
    // kommt auf der Welt wieder Field1, sonst das Autoplay der Karte (wie der Rueckfall ohne WeltKlang in szene_bausteine.mjs).
    var notSzene = null;
    function szeneLaeuft() { return !!(PAUSE_SW > 0 && root.$gameSwitches && $gameSwitches.value(PAUSE_SW)); }
    function notbetriebSzene() {
        if (!(PAUSE_SW > 0) || !root.$gameMap || !root.$dataMap || $gameMap.mapId() <= 0) return;
        var an = szeneLaeuft();
        if (notSzene === true && !an) {
            if (welt()) notbetriebWelt(true);
            else { if ($dataMap.autoplayBgm || $dataMap.autoplayBgs) $gameMap.autoplay(); if (!$dataMap.autoplayBgm) AudioManager.fadeOutBgm(2); }
            protokoll({ art: 'notszene', info: 'Szene zu Ende: Kartenklang' });
        }
        notSzene = an;
    }

    //-------------------------------------------------------------------------
    // Daten laden (data/WeltKlang.json)
    //-------------------------------------------------------------------------
    // Fehlt die Datei, startet das Spiel sofort im Notbetrieb (Spezifikation 4.2):
    // - Ladefehler (Netzfehler, file:// ohne Datei, Windows-Fassung) und Handy-HTML (nicht eingebettet): MV setzt _errorUrl
    //   und hielte mit "Failed to load" an. Der Hook auf checkError nimmt den Fehler zurueck (Nachbesserung 3).
    // - HTTP-Fehler (404 ...), abgebrochene Anfrage, Zeitueberschreitung, unlesbare Datei: MV meldet nichts und wartete
    //   ewig. Die Anfrage wird darum beim Laden gefangen und ihr Ergebnis hier ausgewertet (Restliste, 15.12.2026).
    // - Haengt die Anfrage ohne Antwort, startet das Spiel wie bisher nach 5 s im Notbetrieb.
    function datenFehlen(grund) { if (!root.$dataWeltKlang) root.$dataWeltKlang = { fehlt: true, grund: grund }; }
    function ladeWache(xhr) {
        var onload = xhr.onload;
        xhr.onload = function() {
            if (!(xhr.status < 400)) { datenFehlen('HTTP ' + xhr.status); return; }
            try { if (onload) onload.apply(this, arguments); } catch (e) { datenFehlen('unlesbar'); }
            datenFehlen('leer');                            // nur, falls MV nichts gesetzt hat
        };
        xhr.onabort = function() { datenFehlen('abgebrochen'); };
        xhr.ontimeout = function() { datenFehlen('Zeitueberschreitung'); };
    }
    var _ldb = DataManager.loadDatabase;
    DataManager.loadDatabase = function() {
        _ldb.call(this);
        WK._ladeStart = Date.now(); WK._fehltSeit = 0; WK._ladeXhr = null;
        var xp = root.XMLHttpRequest && XMLHttpRequest.prototype, send = xp && xp.send;
        if (xp) xp.send = function() { if (!WK._ladeXhr) WK._ladeXhr = this; return send.apply(this, arguments); };
        try { this.loadDataFile('$dataWeltKlang', 'WeltKlang.json'); } finally { if (xp) xp.send = send; }
        if (WK._ladeXhr) { try { ladeWache(WK._ladeXhr); } catch (e) { WK._ladeXhr = null; } }
    };
    var _checkError = DataManager.checkError;
    DataManager.checkError = function() {
        var u = DataManager._errorUrl;
        if (u && /(^|\/)WeltKlang\.json$/.test(u)) {
            DataManager._errorUrl = null;
            datenFehlen('Ladefehler');
            if (!WK._fehltSeit) WK._fehltSeit = Date.now();
        }
        _checkError.call(this);
    };
    var _idl = DataManager.isDatabaseLoaded;
    DataManager.isDatabaseLoaded = function() {
        if (!_idl.call(this)) {
            // MV merkt sich nur den ersten Ladefehler: kam hinter dem zurueckgenommenen ein zweiter, nach 20 s doch melden
            if (WK._fehltSeit && !DataManager._errorUrl && Date.now() - WK._fehltSeit > 20000) {
                for (var i = 0; i < this._databaseFiles.length; i++) {
                    if (!root[this._databaseFiles[i].name]) { DataManager._errorUrl = 'data/' + this._databaseFiles[i].src; break; }
                }
            }
            return false;
        }
        if (root.$dataWeltKlang) return true;
        // Sicherung wie bisher: haengt die Anfrage ohne Antwort (oder ist keine gefangen), nach 5 s im Notbetrieb starten
        if (WK._ladeStart && Date.now() - WK._ladeStart > 5000) { datenFehlen(WK._ladeXhr ? 'keine Antwort' : 'nicht geladen'); return true; }
        return false;
    };
    function pruefeDaten() {
        if (D || kaputt) return !kaputt;
        var d = root.$dataWeltKlang;
        if (!root.WeltNahtlos || !WeltNahtlos.afterSwap) { abschalten(new Error('WeltNahtlos fehlt')); return false; }
        if (!d || d.fehlt || d.version !== 1 || !d.raster || !d.raster.daten || d.raster.daten.length !== d.raster.breite * d.raster.hoehe || d.raster.daten.length !== 15625) {
            abschalten(new Error('data/WeltKlang.json fehlt oder passt nicht' + (d && d.grund ? ' (' + d.grund + ')' : '')));
            return false;
        }
        D = d;
        // Quellen nach Typ trennen (Schleifen / Einzellaute)
        D._schleifen = []; D._laute = []; D._lautPos = {}; D._tierJe = {};
        for (var i = 0; i < D.quellen.length; i++) {
            var q = D.quellen[i], a = D.quellArten[q[0]];
            if (!a) continue;
            var e = { id: 'q' + i, art: q[0], x: q[1], y: q[2], a: a };
            (a.typ === 'schleife' ? D._schleifen : D._laute).push(e);
            if (a.typ !== 'schleife') D._lautPos[e.x + ',' + e.y] = e;
        }
        return true;
    }
    // Bewegliche Tiere (Restliste 15.12.2026): Eine Tier-Quelle steht an der Startstelle ihres Events "Tier". Einmal je Teilkarte
    // werden die Tier-Events aus $dataMap ueber diese Startstelle (in Weltkoordinaten) den Quellen zugeordnet: Quellen-id -> Event-ID.
    // pflegeLaute rechnet Abstand und Richtung dann von der aktuellen Stelle des Events aus (WeltNahtlos: Teilkarte -> Welt).
    // Ein Tier ohne Event auf der aktuellen Teilkarte klingt von der gespeicherten Stelle. Die Event-IDs sind je Teilkarte
    // verschieden (Randkopien), darum keine IDs in WeltKlang.json.
    function tiereDerKarte() {
        var id = $gameMap.mapId(), t = D._tierJe[id];
        if (t) return t;
        var c = WeltNahtlos.chunkOf(id), evs = $dataMap && $dataMap.events;
        if (!c || !evs) return {};                          // Karte noch nicht geladen: nichts merken
        t = D._tierJe[id] = {};
        var ox = c.cx * WeltNahtlos.K - WeltNahtlos.R, oy = c.cy * WeltNahtlos.K - WeltNahtlos.R;
        for (var i = 1; i < evs.length; i++) {
            var e = evs[i], q = e && e.name === 'Tier' ? D._lautPos[(ox + e.x) + ',' + (oy + e.y)] : null;
            if (q) t[q.id] = e.id;
        }
        return t;
    }

    //-------------------------------------------------------------------------
    // Musik und BGS wechseln (MV kann nicht ueberblenden: alten Puffer abkoppeln)
    //-------------------------------------------------------------------------
    // Geplante Huellkurve je Puffer: letztes Segment {g, t0, v0, t1, v1} (linear von v0 bei t0 nach v1 bei t1, danach v1).
    // Gepflegt von rampe() und den Hooks auf _createNodes, fadeIn, fadeOut und den volume-Setter (Abschnitt Hooks).
    // Neue Rampen starten beim geplanten Wert, nie bei gain.value: das meldet den neuen Wert erst nach dem naechsten
    // Renderblock (frische Knoten den Grundwert 1), je nach Audiopuffer des Geraets 10 bis 170 ms lang (Nachbesserung 3).
    function planWert(buf, t) {
        var p = buf._wkPlan;
        if (!p || p.g !== buf._gainNode) return buf._volume * faktor(buf);
        if (t >= p.t1) return p.v1;
        if (t <= p.t0) return p.v0;
        return p.v0 + (p.v1 - p.v0) * (t - p.t0) / (p.t1 - p.t0);
    }
    function planSetzen(buf, t0, v0, t1, v1) { buf._wkPlan = { g: buf._gainNode, t0: t0, v0: v0, t1: t1, v1: v1 }; }
    // ME-Daempfung des aktuellen BGS (markiert mit _wkGeduckt): MVs eigene Lautstaerke-Aufrufe halten sie ein
    function faktor(buf) { return buf && buf._wkGeduckt && !kaputt && S && S.duck < 1 ? S.duck : 1; }
    // Neues Segment ab t beim Wert von: Geplantes ab t verwerfen, Startpunkt setzen (Nachbesserung 4, 15.12.2026).
    // Ist der Knoten aelter als t (vor t liegt mindestens MVs setValueAtTime vom Anlegen), als Rampenende: Chrome rechnet
    // ein setValueAtTime bei t erst ab ceil(t * Abtastrate). Liegt das durch Rundung knapp ueber der Blockgrenze, gilt fuer
    // den ersten Wert des naechsten Renderblocks noch das letzte Ereignis davor, nach cancelScheduledValues also der
    // Startwert der vorigen Rampe (ein Ausreisser je etwa zehnter Neuplanung einer laufenden Rampe). Ein Rampenende bei t
    // wird dagegen stetig angenaehert. Knoten im selben Moment angelegt (t gleich _wkErst): setValueAtTime, denn auf leerer
    // Zeitleiste begaenne eine Rampe beim Grundwert 1 des Knotens.
    function ansetzen(buf, g, t, von) {
        g.cancelScheduledValues(t);
        if (buf._wkErstG === buf._gainNode && t > buf._wkErst) g.linearRampToValueAtTime(von, t);
        else g.setValueAtTime(von, t);
    }
    function rampe(buf, ziel, sek, merken) {               // Lautstaerke-Rampe wie MVs fadeIn/fadeOut
        if (!buf) return;
        var ctx = WebAudio._context, g = buf._gainNode && buf._gainNode.gain;
        if (!ctx || !g) { if (merken) buf._volume = ziel; return; }   // noch nicht gestartet: _volume gilt beim Start
        var t = ctx.currentTime, von = planWert(buf, t), bis = t + Math.max(0.02, sek);
        if (merken) buf._volume = ziel;
        // Kein cancelAndHoldAtTime: Chrome faellt damit bei Rampen im 100-ms-Takt immer wieder auf 0 (Pruefung 15.12.2026).
        ansetzen(buf, g, t, von); g.linearRampToValueAtTime(ziel, bis);
        planSetzen(buf, t, von, bis, ziel);
    }
    // ME-Daempfung: nur der aktuelle, nicht ausgeblendete BGS (AudioManager._currentBgs), nicht in der Pause.
    // Der gedaempfte Puffer ist markiert (S.geduckt); nur er wird zurueckgeholt, und nur solange er der aktuelle ist.
    function duckAktualisieren() {                          // true: die Daempfung hat sich geaendert
        var duck = AudioManager._meBuffer ? D.regeln.duckMe : 1;
        if (duck === S.duck) return false;
        S.duck = duck;
        return true;
    }
    function duckMarke(buf) {                               // BGS startet waehrend eines ME: gleich gedaempft
        if (!buf || !(S.duck < 1) || S.pausiert) return;
        if (S.geduckt && S.geduckt !== buf) S.geduckt._wkGeduckt = false;
        buf._wkGeduckt = true; S.geduckt = buf;
    }
    function duckPflege() {
        var am = AudioManager, b = am._bgsBuffer, g = S.geduckt;
        var aktuell = b && am._currentBgs && am._currentBgs.name ? b : null;
        var soll = S.duck < 1 && !S.pausiert ? aktuell : null;
        if (g === soll) return;
        var sek = D.regeln.duckSek;
        if (g) { g._wkGeduckt = false; S.geduckt = null; if (g === aktuell) rampe(g, g._volume, sek, false); }
        if (soll) { soll._wkGeduckt = true; S.geduckt = soll; rampe(soll, soll._volume * S.duck, sek, false); }
    }
    function duckLoesen(zurueck) {                          // Kampf, Titel, Notbetrieb: Markierung weg, wahlweise zurueckholen
        var g = S && S.geduckt;
        if (!g) return;
        g._wkGeduckt = false; S.geduckt = null;
        if (zurueck && g === AudioManager._bgsBuffer && AudioManager._currentBgs) rampe(g, g._volume, D ? D.regeln.duckSek : 0.3, false);
    }
    function auslaeuferStopp(kanal) {
        var buf = S.auslaeufer[kanal];
        if (buf) { S.auslaeufer[kanal] = null; buf.stop(); }
    }
    function abkoppeln(kanal, sek) {                        // alten Puffer loesen, er klingt allein aus
        var am = AudioManager, buf = kanal === 'bgm' ? am._bgmBuffer : am._bgsBuffer;
        if (kanal === 'bgm') { am._bgmBuffer = null; am._currentBgm = null; } else { am._bgsBuffer = null; am._currentBgs = null; }
        if (!buf) return;
        auslaeuferStopp(kanal);                             // hoechstens ein Auslaeufer je Kanal
        if (!(sek > 0) || !buf.isPlaying()) { buf.stop(); return; }
        rampe(buf, 0, sek, false); S.auslaeufer[kanal] = buf;
        var zustand = S;
        setTimeout(function() { if (zustand.auslaeufer[kanal] === buf) { zustand.auslaeufer[kanal] = null; buf.stop(); } }, sek * 1000 + 100);
    }
    // Klingt der abgekoppelte Puffer noch aus (Rampe auf 0 nicht zu Ende)?
    function auslaeuferHoerbar(kanal) {
        var a = S.auslaeufer[kanal], ctx = WebAudio._context, p = a && a._wkPlan;
        return !!(a && ctx && a.isPlaying() && p && p.g === a._gainNode && p.v1 === 0 && p.t1 > ctx.currentTime + 0.005);
    }
    function setzeKanal(kanal, soll, art) {
        var am = AudioManager, bgm = kanal === 'bgm', t = D.regeln.blende[art][kanal];   // t = [aus, ein, rampe]
        var ist = bgm ? am._currentBgm : am._currentBgs, buf = bgm ? am._bgmBuffer : am._bgsBuffer;
        var merk = bgm ? S.merk : null;
        if (bgm) {
            S.merk = null;
            // Handy: wartet derselbe Titel schon (Gebietswechsel, dann kurz Menue, Drehen oder stiller Neuaufbau mit Abgleich),
            // bleibt der Start mit seiner Einblendung stehen. Vorher begann ein neuer Abgleich-Start mit 1 s Wartezeit und
            // stoppte den alten Titel mitten im Ausblenden (Nachbesserung 1, 23.12.2026). Ist der alte schon still, gleich los.
            var w = S.wartet.bgm;
            if (w && soll && soll.name && w.a.name === soll.name && !buf) {
                w.a = soll;
                if (!auslaeuferHoerbar('bgm')) w.ab = Math.min(w.ab, S.bild + 1);
                return;
            }
            S.wartet.bgm = null;
        }
        if (!soll || !soll.name) {
            if (ist && ist.name || buf) { abkoppeln(kanal, t[0] || 0.4); protokoll({ art: kanal, name: '', vol: 0, info: art }); }
            if (!bgm) am._currentBgs = null;
            return;
        }
        if (ist && buf && ist.name === soll.name) {         // gleicher Titel: kein Neustart, nur Lautstaerke
            var ziel = (bgm ? am._bgmVolume : am._bgsVolume) * soll.volume / 10000, p = buf._wkPlan;
            buf._volume = ziel;
            // Rampe nur, wenn sich das Ziel (mit ME-Daempfung) wirklich aendert: nach Laden, Menue und Tuer bleibt die Spur unberuehrt
            if (buf._gainNode && !(p && p.g === buf._gainNode && Math.abs(p.v1 - ziel * faktor(buf)) < 1e-4)) rampe(buf, ziel * faktor(buf), t[2], false);
            if (ist.volume !== soll.volume) protokoll({ art: kanal + '~', name: soll.name, vol: soll.volume, info: art });
            ist.volume = soll.volume; ist.pitch = soll.pitch; ist.pan = soll.pan;
            return;
        }
        if (bgm && am._meBuffer) { am.playBgm(soll, 0); protokoll({ art: 'bgm', name: soll.name, vol: soll.volume, info: art + ' nach ME' }); return; }   // MV startet ihn nach dem ME
        var pos = merk && merk.name === soll.name ? (merk.pos || 0) : 0;  // Fortsetzen an gemerkter Stelle
        abkoppeln(kanal, t[0]);
        if (bgm && mobil() && t[0] > 0) { S.wartet.bgm = { a: soll, pos: pos, ein: t[1], ab: S.bild + Math.ceil(t[0] * 60) }; return; }
        starte(kanal, soll, pos, t[1], art);
    }
    function starte(kanal, a, pos, ein, art) {
        var am = AudioManager;
        if (kanal === 'bgm') am.playBgm(a, pos); else am.playBgs(a, 0);
        var buf = kanal === 'bgm' ? am._bgmBuffer : am._bgsBuffer;
        if (kanal === 'bgs') duckMarke(buf);                // laeuft ein ME: gedaempft starten
        if (buf && ein > 0 && !(kanal === 'bgm' && am._meBuffer)) buf.fadeIn(ein);   // MV: wartet selbst aufs Laden
        S.blendeBis = Math.max(S.blendeBis, S.bild + Math.ceil(Math.max(ein, 0.5) * 60));
        protokoll({ art: kanal, name: a.name, vol: a.volume, info: (art || '') + (pos ? ' ab ' + pos.toFixed(1) : '') });
    }
    // Musik und Grundgeraeusch der aktiven Zone setzen
    function anwenden(art) {
        if (fahrtAktiv()) { fahrzeugAbgleich(art); return; }
        var z = D.zonen[S.zone];
        if (!z || !z.bgm) return;
        setzeKanal('bgm', z.bgm, art);
        setzeKanal('bgs', z.bgs, art);
    }
    function fahrzeugAbgleich(art) {
        var v = $gamePlayer.vehicle(); if (!v) return;
        var m = S.merk;
        setzeKanal('bgm', v._bgm || v.vehicle().bgm, art);
        setzeKanal('bgs', D.fahrzeug.bgs, art);
        S.merk = m;                                          // Gehmusik fuer die Landung behalten
    }
    // Haus oder Dungeon: an das Karten-Autoplay angleichen (nach dem Laden, nach der Pause)
    function angleichenAnKarte(art) {
        var m = S.merk;
        if ($dataMap.autoplayBgm) setzeKanal('bgm', $dataMap.bgm, art);
        if ($dataMap.autoplayBgs) setzeKanal('bgs', $dataMap.bgs, art);
        S.merk = m;
    }
    // Zone am Feld der Figur sofort setzen (ohne Hysterese)
    function zoneSofort() {
        var p = WeltNahtlos.worldPos(), nr = WK.zoneOderNahe(D, p.x, p.y);
        if (nr !== S.zone) { S.vorher = S.zone; S.zone = nr; S.seit = S.bild; protokoll({ art: 'zone', name: D.zonen[nr].key, info: 'sofort' }); }
        S.kand = -1; S.n = 0;
    }

    //-------------------------------------------------------------------------
    // Schleifen (Feuer, Brunnen, Wasser, Kamin): eigene MV-WebAudio-Puffer
    //-------------------------------------------------------------------------
    function wasserScan() {
        S.wasser = [];
        var W = D.wasser, dm = $dataMap; if (!W || !dm) return;
        var w = dm.width, h = dm.height, data = dm.data, off = 5 * w * h;
        var px = $gamePlayer.x, py = $gamePlayer.y, RAD = D.regeln.scanRadius || 8;
        var arten = [], k;
        for (k in W) if (W.hasOwnProperty(k)) arten.push({ w: W[k], reg: W[k].regionen, sum: 0, sx: 0 });
        var land = function(x, y) {
            if (x < 0 || y < 0 || x >= w || y >= h) return false;
            var r = data[off + y * w + x] || 0;
            return r !== 1 && r !== 2 && r !== 12 && r !== 13;
        };
        for (var dy = -RAD; dy <= RAD; dy++) {
            var y = py + dy; if (y < 0 || y >= h) continue;
            for (var dx = -RAD; dx <= RAD; dx++) {
                var x = px + dx; if (x < 0 || x >= w) continue;
                var r = data[off + y * w + x] || 0;
                if (r === 0 || r === 3 || r > 13) continue;
                var d = -1;
                for (var i = 0; i < arten.length; i++) {
                    var a = arten[i];
                    if (a.reg.indexOf(r) < 0) continue;
                    if (a.w.nurUfer && !(land(x + 1, y) || land(x - 1, y) || land(x, y + 1) || land(x, y - 1))) continue;
                    if (d < 0) d = Math.sqrt(dx * dx + dy * dy);
                    var f = WK.abfall(d, a.w.kern || 1, a.w.radius);
                    if (f > 0) { a.sum += f; a.sx += f * dx; }
                }
            }
        }
        for (k = 0; k < arten.length; k++) {
            var b = arten[k];
            if (b.sum <= 0) continue;
            var st = Math.min(1, b.sum / b.w.norm);
            S.wasser.push({ datei: b.w.datei, vol: b.w.vol * st, pan: klemme(b.sx / b.sum / 6) * (D.regeln.panWasser || 0.5) });
        }
    }
    function sammleWunsch() {
        var out = [], R = D.regeln, i;
        if (S.pausiert || !(AudioManager._bgsVolume > 0)) return out;
        if (S.welt) {
            var p = weltReal();
            for (i = 0; i < D._schleifen.length; i++) {
                var q = D._schleifen[i], a = q.a, dx = q.x - p.x, dy = q.y - p.y;
                if (Math.abs(dx) >= a.radius || Math.abs(dy) >= a.radius) continue;
                var f = WK.abfall(Math.sqrt(dx * dx + dy * dy), a.kern, a.radius);
                if (f > 0) out.push({ datei: a.datei, vol: a.vol * f, pan: klemme(dx / 6) * R.panSchleife, quelle: q.art });
            }
            for (i = 0; i < S.wasser.length; i++) out.push(S.wasser[i]);
        } else if (S.raum) {
            var px = $gamePlayer._realX, py = $gamePlayer._realY;
            for (i = 0; i < S.raum.schichten.length; i++) {
                var s = S.raum.schichten[i], ex = s[2] - px, ey = s[3] - py, e = Math.sqrt(ex * ex + ey * ey);
                out.push({ datei: s[0], vol: s[1] * (0.6 + 0.4 * Math.max(0, 1 - e / 10)), pan: klemme(ex / 8) * R.panRaum });
            }
        }
        return out;
    }
    function neueSchicht(datei, ziel, pan) {
        var buf = AudioManager.createBuffer('bgs', datei);
        var s = { buf: buf, ziel: ziel, gerampt: ziel, pan: pan, weg: -1, einAb: null };   // gerampt: Ziel der letzten Rampe
        buf._volume = ziel;
        buf.pan = pan;
        buf.play(true, Math.random() * 8);                  // zufaelliger Startpunkt
        buf.fadeIn(D.regeln.schichtEin);                    // MV wartet selbst aufs Laden; der Knoten entsteht dann bei 0 (Hook)
        buf.addLoadListener(function() { s.einAb = WebAudio._context ? WebAudio._context.currentTime : 0; });
        S.schichten[datei] = s;
        protokoll({ art: 'schicht+', name: datei, vol: Math.round(ziel * 100), pan: Math.round(pan * 100) });
    }
    // sek: sofort mit dieser Dauer rampen, auch unter der Schwelle (ME-Daempfung, BGS-Regler); sonst Pflegetakt
    function pflegeSchichten(sek) {
        var R = D.regeln, wunsch = sammleWunsch(), proDatei = {}, i, k, sofort = sek !== undefined;
        for (i = 0; i < wunsch.length; i++) { var w = wunsch[i], alt = proDatei[w.datei]; if (!alt || w.vol > alt.vol) proDatei[w.datei] = w; }
        var bgsName = AudioManager._currentBgs && AudioManager._currentBgs.name;
        var liste = [];
        for (k in proDatei) if (proDatei.hasOwnProperty(k) && k !== bgsName && proDatei[k].vol > 0) liste.push(proDatei[k]);
        liste.sort(function(a, b) { return b.vol - a.vol; });
        liste = liste.slice(0, R.maxSchichten);
        var fak = AudioManager._bgsVolume / 100 * S.duck, soll = {}, ctx = WebAudio._context;
        var schwelle = R.schichtSchwelle !== undefined ? R.schichtSchwelle : 0.003;
        for (i = 0; i < liste.length; i++) {
            var e = liste[i], ziel = e.vol / 100 * fak, s = S.schichten[e.datei];
            if (s) {
                soll[e.datei] = true; s.weg = -1; s.ziel = ziel; s.pan = e.pan;
                // neue Rampe nur, wenn das Ziel spuerbar von der letzten abweicht: im Stillstand bleibt die Spur unberuehrt
                if (sofort ? ziel !== s.gerampt : Math.abs(ziel - s.gerampt) > schwelle) {
                    var rest = s.einAb === null ? 0 : (ctx ? s.einAb + R.schichtEin - ctx.currentTime : 0);
                    rampe(s.buf, ziel, Math.max(sofort ? sek : R.schichtNach, rest), true);
                    s.gerampt = ziel;
                }
                if (Math.abs(s.buf._pan - e.pan) > 0.005) s.buf.pan = e.pan;
            } else if (ziel >= 0.01) { soll[e.datei] = true; neueSchicht(e.datei, ziel, e.pan); }
        }
        for (k in S.schichten) {
            if (!S.schichten.hasOwnProperty(k) || soll[k]) continue;
            var t = S.schichten[k];
            if (t.weg < 0) { t.weg = S.bild; t.ziel = 0; t.gerampt = 0; rampe(t.buf, 0, R.schichtAus, true); }
            else if (S.bild - t.weg >= R.schichtWegSek * 60) { t.buf.stop(); delete S.schichten[k]; protokoll({ art: 'schicht-', name: k }); }
        }
    }
    function schichtenAus(sek) {
        for (var k in S.schichten) {
            if (!S.schichten.hasOwnProperty(k)) continue;
            var buf = S.schichten[k].buf;
            if (sek > 0 && buf.isPlaying()) {
                rampe(buf, 0, sek, true);
                (function(b) { setTimeout(function() { b.stop(); }, sek * 1000 + 100); })(buf);
            } else buf.stop();
            protokoll({ art: 'schicht-', name: k });
        }
        S.schichten = {};
    }

    //-------------------------------------------------------------------------
    // Einzellaute (Tiere, Schmiede, Hafenglocke, Zonen- und Raumlaute)
    //-------------------------------------------------------------------------
    function lauteErlaubt() {
        return !S.pausiert && AudioManager._seVolume > 0 && !$gameMessage.isBusy() && !$gameMap.isEventRunning() &&
            !$gamePlayer.isTransferring() && !$gamePlayer.isInVehicle();
    }
    function pflegeLaute() {
        var R = D.regeln, zr = WK.zeitraffer || 1, kand = [], i;
        if (S.welt) {
            var p = weltReal(), tiere = tiereDerKarte(), c0 = WeltNahtlos.chunkOf($gameMap.mapId());
            var ox = c0.cx * WeltNahtlos.K - WeltNahtlos.R, oy = c0.cy * WeltNahtlos.K - WeltNahtlos.R;
            for (i = 0; i < D._laute.length; i++) {
                var q = D._laute[i], a = q.a, qx = q.x, qy = q.y, evId = tiere[q.id];
                if (evId) {                                  // Tier auf dieser Teilkarte: von seiner aktuellen Stelle
                    var ev = $gameMap.event(evId);
                    if (ev) { if (ev._erased) continue; qx = ox + ev._realX; qy = oy + ev._realY; }
                }
                var dx = qx - p.x, dy = qy - p.y, gr = a.radius + 2;
                if (Math.abs(dx) > gr || Math.abs(dy) > gr) continue;
                var d = Math.sqrt(dx * dx + dy * dy);
                if (d <= gr) kand.push({ id: q.id, artKey: q.art, a: a, d: d, dx: dx, ort: true, x: qx, y: qy });
            }
            var z = D.zonen[S.zone];
            if (z && z.laute) for (i = 0; i < z.laute.length; i++) kand.push({ id: 'z' + S.zone + ':' + i, artKey: 'z:' + z.laute[i].se, a: z.laute[i], d: 0, dx: 0, ort: false, panZ: R.panZone });
        } else if (S.raum) {
            for (i = 0; i < S.raum.laute.length; i++) kand.push({ id: 'r' + S.karte + ':' + i, artKey: 'r:' + S.raum.laute[i].se, a: S.raum.laute[i], d: 0, dx: 0, ort: false, panZ: 0.3 });
        }
        var darf = lauteErlaubt(), gesehen = {};
        for (i = 0; i < kand.length; i++) {
            var c = kand[i], f = S.faellig[c.id];
            gesehen[c.id] = true;
            if (f === undefined) {                           // erstes Auftauchen: nur planen
                // Punktquellen bald (erstLaut, sonst hoert man sie im Vorbeigehen nie), Zonen- und Raumlaute im eigenen Abstand
                var erst = c.ort && R.erstLaut ? R.erstLaut : c.a.abstand;
                S.faellig[c.id] = S.bild + zufall(erst) * 60 / zr; continue;
            }
            if (S.bild < f) continue;
            if (!darf || (c.ort && c.d > c.a.radius)) { S.faellig[c.id] = S.bild + 60 / zr; continue; }      // in 1 s erneut
            // gesperrt (Pause oder Art-Abstand): erneut, sobald die Sperre endet. Bis zu den Kleinigkeiten vor dem Release erst
            // 0,5-1,5 s spaeter; bis dahin kam oft ein anderer Laut dazwischen, und wer vorbeiging, war schon weiter.
            if (S.bild < S.lautFrei || S.bild < (S.artFrei[c.artKey] || 0)) { S.faellig[c.id] = Math.max(S.lautFrei, S.artFrei[c.artKey] || 0); continue; }
            if (!spiele(c)) { S.faellig[c.id] = S.bild + 60 / zr; continue; }                               // zu leise: in 1 s erneut, Termin bleibt
            S.faellig[c.id] = S.bild + zufall(c.a.abstand) * 60 / zr;
        }
        for (var k in S.faellig) if (S.faellig.hasOwnProperty(k) && !gesehen[k]) delete S.faellig[k];
    }
    function spiele(c) {                                     // false: nichts gespielt (zu leise)
        var a = c.a, R = D.regeln, zr = WK.zeitraffer || 1;
        var v = zufall(a.vol);
        var vol = Math.round(c.ort ? WK.lautStaerke(v, c.d, R.lautKern, a.radius, R.mindestVol) : v);
        if (vol < R.mindestVol) return false;
        var pan = c.ort ? klemme(c.dx / 6) * R.panLaut : (Math.random() * 2 - 1) * c.panZ;
        var se = { name: a.se, volume: vol, pitch: Math.round(zufall(a.ton)), pan: Math.round(pan * 100) };
        AudioManager.playStaticSe(se);
        S.lautFrei = S.bild + R.lautPause * 60 / zr;
        if (a.artAbstand) S.artFrei[c.artKey] = S.bild + a.artAbstand * 60 / zr;
        protokoll({ art: 'laut', name: a.se, vol: vol, pan: se.pan, info: c.artKey, id: c.id, d: c.ort ? Math.round(c.d * 10) / 10 : undefined, dx: c.ort ? Math.round(c.dx * 10) / 10 : undefined,
            x: c.ort ? Math.round(c.x * 100) / 100 : undefined, y: c.ort ? Math.round(c.y * 100) / 100 : undefined });
        if (a.serie) {
            var n = Math.round(zufall(a.serie));
            for (var k = 1; k < n; k++) S.serie.push({ ab: S.bild + Math.round(k * (a.serieAbstand || 0.5) * 60),
                se: { name: a.se, volume: vol, pitch: Math.round(zufall(a.ton)), pan: se.pan } });
        }
        return true;
    }
    function pflegeSerie() {
        if (!S.serie.length) return;
        var darf = lauteErlaubt(), rest = [];
        for (var i = 0; i < S.serie.length; i++) {
            var e = S.serie[i];
            if (S.bild < e.ab) { rest.push(e); continue; }
            if (darf) { AudioManager.playStaticSe(e.se); protokoll({ art: 'laut', name: e.se.name, vol: e.se.volume, pan: e.se.pan, info: 'serie' }); }
        }
        S.serie = rest;
    }

    //-------------------------------------------------------------------------
    // Ablauf
    //-------------------------------------------------------------------------
    function allesStoppen(sek) {
        if (!S) return;
        auslaeuferStopp('bgm'); auslaeuferStopp('bgs');
        schichtenAus(sek || 0);
        S.serie = []; S.wartet.bgm = null;
    }
    function zuruecksetzen(sek) {
        allesStoppen(sek || 0);
        duckLoesen(false);
        S = neuerZustand();
    }
    function pausiertJetzt() {
        if (S.aus) return true;
        if (PAUSE_SW > 0 && $gameSwitches && $gameSwitches.value(PAUSE_SW)) return true;
        for (var i = 0; i < WK.pausenPruefer.length; i++) { try { if (WK.pausenPruefer[i]()) return true; } catch (e) { /* Pruefer kaputt: ignorieren */ } }
        return false;
    }

    // nach Scene_Map.start (nach WeltNahtlos)
    function kartenStart(scene) {
        if (!pruefeDaten()) return;
        // Erster Kartenstart nach dem Laden: Stammt der Spielstand aus einem anderen Datenstand (Versions-ID), setzt MV einen
        // Transfer an dieselbe Stelle an, nur um die Karte neu zu laden (Scene_Load.reloadMapIfUpdated). Das ist kein Ortswechsel
        // und zaehlt wie das Laden selbst: auf der Welt 'abgleich', innen kein neues Einblenden des Raumtons, den MV beim Laden
        // schon gestartet hat (Nachbesserung 5, 15.12.2026; vorher fiel er auf 0 und blendete in 0,8 s neu ein).
        var transfer = !!scene._transfer && !S.nachLaden;
        S.karte = $gameMap.mapId(); S.welt = welt(); S.feld = -1; S.swapBild = S.bild - 2;
        S.raum = S.welt ? null : (D.innen[S.karte] || null);
        S.pausiert = pausiertJetzt();
        duckAktualisieren(); duckPflege();                 // laeuft ein ME weiter (Tuer nach dem Uebernachten): Grundgeraeusch gedaempft
        if (S.welt) {
            if (!S.pausiert) {
                if (transfer || S.nachLaden || S.erzwingen || S.zone < 2) zoneSofort();
                S.landen = false;
                anwenden(transfer ? 'tuer' : 'abgleich');
            }
            var p = WeltNahtlos.worldPos(); S.feld = p.x * 4096 + p.y;
            wasserScan();
        } else {
            if (!S.pausiert && (S.nachLaden || S.erzwingen)) angleichenAnKarte('abgleich');
            // neu gestarteter Raumton nach der Tuer: kurz einblenden statt hart einsetzen
            var b = AudioManager._bgsBuffer;
            if (transfer && b && b !== S.bgsVorher) { duckMarke(b); b.fadeIn(D.regeln.blende.tuer.bgs[1]); }
        }
        S.nachLaden = false; S.erzwingen = false; S.bgsVorher = null;
        protokoll({ art: 'karte', name: String(S.karte), info: (transfer ? 'transfer' : 'zurueck') + (S.raum ? ' ' + S.raum.art : '') });
        pflegeSchichten();
    }
    // vor Scene_Map.stop: Kampf, Transfer, Titel oder Spielende
    function vorStopp() {
        var n = SceneManager._nextScene, ziel = n && n.constructor;
        if (ziel === Scene_Battle) {
            var w = S.wartet.bgm;                            // wartender Handy-Start: sofort, damit MV ihn sichert
            if (w) { S.wartet.bgm = null; starte('bgm', w.a, w.pos, 0, 'kampf'); }
            auslaeuferStopp('bgm'); auslaeuferStopp('bgs');
            schichtenAus(0); S.serie = [];
            duckLoesen(false); S.duck = 1;
        } else if (ziel === Scene_Map) {
            S.wartet.bgm = null;                             // die Zielkarte entscheidet
            var nach = $gamePlayer.isTransferring() ? $gamePlayer.newMapId() : $gameMap.mapId();
            if (S.welt && !WeltNahtlos.isWorldMap(nach)) {
                var m = AudioManager.saveBgm(); S.merk = m && m.name ? m : null;
            }
            auslaeuferStopp('bgm'); auslaeuferStopp('bgs');
            schichtenAus(0.25); S.serie = [];
            S.bgsVorher = AudioManager._bgsBuffer;
        } else if (ziel === Scene_Title || ziel === Scene_Gameover) {
            zuruecksetzen(1);
        }
        // Menue, Laden, Laden/Shop: Musik, BGS und Schleifen laufen weiter
    }
    // jedes Bild, solange die Kartenszene aktiv ist
    function bild() {
        var t0 = performance.now();
        S.bild++;
        if (WK._testFehler) { WK._testFehler = false; throw new Error('Testfehler (T16)'); }
        var R = D.regeln;
        // Pause
        var pz = pausiertJetzt();
        if (pz !== S.pausiert) {
            S.pausiert = pz;
            if (pz) { S.serie = []; protokoll({ art: 'pause', info: 'an' }); }
            else { S.erzwingen = true; protokoll({ art: 'pause', info: 'aus' }); }
        }
        // wartender Handy-Start: erst wenn der alte Titel ganz ausgeblendet ist (nie mitten in seiner Rampe stoppen)
        var w = S.wartet.bgm;
        if (w && S.bild >= w.ab && !auslaeuferHoerbar('bgm')) { S.wartet.bgm = null; auslaeuferStopp('bgm'); starte('bgm', w.a, w.pos, w.ein, 'handy'); }
        // ME-Daempfung (Uebernachten, Fanfare): Schleifen und aktueller BGS sofort mit duckSek
        if (duckAktualisieren()) pflegeSchichten(R.duckSek);
        duckPflege();
        if (S.welt) {
            if (S.bild - S.swapBild >= 2 && !S.pausiert) {
                if (S.landen) { S.landen = false; zoneSofort(); anwenden('ort'); }
                if (S.erzwingen) { S.erzwingen = false; zoneSofort(); anwenden('abgleich'); }
                var p = WeltNahtlos.worldPos(), key = p.x * 4096 + p.y;
                var darf = !fahrtAktiv() && !$gameMap.isEventRunning() && S.bild >= S.blendeBis;
                if (key !== S.feld) {
                    S.feld = key;
                    wasserScan();
                    if (darf) zonePruefen(p, true);
                } else if (darf && S.kand >= 0 && S.bild % R.pruefBilder === 0) zonePruefen(p, false);
                if (S.bild % R.stilleBilder === 0 && darf && !AudioManager._currentBgm && !S.wartet.bgm && !AudioManager._meBuffer && S.zone >= 2) {
                    protokoll({ art: 'stille', info: 'fuellen' });
                    anwenden('abgleich');
                }
            } else if (S.bild - S.swapBild >= 2) {
                var p2 = WeltNahtlos.worldPos(), key2 = p2.x * 4096 + p2.y;
                if (key2 !== S.feld) { S.feld = key2; wasserScan(); }
            }
        } else if (S.erzwingen && !S.pausiert) {
            S.erzwingen = false;
            angleichenAnKarte('abgleich');
        }
        if (S.bild % 6 === 0) pflegeSchichten();
        if (S.bild % 10 === 0) pflegeLaute();
        pflegeSerie();
        var ms = performance.now() - t0, M = WK.messung;
        M.bilder++; M.summeMs += ms; M.letzteMs = ms; if (ms > M.maxMs) M.maxMs = ms;
    }
    function zonePruefen(p, istSchritt) {
        var neu = WK.zoneNrBei(D, p.x, p.y);
        if (WK.entscheide(S, neu, istSchritt, S.bild, D.regeln, WK.info(D, WK.zeitraffer))) {
            var art = (istOrt(S.vorher) || istOrt(S.zone)) ? 'ort' : 'gebiet';
            protokoll({ art: 'zone', name: D.zonen[S.zone].key, info: art });
            anwenden(art);
        }
    }

    //-------------------------------------------------------------------------
    // Hooks
    //-------------------------------------------------------------------------
    // Huellkurven-Plan und Einblende-Merker an MVs WebAudio (immer aktiv, auch im Notbetrieb; Nachbesserung 3, 15.12.2026)
    // - _createNodes legt den Knoten mit dem geplanten Startwert an: folgt eine Einblendung (Merker _wkEinblenden), bei 0,
    //   sonst wie MV mit _volume (bei ME-Daempfung gedaempft). MVs Aufruf sieht dafuer kurz dieses _volume.
    //   Ohne Merker setzte MV den Knoten auf _volume und erst das folgende fadeIn auf 0: rendert der Audio-Thread
    //   dazwischen, spielte der erste Block mit voller Lautstaerke (Startblitz). Dazu der Grundwert des Knotens = Startwert
    //   (Kleinigkeiten vor dem Release): Ist die Zeitleiste beim ersten Block leer (zwischen cancelScheduledValues und dem
    //   folgenden Setzen) oder gerade gesperrt, rechnet Chrome mit dem Grundwert, bei einem neuen Knoten sonst 1.
    // - fadeIn vor dem Laden mit vorgemerktem Start: Merker setzen; geladen: von 0 auf das Ziel, ohne Reste alter Rampen.
    // - fadeOut vom geplanten aktuellen Wert auf 0 (MV sprang zuerst auf _volume, bei Daempfung also auf voll).
    // - volume sofort setzen; laeuft gerade eine Blende, sie mit dem neuen Ziel zu Ende fuehren, nur eine Ausblendung
    //   (fadeOut, markiert mit aus) laeuft weiter. Bis zu den Kleinigkeiten vor dem Release galt jede Blende mit Ziel 0 als
    //   Ausblendung: Stand ein Regler auf 0, blieb eine Einblendung danach trotz hochgezogenem Regler still.
    //   Ersetzt den frueheren Rampen-Schutz an updateBufferParameters.
    // - Neue Segmente laufender Knoten beginnen mit ansetzen() (Rampenende statt setValueAtTime, Nachbesserung 4);
    //   _wkErst merkt dafuer die Audiozeit, zu der der Knoten angelegt wurde.
    function jetzt() { return WebAudio._context ? WebAudio._context.currentTime : 0; }
    var _createNodes = WebAudio.prototype._createNodes;
    WebAudio.prototype._createNodes = function() {
        var vol = this._volume, start = vol;
        try { start = this._wkEinblenden ? 0 : vol * faktor(this); } catch (e) { start = vol; }
        this._volume = start;
        try { _createNodes.call(this); } finally { this._volume = vol; }
        if (!this._gainNode) return;
        try { this._gainNode.gain.value = start; } catch (e) { /* MVs Wert bleibt */ }   // Grundwert = Startwert (s. o.)
        var t = jetzt(), self = this, g = this._gainNode;
        this._wkErst = t; this._wkErstG = g;               // nach MVs Aufruf gelesen: nie frueher als MVs setValueAtTime
        planSetzen(this, t, start, t, start);
        if (this._wkEinblenden) {           // Sicherung: kam im selben Ablauf kein fadeIn, doch auf das Ziel stellen
            Promise.resolve().then(function() {
                if (!self._wkEinblenden || self._gainNode !== g) return;
                self._wkEinblenden = false;
                var t2 = jetzt(), v = self._volume * faktor(self);
                g.gain.cancelScheduledValues(t2); g.gain.setValueAtTime(v, t2); planSetzen(self, t2, v, t2, v);
            });
        }
    };
    var _fadeIn = WebAudio.prototype.fadeIn;
    WebAudio.prototype.fadeIn = function(duration) {
        if (this.isReady()) {
            if (this._gainNode) {
                this._wkEinblenden = false;
                var g = this._gainNode.gain, t = jetzt(), ziel = this._volume * faktor(this), bis = t + Math.max(0, duration);
                ansetzen(this, g, t, planWert(this, t)); g.setValueAtTime(0, t); g.linearRampToValueAtTime(ziel, bis);
                planSetzen(this, t, 0, bis, ziel);
            }
            return;
        }
        if (this._autoPlay) this._wkEinblenden = true;      // MVs Lade-Listener startet und blendet dann ein
        _fadeIn.call(this, duration);
    };
    var _fadeOut = WebAudio.prototype.fadeOut;
    WebAudio.prototype.fadeOut = function(duration) {
        if (!this._gainNode || !WebAudio._context) { _fadeOut.call(this, duration); this._wkEinblenden = false; return; }   // MV bricht den vorgemerkten Start ab
        var g = this._gainNode.gain, t = jetzt(), von = planWert(this, t), bis = t + Math.max(0, duration);
        ansetzen(this, g, t, von); g.linearRampToValueAtTime(0, bis);
        planSetzen(this, t, von, bis, 0); this._wkPlan.aus = true;
        this._autoPlay = false; this._wkEinblenden = false;
        if (this._wkGeduckt) { this._wkGeduckt = false; if (S && S.geduckt === this) S.geduckt = null; }
    };
    var _vol = Object.getOwnPropertyDescriptor(WebAudio.prototype, 'volume');
    Object.defineProperty(WebAudio.prototype, 'volume', {
        get: _vol.get,
        set: function(value) {
            this._volume = value;
            if (!this._gainNode || !WebAudio._context || this._wkEinblenden) return;   // Einblendung folgt: sie nimmt das neue _volume
            var g = this._gainNode.gain, t = jetzt(), p = this._wkPlan, ziel = value * faktor(this);
            if (p && p.g === this._gainNode && p.t1 > t) {
                if (p.aus) return;                          // Ausblendung (fadeOut) laeuft weiter
                var von = planWert(this, t);
                ansetzen(this, g, t, von); g.linearRampToValueAtTime(ziel, p.t1);
                planSetzen(this, t, von, p.t1, ziel);
            } else {                                        // Sprung; ansetzen haelt auch eine genau bei t endende Rampe
                ansetzen(this, g, t, planWert(this, t)); g.setValueAtTime(ziel, t);
                planSetzen(this, t, ziel, t, ziel);
            }
        },
        configurable: true
    });
    var _stop = WebAudio.prototype.stop;
    WebAudio.prototype.stop = function() {
        this._wkEinblenden = false;
        _stop.call(this);
    };
    // Nach dem ME setzt MV die Musik mit play und fadeIn fort (Puffer schon geladen): Knoten bei 0 anlegen
    var _stopMe = AudioManager.stopMe;
    AudioManager.stopMe = function() {
        var b = this._bgmBuffer;
        if (this._meBuffer && b && this._currentBgm && !b.isPlaying()) b._wkEinblenden = true;
        _stopMe.call(this);
    };
    // Gesicherte Stelle (Kampf, Haus oder Dungeon ueber S.merk, Spielstand, Befehl "BGM merken"): MV nimmt seek(). Laedt der
    // Puffer noch, ist das Unsinn (Zeit der Audiouhr minus _startTime 0, ueber die Schleife gewickelt), und nach dem Kampf
    // setzte die Gebietsmusik mitten im Stueck ein. Spielt der Puffer nicht, gilt darum die geplante Stelle _currentBgm.pos
    // (Startstelle aus playBgm, waehrend eines ME die Stelle beim ME-Beginn). Ebenso beim ME-Beginn selbst (Restliste 15.12.2026).
    function stelleSichern(r, buf, akt) {
        try { if (r && r.name && buf && typeof buf.isPlaying === 'function' && !buf.isPlaying()) r.pos = (akt && akt.pos) || 0; } catch (e) { /* MVs Wert bleibt */ }
        return r;
    }
    var _saveBgm = AudioManager.saveBgm;
    AudioManager.saveBgm = function() { return stelleSichern(_saveBgm.call(this), this._bgmBuffer, this._currentBgm); };
    var _saveBgs = AudioManager.saveBgs;
    AudioManager.saveBgs = function() { return stelleSichern(_saveBgs.call(this), this._bgsBuffer, this._currentBgs); };
    var _playMe = AudioManager.playMe;
    AudioManager.playMe = function(me) {
        var b = this._bgmBuffer, akt = this._currentBgm, laedt = false, pos = 0;
        try { laedt = !!(me && me.name && b && akt && typeof b.isReady === 'function' && !b.isReady()); pos = akt ? akt.pos : 0; } catch (e) { laedt = false; }
        _playMe.call(this, me);
        if (laedt && this._currentBgm === akt) akt.pos = pos || 0;
    };
    // BGS-Regler (auch im Optionsmenue, wo die Kartenszene ruht): Schleifen folgen sofort
    var _bgsVol = Object.getOwnPropertyDescriptor(AudioManager, 'bgsVolume');
    if (_bgsVol && _bgsVol.set) {
        Object.defineProperty(AudioManager, 'bgsVolume', {
            get: _bgsVol.get,
            set: function(value) {
                _bgsVol.set.call(this, value);
                if (D && S && !kaputt && root.$gameMap && root.$gamePlayer && $gameMap.mapId() > 0) sicher(function() { pflegeSchichten(D.regeln.schichtNach); });
            },
            configurable: true
        });
    }

    var _setupNewGame = DataManager.setupNewGame;
    DataManager.setupNewGame = function() {
        _setupNewGame.call(this);
        sicher(function() { zuruecksetzen(0); });
    };
    var _loadGame = DataManager.loadGame;
    DataManager.loadGame = function(savefileId) {
        var ok = _loadGame.call(this, savefileId);
        if (ok) sicher(function() { zuruecksetzen(0.5); S.nachLaden = true; });
        return ok;
    };
    // Alte Spielstaende (v0.1): Titel, die es in den Builds nicht mehr gibt (data/WeltKlang.json "veraltet", z. B. Ship1),
    // vor dem Abspielen ersetzen. Sonst bricht MV am fehlenden Titel mit "Failed to load" ab.
    // Laeuft vor MVs onAfterLoad (Laden ueber Scene_Load und direkte Aufrufe), mit eigenem Fehlerschutz, auch im Notbetrieb.
    function veraltetListe(ordner) {
        var d = root.$dataWeltKlang, v = d && d.veraltet;
        if (v && v[ordner] instanceof Array) return v[ordner];
        return ordner === 'bgm' ? ['Ship1'] : [];             // Daten fehlen: wenigstens den bekannten Fall abfangen
    }
    function istVeraltet(a, ordner) { return !!(a && a.name && veraltetListe(ordner).indexOf(a.name) >= 0); }
    function altstandBereinigen(sys) {
        var ersetzt = [], i, n;
        var vs = (root.$gameMap && $gameMap._vehicles) || [];
        for (i = 0; i < vs.length; i++) if (vs[i] && istVeraltet(vs[i]._bgm, 'bgm')) { ersetzt.push('Fahrzeug ' + vs[i]._bgm.name); vs[i]._bgm = null; }
        if (istVeraltet(sys._bgmOnSave, 'bgm')) {
            var p = root.$gamePlayer, v = p && p.isInVehicle() ? p.vehicle() : null, neu = v ? (v._bgm || v.vehicle().bgm) : null;
            n = sys._bgmOnSave.name;
            sys._bgmOnSave = neu && neu.name && !istVeraltet(neu, 'bgm') ?
                { name: neu.name, volume: neu.volume, pitch: neu.pitch, pan: neu.pan, pos: 0 } :
                { name: '', volume: 90, pitch: 100, pan: 0, pos: 0 };
            ersetzt.push(n + ' > ' + (sys._bgmOnSave.name || 'still'));
        }
        if (istVeraltet(sys._bgsOnSave, 'bgs')) { ersetzt.push(sys._bgsOnSave.name + ' > still'); sys._bgsOnSave = { name: '', volume: 90, pitch: 100, pan: 0, pos: 0 }; }
        if (istVeraltet(sys._walkingBgm, 'bgm')) { ersetzt.push('Gehmusik ' + sys._walkingBgm.name); sys._walkingBgm = null; }
        if (istVeraltet(sys._savedBgm, 'bgm')) { ersetzt.push('gemerkte Musik ' + sys._savedBgm.name); sys._savedBgm = null; }
        if (istVeraltet(sys._battleBgm, 'bgm')) { ersetzt.push('Kampfmusik ' + sys._battleBgm.name); sys._battleBgm = null; }
        if (istVeraltet(sys._victoryMe, 'me')) { ersetzt.push('Sieg ' + sys._victoryMe.name); sys._victoryMe = null; }
        if (istVeraltet(sys._defeatMe, 'me')) { ersetzt.push('Niederlage ' + sys._defeatMe.name); sys._defeatMe = null; }
        if (ersetzt.length) protokoll({ art: 'altstand', info: ersetzt.join(', ') });
        return ersetzt;
    }
    WK.altstandBereinigen = altstandBereinigen;
    // Spielstand aus einem anderen Datenstand (Versions-ID verschieden; gen_world.mjs setzt sie als Pruefsumme aller Karten):
    // MV laedt die Karte neu (Scene_Load.reloadMapIfUpdated), Figuren stehen wieder an ihren Plaetzen, der Spieler aber an der
    // gespeicherten Stelle. Steht dort inzwischen Deko (z. B. Laterne, Holzstapel in Frostwacht und Moewenkap) und fuehrt
    // auf der Karte kein Weg mehr hinaus, setzt WeltKlang ihn beim ersten Kartenstart danach auf das naechste freie Feld:
    // nur auf Weltkarten, nicht in Fahrzeugen; frei = ohne Ereignis und Fahrzeug, mit Ausgang und mindestens 30 Feldern
    // Bewegungsraum, hoechstens 12 Schritte entfernt. Eigener Fehlerschutz, auch im Notbetrieb (Nachbesserung 4, 15.12.2026).
    // Dauerhaft feste Ereignisse sperren wie Waende (Nachbesserung 1, 23.12.2026; vorher landete der Spieler etwa neben einer
    // festen Figur, die den einzigen Weg versperrte): Prioritaet "wie Figuren", nicht durchlaessig, und auf keiner Seite
    // durchlaessig, wandernd oder mit "Ereignis loeschen" (Gegner und Mitstreiter machen den Weg wieder frei). Wie WeltTiefe.js.
    var befreienOffen = false, wand = null;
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
        for (var i = 0; i < es.length; i++) if (es[i] && !es[i]._erased && dauerhaftFest(es[i])) w[es[i].x + ',' + es[i].y] = true;
        return w;
    }
    function imWeg(x, y) { return !!(wand && wand[x + ',' + y]); }
    function ausgaenge(x, y) {
        var n = 0;
        for (var d = 2; d <= 8; d += 2) {
            var x2 = $gameMap.roundXWithDirection(x, d), y2 = $gameMap.roundYWithDirection(y, d);
            if ($gameMap.isValid(x2, y2) && $gamePlayer.isMapPassable(x, y, d) && !imWeg(x2, y2)) n++;
        }
        return n;
    }
    function bewegungsraum(x0, y0, mindest) {               // begehbare Felder ab (x0, y0), hoechstens bis mindest gezaehlt
        var gesehen = {}, liste = [[x0, y0]], n = 0;
        gesehen[x0 + ',' + y0] = true;
        while (liste.length && n < mindest) {
            var f = liste.shift(); n++;
            for (var d = 2; d <= 8; d += 2) {
                var x2 = $gameMap.roundXWithDirection(f[0], d), y2 = $gameMap.roundYWithDirection(f[1], d), k = x2 + ',' + y2;
                if (gesehen[k] || !$gameMap.isValid(x2, y2) || !$gamePlayer.isMapPassable(f[0], f[1], d) || imWeg(x2, y2)) continue;
                gesehen[k] = true; liste.push([x2, y2]);
            }
        }
        return n;
    }
    function feldFrei(x, y) {
        if (!$gameMap.isValid(x, y) || $gameMap.eventsXy(x, y).length) return false;
        var vs = $gameMap.vehicles();
        for (var i = 0; i < vs.length; i++) if (vs[i] && vs[i]._mapId === $gameMap.mapId() && vs[i].pos(x, y)) return false;
        return ausgaenge(x, y) > 0 && bewegungsraum(x, y, 30) >= 30;
    }
    function befreien() {                                   // Text fuer das Protokoll oder null (nichts zu tun)
        var p = root.$gamePlayer;
        if (!p || !welt() || p.isInVehicle() || p.isThrough()) return null;
        var x0 = p.x, y0 = p.y;
        wand = waendeSammeln();
        try {
            if (ausgaenge(x0, y0) > 0) return null;
            var gesehen = {}, liste = [[x0, y0, 0]];       // Breitensuche nach Schritten, ohne Ruecksicht auf Wege
            gesehen[x0 + ',' + y0] = true;
            while (liste.length) {
                var f = liste.shift();
                if (f[2] > 0 && feldFrei(f[0], f[1])) { p.locate(f[0], f[1]); return x0 + ',' + y0 + ' > ' + f[0] + ',' + f[1]; }
                if (f[2] >= 12) continue;
                for (var d = 2; d <= 8; d += 2) {
                    var x2 = f[0] + (d === 6 ? 1 : d === 4 ? -1 : 0), y2 = f[1] + (d === 2 ? 1 : d === 8 ? -1 : 0), k = x2 + ',' + y2;
                    if (gesehen[k] || !$gameMap.isValid(x2, y2)) continue;
                    gesehen[k] = true; liste.push([x2, y2, f[2] + 1]);
                }
            }
            return 'kein freies Feld bei ' + x0 + ',' + y0;
        } finally { wand = null; }
    }
    function befreienNachLaden() {
        if (!befreienOffen) return;
        befreienOffen = false;
        try { var r = befreien(); if (r) protokoll({ art: 'befreit', info: r }); }
        catch (e) { try { console.error('WeltKlang: Spieler nicht versetzt:', e); } catch (e1) { /* nichts */ } }
    }
    WK._befreien = befreien;                                // nur fuer Tests
    var _onAfterLoad = Game_System.prototype.onAfterLoad;
    Game_System.prototype.onAfterLoad = function() {
        try { altstandBereinigen(this); } catch (e) { try { console.error('WeltKlang: alter Spielstand nicht bereinigt:', e); } catch (e1) { /* nichts */ } }
        try { befreienOffen = this.versionId() !== $dataSystem.versionId; } catch (e) { befreienOffen = false; }
        _onAfterLoad.call(this);
    };

    var _smStart = Scene_Map.prototype.start;
    Scene_Map.prototype.start = function() {
        befreienNachLaden();
        _smStart.call(this);
        if (kaputt) { if (welt() && !szeneLaeuft()) notbetriebWelt(false); return; }   // mitten in einer Szene (Kampf im Ueberfall): ihre Musik bleibt
        sicher(kartenStart, this, this);
        if (kaputt && welt() && !szeneLaeuft()) notbetriebWelt(false);
    };
    var _smStop = Scene_Map.prototype.stop;
    Scene_Map.prototype.stop = function() {
        if (D) sicher(vorStopp);
        _smStop.call(this);
    };
    var _smUpdate = Scene_Map.prototype.update;
    Scene_Map.prototype.update = function() {
        _smUpdate.call(this);
        if (D && !kaputt && this.isActive() && !SceneManager.isSceneChanging()) sicher(bild);
        else if (kaputt) { try { notbetriebSzene(); } catch (e) { /* Notbetrieb: nichts weiter */ } }
    };
    var _stStart = Scene_Title.prototype.start;
    Scene_Title.prototype.start = function() {
        sicher(function() { zuruecksetzen(1); });
        _stStart.call(this);
    };
    var _sgStart = Scene_Gameover.prototype.start;
    Scene_Gameover.prototype.start = function() {
        sicher(function() { zuruecksetzen(1); });
        _sgStart.call(this);
    };
    var _stopAll = AudioManager.stopAll;
    AudioManager.stopAll = function() {
        _stopAll.call(this);
        sicher(function() { allesStoppen(0); });
    };
    var _fadeOutBgs = AudioManager.fadeOutBgs;
    AudioManager.fadeOutBgs = function(duration) {
        _fadeOutBgs.call(this, duration);
        var sc = SceneManager._scene;
        if (!(sc instanceof Scene_Map && sc.isActive())) sicher(function() { auslaeuferStopp('bgs'); schichtenAus(duration); });
    };
    // Schiff einsteigen: auf der Welt weich zur Fahrzeugmusik, BGS Wellen
    var _vehPlayBgm = Game_Vehicle.prototype.playBgm;
    Game_Vehicle.prototype.playBgm = function() {
        var self = this;
        if (kaputt || !D || !welt() || S.pausiert) { _vehPlayBgm.call(this); return; }
        var ok = sicher(function() {
            var bgm = self._bgm || self.vehicle().bgm;
            setzeKanal('bgm', bgm, 'fahrzeug');
            setzeKanal('bgs', D.fahrzeug.bgs, 'fahrzeug');
            S.merk = $gameSystem._walkingBgm || null;        // erst danach: jeder BGM-Entscheid verbraucht den Merker
            S.kand = -1; S.n = 0;
            protokoll({ art: 'fahrzeug', name: bgm.name, vol: bgm.volume, info: 'ein' });
            return true;
        });
        if (!ok) _vehPlayBgm.call(this);
    };
    // Schiff aussteigen: Landung merken, im naechsten Bild Zone an Land bestimmen
    var _replayWalkingBgm = Game_System.prototype.replayWalkingBgm;
    Game_System.prototype.replayWalkingBgm = function() {
        var self = this;
        if (kaputt) { if (welt()) notbetriebWelt(true, true); else _replayWalkingBgm.call(this); return; }   // Notbetrieb: zu Fuss wieder Field1
        if (!D || !welt() || S.pausiert) { _replayWalkingBgm.call(this); return; }
        var ok = sicher(function() {
            S.landen = true; S.merk = self._walkingBgm || null;
            protokoll({ art: 'fahrzeug', info: 'aus' });
            return true;
        });
        if (!ok) _replayWalkingBgm.call(this);
    };
    var _pluginCommand = Game_Interpreter.prototype.pluginCommand;
    Game_Interpreter.prototype.pluginCommand = function(command, args) {
        _pluginCommand.call(this, command, args);
        if (command !== 'WeltKlang') return;
        var a = String((args && args[0]) || '').toLowerCase();
        sicher(function() {
            if (a === 'aus') S.aus = true;
            else if (a === 'an') S.aus = false;
            else if (a === 'neu') S.erzwingen = true;
        });
    };
    if (root.WeltNahtlos && WeltNahtlos.afterSwap) WeltNahtlos.afterSwap.push(function() { if (S) S.swapBild = S.bild + 1; });

    //-------------------------------------------------------------------------
    // Test-Schnittstelle
    //-------------------------------------------------------------------------
    function kurz(a) { return a ? { name: a.name, volume: a.volume } : null; }
    WK.zustand = function() {
        var sch = [];
        for (var k in S.schichten) if (S.schichten.hasOwnProperty(k)) { var s = S.schichten[k]; sch.push({ name: k, ziel: Math.round(s.ziel * 1000) / 1000, pan: Math.round(s.pan * 100) / 100, weg: s.weg >= 0 }); }
        var z = D && D.zonen[S.zone];
        return {
            zone: z ? z.key : null, kandidat: D && S.kand >= 0 && D.zonen[S.kand] ? D.zonen[S.kand].key : null, schritte: S.n,
            bgm: kurz(AudioManager._currentBgm), bgs: kurz(AudioManager._currentBgs), schichten: sch,
            auslaeufer: { bgm: !!S.auslaeufer.bgm, bgs: !!S.auslaeufer.bgs }, wartet: !!S.wartet.bgm,
            raum: S.raum ? S.raum.art : null, pausiert: !!S.pausiert, kaputt: kaputt, welt: S.welt, bild: S.bild
        };
    };
    WK.zoneBei = function(wx, wy) { var d = D || root.$dataWeltKlang; if (!d || !d.raster) return null; return d.zonen[WK.zoneNrBei(d, wx, wy)].key; };
    WK._zustandIntern = function() { return S; };
    WK._rampe = rampe;                                       // nur fuer Tests (t_klang T19)
})(this);
