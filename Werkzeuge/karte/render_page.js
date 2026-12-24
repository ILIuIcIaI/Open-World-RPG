// Laeuft im Headless-Chrome neben pixi.js und rpg_core.js des Projekts.
// Zeichnet Kartenausschnitte mit dem Original-Tilemap-Code des RPG Maker MV (Kacheln, Autotiles, Schatten,
// Tischkanten, Ober-/Unterebene) und die Event-Grafiken so, wie sie beim Spielstart aussehen.
(function () {
  const TW = 48;
  const bmpCache = {}, mapCache = {}, tsCache = {};
  let tilesets = null;

  // Eigener Lader (ohne ResourceHandler): Bitmap mit fertigem Bild, wie es Bitmap.load liefert
  const loadBmp = url => bmpCache[url] || (bmpCache[url] = new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => { const b = Object.create(Bitmap.prototype); b._image = img; b._canvas = null; b._loadingState = 'loaded'; res(b); };
    img.onerror = () => rej(new Error('Bild fehlt: ' + url));
    img.src = url;
  }));
  const getJson = async url => (await fetch(url)).json();

  async function map(id) {
    return mapCache[id] || (mapCache[id] = await getJson('data/Map' + String(id).padStart(3, '0') + '.json'));
  }
  async function tileset(id) {
    if (!tilesets) tilesets = await getJson('data/Tilesets.json');
    if (tsCache[id]) return tsCache[id];
    const ts = tilesets[id];
    const bitmaps = await Promise.all(ts.tilesetNames.map(n => n ? loadBmp('img/tilesets/' + encodeURIComponent(n) + '.png') : Promise.resolve(new Bitmap(1, 1))));
    return (tsCache[id] = { bitmaps, flags: ts.flags });
  }

  // Seite eines Events beim Spielstart: Schalter, Variablen, Selbstschalter aus, keine Gegenstaende, nur Jorin in der Gruppe.
  function startPage(ev) {
    for (let i = ev.pages.length - 1; i >= 0; i--) {
      const c = ev.pages[i].conditions;
      if (c.switch1Valid || c.switch2Valid || c.selfSwitchValid || c.itemValid) continue;
      if (c.variableValid && !(0 >= c.variableValue)) continue;
      if (c.actorValid && c.actorId !== 1) continue;
      return ev.pages[i];
    }
    return null;
  }

  function makeTilemap(m, ts, ox, oy, w, h) {
    const tm = Object.create(Tilemap.prototype);
    tm._tileWidth = TW; tm._tileHeight = TW; tm._margin = 0;
    tm._width = w * TW; tm._height = h * TW;
    tm._mapWidth = m.width; tm._mapHeight = m.height; tm._mapData = m.data;
    tm._layerWidth = w * TW; tm._layerHeight = h * TW;
    tm._lastTiles = []; tm.bitmaps = ts.bitmaps; tm.flags = ts.flags;
    tm.animationFrame = 0; tm._frameUpdated = false;
    tm.horizontalWrap = false; tm.verticalWrap = false;
    tm._lowerBitmap = new Bitmap(w * TW, h * TW);
    tm._upperBitmap = new Bitmap(w * TW, h * TW);
    tm._readMapData = function (x, y, z) { return Tilemap.prototype._readMapData.call(this, x + ox, y + oy, z); };
    return tm;
  }

  async function drawCharacter(ctx, tm, ev, page, ox, oy) {
    const im = page.image, sx = (ev.x - ox) * TW, sy = (ev.y - oy) * TW;
    if (im.tileId > 0) {
      const b = new Bitmap(TW, TW);
      tm._drawTile(b, im.tileId, 0, 0);
      ctx.drawImage(b.canvas, sx, sy);
      return;
    }
    if (!im.characterName) return;
    const bmp = await loadBmp('img/characters/' + encodeURIComponent(im.characterName) + '.png');
    const big = ImageManager.isBigCharacter(im.characterName);
    const pw = bmp.width / (big ? 3 : 12), ph = bmp.height / (big ? 4 : 8);
    const bx = big ? 0 : (im.characterIndex % 4) * 3, by = big ? 0 : Math.floor(im.characterIndex / 4) * 4;
    const px = (bx + im.pattern) * pw, py = (by + (im.direction - 2) / 2) * ph;
    const shift = ImageManager.isObjectCharacter(im.characterName) ? 0 : 6;
    const src = bmp._image || bmp.canvas;
    ctx.drawImage(src, px, py, pw, ph, sx + TW / 2 - pw / 2, sy + TW - shift - ph, pw, ph);
  }

  // Ausschnitt (ox, oy, w, h) einer Karte in Originalgroesse zeichnen, Ergebnis-Canvas zurueck.
  async function renderRegion(mapId, ox, oy, w, h) {
    const m = await map(mapId), ts = await tileset(m.tilesetId);
    const tm = makeTilemap(m, ts, ox, oy, w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) tm._paintTiles(0, 0, x, y);
    const cv = document.createElement('canvas');
    cv.width = w * TW; cv.height = h * TW;
    const ctx = cv.getContext('2d');
    // Parallaxe unter den Kacheln (v0.2: Sternenhimmel im Traum, dunkler Abgrund in Zwergenmine, Eisgrotte und Schattenturm).
    // Im Spiel wandert sie mit der Kamera; hier gekachelt ab dem Kartenursprung, damit leere Felder nicht durchsichtig bleiben.
    if (m.parallaxName) {
      const pim = (await loadBmp('img/parallaxes/' + encodeURIComponent(m.parallaxName) + '.png'))._image;
      ctx.save(); ctx.translate(-((ox * TW) % pim.width), -((oy * TW) % pim.height));
      ctx.fillStyle = ctx.createPattern(pim, 'repeat'); ctx.fillRect(0, 0, cv.width + pim.width, cv.height + pim.height); ctx.restore();
    }
    ctx.drawImage(tm._lowerBitmap.canvas, 0, 0);
    // Events, deren Grafik in den Ausschnitt ragen kann (auch eine Reihe darunter und eine Spalte daneben)
    const evs = m.events.filter(e => e && e.x >= ox - 2 && e.x < ox + w + 2 && e.y >= oy && e.y < oy + h + 2)
      .map(e => ({ e, p: startPage(e) })).filter(o => o.p && (o.p.image.characterName || o.p.image.tileId > 0))
      .sort((a, b) => a.e.y - b.e.y || a.e.id - b.e.id);
    for (const o of evs) if (o.p.priorityType < 2) await drawCharacter(ctx, tm, o.e, o.p, ox, oy);
    ctx.drawImage(tm._upperBitmap.canvas, 0, 0);
    for (const o of evs) if (o.p.priorityType === 2) await drawCharacter(ctx, tm, o.e, o.p, ox, oy);
    return cv;
  }

  function scaled(cv, scale) {
    if (scale === 1) return cv;
    const o = document.createElement('canvas');
    o.width = Math.round(cv.width * scale); o.height = Math.round(cv.height * scale);
    const c = o.getContext('2d');
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    c.drawImage(cv, 0, 0, o.width, o.height);
    return o;
  }

  // Zusammengesetztes Ziel-Canvas fuer grosse Flaechen
  const targets = {};
  window.KARTE = {
    async region(mapId, ox, oy, w, h, scale, q) {
      const cv = scaled(await renderRegion(mapId, ox, oy, w, h), scale);
      return cv.toDataURL('image/webp', q);
    },
    newTarget(name, w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; targets[name] = c; return true; },
    async blit(name, mapId, ox, oy, w, h, dx, dy, scale) {
      const cv = await renderRegion(mapId, ox, oy, w, h);
      const c = targets[name].getContext('2d');
      c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
      c.drawImage(cv, dx, dy, w * TW * scale, h * TW * scale);
      return true;
    },
    blitTarget(src, dst, dx, dy, w, h) {
      const c = targets[dst].getContext('2d');
      c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
      c.drawImage(targets[src], dx, dy, w, h);
      return true;
    },
    // Vergleich mit einem Bildschirmfoto aus dem Spiel: Anteil gleicher Pixel und Differenzbild
    async compare(pngUrl, mapId, ox, oy, w, h, sx, sy) {
      const cv = await renderRegion(mapId, ox, oy, w, h);
      const im = await new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = pngUrl; });
      const a = document.createElement('canvas'); a.width = im.width; a.height = im.height;
      const ca = a.getContext('2d'); ca.drawImage(im, 0, 0);
      const b = document.createElement('canvas'); b.width = im.width; b.height = im.height;
      const cb = b.getContext('2d'); cb.drawImage(cv, -sx, -sy);
      const da = ca.getImageData(0, 0, a.width, a.height), dbb = cb.getImageData(0, 0, a.width, a.height);
      const out = ca.createImageData(a.width, a.height);
      let same = 0, near = 0, n = a.width * a.height;
      for (let i = 0; i < n; i++) {
        const d = Math.max(Math.abs(da.data[i * 4] - dbb.data[i * 4]), Math.abs(da.data[i * 4 + 1] - dbb.data[i * 4 + 1]), Math.abs(da.data[i * 4 + 2] - dbb.data[i * 4 + 2]));
        if (d === 0) same++; if (d <= 8) near++;
        const g = (da.data[i * 4] + da.data[i * 4 + 1] + da.data[i * 4 + 2]) / 6;
        out.data[i * 4] = d > 8 ? 255 : g; out.data[i * 4 + 1] = d > 8 ? 0 : g; out.data[i * 4 + 2] = d > 8 ? 0 : g; out.data[i * 4 + 3] = 255;
      }
      ca.putImageData(out, 0, 0);
      return { same: same / n, near: near / n, diff: a.toDataURL('image/png'), mine: b.toDataURL('image/png') };
    },
    exportTarget(name, q) { const d = targets[name].toDataURL('image/webp', q); delete targets[name]; return d; },
  };
})();
