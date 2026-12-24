// Liest alle Karten und Ereignisse aus Projekt/data und uebersetzt sie in lesbare Daten fuer die interaktive Karte.
// Nichts wird ausgelassen: jedes Ereignis jeder Karte mit allen Seiten, Bedingungen und Befehlen,
// dazu die Kampfereignisse jeder Truppe (Gespraeche im Kampf, db.t[id].ev) und die Allgemeinen Ereignisse (db.common).
// Allgemeine Ereignisse stehen nur einmal in den Daten: Der Aufruf ist die Zeile [einrueckung, 'szene', nummer].
// Aufruf: node extract.cjs [out.json]   (ohne Angabe: data.json im Cache-Ordner, siehe cache.cjs / KARTE_CACHE)
const fs = require('fs');
const path = require('path');
const CACHE = require('./cache.cjs');
const PROJ = path.resolve(__dirname, '../../Projekt');
const D = f => JSON.parse(fs.readFileSync(path.join(PROJ, 'data', f), 'utf8'));
const K = 200, R = 12, COLS = 5, ROWS = 5;

const sys = D('System.json');
const infos = D('MapInfos.json');
const items = D('Items.json'), weapons = D('Weapons.json'), armors = D('Armors.json');
const enemies = D('Enemies.json'), troops = D('Troops.json'), actors = D('Actors.json'), classes = D('Classes.json');
const states = D('States.json'), skills = D('Skills.json'), commons = D('CommonEvents.json'), tilesets = D('Tilesets.json');
const mapFile = id => `Map${String(id).padStart(3, '0')}.json`;
const maps = {};
for (const inf of infos) if (inf) maps[inf.id] = D(mapFile(inf.id));
const isWorld = id => id >= 1 && id <= COLS * ROWS;
const chunkOf = id => ({ cx: (id - 1) % COLS, cy: Math.floor((id - 1) / COLS) });
const toWorld = (mapId, x, y) => { const { cx, cy } = chunkOf(mapId); return { x: cx * K + x - R, y: cy * K + y - R }; };
const mapName = id => (infos[id] && infos[id].name) || ('Karte ' + id);
const unknown = new Set();

const goodsName = (type, id) => [items, weapons, armors][type][id]?.name ?? '?';
const kindKey = ['i', 'w', 'a'];
const ref = (type, id) => ({ r: kindKey[type] + id, n: goodsName(type, id) });
const opVal = (type, operand) => type === 0 ? operand : `Wert von Variable „${sys.variables[operand]}“`;
const sw = id => `Schalter ${id} „${sys.switches[id] || ''}“`;
const vr = id => `Variable ${id} „${sys.variables[id] || ''}“`;
// Allgemeine Ereignisse: mit Befehlen belegt; Wirkung „Allgemeines Ereignis“ eines Gegenstands oder einer Technik
const belegt = ce => !!ce && ce.list.some(c => c.code !== 0);
const ceVon = x => [...new Set(x.effects.filter(e => e.code === 44 && belegt(commons[e.dataId])).map(e => e.dataId))];
const newSum = () => ({ who: new Set(), gives: [], takes: [], needs: [], battles: [], to: null });
// Gegner im Kampf: Nummer in der Truppe (ctx.troop), -1 = alle; bei mehreren Mitgliedern mit Nummer
function enemyTxt(ctx, i) {
  if (i < 0) return 'alle Gegner';
  const t = ctx && ctx.troop, m = t && t.members[i];
  if (!m) return `Gegner ${i + 1}`;
  return (enemies[m.enemyId]?.name || '?') + (t.members.length > 1 ? ` (Nr. ${i + 1})` : '');
}

function scriptText(s) {
  let m;
  if ((m = s.match(/^\$gameParty\.numItems\(\$data(Items|Weapons|Armors)\[(\d+)\]\)\s*>=\s*(\d+)$/))) {
    const t = { Items: 0, Weapons: 1, Armors: 2 }[m[1]];
    return { txt: `Gruppe hat ${m[3]}× `, ref: ref(t, +m[2]) };
  }
  if ((m = s.match(/^\$gameActors\.actor\((\d+)\)\.hasWeapon\(\$dataWeapons\[(\d+)\]\)$/)))   // Kampfgespraech Morvak: Jorin traegt die Morgenklinge
    return { txt: `${actors[+m[1]]?.name} trägt `, ref: ref(1, +m[2]) };
  // Bedingungen in Allgemeinen Ereignissen (Wendepunkt, Turmtor, Morgenklinge, Weltkarte)
  if ((m = s.match(/^\$gameVariables\.value\((\d+)\)\s*(<=|>=)\s*\$gameVariables\.value\((\d+)\)$/)))
    return { txt: `${vr(+m[1])} ${m[2] === '<=' ? '≤' : '≥'} ${vr(+m[3])}` };
  if ((m = s.match(/^!\$gameParty\.hasItem\(\$data(Items|Weapons|Armors)\[(\d+)\](?:, true)?\)$/)))
    return { txt: 'Gruppe hat ', ref: ref({ Items: 0, Weapons: 1, Armors: 2 }[m[1]], +m[2]), nach: ' noch nicht' };
  if ((m = s.match(/^!\$gameActors\.actor\((\d+)\)\.isLearnedSkill\((\d+)\)$/)))
    return { txt: `${actors[+m[1]]?.name} kann ${skills[+m[2]]?.name} noch nicht` };
  if (s === 'WeltNahtlos.isWorldMap($gameMap.mapId())') return { txt: 'Gruppe ist draußen in der Welt' };
  if (s === `WeltNahtlos.worldPos().y >= ${ROWS * K / 2}`) return { txt: 'Gruppe ist in der Südhälfte der Welt' };
  if (s === 'DataManager.isAnySavefileExists()') return { txt: 'schon ein Spielstand vorhanden ist' };   // Prolog: Frage vor dem Vorspann
  return { txt: `Skript: ${s}` };
}

// Das Skript „Ziel“ (Allgemeines Ereignis 3, erzeugt in world/story_anfang_db.mjs) waehlt Ziel und Tipp, die der Spieler auf der Weltkarte liest.
// Die Texte stehen dort nur im Skript: Hier wird aus jedem Fall eine Bedingung mit Nachricht. Andere Skripte ergeben keine Zeilen.
function zielZeilen(s, ind) {
  const siegel = s.match(/var N = (\[\[.+?\]\]), n = ''/), rest = s.split('var z = "", t = "";')[1] || '';
  const faelle = [...rest.matchAll(/if \((.+?)\) \{ z = (.+?); t = (?:s\((\d+)\) \? (".+?") : )?(.+?); \}/g)];   // Bedingung, Ziel, [Schalter, Tipp wenn an,] Tipp
  if (!siegel || !faelle.length) return [];
  const bed = c => c.split(' && ').map(b => {
    let m;
    if ((m = b.match(/^(!?)s\((\d+)\)$/))) return `${sw(m[2])} ist ${m[1] ? 'aus' : 'an'}`;
    if ((m = b.match(/^(?:v\((\d+)\)|k)(>=|==)(\d+)$/))) return `${vr(m[1] || 1)} ${m[2] === '>=' ? '≥' : '='} ${m[3]}`;   // k = Zahl der Siegel, steht auch in Variable 1
    return `Skript: ${b}`;
  }).join(' und ');
  const wert = x => x.match(/"(?:[^"\\]|\\.)*"|[^\s+]+/g).map(t => t[0] === '"' ? JSON.parse(t) : t === 'k' ? '\\V[1]' : t === 'n' ? '[nächstes Siegel]' : t.replace(/^v\((\d+)\)$/, '\\V[$1]')).join('');
  const sagt = (n, ...lines) => [n, 'msg', { who: null, lines, face: null }], ziel = x => '\\C[6]Ziel:\\C[0] ' + wert(x), tipp = x => '\\C[6]Tipp:\\C[0] ' + wert(x);
  const out = [[ind, 'act', 'Der erste passende Fall gilt:']];
  for (const [, c, z, an, tAn, t] of faelle) {
    out.push(c === 'true' ? [ind, 'else', 'Sonst'] : [ind, 'if', { txt: bed(c) }]);
    if (an) out.push(sagt(ind + 1, ziel(z)), [ind + 1, 'if', { txt: `${sw(an)} ist an` }], sagt(ind + 2, tipp(tAn)), [ind + 1, 'else', 'Sonst'], sagt(ind + 2, tipp(t)));
    else out.push(sagt(ind + 1, ziel(z), tipp(t)));
  }
  out.push([ind, 'act', '[nächstes Siegel] ist das erste dieser Liste, das noch fehlt:'], sagt(ind + 1, ...JSON.parse(siegel[1]).map(x => x[1])));
  return out;
}

function condText(p, ctx) {
  switch (p[0]) {
    case 0: return { txt: `${sw(p[1])} ist ${p[2] === 0 ? 'an' : 'aus'}` };
    case 1: { const ops = ['=', '≥', '≤', '>', '<', '≠']; return { txt: `${vr(p[1])} ${ops[p[4]]} ${p[2] === 0 ? p[3] : 'Variable ' + p[3]}` }; }
    case 2: return { txt: `Selbstschalter ${p[1]} ist ${p[2] === 0 ? 'an' : 'aus'}` };
    case 3: return { txt: `Timer ${p[2] === 0 ? '≥' : '≤'} ${p[1]} s` };
    case 4: { const a = actors[p[1]]?.name; const what = ['ist in der Gruppe', 'heißt ' + p[3], 'hat Klasse ' + classes[p[3]]?.name, 'kann ' + skills[p[3]]?.name,
      'trägt ' + weapons[p[3]]?.name, 'trägt ' + armors[p[3]]?.name, 'hat Zustand ' + states[p[3]]?.name][p[2]]; return { txt: `${a} ${what}` }; }
    case 5: return { txt: `${enemyTxt(ctx, p[1])} ${p[2] === 0 ? 'ist erschienen und lebt' : 'hat Zustand ' + states[p[3]]?.name}` };   // nur im Kampf
    case 6: return { txt: `Spielfigur schaut nach ${{ 2: 'unten', 4: 'links', 6: 'rechts', 8: 'oben' }[p[2]]}` };
    case 7: return { txt: `Gold ${['≥', '≤', '<'][p[2]]} ${p[1]}` };
    case 8: return { txt: 'Gruppe hat ', ref: ref(0, p[1]) };
    case 9: return { txt: 'Gruppe hat ', ref: ref(1, p[1]) };
    case 10: return { txt: 'Gruppe hat ', ref: ref(2, p[1]) };
    case 11: return { txt: `Taste ${p[1]} gedrückt` };
    case 12: return scriptText(p[1]);
    case 13: return { txt: `Fahrzeug ${['Boot', 'Schiff', 'Luftschiff'][p[1]]} wird gesteuert` };
    default: return { txt: 'Bedingung ' + JSON.stringify(p) };
  }
}

function pageCond(c) {
  const out = [];
  if (c.switch1Valid) out.push(sw(c.switch1Id) + ' an');
  if (c.switch2Valid) out.push(sw(c.switch2Id) + ' an');
  if (c.variableValid) out.push(`${vr(c.variableId)} ≥ ${c.variableValue}`);
  if (c.selfSwitchValid) out.push(`Selbstschalter ${c.selfSwitchCh} an`);
  if (c.itemValid) out.push(`Gruppe hat ${items[c.itemId]?.name}`);
  if (c.actorValid) out.push(`${actors[c.actorId]?.name} in der Gruppe`);
  return out;
}

function troopInfo(id) {
  const t = troops[id];
  return { id, n: t ? t.name : '?', m: t ? t.members.map(x => x.enemyId) : [] };
}

// Bedingung einer Kampfseite (Truppe), wie Game_Troop.meetsConditions: alle gesetzten Teile muessen gelten
function troopPageCond(c, t) {
  const out = [];
  if (c.turnEnding) out.push('am Ende einer Runde');
  if (c.turnValid) {
    if (c.turnB === 0) out.push(c.turnA === 0 ? 'zu Beginn des Kampfes' : `in Runde ${c.turnA}`);
    else { let n = Math.max(1, c.turnA); while (n % c.turnB !== c.turnA % c.turnB) n++; out.push(`in Runde ${n} und danach alle ${c.turnB} Runden`); }
  }
  if (c.enemyValid) out.push(`${enemyTxt({ troop: t }, c.enemyIndex)} hat höchstens ${c.enemyHp} % LP`);
  if (c.actorValid) out.push(`${actors[c.actorId]?.name} hat höchstens ${c.actorHp} % LP`);
  if (c.switchValid) out.push(sw(c.switchId) + ' an');
  return out;
}
const SPAN = ['einmal im Kampf', 'einmal je Runde', 'immer wieder, solange die Bedingung gilt'];
// Kampfereignisse einer Truppe: jede Seite mit Befehlen (Gespraeche, Auswahl, Kampfbefehle)
function troopEvents(t) {
  const out = [];
  t.pages.forEach((pg, i) => {
    if (!pg.list.some(c => c.code !== 0)) return;
    const o = { p: i + 1, cond: troopPageCond(pg.conditions, t), span: SPAN[pg.span] || '', lines: translate(pg.list, { troop: t }, newSum()) };
    if (!o.cond.length) o.nie = true;   // ohne Bedingung startet der RPG Maker die Seite nie
    out.push(o);
  });
  return out;
}

// Befehlsliste -> Zeilen [einrueckung, typ, inhalt]; dazu Zusammenfassung (Geschenke, Laden, Kaempfe, Wege)
function translate(list, ctx, sum) {
  const out = [];
  for (let i = 0; i < list.length; i++) {
    const c = list[i], p = c.parameters, ind = c.indent;
    switch (c.code) {
      case 0: case 404: case 412: case 413: case 604: break;
      case 101: {
        const lines = [];
        while (list[i + 1] && list[i + 1].code === 401) lines.push(list[++i].parameters[0]);
        let who = null, m;
        // Sprecherzeile „\C[n]Name:\C[0]“ wird zum Kopf der Nachricht (Farbe 31: Morvak und „???“).
        // Nur Farbe 6 (Bewohner und Gefaehrten) zaehlt fuer den Titel des Ereignisses.
        if (lines.length && (m = lines[0].match(/^\\C\[(\d+)\](.+?):\\C\[0\]$/))) { who = m[2]; lines.shift(); }
        out.push([ind, 'msg', { who, lines, face: p[0] ? p[0] + ':' + p[1] : null }]);
        if (who && m[1] === '6') sum.who.add(who);
        break;
      }
      case 105: {   // Lauftext (v0.2: Vorspann im Traum, Abspann beim Fest)
        const lines = [];
        while (list[i + 1] && list[i + 1].code === 405) lines.push(list[++i].parameters[0]);
        out.push([ind, 'msg', { who: 'Lauftext', lines, face: null }]);
        break;
      }
      case 405: case 505: break;   // Lauftext-Zeile ohne Kopf; Schritte einer Bewegungsroute (stehen schon unter 205)
      case 102: out.push([ind, 'choice', p[0]]); break;
      case 402: out.push([ind, 'when', `Wahl „${p[1]}“`]); break;
      case 403: out.push([ind, 'when', 'Bei Abbruch']); break;
      case 111: { const ct = condText(p, ctx); out.push([ind, 'if', ct]); if (ct.ref && !ct.nach) sum.needs.push(ct.ref); break; }
      case 411: out.push([ind, 'else', 'Sonst']); break;
      case 112: out.push([ind, 'flow', 'Schleife']); break;
      case 113: out.push([ind, 'flow', 'Schleife verlassen']); break;
      case 115: out.push([ind, 'flow', ctx.szene ? 'Szene endet hier' : 'Ereignis beenden']); break;   // im Allgemeinen Ereignis endet nur dieses
      case 117: out.push(belegt(commons[p[0]]) ? [ind, 'szene', p[0]] : [ind, 'act', `Allgemeines Ereignis „${commons[p[0]]?.name || p[0]}“`]); break;
      case 118: out.push([ind, 'flow', `Sprungmarke ${p[0]}`]); break;
      case 119: out.push([ind, 'flow', `Springe zu ${p[0]}`]); break;
      case 121: out.push([ind, 'flag', p[0] === p[1] ? `${sw(p[0])} ${p[2] === 0 ? 'an' : 'aus'}` : `Schalter ${p[0]}–${p[1]} ${p[2] === 0 ? 'an' : 'aus'}`]); break;
      case 122: {
        const op = ['=', '+=', '−=', '×=', '÷=', '%='][p[2]];
        const val = p[3] === 0 ? p[4] : p[3] === 1 ? 'Variable ' + p[4] : p[3] === 2 ? `Zufall ${p[4]}–${p[5]}` : p[3] === 4 ? 'Skript ' + p[4] : 'Spielwert';
        out.push([ind, 'flag', `${vr(p[0])} ${op} ${val}`]);
        if (p[0] === 2 && p[2] === 1) sum.secret = true;
        break;
      }
      case 123: out.push([ind, 'flag', `Selbstschalter ${p[0]} ${p[1] === 0 ? 'an' : 'aus'}`]); break;
      case 124: out.push([ind, 'flag', 'Timer']); break;
      case 125: {
        const v = opVal(p[1], p[2]);
        out.push([ind, p[0] === 0 ? 'give' : 'take', { txt: `${v} Gold` }]);
        (p[0] === 0 ? sum.gives : sum.takes).push({ n: `${v} Gold`, gold: typeof v === 'number' ? v : 0 });
        break;
      }
      case 126: case 127: case 128: {
        const t = c.code - 126, v = opVal(p[2], p[3]), r = ref(t, p[0]);
        out.push([ind, p[1] === 0 ? 'give' : 'take', { txt: `${v}× `, ref: r }]);
        (p[1] === 0 ? sum.gives : sum.takes).push({ ...r, q: v });
        break;
      }
      case 129: out.push([ind, 'act', `${actors[p[0]]?.name} ${p[1] === 0 ? 'schließt sich der Gruppe an' : 'verlässt die Gruppe'}`]); if (p[1] === 0) sum.recruit = actors[p[0]]?.name; break;
      case 132: out.push([ind, 'sound', `Kampfmusik: ${p[0].name}`]); break;
      case 133: out.push([ind, 'sound', `Siegesmusik: ${p[0].name}`]); break;
      case 134: case 135: case 136: case 137: out.push([ind, 'flag', ['Speichern', 'Menü', 'Zufallskämpfe', 'Formation'][c.code - 134] + (p[0] === 0 ? ' gesperrt' : ' erlaubt')]); break;
      case 201: {
        const mid = p[0] === 0 ? p[1] : null;
        if (mid == null) { out.push([ind, 'go', { txt: 'Ortswechsel (Variablen)' }]); break; }
        const to = isWorld(mid) ? { map: 0, ...toWorld(mid, p[2], p[3]) } : { map: mid, x: p[2], y: p[3] };
        out.push([ind, 'go', { txt: isWorld(mid) ? `In die Welt (${to.x}, ${to.y})` : `Nach „${mapName(mid)}“`, to }]);
        sum.to = sum.to || to;
        break;
      }
      case 202: {
        const v = ['Boot', 'Schiff „Seeschwalbe“', 'Luftschiff'][p[0]];
        const to = p[1] === 0 && isWorld(p[2]) ? { map: 0, ...toWorld(p[2], p[3], p[4]) } : null;
        out.push([ind, 'act', { txt: `${v} wird bereitgestellt${to ? ` bei (${to.x}, ${to.y})` : ''}`, to }]);
        if (to) sum.vehicle = to;
        break;
      }
      case 203: out.push([ind, 'move', 'Ereignis wird versetzt']); break;
      case 204: out.push([ind, 'move', 'Kamera scrollt']); break;
      case 205: out.push([ind, 'move', 'Bewegungsroute']); break;
      case 206: out.push([ind, 'move', 'Fahrzeug betreten/verlassen']); break;
      case 211: out.push([ind, 'flag', 'Durchsichtig ' + (p[0] === 0 ? 'an' : 'aus')]); break;
      case 212: out.push([ind, 'fx', 'Animation']); break;
      case 213: out.push([ind, 'fx', 'Sprechblase']); break;
      case 214: out.push([ind, 'flag', 'Ereignis verschwindet']); break;
      case 216: case 217: out.push([ind, 'flag', 'Gruppe/Begleiter']); break;
      case 221: out.push([ind, 'fx', 'Bild ausblenden']); break;
      case 222: out.push([ind, 'fx', 'Bild einblenden']); break;
      case 223: case 224: case 225: case 236: out.push([ind, 'fx', 'Bildeffekt']); break;
      case 230: out.push([ind, 'fx', `Warten ${p[0]} Bilder`]); break;
      case 231: case 232: case 233: case 234: case 235: out.push([ind, 'fx', 'Bild anzeigen/ändern']); break;
      case 241: out.push([ind, 'sound', `Musik: ${p[0].name || '(aus)'}`]); break;
      case 242: out.push([ind, 'sound', 'Musik ausblenden']); break;
      case 243: case 244: out.push([ind, 'sound', 'Musik merken/fortsetzen']); break;
      case 245: out.push([ind, 'sound', `Hintergrundgeräusch: ${p[0].name}`]); break;
      case 246: out.push([ind, 'sound', 'Hintergrundgeräusch aus']); break;
      case 249: out.push([ind, 'sound', `Jingle: ${p[0].name}`]); break;
      case 250: out.push([ind, 'sound', `Geräusch: ${p[0].name}`]); break;
      case 251: out.push([ind, 'sound', 'Geräusche stoppen']); break;
      case 301: {
        const t = p[0] === 0 ? troopInfo(p[1]) : null;
        out.push([ind, 'battle', { t, esc: p[2], lose: p[3] }]);
        if (t) sum.battles.push(t.id);
        break;
      }
      case 601: out.push([ind, 'when', 'Bei Sieg']); break;
      case 602: out.push([ind, 'when', 'Bei Flucht']); break;
      case 603: out.push([ind, 'when', 'Bei Niederlage']); break;
      case 302: {
        const goods = [p];
        while (list[i + 1] && list[i + 1].code === 605) goods.push(list[++i].parameters);
        const g = goods.map(q => {
          const r = ref(q[0], q[1]), db = [items, weapons, armors][q[0]][q[1]];
          return { ...r, price: q[2] === 0 ? db?.price : q[3] };
        });
        out.push([ind, 'shop', { goods: g, buyOnly: p[4] }]);
        sum.shop = (sum.shop || []).concat(g);
        break;
      }
      case 303: out.push([ind, 'act', 'Namen eingeben']); break;
      case 311: out.push([ind, 'act', `LP ${p[2] === 0 ? '+' : '−'}${p[4]}`]); break;
      case 312: out.push([ind, 'act', `MP ${p[2] === 0 ? '+' : '−'}${p[4]}`]); break;
      case 313: out.push([ind, 'act', `Zustand ${states[p[3]]?.name} ${p[2] === 0 ? 'hinzu' : 'entfernt'}`]); break;
      case 314: out.push([ind, 'act', 'Ganze Gruppe wird vollständig geheilt']); sum.heal = true; break;
      case 315: out.push([ind, 'give', { txt: `${p[2] === 0 ? '+' : '−'}${opVal(p[3], p[4])} Erfahrung${p[0] === 0 && p[1] === 0 ? ' für alle' : ''}` }]); sum.gives.push({ n: `${opVal(p[3], p[4])} Erfahrung` }); break;
      case 316: out.push([ind, 'give', { txt: `${p[2] === 0 ? '+' : '−'}${opVal(p[3], p[4])} Stufe(n)` }]); break;
      case 317: case 318: case 319: case 320: case 321: case 322: case 324: case 325: out.push([ind, 'act', 'Figur wird verändert']); break;
      case 326: out.push([ind, 'act', `TP ${p[2] === 0 ? '+' : '−'}${opVal(p[3], p[4])}`]); break;
      // Kampfbefehle (Kampfereignisse der Truppen): Gegner = Mitglieder der Truppe, siehe enemyTxt
      case 331: case 332: case 342: {
        const was = { 331: 'LP', 332: 'MP', 342: 'TP' }[c.code];
        out.push([ind, 'act', `${enemyTxt(ctx, p[0])}: ${was} ${p[1] === 0 ? '+' : '−'}${opVal(p[2], p[3])}${c.code === 331 && p[4] ? ' (kann daran sterben)' : ''}`]);
        break;
      }
      case 333: out.push([ind, 'act', `${enemyTxt(ctx, p[0])}: Zustand ${states[p[2]]?.name} ${p[1] === 0 ? 'hinzu' : 'entfernt'}`]); break;
      case 334: out.push([ind, 'act', `${enemyTxt(ctx, p[0])} ${p[0] < 0 ? 'werden' : 'wird'} vollständig geheilt`]); break;
      case 335: out.push([ind, 'act', `${enemyTxt(ctx, p[0])} ${p[0] < 0 ? 'erscheinen' : 'erscheint'}`]); break;
      case 336: out.push([ind, 'act', `${enemyTxt(ctx, p[0])} ${p[0] < 0 ? 'verwandeln' : 'verwandelt'} sich in ${enemies[p[1]]?.name}`]); break;
      case 337: out.push([ind, 'fx', `Kampfanimation auf ${p[2] ? 'alle Gegner' : enemyTxt(ctx, p[0])}`]); break;
      case 339: {
        const wer = p[0] === 0 ? enemyTxt(ctx, p[1]) : actors[p[1]]?.name, ziel = p[3] === -2 ? 'letztes Ziel' : p[3] === -1 ? 'zufälliges Ziel' : `Ziel ${p[3] + 1}`;
        out.push([ind, 'act', `${wer} ${p[0] === 0 && p[1] < 0 ? 'setzen' : 'setzt'} sofort „${skills[p[2]]?.name || 'Fähigkeit ' + p[2]}“ ein (${ziel})`]);
        break;
      }
      case 340: out.push([ind, 'act', 'Kampf wird abgebrochen']); break;
      case 351: out.push([ind, 'act', 'Menü öffnen']); break;
      case 352: out.push([ind, 'act', 'Speichern']); sum.save = true; break;
      case 353: out.push([ind, 'act', 'Spiel vorbei']); break;
      case 354: out.push([ind, 'act', 'Zurück zum Titelbild']); break;
      case 355: {
        let s = p[0];
        while (list[i + 1] && list[i + 1].code === 655) s += '\n' + list[++i].parameters[0];
        out.push([ind, 'script', s], ...zielZeilen(s, ind));
        break;
      }
      case 356: out.push([ind, 'script', 'Plugin-Befehl: ' + p[0]]); break;
      case 108: { let s = p[0]; while (list[i + 1] && list[i + 1].code === 408) s += '\n' + list[++i].parameters[0]; out.push([ind, 'note', s]); break; }
      default: unknown.add(c.code); out.push([ind, 'flag', 'Befehl ' + c.code]);
    }
  }
  return out;
}

function imageOf(page) {
  const im = page.image;
  return im.tileId > 0 ? { tile: im.tileId } : im.characterName ? { ch: im.characterName, i: im.characterIndex, d: im.direction, p: im.pattern } : null;
}

// Startseite wie im Spiel (Spielbeginn: alles aus, nur Jorin dabei)
function startPageIndex(ev) {
  for (let i = ev.pages.length - 1; i >= 0; i--) {
    const c = ev.pages[i].conditions;
    if (c.switch1Valid || c.switch2Valid || c.selfSwitchValid || c.itemValid) continue;
    if (c.variableValid && !(0 >= c.variableValue)) continue;
    if (c.actorValid && c.actorId !== 1) continue;
    return i;
  }
  return -1;
}

const TRIG = ['Ansprechen', 'Berühren (Spieler)', 'Berühren (Ereignis)', 'Automatisch', 'Parallel'];

function classify(ev, sum, mapId) {
  const n = ev.name;
  const anyImg = ev.pages.map(imageOf).find(Boolean);
  if (/^Gegner/.test(n)) return 'enemy';
  if (/Boss$/.test(n)) return 'boss';
  if (/^Truhe/.test(n) || anyImg?.ch === '!Chest') return 'chest';
  if (/^Heilkristall/.test(n)) return 'crystal';
  if (ev.pages.some(p => (p.trigger === 3 || p.trigger === 4) && p.list.some(c => c.code === 121 && c.parameters[0] <= 30 && 30 <= c.parameters[1] && c.parameters[2] === 0))) return 'auto';   // Zwischensequenz (Szenenschalter SW 30 an)
  if (sum.to) {
    if (sum.to.map >= 300) return 'dungeon';
    if (sum.to.map === 0 && !isWorld(mapId)) return 'exit';
    if (sum.to.map > 25) return 'door';
  }
  if (/^Fund/.test(n)) return 'find';
  if (/^Tier/.test(n)) return 'animal';
  if (/^Schild/.test(n)) return 'sign';
  if (/^Gedenkstein/.test(n)) return 'stone';
  if (/^Gräber/.test(n)) return 'grave';
  if (/^Reisender/.test(n)) return 'traveler';
  if (sum.recruit) return 'recruit';
  if (sum.shop) return 'shop';
  if (sum.heal && sum.takes.some(t => t.gold)) return 'inn';
  if (sum.heal) return 'healer';
  if (sum.needs.length && sum.takes.length) return 'quest';
  if (sum.vehicle) return 'ship';
  if (/^Untersuchen:/.test(n)) return 'object';          // Innenraeume v0.2: untersuchbare Moebel, kein Bewohner
  // Kulisse ohne Befehle (v0.2 Geschichte: Fackeln und Irrlichter im Traum, Laternen beim Fest): nur Objektbilder (!) oder Kacheln, keine Figur
  if (anyImg && ev.pages.every(p => !p.list.some(c => c.code !== 0)) &&
      !ev.pages.some(p => p.image.characterName && !/^[!$]*!/.test(p.image.characterName))) return 'object';
  if (anyImg) return 'npc';
  if (ev.pages.some(p => p.trigger === 3 || p.trigger === 4)) return 'auto';
  return 'object';
}

function convertEvent(ev, mapId) {
  const sum = newSum();
  const pages = ev.pages.map((pg, i) => ({
    cond: pageCond(pg.conditions), trig: TRIG[pg.trigger], img: imageOf(pg), prio: pg.priorityType,
    move: ['steht', 'zufällig', 'folgt dir', 'eigene Route'][pg.moveType], lines: translate(pg.list, { mapId }, sum),
  }));
  const k = classify(ev, sum, mapId);
  const o = { id: ev.id, n: ev.name, k, x: ev.x, y: ev.y, start: startPageIndex(ev), pages };
  if (ev.note) o.note = ev.note;
  if (sum.who.size) o.who = [...sum.who];
  if (sum.gives.length) o.gives = sum.gives;
  if (sum.takes.length) o.takes = sum.takes;
  if (sum.needs.length) o.needs = sum.needs.filter((r, i, a) => a.findIndex(q => q.r === r.r) === i);   // jeder Gegenstand nur einmal
  if (sum.battles.length) o.battles = [...new Set(sum.battles)];
  if (sum.shop) o.shop = sum.shop;
  if (sum.to) o.to = sum.to;
  if (sum.heal) o.heal = true;
  if (sum.save) o.save = true;
  if (sum.recruit) o.recruit = sum.recruit;
  if (sum.secret) o.secret = true;
  if (sum.vehicle) o.vehicle = sum.vehicle;
  return o;
}

// ---------- Welt ----------
const worldEvents = [];
for (let id = 1; id <= COLS * ROWS; id++) {
  for (const ev of maps[id].events) {
    if (!ev || ev.x < R || ev.x >= R + K || ev.y < R || ev.y >= R + K) continue; // nur Kern, Rand gehoert der Nachbarkarte
    const o = convertEvent(ev, id);
    Object.assign(o, toWorld(id, ev.x, ev.y), { src: id, sx: ev.x, sy: ev.y });
    worldEvents.push(o);
  }
}

// ---------- Orte: Tueren je Ort, daraus der Ausschnitt ----------
const towns = {};
for (const e of worldEvents) if (e.k === 'door') {
  const town = mapName(e.to.map).split(':')[0].trim();
  (towns[town] = towns[town] || { name: town, doors: [] }).doors.push(e);
}
const PAD = 9;
for (const t of Object.values(towns)) {
  const xs = t.doors.map(d => d.x), ys = t.doors.map(d => d.y);
  t.box = { x: Math.min(...xs) - PAD - 4, y: Math.min(...ys) - PAD - 8, w: 0, h: 0 };
  t.box.w = Math.max(...xs) + PAD + 4 - t.box.x + 1; t.box.h = Math.max(...ys) + PAD + 2 - t.box.y + 1;
}
// Ereignisse im Ausschnitt dem Ort zuordnen, dann Ausschnitt um alle Ortsereignisse erweitern
for (const e of worldEvents) for (const t of Object.values(towns)) {
  const b = t.box;
  if (e.k !== 'enemy' && e.x >= b.x && e.x < b.x + b.w && e.y >= b.y && e.y < b.y + b.h) e.town = t.name;
}
const townList = Object.values(towns).map(t => ({ name: t.name, box: t.box,
  houses: t.doors.map(d => d.to.map).filter((v, i, a) => a.indexOf(v) === i) }));

// ---------- Innenraeume und Dungeons ----------
const subMaps = {};
for (const inf of infos) {
  if (!inf || isWorld(inf.id)) continue;
  const m = maps[inf.id];
  const [town, house] = inf.name.includes(':') ? inf.name.split(':').map(s => s.trim()) : [null, inf.name];
  subMaps[inf.id] = {
    id: inf.id, name: house, full: inf.name, town, kind: /<Prolog>/.test(m.note || '') ? 'traum' : inf.id >= 300 ? 'dungeon' : 'interior', w: m.width, h: m.height,
    ts: tilesets[m.tilesetId]?.name, bgm: m.autoplayBgm ? m.bgm.name : null, bgs: m.autoplayBgs ? m.bgs.name : null,
    display: m.displayName, enc: m.encounterList.map(x => x.troopId),
    events: m.events.filter(Boolean).filter(ev => !/^Deko:/.test(ev.name)).map(ev => convertEvent(ev, inf.id)),   // Deko (Licht, Feuer): kein Marker
  };
}
// Eingaenge: von wo aus der Welt fuehrt der Weg in jede Karte
for (const e of worldEvents) if (e.to && e.to.map > 25 && subMaps[e.to.map]) (subMaps[e.to.map].entries = subMaps[e.to.map].entries || []).push({ map: 0, x: e.x, y: e.y });
for (const sm of Object.values(subMaps)) for (const e of sm.events) if (e.to && e.to.map > 25 && subMaps[e.to.map] && e.to.map !== sm.id)
  (subMaps[e.to.map].entries = subMaps[e.to.map].entries || []).push({ map: sm.id, x: e.x, y: e.y });

// ---------- Datenbank (nur was die Karte braucht, aber vollstaendig) ----------
const pick = (arr, f) => Object.fromEntries(arr.filter(Boolean).filter(x => x.name).map(x => [x.id, f(x)]));
const params = ['LP', 'MP', 'Angriff', 'Abwehr', 'Magie', 'Magieabwehr', 'Tempo', 'Glück'];
const db = {
  i: pick(items, x => { const o = { n: x.name, d: x.description, p: x.price, c: x.consumable, icon: x.iconIndex }, ce = ceVon(x); if (ce.length) o.ce = ce; return o; }),
  w: pick(weapons, x => ({ n: x.name, d: x.description, p: x.price, par: x.params, icon: x.iconIndex, t: sys.weaponTypes[x.wtypeId] })),
  a: pick(armors, x => ({ n: x.name, d: x.description, p: x.price, par: x.params, icon: x.iconIndex, t: sys.armorTypes[x.atypeId], slot: sys.equipTypes[x.etypeId] })),
  e: pick(enemies, x => ({ n: x.name, par: x.params, exp: x.exp, gold: x.gold, img: x.battlerName,
    drops: x.dropItems.filter(d => d.kind > 0).map(d => ({ r: kindKey[d.kind - 1] + d.dataId, n: goodsName(d.kind - 1, d.dataId), ch: d.denominator })) })),
  t: pick(troops, x => { const o = { n: x.name, m: x.members.map(m => m.enemyId) }, ev = troopEvents(x); if (ev.length) o.ev = ev; return o; }),
  // Techniken, die ein Allgemeines Ereignis ausloesen (Stehlen), und wer sie auf welcher Stufe lernt
  s: Object.fromEntries(skills.filter(x => x && ceVon(x).length).map(x => [x.id, { n: x.name, d: x.description, ce: ceVon(x),
    von: actors.filter(Boolean).flatMap(a => classes[a.classId].learnings.filter(l => l.skillId === x.id).map(l => ({ n: a.name, lv: l.level }))) }])),
  actors: pick(actors, x => ({ n: x.name, cls: classes[x.classId]?.name, lv: x.initialLevel, face: x.faceName })),
  params, switches: sys.switches, variables: sys.variables,
  common: Object.fromEntries(commons.filter(belegt).map(x => [x.id, { n: x.name || 'Nr. ' + x.id, trig: x.trigger, ...(x.trigger ? { sw: sw(x.switchId) } : {}),
    lines: translate(x.list, { szene: true }, newSum()) }])),
};

const ws = require('../world/teststart.cjs').weltStart(), start = { ...toWorld(ws.mapId, ws.x, ws.y) };   // Weltstart (v0.2: Notiz der Startkarte, Start im Traum)
const out = { title: sys.gameTitle, start, world: { w: COLS * K, h: ROWS * K, K }, towns: townList, worldEvents, maps: subMaps, db };
const file = (require.main === module && process.argv[2]) || path.join(CACHE, 'data.json');
fs.mkdirSync(path.dirname(file), { recursive: true });
fs.writeFileSync(file, JSON.stringify(out));
const cnt = {}; for (const e of worldEvents) cnt[e.k] = (cnt[e.k] || 0) + 1;
console.log('Welt-Ereignisse:', worldEvents.length, JSON.stringify(cnt));
console.log('Orte:', townList.map(t => `${t.name} ${t.box.w}x${t.box.h} (${t.houses.length} Häuser)`).join(' | '));
console.log('Karten:', Object.keys(subMaps).length, 'Datei', file, (fs.statSync(file).size / 1e6).toFixed(2), 'MB');
if (unknown.size && require.main === module) console.log('Unbekannte Befehle:', [...unknown].join(','));
module.exports = out;
