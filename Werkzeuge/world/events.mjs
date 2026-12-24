// Bausteine fuer MV-Events (Seiten, Befehle). Alle Funktionen liefern einfache JSON-Objekte.
export const cond = (o = {}) => ({ actorId: 1, actorValid: false, itemId: 1, itemValid: false, selfSwitchCh: 'A', selfSwitchValid: false,
  switch1Id: 1, switch1Valid: false, switch2Id: 1, switch2Valid: false, variableId: 1, variableValid: false, variableValue: 0, ...o });
const END = { code: 0, indent: 0, parameters: [] };
const route = (list = [], repeat = true) => ({ list: [...list, { code: 0, parameters: [] }], repeat, skippable: true, wait: false });

// Seite: image {name, index, dir, pattern} | tileId; trigger 0 Aktion 1 Spielerberuehrung 2 Eventberuehrung 3 Autostart 4 Parallel
export function page({ image = null, tileId = 0, list = [], trigger = 0, priority = 1, move = 0, speed = 3, freq = 3, through = false,
  dirFix = false, stepAnime = false, walkAnime = true, conditions = {}, moveList = null } = {}) {
  return {
    conditions: cond(conditions), directionFix: dirFix,
    image: { tileId, characterName: image ? image.name : '', direction: image ? image.dir || 2 : 2, pattern: image ? image.pattern ?? 1 : 0, characterIndex: image ? image.index || 0 : 0 },
    list: [...indentList(list), END], moveFrequency: freq, moveRoute: moveList ? route(moveList) : route(), moveSpeed: speed, moveType: moveList ? 3 : move,
    priorityType: priority, stepAnime, through, trigger, walkAnime
  };
}
// Befehlslisten duerfen verschachtelt sein: {code, params, sub:[...]} -> wir setzen indent selbst
function indentList(list, ind = 0) {
  const out = [];
  for (const c of list) {
    if (Array.isArray(c)) { out.push(...indentList(c, ind)); continue; }
    out.push({ code: c.code, indent: ind + (c.ind || 0), parameters: c.params || [] });
    if (c.sub) out.push(...indentList(c.sub, ind + 1 + (c.ind || 0)));
  }
  return out;
}
export { indentList as einruecken };   // fuer Allgemeine Ereignisse und Truppen-Seiten
export const ev = (x, y, name, pages, note = '') => ({ name, note, x, y, pages: Array.isArray(pages) ? pages : [pages] });

// ---------- Befehle ----------
// Sichtbare Breite in 14-px-Zellen (Spielschrift M+ 1m): \V[n] zaehlt 2, andere Steuerzeichen 0, „…“ und „→“ zaehlen 2
export function zellen(s) {
  const t = String(s).replace(/\\V\[\d+\]/gi, '00').replace(/\\[A-Za-z]+\[\d*\]/g, '').replace(/\\[.|!><^{}$G]/g, '');
  let n = 0;
  for (const ch of t) n += ch === '…' || ch === '→' ? 2 : 1;
  return n;
}
// Zeile an Leerzeichen umbrechen (nie in einem Steuerzeichen), hoechstens grenze Zellen je Zeile
function umbrechen(zeile, grenze) {
  if (zellen(zeile) <= grenze) return [zeile];
  const out = []; let akt = '';
  for (const wort of zeile.split(' ')) {
    const neu = akt ? akt + ' ' + wort : wort;
    if (akt && zellen(neu) > grenze) { out.push(akt); akt = wort; } else akt = neu;
  }
  if (akt) out.push(akt);
  return out;
}
const NAMENSZEILE = /^\\C\[\d+\][^\\]*:\\C\[0\]$/;
// Text: face {name,index} optional; lines: Array von Zeilen, wird in Boxen zu 4 Zeilen geteilt; bg 1 = abgedunkelt
// Zu lange Zeilen (mehr als 55 Zellen, mit Gesicht 43) werden umgebrochen; eine Namenszeile steht dann in jeder Box (3 Textzeilen je Box).
export function text(lines, face = null, pos = 2, bg = 0) {
  if (typeof lines === 'string') lines = lines.split('\n');
  const grenze = face ? 43 : 55, boxen = [];
  if (!lines.some(l => zellen(l) > grenze)) for (let i = 0; i < lines.length; i += 4) boxen.push(lines.slice(i, i + 4));
  else {
    const name = NAMENSZEILE.test(lines[0]) ? lines[0] : null, n = name ? 3 : 4;
    const rest = (name ? lines.slice(1) : lines).flatMap(l => umbrechen(l, grenze));
    for (let i = 0; i < rest.length; i += n) boxen.push(name ? [name, ...rest.slice(i, i + n)] : rest.slice(i, i + n));
  }
  const out = [];
  for (const b of boxen) {
    out.push({ code: 101, params: [face ? face.name : '', face ? face.index : 0, bg, pos] });
    for (const l of b) out.push({ code: 401, params: [l] });
  }
  return out;
}
export const choice = (options, branches, cancel = -2) => [
  { code: 102, params: [options, cancel, 0, 2, 0] },
  ...options.map((o, i) => ({ code: 402, params: [i, o], sub: branches[i] || [] })),
  ...(cancel === -2 ? [] : [{ code: 403, params: [6, null], sub: [] }]),
  { code: 404, params: [] }
];
export const ifSwitch = (id, on, then, els) => [{ code: 111, params: [0, id, on ? 0 : 1], sub: then }, ...(els ? [{ code: 411, params: [], sub: els }] : []), { code: 412, params: [] }];
export const ifSelf = (ch, on, then, els) => [{ code: 111, params: [2, ch, on ? 0 : 1], sub: then }, ...(els ? [{ code: 411, params: [], sub: els }] : []), { code: 412, params: [] }];
export const ifVar = (id, op, value, then, els) => [{ code: 111, params: [1, id, 0, value, op], sub: then }, ...(els ? [{ code: 411, params: [], sub: els }] : []), { code: 412, params: [] }];
export const ifItem = (id, then, els) => [{ code: 111, params: [8, id], sub: then }, ...(els ? [{ code: 411, params: [], sub: els }] : []), { code: 412, params: [] }];
export const ifGold = (n, then, els) => [{ code: 111, params: [7, n, 0], sub: then }, ...(els ? [{ code: 411, params: [], sub: els }] : []), { code: 412, params: [] }];
export const ifActorInParty = (id, then, els) => [{ code: 111, params: [4, id, 0], sub: then }, ...(els ? [{ code: 411, params: [], sub: els }] : []), { code: 412, params: [] }];
export const ifScript = (js, then, els) => [{ code: 111, params: [12, js], sub: then }, ...(els ? [{ code: 411, params: [], sub: els }] : []), { code: 412, params: [] }];
export const setSwitch = (id, on = true) => ({ code: 121, params: [id, id, on ? 0 : 1] });
export const setSelf = (ch, on = true) => ({ code: 123, params: [ch, on ? 0 : 1] });
export const setVar = (id, value, op = 0) => ({ code: 122, params: [id, id, op, 0, value] });
export const gold = n => ({ code: 125, params: [n >= 0 ? 0 : 1, 0, Math.abs(n)] });
export const item = (id, n = 1) => ({ code: 126, params: [id, n >= 0 ? 0 : 1, 0, Math.abs(n)] });
export const weapon = (id, n = 1) => ({ code: 127, params: [id, 0, 0, n, false] });
export const armor = (id, n = 1) => ({ code: 128, params: [id, 0, 0, n, false] });
export const addActor = id => ({ code: 129, params: [id, 0, 1] });
export const removeActor = id => ({ code: 129, params: [id, 1, 0] });
export const transfer = (mapId, x, y, dir = 0, fade = 0) => ({ code: 201, params: [0, mapId, x, y, dir, fade] });
export const se = (name, vol = 80, pitch = 100) => ({ code: 250, params: [{ name, volume: vol, pitch, pan: 0 }] });
export const me = (name, vol = 80) => ({ code: 249, params: [{ name, volume: vol, pitch: 100, pan: 0 }] });
export const bgm = (name, vol = 80) => ({ code: 241, params: [{ name, volume: vol, pitch: 100, pan: 0 }] });
export const wait = f => ({ code: 230, params: [f] });
export const fadeout = () => ({ code: 221, params: [] });
export const fadein = () => ({ code: 222, params: [] });
export const recoverAll = () => ({ code: 314, params: [0, 0] });
export const tint = (r, g, b, gray, frames = 30) => ({ code: 223, params: [[r, g, b, gray], frames, true] });
export const script = js => ({ code: 355, params: [js] });
export const comment = t => ({ code: 108, params: [t] });
export const battle = (troopId, canEscape = true, canLose = false) => ({ code: 301, params: [0, troopId, canEscape, canLose] });
export const gameover = () => ({ code: 353, params: [] });
export const toTitle = () => ({ code: 354, params: [] });
export const save = () => ({ code: 352, params: [] });
export const anim = (target, id) => ({ code: 212, params: [target, id, true] }); // target -1 Spieler, 0 dieses Event
export const balloon = (target, id) => ({ code: 213, params: [target, id, true] });
export const erase = () => ({ code: 214, params: [] });
// Laden: goods [[type(0 Item,1 Waffe,2 Ruestung), id]]
export function shop(goods, purchaseOnly = false) {
  const [g0, ...rest] = goods;
  return [{ code: 302, params: [g0[0], g0[1], 0, 0, purchaseOnly] }, ...rest.map(g => ({ code: 605, params: [g[0], g[1], 0, 0] }))];
}
// Gasthaus: Preis, Text
export function inn(price, who = 'Wirt', face = null) {
  return [
    ...text([`\\C[6]${who}:\\C[0]`, `Ein Bett für die Nacht kostet ${price} Gold.`, 'Möchtet ihr bleiben?'], face),
    ...choice(['Übernachten', 'Nein danke'], [
      ifGold(price, [gold(-price), fadeout(), me('Inn'), wait(60), recoverAll(), fadein(), ...text([`\\C[6]${who}:\\C[0]`, 'Gut geschlafen? Kommt bald wieder!'], face)],
        text([`\\C[6]${who}:\\C[0]`, 'Oh, da reicht das Gold leider nicht.'], face)),
      text([`\\C[6]${who}:\\C[0]`, 'Wie ihr wollt. Gute Reise!'], face)
    ], 1)
  ];
}
// Truhe: content = {gold}|{item}|{weapon}|{armor}, name fuer Meldung
export function chest(x, y, content, label, { img = { name: '!Chest', index: 0 }, note = '' } = {}) {
  const give = content.gold ? gold(content.gold) : content.item ? item(content.item, content.n || 1) : content.weapon ? weapon(content.weapon) : armor(content.armor);
  return ev(x, y, 'Truhe', [
    page({ image: { ...img, dir: 2, pattern: 0 }, dirFix: true, walkAnime: false, list: [se('Chest1'), give, ...text([`\\C[3]${label}\\C[0] gefunden!`]), setSelf('A')] }),
    page({ image: { ...img, dir: 8, pattern: 0 }, dirFix: true, walkAnime: false, conditions: { selfSwitchValid: true, selfSwitchCh: 'A' } })
  ], note);
}
// Untersuchbares (unsichtbares) Objekt
export const sign = (x, y, lines, name = 'Schild') => ev(x, y, name, page({ list: text(lines), priority: 0 }));
// NPC mit Text und optionaler Zufallsbewegung (ohne Zeilen kein Textfenster, sonst stuende dort nur der Name)
export function npc(x, y, name, img, lines, { move = 0, face = null, dir = 2, extra = [] } = {}) {
  const hello = lines.length ? text([`\\C[6]${name}:\\C[0]`, ...lines], face) : [];
  return ev(x, y, name, page({ image: { ...img, dir }, move, freq: 3, speed: 2, list: [...hello, ...extra] }));
}
// Uebergang (Tuer, Treppe): beim Betreten
export const door = (x, y, mapId, tx, ty, dir = 0, name = 'Tür', extra = []) =>
  ev(x, y, name, page({ trigger: 1, priority: 0, list: [...extra, se('Move1', 60), transfer(mapId, tx, ty, dir)] }));
