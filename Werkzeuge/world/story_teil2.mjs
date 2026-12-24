// Geschichte, Mitte und Ende (Update v0.2, Punkt 5): Szenen S7 bis S14 und die Szenenregeln (Abschnitt 5).
//   S7 Wendepunkte (CE 2) mit Morgenklinge (CE 6)   S8 Bertas Geheimnis (Haus der Ältesten, Bücherregal)
//   S9 Nachtgespräche (CE 5 nach jeder Rast)          S10 Gefährten (Anwerben, Bemerkungen an Bossen) und Älteste
//   S11 Turmtor (CE 4)   S12 Finale (Map307, Truppe 67 Seite 2)   S13 Fest und Abspann   S14 Danach
// Spezifikation: Planung/v0.2/plan-schiedsrichter-story.md, Abschnitte 4, 5, 6, 8a und Anhang A (Texte: story_teil2_texte.mjs).
// Läuft als letztes Modul in gen_world.mjs (afterShape). Neues wird nur hinten angehängt (Seiten, Ereignisse), so behalten alle
// bisherigen Ereignisse ihre ID (Selbstschalter in alten Spielständen). Kein Zufall; beim Import wird nichts geschrieben.
// Seiten, die es schon gibt (gleiche Bedingungen), werden ersetzt statt verdoppelt: so verträgt sich das Modul mit dem Anfang (S1-S6).
import * as E from './events.mjs';
import { chunkPos } from './towns.mjs';
import { makePass, loadFlags } from './reach.mjs';
import { TS_OUTSIDE } from './lib.mjs';
import { K, R, MW, MH } from './worldgen.mjs';
import { ACT, SW, VAR, CE, IT, WP, TR } from './ids.mjs';
import { T, SPRECHER, GEFAEHRTEN, zellen } from './story_teil2_texte.mjs';

// Musik je Szene (Abschnitt 9); die drei 03_-Stücke stammen unverändert aus dlc/BaseResource
export const MUSIK = { schatten: '03_Creeping_Darkness', erinnerung: '03_Childhood_Memories', endkampf: '03_The_Final_Battle', fest: "03_A_Hero's_Return" };
const SIEGEL = [IT.siegelWald, IT.siegelBerg, IT.siegelSand, IT.siegelMoor, IT.siegelFrost, IT.siegelMeer];
const ZAEHLEN = `$gameVariables.setValue(${VAR.siegel}, [${SIEGEL.join(',')}].filter(function(i){ return $gameParty.hasItem($dataItems[i]); }).length);`;

// ---------- Bausteine (Abschnitt 8, events.mjs bleibt unverändert) ----------
const SCHRITT = {
  runter: { code: 1 }, links: { code: 2 }, rechts: { code: 3 }, hoch: { code: 4 },
  warte: f => ({ code: 15, params: [f] }), blickHoch: { code: 19 }, zumSpieler: { code: 25 },
  durchAn: { code: 37 }, durchAus: { code: 38 },
  bild: (name, index) => ({ code: 41, params: [name, index] }), deckkraft: n => ({ code: 42, params: [n] })
};
// Route (205 + 505): ziel -1 Spieler, 0 dieses Ereignis, '@Name' (löst vorSchreiben auf); immer überspringbar, ohne indent null
function bewegung(ziel, schritte, { wait = true, repeat = false, skippable = true } = {}) {
  const list = schritte.map(s => ({ code: s.code, parameters: s.params || [] }));
  return [{ code: 205, params: [ziel, { list: [...list, { code: 0, parameters: [] }], repeat, skippable, wait }] }, ...list.map(s => ({ code: 505, params: [s] }))];
}
const blitz = (r, g, b, a, f = 30, wait = true) => ({ code: 224, params: [[r, g, b, a], f, wait] });
const beben = (staerke, tempo, f, wait = true) => ({ code: 225, params: [staerke, tempo, f, wait] });
const bgmAus = s => ({ code: 242, params: [s] });
const gefolge = an => ({ code: 216, params: [an ? 0 : 1] });
const gemeinsam = id => ({ code: 117, params: [id] });
const ereignisEnde = () => ({ code: 115, params: [] });
const lerneFertigkeit = (actor, skill) => ({ code: 318, params: [0, actor, 0, skill] });
const ausruesten = (actor, etype, id) => ({ code: 319, params: [actor, etype, id] });
const wertPlus = (actor, p, n) => ({ code: 317, params: [0, actor, p, 0, 0, n] });
const varAusVar = (id, quelle) => ({ code: 122, params: [id, id, 0, 1, quelle] });
const lauftext = (zeilen, tempo = 3, ohneVorlauf = false) => [{ code: 105, params: [tempo, ohneVorlauf] }, ...zeilen.map(z => ({ code: 405, params: [z] }))];
const kampfMusik = (name, vol) => ({ code: 132, params: [{ name, volume: vol, pitch: 100, pan: 0 }] });
// verschachtelte Befehle ({code, params, sub, ind}) -> flache MV-Liste mit indent (wie events.mjs indentList)
function flach(list, ind = 0) {
  const out = [];
  for (const c of list) {
    if (Array.isArray(c)) { out.push(...flach(c, ind)); continue; }
    out.push({ code: c.code, indent: ind + (c.ind || 0), parameters: c.params || [] });
    if (c.sub) out.push(...flach(c.sub, ind + 1 + (c.ind || 0)));
  }
  return out;
}
// fertige (flache) Liste einer Seite in eine neue Liste übernehmen, ohne das Endzeichen
const roh = list => list.filter((c, i) => !(c.code === 0 && i === list.length - 1)).map(c => ({ code: c.code, params: c.parameters, ind: c.indent }));

// ---------- Szenen-Rahmen (Abschnitt 5) ----------
const OHNE_KLANG = "if (!window.WeltKlang) { if ($dataMap.autoplayBgm || $dataMap.autoplayBgs) $gameMap.autoplay(); if (!$dataMap.autoplayBgm) AudioManager.fadeOutBgm(2); }";
export const szeneStart = ({ musik, vol = 80 } = {}) => [E.setSwitch(SW.klangPause, true), ...(musik ? [E.bgm(musik, vol)] : [])];
export const szeneEnde = () => [E.setSwitch(SW.klangPause, false), E.script(OHNE_KLANG)];
// Textbox: höchstens 4 Zeilen; bg 1 = abgedunkelt
function box(zeilen, face = null, bg = 0) {
  if (!zeilen.length || zeilen.length > 4) throw new Error('story_teil2: Textbox mit ' + zeilen.length + ' Zeilen: ' + zeilen[0]);
  return [{ code: 101, params: [face ? face.name : '', face ? face.index : 0, bg, 2] }, ...zeilen.map(l => ({ code: 401, params: [l] }))];
}
// Boxen aus dem Drehbuch: [sprecher, ...zeilen]
export function szene(boxen) {
  const out = [];
  for (const [wer, ...z] of boxen) {
    if (wer === 'erz') out.push(...box(z, null, 1));
    else if (wer === 'info') out.push(...box(z));
    else {
      const s = SPRECHER[wer]; if (!s) throw new Error('story_teil2: Sprecher unbekannt: ' + wer);
      out.push(...box([`\\C[${s.farbe || 6}]${s.name}:\\C[0]`, ...z], s.face || null));
    }
  }
  return out;
}
const rede = (name, zeilen) => box([`\\C[6]${name}:\\C[0]`, ...zeilen]);   // Figur ohne Gesicht (Älteste, Ole)
// der erste anwesende Gefährte aus der Liste spricht
function ersterGefaehrte(boxen) {
  if (!boxen.length) return [];
  const [b, ...rest] = boxen;
  return E.ifActorInParty(ACT[b[0]], szene([b]), rest.length ? ersterGefaehrte(rest) : undefined);
}
const alleGefaehrten = tab => GEFAEHRTEN.flatMap(g => tab[g] ? E.ifActorInParty(ACT[g], szene(tab[g])) : []);
const zentriert = zeilen => zeilen.map(z => /\\V\[/.test(z) ? z : ' '.repeat(Math.max(0, Math.floor((55 - zellen(z)) / 2))) + z);

// ---------- S7 Wendepunkte (CE 2) und Morgenklinge (CE 6) ----------
// Morvak erscheint am Platz des Ereignisses, das CE 2 aufruft (dem besiegten Boss)
const ERSCHEINEN = [E.script('$gameTemp._szeneTon = $gameScreen.tone().slice();'),
  bewegung(0, [SCHRITT.bild('Evil', 5), SCHRITT.deckkraft(0), SCHRITT.durchAn, SCHRITT.zumSpieler]), E.se('Darkness3', 80), E.tint(-40, -60, -10, 60, 30),
  bewegung(0, [SCHRITT.deckkraft(60), SCHRITT.warte(4), SCHRITT.deckkraft(120), SCHRITT.warte(4), SCHRITT.deckkraft(170)])];
const VERSCHWINDEN = [bewegung(0, [SCHRITT.deckkraft(110), SCHRITT.warte(4), SCHRITT.deckkraft(50), SCHRITT.warte(4), SCHRITT.deckkraft(0), SCHRITT.bild('', 0), SCHRITT.durchAus, SCHRITT.deckkraft(255)]),
  E.script('$gameScreen.startTint($gameTemp._szeneTon || [0,0,0,0], 30);'), E.wait(30)];
function wendepunktCE() {
  const L = [E.script(ZAEHLEN), ...E.ifScript(`$gameVariables.value(${VAR.siegel}) <= $gameVariables.value(${VAR.wendepunkt})`, [ereignisEnde()]),
    ...szeneStart({ musik: MUSIK.schatten, vol: 70 })];
  for (let k = 1; k <= 6; k++) L.push(...E.ifVar(VAR.siegel, 0, k, [
    ...(k === 6 ? [gemeinsam(CE.klinge)] : []),
    ...ERSCHEINEN, ...szene(T['wende' + k]), ...ersterGefaehrte(T.wendeG[k]), ...VERSCHWINDEN,
    ...(k === 3 ? szene(T.wende3Ziel) : []), ...(k === 6 ? szene(T.wende6Ziel) : [])]));
  L.push(varAusVar(VAR.wendepunkt, VAR.siegel), ...szeneEnde());
  return L;
}
function klingeCE() {
  return [E.se('Saint3', 90), E.anim(-1, 117), blitz(255, 255, 220, 200, 40, true), ...szene([T.klinge[0]]),
    E.weapon(WP.morgenklinge, 1), ausruesten(ACT.jorin, 1, WP.morgenklinge), E.se('Item3', 90), ...szene([T.klinge[1]]),
    ...E.ifScript('!$gameActors.actor(1).isLearnedSkill(14)', [lerneFertigkeit(ACT.jorin, 14), ...szene(T.klingeSkill)]),
    E.setSwitch(SW.klinge)];
}

// ---------- S11 Turmtor (CE 4 und Liste des Weltereignisses „Schattenturm“) ----------
function turmtorCE() {
  return [...szeneStart({ musik: MUSIK.schatten, vol: 70 }),
    ...E.ifScript(`!$gameParty.hasItem($dataWeapons[${WP.morgenklinge}], true)`, [gemeinsam(CE.klinge)]),
    ...szene([T.tor[0]]), E.se('Saint5', 90), E.anim(0, 120),
    ...szene([T.tor[1]]), E.se('Open3', 90), blitz(255, 255, 255, 170, 20, false), beben(4, 6, 40, true),
    ...szene([T.tor[2]]), ...alleGefaehrten(T.torG), ...szene(T.torJorin),
    ...szeneEnde(), E.setSwitch(SW.turmOffen)];
}
const gateListe = (mapId, x, y) => [
  ...E.ifSwitch(SW.turmOffen, true, [E.se('Open3'), E.transfer(mapId, x, y, 8)], [
    E.script(ZAEHLEN),
    ...E.ifVar(VAR.siegel, 0, 6, [gemeinsam(CE.turmtor),
      ...E.choice(['Hinein!', 'Erst mache ich mich bereit.'], [[E.se('Open3'), E.transfer(mapId, x, y, 8)], szene(T.torNein)], 1)], szene(T.torZu))])];

// ---------- S9 Nachtgespräche (CE 5) ----------
const HEIMAT = { selva: SW.wurzelBoss, brakka: SW.mineBoss, mira: SW.inselBoss, fenn: SW.grabBoss };   // Boss der Heimat
function nachtCE() {
  const V = { selva: VAR.nachtSelva, brakka: VAR.nachtBrakka, mira: VAR.nachtMira, fenn: VAR.nachtFenn };
  const BONUS = { selva: [4, 5], brakka: [2, 5], mira: [1, 20], fenn: [6, 5] };   // MAT +5, ATK +5, MaxMP +20, AGI +5
  const L = [];
  for (const g of GEFAEHRTEN) L.push(...E.ifActorInParty(ACT[g], [
    ...E.ifVar(V[g], 0, 0, [...szene(T.nacht[g][0]), E.setVar(V[g], 1), ereignisEnde()]),
    ...E.ifSwitch(HEIMAT[g], true, E.ifVar(V[g], 0, 1, [...szene(T.nacht[g][1]), wertPlus(ACT[g], ...BONUS[g]), E.setVar(V[g], 2), ereignisEnde()]))]));
  return L;
}
// Nach jeder Rast (Ausblenden ... Alle heilen) folgt CE 5, noch vor dem Einblenden: Gasthäuser (inn) und Elsas „Ausruhen“.
// Steht der Aufruf schon da (z. B. aus events.mjs inn), bleibt die Liste unverändert.
function nachtNachRast(list) {
  let n = 0;
  for (let i = 0; i < list.length; i++) {
    const c = list[i]; if (c.code !== 314) continue;
    let rast = false;
    for (let j = i - 1; j >= Math.max(0, i - 4); j--) {
      const d = list[j]; if (d.indent < c.indent || d.code === 222) break;
      if (d.code === 221 && d.indent === c.indent) { rast = true; break; }
    }
    if (!rast) continue;
    const nx = list[i + 1];
    if (nx && nx.code === 117 && nx.parameters[0] === CE.nacht) continue;
    list.splice(i + 1, 0, { code: 117, indent: c.indent, parameters: [CE.nacht] }); n++;
  }
  return n;
}

// ---------- S12 Finale (Boss-Ereignis in Map307) ----------
function finaleListe(ziel) {   // ziel: {mapId, x, y} Jorins Platz beim Fest
  return [
    ...szeneStart({ musik: MUSIK.schatten, vol: 75 }),
    ...szene(T.finaleVorher), ...E.ifItem(IT.sternenbuch, szene(T.finaleBuch)), ...szene(T.finaleKampf),
    kampfMusik(MUSIK.endkampf, 90), E.battle(TR.endBoss, false, false), kampfMusik('Battle1', 80),
    E.anim(0, 117), blitz(255, 255, 255, 220, 30, true), bewegung(0, [SCHRITT.bild('People1', 6), SCHRITT.zumSpieler]),
    E.bgm(MUSIK.erinnerung, 75),
    ...szene(T.finaleNachher), ...E.ifItem(IT.sternenbuch, szene(T.finaleNachherBuch)), ...szene(T.finaleAbschied),
    E.se('Saint5', 90), bewegung(0, [SCHRITT.deckkraft(170), SCHRITT.warte(10), SCHRITT.deckkraft(85), SCHRITT.warte(10), SCHRITT.deckkraft(0)]), ...szene(T.finaleLicht),
    ...SIEGEL.map(i => E.item(i, -1)), E.se('Saint3', 90), blitz(255, 255, 255, 255, 60, true),
    ...szene([T.finaleTor[0]]), E.fadeout(), ...szene([T.finaleTor[1]]),
    // Szene läuft weiter: Das Fest (Autostart bei SW 17) schaltet SW 30 am Ende aus
    E.setSwitch(SW.endBoss), E.setSwitch(SW.epilog), bgmAus(3), E.wait(60),
    E.transfer(ziel.mapId, ziel.x, ziel.y, 8, 2)
  ];
}
// Truppe 67, Seite 2: Morvak bei höchstens 50 % LP, einmal je Kampf
export function truppenSeiten() {
  const list = [...szene(T.kampf50.morvak), ...alleGefaehrten({ selva: T.kampf50.selva, brakka: T.kampf50.brakka, mira: T.kampf50.mira, fenn: T.kampf50.fenn }),
    ...E.ifScript(`$gameActors.actor(1).hasWeapon($dataWeapons[${WP.morgenklinge}])`, szene(T.kampf50.jorin))];
  const conditions = { actorHp: 50, actorId: 1, actorValid: false, enemyHp: 50, enemyIndex: 0, enemyValid: true, switchId: 1, switchValid: false, turnA: 0, turnB: 0, turnEnding: false, turnValid: false };
  return { [TR.endBoss]: [{ conditions, list: [...flach(list), { code: 0, indent: 0, parameters: [] }], span: 0 }] };
}

// ---------- S13 Fest und Abspann (Lindenfeld, unter der Linde) ----------
// Versätze zur Ortsmitte (dort steht die Linde, P.tree(0,0,true): Krone auf der Mitte, Stamm ein Feld darunter).
// Eingestellt auf die Felder der Spezifikation (Abschnitt 8): Linde Map018 (37,155), Kerze (36,155), Jorin (37,158) usw.
const FEST = { linde: [0, 1], kerze: [-1, 1], berta: [0, 2], elsa: [1, 2], jorin: [0, 4], fest: [1, 5], selva: [-2, 4], mira: [-2, 3], brakka: [3, 4], fenn: [3, 3],
  laternen: [[-4, 2], [5, 2], [-4, 5], [5, 5]] };
function festEvents(o) {   // o: Weltkoordinaten [x, y] je Eintrag von FEST
  const an = { switch1Valid: true, switch1Id: SW.epilog }, aus = { switch1Valid: true, switch1Id: SW.epilogFertig };
  const figur = (name, pos, image, extra = {}) => E.ev(pos[0], pos[1], 'Fest: ' + name,
    [E.page({ priority: 0 }), E.page({ image, priority: 1, conditions: { ...an, ...extra } }), E.page({ priority: 0, conditions: aus })]);
  const list = [
    gefolge(false), ...szeneStart({ musik: MUSIK.fest, vol: 80 }),
    E.tint(68, -34, -34, 0, 1), bewegung(-1, [SCHRITT.blickHoch]), E.wait(30), E.fadein(),
    E.balloon('@Fest: Elsa', 4), ...szene(T.fest1),
    ...E.ifItem(IT.sternenbuch, [...szene(T.festBuch), E.item(IT.sternenbuch, -1), E.setSwitch(SW.buchLinde)], szene(T.festOhneBuch)),
    ...E.ifActorInParty(ACT.selva, szene(T.festG.selva)),
    ...E.ifActorInParty(ACT.brakka, [E.balloon('@Fest: Brakka', 1), ...szene(T.festG.brakka)]),
    ...E.ifActorInParty(ACT.mira, [...szene(T.festG.mira), E.balloon('@Fest: Mira', 3), E.me('Musical1', 80), E.wait(150)]),
    ...E.ifActorInParty(ACT.fenn, [...szene(T.festG.fenn), E.balloon('@Fest: Fenn', 6)]),
    ...szene(T.festSchluss), E.se('Applause1', 90), E.wait(60),
    E.tint(-136, -136, -102, 68, 60),
    // Spieltitel zur Laufzeit (Name aus Werkzeuge/spielname.json über System.json), zentriert für den Lauftext
    E.script(`var t = $dataSystem.gameTitle; $gameVariables.setValue(${VAR.spieltitel}, Array(Math.max(0, Math.floor((55 - t.length) / 2)) + 1).join(' ') + t);`),
    ...lauftext(zentriert(T.abspann[0].slice(1)), 3, false),
    ...szene(T.ende),
    E.fadeout(), E.tint(0, 0, 0, 0, 1), E.setSwitch(SW.epilogFertig), gefolge(true), ...szeneEnde(), E.wait(30), E.fadein()
  ];
  return [
    E.ev(o.fest[0], o.fest[1], 'Fest', [E.page({ priority: 0 }), E.page({ trigger: 3, priority: 0, conditions: an, list }), E.page({ priority: 0, conditions: aus })]),
    figur('Berta', o.berta, { name: 'People1', index: 7, dir: 2 }), figur('Elsa', o.elsa, { name: 'People1', index: 5, dir: 2 }),
    figur('Selva', o.selva, { name: 'Actor3', index: 7, dir: 6 }, { actorValid: true, actorId: ACT.selva }),
    figur('Mira', o.mira, { name: 'Actor2', index: 3, dir: 6 }, { actorValid: true, actorId: ACT.mira }),
    figur('Brakka', o.brakka, { name: 'Actor1', index: 2, dir: 4 }, { actorValid: true, actorId: ACT.brakka }),
    figur('Fenn', o.fenn, { name: 'Actor3', index: 6, dir: 4 }, { actorValid: true, actorId: ACT.fenn }),   // Seitenansicht v0.2: Fenn ist Actor3 Nr. 6
    ...o.laternen.map(p => E.ev(p[0], p[1], 'Fest: Laterne', [E.page({ priority: 0 }),
      E.page({ image: { name: '!Flame', index: 1, dir: 4 }, stepAnime: true, dirFix: true, priority: 1, conditions: an }), E.page({ priority: 0, conditions: aus })])),
    // S14: Linde und Kerze kann man danach ansehen
    E.ev(o.linde[0], o.linde[1], 'Linde', [E.page({ priority: 1, list: szene(T.linde) })]),
    E.ev(o.kerze[0], o.kerze[1], 'Kerze', [E.page({ priority: 0 }),
      E.page({ image: { name: '!Flame', index: 1, dir: 2 }, stepAnime: true, dirFix: true, priority: 1, conditions: { switch1Valid: true, switch1Id: SW.buchLinde }, list: szene(T.kerze) })])
  ];
}

// ---------- Gemeinsame Ereignisse für db.mjs ----------
export function gemeinsameEreignisse() {
  return {
    [CE.wendepunkt]: { name: 'Wendepunkt', list: flach(wendepunktCE()) },
    [CE.turmtor]: { name: 'Turmtor', list: flach(turmtorCE()) },
    [CE.nacht]: { name: 'Nachtgespräch', list: flach(nachtCE()) },
    [CE.klinge]: { name: 'Morgenklinge', list: flach(klingeCE()) }
  };
}

// ---------- Hilfen für afterShape ----------
const bedingung = c => JSON.stringify([c.switch1Valid && c.switch1Id, c.switch2Valid && c.switch2Id, c.variableValid && [c.variableId, c.variableValue],
  c.selfSwitchValid && c.selfSwitchCh, c.itemValid && c.itemId, c.actorValid && c.actorId]);
// Seite mit gleichen Bedingungen ersetzen, sonst hinten anhängen
function setzeSeite(e, seite) {
  const k = bedingung(seite.conditions), i = e.pages.findIndex(p => bedingung(p.conditions) === k);
  if (i >= 0) e.pages[i] = seite; else e.pages.push(seite);
}
const bildVon = e => { const im = e.pages[0].image; return { name: im.characterName, index: im.characterIndex, dir: im.direction, pattern: im.pattern }; };
// genau ein Ereignis mit diesem Namen (Weltereignisse oder Zusatzkarten), sonst Abbruch
function einEreignis(liste, name, wo) {
  const t = liste.filter(e => e && e.name === name);
  if (t.length !== 1) throw new Error(`story_teil2: ${wo}: ${t.length} Ereignisse „${name}“ (genau eins erwartet)`);
  return t[0];
}
function inKarten(maps, name) {
  const t = [];
  for (const [id, m] of Object.entries(maps)) for (const e of m.map.events) if (e && e.name === name) t.push({ id: +id, map: m.map, e });
  if (t.length !== 1) throw new Error(`story_teil2: ${t.length} Ereignisse „${name}“ in den Zusatzkarten (genau eins erwartet)`);
  return t[0];
}
const anhaengen = (map, e) => { e.id = map.events.length; map.events.push(e); return e; };
const kartenPass = map => makePass((x, y, z) => map.data[(z * map.height + y) * map.width + x], loadFlags(map.tilesetId), map.width, map.height);

export async function afterShape(ctx, maps) {
  const { w } = ctx;
  const log = [];

  // --- Orte (ohne Planänderung, Abschnitt 8) ---
  const linden = ctx.towns.find(t => t.name === 'Lindenfeld');
  if (!linden) throw new Error('story_teil2: Lindenfeld fehlt');
  const haus = typ => (ctx.klangHaeuser || []).filter(h => h.ort === 'Lindenfeld' && h.typ === typ);
  const aeltestenHaus = haus('elder');
  if (aeltestenHaus.length !== 1 || !maps[aeltestenHaus[0].mapId]) throw new Error('story_teil2: Haus der Ältesten in Lindenfeld nicht eindeutig');
  const bertaKarte = maps[aeltestenHaus[0].mapId].map;

  // --- S8 Bertas Geheimnis: Seiten 3 bis 5 und Bücherregal ---
  {
    const berta = einEreignis(bertaKarte.events, 'Älteste Berta', 'Haus der Ältesten');
    const bild = bildVon(berta);
    const selfA = { selfSwitchValid: true, selfSwitchCh: 'A' };
    const hinweisSeite = berta.pages.find(p => bedingung(p.conditions) === bedingung(E.cond(selfA)));
    if (!hinweisSeite) throw new Error('story_teil2: Berta hat keine Hinweisseite (Selbstschalter A)');
    const hinweis = roh(hinweisSeite.list);
    const gestaendnis = [...szeneStart({ musik: MUSIK.erinnerung, vol: 75 }), ...szene(T.bertaGestaendnis), E.item(IT.sternenbuch, 1), E.se('Item3', 80),
      ...szene(T.sternenbuchErhalten), ...szene(T.bertaGestaendnis2), E.setSwitch(SW.bertaWahrheit), ...szeneEnde()];
    setzeSeite(berta, E.page({ image: bild, conditions: { ...selfA, variableValid: true, variableId: VAR.wendepunkt, variableValue: 3 },
      list: E.ifSwitch(SW.bertaWahrheit, false, gestaendnis, hinweis) }));
    setzeSeite(berta, E.page({ image: bild, conditions: { ...selfA, switch1Valid: true, switch1Id: SW.klinge },
      list: [...E.ifSwitch(SW.bertaWahrheit, false, gestaendnis), ...E.ifSwitch(SW.bertaKlinge, false, [...szene(T.bertaKlinge), E.setSwitch(SW.bertaKlinge)], szene(T.bertaKlingeKurz))] }));
    setzeSeite(berta, E.page({ image: bild, conditions: { switch1Valid: true, switch1Id: SW.endBoss }, list: szene(T.bertaDanach) }));
    // Regal: das rechteste Feld mit B(77), unter dem ein begehbares Feld liegt
    const W = bertaKarte.width, H = bertaKarte.height, pass = kartenPass(bertaKarte);
    const begehbar = (x, y) => [[0, -1, 2], [0, 1, 8], [-1, 0, 6], [1, 0, 4]].some(([dx, dy, d]) => pass(x + dx, y + dy, d));
    let regal = null;
    for (let y = 0; y < H - 1; y++) for (let x = 0; x < W; x++) {
      if (![2, 3].some(z => bertaKarte.data[(z * H + y) * W + x] === 77) || !begehbar(x, y + 1)) continue;
      if (!regal || x > regal.x) regal = { x, y };
    }
    if (!regal) throw new Error('story_teil2: Bücherregal (B77) im Haus der Ältesten nicht gefunden');
    const seiten = [E.page({ priority: 1, list: szene(T.regal) }), E.page({ priority: 1, conditions: { switch1Valid: true, switch1Id: SW.bertaWahrheit }, list: szene(T.regalDanach) })];
    const alt = bertaKarte.events.filter(e => e && e.name === 'Bücherregal');
    if (alt.length > 1) throw new Error('story_teil2: mehrere Bücherregale');
    if (alt.length) { for (const s of seiten) setzeSeite(alt[0], s); }
    else {
      if (bertaKarte.events.some(e => e && e.x === regal.x && e.y === regal.y)) throw new Error('story_teil2: Feld des Bücherregals ist belegt');
      anhaengen(bertaKarte, E.ev(regal.x, regal.y, 'Bücherregal', seiten));
    }
    log.push(`Berta ${berta.pages.length} Seiten, Bücherregal (${regal.x},${regal.y})`);
  }

  // --- Elsa: Seiten 2 bis 4, jede mit „Ausruhen“ ---
  {
    const home = haus('home').filter(h => h.name === 'Jorins Elternhaus');
    if (home.length !== 1 || !maps[home[0].mapId]) throw new Error('story_teil2: Jorins Elternhaus nicht eindeutig');
    const elsa = einEreignis(maps[home[0].mapId].map.events, 'Mutter Elsa', 'Jorins Elternhaus');
    const bild = { name: 'People1', index: 5, dir: 2 };
    const ruhe = E.choice(['Ausruhen', 'Weiter'], [[E.fadeout(), E.recoverAll(), gemeinsam(CE.nacht), E.wait(30), E.fadein(), ...szene(T.elsaRuhe)], []], 1);
    const seite = (txt, conditions) => E.page({ image: bild, conditions, list: [...szene(txt), ...ruhe] });
    setzeSeite(elsa, seite(T.elsa2, { variableValid: true, variableId: VAR.wendepunkt, variableValue: 2 }));
    setzeSeite(elsa, seite(T.elsa3, { switch1Valid: true, switch1Id: SW.klinge }));
    setzeSeite(elsa, seite(T.elsa4, { switch1Valid: true, switch1Id: SW.endBoss }));
    log.push(`Elsa ${elsa.pages.length} Seiten`);
  }

  // --- S10 Bemerkungen an den Bossen, S7 Wendepunkt danach; S12 Finale ersetzt den Endboss ---
  const festPos = {};
  for (const [k, v] of Object.entries(FEST)) festPos[k] = k === 'laternen' ? v.map(([dx, dy]) => [linden.mx + dx, linden.my + dy]) : [linden.mx + v[0], linden.my + v[1]];
  const ziel = chunkPos(festPos.jorin[0], festPos.jorin[1]);
  for (const D of ctx.DUNGEONS || []) {
    if (!D.mapId || !maps[D.mapId]) continue;
    const boss = einEreignis(maps[D.mapId].map.events, D.name + ' Boss', D.name);
    const list = boss.pages[0].list;
    if (D.final) { boss.pages[0].list = [...flach(finaleListe(ziel)), { code: 0, indent: 0, parameters: [] }]; log.push(`Finale (Ziel Karte ${ziel.mapId} ${ziel.x},${ziel.y})`); continue; }
    const B = T.boss[D.key]; if (!B) continue;   // Bienenhöhle: kein Siegel, kein Wendepunkt
    const k132 = list.findIndex(c => c.code === 132);
    if (k132 < 0 || list[list.length - 1].code !== 0) throw new Error('story_teil2: Bossliste unerwartet: ' + D.name);
    const imKreis = b => B.wer === 'jorin' ? szene(b) : E.ifActorInParty(ACT[B.wer], szene(b));
    list.splice(list.length - 1, 0, ...flach([...imKreis(B.nachher), gemeinsam(CE.wendepunkt)]));
    if (B.vorher) list.splice(k132, 0, ...flach(imKreis(B.vorher)));
  }

  // --- S11 Turmtor: Weltereignis „Schattenturm“ ---
  {
    const turm = (ctx.DUNGEONS || []).find(d => d.final);
    if (!turm || !turm.mapId) throw new Error('story_teil2: Schattenturm fehlt');
    const tor = einEreignis(w.events, turm.name, 'Welt');
    if (tor.pages[0].trigger !== 1) throw new Error('story_teil2: Turmtor ohne Auslöser Berühren');
    tor.pages[0].list = [...flach(gateListe(turm.mapId, turm.cave.entry.x, turm.cave.entry.y)), { code: 0, indent: 0, parameters: [] }];
  }

  // --- S10 Anwerben: Seite 1 in zwei Varianten (Heimat-Dungeon erledigt oder offen) ---
  for (const g of GEFAEHRTEN) {
    const name = SPRECHER[g].name, e = einEreignis(w.events, name, 'Welt'), Rk = T.rekrut[g], b = HEIMAT[g];
    const actorId = ACT[g], sw = SW[g];
    const beitritt = [E.addActor(actorId), E.script(`var a = $gameActors.actor(${actorId}), L = $gameParty.leader().level; if (a.level < L) a.changeLevel(L, false);`),
      E.setSwitch(sw), E.me('Fanfare1'), ...box([`\\C[3]${name}\\C[0] gehört jetzt zur Gruppe!`])];
    // Mechanik wie bisher (town_plans2.mjs recruit): Befehle außer Text vergleichen
    const mech = l => l.filter(c => [129, 355, 121, 249].includes(c.code)).map(c => JSON.stringify([c.code, c.parameters])).join('|');
    if (mech(e.pages[0].list) !== mech(flach(beitritt))) throw new Error('story_teil2: Anwerben von ' + name + ' weicht vom bisherigen Ablauf ab');
    e.pages[0].list = [...flach([
      ...E.ifSwitch(b, true, szene(Rk.erledigt.intro), szene(Rk.offen.intro)),
      ...E.choice(['Komm mit uns!', 'Später vielleicht.'], [
        [...E.ifSwitch(b, true, [...szene(Rk.erledigt.jorin), ...szene(Rk.erledigt.ja)], [...szene(Rk.offen.jorin), ...szene(Rk.offen.ja)]), ...beitritt],
        szene(Rk.nein)], 1)]), { code: 0, indent: 0, parameters: [] }];
  }

  // --- S10 Dank der Ältesten, S14 Sätze für danach ---
  {
    const GABE = {
      'Baumhüterin Eiba': ['eiba', SW.wurzelBoss, [E.item(IT.manatrank, 2)]], 'Steinrätin Varga': ['varga', SW.mineBoss, [E.item(IT.grHeiltrank, 2)]],
      'Sippenmutter Leyla': ['leyla', SW.grabBoss, [E.item(IT.phoenix, 1)]], 'Moormutter Brakwa': ['brakwa', SW.tempelBoss, [E.item(IT.gegengift, 3)]],
      'Hauptmann Torvald': ['torvald', SW.grotteBoss, [E.item(IT.elixier, 1)]]
    };
    for (const [name, [key, sw, gabe]] of Object.entries(GABE)) {
      const { e } = inKarten(maps, name), A = T.aelteste[key], bild = bildVon(e);
      const boss = { switch1Valid: true, switch1Id: sw };
      setzeSeite(e, E.page({ image: bild, conditions: boss, list: [...rede(name, A.dank), E.se('Item3', 80), ...gabe, ...box([A.got]), E.setSelf('D')] }));
      setzeSeite(e, E.page({ image: bild, conditions: { ...boss, selfSwitchValid: true, selfSwitchCh: 'D' }, list: rede(name, A.danach) }));
    }
    // Miras Vater: Seiten 1-2 aus dem Ortsplan (Geschenk, danach Selbstschalter A). Reist Mira mit (SW mira), sagt er nicht mehr
    // „Mira ist am Hafen“ und gibt das Geschenk, falls A noch aus ist (Nachbesserung 1). Der Dank nach der Gezeitengrotte erst nach
    // seinem Geschenk (A), damit es nie verloren geht. Reihenfolge = Vorrang in MV (die letzte passende Seite gilt).
    const { e: vater } = inKarten(maps, 'Miras Vater'), MV_ = T.aelteste.miraVater, mitMira = { switch1Valid: true, switch1Id: SW.mira };
    setzeSeite(vater, E.page({ image: bildVon(vater), conditions: mitMira,
      list: [...rede('Miras Vater', MV_.unterwegs), ...rede('Miras Vater', MV_.unterwegsGabe), E.se('Item3', 80), E.item(IT.manatrank, 2), E.item(IT.gegengift, 2), ...box([MV_.got]), E.setSelf('A')] }));
    setzeSeite(vater, E.page({ image: bildVon(vater), conditions: { ...mitMira, selfSwitchValid: true, selfSwitchCh: 'A' }, list: rede('Miras Vater', MV_.unterwegs) }));
    setzeSeite(vater, E.page({ image: bildVon(vater), conditions: { switch1Valid: true, switch1Id: SW.inselBoss, selfSwitchValid: true, selfSwitchCh: 'A' }, list: rede('Miras Vater', MV_.dank) }));
    if (vater.pages.length !== 5) throw new Error('story_teil2: Miras Vater hat ' + vater.pages.length + ' Seiten statt 5');
    // Ole nach dem Ende
    const ole = einEreignis(w.events, 'Ole', 'Welt');
    setzeSeite(ole, E.page({ image: bildVon(ole), conditions: { switch1Valid: true, switch1Id: SW.endBoss }, list: rede('Ole', T.aelteste.ole.dank) }));
  }

  // --- S13 Fest: Ereignisse anhängen und Plätze prüfen (begehbar, frei, keine Türstufe, 13 Felder zum Kernrand) ---
  {
    const neu = festEvents(festPos);
    const pass = makePass((x, y, z) => w.L[z][y * MW + x], loadFlags(TS_OUTSIDE), MW, MH);
    const begehbar = (x, y) => [[0, -1, 2], [0, 1, 8], [-1, 0, 6], [1, 0, 4]].some(([dx, dy, d]) => pass(x + dx, y + dy, d));
    const belegt = new Set(w.events.map(e => e.x + ',' + e.y));
    const stufen = new Set((ctx.klangHaeuser || []).map(h => h.tuer.x + ',' + h.tuer.y));
    const rand = (x, y) => { const c = chunkPos(x, y); return Math.min(c.x - R, c.y - R, R + K - 1 - c.x, R + K - 1 - c.y); };
    const fehler = [];
    const pruefe = (x, y, was, { stamm = false } = {}) => {
      if (!stamm && !begehbar(x, y)) fehler.push(`${was} (${x - R},${y - R}) nicht begehbar`);
      if (belegt.has(x + ',' + y)) fehler.push(`${was} (${x - R},${y - R}) belegt`);
      if (stufen.has(x + ',' + y)) fehler.push(`${was} (${x - R},${y - R}) auf einer Türstufe`);
      if (rand(x, y) < 13) fehler.push(`${was} (${x - R},${y - R}) nur ${rand(x, y)} Felder vom Kernrand`);
      belegt.add(x + ',' + y);
    };
    pruefe(festPos.jorin[0], festPos.jorin[1], 'Ziel Jorin');
    belegt.delete(festPos.jorin[0] + ',' + festPos.jorin[1]);   // Zielfeld bleibt frei (kein Ereignis)
    for (const e of neu) pruefe(e.x, e.y, e.name, { stamm: e.name === 'Linde' });
    if (begehbar(festPos.linde[0], festPos.linde[1])) fehler.push('Linde: Stamm ist begehbar (Ortsmitte verschoben?)');
    if (belegt.has(festPos.jorin[0] + ',' + festPos.jorin[1])) fehler.push('Ziel Jorin belegt');
    if (fehler.length) throw new Error('story_teil2: Festplätze:\n  ' + fehler.join('\n  '));
    w.events.push(...neu);
    const c = chunkPos(festPos.linde[0], festPos.linde[1]);
    log.push(`Fest ${neu.length} Ereignisse, Linde Karte ${c.mapId} (${c.x},${c.y})`);
  }

  // --- S9 Nachtgespräch nach jeder Rast (zuletzt, damit auch neue Seiten erfasst sind) ---
  {
    let n = 0;
    for (const e of w.events) for (const p of e.pages) n += nachtNachRast(p.list);
    for (const m of Object.values(maps)) for (const e of m.map.events) if (e) for (const p of e.pages) n += nachtNachRast(p.list);
    log.push(`Nachtgespräch an ${n} Rastplätzen ergänzt`);
  }
  console.log('  Geschichte (S7-S14): ' + log.join('; '));
}

// ---------- Szenenregel: '@Name' in Routen, Animationen und Sprechblasen auflösen (vor jedem writeMap) ----------
export function vorSchreiben(map, id) {
  const ids = new Map();
  for (const e of map.events) if (e) ids.set(e.name, ids.has(e.name) ? -1 : e.id);
  const fehlt = [];
  for (const e of map.events) if (e) for (const pg of e.pages) for (const c of pg.list) {
    if (![205, 212, 213].includes(c.code) || typeof c.parameters[0] !== 'string' || !c.parameters[0].startsWith('@')) continue;
    const n = c.parameters[0].slice(1), eid = ids.get(n);
    if (!eid || eid < 0) { fehlt.push(`${c.parameters[0]} ${eid < 0 ? 'mehrdeutig' : 'nicht gefunden'} (Ereignis ${e.name})`); continue; }
    c.parameters[0] = eid;
  }
  if (fehlt.length) throw new Error(`story_teil2: Karte ${id}: ` + fehlt.join('; '));
  return map;
}
