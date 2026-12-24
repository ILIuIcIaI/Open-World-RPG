// Geschichte, Teil Anfang (Update v0.2, Punkt 5; Spezifikation Planung/v0.2/plan-schiedsrichter-story.md, Szenen S1 bis S5):
//   S1 Vorspann und Traum (neue Startkarte 310 "Traum vom Turm"), S2 Aufwachen (Jorins Elternhaus), S3 Dorfmorgen (Weltereignis "Einleitung"),
//   S4 Berta (Seiten 1 und 2), S5 Schattenueberfall vor Bertas Tuer. S6 (Weltkarte mit Ziel, CE 1 und CE 3) steht in story_anfang_db.mjs.
// Laeuft als letztes Modul im Erzeuger (gen_world.mjs): afterShape baut Karte 310 und haengt neue Ereignisse hinten an (keine Planaenderung,
// bestehende Ereignis-IDs bleiben, alte Spielstaende passen). vorSchreiben loest '@Name' in den Befehlen 205/212/213 jeder Karte auf.
// Positionen kommen aus den Spieldaten (Haeuser aus ctx.klangHaeuser, Figuren per Name); jede Annahme wird geprueft, sonst bricht der Bau ab.
import { A, World, emptyMap } from './lib.mjs';
import * as E from './events.mjs';
import { SW, IT, TR, CE, MAP } from './ids.mjs';
import { makePass, loadFlags } from './reach.mjs';
import { K, R, COLS } from './worldgen.mjs';
import * as B from './szene_bausteine.mjs';
import { T, SPRECHER } from './story_anfang_texte.mjs';

const { SCHRITT: S, bewegung } = B;
const szene = B.szeneMit(SPRECHER);
const DX = { 2: 0, 4: -1, 6: 1, 8: 0 }, DY = { 2: 1, 4: 0, 6: 0, 8: -1 };
const an = id => ({ switch1Valid: true, switch1Id: id });
const anUnd = (a, b) => ({ switch1Valid: true, switch1Id: a, switch2Valid: true, switch2Id: b });
const genau1 = (liste, was) => {
  if (liste.length !== 1) throw new Error(`story_anfang.mjs: ${was}: ${liste.length} Treffer statt genau einem`);
  return liste[0];
};
// Weltkoordinate (Gesamtkarte) -> Teilkarte + lokale Koordinate, dazu der Abstand zum Kernrand (Randkopien ab weniger als R)
const chunkPos = (mx, my) => {
  const cx = Math.min(COLS - 1, Math.floor((mx - R) / K)), cy = Math.min(COLS - 1, Math.floor((my - R) / K));
  return { mapId: 1 + cy * COLS + cx, x: mx - cx * K, y: my - cy * K };
};
const kernAbstand = (mx, my) => { const p = chunkPos(mx, my); return Math.min(p.x - R, p.y - R, R + K - 1 - p.x, R + K - 1 - p.y); };

// ---------- Begehbarkeit (wie im Spiel, Ebenen 3..0) ----------
function karteInfo(map) {
  const W = map.width, H = map.height, flags = loadFlags(map.tilesetId);
  const get = (x, y, z) => map.data[(z * H + y) * W + x];
  return { W, H, get, pass: makePass(get, flags, W, H) };
}
function weltInfo(w) {
  const flags = loadFlags(2), get = (x, y, z) => w.L[z][y * w.w + x];
  return { W: w.w, H: w.h, get, pass: makePass(get, flags, w.w, w.h) };
}
// Feld begehbar: mindestens eine Richtung hinaus und hinein moeglich
const begehbar = (I, x, y) => [2, 4, 6, 8].some(d => I.pass(x, y, d)) && [2, 4, 6, 8].some(d => I.pass(x - DX[d], y - DY[d], d));
// kuerzester Weg (Richtungsliste) von a nach b; gesperrt(x,y) -> true sperrt das Feld
function weg(I, a, b, gesperrt = () => false) {
  const key = (x, y) => y * I.W + x, prev = new Map([[key(a.x, a.y), null]]), q = [[a.x, a.y]];
  for (let h = 0; h < q.length; h++) {
    const [x, y] = q[h];
    if (x === b.x && y === b.y) break;
    for (const d of [8, 4, 6, 2]) {
      const nx = x + DX[d], ny = y + DY[d], k = key(nx, ny);
      if (prev.has(k) || !I.pass(x, y, d) || gesperrt(nx, ny)) continue;
      prev.set(k, [key(x, y), d]); q.push([nx, ny]);
    }
  }
  if (!prev.has(key(b.x, b.y))) return null;
  const dirs = []; let k = key(b.x, b.y);
  while (prev.get(k)) { const [p, d] = prev.get(k); dirs.unshift(d); k = p; }
  return dirs;
}
const blickVon = (a, b) => (Math.abs(b.x - a.x) >= Math.abs(b.y - a.y) ? (b.x > a.x ? 6 : 4) : (b.y > a.y ? 2 : 8));
// Felder, auf denen ein Ereignis steht (optional ohne bestimmte)
const belegt = (events, ohne = []) => { const s = new Set(); for (const e of events) if (e && !ohne.includes(e)) s.add(e.x + ',' + e.y); return s; };

// ---------- S1: Karte 310 "Traum vom Turm" (Werte aus dem Prototyp story3/story.mjs) ----------
function traumKarte(weltstart) {
  const w = new World(17, 30);
  for (let x = 3; x <= 13; x++) { w.set(x, 18, 0, A(103)); w.set(x, 27, 0, A(103)); w.set(x, 28, 0, A(111)); w.set(x, 29, 0, A(111)); }
  for (let y = 18; y <= 27; y++) { w.set(3, y, 0, A(103)); w.set(13, y, 0, A(103)); }
  for (let y = 19; y <= 26; y++) for (let x = 4; x <= 12; x++) w.set(x, y, 0, A(41));
  w.shapeAll();
  const data = []; for (let z = 0; z < 6; z++) data.push(...w.L[z]);
  const map = emptyMap({ width: 17, height: 30, data, tilesetId: 4, displayName: '', note: `<Prolog><Weltstart:${weltstart.mapId},${weltstart.x},${weltstart.y}>` });
  Object.assign(map, { parallaxName: 'StarlitSky', parallaxLoopX: true, parallaxSx: -2, parallaxShow: true, autoplayBgs: true,
    bgs: { name: 'Wind', volume: 40, pitch: 100, pan: 0 }, disableDashing: true, encounterList: [] });
  const add = e => { e.id = map.events.length; map.events.push(e); };
  return { map, add };
}
// Befehlsliste des Prologs (Seite 1). ziel: Elternhaus {mapId, bett}
function prologListe(ziel) {
  const M = '@Traum: Morvak';
  return [
    E.script('$gameScreen.startFadeOut(1);'), E.wait(2),
    E.script('$gameMap.setDisplayPos(0, 0);'),
    bewegung(M, [S.deckkraft(0)], { wait: false }),
    bewegung('@Traum: Irrlicht West', [S.deckkraft(150)], { wait: false }), bewegung('@Traum: Irrlicht Ost', [S.deckkraft(150)], { wait: false }),
    bewegung(-1, [S.blickHoch], { wait: false }),
    ...B.szeneStart(),
    ...E.ifScript('DataManager.isAnySavefileExists()', [...szene(T.vorspannFrage), ...E.choice(['Ja, ansehen', 'Nein, gleich aufwachen'], [[], [B.bgsAus(1), B.springe('Aufwachen')]], 1)]),   // "Nein": Wind der Traumkarte ausblenden, dann gleich aufwachen
    E.bgm('Theme2', 80),
    ...B.lauftext(B.zentriert(T.vorspann[0].slice(1)), 3, false),
    B.bgmAus(2), E.wait(60),
    E.bgm('03_Creeping_Darkness', 70),
    E.fadein(), E.wait(30),
    B.bildlauf(2, 17, 4), B.bildlaufWarten(), E.wait(30),
    bewegung(-1, [S.blickLinks, S.warte(20), S.blickRechts, S.warte(20), S.blickHoch]),
    ...szene([T.traum[0]]),
    E.se('Darkness3', 80), bewegung(M, [S.deckkraft(60), S.warte(5), S.deckkraft(120), S.warte(5), S.deckkraft(190), S.warte(5), S.deckkraft(255)]),
    ...szene(T.traum.slice(1)),
    bewegung(M, [S.runter, S.runter]),
    ...szene(T.traum2.slice(0, 2)),
    E.balloon(-1, 1),
    ...szene([T.traum2[2]]),
    E.se('Darkness5', 90), E.anim(-1, 101), B.blitz(140, 60, 255, 200, 40, false), B.beben(6, 6, 40, false),
    E.fadeout(), B.bgmAus(2), B.bgsAus(2), E.wait(60),
    B.marke('Aufwachen'),
    E.setSwitch(SW.traum),
    E.transfer(ziel.mapId, ziel.bett.x, ziel.bett.y + 1, 8, 2)
  ];
}

// ---------- S2: Aufwachen (Jorins Elternhaus) ----------
function aufwachenListe(o) {   // o: {bett, hin, seite, zurueck, blickSeite, richtung}
  const ELSA = '@Mutter Elsa';
  return [
    E.script(`$gameScreen.startFadeOut(1); $gamePlayer.locate(${o.bett.x}, ${o.bett.y}); $gamePlayer.setDirection(2);`),
    ...B.szeneStart({ musik: '03_Childhood_Memories', vol: 100 }),
    E.tint(-40, -40, 0, 40, 1), E.wait(30), E.fadein(),
    E.balloon(-1, 10), E.wait(20),
    bewegung(ELSA, [...o.hin.map(d => B.SCHRITT_NACH[d]), S.blickHoch]),
    ...szene([T.aufwachen[0]]),
    E.se('Jump1', 70), E.balloon(-1, 1),
    ...szene(T.aufwachen.slice(1), { richtung: o.richtung }),
    bewegung(ELSA, [B.SCHRITT_NACH[o.seite], B.BLICK_NACH[o.blickSeite]]),
    bewegung(-1, [S.sprung(0, 1), B.BLICK_NACH[o.seite]]),
    E.tint(0, 0, 0, 0, 60),
    bewegung(ELSA, [...o.zurueck.map(d => B.SCHRITT_NACH[d]), S.blickRunter], { wait: false }),
    ...szene(T.aufwachenTipp),
    ...B.szeneEnde(),
    E.setSwitch(SW.intro)
  ];
}
// Elsa: Seite 1 (Text und Auswahl Ausruhen/Weiter; Ausruhen ruft CE 5 Nacht fuer die Nachtgespraeche)
const elsaListe = () => [
  ...szene(T.elsa1),
  ...E.choice(['Ausruhen', 'Weiter'], [[E.fadeout(), E.recoverAll(), B.gemeinsam(CE.nacht), E.wait(30), E.fadein(), ...szene(T.elsaRuhe)], []], 1)
];

// ---------- S4: Berta, Seiten 1 (Erstgespraech) und 2 (Hinweis, Honig-Nachtrag) ----------
const bertaSeite1 = () => [
  ...szene(T.bertaErst),
  ...E.ifSwitch(SW.bienenBoss, true, [...szene(T.bertaErstBienenJa), E.item(IT.phoenix, 1), E.setSwitch(SW.bertaHonig)], szene(T.bertaErstBienenNein)),
  E.item(IT.heiltrank, 3), E.gold(100), E.item(IT.weltkarte), E.se('Item3', 90), ...szene(T.bertaGeschenk),
  ...E.ifSwitch(SW.bienenBoss, true, szene(T.phoenixErhalten)),
  E.setSwitch(SW.auftrag), E.setSelf('A')
];
const bertaSeite2 = () => [
  E.script(B.ZAEHLEN),
  ...E.ifVar(1, 0, 6, szene(T.bertaAlleSechs), szene(T.bertaHinweis)),
  ...E.ifSwitch(SW.bienenBoss, true, E.ifSwitch(SW.bertaHonig, false, [...szene(T.bertaHonig), E.item(IT.phoenix, 1), E.se('Item3', 90), ...szene(T.phoenixErhalten), E.setSwitch(SW.bertaHonig)]))
];

// ---------- S5: Schattenueberfall (Weltereignisse "Schattenfetzen" und "Szene: Berta") ----------
function ueberfallListe() {
  const BERTA = '@Szene: Berta';
  return [
    ...B.szeneStart(), B.bgmAus(1), B.bgs('Darkness', 60),
    bewegung(-1, [S.blickRunter]), E.balloon(-1, 1),
    ...szene(T.ueberfall1),
    bewegung(0, [S.durchAn, S.tempo(2), S.hoch, S.durchAus]),
    ...szene(T.ueberfallTipp),
    E.battle(TR.ueberfall, false, true),
    bewegung(0, [S.deckkraft(120), S.warte(6), S.deckkraft(255), S.warte(6), S.deckkraft(120)]),
    ...szene([T.ueberfall2[0]]),
    E.se('Door1', 80), bewegung(BERTA, [S.bild('People1', 7), S.blickRunter]),
    bewegung(-1, [S.blickHoch]),
    ...szene([T.ueberfall2[1]]),
    E.se('Saint3', 90), E.anim(0, 117),
    bewegung(-1, [S.blickRunter]),
    ...szene(T.ueberfall3),
    E.se('Darkness5', 80), bewegung(0, [S.deckkraft(80), S.warte(8), S.deckkraft(0)]), B.bgsAus(2),
    bewegung(-1, [S.blickHoch]),
    ...szene(T.ueberfall4.slice(0, 4)),
    E.anim(-1, 41), E.recoverAll(),
    ...szene([T.ueberfall4[4]]),
    E.se('Door1', 80), bewegung(BERTA, [S.bild('', 0)]),
    ...B.szeneEnde(),
    E.setSwitch(SW.ueberfall)
  ];
}

// ---------- Erzeuger-Schnittstelle ----------
export const POSITIONEN = {};   // fuer check_story.mjs und die Ausgabe: was wohin gesetzt wurde

export function afterShape(ctx, maps) {
  const w = ctx.w, WI = weltInfo(w);
  // Haeuser in Lindenfeld (ctx.klangHaeuser: mapId Innenkarte, tuer = Feld vor der Tuer in Weltkoordinaten)
  const hs = (ctx.klangHaeuser || []).filter(h => h.ort === 'Lindenfeld');
  const eltern = genau1(hs.filter(h => h.typ === 'home' && h.name === 'Jorins Elternhaus'), 'Jorins Elternhaus');
  const aeltest = genau1(hs.filter(h => h.typ === 'elder'), 'Haus der Ältesten in Lindenfeld');
  const mEltern = maps[eltern.mapId] && maps[eltern.mapId].map, mAelt = maps[aeltest.mapId] && maps[aeltest.mapId].map;
  if (!mEltern || !mAelt) throw new Error('story_anfang.mjs: Innenkarte von Elternhaus oder Ältestenhaus fehlt');
  const nachName = (m, n) => genau1(m.events.filter(e => e && e.name === n), `Ereignis "${n}"`);
  // Bertas Tuer: das Weltereignis, dessen Ortswechsel ins Aeltestenhaus fuehrt
  const fuehrtNach = id => e => e.pages.some(p => p.list.some(c => c.code === 201 && c.parameters[0] === 0 && c.parameters[1] === id));
  const tuerBerta = genau1(w.events.filter(fuehrtNach(aeltest.mapId)), 'Tür ins Haus der Ältesten');
  const tuerEltern = genau1(w.events.filter(fuehrtNach(eltern.mapId)), 'Tür in Jorins Elternhaus');
  const richtung = B.himmelsrichtung(tuerBerta.x - tuerEltern.x, tuerBerta.y - tuerEltern.y);
  // Tuerstufen der Welt: Feld unter jeder Tuer mit Ortswechsel
  const stufen = new Set(w.events.filter(e => e.pages.some(p => p.list.some(c => c.code === 201))).map(e => e.x + ',' + (e.y + 1)));
  const weltBelegt = () => belegt(w.events);

  // --- S1: Karte 310 ---
  if (!ctx.start) throw new Error('story_anfang.mjs: ctx.start (Weltstart) fehlt');
  const weltstart = chunkPos(ctx.start.mx, ctx.start.my);
  if (!begehbar(WI, ctx.start.mx, ctx.start.my)) throw new Error('story_anfang.mjs: Weltstart nicht begehbar');
  // Bett: Feld mit einer unteren Bettkachel im Elternhaus (Einzelbetten B88/B91/B92, Doppelbett B89/B90 der Innenräume v0.2);
  // Jorin liegt darauf, aufgestanden steht er darunter. Liegt dort „Untersuchen: Jorins Bett“, kommt das nächste Bett dazu zuerst.
  const EI = karteInfo(mEltern), elsa = nachName(mEltern, 'Mutter Elsa'), ausgangE = nachName(mEltern, 'Ausgang');
  const imElt = belegt(mEltern.events);
  const betten = [];
  const BETT_UNTEN = new Set([92, 88, 91, 89, 90]);
  for (let y = 0; y < EI.H - 1; y++) for (let x = 0; x < EI.W; x++) if ([0, 1, 2, 3].some(z => BETT_UNTEN.has(EI.get(x, y, z)))) betten.push({ x, y });
  const jorinsBett = mEltern.events.find(e => e && e.name === 'Untersuchen: Jorins Bett');
  if (jorinsBett) betten.sort((a, b) => (Math.abs(a.x - jorinsBett.x) + Math.abs(a.y - jorinsBett.y)) - (Math.abs(b.x - jorinsBett.x) + Math.abs(b.y - jorinsBett.y)));
  const bettOk = b => begehbar(EI, b.x, b.y + 1) && !imElt.has(b.x + ',' + (b.y + 1)) && weg(EI, elsa, { x: b.x, y: b.y + 1 }, (x, y) => imElt.has(x + ',' + y) && !(x === elsa.x && y === elsa.y));
  const bett = betten.find(bettOk);
  if (!bett) throw new Error(`story_anfang.mjs: kein Bett (Kachel B88 bis B92) mit freiem Feld davor im Elternhaus (Karte ${eltern.mapId})`);
  const vorBett = { x: bett.x, y: bett.y + 1 };
  const { map: traum, add } = traumKarte(weltstart);
  add(E.ev(8, 26, 'Prolog', [E.page({ trigger: 3, priority: 0, list: prologListe({ mapId: eltern.mapId, bett }) }),
    E.page({ trigger: 3, priority: 0, conditions: an(SW.intro), list: [E.script('$gameScreen.clear();'), E.setSwitch(SW.klangPause, false), E.transfer(weltstart.mapId, weltstart.x, weltstart.y, 2, 0)] })]));
  add(E.ev(8, 20, 'Traum: Morvak', E.page({ image: { name: 'Evil', index: 5, dir: 2 }, priority: 1, speed: 2 })));
  add(E.ev(8, 18, 'Traum: Tor', E.page({ image: { name: '!$Gate1', index: 0, dir: 8, pattern: 1 }, dirFix: true, priority: 1 })));
  for (const x of [5, 11]) add(E.ev(x, 18, 'Traum: Fackel', E.page({ image: { name: '!Flame', index: 0, dir: 4 }, stepAnime: true, dirFix: true, priority: 1 })));
  for (const [x, n] of [[4, 'West'], [12, 'Ost']]) add(E.ev(x, 23, 'Traum: Irrlicht ' + n, E.page({ image: { name: '!Flame', index: 5, dir: 2 }, stepAnime: true, dirFix: true, priority: 1 })));
  if (maps[MAP.traum]) throw new Error(`story_anfang.mjs: Karte ${MAP.traum} ist schon belegt`);
  maps[MAP.traum] = { map: traum, name: 'Traum vom Turm', parentId: 0 };
  ctx.prolog = { mapId: MAP.traum, x: 8, y: 25 };

  // --- S2: Aufwachen und Elsa (Elternhaus) ---
  // Elsa geht vors Bett, tritt zur Seite (rechts, sonst links, sonst unten), Jorin springt aus dem Bett, Elsa geht zurueck
  const sperrHin = (x, y) => (imElt.has(x + ',' + y) && !(x === elsa.x && y === elsa.y)) || (x === bett.x && y === bett.y) || (x === ausgangE.x && y === ausgangE.y);
  const hin = weg(EI, elsa, vorBett, sperrHin);
  const seite = [6, 4, 2].find(d => { const x = vorBett.x + DX[d], y = vorBett.y + DY[d]; return EI.pass(vorBett.x, vorBett.y, d) && !sperrHin(x, y); });
  if (!hin || !seite) throw new Error('story_anfang.mjs: Elsas Weg zum Bett ist nicht frei');
  const neben = { x: vorBett.x + DX[seite], y: vorBett.y + DY[seite] };
  const zurueck = weg(EI, neben, elsa, (x, y) => sperrHin(x, y) || (x === vorBett.x && y === vorBett.y));
  if (!zurueck) throw new Error('story_anfang.mjs: Elsas Rückweg ist nicht frei');
  // Aufwachen-Ereignis (unsichtbar, Autostart bei SW 23): ein freies, begehbares Feld abseits von Tuer und Wegen
  const wegFelder = new Set(); { let p = { ...elsa }; for (const d of hin) { p = { x: p.x + DX[d], y: p.y + DY[d] }; wegFelder.add(p.x + ',' + p.y); } }
  let aufw = null;
  for (let y = EI.H - 1; y >= 0 && !aufw; y--) for (let x = EI.W - 1; x >= 0 && !aufw; x--) {
    const k = x + ',' + y;
    if (!begehbar(EI, x, y) || imElt.has(k) || wegFelder.has(k) || Math.abs(x - ausgangE.x) + Math.abs(y - ausgangE.y) <= 1 || (x === vorBett.x && y === vorBett.y) || (x === neben.x && y === neben.y)) continue;
    aufw = { x, y };
  }
  if (!aufw) throw new Error('story_anfang.mjs: kein freies Feld für "Aufwachen"');
  const liste = aufwachenListe({ bett, hin, seite, zurueck, blickSeite: blickVon(neben, vorBett), richtung });
  const aufwEv = E.ev(aufw.x, aufw.y, 'Aufwachen', [E.page({ priority: 0 }), E.page({ trigger: 3, priority: 0, conditions: an(SW.traum), list: liste }), E.page({ priority: 0, conditions: an(SW.intro) })]);
  aufwEv.id = mEltern.events.length; mEltern.events.push(aufwEv);
  // Elsas Seite 1 ersetzen (Bild, Richtung und Bewegung bleiben; weitere Seiten spaeterer Szenen bleiben erhalten)
  elsa.pages[0] = { ...elsa.pages[0], list: E.page({ list: elsaListe() }).list };

  // --- S3: Dorfmorgen (Weltereignis "Einleitung": Seiten ersetzen) ---
  const einl = genau1(w.events.filter(e => e.name === 'Einleitung'), 'Weltereignis "Einleitung"');
  einl.pages = [E.page({ priority: 0 }),
    E.page({ trigger: 3, priority: 0, conditions: an(SW.traum), list: [E.wait(10), ...szene(T.dorfmorgen, { richtung }), E.setSwitch(SW.dorfmorgen)] }),
    E.page({ priority: 0, conditions: an(SW.dorfmorgen) })];

  // --- S4: Berta, Seiten 1 und 2 ersetzen (Selbstschalter A wie bisher; weitere Seiten spaeterer Szenen bleiben erhalten) ---
  const berta = nachName(mAelt, 'Älteste Berta');
  const bild = berta.pages[0].image;
  const bildBerta = { name: bild.characterName || 'People1', index: bild.characterName ? bild.characterIndex : 7, dir: bild.direction || 2 };
  berta.pages[0] = E.page({ image: bildBerta, list: bertaSeite1() });
  berta.pages[1] = E.page({ image: bildBerta, conditions: { selfSwitchValid: true, selfSwitchCh: 'A' }, list: bertaSeite2() });

  // --- S5: Schattenueberfall vor Bertas Tuer ---
  // "Szene: Berta" steht genau auf Bertas Tuerfeld (Ausnahme: durchlaessig, nur waehrend der Szene sichtbar).
  // "Schattenfetzen" bevorzugt 4 Felder unter der Tuer, sonst das naechste gueltige Feld; das Feld darueber muss frei sein (der Schatten gleitet einen Schritt heran).
  const wb = weltBelegt();
  const gueltig = (x, y) => begehbar(WI, x, y) && !wb.has(x + ',' + y) && !stufen.has(x + ',' + y) && kernAbstand(x, y) >= 13;
  const kandidaten = [];
  for (let r = 0; r <= 4; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r) kandidaten.push({ x: tuerBerta.x + dx, y: tuerBerta.y + 4 + dy });
  const schatten = kandidaten.find(p => gueltig(p.x, p.y) && gueltig(p.x, p.y - 1) && WI.pass(p.x, p.y, 8) && p.y - 1 > tuerBerta.y + 1);
  if (!schatten) throw new Error('story_anfang.mjs: kein freies Feld für "Schattenfetzen" vor Bertas Tür');
  if (kernAbstand(tuerBerta.x, tuerBerta.y) < 13) throw new Error('story_anfang.mjs: Bertas Tür liegt zu nah am Kartenrand (Randkopien)');
  const bed = anUnd(SW.auftrag, SW.traum), fertig = an(SW.ueberfall);
  w.events.push({ ...E.ev(schatten.x, schatten.y, 'Schattenfetzen', [E.page({ priority: 0 }),
    E.page({ image: { name: 'Evil', index: 4, dir: 8 }, trigger: 3, conditions: bed, list: ueberfallListe() }), E.page({ priority: 0, conditions: fertig })]), _spaet: true });
  w.events.push({ ...E.ev(tuerBerta.x, tuerBerta.y, 'Szene: Berta', [E.page({ priority: 0, through: true }), E.page({ priority: 1, through: true, conditions: bed }),
    E.page({ priority: 0, through: true, conditions: fertig })]), _spaet: true });

  Object.assign(POSITIONEN, { richtung, weltstart, elternhaus: eltern.mapId, aeltestenhaus: aeltest.mapId, bett, vorBett, neben, aufwachen: aufw,
    schatten: chunkPos(schatten.x, schatten.y), szeneBerta: chunkPos(tuerBerta.x, tuerBerta.y), einleitung: chunkPos(einl.x, einl.y) });
  console.log(`  Geschichte (Anfang): Start Karte ${MAP.traum} (8,25), Weltstart ${weltstart.mapId} ${weltstart.x} ${weltstart.y}; Bett (${bett.x},${bett.y}) in Karte ${eltern.mapId}; ` +
    `Schattenfetzen ${POSITIONEN.schatten.mapId} (${POSITIONEN.schatten.x},${POSITIONEN.schatten.y}); Bertas Haus liegt ${richtung}`);
}

// '@Name' aufloesen, kurz bevor eine Karte geschrieben wird (Teilkarten erst hier mit ihren endgueltigen Ereignis-IDs)
export function vorSchreiben(map, id) { B.loeseNamen(map, `Karte ${id}`); }
