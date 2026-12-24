// Geschichte, Teil Anfang: Datenbank-Eintraege (Update v0.2, Punkt 5; Spezifikation plan-schiedsrichter-story.md, Abschnitte 6 und 8a).
// db.mjs schreibt sie: CE 1 Weltkarte (mit Ziel und Tipp), CE 3 Ziel, Gegner 48 Schattenfetzen, Truppe 68 Schattenueberfall (Lernkampf S5).
// Beim Import werden keine Dateien geschrieben.
import * as E from './events.mjs';
import { CE, EN, TR } from './ids.mjs';
import * as B from './szene_bausteine.mjs';
import { ZIELE, NAECHSTES } from './story_anfang_texte.mjs';

// ---------- S6: CE 1 Weltkarte ----------
// Weltkarte: Bilder 1 und 2 wie bisher, CE 3 berechnet Ziel und Tipp; Meldung abgedunkelt oben, wenn Jorin in der Suedhaelfte steht
// (Welt-y >= 500), sonst unten. Eine Bestaetigung schliesst alles. Drinnen: Ersatztext mit Ziel und Tipp. Keine Tastenschleife mehr.
const ZEILEN = ['\\C[6]Ziel:\\C[0] \\V[4]', '\\C[6]Tipp:\\C[0] \\V[5]'];
const KARTE_ZEIGEN = 'var p = WeltNahtlos.worldPos(), s = 600 / 1024; $gameScreen.showPicture(1, "Weltkarte", 0, 108, 12, 100, 100, 255, 0); ' +
  '$gameScreen.showPicture(2, "Markierung", 1, 108 + (p.x + 12) * s, 12 + (p.y + 12) * s, 100, 100, 255, 0);';
export function weltkarteCE() {
  return E.einruecken([
    ...E.ifScript('WeltNahtlos.isWorldMap($gameMap.mapId())', [
      E.script(KARTE_ZEIGEN), E.wait(20), B.gemeinsam(CE.ziel),
      ...E.ifScript('WeltNahtlos.worldPos().y >= 500', E.text(ZEILEN, null, 0, 1), E.text(ZEILEN, null, 2, 1)),
      { code: 235, params: [1] }, { code: 235, params: [2] }
    ], [B.gemeinsam(CE.ziel), ...E.text(['Hier drinnen hilft die Weltkarte nicht weiter.', ...ZEILEN])])
  ]);
}

// ---------- S6: CE 3 Ziel ----------
// Ein Skript aus ZIELE/NAECHSTES: zaehlt die Siegel nach VAR 1, waehlt die erste passende Zeile, setzt VAR 4 (Ziel) und VAR 5 (Tipp) als Text.
// Es fragt Schalter, Variablen und Gegenstaende direkt ab; nichts wird zusaetzlich gespeichert, darum stimmt es auch fuer alte Spielstaende.
const BEDINGUNG = /^(sonst|(!?(SW\d+|VAR\d+(>=|==)\d+|k==\d+))( && !?(SW\d+|VAR\d+(>=|==)\d+|k==\d+))*)$/;
function zielSkript() {
  const text = t => t.split(/(\{[kgn]\})/).filter(Boolean).map(p => (p === '{k}' ? 'k' : p === '{g}' ? 'v(2)' : p === '{n}' ? 'n' : JSON.stringify(p))).join(' + ');
  const bed = w => {
    if (!BEDINGUNG.test(w)) throw new Error('story_anfang_db.mjs: unbekannte Bedingung in ZIELE: ' + w);
    return w === 'sonst' ? 'true' : w.replace(/SW(\d+)/g, 's($1)').replace(/VAR(\d+)/g, 'v($1)');
  };
  const zweige = ZIELE.map((z, i) => `${i ? 'else ' : ''}if (${bed(z.wenn)}) { z = ${text(z.ziel)}; t = ${z.tippMitSW22 ? `s(22) ? ${text(z.tippMitSW22)} : ` : ''}${text(z.tipp)}; }`);
  return ['var s = function(i) { return $gameSwitches.value(i); }, v = function(i) { return $gameVariables.value(i); }, h = function(i) { return $gameParty.hasItem($dataItems[i]); };',
    'var k = [21, 22, 23, 24, 25, 26].filter(h).length; $gameVariables.setValue(1, k);',
    `var N = ${JSON.stringify(NAECHSTES)}, n = ''; for (var i = 0; i < N.length; i++) if (!h(N[i][0])) { n = N[i][1]; break; }`,
    'var z = "", t = "";', ...zweige,
    '$gameVariables.setValue(4, z); $gameVariables.setValue(5, t);'].join(' ');
}
export const zielCE = () => E.einruecken([E.script(zielSkript())]);

// CE 1 und 3 fuer db.mjs: {nr: {name, list}}
export function gemeinsameEreignisse() {
  return { [CE.weltkarte]: { name: 'Weltkarte', list: weltkarteCE() }, [CE.ziel]: { name: 'Ziel', list: zielCE() } };
}

// ---------- S5: Gegner 48 und Truppe 68 (Lernkampf) ----------
// Grundlage Gegner 1; TP 38, MP 0, ATK 18, DEF 9, MAT 12, MDF 9, AGI 15, GLK 12; EXP 12, Gold 4; schwach gegen Licht (Element 8, x2).
export function gegner48(basis) {
  const g = JSON.parse(JSON.stringify(basis));
  return { ...g, id: EN.schattenfetzen, name: 'Schattenfetzen', battlerName: 'Ghost', battlerHue: 250, params: [38, 0, 18, 9, 12, 9, 15, 12], exp: 12, gold: 4,
    traits: [...g.traits.filter(t => !(t.code === 11 && t.dataId === 8)), { code: 11, dataId: 8, value: 2 }] };
}
// tpage: leere Truppenseite aus db.mjs
export const truppe68 = tpage => ({ id: TR.ueberfall, name: 'Schattenüberfall',
  members: [{ enemyId: EN.schattenfetzen, x: 300, y: 436, hidden: false }, { enemyId: EN.schattenfetzen, x: 516, y: 436, hidden: false }], pages: [tpage()] });
