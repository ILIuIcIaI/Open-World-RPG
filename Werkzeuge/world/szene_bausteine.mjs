// Bausteine fuer Zwischensequenzen (Update v0.2, Punkt 5: Geschichte; Spezifikation plan-schiedsrichter-story.md, Abschnitte 5 und 8).
// Alle Funktionen liefern Befehle im Format von events.mjs ({code, params, sub}); den indent setzen page() bzw. einruecken().
import * as E from './events.mjs';
import { SW } from './ids.mjs';

// ---------- Bewegungsrouten ----------
// Schritte fuer bewegung(): MV-Routenbefehle
export const SCHRITT = {
  runter: { code: 1 }, links: { code: 2 }, rechts: { code: 3 }, hoch: { code: 4 },
  sprung: (x, y) => ({ code: 14, params: [x, y] }), warte: f => ({ code: 15, params: [f] }),
  blickRunter: { code: 16 }, blickLinks: { code: 17 }, blickRechts: { code: 18 }, blickHoch: { code: 19 }, zumSpieler: { code: 25 },
  tempo: n => ({ code: 29, params: [n] }), durchAn: { code: 37 }, durchAus: { code: 38 },
  bild: (name, i) => ({ code: 41, params: [name, i] }), deckkraft: n => ({ code: 42, params: [n] }),
  se: (name, vol = 80) => ({ code: 44, params: [{ name, volume: vol, pitch: 100, pan: 0 }] })
};
// Richtung (2/4/6/8) -> Schritt
export const SCHRITT_NACH = { 2: SCHRITT.runter, 4: SCHRITT.links, 6: SCHRITT.rechts, 8: SCHRITT.hoch };
export const BLICK_NACH = { 2: SCHRITT.blickRunter, 4: SCHRITT.blickLinks, 6: SCHRITT.blickRechts, 8: SCHRITT.blickHoch };
// Befehl 205 mit Zeilen 505. ziel: -1 Spieler, 0 dieses Ereignis, Zahl, oder '@Name' (loeseNamen() beim Schreiben der Karte).
// Routen sind immer ueberspringbar (nichts bleibt haengen); die Routenbefehle tragen keinen indent (auch nicht null).
export function bewegung(ziel, schritte, { wait = true, repeat = false, skippable = true } = {}) {
  const list = schritte.map(s => ({ code: s.code, parameters: s.params || [] }));
  return [{ code: 205, params: [ziel, { list: [...list, { code: 0, parameters: [] }], repeat, skippable, wait }] }, ...list.map(s => ({ code: 505, params: [s] }))];
}

// ---------- Kamera, Effekte, Klang, Ablauf, Werte, Text ----------
export const bildlauf = (richtung, n, tempo = 4) => ({ code: 204, params: [richtung, n, tempo] });
export const bildlaufWarten = () => ({ code: 204, params: [2, 0, 4] });   // wartet, bis ein laufender Bildlauf fertig ist
export const blitz = (r, g, b, a, f = 30, wait = true) => ({ code: 224, params: [[r, g, b, a], f, wait] });
export const beben = (staerke, tempo, f, wait = true) => ({ code: 225, params: [staerke, tempo, f, wait] });
export const bgmAus = s => ({ code: 242, params: [s] });
export const bgs = (name, vol = 80) => ({ code: 245, params: [{ name, volume: vol, pitch: 100, pan: 0 }] });
export const bgsAus = s => ({ code: 246, params: [s] });
export const gefolge = an => ({ code: 216, params: [an ? 0 : 1] });
export const gemeinsam = id => ({ code: 117, params: [id] });
export const marke = n => ({ code: 118, params: [n] });
export const springe = n => ({ code: 119, params: [n] });
export const ereignisEnde = () => ({ code: 115, params: [] });
export const lerneFertigkeit = (actor, skill) => ({ code: 318, params: [0, actor, 0, skill] });
export const ausruesten = (actor, etype, id) => ({ code: 319, params: [actor, etype, id] });
export const wertPlus = (actor, p, n) => ({ code: 317, params: [0, actor, p, 0, 0, n] });
export const varAusVar = (id, quelle) => ({ code: 122, params: [id, id, 0, 1, quelle] });
export const lauftext = (zeilen, tempo = 3, ohneVorlauf = false) => [{ code: 105, params: [tempo, ohneVorlauf] }, ...zeilen.map(z => ({ code: 405, params: [z] }))];
// Lauftext mittig: Zeilen mit \V werden erst im Spiel bekannt und bleiben, wie sie sind
export const zentriert = zeilen => zeilen.map(z => /\\V\[/.test(z) || !z ? z : ' '.repeat(Math.max(0, Math.floor((55 - E.zellen(z)) / 2))) + z);

// ---------- Szenenrahmen ----------
// szeneStart: Szenenschalter (SW 30) AN; WeltKlang ruht, WeltSzene haelt die Figuren an und zeigt die Kinobalken. Musik nur ueber Befehle.
// szeneEnde: Szenenschalter AUS; WeltKlang stellt den Ortsklang wieder her. Rueckfall nur ohne WeltKlang: Karten-Autoplay.
const OHNE_KLANG = 'if (!window.WeltKlang) { if ($dataMap.autoplayBgm || $dataMap.autoplayBgs) $gameMap.autoplay(); if (!$dataMap.autoplayBgm) AudioManager.fadeOutBgm(2); }';
export const szeneStart = ({ musik, vol = 80 } = {}) => [E.setSwitch(SW.klangPause, true), ...(musik ? [E.bgm(musik, vol)] : [])];
export const szeneEnde = () => [E.setSwitch(SW.klangPause, false), E.script(OHNE_KLANG)];
// Texte im Boxformat [sprecher, ...zeilen] -> Befehle. Sprecherbox: Namenszeile \C[6]Name:\C[0] (\C[31] fuer ??? und Morvak) + Gesicht.
// 'erz' abgedunkelte Box ohne Namen, 'info' normale Box.
export function szeneMit(SPRECHER) {
  return function szene(boxen, { richtung = null } = {}) {
    const out = [];
    for (const [wer, ...z0] of boxen) {
      const z = z0.map(l => (richtung ? l.replace(/\{RICHTUNG\}/g, richtung) : l));
      if (z.some(l => l.includes('{RICHTUNG}'))) throw new Error('szene: {RICHTUNG} ohne Richtung: ' + z.join(' / '));
      if (wer === 'erz') { out.push(...E.text(z, null, 2, 1)); continue; }
      if (wer === 'info') { out.push(...E.text(z)); continue; }
      const s = SPRECHER[wer];
      if (!s) throw new Error('szene: unbekannter Sprecher ' + wer);
      out.push(...E.text([`\\C[${s.farbe || 6}]${s.name}:\\C[0]`, ...z], s.face || null));
    }
    return out;
  };
}
// Siegel zaehlen -> VAR 1
export const ZAEHLEN = '$gameVariables.setValue(1, [21,22,23,24,25,26].filter(function(i){ return $gameParty.hasItem($dataItems[i]); }).length);';
// Himmelsrichtung von (0,0) nach (dx,dy) in Kartenrichtung (y nach unten)
export function himmelsrichtung(dx, dy) {
  const a = (Math.atan2(-dy, dx) * 180 / Math.PI + 360) % 360;
  return ['östlich', 'nordöstlich', 'nördlich', 'nordwestlich', 'westlich', 'südwestlich', 'südlich', 'südöstlich'][Math.round(a / 45) % 8];
}
// '@Name' in den Befehlen 205, 212 und 213 durch die Ereignis-ID derselben Karte ersetzen; fehlt der Name oder ist er doppelt, bricht der Bau ab.
export function loeseNamen(map, wo = '') {
  const ids = new Map();
  for (const e of map.events) if (e) ids.set(e.name, ids.has(e.name) ? -1 : e.id);
  for (const e of map.events) if (e) for (const pg of e.pages) for (const c of pg.list) {
    if (![205, 212, 213].includes(c.code) || typeof c.parameters[0] !== 'string') continue;
    const name = c.parameters[0].replace(/^@/, ''), id = ids.get(name);
    if (!id || id < 0) throw new Error(`${wo}: Namensverweis ${c.parameters[0]} in "${e.name}" ${id < 0 ? 'mehrdeutig' : 'nicht gefunden'}`);
    c.parameters[0] = id;
  }
  return map;
}
