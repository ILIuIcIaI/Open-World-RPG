//=============================================================================
// WeltSkalierung.js
//=============================================================================
/*:
 * @plugindesc Nur Browser-/Handy-HTML: Das Bild füllt jedes Fenster, bleibt scharf, passt sich beim Drehen an; Touch-Tasten neben dem Bild.
 * @author Open-World-RPG
 *
 * @help
 * Wird nur von Werkzeuge/build/build_single.js in die Handy-HTML eingebettet. Die Datei steht nicht in
 * plugins.js: Windows-Fassung (Game.exe) und Projektordner bleiben unverändert. Unter NW.js tut sie nichts.
 * Mit ?skalaus in der Adresse bleibt das Spiel wie bisher (zum Vergleichen).
 *
 * Bildgröße
 * - Die Menüfläche (Graphics.boxWidth/boxHeight) bleibt 816 x 624. Alle Fenster, Kampfplätze und Bilder
 *   stehen wie bisher darin; MV setzt die Fläche selbst in die Mitte.
 * - Die Spielfläche (Graphics.width/height) wächst in die freie Richtung mit, bis das Fenster gefüllt ist,
 *   höchstens auf 1110 x 1110. So weit reicht die nahtlose Welt (Rand 12 Felder): Beim Wechsel der Teilkarte
 *   bleibt das ganze Bild auf beiden Teilkarten, es gibt keinen schwarzen Streifen und keinen Kamerasprung.
 *   1110 x 624 ist 16:9. Nur bei noch breiteren (oder höheren) Fenstern bleiben schmale Ränder.
 * - WeltNahtlos wechselt bei breiter Sicht früher (Schwelle 3 -> 2 -> 1 Feld), sonst bliebe die Kamera stehen.
 *
 * Schärfe
 * - Ist das Bild auf dem Bildschirm größer als die Spielfläche, zeichnet die Datei nach jedem Bild ein ganzzahlig
 *   vergrößertes Abbild (nächster Nachbar) und lässt den Browser es weich auf die Zielgröße verkleinern.
 *   Pixel bleiben gleich breit und klar statt verwaschen. Bei 816 x 624 im 816x624-Fenster passiert nichts.
 *
 * Fenstergröße ändern, Drehen, Vollbild
 * - Das Bild passt sofort in die neue Fläche. Die Spielfläche selbst wechselt auf der Karte und im Titel,
 *   sobald nichts läuft (die Szene wird ohne Blende neu aufgebaut, die Kamera bleibt auf derselben Stelle);
 *   im Kampf und in Menüs beim nächsten Szenenwechsel.
 * - Vollbild: F4 (wie bisher), F11 im Browser, im Menü Optionen -> Vollbild, auf Touch-Geräten die Taste
 *   "Vollbild".
 *
 * Touch-Geräte (Handy, Tablet)
 * - Steuerkreuz (weit außen drücken = rennen), OK, Menü/Zurück und Vollbild liegen immer neben dem Bild,
 *   nie darauf: hochkant unter dem Bild, quer links und rechts davon. Das Bild wird nur so weit kleiner,
 *   wie die Tasten Platz brauchen. Tippen auf das Bild geht weiter wie bisher.
 * - Auf dem Titelbild und beim Spielende ist die Menü-Taste ausgeblendet, dort tut Escape nichts.
 * - Optionen -> Bildschirm-Tasten schaltet die Tasten aus (dann füllt das Bild den ganzen Bildschirm).
 *
 * Für andere Plugins: WeltSkalierung.status() liefert die aktuelle Aufteilung. Bilder (Bild anzeigen)
 * beziehen sich wie bisher auf die 816x624-Mitte; ein Vollbild-Schleier deckt bei breiten Fenstern den
 * Rand nicht ab (dafür Bildschirm einfärben/ausblenden nehmen).
 */

var WeltSkalierung = WeltSkalierung || {};

(function() {
    'use strict';
    if (typeof Utils === 'undefined' || typeof Graphics === 'undefined' || typeof SceneManager === 'undefined') return;
    if (Utils.isNwjs() || Utils.isOptionValid('skalaus')) return;

    var S = WeltSkalierung;
    S.aktiv = true;
    var MAXW = 1110, MAXH = 1110;          // Grenze der nahtlosen Welt (siehe Hilfe)
    var BW = 816, BH = 624;                // Menüfläche, wird in initGraphics aus SceneManager gelesen
    var WARTEN_MS = 250;                   // so lange nach dem letzten Größenwechsel warten, bevor die Spielfläche wechselt

    S.ziel = null;          // gewünschte Aufteilung für das jetzige Fenster
    S.rect = null;          // wo das Bild gerade auf der Seite liegt (CSS-Pixel) und mit welchem Maßstab
    S.anstehend = false;    // Spielfläche passt noch nicht zum Fenster
    S.abZeit = 0;
    S.kamera = null;        // Spielfläche, für die die Kartenkamera zuletzt stand
    S.neuAufgebaut = 0;    // Zähler der stillen Szenen-Neuaufbauten (für Tests)
    S.n = 1;                // Vergrößerung des scharfen Abbilds (1 = aus)

    // ---------------------------------------------------------------- Geräte
    function istTouch() {
        var grob = false;
        try { grob = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches); } catch (e) { }
        return grob || Utils.isMobileDevice();
    }
    S.istTouch = istTouch;
    function vollbildMoeglich() {
        var b = document.body || document.documentElement;
        return !!(document.fullscreenEnabled || document.webkitFullscreenEnabled) &&
            !!(b && (b.requestFullscreen || b.webkitRequestFullscreen || b.webkitRequestFullScreen));
    }
    function istVollbild() {
        return !!(document.fullscreenElement || document.webkitFullscreenElement || document.webkitCurrentFullScreenElement);
    }
    S.istVollbild = istVollbild;
    S.vollbild = function(an) {
        try {
            var p = null;
            if (an && !istVollbild()) {
                var e = document.body, f = e.requestFullscreen || e.webkitRequestFullscreen || e.webkitRequestFullScreen;
                if (f) p = f.call(e);
            } else if (!an && istVollbild()) {
                var g = document.exitFullscreen || document.webkitExitFullscreen || document.webkitCancelFullScreen;
                if (g) p = g.call(document);
            }
            if (p && p.catch) p.catch(function() { });
        } catch (e) { }
    };

    var tastenWert = true;     // Optionen -> Bildschirm-Tasten
    S.tastenAn = function() { return tastenWert && istTouch(); };

    // Ränder für Kamera-Aussparung und Gestenleiste (viewport-fit=cover)
    var sonde = null;
    function sichereRaender() {
        var r = { l: 0, t: 0, r: 0, b: 0 };
        if (!document.body) return r;
        try {
            if (!sonde) {
                sonde = document.createElement('div');
                sonde.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;' +
                    'padding-left:env(safe-area-inset-left,0px);padding-top:env(safe-area-inset-top,0px);' +
                    'padding-right:env(safe-area-inset-right,0px);padding-bottom:env(safe-area-inset-bottom,0px)';
                document.body.appendChild(sonde);
            }
            var cs = window.getComputedStyle(sonde);
            r.l = parseFloat(cs.paddingLeft) || 0; r.t = parseFloat(cs.paddingTop) || 0;
            r.r = parseFloat(cs.paddingRight) || 0; r.b = parseFloat(cs.paddingBottom) || 0;
        } catch (e) { }
        return r;
    }

    // ---------------------------------------------------------------- Aufteilung
    // Logische Größe: mindestens die Menüfläche, höchstens MAX, Überstand gerade (Menüfläche liegt auf ganzen Pixeln).
    // aufrunden: die Kante ist Fensterrand (ein Pixel Überstand wird abgeschnitten); sonst grenzt sie an die Tasten.
    function logisch(v, basis, max, aufrunden) {
        var n = Math.max(basis, Math.min(max, v));
        var halb = (n - basis) / 2;
        halb = aufrunden ? Math.ceil(halb - 1e-6) : Math.floor(halb + 1e-6);
        var grenze = basis + 2 * Math.floor((max - basis) / 2);
        return Math.min(grenze, basis + 2 * halb);
    }
    function tastenGroesse(aw, ah) { return Math.round(Math.max(96, Math.min(168, Math.min(aw, ah) * 0.3))); }

    function berechne() {
        var vw = window.innerWidth, vh = window.innerHeight;
        if (!(vw >= 64 && vh >= 64)) { vw = BW; vh = BH; }
        var ins = sichereRaender();
        var ax = ins.l, ay = ins.t, aw = Math.max(64, vw - ins.l - ins.r), ah = Math.max(64, vh - ins.t - ins.b);
        var tasten = S.tastenAn();
        var d = tasten ? tastenGroesse(aw, ah) : 0, rand = Math.round(d * 0.12), pw = d + 2 * rand;
        var kand = [];
        var probe = function(art, rx, ry, rw, rh) {
            if (rw < 160 || rh < 120) return;
            var s = Math.min(rw / BW, rh / BH);
            kand.push({ art: art, s: s, rx: rx, ry: ry, rw: rw, rh: rh,
                W: logisch(rw / s, BW, MAXW, art !== 'seiten'), H: logisch(rh / s, BH, MAXH, art !== 'unten') });
        };
        if (tasten) {
            probe('seiten', ax + pw, ay, aw - 2 * pw, ah);
            probe('unten', ax, ay, aw, ah - pw);
        }
        if (!kand.length) probe('voll', ax, ay, aw, ah);
        if (!kand.length) kand.push({ art: 'voll', s: Math.min(aw / BW, ah / BH), rx: ax, ry: ay, rw: aw, rh: ah, W: BW, H: BH });
        kand.sort(function(a, b) { return b.s - a.s; });
        var z = kand[0];
        z.vw = vw; z.vh = vh; z.ax = ax; z.ay = ay; z.aw = aw; z.ah = ah;
        z.tasten = tasten && z.art !== 'voll'; z.d = d; z.rand = rand;
        z.dpr = window.devicePixelRatio || 1;
        return z;
    }

    // Wo ein Bild der logischen Größe W x H in der Aufteilung z liegt (CSS-Pixel, auf Gerätepixel gerundet)
    function platziere(z, W, H) {
        var s = (W === z.W && H === z.H) ? z.s : Math.min(z.rw / W, z.rh / H);
        var w = W * s, h = H * s;
        var x = z.rx + (z.rw - w) / 2;
        var y = z.art === 'unten' ? z.ry : z.ry + (z.rh - h) / 2;
        var dpr = z.dpr || 1, rd = function(v) { return Math.round(v * dpr) / dpr; };
        x = rd(x); y = rd(y); w = rd(w); h = rd(h);
        return { x: x, y: y, w: w, h: h, s: w / W };
    }

    // ---------------------------------------------------------------- Graphics
    Graphics._updateRealScale = function() {
        if (!S.ziel) S.ziel = berechne();
        S.rect = platziere(S.ziel, this._width, this._height);
        this._realScale = S.rect.s;
    };
    Graphics._centerElement = function(element) {
        var r = S.rect || { x: 0, y: 0, w: this._width, h: this._height, s: 1 };
        var w = element.width * r.s, h = element.height * r.s;
        var st = element.style;
        st.position = 'absolute'; st.margin = '0'; st.right = 'auto'; st.bottom = 'auto';
        st.left = (r.x + (r.w - w) / 2) + 'px'; st.top = (r.y + (r.h - h) / 2) + 'px';
        st.width = w + 'px'; st.height = h + 'px';
    };
    Graphics._switchStretchMode = function() { };     // F3: das Bild füllt immer das Fenster
    Graphics._switchFullScreen = function() { S.vollbild(!istVollbild()); };   // F4 mit der heutigen Vollbild-Schnittstelle
    Graphics._onWindowResize = function() { S.neuLayout(); };
    var _updateAllElements = Graphics._updateAllElements;
    Graphics._updateAllElements = function() {
        _updateAllElements.apply(this, arguments);
        schaerfeAnpassen();
    };
    var _applyCanvasFilter = Graphics._applyCanvasFilter;
    Graphics._applyCanvasFilter = function() {
        _applyCanvasFilter.apply(this, arguments);
        if (leinwand) { leinwand.style.opacity = 0.5; leinwand.style.filter = 'blur(8px)'; }
    };

    // Neue Aufteilung nach Fenstergröße, Drehen, Vollbild, Tasten an/aus
    S.neuLayout = function() {
        if (!Graphics._canvas) { S.ziel = null; return; }
        S.ziel = berechne();
        Graphics._updateAllElements();
        tastenPlatzieren(S.ziel);
        S.anstehend = S.ziel.W !== Graphics._width || S.ziel.H !== Graphics._height;
        S.abZeit = Date.now() + WARTEN_MS;
    };

    // Spielfläche auf die Wunschgröße setzen (nur, wo keine Szene schon gebaut ist).
    // spaet: die neue Szene wird mit der neuen Größe gebaut, die Leinwand wechselt aber erst, wenn sie startet.
    // Bis dahin bleibt das alte Bild stehen (kein schwarzes Aufblitzen).
    S.spaet = false;
    S.anwenden = function(spaet) {
        var z = S.ziel;
        if (!z || !Graphics._canvas) return false;
        S.anstehend = false;
        if (z.W === Graphics._width && z.H === Graphics._height) return false;
        Graphics._width = z.W; Graphics._height = z.H;
        if (spaet) S.spaet = true; else { S.spaet = false; Graphics._updateAllElements(); }
        return true;
    };
    var _onSceneStart = SceneManager.onSceneStart;
    SceneManager.onSceneStart = function() {
        if (S.spaet) { S.spaet = false; Graphics._updateAllElements(); }
        return _onSceneStart.apply(this, arguments);
    };

    // ---------------------------------------------------------------- Schärfe (ganzzahlig vergrößertes Abbild)
    var leinwand = null, malen = null;
    function schaerfeAnpassen() {
        var r = S.rect, c = Graphics._canvas;
        if (!r || !c) return;
        var f = r.s * (window.devicePixelRatio || 1);
        var n = f > 1.01 ? Math.min(4, Math.ceil(f - 0.01)) : 1;
        while (n > 2 && Graphics._width * Graphics._height * n * n > 8.3e6) n--;    // Speicher: höchstens etwa 4K-Größe
        if (n > 1 && !leinwand && document.body) {
            leinwand = document.createElement('canvas');
            leinwand.id = 'WeltSchaerfe';
            leinwand.style.zIndex = 1;
            leinwand.style.pointerEvents = 'none';
            if (c.parentNode) c.parentNode.insertBefore(leinwand, c.nextSibling); else document.body.appendChild(leinwand);
        }
        S.n = leinwand ? n : 1;
        if (!leinwand) return;
        if (S.n <= 1) { leinwand.style.display = 'none'; return; }
        var w = Graphics._width * n, h = Graphics._height * n;
        if (leinwand.width !== w || leinwand.height !== h || !malen) {
            leinwand.width = w; leinwand.height = h;
            malen = leinwand.getContext('2d');
        }
        if (malen) { malen.imageSmoothingEnabled = false; malen.webkitImageSmoothingEnabled = false; }
        var st = leinwand.style;
        st.display = 'block'; st.position = 'absolute'; st.margin = '0';
        st.left = r.x + 'px'; st.top = r.y + 'px'; st.width = r.w + 'px'; st.height = r.h + 'px';
        if (c.style.opacity) st.opacity = c.style.opacity;
        if (c.style.filter) st.filter = c.style.filter;
    }
    var _render = Graphics.render;
    Graphics.render = function(stage) {
        _render.apply(this, arguments);
        if (this._rendered && S.n > 1 && malen && this._canvas) {
            try { malen.drawImage(this._canvas, 0, 0, leinwand.width, leinwand.height); } catch (e) { }
        }
    };

    // ---------------------------------------------------------------- Start
    var _initGraphics = SceneManager.initGraphics;
    SceneManager.initGraphics = function() {
        _initGraphics.apply(this, arguments);
        BW = Graphics.boxWidth || BW; BH = Graphics.boxHeight || BH;
        if (istTouch()) {
            var st = document.createElement('style');
            st.textContent = 'html,body{touch-action:none;-webkit-text-size-adjust:none}';
            document.head.appendChild(st);
        }
        S.neuLayout();
        S.anwenden();
        window.addEventListener('orientationchange', function() { S.neuLayout(); setTimeout(S.neuLayout, 300); });
        if (window.visualViewport) window.visualViewport.addEventListener('resize', function() { S.neuLayout(); });
        var dprBeobachten = function() {
            if (!window.matchMedia) return;
            var mq = window.matchMedia('(resolution: ' + (window.devicePixelRatio || 1) + 'dppx)');
            var f = function() { if (mq.removeListener) mq.removeListener(f); S.neuLayout(); dprBeobachten(); };
            if (mq.addListener) mq.addListener(f);
        };
        dprBeobachten();
        var vollWechsel = function() {
            S.neuLayout();
            var sc = SceneManager._scene;
            if (sc && sc._optionsWindow && sc._optionsWindow.refresh) sc._optionsWindow.refresh();
            tastenBeschriften();
        };
        document.addEventListener('fullscreenchange', vollWechsel);
        document.addEventListener('webkitfullscreenchange', vollWechsel);
    };

    // ---------------------------------------------------------------- Szenen
    // Vor dem Aufbau dieser Szenen gilt die neue Spielfläche (Menüs behalten die Größe der Szene davor).
    [Scene_Map, Scene_Battle, Scene_Title, Scene_Gameover].forEach(function(K) {
        var orig = K.prototype.create;
        K.prototype.create = function() {
            if (S.anstehend) S.anwenden(true);
            return orig.apply(this, arguments);
        };
    });
    // Die Kamera behält beim Größenwechsel den Bildmittelpunkt. Erst wenn die Kartendaten da sind (nach dem Laden eines
    // Spielstands ist $dataMap beim Aufbau der Szene noch leer); bei einem Kartenwechsel richtet MV die Kamera ohnehin neu aus.
    var _onMapLoaded = Scene_Map.prototype.onMapLoaded;
    Scene_Map.prototype.onMapLoaded = function() {
        if (!this._transfer) kameraAnpassen();
        return _onMapLoaded.apply(this, arguments);
    };
    function kameraAnpassen() {
        if (!window.$gameMap || !window.$dataMap || !$gameMap.tileWidth || !S.kamera) return;
        var W = Graphics._width, H = Graphics._height, alt = S.kamera;
        if (alt.W === W && alt.H === H) return;
        var dx = $gameMap._displayX + (alt.W - W) / (2 * $gameMap.tileWidth());
        var dy = $gameMap._displayY + (alt.H - H) / (2 * $gameMap.tileHeight());
        $gameMap.setDisplayPos(dx, dy);
        S.kamera = { W: W, H: H };
    }
    var _mapStart = Scene_Map.prototype.start;
    Scene_Map.prototype.start = function() {
        S.kamera = { W: Graphics._width, H: Graphics._height };
        return _mapStart.apply(this, arguments);
    };
    // Spielstände merken die Spielfläche, mit der gespeichert wurde (alte Spielstände und die Windows-Fassung: 816 x 624).
    // Beim Laden mit anderer Größe bleibt so derselbe Bildmittelpunkt; bei gleicher Größe ändert sich nichts.
    var _beforeSave = Game_System.prototype.onBeforeSave;
    Game_System.prototype.onBeforeSave = function() {
        var r = _beforeSave.apply(this, arguments);
        this._weltSicht = [Graphics._width, Graphics._height];
        return r;
    };
    var _afterLoad = Game_System.prototype.onAfterLoad;
    Game_System.prototype.onAfterLoad = function() {
        var v = this._weltSicht;
        S.kamera = (v && v.length === 2 && v[0] > 0 && v[1] > 0) ? { W: v[0], H: v[1] } : { W: BW, H: BH };
        return _afterLoad.apply(this, arguments);
    };
    // Stiller Neuaufbau (Karte, Titel): ohne Blende
    var _startFadeIn = Scene_Base.prototype.startFadeIn;
    Scene_Base.prototype.startFadeIn = function() {
        if (this._weltStill) return;
        return _startFadeIn.apply(this, arguments);
    };
    function kartenRuhig(sc) {
        return sc.isActive() && !sc.isBusy() && !SceneManager.isSceneChanging() && !$gameMessage.isBusy() &&
            !$gameMap.isEventRunning() && !$gamePlayer.isTransferring() && !$gameTemp.isCommonEventReserved() &&
            !(sc._encounterEffectDuration > 0) && $gameScreen.zoomScale() === 1 && !sc.menuCalling;
    }
    function stillNeu(Klasse) {
        var n = new Klasse();
        n._weltStill = true;
        SceneManager._nextScene = n;
        S.neuAufgebaut++;
    }
    // jedes Bild: anstehende Größe übernehmen, sobald es geht
    function proBild() {
        var sc = SceneManager._scene;
        if (S.anstehend && Date.now() >= S.abZeit && sc) {
            if (sc instanceof Scene_Map) {
                if (kartenRuhig(sc)) stillNeu(Scene_Map);
            } else if (sc instanceof Scene_Title) {
                if (sc.isActive() && !sc.isBusy() && !SceneManager.isSceneChanging()) stillNeu(Scene_Title);
            } else if (sc instanceof Scene_Boot) {
                S.anwenden();
            } else if (sc.constructor && sc.constructor.name === 'Scene_Logo') {
                S.anwenden(); logoMitte(sc);
            }
        }
        if ((Graphics.frameCount & 7) === 0) tastenBeschriften();
    }
    var _updateScene = SceneManager.updateScene;
    SceneManager.updateScene = function() {
        _updateScene.apply(this, arguments);
        try { proBild(); } catch (e) { console.error(e); }
    };
    // Logo-Szene (Plugin CustomLogo): Bilder stehen fest bei 408/312, also die ganze Szene mittig verschieben
    function logoMitte(sc) {
        sc.x = (Graphics._width - Graphics.boxWidth) / 2;
        sc.y = (Graphics._height - Graphics.boxHeight) / 2;
    }
    var _onSceneCreate = SceneManager.onSceneCreate;
    SceneManager.onSceneCreate = function() {
        _onSceneCreate.apply(this, arguments);
        var sc = this._scene;
        if (sc && sc.constructor && sc.constructor.name === 'Scene_Logo') {
            if (S.anstehend) S.anwenden();
            logoMitte(sc);
        }
        try { tastenBeschriften(); } catch (e) { console.error(e); }   // Menü-Taste sofort passend zur neuen Szene (Titelbild: aus)
    };

    // Titel und Spielende: Bild wie bisher in der Mitte, dahinter eine gedämpfte, deckende Kopie für breite Fenster
    function hintergrundFuellen(scene, vorne) {
        if (!vorne || !vorne.bitmap) return null;
        var hinten = new Sprite(vorne.bitmap);
        hinten.opacity = 0;
        scene.addChildAt(hinten, Math.max(0, scene.children.indexOf(vorne)));
        return hinten;
    }
    function deckendSetzen(hinten, vorne) {
        var b = vorne && vorne.bitmap;
        if (!hinten || !b || !b.width || !b.height) return;
        var W = Graphics._width, H = Graphics._height;
        var deck = Math.max(W / b.width, H / b.height);
        var frei = b.width < W - 0.5 || b.height < H - 0.5;    // das Bild selbst deckt nicht alles
        hinten.anchor.x = hinten.anchor.y = 0.5;
        hinten.x = W / 2; hinten.y = H / 2;
        hinten.scale.x = hinten.scale.y = deck;
        hinten.opacity = frei ? 96 : 0;
    }
    var _titleBg = Scene_Title.prototype.createBackground;
    Scene_Title.prototype.createBackground = function() {
        _titleBg.apply(this, arguments);
        this._weltHinten = hintergrundFuellen(this, this._backSprite1);
    };
    var _titleStart = Scene_Title.prototype.start;
    Scene_Title.prototype.start = function() {
        var r = _titleStart.apply(this, arguments);
        deckendSetzen(this._weltHinten, this._backSprite1);
        return r;
    };
    var _goBg = Scene_Gameover.prototype.createBackground;
    Scene_Gameover.prototype.createBackground = function() {
        _goBg.apply(this, arguments);
        var vorne = this._backSprite, hinten = hintergrundFuellen(this, vorne);
        if (vorne && vorne.bitmap) vorne.bitmap.addLoadListener(function(b) {
            vorne.anchor.x = vorne.anchor.y = 0.5;
            vorne.x = Graphics._width / 2; vorne.y = Graphics._height / 2;
            deckendSetzen(hinten, vorne);
        });
    };

    // Kampfplatz: MV stellt ihn mit setFrame(x, y, ...) in die Mitte, aber Sprite._refresh setzt dabei pivot = (x, y)
    // (der Platz hat kein Bild). Dadurch hob sich die Verschiebung wieder auf: Gegner, Kampfhintergrund und
    // Bildschirm-Animationen klebten bei breiter Spielfläche links oben. pivot auf 0 setzen; bei 816 x 624 ist er ohnehin 0.
    var _createBf = Spriteset_Battle.prototype.createBattleField;
    Spriteset_Battle.prototype.createBattleField = function() {
        _createBf.apply(this, arguments);
        if (Graphics._width > Graphics.boxWidth || Graphics._height > Graphics.boxHeight) this._battleField.pivot.set(0, 0);
    };
    // Bilder (Bild anzeigen, z. B. die Weltkarte): gleiche MV-Eigenheit. createPictures ruft setFrame(x, y, ...) auf, setzt
    // aber keine Position; aus dem pivot = (x, y) wurde eine Verschiebung nach links/oben (Weltkarte halb abgeschnitten).
    // Jetzt stehen Bilder wie gedacht in der 816 x 624-Mitte; bei 816 x 624 ändert sich nichts.
    var _createPictures = Spriteset_Base.prototype.createPictures;
    Spriteset_Base.prototype.createPictures = function() {
        _createPictures.apply(this, arguments);
        var pc = this._pictureContainer;
        if (pc && (Graphics._width > Graphics.boxWidth || Graphics._height > Graphics.boxHeight)) {
            pc.pivot.set(0, 0);
            pc.x = (Graphics._width - Graphics.boxWidth) / 2;
            pc.y = (Graphics._height - Graphics.boxHeight) / 2;
        }
    };
    // Kampfhintergrund: bei breiter/hoher Spielfläche gleichmäßig vergrößert, damit er alles deckt (sonst wiederholt er sich)
    var _locateBb = Spriteset_Battle.prototype.locateBattleback;
    Spriteset_Battle.prototype.locateBattleback = function() {
        if (Graphics._width <= Graphics.boxWidth && Graphics._height <= Graphics.boxHeight) return _locateBb.apply(this, arguments);
        var m = 32, bf = this._battleField, needW = Graphics._width + 2 * m, needH = Graphics._height + 2 * m;
        var seite = $gameSystem.isSideView();
        [this._back1Sprite, this._back2Sprite].forEach(function(sp) {
            var b = sp && sp.bitmap;
            if (!b || !b.width || !b.height) return;
            var k = Math.max(1, needW / b.width, needH / b.height), lw = needW / k, lh = needH / k;
            sp.scale.x = sp.scale.y = k;
            sp.move(-bf.x - m, -bf.y - m, lw, lh);
            sp.origin.x = Math.max(0, (b.width - lw) / 2);
            // wie MV: Vorderansicht Zeile 32 an der Oberkante der Menüfläche, Seitenansicht Unterkante an deren Unterkante
            var oy = seite ? b.height - (bf.y + Graphics.boxHeight + m) / k : 32 - (bf.y + m) / k;
            sp.origin.y = Math.max(0, Math.min(b.height - lh, oy));
        });
    };
    // Seitenansicht: Figuren kommen von außerhalb des (breiteren) Bildes herein
    var _toStart = Sprite_Actor.prototype.moveToStartPosition;
    Sprite_Actor.prototype.moveToStartPosition = function() {
        _toStart.apply(this, arguments);
        var extra = Math.max(0, (Graphics._width - Graphics.boxWidth) / 2);
        if (extra) this.startMove(this._targetOffsetX + extra, this._targetOffsetY, 0);
    };
    var _retreat = Sprite_Actor.prototype.retreat;
    Sprite_Actor.prototype.retreat = function() {
        _retreat.apply(this, arguments);
        var extra = Math.max(0, (Graphics._width - Graphics.boxWidth) / 2);
        if (extra) this.startMove(this._targetOffsetX + extra, this._targetOffsetY, this._movementDuration);
    };

    // MV-Fehler: _maskWindow nahm this.x statt this.y. Bei breiter Spielfläche (Menüfläche nicht bei 0/0) löschten
    // Fenster sonst falsche Stellen anderer Fenster. Bei 816 x 624 ist this.x = this.y = 0, dort ändert sich nichts.
    WindowLayer.prototype._maskWindow = function(window, shift) {
        this._windowMask._currentBounds = null;
        this._windowMask.boundsDirty = true;
        var rect = this._windowRect;
        rect.x = this.x + shift.x + window.x;
        rect.y = this.y + shift.y + window.y + window.height / 2 * (1 - window._openness / 255);
        rect.width = window.width;
        rect.height = window.height * window._openness / 255;
    };

    // ---------------------------------------------------------------- Nahtlose Welt: früher wechseln bei breiter Sicht
    // Beim Wechsel muss das ganze Bild auf der alten und auf der neuen Teilkarte liegen. Mit Schwelle T und Sicht von
    // 2c+1 Feldern gilt: alt c <= R - T + 1 - 0,25 (schnellster Schritt), neu c <= R - 2 + T + 0,0625 (langsamster).
    if (window.WeltNahtlos && typeof WeltNahtlos.check === 'function') {
        var T0 = Number(PluginManager.parameters('WeltNahtlos')['Schwelle'] || 3);
        var schwelle = function(felder) {
            var c = (felder - 1) / 2, R = WeltNahtlos.R;
            for (var t = T0; t >= 1; t--) if (c <= R - t + 1 - 0.25 + 1e-9 && c <= R - 2 + t + 0.0625 + 1e-9) return t;
            return 1;
        };
        S.schwelle = schwelle;
        var _check = WeltNahtlos.check;
        WeltNahtlos.check = function() {
            var tx = schwelle($gameMap.screenTileX()), ty = schwelle($gameMap.screenTileY());
            if (tx >= T0 && ty >= T0) return _check.apply(this, arguments);
            var id = $gameMap.mapId(), K = WeltNahtlos.K, R = WeltNahtlos.R;
            if (!WeltNahtlos.isWorldMap(id) || $gamePlayer.isTransferring() || $gameMap.isEventRunning()) return;
            var x = $gamePlayer.x, y = $gamePlayer.y, dcx = 0, dcy = 0;
            if (x <= R - tx) dcx = -1; else if (x >= R + K - 1 + tx) dcx = 1;
            if (y <= R - ty) dcy = -1; else if (y >= R + K - 1 + ty) dcy = 1;
            if (!dcx && !dcy) return;
            var c = WeltNahtlos.chunkOf(id);
            var n = WeltNahtlos.mapIdOf(c.cx + dcx, c.cy + dcy);
            if (!n) return;
            if (!WeltNahtlos.cache[n]) { WeltNahtlos.preload(n); return; }
            WeltNahtlos.swap(n, -dcx * K, -dcy * K);
        };
    }

    // ---------------------------------------------------------------- Tippen aufs Bild: nur Finger auf dem Bild zählen
    // MV zählte alle Finger auf dem Bildschirm: Hielt ein Finger das Steuerkreuz, wurde Tippen aufs Bild zu "Abbrechen".
    var aufBild = {};
    function fingerAufBild() { var n = 0; for (var k in aufBild) if (aufBild[k]) n++; return n; }
    TouchInput._onTouchStart = function(event) {
        for (var i = 0; i < event.changedTouches.length; i++) {
            var touch = event.changedTouches[i];
            var x = Graphics.pageToCanvasX(touch.pageX), y = Graphics.pageToCanvasY(touch.pageY);
            if (Graphics.isInsideCanvas(x, y)) {
                aufBild[touch.identifier] = true;
                this._screenPressed = true;
                this._pressedTime = 0;
                if (fingerAufBild() >= 2) this._onCancel(x, y); else this._onTrigger(x, y);
                event.preventDefault();
            }
        }
        if (window.cordova || window.navigator.standalone) event.preventDefault();
    };
    TouchInput._onTouchMove = function(event) {
        for (var i = 0; i < event.changedTouches.length; i++) {
            var touch = event.changedTouches[i];
            if (!aufBild[touch.identifier]) continue;
            this._onMove(Graphics.pageToCanvasX(touch.pageX), Graphics.pageToCanvasY(touch.pageY));
        }
    };
    TouchInput._onTouchEnd = function(event) {
        for (var i = 0; i < event.changedTouches.length; i++) {
            var touch = event.changedTouches[i];
            if (!aufBild[touch.identifier]) continue;
            delete aufBild[touch.identifier];
            this._screenPressed = false;
            this._onRelease(Graphics.pageToCanvasX(touch.pageX), Graphics.pageToCanvasY(touch.pageY));
        }
    };
    TouchInput._onTouchCancel = function(event) {
        aufBild = {};
        this._screenPressed = false;
    };
    var _onPointerDown = TouchInput._onPointerDown;
    TouchInput._onPointerDown = function(event) {
        if ('ontouchstart' in window) return;   // zwei Finger erkennt schon _onTouchStart (nur Finger auf dem Bild)
        return _onPointerDown.apply(this, arguments);
    };

    // ---------------------------------------------------------------- Optionen
    var _addGeneral = Window_Options.prototype.addGeneralOptions;
    Window_Options.prototype.addGeneralOptions = function() {
        _addGeneral.apply(this, arguments);
        if (vollbildMoeglich()) this.addCommand('Vollbild', 'weltVollbild');
        if (istTouch()) this.addCommand('Bildschirm-Tasten', 'weltTasten');
    };
    Object.defineProperty(ConfigManager, 'weltVollbild', {
        get: function() { return istVollbild(); },
        set: function(v) { S.vollbild(!!v); },
        configurable: true
    });
    Object.defineProperty(ConfigManager, 'weltTasten', {
        get: function() { return tastenWert; },
        set: function(v) { v = !!v; if (v !== tastenWert) { tastenWert = v; S.neuLayout(); } },
        configurable: true
    });
    var _makeData = ConfigManager.makeData;
    ConfigManager.makeData = function() {
        var c = _makeData.apply(this, arguments);
        c.weltTasten = tastenWert;
        return c;
    };
    var _applyData = ConfigManager.applyData;
    ConfigManager.applyData = function(config) {
        _applyData.apply(this, arguments);
        var v = !config || config.weltTasten !== false;
        if (v !== tastenWert) { tastenWert = v; S.neuLayout(); }
    };

    // ---------------------------------------------------------------- Touch-Tasten (nur neben dem Bild)
    var tastenEl = null, kreuzEl = null, okEl = null, menueEl = null, vollEl = null, pfeile = {};
    var gehalten = {}, gesehen = {}, losSpaeter = {};
    function taste(name, an) {
        if (an) { Input._currentState[name] = true; gesehen[name] = false; losSpaeter[name] = false; gehalten[name] = true; }
        else if (gehalten[name]) {
            gehalten[name] = false;
            if (gesehen[name]) Input._currentState[name] = false; else losSpaeter[name] = true;   // kurzes Tippen nicht verlieren
        }
    }
    var _inputUpdate = Input.update;
    Input.update = function() {
        _inputUpdate.apply(this, arguments);
        for (var k in gesehen) {
            gesehen[k] = true;
            if (losSpaeter[k]) { losSpaeter[k] = false; Input._currentState[k] = false; }
        }
    };
    var RICHTUNGEN = ['up', 'right', 'down', 'left'];
    var richtungJetzt = null, rennenJetzt = false;
    function setzeRichtung(r, rennen) {
        if (r === richtungJetzt && rennen === rennenJetzt) return;
        RICHTUNGEN.forEach(function(k) { if (k !== r) taste(k, false); });
        if (r) taste(r, true);
        taste('shift', !!(r && rennen));
        richtungJetzt = r; rennenJetzt = !!(r && rennen);
        RICHTUNGEN.forEach(function(k) { if (pfeile[k]) pfeile[k].className = 'pfeil ' + k + (k === r ? ' an' : ''); });
        if (kreuzEl) kreuzEl.className = 'wt kreuz' + (r ? ' an' : '') + (rennenJetzt ? ' rennen' : '');
    }
    function alleLos() {
        setzeRichtung(null, false);
        taste('ok', false); taste('escape', false);
        if (okEl) okEl.className = 'wt knopf ok';
        if (menueEl) menueEl.className = 'wt knopf menue';
    }
    S.alleLos = alleLos;
    function div(kl) { var d = document.createElement('div'); d.className = kl; return d; }
    function tastenBauen() {
        if (tastenEl || !document.body) return;
        var st = document.createElement('style');
        st.textContent =
            '#WeltTasten{position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:20;' +
            '-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;font-family:GameFont,sans-serif}' +
            '#WeltTasten .wt{position:absolute;pointer-events:auto;touch-action:none;box-sizing:border-box;border-radius:50%;' +
            'border:2px solid rgba(243,230,200,.55);background:rgba(28,22,14,.62);color:#f3e6c8;display:flex;align-items:center;' +
            'justify-content:center;text-align:center;line-height:1;-webkit-tap-highlight-color:transparent}' +
            '#WeltTasten .wt.an{background:rgba(243,230,200,.30);border-color:rgba(243,230,200,.95)}' +
            '#WeltTasten .kreuz.rennen{border-color:rgba(255,212,110,.95);box-shadow:0 0 0 3px rgba(255,212,110,.35)}' +
            '#WeltTasten .pfeil{position:absolute;width:0;height:0;border-style:solid;border-color:transparent;opacity:.7}' +
            '#WeltTasten .pfeil.an{opacity:1}' +
            '#WeltTasten .mitte{position:absolute;border-radius:50%;background:rgba(243,230,200,.18)}' +
            '#WeltTasten .voll{border-radius:999px}';
        document.head.appendChild(st);
        tastenEl = div(''); tastenEl.id = 'WeltTasten';
        kreuzEl = div('wt kreuz');
        var mitte = div('mitte'); kreuzEl.appendChild(mitte); kreuzEl._mitte = mitte;
        RICHTUNGEN.forEach(function(k) { var p = div('pfeil ' + k); kreuzEl.appendChild(p); pfeile[k] = p; });
        okEl = div('wt knopf ok'); okEl.textContent = 'OK';
        menueEl = div('wt knopf menue'); menueEl.textContent = 'Menü';
        vollEl = div('wt voll'); vollEl.textContent = 'Vollbild';
        [kreuzEl, okEl, menueEl, vollEl].forEach(function(e) { tastenEl.appendChild(e); });
        document.body.appendChild(tastenEl);

        var kreuzId = null;
        var kreuzZeiger = function(e) {
            var r = kreuzEl.getBoundingClientRect();
            var dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
            var dist = Math.sqrt(dx * dx + dy * dy), rad = r.width / 2, ri = null;
            if (dist > rad * 0.18) ri = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
            setzeRichtung(ri, dist > rad * 0.8);
        };
        kreuzEl.addEventListener('pointerdown', function(e) {
            e.preventDefault();
            try { kreuzEl.setPointerCapture(e.pointerId); } catch (x) { }
            kreuzId = e.pointerId; kreuzZeiger(e);
        });
        kreuzEl.addEventListener('pointermove', function(e) { if (e.pointerId === kreuzId) { e.preventDefault(); kreuzZeiger(e); } });
        var kreuzLos = function(e) { if (e.pointerId === kreuzId) { kreuzId = null; setzeRichtung(null, false); } };
        ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function(t) { kreuzEl.addEventListener(t, kreuzLos); });

        var knopf = function(el, name, kl) {
            var id = null;
            el.addEventListener('pointerdown', function(e) {
                e.preventDefault();
                try { el.setPointerCapture(e.pointerId); } catch (x) { }
                id = e.pointerId; taste(name, true); el.className = kl + ' an';
            });
            var los = function(e) { if (e.pointerId === id) { id = null; taste(name, false); el.className = kl; } };
            ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function(t) { el.addEventListener(t, los); });
        };
        knopf(okEl, 'ok', 'wt knopf ok');
        knopf(menueEl, 'escape', 'wt knopf menue');
        var vollZuletzt = 0;
        var vollUmschalten = function(e) {
            if (e && e.preventDefault) e.preventDefault();
            var t = Date.now(); if (t - vollZuletzt < 400) return; vollZuletzt = t;
            S.vollbild(!istVollbild());
        };
        vollEl.addEventListener('pointerdown', function(e) { e.preventDefault(); });
        vollEl.addEventListener('pointerup', vollUmschalten);
        vollEl.addEventListener('click', vollUmschalten);
        window.addEventListener('blur', alleLos);
        document.addEventListener('visibilitychange', function() { if (document.hidden) alleLos(); });
    }
    // Titelbild und Spielende: Dort tut Escape nichts (MVs Titelauswahl hat keinen Abbruch, das Spielende wartet nur auf OK oder
    // Tippen). Die Menü-Taste ist dort ausgeblendet; ihr Platz bleibt frei, Bild und übrige Tasten bleiben, wo sie sind.
    var menueText = '', menueAus = null;
    function menueOhneWirkung(sc) { return sc instanceof Scene_Title || sc instanceof Scene_Gameover; }
    function tastenBeschriften() {
        if (!tastenEl || tastenEl.style.display === 'none') return;
        var sc = SceneManager._scene, t = 'Zurück';
        var aus = !!sc && menueOhneWirkung(sc);
        if (aus !== menueAus) {
            menueAus = aus;
            if (aus) { taste('escape', false); menueEl.className = 'wt knopf menue'; }
            menueEl.style.display = aus ? 'none' : '';
        }
        if (sc instanceof Scene_Map && sc.isActive() && window.$gameMessage && !$gameMessage.isBusy() && !$gameMap.isEventRunning()) t = 'Menü';
        if (t !== menueText) { menueText = t; menueEl.textContent = t; }
        var v = istVollbild() ? 'Fenster' : 'Vollbild';
        if (vollEl.textContent !== v) vollEl.textContent = v;
    }
    function setze(el, x, y, w, h) {
        el.style.left = Math.round(x) + 'px'; el.style.top = Math.round(y) + 'px';
        el.style.width = Math.round(w) + 'px'; el.style.height = Math.round(h) + 'px';
    }
    function dreieck(p, k, a, d) {
        var c = 'rgba(243,230,200,.95)', s = p.style, m = d / 2;
        s.borderWidth = '0'; s.borderColor = 'transparent';
        if (k === 'up') { s.borderWidth = '0 ' + a + 'px ' + (a * 1.2) + 'px'; s.borderBottomColor = c; s.left = (m - a - 2) + 'px'; s.top = (d * 0.09) + 'px'; }
        if (k === 'down') { s.borderWidth = (a * 1.2) + 'px ' + a + 'px 0'; s.borderTopColor = c; s.left = (m - a - 2) + 'px'; s.top = (d - d * 0.09 - a * 1.2 - 4) + 'px'; }
        if (k === 'left') { s.borderWidth = a + 'px ' + (a * 1.2) + 'px ' + a + 'px 0'; s.borderRightColor = c; s.top = (m - a - 2) + 'px'; s.left = (d * 0.09) + 'px'; }
        if (k === 'right') { s.borderWidth = a + 'px 0 ' + a + 'px ' + (a * 1.2) + 'px'; s.borderLeftColor = c; s.top = (m - a - 2) + 'px'; s.left = (d - d * 0.09 - a * 1.2 - 4) + 'px'; }
    }
    function tastenPlatzieren(z) {
        if (!z.tasten) { if (tastenEl) { tastenEl.style.display = 'none'; alleLos(); } return; }
        tastenBauen();
        if (!tastenEl) return;
        tastenEl.style.display = 'block';
        var r = platziere(z, z.W, z.H), d = z.d, kx, ky, cx, cy, vx, vy;
        // hochkant bleibt unter dem Bild oft mehr Platz als nötig: dann dürfen die Tasten größer werden
        if (z.art === 'unten') d = Math.round(Math.max(d, Math.min(168, z.ay + z.ah - (r.y + r.h) - 2 * z.rand, z.aw * 0.4)));
        var b = Math.round(d * 0.46), fh = Math.max(30, Math.round(d * 0.3)), fw = Math.round(fh * 2.7);
        if (z.art === 'seiten') {
            var lw = r.x - z.ax, rx0 = r.x + r.w, rw = z.ax + z.aw - rx0;
            ky = cy = Math.min(z.ay + z.ah - d / 2 - z.rand, Math.max(z.ay + d / 2 + z.rand + fh + 8, z.ay + z.ah * 0.62));
            kx = z.ax + lw / 2; cx = rx0 + rw / 2;
            vx = cx; vy = z.ay + z.rand + fh / 2;
            fw = Math.min(fw, rw - 8);
        } else {
            var oben = r.y + r.h, hoehe = z.ay + z.ah - oben;
            ky = cy = oben + hoehe / 2;
            kx = z.ax + z.rand + d / 2 + Math.round(z.aw * 0.02);
            cx = z.ax + z.aw - z.rand - d / 2 - Math.round(z.aw * 0.02);
            vx = z.ax + z.aw / 2;
            vy = cy;
            var platz = (cx - d / 2) - (kx + d / 2) - 12;
            if (platz < fw) { fw = Math.max(0, Math.min(fw, z.aw - 16)); vy = oben + Math.min(fh / 2 + 6, hoehe / 2); }
        }
        setze(kreuzEl, kx - d / 2, ky - d / 2, d, d);
        var mitte = kreuzEl._mitte, mg = Math.round(d * 0.34);
        setze(mitte, (d - mg) / 2 - 2, (d - mg) / 2 - 2, mg, mg);
        var a = Math.round(d * 0.11);
        RICHTUNGEN.forEach(function(k) { dreieck(pfeile[k], k, a, d); });
        setze(okEl, cx + d * 0.25 - b / 2, cy + d * 0.16 - b / 2, b, b);
        setze(menueEl, cx - d * 0.25 - b / 2, cy - d * 0.2 - b / 2, b, b);
        okEl.style.fontSize = Math.round(b * 0.34) + 'px';
        menueEl.style.fontSize = Math.round(b * 0.27) + 'px';
        var schneidet = function(a, c) { return a[0] < c[0] + c[2] + 4 && c[0] < a[0] + a[2] + 4 && a[1] < c[1] + c[3] + 4 && c[1] < a[1] + a[3] + 4; };
        var vr = [vx - fw / 2, vy - fh / 2, fw, fh];
        var andere = [[kx - d / 2, ky - d / 2, d, d], [cx + d * 0.25 - b / 2, cy + d * 0.16 - b / 2, b, b],
            [cx - d * 0.25 - b / 2, cy - d * 0.2 - b / 2, b, b], [r.x, r.y, r.w, r.h]];
        var vollZeigen = vollbildMoeglich() && fw >= fh * 2 && !andere.some(function(o) { return schneidet(vr, o); });
        vollEl.style.display = vollZeigen ? 'flex' : 'none';
        if (vollZeigen) { setze(vollEl, vx - fw / 2, vy - fh / 2, fw, fh); vollEl.style.fontSize = Math.round(fh * 0.42) + 'px'; }
        tastenBeschriften();
    }

    // ---------------------------------------------------------------- Für Tests und andere Plugins
    S.status = function() {
        var z = S.ziel || {}, r = S.rect || {};
        var el = function(e) { if (!e || e.style.display === 'none' || (tastenEl && tastenEl.style.display === 'none')) return null; var b = e.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; };
        return {
            W: Graphics._width, H: Graphics._height, boxW: Graphics.boxWidth, boxH: Graphics.boxHeight,
            zielW: z.W, zielH: z.H, art: z.art, tasten: !!z.tasten, anstehend: S.anstehend,
            rect: { x: r.x, y: r.y, w: r.w, h: r.h, s: r.s }, n: S.n, dpr: window.devicePixelRatio || 1,
            fenster: { w: window.innerWidth, h: window.innerHeight }, neuAufgebaut: S.neuAufgebaut,
            elemente: { kreuz: el(kreuzEl), ok: el(okEl), menue: el(menueEl), voll: el(vollEl) },
            schwelle: S.schwelle && window.$gameMap && $gameMap.screenTileX ? [S.schwelle($gameMap.screenTileX()), S.schwelle($gameMap.screenTileY())] : null
        };
    };
})();
