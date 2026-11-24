// Inhalte ausserhalb der Doerfer: Dungeon-Eingaenge + Dungeon-Karten, Bosse, Siegel, Schiff, Schaetze, Gedenksteine.
import fs from 'fs';
import path from 'path';
import { A, B, C, rng, emptyMap, PROJ } from './lib.mjs';
import * as E from './events.mjs';
import { genCave } from './dungeons.mjs';
import { chunkPos } from './towns.mjs';
import { SW, VAR, IT, WP, AR, TR } from './ids.mjs';
import { makePass, bfsReach, loadFlags } from './reach.mjs';
import { MW, MH, R, K } from './worldgen.mjs';
import { placePOIs } from './pois.mjs';
import { enemyEvent, troopsFor, scatter } from './enemies.mjs';

const TRP = JSON.parse(fs.readFileSync(new URL('./troops.json', import.meta.url), 'utf8'));
const enc = keys => keys.flatMap(k => TRP[k]).map(t => ({ regionSet: [], troopId: t, weight: 5 }));
const BOSSIMG = { bienen: { name: 'Monster', index: 0 }, wurzel: { name: 'Monster', index: 2 }, mine: { name: 'Monster', index: 3 }, grab: { name: 'Evil', index: 6 },
  tempel: { name: 'Monster', index: 1 }, grotte: { name: 'Monster', index: 4 }, insel: { name: 'Monster', index: 1 }, turm: { name: 'Evil', index: 5 } };

export const DUNGEONS = [
  { key: 'bienen', name: 'Bienenhöhle', theme: 'erde', W: 48, H: 38, rooms: 2, enc: ['bienen'], troop: TR.bienenBoss, sw: SW.bienenBoss, bgm: 'Dungeon1',
    reward: [E.item(IT.honig), E.gold(300)], rewardText: ['\\C[3]Königshonig\\C[0] und \\C[3]300 Gold\\C[0] erhalten!'],
    after: ['Um die Königin hingen graue Fäden,', 'wie Spinnweben aus Rauch.', 'Das kam aus dem Schattenland …', 'Die Älteste in Lindenfeld sollte das erfahren.'],
    chests: [{ item: IT.heiltrank, n: 2 }, { gold: 120 }, { armor: AR.lederkappe }, { item: IT.gegengift, n: 3 }] },
  { key: 'wurzel', name: 'Wurzelruine', theme: 'moos', W: 60, H: 46, rooms: 3, enc: ['wurzel'], troop: TR.wurzelBoss, sw: SW.wurzelBoss, bgm: 'Dungeon2',
    reward: [E.item(IT.siegelWald)], rewardText: ['Das \\C[3]Waldsiegel\\C[0] erhalten!'], after: ['Der Wurzelgeist zerfällt zu Laub.', 'Zwischen den Wurzeln leuchtet ein grüner Stein.'],
    chests: [{ item: IT.manatrank, n: 2 }, { weapon: WP.kristallstab }, { gold: 400 }, { item: IT.phoenix }, { armor: AR.zauberhut }] },
  { key: 'mine', name: 'Alte Zwergenmine', theme: 'fels', W: 64, H: 48, rooms: 3, enc: ['hoehle', 'berg'], troop: TR.mineBoss, sw: SW.mineBoss, bgm: 'Dungeon3',
    reward: [E.item(IT.siegelBerg)], rewardText: ['Das \\C[3]Bergsiegel\\C[0] erhalten!'], after: ['Der Steinriese bricht auseinander.', 'In seiner Brust steckte ein grauer Stein.'],
    chests: [{ weapon: WP.eisenfaust }, { armor: AR.eisenhelm }, { gold: 700 }, { item: IT.grHeiltrank, n: 2 }, { armor: AR.kettenhemd }] },
  { key: 'grab', name: 'Sonnengrab', theme: 'sand', W: 60, H: 46, rooms: 4, enc: ['gruft'], troop: TR.grabBoss, sw: SW.grabBoss, bgm: 'Dungeon1',
    reward: [E.item(IT.siegelSand), E.armor(AR.sonnenamulett)], rewardText: ['Das \\C[3]Sandsiegel\\C[0] und ein \\C[3]Sonnenamulett\\C[0] erhalten!'], after: ['Die Wächterin sinkt in den Sand zurück.', 'Auf dem Sarkophag liegt ein goldener Stein.'],
    chests: [{ weapon: WP.krummdolch }, { gold: 900 }, { item: IT.elixier }, { armor: AR.windstiefel }, { item: IT.grHeiltrank, n: 3 }] },
  { key: 'tempel', name: 'Versunkener Tempel', theme: 'see', W: 60, H: 46, rooms: 3, enc: ['sumpf'], troop: TR.tempelBoss, sw: SW.tempelBoss, bgm: 'Dungeon2',
    reward: [E.item(IT.siegelMoor)], rewardText: ['Das \\C[3]Moorsiegel\\C[0] erhalten!'], after: ['Die Hydra versinkt im schwarzen Wasser.', 'Am Ufer bleibt ein dunkler Stein zurück.'],
    chests: [{ weapon: WP.muschelstab }, { item: IT.gegengift, n: 5 }, { gold: 800 }, { armor: AR.magierrobe }, { item: IT.phoenix, n: 2 }] },
  { key: 'grotte', name: 'Eisgrotte', theme: 'eis', W: 62, H: 46, rooms: 3, enc: ['schnee'], troop: TR.grotteBoss, sw: SW.grotteBoss, bgm: 'Dungeon3',
    reward: [E.item(IT.siegelFrost), E.armor(AR.frostmantel)], rewardText: ['Das \\C[3]Frostsiegel\\C[0] und einen \\C[3]Frostmantel\\C[0] erhalten!'], after: ['Der Drache erstarrt zu Eis und zerspringt.', 'Ein blauer Stein glitzert in den Scherben.'],
    chests: [{ weapon: WP.stahlschwert }, { armor: AR.eisenschild }, { gold: 1200 }, { item: IT.elixier }, { armor: AR.lebensamulett }] },
  { key: 'insel', name: 'Gezeitengrotte', theme: 'see', W: 50, H: 40, rooms: 2, enc: ['strand'], troop: TR.inselBoss, sw: SW.inselBoss, bgm: 'Dungeon2', island: true,
    reward: [E.item(IT.siegelMeer), E.weapon(WP.lichtstab)], rewardText: ['Das \\C[3]Meersiegel\\C[0] und einen \\C[3]Lichtstab\\C[0] erhalten!'], after: ['Der Krake zieht sich in die Tiefe zurück.', 'Eine Muschel öffnet sich: darin ein Stein, der nach Salz riecht.'],
    chests: [{ armor: AR.spiegelschild }, { gold: 1500 }, { item: IT.elixier, n: 2 }] },
  { key: 'turm', name: 'Schattenturm', theme: 'schatten', W: 64, H: 50, rooms: 4, enc: ['schatten'], troop: TR.endBoss, sw: SW.endBoss, bgm: 'Dungeon3', final: true,
    reward: [], rewardText: [], after: [], chests: [{ weapon: WP.runenschwert }, { weapon: WP.drachenfaust }, { weapon: WP.sternenstab }, { weapon: WP.schattendolch }, { armor: AR.plattenpanzer }, { item: IT.elixier, n: 3 }] }
];
const NAME2KEY = { 'Bienenhöhle': 'bienen', 'Wurzelruine': 'wurzel', 'Alte Zwergenmine': 'mine', 'Sonnengrab': 'grab', 'Versunkener Tempel': 'tempel', 'Eisgrotte': 'grotte', 'Schattenturm': 'turm' };
let nextId = 300;
const BOSS_ENEMY = { bienen: 40, wurzel: 41, mine: 42, grab: 43, tempel: 44, grotte: 45, insel: 46, turm: 47 };
const label = c => c.gold ? `${c.gold} Gold` : c.item ? `${c.n > 1 ? c.n + ' ' : ''}${ITN[c.item] || 'Gegenstand'}` : c.weapon ? (WPN[c.weapon] || 'Waffe') : (ARN[c.armor] || 'Rüstung');
const ITN = { 1: 'Heiltrank', 2: 'Große Heiltränke', 3: 'Manatrank', 4: 'Gegengift', 5: 'Phönixfeder', 6: 'Elixier', 7: 'Rauchkugel', 8: 'Feuerbombe', 9: 'Wanderbrot' };
const WPN = { 2: 'Eisenschwert', 3: 'Stahlschwert', 4: 'Runenschwert', 6: 'Kristallstab', 7: 'Sternenstab', 9: 'Eisenfäuste', 10: 'Drachenfäuste', 12: 'Krummdolch', 13: 'Schattendolch', 15: 'Muschelstab', 16: 'Lichtstab' };
const ARN = { 2: 'Eisenschild', 3: 'Spiegelschild', 4: 'Lederkappe', 5: 'Eisenhelm', 6: 'Zauberhut', 9: 'Kettenhemd', 10: 'Magierrobe', 11: 'Plattenpanzer', 12: 'Glücksring', 13: 'Lebensamulett', 14: 'Windstiefel' };

// Hoehleneingang in die Welt stempeln: kleiner Felsen mit Grubentor (Oberseite 2 Reihen, Wand 2 Reihen)
function stampEntrance(ctx, mx, my, theme) {
  const { w } = ctx;
  const top = theme === 'eis' ? 115 : theme === 'sand' ? 114 : theme === 'schatten' ? 119 : 113, wall = { 113: 121, 114: 122, 115: 123, 119: 127 }[top];
  for (let y = my - 7; y <= my + 3; y++) for (let x = mx - 5; x <= mx + 5; x++) { const i = y * MW + x; w.L[2][i] = 0; w.L[3][i] = 0; ctx.OCC[i] = 0; }
  for (let y = my - 5; y <= my - 3; y++) for (let x = mx - 3; x <= mx + 3; x++) { const i = y * MW + x; w.L[0][i] = A(top); w.L[1][i] = 0; ctx.OCC[i] = 1; }
  for (let y = my - 2; y <= my - 1; y++) for (let x = mx - 3; x <= mx + 3; x++) { const i = y * MW + x; w.L[0][i] = A(wall); w.L[1][i] = 0; ctx.OCC[i] = 1; }
  w.L[2][(my - 2) * MW + mx] = C(119); w.L[2][(my - 1) * MW + mx] = C(127);
  for (let x = mx - 1; x <= mx + 1; x++) { const i = my * MW + x; if (!ctx.ROAD[i]) w.L[1][i] = A(17); }
}

export async function apply(ctx, maps) {
  nextId = 300;
  const r = rng(4242);
  const flagsD = loadFlags(4);
  for (const D of DUNGEONS) {
    const pos = D.island ? { mx: 950 + R, my: 936 + R } : ctx.dungeons.find(d => NAME2KEY[d.name] === D.key);
    if (!pos) { console.log('  Dungeon ohne Ort:', D.name); continue; }
    const id = nextId++;
    const cave = genCave({ W: D.W, H: D.H, seed: id, theme: D.theme, rooms: D.rooms });
    const map = emptyMap({ width: cave.width, height: cave.height, data: cave.data, tilesetId: 4, displayName: D.name, bgm: { name: D.bgm, pan: 0, pitch: 100, volume: 75 }, encounterList: [], encounterStep: 35 });
    const BB = { erde: ['RockCave', 'RockCave'], moos: ['GrassMaze', 'GrassMaze'], fels: ['RockCave', 'Mine'], sand: ['Sand', 'Temple'], see: ['CobblestonesPool', 'Temple'], eis: ['IceCave', 'IceCave'], schatten: ['DemonCastle1', 'DemonCastle1'] }[D.theme];
    Object.assign(map, { specifyBattleback: true, battleback1Name: BB[0], battleback2Name: BB[1] });
    const add = e => { e.id = map.events.length; map.events.push(e); return e; };
    // Eingang in der Welt
    if (D.island) {
      // Insel: freie Flaeche schaffen
      for (let y = -8; y <= 8; y++) for (let x = -8; x <= 8; x++) { const i = (pos.my + y) * MW + pos.mx + x; if (ctx.w.L[0][i] >= 2816) { ctx.w.L[2][i] = 0; ctx.w.L[3][i] = 0; ctx.OCC[i] = 0; } }
    }
    stampEntrance(ctx, pos.mx, pos.my, D.theme);
    const out = chunkPos(pos.mx, pos.my);
    const entryList = D.final ? [
      { code: 355, params: ['$gameVariables.setValue(1, [21,22,23,24,25,26].filter(function(i){return $gameParty.hasItem($dataItems[i]);}).length);'] },
      ...E.ifVar(VAR.siegel, 0, 6, [...E.text(['Die sechs Siegel leuchten auf.', 'Das schwarze Tor öffnet sich knirschend.']), E.se('Open3'), E.transfer(id, cave.entry.x, cave.entry.y, 8)],
        E.text(['Ein schwarzes Tor mit sechs leeren Mulden.', 'Siegel: \\V[1] von 6.', 'Ohne alle sechs Siegel bleibt es verschlossen.']))
    ] : [E.se('Move1', 60), E.transfer(id, cave.entry.x, cave.entry.y, 8)];
    const ent = E.ev(0, 0, D.name, E.page({ trigger: 1, priority: 1, list: entryList }));
    ent.x = pos.mx; ent.y = pos.my - 1; ctx.w.events.push(ent);
    const signEv = E.sign(0, 0, [`\\C[6]${D.name}\\C[0]`, D.final ? 'Kalter Wind weht aus dem Tor.' : 'Ein dunkler Eingang. Man hört etwas darin.']);
    signEv.x = pos.mx + 2; signEv.y = pos.my; signEv.pages[0].priorityType = 1; signEv.pages[0].image = { tileId: 0, characterName: '', direction: 2, pattern: 0, characterIndex: 0 };
    ctx.w.L[2][pos.my * MW + pos.mx + 2] = B(85); ctx.OCC[pos.my * MW + pos.mx + 2] = 1; ctx.w.events.push(signEv);
    // Ausgang im Dungeon
    add(E.door(cave.exit.x, cave.exit.y, out.mapId, out.x, out.y, 2, 'Ausgang'));
    // Truhen
    cave.chests.forEach((c, k) => { const ch = D.chests[k % D.chests.length]; add(E.chest(c.x, c.y, ch, label(ch))); });
    // Sichtbare Gegner in der Hoehle (statt Zufallsbegegnungen)
    {
      const cells = [], taken = new Set([...cave.chests.map(c => c.x + ',' + c.y), cave.heal ? cave.heal.x + ',' + cave.heal.y : '']);
      for (let y = 4; y < cave.height - 2; y++) for (let x = 2; x < cave.width - 2; x++) {
        const i = y * cave.width + x; if (cave.solid[i]) continue;
        if (Math.hypot(x - cave.entry.x, y - cave.entry.y) < 12 || Math.hypot(x - cave.boss.x, y - cave.boss.y) < 8 || taken.has(x + ',' + y)) continue;
        if (cave.data[(2 * cave.height + y) * cave.width + x]) continue;
        cells.push({ x, y });
      }
      const keys = D.enc, n = Math.round(cave.width * cave.height / 230);
      for (const c of scatter(cells, { minDist: 7, max: n, seed: id })) {
        const list = troopsFor(keys[(c.x * 5 + c.y * 11 + id) % keys.length]);   // fest statt Zufall: jeder Lauf gleich
        const e = enemyEvent(list[(c.x * 7 + c.y * 3) % list.length]); e.x = c.x; e.y = c.y; add(e);
      }
    }
    // Heilkristall vor dem Boss
    if (cave.heal) add(E.ev(cave.heal.x, cave.heal.y, 'Heilkristall', E.page({ image: { name: '!Crystal', index: 0, pattern: 1 }, stepAnime: true, list: [
      ...E.text(['Ein warmer Kristall. Seine Wärme heilt alle Wunden.']), E.anim(-1, 41), E.recoverAll(), ...E.choice(['Speichern', 'Weiter'], [[E.save()], []], 1)] })));
    // Boss
    const bossList = [
      ...E.text(D.final ? ['\\C[6]Morvak:\\C[0]', 'Sechs kleine Steine, und ihr glaubt,', 'ihr könnt die Nacht aufhalten?', 'Dann zeigt es mir!'] : ['Etwas Großes regt sich in der Dunkelheit …']),
      { code: 132, params: [{ name: D.final ? 'Battle3' : 'Battle2', volume: 85, pitch: 100, pan: 0 }] }, E.battle(D.troop, false, false), { code: 132, params: [{ name: 'Battle1', volume: 80, pitch: 100, pan: 0 }] },
      E.setSwitch(D.sw), ...D.reward, ...(D.rewardText.length ? E.text(D.rewardText) : []), ...(D.after.length ? E.text(D.after) : []),
      ...(D.final ? [E.fadeout(), ...E.text(['Morvak zerfällt zu grauem Staub.', 'Über dem Schattenland reißt der Himmel auf.', 'Zum ersten Mal seit Jahren scheint dort die Sonne.']),
        ...E.text(['Die sechs Völker feiern in Lindenfeld.', 'Und die Welt ist groß, voller Wege,', 'die noch niemand gegangen ist.', '\\C[3]Ende\\C[0] (du kannst weiterspielen)']),
        E.transfer(18, 0, 0, 2) /* wird unten ersetzt */, E.fadein()] : [])
    ];
    add(E.ev(cave.boss.x, cave.boss.y, D.name + ' Boss', [
      E.page({ image: { ...BOSSIMG[D.key], dir: 2 }, stepAnime: true, list: bossList }),
      E.page({ conditions: { switch1Valid: true, switch1Id: D.sw } })
    ], `<AK Boss: ${BOSS_ENEMY[D.key]}, Schalter ${D.sw}>`));
    D.mapId = id; D.cave = cave; D.out = out; D.pos = pos;
    maps[id] = { map, name: D.name, parentId: 0 };
  }
  // Ende: zurueck nach Lindenfeld (Startpunkt)
  const turm = DUNGEONS.find(d => d.final);
  if (turm && ctx.start && turm.mapId) {
    const st = chunkPos(ctx.start.mx, ctx.start.my);
    for (const e of maps[turm.mapId].map.events) if (e && e.name.endsWith('Boss')) for (const c of e.pages[0].list) if (c.code === 201) { c.parameters[1] = st.mapId; c.parameters[2] = st.x; c.parameters[3] = st.y; }
  }
  ctx.DUNGEONS = DUNGEONS;
  placePOIs(ctx);
}

// Nach dem Formen: Schaetze und Gedenksteine nur an erreichbaren Stellen verteilen
export async function afterShape(ctx, maps) {
  const { w } = ctx;
  const flags = loadFlags(2);
  const evAt = new Set(w.events.map(e => e.y * MW + e.x));
  const pass = makePass((x, y, z) => w.L[z][y * MW + x], flags, MW, MH, (x, y) => evAt.has(y * MW + x));
  const st = ctx.start || ctx.towns[0];
  const reach = bfsReach(pass, MW, MH, st.mx, st.my);
  ctx.reach = reach;
  // Figuren, an die man nicht herankommt (Nische zwischen Haeusern, Baeumen, Felsen), auf das naechste
  // erreichbare Feld ruecken. Ziel nur mitten im Freien (alle 4 Nachbarn erreichbar), damit sie keine Gasse versperren.
  {
    const talk = e => e.pages[0] && e.pages[0].trigger === 0 && e.pages[0].list.some(c => c.code === 101)
      && !/^(Truhe|Gegner|Tier|Fund|Schild|Gedenkstein|Gräber|Boot)$/.test(e.name) && !/Tür$/.test(e.name);
    const near = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]].some(([a, b]) => reach[(y + b) * MW + x + a]);
    const open = i => reach[i] && !evAt.has(i) && [1, -1, MW, -MW].every(d => reach[i + d] && !evAt.has(i + d)) && !w.L[2][i];
    let moved = 0;
    for (const e of w.events) {
      if (!talk(e) || near(e.x, e.y)) continue;
      let best = null;
      for (let r2 = 1; r2 <= 40 && !best; r2++) for (let dy = -r2; dy <= r2 && !best; dy++) for (let dx = -r2; dx <= r2; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r2) continue;
        const i = (e.y + dy) * MW + e.x + dx; if (open(i)) { best = [e.x + dx, e.y + dy]; break; }
      }
      if (!best) { console.log(`  WARNUNG: ${e.name} (${e.x - R},${e.y - R}) nicht erreichbar, kein freier Platz in der Nähe`); continue; }
      evAt.delete(e.y * MW + e.x); e.x = best[0]; e.y = best[1]; evAt.add(e.y * MW + e.x); moved++;
    }
    if (moved) console.log(`  ${moved} unerreichbare Figuren auf erreichbare Felder gerückt`);
  }
  let cnt = 0; for (let i = 0; i < reach.length; i++) cnt += reach[i];
  // Pruefen: alle Orte und Dungeon-Eingaenge erreichbar?
  for (const t of ctx.towns) { let ok = false; for (let y = -8; y <= 8 && !ok; y++) for (let x = -8; x <= 8 && !ok; x++) if (reach[(t.my + y) * MW + t.mx + x]) ok = true; if (!ok) console.log('  NICHT ERREICHBAR (Ort):', t.name); }
  for (const D of ctx.DUNGEONS || []) if (D.pos && !D.island && !reach[D.pos.my * MW + D.pos.mx]) console.log('  NICHT ERREICHBAR (Dungeon):', D.name);
  // Kerngrenzen meiden (14 Felder)
  const okBorder = (x, y) => { const a = (x - R) % K, b = (y - R) % K; return a >= 15 && a <= K - 16 && b >= 15 && b <= K - 16; };
  const r = rng(777);
  const BIOK = ctx.BIO;
  const candidates = [];
  for (let y = R + 20; y < MH - R - 20; y += 1) for (let x = R + 20; x < MW - R - 20; x += 1) {
    const i = y * MW + x;
    if (!reach[i] || ctx.TOWN[i] || ctx.ROAD[i] || !okBorder(x, y) || w.L[2][i] || w.L[1][i] >= 2048 && false) continue;
    // "interessant": wenig erreichbare Nachbarn (Nische) oder weit weg von Strassen
    let nb = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (reach[i + a + b * MW]) nb++;
    if (nb === 1 && r() < 0.5) candidates.push({ x, y, b: BIOK[i], k: 3 });
    else if (r() < 0.0004) candidates.push({ x, y, b: BIOK[i], k: 1 });
  }
  // gleichmaessig ueber die Welt: Raster 80x80, je Feld hoechstens 1 Schatz
  const LOOT = { 3: [{ gold: 150 }, { item: 1, n: 3 }, { item: 9, n: 5 }], 4: [{ item: 3, n: 2 }, { gold: 250 }, { armor: 12 }], 5: [{ gold: 300 }, { item: 4, n: 4 }], 6: [{ gold: 500 }, { item: 2, n: 2 }, { armor: 14 }],
    7: [{ item: 6 }, { gold: 800 }], 8: [{ item: 2, n: 3 }, { gold: 700 }, { armor: 13 }], 9: [{ item: 5, n: 2 }, { gold: 450 }], 10: [{ item: 6 }, { gold: 900 }, { armor: 9 }], 13: [{ item: 6, n: 2 }, { gold: 2000 }], 2: [{ gold: 200 }, { item: 8, n: 3 }] };
  const cells = new Map();
  candidates.sort((a, b) => b.k - a.k + (r() - 0.5));
  let chests = 0;
  for (const c of candidates) {
    const key = Math.floor(c.x / 80) + ',' + Math.floor(c.y / 80); if (cells.has(key)) continue;
    const loot = (LOOT[c.b] || LOOT[3])[Math.floor(r() * (LOOT[c.b] || LOOT[3]).length)];
    const ev = E.chest(0, 0, loot, label(loot)); ev.x = c.x; ev.y = c.y;
    ev.pages[0].list.splice(ev.pages[0].list.length - 1, 0, { code: 122, indent: 0, parameters: [VAR.geheimnisse, VAR.geheimnisse, 1, 0, 1] });
    w.events.push(ev); cells.set(key, 1); chests++;
  }
  // Gedenksteine mit Geschichten (an Strassen)
  const LORE = [
    ['Hier rasteten die sechs Völker,', 'bevor sie den Schattenturm verschlossen.'],
    ['Wer den Weg verlässt, findet mehr', 'als nur Wölfe. Manchmal Gold.'],
    ['Das Waldvolk hört die Bäume.', 'Das Bergvolk hört die Steine.', 'Wer hört die Menschen?'],
    ['Im Süden der Insel ruht ein Krake,', 'so sagen die Seeleute von Möwenkap.'],
    ['Die Wüste war einst ein grünes Land.', 'Dann kam die Sonne und blieb.'],
    ['Morvak war einst ein Gelehrter.', 'Er wollte die Nacht verstehen.', 'Die Nacht verstand ihn zuerst.'],
    ['Folge dem Fluss nach Süden,', 'und du kommst ans Meer.'],
    ['Drei Inseln liegen weit draußen im Meer.', 'Nur mit einem Schiff erreichbar.'],
    ['Die Moorleute bauen ihre Häuser auf Pfählen,', 'weil das Wasser jedes Jahr steigt.'],
    ['Frostwacht hält Wache gegen den Norden.', 'Seit tausend Jahren. Gegen was eigentlich?']
  ];
  let lore = 0;
  for (const p of ctx.paths.filter(p => !p.spur)) {
    if (lore >= LORE.length) break;
    const c = p.cells[Math.floor(p.cells.length / 2)]; if (c === undefined) continue;
    let x = c % MW, y = Math.floor(c / MW);
    // neben die Strasse
    for (const [a, b] of [[3, 0], [-3, 0], [0, 3], [0, -3], [4, 1], [-4, 1]]) { const xx = x + a, yy = y + b, i = yy * MW + xx; if (reach[i] && !ctx.ROAD[i] && !w.L[2][i] && okBorder(xx, yy) && !ctx.TOWN[i]) { x = xx; y = yy; break; } }
    const i = y * MW + x; if (ctx.ROAD[i] || !okBorder(x, y)) continue;
    w.L[2][i] = C(48 + 8); // Gedenkstein (Sockel mit Tafel)
    const ev = E.sign(0, 0, ['\\C[6]Ein alter Gedenkstein:\\C[0]', ...LORE[lore]], 'Gedenkstein'); ev.pages[0].priorityType = 1; ev.x = x; ev.y = y; w.events.push(ev); lore++;
  }
  // Sichtbare Gegner in der Welt (Region = Gebiet), nicht in Orten/auf Strassen/an Kerngrenzen/nahe dem Start
  const REGKEY = { 3: 'strand', 4: 'wiese', 5: 'wald', 6: 'steppe', 7: 'wueste', 8: 'schnee', 9: 'schnee', 10: 'sumpf', 11: 'berg', 14: 'schatten' };
  const evAt2 = new Set(w.events.map(e => e.y * MW + e.x));
  const start = ctx.start || ctx.towns[0];
  const ecells = [];
  for (let y = R + 16; y < MH - R - 16; y += 2) for (let x = R + 16; x < MW - R - 16; x += 2) {
    const i = y * MW + x;
    if (!reach[i] || ctx.ROAD[i] || ctx.TOWN[i] || evAt2.has(i) || !okBorder(x, y) || w.L[2][i] || w.L[3][i]) continue;
    const key = REGKEY[w.L[5][i]]; if (!key) continue;
    if (Math.hypot(x - start.mx, y - start.my) < 45) continue;
    if (ctx.towns.some(t => Math.hypot(t.mx - x, t.my - y) < t.r + 10)) continue;
    // nicht direkt neben Strassen
    let nearRoad = false; for (let dy = -2; dy <= 2 && !nearRoad; dy++) for (let dx = -2; dx <= 2; dx++) if (ctx.ROAD[i + dx + dy * MW]) { nearRoad = true; break; }
    if (nearRoad) continue;
    ecells.push({ x, y, key });
  }
  let enemiesN = 0;
  for (const c of scatter(ecells, { minDist: 22, seed: 555 })) {
    const list = troopsFor(c.key); const e = enemyEvent(list[(c.x * 13 + c.y * 7) % list.length]); e.x = c.x; e.y = c.y; w.events.push(e); enemiesN++;
  }
  console.log(`  Erreichbar: ${cnt} Felder. Versteckte Truhen: ${chests}. Gedenksteine: ${lore}. Sichtbare Gegner in der Welt: ${enemiesN}.`);
}
